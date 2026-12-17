# Good Boy · Decisions and playtest findings

Team Infinite Corridor · Bangkok · December 2026

## What changed after the first playthrough

The clearest moment was a question in the dark. The player already knew the answer. The least convincing part was arriving in a new district just because the last challenge ended. The revised route keeps the question, gives each move a reason and lets the player take the lead.

| Choice | Reason and consequence |
| --- | --- |
| Follow Mochi and Krit | The team chose these names. Krit is his police partner and the person he trusts. The shepherd in the supplied Tripo export wears a working vest, a red scarf and a small amulet. |
| Make the clue audible | The clinic volunteer smells of jasmine balm. Mochi can follow that smell and recognize a voice. Krit understands Dr. Fah’s directions. The radio naturally leads to the hospital. |
| Use Cloud 11 floor 7 | The team’s competition notes place the main event on seven. The empty jam room, shop and emergency route are a reconstruction. The supplied garden and lift position anchor the playable route. |
| Keep an ordinary promise | The biscuit in the airport returns at discharge. A bark from the train window leads to Sunday fetch in the same park. Neither reward needs a score screen. |
| Let the player risk a detour | The puppy changes the river and photo. The shop offers one treat and a second beacon. The player can finish without either detour. |
| Make a bark risky | Infected workers pursue the last sound. Footsteps from either partner count. A distant recall is audible. Walking back to clip the leash quietly becomes a choice. |
| Offer one project on loan | All eight new Blender pieces have a place on floor seven. The radio is the clue. Three stands change quiet steps, the red beacon or the dash. Four other projects stay on display. Borrowing is optional and reversible in the jam room. |
| Keep the team’s equipment lab available | Vite builds the separate test scene in qa/lab-dist. The story uses the shared Blender models, existing controls and save system. Opening the repository index directly goes to the story. |
| Use a red rescue beacon | A pulsing light and sound are easy to read in a busy street. The same item draws attention at the field. |
| Use Dao in Yaowarat | Dao is an original Bangkok performer played by the supplied rig. An original dance loop and music give the street a life of its own. Her dashcam holds a useful clue and she can drive the evacuation tuk-tuk. No real performer, music video or recording is reproduced. |
| Introduce Muay Kai early | A fight-night ad on a bus shows the comb and headband. A crow lets Krit identify him before the player knows what is coming. |
| Put the player in charge of the comeback | The first two bells establish the movement pattern. Krit shields Mochi. The bow, the call, the dodges and the rallies remain playable. The nine Keepers are fictional. The palace and amulet are treated respectfully. |
| Give the river back to the pair | The guardians leave. Krit helps pull Noi and Lek aboard. The two people they helped can return the favor when he falls in. |
| Let Krit’s sight fully return | The player sees him recognize the scarf. His final gesture waits for a response. The photograph ends the campaign. The wider outbreak remains a reason for a separate trip to Cambridge. |
| Preserve all three searches | The airport and key search have roles in the campaign. The three larger challenges are in Scent trials, with independent best times and an All three run. |

## World and controls

The team’s Blender master was the source of geometry and placement. The camera, walking surfaces, collision volumes, dramatic lighting and interactions were built around selected locations. The team called the source a WIP. Distances, grades and empty stretches were adjusted for play. Each district allows free movement within its bounds. Train, road and film transitions connect them. This is a directed journey across Bangkok with optional exploration.

Free mouse movement pans the travelling camera. Clicks pick people in overhead searches. Touch players drag. Q turns towards a route and holding it keeps the next bend in view. This last change came from a recorded motorway run where a player following scent ended up looking at a barrier after a turn. Q changes the view only. On the motorway a player still needs to look for the moving car and decide when to cross.

Use Three.js for the renderer and JavaScript for movement, contacts, pathfinding, animation, loading and audio. Preprocess the art once and include optimized inputs so the game runs offline. See [integration](INTEGRATION.md) for sources and exceptions.

## Presentation and checks

The first measured Demo run reached the photo in 407 seconds of simulation time, including 259 seconds of film. The [shorter edits](src/demo.js) keep the same actions and normal playback speed, including the player’s two answers in darkness. Rehearse with **npm run test:browser** and **DEMO=1 npm run test:browser**. Automated game time excludes time spent loading, reading and deciding what to do.

* Keep the cinematic campaign and the timed pitch route separate. Starting a demo or trial leaves the story checkpoint alone.
* For crowded screens, test compact portrait and landscape sizes. Check that the selected scent remains visible, the action buttons are reachable and the subtitle speaker has space.
* Check the picture at the instant a line is said. Krit’s eyes and Mochi’s scarf should both be visible during the recovery. The last door should be open when the camera holds on Mochi.
* On a skipped film, the same gameplay state has to be available as on a watched film. The last leash choice survives a reload.
* The judges’ one-minute capture uses real-time release controls and the tab’s own audio. The two edited films are extras for presenting.

## Scope and handoff

The game is a work of fiction. No measured street distances, real room plan, medical treatment, royal history or institutional partnership is being asserted. The Thai setting is reflected in local places, signs, music and dialogue captions. The menus and action labels remain in English. The score, animals, footsteps, vehicles, ambience and impacts are synthesized. Dialogue is captioned, with no recorded voice cast.

The software tests use browsers on a single development computer. A second laptop, a check on the intended event display and approval of the public submission still belong in the team handoff. See [the pitch and submission checklist](SUBMISSION.md).
