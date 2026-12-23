package main

import (
	"bufio"
	"bytes"
	"context"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"
)

// The Model Context Protocol, so that any agent that speaks it can use the app: over HTTP at /mcp, or over stdin and stdout with
// --mcp (stdio.go). Both the current stateless protocol and the older ones that begin with "initialize" are understood.

const (
	version = "2.0.0"
	modern  = "2026-07-28"
	metaKey = "io.modelcontextprotocol/"
)

var legacy = []string{"2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"}

const instructions = `Riptide Motion shows and makes character animations for GTA 6 mods. It is a simulator: nothing here changes the game.
To make a move: read clip_format once, save_clip a first version, look at it from two sides with look, check_move it, and save it again until it is right. Look closely at the hardest moments, not only the first and last. export_clip gives C++ for a mod.
Angles are in degrees, times in seconds, places in metres.`

//go:embed clips.md
var clipFormat string

type tool struct {
	Name        string          `json:"name"`
	Title       string          `json:"title"`
	Description string          `json:"description"`
	InputSchema json.RawMessage `json:"inputSchema"`
	Annotations map[string]bool `json:"annotations"`
}

func schema(required []string, props string) json.RawMessage {
	r, _ := json.Marshal(required)
	if required == nil {
		r = []byte("[]")
	}
	return json.RawMessage(`{"type":"object","properties":{` + props + `},"required":` + string(r) + `,"additionalProperties":false}`)
}

const idProp = `"id":{"type":"string","description":"The move's id, from list_moves"}`

var reads, changes, deletes = map[string]bool{"readOnlyHint": true, "openWorldHint": false}, map[string]bool{"readOnlyHint": false, "destructiveHint": false, "openWorldHint": false}, map[string]bool{"readOnlyHint": false, "destructiveHint": true, "openWorldHint": false}

