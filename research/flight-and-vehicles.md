# Flying, lifting and riding vehicles

Code: `rfly.cpp` (flying), `planeride.cpp` (grabbing and riding), `strike.cpp` and `sh_powers.cpp` (hits) in [`riptide/src`](../riptide/src). The moves themselves are shared with Riptide Motion.

## Moving a character fast

- Freeze and place him every frame. A body with a velocity is a frame behind whatever you compare it with, and it shakes.
- The camera, the character and anything he holds have to be placed from the same numbers in the same frame.
- Leaning is the entity's rotation, never the hips'.

## Riding something

- What he rides has to be carried by the mod: frozen, and placed every frame together with him. A vehicle that moves by itself is a frame behind, and attaching him to it shakes too.
- `EXPLODE_VEHICLE` leaves a carried vehicle whole and burning, so he can stay on it.
- To let a wreck fall by the game's own physics, unfreeze it and give it its speed and turning back once. After that it can't be predicted: a guess was off by up to 1.7 metres in tests, so read where it is instead.
- Holding on to a falling wreck without shaking (1.22.0): an invisible copy of it falls by the game's physics, and the wreck you see is carried, frozen, at the place read from that copy. He and the wreck then move by the same numbers.
- The speed to give back is the one you moved it with. The game thinks a frozen vehicle stands still.

## Finding where to hold on

- Send rays at the real shape once for each model and side, and remember it. Rays need option 4 to hit windows.
- From more than about 100 metres there is no shape to hit yet.
- Lists of nearby vehicles leave out airliners. Go through all vehicles in the world for those (`worldGetAll` in ViceHook).
- World rays with flag 16 also hit broken-off pieces. Rays go through water: use `GET_WATER_HEIGHT_NO_WAVES`.

## Odds and ends

- Vehicle health goes from 0 to 1.
- `REMOVE_VEHICLE_WINDOW` works for one window at a time.
- A limp body keeps its turning after a hit: set the angular velocity to zero or it glides away standing up.
- A hit can unfreeze an entity. Freeze it again every frame.
