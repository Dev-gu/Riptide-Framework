# Builds build/Starter.asi on Linux with MinGW (apt install g++-mingw-w64-x86-64). On Windows use build.bat.
SDK := ../riptide/sdk/vicehook
CXX := x86_64-w64-mingw32-g++

build/Starter.asi: src/main.cpp build/libViceHook.a
	$(CXX) -std=c++17 -O2 -Wall -shared -static -s -isystem $(SDK)/inc src/main.cpp -Lbuild -lViceHook -o $@

build/libViceHook.a: $(SDK)/ViceHook.def
	mkdir -p build
	x86_64-w64-mingw32-dlltool -d $< -D ViceHook.dll -l $@

clean:
	rm -rf build
.PHONY: clean
