// Short stereo orchestral samples, computed once, then triggered from the
// same audio clock as the string ostinato. No per-frame sound rendering.
const tau = 2 * Math.PI
const sine = Math.sin
const tail = (t, drop) => Math.exp(-t / drop)
const fade = (t, attack) => Math.min(1, t / attack)
function resonator(hz, width, rate) {
  const r = Math.exp((-Math.PI * width) / rate)
  const a = 2 * r * Math.cos((tau * hz) / rate),
    b = r * r
  let y = 0,
    z = 0
  return (noise) => {
    const v = noise + a * y - b * z
    z = y
    y = v
    return v * (1 - r)
  }
}
function sample(ctx, length, instrument) {
  const rate = 24000,
    total = Math.ceil(rate * length)
  const buffer = ctx.createBuffer(2, total, rate)
  for (let channel = 0; channel < 2; channel++) {
    let seed = 71389 + 418 * channel
    const next = instrument(rate, channel ? 1 : -1)
    const data = buffer.getChannelData(channel)
    const reflection = channel ? 1207 : 1343
    let hipass = 0
    for (let i = 0; i < total; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const t = i / rate
      let v = next(t, seed / 2147483648 - 1)
      hipass += 0.008 * (v - hipass)
      v -= hipass
      // A short diffuse room, asymmetric enough to keep the centre clear.
      if (i >= reflection) v += 0.27 * data[i - reflection]
      if (i > 2164) v += 0.22 * data[i - 2011 + channel * 106]
      if (i > 3764) v += 0.193 * data[i - 3764 + channel * 305]
      data[i] = Math.tanh(v) * fade(t, 0.0008) * Math.min(1, (total - 1 - i) / (rate * 0.064))
    }
  }
  return buffer
}
function skin(rate, side) {
  const rim = resonator(580 + 19 * side, 167, rate)
  const head = resonator(145 + 3 * side, 74, rate)
  const chest = resonator(82, 59, rate)
  const snap = resonator(2300, 1300, rate)
  let p = 0
  return (t, n) => {
    p += (tau / rate) * (66 + 146 * tail(t, 0.012) + 37 * tail(t, 0.127))
    const weight =
      sine(p) + 0.49 * sine(1.64 * p + 0.12 * side) + 0.244 * sine(2.74 * p) + 0.18 * sine(4.16 * p)
    const impact = (0.18 * rim(n) + 0.67 * snap(n)) * tail(t, 0.029)
    const body = head(n) * 0.126 * tail(t, 0.098) + chest(n) * 0.037 * tail(t, 0.189)
    return body + impact + 0.923 * weight * tail(t, 0.137)
  }
}
function metal(rate, side) {
  const air = resonator(1900 + 400 * side, 940, rate)
  const rim = resonator(814 + side * 47, 107, rate)
  const room = resonator(405, 288, rate)
  const ping = (x, t) => sine(tau * x * t)
  return (t, n) => {
    const tick = air(n) * 0.61 + rim(n) * 0.52 + room(n) * 0.42
    const ring = ping(1543 + 2 * side, t) + 0.51 * ping(2183, t) + 0.83 * ping(741, t)
    return tick * (tail(t, 0.063) + 0.75 * tail(Math.abs(t - 0.018), 0.003)) + 0.13 * ring * tail(t, 0.151)
  }
}
// Muted low horns over D, two close pitches splitting apart as the
// transient recedes. The fourth partial survives small speakers.
function bass(rate, side) {
  let p = 0,
    q = 0,
    l = 0
  const rasp = resonator(372 + side * 19, 371, rate)
  return (t, n) => {
    p += (tau * (73.415 + 5.6 * tail(t, 0.056) + 0.29 * sine(25 * t) + side * 0.53 * t)) / rate
    q += (tau * (109.97 + 3 * tail(t, 0.075) - 0.4 * side * t)) / rate
    const w =
      sine(p) +
      0.66 * sine(q) +
      0.48 * sine(2 * p + 0.51) +
      0.36 * sine(3 * q - 0.41) +
      0.178 * sine(5 * p) +
      0.128 * sine(7 * q)
    const e = fade(t, 0.021) * tail(t, 0.52)
    const v = Math.tanh(w * 1.43 + rasp(n) * 0.096)
    l += (v - l) * (0.064 + 0.272 * e)
    return e * (l + 0.31 * sine(p * 0.5))
  }
}
// Cluster of independent viola slides under the final count. The narrow
// range above the pedal leaves the speech band free.
function rise(rate, side) {
  const p = new Float64Array(8)
  const bow = resonator(546, 396, rate)
  return (t, n) => {
    let v = 0
    const u = Math.min(1, t / 1.28)
    for (let i = 0; i < p.length; i++) {
      const f = (i % 2 ? 146.83 : 220) * (1 + 0.028 * i) * (0.74 + 0.71 * u ** (1.1 + 0.09 * i))
      p[i] += (tau / rate) * (f + 0.7 * side + 0.54 * sine(28 * t + i))
      v += sine(p[i]) + 0.31 * sine(p[i] * 2.01) + 0.16 * sine(p[i] * 4.03)
    }
    const e = u ** 1.41 * tail(Math.max(0, t - 1.28), 0.051)
    return e * (0.197 * v + bow(n) * 0.19)
  }
}
export function suspense(ctx, output) {
  const clips = {
    drum: sample(ctx, 0.85, skin),
    chain: sample(ctx, 0.62, metal),
    horns: sample(ctx, 1.87, bass),
    rise: sample(ctx, 1.65, rise),
  }
  function strike(name, time, level, rate = 1) {
    const v = ctx.createBufferSource(),
      gain = ctx.createGain()
    v.buffer = clips[name]
    v.playbackRate.value = rate
    gain.gain.value = level
    v.connect(gain).connect(output)
    v.start(time)
  }
  return (time, step, danger, bar, beat) => {
    const drive = Math.min(1, danger * 1.14)
    const level = 0.56 + 0.52 * drive
    if (beat === 0) {
      strike('horns', time, 0.132 * level, [1, 1, 0.794, 0.749][bar % 4])
      strike('drum', time, 0.329 * level, 0.857)
      if (danger > 0.68) strike('rise', time, 0.106 * level, 1.28 / (step * 7.96))
    } else if (beat === 3 || beat === 6) strike('drum', time, 0.229 * level, beat === 3 ? 1.133 : 1)
    if (beat === 2 || beat === 5 || beat === 7) {
      strike('chain', time, 0.151 * level, beat === 7 ? 0.76 : 0.941)
      if (danger > 0.43) strike('drum', time + 0.016, 0.13 * drive, 1.49)
    }
    if (danger > 0.6 && beat % 4 === 0) strike('drum', time + step * 0.68, 0.174 * drive, 1.09)
    if (danger > 0.75 && beat % 2) strike('chain', time + step * 0.55, 0.114 * drive, 1.47)
  }
}
