// Day Zero — locally synthesized audio. All scheduling uses AudioContext time.
const TAU = Math.PI * 2,
  rand = (a, b) => a + Math.random() * (b - a)
const unit = (x) => Math.max(0, Math.min(1, +x || 0))
const env = (t, a, d) => Math.min(1, t / a) * Math.exp(-t / d)
function band(rate, hz, width) {
  const r = Math.exp((-Math.PI * width) / rate),
    alpha = 2 * r * Math.cos((TAU * hz) / rate),
    beta = r * r
  let y = 0,
    z = 0
  return (x) => {
    let v = x + alpha * y - beta * z
    z = y
    y = v
    return v
  }
}
function render(ctx, length, fn) {
  const rate = Math.min(ctx.sampleRate, 32000),
    b = ctx.createBuffer(1, Math.ceil(length * rate), rate)
  const f = fn(rate),
    out = b.getChannelData(0)
  let peak = 0.001
  for (let i = 0; i < out.length; i++) {
    let x = f(i / rate) * Math.min(1, (out.length - i - 1) / (0.012 * rate), i / (rate * 0.0008))
    out[i] = x
    peak = Math.max(peak, Math.abs(x))
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak
  return b
}
// Compact, reusable percussion made for the observation clock. A detuned
// membrane and its wooden shell share a strike, with a short room tail.
// Keeping these in buffers also avoids a large graph in the final seconds.
function patrolSound(ctx,kind){
  if(kind==='clock')return render(ctx,.296,rate=>{
    const click=band(rate,2763,861),spring=band(rate,1210,185)
    return t=>{
      const x=rand(-1,1)
      const stick=click(x)*env(t,.0008,.0091)
      const gear=spring(x)*env(t,.0012,.0068)*.16
      const wood=1.79*Math.sin(t*TAU*(775+231*Math.exp(-t*62)))*env(t,.001,.016)
      const metal=(.45*Math.sin(1521*TAU*t)+.28*Math.sin(2343*TAU*t))*env(t,.004,.061)
      return Math.tanh((stick+gear+wood)*.46)+metal
    }
  })
  if(kind==='impact')return render(ctx,1.872,rate=>{
    const air=band(rate,125,113),frame=band(rate,725,350),top=band(rate,3602,1940)
    let freq=0,v=.01
    return t=>{
      const n=rand(-1,1)
      const boom=air(n),wood=frame(n),click=top(n)
      v=.973*v+.027*n
      freq+=TAU*(57.3+180*Math.exp(-91*t)+10*Math.exp(-8*t)+v*3.2)/rate
      const attack=env(t,.005,.098)
      const body=(Math.sin(freq)+.31*Math.sin(freq*2.12)+.25*Math.sin(freq*3.42))*env(t,.005,.229)
      const skin=wood*.016*env(t,.008,.091)+click*.221*env(t,.001,.018)
      const reflection=Math.sin(freq*1.021)*env(t,.071,.451)+Math.sin(freq*2.837)*env(t,.034,.194)
      return Math.tanh(1.36*body+skin+boom*.00235*attack)+.36*reflection+boom*.00041*env(t,.023,.433)
    }
  })
  if(kind==='swell')return render(ctx,1.34,rate=>{
    const blade=band(rate,832,305),air=band(rate,2989,1610)
    let phase=0,sub=0
    return t=>{
      const n=rand(-1,1)
      const h=blade(n)*.035+air(n)*.34
      const a=Math.min(1,t/.916)
      phase+=TAU*(113+238*a*a)/rate
      sub+=TAU*(49+41*a)/rate
      const envelope=a*a*Math.exp(-Math.max(0,t-.916)*17)
      return envelope*(h+.57*Math.sin(phase)+.38*Math.sin(phase*1.493)+.77*Math.sin(sub))
    }
  })
  // Distorted brass, low strings and a bright steel overtone. The slow
  // beating between the two notes makes the alarm audible on laptop speakers.
  return render(ctx,2.66,rate=>{
    const breath=band(rate,594,624)
    let a=0,b=0,c=0
    return t=>{
      const air=breath(rand(-1,1))
      const hit=7*Math.exp(-t*24)
      const f=73.42+hit-3.87*t+.38*Math.sin(t*32)
      a+=TAU*f/rate
      b+=TAU*(f*1.013+.47)/rate
      c+=TAU*f*1.486/rate
      const brass=(x,y)=>Math.tanh(1.41*Math.sin(x)+.59*Math.sin(x*2+y)+.41*Math.sin(x*3.01)+.26*Math.sin(x*6-.76))
      return (brass(a,1)+brass(b,-.5)+.77*brass(c,.31)+.004*air)*env(t,.042,.681)
    }
  })
}
// A short voiced attack, a breathy vowel and a gravelly, falling tail.
function barkClip(ctx, v) {
  return render(ctx, 0.34, (rate) => {
    const l = band(rate, 548 * v, 203),
      m = band(rate, 1050 * v, 255),
      h = band(rate, 2190 * v, 510)
    let a = 0,
      flutter = 0
    return (t) => {
      flutter = 0.91 * flutter + rand(-0.012, 0.012)
      const u = t < 0.043 ? t / 0.043 : Math.exp(-13 * (t - 0.043))
      a += ((165 + 231 * u) * v * (1 + flutter + 0.057 * Math.sin(t * TAU * 44))) / rate
      const cycle = a % 1
      const pulse = cycle < 0.39 ? Math.sin((TAU * cycle) / 0.39) : 0
      const rough = 0.72 + 0.28 * Math.sin(Math.PI * a) + 0.15 * Math.sin(1.31 * TAU * a)
      const x = rand(-1, 1)
      const throat = pulse * rough + x * (0.073 + 0.2 * unit(t * 5))
      const vowel = l(throat) + m(throat) * (0.85 + 1.5 * u) + h(throat) * 1.4
      const body =
        Math.tanh(vowel * 0.13) *
        (0.32 + 0.68 * u) *
        Math.min(1, t / 0.014) *
        Math.exp(-Math.max(t - 0.1, 0) * 18)
      return body + 0.13 * x * env(t, 0.006, 0.038)
    }
  })
}
// A three-part rising cry with a cracked, falling last syllable.
function crowClip(ctx) {
  return render(ctx, 1.83, (rate) => {
    const formant = band(rate, 1140, 460),
      beak = band(rate, 2490, 810)
    let phase = 0
    return (t) => {
      const u = t < 0.203 ? t : t < 0.421 ? t - 0.203 : t - 0.421
      const last = t >= 0.421
      const e = last ? unit(u * 19) * unit(1.4 - u) ** 0.64 : Math.sin(Math.PI * unit(u * 5)) ** 0.58
      const hz = last ? 559 - 84 * u - 165 * u * u : 272 + 150 * unit(t * 5) + 90 * unit(u * 12)
      phase += (TAU * (hz + 15 * Math.sin(30 * t) + 5 * Math.sin(117 * t) + rand(-22, 22))) / rate
      const air = rand(-1, 1)
      const throat = Math.tanh(1.34 * Math.sin(phase) + 0.45 * Math.sin(2 * phase) + 0.14 * air)
      const mask = Math.sin(phase * 0.5) + 0.55 * Math.sin(phase * 1.5)
      return (
        e *
        (0.42 * throat + 0.27 * mask + 0.42 * Math.tanh(0.23 * formant(throat) + 0.28 * beak(air))) *
        (0.82 + 0.18 * Math.sin(58 * t))
      )
    }
  })
}
// A breaking, breath-driven vowel for the listeners. No samples or speech
// service are fetched by the browser.
function raspClip(ctx, heavy) {
  const length = heavy ? 1.39 : 0.89
  return render(ctx, length, (rate) => {
    const low = band(rate, heavy ? 246 : 387, 137),
      middle = band(rate, heavy ? 816 : 1220, 336),
      hiss = band(rate, 2380, 680)
    let n = 0,
      phase = 0
    return (t) => {
      const u = t / length,
        air = rand(-1, 1)
      n = 0.952 * n + air * 0.085
      const rise = Math.sin(Math.PI * u ** 0.63)
      phase += ((heavy ? 56 : 89) + rise * (heavy ? 38 : 54) + 16 * n + Math.sin(29 * t) * 5) / rate
      const throat =
        Math.sin(TAU * phase) +
        0.56 * Math.sin(2 * TAU * phase) +
        0.31 * Math.sin(3.8 * TAU * phase) +
        0.2 * air
      const x = Math.tanh(throat * 3) * (1 + n) * (0.74 + 0.26 * Math.sin(77 * t)) + 0.19 * air
      return (
        Math.tanh(0.28 * (0.62 * low(x) + middle(x) * 0.63 + 0.58 * hiss(air))) * Math.sin(Math.PI * u) ** 0.72
      )
    }
  })
}
function pawClip(ctx) {
  return render(ctx, 0.143, (rate) => {
    const thump = band(rate, rand(123, 205), 105),
      grit = band(rate, rand(710, 1250), 700)
    const nail = band(rate, rand(2100, 3000), 440)
    return (t) => {
      const x = rand(-1, 1)
      return (
        thump(x) * env(t, 0.005, 0.023) +
        1.15 * grit(x) * env(t, 0.002, 0.012) +
        2.4 * nail(x) * (env(t, 0.0009, 0.0037) + 0.45 * env(Math.max(0, t - 0.012), 0.001, 0.0035))
      )
    }
  })
}
// A puppy's small nasal voice. The long call slides down at its end, while
// the greeting has a noisy attack and a much faster upwards pitch bend.
function pupClip(ctx, happy) {
  const dur = happy ? 0.174 : 0.468
  return render(ctx, dur, (rate) => {
    const throat = band(rate, 1060, 380),
      nose = band(rate, 2440, 520)
    let phase = 0,
      waver = 0
    return (t) => {
      const u = t / dur
      waver = 0.96 * waver + rand(-0.004, 0.004)
      const glide = happy
        ? 464 + 393 * Math.sin(Math.PI * u ** 0.65)
        : 528 + 223 * Math.sin(Math.PI * u ** 0.85) - 72 * u
      phase += (TAU * glide * (1 + waver + 0.025 * Math.sin(TAU * 13 * t))) / rate
      const b = Math.sin(phase),
        air = rand(-1, 1)
      const x = b + 0.23 * Math.sin(phase * 2) + 0.11 * Math.sin(phase * 3) + air * (happy ? 0.16 : 0.052)
      const voice = 0.58 * b + Math.tanh(0.037 * throat(x) + 0.055 * nose(x))
      const power = Math.min(1, u / (happy ? 0.08 : 0.18)) * Math.min(1, (1 - u) * 2.3)
      return voice * power * (0.9 + 0.1 * Math.sin(TAU * 17 * t)) + air * 0.17 * env(t, 0.004, 0.023)
    }
  })
}
function motorClip(ctx) {
  return render(ctx, 1.14, (rate) => {
    const tyres = band(rate, 830, 530),
      roar = band(rate, 200, 156)
    let phase = 0
    return (t) => {
      const u = t / 1.14,
        drop = unit((u - 0.67) * 7)
      phase += (TAU * (71 + 68 * u - 39 * drop + 2 * Math.sin(t * TAU * 9))) / rate
      const x = rand(-1, 1)
      const rev = Math.sin(phase) + Math.sin(phase * 2) * 0.51 + Math.sin(phase * 4) * 0.26
      const whoosh = Math.exp(-9 * (u - 0.66) ** 2)
      return (
        (Math.tanh(rev + 0.009 * roar(x)) + 0.085 * tyres(x) * whoosh) *
        whoosh *
        Math.min(1, u * 7, (1 - u) * 5)
      )
    }
  })
}
// Water bubbles chirp up as they shrink. Shorter strokes use a lighter
// scattering of drops than jumping in or landing a life ring.
function splashClip(ctx, small) {
  const length = small ? 0.34 : 0.85
  return render(ctx, length, (rate) => {
    const low = band(rate, small ? 348 : 184, 139),
      spray = band(rate, 1730, 1150)
    let a = 0,
      f = 0,
      start = -1,
      amp = 0
    return (t) => {
      const u = t / length,
        x = rand(-1, 1)
      if (t - start > 0.017 && Math.random() < 125 / rate) {
        f = rand(438, 1650)
        a = 0
        start = t
        amp = rand(0.25, 0.65)
      }
      const age = t - start
      a += (TAU * f * (1 + age * 19)) / rate
      const drops = Math.sin(a) * env(age, 0.0016, 0.016) * amp
      const rush = low(x) * 0.0055 * env(u, 0.096, 0.143) + spray(x) * 0.064 * env(u, 0.18, 0.22)
      return rush + drops * env(u, 0.23, 0.36)
    }
  })
}
// Plectrum attack and sympathetic overtones, with a slight bend at release.
// Cache a single string, then retune it for each note of the canal motif.
function stringClip(ctx) {
  return render(ctx, 2.9, (rate) => {
    const body = band(rate, 798, 394)
    let a = 0
    return (t) => {
      a += (TAU * 293.66 * (1 + 0.011 * Math.exp(-46 * t) + 0.0017 * Math.sin(31 * t))) / rate
      const sound = Math.sin(a) + 0.16 * Math.sin(a * 1.004) + 0.23 * Math.sin(a * 2.001)
      const wire = 0.37 * Math.sin(a * 3.004) + 0.16 * Math.sin(a * 5.012) + 0.09 * Math.sin(a * 7.024)
      return (
        sound * env(t, 0.008, 0.52) +
        wire * env(t, 0.003, 0.122) +
        body(rand(-1, 1)) * 0.012 * env(t, 0.001, 0.016)
      )
    }
  })
}
// Center frequencies and levels for the six layers of the room tone.
const scenes = {
  ward: [
    [327, 0.031],
    [1780, 0.005],
    [52, 0.0005],
    [924, 0.004],
    [73.4, 0.004],
    [110, 0],
  ],
  morning: [
    [297, 0.119],
    [2310, 0.032],
    [54, 0.001],
    [798, 0.01],
    [73.4, 0.006],
    [110, 0.002],
  ],
  airport: [
    [263, 0.16],
    [1010, 0.012],
    [81, 0.004],
    [590, 0.031],
    [73.42, 0.009],
    [110.16, 0.004],
  ],
  terminal: [
    [290, 0.092],
    [1820, 0.012],
    [61, 0.002],
    [710, 0.018],
    [73.42, 0.021],
    [110.16, 0.012],
  ],
  canal: [
    [245, 0.135],
    [3190, 0.049],
    [56, 0],
    [837, 0.089],
    [98, 0.019],
    [146.83, 0.021],
  ],
  city: [
    [345, 0.2],
    [1270, 0.016],
    [56, 0.003],
    [635, 0.024],
    [73.416, 0.023],
    [110.16, 0.014],
  ],
}
export class Sound {
  constructor() {
    this.muted = false
    this.paused = false
    this.ctx = null
    this.ready = false
    this.last = Object.create(null)
    this.ambient = []
    this.temps = new Set()
    this.walk = 0
    this.paw = 0
    this.place = 'city'
    this.nextCall = 6
    this.nextHeart = 0
    this.nextMix = 0
    this.canal = false
  }
  unlock() {
    if (this.failed) return
    try {
      if (!this.ctx) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext
        if (!AC) return
        this.ctx = new AC()
      }
      if (this.ctx.state !== 'running') this.ctx.resume()?.catch(() => {})
      if (this.ready) return
      const c = this.ctx
      this.out = c.createGain()
      this.out.gain.value = this.muted ? 0 : 0.81
      const limit = c.createDynamicsCompressor()
      limit.threshold.value = -15
      limit.knee.value = 10
      limit.ratio.value = 4
      limit.attack.value = 0.003
      limit.release.value = 0.21
      this.out.connect(limit)
      limit.connect(c.destination)
      this.mix = c.createGain()
      this.mix.gain.value = this.paused ? 0 : 1
      this.mix.connect(this.out)
      this.beds = c.createGain()
      this.beds.connect(this.mix)
      this.fx = c.createGain()
      this.fx.connect(this.mix)
      this.dry = this.fx
      this.noise = c.createBuffer(1, Math.floor(c.sampleRate * 4.67), c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1)
      this.pads = [0, 1, 2, 3].map(() => pawClip(c))
      this.woofs = [barkClip(c, 0.97), barkClip(c, 1.07)]
      this.rasp = raspClip(c, false)
      this.heavy = raspClip(c, true)
      this.crow = crowClip(c)
      this.cry = pupClip(c, false)
      this.yap = pupClip(c, true)
      this.pass = motorClip(c)
      this.wind = this.bed('wind', 345, 0.2, -0.22)
      this.hiss = this.bed('wind', 1270, 0.016, 0.38)
      this.engine = this.bed('triangle', 56, 0.003, 0)
      this.road = this.bed('wind', 635, 0.024, 0.28)
      this.drone = this.bed('sine', 73.416, 0.023, -0.2)
      this.fifth = this.bed('sine', 110.16, 0.014, 0.25)
      this.ready = true
      this.soundscape()
    } catch {
      // In a restricted audio environment the visible gameplay remains usable.
      this.failed = true
      this.dispose()
    }
  }
  mute(v) {
    this.muted = !!v
    if (this.ready) this.out.gain.setTargetAtTime(v ? 0 : 0.81, this.ctx.currentTime, 0.018)
  }
  pause(v) {
    this.paused = !!v
    if (this.ready) this.mix.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.033)
  }
  scene(id) {
    this.district = id
    if (id === 'campus' || id === 'cloud') id = 'morning'
    this.canal = id === 'river' || id === 'pier'
    this.place = this.canal ? 'canal' : scenes[id] ? id : 'city'
    if (this.ready) this.soundscape()
  }
  hush(quiet) {
    if (!this.ready) return
    const t = this.ctx.currentTime
    this.beds.gain.cancelScheduledValues(t)
    this.beds.gain.setTargetAtTime(quiet ? 0.085 : 1, t, quiet ? 0.081 : 0.39)
  }
  fadeEnding() {
    if (!this.ending) return
    this.ending.gain.setTargetAtTime(0, this.ctx.currentTime, 0.044)
    this.ending = null
  }
  waterClips() {
    if (this.string) return
    this.wave = splashClip(this.ctx, false)
    this.stroke = splashClip(this.ctx, true)
    this.string = stringClip(this.ctx)
  }
  soundscape() {
    const c = this.ctx,
      t = c.currentTime
    if (this.canal) this.waterClips()
    // Fade out the previous scene's scheduled cues, including delayed notes.
    this.fx.gain.setTargetAtTime(0, t, 0.029)
    this.fx = c.createGain()
    this.fx.connect(this.mix)
    this.dry = this.fx
    this.beds.gain.cancelScheduledValues(t)
    this.beds.gain.setTargetAtTime(1, t, 0.074)
    this.last = Object.create(null)
    this.nextMix = t
    this.walk = 0
    this.nextCall = t + rand(5, 9)
    this.nextDrop = t + 0.2
    const preset = scenes[this.place]
    this.fadeEnding()
    this.ambient.forEach(({ frequency, gain }, i) => {
      frequency.setTargetAtTime(preset[i][0], t, 0.13)
      gain.setTargetAtTime(preset[i][1], t, 0.12)
    })
  }
  canalMix(t, danger) {
    if (t < this.nextMix) return
    this.nextMix = t + 0.078
    const swell = 0.52 + 0.26 * Math.sin(0.77 * t) + 0.21 * Math.sin(1.91 * t)
    this.road.frequency.setTargetAtTime(660 + 490 * swell, t, 0.23)
    this.road.gain.setTargetAtTime(0.055 + 0.063 * swell + 0.045 * danger, t, 0.28)
    this.hiss.gain.setTargetAtTime(0.042 + 0.017 * swell, t, 0.62)
    this.wind.gain.setTargetAtTime(0.09 + 0.114 * swell, t, 0.57)
    if (t >= this.nextDrop) {
      const p = rand(-0.93, 0.93),
        f = rand(722, 1820)
      this.note(f, f * 1.52, rand(0.005, 0.014), 0.072, 0, 'sine', 0.003, p)
      this.burst(2400, 890, 0.031, 0.09, 0.024, 0.005, p)
      if (Math.random() < 0.13) this.clip(this.stroke, 0.089, 0.61, 0.045, p)
      this.nextDrop = t + rand(0.11, 0.65)
    }
    if (danger > 0.36 && t >= this.nextHeart) {
      this.play('pulse')
      this.nextHeart = t + 1.12 - 0.62 * danger
    }
    if (t >= this.nextCall) {
      this.chime(587.33, 0.025, 0, rand(-0.6, 0.6))
      this.nextCall = t + rand(14, 26)
    }
  }
  dispose() {
    if (!this.ctx) return
    for (const src of this.temps)
      try {
        src.stop()
      } catch {}
    this.temps.clear()
    this.ambient.length = 0
    this.ctx.close()?.catch(() => {})
    this.ctx = null
    this.ready = false
  }
  pan(from, p, dest) {
    if (!p || !this.ctx.createStereoPanner) {
      from.connect(dest)
      return
    }
    const n = this.ctx.createStereoPanner()
    n.pan.value = Math.max(-1, Math.min(1, +p || 0))
    from.connect(n)
    n.connect(dest)
  }
  bed(kind, hz, gain, pan) {
    let c = this.ctx,
      src,
      filter
    if (kind === 'wind') {
      src = c.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      src.playbackRate.value = rand(0.8, 1.15)
      filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 1.52
      filter.frequency.value = hz
    } else {
      src = c.createOscillator()
      src.type = kind
      src.frequency.value = hz
    }
    let g = c.createGain()
    g.gain.value = 0
    g.gain.setTargetAtTime(gain, c.currentTime, 0.52)
    if (filter) {
      src.connect(filter)
      filter.connect(g)
    } else src.connect(g)
    this.pan(g, pan, this.beds)
    if (filter) src.start(0, rand(0, 4))
    else src.start()
    let bed = { source: src, frequency: filter ? filter.frequency : src.frequency, gain: g.gain }
    this.ambient.push(bed)
    return bed
  }
  fire(src, delay, dur) {
    const t = this.ctx.currentTime + delay
    this.temps.add(src)
    src.onended = () => {
      src.disconnect()
      this.temps.delete(src)
    }
    src.start(t)
    src.stop(t + dur + 0.02)
  }
  clip(buffer, level, pitch = 1, delay = 0, pan = 0) {
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain()
    s.buffer = buffer
    s.playbackRate.value = pitch
    g.gain.value = level
    s.connect(g)
    this.pan(g, pan, this.dry)
    this.fire(s, delay, buffer.duration / pitch)
  }
  note(f, end, vol, dur, delay = 0, shape = 'sine', attack = 0.008, pan = 0) {
    const c = this.ctx,
      t = c.currentTime + delay,
      s = c.createOscillator(),
      g = c.createGain()
    s.type = shape
    s.frequency.setValueAtTime(f, t)
    s.frequency.exponentialRampToValueAtTime(end, t + dur)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur)
    s.connect(g)
    this.pan(g, pan, this.dry)
    this.fire(s, delay, dur)
  }
  burst(f, end, vol, dur, delay = 0, attack = 0.01, pan = 0) {
    const c = this.ctx,
      t = c.currentTime + delay,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain()
    s.buffer = this.noise
    s.loop = true
    s.playbackRate.value = rand(0.72, 1.21)
    b.type = 'bandpass'
    b.Q.value = 0.72
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(end, t + dur)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur)
    s.connect(b)
    b.connect(g)
    this.pan(g, pan, this.dry)
    this.fire(s, delay, dur)
  }
  chime(hz, level, delay = 0, pan = 0) {
    this.note(hz, hz * 0.997, level, 2.5, delay, 'sine', 0.009, pan)
    this.note(hz * 2.017, hz * 2.009, level * 0.31, 0.95, delay, 'sine', 0.006, pan)
    this.note(hz * 4.18, hz * 4.12, level * 0.19, 0.48, delay, 'sine', 0.003, pan)
    this.note(hz * 0.502, hz * 0.5, level * 0.34, 0.61, delay, 'triangle', 0.012, pan)
  }
  cueSample(kind,level,rate=1,delay=0,pan=0) {
    this.patrolSamples??={}
    const buffer=this.patrolSamples[kind]??=patrolSound(this.ctx,kind)
    this.clip(buffer,level,rate,delay,pan)
  }
  play(name, pan = 0) {
    const ending = name === 'win' || name === 'fail'
    if (!this.ready || this.muted || (this.paused && !ending)) return
    const t = this.ctx.currentTime
    const gap =
      {
        growl: 0.55,
        rasp: 0.65,
        snarl: 0.35,
        chorus: 0.77,
        boot: 0.14,
        softStep: 0.16,
        pulse: 0.43,
        bark: 0.21,
        horn: 1.15,
        bell: 1.22,
        thunder: 2.7,
        step: 0.064,
        hit: 0.25,
        win: 2,
        fail: 2,
        whimper: 1.12,
        sniff: 0.57,
        wag: 0.72,
        grip: 0.32,
        unlatch: 0.7,
        lead: 0.64,
        listen: 1.14,
        motor: 1.1,
        yip: 0.38,
        splash: 0.32,
        paddle: 0.19,
        ring: 0.51,
        haul: 0.39,
        rescue: 1.05,
        boat: 2.1,
        call: 1.28,
      }[name] || 0.16
    if (t - (this.last[name] ?? -10) < gap) return
    this.last[name] = t
    if (ending) {
      this.fadeEnding()
      this.ending = this.ctx.createGain()
      this.ending.connect(this.out)
      this.dry = this.ending
    } else this.dry = this.fx
    const p = Math.max(-1, Math.min(1, +pan || 0))
    if (['splash', 'paddle', 'ring', 'haul', 'rescue', 'boat'].includes(name)) this.waterClips()
    switch (name) {
      case 'evacuate':
        for(let j=0;j<3;j++) {
          this.note(641,782,.084,.49,j*.57,'triangle',.103,-.36)
          this.note(984,1167,.059,.49,j*.57+.038,'sine',.069,.49)
        }
        this.burst(419,285,.241,1.87,0,.22)
        break
      case 'tyres':
        this.note(121,229,.124,1.69,.049,'triangle',.33,.43)
        this.note(74,112,.171,1.82,0,'sine',.11,.32)
        this.burst(2937,1427,.144,1.21,.26,.24,.43)
        this.note(1250,628,.067,.677,.27,'triangle',.12,.4)
        break
      case 'sirenUp':
        this.cueSample('swell',.165,1.01,.012,.23)
        this.cueSample('swell',.078,.948,.01,-.34)
        break
      case 'countIn':
        this.cueSample('impact',.348,1)
        this.cueSample('brass',.219,1.02,.011)
        this.cueSample('clock',.243,.84,.021,-.25)
        break
      case 'squelch':
        this.cueSample('clock',.139,1.68,.001,.26)
        this.burst(1758,1260,.137,.071,0,.002,.18)
        this.burst(4320,1850,.063,.066,.011,.002)
        this.note(1300,995,.029,.06,.008,'sine',.003)
        break
      case 'fieldCut':
        this.cueSample('impact',.189,.88,.057,-.16)
        this.burst(316,208,.235,.491,0,.057,-.42)
        this.burst(1308,620,.121,.33,.095,.054,.46)
        this.note(182,38,.134,.542,.04,'triangle',.051)
        this.clip(this.pads[0],.104,.84,.086,.34)
        break
      case 'deadline':
        this.cueSample('brass',.194,1.014,.02)
        this.cueSample('impact',.347,1)
        // A short two-tone klaxon rides on a rising bowed harmonic.
        this.note(554,553,.049,.5,0,'triangle',.018,-.32)
        this.note(829,832,.045,.432,.316,'triangle',.018,.26)
        this.note(38,82,.082,2.61,.3,'sine',.41)
        this.note(204,641,.018,3.12,0,'sawtooth',.51,-.16)
        this.burst(152,96,.391,1.54,.156,.026)
        break
      case 'lastBeat':
        this.cueSample('impact',.19,1.43,.012,-.13)
        this.cueSample('clock',.132,1.12,.14,.33)
        this.note(158,42,.228,.346,0,'sine',.006)
        this.note(92,47,.14,.321,.114,'triangle',.006,.08)
        this.burst(846,156,.127,.131,.07,.005)
        this.burst(3291,675,.056,.08,.143,.002,.39)
        break
      case 'dispatch':
        this.cueSample('brass',.145,1.052)
        this.cueSample('impact',.345,.918,.004)
        this.burst(1650,420,.24,.36,0,.012,-.13)
        this.note(732,732,.084,.139,.08,'sine',.004)
        this.note(976,976,.085,.22,.256,'sine',.003)
        this.note(169,43,.19,1.3,.339,'triangle',.015)
        this.burst(118,55,.53,1.52,.36,.052)
        break
      case 'feed':
      case 'shutter':
        this.burst(3320,721,.23,.217,0,.004)
        this.burst(1680,440,.154,.153,.094,.005)
        this.note(268,48,.167,.39,.026,'triangle')
        break
      case 'patrolTick':
      case 'urgent':
        this.cueSample('clock',name==='urgent'?.24:.105,name==='urgent'?1.04:.87,.005,-.17)
        this.burst(2345,910,.128,.086,0,.001)
        this.burst(691,176,.089,.105,.017,.003,-.193)
        this.note(741,636,.032,.074,.005,'sine',.002)
        if(name==='urgent'){
          this.cueSample('clock',.178,1.19,.498,.16)
          this.note(1175,1175,.059,.137,.045,'sine',.008)
          this.note(126,56,.158,.29,.021,'sine',.016)
          this.burst(3850,1120,.083,.044,.5,.001,.4)
          this.note(881,881,.038,.11,.505,'sine',.005,.33)
        }
        break
      case 'clack':
        this.burst(2486,610,.42,.175,0,.009,p)
        this.burst(478,190,.32,.414,.094,.011,p)
        this.note(196,76,.094,.282,0,'triangle',.004,p)
        break
      case 'lostSignal':
        this.burst(2110,180,.27,.43,0,.01)
        this.note(177,78,.138,1.15,.06,'triangle',.012)
        this.note(171,75,.106,1.36,.12,'sine',.021)
        break
      case 'tag':
      case 'clear':
        this.chime(587.33,.081,0,p)
        this.chime(880,.072,.113,p)
        if(name==='clear'){
          this.chime(1174.66,.041,.321)
          this.note(110,73,.114,.82)
        }
        break
      case 'boot':
      case 'softStep': {
        const v = name === 'boot' ? 1 : 0.34
        this.burst(300, 103, 0.206 * v, 0.155, 0, 0.009, p)
        this.burst(1930, 1210, 0.055 * v, 0.116, 0.074, 0.017, p)
        this.note(rand(89, 112), 48, 0.052 * v, 0.173, 0.012, 'triangle', 0.011, p)
        break
      }
      case 'can':
        for (const d of [0, 0.175, 0.289, 0.373, 0.448, 0.527]) {
          this.chime(850 + rand(-42, 97), 0.056 * (1.2 - d), d, p)
          this.burst(2870, 1170, 0.082, 0.084, d, 0.003, p)
        }
        break
      case 'flareCast':
        this.burst(568, 3240, .173, .93, 0, .194, p)
        this.note(219, 63, .056, .53, .046, 'triangle', .028, p)
        break
      case 'flareBloom':
        this.burst(162, 76, .34, .71, 0, .015, p)
        this.note(96, 40, .148, .62, .005, 'sine', .023, p)
        this.burst(3850, 1220, .233, 2.08, 0, .036, p)
        this.note(901, 1580, .049, .42, .019, 'sine', .077, p)
        break
      case 'flareCall':
        // A repeating electronic distress call and the hiss of rain.
        this.burst(2930, 1700, .096, 1.47, 0, .063, p)
        this.note(1245, 1108, .032, .39, 0, 'sine', .012, p)
        this.note(931, 988, .022, .26, .152, 'triangle', .026, p)
        break
      case 'rotors':
        this.burst(925, 2600, 0.076, 0.66, 0, 0.09, p)
        this.note(121, 361, 0.072, 0.76, 0, 'triangle', 0.13, p)
        this.note(129, 384, 0.041, 0.78, 0.02, 'triangle', 0.13, p)
        break
      case 'beep':
        for (const d of [0, 0.112]) {
          this.note(1180, 1157, 0.053, 0.147, d, 'sine', 0.009, p)
          this.note(2270, 2253, 0.026, 0.126, d, 'sine', 0.006, p)
        }
        break
      case 'rasp':
        this.clip(this.rasp, 0.084, rand(0.66, 0.84), 0, p)
        break
      case 'snarl':
        this.clip(this.rasp, 0.188, rand(1.1, 1.42), 0, p)
        this.burst(168, 626, 0.26, 0.36, 0, 0.063, p)
        break
      case 'palaceDoor':
        this.burst(92, 62, 0.22, 1.51, 0, 0.13, p)
        this.burst(495, 251, 0.088, 0.91, 0.15, 0.073, p)
        for (let j = 0; j < 12; j++)
          this.note(344 - j * 11, 201, 0.038, 0.15, j * 0.086, 'triangle', 0.016, j % 2 ? 0.23 : -0.23)
        this.note(74, 38, 0.115, 0.84, 1.13, 'sine', 0.023, p)
        break
      case 'ball':
        this.burst(408, 186, 0.158, 0.134, 0, 0.003, p)
        this.note(247, 97, 0.083, 0.118, 0.005, 'triangle', 0.004, p)
        break
      case 'skid':
        this.clip(this.pass, 0.12, 0.53, 0, p)
        this.burst(670, 447, 0.18, 0.52, 0.03, 0.028, p)
        this.burst(2710, 920, 0.102, 0.39, 0.007, 0.082, p)
        this.note(1031, 502, 0.043, 0.53, 0.033, 'triangle', 0.064, p)
        this.note(842, 423, 0.035, 0.492, 0.041, 'triangle', 0.07, p)
        break
      case 'crow':
        this.clip(this.crow, 0.21, 0.91, 0, -0.18)
        this.clip(this.crow, 0.067, 0.77, 0.19, 0.34)
        this.clip(this.heavy, 0.19, 0.96, 0.32, -0.07)
        this.burst(89, 46, 0.28, 1.38, 0.31, 0.06, p)
        break
      case 'rail':
        this.burst(158, 120, 0.16, 2.72, 0, 0.4, p)
        this.burst(760, 619, 0.058, 2.58, 0.08, 0.28, -p)
        this.note(173, 193, 0.061, 2.82, 0, 'sine', 0.23, p)
        for (const d of [0, 0.14, 0.83, 0.97, 1.66, 1.8]) {
          this.burst(240, 146, 0.099, 0.23, d, 0.014, p)
          this.burst(2283, 2107, 0.018, 0.104, d + 0.041, 0.013, p)
        }
        break
      case 'liftOff':
        this.clip(this.heavy, 0.29, 0.74, 0, p)
        this.burst(74, 1170, 0.27, 1.05, 0.014, 0.54, p)
        this.note(61, 132, 0.132, 0.99, 0.045, 'triangle', 0.28, -p)
        break
      case 'windCue':
        // Tight double knock, even when the attacker is off screen.
        for (const d of [0, 0.126]) {
          this.note(467, 157, 0.113, 0.086, d, 'triangle', 0.002, p)
          this.burst(3190, 1130, 0.161, 0.078, d, 0.003, p)
        }
        break
      case 'roar':
        this.clip(this.heavy, 0.264, rand(0.84, 1.06), 0, p)
        this.clip(this.rasp, 0.089, 0.55, 0.16, -p)
        this.burst(71, 48, 0.34, 1.13, 0.07, 0.15, p)
        break
      case 'rush':
        this.burst(2300, 74, 0.41, 0.57, 0.0, 0.061, p)
        for (const d of [0, 0.193, 0.354, 0.49]) this.note(104, 41, 0.113, 0.21, d, 'triangle', 0.007, p)
        break
      case 'thump':
        this.note(151, 38, 0.32, 0.85, 0.0, 'sine', 0.004, p)
        this.burst(1210, 183, 0.44, 0.71, 0.0, 0.017, p)
        this.burst(247, 78, 0.44, 0.99, 0.06, 0.059, p)
        break
      case 'pendant':
        this.chime(1174.66, 0.067, 0.0, -0.14)
        this.chime(1760, 0.047, 0.193, 0.17)
        this.burst(6049, 5710, 0.046, 0.053, 0.018, 0.004, p)
        break
      case 'chorus':
        for (let i = 0; i < 8; i++) {
          const pos = i % 2 ? 0.34 + i * 0.07 : -0.43 - i * 0.06
          this.clip(this.woofs[i % 2], 0.113, rand(0.73, 1.16), i * 0.091 + rand(0, 0.052), pos)
          this.clip(this.woofs[i % 2], 0.043, rand(0.56, 0.93), 0.31 + i * 0.097, -pos)
        }
        break
      case 'gong':
        for (const f of [98, 147, 196.9, 263, 361, 585, 719]) {
          this.note(f * 1.04, f, 0.063, 4.11, 0.014, 'sine', 0.044, p)
          this.note(f * 1.01, f * 0.993, 0.051, 3.6, 0.063, 'sine', 0.086, -p)
        }
        this.burst(956, 172, 0.49, 1.7, 0.06, 0.056, p)
        break
      case 'static':
        this.burst(3900, 4120, 0.15, 0.56)
        this.burst(510, 2540, 0.17, 0.26, 0.12)
        break
      case 'radio':
        this.burst(2300, 1400, 0.17, 0.38)
        this.note(997, 983, 0.042, 0.23, 0.053)
        this.burst(1440, 944, 0.057, 0.84, 0.21)
        break
      case 'rewind':
        this.note(930, 245, 0.083, 0.35, 0, 'triangle')
        this.burst(420, 2080, 0.112, 0.54)
        break
      case 'click':
      case 'double':
        for (const k of name === 'double' ? [0, 0.205] : [0]) {
          this.burst(4200, 760, 0.21, 0.146, k, 0.006, p)
          this.note(960, 832, 0.104, 0.165, k, 'triangle', 0.005, p)
        }
        break
      case 'sparrow':
        for (let i = 0; i < 3; i++) {
          const start = i * 0.191 + rand(-0.01, 0.01) + 0.03,
            hz = rand(2140, 2500)
          this.note(hz, hz * 1.315, 0.0102, 0.107, start, 'sine', 0.041, p)
          this.note(hz * 1.17, hz * 0.775, 0.006, 0.102, start + 0.076, 'sine', 0.026, p)
        }
        break
      case 'monitor':
        this.note(825, 825, 0.048, 0.128, 0, 'sine', 0.009, p)
        break
      case 'lock':
        this.note(672, 752, 0.048, 0.123, 0, 'sine')
        break
      case 'glass':
        for (let i = 0; i < 9; i++) {
          const f = rand(1200, 4620)
          this.note(f, f * 0.979, 0.042, 0.34, 0.022 * i, 'sine', 0.002, p)
        }
        this.burst(4800, 960, 0.267, 0.51)
        break
      case 'hiss':
        this.burst(550, 3780, 0.345, 2.7)
        this.note(118, 38, 0.15, 2.71, 0, 'triangle', 0.056)
        break
      case 'growl':
        this.clip(this.rasp, 0.27, rand(0.68, 0.99), 0, p)
        this.burst(163, 112, 0.33, 0.73, 0.05, 0.16, p)
        break
      case 'tugs':
        for (let d of [0, 0.257]) {
          this.burst(945, 451, 0.17, 0.17, d, 0.007)
          this.note(199, 112, 0.092, 0.133, d, 'triangle')
        }
        break
      case 'breath':
        this.burst(560, 1210, 0.24, 1.33, 0.04, 0.41)
        this.burst(1260, 620, 0.19, 1.78, 0.91, 0.37)
        break
      case 'sirens':
        for (let i = 0; i < 3; i++)
          this.note(i % 2 ? 664 : 485, i % 2 ? 465 : 684, 0.046, 0.88, i * 0.59, 'triangle', 0.21, p)
        break
      case 'door':
        this.burst(345, 181, 0.41, 1.15)
        this.note(111, 63, 0.06, 1.23, 0, 'triangle')
        this.burst(352, 76, 0.37, 0.393, 0.81)
        break
      case 'splash':
        this.clip(this.wave, 0.36, rand(0.82, 1.08), 0, p)
        this.burst(473, 158, 0.18, 0.4, 0.014, 0.038, p)
        break
      case 'paddle':
        this.clip(this.stroke, rand(0.106, 0.157), rand(0.91, 1.26), 0, p + (this.paw++ % 2 ? 0.18 : -0.18))
        break
      case 'ring':
        this.burst(580, 2640, 0.154, 0.32, 0, 0.067, p)
        this.note(327, 167, 0.129, 0.25, 0.207, 'triangle', 0.015, p)
        this.clip(this.wave, 0.384, 1.13, 0.24, p)
        break
      case 'haul':
        this.burst(531, 1730, 0.137, 0.307, 0, 0.066, p)
        this.note(177, 378, 0.076, 0.264, 0.012, 'triangle', 0.064, p)
        this.clip(this.stroke, 0.214, 0.74, 0.125, p)
        break
      case 'rescue':
        for (const [i, key] of [0, 4, 7, 12].entries()) {
          this.clip(this.string, 0.182, 2 ** (key / 12), i * 0.137, p)
        }
        this.chime(587.33, 0.069, 0.41, p)
        this.clip(this.yap, 0.1, 1.01, 0.83, p)
        break
      case 'boat':
        this.clip(this.pass, 0.26, 0.62, 0, p)
        this.clip(this.wave, 0.182, 0.61, 0.48, p)
        this.note(196, 194, 0.095, 0.87, 0.083, 'triangle', 0.11, p)
        this.note(293.66, 291, 0.051, 0.82, 0.104, 'sine', 0.094, p)
        break
      case 'call':
        // A pair of short signal blasts followed by a longer one.
        for (const [i, d] of [0, 0.222, 0.512].entries()) {
          const len = i === 2 ? 0.58 : 0.201
          this.note(934, 981, 0.084, len, d, 'sine', 0.042, p)
          this.note(1870, 1920, 0.026, len, d, 'sine', 0.038, p)
          this.burst(2310, 1560, 0.079, len, d, 0.037, p)
        }
        break
      case 'whimper': {
        const pitch = rand(0.94, 1.04)
        this.clip(this.cry, 0.16, pitch, 0, p)
        this.clip(this.cry, 0.124, pitch * 1.12, 0.54, p)
        break
      }
      case 'sniff':
        for (const d of [0, 0.148, 0.324]) {
          const a = rand(0.043, 0.066)
          this.burst(680, 3060, 0.128, 0.122, d, a, p)
          this.burst(1450, 590, 0.079, 0.079, d + a, 0.004, p)
        }
        break
      case 'crunch':
        for (const d of [0, 0.048, 0.172, 0.207, 0.348]) {
          this.burst(rand(2540, 4410), 566, 0.079, 0.049, d, 0.002, p)
          this.burst(661, 161, 0.128, 0.067, d + 0.013, 0.005, p)
        }
        break
      case 'wag':
        // Two overlapping tags, then airy panting between shakes.
        for (const [i, d] of [0, 0.079, 0.264, 0.316, 0.478].entries()) {
          const f = rand(2120, 2220) * (i % 2 ? 1.23 : 1),
            side = p + 0.16 * (i % 2 ? 1 : -1)
          this.note(f, f * 0.995, 0.031, 0.218, d, 'sine', 0.002, side)
          this.note(f * 1.84, f * 1.82, 0.012, 0.099, d, 'sine', 0.002, side)
        }
        for (const d of [0.074, 0.355]) this.burst(1570, 410, 0.144, 0.26, d, 0.034, p)
        break
      case 'grip':
        this.burst(1720, 441, 0.19, 0.139, 0, 0.008, p)
        this.note(230, 87, 0.103, 0.117, 0.034, 'triangle', 0.009, p)
        this.burst(510, 1250, 0.131, 0.21, 0.086, 0.053, p)
        break
      case 'unlatch':
        for (const [d, h] of [
          [0, 627],
          [0.067, 976],
          [0.25, 384],
        ]) {
          this.burst(1830, 320, 0.203, 0.092, d, 0.002, p)
          this.note(h, h * 0.98, 0.05, 0.23, d, 'triangle', 0.003, p)
          this.note(h * 2.69, h * 2.54, 0.026, 0.31, d, 'sine', 0.003, p)
        }
        this.clip(this.yap, 0.19, 1.06, 0.401, p)
        this.clip(this.yap, 0.15, 0.94, 0.621, p)
        break
      case 'lead':
        this.burst(380, 1710, 0.165, 0.26, 0, 0.06, p)
        this.note(146, 332, 0.074, 0.21, 0.018, 'triangle', 0.038, p)
        this.note(1630, 1180, 0.036, 0.11, 0.116, 'sine', 0.003, p)
        for (const [i, d] of [0.117, 0.168, 0.415, 0.466].entries()) {
          this.clip(this.pads[i], i % 2 ? 0.13 : 0.147, i % 2 ? 0.63 : 1.06, d, p + (i % 2 ? 0.18 : -0.18))
        }
        break
      case 'listen': {
        // Duck only ambience. Directional cues stay in focus.
        const g = this.beds.gain
        g.cancelScheduledValues(t)
        g.setTargetAtTime(0.18, t, 0.06)
        g.setTargetAtTime(1, t + 1.69, 0.42)
        this.burst(1430, 220, 0.093, 0.36, 0, 0.042, p)
        for (const d of [0.075, 0.878]) {
          this.note(104, 55, 0.137, 0.264, d, 'sine', 0.028, p)
          this.note(82, 49, 0.091, 0.213, d + 0.16, 'sine', 0.019, p)
        }
        break
      }
      case 'motor':
        this.clip(this.pass, 0.267, rand(0.96, 1.07), 0, p)
        break
      case 'yip':
        this.clip(this.yap, 0.179, rand(0.94, 1.08), 0, p)
        this.clip(this.woofs[1], 0.064, 1.34, 0.047, p)
        break
      case 'bark': {
        const b = this.woofs[Math.random() < 0.5 ? 0 : 1],
          f = rand(0.94, 1.04)
        this.clip(b, 0.225, f)
        this.clip(b, 0.063, f * 0.983, 0.129, -0.29)
        this.clip(b, 0.035, f * 0.963, 0.24, 0.32)
        this.burst(640, 385, 0.16, 0.18, 0, 0.012)
        break
      }
      case 'step': {
        let side = this.paw++ % 2 ? -0.09 : 0.09
        const indoor = ['cloud', 'ward', 'campus'].includes(this.district)
        const grass = this.district === 'field'
        this.clip(
          this.pads[Math.floor(Math.random() * 4)],
          rand(0.095, 0.15) * (this.quietFeet ? 0.52 : 1),
          rand(0.85, 1.1) * (grass ? 0.73 : indoor ? 1.16 : 1),
          0,
          side
        )
        if (grass) this.burst(2460, 1470, 0.062, 0.139, 0.02, 0.014, side)
        if (indoor) this.clip(this.pads[0], 0.031, 1.23, 0.086, -side)
        if (this.district === 'yaowarat') this.burst(2886, 750, 0.061, 0.12, 0.012, 0.004, side)
        if (this.paw % 3 === 1) this.note(rand(1560, 1640), 1420, 0.012, 0.062, 0.022, 'sine', 0.002, side)
        break
      }
      case 'dash':
        this.burst(250, 1800, 0.35, 0.48, 0, 0.044)
        this.burst(2110, 250, 0.19, 0.61, 0.079, 0.046)
        this.note(144, 46, 0.106, 0.44, 0, 'triangle', 0.03)
        break
      case 'sense':
        this.burst(275, 2830, 0.16, 1.57, 0, 0.21)
        this.note(147, 440, 0.081, 1.26, 0, 'sine', 0.098, -0.13)
        this.chime(586, 0.054, 0.18, 0.33)
        break
      case 'echo':
        this.clip(this.woofs[0], 0.19, 1.25, 0.16, -0.51)
        this.clip(this.woofs[0], 0.092, 1.17, 0.43, 0.52)
        this.chime(880, 0.04, 0.06)
        break
      case 'hit':
        this.burst(398, 82, 0.79, 0.685)
        this.note(129, 37, 0.17, 0.57, 0, 'triangle')
        this.burst(1930, 960, 0.16, 0.17, 0.07)
        break
      case 'save':
        this.chime(440, 0.108, 0, -0.1)
        this.chime(587.33, 0.096, 0.157, 0.21)
        break
      case 'pickup':
        this.chime(660, 0.078)
        this.note(879, 881, 0.045, 0.69, 0.065)
        break
      case 'horn':
        for (const f of [349, 437]) {
          this.note(f, f * 0.94, 0.088, 0.98, 0, 'triangle', 0.052)
          this.note(f * 2, f * 1.91, 0.039, 0.81, 0.012, 'sine', 0.04)
        }
        this.burst(1350, 550, 0.093, 0.78)
        break
      case 'thunder':
        this.burst(1300, 170, 0.22, 0.82)
        this.burst(185, 52, 0.75, 3.1, 0.033, 0.069, -0.22)
        this.burst(135, 80, 0.72, 3.66, 0.33, 0.26, 0.23)
        this.note(73, 32, 0.12, 2.71, 0.112, 'sine', 0.09)
        break
      case 'bell':
        this.chime(220, 0.13)
        this.note(222, 221, 0.05, 4.25, 0.03)
        this.note(551, 545, 0.041, 2.11)
        this.note(112, 108, 0.09, 4.72, 0.036)
        break
      case 'whistle':
        this.note(1130, 1175, 0.075, 0.27, 0, 'sine', 0.118, p)
        this.note(1730, 1760, 0.082, 0.55, 0.28, 'sine', 0.061, p)
        this.burst(2300, 2020, 0.05, 0.65, 0.02, 0.088, p)
        break
      case 'pulse':
        this.note(91, 52, 0.092, 0.275)
        this.note(74, 48, 0.059, 0.22, 0.142)
        break
      case 'win':
        // Resolve the two recall notes on the last card.
        ;[293.66, 440, 587.33, 880, 587.33].forEach((n, i) =>
          this.chime(n, 0.052, [0, 0.061, 0.178, 0.61, 1.63][i], i % 2 ? 0.19 : -0.19)
        )
        for (const n of [146.83, 220, 293.66, 370])
          this.note(n, n * 0.999, 0.027, 6.73, 0.014, 'triangle', 0.62)
        break
      case 'fail':
        this.note(196, 146.8, 0.11, 1.66, 0, 'triangle', 0.087)
        this.note(110, 73.4, 0.09, 2.15, 0.32, 'sine', 0.16)
        this.chime(220, 0.054, 0.23)
        break
    }
    this.dry = this.fx
  }
  update(dt, speed, danger, traffic, atTemple) {
    if (!this.ready || this.muted || this.paused || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime,
      d = unit(danger),
      cars = unit(traffic)
    if (this.canal) {
      this.canalMix(t, d)
      return
    }
    this.quietFeet = speed < 2
    if (speed > 0.3) {
      this.walk += Math.min(0.2, Math.max(0, dt)) * (1.85 + speed * 0.79)
      if (this.walk >= 1) {
        this.walk %= 1
        this.play('step')
      }
    } else this.walk = 0.86
    if (this.place === 'ward' || this.place === 'morning') return
    if (t < this.nextMix) return
    this.nextMix = t + 0.109
    const gust = 0.5 + 0.26 * Math.sin(t * 0.53) + 0.24 * Math.sin(t * 1.943)
    if (this.place === 'terminal') {
      this.hiss.gain.setTargetAtTime(0.009 + 0.009 * gust, t, 0.38)
      if (d > 0.36 && t >= this.nextHeart) {
        this.play('pulse')
        this.nextHeart = t + 1.12 - 0.62 * d
      }
      return
    }
    this.wind.frequency.setTargetAtTime(215 + 180 * gust, t, 0.34)
    this.wind.gain.setTargetAtTime((atTemple ? 0.101 : 0.142) + 0.058 * gust, t, 0.51)
    this.hiss.gain.setTargetAtTime(0.012 + 0.015 * gust, t, 0.32)
    this.engine.frequency.setTargetAtTime(53 + cars * 85, t, 0.11)
    this.engine.gain.setTargetAtTime(0.002 + cars * 0.076, t, 0.11)
    this.road.gain.setTargetAtTime(0.013 + cars * 0.238, t, 0.17)
    this.drone.gain.setTargetAtTime(0.024 + 0.048 * d, t, 0.21)
    this.fifth.gain.setTargetAtTime(0.014 + 0.018 * d, t, 0.22)
    this.fifth.frequency.setTargetAtTime(110 + 1.92 * d, t, 0.32)
    if (d > 0.36 && t >= this.nextHeart) {
      this.play('pulse')
      this.nextHeart = t + 1.12 - 0.62 * d
    }
    if (t > this.nextCall && !atTemple) {
      const p = rand(-0.78, 0.78)
      this.note(469, 729, 0.012, 3.52, 0, 'sine', 1.03, p)
      this.note(612, 418, 0.009, 3.83, 1.37, 'sine', 0.68, p)
      this.burst(526, 143, 0.129, 2.92, 0.55, 0.44, -p)
      this.nextCall = t + rand(17, 32)
    }
  }
}
