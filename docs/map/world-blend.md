# Combined world (.blend) — layout

Blender Z-up, metres, X east, Y north. three.js (x,y,z) -> Blender (x,-z,y); three `rot.y` = Blender `rot_z`.
World pos = R(yaw) * local_blender + offset. Source of truth = `src/map/scenes/*.ts` via
`tools/blender/world/layouts.json` (code wins over map-design.md).

## 1. Area transforms (Blender coords)

| Area | Collection | Offset X,Y,Z | Yaw | Local footprint | World footprint |
|---|---|---|---|---|---|
| River (origin) | AREA_river | 0,0,-1.5 | 0 | water X[-75,75] Y[-120,120]; quays X±[80,110] Y[-20,20] | quay tops Z=0, water Z=-1.5 |
| Yaowarat | AREA_yaowarat | 208,0,0 | 180° | X[-62,62] Y[-50,50] | X[146,270] Y[-50,50] |
| Airport | AREA_airport | 570,56,0 | 180° | terminal X[-85,85] Y[-66,66]; forecourt to Y=-110 | terminal X[485,655] Y[-10,122]; deck X[420,720] Y[140,160] |
| Highway | AREA_highway | 0,0,0 (world-authored) | - | §2 | X[150,720] Y[0,300] |
| Hospital | AREA_hospital | -200,0,0 | +90° | X[-52,52] Y[-70,74] (street = -Y) | X[-274,-130] Y[-52,52], gate faces +X |

Joins: Yaowarat `goal_river_end` -> (150,0); `spawn` -> (266,9). Airport `keypad_door` -> (570,122.2,0.6);
`goal_truck` -> (516,131). River `spawn` -> (105,0,0); `goal_wang_lang` -> (-90,0,0). Hospital `spawn` -> (-138,0).
Overall X[-274,720] x Y[-280,300] ≈ 1.0 x 0.58 km. BACKDROP ring beyond.

## 2. Connection geometry (world centreline X,Y,Z)

**Main line** (elevated, deck top Z=8, 1.2 thick; 4x3.5 lanes + 2x3.0 shoulders = 20 m; barriers 1.1 m; pillars 1.5x1.5 /20 m):
M0 (720,150,8) -> M1 (420,150,8) -> toll plaza X[330,360] (booths+canopy, Y[136,164]) -> M2 (260,150,8)
-> right arc R=100 centre (260,250) -> M3 (160,250,8) heading N -> M4 (160,300,8) fades into BACKDROP.
Sodium lamps /30 m; 3 m sound walls on north edge X[420,720]; gantry signs at X=600,440,370.
Airport on-ramp: X[420,480] Y[128,136], Z 0 at X=480 -> 8 at X=420.

**Off-ramp** (2x3.5 + shoulders = 9 m): O0 (400,132,8) W -> left arc R=50 centre (400,82) -> O1 (350,82,4.6) S
-> O2 (350,40,3.7) -> right arc R=40 centre (310,40) -> O3 (310,0,0) touchdown heading W. ~183 m, 4.4% grade.
Pillars while Z>2; embankment below. Abandoned cars: 3 main line (X 480-650), 2 off-ramp.

**Yaowarat entry street** X[270,310] Y[-7,7] Z=0, kerbs 0.15, footpaths Y±[7,11]. **Riverfront plaza** X[110,146] Y[-20,20].

**River:** banks X=±75..80, top Z=0, water Z=-1.5, 150 m wide, water plane to Y[-450,450]. Flows -Y.
Tha Chang (east): quay X[80,110], queue rails X[80,96], booth (98,-14), gangway X[72,80], pontoon X[66,72] Z=-1.0.
Wang Lang (west): quay X[-110,-80], gangway X[-80,-72], pontoon X[-72,-66]. Boat mid-crossing (0,0,-1.5);
long-tails (-30,60) (35,-70) (-10,-100). Prang group centre (-140,-260,0): main 75 m, 4 satellites 30 m.
Hospital street X[-138,-110] Y[-60,60].

## 3. Cameras (pos -> target; lens mm)

| Name | Position | Target | Lens |
|---|---|---|---|
| CAM_overview | (620,-720,460) | (180,40,0) | 30 |
| CAM_hero_airport | (540,178,14) | (570,110,6) | 28 |
| CAM_hero_highway | (470,118,22) | (340,50,4) | 35 |
| CAM_hero_yaowarat | (262,0,6) | (160,0,5) | 35 |
| CAM_hero_river | (130,40,15) | (-40,-60,3) | 28 |
| CAM_hero_hospital | (-110,-40,10) | (-180,0,6) | 30 |
| CAM_dog_airport | (570,124.5,0.60) | (516,131,0.8) | 24 |
| CAM_dog_highway | (312,146,9.1) | (200,190,10.0) | 24 |
| CAM_dog_yaowarat | (240,9,0.60) | (200,9,0.8) | 24 |
| CAM_dog_river | (70.5,-9,-0.3) | (62,6,1.0) | 24 |
| CAM_dog_hospital | (-140,6,0.45) | (-152,0,0.8) | 24 |

## 4. Modules (`tools/blender/world/`, each `build(layouts, colls)`, writes only to its own `AREA_*` collection)

`transforms.py` (WORLD table, to_blender, place) · `layouts.py` · `materials.py` (procedural PBR) · `common.py`
(boxes, bevel, instances) · `airport.py` · `highway.py` · `yaowarat.py` · `river.py` · `hospital.py` ·
`backdrop.py` · `anchors.py` · `cameras.py` · `lighting.py`. Entry: `tools/blender/build_world.py`.

## 5. Triangle counts / render times
Final build (evaluated tris, instances counted per object): airport 577,964 · highway 10,356 · yaowarat 205,932 ·
river 56,404 · hospital 19,692 · backdrop 59,184 (1,100 skyline towers, 900 low-rise fillers, 260 ground lots).
.blend 3.1 MB. Anchors: 85 (airport 21, yaowarat 27, river 15, hospital 22). Duplicate anchor names are prefixed `<area>_`.

Render secs (EEVEE Next, raytracing + shadows, 1920x1080, 32 spl; all < 2 min):
overview 10.6 · hero_airport 31.8 · hero_highway 14.9 · hero_yaowarat 18.0 · hero_river 13.0 · hero_hospital 14.7 ·
dog_airport 39.4 · dog_highway 9.7 · dog_yaowarat 30.0 · dog_river 17.0 · dog_hospital 59.6.
Known: airport shots log "Shadow buffer full" (too many shadow-casting lights); world haze volume is off (`lighting.HAZE`)
because it blacked out the scene.

## 6. Regenerate
1. `node tools/blender/world/export_layouts.mjs`
2. `Blender -b --disable-autoexec --python tools/blender/build_world.py -- art/blender/good_boy_world.blend`
3. `Blender -b --disable-autoexec --python tools/blender/render_world.py -- art/blender/good_boy_world.blend all docs/map/renders 1920x1080 32`
   (writes `<cam minus CAM_>.png`, e.g. `overview.png`, `hero_river.png`).
4. Verify teammate .blend shasum unchanged: `shasum incoming/map/The_Great_Escape_Airport.blend` = `4802b6d0b116cf371ffc6b9cb4e3b2c448deb64c`.
