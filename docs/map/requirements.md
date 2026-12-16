# Map Requirements — Good Boy (3D map generation task)

Owner: Alpha (map) · Version 1.0 · 16 Dec 2026 · Status: approved for autonomous build run

This document is the source of truth for the map task. Anything not listed here is out of scope.
Story source: `storyline.md` ("The Other End of the Leash" — Mochi the police K9 leads his
blinded handler Krit across Bangkok to Siriraj Hospital). Creative pillars from
`game-design.md` still apply (dog-height play, "think for two", chaos, Great Escape).

## 1. Goal

Build the four playable 3D environments of the game as browser-ready three.js scenes the
gameplay team can drop their player, Krit, and threats into. The map task delivers
**environments only** — layout, geometry, collision, navigation tags, interaction anchor
points, and a viewer to review them.

## 2. Scope

### In scope — four scenes

| ID | Scene | Story chapter | Real-world reference |
|---|---|---|---|
| `airport` | Airport terminal + highway in front | Ch 1–2 | Suvarnabhumi-style departure hall, elevated road at the kerb |
| `yaowarat` | Normal city road | Ch 3 | Yaowarat Road (Bangkok Chinatown) |
| `river` | River crossing | Ch 4 | Tha Chang pier → Chao Phraya → Wang Lang pier |
| `hospital` | Hospital | Ch 5 | Siriraj Hospital gate, courtyard, interior |

### Out of scope (other team members own these)
- Player/Krit/infected characters, animation, AI, movement physics, dog abilities.
- Game UI, menus, dialogue, audio playback (map only provides emitter points).
- Phone/body-tracking controls, networking.
- Generating Tripo models (map task writes the prompt list; Art Director runs Tripo).
- Modifying `dist/` or the teammate's `.blend` source file.

## 3. Scene requirements

All scenes: 1 unit = 1 m, Y-up. Mochi eye height 0.45 m, Krit 1.75 m (shoulder 1.45 m).
Walkable lanes for Krit ≥ 2.5 m wide (controls may be body-tracking, so steering is imprecise).

### 3.1 `airport` — Routine check → escape (Ch 1–2)
- **Use the teammate's terminal**: `incoming/map/The_Great_Escape_Airport.blend`
  (≈170 × 133 m footprint, 6,381 objects, realistic materials). Export it to
  `public/models/airport_terminal.glb` with headless Blender (`--disable-autoexec`):
  join meshes by material, drop hidden/unused data, decimate small props as needed.
  Targets: ≤ 300 draw calls, ≤ 300k triangles, ≤ 15 MB. If those cannot be met, keep the
  terminal shell + key interior props only, and list what was dropped.
- **Add (AI-built in three.js)**: kerbside forecourt and drop-off lane, an elevated highway
  running along the front of the terminal (≥ 4 lanes, barriers, on-ramp down to the kerb),
  parked delivery truck at the kerb (Ch 2 exit vehicle), taxis/cars as blocking props.
- Gameplay anchors: contraband checkpoint with silver suitcase, ≥ 4 CCTV camera positions
  (Ch 1 is played through security cameras), gas-cloud origin point, stampede lanes,
  ≥ 2 sealed exits + 1 keypad door (only Krit can open), broken-glass zone, spawn, goal
  (truck).
- Ch 2 escape route must be traceable: terminal interior → exit door → forecourt → truck.

### 3.2 `yaowarat` — Listen (Ch 3)
- ~120 m stretch of road with shophouses both sides, dense vertical Chinese–Thai signs
  (signage text is decorative; no real brand names), street-food carts, parked motorbikes,
  gold-shop frontage.
- **"Think for two" hazards**: low hanging signs/awnings at 1.2–1.6 m (clears Mochi, hits
  Krit), broken footpath holes, kerb drops, motorbike crossing lanes across the footpath.
- Side alleys (≥ 2) with infected spawn points; one alley leads to **Ton's hideout**
  (enclosed room, dead end, radio pickup point) reachable by a scent trail.
- Two routes to the far end: main road (open, traffic hazards) vs footpath (low signs,
  holes). Spawn at one end, goal toward the river at the other.

### 3.3 `river` — Step when I step (Ch 4)
- Tha Chang pier (queue area, ticket booth, gangway with a visible gap to the boat),
  Chao Phraya water plane (~150 m wide), river boat (separate movable object with its own
  deck colliders), Wang Lang pier on the far bank.
- Distant skyline/landmark silhouette for orientation (temple prangs, low-detail).
- Anchors: crowd queue lanes, infected-passenger position on the boat, man-overboard point
  midstream, swim zone (water region tagged `swim`), recall-whistle emitter, goal = Wang
  Lang pier.

### 3.4 `hospital` — Good boy (Ch 5)
- Barricaded main gate (cars, fences, sandbags), guard post with 2 guard positions,
  courtyard for the horde, a **lure loop** (route Mochi can run that draws the horde away
  and comes back), building entrance, silent interior corridor (≥ 40 m, with turns),
  lab room where Dr. Fah waits (goal).
- Return route from the lure loop to the lab through the interior, following Krit's scent.

### 3.5 Morning/escape states
Not required (story has one state per scene). Each scene may expose a `variant` flag for
lighting only (e.g. airport: normal → gas-cloud haze).

## 4. Technical requirements

