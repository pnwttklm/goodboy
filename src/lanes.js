import { PI, sin, cos, delta } from './math.js'
export const body = (x, z, a = PI) => ({ x, z, a, speed: 0 })
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z)
export function inside(p, b, r = 0.3) {
  return Math.abs(p.x - b.x) < b.w * 0.5 + r && Math.abs(p.z - b.z) < b.d * 0.5 + r
}
export function free(p, blocks, r = 0.3) {
  return !blocks.some((b) => inside(p, b, r))
}
export function clearLine(p, q, blocks, r = 0.24) {
  const n = Math.ceil(distance(p, q) / 0.17)
  for (let i = 1; i < n; i++) {
    const f = i / n
    if (!free({ x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f }, blocks, r)) return false
  }
  return true
}
export function step(p, x, z, speed, dt, blocks = [], radius = 0.32) {
  const n = Math.hypot(x, z)
  if (n < 0.04 || dt <= 0) {
    p.speed = 0
    return
  }
  p.a += delta(p.a, Math.atan2(x, z)) * Math.min(1, dt * 15)
  const dx = (x * speed * dt) / Math.max(1, n),
    dz = (z * speed * dt) / Math.max(1, n)
  const ox = p.x,
    oz = p.z
  p.x += dx
  if (!free(p, blocks, radius)) p.x = ox
  p.z += dz
  if (!free(p, blocks, radius)) p.z = oz
  p.speed = Math.hypot(p.x - ox, p.z - oz) / dt
}
export function seek(p, q, speed, dt, blocks = [], radius = 0.3, stop = 0.05) {
  const d = distance(p, q)
  if (d < stop) {
    p.speed = 0
    return
  }
  const f = Math.min(speed, (d - stop * 0.9) / Math.max(dt, 0.0001))
  step(p, (q.x - p.x) / d, (q.z - p.z) / d, f, dt, blocks, radius)
}
export function follow(s, dt, blocks) {
  const h = s.krit,
    p = s.player,
    trace = s.trace
  if (!trace.length || distance(p, trace.at(-1)) > 0.19) trace.push({ ...p })
  if (s.wait) {
    h.speed = 0
    return
  }
  if (distance(h, p) < 1.39 && clearLine(h, p, blocks)) {
    trace.length = 0
    h.speed = 0
    h.a += delta(h.a, face(h, p)) * Math.min(dt * 5, 1)
    return
  }
  while (trace.length > 1 && (distance(h, trace[0]) < 0.18 || clearLine(h, trace[1], blocks, 0.29)))
    trace.shift()
  seek(h, trace[0], distance(h, p) > 2 ? 5.5 : 3.9, dt, blocks, 0.247)
}
export function lens(view, player, blocks, yaw, pitch, raise = 0.0) {
  const narrow = view.cam.aspect < 0.81
  const right = cos(yaw),
    forward = sin(yaw)
  let back = narrow ? 4.81 : 3.78,
    offset = -0.42
  const x = -forward * back + right * offset,
    z = right * back + forward * offset
  let f = 1
  for (let k = 0.07; k < 1; k += 0.05)
    if (!free({ x: player.x + x * k, z: player.z + z * k }, blocks, 0.14)) {
      f = Math.max(0.12, k - 0.06)
      break
    }
  const a = player.x + x * f,
    b = player.z + z * f,
    tilt = pitch + raise
  view.frame(
    [a, 1.67 + (narrow ? 0.52 : 0) + tilt + 1.12 * (1 - f), b],
    [
      player.x + forward * (2.98 * f) + right * offset * 0.5,
      0.756 - tilt * 0.34,
      player.z - right * (2.98 * f) + forward * offset * 0.5,
    ],
    narrow ? 54 : 59
  )
  return { x: a, z: b }
}
export function movement(move, yaw) {
  return [move.x * cos(yaw) - move.z * sin(yaw), move.x * sin(yaw) + move.z * cos(yaw)]
}
export function angleTo(p, q) {
  return Math.atan2(q.x - p.x, p.z - q.z)
}
