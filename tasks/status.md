# War room: item assets task (Beta orchestrating)
Started 2026-12-17 · Alpha = human (away) · cheap models (Sonnet) for agents to save tokens

## Plan (numbered)
1. ✅ **Push** local commits to `main`.
2. **Beta:** auto-log also captures subagent transcripts (`<session>/subagents/*.jsonl`), so all AI-written code is logged.
3. **Epsilon:** art style guide `docs/art-style.md` from `~/Downloads/tripo wip for ai game making/image` + existing GLBs. Copy the concept images to `incoming/reference/`.
4. **Beta:** rewrite `tripo-prompts.md` to match the style guide (image-to-3D tips, consistent suffix).
5. **Delta-1:** asset pipeline `scripts/optimize-assets.mjs` (gltf-transform): `incoming/**.glb` → `public/models/*.glb`, textures ≤1024, compressed, size report.
6. **Delta-2** (after 3): item system `src/items/`: 8 gadgets from `items-brainstorm.md` shortlist as **procedural spy-style placeholder meshes** (auto-swapped for `public/models/<id>.glb` when it exists), sniff-glint pickup, mouth/vest/collar slots, the 4 effect primitives, demo spawn in the scene. `npm run build` passes.
7. **Sigma:** review 5 + 6 (bugs, rule breaks). Beta fixes, verifies in browser, commits.
8. Omega skipped (token budget). Debate only if a contested call appears.

## Asset decisions
- **Raw Tripo downloads stay out of git** (bone/medical raw files are 165–172 MB, over GitHub's 100 MB limit). Keep them in Downloads or the Tripo account.
- **Source GLBs** → `incoming/` (teammates' convention). **Game-ready optimized GLBs** → `public/models/` (committed, loaded by Vite).
- **Concept images** → `incoming/reference/` (committed: shows judges the style consistency).
- Target: each item GLB under 1.5 MB, whole build under 50 MB.

## 🟢 Active
- (none)

## ✅ Done
- 1, 2 (subagent transcripts now appended to the session log)
- 3 `docs/art-style.md` + `incoming/reference/` (8 images). Finding: refs are image-to-3D; human = woman police officer
- 4 `tripo-prompts.md` v3 (image-to-3D workflow, ~200 credits for 8)
- 5 `npm run assets`: 8 GLBs 49 MB → 9 MB in `public/models/`, `src/assets/loadModel.ts`
- 6 item system `src/items/` (8 gadgets, placeholders, slots, 4 effects, HUD)
- 7 Sigma review: fixed shared-model clone, empty bbox, dispose, swap-drop distance, key blur. Deferred: firecracker setTimeout on restart, touch buttons, skinned-model quantize check. Browser smoke test passes (`node scripts/smoke-test.mjs`)

## 🔴 Blocked on Alpha
- ~~Tripo gadgets~~ → replaced: 8 gadgets modeled via Blender MCP (`incoming/items/gadgets.blend` + GLBs, 20–60 KB each in `public/models/`). Look is clean/toy-ish, not weathered; optional Tripo upgrade later.
- Blender MCP: connected (Blender 5.3).
- Name conflict: Mango/Pim (design) vs Mochi/Krit (storyline); concept art shows a woman police officer.

## ⏸ Paused (Alpha)
- Alpha is generating Tripo versions of the 8 gadgets via Claude in browser (prompts: `tripo-prompts.md`). Drop GLBs in `incoming/items/<id>.glb`, run `npm run assets`.
- Next: `docs/items-api.md` + `ItemSystem.reset()` for team integration; item SFX; touch buttons.

## 💬 Discussion
- `dist/` is tracked by a teammate. Local `npm run build` changes it; don't commit it unless the team agrees.
