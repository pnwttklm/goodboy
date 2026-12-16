# Map Design — Good Boy

Version 1.0, 16 Dec 2026. Source: `docs/map/requirements.md` §3–4, `storyline.md` Ch 1–5.

## Conventions
- 1 unit = 1 m, Y-up. **x = east, z = south**, origin at scene centre. North (-z) is up in diagrams.
- Anchor `y` is floor/standing height unless camera, emitter or prop surface.
- Rectangles: `x[min,max] z[min,max]`. Nav tags `krit | dog | both | swim`. Untagged = not walkable.
- Hazard/trigger **zones** (gas, glass, stampede, holes, low signs) are separate from nav regions.
- Krit lanes >= 2.5 m wide. Dog-only gaps 0.5–0.9 m.
- Every anchor name below must exist (anchor-check script).

---

## 1. `airport` — Ch 1 Routine check, Ch 2 Are you there?

Terminal GLB footprint x[-85,85] z[-66,66], floor y=0. Airside/security north, kerb south (+z). Forecourt + highway are new three.js geometry at z>66. (Interior positions are assumed; after GLB export, snap interior anchors/cameras to real doors/counters via bbox, keeping names — see docs/map/airport-export.md.)

```
z=-66 +---------------------------------------------------------------+ N
      |cctv_1                     AIRSIDE                              |
      |      queue rails   [XRAY][CHECKPOINT]*suitcase   cctv_2         |
z=-35 |  spawn ->>>>>>>>>> [belt ]  (0,-35)  gas_origin                 |
      |   stampede_1     stampede_2       stampede_3                    |
z=0   |  [CHECK-IN ISLAND]  infected_1  [CHECK-IN]  [CHECK-IN ISLAND]  |
      |cctv_3                    [GLASS 18..32,40..52]  cctv_5  cctv_4  |
z=66  +===[SEALED_1]=======[SEALED_2]=========[KEYPAD]==================+
          x=-50              x=-10              x=30
z=66-70   kerb footpath y=0.15
z=70-80   drop-off lane   [taxi] [taxi]  [car]  [TRUCK]  <<on-ramp<<
z=84-104  ELEVATED HIGHWAY deck y=8, 4 lanes + shoulders, x[-150,150]
```

**Forecourt/highway geometry:**
- Kerb footpath x[-85,85] z[66,70], kerb 0.15.
- Drop-off lane x[-150,90] z[70,80], y=0.
- Highway deck x[-150,150] z[84,104], top y=8, thick 1.2. Pillars 1.5x1.5 at z=86 and z=102 every 20 m in x. Concrete barriers 1.1 m high both edges.
- On-ramp x[90,150] z[72,80], 8 m wide, from y=8 at x=150 down to y=0 at x=90, joins drop-off lane.
- Delivery truck body 8x2.5x3.4 centred (60,0,75), cab facing +x, rear doors at x=56.
- Taxis at (-30,0,74), (-12,0,76), (15,0,74); car at (35,0,76). 4.5x1.8, long axis x.

**Routes:** Ch1: spawn → queue rails → contraband_checkpoint → suitcase; then out of gas along stampede_lane_2. Ch2: spawn_ch2 → south, sneak past infected_1/2 → around broken_glass_zone (west detour x10–18 or east x32–40) → keypad_door → kerb → weave taxis → goal_truck. exit_sealed_1/2 are dead ends.

**Nav regions:**
| id | tag | rect |
|---|---|---|
| hall_main | both | x[-82,82] z[-62,64] |
| xray_belt_gap | dog | x[-12,-8] z[-38,-32] |
| checkin_crawl_w | dog | x[-60,-30] z[-1,1] |
| checkin_crawl_e | dog | x[30,60] z[-1,1] |
| keypad_threshold | both | x[28,32] z[64,68] |
| forecourt | both | x[-85,85] z[66,80] |

**Zones:** gas_cloud sphere at gas_origin r=12; broken_glass_zone x[18,32] z[40,52]; stampede_lane_1/2/3 at x[-44,-36], x[-4,4], x[36,44], all z[-30,62], flow +z.

