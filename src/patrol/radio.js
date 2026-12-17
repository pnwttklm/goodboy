import { unpackVoice } from './codec.js'

// The same decoded lines and signal path run on the device and in the
// offline editor. The model is never loaded by the game.
export function voiceBank(encoded) {
  const binary = atob(encoded)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  const size = new DataView(bytes.buffer).getUint32(0, true)
  const index = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)))
  const clips = new Map()
  return (key, ctx) => {
    if (!index[key]) return null
    const [offset, length, mic, words] = index[key]
    if (ctx && !clips.has(key)) {
      const data = bytes.subarray(size + 4 + offset, size + 4 + offset + length)
      const take = ctx.createBuffer(1, length * 2, 24000)
      unpackVoice(data, take.getChannelData(0))
      clips.set(key, take)
    }
    return { buffer: clips.get(key), duration: length / 12000, mic, words }
  }
}

export class Radio {
  constructor(sound, ...banks) {
    this.sound = sound
    this.banks = banks
  }
  get speaking() {
    return !!this.voice && !this.paused && this.sound.ctx.currentTime < this.voice.end
  }
  take(key, offset = 0) {
    const sound = this.sound
    if (!sound.ready || sound.muted || sound.paused) return false
    const c = sound.ctx
    const clip = this.banks.map((find) => find(key, c)).find(Boolean)
    if (!clip) throw Error('No spoken take for ' + key)
    this.stop()
    if (offset >= clip.duration) return false
    const t = c.currentTime,
      src = c.createBufferSource(),
      g = c.createGain()
    src.buffer = clip.buffer
    const field = clip.mic === 1
    const high = c.createBiquadFilter(),
      low = c.createBiquadFilter(),
      presence = c.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = field ? 271 : 74
    low.type = 'lowpass'
    low.frequency.value = field ? 3870 : 10200
    presence.type = 'peaking'
    presence.frequency.value = field ? 1670 : 2240
    presence.gain.value = field ? 3.85 : 1.15
    presence.Q.value = 0.86
    const start = t + 0.009
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(field ? 1.15 : 1.11, start + 0.007)
    src.connect(high).connect(low).connect(presence).connect(g)
    g.connect(sound.mix)
    // A tiny early reflection keeps the human voice in the room. No
    // long tail, so the next tick and lock are still distinct.
    if (clip.mic) {
      const delay = c.createDelay(0.19),
        echo = c.createGain()
      delay.delayTime.value = field ? 0.045 : 0.073
      echo.gain.value = field ? 0.114 : 0.181
      g.connect(delay).connect(echo).connect(sound.mix)
    }
    if (field && offset === 0) sound.play('squelch')
    this.voice = {
      src,
      g,
      key,
      words: clip.words,
      start: start - offset,
      end: start + clip.duration - offset,
    }
    src.start(start, offset)
    return true
  }
  pause(paused) {
    if (paused && this.speaking) {
      const { key, start } = this.voice
      const offset = Math.max(0, this.sound.ctx.currentTime - start)
      this.stop()
      this.paused = { key, offset }
    } else if (!paused && this.paused) {
      const { key, offset } = this.paused
      this.paused = null
      this.take(key, offset)
    }
  }
  stop() {
    if (this.speaking) {
      const now = this.sound.ctx.currentTime
      this.voice.g.gain.cancelScheduledValues(now)
      this.voice.g.gain.setTargetAtTime(0, now, 0.007)
      this.voice.src.stop(now + 0.04)
    }
    this.voice = this.paused = null
  }
}

// A cue is attached to an observed event, never the future answer.
// Seeking, voting, short attempts and an untimed practice share one path.
export class Dispatcher {
  constructor(radio) {
    this.radio = radio
  }
  reset() {
    this.radio.stop()
    this.seen = new Set()
    this.previous = ''
  }
  update(w) {
    const c = w.file
    const say = (tag, key, replace = false) => {
      if (this.seen.has(tag)) return
      this.seen.add(tag)
      if (replace || !this.radio.speaking) this.radio.take(key)
    }
    const changed = this.previous !== w.phase
    this.previous = w.phase
    if (changed && (w.phase === 'sent' || w.phase === 'end' || w.phase === 'witness')) this.radio.stop()
    if (w.phase === 'brief' && w.age > 0.16) say('alert', w.thief ? c.item : w.square ? 'kid' : c.bag.word)
    if (w.phase === 'witness' && w.age > 1.64) say('clue', 'face')
    if (w.phase === 'live') {
      if (w.age > 0.18) {
        if (w.thief) say('start', 'lineup')
        else if (!w.square && !w.relaxed && c.limit === 30) say('start', 'door')
      }
      if (w.square && w.two) say('tag', 'second', true)
      if (!w.thief && w.t > c.event + 0.32 && w.selected < 0) say('clue', w.square ? 'lead' : 'look')
      if (!w.relaxed) {
        if (w.remaining <= 5.05) say('five', 'five')
        else if (w.remaining <= 10.05) say('ten', 'ten')
        else if (w.remaining <= 14.06) say('escape', 'run' + c.kind)
      }
    }
    if (w.phase === 'sent') {
      if (w.expired) say('expiry', 'out' + c.kind, true)
      else if (w.age >= 1.66) say('stop', w.success ? 'safe' + c.kind : 'wrong', true)
      else if (w.age > 0.29) say('chase', w.square ? 'chase' : 'go')
    }
    if (w.phase === 'proof') {
      if (w.age > 0.24) say('proof', w.thief ? 'memory' : w.square ? 'star' : 'first')
      if (w.square && w.footage >= c.stop - 0.27) say('action', 'help')
    }
  }
}
