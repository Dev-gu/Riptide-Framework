# How a move is written

A move made in Riptide Motion is one small JSON file, `clips/<id>.json`. A person makes it with the sliders in the app, an agent writes it with `save_clip`; it is the same file.

```json
{
  "id": "wave", "name": "Wave", "note": "What it is for, in a sentence",
  "length": 2.2, "loop": false, "plant": true,
  "keys": [
    { "t": 0,   "pose": { "Rraise": 4, "Relbow": 20 } },
    { "t": 0.5, "pose": { "Rraise": 150, "Rswing": 62, "Relbow": 58, "Rfist": 0.05 }, "hips": [0.02, 0.995, 0] },
    { "t": 2.2, "pose": { "Rraise": 4, "Relbow": 20 } }
  ],
  "feet": [ { "f": "R", "t": [0.2, 0.6], "x": -0.2, "z": 0.1, "yaw": -12, "lift": 0.06 } ]
}
```

- `id`: 1 to 40 small letters, digits and dashes. `length`: 0.1 to 60 seconds. `loop`: goes round and round; make the first and last moment the same.
- `keys`: moments, in order. `pose` has the joints that matter, in degrees; the ones left out stand still as in the standing pose. A joint that is in one moment should be in all of them, or it goes back to standing in between. The app draws a smooth curve through the moments and never past them.
- `hips`: `[left, height, forward]`. Height 1 is standing, 0.75 a half crouch, 0.5 a deep one, about 0.2 sitting on the ground. Left and forward are in metres.
- `plant` (true if left out): the feet stand on their spots, and the legs work themselves out from where the hips are. Leg joints in `pose` do nothing then. Use this for everything standing.
- `plant: false`: the legs follow `pose`, and the lowest part of the body touches the ground. For sitting, lying, kneeling and moves in the air (with `"air": true` he isn't put on the ground).
- `feet`: steps, with `plant`. `f`: `L` or `R`. `t`: from and to. `x`, `z`: where to, in metres (standing: left foot x 0.115, right foot x -0.115, both z 0.05). `yaw`: which way the toes point. `lift`: how high the foot goes. `heel`: how far the heel comes up, in degrees, the ball staying down. Steps of one foot follow each other.

He faces +z, his left is +x, up is +y.

## Joints

Arms and legs have an `L` or `R` in front: `Rraise`, `Lknee`. Both sides use the same signs: a pose is mirrored by swapping L and R.

| Joint | Range | Meaning |
| --- | --- | --- |
| `pelvisPitch` | -60 to 100 | hips tip forward + |
| `pelvisRoll` | -40 to 40 | hips tip to his right + |
| `pelvisYaw` | -180 to 180 | hips turn to his left + |
| `bend` | -35 to 80 | spine forward +, back - |
| `side` | -40 to 40 | spine to his right + |
| `twist` | -60 to 60 | chest turns to his left + |
| `headPitch` | -65 to 55 | looks down +, up - |
| `headYaw` | -80 to 80 | looks to his left + |
| `headRoll` | -40 to 40 | head to his right + |
| `L/R raise` | -50 to 180 | 0 arm hangs, 90 level, 180 overhead |
| `L/R swing` | -60 to 140 | which way it is raised: 0 to the front, 90 to the side |
| `L/R elbowOut` | -60 to 90 | elbow turned out + |
| `L/R shrug` | -15 to 30 | shoulder up + |
| `L/R reach` | -25 to 30 | shoulder forward + |
| `L/R spread` | -20 to 60 | whole arm away from the body + |
| `L/R elbow` | 0 to 150 | bent + |
| `L/R palm` | -90 to 95 | forearm turned + |
| `L/R wrist` | -70 to 75 | hand bent + |
| `L/R fist` | 0 to 1 | 0 open, 1 closed |
| `L/R hip` | -35 to 130 | thigh forward + |
| `L/R out` | -25 to 60 | leg out to its side + |
| `L/R kneeOut` | -45 to 60 | knee turned out + |
| `L/R knee` | 0 to 150 | bent + |
| `L/R point` | -35 to 95 | toes pointed + |
| `L/R flat` | 0 to 1 | 1 keeps the sole level |

## What makes a move look right

1. Start from what the hips do. The weight goes onto one foot before the other lifts, and the hips sink before anything that needs force.
2. Hips first, then the chest, then the shoulder, elbow and hand: give each its strongest moment 0.03 to 0.08 seconds after the one before.
3. Go a little the other way before a big movement, and a little past the end before settling.
4. Hold still by moving slightly. Two moments that are exactly the same look frozen: change the hips by 0.005 and the spine by 1 or 2 degrees.
5. Nothing is the same on both sides. Give the arms different angles.
6. An arm raised over 100 also needs `shrug` 8 to 15.
7. Look at it from two sides at the hardest moments, at a slow speed as well. Numbers that pass the checks can still look wrong.
