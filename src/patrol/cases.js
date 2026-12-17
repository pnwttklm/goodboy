// The same clock and seeded paths drive live play, the short rewind and the
// evidence replay. No recording, network or frame history is required.
import { clamp, mix, PI, random, shuffle, sin, TAU } from '../math.js'

export const missions = [
  {
    place: 'Suvarnabhumi',
    scene: 'airport',
    camera: 'C12',
    alert: 'Bomb threat',
    name: 'Left behind',
    ask: 'Who left the case?',
    clue: 'Follow the person who walks away without it.',
    solved: 'Gate cleared',
    missed: 'Terminal evacuated',
    length: 30,
  },
  {
    place: 'Siam Paragon',
    scene: 'siam',
    camera: 'S02',
    alert: 'Kidnap alert',
    name: 'The little star',
    ask: 'Who led Min away?',
    clue: 'Watch the star balloon. Someone steps in.',
    solved: 'Min is safe',
    missed: 'The suspect escaped',
    length: 30,
  },
  {
    place: 'Yaowarat',
    scene: 'yaowarat',
    camera: 'Y08',
    alert: 'Street theft',
    name: 'Five seconds',
    ask: 'Who stole it?',
    clue: 'Remember the hat, glasses, strap and shoes.',
    solved: 'Back with Krit',
    missed: 'The thief slipped away',
    length: 30,
  },
]
export const pitchSeeds = [34117, 17393, 5161]
export const bags = [
  { word: 'red', color: 0xff2920, light: '#ff6954' },
  { word: 'yellow', color: 0xffbe07, light: '#ffda52' },
  { word: 'blue', color: 0x1486ff, light: '#62caff' },
]
export const goods = ['camera', 'satchel', 'phone']
const palette = [
  0xc53830, 0x1b8194, 0xf7ac31, 0x795793, 0x315dc0, 0xce5071, 0x387954, 0xffe7bb, 0x203047, 0x283641,
  0xe7e9e4, 0x906346, 0x713c50, 0x35859e, 0x639685, 0xb7c2c2, 0xa17855, 0xf4a884, 0x455775, 0x465139,
]
const luggage = [0x314967, 0x4d514e, 0x234641, 0x565966, 0x612d4b, 0x966447, 0x6b877a, 0x383640]
const wardrobe = (r) => ({
  shirt: r.pick(palette),
  coat: r.int(7),
  hat: r.int(11),
  hair: r.int(4),
  skin: r.int(5),
  mark: r.pick([0, 1, 1, 2, 3, 3, 3, 3]),
  size: r(0.9, 1.065),
  glasses: r.chance(0.26),
  phase: r(0, TAU),
  bagColor: r.pick(luggage),
  shoes: r.chance(0.45),
  pack: r.chance(0.24),
})
export const lookName = (p) =>
  [
    p.hat ? 'beanie' : 'cap',
    p.glasses ? 'dark glasses' : 'no glasses',
    p.strap ? 'crossbody strap' : 'zip jacket',
    p.shoes ? 'white shoes' : 'black shoes',
  ].join(' · ')

// Each distractor differs in exactly one visible detail. The sole answer
// never depends on a face, gender, age or skin colour.
function suspects(r, count) {
  const base = {
    ...wardrobe(r),
    hat: r.int(2),
    glasses: r.chance(0.5),
    strap: r.chance(0.5),
    shoes: r.chance(0.5),
    jacket: r.pick([0x33475f, 0x563951, 0x285254, 0x343941]),
    size: 1,
  }
  const keys = ['hat', 'glasses', 'strap', 'shoes']
  const list = [base, ...keys.map((key) => ({ ...base, [key]: +!base[key] }))]
  if (count === 6) list.push({ ...base, shoes: !base.shoes, strap: !base.strap })
  const crowd = shuffle(list, r)
  return { crowd, answer: crowd.indexOf(base) }
}

