package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"sync"
	"time"
)

// desk passes an agent's jobs to the open page and the page's answers back. The page asks for work and waits; nothing is ever
// pushed into it.
type desk struct {
	jobs chan job
	mu   sync.Mutex
	wait map[int64]chan answer
	n    int64
	seen time.Time // when the page last asked
}

type job struct {
	ID        int64           `json:"id"`
	Name      string          `json:"name"`
	Arguments json.RawMessage `json:"arguments,omitempty"`
	gone      <-chan struct{}
}

type answer struct {
	OK    bool            `json:"ok"`
	Value json.RawMessage `json:"value"`
	Error string          `json:"error"`
}

func newDesk() *desk { return &desk{jobs: make(chan job), wait: map[int64]chan answer{}} }

func (d *desk) next(w http.ResponseWriter, r *http.Request) {
	d.mu.Lock()
	d.seen = time.Now()
	d.mu.Unlock()
	t := time.NewTimer(20 * time.Second)
	defer t.Stop()
	for {
		select {
		case j := <-d.jobs:
			select {
			case <-j.gone: // whoever asked has left
				continue
			default:
			}
			reply(w, j)
			return
		case <-t.C:
			w.WriteHeader(http.StatusNoContent)
			return
		case <-r.Context().Done():
			return
		}
	}
}

func (d *desk) done(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
	b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 32<<20))
	var a answer
	if err != nil || json.Unmarshal(b, &a) != nil {
		a = answer{Error: "the app's answer could not be read"}
	}
	d.mu.Lock()
	c := d.wait[id]
	delete(d.wait, id)
	d.mu.Unlock()
	if c != nil {
		c <- a
	}
}

// ask has the page do something and waits for the answer
func (d *desk) ask(ctx context.Context, name string, args any) (json.RawMessage, error) {
	raw, err := json.Marshal(args)
	if err != nil {
		return nil, err
	}
	ctx, stop := context.WithTimeout(ctx, 150*time.Second)
	defer stop()
	c := make(chan answer, 1)
	d.mu.Lock()
	d.n++
	j := job{ID: d.n, Name: name, Arguments: raw, gone: ctx.Done()}
	d.wait[j.ID] = c
	d.mu.Unlock()
	defer func() { d.mu.Lock(); delete(d.wait, j.ID); d.mu.Unlock() }()
	soon := time.NewTimer(25 * time.Second)
	defer soon.Stop()
	select {
	case d.jobs <- j:
	case <-soon.C:
		return nil, errors.New("the app's window isn't answering. Is Riptide Motion open and finished loading?")
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	select {
	case a := <-c:
		if !a.OK {
			return nil, errors.New(a.Error)
		}
		return a.Value, nil
	case <-ctx.Done():
		return nil, errors.New("that took too long")
	}
}
