// Horizontal collision and local routing in metres. The height field is sampled
// separately at planted feet, the follow camera and the visible paw prints.
import { clamp, delta } from '../math.js'
export const point = (x, z) => ({ x, z })
export const block = (x, z, w, d, h = 2, kind = 'wall') => ({ x, z, w, d, h, kind })
export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const direction = (from, to) => Math.atan2(to.x - from.x, to.z - from.z)
export const forward = (p, a, n) => point(p.x + Math.sin(a) * n, p.z + Math.cos(a) * n)
export const toward = (p, q, n) => forward(p, direction(p, q), n)
export const unit = (p, q) => {
  const d = gap(p, q) || 1
  return point((q.x - p.x) / d, (q.z - p.z) / d)
}
export const agent = (x, z, a = Math.PI, r = 0.34) => ({
  x,
  z,
  a,
  r,
  vx: 0,
  vz: 0,
  speed: 0,
  kx: 0,
  kz: 0,
  stagger: 0,
})
export function overlaps(p, b, r = p.r) {
  return Math.abs(p.x - b.x) < b.w * 0.5 + r - 0.00001 && Math.abs(p.z - b.z) < b.d * 0.5 + r - 0.00001
}
export function lineHit(a, b, rect, r = 0) {
  let low = 0,
    high = 1
  for (const [axis, size] of axes) {
    const d = b[axis] - a[axis],
      q = rect[axis] - a[axis],
      k = rect[size] * 0.5 + r
    if (Math.abs(d) < 0.000001) {
      if (Math.abs(q) >= k) return Infinity
      continue
    }
    const t = (q - k) / d,
      u = (q + k) / d
    low = Math.max(low, Math.min(t, u))
    high = Math.min(high, Math.max(t, u))
    if (low > high) return Infinity
  }
  return low
}
const axes = [
  ['x', 'w'],
  ['z', 'd'],
]
export const visible = (p, q, blocks, r = 0.34) => !blocks.some((b) => lineHit(p, q, b, r) < 1)
export function slide(p, x, z, blocks, r = p.r) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x), Math.abs(z)) / 0.11))
  for (let i = 0; i < n; i++)
    for (const [axis, size] of axes) {
      const d = (axis === 'x' ? x : z) / n
      if (!d) continue
      const prev = p[axis]
      p[axis] += d
      for (const b of blocks)
        if (overlaps(p, b, r)) {
          const limit = b[axis] - Math.sign(d) * (b[size] * 0.5 + r + 0.0001)
          p[axis] = d > 0 ? Math.max(prev, limit) : Math.min(prev, limit)
        }
    }
}
export function drive(p, x, z, speed, dt, blocks, acceleration = 18) {
  const l = Math.max(1, Math.hypot(x, z))
  const k = 1 - Math.exp(-acceleration * dt),
    ox = p.x,
    oz = p.z
  p.stagger = Math.max(0, p.stagger - dt)
  if (p.stagger > 0) speed = 0
  p.vx += ((speed * x) / l - p.vx) * k
  p.vz += ((speed * z) / l - p.vz) * k
  slide(p, (p.vx + p.kx) * dt, (p.vz + p.kz) * dt, blocks)
  p.kx *= Math.exp(-7 * dt)
  p.kz *= Math.exp(-7 * dt)
  p.speed = Math.hypot(p.x - ox, p.z - oz) / Math.max(0.0001, dt)
  if (speed > 0 && Math.hypot(x, z) > 0.09) p.a += delta(p.a, Math.atan2(x, z)) * (1 - Math.exp(-18 * dt))
}
// A reversing field is cached per goal. Everyone can follow the same sound.
// All eight neighbours have equal cost. Corner cutting is rejected before
// visibility smoothing so a leash never leads through a parked vehicle.
export function navigation(plan) {
  const {
    blocks,
    bounds: [x0, z0, x1, z1],
  } = plan
  const cell = 0.5,
    cols = Math.floor((x1 - x0) / cell) + 1,
    rows = Math.floor((z1 - z0) / cell) + 1
  const n = cols * rows,
    map = [],
    valid = new Uint8Array(n),
    next = new Uint8Array(n),
    queue = new Int32Array(n),
    cache = new Map()
  const dirs = [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -1 - cols]
  for (let i = 0; i < n; i++) {
    const p = (map[i] = point(x0 + (i % cols) * cell, z0 + Math.floor(i / cols) * cell))
    valid[i] = +!blocks.some((b) => overlaps(p, b, 0.43))
  }
  for (let i = 0; i < n; i++)
    if (valid[i]) {
      for (let k = 0; k < 8; k++) {
        const j = i + dirs[k]
        if (!valid[j] || Math.abs((i % cols) - (j % cols)) > 1) continue
        if (k >= 4 && (!valid[i + ((j % cols) - (i % cols))] || !valid[j - ((j % cols) - (i % cols))])) continue
        next[i] |= 1 << k
      }
    }
  function cellAt(p) {
    const i =
      clamp(Math.round((p.x - x0) / cell), 0, cols - 1) +
      cols * clamp(Math.round((p.z - z0) / cell), 0, rows - 1)
    if (valid[i]) return i
    let closest = Infinity,
      id = -1
    for (let radius = 1; radius <= 9 && id < 0; radius++) {
      for (let z = -radius; z <= radius; z++)
        for (let x = -radius; x <= radius; x++) {
          const j = i + x + z * cols
          if (!valid[j]) continue
          const d = gap(p, map[j])
          if (d < closest && visible(p, map[j], blocks, 0.29)) {
            closest = d
            id = j
          }
        }
    }
    return id
  }
  function field(id) {
    if (cache.has(id)) return cache.get(id)
    const parent = new Int32Array(n).fill(-1)
    let end = 1
    queue[0] = id
    parent[id] = id
    for (let v = 0; v < end; v++) {
      const i = queue[v]
      for (let k = 0; k < 8; k++)
        if (next[i] & (1 << k)) {
          const j = i + dirs[k]
          if (parent[j] === -1) {
            queue[end++] = j
            parent[j] = i
          }
        }
    }
    if (cache.size >= 9) cache.delete(cache.keys().next().value)
    cache.set(id, parent)
    return parent
  }
  return function path(a, b, r = 0.36) {
    if (visible(a, b, blocks, r)) return [a, b]
    // A paw can be clear of a hedge yet lie just inside the extra margin
    // used for smoothing. Do not point back to the previous grid square.
    // Only relax the preferred margin when a clear endpoint needs it.
    for (const obstacle of blocks) {
      const space = (p) =>
        Math.max(Math.abs(p.x - obstacle.x) - obstacle.w * 0.5, Math.abs(p.z - obstacle.z) - obstacle.d * 0.5)
      r = Math.min(r, Math.max(0.339, Math.min(space(a), space(b)) - 0.0001))
    }
    if (visible(a, b, blocks, r)) return [a, b]
    const i = cellAt(a),
      to = cellAt(b)
    if (i < 0 || to < 0) return [a, b]
    const links = field(to)
    if (links[i] === -1) return [a, b]
    const raw = [a],
      path = [a]
    for (let j = i; j !== to; j = links[j]) raw.push(map[j])
    raw.push(map[to], b)
    let start = 0
    while (start < raw.length - 1) {
      let j = raw.length - 1
      while (j > start + 1 && !visible(raw[start], raw[j], blocks, r)) j--
      path.push(raw[j])
      start = j
    }
    return path
  }
}
export function followPath(p, goal, speed, dt, s, stop = 0.16) {
  const d = gap(p, goal)
  let target = goal
  if (d > stop && !visible(p, goal, s.plan.blocks, p.r - 0.01)) {
    p.routeTime = (p.routeTime || 0) - dt
    if (!p.route || p.routeTime <= 0) {
      p.route = s.path(p, goal, p.r + 0.012).slice(1)
      p.routeTime = 0.38
    }
    while (p.route.length > 1 && gap(p, p.route[0]) < 0.24) p.route.shift()
    target = p.route[0] || goal
  } else p.routeTime = 0
  const v = unit(p, target)
  const m = d < stop ? 0 : Math.min(speed, Math.max(0.56, (d - stop) * 6.8))
  drive(p, v.x, v.z, m, dt, s.blocks)
  if (!m) p.a += delta(p.a, direction(p, goal)) * Math.min(1, dt * 3.5)
}
// Rigid traffic travels along X. Sweep the advancing face, displace each
// person with it, and stop at any unsolved contact instead of tunnelling.
export function rollingCar(car, actors, s, dt, hit) {
  if (car.stopped > 0) {
    car.stopped -= dt
    car.v = 0
    return
  }
  const brake = actors.some(
    (p) =>
      Math.abs(p.z - car.z) < car.d * 0.5 + p.r + 0.33 &&
      (p.x - car.x) * car.sign > 0 &&
      (p.x - car.x) * car.sign < car.w * 0.5 + 2.28
  )
  const target = brake ? 0 : car.cruise
  car.v += clamp(target - car.v, -16 * dt, 3.7 * dt)
  const advance = car.v * dt
  const n = Math.max(1, Math.ceil(advance / 0.07))
  for (let k = 0; k < n; k++) {
    const dx = (advance / n) * car.sign
    const old = car.x
    car.x += dx
    // Resolve every body on the bumper before committing this slice. One
    // pinned passenger must roll back the car AND earlier displacements.
    let contacts
    for (const p of actors) {
      if (!overlaps(p, car)) continue
      contacts ??= []
      contacts.push([p, p.x])
      const end = car.x + car.sign * (car.w / 2 + p.r + 0.001)
      const push = (end - p.x) * car.sign
      if (push > 0 && push <= Math.abs(dx) + 0.01) slide(p, car.sign * push, 0, s.plan.blocks)
      if (overlaps(p, car)) {
        for (const [actor, x] of contacts) actor.x = x
        car.x = old
        car.stopped = 2
        car.v = 0
        return
      }
    }
    if (contacts) {
      if (car.v > 2 && car.impact <= 0) {
        car.impact = 1.8
        for (const [actor] of contacts) hit(actor, car)
      }
      car.v = 0
      car.stopped = 1.5
      return
    }
  }
}
