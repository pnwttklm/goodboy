// Development-only capture. Both the music and the foley come from the game.
import { Muxer, ArrayBufferTarget } from 'mp4-muxer'
import { Score } from '../src/score.js'
import { Sound } from '../src/sound.js'
const rate = 48000,
  channels = 2
const events = []
let frames = 0,
  video,
  mp4,
  fps,
  failure
const fail = (e) => {
  failure = e
  console.error(e.message)
}

function init({ width, height, frequency, bitrate }) {
  fps = frequency
  mp4 = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: { codec: 'aac', numberOfChannels: channels, sampleRate: rate },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })
  video = new globalThis.VideoEncoder({
    output: (chunk, meta) => mp4.addVideoChunk(chunk, meta),
    error: fail,
  })
  video.configure({
    width,
    height,
    codec: 'avc1.4d0028',
    bitrate: bitrate || Math.round(3650000 * Math.min(1, fps / 18)),
    framerate: fps,
    latencyMode: 'realtime',
    avc: { format: 'avc' },
  })
  jam.stop(true)
  jam.game.story.seed = 6238
  jam.sound.failed = true
  jam.game.options.reduced = false
  jam.game.fx = (name, pan = 0) => cue('fx', name, pan)
}
function cue(type, key, pan = 0) {
  events.push([frames / fps, type, key, pan])
}
async function frame(data, cut = false) {
  if (failure) throw failure
  // Canvas cuts preserve the native render and avoid JPEG round trips.
  let bitmap = data
  if (typeof data === 'string') {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }))
  }
  const stamp = (i) => Math.round((1e6 * i) / fps)
  const image = new globalThis.VideoFrame(bitmap, {
    timestamp: stamp(frames),
    duration: stamp(frames + 1) - stamp(frames),
  })
  video.encode(image, { keyFrame: cut || frames % (fps * 2) === 0 })
  if (bitmap !== data) bitmap.close()
  image.close()
  frames++
  if (video.encodeQueueSize > 10) await video.flush()
}
async function soundtrack(duration) {
  const real = new OfflineAudioContext(channels, Math.round(duration * rate), rate)
  const dry = new Sound()
  let time = 0
  // Capture at a fixed timeline, independent of the GPU's capture speed.
  dry.ctx = new Proxy(real, {
    get(target, prop) {
      if (prop === 'currentTime') return time
      if (prop === 'state') return 'running'
      const value = Reflect.get(target, prop, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
  dry.unlock()
  if (!dry.ready) throw Error('Audio could not be rendered')
  // Each edit brings its own voice bank. Reject overlapping or clipped lines.
  const radio = window.reel.radio?.(dry)
  const score = new Score(dry)
  score.init()
  const mix = real.createGain()
  mix.gain.value = radio ? 1.43 : 1.76
  score.out.disconnect()
  score.out.connect(mix)
  mix.connect(dry.mix)
  let drive = null
  let cursor = 0,
    muted = false
  for (let beat = 0; beat < duration * 100; beat++) {
    time = beat / 100
    while (cursor < events.length && events[cursor][0] <= time) {
      const [, type, key, pan] = events[cursor++]
      if (type === 'voice') {
        if (radio?.speaking) throw Error('Interrupted '+radio.voice.key+' with '+key+' at '+time)
        if (!radio?.take(key)) throw Error('No voice for '+key)
        if (radio.voice.end>duration) throw Error('Last voice would be cut short')
      }
      if (type === 'music') score.set(key)
      if (type === 'scoreGain') mix.gain.setTargetAtTime(key, time, 0.12)
      if (type === 'fx') dry.play(key, pan)
      if (type === 'play') drive = { speed: pan, danger: key }
      if (type === 'ambience') {
        dry.scene(key)
        muted = false
      }
      if (type === 'hush') {
        dry.hush(key)
        muted = key
      }
    }
    score.schedule(time, drive?.danger ?? 0, !!radio?.speaking)
    if (drive && !muted) dry.update(0.01, drive.speed, drive.danger, 0.16, false)
    if (!muted && dry.canal) dry.canalMix(time, 0.2)
  }
  const audio = await real.startRendering()
  const output = new Float32Array(audio.length * channels)
  let max = 0,
    energy = 0
  for (let ch = 0; ch < channels; ch++) {
    const data = audio.getChannelData(ch)
    for (let i = 0; i < data.length; i++) {
      const fade = Math.max(0, Math.min(1, i / (rate * (radio?.09:.4)), (duration - i / rate) / 1.44))
      const s = data[i] * fade
      output[ch * audio.length + i] = s
      max = Math.max(max, Math.abs(s))
      energy += s * s
    }
  }
  const gain = Math.min(0.95 / max, 0.085 / Math.sqrt(energy / output.length))
  let packets = 0
  // AAC-LC emits a packet every 1,024 samples. Build timestamps from the
  // sample count so platforms with rounding in their AAC encoder stay in sync.
  const music = new globalThis.AudioEncoder({
    output: (chunk, meta) => {
      // End the social edit on the last video frame. AAC adds padding on
      // flush, beyond the fade to silence and the 60-second cut.
      if (radio && (packets + 1) * 1024 > audio.length) return
      mp4.addAudioChunk(chunk, meta, Math.round((packets++ * 1024e6) / rate))
    },
    error: fail,
  })
  music.configure({ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: channels, bitrate: 160000 })
  for (let i = 0; i < audio.length; i += 8192) {
    const len = Math.min(audio.length - i, 8192),
      data = new Float32Array(len * 2)
    for (let j = 0; j < len; j++)
      for (let c = 0; c < 2; c++) data[j + len * c] = output[j + i + c * audio.length] * gain
    const part = new globalThis.AudioData({
      format: 'f32-planar',
      sampleRate: rate,
      numberOfFrames: len,
      numberOfChannels: channels,
      timestamp: Math.round((i * 1e6) / rate),
      data,
    })
    music.encode(part)
    part.close()
    if (music.encodeQueueSize > 72)
      await new Promise((r) => music.addEventListener('dequeue', r, { once: true }))
  }
  await music.flush()
  music.close()
  if (failure) throw failure
  return [max, gain, events.length, (packets * 1024) / rate]
}
async function done() {
  await video.flush()
  video.close()
  const mix = await soundtrack(frames / fps)
  if (failure) throw failure
  mp4.finalize()
  const data = new Uint8Array(mp4.target.buffer)
  for (let i = 0; i < data.length; i += 786432) {
    const slice = data.subarray(i, i + 786432)
    let block = ''
    for (let j = 0; j < slice.length; j += 32768)
      block += String.fromCharCode(...slice.subarray(j, j + 32768))
    await window.saveBlock(btoa(block))
  }
  return { duration: frames / fps, bytes: data.length, mix }
}
window.reel = { init, frame, cue, done }
