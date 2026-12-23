package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// running gives the address of the app that is open, if there is one
func running(data string) string {
	try := []string{"http://127.0.0.1:" + port + "/"}
	if b, err := os.ReadFile(filepath.Join(data, "address.txt")); err == nil {
		if u := strings.TrimSpace(string(b)); strings.HasPrefix(u, "http://127.0.0.1:") {
			try = append([]string{u}, try...)
		}
	}
	c := &http.Client{Timeout: 2 * time.Second}
	for _, u := range try {
		r, err := c.Get(u + "api/ping")
		if err != nil {
			continue
		}
		var p struct{ App string }
		err = json.NewDecoder(r.Body).Decode(&p)
		r.Body.Close()
		if err == nil && p.App == "Riptide Motion" {
			return u
		}
	}
	return ""
}

// open is running, but starts the app first when it has to
func open(data string) (string, error) {
	if u := running(data); u != "" {
		return u, nil
	}
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	c := exec.Command(exe, os.Args[2:]...) // without --mcp
	if err := c.Start(); err != nil {
		return "", err
	}
	_ = c.Process.Release()
	for range 60 {
		time.Sleep(250 * time.Millisecond)
		if u := running(data); u != "" {
			return u, nil
		}
	}
	return "", errors.New("Riptide Motion did not start")
}