function position(path, t) {
  let k = 1
  while (k < path.length - 1 && t > path[k][0]) k++
  const [a, x, z] = path[k - 1],
    [b, u, v] = path[k]
  let f = clamp((t - a) / (b - a))
  // Round the corners without drifting when a person pauses to set a bag down.
  const e = Math.min(0.17, 0.3 / (b - a))
  f =
    f < e
      ? (f * f) / (2 * e * (1 - e))
      : f > 1 - e
        ? 1 - (1 - f) ** 2 / (2 * e * (1 - e))
        : (f - e * 0.5) / (1 - e)
  return { x: mix(x, u, f), z: mix(z, v, f) }
}
function exitPath(t, dir, r) {
  const span = r(4.4, 6.1)
  return [
    [t + span, dir * r(3.8, 5.7), r(-2.6, 3.4)],
    [t + span + 5, -dir * 0.7, r(-4, -2.5)],
    [t + span + 11, -dir * r(3.8, 5.9), r(0.5, 3)],
    [t + span + 15, -dir * 4.65, -3.12],
    [t + span + 19, 0, -5.65],
    [t + span + 26, 0, -7.05],
  ]
}
function airportCast(c, r) {
  const dir = r.chance(0.5) ? 1 : -1
  c.event = r(3.6, 5.2)
  c.bag = bags[c.variant]
  c.ask = 'Who left the ' + c.bag.word + ' case?'
  const z = r(-2.7, 1.7),
    x = r(-2.3, 0.95) * dir,
    t = c.event
  const carrier = {
    ...wardrobe(r),
    shirt: r.pick(palette.slice(0, 10)),
    size: 1,
    pack: false,
    bag: true,
    bagColor: c.bag.color,
    drop: true,
    track: [
      [0, x - dir * 4.6, z - 0.9],
      [t - 0.32, x, z],
      [t + 0.25, x, z],
      [t + 2.45, x + dir * 3, z + 1.54],
      ...exitPath(t + 2.45, dir, r),
    ],
  }
  // When the hand releases, the case keeps its last position on the floor.
  carrier.side = -dir
  const angle = Math.atan2(dir * 4.6, 0.9)
  c.spot = { x: x - dir * 0.49 * Math.cos(angle), z: z + dir * 0.49 * sin(angle) }
  c.focus = { x, z }
  c.crowd.push(carrier)
  const depth = shuffle(
    [-5, -3.3, -1.5, 0.72, 2.5, 4.6].filter((a) => Math.abs(z - a) > 1.45),
    r
  )
  for (let i = 0; i < Math.min(depth.length, 3 + c.level); i++) {
    const d = i % 2 ? dir : -dir,
      end = r(-2, 2),
      v = depth[i]
    const begin = r(3.2, 6.8)
    const track = [
      [0, -6.5 * d, v - 0.45],
      [begin, end, v],
      [begin + 0.9, end, v],
      [begin + 5.3, d * 6.6, v + 0.33],
      [begin + 10, d * 4, v - 1.15],
      [begin + 17, -d * 5.7, v + 0.17],
      [begin + 24, d * 0.4, v - 0.35],
      [begin + 30, d * 6.4, v],
    ]
    c.crowd.push({ ...wardrobe(r), track, bag: true, pack: false, bagColor: c.bag.color, side: -d })
  }
  c.ready = t + 0.69
}
function squareCast(c, r) {
  const d = r.chance(0.5) ? 1 : -1,
    z = r(-1.9, 0.7),
    x = -d * r(1.8, 3.6)
  const meet = r(2.4, 3.55),
    stop = meet + r(3.4, 4.2),
    u = x + 5.14 * d
  c.event = meet
  c.stop = stop
  c.dir = d
  c.focus = { x, z }
  c.spot = { x: u, z: z + 0.76 }
  c.ready = stop + 0.66
  const lead = {
    ...wardrobe(r),
    shirt: r.pick([0xc14536, 0x365075, 0x883762, 0x70508d]),
    role: 'lead',
    size: 1.02,
    hat: r.pick([0, 1, 2, 5]),
    track: [
      [0, x + d * 1.8, z - 3.1],
      [meet - 0.12, x, z],
      [meet + 0.21, x, z],
      [stop - 0.12, u, z + 0.76],
      [stop + 0.2, u, z + 0.76],
      [stop + 2.72, u + d * 1.68, z - 2.83],
      ...exitPath(stop + 2.72, d, r),
    ],
  }
  const helper = {
    ...wardrobe(r),
    shirt: r.pick([0xf0a331, 0x2b8975, 0xeaece2]),
    role: 'helper',
    size: 0.98,
    hat: r.pick([2, 4, 5, 7]),
    track: [
      [0, u + d * 1.6, z - 4],
      [meet + 1.4, u + d * 2.35, z - 2.4],
      [stop, u + 0.87 * d, z + 1.28],
      [stop + 0.58, u + 0.87 * d, z + 1.28],
      [stop + 1.68, u + 0.18 * d, z + 1.29],
      [stop + 3.1, u + 0.18 * d, z + 1.29],
      [stop + 6.55, 0.57 * d, 3.83],
      [45, 0.57 * d, 3.83],
    ],
  }
  c.child = {
    ...wardrobe(r),
    shirt: 0xff5075,
    size: 0.64,
    hair: 2,
    glasses: false,
    hat: 6,
    mark: 0,
    role: 'child',
    pack: true,
    track: [
      [0, x - d * 2.38, z + 1.53],
      [meet - 0.12, x - 0.69 * d, z + 0.55],
      [meet + 0.21, x - 0.69 * d, z + 0.55],
      [stop - 0.12, u - 0.69 * d, z + 1.31],
      [stop + 1.6, u - 0.69 * d, z + 1.31],
      [stop + 3.1, u - 0.69 * d, z + 1.48],
      [stop + 6.55, -0.3 * d, 4.04],
      [45, -0.3 * d, 4.04],
    ],
  }
  c.crowd.push(lead, helper)
  for (const j of [-1, 1]) {
    const v = z + j * 2.24
    c.crowd.push({
      ...wardrobe(r),
      track: [
        [0, -j * 6, v],
        [meet + 1, x - j * 1.6, v],
        [stop + 1, u + j * 1.4, v],
        [stop + 4, u - j * 1.8, v - 0.5],
        ...exitPath(stop + 4, -j, r),
      ],
    })
  }
}