var tools = []tool{
	{"motion_status", "What the app is doing", "What is on the screen right now: the move, the time in it, the character, and whether somebody is playing by hand.", schema(nil, ``), reads},
	{"list_moves", "All moves", "Every move in the app with its id: on foot, fighting, flying, on planes, and the ones made here.", schema(nil, ``), reads},
	{"play_move", "Play a move", "Shows a move in the app's window.", schema([]string{"id"}, idProp+`,"at":{"type":"number","description":"Start at this second"},"pause":{"type":"boolean","description":"Stay on that picture"},"view":{"type":"string","enum":["auto","side","front","back","above"]},"speed":{"type":"number","enum":[1,0.5,0.2,0.05]}`), changes},
	{"look", "See a move", "One picture with the move at several times (columns) from several sides (rows). Without an id: what is on the screen now. Always look from at least two sides, and at the hardest moments.", schema(nil, idProp+`,"times":{"type":"array","items":{"type":"number"},"maxItems":12,"description":"Seconds. Left out: the start, the end and the four moments furthest from standing"},"views":{"type":"array","items":{"type":"string","enum":["side","otherside","front","back","three","above"]},"maxItems":4},"width":{"type":"integer","minimum":160,"maximum":640,"description":"Width of each picture, 360 if left out"}`), changes},
	{"body_at", "Where the body is", "Where every joint is at one moment, in metres. For moves on foot, fights, plane rides and moves made here.", schema([]string{"id"}, idProp+`,"time":{"type":"number"}`), reads},
	{"check_move", "Check a move", "Looks for what a body can't do: joints bent too far, feet that slide, limbs that jump from one picture to the next, parts under the ground. It can't tell whether a move looks good, so look at it too.", schema([]string{"id"}, idProp), reads},
	{"clip_format", "How a move is written", "The format of a move, every joint with its range and what plus and minus mean, and tips. Read it before the first save_clip.", schema(nil, ``), reads},
	{"save_clip", "Make or change a move", "Saves a move as clips/<id>.json next to the app, shows it, and says what the checks found. Saving with the same id replaces it.", schema([]string{"clip"}, `"clip":{"type":"object","description":"See clip_format","properties":{"id":{"type":"string"},"name":{"type":"string"},"note":{"type":"string"},"length":{"type":"number"},"loop":{"type":"boolean"},"plant":{"type":"boolean"},"air":{"type":"boolean"},"keys":{"type":"array","items":{"type":"object"}},"feet":{"type":"array","items":{"type":"object"}}},"required":["id","name","length","keys"]}`), deletes},
	{"get_clip", "Read a move made here", "The clip as it is saved, to change it.", schema([]string{"id"}, `"id":{"type":"string"}`), reads},
	{"delete_clip", "Delete a move made here", "Deletes clips/<id>.json. It can't be brought back.", schema([]string{"id"}, `"id":{"type":"string"}`), deletes},
	{"export_clip", "Export a move", "The move as numbers for a mod: a C++ header to play with rclip.h, or JSON. World turns of 22 bones from a T-pose and the place of the hips, picture by picture.", schema([]string{"id"}, idProp+`,"fps":{"type":"integer","enum":[20,30,60]},"format":{"type":"string","enum":["cpp","json"]}`), reads},
	{"free_play", "Play him yourself", "Walk, run, jump, fight and fly in the app's window, one step after the other. do: jump (goes over or up on what is in front of him), hit, roll, shoot (needs aim), fly, land, plane (above 60 m), letgo.", schema([]string{"steps"}, `"steps":{"type":"array","maxItems":40,"items":{"type":"object","properties":{"seconds":{"type":"number","maximum":20},"heading":{"type":"number","description":"Degrees: 0 is where he starts facing, 90 is to his left"},"pace":{"type":"string","enum":["walk","jog","run","sprint"]},"crouch":{"type":"boolean"},"aim":{"type":"boolean"},"up":{"type":"number","description":"While flying: 1 climbs, -1 sinks"},"do":{"type":"string","enum":["jump","hit","roll","shoot","fly","land","plane","letgo"]}}}}`), changes},
	{"stop_play", "Stop free play", "Back from free play to the moves.", schema(nil, ``), changes},
	{"set_scene", "Time and character", "Changes the time of day or who is shown.", schema(nil, `"time":{"type":"string","enum":["day","sunset","night"]},"character":{"type":"string","enum":["Male_Adult_09","Male_Adult_18","Female_Adult_01","Female_Adult_05"]}`), changes},
	{"read_notes", "Notes", "What the person wrote about the moves in the app: verdicts, marked spots and tuning. Notes are their opinions on the animations.", schema(nil, ``), reads},
}

type content struct {
	Type     string `json:"type"`
	Text     string `json:"text,omitempty"`
	Data     string `json:"data,omitempty"`
	MimeType string `json:"mimeType,omitempty"`
}

var errNoTool = errors.New("no such tool")

