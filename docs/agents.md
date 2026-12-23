# Connecting an agent

Two things help an agent here: this repository, and the Riptide Motion app, which it can control.

## The repository

Open it in Claude Code, Codex, Cursor or any other coding agent. [AGENTS.md](../AGENTS.md) tells it where things are, how to check its work and what to be careful with. Claude Code reads the same through `CLAUDE.md`.

## The app

Riptide Motion is also an MCP server. With it, an agent can list the moves, look at pictures of any moment from any side, read where every joint is, make a new move, have it checked, export it for a mod, and walk, fight and fly around in the app by itself. You see everything it does in the window.

### Claude Code

`.mcp.json` in this repository already points at the app. Open Riptide Motion, then start Claude Code in the repository folder and say yes to the server. For any other folder:

```
claude mcp add --transport http riptide-motion http://127.0.0.1:47811/mcp
```

### Anything that takes an MCP server by address

```json
{ "mcpServers": { "riptide-motion": { "type": "http", "url": "http://127.0.0.1:47811/mcp" } } }
```

If another program already uses 47811, the app takes another number and writes the address into `Riptide Motion Files\address.txt`.

### Programs that start a server themselves

Claude Desktop and others that want a command: give them the exe with `--mcp`. It opens the app when it isn't open yet.

```json
{ "mcpServers": { "riptide-motion": { "command": "C:\\path\\to\\Riptide Motion.exe", "args": ["--mcp"] } } }
```

### Then ask for something

- "Make a tired walk to a wall and lean on it, look at it from two sides, and fix what looks wrong."
- "Export my wave as a C++ header and put it in the starter mod."
- "Read my notes in Riptide Motion and tell me what I said about the landing."

## The tools

| Tool | What it does |
| --- | --- |
| `motion_status` | What is on the screen right now: the move, the time in it, the character, and whether somebody is playing by hand. |
| `list_moves` | Every move in the app with its id: on foot, fighting, flying, on planes, and the ones made here. |
| `play_move` | Shows a move in the app's window. |
| `look` | One picture with the move at several times (columns) from several sides (rows). Without an id: what is on the screen now. Always look from at least two sides, and at the hardest moments. |
| `body_at` | Where every joint is at one moment, in metres. For moves on foot, fights, plane rides and moves made here. |
| `check_move` | Looks for what a body can't do: joints bent too far, feet that slide, limbs that jump from one picture to the next, parts under the ground. It can't tell whether a move looks good, so look at it too. |
| `clip_format` | The format of a move, every joint with its range and what plus and minus mean, and tips. Read it before the first save_clip. |
| `save_clip` | Saves a move as clips/<id>.json next to the app, shows it, and says what the checks found. Saving with the same id replaces it. |
| `get_clip` | The clip as it is saved, to change it. |
| `delete_clip` | Deletes clips/<id>.json. It can't be brought back. |
| `export_clip` | The move as numbers for a mod: a C++ header to play with rclip.h, or JSON. World turns of 22 bones from a T-pose and the place of the hips, picture by picture. |
| `free_play` | Walk, run, jump, fight and fly in the app's window, one step after the other. do: jump (goes over or up on what is in front of him), hit, roll, shoot (needs aim), fly, land, plane (above 60 m), letgo. |
| `stop_play` | Back from free play to the moves. |
| `set_scene` | Changes the time of day or who is shown. |
| `read_notes` | What the person wrote about the moves in the app: verdicts, marked spots and tuning. Notes are their opinions on the animations. |

## Safety

The app only answers programs on the same computer. It refuses requests that come from a website, and it has no access to your files: an agent can write moves into `Riptide Motion Files\clips` through it, and nothing else. Moves that came with the app can't be deleted.

## Without the app

`node motion/tools/clip.mjs check my-move.json` checks a move on any system, and `cpp` exports it. That needs Node 18 and nothing else, but there is no picture, and an animation has to be looked at.
