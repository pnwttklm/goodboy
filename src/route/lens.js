import { V, clamp, PI, sin, cos, mix } from '../stage.js'
import { damp, delta } from '../math.js'
import { angleTo } from '../lanes.js'
import { gap, lineHit, point, visible } from './paths.js'
import { incline } from './props.js'

export function lens(view, s, g) {
  let heading = 0,
    pitch = 0,
    zoom = 0,
    manual = 0,
    turn = null,
    previous = null
  const center = new V(),
    eye = new V()
  let nextGuide = 0
  let length = 1,
    shoulder = 0,
    framing = 0
  function focus(instant = false, held = false) {
    const goal = s.goal[1]
    if (held && gap(s.player, goal) < 1.35) {
      turn = null
      return
    }
    const path = s.phase === 'lure' || s.phase === 'pack' ? [s.player, goal] : s.path(s.player, goal)
    const first = path.slice(1).find((q) => gap(q, s.player) > (held ? 0.31 : 0.83)) || goal
    turn = angleTo(s.player, first)
    if (instant) {
      heading = turn
      manual = 0
      turn = null
      previous = null
      pitch = 0
      length = 1
    }
  }
  function drag(dx, dy) {
    heading -= dx * 0.00675
    pitch = clamp(pitch - dy * 0.0045, -0.75, 1.87)
    manual = s.time + 3.08
    turn = null
  }
  function update(dt, m) {
    const p = s.player,
      k = s.krit,
      narrow = view.cam.aspect < 0.9
    const arena = s.id === 'field' && s.active && s.phase !== 'home'
    // Hold Q (or Face) to keep looking along the current route. This
    // changes only the camera. W, turning, item use and dodges stay live.
    if (m.guide && !arena && s.time >= nextGuide && !m.turn) {
      nextGuide = s.time + 0.085
      focus(false, true)
    } else if (!m.guide) nextGuide = 0
    if (m.turn) {
      heading += m.turn * dt * 2.61
      manual = s.time + 2.1
      turn = null
    }
    if (Number.isFinite(m.look)) {
      const d = delta(heading, m.look)
      heading += d * (1 - Math.exp(-dt * (g.options.reduced ? 4.6 : 6.6)))
      turn = null
    } else if (turn !== null) {
      const d = delta(heading, turn)
      heading += d * (1 - Math.exp(-11 * dt))
      if (Math.abs(d) < 0.008) turn = null
    } else if (arena && s.time > manual) {
      const goal = s.boss
      const diff = delta(heading, angleTo(p, goal))
      const track = s.boss.move === 'charge' || s.boss.move === 'opening'
      const speed = g.options.reduced ? 2.72 : track ? 8.16 : s.phase === 'pack' ? 4.24 : 2.08
      heading += diff * (1 - Math.exp(-dt * speed))
    }
    // A pivoting boom follows actual planted height on the ramps. Low cover
    // lifts the lens. High walls shorten the boom at the first intersection.
    const n = sin(heading),
      c = cos(heading)
    const height = s.height(p.x, p.z)
    const normal = incline(s.plan, p.x, p.z, 1.84)
    const right = (k.x - p.x) * c + (k.z - p.z) * n
    const tail = (p.x - k.x) * n + (k.z - p.z) * c
    const tracking = s.linked && !arena && tail > 0 && tail < 4.5
    const want = tracking ? (right < -0.34 ? 1 : -1) * (0.64 + 0.7 * clamp(1 - Math.abs(right) * 1.6)) : -0.24
    const aim = tracking ? clamp(right * 0.52, -0.63, 0.63) : 0
    shoulder = previous ? damp(shoulder, want, 7, dt) : want
    framing = previous ? damp(framing, aim, 6, dt) : aim
    const threat = arena ? clamp((10 - gap(p, s.boss)) * 0.13) : 0
    const close = arena ? clamp((4.3 - gap(p, s.boss)) * 0.38) : 0
    const high = arena ? clamp((s.boss.altitude || 0) * 0.25) : 0
    const pressure =
      arena && s.boss.move === 'brace' ? clamp(s.boss.modeTime * 3.45) * clamp((s.boss.timer + 0.08) * 2.42) : 0
    const impact = arena && s.impact && !g.options.reduced ? clamp(1 - (s.time - s.impact.time) * 1.46) ** 2 : 0
    const back =
      (arena ? (narrow ? 5.64 : 4.26) + threat * 1.31 + high * 0.66 + pressure * 0.34 : narrow ? 4.09 : 3.56) +
      zoom
    const side = arena ? -0.36 : shoulder
    const baseY =
      (arena ? (narrow ? 2.42 : 1.82) + 0.38 * threat + 0.36 * pressure - 0.13 * high : narrow ? 2.14 : 1.58) +
      pitch +
      zoom * 0.42
    const q = point(p.x - n * back + c * side, p.z + c * back + n * side)
    let stop = 1,
      rise = 0
    for (const b of s.blocks) {
      if (s.id === 'field' && (b.kind === 'bell' || b.kind === 'edge')) continue
      const d = lineHit(p, q, b, 0.183)
      if (!Number.isFinite(d) || d > 1) continue
      const h = b.h + s.height(b.x, b.z) - height
      const required = h + 0.21 - mix(0.58, baseY, d)
      if (required <= 0) continue
      if (h < 2.22 && d > 0.11) rise = Math.max(rise, Math.min(1.98, required / (0.33 + d)))
      else stop = Math.min(stop, Math.max(0.075, d - 0.038))
    }
    length = stop < length || !previous ? stop : damp(length, stop, 6, dt)
    const distance = length * back,
      short = 1 - length
    let ex = p.x - n * distance + c * side * length,
      ez = p.z + c * distance + n * side * length
    const lookingAtKrit = gap(k, { x: ex, z: ez }) < 1.08 && Math.abs(s.height(k.x, k.z) - height) < 2
    const floor = s.height(ex, ez)
    let ey = Math.max(floor + 0.57, height + baseY + rise + short * 0.91 - 0.54 * normal * c)
    if (s.id === 'cloud' && p.z < -59) ey = Math.min(27.14, ey)
    if (s.id === 'park') ey = Math.min(ey, 2.68)
    if (lookingAtKrit) ey = Math.max(ey, height + 2.08)
    const look = arena ? 2.08 : 1.6
    // Follow the light a little without changing WASD heading. Any
    // manual camera input or reduced motion takes priority.
    const b = s.id === 'siam' && s.beacon
    const pull =
      b && !g.options.reduced && (g.presenter || manual <= s.time)
        ? clamp(b.age * 2.13) * clamp((2.64 - b.age) / 0.96) * clamp((p.z - b.z + 2) * 0.29)
        : 0
    const focusLight = pull * (g.presenter ? 0.26 : narrow ? 0.2 : 0.095)
    const cx = p.x + n * (look * length) + c * framing,
      cz = p.z - c * (look * length) + n * framing
    const cy =
      height +
      0.744 -
      pitch * 0.66 +
      (arena ? 0.14 + 0.33 * threat + 0.62 * close + 2.37 * high : 0) +
      normal * c * look
    const snap = !previous || Math.hypot(p.x - previous.x, p.z - previous.z) > 3 || dt === 0
    // XZ is deliberately direct for cursor motion. Only the terrain and
    // obstacle response have damping, so changing direction never drags.
    eye.set(ex, snap ? ey : damp(eye.y, ey, 13, dt), ez)
    center.set(cx, snap ? cy : damp(center.y, cy, 21, dt), cz)
    if (focusLight > 0) {
      center.x += clamp((b.x - p.x) * focusLight, -1.84, 1.84)
      center.y += focusLight * (1.14 + 0.46 * sin(PI * clamp(b.age / 0.7)))
    }
    // Briefly follow the falling gold without changing the walking direction.
    if (s.scareAt != null && !g.options.reduced && (g.presenter || manual <= s.time) && c > 0.59 && p.z > 8) {
      const dt = s.time - s.scareAt
      const wide = g.presenter || narrow
      const look = clamp(dt * 2.43) * clamp((2.04 - dt) * 1.64)
      center.x += clamp((-5.1 - p.x) * (wide ? 0.44 : 0.26), -1.95, 1.95) * look
      center.y -= 0.076 * look
    }
    previous = point(p.x, p.z)
    if (arena && !g.options.reduced && manual <= s.time) {
      const sideOfBoss = clamp((s.boss.x - p.x) * c + (s.boss.z - p.z) * n, -6, 6)
      center.x += sideOfBoss * 0.16 * c
      center.z += sideOfBoss * 0.16 * n
    }
    const shake = g.options.reduced ? 0 : s.rumble ** 2 * (arena ? 0.072 : 0.11) + impact * 0.092
    view.frame(
      [eye.x + shake * cos(s.time * 109), eye.y + shake * sin(s.time * 83), eye.z],
      center.toArray(),
      (arena ? 58.5 + 3.34 * threat + high * 12.3 + close * 2.8 + impact * 5.2 : 54) +
        short * 9 +
        pull * 5.4 +
        (!g.options.reduced && s.dash > 0 ? sin(PI * clamp(s.dash / 0.39)) * 4 : 0)
    )
    const qk = view.project(k, height + 0.91)
    const qp = view.project(p, height + 0.48)
    const between = (p.x - k.x) * n + (k.z - p.z) * c
    return (
      between > 0 &&
      gap(k, p) < back + 0.12 &&
      !qk.behind &&
      Math.abs(qk.x - qp.x) < Math.min(0.26, 0.129 / view.cam.aspect) &&
      Math.abs(qk.y - qp.y) < 0.244
    )
  }
  return {
    drag,
    focus,
    update,
    get yaw() {
      return heading
    },
    zoom(by) {
      zoom = clamp(zoom + by * 0.48, -1.14, 2.18)
    },
  }
}

