// The gate is one open plaza. Barks have a position, not a target lock.
// If Mochi runs quietly back, the crowd stays where it last heard him.
import { body, step, seek, distance, clearLine } from './lanes.js'
import { sin, cos } from './math.js'

export const lamps = [
  { x: -10.7, z: 2.55 },
  { x: 10.7, z: 2.55 },
]
export const wicket = { x: 0, z: -5.65 }
export const nearestLamp = (p) => lamps[+(p.x > 0)]
export const inLight = (p) => distance(p, nearestLamp(p)) < 2.35
const edges = [
  { x: -14, z: 0, d: 26, w: 1 },
  { x: 14, z: 0, d: 26, w: 1 },
  { x: 0, z: -6.8, d: 1, w: 30 },
  { x: 0, z: 10.22, d: 1, w: 30 },
]
export function gateState(emit = () => {}) {
  const mob = Array.from({ length: 12 }, (_, i) => ({
    ...body(((i % 6) - 2.5) * 1.23 + (i >= 6 ? 0.6 : 0), i < 6 ? 5.76 + cos(i) * 0.37 : 7.8 + sin(i) * 0.42),
    i,
    pace: 2.56 + 0.29 * sin(i * 10),
    dx: sin(i * 5) * 1.65,
    dz: cos(i * 3.65) * 1.3,
  }))
  return {
    t: 0,
    hp: 3,
    phase: 'call',
    goal: 0,
    timer: 0,
    bark: 0,
    dash: 0,
    rest: 0,
    hurt: 0,
    stun: 0,
    player: body(0.68, -1.39, 0),
    krit: body(0, -3.25),
    mob,
    emit,
  }
}
export function gateAction(s, k) {
  if (k === 'dash' && !s.rest) {
    s.dash = 0.49
    s.rest = 2.4
    s.emit('dash')
  }
  if (k !== 'bark' || s.bark > 0) return
  s.bark = 1.08
  s.noise = { ...s.player }
  s.stun = 0.36
  s.emit('bark')
  if (s.phase === 'call') {
    s.phase = 'lure'
    s.emit('away')
  }
  if ((s.phase === 'lure' || s.phase === 'cross') && inLight(s.player)) {
    s.phase = 'cross'
    s.side = nearestLamp(s.player)
    s.emit('cross')
  }
}
export function gateTick(s, dt, x, z, relaxed) {
  s.t += dt
  const p = s.player
  for (let key of ['bark', 'dash', 'rest', 'hurt', 'stun']) s[key] = Math.max(0, s[key] - dt)
  step(p, x, z, s.dash > 0 ? 9.55 : 4.8, dt, edges)
  if (s.phase === 'call') return
  const pace = relaxed ? 0.74 : 1
  let count = 0
  for (let m of s.mob) {
    if (s.stun && distance(p, m) < 3.4) {
      step(m, m.x - p.x, m.z - p.z, 4.4, dt, edges, 0.22)
    } else {
      const dest = {
        x: s.noise.x + m.dx + 0.33 * sin(s.t * 2.11 + m.i),
        z: s.noise.z + m.dz + 0.5 * cos(s.t * 2.16 + m.i),
      }
      const closest = distance(m, p) < 1.65 && !s.hurt
      seek(m, closest ? p : dest, m.pace * pace, dt, edges, 0.22, 0.29)
    }
    if (!s.hurt && !s.dash && !s.stun && distance(p, m) < 0.77) {
      s.hp--
      s.hurt = relaxed ? 3.37 : 2.12
      s.stun = 0.4
      s.emit('hurt')
    }
    if (s.side && Math.sign(s.side.x) * m.x > 4.35) count++
  }
  if (s.phase === 'cross') {
    s.goal = count
    if (count >= 7) {
      s.phase = 'return'
      s.emit('open')
    } else if (Math.sign(s.side.x) * s.noise.x < 7) {
      s.phase = 'lure'
      s.emit('again')
    }
  }
  if (s.phase === 'return') {
    seek(s.krit, { x: 0, z: -7.91 }, 1.21, dt, [])
    if (distance(p, wicket) < 1.54 && s.krit.z < -6.3) s.phase = 'safe'
  }
}

// Four-metre bays. A trail is rebuilt from the nearest clear bay whenever
// the player sniffs, including when they've taken a wrong turn.
export const wardPlan = [
  '#########',
  '#####...#',
  '#####.###',
  '#.......#',
  '##.######',
  '#.......#',
  '####.####',
  '####...##',
  '####.####',
  '#########',
]
export const wardSize = 4
const cell = (i, j) => ({ x: (i - 4) * wardSize, z: (j - 5) * wardSize })
export const wardStart = cell(4, 8),
  bed = cell(5, 1)
export const walls = [],
  bays = []
wardPlan.forEach((row, j) =>
  [...row].forEach((c, i) => {
    const p = cell(i, j)
    if (c === '#') walls.push({ ...p, w: 4, d: 4 })
    else {
      p.sides = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]
        .filter(([a, b]) => wardPlan[j + b][i + a] === '#')
        .map(([a, b]) => Math.atan2(-a, -b))
      bays.push(p)
    }
  })
)
const field = [bed]
for (let i = 0; i < field.length; i++)
  for (let q of bays) {
    if (q.next || distance(q, bed) < 0.1 || distance(q, field[i]) > 4.04) continue
    q.next = field[i]
    field.push(q)
  }
export function wardTrail(p) {
  let result = [p],
    near = bays.reduce((a, b) => (distance(p, b) < distance(p, a) ? b : a))
  for (let q = near; q; q = q.next) result.push(q)
  const out = [p]
  for (let i = 0; i < result.length - 1; ) {
    let n = result.length - 1
    while (n > i + 1 && !clearLine(result[i], result[n], walls, 0.53)) n--
    out.push(result[n])
    i = n
  }
  return out
}
