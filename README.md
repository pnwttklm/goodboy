# Good Boy · The Other End of the Leash

**Team Infinite Corridor · Bangkok · Save the World**

Play Mochi, a police dog trying to get his partner Krit across Bangkok after an outbreak costs Krit his sight. Their first lead is an emergency guidebook at Cloud 11. Their destination is Siriraj Hospital, on the far side of the Chao Phraya.

![Good Boy title screen](preview.png)

## Play

Open **dist/index.html** in a recent WebGL 2 browser, or extract **release/Good-Boy.zip** and open **index.html**. The release is one file with all models, fonts, music and effects included. There is no account, download during play or external service. Start with sound on. The game also shows visual cues for the whistle and other important sounds.

| From the title | What happens |
| --- | --- |
| **Start story** or **Continue story** | Play from the airport or return to the last local checkpoint. |
| **Demo** | **Start demo** lets Mochi lead. **Play demo yourself** starts with you in control. Switch either way with **H** or the **Take control / Resume demo** button. |
| **K9 Patrol** | Play three observation cases in Bangkok. Choose the fixed pitch run, a shuffled endless shift or one case to practice. Also available from the hospital photograph. |
| **Chapters** | Start at a chosen story stop. This replaces the campaign checkpoint. The two optional postscripts leave it alone. |
| **Scent trials** | Practice one of three K9 searches or play All three in sequence. Times are local. |
| **Settings** | Sound, music, Thai dialogue subtitles, mouse look, reduced motion, relaxed play and graphics quality. The instructions and menus are in English. |

Desktop Chrome with a keyboard and mouse is the primary playtest target. On a touchscreen, use landscape for more space, drag in the scene to look and use the stick and action buttons. Try **Graphics · low** on slower machines. Browser-local saves stay with that browser and origin. Moving the file, private browsing or clearing site storage can make a save unavailable. Demo, K9 Patrol and Scent trials leave the campaign checkpoint intact.

### Presenting the story

Start **Demo → Start demo** for a roughly 4½-minute run. The gold **Take control** button hands you the controls. The mint **Resume demo** button lets Mochi continue. Both are also in the pause menu. Switch as often as you like, including during a film or a call in the dark. When you take over during a film, the rest of that scene plays in full. **Skip film** goes straight to its end. **Skip chapter** keeps your current control mode.

For a live highlight, take over in the dark on the motorway. Let the room listen for Krit. Press **E** to bark, then **H** to let Mochi handle traffic. Pause with **Esc** for questions. Your story checkpoint is protected throughout.

## K9 Patrol

Use the **[43-second pitch video](presentation/Good-Boy-K9-43s.mp4)** on the projector. It includes all three cases at 1920 × 1080 with narration and [English captions](presentation/Good-Boy-K9-43s.srt). Save it for after the vote or as a backup because it reveals the answers. The [60-second reel](presentation/Good-Boy-K9-Reel-16x9.mp4) and [1:47 trailer](presentation/Good-Boy-K9-Trailer-Compact.mp4) remain available. Use the separate uncut recording for the competition submission.

Launch **release/Good-Boy-K9-Patrol.html** for a direct start, or open **index.html#patrol** in the regular build. Each call gives Mochi one bark. At Suvarnabhumi, track the passenger who leaves a suitcase behind. At Siam, tag the adult who leads Min away, then the person who steps in. In Yaowarat, watch a theft for five seconds and match the thief to the lineup.

| Choose | How to play |
| --- | --- |
| **Three cases** | The same three challenges each time. A miss still gets an evidence replay and the next case. Press **H** or **Vote** to hold the picture and timer for the audience. Select a person, resume with H, then confirm. |
| **Endless shift** | The order, outfits, crowds and clues change. Win three calls to shorten the timers. One miss ends the shift. Try the missed case again in practice. |
| **Case files** | Choose a case for a fresh crowd or replay the same one after the result. Settings → Relaxed removes the decision timer in practice. |

Each call starts with 30 seconds to decide. In Yaowarat you also get five seconds to see the theft. Turn up the sound for Krit and dispatch. When ten seconds remain, watch the exits and listen for the countdown.

