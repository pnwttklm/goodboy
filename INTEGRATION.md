# Good Boy · Map, actors and offline build

## Source of record

The asset handoff is on [Goodboy main at c681780](https://github.com/pnwttklm/goodboy/tree/c681780/incoming). The team added project procedures at 8638cbb and [the gadget set](https://github.com/pnwttklm/goodboy/tree/0564b0e/incoming/items) through 0564b0e. All raw art stays under **incoming/**. The separate map prototype branch is retired. The two original games in **old/** informed the mechanics and supplied parts of the procedural art, rigging and audio.

Open **incoming/map/Bangkok_Master_WIP.blend** with its sibling files in place. It references 17 linked Blender libraries. This export uses the evaluated master with instance transforms, visibility and object placement applied. Standalone studies, the detached lounge and the other reference files are available to the artists. They are not stitched into a second overlapping city.

The imported scene had 29,006 evaluated visible instances and 14,613 distinct mesh buffers. The current 14 output groups contain 10,086 selected object instances and 1,006,836 triangles in total. The game creates the groups it needs for each chapter. The authoritative counts are in [layout.json](src/assets/city/layout.json). The counts exclude additions drawn directly in Three.js.

## What comes from the master

| Area | Geometry reused | Gameplay additions or adjustments |
| --- | --- | --- |
| Suvarnabhumi | Terminal floor, architecture, check-in, fixtures and signage | Clear camera lanes, animated travellers, clue overlays, case and evacuation crossings |
| Airport motorway | Deck footprint and dimensions | Regraded sections, rails, city, vehicles, live traffic and a carrier |
| Cloud 11 | Courtyard, elevated garden, circulation, lift position, structures and planting | Traversable levels, clinic, shop, lift sequence, fictional jam-room layout and scent route |
| Last train | True Digital Park, EMSPHERE, Lumphini, CentralWorld and Wat Pathum Wanaram | Original carriage and animated passing scenery. The route is compressed for the film. |
| Siam Paragon | Plaza, entrance, structures, pool and pillars | Lane layout, cover, fight poster, sound-sensitive crowd and wet surface |
| Yaowarat | Street and shopfront geometry | Food stalls, light signs, dancer video wall, dashcam, tuk-tuk and people |
| Sanam Luang and Wat Phra Kaeo | Field blockout and temple grounds | Grass, playable boundaries, palace gate, bell posts, guardians and charge indicators |
| River and Siriraj | Water cross-sections, riverbank structures and craft | Navigable channel, current, floating debris, rescue boat, hospital facade, ward and recovery plaza |
| Sunday walk | Lumphini paths, lake, trees and ground | Water surface, bank limits, trunk collisions, flowers, ball and fetch logic |

The river surface supplies width samples in [banks.js](src/assets/city/banks.js). The park’s shoreline is built from lake triangles. Obstacles such as columns, beds, cars, furniture and hedges also have deliberate play volumes. A visual mesh is not automatically a walkable floor. Check both the dog and handler at narrow turns after changing a model.

The [Cloud 11 architects’ overview](https://www.snohetta.com/projects/cloud-11-2) informed the garden and massing. The team notes place the jam on floor seven. The actual furniture, clinic, shop location and path are fictionalized.

## Re-exporting art

A normal **npm ci** and **npm run build** uses the optimized assets in **src/assets/** and needs no raw art or Blender. To regenerate the city, use the full repository. The working export used Blender 5.3.1 with the following command from the repository root.

```sh
blender --background --factory-startup --disable-autoexec incoming/map/Bangkok_Master_WIP.blend --python-exit-code 2 --python scripts/import/master.py
npm run assets:city
npm run assets:cast
npm run assets:items
npm test
npm run package
npm run test:browser
```

* [master.py](scripts/import/master.py) runs exclusively inside Blender during art preparation. It reads the scene, writes mesh data, material descriptions and selected image data to **qa/export/** and never saves the original project. It uses Blender’s native Python API and bundled NumPy. No Python code is bundled, run in the browser or compiled to the web.
* [source.mjs](scripts/import/source.mjs) transforms the master into district-local meters in double precision, using the Blender X, Z, −Y axes for Three.js X, Y, Z. [districts.mjs](scripts/import/districts.mjs) chooses visible detail, reserves playable space and records landmarks and collision extents. Review object names when an artist renames collections.
* [city.mjs](scripts/import/city.mjs) simplifies selected meshes, samples material and packed image colors, packs local positions and indices, then compresses each district. To refresh two sections after a full export use **node scripts/import/city.mjs airport cloud**. Generated data belongs in **src/assets/city/**.
* [master.js](src/route/master.js) inflates the active group, checks the data length and rebuilds batched Three.js geometry. [plans.js](src/route/plans.js) pairs the imported layout with each district’s interactive locations and additional volumes.
* Camera and actor coordinates in [films.js](src/route/films.js) are local to these cuts. When moving an entrance or bell, check the arrival film, the first playable frame, the map, all checkpoints, and the result of pressing Enter mid-shot.

## Tripo handoff

All seven GLBs under **incoming/characters/** are used. [cast.mjs](scripts/import/cast.mjs) preserves bind matrices, UV seams and joint order while simplifying mesh buffers and resizing textures. The seven runtime files occupy about 3 MB combined.

| Original file | Runtime role |
| --- | --- |
| dog 3d model.glb | Mochi, a German shepherd with work vest and red scarf |
| girl static rigged.glb | Dao, the performer and evacuation driver |
| muay gai.glb | Muay Kai, the rooster champion. The internal asset key is yak. |
| zombie worker 3d model.glb | The infected workers, with separate poses and states |
| bone.glb | Convenience store supply |
| medical supply.glb | Clinic and hospital dressing |
| tuk tuk 3d model.glb | Dao’s vehicle and the evacuation route |

[cast.js](src/cast.js) decodes embedded glTF data on demand using Three.js GLTFLoader and clones articulated models with SkeletonUtils. [rig.js](src/rig.js) adapts the rest poses, tail, limbs, paws, head, shoulders and interaction sockets. [people.js](src/people.js) provides Krit and the other stylized human rigs. The golden dog pack uses the team’s earlier procedural dog. [stage.js](src/stage.js) joins a dog harness to a hand. The street camera can bend the leash around corners.

The [MIT postscript](src/route/campus.js) is an original Three.js interpretation made for the game. Building 10, the Great Dome and the Killian Court colonnade use the [MIT List Center’s account of the Maclaurin Buildings](https://listart.mit.edu/art-artists/maclaurin-buildings-1913). The indoor shot references [MIT’s directions from Lobby 7 along the Infinite Corridor](https://web.mit.edu/sca/Directions/MIT/24-307.dir.html). The cut between them compresses the walk. No survey, downloadable campus mesh or university endorsement is implied.

## Blender prototypes and Vite lab

The second handoff includes **incoming/items/gadgets.blend**, eight separate Blender GLBs, the concept sheets under **incoming/reference/**, a Vite test scene and its asset tools. The complete team checkout contains the raw inputs. The source archive contains the processed art for both builds.

* **Story.** Run **npm run assets:items** with Node 24 in the full checkout. [The importer](scripts/import/items.mjs) reads the IDs from [the team catalog](src/items/defs.ts), checks the original Blender assets and embeds them under **src/assets/gadgets/**. The game uses fflate and the existing GLTFLoader. The radio follows Mochi’s mouth and Krit’s hand. The three interactive stands change the existing route controls. The four other pieces appear at the jam as projects on display.
* **Lab.** **npm run assets** regenerates **public/models/** for Vite. The [equipment test](src/main.ts) intentionally uses a simple movable block and its own keyboard bindings, slots, timings and effects. It remains available for the artists with **npm run lab**. With that server running, use **npm run lab:smoke** in a second terminal. **npm run lab:build** checks TypeScript and produces **qa/lab-dist/**. Preview that build with **npm run lab:preview**.
* **Entry points.** The repository’s root index launches the prebuilt story if opened directly. The two story servers read [src/index.html](src/index.html) or **dist/index.html**. Vite uses the root index for the test scene. Only the story is included in the playable ZIP.

## Release boundaries

All game logic, animation, camera work, rendering and sound generation run in browser JavaScript. Embedded shader strings supply materials for WebGL. The offline art exporters, build scripts, tests and recording tools are separate. The release ZIP contains only **index.html**. The source archive includes the scripts, tests, briefs and optimized inputs needed to rebuild. It omits raw artist files, older prototypes, project conversations and QA captures.

After changing the release, extract it into a clean folder, open it with networking off and run at least one loop with sound. For the live path use **DEMO=1 npm run test:browser**. For WebKit, install the Playwright WebKit browser for this lockfile and set **TEST_BROWSER=webkit**. Browser tests support **CAPTURE=1** for visual checks.
