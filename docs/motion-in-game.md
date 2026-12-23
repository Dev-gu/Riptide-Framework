# Bringing a move into the game

A move leaves Riptide Motion as numbers: for each picture, where the hips are and how 22 bones are turned. Putting that on a character in GTA VI is the hard half. The working code is in [`riptide/src/flightpose.cpp`](../riptide/src/flightpose.cpp) and [`bodyshape.cpp`](../riptide/src/bodyshape.cpp), and this page explains how it goes about it. All addresses are for build 1.0.2.1.

There is no shortcut through a native: the game plays its own animations by name, and it can't be handed a new one.

## 1. The numbers

Export in the app, or `node motion/tools/clip.mjs cpp wave.json > wave.h`. Put `motion/cpp/rclip.h` beside it.

```cpp
#include "wave.h"
rclip::Pose p = rclip::sample(clip_wave, seconds);
```

Each turn is the bone's turn in the world, counted from a T-pose, not from its parent. The app has y up, faces +z and has the left hand on +x. The game has z up, faces +y and has the right hand on +x. `rclip::toGame` changes a place `(x, y, z)` to `(-x, z, y)` and a turn `(x, y, z, w)` to `(-x, z, y, w)`.

| In the clip | In the game |
| --- | --- |
| `Pelvis`, `Spine0` to `Spine2`, `Neck0`, `Head` | `SKEL_` and the same name |
| `L_Clavicle`, `L_UpperArm`, `L_Forearm`, `L_Hand` | `SKEL_L_Clavicle` and so on, `R_` for the right |
| `L_Thigh`, `L_Calf`, `L_Foot`, `L_Toe0` | the same with `SKEL_` |
| not in the clip | fingers, face, muscle and roll bones: leave them to the game, or curl the fingers yourself |

## 2. From a T-pose to the character's own skeleton

A character's rig does not rest in a T-pose, and each bone has its own idea of which way is "along". So for every bone work out once how the rig's rest pose has to turn to become the T-pose, and put the clip's turn on top of that. `vip_pose_core.hpp` (from VI Emotes, MIT) does this: it reads the bind pose from the skeleton's bone groups and lines each bone up with its child.

Then go from the root outwards: a bone's own turn is its parent's world turn undone, times its world turn.

Two surprises of this skeleton:

- `SKEL_ROOT` is the parent of both `SKEL_Pelvis` and `SKEL_Spine_Root`. The spine does not hang off the hips, so whatever you do to the hips has to go to the spine's root too.
- The rig is made facing backwards, and the game's animations turn the topmost bone round. Leave that turn where it is. Putting it on the hips instead makes the body spin while your move fades in.

## 3. When to write it

The game poses a character in steps, and each step reads what the one before it left:

1. Animations are blended into a frame of numbers, one turn and place for each bone (job `0x0435EC20`).
2. Hair, clothes and the helper bones that shape muscles and joints are worked out from that frame (cloth job `0x048B0590`).
3. The skeleton is posed from the frame (`0x04DA5740`), and the object-space matrices are built (`0x04DA4DB0`).

A pose written only at step 3 looks right on the body, but the shirt and hair follow a body that isn't there. So Riptide writes the pose into the frame after 1 and before 2, and once more at 3. In the frame:

- A slot of all `0xFFFFFFFF` means "the rig's own", so blend from the bind pose there.
- Keep a quaternion on the same side as the rig's own one (dot product not negative). Helper bones read the sign.
- Only write numbers that belong to that one bone. Some are shared.

Fade in and out over about 0.15 to 0.3 seconds by turning from the game's pose towards yours. `rclip::blend` does the same between two of your own moves.

## 4. The whole body

Leaning the whole body goes on the entity (its rotation, in radians), not on the hips, so that the capsule, the camera and clothes agree with it. Moving through the world is the entity's work too: the hips in a clip only say where they are above the spot he stands on.

## 5. Clothes at speed

The cloth solver takes the body's speed from how far it came since the last frame. When a mod moves someone by hundreds of metres a second, the springs can't follow and the shirt goes wild. In the solver's data (`[job + 0x40]`):

- bit 2 of byte `0x205` says "he was moved, use the stored speed", in metres a second in the world at `0x178` and turning at `0x184`
- bit `0x10` of byte `0x207` starts the springs afresh, for a teleport

Give it a speed clothes can stand, with a little gust in it.

## Do it safely

Check the first bytes of every routine before you hook it, keep every read under SEH, and switch the whole thing off for the session at the first fault. A pose is never worth a crash. The way to be sure your port is right is the one Riptide uses: play the same move through the JavaScript and the C++ and compare the numbers (`riptide/tools/fight_trace.mjs`, `riptide/tests/rfight_test.cpp`).
