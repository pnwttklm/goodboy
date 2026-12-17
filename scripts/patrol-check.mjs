import { chromium, webkit } from 'playwright-core'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
// Verify the files created by patrol:film, including proofs and the timed captions.
// This check stays local and uses a video element and Web Audio in the chosen browser.
const all = ['trailer', 'reel', 'case1', 'case2', 'case3']
const allowed = all.concat('pitch-wide', 'trailer-compact', all.slice(1).map((cut) => cut + '-wide'))
const requested = process.argv.slice(2).filter((v) => !v.startsWith('--'))
const stamp = (text) => {
  const m = /^(\d\d):(\d\d):(\d\d),(\d{3})$/.exec(text)
  assert.ok(m, 'Invalid SRT timestamp')
  return 3600 * Number(m[1]) + 60 * Number(m[2]) + Number(m[3]) + Number(m[4]) / 1000
}
async function checkCaptions(info) {
  const text = await readFile(info.out.replace(/\.mp4$/, '.srt'), 'utf8')
  const entries = text.trim().split('\n\n')
  assert.equal(entries.length, info.script.length)
  let prev = 0
  for (const [i, fragment] of entries.entries()) {
    const [label, times, line] = fragment.split('\n')
    assert.equal(Number(label), i + 1)
    const [from, to] = times.split(' --> ').map(stamp)
    const cue = info.script[i]
    assert.ok(
      from >= prev && to > from && to <= info.duration + 0.001,
      'Invalid or overlapping caption ' + label
    )
    assert.ok(Math.abs(cue.start - from) < 0.001 && to >= cue.end - 0.025, 'Dialogue timing ' + label)
    assert.equal(line, ['Narrator', 'Dispatch', 'Krit'][cue.mic] + ' · ' + cue.words)
    prev = to
  }
}
const apple = process.env.TEST_BROWSER === 'webkit'
const b = apple ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 800, height: 600 } })
  await p.context().setOffline(true)
  await p.setContent('<input type=file /><video muted playsinline></video>')
  const proof = process.argv.includes('--proof')
  for (const folder of requested.length ? requested : all) {
    assert.ok(allowed.includes(folder), 'Select one or more of ' + allowed.join(', '))
    const loc = 'qa/patrol/' + folder + '/'
    const info = JSON.parse(await readFile(loc + (proof ? 'proof' : 'master') + '.json', 'utf8'))
    if (folder.endsWith('-wide') || folder === 'trailer-compact') {
      assert.deepEqual([info.width, info.height], proof ? [960, 540] : [1920, 1080])
      assert.equal(info.frequency, proof ? 6 : 30)
      assert.equal(info.wins, folder.startsWith('case') ? 1 : 3)
      if (folder === 'reel-wide') assert.equal(info.duration, 60)
      if (folder === 'pitch-wide') {
        assert.equal(info.duration, 43)
        const witness = info.timeline.find((shot) => shot.label === 'witness')
        assert.ok(Math.abs(witness.end - witness.start - 5) < 0.001)
        assert.equal(info.script.at(-1).key, 'ending')
      }
    }
    await checkCaptions(info)
    const out = 'qa/patrol/' + (proof ? 'draft' : 'master') + folder + '-vo' + (apple ? '-wk' : '')
    await mkdir(out, { recursive: true })
    await p.setInputFiles('input', info.out)
    assert.equal(await p.evaluate(() => document.querySelector('input').files[0].size), info.bytes)
    const data = await p.evaluate(async (info) => {
      const video = document.querySelector('video')
      const src = document.querySelector('input').files[0]
      const event = (type) =>
        new Promise((resolve, reject) => {
          video['on' + type] = () => resolve()
          video.onerror = () => reject(Error(video.error.message))
        })
      const ready = event('loadeddata')
      video.src = URL.createObjectURL(src)
      await ready
      const rate = 48000
      const context = new OfflineAudioContext(2, rate, rate)
      const aud = await context.decodeAudioData(await src.arrayBuffer())
      const left = aud.getChannelData(0),
        right = aud.getChannelData(1)
      let power = 0,
        peak = 0,
        clip = 0,
        low = [],
        maxima = [],
        rms = []
      for (let i = 0; i < aud.length; i += rate) {
        let m = 0,
          v = 0
        for (let j = i; j < Math.min(aud.length, i + rate); j++) {
          const q = Math.max(Math.abs(left[j]), Math.abs(right[j]))
          if (q >= 0.999) clip++
          m = Math.max(q, m)
          v += (left[j] ** 2 + right[j] ** 2) / 2
        }
        if (i + rate <= aud.length && v < 0.75) low.push(i / rate)
        peak = Math.max(m, peak)
        power += v
        rms.push(+Math.sqrt(v / rate).toFixed(4))
        maxima.push(+m.toFixed(3))
      }
      const dashes = info.timeline.filter((s) => s.label.startsWith('dash-'))
      const base = dashes[0].start
      const last = dashes.at(-1).start
      const chunks = [
        [0, 3.8],
        [base - 3.25, base + 3.15],
        [last - 4.6, last + 2.7],
      ]
      let sound = '',
        output = []
      for (const [from, to] of chunks) {
        for (let j = Math.floor(from * rate); j < Math.floor(to * rate); j += 3) {
          const v = (left[j] + right[j] + left[j + 1] + right[j + 1] + left[j + 2] + right[j + 2]) / 6
          let s = Math.round(v * 32767)
          output.push(s & 255, (s >> 8) & 255)
        }
      }
      for (let i = 0; i < output.length; i += 16384)
        sound += String.fromCharCode(...output.slice(i, i + 16384))
      const canvas = document.createElement('canvas')
      const d = info.proof ? 1 : 2
      canvas.width = info.width / d
      canvas.height = info.height / d
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const frames = [],
        bad = []
      for (const [idx, shot] of info.timeline.entries()) {
        for (const pct of [0.07, 0.51, 0.88]) {
          const t = shot.start + (shot.end - shot.start) * pct
          const wait = event('seeked')
          video.currentTime = t
          await wait
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
          let mean = 0,
            bright = 0
          for (let j = 0; j < pixels.length; j += 400) {
            const a = pixels[j] + pixels[j + 1] + pixels[j + 2]
            mean += a
            if (a > 180) bright++
          }
          if (((mean / pixels.length) * 400) / 3 < 7 || bright < 80) bad.push([idx, t])
          frames.push([
            String(idx + 1).padStart(2, '0') +
              '-' +
              shot.label +
              '-' +
              String(Math.round(100 * pct)).padStart(3, '0'),
            ctx.canvas.toDataURL('image/jpeg', 0.94).split(',')[1],
          ])
        }
      }
      const duration = video.duration
      const size = [video.videoWidth, video.videoHeight]
      const play = event('playing')
      video.currentTime = 0.7
      await video.play()
      await play
      await new Promise((r) => setTimeout(r, 530))
      const elapsed = video.currentTime - 0.7
      video.pause()
      URL.revokeObjectURL(video.src)
      return {
        meta: {
          elapsed,
          duration,
          size,
          audioSeconds: aud.duration,
          channels: aud.numberOfChannels,
          sampleRate: aud.sampleRate,
          rms: Math.sqrt(power / aud.length),
          peak,
          clip,
          low,
          bad,
        },
        frames,
        pcm: btoa(sound),
        rms,
        maxima,
      }
    }, info)
    console.log(folder, data.meta)
    const { meta, rms, maxima } = data
    await writeFile(out + '/validation.json', JSON.stringify({ meta, rms, maxima }, null, 2))
    for (const [name, buf] of data.frames)
      await writeFile(out + '/' + name + '.jpg', Buffer.from(buf, 'base64'))
    const header = Buffer.alloc(44),
      pcm = Buffer.from(data.pcm, 'base64')
    for (const [i, s] of [
      [0, 'RIFF'],
      [8, 'WAVEfmt '],
      [36, 'data'],
    ])
      header.write(s, i)
    for (const [i, v] of [
      [4, 36 + pcm.length],
      [16, 16],
      [24, 16000],
      [28, 32000],
      [40, pcm.length],
    ])
      header.writeUInt32LE(v, i)
    for (const [i, v] of [
      [20, 1],
      [22, 1],
      [32, 2],
      [34, 16],
    ])
      header.writeUInt16LE(v, i)
    await writeFile(out + '/listen.wav', Buffer.concat([header, pcm]))
    assert.deepEqual(meta.size, [info.width, info.height])
    if (folder === 'pitch-wide') assert.ok(meta.duration < 45 && meta.audioSeconds < 45)
    assert.ok(Math.abs(meta.duration - info.duration) < 0.15)
    assert.ok(Math.abs(meta.duration - meta.audioSeconds) < 0.15)
    assert.ok(meta.peak > 0.2 && meta.rms > 0.025 && meta.clip === 0)
    assert.equal(meta.channels, 2)
    assert.deepEqual(meta.low, [])
    assert.deepEqual(meta.bad, [])
    assert.ok(meta.elapsed > 0.2)
  }
} finally {
  await b.close()
}
