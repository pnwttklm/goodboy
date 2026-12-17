import { clamp, delta, random } from '../math.js'
import {
  agent,
  direction,
  drive,
  followPath,
  forward,
  gap,
  point,
  slide,
  unit,
  visible,
  overlaps,
} from './paths.js'

export function listeners(s) {
  const rng = random(s.story.seed)
  return s.plan.hunters.map(([x, z, dx, dz], i) => ({
    ...agent(x, z, rng(-3, 3), 0.34),
    home: point(x, z),
    patrol: point(x + dx, z + dz),
    mode: 'idle',
    time: rng(0.4, 5.4),
    remember: 0,
    pace: rng(2.72, 3.32),
    urge: 0,
    id: i,
    nextGrowl: rng(1, 7),
    swing: 0,
    refractory: 0,
    mark: null,
    wind: 0,
  }))
}
// Occluded footsteps travel less far. A bark is deliberately loud and has
// higher priority than echoes of footfalls. Hunters move to their last cue.
function hear(s, h, source, volume, duration, kind, priority = 1) {
  const d = gap(h, source)
  if (d > volume || h.urge > priority || h.refractory > 0) return false
  if (d > volume * (kind === 'foot' ? 0.43 : 0.86) && !visible(h, source, s.blocks, 0.04)) return false
  // Interrupt a reach as soon as a signal turns the listener away.
  if (kind === 'beacon' && h.mode === 'swing') {
    h.swing = 0
    h.mode = 'hunt'
    h.wind = 0.15
    h.target = null
  }
  if (h.mode !== 'hunt' && h.mode !== 'swing') {
    h.wind = 0.42
    if (s.growl <= 0) {
      s.growl = 1.13
      s.fx('growl', h)
    }
  }
  h.mark = point(source.x, source.z)
  h.remember = duration
  h.urge = priority
  if (h.mode !== 'swing') h.mode = 'hunt'
  h.focus = kind
  return true
}
export function decoy(s) {
  const p = s.player
  const weights = s.enemies.map((h) => ({ p: h, dist: gap(h, p) })).filter((o) => o.dist < 24)
  // Pick open space off to one side, away from Krit and the exit line.
  // There is no aiming UI to fight with the free camera.
  const candidates = []
  const yaw = s.id === 'field' ? direction(p, s.boss) : direction(p, s.plan.end)
  // Favour a sight line down the next car-length so players see the
  // signal and the resulting turn without aiming a second camera.
  const plaza = s.id === 'siam'
  const angles = plaza
    ? [-0.37, 0.37, -0.42, 0.42, -0.57, 0.57, -0.68, 0.68, -0.78, 0.78, -0.94, 0.94, -1.23, 1.23]
    : [-1.2, 1.2, -1.62, 1.62, -0.86, 0.86, -2, 2]
  for (const off of angles) {
    for (const d of s.story.gear === 'drone' ? [10, 7.5, 5, 3.6] : [13, 10, 7.5, 5]) {
      const q = forward(p, yaw + off, d)
      const [x0, z0, x1, z1] = s.plan.bounds
      if (
        q.x < x0 + 1 ||
        q.x > x1 - 1 ||
        q.z < z0 + 1 ||
        q.z > z1 - 1 ||
        s.blocks.some((b) => overlaps(q, b, 0.54))
      )
        continue
      if (
        !visible(
          p,
          q,
          s.blocks.filter((b) => b.h > 2.5),
          0.08
        )
      )
        continue
      // A wheeled decoy needs a clear strip of pavement all the way
      // from Mochi. A hand-cast signal can travel above low cover.
      if (s.story.gear === 'drone' && !visible(p, q, s.blocks, 0.268)) continue
      let score = gap(q, s.krit) * 0.43 + d * 0.28
      for (const h of weights) score += clamp((23 - gap(h.p, q)) * 0.16, 0, 2)
      if (s.id === 'field') score -= gap(q, s.boss) * 0.26
      if (plaza) {
        score += 4.6 - 8 * Math.abs(0.59 - Math.abs(off))
        score += visible(p, q, s.blocks, 0.18) ? 4.26 : 0
        if (Math.abs(q.x) < 4.8 && Math.abs(p.x) < 4.8) score -= 4
      }
      candidates.push({ q, score })
    }
  }
  return candidates.sort((a, b) => b.score - a.score)[0]?.q || point(p.x, p.z)
}
export function shout(s) {
  for (const h of s.enemies)
    if (hear(s, h, s.player, 23, 4.2, 'bark', 4)) {
      const d = gap(h, s.player)
      if (d < 3.35 && visible(h, s.player, s.blocks, 0.08)) {
        const u = unit(s.player, h)
        h.kx = u.x * 7
        h.kz = u.z * 7
        h.stagger = 1.16
        h.swing = 0
        h.mode = 'hunt'
      }
    }
}
export function patrol(s, dt) {
  const { player: p, krit: k, relaxed } = s
  const quiet = s.quiet && s.dash <= 0
  const padded = quiet && s.story.gear === 'pads'
  s.noise = s.dash > 0 ? 14 : p.speed > 0.23 ? (quiet ? (padded ? 0 : 1.76) : 8.45) : 0
  if (s.bark > 0.07) s.noise = 23
  const radius = relaxed ? 0.71 : 1
  s.danger = 0
  s.chasing = s.diverted = 0
  let closest = 1e4
  for (const h of s.enemies) {
    h.time -= dt
    h.nextGrowl -= dt
    h.refractory -= dt
    h.wind -= dt
    h.remember = Math.max(0, h.remember - dt)
    if (!h.remember) h.urge = 0
    const dp = gap(h, p),
      dk = gap(h, k),
      d = Math.min(dp, dk)
    closest = Math.min(d, closest)
    if (d < 7 && h.nextGrowl <= 0 && s.growl <= 0) {
      s.fx('rasp', h)
      h.nextGrowl = 4 + (h.id % 3)
      s.growl = 0.9
    }
    if (s.beacon && s.beacon.age > 0.7 && s.beacon.age < s.beacon.life)
      hear(s, h, s.beacon, s.beacon.drone ? 31 : 26, 0.73, 'beacon', 3)
    if (k.speed > 0.36) hear(s, h, k, (quiet ? (padded ? 1.46 : 1.93) : 7.46) * radius, 2.63, 'foot')
    if (s.noise && s.bark < 0.07) hear(s, h, p, s.noise * radius, 2.85, 'foot')
    // Only the last couple of metres are visual. A statue beyond cover is safe.
    const near = dp < dk ? p : k
    if (d < 1.46 * radius && visible(h, near, s.blocks, 0.12) && h.urge < 3)
      hear(s, h, near, 2.75, 1.36, 'reach', 2)
    if (h.mode === 'hunt' && h.remember <= 0) {
      h.mode = 'idle'
      h.time = 1.7
      h.focus = null
    }
    if (h.mode === 'swing') {
      h.swing -= dt
      drive(h, 0, 0, 0, dt, s.blocks)
      if (h.swing <= 0) {
        h.mode = 'hunt'
        if (gap(h, h.target) < 1.47 && visible(h, h.target, s.blocks, 0.06) && (h.target !== p || s.dash <= 0))
          s.hurt(h.target, h)
        h.refractory = 1.68
        h.stagger = 0.53
      }
    } else if (h.mode === 'hunt') {
      if (h.focus === 'beacon') s.diverted++
      else s.chasing++
      if (
        h.stagger <= 0 &&
        d < 1.08 &&
        h.refractory <= 0 &&
        visible(h, near, s.blocks, 0.1) &&
        h.focus !== 'beacon'
      ) {
        h.mode = 'swing'
        h.swing = relaxed ? 0.73 : 0.43
        h.target = near
        h.a = direction(h, near)
        s.fx('snarl', h)
      }
      if (h.wind > 0 && h.focus === 'beacon') h.a += delta(h.a, direction(h, h.mark)) * (1 - Math.exp(-dt * 12))
      followPath(
        h,
        h.mark,
        h.wind > 0
          ? 0.26
          : h.pace * (h.focus === 'beacon' ? 1.28 : 1) * (relaxed ? 0.74 : s.id === 'motorway' ? 0.84 : 1),
        dt,
        s,
        0.18
      )
    } else {
      if (h.time <= 0) {
        h.time = h.mode === 'idle' ? 3.1 : 3.3 + (h.id % 3)
        if (h.mode === 'idle') {
          h.mode = 'walk'
          h.there = !h.there
        } else h.mode = 'idle'
      }
      if (h.mode === 'walk') followPath(h, h.there ? h.patrol : h.home, 0.47, dt, s, 0.35)
      else {
        drive(h, 0, 0, 0, dt, s.blocks)
        h.a += dt * 0.18 * Math.sin(h.id + s.time)
      }
    }
    let threat =
      (h.mode === 'swing' ? 1 : h.mode === 'hunt' ? (h.focus === 'beacon' ? 0.16 : 0.89) : 0.36) *
      clamp(1.25 - d / 16)
    s.danger = Math.max(s.danger, threat)
    // Keep a pack from collapsing into a single model at the sound.
    for (const other of s.enemies) {
      if (other === h) break
      const sep = gap(h, other)
      if (sep < 0.76) {
        const v = sep < 0.0001 ? point(0, 1) : unit(other, h)
        const mag = (0.76 - sep) * 0.44
        slide(h, v.x * mag, v.z * mag, s.blocks)
        slide(other, -v.x * mag, -v.z * mag, s.blocks)
      }
    }
    if (d < 0.69 && s.dash <= 0) {
      const v = unit(near, h)
      slide(h, v.x * (0.69 - d), v.z * (0.69 - d), s.blocks)
    }
    if (h.stagger > 0) h.a += delta(h.a, direction(h, p)) * dt * 5
  }
  s.nearest = closest
}
