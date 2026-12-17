# Good Boy · Player mechanics

The numbers here describe the campaign unless the row names a mode. [README](README.md) has the quick controls and spoiler guide. The simulation and rendering run locally in JavaScript.

## Movement, camera and partner

* Move with WASD, arrow keys or the touch stick. Keyboard diagonal input is normalized. Movement follows the camera. Rotate by moving the mouse, Z / C or dragging on a touchscreen. L opts into continuous pointer capture where supported. Turn off Mouse look in Settings to use dragging with a mouse. Overhead searches reserve the pointer for selecting people.
* Q faces the first visible segment of the route. Hold Q or the Face button to keep following its turns as you walk. The gold marker turns towards the route once. F displays a trail around obstacles and turns Mochi towards the next corner. M opens the map in supported scenes and pauses the action.
* Mochi sets the pace. Krit follows a path around obstacles and slows the pair when the leash is stretched. Its rendered line bends around obstructions. On an open street press R near Krit with no other action available for a wag and a quiet moment together.
* On the motorway and in Siam, Space leaves Krit waiting. Space at a distance barks and starts a recall. Krit follows until the leash can be clipped again. R nearby is the quiet way to reconnect. Both must be near the exit, with the leash attached.
* X toggles soft steps where infected people are present. Shift dashes in the current direction, cancels stealth and has a cooldown. Turning the camera into a wall shortens the camera arm. Low cars lift it. Krit fades when he would cover Mochi.
* The linked pair move at about 4 m/s, Mochi alone at 4.8, quiet walking at 1.7. A street dash lasts 0.39 seconds. This is a small-scale simulation with compressed travel distances.

**Implementation** uses [plans](src/route/plans.js), [path and vehicle contacts](src/route/paths.js), [street state](src/route/run.js), [lens](src/route/lens.js) and [input](src/input.js).

## Prologue · A trained nose

### Gate C12

The airport camera shows eight searchable people among background travellers. F marks the people with silver cases. Q identifies the sound of two clicks. Exactly one traveller has both. Click or tap a person or cycle with Tab, check the selected traits and use E to alert. Mochi runs to that person. A new game shuffles the people and clues.

The story search allows 60 seconds once active. Relaxed removes the countdown. Watch for a gold diamond and two mint dots if the sound is off.

### Pull through the terminal

R starts pulling forward. Steer with A and D or the stick. There are two stampedes with openings on opposite sides. Cross through the mint gap or bark close to the next crossing. A missed gap holds the pair in place. The air meter lasts 22 seconds once pulling starts in standard play. Retry restarts the evacuation.

At the blackout, E, Space, Enter or the visible button answers Krit. The same action returns on the river.

### Motorway

Start on an elevated deck. Pass stationary vehicles and four listeners, descend the ramp and cross the live lane. A car senses people in its path, brakes and can displace a body. Movement advances in small steps, stopping and rolling back an unresolved contact if a wall leaves nowhere to move. A hit causes stagger and brief protection. A parked bus can hide the next lane as well as shelter the pair.

The whimper is a choice. Approach the carrier by the left taxi. Press R once and stay close while Mochi works the catch. Freeing Mali brings her along, gives one emergency warning in the river and changes the photo. Skipping her never locks the player out of the ending.

## 1 · Cloud 11

1. Follow the marker into the fifth-floor food hall. R by the bench unclips the lead. Krit stays behind while Mochi searches.
2. F reveals a trail of jasmine balm. R at the lift moves between the food hall and the seventh-floor jam room. The floors have distinct navigation spaces.
3. Upstairs, follow the scent around the tables. R takes the emergency guidebook with a volunteer radio clipped to it. Bring it back to the lift.
4. Downstairs, listen for Krit or press E for a reply. R at his side clips the lead. Dr. Fah’s message names Siriraj and the sample.
5. Before reconnecting, visit the 7-Eleven counter if desired. One visit fills the kit to **two red beacons and one bone treat**. Taking only the radio provides one beacon. The shop can be visited on either leg.

**Optional jam-room choice.** Walk up to a green stand and press R. Mochi can borrow one [K9 prototype](src/route/gear.js) and exchange it at another stand on either pass. All three use existing controls. The direct path to the radio works with an empty vest.

