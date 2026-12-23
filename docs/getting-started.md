# Getting started

A GTA VI mod here is a Windows DLL with the ending `.asi`. [ViceHook](https://github.com/0x000NULL/vicehook) loads it, runs its script inside the game, and lets it call the game's own functions, the natives. This is for story mode on game build 1.0.2.1.

## What you need

- The game running under a loader that takes ViceHook plugins, such as VODKA, LARP or darner. Riptide's [install guides](../riptide/release) say where each keeps its mods folder. For VODKA it is `%LOCALAPPDATA%\VODKA\mods`.
- `ViceHook.dll` in that folder. It comes in every [Riptide release](https://github.com/Dev-gu/Riptide/releases). This repository has the SDK for it, in `riptide/sdk/vicehook`, not the DLL.
- Visual Studio 2022 or newer with "Desktop development with C++". Community is free.

## The first mod

Build the [starter mod](../starter), copy `Starter.asi` next to `ViceHook.dll`, start the game and press F9. That mod is 45 lines and shows the whole pattern:

1. `DllMain` registers a script and a key handler, and takes them back when it is unloaded.
2. The script loops for ever and calls `WAIT(0)` every time round, which gives the frame back to the game. Without it the game stands still.
3. Natives may only be called from a script. A key handler only notes that a key was pressed.

Press Insert in the game to load a new build without restarting.

## Finding the right native

```
python3 natives/find.py vehicle door
```

Natives Riptide uses come first, with the file and line where you can see one working. For the rest you have a name, a signature and how sure the name is:

| Confidence | Meaning |
| --- | --- |
| `verified-...` | checked in the game |
| `corroborated`, `inferred-...` | the name was worked out from how the code is laid out |
| `guide`, `guide-order-conflict` | a name from elsewhere that nobody checked |
| `unnamed` | only the number is known |

Be careful with the last three. A wrong native or wrong arguments can crash the game, so try one at a time, keep your save backed up, and check `nativeExists(hash)` before you call it.

Things that catch everybody:

- `Entity` is 16 bytes, a reference and not a number. Compare it with the helpers in `types.h`.
- A `Vector3` takes two cells. Use `vh::invoke`, which gets this right.
- Rotations are in radians in this build, where older games used degrees.
- z is up. A character's forward is +y, its right is +x.
- Vehicle health goes from 0 to 1.

## A page in Riptide's menu instead

With an addon you don't draw anything yourself. One header, `riptide/include/kerosene_addon.h`, gives you pages, switches, sliders, lists, hotkeys, saving and events. [The addon guide](../riptide/docs/ADDONS.md) makes a first one in a few minutes. Addons only need the header, not the SDK.

## Changing Riptide

`riptide/build.bat` builds the menu, `riptide/Makefile` does it on Linux. [How the source is organised](../riptide/docs/DEVELOPING.md). This copy leaves out Riptide's pictures and heading letters, so take a fork of [the Riptide repository](https://github.com/Dev-gu/Riptide) when you want to send a change back.