**Anchors:**
| name | x,y,z | purpose |
|---|---|---|
| spawn | -30,0,-52 | Ch1 start |
| spawn_ch2 | 6,0,-24 | Ch2 wake point |
| contraband_checkpoint | 0,0,-35 | inspection table |
| silver_suitcase | 0,0.9,-35 | suitcase |
| gas_origin | 0,1,-35 | gas emitter |
| stampede_lane_1 | -40,0,-30 | lane start |
| stampede_lane_2 | 0,0,-30 | lane start |
| stampede_lane_3 | 40,0,-30 | lane start |
| infected_1 | -15,0,10 | spawn |
| infected_2 | 25,0,22 | spawn |
| broken_glass_zone | 25,0,46 | zone centre |
| exit_sealed_1 | -50,0,66 | sealed door |
| exit_sealed_2 | -10,0,66 | sealed door |
| keypad_door | 30,0,66 | Krit-only door |
| keypad_panel | 31.5,1.3,65.8 | keypad |
| goal_truck | 54,0,75 | truck rear doors |
| cctv_1 | -80,9,-62 | look-at (0,0,-35) |
| cctv_2 | 20,6,-48 | look-at (0,1,-35) |
| cctv_3 | -80,9,62 | look-at (-20,0,10) |
| cctv_4 | 80,9,62 | look-at (20,0,10) |
| cctv_5 | 45,6,63 | look-at (25,0,40) |

**Serves chapter:** cameras 1–2 watch the checkpoint, 3–4 show passengers turning. Stampede lanes funnel crowd south. Ch2: two sealed doors + glass field force the long quiet route to the keypad door; taxis stop a straight dash.

---

## 2. `yaowarat` — Ch 3 Listen

Road runs along x for 120 m. Shophouses 4.5 m wide, 14 m deep, 3 floors at 3.6 m, both sides.

```
z=-50        [TON HIDEOUT x22..32 z-50..-40]
                  radio*   door(32,-45)     alley_3 (x 33.5..36.5)
z=-45  alley_1 (x-26.5..-23.5)
z=-25 ##########|######[GOLD]###############|#######  N shophouses
z=-11 N footpath z[-11,-7]
z=0   ==== ROAD (4 lanes) ==== moto ==== moto ========> goal_river_end (58,0,0)
z=11  spawn(-58,9) S footpath z[7,11]  [CART]  HOLES, SIGNS
z=25  ##############################|################  S shophouses
z=45                           alley_2 (x 8.5..11.5)
```

**Routes:** main road z[-7,7] open w/ traffic; south footpath z[7,11] default w/ low signs, holes, kerb drops. Ton meets at gold shop; scent trail east along north footpath → alley_3 → hideout (dead end). Routes converge at goal_river_end.

**Nav regions:**
| id | tag | rect |
|---|---|---|
| road | both | x[-60,60] z[-7,7] |
| footpath_n | both | x[-60,60] z[-11,-7] |
| footpath_s | both | x[-60,60] z[7,11] |
| alley_1 | both | x[-26.5,-23.5] z[-48,-11] |
| alley_2 | both | x[8.5,11.5] z[11,48] |
| alley_3 | both | x[33.5,36.5] z[-48,-11] |
| hideout_room | both | x[22,32] z[-50,-40] (door x[32,33.5] z[-46.5,-43.5]) |
| moto_gap_n | dog | x[-50,50] z[-7.6,-7] |
| cart_under_1 | dog | x[-6,-3] z[8,10] |

**Zones:** low_sign_1..6 (3x0.4 m, bottom edge at anchor y, 0.3 m tall; colliders only at that height); hole_1..4 1.2x1.2x0.5 deep; kerb_drop_1/2 0.4 m; moto_lane_1..3 3 m wide in x spanning z[-11,11].