| Prototype | Input | What changes |
| --- | --- | --- |
| Silent pads | X for quiet steps | Mochi makes no footstep noise and walks at 2.81 m/s instead of 1.73. Krit still makes a little noise. A bark, a dash or close contact can draw attention. |
| Decoy drone | B for a beacon | Fly the red signal off the route. Its sound can reach 30 m in Siam and lasts about ten seconds after launch. It uses one beacon charge. |
| Sprint rig | Shift for a dash | Recovery time drops by 40% on the streets and at the field. Collision checks stay active. |

The game saves after the unclip, supply pickup, floor changes, prototype exchange and radio pickup. A retry rebuilds the appropriate floor, equipment and companion state.

## 2 · Siam Paragon

Fifteen infected people occupy the plaza, lanes and approaches. The short central path goes through the densest group. The outer service lane to the left is longer and has cover. The routes reconnect at the exit. A map and the physical sign at the bus help the player commit to a route or change sides.

* Both partners make noise. Running carries farther than quiet steps. Solid cover dampens sound. Listeners turn towards a signal and search its **last position** until it fades. Close contact remains risky even when quiet.
* E calls attention to where Mochi barked. Keep moving afterwards. Leaving Krit behind cover and doubling back can work better than calling across a group.
* B sends a pulsing red emergency beacon to a clear spot off the route. It lasts about seven seconds. Its pulses draw nearby listeners away from the pair. A spent beacon is gone for that run. Mint markers identify listeners chasing a signal. The HUD shows how long it will last. Anyone still chasing the pair takes priority on the alert meter.
* Three shared points of protection cover either partner in these street encounters. A wind-up precedes contact. Break sight or dodge the swing. T spends one treat to restore full protection after a hit. Reaching zero offers a checkpoint retry.
* Unused items follow the pair to the field. A chapter start equips a playable baseline for that location.

See [listener behavior](src/route/hunters.js). The threat readout, sound markers and red feedback work alongside spatial effects.

## 3 · Yaowarat

Approach Dao’s tuk-tuk, then use R to review the dashcam. Follow the red ignition key through the pass. Pick the **final holder** in a lineup of 12. Other people share parts of the outfit. Match the hat, clothing and detail together. R replays the clip once. F narrows the field. E locks the choice. The active story search has 24 seconds. The recovered key starts the ride to Sanam Luang.

The music video on the street plays in the scene. The separate dashcam supplies the actual clue. [Search logic](src/search/rules.js) and [the camera and feedback](src/search/play.js) are shared with the trials.

## 4 · Sanam Luang

| Beat | What to do | What happens |
| --- | --- | --- |
| Lure | Get within 3.35 m of a bell. E, then step or dash sideways clear of the red line. | Muay Kai commits to the location. The impact rings a bell. Repeat at another post. |
| Last stand | Save a beacon for the approach or take the treat if hurt. | After two different bells, Krit shields Mochi. This story moment carries progress forward. |
| Bow | R when the amulet prompt appears. E when the game asks for a call. | The palace gate opens. Nine Keepers answer. This is a checkpoint. |
| Pack | Let Muay Kai miss. E while the ring is gold. | The group answers together. Three successful calls end the encounter. Missing a cue gives another cycle. |
| Reunion | Walk over to Krit and use R. | The pack leaves. The two partners head for the river. |

The pack phase restores three protection points. A normal opening lasts about 2.3 seconds. Relaxed and Demo allow 3.5. [The encounter](src/route/keeper.js) separates commitment, movement, impact, opening and recovery so the player can learn the rhythm. Skipping the films preserves the player’s bow, call and reunion actions.

## 5 · Chao Phraya

The boat stops at the market pier, old bridge and Wang Lang. Bring Noi and Lek aboard before Krit falls overboard. A rescue is a checkpoint. The current and moving hazards continue during a swim.

* WASD steers directly. R away from the target starts assisted swimming. Movement cancels it. F listens, slows things down and helps the camera turn. Shift gives a short burst of speed. E clears nearby debris for a short time.
* R within reach grabs the life ring. Swim back or use R to start assistance again. Respond with E during the green whistle cue to get a pull from the boat. A missed cue repeats.
* When Krit falls, answer him in darkness. On reaching him, the line is snagged. Time the first response to free it, then tow him back. The two rescued passengers can now help pull.
* If Mali was rescued she can warn the crew once at a critical moment. The current and hazard checks are in [flood.js](src/flood.js). The animated river and wake are rendered separately.

