# Art style (from team Tripo refs, Dec 16)
Refs: `incoming/reference/*`. GLBs: `incoming/characters/*.glb` (one mesh + one baked PBR material each; 1-3 textures; dog, girl, muay gai, zombie are skinned; bone, box, tuk-tuk static).

## Overall look
- **Photoreal / semi-realistic**, gritty "dystopian field gear". Not cartoon, not low-poly flat.
- Real proportions (German Shepherd, adult humans, real-world box/tuk-tuk). Only exception: Muay Gai = stylized painted anthro rooster (illustrated, not photo).
- Wear and dirt everywhere: scuffed, dusty, frayed edges, stains. Nothing is clean or glossy-new.
- Detail lives in the baked texture (stitching, buckles, MOLLE webbing, labels), not in geometry.

## Palette (observed)
- Olive drab `#5E6B3A` / `#6B6F3F` (harness, box, jacket)
- Tactical tan / khaki `#A58B63` / `#8C7A55` (pouches, pants, boots)
- Worn black `#2B2B2B` (buckles, handles, dog saddle)
- Faded red `#B22222` (bandana, signature accent on dog AND officer)
- Dog fur tan `#B9773A`, dark fur `#2A2118`; bone cream `#E3BE84`
- Hazard orange `#E8601C` (zombie vest, tuk-tuk wheel/lights); tuk-tuk blue `#1F4FA0`
- Muay Gai: red `#8E1B1B`, gold `#C9A24A`, rooster brown `#8A3B1E`

## Materials
- Fabric/webbing/canvas: rough, roughness 0.85-0.95, metalness 0.
- Hard rubber/plastic (box shell, handles): roughness 0.6-0.7, metalness 0.
- Metal (buckles, dog tags, badge): roughness 0.35-0.5, metalness 0.8-0.9, slightly dull.
- Fur/skin: roughness ~0.5-0.8. Girl GLB uses metallic 0, roughness 0.5.
- Painted vehicle metal (tuk-tuk): roughness 0.3-0.4, metalness 0.4; lights emissive.

## Lighting / background
- Refs: flat neutral light grey backdrop (`#D8D9DB`-ish), soft even studio light, full body, A-pose for humans, no cast shadow. Tuk-tuk is a night street photo with blue/orange neon.
- Game: dim dystopian corridor, cool-neutral ambient, a few warm/orange practical lights; red and orange accents pop against olive/grey.

## Silhouette and scale
- Dog is small (~60 cm shoulder); human ~1.7 m. Gadgets must read at dog scale: roughly 5-15 cm real size, chunky, simple outline.
- Worn gadgets sit ON the harness/back/collar (MOLLE pouches, side pouch, handle, tags); carried items fit in the mouth (bone-sized).
- Stay in tan/olive/black with ONE small accent (red, orange, or a glowing LED). Bulky rounded-rectangle shapes, rubber bumpers, buckles.

## Avoid
- Bright saturated toy colors, neon glow everywhere, chrome mirror finish, cartoon outlines.
- Thin spindly parts (break in low-poly), sci-fi gloss white plastic, large text/logos.
- Clean unworn surfaces, anything bigger than the dog's body.

## Tripo style suffix (paste)
`realistic game prop, military tactical gear style, olive drab and tan worn fabric and matte rubber, dull scuffed metal buckles, small faded red accent, PBR, weathered and dirty, chunky simple silhouette, neutral light grey background, single object, front 3/4 view, no text`

## How the existing results were made
Image-to-3D, not text-to-3D. Each GLB matches a clean reference on a plain backdrop (concept sheet + dog photo, box photo, bone photo, tuk-tuk photo, A-pose full-body character renders). The refs were AI-generated or found first, then fed to Tripo. For new gadgets, generate a plain-background 3/4 image first, then image-to-3D.

## Placeholder mesh palette (Three.js MeshStandardMaterial)
| use | color | rough | metal |
|---|---|---|---|
| body / shell | `0x5E6B3A` | 0.65 | 0.0 |
| fabric / strap | `0x8C7A55` | 0.9 | 0.0 |
| rubber / handle | `0x2B2B2B` | 0.7 | 0.1 |
| metal part | `0x9A9A94` | 0.4 | 0.85 |
| accent | `0xB22222` | 0.8 | 0.0 |
| LED / glow | `0xE8601C` (emissive same) | 0.4 | 0.0 |

## Human character
`woman-police.jpeg` shows a dark-haired woman police officer in tan/olive tactical vest, badge, radio, red bandana, with eyes open and no cane or dark glasses. Nothing in it reads as a blind girl, though the GLB is named "girl static rigged". Use "woman police officer" unless the design docs say otherwise.
