# Good Boy: crazy item brainstorm (proposal)

> Status: brainstorm, not decided. Version 0.1 · 17 Dec 2026.
> Rules this fits: zombies **hunt by sound**, Mango has **one mouth** (carries 1) and Pim has a **backpack** (stores several).
> Ranking: ⭐ = worth building first (cheap to make, creates a real choice).

## ✅ Shortlist v2 (after brainstorm loop + consistency check)
Global rules: **a mouth item muffles Mango's bark** (from game-mechanic.md). Mango **drops, nudges or shakes**, he never throws. Every effect is built from 4 engine pieces: radius stun, decoy noise point, speed multiplier, noise-radius change. Noise is 0–3.

| Item | Slot | Effect | Tradeoff |
|---|---|---|---|
| **Squeaky Decoy Drone** | vest | You steer a decoy: noise 3 in a 12 m radius for 8 s, cooldown 20 s | Mango stands still while steering. Pim waits |
| **Prik Pon Chili Bomb** | mouth | Drop or shake it: stun in a 4 m radius for 3 s. Single use | The sneezing is noise 2 in a 10 m radius. Mango can't bark for 5 s if he's inside the radius |
| **Tesla Bark Coil** | vest | Bark stuns in a 5 m radius for 2.5 s, cooldown 15 s | The crackle is noise 3 in a 15 m radius. In water the radius doubles and also hits Pim |
| **Silent Pads** | collar | Footstep noise 1 → 0 for 20 s | Slippery tiles. Pim loses track of Mango beyond 3 m |
| **KGB Smoke Canister** | vest | 6 m cloud for 6 s that **muffles sound**: noise from inside it drops to 0 | The hiss is noise 1. Pim freezes inside the cloud until nudged |
| **Firecracker String** | mouth | Drop it: pops run 20 m along the street over 10 s at noise 3. Single use | Wakes sleeping zombies on the whole street |
| **Rocket Harness** (Super Zoomies boost) | vest | Speed ×2.5 for 2 s in a straight line, cooldown 12 s | No steering. Hitting a prop spikes noise to 3 |
| **Pim's Transistor Radio** | backpack | Pim sets it down on Mango's signal: decoy noise 2 in a 10 m radius for 15 s | The horde comes to Pim's spot, so walk her away fast |

**Combos:** Firecracker → Tesla (bunch them up, then stun the clump) · Radio + Silent Pads (bait, then sneak her away while staying glued to her) · Smoke + Rocket (a silent dash, but a crash inside the cloud is still heard).
**Cut:** Hologram, Temple Bell, Earmuffs, Periscope, Kaiju, Laser Eyes, Fire Mints, Ice Pop, Spy Gum (they rely on smell or sight, sideline Pim, or are too cartoonish). **Merged:** Tesla Tail → Coil, flare → Firecracker, Takraw/toy → Decoy, Moo Ping → bone bait.
**Later, if time allows:** Bark Recorder, Cardboard Box (works only while silent), Grapple Leash (as the leash launch), Tuk-Tuk (blind Pim drives, Mango steers her), Amulet, Gas Mask (chapter 1).
**Model note:** `muay gai.glb` is probably a fighting rooster, so it could be a market chaos prop.

---
_Below: original raw brainstorm (v0.1), kept for reference._

## How items work
- **Sniff to find:** a gadget gives off a scent glint. Super Sniff shows rare ones through walls.
- **Equip slots:** collar (passive), vest (1 active gadget), mouth (1 carried item).
- **Backpack:** Pim holds spares. Swapping only happens when you're **next to her**, which is a reason to go back.
- **Every item has a downside.** Ideally the fix creates a new funny problem (pillar: Unleash the chaos).

## 1. Elemental gear (fight back)
| Item | What it does | The catch |
|---|---|---|
| ⭐ **Zap Collar** | A Thunder Bark that also stuns nearby zombies with electricity | The crackle is LOUD and calls more of them. Shorts out in water (great at the river level, bad for you) |
| **Tesla Tail** | Wag to charge it, then release a chain zap that jumps zombie to zombie | It also chains to Pim if she's close |
| **Fire Breath Mints** | One fiery bark that clears a lane | Sets stalls on fire, and fire is loud |
| ⭐ **Chili Bomb (prik nam pla)** | Throw a bag of Thai chili. Zombies sneeze, stop and are stunned | The sneezing is loud. If you get hit by it, Mango sneezes too, and you can't bark |
| **Ice Pop Paws** | Freezes a puddle so zombies slip | You slip too |
| **Smoke Biscuit** | Eat it, then puff a smoke cloud. Zombies lose your scent | Pim can't hear where you are inside it either |

