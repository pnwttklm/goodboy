> **Status (17 Dec): not used in the final game.** A teammate's map scenes on `main`
> (`Bangkok_Master_WIP.blend` and related) were chosen instead. This branch is kept, not
> merged, as a record of the AI workflow: requirements, prompts, AI logs, and renders.

## 🟢 Active
(none — run complete, awaiting Alpha)

## ✅ Done
- map-design.md (γ), core viewer/build/style/types (δA), 4 scenes (δ×4), airport GLB (pure-python writer, 11.5 MB), Playwright shots/perf/anchor harness, Sigma review + fix round, tripo-assets.md. Branch `feat/3d-map`, not pushed.

## 🔴 Blocked on Alpha
- Second-browser run not possible: Playwright's bundled Chromium/WebKit are unsupported on this macOS 13 machine; only system Chrome was tested. Please run `npm run test:shots` style check in Firefox/Safari on another machine (AC #3).
- Airport GLB dropped ~2,800 small props (341k tris, none >3 m) to meet the tri budget — OK or want a different cut?
- Characters: map follows storyline.md (Mochi/Krit), not game-design.md (Mango/Pim).

## 💬 Discussion
- Decision: Blender's bundled numpy is broken on this macOS, so glTF exporter fails; wrote own GLB writer (tools/blender/export_glb.py). Textures are not exported (flat PBR factors only).
- Decision: boat deck colliders/nav live world-space (docked) plus boat-local in `boat.userData.colliders/nav` since SceneDef lacks parenting.

## Review
**Built:** 4 realistic-PBR three.js scenes (airport w/ GLB terminal + highway/forecourt/truck, yaowarat, river, hospital) as data in `src/map/scenes/`, shared style (`style.ts`), prop registry (`src/map/props/`), `buildScene()` returning colliders/nav/anchors/emitters/spawns/cameras/dispose, and viewer (orbit/dog/Krit/top/CCTV, nav + anchor overlays, perf HUD).

**Run:** `npm install && npm run dev` → open `/map.html?scene=airport` (airport|yaowarat|river|hospital; `&cam=top`). Tests: `npm run build`, `npm run test:shots` (needs system Chrome; writes docs/map/screenshots + perf.md).

**Acceptance:**
1. `npm run build` zero TS errors — PASS.
2. No console errors in 4 scenes (Chrome) — PASS.
3. Screenshots + perf.md — PASS for Chromium (system Chrome); second browser — FAIL (unsupported on this machine).
4. Anchor check — PASS (all design-doc anchors present; automated in shots.mjs).
5. map-design.md — PASS (ASCII layouts, tables).
6. Sigma review — done; 7 high items fixed; MED/LOW partly fixed. Open: dog-cam spawn at airport may face fixture; yaowarat draw calls 351 incl. shadow pass (~175 visible; target 300); airport "tris incl. shadow" 468k (234k without) — counted double by renderer.info; point-light cost in yaowarat (4 lights) unmeasured on real iGPU; FPS in perf.md is software-rendered, unreliable.

**Open questions for Alpha:** see 🔴 above. Also: GLB has no textures (flat colours) — okay for style anchor, or re-export with textures?

**Tripo credit estimate:** ~720 of 800 cap (docs/map/tripo-assets.md, 16 assets).


## World .blend run (Beta)
- [β→γ] layout plan — started
- teammate .blend sha before: 4802b6d0b116cf371ffc6b9cb4e3b2c448deb64c

## World .blend review
**Built:** `art/blender/good_boy_world.blend` (3.1 MB, procedural, scripted). All 5 areas connected per `docs/map/world-blend.md`; teammate terminal appended (6,379 objs); 85/85 anchors as Empties; 9 collections; 11 cameras; golden-hour Nishita sky; skyline + filler backdrop.
**Regenerate:** `node tools/blender/world/export_layouts.mjs` then `Blender -b --disable-autoexec --python tools/blender/build_world.py -- art/blender/good_boy_world.blend` (~9 s). Render: `tools/blender/render_world.py -- <blend> all docs/map/renders 1920x1080 32`. Open the .blend in Blender 4.5; cameras in CAMERAS.
**Acceptance:** 1 build from scratch PASS · 2 all 11 renders exist, Beta+Sigma viewed (Sigma viewed the pre-fix set; Beta viewed final overview/yaowarat/river) PASS · 3 anchors PASS · 4 teammate shasum 4802b6d0 unchanged PASS · 5 tris + render secs in world-blend.md PASS. Budget: total ~1.0 M tris (airport 578k, yaowarat 206k, backdrop 59k, river 56k, hospital 20k, highway 10k) ≤3 M; slowest shot 60 s ≤2 min.
**Open / gaps:** no distance haze (volume blacked out scene, HAZE=False); overview is dark; dog_river framing is mostly ferry hull; "Shadow buffer full" on airport shots; road grime/wet patches only partly; highway bevels + sound-wall material not done; airport is 572k tris from the terminal itself; Sigma did not re-review final renders.
**Needs Alpha:** `git rm -r --cached tools/blender/world/__pycache__` (agents are denied git rm) and commit; boat yaw (lies along river) is an art call.
