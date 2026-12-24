# The natives Riptide calls

587 native functions, taken from the source by `natives/extract.py`. Notes are the comments that stand beside the call. The file is where to look for a working example; the same list for programs is `riptide.json`.

[ATTRIBUTE](#attribute) 2 · [AUDIO](#audio) 5 · [CAM](#cam) 24 · [CLOCK](#clock) 9 · [COLLECTABLE](#collectable) 4 · [DLC](#dlc) 1 · [ENTITY](#entity) 79 · [FIRE](#fire) 9 · [GRAPHICS](#graphics) 21 · [HUD](#hud) 9 · [INTERIOR](#interior) 4 · [INVENTORY](#inventory) 8 · [ITEMSET](#itemset) 6 · [LAW](#law) 1 · [MAP](#map) 11 · [MISC](#misc) 26 · [OBJECT](#object) 3 · [PAD](#pad) 6 · [PATHFIND](#pathfind) 5 · [PED](#ped) 114 · [PERSCHAR](#perschar) 13 · [PHYSICS](#physics) 3 · [PLAYER](#player) 38 · [SHAPETEST](#shapetest) 2 · [STATS](#stats) 3 · [STREAMING](#streaming) 14 · [TASK](#task) 42 · [VEHICLE](#vehicle) 55 · [WATER](#water) 1 · [WEAPON](#weapon) 26 · [_UNNAMED](#_unnamed) 37 · [Not in the database](#not-in-the-database) 6

## ATTRIBUTE

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_ATTRIBUTE_RANK` | `0xD6FBF21F5B371DC1` | Entity p0, int p1 | int |  | [src/asplayer.cpp:58](../riptide/src/asplayer.cpp#L58) and 1 more |
| `SET_ATTRIBUTE_BASE_RANK` | `0xA2B82B1AA25ED1FD` | Entity p0, int p1, int p2 | void |  | [src/asplayer.cpp:99](../riptide/src/asplayer.cpp#L99) and 1 more |

## AUDIO

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `IS_ANY_SPEECH_PLAYING` | `0xA05C61368D6F8DCA` | Entity p0 | BOOL |  | [src/restricted.cpp:1189](../riptide/src/restricted.cpp#L1189) |
| `PLAY_PAIN` | `0xFC75A31343651E99` | Entity p0, int p1, float p2, BOOL p3, BOOL p4 | void | a snap at the air | [src/animals.cpp:169](../riptide/src/animals.cpp#L169) |
| `STOP_CURRENT_PLAYING_SPEECH` | `0x907E26F2862D0F19` | Entity p0, int p1 | void |  | [src/restricted.cpp:1194](../riptide/src/restricted.cpp#L1194) |
| `STOP_PED_SPEAKING` | `0xAADF1C2C629B28BF` | Entity p0, BOOL p1 | void |  | [src/restricted.cpp:1199](../riptide/src/restricted.cpp#L1199) |
|  | `0x56C92433B5671DD7` | Entity p0 | Hash | one plays (logged with VISE's playing-context native, 0x56C92433B5671DD7, for what it was). | [src/restricted.cpp:1156](../riptide/src/restricted.cpp#L1156) |

## CAM

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `ATTACH_CAM_TO_ENTITY` | `0x904F5A6D023F2080` | int p0, Entity p1, Vector3 p2, BOOL p3 | void |  | [src/lab_hull.cpp:52](../riptide/src/lab_hull.cpp#L52) |
| `CREATE_CAMERA` | `0x15B993B9A8320786` | Hash p0, BOOL p1 | int |  | [src/freecam.cpp:83](../riptide/src/freecam.cpp#L83) and 7 more |
| `DESTROY_CAM` | `0x2802AEBAB1981F49` | int p0, BOOL p1 | void |  | [src/freecam.cpp:74](../riptide/src/freecam.cpp#L74) and 6 more |
| `GET_CAM_COORD` | `0xD560FCBB94ED0EE3` | int p0 | Vector3 |  | [src/rfly.cpp:801](../riptide/src/rfly.cpp#L801) |
| `GET_FINAL_RENDERED_CAM_COORD` | `0x13D4BE90ACAD1FDA` |  | Vector3 |  | [src/bookmarks.cpp:51](../riptide/src/bookmarks.cpp#L51) and 12 more |
| `GET_FINAL_RENDERED_CAM_FOV` | `0xE1AF7095FB508868` |  | float |  | [src/camfov.cpp:239](../riptide/src/camfov.cpp#L239) and 3 more |
| `GET_FINAL_RENDERED_CAM_ROT` | `0x7A22D9359FD97A42` | int p0 | Vector3 |  | [src/bookmarks.cpp:52](../riptide/src/bookmarks.cpp#L52) and 10 more |
| `GET_GAMEPLAY_CAM_COORD` | `0xF467A691A6ACDFDF` |  | Vector3 |  | [src/engine_vicehook.cpp:234](../riptide/src/engine_vicehook.cpp#L234) and 9 more |
| `GET_GAMEPLAY_CAM_FOV` | `0x311391AF095691A5` |  | float |  | [src/game.cpp:504](../riptide/src/game.cpp#L504) and 1 more |
| `GET_GAMEPLAY_CAM_ROT` | `0xA7D6A859FDAD2D4A` | int p0 | Vector3 | the mouse still turns the gameplay camera: follow its changes | [src/animals.cpp:213](../riptide/src/animals.cpp#L213) and 12 more |
| `IS_AIM_CAM_ACTIVE` | `0x46F61F889670BA90` |  | BOOL |  | [src/hitbox.cpp:491](../riptide/src/hitbox.cpp#L491) and 1 more |
| `IS_CAM_RENDERING` | `0x3AC92C60BBEA0759` | int p0 | BOOL |  | [src/freecam.cpp:363](../riptide/src/freecam.cpp#L363) and 2 more |
| `IS_FIRST_PERSON_CAMERA_ACTIVE` | `0xE391F2AC5DB3E2CB` | BOOL p0, BOOL p1, BOOL p2 | BOOL |  | [src/camfov.cpp:193](../riptide/src/camfov.cpp#L193) |
| `IS_GAMEPLAY_CAM_RENDERING` | `0xB7CB1BED799F158E` |  | BOOL |  | [src/drivetrain.cpp:512](../riptide/src/drivetrain.cpp#L512) and 1 more |
| `IS_SCREEN_FADED_OUT` | `0x20D007B80AB8D37F` |  | BOOL |  | [src/drivetrain.cpp:382](../riptide/src/drivetrain.cpp#L382) and 10 more |
| `IS_SCREEN_FADING_IN` | `0x005D10DBF313339C` |  | BOOL |  | [src/drivetrain.cpp:762](../riptide/src/drivetrain.cpp#L762) |
| `IS_SCREEN_FADING_OUT` | `0x184772FFFD0C6410` |  | BOOL |  | [src/drivetrain.cpp:762](../riptide/src/drivetrain.cpp#L762) |
| `POINT_CAM_AT_ENTITY` | `0xF8B2C59E03D79819` | int p0, Entity p1, Vector3 p2, BOOL p3 | void |  | [src/lab_hull.cpp:53](../riptide/src/lab_hull.cpp#L53) |
| `RENDER_SCRIPT_CAMS` | `0x1B6BD1B0CCD7EE98` | BOOL p0, BOOL p1, int p2, BOOL p3, BOOL p4, int p5 | void |  | [src/freecam.cpp:77](../riptide/src/freecam.cpp#L77) and 7 more |
| `SET_CAM_ACTIVE` | `0x9EC7FF3778D6A435` | int p0, BOOL p1 | void |  | [src/freecam.cpp:73](../riptide/src/freecam.cpp#L73) and 6 more |
| `SET_CAM_COORD` | `0x611B6219061182BE` | int p0, Vector3 p1, BOOL p2 | void |  | [src/freecam.cpp:66](../riptide/src/freecam.cpp#L66) and 6 more |
| `SET_CAM_FOV` | `0x77262BD6D89991A6` | int p0, float p1 | void |  | [src/freecam.cpp:68](../riptide/src/freecam.cpp#L68) and 6 more |
| `SET_CAM_ROT` | `0xF52878E69C20597E` | int p0, Vector3 p1, int p2, BOOL p3 | void |  | [src/freecam.cpp:67](../riptide/src/freecam.cpp#L67) and 6 more |
| `SHAKE_GAMEPLAY_CAM` | `0xAFADFAD6264CE4B9` | int p0, float p1 | void |  | [src/fun.cpp:1045](../riptide/src/fun.cpp#L1045) and 5 more |

## CLOCK

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_CLOCK_DAY_OF_MONTH` | `0x3ABB7F5A20D02869` |  | int |  | [src/lab.cpp:838](../riptide/src/lab.cpp#L838) |
| `GET_CLOCK_HOURS` | `0x3D4E6E6637D30DF7` |  | int |  | [src/engine_vicehook.cpp:210](../riptide/src/engine_vicehook.cpp#L210) |
| `GET_CLOCK_MINUTES` | `0x47DC2440B1E9DDCE` |  | int |  | [src/engine_vicehook.cpp:211](../riptide/src/engine_vicehook.cpp#L211) |
| `GET_CLOCK_MONTH` | `0x86154E53D2BB1703` |  | int |  | [src/lab.cpp:838](../riptide/src/lab.cpp#L838) |
| `GET_CLOCK_YEAR` | `0x73B5B7451EC9235D` |  | int |  | [src/lab.cpp:838](../riptide/src/lab.cpp#L838) |
| `PAUSE_CLOCK` | `0x6D40C881B2E5A6F3` | BOOL p0, BOOL p1 | void |  | [src/world.cpp:474](../riptide/src/world.cpp#L474) |
| `SET_CLOCK_DATE` | `0xA9D6BE1DFD52CF6D` | int p0, int p1, int p2 | void |  | [src/lab.cpp:839](../riptide/src/lab.cpp#L839) |
| `SET_CLOCK_TIME` | `0x04D21127C5AD3A60` | int p0, int p1, int p2, BOOL p3 | void |  | [src/lab.cpp:476](../riptide/src/lab.cpp#L476) and 1 more |
| `VI_GET_CLOCK_EPOCH_SECONDS` | `0xED1BC94D87027417` |  | int | kClockEpoch; VI_GET_CLOCK_EPOCH_SECONDS: the clock, seconds since 1970 | [src/weatherfix.cpp:82](../riptide/src/weatherfix.cpp#L82) |

## COLLECTABLE

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `_COLLECTABLE_GET_CATEGORY` | `0xE5A161098DA2AD0D` | Hash p0 | Hash | kCollCategory; _COLLECTABLE_GET_CATEGORY(item) -> its category, 0 unknown | [src/items.cpp:30](../riptide/src/items.cpp#L30) |
| `_COLLECTABLE_GET_NUM_FOUND` | `0xB2C37E9607C2C225` | Hash p0 | int | kCollFound; _COLLECTABLE_GET_NUM_FOUND(item) | [src/items.cpp:31](../riptide/src/items.cpp#L31) |
| `_COLLECTABLE_GET_SUBCATEGORY` | `0x99A897B09FAD4B21` | Hash p0 | Hash |  | [src/items.cpp:498](../riptide/src/items.cpp#L498) |
| `_COLLECTABLE_INCREMENT_NUM_FOUND` | `0x0C793668C159D1A9` | Hash p0, int p1 | void | kCollAddFound; _COLLECTABLE_INCREMENT_NUM_FOUND(item, n) | [src/items.cpp:32](../riptide/src/items.cpp#L32) |

## DLC

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_IS_LOADING_SCREEN_ACTIVE` | `0x6F9A64F38E2B40A7` |  | BOOL |  | [src/lab.cpp:456](../riptide/src/lab.cpp#L456) |

## ENTITY

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `APPLY_FORCE_TO_ENTITY` | `0xCCC0F63B0EA170A2` | Entity p0, int p1, Vector3 p2, Vector3 p3, int p4, BOOL p5, BOOL p6, BOOL p7, BOOL p8, BOOL p9 | void |  | [src/animals.cpp:173](../riptide/src/animals.cpp#L173) and 6 more |
| `APPLY_FORCE_TO_ENTITY_CENTER_OF_MASS` | `0xACCB24C8CE258313` | Entity p0, int p1, Vector3 p2, BOOL p3, BOOL p4, BOOL p5, BOOL p6 | void |  | [src/vehicles.cpp:177](../riptide/src/vehicles.cpp#L177) |
| `ATTACH_ENTITY_TO_ENTITY` | `0x54F86920946442C7` | Entity p0, Entity p1, int p2, Vector3 p3, Vector3 p4, BOOL p5, BOOL p6, BOOL p7, BOOL p8, int p9 | void |  | [src/hulk.cpp:350](../riptide/src/hulk.cpp#L350) and 2 more |
| `CLEAR_ENTITY_LAST_DAMAGE_ENTITY` | `0xB23102F044E65382` | Entity p0 | void | a flag from before it was in front of you doesn't count; the flag stays set otherwise | [src/engine_vicehook.cpp:300](../riptide/src/engine_vicehook.cpp#L300) and 2 more |
| `DELETE_ENTITY` | `0x42E65B68B32C7387` | Any p0 | void |  | [src/game.cpp:1345](../riptide/src/game.cpp#L1345) and 1 more |
| `DETACH_ENTITY` | `0x4071352C9B321629` | Entity p0, BOOL p1, BOOL p2 | void |  | [src/hulk.cpp:389](../riptide/src/hulk.cpp#L389) and 2 more |
| `DOES_ENTITY_EXIST` | `0xD1F0E9882BD42914` | Entity p0 | BOOL |  | [src/drivesense.cpp:66](../riptide/src/drivesense.cpp#L66) and 5 more |
| `DOES_ENTITY_HAVE_DRAWABLE` | `0x5650E9B5DFB780F2` | Entity p0 | BOOL | there, but not to be seen (up to half of a crowd) | [src/game.cpp:105](../riptide/src/game.cpp#L105) and 1 more |
| `DOES_ENTITY_HAVE_PHYSICS` | `0x4D5F4AE35AED4C0E` | Entity p0 | BOOL |  | [src/game.cpp:128](../riptide/src/game.cpp#L128) and 1 more |
| `FREEZE_ENTITY_POSITION` | `0x294E68AB82610485` | Entity p0, BOOL p1 | void | a hit can unfreeze it | [src/builder.cpp:365](../riptide/src/builder.cpp#L365) and 24 more |
| `GET_ENTITY_ALPHA` | `0xB050D415E44AFE9D` | Entity p0 | int |  | [src/lab.cpp:2054](../riptide/src/lab.cpp#L2054) |
| `GET_ENTITY_ATTACHED_TO` | `0x75A99B7EA928EC77` | Entity p0 | Entity |  | [src/spooner.cpp:1255](../riptide/src/spooner.cpp#L1255) |
| `GET_ENTITY_BONE_INDEX_BY_NAME` | `0x3893EDB145357016` | Entity p0, int p1 | int | GTA VI takes the name's hash | [src/drivetrain_tuning.h:173](../riptide/src/drivetrain_tuning.h#L173) and 4 more |
| `GET_ENTITY_COLLISION_DISABLED` | `0xF0BA562555D0522C` | Entity p0 | BOOL |  | [src/lab.cpp:2025](../riptide/src/lab.cpp#L2025) and 1 more |
| `GET_ENTITY_COORDS` | `0x6C660BB25792A0F9` | Entity p0, BOOL p1 | Vector3 | no head to aim at | [src/game.cpp:70](../riptide/src/game.cpp#L70) and 2 more |
| `GET_ENTITY_FORWARD_VECTOR` | `0xA44F6468DBED263F` | Entity p0 | Vector3 |  | [src/drivepilot.cpp:504](../riptide/src/drivepilot.cpp#L504) and 7 more |
| `GET_ENTITY_HEADING` | `0x91D0AAF83DCF226A` | Entity p0 | float |  | [src/game.cpp:132](../riptide/src/game.cpp#L132) and 1 more |
| `GET_ENTITY_HEALTH` | `0x158C3F087DC97878` | Entity p0 | int |  | [src/asplayer.cpp:79](../riptide/src/asplayer.cpp#L79) and 15 more |
| `GET_ENTITY_HEIGHT_ABOVE_GROUND` | `0x5F709C16F2C4A451` | Entity p0, BOOL p1 | float | too low to slam | [src/autodrive.cpp:388](../riptide/src/autodrive.cpp#L388) and 7 more |
| `GET_ENTITY_MAX_HEALTH` | `0x92E8F3C3EA28A89F` | Entity p0, BOOL p1 | int |  | [src/asplayer.cpp:56](../riptide/src/asplayer.cpp#L56) and 8 more |
| `GET_ENTITY_MODEL` | `0x6DEF2C9A2589560C` | Entity p0 | Hash | GET_ENTITY_MODEL | [src/game.cpp:18](../riptide/src/game.cpp#L18) and 4 more |
| `GET_ENTITY_POPULATION_TYPE` | `0x492847A4521D779D` | Entity p0 | Hash |  | [src/game.cpp:891](../riptide/src/game.cpp#L891) and 1 more |
| `GET_ENTITY_PROOFS` | `0x05EF7715930F2528` | Entity p0 | Hash |  | [src/grab.cpp:120](../riptide/src/grab.cpp#L120) and 1 more |
| `GET_ENTITY_ROTATION` | `0x3CD34B701F635079` | Entity p0, int p1 | Vector3 |  | [src/builder.cpp:309](../riptide/src/builder.cpp#L309) and 6 more |
| `GET_ENTITY_ROTATION_VELOCITY` | `0x9749C5EA51F1FB46` | Vector3 p0 | Vector3 | kTurnSpeed, kTurn; GET_ENTITY_ROTATION_VELOCITY | [src/drivepilot.cpp:26](../riptide/src/drivepilot.cpp#L26) and 1 more |
| `GET_ENTITY_SPEED` | `0x5ACC207E04945AEF` | Entity p0 | float | not while you're driving | [src/autodrive.cpp:375](../riptide/src/autodrive.cpp#L375) and 16 more |
| `GET_ENTITY_SPEED_VECTOR` | `0x95BE623A0D24F67E` | Vector3 p0, BOOL p1 | Vector3 | kSpeedVector, kSpeed; GET_ENTITY_SPEED_VECTOR; GET_ENTITY_SPEED_VECTOR, world space (the SDK types its first argument wrong) | [src/animals.cpp:143](../riptide/src/animals.cpp#L143) and 10 more |
| `GET_ENTITY_TYPE` | `0x5B994B1F68096953` | Entity p0 | Hash |  | [src/planeride.cpp:536](../riptide/src/planeride.cpp#L536) |
| `GET_ENTITY_UPRIGHT_VALUE` | `0xAE9F3C41A9C67419` | Entity p0 | float |  | [src/vehicles.cpp:173](../riptide/src/vehicles.cpp#L173) |
| `GET_IS_ANIMAL` | `0x0BAB99D665EFF0E3` | Entity p0 | BOOL |  | [src/animals.cpp:97](../riptide/src/animals.cpp#L97) |
| `GET_OFFSET_FROM_ENTITY_GIVEN_WORLD_COORDS` | `0xD3651963B68394E5` | Entity p0, Vector3 p1 | Vector3 |  | [src/drivetrain_tuning.h:176](../riptide/src/drivetrain_tuning.h#L176) and 6 more |
| `GET_OFFSET_FROM_ENTITY_IN_WORLD_COORDS` | `0x4F1ED7B7E7660CD7` | Entity p0, Vector3 p1 | Vector3 |  | [src/game.cpp:135](../riptide/src/game.cpp#L135) and 3 more |
| `GET_WORLD_POSITION_OF_ENTITY_BONE` | `0xCB97E35A7D305AF1` | Entity p0, int p1 | Vector3 |  | [src/drivetrain_tuning.h:175](../riptide/src/drivetrain_tuning.h#L175) and 6 more |
| `HAS_COLLISION_LOADED_AROUND_ENTITY` | `0xAD4630A3414E9FF6` | Entity p0 | BOOL |  | [src/teleport.cpp:132](../riptide/src/teleport.cpp#L132) |
| `HAS_ENTITY_BEEN_DAMAGED_BY_ANY_PED` | `0xD2AD278166CB163B` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:298](../riptide/src/engine_vicehook.cpp#L298) and 1 more |
| `HAS_ENTITY_BEEN_DAMAGED_BY_ENTITY` | `0xEEBC537984918413` | Entity p0, Entity p1, BOOL p2, BOOL p3 | BOOL |  | [src/engine_vicehook.cpp:299](../riptide/src/engine_vicehook.cpp#L299) and 2 more |
| `HAS_ENTITY_CLEAR_LOS_TO_ENTITY` | `0xD2DC5E5303200848` | Entity p0, Entity p1, BOOL p2, BOOL p3 | BOOL |  | [src/lab.cpp:771](../riptide/src/lab.cpp#L771) |
| `HAS_ENTITY_COLLIDED_WITH_ANYTHING` | `0x38B06F0020E78AE1` | Entity p0 | BOOL |  | [src/planeride.cpp:690](../riptide/src/planeride.cpp#L690) |
| `IS_ENTITY_AN_OBJECT` | `0x5C8A0210F5D85AB9` | Entity p0 | BOOL |  | [src/hitbox.cpp:354](../riptide/src/hitbox.cpp#L354) and 4 more |
| `IS_ENTITY_ATTACHED` | `0x40A63F48119529C5` | Entity p0 | BOOL |  | [src/hulk.cpp:286](../riptide/src/hulk.cpp#L286) and 2 more |
| `IS_ENTITY_ATTACHED_TO_ENTITY` | `0x6B68FAC1EAB5C3AD` | Entity p0, Entity p1 | BOOL |  | [src/hulk.cpp:700](../riptide/src/hulk.cpp#L700) and 2 more |
| `IS_ENTITY_A_MISSION_ENTITY` | `0xB24B442EEC7E6F09` | Entity p0 | BOOL |  | [src/notracker.cpp:243](../riptide/src/notracker.cpp#L243) and 3 more |
| `IS_ENTITY_A_PED` | `0xD225B15A307E896E` | Entity p0 | BOOL | an oversized model box (see drawOne) | [src/builder.cpp:462](../riptide/src/builder.cpp#L462) and 13 more |
| `IS_ENTITY_A_VEHICLE` | `0xA03313B33C26950B` | Entity p0 | BOOL |  | [src/builder.cpp:462](../riptide/src/builder.cpp#L462) and 12 more |
| `IS_ENTITY_DEAD` | `0x18AFB44582A4E077` | Entity p0 | BOOL | the game's death flow owns the character now: never despawned under it; a wreck: the touch code has it, unless a press counted as kicking it | [src/engine_vicehook.cpp:245](../riptide/src/engine_vicehook.cpp#L245) and 17 more |
| `IS_ENTITY_IN_AIR` | `0xB68DFF497791C813` | Entity p0 | BOOL |  | [src/animals.cpp:207](../riptide/src/animals.cpp#L207) and 13 more |
| `IS_ENTITY_IN_WATER` | `0x53BB98DC221A3EDA` | Entity p0 | BOOL |  | [src/animals.cpp:352](../riptide/src/animals.cpp#L352) and 3 more |
| `IS_ENTITY_STATIC` | `0x5F09479E79B97520` | Entity p0 | BOOL |  | [src/spooner.cpp:843](../riptide/src/spooner.cpp#L843) |
| `IS_ENTITY_TOUCHING_ENTITY` | `0xB3C37BDC65DCFB59` | Entity p0, Entity p1 | BOOL |  | [src/drivesense.cpp:179](../riptide/src/drivesense.cpp#L179) and 2 more |
| `IS_ENTITY_VISIBLE` | `0x805BFB3500369134` | Entity p0 | BOOL |  | [src/game.cpp:769](../riptide/src/game.cpp#L769) and 4 more |
| `RESET_ENTITY_ALPHA` | `0xB88626548BB4610B` | Entity p0 | void |  | [src/builder.cpp:425](../riptide/src/builder.cpp#L425) and 4 more |
| `SET_CAN_AUTO_VAULT_ON_ENTITY` | `0x057706287F9B98BB` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:268](../riptide/src/engine_vicehook.cpp#L268) |
| `SET_CAN_CLIMB_ON_ENTITY` | `0xF706C3B3DB512D59` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:259](../riptide/src/engine_vicehook.cpp#L259) |
| `SET_ENTITY_ALPHA` | `0xE2618458F20896D4` | Entity p0, int p1, BOOL p2 | void |  | [src/builder.cpp:368](../riptide/src/builder.cpp#L368) and 6 more |
| `SET_ENTITY_ANGULAR_VELOCITY` | `0x6C024422F1CAC1EA` | Entity p0, Vector3 p1 | void | or a limp body glides off standing up | [src/drivepilot.cpp:514](../riptide/src/drivepilot.cpp#L514) and 4 more |
| `SET_ENTITY_AS_MISSION_ENTITY` | `0xF7D1A79123E63D77` | Entity p0, BOOL p1, BOOL p2 | void | the addon's to keep or delete: the game doesn't despawn it; ours now: the game won't clean it up or reset it | [src/addons.cpp:1034](../riptide/src/addons.cpp#L1034) and 19 more |
| `SET_ENTITY_AS_NO_LONGER_NEEDED` | `0xE9D4698BB68E2D07` | Any p0 | void |  | [src/engine_vicehook.cpp:288](../riptide/src/engine_vicehook.cpp#L288) and 3 more |
| `SET_ENTITY_CAN_BE_DAMAGED` | `0x46F179E0F2F92ADD` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:282](../riptide/src/engine_vicehook.cpp#L282) and 5 more |
| `SET_ENTITY_CAN_BE_DAMAGED_BY_RELATIONSHIP_GROUP` | `0x79B61FEAF10E504E` | Entity p0, BOOL p1, Hash p2 | void |  | [src/engine_vicehook.cpp:301](../riptide/src/engine_vicehook.cpp#L301) |
| `SET_ENTITY_COLLISION` | `0xF6BAC47309907DF6` | Entity p0, BOOL p1, BOOL p2, BOOL p3 | void | crosshair couldn't find it | [src/builder.cpp:366](../riptide/src/builder.cpp#L366) and 14 more |
| `SET_ENTITY_COORDS` | `0xF9F5FD94F97BC258` | Entity p0, Vector3 p1, BOOL p2, BOOL p3, BOOL p4, BOOL p5, float p6 | void |  | [src/game.cpp:137](../riptide/src/game.cpp#L137) and 2 more |
| `SET_ENTITY_COORDS_NO_OFFSET` | `0x53E25C7ADC65CCAE` | Entity p0, Vector3 p1, BOOL p2, BOOL p3, BOOL p4, float p5 | void | in case the game moved it; back where you sat, not beside the car | [src/animals.cpp:434](../riptide/src/animals.cpp#L434) and 18 more |
| `SET_ENTITY_DYNAMIC` | `0x09931CBB0403BB8C` | Entity p0, BOOL p1 | void | kSetEntityDynamic; (entity, BOOL) | [src/fun.cpp:35](../riptide/src/fun.cpp#L35) and 6 more |
| `SET_ENTITY_HAS_GRAVITY` | `0x5EF7C058F31248D7` | Entity p0, BOOL p1 | void |  | [src/lab.cpp:2065](../riptide/src/lab.cpp#L2065) and 2 more |
| `SET_ENTITY_HEADING` | `0xBA3B9AE430D463F9` | Entity p0, float p1 | void | the vehicle create takes it; peds and objects keep theirs; face where you look | [src/addons.cpp:1035](../riptide/src/addons.cpp#L1035) and 16 more |
| `SET_ENTITY_HEALTH` | `0x742054EA53D89812` | Entity p0, int p1, Entity p2, BOOL p3, BOOL p4 | void | as Heal does | [src/asplayer.cpp:113](../riptide/src/asplayer.cpp#L113) and 9 more |
| `SET_ENTITY_INVINCIBLE` | `0x3BD903475A3C78C9` | Entity p0, BOOL p1 | void | God Mode keeps its own on; waiting under the map: in game the engine came out destroyed | [src/builder.cpp:367](../riptide/src/builder.cpp#L367) and 14 more |
| `SET_ENTITY_LOAD_COLLISION_FLAG` | `0x12B7F8D164611CE5` | Entity p0, BOOL p1 | void |  | [src/spooner.cpp:814](../riptide/src/spooner.cpp#L814) |
| `SET_ENTITY_LOD_DIST` | `0x58378840A04BF80F` | Entity p0, int p1 | void | seen from far away as it comes in | [src/fun.cpp:273](../riptide/src/fun.cpp#L273) and 1 more |
| `SET_ENTITY_MAX_HEALTH` | `0x7A68274AE9918309` | Entity p0, int p1 | void |  | [src/asplayer.cpp:110](../riptide/src/asplayer.cpp#L110) and 2 more |
| `SET_ENTITY_NO_COLLISION_ENTITY` | `0x7DDC3C721FC840F9` | Entity p0, Entity p1, BOOL p2 | void | they may touch again | [src/lab_hold.cpp:75](../riptide/src/lab_hold.cpp#L75) and 4 more |
| `SET_ENTITY_PROOFS` | `0x9076F4470511F663` | Entity p0, int p1, BOOL p2 | void |  | [src/grab.cpp:120](../riptide/src/grab.cpp#L120) and 1 more |
| `SET_ENTITY_ROTATION` | `0x0121BBE16337CEB2` | Entity p0, Vector3 p1, int p2, BOOL p3 | void |  | [src/builder.cpp:500](../riptide/src/builder.cpp#L500) and 12 more |
| `SET_ENTITY_VELOCITY` | `0x91692E90E3664484` | Entity p0, Vector3 p1 | void | feet down: the stomp lands here | [src/animals.cpp:437](../riptide/src/animals.cpp#L437) and 18 more |
| `SET_ENTITY_VISIBLE` | `0x37B27ED0E86B4B03` | Entity p0, BOOL p1 | void |  | [src/failsafe.cpp:468](../riptide/src/failsafe.cpp#L468) and 9 more |
| `SET_PED_AS_NO_LONGER_NEEDED` | `0xC9AB631CDA6A22BD` | Any p0 | void |  | [src/delivery.cpp:411](../riptide/src/delivery.cpp#L411) |
| `_GET_ENTITIES_NEAR_POINT` | `0xF9ACE1E1A64A83B4` | Vector3 p0, float p1, int p2, int p3 | int |  | [src/drivesense.cpp:61](../riptide/src/drivesense.cpp#L61) and 1 more |
| `_GET_IS_BIRD` | `0x9ED3B6563CB95AB9` | Entity p0 | BOOL |  | [src/animals.cpp:98](../riptide/src/animals.cpp#L98) |
| `_IS_ENTITY_FROZEN` | `0xA848BFF0F7C2B682` | Entity p0 | BOOL | bolted down (poles, signs): stays put | [src/sh_powers.cpp:1584](../riptide/src/sh_powers.cpp#L1584) and 2 more |

## FIRE

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `ADD_EXPLOSION` | `0x6256DACF8290A709` | Vector3 p0, int p1, float p2, BOOL p3, BOOL p4, float p5 | void | the bang (no damage) | [src/fun.cpp:59](../riptide/src/fun.cpp#L59) and 8 more |
| `ADD_EXPLOSION_WITH_USER_VFX` | `0xC5985661AC45DA60` | Vector3 p0, int p1, Hash p2, float p3, BOOL p4, BOOL p5, float p6 | void |  | [src/lab.cpp:2310](../riptide/src/lab.cpp#L2310) |
| `ADD_OWNED_EXPLOSION` | `0x9B2B2FE927B56E85` | Entity p0, Vector3 p1, int p2, float p3, BOOL p4, BOOL p5, float p6 | void |  | [src/hero.cpp:991](../riptide/src/hero.cpp#L991) |
| `GET_NUMBER_OF_FIRES_IN_RANGE` | `0x0519E1F7069E8439` | Vector3 p0, float p1 | int |  | [src/sh_powers.cpp:1575](../riptide/src/sh_powers.cpp#L1575) |
| `IS_ENTITY_ON_FIRE` | `0x31DA83C1E4283C8E` | Entity p0 | BOOL |  | [src/lab_hull.cpp:75](../riptide/src/lab_hull.cpp#L75) and 2 more |
| `START_ENTITY_FIRE` | `0x5BB297DD3B238BE7` | Entity p0, float p1, int p2, int p3 | void |  | [src/fun.cpp:274](../riptide/src/fun.cpp#L274) and 4 more |
| `START_SCRIPT_FIRE` | `0xFBAFC777947C9E81` | Vector3 p0, float p1, Any p2, float p3, int p4 | int | the Incendiary rounds' fire (weapons.cpp): it burns things | [src/fun.cpp:457](../riptide/src/fun.cpp#L457) and 4 more |
| `STOP_ENTITY_FIRE` | `0x3BF3E1677C6F8AE2` | Entity p0, BOOL p1, BOOL p2 | void |  | [src/fun.cpp:227](../riptide/src/fun.cpp#L227) and 1 more |
| `STOP_FIRE_IN_RANGE` | `0x42BDE8F724C70DB8` | Vector3 p0, float p1 | void |  | [src/sandbox.cpp:1443](../riptide/src/sandbox.cpp#L1443) and 1 more |

## GRAPHICS

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `ADD_PETROL_TRAIL_DECAL_INFO` | `0x2FC2D1758CCAB049` | Vector3 p0, float p1 | void |  | [src/flightfx.cpp:230](../riptide/src/flightfx.cpp#L230) and 1 more |
| `CLEAR_TIMECYCLE_MODIFIER` | `0x29CB6E04F1C0B50D` |  | void |  | [src/lab.cpp:848](../riptide/src/lab.cpp#L848) and 1 more |
| `DOES_PARTICLE_FX_LOOPED_EXIST` | `0x9E1770D5622A500A` | int p0 | BOOL |  | [src/lab_hull.cpp:309](../riptide/src/lab_hull.cpp#L309) and 1 more |
| `DRAW_LIGHT_WITH_RANGE` | `0xF206D80B2D261FB3` | Vector3 p0, int p1, int p2, int p3, float p4, float p5 | void | ~100 is dim, 1000 floods | [src/fun.cpp:546](../riptide/src/fun.cpp#L546) and 3 more |
| `END_PETROL_TRAIL_DECALS` | `0x6CC0C4A9F1ED9551` |  | void |  | [src/flightfx.cpp:230](../riptide/src/flightfx.cpp#L230) and 1 more |
| `GET_SCREEN_COORD_FROM_WORLD_COORD` | `0x3374F13934AF2850` | Vector3 p0, Any p1, Any p2 | BOOL |  | [src/game.cpp:28](../riptide/src/game.cpp#L28) and 2 more |
| `GET_TIMECYCLE_MODIFIER_INDEX` | `0x6C1D4C2C58FAC6BD` |  | int |  | [src/lab.cpp:846](../riptide/src/lab.cpp#L846) and 1 more |
| `REMOVE_DECAL` | `0xD14F4477B658DFAA` | int p0 | void |  | [src/flightfx.cpp:292](../riptide/src/flightfx.cpp#L292) and 1 more |
| `REMOVE_DECALS_IN_RANGE` | `0xFD6FD4BF7921A605` | Vector3 p0, float p1 | void |  | [src/flightfx.cpp:294](../riptide/src/flightfx.cpp#L294) and 2 more |
| `REMOVE_PARTICLE_FX` | `0x863676D6BA6A670A` | int p0, BOOL p1 | void |  | [src/flightfx.cpp:433](../riptide/src/flightfx.cpp#L433) and 3 more |
| `SET_PARTICLE_FX_LOOPED_EVOLUTION` | `0x4F05327FC98B0C76` | int p0, int p1, float p2, BOOL p3 | void |  | [src/flightfx.cpp:152](../riptide/src/flightfx.cpp#L152) |
| `SET_PARTICLE_FX_LOOPED_OFFSETS` | `0x36B017C42C5B56A0` | int p0, Vector3 p1, Vector3 p2 | void |  | [src/flightfx.cpp:129](../riptide/src/flightfx.cpp#L129) and 4 more |
| `SET_PARTICLE_FX_LOOPED_SCALE` | `0x672F6C48E561E3F2` | int p0, float p1 | void |  | [src/flightfx.cpp:175](../riptide/src/flightfx.cpp#L175) |
| `SET_PARTICLE_FX_NON_LOOPED_ALPHA` | `0x58FD9315175CA6C7` | float p0 | void |  | [src/flightfx.cpp:81](../riptide/src/flightfx.cpp#L81) |
| `SET_PARTICLE_FX_NON_LOOPED_COLOUR` | `0x9A885CA49F47A412` | float p0, float p1, float p2 | void |  | [src/flightfx.cpp:80](../riptide/src/flightfx.cpp#L80) |
| `SET_TIMECYCLE_MODIFIER_STRENGTH` | `0x3AB3C0C80248B363` | float p0 | void |  | [src/weather.cpp:124](../riptide/src/weather.cpp#L124) |
| `SET_TRANSITION_TIMECYCLE_MODIFIER` | `0x0B7E27F3006D85F6` | int p0, float p1 | void | kTcTransition; SET_TRANSITION_TIMECYCLE_MODIFIER(hash, seconds) | [src/lab.cpp:844](../riptide/src/lab.cpp#L844) and 1 more |
| `START_PETROL_TRAIL_DECALS` | `0xAFB0FFCEB90DB929` | int p0, float p1 | void |  | [src/flightfx.cpp:230](../riptide/src/flightfx.cpp#L230) and 1 more |
| `STOP_PARTICLE_FX_LOOPED` | `0xF774ECC4DD68F0C5` | int p0, BOOL p1 | void |  | [src/flightfx.cpp:53](../riptide/src/flightfx.cpp#L53) and 3 more |
| `USE_PARTICLE_FX_ASSET` | `0x3DCB22ED5EF24F80` | int p0 | void |  | [src/drivetrain_tuning.h:212](../riptide/src/drivetrain_tuning.h#L212) and 4 more |
| `_ADD_BLOOD_POOLS_FOR_PED` | `0x0C1416C020317316` | Entity p0 | void |  | [src/sh_powers.cpp:1008](../riptide/src/sh_powers.cpp#L1008) |

## HUD

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `DOES_BLIP_EXIST` | `0xBF7F4C4E327D05E8` | int p0 | BOOL | kExists | [src/engine_vicehook.cpp:547](../riptide/src/engine_vicehook.cpp#L547) and 1 more |
| `GET_BLIP_COORDS` | `0x684259FCDFE3CE68` | int p0 | Vector3 |  | [src/engine_vicehook.cpp:573](../riptide/src/engine_vicehook.cpp#L573) and 1 more |
| `GET_BLIP_FROM_ENTITY` | `0x4292902F92D3BE57` | Entity p0, Hash p1 | int |  | [src/lab.cpp:1357](../riptide/src/lab.cpp#L1357) |
| `IS_WAYPOINT_ACTIVE` | `0x3954A11BDFD4E440` |  | BOOL | the pair Teleport to Waypoint uses (tested in game) | [src/autodrive.cpp:102](../riptide/src/autodrive.cpp#L102) and 2 more |
| `REMOVE_BLIP` | `0xB8555AB50D3C3625` | Any p0 | void | kRemove; by pointer, as the lab's blipclear (a bare id would crash) | [src/delivery.cpp:299](../riptide/src/delivery.cpp#L299) and 2 more |
| `SET_BLIP_COORDS` | `0x1DC2B631B0098B0A` | int p0, Vector3 p1 | BOOL |  | [src/engine_vicehook.cpp:571](../riptide/src/engine_vicehook.cpp#L571) and 1 more |
| `SET_BLIP_SCALE` | `0x84D05DA82C78BBE9` | int p0, float p1 | BOOL |  | [src/engine_vicehook.cpp:565](../riptide/src/engine_vicehook.cpp#L565) and 1 more |
| `SET_BLIP_SPRITE` | `0xF812ADA38B08B2CD` | int p0, Hash p1, BOOL p2 | void | kSetSprite | [src/engine_vicehook.cpp:547](../riptide/src/engine_vicehook.cpp#L547) and 1 more |
| `SET_MINIMAP_FOW_REVEAL_COORDINATE` | `0xA99134918CCB7BFD` | Vector3 p0, Hash p1 | void |  | [src/lab.cpp:1338](../riptide/src/lab.cpp#L1338) and 1 more |

## INTERIOR

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_INTERIOR_FROM_ENTITY` | `0xA89B909E4BE89767` | Entity p0 | int | kInterior | [src/engine_vicehook.cpp:95](../riptide/src/engine_vicehook.cpp#L95) |
| `GET_ROOM_KEY_FROM_ENTITY` | `0x14AD5039F891B91F` | Entity p0 | Hash | kRoomKey | [src/engine_vicehook.cpp:96](../riptide/src/engine_vicehook.cpp#L96) |
| `IS_INTERIOR_SCENE` | `0xAF04EFE13F20E9E6` | Entity p0 | BOOL | kInteriorScene | [src/engine_vicehook.cpp:96](../riptide/src/engine_vicehook.cpp#L96) |
| `IS_VALID_INTERIOR` | `0xA6086093FE83E4CE` | int p0 | BOOL | kValidInterior | [src/engine_vicehook.cpp:95](../riptide/src/engine_vicehook.cpp#L95) |

## INVENTORY

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `INVENTORY_GET_CHILDREN_IN_SLOT_COUNT` | `0x60C53ABAFCC11B47` | int p0, Any p1, Hash p2 | int |  | [src/lab.cpp:1683](../riptide/src/lab.cpp#L1683) |
| `INVENTORY_GET_GUID_FROM_ITEMID` | `0xE7A37576779202C1` | int p0, Any p1, Hash p2, Hash p3, Any p4 | BOOL | kGuidFromItem, kInvGuidFromItem; INVENTORY_GET_GUID_FROM_ITEMID(inv, parent*, item, slot, out*); INVENTORY_GET_GUID_FROM_ITEMID | [src/inventory.cpp:17](../riptide/src/inventory.cpp#L17) and 4 more |
| `INVENTORY_GET_INVENTORY_ITEM` | `0x3B546F7668FF1710` | int p0, Any p1, Any p2, BOOL p3 | BOOL | kGetItem, kInvGetItem; INVENTORY_GET_INVENTORY_ITEM(inv, guid*, out*, BOOL); INVENTORY_GET_INVENTORY_ITEM | [src/inventory.cpp:18](../riptide/src/inventory.cpp#L18) and 4 more |
| `_INVENTORY_EQUIP_ITEM_WITH_GUID` | `0x7AD89F2F8CBCEE1D` | int p0, Any p1, BOOL p2, Hash p3 | int | kEquip; (inv, guid*, BOOL on, Hash reason) -> int | [src/lab.cpp:1031](../riptide/src/lab.cpp#L1031) and 1 more |
| `_INVENTORY_GET_INVENTORY_ID_FROM_PED` | `0x5C09919CEC2DCB5D` | Entity p0 | int | kInvFromPed, kInvIdFromPed, kGetInventoryId; INVENTORY::_INVENTORY_GET_INVENTORY_ID_FROM_PED; _INVENTORY_GET_INVENTORY_ID_FROM_PED | [src/carry.cpp:40](../riptide/src/carry.cpp#L40) and 7 more |
| `_INVENTORY_GET_INVENTORY_ITEM_CHILD` | `0xD4C7C4BB3265B7A0` | int p0, Any p1, int p2, Any p3 | BOOL | kGetChild, kInvGetChild; _INVENTORY_GET_INVENTORY_ITEM_CHILD(inv, guid*, index, out*); (inv, guid*, index, out*) -> BOOL | [src/inventory.cpp:19](../riptide/src/inventory.cpp#L19) and 3 more |
| `_INVENTORY_GET_INVENTORY_ITEM_COUNT_WITH_ITEMID` | `0x0368842118780FA2` | int p0, Hash p1, BOOL p2 | int | kCountWithItem; _INVENTORY_GET_INVENTORY_ITEM_COUNT_WITH_ITEMID(inv, item, bool) -> quantity | [src/items.cpp:33](../riptide/src/items.cpp#L33) and 2 more |
| `_INVENTORY_GET_INVENTORY_ITEM_EQUIPPED_IN_SLOT` | `0x4DA0A53541FEDA8E` | int p0, Any p1, Hash p2, int p3, Any p4 | BOOL |  | [src/lab.cpp:1685](../riptide/src/lab.cpp#L1685) |

## ITEMSET

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `CREATE_ITEMSET` | `0xCCDFF9A55E50E9F7` | BOOL p0 | int |  | [src/drivesense.cpp:57](../riptide/src/drivesense.cpp#L57) and 1 more |
| `DESTROY_ITEMSET` | `0xEFAB646D8ED43960` | int p0 | void |  | [src/drivesense.cpp:136](../riptide/src/drivesense.cpp#L136) |
| `GET_INDEXED_ITEM_IN_ITEMSET` | `0xF05489EDD8A5D1D3` | int p0, int p1 | int |  | [src/drivesense.cpp:65](../riptide/src/drivesense.cpp#L65) and 1 more |
| `GET_ITEMSET_SIZE` | `0x539FE756AA0D1C8A` | int p0 | int |  | [src/drivesense.cpp:62](../riptide/src/drivesense.cpp#L62) and 1 more |
| `IS_ITEMSET_VALID` | `0xAC10A3892CF89A2E` | int p0 | BOOL |  | [src/drivesense.cpp:57](../riptide/src/drivesense.cpp#L57) and 1 more |
| `_CLEAR_ITEMSET` | `0xF6411EB9DF5B40F1` | int p0 | void |  | [src/drivesense.cpp:59](../riptide/src/drivesense.cpp#L59) and 1 more |

## LAW

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `_SET_PED_LAW_BEHAVIOUR` | `0x0E8BD0B87E6522A1` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:484](../riptide/src/engine_vicehook.cpp#L484) |

## MAP

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `BLIP_ADD_FOR_COORDS` | `0x09692FFDAAB262AC` | Hash p0, Vector3 p1 | int | kAddForCoords | [src/engine_vicehook.cpp:546](../riptide/src/engine_vicehook.cpp#L546) and 1 more |
| `BLIP_ADD_FOR_ENTITY` | `0x2591839EDC08B3D0` | Hash p0, Entity p1, Hash p2, int p3, Vector3 p4, BOOL p5 | int |  | [src/delivery.cpp:354](../riptide/src/delivery.cpp#L354) and 1 more |
| `BLIP_ADD_MODIFIER` | `0x40E921D099D2C9B5` | int p0, Hash p1 | BOOL |  | [src/engine_vicehook.cpp:566](../riptide/src/engine_vicehook.cpp#L566) and 1 more |
| `BLIP_REMOVE_MODIFIER` | `0xC2873E904FA62842` | int p0, Hash p1 | BOOL |  | [src/lab.cpp:1406](../riptide/src/lab.cpp#L1406) |
| `RESET_MINIMAP_FOW` | `0x9388A28D14C34CC7` | Hash p0 | void |  | [src/lab.cpp:1328](../riptide/src/lab.cpp#L1328) |
|  | `0x432C7F795B63E048` | int p0, BOOL p1, BOOL p2 | BOOL |  | [src/lab.cpp:1395](../riptide/src/lab.cpp#L1395) |
|  | `0xB8122E322D15FD34` | int p0, BOOL p1, int p2 | BOOL | blipgrid colours STYLE ICON C1 C2 ... one blip per C with _BLIP_OVERRIDE_COLOUR(blip, 1, C) (0xB8122E322D15FD34) | [src/lab.cpp:74](../riptide/src/lab.cpp#L74) |
| `_BLIP_SET_STYLE` | `0x67B53D6E12269B48` | int p0, Hash p1 | BOOL |  | [src/lab.cpp:1409](../riptide/src/lab.cpp#L1409) |
| `_CLEAR_BLIP` | `0xD1E674FEFE46D735` | int p0 | BOOL |  | [src/lab.cpp:1514](../riptide/src/lab.cpp#L1514) |
| `_GET_WAYPOINT_COORDS` | `0x3C0878C4D64CF2F8` |  | Vector3 |  | [src/autodrive.cpp:103](../riptide/src/autodrive.cpp#L103) and 2 more |
| `_SET_MINIMAP_FOW_SHOULD_UPDATE` | `0x0815AC2C9CD55EF4` | BOOL p0, Hash p1 | void |  | [src/lab.cpp:1341](../riptide/src/lab.cpp#L1341) and 1 more |

## MISC

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `CLEAR_AREA` | `0x15882A4EC477D569` | Vector3 p0, float p1, int p2 | void |  | [src/settings.cpp:51](../riptide/src/settings.cpp#L51) and 1 more |
| `CLEAR_OVERRIDE_WEATHER` | `0x9001C33C7F5C670E` |  | void |  | [src/weather.cpp:489](../riptide/src/weather.cpp#L489) and 1 more |
| `CLEAR_WEATHER_TYPE_PERSIST` | `0xECE1B51627A201A3` |  | void | back into the cycle at that weather, or a cycle weather | [src/weather.cpp:490](../riptide/src/weather.cpp#L490) and 1 more |
| `FORCE_LIGHTNING_FLASH` | `0xAEF05F7FC9624A4D` |  | void |  | [src/weather.cpp:843](../riptide/src/weather.cpp#L843) |
| `GET_FRAME_TIME` | `0xEB31C3C7A18DFDD6` |  | float |  | [src/lab_hull.cpp:202](../riptide/src/lab_hull.cpp#L202) and 1 more |
| `GET_GAME_TIMER` | `0x582C0998B0981713` |  | int |  | [src/drivetrain.cpp:332](../riptide/src/drivetrain.cpp#L332) and 3 more |
| `GET_GROUND_Z_AND_NORMAL_FOR_3D_COORD` | `0x9CE61954D5D63565` | Vector3 p0, Any p1, Any p2 | BOOL |  | [src/game.cpp:1447](../riptide/src/game.cpp#L1447) |
| `GET_MODEL_DIMENSIONS` | `0x2FAB58182347222A` | Hash p0, Any p1, Any p2 | void | kGetModelDimensions; GET_MODEL_DIMENSIONS(model key, &min, &max); GET_MODEL_DIMENSIONS(model, &min, &max) | [src/hashspawn.cpp:36](../riptide/src/hashspawn.cpp#L36) and 7 more |
| `GET_NEXT_WEATHER_TYPE_HASH_NAME` | `0x09D5557CAEFDE2C9` |  | Hash |  | [src/weather.cpp:461](../riptide/src/weather.cpp#L461) and 1 more |
| `GET_PREV_WEATHER_TYPE_HASH_NAME` | `0x4358CD16B414BD51` |  | Hash |  | [src/weather.cpp:469](../riptide/src/weather.cpp#L469) |
| `GET_SNOW_LEVEL` | `0xBE41E8F6E1A28D8F` |  | float |  | [src/weather.cpp:203](../riptide/src/weather.cpp#L203) |
| `GET_WIND_SPEED` | `0xFBEEAF5B004818B1` |  | float |  | [src/weather.cpp:595](../riptide/src/weather.cpp#L595) |
| `SET_GRAVITY_LEVEL` | `0x469B4D7149A5CD26` | int p0 | void |  | [src/world.cpp:360](../riptide/src/world.cpp#L360) |
| `SET_RAIN` | `0xD97CF029E6C203FA` | float p0 | void | wrain LEVEL: -1 = the weather's; up to 0.9.1 the Rain list set this; hand it back too | [src/lab.cpp:849](../riptide/src/lab.cpp#L849) and 1 more |
| `SET_RANDOM_WEATHER_TYPE` | `0x1354C38D91A58041` | BOOL p0, BOOL p1 | void |  | [src/weather.cpp:499](../riptide/src/weather.cpp#L499) |
| `SET_TIME_SCALE` | `0xAF7AB7A9697D509F` | float p0 | void |  | [src/settings.cpp:47](../riptide/src/settings.cpp#L47) and 1 more |
| `SET_WEATHER_TYPE` | `0x01F6A4A5A6E8B0E5` | Hash p0, BOOL p1, BOOL p2, BOOL p3, float p4, BOOL p5, BOOL p6 | void | kSetWeather; How the game takes SET_WEATHER_TYPE (0x01F6A4A5A6E8B0E5, 7 cells), read from its handler in 1.0.2.1 | [src/lab.cpp:477](../riptide/src/lab.cpp#L477) and 3 more |
| `SET_WIND_SPEED` | `0x23FB56602FF3D27D` | float p0 | void |  | [src/weather.cpp:541](../riptide/src/weather.cpp#L541) |
| `SHOOT_SINGLE_BULLET_BETWEEN_COORDS` | `0x389F90D37989AB34` | Vector3 p0, Vector3 p1, int p2, BOOL p3, Hash p4, Entity p5, BOOL p6, float p7, BOOL p8 | void |  | [src/engine_vicehook.cpp:532](../riptide/src/engine_vicehook.cpp#L532) and 3 more |
|  | `0x445E49C55E96BD9E` | int p0, Any p1, Entity p2, int p3 | BOOL | Tried in game first and dropped (2026-12-07): the script call _0x445E49C55E96BD9E (only fills a look inventory), the | [src/wardrobe.cpp:1017](../riptide/src/wardrobe.cpp#L1017) |
|  | `0xA1AFF1EBFAAD1345` | int p0, int p1 | void | kSetSeason; (0xA1AFF1EBFAAD1345) the story never calls the right way: every save stays on early winter, the driest weather.; (season name hash, part name hash) -> 0x2370890 | [src/weatherfix.cpp:8](../riptide/src/weatherfix.cpp#L8) |
| `_FORCE_LIGHTNING_FLASH_AT_COORDS` | `0x2E86A683986BCAC8` | Vector3 p0 | void |  | [src/fun.cpp:216](../riptide/src/fun.cpp#L216) and 1 more |
| `_GET_FORCED_WEATHER` | `0x0A2C87B322A9F541` | Any p0, Any p1 | void | kForced | [src/settings.cpp:50](../riptide/src/settings.cpp#L50) and 1 more |
| `_GET_PED_FROM_INDEXED_ITEM` | `0xBF98232BC004EAAC` | int p0 | Entity |  | [src/hero.cpp:385](../riptide/src/hero.cpp#L385) |
| `_GET_VEHICLE_FROM_INDEXED_ITEM` | `0xE8C8E64C1A873751` | int p0 | Entity |  | [src/drivesense.cpp:65](../riptide/src/drivesense.cpp#L65) and 1 more |
| `_SET_WEATHER_TYPE_FROZEN` | `0x247EEB5028B53208` | BOOL p0 | void | kFrozen, kFreeze | [src/settings.cpp:49](../riptide/src/settings.cpp#L49) and 2 more |

## OBJECT

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `PLACE_OBJECT_ON_GROUND_PROPERLY` | `0x11DF055CA757AF15` | Entity p0, BOOL p1, BOOL p2 | BOOL | moved or tipped by hand: left so | [src/hashspawn.cpp:447](../riptide/src/hashspawn.cpp#L447) and 2 more |
| `SET_OBJECT_TINT_INDEX` | `0xACDB2FCC68E25FFA` | Entity p0, int p1 | void |  | [src/lab.cpp:2223](../riptide/src/lab.cpp#L2223) |
| `VI_CREATE_OBJECT_ASYNC` | `0xB5D931480F975EE7` | Any p0, Vector3 p1, BOOL p2, BOOL p3, Any p4, BOOL p5, BOOL p6, int p7, Any p8, int p9 | Any | kCreateObject | [src/spawn.cpp:29](../riptide/src/spawn.cpp#L29) |

## PAD

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `DISABLE_CONTROL_ACTION` | `0xF863094301664992` | int p0, Hash p1, BOOL p2 | void |  | [src/strike.cpp:108](../riptide/src/strike.cpp#L108) |
| `GET_CONTROL_NORMAL` | `0xACD84A9C13C36472` | int p0, Hash p1 | float |  | [src/drivetrain.cpp:177](../riptide/src/drivetrain.cpp#L177) |
| `GET_CONTROL_UNBOUND_NORMAL` | `0x13ADF63AA47B2F63` | int p0, Hash p1 | float |  | [src/drivetrain.cpp:186](../riptide/src/drivetrain.cpp#L186) |
| `IS_CONTROL_PRESSED` | `0x6A8DA5B50C5DE432` | int p0, Hash p1 | BOOL | joaat("INPUT_ATTACK") | [src/drivetrain.cpp:760](../riptide/src/drivetrain.cpp#L760) and 2 more |
| `SET_CONTROL_SHAKE` | `0xECA72F2AB74C7793` | int p0, int p1, int p2 | void |  | [src/planeride.cpp:611](../riptide/src/planeride.cpp#L611) and 2 more |
| `SET_CONTROL_VALUE_NEXT_FRAME` | `0x045C4FA1175DA798` | int p0, Hash p1, float p2 | BOOL |  | [src/hulk.cpp:681](../riptide/src/hulk.cpp#L681) |

## PATHFIND

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_APPROX_FLOOR_FOR_POINT` | `0xB0D1AE7ACC9AEE5C` | float p0, float p1 | float |  | [src/game.cpp:1492](../riptide/src/game.cpp#L1492) and 1 more |
| `GET_APPROX_HEIGHT_FOR_POINT` | `0x12754704D63DB404` | float p0, float p1 | float |  | [src/game.cpp:1491](../riptide/src/game.cpp#L1491) |
| `GET_CLOSEST_ROAD` | `0x5A8F016DECD0AD44` | Vector3 p0, float p1, BOOL p2, Any p3, Any p4, Any p5, Entity p6, BOOL p7 | BOOL | kClosestRoad | [src/drivesense.cpp:16](../riptide/src/drivesense.cpp#L16) |
| `GET_CLOSEST_VEHICLE_NODE_WITH_HEADING` | `0x34DBCCABDC3002B3` | Vector3 p0, Any p1, Any p2, int p3, float p4, BOOL p5 | BOOL | kClosestNode, kVehicleNode | [src/autodrive.cpp:62](../riptide/src/autodrive.cpp#L62) and 3 more |
| `GET_SAFE_COORD_FOR_PED` | `0x75BE663549E37178` | Vector3 p0, BOOL p1, Any p2, int p3 | BOOL | kSafeCoord | [src/teleport.cpp:147](../riptide/src/teleport.cpp#L147) |

## PED

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `APPLY_DAMAGE_TO_PED` | `0x29C0E72B968EA831` | Entity p0, int p1, int p2, Entity p3, BOOL p4, Hash p5 | void | (ped, damage, armour first, by, ?, weapon) | [src/animals.cpp:168](../riptide/src/animals.cpp#L168) and 2 more |
| `APPLY_PED_DAMAGE_PACK` | `0x7734F6C0B9206E78` | Entity p0, Hash p1, float p2, float p3 | void |  | [src/sh_powers.cpp:871](../riptide/src/sh_powers.cpp#L871) |
| `CAN_PED_IN_COMBAT_SEE_TARGET` | `0x9EF2F8DE152BD21C` | Entity p0, Entity p1 | BOOL |  | [src/engine_vicehook.cpp:486](../riptide/src/engine_vicehook.cpp#L486) |
| `CLEAR_RAGDOLL_BLOCKING_FLAGS` | `0x302FF5B42792EFE0` | Entity p0, Hash p1 | void |  | [src/player.cpp:929](../riptide/src/player.cpp#L929) |
| `DELETE_PED` | `0x066C9A3A33F10EBF` | Any p0 | void |  | [src/game.cpp:1343](../riptide/src/game.cpp#L1343) |
| `EXPLODE_PED_HEAD` | `0x5C72F0C5D2FA312C` | Entity p0, Hash p1 | void |  | [src/lab.cpp:2239](../riptide/src/lab.cpp#L2239) |
| `GET_CLOSEST_PED` | `0x58807E9B3CC54789` | Vector3 p0, float p1, BOOL p2, BOOL p3, Any p4, BOOL p5, BOOL p6, BOOL p7, BOOL p8 | BOOL |  | [src/game.cpp:1706](../riptide/src/game.cpp#L1706) and 1 more |
| `GET_COMBAT_FLOAT` | `0xFAF7F6F5AD20075E` | Entity p0, int p1 | float |  | [src/engine_vicehook.cpp:619](../riptide/src/engine_vicehook.cpp#L619) |
| `GET_CURRENT_TARGET_FOR_PED` | `0x6BFF5F4A3299015D` | Entity p0 | Entity |  | [src/engine_vicehook.cpp:473](../riptide/src/engine_vicehook.cpp#L473) |
| `GET_MELEE_TARGET_FOR_PED` | `0xED6802C6E75C1611` | Entity p0 | Entity |  | [src/grab.cpp:74](../riptide/src/grab.cpp#L74) and 2 more |
| `GET_PEDS_JACKER` | `0x93E1FB3064ED723C` | Entity p0 | Entity |  | [src/drivetrain.cpp:135](../riptide/src/drivetrain.cpp#L135) |
| `GET_PED_BONE_COORDS` | `0xBF1794B1E83F8039` | Entity p0, int p1, Vector3 p2 | Vector3 | ends a row of faults | [src/game.cpp:86](../riptide/src/game.cpp#L86) and 3 more |
| `GET_PED_BONE_INDEX` | `0x41A551CEC0BD72F7` | Entity p0, int p1 | int |  | [src/game.cpp:88](../riptide/src/game.cpp#L88) and 3 more |
| `GET_PED_COMBAT_MOVEMENT` | `0x03514C0A2156DBED` | Entity p0 | int |  | [src/engine_vicehook.cpp:621](../riptide/src/engine_vicehook.cpp#L621) |
| `GET_PED_CONFIG_FLAG` | `0x376D4AEC811ACEE7` | Entity p0, int p1 | BOOL |  | [src/asplayer.cpp:59](../riptide/src/asplayer.cpp#L59) |
| `GET_PED_GRAPPLE_STATE` | `0x68E5597FDCEE0EA2` | Entity p0 | int | 3 a move, 1 the hold, 4 the choke, 7 letting go, -1 none | [src/grab.cpp:73](../riptide/src/grab.cpp#L73) and 1 more |
| `GET_PED_GROUP_INDEX` | `0x4B18598A0E9D1ECC` | Entity p0 | Entity |  | [src/engine_vicehook.cpp:488](../riptide/src/engine_vicehook.cpp#L488) |
| `GET_PED_IS_BEING_GRAPPLED` | `0x4A74FBEAC42030DA` | Entity p0 | BOOL |  | [src/drivetrain.cpp:134](../riptide/src/drivetrain.cpp#L134) and 2 more |
| `GET_PED_IS_GRAPPLING` | `0xEE449C98F1661C40` | Entity p0 | BOOL |  | [src/grab.cpp:73](../riptide/src/grab.cpp#L73) and 1 more |
| `GET_PED_LAST_DAMAGE_BONE` | `0x42615B6328A69F09` | Entity p0, Any p1 | BOOL |  | [src/sh_powers.cpp:842](../riptide/src/sh_powers.cpp#L842) |
| `GET_PED_MONEY` | `0x45784518C096EBA4` | Entity p0 | Hash |  | [src/lab.cpp:1526](../riptide/src/lab.cpp#L1526) |
| `GET_PED_NEARBY_PEDS` | `0x8173B594DC070A03` | Entity p0, Any p1, int p2 | void |  | [src/game.cpp:26](../riptide/src/game.cpp#L26) and 2 more |
| `GET_PED_NEARBY_VEHICLES` | `0x05DEF27D30079634` | Entity p0, Any p1 | void |  | [src/game.cpp:27](../riptide/src/game.cpp#L27) and 1 more |
| `GET_PED_PARACHUTE_STATE` | `0x833686498630267D` | Entity p0 | int |  | [src/sh_powers.cpp:175](../riptide/src/sh_powers.cpp#L175) and 1 more |
| `GET_PED_RELATIONSHIP_GROUP_DEFAULT_HASH` | `0xE84E1C71BD022F0F` | Entity p0 | Hash |  | [src/asplayer.cpp:54](../riptide/src/asplayer.cpp#L54) and 1 more |
| `GET_PED_RELATIONSHIP_GROUP_HASH` | `0x9D26A0FB82422FB7` | Entity p0 | Hash |  | [src/asplayer.cpp:53](../riptide/src/asplayer.cpp#L53) and 2 more |
| `GET_PED_TO_PLAYER_WEAPON_DAMAGE_MODIFIER` | `0x6FC6758E4241EB7C` | Entity p0 | float | character): it said "no wardrobe" to Jason. #68 reported the armour with 0x6FC6758E4241EB7C, which the NativeDB names | [src/player.cpp:156](../riptide/src/player.cpp#L156) |
| `GET_RELATIONSHIP_BETWEEN_PEDS` | `0xF1508EDE145A52C5` | Entity p0, Entity p1 | Hash |  | [src/engine_vicehook.cpp:487](../riptide/src/engine_vicehook.cpp#L487) |
| `GET_VEHICLE_PED_IS_ENTERING` | `0x27C85A0306D96E51` | Entity p0, BOOL p1 | Entity |  | [src/notracker.cpp:228](../riptide/src/notracker.cpp#L228) and 1 more |
| `GET_VEHICLE_PED_IS_USING` | `0xE5D157829F6B52FE` | Entity p0, BOOL p1 | Entity |  | [src/engine_vicehook.cpp:372](../riptide/src/engine_vicehook.cpp#L372) and 4 more |
| `IS_PED_A_PLAYER` | `0x73934974EDACB3CB` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:307](../riptide/src/engine_vicehook.cpp#L307) and 5 more |
| `IS_PED_BEING_JACKED` | `0x20E676EC65B6801D` | Entity p0 | BOOL |  | [src/drivetrain.cpp:133](../riptide/src/drivetrain.cpp#L133) |
| `IS_PED_BEING_STEALTH_KILLED` | `0x2163A20D79C4DC10` | Entity p0 | BOOL |  | [src/sandbox.cpp:1735](../riptide/src/sandbox.cpp#L1735) |
| `IS_PED_CLIMBING` | `0xB74019DCAC1734B0` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:321](../riptide/src/engine_vicehook.cpp#L321) and 3 more |
| `IS_PED_DEAD_OR_DYING` | `0x7736AFC7CCE82124` | Entity p0, BOOL p1 | BOOL |  | [src/addons.cpp:2835](../riptide/src/addons.cpp#L2835) and 11 more |
| `IS_PED_DIVING` | `0x901064EEAAD847DB` | Entity p0 | BOOL |  | [src/player.cpp:601](../riptide/src/player.cpp#L601) |
| `IS_PED_FACING_PED` | `0xF5ABA55C28E9B624` | Entity p0, Entity p1, float p2 | BOOL |  | [src/engine_vicehook.cpp:475](../riptide/src/engine_vicehook.cpp#L475) |
| `IS_PED_FALLING` | `0x0E3B205C046D5EFD` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:319](../riptide/src/engine_vicehook.cpp#L319) and 8 more |
| `IS_PED_FALLING_OVER` | `0x79213F09C1A6D2FB` | Entity p0 | BOOL |  | [src/sandbox.cpp:1734](../riptide/src/sandbox.cpp#L1734) |
| `IS_PED_FLEEING` | `0xC7E07B7D44331FF4` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:361](../riptide/src/engine_vicehook.cpp#L361) and 1 more |
| `IS_PED_GETTING_INTO_A_VEHICLE` | `0xA8DDB87144F9D4D4` | Entity p0 | BOOL |  | [src/sandbox.cpp:1866](../riptide/src/sandbox.cpp#L1866) and 2 more |
| `IS_PED_GOING_INTO_COVER` | `0xC81A652A609A243A` | Entity p0 | int |  | [src/player.cpp:1628](../riptide/src/player.cpp#L1628) |
| `IS_PED_GROUP_MEMBER` | `0xCB98EE6E644FE1C7` | Entity p0, Entity p1, BOOL p2 | BOOL |  | [src/engine_vicehook.cpp:489](../riptide/src/engine_vicehook.cpp#L489) |
| `IS_PED_HUMAN` | `0x566D8862467FF9E2` | Entity p0 | BOOL |  | [src/animations.cpp:49](../riptide/src/animations.cpp#L49) and 10 more |
| `IS_PED_IN_ANY_VEHICLE` | `0xE2DA35F466854298` | Entity p0, BOOL p1, BOOL p2, BOOL p3 | BOOL | riders: the vehicle's label; riders go with their car | [src/delivery.cpp:403](../riptide/src/delivery.cpp#L403) and 15 more |
| `IS_PED_IN_COMBAT` | `0x9959D871B7A60E03` | Entity p0, Entity p1 | BOOL |  | [src/engine_vicehook.cpp:362](../riptide/src/engine_vicehook.cpp#L362) and 5 more |
| `IS_PED_IN_MELEE_COMBAT` | `0xE152AEA6B1DF64D3` | Entity p0 | BOOL |  | [src/asplayer.cpp:195](../riptide/src/asplayer.cpp#L195) and 5 more |
| `IS_PED_IN_PARACHUTE_FREE_FALL` | `0xF0E3EDFF82317425` | Entity p0 | BOOL |  | [src/player.cpp:935](../riptide/src/player.cpp#L935) and 1 more |
| `IS_PED_JUMPING` | `0xFF5F4068312543A6` | Entity p0 | BOOL | the jump never left the ground (blocked, cancelled) | [src/animals.cpp:470](../riptide/src/animals.cpp#L470) and 8 more |
| `IS_PED_MALE` | `0x8B7745B99260A055` | Entity p0 | BOOL |  | [src/player.cpp:305](../riptide/src/player.cpp#L305) and 1 more |
| `IS_PED_ON_ANY_BIKE` | `0x94C74948338D2A83` | Entity p0 | BOOL |  | [src/player.cpp:861](../riptide/src/player.cpp#L861) |
| `IS_PED_ON_FOOT` | `0x4C80A64DFE011982` | Entity p0 | BOOL | driving or riding: the calm after getting out starts here | [src/grab.cpp:255](../riptide/src/grab.cpp#L255) and 7 more |
| `IS_PED_ON_VEHICLE` | `0x8671A054988DD514` | Entity p0, BOOL p1 | BOOL |  | [src/sh_powers.cpp:1662](../riptide/src/sh_powers.cpp#L1662) and 1 more |
| `IS_PED_PERFORMING_MELEE_ACTION` | `0x0667F0282335E6E2` | Entity p0, int p1, Hash p2 | BOOL | IS_PED_RUNNING_MELEE_TASK never says so in this game | [src/strike.cpp:802](../riptide/src/strike.cpp#L802) |
| `IS_PED_RAGDOLL` | `0xA7E3A4AAB81B1688` | Entity p0 | BOOL | in a fight: into a ragdoll now, not next frame; already down | [src/animals.cpp:469](../riptide/src/animals.cpp#L469) and 12 more |
| `IS_PED_READY_TO_RENDER` | `0x273014C35F437051` | Entity p0 | BOOL |  | [src/game.cpp:128](../riptide/src/game.cpp#L128) and 2 more |
| `IS_PED_RUNNING_MELEE_TASK` | `0x72CA8A3B6BECD283` | Entity p0 | BOOL | kRunningMeleeTask; IS_PED_RUNNING_MELEE_TASK (ped) -> BOOL | [src/sh_powers.cpp:432](../riptide/src/sh_powers.cpp#L432) |
| `IS_PED_RUNNING_MOBILE_PHONE_TASK` | `0x7D0DA88AD501AD08` | Entity p0, BOOL p1 | BOOL |  | [src/drivetrain.cpp:139](../riptide/src/drivetrain.cpp#L139) and 2 more |
| `IS_PED_SHOOTING` | `0x32F80E5ECB9E97D7` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:56](../riptide/src/engine_vicehook.cpp#L56) and 3 more |
| `IS_PED_SWIMMING` | `0xED6A4B3D621CD89C` | Entity p0 | BOOL |  | [src/animals.cpp:296](../riptide/src/animals.cpp#L296) and 4 more |
| `IS_PED_USING_ANY_SCENARIO` | `0x7F07AEBCA854B5CF` | Entity p0, BOOL p1 | BOOL |  | [src/lab.cpp:942](../riptide/src/lab.cpp#L942) |
| `IS_PED_VAULTING` | `0x0A8CF4A1EE838F2E` | Entity p0 | BOOL |  | [src/engine_vicehook.cpp:329](../riptide/src/engine_vicehook.cpp#L329) and 1 more |
| `REGISTER_TARGET` | `0x05CB045DD0DA2651` | Entity p0, Entity p1, BOOL p2 | void |  | [src/engine_vicehook.cpp:472](../riptide/src/engine_vicehook.cpp#L472) |
| `REMOVE_PED_DEFENSIVE_AREA` | `0xEF8BAF568B2B1FD7` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:476](../riptide/src/engine_vicehook.cpp#L476) |
| `REMOVE_PED_FROM_GROUP` | `0x04EB943D128BFF80` | Entity p0 | void |  | [src/engine_vicehook.cpp:491](../riptide/src/engine_vicehook.cpp#L491) |
| `SET_BLOCKING_OF_NON_TEMPORARY_EVENTS` | `0x9268240B607556B2` | Entity p0, BOOL p1 | void | a human model on the same ped; don't let ambient reactions cancel the task | [src/animals.cpp:365](../riptide/src/animals.cpp#L365) and 12 more |
| `SET_COMBAT_FLOAT` | `0xBE1267E300BE4B4E` | Entity p0, int p1, float p2 | void |  | [src/engine_vicehook.cpp:609](../riptide/src/engine_vicehook.cpp#L609) |
| `SET_CREATE_RANDOM_COPS` | `0xFDB2AC92EFD1974D` | BOOL p0 | void |  | [src/world.cpp:359](../riptide/src/world.cpp#L359) |
| `SET_DRIVER_ABILITY` | `0xFBD03A3C4E6A0057` | Entity p0, float p1 | void | kDriverAbility | [src/autodrive.cpp:63](../riptide/src/autodrive.cpp#L63) and 1 more |
| `SET_DRIVER_AGGRESSIVENESS` | `0x35EFB1C358CE09F7` | Entity p0, float p1 | void | kDriverAggression | [src/autodrive.cpp:64](../riptide/src/autodrive.cpp#L64) |
| `SET_PED_ACCURACY` | `0xE2B62149851047A3` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:389](../riptide/src/engine_vicehook.cpp#L389) |
| `SET_PED_AS_GROUP_MEMBER` | `0x9A24CE4A60CB7F01` | Entity p0, Entity p1 | void |  | [src/engine_vicehook.cpp:490](../riptide/src/engine_vicehook.cpp#L490) |
| `SET_PED_CAN_BE_KNOCKED_OFF_VEHICLE` | `0xE4B883B7859ACA96` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:398](../riptide/src/engine_vicehook.cpp#L398) and 1 more |
| `SET_PED_CAN_RAGDOLL` | `0xA95AB1D54ED7C88F` | Entity p0, BOOL p1 | void | before the launch: the kick itself can tumble you | [src/builder.cpp:374](../riptide/src/builder.cpp#L374) and 12 more |
| `SET_PED_CAN_RAGDOLL_FROM_PLAYER_IMPACT` | `0x16F545DA2066C11A` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:394](../riptide/src/engine_vicehook.cpp#L394) and 2 more |
| `SET_PED_CAN_TELEPORT_TO_GROUP_LEADER` | `0x4C0DB9B8D1D0BDBF` | Entity p0, Entity p1, BOOL p2 | void |  | [src/engine_vicehook.cpp:492](../riptide/src/engine_vicehook.cpp#L492) |
| `SET_PED_COMBAT_ABILITY` | `0xC94D0257389DD3F2` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:600](../riptide/src/engine_vicehook.cpp#L600) |
| `SET_PED_COMBAT_ATTRIBUTES` | `0xF86A1FE660886B8C` | Entity p0, int p1, BOOL p2 | void | always fights; fights armed peds with its fists | [src/asplayer.cpp:136](../riptide/src/asplayer.cpp#L136) and 2 more |
| `SET_PED_COMBAT_MOVEMENT` | `0x65042FA8B2635EFF` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:601](../riptide/src/engine_vicehook.cpp#L601) |
| `SET_PED_COMBAT_RANGE` | `0x4DC1B684C39F98B8` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:602](../riptide/src/engine_vicehook.cpp#L602) |
| `SET_PED_CONFIG_FLAG` | `0x40BE3B9CE6EC01B3` | Entity p0, int p1, BOOL p2 | void |  | [src/asplayer.cpp:104](../riptide/src/asplayer.cpp#L104) |
| `SET_PED_DENSITY_MULTIPLIER_THIS_FRAME` | `0x20E10293D13ADD21` | float p0 | void |  | [src/world.cpp:522](../riptide/src/world.cpp#L522) |
| `SET_PED_DESIRED_HEADING` | `0xD557018F55A58131` | Entity p0, float p1 | void |  | [src/hero.cpp:288](../riptide/src/hero.cpp#L288) |
| `SET_PED_INTO_VEHICLE` | `0x61E3F9C208A4F29D` | Entity p0, Entity p1, int p2 | void |  | [src/delivery.cpp:350](../riptide/src/delivery.cpp#L350) and 6 more |
| `SET_PED_KEEP_TASK` | `0xF043FD1068E2C789` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:386](../riptide/src/engine_vicehook.cpp#L386) and 4 more |
| `SET_PED_MONEY` | `0x797B3E4A563769F1` | Entity p0, int p1 | void |  | [src/lab.cpp:1529](../riptide/src/lab.cpp#L1529) |
| `SET_PED_MOVE_RATE_OVERRIDE` | `0x5AF5C62EF7A407F0` | Entity p0, float p1 | void | the most the game takes | [src/lab.cpp:1727](../riptide/src/lab.cpp#L1727) and 2 more |
| `SET_PED_RELATIONSHIP_GROUP_DEFAULT_HASH` | `0xAE786617524C0DF9` | Entity p0, Hash p1 | void |  | [src/asplayer.cpp:92](../riptide/src/asplayer.cpp#L92) and 1 more |
| `SET_PED_RELATIONSHIP_GROUP_HASH` | `0x7D62226D37F58B53` | Entity p0, Hash p1 | void |  | [src/asplayer.cpp:91](../riptide/src/asplayer.cpp#L91) and 1 more |
| `SET_PED_SHOOT_RATE` | `0x66F8AD239EB25FDD` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:390](../riptide/src/engine_vicehook.cpp#L390) |
| `SET_PED_TARGET_LOSS_RESPONSE` | `0x67DC25B5F8FC46F8` | Entity p0, int p1 | void |  | [src/engine_vicehook.cpp:603](../riptide/src/engine_vicehook.cpp#L603) |
| `SET_RAGDOLL_BLOCKING_FLAGS` | `0x988D727BD996A138` | Entity p0, int p1 | void | bullet impacts, bumps | [src/engine_vicehook.cpp:397](../riptide/src/engine_vicehook.cpp#L397) and 1 more |
| `SET_RELATIONSHIP_BETWEEN_GROUPS` | `0xC8A5C85240DA1476` | int p0, Hash p1, Hash p2 | void |  | [src/engine_vicehook.cpp:51](../riptide/src/engine_vicehook.cpp#L51) |
| `SET_SCENARIO_PED_DENSITY_MULTIPLIER_THIS_FRAME` | `0x5E3FC76785AA9EBC` | float p0 | void |  | [src/world.cpp:523](../riptide/src/world.cpp#L523) |
| `VI_CREATE_PED_ASYNC` | `0x84FAC91ED5FE7B56` | Any p0, Vector3 p1, float p2, BOOL p3, BOOL p4, BOOL p5, Any p6, Any p7, int p8, BOOL p9, Entity p10, int p11 | Any | kCreatePed | [src/spawn.cpp:26](../riptide/src/spawn.cpp#L26) |
| `VI_GET_PED_VITAL` | `0x8A0D044446E8FB87` | Entity p0, int p1 | float |  | [src/player.cpp:171](../riptide/src/player.cpp#L171) |
| `VI_GET_PED_VITAL_MAX` | `0x9B2B5774602469A3` | Entity p0, int p1 | float |  | [src/player.cpp:109](../riptide/src/player.cpp#L109) |
| `VI_SET_PED_VITAL` | `0xC3357AF4A6E5DEC9` | Entity p0, float p1, int p2 | void |  | [src/player.cpp:110](../riptide/src/player.cpp#L110) |
| `WAS_PED_KILLED_BY_TAKEDOWN` | `0xC638CB8380F71D9F` | Entity p0 | BOOL |  | [src/sandbox.cpp:1736](../riptide/src/sandbox.cpp#L1736) |
|  | `0x3A50383585BB93AA` | Entity p0, int p1 | void |  | [src/player.cpp:168](../riptide/src/player.cpp#L168) |
| `_GET_PED_BRAWLING_STYLE` | `0xBBA013AE1394A641` | Entity p0 | Hash |  | [src/asplayer.cpp:57](../riptide/src/asplayer.cpp#L57) |
| `_GET_PED_COMBAT_ATTRIBUTE` | `0x91D61B1C33D4DFA6` | Entity p0, int p1 | BOOL |  | [src/asplayer.cpp:133](../riptide/src/asplayer.cpp#L133) and 1 more |
| `_GET_PED_GRAPPLER` | `0x9DD62CE82F48514A` | Entity p0 | Entity |  | [src/grab.cpp:74](../riptide/src/grab.cpp#L74) |
| `_GET_PED_GRAPPLE_STYLE` | `0xF0290C1C8AC4EA52` | Entity p0 | Hash |  | [src/grab.cpp:74](../riptide/src/grab.cpp#L74) |
| `_GET_PED_INTERACTION_PERSONALITY` | `0x4507736D2852C381` | Entity p0 | Hash |  | [src/asplayer.cpp:55](../riptide/src/asplayer.cpp#L55) |
| `_HAS_PED_BEEN_SHOVED_RECENTLY` | `0x9EC01035D60317DA` | Entity p0, int p1 | BOOL | kShovedRecently; (ped, int) -> BOOL | [src/sh_powers.cpp:431](../riptide/src/sh_powers.cpp#L431) |
| `_IS_PED_CLIMBING_LADDER` | `0x4972AD4AA69BCBDB` | Entity p0 | BOOL |  | [src/sh_powers.cpp:174](../riptide/src/sh_powers.cpp#L174) and 1 more |
| `_REMOVE_TARGET` | `0xC2735C01B8F8163D` | Entity p0, Entity p1 | void | guide name; RDR2's _REMOVE_TARGET(ped, targetPed) | [src/engine_vicehook.cpp:474](../riptide/src/engine_vicehook.cpp#L474) and 1 more |
| `_RESTORE_PED_STAMINA` | `0x76405DE098A97F2F` | Entity p0, float p1 | void |  | [src/player.cpp:1662](../riptide/src/player.cpp#L1662) and 1 more |
| `_SET_AMBIENT_PED_DENSITY_MULTIPLIER_THIS_FRAME` | `0x1DF591DA54F2AAC0` | float p0 | void | as gta6master holds it too | [src/world.cpp:524](../riptide/src/world.cpp#L524) |
| `_SET_PED_BRAWLING_STYLE` | `0xD7732A927457C33B` | Entity p0, Hash p1 | void | an animal keeps its own (Animal Controls) | [src/asplayer.cpp:97](../riptide/src/asplayer.cpp#L97) |
| `_SET_PED_HEALTH_CONFIG` | `0xFC4BC5C80947D031` | Entity p0, Hash p1 | void |  | [src/asplayer.cpp:100](../riptide/src/asplayer.cpp#L100) |
| `_SET_PED_INTERACTION_PERSONALITY` | `0xF8EFA055DB37D109` | Entity p0, Hash p1 | void |  | [src/asplayer.cpp:94](../riptide/src/asplayer.cpp#L94) |
| `_SET_PED_RAGDOLL_BONE_SCALE` | `0x703C39E53E856B33` | Entity p0, int p1, Vector3 p2 | void |  | [src/hero.cpp:992](../riptide/src/hero.cpp#L992) |

## PERSCHAR

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `VI_GET_PERSCHAR_CHARACTER_HASH` | `0xE14D40F7F7B2B95D` | Entity p0 | int | the ped's persistent story character (0xE14D40F7F7B2B95D: Jason or Lucia); VI_GET_PERSCHAR_CHARACTER_HASH | [src/bodyshape.cpp:1537](../riptide/src/bodyshape.cpp#L1537) and 3 more |
| `VI_GET_PERSISTENT_CHARACTER` | `0xCFF4391AEED220A9` | Hash p0 | Entity |  | [src/game.cpp:231](../riptide/src/game.cpp#L231) and 4 more |
| `_CREATE_PERSISTENT_CHARACTER` | `0x9A7C26AEB0891C98` | Hash p0 | Entity |  | [src/bodyshape.cpp:1541](../riptide/src/bodyshape.cpp#L1541) and 3 more |
| `_FORCE_DESPAWN_PERSCHAR` | `0x093C2D7884DFB077` | Entity p0 | void | _FORCE_DESPAWN_PERSCHAR | [src/game.cpp:589](../riptide/src/game.cpp#L589) |
| `_FORCE_SPAWN_PERSCHAR` | `0x88668B8DF3523C56` | Entity p0 | Entity |  | [src/game.cpp:477](../riptide/src/game.cpp#L477) and 2 more |
| `_GET_PERSCHAR_INDEX_FROM_PED_INDEX` | `0xC2AFEF69CD5E1C47` | Entity p0 | Entity |  | [src/game.cpp:227](../riptide/src/game.cpp#L227) |
| `_GET_PERSCHAR_MODEL_NAME` | `0x39FE8C2E5FF208F9` | Hash p0 | Hash |  | [src/game.cpp:296](../riptide/src/game.cpp#L296) |
| `_GET_PERSCHAR_OUTFIT` | `0x8213FCAC2369AA2B` | Hash p0 | Hash | kGetOutfit | [src/lab.cpp:1604](../riptide/src/lab.cpp#L1604) and 1 more |
| `_GET_PERSCHAR_PED_INDEX` | `0x9351E011CE38F58E` | Entity p0 | Entity |  | [src/bodyshape.cpp:1542](../riptide/src/bodyshape.cpp#L1542) and 6 more |
| `_IS_PERSISTENT_CHARACTER_DEAD` | `0x59F8BD2814674C73` | Entity p0 | BOOL |  | [src/game.cpp:1045](../riptide/src/game.cpp#L1045) |
| `_IS_PERSISTENT_CHARACTER_VALID` | `0x6ECCAA0C7FF20C03` | Entity p0 | BOOL |  | [src/game.cpp:474](../riptide/src/game.cpp#L474) and 1 more |
| `_REVIVE_PERSCHAR` | `0x687EADEAB6573D32` | Entity p0 | BOOL |  | [src/game.cpp:1047](../riptide/src/game.cpp#L1047) |
| `_SET_PERSCHAR_OUTFIT` | `0x12E2F421D207632D` | Hash p0, Hash p1 | void | kSetOutfit | [src/lab.cpp:1603](../riptide/src/lab.cpp#L1603) and 1 more |

## PHYSICS

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `ACTIVATE_PHYSICS` | `0x0F1DF8CF8EFCEE52` | Entity p0 | void | kActivatePhysics; (entity) | [src/fun.cpp:34](../riptide/src/fun.cpp#L34) and 6 more |
| `SET_DISABLE_BREAKING` | `0x9DF182A4A313E57B` | Entity p0, BOOL p1 | void |  | [src/spooner.cpp:1195](../riptide/src/spooner.cpp#L1195) |
| `SET_DISABLE_FRAG_DAMAGE` | `0xDE3E9304FE45C512` | Entity p0, BOOL p1 | void |  | [src/spooner.cpp:1196](../riptide/src/spooner.cpp#L1196) |

## PLAYER

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `CLEAR_PLAYER_WANTED_LEVEL` | `0x6D738559B1B46693` | Entity p0 | void |  | [src/lab.cpp:473](../riptide/src/lab.cpp#L473) and 2 more |
| `DISABLE_PLAYER_FIRING` | `0x2A060376D68F6D60` | Any p0, BOOL p1 | void |  | [src/builder.cpp:1303](../riptide/src/builder.cpp#L1303) and 1 more |
| `GET_ENTITY_PLAYER_IS_FREE_AIMING_AT` | `0xF47CF152597E83EE` | int p0, Any p1 | BOOL |  | [src/game.cpp:30](../riptide/src/game.cpp#L30) |
| `GET_MAX_WANTED_LEVEL` | `0x1D4867B52FB3052E` |  | int |  | [src/player.cpp:351](../riptide/src/player.cpp#L351) |
| `GET_PLAYERS_LAST_VEHICLE` | `0xF4F4E615D069188D` |  | Entity |  | [src/sandbox.cpp:60](../riptide/src/sandbox.cpp#L60) and 1 more |
| `GET_PLAYER_INDEX` | `0x26A8372BB81C7A4F` |  | int |  | [src/game.cpp:56](../riptide/src/game.cpp#L56) and 2 more |
| `GET_PLAYER_PED` | `0x2DFE46C8D8A0DAA1` | int p0 | Entity |  | [src/player_ped.h:23](../riptide/src/player_ped.h#L23) |
| `GET_PLAYER_TARGET_ENTITY` | `0x6637598F5199C222` | int p0, Any p1 | BOOL |  | [src/game.cpp:31](../riptide/src/game.cpp#L31) |
| `GET_PLAYER_WANTED_LEVEL` | `0xF6740262543ACD06` | Entity p0 | int | the ped, as ViceHook's own watch asks it; the SDK wrapper's signature is wrong | [src/addons.cpp:2838](../riptide/src/addons.cpp#L2838) and 4 more |
| `IS_PLAYER_FREE_AIMING` | `0xB41E31626C906982` | int p0 | BOOL |  | [src/camfov.cpp:197](../riptide/src/camfov.cpp#L197) and 5 more |
| `IS_PLAYER_PLAYING` | `0x93551A734004CA67` | int p0 | BOOL |  | [src/lab.cpp:455](../riptide/src/lab.cpp#L455) |
| `IS_SPECIAL_ABILITY_ACTIVE` | `0x82569A0F4E9DDC34` | Entity p0, int p1 | BOOL |  | [src/lab.cpp:1595](../riptide/src/lab.cpp#L1595) |
| `IS_SPECIAL_ABILITY_ENABLED` | `0xA062B76B21937A68` | Entity p0, int p1 | BOOL |  | [src/lab.cpp:1594](../riptide/src/lab.cpp#L1594) and 2 more |
| `PLAYER_PED_ID` | `0x6471F11FF69D8A77` |  | Entity |  | [src/game.cpp:55](../riptide/src/game.cpp#L55) and 2 more |
| `SET_ALL_RANDOM_PEDS_FLEE_THIS_FRAME` | `0xD0E214F52A3E6759` | Entity p0 | void |  | [src/world.cpp:526](../riptide/src/world.cpp#L526) |
| `SET_EVERYONE_IGNORE_PLAYER` | `0x76DA47ADCB9CF589` | Entity p0, BOOL p1 | void | kEveryoneIgnore | [src/player.cpp:33](../riptide/src/player.cpp#L33) |
| `SET_MAX_WANTED_LEVEL` | `0x11DC91E6D75B42D3` | int p0 | void | a 6 left by a 6-star chase: back to 5 | [src/lab.cpp:475](../riptide/src/lab.cpp#L475) and 1 more |
| `SET_PLAYER_MODEL` | `0x895CEAF912BFC7FF` | int p0, Hash p1, BOOL p2 | void |  | [src/lab.cpp:870](../riptide/src/lab.cpp#L870) and 1 more |
| `SET_POLICE_IGNORE_PLAYER` | `0x3CDC5451252F7504` | Entity p0, BOOL p1 | void | kPoliceIgnore | [src/player.cpp:33](../riptide/src/player.cpp#L33) |
| `VI_CHARGE_SPECIAL_ABILITY` | `0x8C63A2329E25363C` | Entity p0, int p1, float p2, BOOL p3, BOOL p4 | void |  | [src/outfitlive.cpp:144](../riptide/src/outfitlive.cpp#L144) and 1 more |
| `VI_GET_PLAYER_CHARACTER_HASH` | `0x6BB683FC651CCE47` | int p0 | int |  | [src/game.cpp:385](../riptide/src/game.cpp#L385) and 2 more |
| `VI_GET_PLAYER_SPECIAL_ABILITY_AMOUNT` | `0xCB46515410D66217` | Entity p0, int p1 | float | IS_SPECIAL_ABILITY_ENABLED, VI_CHARGE_..., VI_GET_..._AMOUNT | [src/outfitlive.cpp:144](../riptide/src/outfitlive.cpp#L144) and 1 more |
| `VI_GET_SECONDARY_PLAYER_PED` | `0xDA47D31E9BE29968` |  | Entity |  | [src/grab.cpp:145](../riptide/src/grab.cpp#L145) and 3 more |
| `VI_RAISE_PLAYER_WANTED_LEVEL` | `0x88C97E5E37D82C5F` | Entity p0, int p1 | void | only raises, hence the clear first | [src/lab.cpp:789](../riptide/src/lab.cpp#L789) and 1 more |
|  | `0x11826210DD9800F0` |  | BOOL | kOtherAvailable; scripthook-vi: _IS_OTHER_PROTAGONIST_AVAILABLE () -> BOOL (logged only) | [src/game.cpp:733](../riptide/src/game.cpp#L733) |
|  | `0x317FC19343F91A7B` | Entity p0 | BOOL | kReadyForSwitch; PLAYER::_IS_PROTAGONIST_PED_READY_FOR_SWITCH (Ped) -> BOOL; ready for a switch | [src/game.cpp:732](../riptide/src/game.cpp#L732) |
|  | `0x3F29BC097139E9E0` | int p0 | void | kGrade; back at once (the value stays), then set the matching grade with 0x3F29BC097139E9E0 (0 under 21, 1 under 61, 2 under 86 | [src/relationship.cpp:9](../riptide/src/relationship.cpp#L9) |
|  | `0x4FA3A918D3A62600` | Hash p0, float p1 | void | kSetScore, kSetTemperValue | [src/criminal.cpp:8](../riptide/src/criminal.cpp#L8) and 1 more |
|  | `0x6FD083FFCF8D1155` | Hash p0 | int | kGetProfile, kGetTemperLevel; 0x6FD083FFCF8D1155 (character) -> profile: 7 Professional (score > -11), 5 Hardened (> -41), 4 Violent (> -71) | [src/criminal.cpp:9](../riptide/src/criminal.cpp#L9) and 1 more |
|  | `0x8E7E5529D775CC9F` | int p0 | int | kGetCondition, kGetTemperCond; Gamen0ut, #55 (research/criminal): Irredeemable is the condition, not a score: 0x8E7E5529D775CC9F (character) reads it | [src/criminal.cpp:11](../riptide/src/criminal.cpp#L11) and 1 more |
|  | `0x90E741FD01D39097` |  | float | kGet; The game keeps the relationship as a value from 0 to 100 (read with 0x90E741FD01D39097) and sets it with | [src/relationship.cpp:4](../riptide/src/relationship.cpp#L4) |
|  | `0xA60F156AFF14261A` | int p0, BOOL p1 | void | group (0: police; -1: none); 0xA60F156AFF14261A(id, allowed) is a pursuit's evasion (missions turn it off for set | [src/player.cpp:498](../riptide/src/player.cpp#L498) |
|  | `0xB99BA0E3611EFFBB` | int p0, int p1 | void | kSetCondition, kSetTemperCond; 0xB99BA0E3611EFFBB (character, condition) sets it; 3 is Irredeemable, shown over the profile, and 0 takes it away | [src/criminal.cpp:12](../riptide/src/criminal.cpp#L12) and 1 more |
|  | `0xDBC5FD94E329B1B7` | int p0 | float | kGetScore, kGetTemperValue | [src/criminal.cpp:8](../riptide/src/criminal.cpp#L8) and 1 more |
|  | `0xE511D254B392363D` | int p0, int p1 | void | kSet; 0xE511D254B392363D (points, 0), but only inside the range the story allows at that moment: the relationship object | [src/relationship.cpp:5](../riptide/src/relationship.cpp#L5) |
|  | `0xF3C87E2F9F2FF6B1` |  | int |  | [src/metaped.cpp:411](../riptide/src/metaped.cpp#L411) and 1 more |
| `_SET_DISABLE_PLAYER_WANTED_LEVEL` | `0xC6E004E4798B2EC7` | Entity p0, BOOL p1 | void |  | [src/lab.cpp:474](../riptide/src/lab.cpp#L474) and 1 more |
| `_SET_MAX_WANTED_LEVEL_2` | `0xEA51341D15921F32` | int p0 | void |  | [src/player.cpp:339](../riptide/src/player.cpp#L339) |

## SHAPETEST

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_SHAPE_TEST_RESULT` | `0xAEF704E212175383` | int p0, Any p1, Any p2, Any p3, Any p4, BOOL p5 | Hash | kShapeResult, kGetShapeTestResult; GET_SHAPE_TEST_RESULT | [src/engine_vicehook.cpp:158](../riptide/src/engine_vicehook.cpp#L158) and 11 more |
| `START_EXPENSIVE_SYNCHRONOUS_SHAPE_TEST_LOS_PROBE` | `0x5CE1AA79C886F927` | Vector3 p0, Vector3 p1, int p2, Entity p3, int p4 | int | kShapeStart | [src/engine_vicehook.cpp:158](../riptide/src/engine_vicehook.cpp#L158) and 11 more |

## STATS

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `STAT_ID_GET_INT` | `0x37FD10C1898043D5` | Any p0, Any p1 | BOOL |  | [src/training_data.cpp:146](../riptide/src/training_data.cpp#L146) |
| `STAT_ID_IS_VALID` | `0xE368BC003B701E68` | Any p0 | BOOL |  | [src/training_data.cpp:146](../riptide/src/training_data.cpp#L146) |
| `STAT_ID_SET_INT` | `0x6A19A1115B220A20` | Any p0, int p1 | BOOL |  | [src/training_data.cpp:147](../riptide/src/training_data.cpp#L147) |

## STREAMING

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `CLEAR_FOCUS` | `0x1B6C104179335083` |  | void |  | [src/freecam.cpp:133](../riptide/src/freecam.cpp#L133) and 3 more |
| `HAS_MODEL_LOADED` | `0x622A2E49ED7C4747` | Hash p0 | BOOL |  | [src/game.cpp:24](../riptide/src/game.cpp#L24) |
| `HAS_NAMED_PTFX_ASSET_LOADED` | `0x6EC70A299A448D0D` | Hash p0 | BOOL |  | [src/drivetrain_tuning.h:191](../riptide/src/drivetrain_tuning.h#L191) and 3 more |
| `IS_MODEL_A_PED` | `0x292E82253C0F6216` | Hash p0 | BOOL |  | [src/game.cpp:19](../riptide/src/game.cpp#L19) and 1 more |
| `IS_MODEL_A_VEHICLE` | `0xD21824F5CAB09D98` | Hash p0 | BOOL |  | [src/game.cpp:20](../riptide/src/game.cpp#L20) and 1 more |
| `IS_MODEL_VALID` | `0xF848F103C6D37271` | Hash p0 | BOOL |  | [src/game.cpp:21](../riptide/src/game.cpp#L21) |
| `IS_PLAYER_SWITCH_IN_PROGRESS` | `0xAD6886E212DF34E0` |  | BOOL |  | [src/drivetrain.cpp:382](../riptide/src/drivetrain.cpp#L382) and 9 more |
| `REQUEST_ADDITIONAL_COLLISION_AT_COORD` | `0xAF2E76B07C5728E9` | Vector3 p0 | void |  | [src/game.cpp:1504](../riptide/src/game.cpp#L1504) |
| `REQUEST_COLLISION_AT_COORD` | `0x9D5FCC36F5C8DF0E` | Vector3 p0 | void |  | [src/game.cpp:1503](../riptide/src/game.cpp#L1503) and 2 more |
| `REQUEST_MODEL` | `0x9DB903CF05D701C5` | Hash p0, BOOL p1 | void |  | [src/game.cpp:23](../riptide/src/game.cpp#L23) |
| `REQUEST_NAMED_PTFX_ASSET` | `0x43F2B1700D4DCAC4` | Hash p0 | void |  | [src/drivetrain_tuning.h:193](../riptide/src/drivetrain_tuning.h#L193) and 3 more |
| `SET_FOCUS_ENTITY` | `0x70B42CF66AA5122A` | Entity p0 | void |  | [src/planeride.cpp:1396](../riptide/src/planeride.cpp#L1396) |
| `SET_FOCUS_POS_AND_VEL` | `0x99BABF1DDA091077` | Vector3 p0, Vector3 p1 | void | stream the world around the camera | [src/freecam.cpp:360](../riptide/src/freecam.cpp#L360) and 2 more |
| `SET_MODEL_AS_NO_LONGER_NEEDED` | `0xD742B065B5269106` | Hash p0 | void |  | [src/game.cpp:25](../riptide/src/game.cpp#L25) |

## TASK

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `CLEAR_PED_TASKS` | `0xE9500D321E10C3ED` | Entity p0, BOOL p1, BOOL p2 | void | not _IMMEDIATELY: that would pull you out of the seat | [src/animals.cpp:209](../riptide/src/animals.cpp#L209) and 9 more |
| `CLEAR_PED_TASKS_IMMEDIATELY` | `0x834CDF67555CB075` | Entity p0, BOOL p1, BOOL p2 | void | out of whatever the game had them doing (a car too); out of the seat at once, no exit animation | [src/animals.cpp:478](../riptide/src/animals.cpp#L478) and 15 more |
| `GET_PED_DESIRED_MOVE_BLEND_RATIO` | `0x357AEC127AE82B59` | Entity p0 | float |  | [src/lab.cpp:1743](../riptide/src/lab.cpp#L1743) |
| `IS_PED_ACTIVE_IN_SCENARIO` | `0x7D37D33C55ECA06B` | Entity p0, BOOL p1 | BOOL |  | [src/lab.cpp:943](../riptide/src/lab.cpp#L943) |
| `IS_PED_GETTING_UP` | `0x0D0FF113D58B1E2A` | Entity p0 | BOOL |  | [src/player.cpp:601](../riptide/src/player.cpp#L601) and 1 more |
| `IS_PED_RUNNING` | `0xE890D75D3AD79003` | Entity p0 | BOOL |  | [src/lab.cpp:1741](../riptide/src/lab.cpp#L1741) and 2 more |
| `IS_PED_SPRINTING` | `0xD3F03E97A81BA832` | Entity p0 | BOOL |  | [src/lab.cpp:1742](../riptide/src/lab.cpp#L1742) and 3 more |
| `IS_PED_WALKING` | `0xD464F8E521B3E7B4` | Entity p0 | BOOL |  | [src/lab.cpp:1741](../riptide/src/lab.cpp#L1741) and 2 more |
| `PED_HAS_USE_SCENARIO_TASK` | `0x37863328D6A1C331` | Entity p0 | BOOL |  | [src/lab.cpp:943](../riptide/src/lab.cpp#L943) |
| `SET_DRIVE_TASK_CRUISE_SPEED` | `0x82CE26F7A3647B42` | Entity p0, float p1 | void |  | [src/autodrive.cpp:191](../riptide/src/autodrive.cpp#L191) and 1 more |
| `SET_DRIVE_TASK_DRIVING_STYLE` | `0x827750982531E41C` | Entity p0, Hash p1 | void |  | [src/autodrive.cpp:209](../riptide/src/autodrive.cpp#L209) and 1 more |
| `SET_NEXT_DESIRED_MOVE_STATE` | `0xF8608BD96BB7A1E7` | Entity p0, float p1 | void | kSetNitrousLevel | [src/vehcustom.cpp:16](../riptide/src/vehcustom.cpp#L16) |
| `TASK_BARK` | `0xC94D0C0D7C403E07` | Entity p0, Entity p1, BOOL p2 | void |  | [src/animals.cpp:307](../riptide/src/animals.cpp#L307) |
| `TASK_BOAT_MISSION` | `0xED8319C0EA379FEC` | Entity p0, Entity p1, Entity p2, Entity p3, Vector3 p4, int p5, float p6, Hash p7, float p8, int p9 | void | kBoatMission | [src/autodrive.cpp:66](../riptide/src/autodrive.cpp#L66) |
| `TASK_CLIMB` | `0xBCAEED0E7626033D` | Entity p0, BOOL p1 | void |  | [src/engine_vicehook.cpp:459](../riptide/src/engine_vicehook.cpp#L459) |
| `TASK_COMBAT_ANIMAL_CHARGE_PED` | `0x30660C9711C55BEB` | Entity p0, Entity p1, Any p2, BOOL p3 | void |  | [src/animals.cpp:253](../riptide/src/animals.cpp#L253) |
| `TASK_COMBAT_ANIMAL_WARN` | `0x8499F169069F0C2A` | Entity p0, Entity p1, int p2 | void |  | [src/animals.cpp:308](../riptide/src/animals.cpp#L308) |
| `TASK_COMBAT_HATED_TARGETS` | `0x5D642A687E7D4A9E` | Entity p0, Vector3 p1, float p2, int p3, int p4, int p5, int p6, float p7 | void |  | [src/peds.cpp:361](../riptide/src/peds.cpp#L361) |
| `TASK_COMBAT_PED` | `0xF8453B7B0E991B7B` | Entity p0, Entity p1, Hash p2, int p3, int p4, int p5 | void |  | [src/engine_vicehook.cpp:431](../riptide/src/engine_vicehook.cpp#L431) and 7 more |
| `TASK_COWER` | `0x716F71EAC14E0161` | Entity p0, int p1, Entity p2, int p3 | void |  | [src/npc.cpp:241](../riptide/src/npc.cpp#L241) |
| `TASK_FLEE_PED` | `0x9202831602BAE8A5` | Entity p0, Entity p1, int p2, int p3 | void |  | [src/npc.cpp:217](../riptide/src/npc.cpp#L217) and 3 more |
| `TASK_FLY_TO_COORD` | `0x6258DFBD29303D2A` | Entity p0, float p1, Vector3 p2, BOOL p3, BOOL p4 | void |  | [src/animals.cpp:215](../riptide/src/animals.cpp#L215) |
| `TASK_FOLLOW_TO_OFFSET_OF_ENTITY` | `0xCA847381CFB51BD1` | Entity p0, Entity p1, Vector3 p2, float p3, int p4, float p5, BOOL p6, BOOL p7, BOOL p8, BOOL p9, BOOL p10 | void |  | [src/engine_vicehook.cpp:433](../riptide/src/engine_vicehook.cpp#L433) |
| `TASK_GO_STRAIGHT_TO_COORD` | `0xB0E190742894A84B` | Entity p0, float p1, float p2, float p3, float p4, Any p5, int p6, Any p7, float p8, float p9, int p10 | void |  | [src/lab.cpp:1716](../riptide/src/lab.cpp#L1716) |
| `TASK_GO_TO_COORD_ANY_MEANS` | `0x8705C177A43BB734` | Entity p0, Vector3 p1, float p2, Entity p3, BOOL p4, Hash p5, float p6 | void | kGoToCoord | [src/engine_vicehook.cpp:437](../riptide/src/engine_vicehook.cpp#L437) and 1 more |
| `TASK_HANDS_UP` | `0x865806EF0D154CE6` | Entity p0, int p1, Entity p2, int p3, int p4 | void |  | [src/npc.cpp:236](../riptide/src/npc.cpp#L236) and 1 more |
| `TASK_HELI_MISSION` | `0x785D414B252FD61E` | Entity p0, Entity p1, Entity p2, Entity p3, Vector3 p4, int p5, float p6, float p7, float p8, int p9, float p10, int p11, Vector3 p12, Vector3 p13 | void | kHeliMission | [src/autodrive.cpp:67](../riptide/src/autodrive.cpp#L67) |
| `TASK_JUMP` | `0xFB1F984EF51BF79E` | Entity p0, BOOL p1 | void |  | [src/animals.cpp:297](../riptide/src/animals.cpp#L297) and 2 more |
| `TASK_KNOCKED_OUT` | `0xF5B6A5D706FBD80F` | Entity p0, int p1, BOOL p2 | void | kTaskKnockedOut; (ped, float, BOOL permanently); (ped, float, BOOL permanently), as in hulk.cpp | [src/fun.cpp:33](../riptide/src/fun.cpp#L33) and 5 more |
| `TASK_LEAVE_ANY_VEHICLE` | `0xC090DDB8AFB2AB20` | Entity p0, int p1, int p2 | void |  | [src/engine_vicehook.cpp:467](../riptide/src/engine_vicehook.cpp#L467) and 1 more |
| `TASK_LEAVE_VEHICLE` | `0x5B6F41FD2C24319E` | Entity p0, Entity p1, int p2, Entity p3, Any p4, int p5 | void |  | [src/delivery.cpp:402](../riptide/src/delivery.cpp#L402) |
| `TASK_PLANE_MISSION` | `0xAB17C477DC8FC32E` | Entity p0, Entity p1, Entity p2, Entity p3, Vector3 p4, int p5, float p6, float p7, float p8, int p9, Vector3 p10, Vector3 p11 | void | kPlaneMission | [src/autodrive.cpp:68](../riptide/src/autodrive.cpp#L68) and 1 more |
| `TASK_PUT_PED_DIRECTLY_INTO_GRAPPLE` | `0x776285A45FA0C0DF` | int p0 | void | kStart; TASK_PUT_PED_DIRECTLY_INTO_GRAPPLE | [src/grab.cpp:46](../riptide/src/grab.cpp#L46) |
| `TASK_STAND_STILL` | `0x126CE6A66E641EC1` | Entity p0, int p1 | void |  | [src/builder.cpp:440](../riptide/src/builder.cpp#L440) and 4 more |
| `TASK_START_SCENARIO_AT_POSITION` | `0xCB50C32EB2E09E03` | Entity p0, Hash p1, Vector3 p2, float p3, int p4, BOOL p5, BOOL p6, int p7, float p8, BOOL p9 | void |  | [src/animations.cpp:38](../riptide/src/animations.cpp#L38) |
| `TASK_START_SCENARIO_IN_PLACE_HASH` | `0xEDD6EAB0ADB4ABC9` | Entity p0, Hash p1, int p2, BOOL p3, Hash p4, float p5, BOOL p6 | void |  | [src/animations.cpp:35](../riptide/src/animations.cpp#L35) and 2 more |
| `TASK_TURN_PED_TO_FACE_COORD` | `0xF53C7A8EE2256CF5` | Entity p0, Vector3 p1, int p2 | void | kFaceCoord | [src/engine_vicehook.cpp:437](../riptide/src/engine_vicehook.cpp#L437) |
| `TASK_VEHICLE_DRIVE_TO_COORD` | `0x9A6288581D5D55D0` | Entity p0, Entity p1, Vector3 p2, float p3, int p4, Hash p5, int p6, float p7, float p8 | void |  | [src/autodrive.cpp:208](../riptide/src/autodrive.cpp#L208) and 1 more |
| `TASK_VEHICLE_DRIVE_WANDER` | `0x62CC82FFB7FEBD6A` | Entity p0, Entity p1, float p2, Hash p3, BOOL p4 | void | kWander | [src/autodrive.cpp:65](../riptide/src/autodrive.cpp#L65) |
| `TASK_VEHICLE_MISSION_PED_TARGET` | `0x0EA29A856BABAD72` | Entity p0, Entity p1, Entity p2, int p3, float p4, Hash p5, float p6, float p7, BOOL p8 | void |  | [src/delivery.cpp:380](../riptide/src/delivery.cpp#L380) |
| `TASK_WANDER_STANDARD` | `0xD8B095E444631F88` | Entity p0, float p1, int p2 | void |  | [src/delivery.cpp:409](../riptide/src/delivery.cpp#L409) and 3 more |
|  | `0x028F05B3DB4CB0FA` | int p0, int p1 | void | SET_BLIP_PRIORITY (0x028F05B3DB4CB0FA, 169 script calls): the handler only queues {blip, priority} for the map. | [src/engine_vicehook.cpp:567](../riptide/src/engine_vicehook.cpp#L567) and 1 more |

## VEHICLE

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `DELETE_VEHICLE` | `0x73B58F071DF56F62` | Any p0 | void |  | [src/game.cpp:1344](../riptide/src/game.cpp#L1344) and 2 more |
| `EXPLODE_VEHICLE` | `0x13A896288A231261` | Entity p0, BOOL p1, BOOL p2, Entity p3 | void | unheard and unseen: it has to be a wreck too, or it would glide | [src/hero.cpp:351](../riptide/src/hero.cpp#L351) and 4 more |
| `GET_CLOSEST_VEHICLE` | `0xC9BAE7E4AD0BA2FC` | Vector3 p0, float p1, Hash p2, int p3 | Entity |  | [src/game.cpp:1742](../riptide/src/game.cpp#L1742) |
| `GET_PED_IN_VEHICLE_SEAT` | `0x8F49AC9944BF22DD` | Entity p0, int p1 | Entity |  | [src/autodrive.cpp:98](../riptide/src/autodrive.cpp#L98) and 10 more |
| `GET_VEHICLE_BODY_HEALTH` | `0x81CC3E91BDEEC47A` | Entity p0 | float |  | [src/hero.cpp:188](../riptide/src/hero.cpp#L188) and 5 more |
| `GET_VEHICLE_ENGINE_HEALTH` | `0xBC4DDF7E6F240053` | Entity p0 | float |  | [src/hero.cpp:494](../riptide/src/hero.cpp#L494) and 4 more |
| `GET_VEHICLE_PETROL_TANK_HEALTH` | `0x92AF6741E1A564CA` | Entity p0 | float |  | [src/lab_hull.cpp:75](../riptide/src/lab_hull.cpp#L75) and 3 more |
| `GET_VEHICLE_TRAILER_VEHICLE` | `0x613CF8BE307985DC` | Entity p0, Any p1 | BOOL |  | [src/hulk.cpp:288](../riptide/src/hulk.cpp#L288) |
| `IS_THIS_MODEL_A_BOAT` | `0xA48BC4EA86630383` | Hash p0 | BOOL |  | [src/game.cpp:22](../riptide/src/game.cpp#L22) |
| `IS_VEHICLE_ALARM_ACTIVATED` | `0xBADBA0A62170658B` | Entity p0 | BOOL |  | [src/vehicles.cpp:1139](../riptide/src/vehicles.cpp#L1139) |
| `IS_VEHICLE_DRIVEABLE` | `0xF09D8C864792D64E` | Entity p0, BOOL p1, BOOL p2 | BOOL |  | [src/lab_hull.cpp:74](../riptide/src/lab_hull.cpp#L74) |
| `IS_VEHICLE_ON_ALL_WHEELS` | `0xD69AB11FF2A2EE6A` | Entity p0 | BOOL | in the air; a helicopter can hang still in the air, and a plane can be slow | [src/drivepilot.cpp:539](../riptide/src/drivepilot.cpp#L539) and 1 more |
| `IS_VEHICLE_SEAT_FREE` | `0x355B131B1FAD3E4E` | Entity p0, int p1 | BOOL |  | [src/engine_vicehook.cpp:537](../riptide/src/engine_vicehook.cpp#L537) |
| `IS_VEHICLE_STOLEN` | `0x14E9193CDDCCA2CF` | Entity p0 | BOOL |  | [src/notracker.cpp:239](../riptide/src/notracker.cpp#L239) |
| `IS_VEHICLE_TYRE_BURST` | `0x0522993D57192214` | Entity p0, int p1, BOOL p2 | BOOL |  | [src/vehicles.cpp:228](../riptide/src/vehicles.cpp#L228) |
| `IS_VEHICLE_WINDOW_INTACT` | `0xC1FA4ED3F186EF59` | Entity p0, int p1 | BOOL |  | [src/lab_hull.cpp:439](../riptide/src/lab_hull.cpp#L439) and 1 more |
| `IS_VEHICLE_WRECKED` | `0x3F617F44825B0699` | Entity p0 | BOOL |  | [src/lab_hull.cpp:74](../riptide/src/lab_hull.cpp#L74) |
| `MODIFY_VEHICLE_TOP_SPEED` | `0x8B353295CA526C73` | Entity p0, float p1 | void |  | [src/settings.cpp:31](../riptide/src/settings.cpp#L31) and 1 more |
| `REMOVE_VEHICLE_WINDOW` | `0xEA0D220E8BA0EA5D` | Entity p0, int p1 | void |  | [src/hero.cpp:187](../riptide/src/hero.cpp#L187) and 3 more |
| `SET_AMBIENT_VEHICLE_RANGE_MULTIPLIER_THIS_FRAME` | `0xFA3FF61B2CBDA50C` | float p0 | void |  | [src/world.cpp:58](../riptide/src/world.cpp#L58) |
| `SET_DISABLE_VEHICLE_ENGINE_FIRES` | `0xD4F946A12EB911A0` | Entity p0, BOOL p1 | void |  | [src/planeride.cpp:506](../riptide/src/planeride.cpp#L506) |
| `SET_DISABLE_VEHICLE_PETROL_TANK_DAMAGE` | `0x5DFFE3EBA86A0418` | Entity p0, BOOL p1 | void |  | [src/planeride.cpp:506](../riptide/src/planeride.cpp#L506) and 1 more |
| `SET_DISABLE_VEHICLE_PETROL_TANK_FIRES` | `0xE64FB50048F67954` | Entity p0, BOOL p1 | void |  | [src/planeride.cpp:506](../riptide/src/planeride.cpp#L506) |
| `SET_PARKED_VEHICLE_DENSITY_MULTIPLIER_THIS_FRAME` | `0xC729E2B501205689` | float p0 | void |  | [src/world.cpp:519](../riptide/src/world.cpp#L519) |
| `SET_RANDOM_BOATS` | `0xB1C924780BB2BB92` | BOOL p0 | void |  | [src/world.cpp:61](../riptide/src/world.cpp#L61) |
| `SET_RANDOM_TRAINS` | `0x817D5675EEA93911` | BOOL p0 | void |  | [src/world.cpp:60](../riptide/src/world.cpp#L60) |
| `SET_RANDOM_VEHICLE_DENSITY_MULTIPLIER_THIS_FRAME` | `0x6F1E15F3E06E2BBB` | float p0 | void |  | [src/world.cpp:518](../riptide/src/world.cpp#L518) |
| `SET_VEHICLE_ALARM` | `0xAF1B44ADE11A2AB3` | Entity p0, BOOL p1 | void |  | [src/vehicles.cpp:717](../riptide/src/vehicles.cpp#L717) |
| `SET_VEHICLE_BODY_HEALTH` | `0x0D73985FAA33551B` | Entity p0, float p1 | void |  | [src/hero.cpp:189](../riptide/src/hero.cpp#L189) and 4 more |
| `SET_VEHICLE_CAN_BE_VISIBLY_DAMAGED` | `0x17EEABE3B407ECE5` | Entity p0, BOOL p1 | void |  | [src/hero.cpp:182](../riptide/src/hero.cpp#L182) and 3 more |
| `SET_VEHICLE_CAN_BREAK` | `0x4B9B99EE3A1262A6` | Entity p0, BOOL p1 | void |  | [src/vehicles.cpp:943](../riptide/src/vehicles.cpp#L943) |
| `SET_VEHICLE_CHEAT_POWER_INCREASE` | `0xAD41E5E73182066B` | Entity p0, float p1 | void |  | [src/settings.cpp:30](../riptide/src/settings.cpp#L30) and 1 more |
| `SET_VEHICLE_DENSITY_MULTIPLIER_THIS_FRAME` | `0x03D84ECC9F9C8B14` | float p0 | void |  | [src/world.cpp:517](../riptide/src/world.cpp#L517) |
| `SET_VEHICLE_DIRT_LEVEL` | `0x116EA2F58A73CB9F` | Entity p0, float p1 | void |  | [src/vehicles.cpp:926](../riptide/src/vehicles.cpp#L926) and 1 more |
| `SET_VEHICLE_DOORS_LOCKED` | `0xF8A2AA2669087595` | Entity p0, int p1 | void | kSetLockState; SET_VEHICLE_DOORS_LOCKED (vehicle, state) | [src/builder.cpp:370](../riptide/src/builder.cpp#L370) and 2 more |
| `SET_VEHICLE_DOOR_BROKEN` | `0x5E39287F699930DF` | Entity p0, int p1, BOOL p2 | void |  | [src/sh_powers.cpp:1114](../riptide/src/sh_powers.cpp#L1114) |
| `SET_VEHICLE_ENGINE_HEALTH` | `0x74B9AB107423A466` | Entity p0, float p1 | void | dented, not burning | [src/hero.cpp:365](../riptide/src/hero.cpp#L365) and 4 more |
| `SET_VEHICLE_ENGINE_ON` | `0x3465D18749B305EB` | Entity p0, BOOL p1, BOOL p2, BOOL p3 | void |  | [src/autodrive.cpp:175](../riptide/src/autodrive.cpp#L175) and 5 more |
| `SET_VEHICLE_EXPLODES_ON_HIGH_EXPLOSION_DAMAGE` | `0x989E1E5C5BFD6C63` | Entity p0, BOOL p1 | void |  | [src/sh_powers.cpp:1069](../riptide/src/sh_powers.cpp#L1069) |
| `SET_VEHICLE_FIXED` | `0x562E51A9867EED7D` | Entity p0 | void |  | [src/autodrive.cpp:541](../riptide/src/autodrive.cpp#L541) and 3 more |
| `SET_VEHICLE_FORWARD_SPEED` | `0x60ED09180606D50B` | Entity p0, float p1, BOOL p2 | void |  | [src/autodrive.cpp:379](../riptide/src/autodrive.cpp#L379) and 4 more |
| `SET_VEHICLE_HAS_BEEN_OWNED_BY_PLAYER` | `0x12C6863A44A5C057` | Entity p0, BOOL p1 | void |  | [src/vehicles.cpp:714](../riptide/src/vehicles.cpp#L714) |
| `SET_VEHICLE_IS_STOLEN` | `0x200DA36593CD037E` | Entity p0, BOOL p1 | void |  | [src/notracker.cpp:249](../riptide/src/notracker.cpp#L249) and 1 more |
| `SET_VEHICLE_ON_GROUND_PROPERLY` | `0xFE1F80AD8D9CCCDA` | Entity p0, BOOL p1, int p2, BOOL p3 | BOOL |  | [src/builder.cpp:434](../riptide/src/builder.cpp#L434) and 4 more |
| `SET_VEHICLE_PETROL_TANK_HEALTH` | `0x1C4136B3954D6E71` | Entity p0, float p1 | void |  | [src/hero.cpp:366](../riptide/src/hero.cpp#L366) and 3 more |
| `SET_VEHICLE_TYRES_CAN_BURST` | `0xCAEF901A142F5B16` | Entity p0, BOOL p1 | void |  | [src/vehicles.cpp:944](../riptide/src/vehicles.cpp#L944) and 1 more |
| `SET_VEHICLE_TYRE_FIXED` | `0xE96DF8FD94B93678` | Entity p0, int p1 | void |  | [src/vehicles.cpp:1533](../riptide/src/vehicles.cpp#L1533) and 1 more |
| `VI_CREATE_VEHICLE_ASYNC` | `0xE964952958DEF7B3` | Any p0, Any p1, Any p2, Any p3, Any p4, Any p5, Any p6, Any p7, Any p8, Any p9, Any p10, Any p11, Any p12, int p13 | Any | kCreateVehicle | [src/spawn.cpp:26](../riptide/src/spawn.cpp#L26) |
|  | `0x6B5AE56CDDA2D72A` | Entity p0, float p1 | void | kSetMinimum; _SET_MIN_PETROL_LEVEL_FRACTION 0x6B5AE56CDDA2D72A (vehicle, 0..1) the level can't drop below fraction x capacity | [src/fuel.cpp:6](../riptide/src/fuel.cpp#L6) |
|  | `0x8534B36C6846E0EF` | int p0, int p1 | BOOL | kSetLongLimit; INVENTORY::_SET_LONGARM_CARRY_LIMIT(int inventory, int limit) | [src/carry.cpp:41](../riptide/src/carry.cpp#L41) |
|  | `0x9D3825FF88C2ACF0` | Entity p0, Any p1, Any p2 | void | kRead; _GET_VEHICLE_PETROL_CAPACITY_AND_LEVEL 0x9D3825FF88C2ACF0 (vehicle, float* capacity, float* level) | [src/fuel.cpp:7](../riptide/src/fuel.cpp#L7) |
|  | `0xA10B60B3B7652E54` | int p0, Any p1 | BOOL | kInside; (item, out*) -> BOOL: the items in an item, same array layout | [src/vehpresets.cpp:33](../riptide/src/vehpresets.cpp#L33) |
|  | `0xAC7E989CA0303B7A` | int p0 | int | kModItemSlotNative, kItemSlot; (item) -> slot hash; (item) -> the slot it goes in | [src/vehmods.cpp:39](../riptide/src/vehmods.cpp#L39) and 1 more |
|  | `0xE0EF4FFB6A7C23C7` | Entity p0, BOOL p1 | void | kImmobilizerA; 0xE0EF4FFB6A7C23C7(vehicle, FALSE) clears immobilizer bit 13 (0x2000); (vehicle, BOOL): FALSE clears bit 13 | [src/nokey.cpp:10](../riptide/src/nokey.cpp#L10) |
|  | `0xEF7185CF3B34C7C6` | Entity p0, BOOL p1 | void | kImmobilizerB; 0xEF7185CF3B34C7C6(vehicle, FALSE) clears bit 12 (0x1000); (vehicle, BOOL): FALSE clears bit 12 | [src/nokey.cpp:11](../riptide/src/nokey.cpp#L11) |

## WATER

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_WATER_HEIGHT_NO_WAVES` | `0x5D9D3FC0230C96F5` | Vector3 p0, Any p1 | BOOL |  | [src/planeride.cpp:361](../riptide/src/planeride.cpp#L361) and 2 more |

## WEAPON

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
| `GET_BEST_PED_WEAPON` | `0x7477751D7B7C1671` | Entity p0, BOOL p1, BOOL p2 | Hash |  | [src/engine_vicehook.cpp:402](../riptide/src/engine_vicehook.cpp#L402) and 1 more |
| `GET_CURRENT_PED_WEAPON` | `0x465FE2ABC5781BB4` | Entity p0, Any p1, int p2, BOOL p3 | BOOL | GET_CURRENT_PED_WEAPON(ped, Hash*, int, bool); GET_CURRENT_PED_WEAPON | [src/animals.cpp:339](../riptide/src/animals.cpp#L339) and 4 more |
| `GET_MAX_AMMO` | `0x85DF36CC23E9EDD3` | Entity p0, Any p1, Hash p2 | BOOL | GET_MAX_AMMO(ped, int*, weapon) | [src/ammo.cpp:323](../riptide/src/ammo.cpp#L323) and 1 more |
| `GET_PED_AMMO_BY_TYPE` | `0xAA86B93EC62DDFCE` | Entity p0, Hash p1 | int |  | [src/engine_vicehook.cpp:416](../riptide/src/engine_vicehook.cpp#L416) |
| `GET_PED_AMMO_TYPE_FROM_WEAPON` | `0xCD94608B80152C74` | Entity p0, Hash p1 | Hash |  | [src/engine_vicehook.cpp:415](../riptide/src/engine_vicehook.cpp#L415) and 1 more |
| `GET_PED_WEAPON_GUID_AT_ATTACH_POINT` | `0xA71ADD9A96D61DDE` | Entity p0, int p1, int p2, BOOL p3 | BOOL | kGuidAtAttach; GET_PED_WEAPON_GUID_AT_ATTACH_POINT (ped, point, out*, BOOL) | [src/lab.cpp:1273](../riptide/src/lab.cpp#L1273) and 1 more |
| `GET_WEAPONTYPE_GROUP` | `0xAE6600DA1235EB35` | Hash p0 | Hash |  | [src/ammo.cpp:226](../riptide/src/ammo.cpp#L226) and 2 more |
| `HAS_PED_GOT_WEAPON` | `0x770BD74372134FD0` | Entity p0, Hash p1, int p2, BOOL p3 | BOOL |  | [src/animals.cpp:340](../riptide/src/animals.cpp#L340) and 2 more |
| `IS_PED_ARMED` | `0xF5C1568E3496F097` | Entity p0, int p1 | BOOL | 4: guns; no blade, gun or grenade: the button does something else then | [src/drivetrain.cpp:126](../riptide/src/drivetrain.cpp#L126) and 5 more |
| `IS_PED_CARRYING_WEAPON` | `0x2BD74AAD0D65E791` | Entity p0, Hash p1 | BOOL |  | [src/engine_vicehook.cpp:525](../riptide/src/engine_vicehook.cpp#L525) and 2 more |
| `IS_WEAPON_MELEE_WEAPON` | `0x2BDFBF256A6C7C23` | Hash p0 | BOOL |  | [src/sh_powers.cpp:1124](../riptide/src/sh_powers.cpp#L1124) |
| `IS_WEAPON_VALID` | `0xA30CCB4C6C838EE9` | Hash p0 | BOOL |  | [src/ammo.cpp:226](../riptide/src/ammo.cpp#L226) and 2 more |
| `MAKE_PED_DROP_WEAPON` | `0x1AFD2C98310B39A2` | Entity p0, BOOL p1, int p2, BOOL p3, BOOL p4 | Entity |  | [src/sh_powers.cpp:2095](../riptide/src/sh_powers.cpp#L2095) and 1 more |
| `SET_ALLOW_ANY_WEAPON_DROP` | `0x9827464987FCF387` | Entity p0, BOOL p1 | void |  | [src/sh_powers.cpp:1594](../riptide/src/sh_powers.cpp#L1594) |
| `SET_CURRENT_PED_WEAPON` | `0xAB6883F352096D4D` | Entity p0, Hash p1, BOOL p2, int p3, BOOL p4, BOOL p5, int p6 | void | Unarmed | [src/animals.cpp:349](../riptide/src/animals.cpp#L349) and 7 more |
| `SET_CURRENT_PED_WEAPON_BY_GUID` | `0xC2A86DC7ED046A01` | Entity p0, Any p1, BOOL p2, int p3, BOOL p4, BOOL p5, int p6 | void |  | [src/weapons.cpp:266](../riptide/src/weapons.cpp#L266) |
| `SET_PED_AMMO_BY_TYPE` | `0xEE189281A02E1E0F` | Entity p0, Hash p1, int p2, Hash p3 | void |  | [src/weapons.cpp:150](../riptide/src/weapons.cpp#L150) |
| `SET_PED_DROPS_WEAPONS_WHEN_DEAD` | `0xE2E62E57B89518D3` | Entity p0, int p1, BOOL p2 | void |  | [src/sh_powers.cpp:1593](../riptide/src/sh_powers.cpp#L1593) |
| `SET_PED_INFINITE_AMMO_CLIP` | `0x494358BE0455E1F9` | Entity p0, BOOL p1 | void |  | [src/weapons.cpp:1302](../riptide/src/weapons.cpp#L1302) |
| `VI_GIVE_ITEM_TO_PED_ASYNC` | `0xF6B90B9A3B4F8493` | Entity p0, Any p1, Any p2, Any p3, Any p4, Any p5, Any p6, Any p7, int p8 | Any |  | [src/settings.cpp:42](../riptide/src/settings.cpp#L42) and 1 more |
| `_GET_DEFAULT_UNARMED_WEAPON_HASH` | `0x12D191DEF700EF66` | Entity p0 | Hash |  | [src/asplayer.cpp:119](../riptide/src/asplayer.cpp#L119) and 3 more |
| `_GIVE_WEAPON_COLLECTION_TO_PED` | `0x338DA2FB7665FB50` | Entity p0, Hash p1, Hash p2 | void |  | [src/game.cpp:1886](../riptide/src/game.cpp#L1886) and 2 more |
| `_IS_WEAPON_THROWABLE` | `0xED257DEECF183E94` | Hash p0 | BOOL |  | [src/sh_powers.cpp:2046](../riptide/src/sh_powers.cpp#L2046) |
| `_REFILL_AMMO_IN_CURRENT_PED_WEAPON` | `0x543FAA0BF5D54848` | Entity p0 | BOOL |  | [src/weapons.cpp:898](../riptide/src/weapons.cpp#L898) |
| `_REMOVE_ALL_PED_AMMO` | `0x14344DEBE47C3F21` | Entity p0 | void |  | [src/engine_vicehook.cpp:421](../riptide/src/engine_vicehook.cpp#L421) |
| `_REMOVE_WEAPON_FROM_PED_BY_GUID` | `0x6E7EEB7AAE3C48EA` | Entity p0, Any p1, Hash p2 | int | kRemoveByGuid; _REMOVE_WEAPON_FROM_PED_BY_GUID (ped, guid*, reason); _REMOVE_WEAPON_FROM_PED_BY_GUID(ped, GUID*, reason) | [src/lab.cpp:1274](../riptide/src/lab.cpp#L1274) and 2 more |

## _UNNAMED

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
|  | `0x01905CE10F8F2159` | Entity p0, int p1 | BOOL | into it (0x01905CE10F8F2159, everything it wears), tied to the ped and built by the same routines as `dress`; the game's | [src/metaped.cpp:397](../riptide/src/metaped.cpp#L397) and 1 more |
|  | `0x07F708582FFBA237` | int p0, int p1, Any p2 | Hash | kStandardPreset; (kit, 0, 0) -> the kit's standard preset | [src/delivery.cpp:31](../riptide/src/delivery.cpp#L31) |
|  | `0x0AB768C90340657C` | int p0, Entity p1, BOOL p2, BOOL p3, BOOL p4 | BOOL | kChangePlayerPed; * CHANGE_PLAYER_PED is the unnamed native 0x0AB768C90340657C (int player, entity ped, bool, bool, bool) | [src/game.cpp:170](../riptide/src/game.cpp#L170) and 2 more |
|  | `0x0BD67FB8D7739376` | Entity p0, int p1, int p2, int p3 | BOOL | kSetKit; (car, kit, preset, flag): not understood, lab only | [src/delivery.cpp:32](../riptide/src/delivery.cpp#L32) |
|  | `0x0CDE8ACB5D22736D` | int p0 | int | kCharId; Character attributes: a lead's id (0x0CDE8ACB5D22736D), then get / set an attribute's base rank on it. The two | [src/training_data.cpp:149](../riptide/src/training_data.cpp#L149) |
|  | `0x115D54F1C14FDA93` | Entity p0 | BOOL | from _0x115D54F1C14FDA93 (with its own 6 categories) and three other places. flags 0x1D as tested in | [src/metaped.cpp:15](../riptide/src/metaped.cpp#L15) |
|  | `0x191BF9A5317725A0` | Hash p0, BOOL p1 | int |  | [src/wardrobe.cpp:5536](../riptide/src/wardrobe.cpp#L5536) |
|  | `0x20040CD6E8318D64` | Entity p0, float p1 | void | kNitrousCapacity; (vehicle, 0..1), _OVERRIDE_NITROUS_CAPACITY 0x20040CD6E8318D64 (vehicle, capacity). A car without nitrous | [src/vehcustom.cpp:17](../riptide/src/vehcustom.cpp#L17) |
|  | `0x27AF2B2CB362AC7B` | Entity p0, float p1 | void | kSetLevel; _SET_PETROL_LEVEL_FRACTION 0x27AF2B2CB362AC7B (vehicle, 0..1) every tank = fraction x capacity | [src/fuel.cpp:5](../riptide/src/fuel.cpp#L5) |
|  | `0x33E80177B03DA5B6` | Entity p0, Any p1, int p2, BOOL p3 | BOOL | kWearNative; then the game's script command _0x33E80177B03DA5B6 (Ped, key bytes 0-7, key bytes 8-11, TRUE): it finds the ped; The game's script commands for one piece (0.10.0): _0x33E80177B03DA5B6 (Ped, key lo, key hi, BOOL) -> BOOL puts a loaded | [src/metaped.cpp:37](../riptide/src/metaped.cpp#L37) |
|  | `0x37A6A63FE57FA549` | BOOL p0 | void | u8: set by native 0x37A6A63FE57FA549 (an activity or mission) | [src/weatherfix.cpp:56](../riptide/src/weatherfix.cpp#L56) |
|  | `0x5841BD5608DDAE5F` | int p0, Entity p1, Vector3 p2, Vector3 p3, float p4, BOOL p5, BOOL p6, BOOL p7, BOOL p8, int p9 | int |  | [src/lab_hull.cpp:308](../riptide/src/lab_hull.cpp#L308) and 1 more |
|  | `0x5BEA2E0B99571F5A` | Hash p0, int p1 | int | kAttrGet | [src/training_data.cpp:152](../riptide/src/training_data.cpp#L152) |
|  | `0x5F92584040AFFA8B` | Entity p0, int p1 | int | kGetPart, kGetSlot; named slots (research\paint\NOTES.md). The game's scripts read a slot with 0x5F92584040AFFA8B (vehicle, slot) -> item | [src/lab.cpp:1230](../riptide/src/lab.cpp#L1230) and 3 more |
|  | `0x62918CED7CBC0752` | int p0, Entity p1, int p2, int p3, BOOL p4 | int | kSetAttached; blipset attach TARGET [STYLE] [P3] [P4] _BLIP_SET_ATTACHED_ENTITY (0x62918CED7CBC0752): pin the last blip to ped / veh / me | [src/engine_vicehook.cpp:546](../riptide/src/engine_vicehook.cpp#L546) and 1 more |
|  | `0x6641A3E95C5A9BCF` | Entity p0, int p1 | void | kApply; 0x6641A3E95C5A9BCF _APPLY_VEHICLE_PRESET_BY_HASH (vehicle, preset): kit, parts and livery of that preset | [src/vehpresets.cpp:13](../riptide/src/vehpresets.cpp#L13) |
|  | `0x6A3A984C13B3B0E7` | Entity p0 | BOOL | kNitrousActive | [src/vehcustom.cpp:35](../riptide/src/vehcustom.cpp#L35) |
|  | `0x8D7FC24751107432` | int p0 | void |  | [src/metaped.cpp:415](../riptide/src/metaped.cpp#L415) and 1 more |
|  | `0x98DF1D7AC33CD18C` | int p0, Vector3 p1, Vector3 p2, float p3, BOOL p4, BOOL p5, BOOL p6, BOOL p7, int p8 | int | kLoopedAt | [src/flightfx.cpp:42](../riptide/src/flightfx.cpp#L42) and 3 more |
|  | `0x9C2D28FB1F9C1F71` | int p0, Any p1 | BOOL | kRecordCar; (record id, out*) -> BOOL: +0x00 GUID, +0x10 kit, +0x14 preset | [src/delivery.cpp:30](../riptide/src/delivery.cpp#L30) |
|  | `0xA94B764BC661FD57` | Entity p0, Any p1 | void | kItemsOn; 0xA94B764BC661FD57 _GET_MOD_ITEMS_ON_VEHICLE (vehicle, out*): the parts fitted now (same array layout) | [src/vehpresets.cpp:14](../riptide/src/vehpresets.cpp#L14) |
|  | `0xAEF262DAD70A4BA1` | int p0, Vector3 p1, Vector3 p2, float p3, BOOL p4, BOOL p5, BOOL p6, BOOL p7, int p8 | int | kOnceAt | [src/flightfx.cpp:43](../riptide/src/flightfx.cpp#L43) and 3 more |
|  | `0xBAF45734DD937C4E` | Entity p0, int p1 | void | kRemovePart, kRemove; 0xBAF45734DD937C4E (vehicle, item) with each tracker item and the slot name "tracker"; (vehicle, item): the game scripts take trackers off with it | [src/lab.cpp:1243](../riptide/src/lab.cpp#L1243) and 4 more |
|  | `0xC16C62D9131B10A7` | Entity p0, Any p1 | void | kPossible; 0xC16C62D9131B10A7 _GET_POSSIBLE_PRESETS_FOR_VEHICLE (vehicle, out*): the presets of the car's current kit, as the | [src/vehpresets.cpp:10](../riptide/src/vehpresets.cpp#L10) |
|  | `0xC4A66B60B1AB2291` | Entity p0, int p1 | BOOL |  | [src/wardrobe.cpp:5540](../riptide/src/wardrobe.cpp#L5540) |
|  | `0xC6083B9EAAA46238` | Entity p0, int p1, BOOL p2 | int | Natives (1.0.2.1, from #348's reading of the executable): 0xC6083B9EAAA46238 returns the ped's pursuit id for a law | [src/player.cpp:497](../riptide/src/player.cpp#L497) |
|  | `0xC9441974E6FA0BD7` | int p0, int p1, int p2 | void | kAttrSet; PR #160; muscle 29, weight 14, the character keys and the setter 0xC9441974E6FA0BD7, from Syarx's PR #100 (after | [src/training_data.cpp:9](../riptide/src/training_data.cpp#L9) |
|  | `0xCAC43A3DF62352DD` | Entity p0 | BOOL | kHasNitrous | [src/vehcustom.cpp:16](../riptide/src/vehcustom.cpp#L16) |
|  | `0xCB938A84ADA7AA53` | Entity p0, int p1, Any p2, int p3 | Any | Not used: _ADD_INVENTORY_ITEM_TO_PED (0xCB938A84ADA7AA53, VISE's ped, item, slot, reason): it faulted in game | [src/weapons.cpp:1082](../riptide/src/weapons.cpp#L1082) |
|  | `0xCC9674C536710C5C` | int p0, Any p1, Any p2, Any p3 | BOOL | kPaintRgbNative; The colour the game gives an item (its paint RGB native, 0xCC9674C536710C5C): false when it has none (not a colour).; (item, int* r, int* g, int* b) -> bool | [src/kerosene.h:313](../riptide/src/kerosene.h#L313) and 1 more |
|  | `0xD46FFD61197283D9` | int p0, float p1, float p2 | BOOL |  | [src/lab.cpp:1398](../riptide/src/lab.cpp#L1398) |
|  | `0xD91AA37E72B91618` | Entity p0, int p1 | void | kTakeOffNative; _0xD91AA37E72B91618 (Ped, item) is the script command that takes an item off (0x019E50C0, by the item's hash).; piece on; _0xD91AA37E72B91618 (Ped, item) takes an item off. | [src/metaped.cpp:40](../riptide/src/metaped.cpp#L40) |
|  | `0xDB107A3FA834D989` | int p0, Vector3 p1, Entity p2, Vector3 p3, float p4, float p5, float p6, float p7, float p8, float p9, float p10, float p11, BOOL p12, BOOL p13, BOOL p14, BOOL p15, BOOL p16 | int | kAdd; ADD_DECAL: type, where, which way it's thrown, its side, size along that side, size across it, ? (1), red, green, blue, alpha, how long (seen in game 2026-12-22) | [src/flightfx.cpp:379](../riptide/src/flightfx.cpp#L379) |
|  | `0xEA2BB98924C11E6C` | Entity p0, int p1, Any p2 | void | _REMOVE_PED_WEAPONS_OF_TYPE(ped, carry class) | [src/settings.cpp:44](../riptide/src/settings.cpp#L44) and 1 more |
|  | `0xECCBF9DEA3198DF7` | int p0, Entity p1, Vector3 p2, Vector3 p3, float p4, BOOL p5, BOOL p6, BOOL p7, BOOL p8, int p9 | int |  | [src/drivetrain_tuning.h:213](../riptide/src/drivetrain_tuning.h#L213) |
|  | `0xF8D9720AB9633C40` | Entity p0, int p1 | void | kFit; Fitting is the mod shop's way: what's in the slot off, the new part on (fit native 0xF8D9720AB9633C40), checked in its | [src/lab.cpp:1243](../riptide/src/lab.cpp#L1243) and 2 more |
|  | `0xFE3B247C095DE5E5` | int p0, int p1, Hash p2 | BOOL |  | [src/wardrobe.cpp:5542](../riptide/src/wardrobe.cpp#L5542) |

## Not in the database

| Native | Hash | Takes | Gives | Notes | Example |
| --- | --- | --- | --- | --- | --- |
|  | `0x0D53A3B8DA0809D2` |  |  |  | [src/lab_hull.cpp:390](../riptide/src/lab_hull.cpp#L390) |
|  | `0x29439776AAA00A62` |  |  | kClass | [src/lab_hull.cpp:430](../riptide/src/lab_hull.cpp#L430) |
|  | `0x9E5B5E4D2CCD2259` |  |  | kSmash | [src/lab_hull.cpp:430](../riptide/src/lab_hull.cpp#L430) |
|  | `0xA0948AB42D7BA0DE` |  |  | kPlane | [src/lab_hull.cpp:430](../riptide/src/lab_hull.cpp#L430) |
|  | `0xA1DD317EA8FD4F29` |  |  |  | [src/hero.cpp:184](../riptide/src/hero.cpp#L184) and 2 more |
|  | `0xDCE4334788AF94EA` |  |  | kHeli | [src/lab_hull.cpp:430](../riptide/src/lab_hull.cpp#L430) |