## 2. Sound gadgets (the most valuable, because zombies hunt by sound)
| Item | What it does | The catch |
|---|---|---|
| ⭐ **Squeaky Decoy Drone** | A tiny RC squeaky toy you steer to lead the horde away | You stand still while you steer it. Battery runs out |
| ⭐ **Silent Paw Socks** | Footsteps make no noise. Pure sneaking | Slippery on tiles. Pim can't hear you nearby |
| **Bark Recorder Vest** | Record a bark, drop the vest, play it back later from a distance | It plays the LAST thing recorded, maybe Pim saying "Good boy" |
| **Firecracker String (Chinese New Year)** | Chain distraction that pulls the horde down a street for a long time | Everyone on the street wakes up, survivors included |
| **Temple Bell Collar** | Ring it and zombies freeze for a moment (supernatural) | Limited rings per level |
| **Noise-Cancel Earmuffs (for Pim)** | Pim stays calm and silent near the horde | She can't hear your bark signals |

## 3. Spy K9 / Cold War gadgets
| Item | What it does | The catch |
|---|---|---|
| ⭐ **Grapple Leash** | Shoot the leash to swing over a gap, or pull Pim across | Needs an anchor point. Pim screams on her first ride |
| **Periscope Tail-Cam** | Peek around corners from under a stall | Can't move while looking |
| **Rocket Booster Harness** | Super Zoomies boost in a straight line | No steering. Crashes into carts (chaos) |
| **Cardboard Box Stealth Mode** | Hide in a box. Zombies ignore it | Your tail sticks out. Pim tries to carry the box |
| **Dead-Drop Microchip** | Leave a scent beacon so Pim can walk to it on her own | Zombies can smell it too if they're close |
| **Hologram Collar** | Projects a fake Mango to distract | The hologram barks silently, so only smell-based enemies fall for it |
| **Gas Mask Snout** | Walk safely through the virus cloud (chapter 1) | Muffles your bark and blocks Sniff |
| **Spy Gum** | Sticks a door shut or a zombie's feet to the floor | Sticks to your paw if you step on it |

## 4. Thai street power-ups (local flavor)
| Item | What it does | The catch |
|---|---|---|
| ⭐ **Muay Thai Knee Pads (muay gai?)** | Turns a tackle into a knockback that can bowl over a line of zombies | Short range, so you have to go close |
| **Tuk-Tuk Key** | Mango drives a tuk-tuk with Pim in the back (escape set piece) | Very loud. The whole street follows |
| **Moo Ping Skewer** | Throw it as bait. Zombies AND street dogs chase it | The street dogs may fight you for it later |
| **Takraw Ball** | Kick it off walls to hit far switches or bells | Bounces back somewhere random |
| **Amulet (Phra Khrueang)** | One wish: undo one death or mistake | Only 3 in the game. Spend now or save? |

## 5. Too crazy (maybe for the ending)
- **Kaiju Kibble:** Mango grows huge for 10 seconds and stomps through. Everything in the city hears it.
- **Pack Whistle Satellite:** calls every dog in Bangkok (the Call of the Pack finale).
- **Laser Eyes Goggles:** cut a path straight through a wall. Pim: "What was that smell?"

## Why players replay
- **Loadout choice:** one mouth + one vest + whatever Pim carries means a different plan on each run.
- **Hidden gadgets:** rare items only show up with Super Sniff, so you come back to find them.
- **Combos to discover:** Zap + puddle, Chili + fan, Firecracker + tuk-tuk. "What if I…?"
- **Each level names a "signature" gadget** to encourage a new style (sneak run vs. chaos run).

## Build first (one level, about 4 items)
1. **Squeaky Decoy** (sound lure, the core verb)
2. **Chili Bomb** (stun, chaos)
3. **Zap Collar** (power fantasy + noise risk)
4. **Silent Paw Socks** (stealth alternative)
Plus bone / first-aid from `game-mechanic.md`. They reuse models already in `incoming/characters`.