// Deterministic crowd simulation at 10 Hz, interpolated by the renderer.
// Moving flows keep their own lanes, part around the key action and rejoin.
const rate = 10
function traffic(c, r) {
  const airport = c.kind === 0,
    protectedCount = c.crowd.length
  const fixed = airport ? 1 : 2
  const lines = airport ? 11 : 9,
    width = airport ? 9.04 : 10.72
  const n = airport ? 8 : 7
  for (let row = 0; row < lines; row++) {
    const right = row % 2 ? 1 : -1,
      z = (row - (lines - 1) / 2) * (airport ? 1.31 : 1.48)
    for (let j = 0; j < n + c.level; j++) {
      const x = (((j + r(0.08, 0.78)) / (n + c.level)) * 2 - 1) * width
      const length = 4 * width,
        k = r(0.78, 1.53)
      const motion = right === 1 ? x + width : 3 * width - x
      const wobble = r(0, TAU)
      c.crowd.push({
        ...wardrobe(r),
        bag: airport && r.chance(0.39),
        side: r.pick([-1, 1]),
        flow: (t) => ({
          x: width - Math.abs(((motion + k * t) % length) - 2 * width),
          z: z + 0.47 * sin(wobble + t * 0.48) + 0.22 * sin(wobble + t * 0.86),
        }),
      })
    }
  }
  const actors = c.crowd
  // Mix the list before allocating IDs so keyboard selection, rendering order
  // and numbering cannot leak an answer.
  const lead = actors[0],
    help = actors[1]
  c.candidates = shuffle(actors.slice(0, protectedCount), r)
  c.crowd = shuffle(actors, r)
  c.answer = c.crowd.indexOf(lead)
  if (!airport) c.helper = c.crowd.indexOf(help)
  const count = actors.length,
    end = Math.ceil((c.limit + 2) * rate) + 1
  const points = actors.map((p, i) => ({ p, x: 0, z: 0, i }))
  const pushers = [
    { x: 0, z: 5.54 },
    { x: 1.12, z: 5.84 },
  ]
  for (const p of actors) p.tape = new Float32Array(end * 2)
  for (let j = 0; j < end; j++) {
    const t = j / rate
    for (const v of points) {
      // Rush the passing lanes as the gate closes, never the scripted
      // evidence. The same seed and timestamp still give the same crowd.
      const rush = Math.max(0, t - c.limit + 10)
      const q = v.p.track ? position(v.p.track, t) : v.p.flow(t + 0.054 * rush * rush)
      const steer = j && v.i >= fixed
      v.x = steer ? mix(v.x, q.x, v.p.track ? 0.34 : 0.22) : q.x
      v.z = steer ? mix(v.z, q.z, v.p.track ? 0.34 : 0.14) : q.z
    }
    const obstacles = [...pushers]
    if (c.child) obstacles.push(position(c.child.track, t))
    if (airport && t >= c.event - 0.5) obstacles.push(c.spot)
    for (let i = 0; i < protectedCount; i++) obstacles.push(points[i])
    // Move passers-by away from the people the audience needs to watch.
    for (let k = 0; k < 2; k++) {
      for (let i = fixed; i < count; i++) {
        const a = points[i]
        for (const b of obstacles) {
          if (b.i >= i) continue
          const dx = a.x - b.x,
            dz = a.z - b.z
          if (Math.abs(dx) > 1.45 || Math.abs(dz) > 1.92) continue
          const radius = (b.p?.bag || a.p.bag ? 1.25 : 1.02) + (dz > 0 ? 0.36 : 0)
          const mag = Math.hypot(dx, dz)
          if (mag >= radius) continue
          const f = (radius - mag) / Math.max(0.001, mag)
          a.x += dx * f
          a.z += dz * f
        }
        for (let l = protectedCount; l < i; l++) {
          const b = points[l],
            dx = a.x - b.x
          if (Math.abs(dx) > 0.99) continue
          const dz = a.z - b.z
          if (Math.abs(dz) > 0.99) continue
          const radius = a.p.bag || b.p.bag ? 0.96 : 0.71
          const mag = Math.hypot(dx, dz)
          if (mag >= radius) continue
          const f = (0.5 * (radius - mag)) / Math.max(0.001, mag)
          a.x += dx * f
          a.z += dz * f
          b.x -= dx * f
          b.z -= dz * f
        }
        a.x = clamp(a.x, -width - 0.37, width + 0.37)
      }
    }
    for (const { p, x, z } of points) {
      p.tape[j * 2] = x
      p.tape[j * 2 + 1] = z
    }
  }
  // Time-symmetric easing removes the sudden sidesteps of a discrete crowd
  // solver. Only bystanders and decoys yield. The evidence uses the original
  // uninterrupted paths at the exact same timestamps in all three views.
  const weights = [1, 3, 6, 10, 14, 16, 17, 16, 14, 10, 6, 3, 1]
  const sum = weights.reduce((a, b) => a + b)
  const raw = new Float32Array(end * 2)
  const paths = actors.slice(0, fixed).map((p) => p.tape)
  if (c.child) {
    const track = new Float32Array(end * 2)
    for (let i = 0; i < end; i++) {
      const point = position(c.child.track, i / rate)
      track[i * 2] = point.x
      track[i * 2 + 1] = point.z
    }
    paths.push(track)
  }
  for (const [i, p] of actors.entries()) {
    delete p.flow
    if (i < fixed) continue
    raw.set(p.tape)
    for (let j = 0; j < end; j++) {
      let x = 0,
        z = 0
      for (let l = 0; l < weights.length; l++) {
        const index = 2 * clamp(j + l - 6, 0, end - 1)
        x += raw[index] * weights[l]
        z += raw[index + 1] * weights[l]
      }
      p.tape[2 * j] = x / sum
      p.tape[2 * j + 1] = z / sum
    }
    // A shortcut through a corner could cut across Min or a carrier. Give
    // the detour a short lead-in and follow-through, rather than a snap.
    for (let j = 0; j < end; j++)
      for (const q of paths) {
        const dx = p.tape[2 * j] - q[2 * j],
          dz = p.tape[2 * j + 1] - q[2 * j + 1]
        if (Math.abs(dx) > 1.1 || Math.abs(dz) > 1.2) continue
        const radius = (p.bag ? 0.91 : 0.79) + (dz > 0 ? 0.16 : 0)
        const d = Math.hypot(dx, dz)
        if (d >= radius) continue
        const f = (radius - d) / Math.max(0.0001, d)
        for (let m = -5; m <= 5; m++) {
          const time = j + m
          if (time < 0 || time >= end) continue
          const factor = f * (1 - (m * m) / 36) ** 2
          p.tape[time * 2] += dx * factor
          p.tape[time * 2 + 1] += dz * factor
        }
      }
  }
}
export function at(p, time) {
  if (!p.tape) return p.track ? position(p.track, time) : p
  const index = clamp(time * rate, 0, p.tape.length / 2 - 1.001)
  const j = Math.floor(index),
    u = index - j,
    i = 2 * j,
    a = p.tape
  return { x: mix(a[i], a[i + 2], u), z: mix(a[i + 1], a[i + 3], u) }
}
export function updatePose(p, t) {
  const a = at(p, t - 0.14),
    b = at(p, t + 0.14),
    q = at(p, t)
  const vx = b.x - a.x,
    vz = b.z - a.z,
    speed = Math.hypot(vx, vz) / 0.28
  const d = at(p, Math.max(0, t - 1.3))
  let angle = Math.atan2(vx, vz)
  if (speed < 0.12)
    angle = Math.hypot(q.x - d.x, q.z - d.z) > 0.04 ? Math.atan2(q.x - d.x, q.z - d.z) : p.rest
  p.x = q.x
  p.z = q.z
  p.speed = Math.min(2.8, speed)
  p.a = angle || 0
  return p
}