| Control | Action |
| --- | --- |
| **C** or **Dog cam** | Switch between CCTV and a camera just behind Mochi. Both views follow the same people, time and dog position. |
| **WASD**, **Shift** | Enter the crowd, move and sprint. Drag to look around or turn with **J** and **L**. On touchscreens, use the stick. |
| **Z** | In dog cam, look through Mochi’s eyes. Drag down to see his paws. Press Z again to return to his shoulder. In CCTV, use Z or the wheel to zoom, drag to pan and **0** to reset. |
| **Click**, **tap**, **Tab** or **arrows** | Select a person. In dog cam **Q** locks the person at the centre. In a lineup, you can also choose a number. |
| **E** | Confirm a tag or bark. In dog cam with nobody selected, the first press locks the person in your sights. **X** clears a pick. |
| **F** and **R** | Show likely scent trails or replay once. The decision clock keeps running during the replay. |
| **H** | Hold the picture, radio and countdown for a vote during Three cases. H resumes. |
| **Esc** and **Enter** | Pause or skip a briefing or evidence replay. |

## Story controls

| Input | Action |
| --- | --- |
| WASD or arrows | Move relative to the camera. In the pull sequence steer left or right. |
| Move mouse | Look around without holding a button. Scroll for zoom where available. L toggles pointer capture. Z and C turn with keys. |
| Q | Hold to follow turns as you walk, or listen in the airport search. The gold marker also turns the camera. |
| F | Follow scent. At the river, listen and slow down. |
| E | Bark. Answer the whistle, give an alert or rally the Keepers. |
| R | Use the action in reach, including taking the lead, using the lift, picking up a clue or grabbing a swimmer. |
| Space | Ask Krit to wait or call him back where the streets allow. |
| X / Shift | Toggle quiet steps / dash in the direction of movement. Dashing breaks quiet movement. |
| B / T | Send a red beacon or equipped drone / eat the bone treat when hurt. |
| Click or tap / Tab | Select or cycle a person in a crowd. Confirm with E. |
| M / Esc or P / V | Map where available / pause / toggle sound. |
| H in Demo | Switch between automatic and live play from the same spot. The demo clock keeps running. |
| Enter / N | Skip the film / skip the chapter in Demo. On the last chapter N ends the demo. |

## Build and verify

The verified setup uses Node.js 24 and npm 11. In the folder containing package.json, run the following commands.

```sh
npm ci
npm test
npm run package
npm run test:browser
npm run test:patrol
npm run preview
```

