package main

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

//go:embed web.zip
var webZip []byte

const port = "47811" // a fixed port keeps the saved settings and lets agents find the app

type build struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// app is everything that is kept between the parts of the program.
// data is the folder with notes.json, clips\<id>.json and extra animation versions (builds\<name>\motion.js and sim.js).
type app struct {
	data  string
	pages fs.FS
	desk  *desk
}

// newApp uses the pages inside the program, or a folder with them while working on them.
func newApp(data, web string) (*app, error) {
	a := &app{data: data, desk: newDesk()}
	if web != "" {
		a.pages = os.DirFS(web)
		return a, nil
	}
	zr, err := zip.NewReader(bytes.NewReader(webZip), int64(len(webZip)))
	a.pages = zr
	return a, err
}

// serve starts the app's own pages on this computer only and returns their address.
func (a *app) serve() (string, error) {
	l, err := net.Listen("tcp", "127.0.0.1:"+port)
	if err != nil { // taken: any free port does
		if l, err = net.Listen("tcp", "127.0.0.1:0"); err != nil {
			return "", err
		}
	}
	host := l.Addr().String()
	if err := os.MkdirAll(a.data, 0o755); err == nil { // where --mcp finds the app
		_ = os.WriteFile(filepath.Join(a.data, "address.txt"), []byte("http://"+host+"/"), 0o644)
	}
	go (&http.Server{Handler: guard(host, a.routes()), ReadHeaderTimeout: 10 * time.Second}).Serve(l)
	return "http://" + host + "/", nil
}

// guard lets only this app's own pages and programs on this computer in, not other websites. The Host check stops a website
// that points its own name at 127.0.0.1; Origin and Sec-Fetch-Site stop one that simply sends a request here.
func guard(host string, next http.Handler) http.Handler {
	own := map[string]bool{host: true, strings.Replace(host, "127.0.0.1", "localhost", 1): true}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		site, origin := r.Header.Get("Sec-Fetch-Site"), r.Header.Get("Origin")
		if !own[r.Host] || origin != "" && origin != "http://"+r.Host || site != "" && site != "same-origin" && site != "none" {
			http.Error(w, "Only this computer's own programs may use Riptide Motion.", http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *app) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/ping", func(w http.ResponseWriter, r *http.Request) { reply(w, map[string]string{"app": "Riptide Motion", "version": version}) })
	mux.HandleFunc("/api/notes", a.notes)
	mux.HandleFunc("/api/builds", func(w http.ResponseWriter, r *http.Request) { reply(w, a.builds()) })
	mux.HandleFunc("GET /api/clips", func(w http.ResponseWriter, r *http.Request) { reply(w, a.clips()) })
	mux.HandleFunc("PUT /api/clips/{id}", func(w http.ResponseWriter, r *http.Request) {
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
		if err == nil {
			err = a.saveClip(r.PathValue("id"), b)
		}
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
		}
	})
	mux.HandleFunc("DELETE /api/clips/{id}", func(w http.ResponseWriter, r *http.Request) {
		if err := a.dropClip(r.PathValue("id")); err != nil {
			http.Error(w, err.Error(), http.StatusNotFound)
		}
	})
	mux.HandleFunc("GET /api/agent/next", a.desk.next)
	mux.HandleFunc("POST /api/agent/done", a.desk.done)
	mux.HandleFunc("/mcp", a.mcpHTTP)
	mux.HandleFunc("/", a.page)
	return mux
}

func reply(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(v)
}

// write puts a file in place in one go, so a crash never leaves half of one
func write(name string, b []byte) error {
	if err := os.MkdirAll(filepath.Dir(name), 0o755); err != nil {
		return err
	}
	if err := os.WriteFile(name+".new", b, 0o644); err != nil {
		return err
	}
	return os.Rename(name+".new", name)
}

// linked is the notes file Riptide's Tuning page knows from the older app, as long as its folder is still next to ours.
func (a *app) linked() string {
	d := filepath.Join(filepath.Dir(a.data), "Riptide Flight Files")
	if s, err := os.Stat(d); err != nil || !s.IsDir() || d == a.data {
		return ""
	}
	return filepath.Join(d, "notes.json")
}

