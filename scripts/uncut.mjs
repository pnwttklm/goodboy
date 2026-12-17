// Real-time recording of the release in one fresh, offline Chrome tab.
// Only visible controls are used. No test API, clock control, splicing,
// subtitle replacement or separate soundtrack.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { selectCase } from './terminal-pick.mjs'

const width = 1280,
  height = 720
await mkdir('release', { recursive: true })
const out = 'release/Good-Boy-Gameplay-60s.mp4'
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  ignoreDefaultArgs: ['--mute-audio'],
  args: ['--auto-accept-this-tab-capture', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width, height } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.context().setOffline(true)
  await p.goto(pathToFileURL('dist/index.html').href)
  await p.evaluate(() => document.fonts.ready.then(() => true))
  const audio = await p.evaluate(
    async ({ width, height }) => {
      if (typeof window.jam !== 'undefined') throw Error('Use the release build')
      const mimeType = 'video/mp4;codecs=avc1.4d0028,mp4a.40.2'
      if (!MediaRecorder.isTypeSupported(mimeType)) throw Error('This browser cannot record AVC/AAC')
      const stream = await Promise.race([
        navigator.mediaDevices.getDisplayMedia({
          preferCurrentTab: true,
          systemAudio: 'exclude',
          surfaceSwitching: 'exclude',
          video: { displaySurface: 'browser', width, height, frameRate: 30 },
          audio: {
            suppressLocalAudioPlayback: true,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 2,
          },
        }),
        new Promise((_, fail) => setTimeout(() => fail(Error('Local tab capture unavailable')), 4900)),
      ])
      const v = stream.getVideoTracks()[0]?.getSettings(),
        a = stream.getAudioTracks()[0]?.getSettings()
      if (v?.displaySurface !== 'browser' || !a || v.width !== width || v.height !== height) {
        stream.getTracks().forEach((t) => t.stop())
        throw Error('Expected the local game tab at the requested resolution with live sound')
      }
      const chunks = []
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000,
        audioBitsPerSecond: 192000,
      })
      recorder.ondataavailable = (ev) => {
        if (ev.data.size) chunks.push(ev.data)
      }
      window.takeFinished = new Promise((resolve, reject) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop())
          window.recording = new Blob(chunks, { type: 'video/mp4' })
          resolve(window.recording.size)
        }
        recorder.onerror = (e) => reject(e.error)
      })
      recorder.start()
      // Allow for the last video frame. Chrome can round a 60,000 ms
      // request up by a frame, making a one-minute take display as 1:01.
      setTimeout(() => recorder.stop(), 59957)
      return { channels: a.channelCount, sampleRate: a.sampleRate }
    },
    { width, height }
  )
  const start = Date.now(),
    elapsed = () => (Date.now() - start) * 0.001
  const note = (text) => console.log(elapsed().toFixed(2) + ' s · ' + text)
  note('Title · ' + JSON.stringify(audio))
  const wait = (ms) => p.waitForTimeout(ms)
  const press = (k) => p.keyboard.press(k)
  const cue = async (selector, text) =>
    p.waitForFunction(
      ([id, q]) => {
        const el = document.querySelector(id)
        return el && el.getBoundingClientRect().height > 0 && el.textContent.includes(q)
      },
      [selector, text],
      { timeout: 24500 }
    )
  await wait(1620)
  await p.click('#begin')
  await cue('#subtitles', 'Two notes')
  note('Morning whistle')
  await wait(1530)
  await press('Enter')
  await p.waitForSelector('#sense')
  await wait(610)
  await press('f')
  await wait(952)
  await press('q')
  await wait(1204)
  await selectCase(p, 3, true)
  note('Matched both clues')
  await wait(993)
  await press('e')
  await cue('#subtitles', 'My eyes')
  note('Outbreak')
  await wait(1520)
  await press('Enter')
  await cue('#objective', 'Pull Krit')
  await wait(650)
  await press('r')
  for (let i = 0; i < 2; i++) {
    await cue('#objective', 'Make a gap')
    await wait(270)
    await press('e')
    await cue('#objective', i === 0 ? 'Steer through' : 'Reach the corridor')
  }
  await p.waitForSelector('#answer')
  note('Answer in darkness')
  await wait(1680)
  await press('e')
  await cue('#subtitles', 'Mobile clinic')
  await wait(2280)
  await press('Enter')
  await cue('#objective', 'ramp')
  note('Motorway')
  await wait(330)
  await p.keyboard.down('w')
  await wait(1090)
  await p.keyboard.down('a')
  await wait(1600)
  await p.keyboard.up('a')
  await wait(415)
  await p.keyboard.up('w')
  if ((await p.innerText('#pawkey')).toLowerCase().includes('mali')) {
    await press('r')
    note('Free Mali')
    await wait(1860)
  }
  if (elapsed() < 58.1) {
    await press('x')
    await press('f')
    await p.keyboard.down('q')
    await wait(495)
    await p.keyboard.down('w')
    await wait(Math.max(0, Math.min(3180, (59.61 - elapsed()) * 1000)))
    if (elapsed() < 57.6) {
      await press('x')
      await wait((59.72 - elapsed()) * 1000)
    }
    await p.keyboard.up('w')
    await p.keyboard.up('q')
  }
  const bytes = await p.evaluate(() => window.takeFinished)
  assert(bytes > 2e6)
  assert.deepEqual(errors, [])
  const parts = []
  for (let at = 0; at < bytes; at += 262144) {
    const b64 = await p.evaluate(async (offset) => {
      const part = new Uint8Array(await window.recording.slice(offset, offset + 262144).arrayBuffer())
      let s = ''
      for (let i = 0; i < part.length; i += 32768) s += String.fromCharCode(...part.subarray(i, i + 32768))
      return btoa(s)
    }, at)
    parts.push(Buffer.from(b64, 'base64'))
  }
  const file = Buffer.concat(parts)
  assert.equal(file.length, bytes)
  await writeFile(out, file)
  console.log(out + ' · ' + (bytes / 1e6).toFixed(2) + ' MB')
} finally {
  await b.close()
}
