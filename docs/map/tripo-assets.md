# Tripo asset list (cap 800 credits)

Prompts target a realistic PBR look matching the airport terminal. Tier credits are estimates
(basic ≈ 20, +texture ≈ 40, HD ≈ 60 — verify against the Tripo plan). Each replaces the named
prop factory in `src/map/props/` without touching scene layouts.

| # | Asset | Prompt | Tier | Cr | Replaces (prop id) |
|---|---|---|---|---|---|
| 1 | River passenger boat (hero) | "Chao Phraya river commuter ferry boat, white and blue hull, open-sided covered deck with benches, rails, weathered, realistic PBR, game-ready, 24 m long" | HD | 60 | `river_boat` |
| 2 | Delivery truck (hero) | "Box delivery truck, white cargo box with rear roller door, cab with side mirrors, slightly dirty, realistic PBR, 8 m" | HD | 60 | `truck` |
| 3 | Street-food cart | "Bangkok street food cart, stainless steel counter, glass case, umbrella, gas bottle, realistic worn PBR" | +tex | 40 | `cart` |
| 4 | Tuk-tuk | "Thai tuk-tuk three-wheeler, worn paint, canopy, realistic PBR, game-ready" | +tex | 40 | `tuktuk` / `motorbike` variants |
| 5 | Motorbike | "Thai city motorbike, scooter style, scratched, realistic PBR" | +tex | 40 | `motorbike` |
| 6 | Hospital gate barricade | "Improvised barricade: two abandoned cars, sandbags, chain-link fence panels, razor wire, night, realistic PBR" | HD | 60 | `hospital gate` cars/`sandbags`/`fence` cluster |
| 7 | Yaowarat sign cluster | "Vertical Chinese-Thai shop signs stacked on a building front, red and gold, neon tubes, generic text, realistic PBR" | HD | 60 | `yw_sign` cluster |
| 8 | Taxi | "Bangkok taxi, pink sedan, roof light, realistic PBR" | +tex | 40 | `taxi` |
| 9 | Gold-shop frontage | "Chinese-Thai gold shop shopfront, red and gold signage, glass display, realistic PBR" | HD | 60 | `shophouse` (gold shop) |
| 10 | Pier ticket booth | "Small river pier ticket booth, corrugated roof, wood and steel, realistic PBR" | +tex | 40 | `river_booth` |
| 11 | Infected-passenger props (suitcase, bags) | "Silver hard-shell suitcase, scuffed, realistic PBR" | basic | 20 | `suitcase` |
| 12 | CCTV camera | "Dome CCTV camera on ceiling mount, realistic PBR" | basic | 20 | `cctv` |
| 13 | Security X-ray belt + frame | "Airport security X-ray scanner with belt, realistic PBR" | HD | 60 | `desk` (checkpoint) |
| 14 | Hospital bed / gurney | "Hospital gurney with sheet, realistic PBR" | +tex | 40 | `bench` (lab) |
| 15 | Wat Arun prang (landmark) | "Wat Arun central prang, Bangkok, low-detail but recognizable, realistic PBR" | +tex | 40 | `river_skyline` prang |
| 16 | Stall canopy + crates | "Market stall with canopy, crates and produce, realistic PBR" | +tex | 40 | `stall` |

**Total estimate: 720 credits** (cap 800; remaining ~80 as retry buffer).
Order of priority: 1, 2, 3, 4/5, 6, 7, 8, rest.
