# Good Boy · The Other End of the Leash

**Team Infinite Corridor · Bangkok · Save the World**

Play Mochi, a police dog trying to get his partner Krit across Bangkok after an outbreak costs Krit his sight. Their only lead is a radio somewhere above an empty clinic. Their destination is Siriraj Hospital, on the far side of the Chao Phraya.

![Good Boy title screen](preview.png)

## Play

Open **dist/index.html** in a recent WebGL 2 browser, or extract **release/Good-Boy.zip** and open **index.html**. The release is one file with all models, fonts, music and effects included. There is no account, download during play or external service. Start with sound on. The game also shows visual cues for the whistle and other important sounds.

| From the title | What happens |
| --- | --- |
| **Start story** or **Continue story** | Play from the airport or return to the last local checkpoint. |
| **Demo** | A shorter live route for the jam. Start at the airport or Cloud 11. Enter skips a film. N or the demo clock advances one stop. |
| **Chapters** | Start at a chosen story stop. This replaces the campaign checkpoint. The two optional postscripts leave it alone. |
| **Scent trials** | Practice one of three K9 searches or play All three in sequence. Times are local. |
| **Settings** | Sound, music, Thai dialogue subtitles, mouse look, reduced motion, relaxed play and graphics quality. The instructions and menus are in English. |

Desktop Chrome with a keyboard and mouse is the primary playtest target. On a touchscreen, use landscape for more space, drag in the scene to look and use the stick and action buttons. Try **Graphics · low** on slower machines. Browser-local saves stay with that browser and origin. Moving the file, private browsing or clearing site storage can make a save unavailable. The Demo and Scent trials leave the campaign checkpoint intact.

## Controls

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
| Enter / N | Skip the current film / jump to the next stop in Demo only. |

## Build and verify

The verified setup uses Node.js 24 and npm 11. In the folder containing package.json, run the following commands.

```sh
npm ci
npm test
npm run package
npm run test:browser
npm run preview
```

* Open [the release preview](http://127.0.0.1:4173/). For development, **npm run dev** rebuilds on refresh at [port 4188](http://127.0.0.1:4188/).
* **npm run build** produces the self-contained HTML and verifies its ZIP. **npm run source** writes a separate source ZIP and SHA256SUMS. **npm run package** runs both. The supplied source ZIP includes optimized assets. Blender and the raw handoff are unnecessary for a normal build.
* **npm run test:browser** uses an installed Chrome through Playwright Core. It checks the release offline, then exercises a local test build with a controllable clock. The release omits those test controls.
* **DEMO=1 npm run test:browser** runs a timed rehearsal of the shorter story using controls, without the N shortcut. **TEST_BROWSER=webkit npm run test:browser** uses Playwright WebKit when installed. **CAPTURE=1** saves selected frames under qa/.
* **npm run uncut** uses a fresh headless Chrome to record 60 continuous seconds of real-time release gameplay with its own tab audio. It uses normal keys and pointer clicks. No microphone or system audio is requested.
* **npm run reel** and **npm run reel -- --thai** are optional. They render edited in-game pitch videos with local Chrome, WebCodecs and the game's own score. After rendering, run **npm run source** again to update the release hashes.
* **npm run lab** opens the team’s separate Vite equipment test at [port 5173](http://localhost:5173/). Run **npm run lab:smoke** while it is serving. **npm run lab:build** writes to qa/lab-dist and leaves the competition build alone. Use **npm run preview** for the actual game.
* See [the asset pipeline](INTEGRATION.md) only when changing a Blender district or a Tripo export.

## When you get stuck

1. **Gate C12** · Use F and Q. Select the traveller with both the gold diamond and two mint dots. E alerts Krit. After the case opens, R takes the lead. Steer between obstacles and bark to clear a path. Answer the darkness with E.
2. **Motorway** · Look left for Mali. Pass behind parked cars and wait out crossing traffic. Get Krit through the junction too.
3. **Cloud 11** · R at the clinic bench. F shows the route. The shop is a detour before or after the lift. R to ride, fetch the radio and ride back. R at a green stand borrows one optional upgrade for quiet steps, beacons or dashes. You can swap it upstairs. Follow the whistle to reconnect.
4. **Siam Paragon** · X for quiet steps. The service lane is left of the bus. Try a beacon before cutting across the plaza. If Krit waits, R nearby rejoins quietly.
5. **Yaowarat** · Reach Dao and watch the handoff. Follow the **last** holder of the red key. Use R for a replay and F to narrow the crowd.
6. **Sanam Luang** · E near a bell, then move across the red line and out of the rush. Use a different bell next. R bows, E calls. Dodge again and bark on gold. After the pack leaves, walk back to Krit.
7. **Chao Phraya** · Steer or use R to swim towards the marker. R grabs, then head back to the boat. E on the green signal hauls you in. Missed it? Wait for the next whistle. E also clears debris while swimming.
8. **Siriraj** · F finds the next corner. R at the bedside. Take the offered leash when ready. Save the photograph, visit Lumphini Park or follow the message from Cambridge.

For the team, [storyline](storyline.md), [game design](game-design.md), [mechanics](game-mechanic.md), [decisions](DECISIONS.md) and [the ten-minute pitch and dependency log](SUBMISSION.md) cover the finished route.
