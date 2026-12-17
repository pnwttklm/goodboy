# Gadget items (Good Boy)

Spy K9 gadgets Mango can sniff out, pick up and use. Zombies **hunt by sound**, so every gadget has a noise or other cost.
Design source: `items-brainstorm.md` (Shortlist v2). Code: `src/items/`. Style: `docs/art-style.md`.

## Files
- `<id>.glb`: **Tripo.ai** models (image-to-3D, Dec 17), source quality, about 1.3–2.3 MB.
- `preview.png`: render of all 8 Tripo gadgets.
- `gadgets.blend`: earlier **Blender MCP** versions of all 8 (fallback, one collection per gadget).
- Game-ready copies: `public/models/<id>.glb` (textures 512 px webp + meshopt, about 0.12–0.21 MB). Rebuild with `npm run assets`.
- The game loads `public/models/<id>.glb` automatically and falls back to a procedural placeholder if it's missing.

## The 8 gadgets
| id | Name | Slot / key | What it does | Cost / risk |
|---|---|---|---|---|
| `decoy-drone` | Squeaky Decoy Drone | vest · Space | RC toy car with a squeaky dome. Loud decoy (noise 3, 12 m radius, 8 s) that pulls the horde away. Cooldown 20 s | Mango stands still while steering it. Pim waits |
| `chili-bomb` | Prik Pon Chili Bomb | mouth · Q | Burlap pouch of Thai chili. Dropped or shaken, it stuns zombies within 4 m for 3 s. Single use | Sneezing is noisy (noise 2, 10 m). Mango can't bark for 5 s if he's inside the radius |
| `tesla-coil` | Tesla Bark Coil | vest · Space | Copper coil harness module. A bark stuns everything within 5 m for 2.5 s. Cooldown 15 s | Crackle is noise 3 at 15 m. In water the radius doubles and hits Pim too |
| `smoke-canister` | KGB Smoke Canister | vest · Space | 6 m cloud for 6 s that **muffles all sound** inside it (noise 0). Cooldown 25 s | Hiss is noise 1. Pim freezes in the cloud until Mango nudges her |
| `firecracker-string` | Firecracker String | mouth · Q | Spool of red firecrackers. Dropped, the pops run 20 m down the street over 10 s (noise 3), dragging the horde along. Single use | Wakes every sleeping zombie on the street, including ones ahead |
| `rocket-harness` | Rocket Harness | vest · Space | Twin rocket tubes. Speed ×2.5 for 2 s (Super Zoomies boost). Cooldown 12 s | Straight line only. Crashing into props spikes noise to 3 |
| `transistor-radio` | Pim's Transistor Radio | backpack · R | Pim sets it down on Mango's signal: decoy noise 2 at 10 m for 15 s at her spot | The horde comes to **Pim**, so walk her away fast |
| `silent-pads` | Silent Pads | collar · passive | Rubber tactical booties. Mango's footsteps make no noise (1 → 0) for 20 s | Slippery tiles. Pim loses track of Mango beyond 3 m |

## Rules shared by all items
- **One mouth:** Mango carries one mouth item, and it **muffles his bark** while held.
- Slots: mouth, vest, collar (one each) + Pim's backpack (up to 3). Swap only when next to Pim.
- Picking up into a full slot drops the old item on the ground.
- **Combos:** Firecracker → Tesla (bunch them up, then stun the clump) · Radio + Silent Pads (bait, then sneak her away) · Smoke + Rocket (a silent dash; a crash is still heard).
