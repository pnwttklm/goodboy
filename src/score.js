// "Here" — original score. A rising fifth from the recall becomes the melody.
// The dates of the beats live on the audio clock. The animation loop only
// supplies a short lookahead, so notes stay in time when a frame takes longer.
import { suspense } from './patrol/underscore.js'
const scales = {
  patrol: [
    [38,45,50,53,64],
    [38,45,50,53,63],
    [34,41,50,53,62],
    [33,40,49,52,58],
  ],
  neon: [
    [40, 47, 55, 59, 66],
    [36, 43, 52, 55, 62],
    [43, 50, 55, 59, 62],
    [38, 45, 54, 57, 64],
  ],
  yak: [
    [33, 40, 45, 48, 55],
    [34, 41, 46, 50, 53],
    [33, 40, 45, 48, 52],
    [28, 35, 44, 47, 53],
  ],
  keepers: [
    [38, 45, 50, 54, 57],
    [43, 50, 55, 59, 62],
    [47, 54, 59, 62, 66],
    [45, 52, 57, 61, 64],
  ],
  shift: [
    [50, 57, 62, 66, 69],
    [47, 54, 62, 66, 71],
    [43, 50, 59, 62, 69],
    [45, 52, 57, 61, 64],
  ],
  chase: [
    [35, 42, 50, 54, 61],
    [31, 38, 47, 54, 57],
    [38, 45, 54, 57, 62],
    [33, 40, 52, 55, 61],
  ],
  river: [
    [43, 50, 59, 62, 69],
    [50, 57, 62, 66, 69],
    [47, 54, 57, 62, 66],
    [45, 52, 59, 61, 64],
  ],
  quiet: [
    [47, 54, 57, 62, 66],
    [43, 50, 57, 59, 62],
    [38, 45, 50, 57, 64],
    [45, 52, 59, 62, 64],
  ],
  home: [
    [38, 45, 54, 57, 62],
    [43, 50, 54, 59, 62],
    [47, 54, 57, 62, 66],
    [45, 52, 59, 62, 64],
    [43, 50, 57, 59, 62],
    [45, 52, 57, 61, 64],
    [38, 45, 54, 57, 62],
    [38, 45, 54, 57, 62],
  ],
}
const tunes = {
  neon: [
    83, 0, 79, 0, 76, 79, 78, 0, 71, 0, 76, 0, 79, 76, 0, 74, 71, 0, 74, 76, 0, 79, 0, 83, 81, 0, 78, 74, 76, 0,
    0, 0,
  ],
  keepers: [
    62, 69, 74, 0, 78, 0, 81, 0, 79, 0, 74, 0, 71, 0, 74, 76, 78, 81, 83, 0, 86, 0, 83, 0, 81, 0, 76, 0, 73, 0,
    69, 0,
  ],
  shift: [
    74, 81, 83, 81, 78, 76, 74, 0, 71, 74, 78, 76, 74, 69, 66, 0, 67, 74, 76, 78, 74, 0, 71, 69, 69, 73, 74, 76,
    74, 0, 69, 0,
  ],
  river: [
    74, 0, 81, 83, 86, 0, 83, 81, 78, 0, 76, 74, 69, 0, 0, 66, 71, 74, 78, 0, 76, 74, 0, 69, 73, 76, 0, 81, 0,
    76, 74, 0,
  ],
  quiet: [
    74, 0, 0, 0, 81, 0, 0, 0, 0, 0, 79, 0, 78, 0, 74, 0, 69, 0, 0, 0, 0, 0, 0, 0, 71, 0, 73, 0, 0, 0, 0, 0,
  ],
  home: [
    74, 81, 0, 0, 78, 0, 76, 74, 71, 0, 74, 76, 79, 0, 78, 0, 74, 0, 78, 0, 81, 83, 81, 0, 76, 0, 74, 0, 73, 0,
    0, 69, 71, 74, 0, 0, 79, 0, 78, 0, 76, 0, 73, 0, 69, 0, 0, 0, 74, 0, 81, 0, 78, 0, 76, 0, 74, 0, 0, 0, 0, 0,
    0, 0,
  ],
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
const seconds = {
  patrol: 0.213,
  neon: 0.25,
  yak: 0.2295,
  keepers: 0.217,
  shift: 0.345,
  chase: 0.214,
  river: 0.31,
  quiet: 0.49,
  home: 0.419,
}
export class Score {
  constructor(audio) {
    this.audio = audio
    this.part = 'silence'
    this.enabled = true
    this.index = 0
    this.next = 0
  }
  set(part) {
    if (this.part === part) return
    this.part = part
    this.index = 0
    this.next = 0
  }
  init() {
    const c = (this.c = this.audio.ctx)
    this.out = c.createGain()
    this.out.gain.value = 0
    this.out.connect(this.audio.mix)
    const echo = c.createDelay()
    echo.delayTime.value = 0.372
    const feedback = c.createGain()
    feedback.gain.value = 0.21
    const filter = c.createBiquadFilter()
    filter.frequency.value = 1370
    echo.connect(filter)
    filter.connect(feedback)
    feedback.connect(this.out)
    feedback.connect(echo)
    // A short, diffuse stereo room lets the plucked notes ring into the strings.
    const room = c.createConvolver(),
      length = Math.round(c.sampleRate * 1.28)
    const impulse = c.createBuffer(2, length, c.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const tail = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) {
        const sec = i / c.sampleRate
        tail[i] = (Math.random() * 2 - 1) * Math.min(1, sec / 0.027) * Math.exp(-sec * 4.53)
      }
    }
    room.buffer = impulse
    const wet = c.createGain()
    wet.gain.value = 0.24
    room.connect(wet)
    wet.connect(this.out)
    this.paths = [-0.32, 0, 0.34].map((p) => {
      const path = c.createStereoPanner()
      path.pan.value = p
      path.connect(this.out)
      path.connect(room)
      if (p === 0) path.connect(echo)
      return path
    })
    const wave = (values) => c.createPeriodicWave(new Float32Array(values.length), new Float32Array(values))
    this.felt = wave([0, 1, 0.37, 0.108, 0.08, 0.042, 0.027, 0.018, 0.009])
    this.bow = wave([0, 1, 0.22, 0.21, 0.082, 0.053, 0.022, 0.014])
    this.wood = wave([0, 1, 0.094, 0.012, 0.21, 0.026, 0.015, 0.03, 0.084])
    this.strings = wave([0,1,.65,.32,.28,.131,.178,.107,.088,.1,.075,.083,.052,.048,.035,.03])
  }
  // Short bow strokes retain their upper partials on a phone speaker. The
  // two desks attack a few milliseconds apart, either side of the listener.
  section(t, key, volume, length, bright) {
    const c=this.c
    for(const side of [-1,1]){
      const voice=c.createOscillator(),filter=c.createBiquadFilter(),level=c.createGain()
      const a=t+(side>0?.009:0)
      voice.setPeriodicWave(this.strings)
      voice.frequency.value=hz(key)
      voice.detune.setValueAtTime(side*8-12,a)
      voice.detune.linearRampToValueAtTime(side*5,a+.035)
      filter.type='lowpass'
      filter.Q.value=.69
      filter.frequency.setValueAtTime(560,a)
      filter.frequency.exponentialRampToValueAtTime(1950+bright*1830,a+.027)
      filter.frequency.exponentialRampToValueAtTime(605,a+length)
      level.gain.setValueAtTime(.00001,a)
      level.gain.linearRampToValueAtTime(volume,a+.019)
      level.gain.linearRampToValueAtTime(volume*.58,a+length*.54)
      level.gain.exponentialRampToValueAtTime(.00001,a+length)
      voice.connect(filter)
      filter.connect(level)
      level.connect(this.paths[side+1])
      voice.start(a)
      voice.stop(a+length+.02)
    }
  }
  note(t, n, vol, dur, kind = 'felt', pan = 1, detune = 0) {
    const c = this.c,
      o = c.createOscillator(),
      g = c.createGain()
    o.setPeriodicWave(this[kind])
    o.frequency.setValueAtTime(hz(n), t)
    o.detune.value = detune
    const bow = kind === 'bow'
    const attack = bow ? Math.min(0.67, dur * 0.34) : kind === 'wood' ? 0.004 : 0.013
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    if (bow) {
      g.gain.linearRampToValueAtTime(vol * 0.75, t + dur * 0.61)
      o.detune.linearRampToValueAtTime(detune + 3.2, t + dur * 0.46)
      o.detune.linearRampToValueAtTime(detune - 2, t + dur)
    } else g.gain.exponentialRampToValueAtTime(vol * 0.18, t + dur * 0.31)
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur)
    o.connect(g)
    g.connect(this.paths[pan])
    o.start(t)
    o.stop(t + dur + 0.01)
  }
  drum(t, level, light) {
    const c = this.c,
      o = c.createOscillator(),
      g = c.createGain()
    o.frequency.setValueAtTime(light ? 365 : 124, t)
    o.frequency.exponentialRampToValueAtTime(light ? 109 : 49, t + 0.083)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(level, t + 0.009)
    g.gain.exponentialRampToValueAtTime(0.00001, t + (light ? 0.179 : 0.44))
    o.connect(g)
    g.connect(this.paths[light ? 2 : 1])
    o.start(t)
    o.stop(t + 0.45)
  }
  // Short filtered bursts for the dancing scene and the arena. Reuse
  // one noise buffer, then automate each strike on the music clock.
  accent(t, centre, length, level, pan = 1) {
    const c = this.c
    if (!this.noise) {
      this.noise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.45), c.sampleRate)
      const a = this.noise.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
    }
    const clip = c.createBufferSource()
    clip.buffer = this.noise
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(centre, t)
    band.frequency.exponentialRampToValueAtTime(centre * 0.69, t + length)
    band.Q.value = 1.06
    const weight = c.createGain()
    weight.gain.setValueAtTime(0.00001, t)
    weight.gain.linearRampToValueAtTime(level, t + 0.0024)
    weight.gain.exponentialRampToValueAtTime(0.00001, t + length)
    clip.connect(band)
    band.connect(weight)
    weight.connect(this.paths[pan])
    clip.start(t)
    clip.stop(t + length)
  }
  play(danger = 0, duck = false) {
    const a = this.audio
    if (!a.ready || a.paused || a.muted || a.ctx.state !== 'running') return
    if (!this.out) this.init()
    this.schedule(a.ctx.currentTime, danger, duck)
  }
  schedule(now, danger = 0, duck = false) {
    const style = this.part,
      track = scales[style]
    const last = style === 'home',
      tender = style === 'quiet',
      action = style === 'chase',
      water = style === 'river'
    const level = !this.enabled || !track ? 0 : last ? (duck ? 0.74 : 0.82) : duck ? 0.52 : tender ? 0.57 : 0.72
    if (this.target !== level) {
      this.out.gain.setTargetAtTime(level, now, level ? 0.14 : 0.063)
      this.target = level
    }
    if (!level) return
    if (this.next < now - 0.12) this.next = now + 0.025
    const step = style==='patrol'?seconds[style]-.062*danger:seconds[style],
      tune = tunes[style]
    while (this.next < now + 0.212) {
      const k = this.index++,
        beat = k % 8,
        bar = Math.floor(k / 8) % track.length,
        chord = track[bar]
      const cycle = Math.floor(k / (8 * track.length)) % 3
      const t = Math.max(now, this.next)
      this.next += step
      // The last two bars breathe and slow down before the next phrase.
      if (last && bar >= 6) this.next += (0.033 * bar) / 7
      if (!beat) {
        this.note(t, chord[0], 0.032, step * 11.4, 'bow', 0)
        this.note(t + 0.023, chord[1], 0.016, step * 11.1, 'bow', 2, 4)
        this.note(t + 0.05, chord[2], 0.013, step * 10.2, 'bow', 2, -5)
        if (last || (water && cycle === 1))
          this.note(t + 0.034, chord[4], last ? 0.019 : 0.012, step * 12, 'bow', 0, 6)
      }
      if (style === 'patrol') {
        this.ensemble??=suspense(this.c,this.out)
        this.ensemble(t,step,danger,bar,beat)
        // A low pedal, a 3+3+2 accent and a rising half-step under the clock.
        // Keep the top octave open for the handler's whistle and the bark.
        const drive = Math.min(1, .38 + danger*.88)
        const accent=beat===0||beat===3||beat===6
        // The upper string section chases the low one by a sixteenth.
        // Cut the sustained notes in the last bar for a hard, exposed pulse.
        if(danger>.25){
          const root=chord[0]-12
          if(beat===0||beat===4){
            this.note(t,root,.106,step*3.68,'felt')
            this.drum(t,.176*drive,false)
          }
          if(beat===2||beat===6){
            this.accent(t,1610,.127,.13)
            this.drum(t+.014,.095*drive,true)
          }
          if(danger>.51){
            this.section(t+step*.51,chord[1]+(beat%4===2?7:0),.047*drive,step*.78,.9)
            this.note(t+step*.52,root+12,.043*drive,step*.67,'wood',1)
          }
          if(danger>.83&&beat%2===1){
            this.drum(t+step*.61,.079,true)
            this.section(t+.005,chord[2]+(bar%2?13:12),.052,step*1.6,1)
          }
        }
        const voice=chord[[1,1,2,1,1,2,3,2][beat]]
        this.section(t,voice,(accent?.067:.048)*(.69+.48*drive),step*(accent?1.41:1.08),drive)
        if (accent) {
          this.drum(t,beat===0?.174:.109,false)
          this.note(t,chord[0],.103,step*2.8,'felt',1)
          this.note(t+.007,chord[0]+12,.032,step*1.76,'bow',0,3)
          if (bar%2 || danger>.35) this.section(t+.012,voice+12,.028*drive,step*1.57,drive)
        }
        this.note(t,voice,.018*drive,step*1.49,'wood',beat%2?2:0)
        if(beat===2||beat===7) this.drum(t+.013,.073*drive,true)
        if (beat===1||beat===5) {
          this.note(t,chord[1],.048,step*1.7,'felt',1)
          this.note(t,chord[3]+12,.013*drive,step*2.78,'bow',2,6)
        }
        if(beat===0&&bar%2===1)this.note(t,chord[4]+12,.026,step*7.3,'bow',0,-6)
        if(beat===7||danger>.64)this.section(t+step*.52,chord[2]+12,.029*drive,step*.85,1)
        if(danger>.42) {
          this.note(t+step*.5,chord[beat%2?2:1],.009*drive,step*.74,'wood',2)
          if(danger>.76&&beat%2===1)this.drum(t+step*.5,.062,false)
        }
        continue
      }
      if (style === 'neon') {
        if (beat % 2 === 0) this.drum(t, 0.141, false)
        if (beat % 4 === 2) {
          this.drum(t + 0.018, 0.064, true)
          this.drum(t + 0.036, 0.031, true)
          this.accent(t, 1930, 0.23, 0.16)
          this.accent(t + 0.029, 2490, 0.16, 0.089, 0)
        }
        if (beat % 2 === 1) this.accent(t, 8170, 0.137, 0.058, beat === 5 ? 2 : 0)
        if (beat === 7 || (bar === 3 && beat === 3)) {
          this.drum(t + step * 0.5, 0.079, false)
          this.accent(t + step * 0.51, 5100, 0.068, 0.052, 2)
        }
        if (beat === 0 || beat === 3 || beat === 6)
          this.note(t, chord[0], 0.081, step * 1.5, 'wood', 1)
        if (beat % 2 === 1)
          this.note(t + 0.016, chord[0] + (beat === 5 ? 12 : 0), 0.082, step * 1.69, 'felt', 0)
        if (beat === 1 || beat === 4 || beat === 7) {
          this.note(t, chord[3] + 12, 0.036, step * 1.89, 'wood', 2)
          this.note(t + 0.019, chord[4] + 12, 0.029, step * 1.97, 'wood', 0)
        }
        if (tune[k % 32]) this.note(t, tune[k % 32], 0.056, step * 2.99, 'felt', 1)
        continue
      }
      if (style === 'yak' || style === 'keepers') {
        // Answering sticks and cymbal. Keep the centre free for the bark and gong.
        if (beat === 2 || beat === 6) this.accent(t, 1820, 0.153, 0.127, 0)
        if (beat === 4 || (beat === 0 && cycle === 0)) this.accent(t, 6510, 0.46, 0.064, 2)
        if (danger > 0.74 || style === 'keepers') {
          if (beat === 3 || beat === 7) this.drum(t + step * 0.5, 0.063, true)
          this.accent(t + step * 0.52, beat % 2 ? 4290 : 6200, 0.056, 0.037, beat % 2 ? 2 : 0)
        }
      }
      if (style === 'yak') {
        if ([0, 2, 3, 5, 6].includes(beat)) this.drum(t, beat === 0 ? 0.124 : 0.068, beat === 3)
        if (beat % 2 === 0) this.note(t, chord[0] + (beat === 2 ? 7 : 0), 0.075, step * 2.6, 'bow', 1)
        if (beat % 2 === 1) this.note(t + 0.03, chord[beat === 7 ? 4 : 3], 0.033, step * 1.91, 'wood', 0)
        if (beat === 0 || beat === 6) this.note(t + 0.012, chord[2] + 12, 0.034, step * 4.32, 'bow', 2, 6)
        continue
      }
      if (style === 'keepers') {
        const melody = tune[k % 32]
        if (melody) {
          this.note(t, melody, 0.059, step * 4.51, 'bow', 1)
          this.note(t + 0.016, melody + 12, 0.025, step * 2.71, 'wood', 0)
          this.note(t + 0.04, melody - 12, 0.039, step * 4.83, 'bow', 2, -5)
        }
        if (beat % 2 === 0 || beat === 7) this.drum(t, 0.094, beat === 2 || beat === 7)
        this.note(t, chord[beat % 2] + 12, 0.038, step * 2.22, 'felt', beat % 2 ? 0 : 2)
        continue
      }
      if (action || danger > 0.45) {
        if (beat % 2 === 0) this.note(t, chord[0] + (beat === 6 ? 12 : 0), 0.039, step * 2.5, 'felt', 0)
        if (beat === 0 || beat === 5) this.note(t, chord[3], 0.029, step * 2.4, 'bow', 2)
        if ([0, 3, 4, 6].includes(beat)) this.drum(t, beat % 2 ? 0.023 : 0.061, beat === 3 || beat === 6)
        if (beat % 2 && cycle !== 2) this.note(t, chord[beat === 7 ? 4 : 3], 0.016, step * 1.51, 'wood', 2)
        continue
      }
      const pattern = cycle === 1 ? [0, 1, 2, 3, 4, 1, 3, 2] : [1, 2, 3, 2, 4, 2, 3, 2]
      if ((!tender || !(beat % 4)) && (!last || bar < 7 || beat < 2)) {
        this.note(
          t + 0.012,
          chord[pattern[beat]],
          beat % 2 ? 0.012 : 0.021,
          step * 5.1,
          water ? 'wood' : 'felt',
          beat % 3 ? 0 : 2
        )
      }
      const key = tune[k % tune.length]
      const rest = cycle === 2 && !last && bar < 2
      if (key && !rest) {
        const strength = (beat === 0 ? 0.044 : beat % 2 ? 0.029 : 0.037) * (tender ? 0.82 : 1)
        this.note(t, key, strength, step * (last || tender ? 8 : 6.2))
        if (last || (water && !(beat % 2)))
          this.note(t + 0.018, key - 12, strength * 0.33, step * 6.3, 'felt', 2, 4)
        if (water) this.note(t + 0.007, key, 0.016, step * 2.7, 'wood', 0)
      }
      if ((cycle === 1 && beat === 0 && !tender) || (last && beat === 4 && bar < 6)) {
        this.note(t + 0.056, chord[3] + (last ? 12 : 0), 0.015, step * 6.6, 'bow', 2, -7)
      }
    }
  }
}
