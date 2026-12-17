// Package only the game, its build/test code and the team's design briefs.
// QA screens, model chat logs, the older prototypes and artist handoffs stay local.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { zipSync, unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
const archive = {}
// Earlier prototypes are kept in the workspace, outside the shipped path.
const legacy = new Set([
  'src/escape.js',
  'src/walk.js',
  'src/render.js',
  'src/assets/cover.webp',
  'scripts/save-ai-log.mjs',
])
const files = [
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'docs/art-style.md',
  'package.json',
  'package-lock.json',
  'README.md',
  'DECISIONS.md',
  'INTEGRATION.md',
  'SUBMISSION.md',
  'game-design.md',
  'game-mechanic.md',
  'storyline.md',
  'preview.png',
  'output/pdf/Good-Boy-Pitch-Card.pdf',
]
async function add(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  for (const item of entries) {
    if (item.name.startsWith('.')) continue
    const file = dir + '/' + item.name
    if (legacy.has(file)) continue
    if (item.isDirectory()) await add(file)
    if (item.isFile() && /\.(js|ts|mjs|html|css|woff2|txt|webp|png|bin|json|py|glb)$/.test(item.name))
      files.push(file)
  }
}
for (const root of ['src', 'scripts', 'tests', 'public/models']) await add(root)
for (const file of files.sort())
  archive['good-boy/' + file] = [new Uint8Array(await readFile(file)), { mtime: new Date(2026, 11, 16) }]
const data = zipSync(archive, { level: 9 }),
  check = unzipSync(data)
if (Object.keys(check).length !== files.length) throw Error('Unexpected source count')
for (const [file, [expected]] of Object.entries(archive))
  if (Buffer.compare(check[file], expected)) throw Error('Invalid source member ' + file)
await mkdir('release', { recursive: true })
await writeFile('release/Good-Boy-Source.zip', data)
console.log(files.length + ' source files verified · ' + (data.length / 1e6).toFixed(2) + ' MB')
const hashes = []
for (const file of [
  'Good-Boy.zip',
  'Good-Boy-Source.zip',
  'Good-Boy-Gameplay-60s.mp4',
  'Good-Boy-Story.mp4',
  'Good-Boy-Teaser.srt',
  'Good-Boy-Teaser-TH.srt',
  'Good-Boy-Teaser.mp4',
  'Good-Boy-Teaser-TH.mp4',
  'Good-Boy-K9-Patrol.html',
  'Good-Boy-K9-Trailer.mp4',
  'Good-Boy-K9-Reel.mp4',
  'K9-Challenges/01-Suvarnabhumi.mp4',
  'K9-Challenges/02-Siam.mp4',
  'K9-Challenges/03-Yaowarat.mp4',
  'Good-Boy-K9-Trailer.srt',
  'Good-Boy-K9-Reel.srt',
  ...[
    'Good-Boy-K9-43s',
    'Good-Boy-K9-Trailer-Compact',
    'Good-Boy-K9-Reel-16x9',
    'K9-Challenges/01-Suvarnabhumi-16x9',
    'K9-Challenges/02-Siam-16x9',
    'K9-Challenges/03-Yaowarat-16x9',
  ].flatMap((name) => [name + '.mp4', name + '.srt']),
  'K9-Challenges/01-Suvarnabhumi.srt',
  'K9-Challenges/02-Siam.srt',
  'K9-Challenges/03-Yaowarat.srt',
  'Good-Boy-Pitch-Kit.zip',
  'Good-Boy-K9-Social.zip',
]) {
  try {
    const bytes = await readFile('release/' + file)
    hashes.push(createHash('sha256').update(bytes).digest('hex') + '  ' + file)
  } catch (err) {
    const optional =
      file.endsWith('.mp4') ||
      file.endsWith('.srt') ||
      ['Good-Boy-Pitch-Kit.zip', 'Good-Boy-K9-Social.zip'].includes(file)
    if (err.code !== 'ENOENT' || !optional) throw err
  }
}
await writeFile('release/SHA256SUMS', hashes.join('\n') + '\n')