- TypeScript + Vite + three.js only. No game engines. All dependencies in `package.json`.
- Code lives in `src/map/` (isolated from future gameplay code):
  - `src/map/types.ts` — shared types.
  - `src/map/scenes/<id>.ts` — each scene's layout as **data** (zones, props, colliders,
    nav regions, anchors, emitters, spawns, camera presets).
  - `src/map/build.ts` — `buildScene(id, scene3d): Promise<MapHandle>` returning
    `{ root, colliders, navRegions, anchors, emitters, spawns, cameras, dispose() }`.
  - `src/map/props/` — one factory per prop type, keyed by id, so each placeholder mesh
    can later be swapped for a Tripo GLB without touching layouts.
- **Nav regions** tagged `krit | dog | both | swim`. Colliders as simple boxes/capsules.
- **Anchors** are named points (e.g. `cctv_1`, `keypad_door`, `ton_hideout_radio`,
  `overboard_point`, `lure_loop_start`) that gameplay code looks up by name.
- **Viewer**: `map.html` + `src/map/viewer.ts` — scene picker (4 scenes), orbit camera,
  dog-height walk camera (0.45 m, WASD), Krit-height camera (1.75 m), top-down camera,
  CCTV camera cycling for `airport`, nav-region overlay toggle, anchor label toggle, and an
  on-screen perf readout (FPS, draw calls, triangles).
- **Performance**: each scene ≥ 45 FPS at 1280×800 on a 2020-era laptop integrated GPU;
  ≤ 300 draw calls and ≤ 300k triangles per scene (merge/instance repeated props).
- **Cross-browser**: works in Chromium and one other engine (Firefox or WebKit).
- No external network requests at runtime (everything bundled or in `public/`).

## 5. Art direction

- One consistent look across all four scenes (judged: Visuals & Audio Cohesion 15%).
  **Style: realistic** (Alpha's decision, 16 Dec). The style anchor is the teammate's
  airport `.blend` — keep its materials as-is (architectural concrete, polished limestone,
  glass curtain wall, brushed steel) and match the other three scenes to it.
  `preview.png` is no longer the style reference.
- Rendering: PBR `MeshStandardMaterial`/`MeshPhysicalMaterial` with realistic roughness/
  metalness, `RoomEnvironment` (built into three.js, no download) or a generated
  environment map for reflections, one shadow-casting directional sun, ACES filmic tone
  mapping, sRGB output, subtle distance fog. Glass, water and wet asphalt use proper
  reflectance. Optional: SSAO via `postprocessing` only if it stays within the perf budget.
- Surface detail without image downloads: procedural canvas/noise textures generated at
  load (asphalt, concrete, tiles, water normals) and real-world proportions (lane widths,
  kerb heights, door sizes, shophouse floor heights).
- Material library and lighting presets defined once in `src/map/style.ts` and reused by
  every scene.
- Each scene gets a distinct time of day so players recognise progress: airport bright
  daylight, Yaowarat late afternoon into neon dusk, river golden-hour dusk, hospital night
  with floodlights.

## 6. Tripo asset list

`docs/map/tripo-assets.md`: every prop that should become a Tripo model, with prompt
(written for a realistic PBR look matching the terminal), tier (basic / +texture / HD), estimated credits, and the
prop factory id it replaces. **Cap: 800 credits total** across all four scenes (team has
~3,200). Prioritise hero props (river boat, delivery truck, food cart, tuk-tuk/motorbike,
hospital gate barricade, Yaowarat sign cluster).

## 7. Acceptance criteria

1. `npm install && npm run build` completes with zero TypeScript errors.
2. `npm run dev` → `/map.html` loads each of the 4 scenes with no console errors.
3. Playwright (Chromium + one other browser) loads every scene and saves screenshots to
   `docs/map/screenshots/<scene>-{top,hero,dog}.png` (+ `airport-cctv.png`); the run checks
   for zero console errors and records draw calls/triangles per scene in
   `docs/map/perf.md`.
4. Every anchor named in section 3 exists in its scene (a test or script checks the list).
5. `docs/map/map-design.md` has one section per scene: top-down layout (ASCII or SVG),
   routes, nav tags, anchors table, and how the layout serves the chapter's objective.
6. Sigma review completed; all high-priority items fixed or listed as open in
   `tasks/status.md`.

## 8. Priorities (if budget or time runs short)

- **P0**: all 4 scenes greybox-walkable with colliders, nav tags, anchors; viewer; build passes.
- **P1**: airport `.blend` → GLB integration with palette remap; screenshots; perf report.
- **P2**: Tripo asset list; Sigma polish pass; cross-browser screenshot run.

## 9. Process and grading constraints

- AI writes all code. Every AI session is logged in `ai-logs/` (Claude Code `/export`, or
  `--output-format stream-json` for headless runs). No API keys or `ABSK` tokens in logs.
- Manual edits only for parameter tuning or small bug fixes, committed separately as
  `[MANUAL] <reason>`.
- Work on branch `feat/3d-map`; commit after each meaningful step; never push to `main`.
- Token budget for the map task: **$30 total** (autonomous run hard-capped at $25 via
  `--max-budget-usd`). Token efficiency is judged (AI Workflow 25%).

## 10. Open decisions for Alpha

- ~~Art style~~ — decided: realistic, matching the airport `.blend` (16 Dec).
- `storyline.md` vs `game-design.md` characters (Mochi/Krit vs Mango/Pim). Map follows
  `storyline.md`; geometry is character-agnostic, so a rename doesn't affect it.
