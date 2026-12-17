// Render a captured Three Cases run directly from the offline game. No external
// clips, browser tabs, monitor capture, microphone or network video source.
import { build as bundle } from 'esbuild'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from './build.mjs'

const option = process.argv.find((s) => s.startsWith('--case='))
const challenge = option ? Number(option.slice(7)) - 1 : null
if (option && ![0, 1, 2].includes(challenge)) throw Error('Select --case=1, --case=2 or --case=3')
const pitch = process.argv.includes('--pitch')
if (pitch && option) throw Error('The 43-second pitch includes all three cases')
const wide = pitch || process.argv.includes('--wide')
if (wide && process.argv.includes('--vertical')) throw Error('Choose either --wide or --vertical')
const vertical = !wide && (challenge !== null || process.argv.includes('--vertical'))
// Short cuts have the same shot timing and voice track in either orientation.
const short = wide || vertical
const compact = process.argv.includes('--compact')
if (compact && short) throw Error('--compact is for the full length trailer only')
const proof = process.argv.includes('--proof')
const cut = pitch ? 'pitch' : challenge !== null ? 'case' + (challenge + 1) : short ? 'reel' : 'trailer'
const folder = 'qa/patrol/' + cut + (wide ? '-wide' : compact ? '-compact' : '')
const file = folder + '/stage.html'
const base =
  challenge !== null
    ? 'K9-Challenges/' + ['01-Suvarnabhumi', '02-Siam', '03-Yaowarat'][challenge]
    : short
      ? 'Good-Boy-K9-Reel'
      : 'Good-Boy-K9-Trailer'
const name = pitch ? 'Good-Boy-K9-43s' : base + (wide ? '-16x9' : compact ? '-Compact' : '')
const out = proof ? folder + '/proof.mp4' : 'release/' + name + '.mp4'
const width = (vertical ? 1080 : 1920) / (proof ? 2 : 1),
  height = (vertical ? 1920 : 1080) / (proof ? 2 : 1)
const frequency = proof ? 6 : 30
// The two presentation copies target about 45–50 MB at full resolution.
const bitrate = compact ? 3650000 : wide ? 6100000 : vertical ? 14500000 : 13500000
const cfg = {
  width,
  height,
  frequency,
  vertical,
  short,
  pitch,
  proof,
  challenge,
  bitrate: proof ? 2000000 : bitrate,
}
await mkdir(folder, { recursive: true })
await mkdir('release', { recursive: true })
if (challenge !== null) await mkdir('release/K9-Challenges', { recursive: true })
await writeFile(file, await build(true))
const film = await bundle({
  entryPoints: ['scripts/patrol-cut.js'],
  loader: { '.bin': 'base64' },
  format: 'iife',
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width, height } })
  const chunks = [],
    errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 120))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    if (['error', 'warning'].includes(m.type()) || m.text().startsWith('CUT'))
      console.log(m.text().slice(0, 240))
  })
  await p.exposeFunction('saveBlock', (str) => chunks.push(Buffer.from(str, 'base64')))
  await p.exposeFunction('saveStill', (label, url) =>
    writeFile(folder + '/' + label + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  )
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(file).href)
  await p.addScriptTag({ content: film.outputFiles[0].text })
  await p.evaluate(async (config) => {
    jam.game.options.quality = 'high'
    jam.game.preferences()
    reel.init(config)
    await document.fonts.ready
  }, cfg)
  await p.click('#patrol')
  await p.waitForSelector('#watch[data-screen=menu]')
  const result = await p.evaluate((config) => window.patrolCut(config), cfg)
  if (errors.length) throw Error(errors.join(' / '))
  const movie = Buffer.concat(chunks)
  if (result.bytes !== movie.length || movie.length < 500000) throw Error('Incomplete output')
  if (!result.mix.every(Number.isFinite) || result.mix[0] < 0.04) throw Error('Missing soundtrack')
  if (result.script.length < (challenge === null ? 18 : 7)) throw Error('Incomplete voice track')
  if (cut === 'reel' && result.duration !== 60) throw Error('The reel must last exactly 60 seconds')
  if (pitch && result.duration !== 43) throw Error('The pitch must last exactly 43 seconds')
  const stamp = (seconds) => {
    const t = Math.round(seconds * 1000)
    return new Date(t).toISOString().slice(11, 23).replace('.', ',')
  }
  const subs =
    result.script
      .map(({ start, end, mic, words }, i) => {
        const next = result.script[i + 1]?.start ?? result.duration
        const label = ['Narrator', 'Dispatch', 'Krit'][mic]
        return [
          i + 1,
          stamp(start) + ' --> ' + stamp(Math.min(next - 0.021, Math.max(end + 0.07, start + 1))),
          label + ' · ' + words,
        ].join('\n')
      })
      .join('\n\n') + '\n'
  await writeFile(out, movie)
  await writeFile(out.replace('.mp4', '.srt'), subs)
  await writeFile(
    folder + (proof ? '/proof.json' : '/master.json'),
    JSON.stringify({ out, ...cfg, ...result }, null, 2)
  )
  console.log(
    out,
    result.duration.toFixed(2) + ' seconds',
    Math.round(result.bytes / 1e4) / 100 + ' MB',
    result.mix
  )
} finally {
  await browser.close()
}