func (a *app) call(ctx context.Context, name string, args json.RawMessage) ([]content, error) {
	if len(args) == 0 || string(args) == "null" {
		args = json.RawMessage("{}")
	}
	text := func(v json.RawMessage, err error) ([]content, error) {
		if err != nil {
			return nil, err
		}
		return []content{{Type: "text", Text: string(v)}}, nil
	}
	var id struct {
		ID string `json:"id"`
	}
	_ = json.Unmarshal(args, &id)
	switch name {
	case "motion_status", "list_moves", "play_move", "body_at", "check_move", "free_play", "stop_play", "set_scene":
		return text(a.desk.ask(ctx, name, args))
	case "look":
		v, err := a.desk.ask(ctx, name, args)
		if err != nil {
			return nil, err
		}
		var p struct{ Image string }
		_, data, ok := strings.Cut(string(v), "base64,")
		if json.Unmarshal(v, &p) != nil || !ok {
			return nil, errors.New("no picture came back")
		}
		_, data, _ = strings.Cut(p.Image, "base64,")
		return []content{{Type: "image", Data: data, MimeType: "image/jpeg"}}, nil
	case "clip_format":
		return []content{{Type: "text", Text: clipFormat}}, nil
	case "read_notes":
		w := &memory{h: http.Header{}}
		r, _ := http.NewRequest(http.MethodGet, "/api/notes", nil)
		a.notes(w, r)
		return text(w.b.Bytes(), nil)
	case "get_clip":
		for _, c := range a.clips() {
			var n struct {
				ID string `json:"id"`
			}
			if json.Unmarshal(c, &n) == nil && n.ID == strings.TrimPrefix(id.ID, "clip:") {
				return text(c, nil)
			}
		}
		return nil, errors.New("there is no clip called " + id.ID)
	case "save_clip":
		var in struct {
			Clip json.RawMessage `json:"clip"`
		}
		var c struct {
			ID string `json:"id"`
		}
		if json.Unmarshal(args, &in) != nil || json.Unmarshal(in.Clip, &c) != nil {
			return nil, errors.New("clip: an object, see clip_format")
		}
		if !clipID.MatchString(c.ID) || taken.MatchString(c.ID) {
			return nil, errors.New("id: 1 to 40 small letters, digits and dashes, and not a name Windows keeps for itself")
		}
		v, err := a.desk.ask(ctx, "preview_check", map[string]any{"clip": in.Clip})
		if err != nil {
			return nil, err
		}
		var found struct {
			Problems []string        `json:"problems"`
			Check    json.RawMessage `json:"check"`
		}
		if err := json.Unmarshal(v, &found); err != nil {
			return nil, err
		}
		if len(found.Problems) > 0 {
			return nil, errors.New("not saved. " + strings.Join(found.Problems, "; "))
		}
		if err := a.saveClip(c.ID, in.Clip); err != nil {
			return nil, err
		}
		if _, err := a.desk.ask(ctx, "clips_changed", map[string]string{"id": c.ID}); err != nil {
			return nil, err
		}
		b, _ := json.Marshal(map[string]any{"saved": c.ID, "check": found.Check, "next": "look at it from two sides"})
		return text(b, nil)
	case "delete_clip":
		if err := a.dropClip(strings.TrimPrefix(id.ID, "clip:")); err != nil {
			return nil, err
		}
		if _, err := a.desk.ask(ctx, "clips_changed", struct{}{}); err != nil {
			return nil, err
		}
		return []content{{Type: "text", Text: "Deleted " + id.ID}}, nil
	case "export_clip":
		v, err := a.desk.ask(ctx, name, args)
		var f struct{ File, Text string }
		if err == nil && json.Unmarshal(v, &f) == nil && f.File != "" {
			return []content{{Type: "text", Text: "Save this as " + f.File + ":\n\n" + f.Text}}, nil
		}
		return text(v, err)
	}
	return nil, errNoTool
}

// memory is a place for a handler to write to when nobody is on the other end
type memory struct {
	h http.Header
	b bytes.Buffer
}

func (m *memory) Header() http.Header         { return m.h }
func (m *memory) Write(b []byte) (int, error) { return m.b.Write(b) }
func (m *memory) WriteHeader(int)             {}

// ---- the protocol ----

type request struct {
	Version string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params"`
}

type params struct {
	Name            string                     `json:"name"`
	Arguments       json.RawMessage            `json:"arguments"`
	ProtocolVersion string                     `json:"protocolVersion"`
	Meta            map[string]json.RawMessage `json:"_meta"`
}

type fault struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data,omitempty"`
}

type response struct {
	Version string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Result  any             `json:"result,omitempty"`
	Error   *fault          `json:"error,omitempty"`
}

func (p params) version() (v string) {
	_ = json.Unmarshal(p.Meta[metaKey+"protocolVersion"], &v)
	return
}