* Open [the release preview](http://127.0.0.1:4173/). For development, **npm run dev** rebuilds on refresh at [port 4188](http://127.0.0.1:4188/).
* **npm run build** produces the self-contained HTML and verifies its ZIP. **npm run source** writes a separate source ZIP and SHA256SUMS. **npm run package** runs both. The supplied source ZIP includes optimized assets. Blender and the raw handoff are unnecessary for a normal build.
* **npm run test:browser** uses an installed Chrome through Playwright Core. It checks the release offline, then exercises a local test build with a controllable clock. The release omits those test controls.
* **npm run test:patrol** checks both direct entry points, three solves, wrong calls, timeouts, the audience vote, spoken dispatch, WASD, first-person paws, camera changes, zoom and rewind, a seven-case streak, retries, saves and portrait touch play offline. Use **TEST_BROWSER=webkit** with an installed Playwright WebKit to repeat it there.
* **node tests/chapters.mjs** runs every automatic demo. **MIXED=1 FULL_ONLY=1 node tests/chapters.mjs** checks that Mochi finishes after you take over at Cloud 11, in Yaowarat and on the river.
* **DEMO=1 npm run test:browser** runs a timed rehearsal of the shorter story using controls, without the N shortcut. **TEST_BROWSER=webkit npm run test:browser** uses Playwright WebKit when installed. **CAPTURE=1** saves selected frames under qa/.
* **npm run uncut** uses a fresh headless Chrome to record 60 continuous seconds of real-time release gameplay with its own tab audio. It uses normal keys and pointer clicks. No microphone or system audio is requested.
* **npm run reel** renders the [30-second story teaser](presentation/Good-Boy-Teaser.mp4) in 1080p at 30 fps with spoken English, music and game sounds. **npm run reel -- --thai** renders the [Thai-captioned version](presentation/Good-Boy-Teaser-TH.mp4) with the same voices. Chrome and WebCodecs produce the MP4s and matching SRT files in release/. Use **--proof** for a fast preview, then run **npm run source** after finishing the full renders.
* **npm run patrol:film -- --pitch** renders the 43-second video and English SRT. Run `npm run patrol:check -- pitch-wide` to verify them. The pitch kit uses these files from `release/` or the checked-in copies from `presentation/`.
* **npm run patrol:film** renders the full 1080p K9 trailer and English SRT. Use `npm run patrol:film -- --compact` for the smaller trailer or `npm run patrol:film -- --wide` for the 60-second 16:9 reel. The exports go to `release/` so you can review them before copying the MP4 and SRT pairs to `presentation/`.
* **npm run patrol:film -- --vertical** renders the portrait reel. Use **--case=1**, **--case=2** or **--case=3** for separate challenges with different answers. Add **--wide** to a case for a 16:9 version. **--proof** makes a low-resolution preview in qa/patrol/. Run **npm run source** to refresh hashes after final renders.
* **npm run patrol:check** checks the original five local renders for playback, frame content, audio and caption timing. Use `npm run patrol:check -- reel-wide trailer-compact` for the presentation edits, or specify `case1-wide`, `case2-wide` and `case3-wide` for the new challenges. Set **TEST_BROWSER=webkit** for the second browser. **npm run patrol:social** packages the four portrait cuts, covers, English caption files and suggested posts.
* **npm run pitch:kit** prepares the projector laptop ZIP once the game and landscape K9 trailer are built. It includes both launchers, the trailer and a private Driver folder with printed cues and answers. Keep this pack separate from the browser upload. Refresh its checksum with **npm run source**.
* **npm run lab** opens the team’s separate Vite equipment test at [port 5173](http://localhost:5173/). Run **npm run lab:smoke** while it is serving. **npm run lab:build** writes to qa/lab-dist and leaves the competition build alone. Use **npm run preview** for the actual game.
* See [the asset pipeline](INTEGRATION.md) only when changing a Blender district or a Tripo export.

## When you get stuck

1. **Gate C12** · Use F and Q. Select the traveller with both the gold diamond and two mint dots. E alerts Krit. After the case opens, R takes the lead. Steer between obstacles and bark to clear a path. Answer the darkness with E.
2. **Motorway** · Look left for Mali. Pass behind parked cars and wait out crossing traffic. Get Krit through the junction too.
3. **Cloud 11** · R in the food hall. F shows the route. The shop is a detour before or after the lift. R to ride, fetch the guidebook and ride back. R at a green stand borrows one optional upgrade for quiet steps, beacons or dashes. You can swap it upstairs. Follow the whistle to reconnect.
4. **Siam Paragon** · X for quiet steps. The service lane is left of the bus. Try a beacon before cutting across the plaza. If Krit waits, R nearby rejoins quietly.
5. **Yaowarat** · Reach Dao and watch the handoff. Follow the **last** holder of the red key. Use R for a replay and F to narrow the crowd.
6. **Sanam Luang** · E near a bell, then move across the red line and out of the rush. Use a different bell next. R bows, E calls. Dodge again and bark on gold. After the pack leaves, walk back to Krit.
7. **Chao Phraya** · Steer or use R to swim towards the marker. R grabs, then head back to the boat. E on the green signal hauls you in. Missed it? Wait for the next whistle. E also clears debris while swimming.
8. **Siriraj** · F finds the next corner. R at the bedside. Take the offered leash when ready. Save the photograph, visit Lumphini Park or follow the message from Cambridge.

For the team, [storyline](storyline.md), [game design](game-design.md), [mechanics](game-mechanic.md), [decisions](DECISIONS.md) and [the ten-minute pitch and dependency log](SUBMISSION.md) cover the finished route.