**Anchors:**
| name | x,y,z | purpose |
|---|---|---|
| spawn | -58,0,9 | west end |
| goal_river_end | 58,0,0 | east end |
| low_sign_1 | -45,1.3,9 | S |
| low_sign_2 | -20,1.5,9 | S |
| low_sign_3 | 22,1.2,9 | S |
| low_sign_4 | 45,1.4,9 | S |
| low_sign_5 | -38,1.4,-9 | N |
| low_sign_6 | 15,1.6,-9 | N |
| hole_1 | -32,0,9.5 | hole |
| hole_2 | 5,0,8.5 | hole |
| hole_3 | 38,0,9.5 | hole |
| hole_4 | -8,0,-9 | hole |
| kerb_drop_1 | -15,0,7 | drop |
| kerb_drop_2 | 28,0,7 | drop |
| moto_lane_1 | -15,0,0 | crossing |
| moto_lane_2 | 10,0,0 | crossing |
| moto_lane_3 | 28,0,0 | crossing |
| alley_1_infected | -25,0,-42 | spawn |
| alley_2_infected | 10,0,42 | spawn |
| gold_shop | 0,0,-11 | frontage x -5..5 |
| ton_meet | -2,0,-9 | Ton |
| scent_trail_1 | 10,0,-9 | node |
| scent_trail_2 | 30,0,-10 | node |
| scent_trail_3 | 35,0,-25 | node |
| scent_trail_4 | 35,0,-43 | node |
| ton_hideout_door | 32.5,0,-45 | doorway |
| ton_hideout_radio | 25,0.8,-48 | radio on crate |

**Serves chapter:** low signs sit where a dog walks free, setting up Krit's two-tug signal; road is open but traffic-filled. Alley 3 is the only payoff alley, found by scent.

---

## 3. `river` — Ch 4 Step when I step

Chao Phraya N–S: water x[-75,75] z[-120,120], y=0, current +z. Tha Chang on east bank, Wang Lang west.

**Geometry:** quays land y=1.5 (east x[80,110], west x[-110,-80], z[-20,20]). Gangway ramps east x[72,80], west x[-80,-72], 3 m wide z[-1.5,1.5], quay 1.5 → pontoon 0.5. Pontoons east x[66,72], west x[-72,-66], z[-8,8], y=0.5. Boat: separate Object3D, hull 5.4x24, deck y=1.0, rail 1.0, docked centre (62.7,0,0) long axis z, path x 62.7 → -62.7 at z=0. Boat-local anchors (origin hull centre, +z bow) must parent to the boat; scene type must support `parent: 'boat'` for anchors and nav regions. Skyline silhouettes beyond |z|>120, |x|>150 (Wat Arun prangs (-150,0,140), Grand Palace (160,0,-80)). Queue rails split x[80,96] z[-9,9] into 3 lanes; ticket booth (98,1.5,-14).

**Routes:** spawn → queue lanes → ticket booth → gangway → pontoon → step across gangway_gap → boat deck. Midstream: overboard_point → Mochi swims to recall_whistle → swim_exit → west pontoon → goal_wang_lang.

**Nav regions:**
| id | tag | rect |
|---|---|---|
| tha_chang_quay | both | x[80,110] z[-20,20] |
| queue_lanes | both | x[80,96] z[-9,9] |
| gangway_e | both | x[72,80] z[-1.5,1.5] |
| pontoon_e | both | x[66,72] z[-8,8] |
| boat_deck (boat-local) | both | x[-2.2,2.2] z[-11,11] |
| water | swim | x[-75,75] z[-120,120] |
| pontoon_w | both | x[-72,-66] z[-8,8] |
| gangway_w | both | x[-80,-72] z[-1.5,1.5] |
| wang_lang_quay | both | x[-110,-80] z[-20,20] |

**Anchors:**
| name | x,y,z | purpose |
|---|---|---|
| spawn | 105,1.5,0 | |
| queue_lane_1 | 88,1.5,-6 | |
| queue_lane_2 | 88,1.5,0 | |
| queue_lane_3 | 88,1.5,6 | |
| ticket_booth | 98,1.5,-14 | |
| gangway_gap | 65.7,0.5,0 | 0.6 m gap |
| boat_dock_e | 62.7,0,0 | |
| boat_dock_w | -62.7,0,0 | |
| boatman (boat-local) | 0,1,-10 | helm |
| infected_passenger (boat-local) | 1.5,1,6 | |
| overboard_point | 0,0,10 | midstream |
| recall_whistle | 3,0.3,18 | emitter |
| swim_exit | -66,0,6 | ladder |
| goal_wang_lang | -90,1.5,0 | goal |
| landmark_wat_arun | -150,0,140 | silhouette |

