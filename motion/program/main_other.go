//go:build !windows

package main

import (
	"flag"
	"fmt"
	"os"
)

// The app without its window, for working on the pages and for tests: open the address it prints in a browser.
func main() {
	if len(os.Args) > 1 && os.Args[1] == "--mcp" {
		data := "files"
		if len(os.Args) > 3 && os.Args[2] == "--data" {
			data = os.Args[3]
		}
		if err := bridge(os.Stdin, os.Stdout, func() (string, error) { return open(data) }); err != nil {
			os.Exit(1)
		}
		return
	}
	data, web := flag.String("data", "files", "where notes, clips and extra versions are kept"), flag.String("web", "", "take the pages from this folder instead of from inside the program")
	flag.Parse()
	a, err := newApp(*data, *web)
	if err == nil {
		var u string
		if u, err = a.serve(); err == nil {
			fmt.Println(u)
			select {}
		}
	}
	fmt.Fprintln(os.Stderr, err)
	os.Exit(1)
}
