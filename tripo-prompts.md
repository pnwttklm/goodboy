# Tripo.ai prompts: K9 spy gadgets (shortlist v2)

**Style suffix (append to every prompt):**
`realistic PBR, tactical Cold War spy gadget, worn gunmetal and matte black rubber, olive drab canvas straps, small glowing LED accents, game asset, single object, centered, clean background, low-poly friendly`

**Tripo settings:** text-to-3D, PBR texture ON, low poly if available (under 20k tris). Export **GLB** to `incoming/items/<file>`.
Order = build priority.

| # | File | Prompt (then add the style suffix) |
|---|---|---|
| 1 | `decoy-drone.glb` | palm-sized olive drab RC toy car with a rubber squeaky dome on top, whip antenna, red LED |
| 2 | `chili-bomb.glb` | small burlap pouch with a brass pull ring and a stenciled red chili, drawstring top |
| 3 | `tesla-coil.glb` | dog harness back plate with copper wire coils, cracked bakelite casing, blue arc LEDs |
| 4 | `smoke-canister.glb` | dented green smoke canister on a strap, cyrillic stencil text, pull pin |
| 5 | `firecracker-string.glb` | string of red paper firecrackers coiled on a rusty metal spool with a timer fuse clip |
| 6 | `rocket-harness.glb` | dog harness with twin scuffed aluminium rocket tubes, orange exhaust glow, toggle switch |
| 7 | `transistor-radio.glb` | chunky 1960s Soviet transistor radio in a leather case, amber lit dial |
| 8 | `silent-pads.glb` | four black rubber tactical dog booties with velcro straps, one standing upright |

**After export:** tell Claude "items are in incoming/items". It will clean them in Blender (scale, origin, decimate) and wire them into the game.