## Endings and replays

At Siriraj, F is the wayfinder in the corridor. R nuzzles Krit at the bed. Weeks later the player takes the loop with R. There is no timer on that choice. The game saves at the offer and clears the story checkpoint at completion. A downloadable photograph shows the family that made the crossing.

* **Sunday walk** uses the Blender park and the same camera. Explore, E to ask for a throw, F to track the bouncing ball, R to pick up, R near Krit to return. After three returns, keep walking or leave. No damage or time limit.
* **Infinite Corridor** opens on Killian Court. Answer Krit’s whistle inside the corridor. Both postscripts are also in Chapters and preserve a saved story.

## K9 Patrol

The [case rules](src/patrol/cases.js) generate one set of paths, outfits and decisions per call. Live play, rewind and the final evidence replay share those paths. Switch with C between CCTV and Mochi’s shoulder. WASD enters that view and moves the dog, Shift sprints, and J/L or dragging turns. Z toggles eye level. On touchscreens use the stick and drag to look. Select the person at the centre with Q. You can also click or tap a person or use the arrows and Tab. E confirms a tag or spends the one bark. X clears the selection, then the first tag. F narrows the field by scent. R rewinds once while the decision clock runs. In CCTV, Z or the wheel zooms in a crowd, dragging pans and 0 resets the camera. Movement, the final sprint and scent tracking all use Mochi’s last position. Dispatch follows the evidence, announces time pressure and reacts to the call.

| Call | Opening clock | Decision |
| --- | --- | --- |
| Suvarnabhumi · Left behind | 30 s | Several passengers have matching cases. Select the person who walks away without one. |
| Siam Paragon · The little star | 30 s | Track Min’s star balloon. Tag the adult who leads her away, then identify the person who stops them. Both calls must be right, in order. |
| Yaowarat · Five seconds | 5 s to watch, 30 s to choose | Compare hat, glasses, jacket strap and shoes. Press the number of the match, then E. |

**Three cases** uses fixed crowds and shows all three replays even after a miss. H holds the live image, radio and timer for a vote. The presenter may select someone while the room votes, then resumes with H to confirm. This mode has no records.

**Endless shift** shuffles all three calls into each block and avoids immediate repeats. All three cases start at 30 seconds. Three wins reduce the decision time to 26 seconds and six wins reduce it to 22. The lineup expands to six after three wins. Outfits, routes, luggage colours and stolen items change. One miss ends the streak. The player can practice the exact call that ended it.

**Case files** offers fresh crowds and same-crowd retries. Personal best times count only fresh, timed practice solves without scent or rewind. Relaxed removes the decision clock in practice. The five-second witness clip remains timed. A correct call earns 100 points, four per remaining second rounded up, 40 for leaving scent off and 25 for saving the rewind. Patrol records and the story checkpoint have separate local storage entries.

## Scent trials

| Trial | Searchable people | Standard clock | Skill |
| --- | ---: | ---: | --- |
| Terminal Watch | 15 | 30 s | Match the only person with both the diamond and the double click. |
| Save My World | 16 | 20 s | Track the red radio through two handoffs. Use one replay or the scent shortlist. |
| One Bark | 24 | 35 s | F finds amber trails. Select a person to follow or move close. Look for “Fever scent” before spending the one bark. |

Each trial can be played alone or as part of All three. The score uses active search time plus three seconds per mistake on the successful attempt and five seconds per retry. Relaxed runs do not set records. Choices shuffle on a new run. A retry preserves the challenge. [Trial rules](src/trials.js) hold local best times separately from the campaign.

## Demo and accessibility

Demo → Start demo plays the story automatically. H hands control to the player. Play demo yourself gives manual control from the first shot. Demo increases ordinary travel speed to about 5.6 m/s, uses shorter edits of the original films, asks for one bell and one pack call and starts the river at Krit’s rescue. Enter skips the current film. N or the on-screen demo clock jumps a stop, including during a difficult encounter. Regular story progression remains independent. The timer pauses with the game.

Settings include Thai dialogue captions, independent music and sound toggles, reduced camera motion, graphics quality and Relaxed. Esc or P pauses, shows recent lines and gives access to the current controls. Street maps also pause the action. The game pauses on lost focus. Settings, trial records and the story checkpoint use separate browser storage entries.
