# Dust, sparks, cracks, light and sound

Riptide draws nothing over the screen for its effects. They are in the game's world, so light, fog, screenshots and recordings treat them as real. Code: `flightfx.cpp`, `laser.cpp`, `flightsound.cpp` in [`riptide/src`](../riptide/src).

## Particles

Ask for the asset `core` (it is always there), call `USE_PARTICLE_FX_ASSET`, then `0xAEF262DAD70A4BA1` for a puff that ends by itself or `0x98DF1D7AC33CD18C` for one that goes on until you stop it. Colour and strength: `SET_PARTICLE_FX_NON_LOOPED_COLOUR` and `_ALPHA`, before the call.

These exist in this build and were seen working:

| Name | Looks like |
| --- | --- |
| `exp_grd_air_tank` | a burst of tan and grey dust along the ground |
| `ent_dst_concrete` | bits of concrete thrown up |
| `wheel_disp_dirt_dry` | thin dust from a wheel |
| `exp_grd_fire_hydrant_jet_mist` | a plume of fine spray |
| `weap_bul_entry_glass_sg`, `ent_dst_glass_gen` | glass |
| `weap_bul_entry_metal_sg`, `ent_brk_metal` | sparks and bits of metal |
| `ent_amb_scrape_sparks_loop` | a stream of sparks, goes on |
| `ent_amb_fire_bonfire`, `veh_engine_smoke_heli` | fire, engine smoke, go on |

- No splash of water was found that works. Spray over the sea is made from tinted dust and mist. No native moves the surface of the water.
- A puff stays where it was made. On something fast it is left behind after one frame.

## Marks on the ground

`0xDB107A3FA834D989` (ADD_DECAL) with a type. Useful ones: `0x22C8711D` a soft dark smudge, `0xE7E5BA92` a plain bar that takes any grey, `0x29EEE4C6` black shards. There is no web of cracks in the game, so a crack is a chain of smudges that run into each other.

## Light of your own in the picture

The laser beams are a compute shader that runs right after the game's upscaler and before its bloom and exposure. The upscaler goes through `NVSDK_NGX_D3D12_EvaluateFeature`, whose parameters name the picture (`Output`) and the depth (`Depth`). Record your own dispatch on the same command list after it. The scene's depth then hides the beam behind walls and people, and the game's own glow does the rest. It only works with DLSS on.

The matrix of the camera that draws counts its place from a corner of a 32 metre map cell. The cell is in the last element of the matrix, as two 16-bit numbers.

## Sound

Riptide mixes its own sounds and turns them down and delays them with distance (`flightsound::playAt`). Read only the `data` chunk of a WAV file: tools add tags behind the sound, and playing those crackles.
