# Riptide Framework

Everything behind [Riptide](https://github.com/Dev-gu/Riptide), the all-in-one story-mode mod menu for GTA VI on PC, in one place for people who want to make mods, and for their AI agents.

![Riptide Motion, vaulting a wall](docs/riptide-motion.jpg)

| Folder | What is in it |
| --- | --- |
| [`motion/`](motion) | **Riptide Motion**, the desktop app where the animations are made. Walk, run, climb, fight and fly in a small city, make your own moves, export them for a mod. Agents can connect to it and work in it. |
| [`natives/`](natives) | The game's native functions: all 6,829 known ones, and the 580 Riptide calls, with notes and a working example of each. |
| [`research/`](research) | What was found out about how the game works: skeletons and animation, flight, effects, garages, weapons, wardrobe, weather and more. |
| [`riptide/`](riptide) | Riptide's complete source (version 1.22.1): the menu engine, the addon interface, every feature, its data files, tools and tests, and the ViceHook SDK it builds on. |
| [`download/`](download) | The finished `Riptide Motion.exe`. |
| [`starter/`](starter) | The smallest working mod. Copy it and start. |
| [`docs/`](docs) | Guides: getting started, bringing a move into the game, connecting an agent. |

Everything is for game build **1.0.2.1** and story mode only.

## I want to...

- **Play with the animations.** [Download Riptide Motion.exe](https://github.com/Dev-gu/Riptide-Framework/raw/main/download/Riptide%20Motion.exe) and open it. Windows 10 or 11, nothing to install. [How it works](motion/README.md)
- **Make my first mod.** [Getting started](docs/getting-started.md), then the [starter mod](starter).
- **Add a page to Riptide's menu.** [The addon guide](riptide/docs/ADDONS.md) and [its examples](riptide/examples).
- **Find the function that does something.** `python3 natives/find.py vehicle door`, or read [the list Riptide uses](natives/RIPTIDE.md).
- **Put my own animation in the game.** Make it in Riptide Motion, export it, and follow [bringing a move into the game](docs/motion-in-game.md).
- **Let my agent do it.** [Connect an agent](docs/agents.md). [AGENTS.md](AGENTS.md) tells it how this repository works.
- **Just play Riptide.** You want [the menu itself](https://github.com/Dev-gu/Riptide/releases), not this.

## What it is not

There are no game files in here, and none of the game's own animations. The moves in Riptide Motion are Riptide's own, worked out joint by joint, in a city drawn in code. A few things in the app are close to the game on purpose (flying, fighting and grabbing planes are the very same code in both). Walking, climbing and the rest on foot exist in the app only for now.

## Licence

MIT for Riptide's own code, see [LICENSE](LICENSE). Riptide is a fork of [Kerosene](https://github.com/ACDevkit/Kerosene) by ACDevkit and its contributors, and stands on the work of many others: [THIRD-PARTY.md](THIRD-PARTY.md) says who, and under which licence. Body Shape is built on the research of **KLVS and Z-ROX**.

Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto is their trademark.
