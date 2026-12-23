# Other people's work in this repository

## The Riptide source, `riptide/`

[riptide/release/THIRD-PARTY.txt](riptide/release/THIRD-PARTY.txt) lists every project Riptide's code and data come from or were checked against, with their licences, and [riptide/docs/CREDITS.md](riptide/docs/CREDITS.md) thanks the people. Keep both with any copy. The main ones:

- **Kerosene** by ACDevkit and its contributors, MIT: the menu engine, spawners and many features.
- **ViceHook** by 0x000NULL, MIT: the SDK in `riptide/sdk/vicehook` ([its own notices](riptide/sdk/vicehook/NOTICE.md)).
- **VI Emotes**, MIT: the pose engine `riptide/src/vip_pose_core.hpp`.
- **IMZ Map Editor**, MIT: the prop list ([licence](riptide/release/IMZ-LICENSE.txt)).
- **GTA VI Landmarks Data**, (c) 2025-2026 GTADB.ORG and contributors, https://map.gtadb.org, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): `riptide/data/locations.txt`, reformatted, with regions and categories added.
- **KLVS and Z-ROX**, credited as their notice asks: the research behind Body Shape, by way of the Modmee Character Editor.

## The native lists, `natives/`

Names, signatures and confidence come from the **GTA VI NativeDB of ScriptHook VI** (https://github.com/modpapi/scripthook-vi), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), by way of ViceHook's `natives.h`. Changed: written as JSON and tables, with Riptide's notes and file references added. `all.json`, `riptide.json` and `RIPTIDE.md` are under the same licence, CC BY 4.0.

## Riptide Motion, `motion/`

Full licence texts are in [motion/program/licences.txt](motion/program/licences.txt), and the app shows them too.

- **three.js** r170, MIT: draws the picture (`motion/web/lib`).
- **Microsoft Rocketbox avatars**, (c) Microsoft Corporation, MIT: the four characters (`motion/web/chars`), made smaller for the app.
- **Outfit** typeface, SIL Open Font License 1.1.
- **go-webview2** and the Go packages it uses, MIT and BSD: the window.

The sounds are mixed from CC0 recordings, listed with their makers in [motion/web/sounds/SOURCES.txt](motion/web/sounds/SOURCES.txt). The city, cars, planes and moves are Riptide's own.
