// Day Zero. World units are metres. North is -Z.
export const sin = Math.sin,
  cos = Math.cos,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  len = Math.hypot
export const dist = (a, b) => len(a.x - b.x, a.z - b.z)
export const point = (x, z) => ({ x, z })
export const angle = (a, b) => Math.atan2(sin(b - a), cos(b - a))
export const blocks = [],
  solid = [],
  props = [],
  columns = [],
  zones = []
for (let [r, z] of [42, 10, -22, -54].entries())
  for (let [i, x] of [-54, -18, 18, 54].entries()) {
    let kind = [
      ['apartments', 'shops', 'shops', 'shops'],
      ['shops', 'station', 'apartments', 'market'],
      ['shops', 'market', 'clinic', 'apartments'],
      ['apartments', 'shops', 'temple', 'shops'],
    ][r][i]
    let b = { x, z, kind, w: 24, d: 20 }
    blocks.push(b)
    solid.push(b)
  }
for (let z of [56, 39, 18, 3, -15, -31, -48, -63]) {
  columns.push({ x: -5, z })
  solid.push({ x: -5, z, w: 1.12, d: 1.55 })
}
export function height(x, z) {
  return blocks.some((b) => Math.abs(b.x - x) < 13.6 && Math.abs(b.z - z) < 11.6) ? 0.08 : 0
}
export const pickup = [
    { x: -29, z: -10, name: 'Market' },
    { x: 29, z: -10, name: 'Clinic' },
  ],
  gate = { x: 4.1, z: -54, name: 'Pier path' }
const sizes = {
  sedan: [2, 4.6],
  taxi: [2, 4.6],
  bus: [2.85, 10.6],
  scooter: [0.74, 1.85],
  pickup: [2, 5.2],
  tuktuk: [1.45, 2.98],
}
function park(kind, x, z, a = 0, color = 0x6c726d, damaged = true) {
  let [w, d] = sizes[kind]
  let b = {
    kind,
    x,
    z,
    a,
    w: Math.abs(cos(a)) * w + Math.abs(sin(a)) * d,
    d: Math.abs(sin(a)) * w + Math.abs(cos(a)) * d,
    color,
    damaged,
  }
  solid.push(b)
  props.push(b)
}
park('taxi', -3.3, 43, 0.27)
park('tuktuk', 3.6, 37, -0.37)
park('scooter', 4.55, 47, 0.3, 0x88342b)
park('sedan', -3.3, 32.2, -0.15, 0x283033)
park('pickup', 3.38, 16.5, 0.22, 0xa6a598)
park('bus', -3.05, 9, 0.075)
park('scooter', 4.75, 4, 1.1, 0xdbc294)
park('tuktuk', -12, -2.6, 1.34)
park('taxi', 16, -2.7, 1.78)
park('bus', 0.9, -23, 0.61)
park('tuktuk', -33, -17, 0.46)
park('sedan', -39.1, -1, 2.91, 0x725241)
park('scooter', 32.6, -11, 2.1)
park('taxi', 39.2, -18, 0.06)
park('pickup', -18, -35, 1.5, 0x5d605c)
park('scooter', -10, -41.8, 0.9)
park('tuktuk', 10, -41.5, 1.47)
park('sedan', -3, -47, -0.11)
park('pickup', 31, -34.8, -1.7, 0xa3a498)
for (let i of [-1, 1]) {
  park('pickup', i * 38.86, 45, -0.26)
  park('bus', i * 55, 55.51, 1.54)
  park('scooter', i * 34, 9, 0.81)
  park('sedan', i * 55, -3.15, 1.14)
  park('taxi', i * 38, -53, 2.89)
  park('scooter', i * 68, -16, 0.47)
  park('taxi', i * 15, 55.5, 1.44)
  park('bus', i * 53, -40.33, 1.57)
}
export const crash = { x: -35.7, z: 26 },
  holdUp = { x: 21.8, z: -6.6 },
  stranger = { x: -21, z: -6.5 }
