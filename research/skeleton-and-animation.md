# Skeletons, poses, hair and clothes

How to put your own pose on a character step by step: [bringing a move into the game](../docs/motion-in-game.md). This is what that rests on. Code: `flightpose.cpp`, `bodyshape.cpp` in [`riptide/src`](../riptide/src).

## The skeleton

- `SKEL_ROOT` has two children that matter, `SKEL_Pelvis` and `SKEL_Spine_Root`. The spine doesn't hang off the hips.
- The rig is made facing backwards. The game's animations turn the topmost bone round, and that turn has to stay there.
- `PH_` and `IK_` bones on the hands are for what is carried. Muscle and roll bones on the arms follow the arm's turns and read the sign of the quaternion, so keep yours on the side of the rig's own.
- Hair and clothes hang off the topmost bone too.

## Routines

| Address | What it does | Checked |
| --- | --- | --- |
| `0x04DA5740` | poses a skeleton from an animation frame: three register arguments, none on the stack | in the game |
| `0x04DA4DB0` | builds the object-space matrices again | in the game |
| `0x04DA5A50` | parent of a bone, from the skeleton's bone groups | in the game |
| `0x000746E0` | index of a bone by its name | in the game |
| `0x0435EC20` | the job that blends animations into the frame | in the game |
| `0x048B0590` | the job that works out clothes and hair from the frame | in the game |

The offsets inside the jobs, and the check that a bone map belongs to a frame, are in `openJob` in `flightpose.cpp`. The method is VI Emotes' (MIT); the pose routine and the bone look-up came from the research of KLVS and Z-ROX.

## Clothes

The solver (`[job + 0x40]`) keeps a speed for bodies that were moved and did not walk: velocity at `0x178`, turning at `0x184`, both in the world. Bit 2 of byte `0x205` makes it use them for one step. Bit `0x10` of byte `0x207` starts the springs again. Without this, clothes and hair go wild above roughly the speed of a car.

## Reading bones

- `GET_PED_BONE_COORDS` faults on some characters whose body is gone or not made yet. After three faults in a row ViceHook turns the native off until the game restarts, and every bone then reads 0, 0, 0. Only ask for characters that still have a body.
- Rotations in and out of natives are in radians. Riptide measures this at the start (`game::rotIsDegrees`), because getting it wrong twists everything.

## The game's own animations

They are played by dictionary and name through the natives in `TASK`. Clips from missions can't be played freely in this build. Which ones work, and how: `animations.cpp`.
