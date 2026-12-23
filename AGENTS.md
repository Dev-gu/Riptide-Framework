# For agents working in this repository

This is the Riptide Framework: what is needed to make GTA VI mods (game build 1.0.2.1, story mode) and animations for them.

## Where things are

- `natives/`: the game's functions. Search with `python3 natives/find.py <words or hash>`. Never guess a hash or a signature. `riptide.json` has the ones with a working example (`files`), `all.json` every known one with how sure its name is.
- `research/README.md`: an index of what is known about the game, by subject. Read the note for a subject before you write code for it. Notes give addresses and offsets for build 1.0.2.1 only.
- `riptide/`: a snapshot of the Riptide menu's source. Don't edit it: `tools/sync_riptide.sh` replaces the folder. `riptide/docs/DEVELOPING.md` explains the files, `riptide/docs/ADDONS.md` the addon interface.
- `starter/`: the smallest mod. Copy it for a new one.
- `motion/`: the Riptide Motion app. `motion/README.md` explains its code, `motion/docs/clips.md` how a move is written.
- `download/`: the built app. After a change to `motion/`, build it and copy it here.
- `docs/motion-in-game.md`: how a pose gets onto a character in the game.

## Making an animation

1. If the `riptide-motion` MCP server answers, use it: `clip_format` first, then `save_clip`, `check_move`, and `look` from at least two sides at the hardest moments and in slow steps. Fix what you see and look again. The checks find impossible joints and sliding feet. They can't tell whether it looks good.
2. If it doesn't answer, ask the person to open Riptide Motion. Without it you can write `motion/docs/clips.md`'s format by hand and run `node motion/tools/clip.mjs check <file>`, but say that nobody has looked at the move.
3. Show it to the person in the app before you put it in the game.
4. Export with `export_clip` or `clip.mjs cpp`, and play it with `motion/cpp/rclip.h`.

## Writing game code

- Natives only from a script fiber, never from a key handler, `DllMain` or another thread. Every loop calls `WAIT`.
- Check `nativeExists(hash)` before a native that isn't verified, and that an entity exists before you use it.
- Never write to the player's inventory or save, and never touch online play.
- Read memory only under SEH, and compare the first bytes of a routine with the known ones before you hook it. Another game build has other addresses.
- You can't see the game. Say what you built and what has not been tried in it.

## Checks

| Changed | Run |
| --- | --- |
| a move or anything in `motion/web/builds/3` | `node motion/tests/moves_test.mjs` (or with ids: `walk,vault`) |
| `motion/cpp/rclip.h` or the export | `node motion/tests/rclip_test.mjs` (needs g++) |
| `motion/program` | `sh motion/program/build.sh`, then `node motion/tests/agent_test.mjs` |
| `starter/` | `make -C starter` on Linux, `starter/build.bat` on Windows |

## Keep out of this repository

The game's files or anything taken out of them (models, animations, textures, sounds), other people's code whose licence doesn't allow it, saves, keys, and paths or names from somebody's computer. When code comes from another project, add it to `THIRD-PARTY.md` with its licence.