func (a *app) notes(w http.ResponseWriter, r *http.Request) {
	own, old := filepath.Join(a.data, "notes.json"), a.linked()
	if r.Method == http.MethodPut {
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4<<20))
		if err != nil || !json.Valid(b) {
			http.Error(w, "bad notes", http.StatusBadRequest)
			return
		}
		if err = write(own, b); err == nil && old != "" {
			err = write(old, b)
		}
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
		}
		return
	}
	file := own
	if s, err := os.Stat(old); old != "" && err == nil { // whichever was written last: the game writes the older one
		if m, err := os.Stat(own); err != nil || s.ModTime().After(m.ModTime()) {
			file = old
		}
	}
	b, err := os.ReadFile(file)
	if err != nil || !json.Valid(b) {
		b = []byte("{}")
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.Write(b)
}

func (a *app) builds() []build {
	list, seen := []build{}, map[string]bool{}
	for _, d := range []fs.FS{a.pages, os.DirFS(a.data)} {
		dirs, _ := fs.ReadDir(d, "builds")
		for _, e := range dirs {
			if _, err := fs.Stat(d, "builds/"+e.Name()+"/motion.js"); err == nil && !seen[e.Name()] {
				seen[e.Name()] = true
				list = append(list, build{e.Name(), "Version " + e.Name()})
			}
		}
	}
	sort.Slice(list, func(i, j int) bool {
		a, b := list[i].ID, list[j].ID
		return len(a) < len(b) || len(a) == len(b) && a < b
	})
	return list
}

// ---- animations made in the app or by an agent ----

var clipID = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,39}$`)

// names Windows keeps for itself
var taken = regexp.MustCompile(`^(con|prn|aux|nul|com[0-9]|lpt[0-9])$`)

func (a *app) clipFile(id string) (string, error) {
	if !clipID.MatchString(id) || taken.MatchString(id) {
		return "", errors.New("id: 1 to 40 small letters, digits and dashes")
	}
	return filepath.Join(a.data, "clips", id+".json"), nil
}

func (a *app) clips() []json.RawMessage {
	list, seen := []json.RawMessage{}, map[string]bool{}
	for _, d := range []struct {
		f   fs.FS
		dir string
	}{{os.DirFS(a.data), "clips"}, {a.pages, "clips"}} { // the ones that come with the app last; saving one makes a copy that wins
		names, _ := fs.ReadDir(d.f, d.dir)
		for _, n := range names {
			id, ok := strings.CutSuffix(n.Name(), ".json")
			if !ok || !clipID.MatchString(id) || seen[id] {
				continue
			}
			if b, err := fs.ReadFile(d.f, d.dir+"/"+n.Name()); err == nil && json.Valid(b) {
				seen[id] = true
				list = append(list, b)
			}
		}
	}
	return list
}

func (a *app) saveClip(id string, b []byte) error {
	f, err := a.clipFile(id)
	if err != nil {
		return err
	}
	var c struct {
		ID   string            `json:"id"`
		Name string            `json:"name"`
		Keys []json.RawMessage `json:"keys"`
	}
	if err := json.Unmarshal(b, &c); err != nil {
		return errors.New("not a clip: " + err.Error())
	}
	if c.ID != id || c.Name == "" || len(c.Keys) == 0 {
		return errors.New("a clip needs its id, a name and at least one moment in keys")
	}
	return write(f, b)
}

func (a *app) dropClip(id string) error {
	f, err := a.clipFile(id)
	if err != nil {
		return err
	}
	if err = os.Remove(f); errors.Is(err, fs.ErrNotExist) {
		return errors.New("there is no saved clip called " + id + " (the ones that come with the app can't be deleted)")
	}
	return err
}

var types = map[string]string{".js": "text/javascript", ".html": "text/html; charset=utf-8", ".css": "text/css", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".wav": "audio/wav", ".json": "application/json"}

func (a *app) page(w http.ResponseWriter, r *http.Request) {
	p := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
	if p == "" || p == "." {
		p = "index.html"
	}
	b, err := fs.ReadFile(a.pages, p)
	if rest, ok := strings.CutPrefix(p, "builds/"); err != nil && ok && filepath.IsLocal(filepath.FromSlash(rest)) {
		b, err = os.ReadFile(filepath.Join(a.data, "builds", filepath.FromSlash(rest)))
	}
	if err != nil {
		http.NotFound(w, r)
		return
	}
	if t := types[path.Ext(p)]; t != "" {
		w.Header().Set("Content-Type", t)
	}
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Write(b)
}