// Bend a physical leash over the same obstacle corners used by Krit's feet.
// For unobstructed stretches the shared stage tether is cheaper.
export function curvedLead(view, s) {
  const a = new V(),
    b = new V(),
    v = new V()
  const group = view.krit.root
  // Feather Krit only during direct camera overlap.
  const skins = new Map()
  group.traverse((o) => {
    if (!o.isMesh) return
    if (!skins.has(o.material)) skins.set(o.material, o.material.clone())
    o.material = skins.get(o.material)
  })
  let fade = 1
  return (dt, occluded) => {
    const old = fade
    fade = dt === 0 ? 1 : damp(fade, occluded ? 0.19 : 1, 20, dt)
    if (fade > 0.985) fade = 1
    if (old !== fade)
      for (const m of skins.values()) {
        // A dithered cut-out keeps the far side of the same mesh hidden.
        m.alphaHash = fade < 1
        if ((old === 1) !== (fade === 1)) m.needsUpdate = true
        m.opacity = fade
      }
    if (!dt) return null
    if (!s.linked) return null
    const p = s.player,
      k = s.krit
    if (visible(p, k, s.blocks, 0.09)) return true
    view.mochi.harness.getWorldPosition(a)
    view.krit.hand.getWorldPosition(b)
    const path = s.path(p, k, 0.2)
    if (path.length <= 2) return true
    const bend = path.slice(1, -1).map((q) => v.set(q.x, s.height(q.x, q.z) + 0.67, q.z).clone())
    return bend
  }
}