const bounds = { x: 70, z1: -72, z2: 61 }
export function blocked(x, z, r = 0.36) {
  if (Math.abs(x) > bounds.x || z < bounds.z1 || z > bounds.z2) return true
  for (let b of solid) if (Math.abs(x - b.x) < b.w * 0.5 + r && Math.abs(z - b.z) < b.d * 0.5 + r) return true
  return false
}
export function clear(a, b, r = 0.34) {
  let n = Math.ceil(dist(a, b) * 2.6)
  for (let i = 1; i < n; i++)
    if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false
  return true
}
function slide(p, dx, dz, r = 0.33) {
  if (!blocked(p.x + dx, p.z, r)) p.x += dx
  if (!blocked(p.x, p.z + dz, r)) p.z += dz
}
export function route(from, to) {
  if (clear(from, to, 0.45)) return [to]
  let start = point(Math.round(from.x), Math.round(from.z))
  if (blocked(start.x, start.z, 0.36)) {
    let b = 999
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        let q = point(Math.round(from.x) + i, Math.round(from.z) + j)
        if (!blocked(q.x, q.z, 0.36) && dist(q, from) < b && clear(from, q, 0.28)) {
          b = dist(q, from)
          start = q
        }
      }
  }
  let key = (x, z) => x + 80 + (z + 80) * 161,
    prev = new Int32Array(161 * 161),
    queue = [start],
    end
  prev[key(start.x, start.z)] = -1
  for (let h = 0; h < queue.length; h++) {
    let cur = queue[h]
    if (dist(cur, to) < 1.1) {
      end = cur
      break
    }
    for (let i = 0; i < 4; i++) {
      let x = cur.x + [1, 0, -1, 0][i],
        z = cur.z + [0, -1, 0, 1][i],
        k = key(x, z)
      if (!prev[k] && !blocked(x, z, 0.49)) {
        prev[k] = h + 1
        queue.push({ x, z })
      }
    }
  }
  if (!end) return [to]
  let path = [to]
  while (end) {
    path.unshift(end)
    end = queue[prev[key(end.x, end.z)] - 1]
  }
  let out = [],
    p = from
  for (let i = 0; i < path.length; ) {
    let j = path.length - 1
    while (j > i && !clear(p, path[j], 0.42)) j--
    p = path[j]
    out.push(p)
    i = j + 1
  }
  return out
}
// At the south end of the street, Mali is trapped beside the abandoned taxi.
export const crate = { x: 0.85, z: 40.6 }
const latch = { x: crate.x + 0.38, z: crate.z + 1.34, name: 'Puppy' }
solid.push({ ...crate, w: 1.28, d: 1.08 })