export function makeCase(kind, seed, level = 0, variant = 0) {
  const r = random(seed)
  const c = { ...missions[kind], kind, seed, level, variant, crowd: [], candidates: [], helper: -1 }
  c.limit = c.length - 4 * level
  if (kind === 2) {
    Object.assign(c, suspects(r, 5 + (level > 0 ? 1 : 0)))
    c.item = goods[variant]
    c.ask = 'Who took Krit’s ' + c.item + '?'
    c.ready = 0
    c.event = 0
    const target = c.crowd[c.answer]
    c.candidates = c.crowd.filter((p) => p.strap === target.strap)
  } else {
    if (kind === 0) airportCast(c, r)
    else squareCast(c, r)
    traffic(c, r)
  }
  c.crowd.forEach((p, i) => {
    p.id = i
    p.rest = p.role === 'helper' ? PI : 0
  })
  c.short = c.candidates.map((p) => p.id)
  return c
}

export function deck(seed, last = -1) {
  const group = shuffle([0, 1, 2], random(seed))
  if (group[0] === last) group.reverse()
  return group
}

export class Watch {
  constructor(file, emit = () => {}, relaxed = false) {
    this.file = file
    this.emit = emit
    this.relaxed = relaxed
    this.phase = 'brief'
    this.age = 0
    this.t = 0
    this.time = 0
    this.remaining = file.limit
    this.selected = -1
    this.first = -1
    this.scent = false
    this.usedScent = false
    this.usedReview = false
    this.review = 0
    this.flash = 0
    this.hint = ''
    this.success = false
    this.points = 0
    this.emit('dispatch')
  }
  get waiting() {
    return this.t + 1e-6 < this.file.ready
  }
  get thief() {
    return this.file.kind === 2
  }
  get square() {
    return this.file.kind === 1
  }
  get two() {
    return this.square && this.first >= 0
  }
  get active() {
    return this.phase === 'live' && !this.review
  }
  get pressure() {
    if (this.relaxed) return 0.17
    if (this.phase === 'witness') return 0.63 + this.age * 0.065
    if (this.phase !== 'live') return this.phase === 'brief' ? 0.38 : 0
    const progress = 1 - this.remaining / this.file.limit
    return clamp(0.4 + 0.47 * progress + (this.remaining <= 10 ? 0.16 : 0) + (this.review ? 0.05 : 0))
  }
  get closing() {
    if (this.relaxed || this.review) return 0
    if (this.phase === 'sent') return this.success ? 0 : 1
    return this.active ? clamp((10 - this.remaining) / 10) : 0
  }
  get escape() {
    if (this.phase !== 'sent' || this.success) return 0
    return Math.max(0, this.age - (this.expired ? 0.07 : 1.41))
  }
  get changed() {
    return this.phase === 'sent' || this.phase === 'proof' || this.phase === 'end'
  }
  get duration() {
    return this.square ? 6.9 : this.thief ? 4.7 : 4.9
  }
  get reviewLength() {
    return this.square ? 6 : this.thief ? 5 : 3.6
  }
  get footage() {
    if (this.phase === 'proof') {
      if (this.thief) return Math.min(4.98, 1.5 + this.age * 0.85)
      return Math.max(
        0,
        this.file.event - (this.square ? 0.84 : 1.22) + this.age * (this.square ? 0.89 : 0.58)
      )
    }
    if (this.review) {
      if (this.thief) return 5 - this.review
      // A rewind initiated as soon as tagging opens may have less than
      // a full clip to show. Slow it down instead of showing the future.
      const start = Math.max(0, this.file.event - (this.square ? 0.84 : 1.22))
      return mix(start, Math.min(start + this.reviewLength, this.t), 1 - this.review / this.reviewLength)
    }
    if (this.phase === 'witness') return this.age
    return this.t
  }
  go(phase) {
    this.phase = phase
    this.age = 0
  }
  tip(message, duration = 1.72) {
    this.hint = message
    this.flash = duration
  }
  lock(id) {
    if (!this.active || (id >= 0 && !this.file.crowd[id])) return
    if (id === this.first && id >= 0) {
      this.first = -1
      this.selected = -1
      this.tip('First tag cleared')
      return
    }
    this.selected = id
    this.flash = 0
    if (id >= 0) this.emit('lock')
  }
  clear() {
    if (!this.active) return
    if (this.selected >= 0) this.selected = -1
    else this.first = -1
  }
  toggle() {
    if (!this.active) return
    this.scent = !this.scent
    this.usedScent = true
    this.emit(this.scent ? 'sniff' : 'lock')
    this.tip(
      !this.scent
        ? 'Back to normal'
        : this.thief
          ? 'Matching jacket or strap'
          : this.square
            ? 'Scents near Min'
            : 'Follow the suitcase trails'
    )
  }
  rewind() {
    if (this.review > 0) {
      this.review = 0
      this.emit('lock')
      return
    }
    if (!this.active || this.usedReview) return
    if (this.waiting) {
      this.tip('Watch for the move first')
      return
    }
    this.usedReview = true
    this.review = this.reviewLength
    this.emit('rewind')
    this.flash = 0
  }
  bark() {
    if (!this.active) return
    if (this.selected < 0) {
      this.tip(this.two ? 'Pick the helper first' : 'Select a person first')
      return
    }
    if (this.waiting) {
      this.tip(this.square ? 'Wait for the helper' : 'Keep watching the cases')
      return
    }
    if (this.square && !this.two) {
      this.first = this.selected
      this.selected = -1
      this.emit('tag')
      this.tip('Now select the helper')
      return
    }
    this.decide(false)
  }
  decide(expired) {
    const c = this.file
    this.expired = expired
    this.pick = this.two ? this.first : this.selected
    this.success =
      !expired && this.pick === c.answer && (!this.square || (this.two && this.selected === c.helper))
    this.points = this.success
      ? 100 + Math.ceil(this.remaining) * 4 + (!this.usedScent ? 40 : 0) + (!this.usedReview ? 25 : 0)
      : 0
    this.review = 0
    this.scent = false
    this.flash = 0
    this.go('sent')
    this.emit(expired ? 'lostSignal' : 'bark')
  }
  next() {
    if (this.phase === 'brief') {
      this.go(this.thief ? 'witness' : 'live')
      this.emit('feed')
    } else if (this.phase === 'witness') {
      this.go('live')
      this.emit('shutter')
    } else if (this.phase === 'sent') {
      this.go('proof')
      this.emit('rewind')
    } else if (this.phase === 'proof') {
      this.go('end')
      this.emit(this.success ? 'whistle' : 'fail')
    }
  }
  tick(dt) {
    if (this.phase === 'end') return
    const prev = this.age
    this.age += dt
    this.time += dt
    this.flash = Math.max(0, this.flash - dt)
    if (this.phase === 'brief') {
      if (this.age >= 3.45 - 1e-6) this.next()
    } else if (this.phase === 'witness') {
      if (prev < 1.3 && this.age >= 1.3) this.emit('clack')
      if (Math.floor(prev) !== Math.floor(this.age)) this.emit('patrolTick')
      if (this.age >= 5 - 1e-6) this.next()
    } else if (this.phase === 'live') {
      const before = this.remaining
      if (!this.relaxed) this.remaining = Math.max(0, before - dt)
      if (this.remaining < 1e-6) {
        this.remaining = 0
        this.decide(true)
        return
      }
      for (const mark of [11, 6, 2])
        if (before > mark + 1e-6 && this.remaining <= mark + 1e-6) this.emit('sirenUp')
      if (before > 5.000001 && this.remaining <= 5.000001) this.emit('countIn')
      if (Math.ceil(before - 1e-6) !== Math.ceil(this.remaining - 1e-6)) {
        this.emit(this.remaining <= 10 + 1e-6 ? 'urgent' : 'patrolTick')
        if (before > 10.000001 && this.remaining <= 10.000001) this.emit('deadline')
      }
      if (this.remaining <= 5.000001 && Math.ceil(2 * before - 1e-6) !== Math.ceil(2 * this.remaining - 1e-6))
        this.emit('lastBeat')
      if (this.review > 0) {
        this.review = this.review - dt < 1e-6 ? 0 : this.review - dt
        if (!this.review) this.emit('feed')
      } else {
        const prevTime = this.t
        this.t += dt
        if (this.t >= this.file.limit + 1 && !this.thief) this.t = this.file.limit + 1
        const cross = (t) => prevTime < t && this.t >= t
        if (!this.thief && cross(this.file.event))
          this.emit(this.square ? 'call' : 'clack', this.file.focus.x / 7)
        if (this.square && cross(this.file.stop)) this.emit('tag', this.file.spot.x / 7)
        if (!this.thief && cross(this.file.ready)) this.emit('lock')
      }
    } else if (this.phase === 'sent') {
      if (this.expired && prev < 0.66 && this.age >= 0.66) this.emit(this.thief ? 'tyres' : 'evacuate')
      if (!this.expired && prev < 0.43 && this.age >= 0.43) this.emit('dash')
      if (prev < 1.63 && this.age >= 1.63 && !this.expired) this.emit(this.success ? 'clear' : 'lostSignal')
      if (this.age >= 2.84) this.next()
    } else if (this.phase === 'proof' && this.age >= this.duration) this.next()
  }
}
