# Tripo.ai prompts: K9 spy gadgets (v3, matches `docs/art-style.md`)

**Method (same as the existing assets):** image → 3D, not text → 3D.
1. Make a reference image first (Tripo text-to-image, or ChatGPT image): **image prompt** below + style suffix.
2. Feed that image to Tripo **image-to-3D**, with PBR texture ON. Skip HD texture and Smart Mesh (save credits, ~25 credits each → about 200 for all 8).
3. Download GLB → `incoming/items/<file>` → run `npm run assets` (makes `public/models/<id>.glb`; the game swaps it in automatically).

**Style suffix (paste after every image prompt):**
`realistic game prop, military tactical gear style, olive drab and tan worn fabric and matte rubber, dull scuffed metal buckles, small faded red accent, PBR, weathered and dirty, chunky simple silhouette, neutral light grey background, single object, front 3/4 view, no text`

**Rules:** real size 5–15 cm (fits on a dog harness or in its mouth). One accent only (faded red, hazard orange, or one small LED). No shiny chrome, neon, toy colors or thin spindly parts.

| # | File | Image prompt (+ suffix) |
|---|---|---|
| 1 | `decoy-drone.glb` | small rugged olive RC toy car with a black rubber squeaky dome on top, short stubby antenna, one small orange LED, rubber bumpers |
| 2 | `chili-bomb.glb` | small burlap pouch tied with cord, dull brass pull ring, faded red chili stencil, a few dried red chilies peeking out |
| 3 | `tesla-coil.glb` | chunky olive dog harness back module with wrapped copper coil and two dull metal prongs, cracked black bakelite casing, one small blue-white LED |
| 4 | `smoke-canister.glb` | dented olive drab smoke grenade canister with webbing strap, faded stencil band, dull metal pull pin |
| 5 | `firecracker-string.glb` | coiled string of faded red paper firecrackers wound on a rusty metal spool, simple black timer clip |
| 6 | `rocket-harness.glb` | olive dog harness with two short scuffed aluminium tubes on the sides, black rubber end caps, small hazard orange stripe, toggle switch |
| 7 | `transistor-radio.glb` | chunky 1960s transistor radio in a worn tan leather case with strap, round dial with dim amber glow, metal speaker grille |
| 8 | `silent-pads.glb` | one black rubber tactical dog bootie with tan fabric cuff and velcro strap, thick quiet sole |