export function canGrip(s) {
  const p = s.player
  return !s.rescued && !s.gripping && p.z > crate.z + 0.2 && dist(p, latch) < 2.45 && clear(p, latch, 0.26)
}
function seeking(s) {
  return !s.rescued && s.cell < 0 && !s.traffic && s.player.z > crate.z - 2 && dist(s.player, crate) < 13
}
export function pawAction(s) {
  if (s.scared) return 'Nuzzle'
  if (s.gripping) return 'Pull'
  if (canGrip(s)) return 'Bite'
  if (s.wait || dist(s.player, s.krit) > 3.3) return 'Call'
  return 'Wag'
}
function paw(s) {
  const { player: p, krit: h, emit } = s
  if (s.scared) {
    use(s, 'wait')
    s.wag = 1.4
    s.care = true
    s.linked = true
    s.sense = 0
    emit('wag')
    return
  }
  if (s.gripping) {
    s.tug = true
    return
  }
  if (canGrip(s)) {
    s.gripping = true
    s.biteTime = 0
    s.tug = false
    s.pull = 0
    s.boost = s.run = s.wag = 0
    s.from = { ...p }
    emit('grip')
    emit('say', 'Krit|That’s the strap. Pull it back, Mochi!')
    return
  }
  if (s.wait) {
    use(s, 'wait')
    return
  }
  if (dist(p, h) > 3.3) {
    emit('whistle')
    emit('say', 'Krit|Slow down a little. I’m coming.')
    return
  }
  if (s.wag > 0 || s.rest > 0 || s.run > 0) return
  s.wag = 1.85
  s.care = false
  s.boost = s.sense = 0
  emit('wag')
}
function pet(s) {
  s.wagCount++
  s.rest = 10
  s.care = true
  s.linked = true
  let hurt = s.hp < 3
  if (hurt) s.hp++
  s.emit('save')
  const words = [
    'There’s that happy tail. We’ll run together.',
    'I feel your tail against my knee. I’m ready.',
    'You always know when I need that.',
  ]
  s.emit(
    'say',
    hurt ? 'Krit|I’m feeling better. Let’s run together.' : 'Krit|' + words[(s.wagCount - 1) % words.length]
  )
}
function pullStrap(s, real, x, z) {
  const { player: p, emit } = s
  s.biteTime += real
  let t = clamp(s.biteTime / 0.28, 0, 1),
    v = t * t * (3 - 2 * t)
  if (t >= 1) {
    // A second tap or a backwards step from the latch winds the strap out.
    let strength = s.tug ? 1 : clamp(z + Math.abs(x) * 0.25, 0, 1)
    s.pull = Math.min(1, s.pull + strength * real * 1.35)
  }
  p.x = s.from.x + (latch.x - s.from.x) * v
  p.z = s.from.z + (latch.z - s.from.z) * v + s.pull * 1.12
  p.a = s.from.a + angle(s.from.a, Math.PI) * v
  p.speed = t < 1 ? 2 : s.tug || z > 0.1 ? 1.3 : 0
  s.krit.speed = 0
  if (s.pull >= 1) {
    s.rescued = true
    s.gripping = false
    s.release = 2.8
    s.puppyExit = 0
    s.trace = []
    s.run = s.boost = 0
    s.wag = 1.3
    s.care = true
    if (!s.traffic && s.cell < 0)
      s.lastCheck = {
        x: latch.x - 1.77,
        z: p.z,
        cell: -1,
        aid: s.aid,
        robbery: s.robbery,
        traffic: false,
        clock: s.clock,
        calm: false,
        hits: s.hits,
        rescued: true,
        linked: s.linked,
        wagCount: s.wagCount,
      }
    emit('unlatch')
    emit('say', 'Krit|A puppy! Let’s call her Mali. She can come with us.', 4)
  }
}
function followPuppy(s, real) {
  if (!s.rescued) return
  let u = s.puppy,
    h = s.krit
  // The door opens first. Mali trots through it, then keeps to Krit’s left.
  if (s.puppyExit < 1.2) {
    s.puppyExit += real
    if (s.puppyExit > 0.31) {
      u.speed = u.z < crate.z + 1.25 ? 2.15 : 0
      u.z = Math.min(crate.z + 1.25, u.z + u.speed * real)
      u.a = 0
    }
    return
  }
  const p = s.player,
    near = !s.wait && dist(p, h) < 3.1
  let a = near && dist(p, h) > 0.25 ? Math.atan2(p.x - h.x, p.z - h.z) : h.a
  let base = near ? p : h,
    side
  const beside = (right, front) =>
    point(base.x + cos(a) * right + sin(a) * front, base.z - sin(a) * right + cos(a) * front)
  // Stay out of Mochi’s silhouette. When Krit crouches Mali peeks past his tail.
  const safe = (q) => !blocked(q.x, q.z, 0.25) && dist(q, p) > 0.75 && dist(q, h) > 0.57 && clear(base, q, 0.21)
  if (near && (s.wag > 0 || s.scared)) side = beside(0.34, 0.97)
  if (!side || !safe(side)) side = beside(0.95, 0.18)
  if (!safe(side)) side = beside(-0.91, 0.28)
  if (!safe(side)) side = beside(0, 1.02)
  if (!safe(side)) side = h
  let d = dist(u, side)
  if (d < 0.16) {
    u.speed = 0
    let look = Math.atan2(p.x - u.x, p.z - u.z)
    if (p.speed < 0.1) u.a += angle(u.a, look) * Math.min(1, real * 4)
    return
  }
  if (clear(u, side, 0.21)) s.pupPath = []
  else if (s.pupPlan <= 0) {
    s.pupPath = route(u, side)
    s.pupPlan = 0.45
  }
  while (s.pupPath.length > 1 && dist(u, s.pupPath[0]) < 0.4) s.pupPath.shift()
  const old = dist(u, h)
  advance(u, s.pupPath[0] || side, d > 2 ? 9.8 : Math.max(1.9, Math.min(7.9, h.speed + 0.45)), real, 0.12, 0.18)
  // Rejoin after a blocked corner while well out of sight.
  if (old > 15 && dist(u, s.player) > 16) {
    u.x = h.x
    u.z = h.z
    s.pupPath = []
  }
}
function scatter(s, center, radius) {
  let n = 0
  for (let d of s.crowd)
    if (dist(d, center) < radius && clear(d, center, 0.12)) {
      d.stun = 6
      d.alarm = false
      d.shy = point(center.x, center.z)
      n++
    }
  return n
}
// Sound sources remain directional even when a building hides the source.
export function hear(s) {
  let p = s.player,
    near = null,
    score = 1e3
  const sound = (q, label, range, kind, weight = 1) => {
    let d = dist(q, p)
    if (d > range || d * weight >= score) return
    score = d * weight
    near = { x: q.x, z: q.z, label, kind, d }
  }
  if (s.wait && dist(s.krit, p) > 3) sound(s.krit, 'Krit’s whistle', 25, 'whistle', 0.18)
  if (seeking(s)) sound(crate, 'Whimper', 14, 'whimper', 0.27)
  if (Math.abs(p.z - 26) < 15)
    for (let c of s.cars)
      if (c.stop <= 0 && c.delay <= 0 && (p.x - c.x) * c.dir >= -1) sound(c, 'Engine', 52, 'motor', 0.22)
  for (let d of s.crowd) if (d.stun <= 0) sound(d, 'Footsteps', 19, 'pulse', 1)
  if (!s.aid) sound(stranger, 'A cry for help', 20, 'voice', 0.54)
  if (!s.robbery) sound(holdUp, 'Shouting', 20, 'voice', 0.54)
  if (s.cell >= 0) sound(gate, 'Temple bell', 100, 'bell', 0.65)
  return near
}
function listen(s, real) {
  s.still = s.player.speed < 0.25 ? s.still + real : 0
  s.hearing =
    (s.still > 0.62 || s.sense > 0) && !s.gripping && s.wag <= 0 && !s.scared && !s.finish && s.release <= 0
  const a = s.hearing ? hear(s) : null
  s.heard = a
  if (!a) {
    s.audible = ''
    return
  }
  if (s.audible !== a.kind || s.chirp <= 0) {
    if (!s.audible) s.emit('listen')
    if (a.kind !== 'voice') s.emit(a.kind, a)
    s.chirp = a.kind === 'whimper' ? 3.8 : 4.7
    s.audible = a.kind
  }
}

