package main

import (
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

var (
	user32  = syscall.NewLazyDLL("user32.dll")
	call    = func(n string, a ...uintptr) uintptr { r, _, _ := user32.NewProc(n).Call(a...); return r }
	style   uintptr
	place   [44]byte // WINDOWPLACEMENT
	full    bool
	gwlStyl = ^uintptr(15) // GWL_STYLE, -16
)

func say(text string) {
	t, _ := syscall.UTF16PtrFromString(text)
	c, _ := syscall.UTF16PtrFromString("Riptide Motion")
	call("MessageBoxW", 0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x10)
}

// fullscreen covers the whole monitor, or puts the window back
func fullscreen(h uintptr) {
	if full = !full; full {
		style = call("GetWindowLongPtrW", h, gwlStyl)
		*(*uint32)(unsafe.Pointer(&place[0])) = 44
		call("GetWindowPlacement", h, uintptr(unsafe.Pointer(&place[0])))
		var mi struct {
			size          uint32
			monitor, work [4]int32
			flags         uint32
		}
		mi.size = 40
		call("GetMonitorInfoW", call("MonitorFromWindow", h, 2), uintptr(unsafe.Pointer(&mi)))
		m := mi.monitor
		call("SetWindowLongPtrW", h, gwlStyl, style&^0x00CF0000)
		call("SetWindowPos", h, 0, uintptr(m[0]), uintptr(m[1]), uintptr(m[2]-m[0]), uintptr(m[3]-m[1]), 0x0220)
		return
	}
	call("SetWindowLongPtrW", h, gwlStyl, style)
	call("SetWindowPlacement", h, uintptr(unsafe.Pointer(&place[0])))
	call("SetWindowPos", h, 0, 0, 0, 0, 0, 0x0227)
}

// problems the window part reports are shown, so the app never just closes without a word
type report struct{}

func (report) Write(b []byte) (int, error) {
	say("Riptide Motion had a problem: " + string(b))
	return len(b), nil
}

// a window only works on the thread that made it
func init() { runtime.LockOSThread() }

func main() {
	exe, err := os.Executable()
	if err != nil {
		say(err.Error())
		return
	}
	data := filepath.Join(filepath.Dir(exe), "Riptide Motion Files")
	if len(os.Args) > 1 && os.Args[1] == "--mcp" { // an agent's program started this one to talk to the app
		log.SetOutput(os.Stderr)
		if bridge(os.Stdin, os.Stdout, func() (string, error) { return open(data) }) != nil {
			os.Exit(1)
		}
		return
	}
	log.SetOutput(report{})
	web := ""
	if len(os.Args) > 2 && os.Args[1] == "--web" { // while working on the pages: take them from a folder
		web = os.Args[2]
	}
	a, err := newApp(data, web)
	var url string
	if err == nil {
		url, err = a.serve()
	}
	if err != nil {
		say("Riptide Motion could not start: " + err.Error())
		return
	}
	cache, _ := os.UserCacheDir()
	profile := filepath.Join(cache, "Riptide Motion")
	w := webview2.NewWithOptions(webview2.WebViewOptions{AutoFocus: true, DataPath: profile, WindowOptions: webview2.WindowOptions{Title: "Riptide Motion", Width: 1600, Height: 900, IconId: 1, Center: true}})
	if w == nil { // no WebView2 on this PC: use an Edge window instead
		for _, p := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles")} {
			c := exec.Command(filepath.Join(p, `Microsoft\Edge\Application\msedge.exe`), "--app="+url, "--start-maximized", "--user-data-dir="+profile+" Edge")
			if c.Start() == nil {
				c.Wait()
				return
			}
		}
		say("Riptide Motion needs Microsoft Edge WebView2, which this PC doesn't have.")
		return
	}
	defer w.Destroy()
	h := uintptr(w.Window())
	w.Bind("riptideFullscreen", func() { w.Dispatch(func() { fullscreen(h) }) })
	w.Init(`addEventListener('keydown',e=>{if(e.code==='F11'){e.preventDefault();riptideFullscreen()}else if(e.code==='F5'||e.ctrlKey&&/^Key[RPFGWSDJU]$/.test(e.code))e.preventDefault()},true)`)
	call("ShowWindow", h, 3)
	w.Navigate(url)
	w.Run()
}