// answerTo works out one message. header is nil when it came over stdin. The number is the HTTP status it goes with; no
// response at all means that none is due.
func (a *app) answerTo(ctx context.Context, body []byte, header http.Header) (*response, int) {
	var r request
	fail := func(status, code int, msg string, data any) (*response, int) {
		id := r.ID
		if len(id) == 0 {
			id = json.RawMessage("null")
		}
		return &response{Version: "2.0", ID: id, Error: &fault{code, msg, data}}, status
	}
	if err := json.Unmarshal(body, &r); err != nil {
		if json.Valid(body) {
			return fail(400, -32600, "one JSON-RPC message at a time", nil)
		}
		return fail(400, -32700, "that is not JSON", nil)
	}
	if r.Version != "2.0" || r.Method == "" {
		return fail(400, -32600, "not a JSON-RPC 2.0 request", nil)
	}
	if len(r.ID) == 0 || string(r.ID) == "null" { // a notification
		return nil, 202
	}
	var p params
	if len(r.Params) > 0 {
		if err := json.Unmarshal(r.Params, &p); err != nil {
			return fail(400, -32602, "params: "+err.Error(), nil)
		}
	}
	v, now := p.version(), false
	if h := header.Get("MCP-Protocol-Version"); v != "" || h == modern || r.Method == "server/discover" {
		now = true
		if v == "" {
			return fail(400, -32602, "params._meta needs "+metaKey+"protocolVersion", nil)
		}
		if header != nil {
			name := header.Get("Mcp-Name")
			if s, ok := strings.CutPrefix(name, "=?base64?"); ok {
				b, err := base64.StdEncoding.DecodeString(strings.TrimSuffix(s, "?="))
				if err != nil {
					return fail(400, -32020, "Mcp-Name is not base64", nil)
				}
				name = string(b)
			}
			if h != v || header.Get("Mcp-Method") != r.Method || r.Method == "tools/call" && name != p.Name {
				return fail(400, -32020, "the MCP-Protocol-Version, Mcp-Method and Mcp-Name headers must say the same as the message", nil)
			}
		}
		if v != modern {
			return fail(400, -32022, "unsupported protocol version", map[string]any{"supported": []string{modern}, "requested": v})
		}
	}
	info := map[string]string{"name": "riptide-motion", "title": "Riptide Motion", "version": version}
	ok := func(result map[string]any) (*response, int) {
		if now {
			result["resultType"] = "complete"
			result["_meta"] = map[string]any{metaKey + "serverInfo": info}
		}
		return &response{Version: "2.0", ID: r.ID, Result: result}, 200
	}
	switch {
	case r.Method == "server/discover":
		return ok(map[string]any{"supportedVersions": []string{modern}, "capabilities": map[string]any{"tools": map[string]any{}}, "instructions": instructions, "ttlMs": 3600000, "cacheScope": "public"})
	case r.Method == "initialize" && !now:
		if v = p.ProtocolVersion; !slices.Contains(legacy, v) {
			v = legacy[0]
		}
		return ok(map[string]any{"protocolVersion": v, "capabilities": map[string]any{"tools": map[string]any{}}, "serverInfo": info, "instructions": instructions})
	case r.Method == "ping" && !now:
		return ok(map[string]any{})
	case r.Method == "tools/list":
		out := map[string]any{"tools": tools}
		if now {
			out["ttlMs"], out["cacheScope"] = 3600000, "public"
		}
		return ok(out)
	case r.Method == "tools/call":
		c, err := a.call(ctx, p.Name, p.Arguments)
		if errors.Is(err, errNoTool) {
			status := 200
			if now {
				status = 400
			}
			return fail(status, -32602, "there is no tool called "+p.Name, nil)
		}
		if err != nil {
			return ok(map[string]any{"content": []content{{Type: "text", Text: err.Error()}}, "isError": true})
		}
		return ok(map[string]any{"content": c, "isError": false})
	}
	status := 200
	if now {
		status = 404
	}
	return fail(status, -32601, "there is no method "+r.Method, nil)
}

