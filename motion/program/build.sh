#!/bin/sh
# Builds "Riptide Motion.exe" on any system. Needs Go, Python 3 and go-winres (go install github.com/tc-hib/go-winres@latest).
set -e
cd "$(dirname "$0")"
export PATH="$PATH:/usr/local/go/bin"; export PATH="$PATH:$(go env GOPATH)/bin"
python3 pack.py
go-winres make --arch amd64
mkdir -p ../out
GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-H windowsgui -s -w" -o "../out/Riptide Motion.exe" .
go build -trimpath -o ../out/riptide-motion-dev .   # the same without a window, for tests
ls -la ../out
