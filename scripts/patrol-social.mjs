// Local-only handoff. All four posters are full-resolution frames from
// the same gameplay renders. This script never publishes the clips.
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
const prefix = 'Good Boy - Portrait/'
const files = {}
const posts = [
  ['Good-Boy-K9-Reel', 'reel', '00 - One bark'],
  ['K9-Challenges/01-Suvarnabhumi', 'case1', '01 - Suvarnabhumi'],
  ['K9-Challenges/02-Siam', 'case2', '02 - Siam Paragon'],
  ['K9-Challenges/03-Yaowarat', 'case3', '03 - Yaowarat'],
]
for (const [mp4, folder, name] of posts) {
  const base = 'qa/patrol/' + folder + '/'
  const image = await readFile(base + 'cover.jpg')
  const meta = await sharp(image).metadata()
  assert.equal(meta.width, 1080)
  assert.equal(meta.height, 1920)
  const record = JSON.parse(await readFile(base + 'master.json', 'utf8'))
  assert.equal(record.out, 'release/' + mp4 + '.mp4')
  assert.equal(record.wins, folder === 'reel' ? 3 : 1)
  assert.equal(record.frequency, 30)
  if (folder === 'reel') assert.ok(Math.abs(60 - record.duration) < 0.001)
  const video = await readFile(record.out)
  const captions = await readFile('release/' + mp4 + '.srt')
  assert.equal(video.length, record.bytes)
  assert.equal(video.toString('ascii', 4, 8), 'ftyp')
  assert.equal(captions.toString('utf8').split('-->').length - 1, record.script.length)
  files[prefix + 'Videos/' + name + '.mp4'] = video
  files[prefix + 'Covers/' + name + '.jpg'] = image
  files[prefix + 'Subtitles/' + name + '.srt'] = captions
}
files[prefix + 'Captions.txt'] = strToU8(`GOOD BOY    /    K9 PATROL
TEAM INFINITE CORRIDOR    /    BANGKOK

Each 1080 × 1920 video has a matching cover, English narration and sound.
The footage comes from the game. Three synthetic voices play the narrator,
Krit and dispatch. Select the SRT file for a full transcript if needed.

The three challenges use different casts and clues from the live pitch.
Save “One bark” for after the audience votes. It reveals the fixed answers.

Suggested captions

00  /  ONE BARK
To Mochi, one person is the whole world. Now they’re back on patrol.
Three calls in Bangkok. One bark each. How many can you solve?

01  /  SUVARNABHUMI
Five blue suitcases. One passenger walks away empty-handed.
You have 22 seconds. Where would you send Mochi?

02  /  SIAM PARAGON
Follow the star balloon. Who led Min away? Who stepped in?
Call out both shirts before Mochi barks.

03  /  YAOWARAT
Five seconds to see the thief. Six people in the lineup.
Who took Krit’s phone? Pick a number before the replay.
`)
files[prefix + 'SHA256SUMS'] = strToU8(
  Object.entries(files)
    .map(([p, buf]) => createHash('sha256').update(buf).digest('hex') + '  ' + p.slice(prefix.length))
    .join('\n') + '\n'
)
const bytes = zipSync(files, { level: 0, mtime: new Date(2026, 11, 17) })
const check = unzipSync(bytes)
for (const [name, data] of Object.entries(files)) assert.equal(Buffer.compare(check[name], data), 0)
await writeFile('release/Good-Boy-K9-Social.zip', bytes)
console.log(Object.keys(check).length, 'files checked', bytes.length, 'bytes')