export const spawnSites = [
  [-1.8, 10],
  [2.3, -13],
  [-30, 10],
  [31, 1],
  [-35, -24],
  [35, -30],
  [-10, -38],
  [11, -36],
  [1, -44],
  [-3, -60],
  [-45, -6],
  [46, -6],
  [-36, 40],
  [36, 46],
  [35, -58],
  [-36, -65],
  [51, -38],
  [-53, -36],
  [-4, 58],
]
function agent(x, z, a = Math.PI) {
  return { x, z, a, speed: 0 }
}
// Krit reads the harness more readily after the theft. Warnings, stopping
// to reassure him and helping Mali also ease the tension. No visible meter.
export function trust(s) {
  const lessons = (s.traffic ? 0.64 : 0.1) + Math.min(2, s.tugs || 0) * 0.14
  const care = (s.rescued ? 0.09 : 0) + Math.min(2, s.wagCount || 0) * 0.1
  return clamp(lessons + care - 0.11 * Math.min(s.hits || 0, 3), 0, 1)
}
export function make(emit = () => {}, saved = null) {
  let s = {
    emit,
    t: 0,
    clock: 0,
    player: agent(-0.44, 48),
    krit: agent(-0.2, 49.4),
    hp: 3,
    wait: false,
    trace: [],
    cell: -1,
    aid: false,
    robbery: false,
    traffic: false,
    scared: false,
    calm: false,
    met: false,
    warned: false,
    observed: false,
    fallen: false,
    seenEast: false,
    seenWest: false,
    frame: 0,
    crate,
    puppy: agent(crate.x, crate.z, 0),
    puppyExit: 0,
    pupPath: [],
    pupPlan: 0,
    rescued: false,
    gripping: false,
    pull: 0,
    release: 0,
    reply: 0,
    pupBark: 0,
    wag: 0,
    wagCount: 0,
    rest: 0,
    linked: false,
    run: 0,
    care: false,
    still: 0,
    chirp: 0,
    heard: null,
    hearing: false,
    audible: '',
    flash: 0,
    halo: 0,
    charge: 0,
    echo: 0,
    decoy: null,
    inv: 0,
    bark: 0,
    dash: 0,
    sense: 0,
    boost: 0,
    wall: 0,
    safe: 0,
    finish: 0,
    pulse: 0,
    cd: { bark: 0, dash: 0, sense: 0 },
    hits: 0,
    lastCheck: null,
    stopped: 0,
    ready: false,
    cars: [
      { x: -61, z: 26, dir: 1, a: Math.PI / 2, delay: 0, stop: 0, phase: 0 },
      { x: 67, z: 26, dir: -1, a: -Math.PI / 2, delay: 5.9, stop: 0, phase: 0 },
    ],
    crowd: spawnSites.map(([x, z], i) => ({
      ...agent(x, z, 2.5 * i),
      origin: point(x, z),
      stun: 0,
      alarm: false,
    })),
    thief: agent(22.2, -6.7, 1.87),
    patient: agent(-21, -6.7, 1.5),
    witness: agent(24, -7.2, 4.5),
    rescuer: agent(-27.9, -9.6, 1.66),
  }
  if (saved) {
    Object.assign(s, saved)
    s.player = agent(saved.x, saved.z)
    s.krit = agent(saved.x, blocked(saved.x, saved.z + 1.28) ? saved.z : saved.z + 1.28)
    s.inv = 3
    s.lastCheck = saved
    s.ready = true
    if (s.rescued) {
      s.puppy = agent(saved.x, saved.z)
      s.puppyExit = 2
      s.pull = 1
    }
  }
  return s
}
function checkpoint(s) {
  let { x, z } = s.player
  s.lastCheck = {
    x,
    z,
    cell: s.cell,
    aid: s.aid,
    robbery: s.robbery,
    traffic: s.traffic,
    clock: s.clock,
    calm: s.calm,
    hits: s.hits,
    rescued: s.rescued,
    linked: s.linked,
    wagCount: s.wagCount,
  }
  s.hp = 3
  s.inv = 2
}
export function target(s) {
  if (s.scared || (s.wait && dist(s.player, s.krit) > 6)) return { ...s.krit, name: 'Krit' }
  if (seeking(s)) return latch
  if (s.cell !== -1) return gate
  if (!s.traffic) return { x: 0, z: 20, name: 'Crossing' }
  return pickup[s.player.x > 3 || (s.player.x >= -3 && s.seenEast && !s.seenWest) ? 1 : 0]
}
export function use(s, k) {
  if (s.finish || s.fallen || s.cd[k] > 0) return
  let { player: p, krit: h, emit } = s
  s.ready = true
  if (k === 'paw') {
    paw(s)
    return
  }
  if (s.gripping) {
    if (k === 'dash') s.tug = true
    return
  }
  if (s.scared && k !== 'wait') return
  if (k === 'wait') {
    if (s.run > 0) s.boost = 0
    s.wag = s.run = 0
    s.wait = !s.wait
    if (s.scared) {
      s.wait = false
      s.scared = false
      s.calm = true
      emit('whistle')
      emit('save')
      emit('say', 'Krit|I’m here, Mochi. Follow my whistle.')
    } else {
      emit('whistle')
      if (s.wait && s.charge <= 0) {
        s.halo = 6
        s.charge = 12
        emit('save')
        emit('say', 'Krit|I’ll wait inside the shield. Call me when it’s clear.')
      } else {
        s.halo = 0
        emit('say', s.wait ? 'Krit|The shield’s charging. Don’t go far.' : 'Krit|I’m with you.')
      }
    }
    return
  }
  if (k === 'sense') {
    s.cd.sense = 7
    s.sense = 5.6
    emit('sense')
    emit('sniff')
    return
  }
  if (k === 'dash') {
    if (s.scared) return
    s.wag = 0
    if (s.linked && s.sense <= 0 && !s.wait && dist(p, h) < 3.4) {
      s.run = 3
      s.boost = 0.38
      s.autoRun = true
      s.linked = false
      s.safe = Math.max(s.safe, s.run)
      s.cd.dash = 3
      emit('lead')
      emit('say', 'Krit|I’ve got the leash. Run!')
      return
    }
    s.cd.dash = 2.35
    s.boost = 0.4
    emit('dash')
    if (s.sense > 0 && s.echo <= 0) {
      // Leave a projected dog on the far side of the lane, wherever there is room.
      let q = point(p.x, p.z)
      for (let offset of [2.6, -2.6, 1.5, -1.5, 0]) {
        let at = point(p.x + sin(p.a) * 4 + cos(p.a) * offset, p.z + cos(p.a) * 4 - sin(p.a) * offset)
        if (!blocked(at.x, at.z, 0.64) && clear(p, at, 0.34)) {
          q = at
          break
        }
      }
      s.decoy = { ...q, a: p.a }
      s.echo = 5.5
      emit('echo')
      if (!s.robbery && Math.min(dist(q, holdUp), dist(p, holdUp)) < 8.8) {
        s.robbery = true
        emit('save')
        emit('say', 'Vendor|He went after the other dog! Take the clinic battery.', 5)
      } else emit('say', 'Krit|Two sets of paws. Let the infected chase your echo!')
    }
    return
  }
  if (k !== 'bark') return
  emit('bark')
  s.cd.bark = 3.2
  s.bark = 0.7
  s.wave = point(p.x, p.z)
  s.safe = 2.45
  if (s.rescued) s.reply = 0.72
  let n = scatter(s, p, 10)
  if (n) emit('say', 'Krit|They’re backing off. Go!')
  for (let c of s.cars)
    if (c.delay <= 0 && Math.abs(c.z - p.z) < 11 && Math.abs(c.x - p.x) < 29 && (p.x - c.x) * c.dir > -2) {
      c.stop = 4.3
      if ((p.x - c.x) * c.dir < 6) c.x = p.x - 6 * c.dir
      emit('say', 'Krit|I heard the brakes. Let’s cross!')
    }
  if (!s.robbery && dist(p, holdUp) < 8.8) {
    s.robbery = true
    emit('save')
    emit('say', 'Vendor|He ran! The clinic has a spare radio battery.', 5)
  }
  if (!s.aid && dist(p, stranger) < 8.8) {
    s.aid = true
    emit('save')
    emit('say', 'Volunteer|I hear you, boy. I’ll stay with him.', 5)
  }
}
function hit(s, cause) {
  if (s.inv > 0 || s.safe > 0 || s.finish || s.scared || s.fallen) return
  s.hits++
  s.hp--
  s.inv = 3
  s.flash = 0.85
  s.emit('hit')
  s.emit('say', cause)
  if (s.hp <= 0) {
    s.fallen = true
    s.emit('fail')
  }
}
function advance(o, q, v, dt, limit = 0.03, r = 0.32) {
  let len = dist(o, q)
  if (len < limit) {
    o.speed = 0
    return
  }
  let old = point(o.x, o.z),
    move = Math.min(len, v * dt)
  slide(o, ((q.x - o.x) / len) * move, ((q.z - o.z) / len) * move, r)
  o.speed = dist(o, old) / dt
  o.a += angle(o.a, Math.atan2(q.x - old.x, q.z - old.z)) * Math.min(dt * 10, 1)
}
export function tick(s, real, x, z) {
  if (s.fallen || s.finish) return
  let { player: p, krit: h, emit } = s
  if (len(x, z) > 0.07) s.ready = true
  for (let k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - real)
  for (let k of [
    'sense',
    'inv',
    'flash',
    'boost',
    'safe',
    'bark',
    'echo',
    'halo',
    'charge',
    'run',
    'rest',
    'release',
    'pupPlan',
    'pupBark',
    'chirp',
  ])
    s[k] = Math.max(0, s[k] - real)
  const dt = real * (s.sense > 0 ? 0.43 : 1)
  s.t += dt
  if (s.ready) s.clock += real
  if (s.reply > 0 && (s.reply -= real) <= 0) {
    s.pupBark = 0.64
    s.answer = point(s.puppy.x, s.puppy.z)
    scatter(s, s.answer, 7)
    emit('yip', s.answer)
  }
  if (s.gripping) {
    pullStrap(s, real, x, z)
    s.heard = null
    return
  }
  if (s.release > 1.72) {
    // Step out of the puppy’s way. The open lane is left of the carrier.
    let f = clamp((2.8 - s.release) / 1.06, 0, 1)
    p.x = latch.x - 1.77 * f * f * (3 - 2 * f)
    p.a = Math.atan2(crate.x - p.x, crate.z - p.z)
    x = z = 0
  } else if (s.release > 0 && len(x, z) > 0.06) {
    s.release = s.wag = 0
  }
  if (s.wag > 0) {
    s.wag = Math.max(0, s.wag - real)
    if (!s.care && s.wag <= 1.06) pet(s)
    if (!s.care) {
      x = z = 0
    } else if (len(x, z) > 0.1 && s.release <= 0) s.wag = 0
  }
  let speed = s.run > 0 ? 8 : s.boost > 0 ? 11.5 : 4.55
  let mag = len(x, z)
  if (mag > 0.06) p.a += angle(p.a, Math.atan2(x, z)) * Math.min(real * 18, 1)
  if (mag > 0.1) s.autoRun = false
  if ((s.boost > 0 || (s.run > 0 && s.autoRun)) && mag < 0.1) {
    mag = 1
    x = sin(p.a)
    z = cos(p.a)
  }
  const prev = point(p.x, p.z)
  if (mag > 0.06 && !s.scared) {
    let k = (speed * real) / Math.max(1, mag)
    slide(p, x * k, z * k)
  }
  p.speed = dist(p, prev) / real
  if (!s.trace.length || dist(s.trace.at(-1), p) > 0.27) s.trace.push(point(p.x, p.z))
  if (s.wait && dist(p, h) > 15) {
    s.wait = false
    s.halo = 0
    emit('whistle')
    emit('say', 'Krit|You’re getting far away. I’ll catch up.')
  }
  if (s.trace.length > 170) s.trace = route(h, p).map((v) => point(v.x, v.z))
  if (s.release > 1.72 && !s.wait) {
    // Leave space for the puppy and keep Krit just behind the harness.
    advance(h, point(latch.x - 1.77, latch.z + 2.44), 3.4, real, 0.07, 0.3)
    if (h.speed < 0.1) h.a += angle(h.a, Math.atan2(p.x - h.x, p.z - h.z)) * Math.min(1, real * 14)
    s.trace = []
  } else if (
    !s.wait &&
    dist(h, p) > (s.scared || (s.wag > 0 && !s.release) ? 1.12 : s.run > 0 ? 1.2 : 1.61 - 0.37 * trust(s))
  ) {
    while (s.trace.length > 1 && (dist(h, s.trace[0]) < 0.38 || clear(h, s.trace[1], 0.335))) s.trace.shift()
    let q = s.trace[0]
    advance(h, q, s.run > 0 ? 8.5 : dist(h, p) > 2.65 ? 6.25 : 4.53 + 0.31 * trust(s), real, 0.04, 0.3)
    s.stopped = h.speed < 0.17 ? s.stopped + real : 0
    if (s.stopped > 0.42) {
      s.trace = route(h, p).map((v) => point(v.x, v.z))
      s.stopped = 0
    }
  } else {
    h.speed = 0
    if (!s.wait) s.trace = []
  }
  followPuppy(s, real)
  listen(s, real)
  if (s.scared) {
    s.pulse += real
    if (s.pulse > 6.5) {
      s.scared = false
      s.calm = true
      emit('whistle')
      emit('say', 'Krit|I’m here. Let’s take the last steps together.')
    }
    return
  }
  if (s.aid) advance(s.rescuer, s.patient, 2.4, dt, 1.08)
  if (s.robbery) {
    advance(s.thief, point(38, -6.3), 4.9, dt, 0.5)
    advance(s.witness, point(30, -9), 2.55, dt, 0.45)
  }
  if (!s.ready) return
  if (p.z < 32.4 && !s.warned && p.z > 22) {
    s.warned = true
    if (s.run <= 0) {
      emit('horn')
      emit(
        'say',
        s.linked ? 'Krit|An engine. Bark or run with me!' : 'Krit|An engine. Bark at the crossing!',
        4
      )
    }
  }
  s.danger = 0
  s.trafficNear = 0
  for (let c of s.cars) {
    if (c.delay > 0) {
      c.delay -= dt
      continue
    }
    c.stop -= dt
    if (c.stop <= 0) c.x += c.dir * 13.35 * dt
    if (c.x * c.dir > 74) {
      c.x = -74 * c.dir
      c.delay = 1.2
    }
    let d = dist(p, c)
    if (d < 19 && c.stop <= 0 && c.delay <= 0) {
      s.trafficNear = Math.max(s.trafficNear, 1 - d / 19)
      if (!c.phase) {
        c.phase = 1
        emit('horn')
      }
    } else c.phase = 0
    if (
      c.stop <= 0 &&
      [h, p].some((o) => Math.abs(c.x - o.x) < 2.55 && Math.abs(c.z - o.z) < 1.24) &&
      s.safe <= 0
    ) {
      hit(s, 'Krit|That was close! Bark to stop traffic.')
      c.stop = 2
      c.x += c.dir * 5
    }
  }
  if (!s.traffic && h.z < 22 && p.z < 22) {
    s.run = 0
    s.traffic = true
    emit('bell')
    emit('say', 'Krit|I hear someone at the market.', 5)
    checkpoint(s)
  }
  if (!s.seenWest && dist(p, stranger) < 13) {
    s.seenWest = true
    if (!s.aid) emit('say', 'Krit|Someone’s hurt. Bark to call the volunteer.', 5)
  }
  if (!s.seenEast && dist(p, holdUp) < 13) {
    s.seenEast = true
    if (!s.robbery) emit('say', 'Vendor|Help! He’s taking the supplies!', 4)
  }
  if (!s.robbery && dist(h, holdUp) < 3) hit(s, 'Krit|Back up, Mochi! Use your bark.')
  for (let [i, d] of s.crowd.entries()) {
    d.stun -= dt
    let near = dist(h, d),
      close = dist(p, d)
    if (near > 31 && close > 31) {
      d.speed = 0
      continue
    }
    if (d.stun > 0) {
      if (d.stun > 4.15) {
        let a = Math.atan2(d.x - d.shy.x, d.z - d.shy.z)
        advance(d, point(d.x + sin(a) * 2, d.z + cos(a) * 2), 2.9, dt)
      } else d.speed = 0
      continue
    }
    d.lured = s.echo > 0 && dist(d, s.decoy) < 14 && clear(d, s.decoy, 0.12)
    if (d.lured) {
      d.alarm = false
      advance(d, s.decoy, 3.8, dt, 0.88)
      continue
    }
    if (s.halo > 0 && near < 2.45) {
      let a = Math.atan2(d.x - h.x, d.z - h.z)
      d.alarm = false
      advance(d, point(h.x + sin(a) * 3.7, h.z + cos(a) * 3.7), 4.2, dt)
      continue
    }
    d.alarm = (near < (d.alarm ? 14 : 7.85) || close < 5.7) && clear(h, d, 0.07)
    if (d.alarm) {
      if (!s.met && s.t > 1 && !s.scared) {
        s.met = true
        emit('say', 'Krit|I hear the infected. Your bark keeps them back.', 3)
      }
      s.danger = Math.max(s.danger, clamp(1 - near / 11, 0.12, 1))
      advance(d, h, 2.6 + (i % 3) * 0.38, dt, 0.22)
      if (near < 1.19) {
        hit(s, 'Krit|Stay close! Bark to scatter the infected.')
        d.stun = 3.7
        d.alarm = false
      }
    } else
      advance(
        d,
        point(d.origin.x + 2.35 * sin(s.t * 0.37 + i), d.origin.z + 1.7 * cos(s.t * 0.44 + i)),
        0.72,
        dt
      )
  }
  if (s.traffic && s.cell === -1)
    for (let [i, c] of pickup.entries())
      if (dist(p, c) < 2.1) {
        s.cell = i
        emit('pickup')
        emit('say', 'Dr. Fah|I hear you! Follow the temple bells to Tha Chang pier.', 4.8)
        checkpoint(s)
      }
  if (s.cell !== -1 && !s.calm && dist(p, gate) < 15 && dist(p, h) < 5) {
    s.scared = true
    s.heard = null
    s.wag = 0
    s.run = 0
    s.wait = false
    s.halo = 0
    s.echo = 0
    s.safe = 4.7
    s.pulse = 0
    emit('thunder')
    emit('say', 'Krit|Thunder. Hey, Mochi. Listen to my whistle.', 5)
  }
  if (s.cell !== -1 && s.calm && dist(p, gate) < 3.6 && dist(h, gate) < 5) {
    s.finish = 1
    emit('win')
  }
}
