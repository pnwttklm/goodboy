# Notes: NPC + Krit asset experiments (not shipped)

Session: Claude Code (kit / Bedrock), 17 Dec 2026, ~10:00–11:50. Full transcript: `claude-kit-1216-01.md` (auto-log, same session).
Status: **explored, then dropped**. A teammate found a better NPC solution, so none of the code or models below were committed. This note records what was tried and why.

## Goal
The crowd NPCs in the search puzzle ("Who has the red key? Match the hat, shirt and accessories") are instanced primitives (`src/search/crowd.js`). They didn't match the realistic Tripo style of Mochi. Alpha generated realistic Tripo parts: 3 base bodies (man, woman, old man; white T-shirt + light grey pants, ~10k tris, unrigged A-pose), hats (cap, beanie, sun hat) and accessories (glasses, face mask, bag).

## What we built (local only)
1. **Variation by shader, not by more models:** `src/npc/realistic.ts`, `loadNpcKit().make({ body, coat, pants, hat, mark, glasses, bag, facemask })`.
   - The shirt and pants are found per pixel: a low-saturation texel inside a height band (shirt above the hips, pants below) is recolored to the puzzle's 7 `shades`. Texture folds are kept, and baked highlights are flattened (`mix(0.72, 1.0, lum)`) so the cloth reads as matte cotton.
   - The puzzle "details" (white stripes, shoulder strap, jacket trim, plain) are drawn in the same shader. Materials are cached per (body, coat, pants, mark) so many NPCs stay cheap.
   - 2–3 bodies × 7 colors × 4 details × 5 headwear × 3 accessories = hundreds of looks from ~9 GLBs.
2. **Accessory fitting:** the first version fitted hats and glasses from a rough head bounding box, and they looked wrong (floating hats, glasses 4 cm in front of the face, the mask rotated 90°). Fixed by measuring face landmarks per body (skull top, eye, ear, nose tip, back of skull) from side renders and aligning each part to them. Headphones were procedural (no model).
3. **Headless render pipeline for checking art:** Playwright + Three.js pages in `tasks/render/` (lineups, head close-up fit sheets at 25° and 90°), with transparent PNG output for slides.
4. **Krit (police officer):** the Tripo model came with a fused white blindfold and goggle eye cups (no eyes modeled under them). A subagent (Delta-Police) tried removing it in Blender via the MCP: head swap from the realistic base man, or delete the cloth and fill and paint. The outputs were `krit-sighted.glb` / `krit-blind.glb`.
5. An earlier attempt to shrink a 5M-tri "man police" model in Blender hung, and the job was dropped (replaced by the 24.6k-tri soldier model).

## Why it was dropped
- **Unrigged bodies can't walk.** The current crowd animates legs procedurally; realistic static A-poses would need rigging (Tripo auto-rig ~20 credits + walk ~20 per body, or a scripted Blender armature + auto weights).
- The teammate's approach fit the existing crowd system better, with less integration risk before the 15:00 deadline.

## Lessons
- Check fit with **close-ups from 2 angles**, not a full-body lineup. Small lineups hid every fit bug.
- Tripo textures bake in lighting, so recolor shaders must flatten highlights.
- Heavy Blender jobs (5M tris) block the MCP and time out. Decimate in smaller steps or pre-shrink first.