func (a *app) mcpHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST")
		http.Error(w, "Send JSON-RPC messages with POST.", http.StatusMethodNotAllowed)
		return
	}
	if t, _, _ := strings.Cut(r.Header.Get("Content-Type"), ";"); strings.TrimSpace(t) != "application/json" {
		http.Error(w, "Content-Type must be application/json", http.StatusUnsupportedMediaType)
		return
	}
	b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4<<20))
	if err != nil {
		http.Error(w, "too long", http.StatusRequestEntityTooLarge)
		return
	}
	out, status := a.answerTo(r.Context(), b, r.Header)
	if out == nil {
		w.WriteHeader(status)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(out)
}

// ---- over stdin and stdout ----

// bridge carries an agent's messages to the app that is open and its answers back, one per line. open starts the app if it isn't
// running yet and returns its address.
func bridge(in io.Reader, out io.Writer, open func() (string, error)) error {
	var (
		mu   sync.Mutex
		all  sync.WaitGroup
		once sync.Mutex
		stop = map[string]context.CancelFunc{}
	)
	say := func(v any) {
		b, err := json.Marshal(v)
		if err != nil {
			return
		}
		mu.Lock()
		defer mu.Unlock()
		out.Write(append(b, '\n'))
	}
	local := &app{desk: newDesk()} // answers what needs no window: who it is and which tools there are
	client := &http.Client{Timeout: 3 * time.Minute}
	sc := bufio.NewScanner(in)
	sc.Buffer(make([]byte, 64<<10), 8<<20)
	for sc.Scan() {
		line := bytes.TrimSpace(bytes.Clone(sc.Bytes()))
		if len(line) == 0 {
			continue
		}
		var r request
		err := json.Unmarshal(line, &r)
		if err == nil && r.Method == "notifications/cancelled" {
			var p struct {
				ID json.RawMessage `json:"requestId"`
			}
			_ = json.Unmarshal(r.Params, &p)
			mu.Lock()
			if c := stop[string(p.ID)]; c != nil {
				c()
			}
			mu.Unlock()
			continue
		}
		if err != nil || r.Method != "tools/call" || len(r.ID) == 0 {
			if a, _ := local.answerTo(context.Background(), line, nil); a != nil {
				say(a)
			}
			continue
		}
		ctx, cancel := context.WithCancel(context.Background())
		key := string(r.ID)
		mu.Lock()
		stop[key] = cancel
		mu.Unlock()
		all.Add(1)
		go func() {
			defer all.Done()
			defer func() { mu.Lock(); delete(stop, key); mu.Unlock(); cancel() }()
			a, err := func() (json.RawMessage, error) {
				once.Lock()
				u, err := open()

				once.Unlock()
				if err != nil {
					return nil, err
				}
				q, err := http.NewRequestWithContext(ctx, http.MethodPost, u+"mcp", bytes.NewReader(line))
				if err != nil {
					return nil, err
				}
				var p params
				_ = json.Unmarshal(r.Params, &p)
				q.Header.Set("Content-Type", "application/json")
				q.Header.Set("Accept", "application/json, text/event-stream")
				if v := p.version(); v != "" {
					q.Header.Set("MCP-Protocol-Version", v)
					q.Header.Set("Mcp-Method", r.Method)
					q.Header.Set("Mcp-Name", "=?base64?"+base64.StdEncoding.EncodeToString([]byte(p.Name))+"?=")
				}
				s, err := client.Do(q)
				if err != nil {
					return nil, err
				}
				defer s.Body.Close()
				b, err := io.ReadAll(s.Body)
				if err == nil && !json.Valid(b) {
					err = errors.New(strings.TrimSpace(string(b)))
				}
				return bytes.TrimSpace(b), err
			}()
			if ctx.Err() != nil { // called off: no answer is wanted any more
				return
			}
			if err != nil {
				say(response{Version: "2.0", ID: r.ID, Error: &fault{Code: -32603, Message: err.Error()}})
				return
			}
			say(a)
		}()
	}
	all.Wait()
	return sc.Err()
}