**Serves chapter:** rails force close sniff of each passenger; gap = precise step moment; overboard/whistle downstream so swim has direction and current opposes.

---

## 4. `hospital` — Ch 5 Good boy (night, floodlights)

Gate faces street to south (+z); main building north.

**Geometry:** barricade line z[47,49] x[-40,40] (sandbags 0.8 m, fences 2.2 m); gate gap x[-3,3] blocked by two cars; courtyard walls 2.5 m enclosing x[-52,52] z[-74,48]; main entrance (0,-10), sealed after entry (collider toggled by gameplay); main building x[-40,40] z[-62,-10]; lab x[20,34] z[-30,-16]; lobby x[-10,10] z[-22,-10]; corridor 3 m wide, 2.8 m high, ~75 m, 3 turns: (-30,-56)→(10,-56)→(10,-40)→(27,-40)→lab north door (27,-30). Guard post at (0,0,44).

**Routes:** Arrival spawn → gate standoff → gate_opening → courtyard. Krit: main_entrance → lobby → east hall → lab_door → dr_fah. Lure loop (~220 m, dog-only lanes): lure_loop_start → east lane north → rear lane west → west lane south → lure_loop_end. Return: Mochi leaves loop at service_door → corridor_1..4 → lab_door → krit_collapse.

**Nav regions:**
| id | tag | rect |
|---|---|---|
| street | both | x[-40,40] z[49,70] |
| gate_gap | both | x[-3,3] z[46,50] |
| car_crawl | dog | x[-6,-3] z[47,49] |
| courtyard | both | x[-30,30] z[-8,42] |
| lane_east | dog | x[48,52] z[-74,20] |
| lane_rear | dog | x[-52,52] z[-74,-70] |
| lane_west | dog | x[-52,-48] z[-74,20] |
| loop_link_e | dog | x[30,48] z[13,17] |
| loop_link_w | dog | x[-48,-30] z[13,17] |
| lobby | both | x[-10,10] z[-22,-10] |
| east_hall | both | x[10,20] z[-21.25,-18.75] |
| lab | both | x[20,34] z[-30,-16] |
| corridor_a | both | x[-31.5,11.5] z[-57.5,-54.5] |
| corridor_b | both | x[8.5,11.5] z[-57.5,-38.5] |
| corridor_c | both | x[8.5,28.5] z[-41.5,-38.5] |
| corridor_d | both | x[25.5,28.5] z[-41.5,-30] |
| service_door_link | dog | x[-31.5,-28.5] z[-70,-57.5] |

**Anchors:**
| name | x,y,z | purpose |
|---|---|---|
| spawn | 0,0,62 | |
| gate_opening | 0,0,48 | |
| guard_post | 0,0,44 | |
| guard_1 | 4,0,43 | |
| guard_2 | -4,0,43 | |
| horde_spawn_1 | -25,0,68 | |
| horde_spawn_2 | 25,0,68 | |
| courtyard_centre | 0,0,15 | |
| lure_loop_start | 30,0,15 | |
| lure_loop_ne | 50,0,15 | |
| lure_loop_n | 50,0,-72 | |
| lure_loop_nw | -50,0,-72 | |
| lure_loop_end | -30,0,15 | |
| main_entrance | 0,0,-10 | |
| service_door | -30,0,-58 | |
| corridor_1 | -30,0,-56 | |
| corridor_2 | 10,0,-56 | |
| corridor_3 | 10,0,-40 | |
| corridor_4 | 27,0,-40 | |
| lab_door | 27,0,-30 | |
| dr_fah | 30,0,-22 | goal |
| krit_collapse | 25,0,-22 | |

**Serves chapter:** gate chokepoint for the guard standoff; enclosed courtyard so the horde visibly crowds; dog-only loop around the building reads clearly from above; dark winding corridor makes the return slow scent-following.
