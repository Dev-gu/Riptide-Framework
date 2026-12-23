# Riptide Motion

A Windows app that shows and makes the animations of Riptide, without the game. It is one program for everything that used to be in Riptide Flight and Riptide Motion.

- **Watch**: walking to sprinting, turns, crouching, jumps, vaulting, climbing, rolls, falls, fights, flying, landings, grabbing planes, helicopters, cars and boats, swinging and throwing them by the end, bursting through them or hammering them down, and picking people up in flight, by the shoulder or by the feet. Slow motion, one picture at a time, five cameras, day, sunset and night, four characters.
- **Play it yourself**: a small city with things to climb on, people to fight and planes to catch. Keyboard and mouse or a controller.
- **Make your own**: *New animation* gives you the joints as sliders and moments on a timeline. *Check it* looks for what a body can't do. *C++* gives you a header for your mod.
- **Agents**: Claude and others can connect and do all of that too. [How](../docs/agents.md)

Nothing here is a video or a recorded loop. Every move is worked out as it plays: feet are planted on the ground and legs follow from the hips, each joint has its own spring, and a move that is cut off carries its speed into the next.

## Get it

[Download Riptide Motion.exe](https://github.com/Dev-gu/Riptide-Framework/raw/main/download/Riptide%20Motion.exe). Windows 10 or 11 with the WebView2 runtime, which Windows 11 and most Windows 10 PCs already have. It makes a folder `Riptide Motion Files` beside itself for your notes and moves. Windows may warn about a program it hasn't seen before, because the exe isn't signed. You can build it yourself instead.

## Playing

| | Keyboard and mouse | Controller |
| --- | --- | --- |
| Move, look | W A S D, mouse | left stick, right stick |
| Sprint | hold Shift | hold A |
| Jump, vault, climb | Space | Y |
| Hit | left button or J | X |
| Crouch, roll at a run | C | B |
| Aim, shoot | right button, left button | LT, RT |
| Take off, land | F | d-pad left |
| Up, down in flight | Space, Ctrl | RT, LT |
| Boost, faster | Shift, E | left stick click, double-tap A |
| Grab a plane while flying | G | Y |
| Hit it, laser eyes, jump off | left button, hold left button, Space | X, hold X, Y |
| Back to the list | Tab | shown on the screen |

## How it is built

```
web/            the pages: main.js (the app), world.js (the city), body.js (characters), maker.js, agent.js, input.js, sound.js
web/builds/3/   the animation itself, plain JavaScript without any drawing, so it also runs in Node
  motion.js     joints, springs, the flying body        sim.js     how he flies; also exports everything below
  walk.js       planted feet, steps, jumps, climbing    walks.js   the moves on foot in the list
  fight.js      punches and kicks                       fights.js  people and cars that get hit
  toss.js       holding something by its end, swinging it round, throwing it   tosses.js  its moves
  rag.js        a limp body: held, swung, let go   acts.js  things done in flight, step by step   nabs.js, blows.js  their moves
  ride.js       holding on to vehicles                  rides.js   planes.js, the vehicles
  clip.js       moves made as data, and the export      check.js   what a body can't do
  play.js       playing it yourself
web/builds/1, 2 older versions of the flying, to compare
web/clips/      the sample moves
program/        the Windows program in Go: a window, the pages, the agent server
cpp/rclip.h     plays an exported move in a mod
tools/clip.mjs  check and export without the app
tests/          what to run after a change
```

The flying, fighting and riding code also exists line for line in C++ in the menu (`riptide/src/rflight.h`, `rfight.h`, `rride.h`, `rtoss.h`), and tests compare the numbers of the two. The moves on foot are only in the app so far.

### Build it

Needs Go 1.27 or newer, Python 3 and go-winres (`go install github.com/tc-hib/go-winres@latest`). Works on Windows, Linux and macOS.

```
sh program/build.sh
```

`out/Riptide Motion.exe` is the app, `out/riptide-motion-dev` the same server without a window for your own system. While you work on the pages, start either with `--web` and the `web` folder (`"Riptide Motion.exe" --web web`), and press F5 to see a change.

### Add a move in code

For something that reacts, like a new vault or a combo, write it next to the others in `walks.js` or `fights.js`. For a gesture or a pose, a [clip](docs/clips.md) is enough. Look at the result from two sides, slowly, before you trust it.
