# Good Boy · Decisions and playtest findings

Team Infinite Corridor · Bangkok · December 2026

## What changed after the first playthrough

The clearest moment was a question in the dark. The player already knew the answer. The least convincing part was arriving in a new district just because the last challenge ended. The revised route keeps the question, gives each move a reason and lets the player take the lead.

| Choice | Reason and consequence |
| --- | --- |
| Follow Mochi and Krit | The team chose these names. Krit is his police partner and the person he trusts. The shepherd in the supplied Tripo export wears a working vest, a red scarf and a small amulet. |
| Make the clue audible | The clinic volunteer smells of jasmine balm. Mochi can follow that smell and recognize a voice. Krit understands Dr. Fah’s directions. The radio naturally leads to the hospital. |
| Use Cloud 11 floor 7 | The team placed the jam on seven. Follow the [visitor directions for theCOMMONS](https://thecommonsbkk.com/cloud-11/contact) to food and shops on five. Leave Krit at the GrandStand, stock up, ride the lift and follow jasmine to the guidebook. The [architect’s project images](https://snohetta.prezly.com/snohettas-cloud-11-completed-in-thailand-with-the-countrys-largest-elevated-creative-park) informed the bridges, glass and elevated park. Our playable floor plan is fictional. |
| Keep an ordinary promise | The biscuit in the airport returns at discharge. A bark from the train window leads to Sunday fetch in the same park. Neither reward needs a score screen. |
| Let the player risk a detour | The puppy changes the river and photo. The shop gives Mochi a treat and a second flare. The player can finish without either detour. |
| Make a bark risky | Infected workers pursue the last sound. Footsteps from either partner count. A distant recall is audible. Walking back to clip the leash quietly becomes a choice. |
| Offer one project on loan | All eight new Blender pieces have a place on floor seven. The radio is the clue. Three stands change quiet steps, the red flare or the dash. Four other projects stay on display. Borrowing is optional and reversible in the jam room. |
| Keep the team’s equipment lab available | Vite builds the separate test scene in qa/lab-dist. The story uses the shared Blender models, existing controls and save system. Opening the repository index directly goes to the story. |
| Bring two red flares to Paragon | B throws a flare off the walking line. The infected turn toward the landing and pursue the sound, leaving room for Krit. The optional rover moves the lure. A spare flare also works in the field. |
| Use Dao in Yaowarat | Dao is an original Bangkok performer played by the supplied rig. An original dance loop and music give the street a life of its own. Bark to stop a gold-shop robbery for a treat, then catch her performance in the middle of the street. Her dashcam shows who took the red key, and she drives the evacuation tuk-tuk. No real performer, music video or recording is reproduced. |
| Introduce Muay Kai early | A fight-night ad on a bus shows the comb and headband. A crow lets Krit identify him before the player knows what is coming. |
| Put the player in charge of the comeback | Two different bells draw a rush. Krit shields Mochi. Run out of the flying knee’s landing circle. Sidestep the return charge and bark on gold. Three pack strikes finish the full fight. The continuous demo shows one bell and two counters. The nine Keepers are fictional. The palace and amulet are treated respectfully. |
| Give the river back to the pair | The guardians leave. Krit helps pull Noi and Lek aboard. The two people they helped can return the favor when he falls in. |
| Let Krit’s sight fully return | The player sees him recognize the scarf. His final gesture waits for a response. The photograph ends the campaign. The wider outbreak remains a reason for a separate trip to Cambridge. |
| Preserve all three searches | The airport and key search have roles in the campaign. The three larger challenges are in Scent trials, with independent best times and an All three run. |

## World and controls

The team’s Blender master was the source of geometry and placement. The camera, walking surfaces, collision volumes, dramatic lighting and interactions were built around selected locations. The team called the source a WIP. Distances, grades and empty stretches were adjusted for play. Each district allows free movement within its bounds. Train, road and film transitions connect them. This is a directed journey across Bangkok with optional exploration.

Free mouse movement pans the travelling camera. Clicks pick people in overhead searches. Touch players drag. Q turns towards a route and holding it keeps the next bend in view. This last change came from a recorded motorway run where a player following scent ended up looking at a barrier after a turn. Q changes the view only. On the motorway a player still needs to look for the moving car and decide when to cross.

Use Three.js for the renderer and JavaScript for movement, contacts, pathfinding, animation, loading and audio. Preprocess the art once and include optimized inputs so the game runs offline. See [integration](INTEGRATION.md) for sources and exceptions.

## Visual direction

The [Afterlight guide](https://learn.chatgpt.com/blog/building-afterlight-with-astra) informed the lighting pass. The source scene supplies both the collision layout and the offline lighting bake. In supported districts, press G to compare bounced colour and occlusion with the same exposure. Native resolution is available in Settings. Auto scales down on slower laptops.

We used [Shuto Edenfall](https://shuto-edenfall.tokengremlin.chatgpt.site/) to study street reflections and readable silhouettes in traffic. [Grand Palace Bangkok](https://grand-palace-bangkok.tonzu69.chatgpt.site/) informed the stepped halls and gold roof detail at Sanam Luang. [Rain in the Rice Valley](https://rain-in-the-rice-valley.cheekycress64.chatgpt.site/) suggested how to combine fine rain, vegetation and surface movement. The scene geometry, material work and choreography are local to this game.

Krit wears a service pack, a Thai shoulder patch and the red thread on his wrist. The gauze follows his face and clears his ears. When he recognizes the scarf, his eyes and mouth animate with the dialogue. The chapter test measures his hand against Mochi’s head at the bedside and his muzzle when the biscuit changes hands.

The same entrance frames the urgent night handover and the quiet walk home. The morning camera catches light through cassia flowers and the reflection on wet tiles. The gilded roofs in the distance echo the earlier fight. The print uses a separate camera and resolution, so the laptop window does not crop the family.

The terminal skylights cast bands across the floor and the morning sky reflects in the traffic outside. The final camera pass keeps bright details in linear light, softens glare and leaves the interface sharp. Low graphics and devices without floating-point colour buffers use the direct renderer. The river reflects the skyline and pier lights as the rescue moves toward Siriraj.

## Presentation and checks

Choose **Demo → Start demo**. Mochi uses the regular actions to solve the case, save Mali, retrieve the guidebook, cast two flares, recover the key, counter Muay Kai, rescue Krit and take the leash. The photo ends the pitch. The MIT epilogue and Sunday fetch have separate demos.

**Esc → Chapters** offers a hands-free run beside each playable stop. Times are rounded standalone rehearsal measurements. A chapter name starts manual play and replaces the campaign checkpoint, except in the two bonus locations. Each Demo preserves it. **H** and the on-screen **Take control / Resume demo** button switch control in either direction. The pause menu offers the same action. **Enter** skips a film. **N** skips a chapter, keeping the current control mode, or ends the demo at its last stop.

The session keeps the clock, the chapter limit and the clues seen in Yaowarat. When the presenter hands back, Mochi plans from his current position and remaining supplies. Time spent on live play never speeds up the next scene. Taking over during a film restores the remaining original footage at the frame on screen. Handing back keeps that film continuous, then uses the shorter edits from the next film onward.

The opening now keeps the two-note whistle and the dispatch call together. Krit tells Mochi to choose the way, explains why he stays at Cloud 11 and remembers the other half of the biscuit at Siriraj. The terminal search and last walk play at normal speed. The demo clock includes loading and excludes pauses. Continuous mode prepares one upcoming district offline and quickens the longer walks. The new 1600 × 900 offline Chrome recording reached the photograph in 4:32 from **Start demo**. The backup runs 4:39 including the title and closing hold. Allow for slower hardware and extra time on manual sections.

For a backup, run `npm run build`, then `npm run uncut -- --story`. It records the offline Chrome game tab at 1600 × 900 with stereo sound, checks for the ending photograph and preserves the checkpoint. The separate `npm run uncut` records the one-minute gameplay submission.

Run `node tests/chapters.mjs` for hands-free coverage at a stepped clock, including every stop, the full route and checkpoint safety. `npm run test:browser` covers the ordinary campaign. `DEMO=1 npm run test:browser` covers **Play demo yourself**. Use `MIXED=1 FULL_ONLY=1 node tests/chapters.mjs` to rehearse switching mid-route at Cloud 11, the key handoff and the river.

* Keep the cinematic campaign and the timed pitch route separate. Starting a demo or trial leaves the story checkpoint alone.
* For crowded screens, test compact portrait and landscape sizes. Check that the selected scent remains visible, the action buttons are reachable and the subtitle speaker has space.
* Check the picture at the instant a line is said. Krit’s eyes and Mochi’s scarf should both be visible during the recovery. The last door should be open when the camera holds on Mochi.
* On a skipped film, the same gameplay state has to be available as on a watched film. The last leash choice survives a reload.
* The judges’ one-minute capture uses real-time release controls and the tab’s own audio. The separate 30-second teaser cuts from the biscuit promise to the rescue and stops before the ending. English and Thai captions share an English voice track.

## Scope and handoff

The game is a work of fiction. No measured street distances, real room plan, medical treatment, royal history or institutional partnership is being asserted. The Thai setting is reflected in local places, signs, music and dialogue captions. The menus and action labels remain in English. The score, animals, footsteps, vehicles, ambience and impacts are synthesized. Story dialogue is captioned. The story teaser and K9 Patrol use locally synthesized English voices.

The software tests use browsers on a single development computer. A second laptop, a check on the intended event display and approval of the public submission still belong in the team handoff. See [the pitch and submission checklist](SUBMISSION.md).
