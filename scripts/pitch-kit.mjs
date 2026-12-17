// Optional, local presentation pack for a second laptop. Keep the answers
// in their own folder, away from the playable ZIP and on-screen filenames.
import { readFile, writeFile } from 'node:fs/promises'
import { strToU8, zipSync, unzipSync } from 'fflate'
import { strict as assert } from 'node:assert'

const intro = `GOOD BOY    /    TEAM INFINITE CORRIDOR
SAVE THE WORLD    /    TEN-MINUTE PITCH

Extract this folder before starting. No server or internet is required.

1. Open 01 - Good Boy.html in Chrome. Check sound and fullscreen.
   Open Demo. For a 30-second opening, play Good-Boy-Teaser.mp4 or
   Good-Boy-Teaser-TH.mp4 with Thai captions, then return to the game.
   Select Start demo. The automatic run takes about 4½ minutes.
   H or Take control lets you play. H or Resume demo hands back.
   Enter skips one film. N skips a chapter. Esc pauses.
   Try taking control in the dark on the motorway. Wait for Krit,
   press E to bark, then H to hand back. Keep the final biscuit scene.

2. Choose K9 Patrol from the hospital photo, then Three cases.
   To start directly, open 02 - K9 Patrol.html instead.
   Say “To Mochi, Krit is the whole world. Now they’re back on patrol.”
   Each case gives you 30 seconds. There is one bark per case.

   Press C for the dog camera. Walk with WASD, hold Shift to sprint
   and drag to turn. Z moves between the shoulder and Mochi’s eyes.
   F reveals possible scent trails. R rewinds once as time runs.
   Press C to return to CCTV with the same dog position and clock.
   H freezes play for a vote. Click a person, resume with H and hit E.
   Give each vote up to 10 seconds to keep the segment under 3 minutes.
   At Siam, tag the first adult and then bark at the person who helped.
   In Yaowarat, watch the first five seconds and pick a lineup number.
   The driver card has all three answers for the Three cases option.

3. If the game can't run, play Good-Boy-K9-43s.mp4 (0:43).
   This edit includes the answers. Save it for after the vote or
   as a backup. Its three voices are synthetic. For a full English
   transcript, open the SRT file in Driver.

The printed card contains the answers. Keep it off the projector.
Reserve the last 30 seconds for the close.
`
const game = unzipSync(await readFile('release/Good-Boy.zip'))['index.html']
const patrol = await readFile('release/Good-Boy-K9-Patrol.html')
assert.ok(game?.length, 'Build the game with npm run build first')
const asText = Buffer.from(game).toString('utf8')
assert.ok(asText.includes('<body>') && asText.includes('id="patrol"'))
assert.equal(
  Buffer.compare(Buffer.from(asText.replace('<body>', '<body data-start="patrol">')), patrol),
  0,
  'The two launchers must come from the same build'
)
// Use freshly rendered films when available, otherwise the checked-in cuts.
async function film(file) {
  return readFile('release/' + file).catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return readFile('presentation/' + file)
  })
}
const trailer = await film('Good-Boy-K9-43s.mp4')
const subtitles = await film('Good-Boy-K9-43s.srt')
assert.ok(
  subtitles.includes('Narrator ·') && subtitles.includes('Krit ·') && subtitles.includes('Dispatch ·')
)
const card = await readFile('output/pdf/Good-Boy-Pitch-Card.pdf')
assert.equal(trailer.toString('ascii', 4, 8), 'ftyp')
assert.equal(card.toString('ascii', 0, 5), '%PDF-')
const files = {
  '01 - Good Boy.html': game,
  '02 - K9 Patrol.html': patrol,
  'Good-Boy-K9-43s.mp4': trailer,
  'Driver/Good-Boy-Pitch-Card.pdf': card,
  'Driver/Good-Boy-K9-43s.srt': subtitles,
  'Driver/Start here.txt': strToU8(intro),
}
for (const lang of ['', '-TH']) {
  const name = 'Good-Boy-Teaser' + lang
  for (const extension of ['.mp4', '.srt']) {
    const file = name + extension
    const bytes = await film(file)
    if (extension === '.mp4') assert.equal(bytes.toString('ascii', 4, 8), 'ftyp')
    files[(extension === '.srt' ? 'Driver/' : '') + file] = bytes
  }
}
const zip = {}
for (const [file, data] of Object.entries(files)) {
  const level = file.endsWith('.mp4') ? 0 : 6
  zip['Good Boy - Pitch/' + file] = [data, { level, mtime: new Date(2026, 11, 17) }]
}
const bytes = zipSync(zip)
const extracted = unzipSync(bytes)
assert.deepEqual(Object.keys(extracted), Object.keys(zip))
for (const [name, [expected]] of Object.entries(zip)) {
  assert.equal(Buffer.compare(extracted[name], expected), 0, name)
}
await writeFile('release/Good-Boy-Pitch-Kit.zip', bytes)
console.log('Pitch kit verified · ' + (bytes.length / 1e6).toFixed(2) + ' MB')
