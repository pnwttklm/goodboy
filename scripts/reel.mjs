// Render the story teaser offline from live game geometry. No screen capture,
// real-time playback, external media or generative services are needed.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { build as bundle } from 'esbuild'
import { chromium } from 'playwright-core'
import { build } from './build.mjs'

const proof = !!process.env.STORYBOARD || process.argv.includes('--proof')
const thai = process.argv.includes('--thai')
const config = {
  width: proof ? 960 : 1920,
  height: proof ? 540 : 1080,
  frequency: proof ? 6 : 30,
  bitrate: proof ? 2500000 : 9700000,
  proof,
  thai,
}
const directory = 'qa/teaser' + (thai ? '-th' : '')
const name = 'Good-Boy-Teaser' + (thai ? '-TH' : '')
const output = proof ? directory + '/proof' : 'release/' + name
const page = directory + '/preview.html'
await mkdir(directory, { recursive: true })
await mkdir('release', { recursive: true })
await writeFile(page, await build(true))
const cut = await bundle({
  entryPoints: ['scripts/teaser-cut.js'],
  loader: { '.bin': 'base64', '.webp': 'dataurl', '.png': 'dataurl' },
  bundle: true,
  format: 'iife',
  write: false,
})
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: config.width, height: config.height } })
  const chunks = [],
    errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    if (m.type() === 'error' || m.text().startsWith('SHOT')) console.log(m.text().slice(0, 200))
  })
  await p.exposeFunction('saveBlock', (b) => chunks.push(Buffer.from(b, 'base64')))
  await p.exposeFunction('saveStill', (shot, jpg) =>
    writeFile(directory + '/' + shot + '.jpg', Buffer.from(jpg, 'base64'))
  )
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(page).href)
  await p.addScriptTag({ content: cut.outputFiles[0].text })
  const result = await p.evaluate((cfg) => window.makeTeaser(cfg), config)
  assert.deepEqual(errors, [])
  assert.equal(result.duration, 30)
  assert(result.mix.every(Number.isFinite) && result.mix[0] > 0.04)
  assert(Math.abs(result.duration - result.mix.at(-1)) < 0.03)
  assert.equal(result.lines.length, 7)
  const data = Buffer.concat(chunks)
  assert(data.length === result.bytes && data.length > 500000)
  const stamp = (time) => new Date(Math.round(time * 1000)).toISOString().slice(11, 23).replace('.', ',')
  const srt =
    result.lines
      .map(({ start, end, words }, i) => [i + 1, stamp(start) + ' --> ' + stamp(end), words].join('\n'))
      .join('\n\n') + '\n'
  await writeFile(output + '.mp4', data)
  await writeFile(output + '.srt', srt)
  await writeFile(directory + (proof ? '/proof.json' : '/master.json'), JSON.stringify(result, null, 2))
  console.log(output + '.mp4', result.duration, 'seconds', data.length, 'bytes', result.mix)
} finally {
  await browser.close()
}
