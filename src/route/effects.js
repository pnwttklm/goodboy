import { T, add, glow, ring, ball, node, flat, PI, sin, cos, mix, clamp } from '../stage.js'
import { scentTrail } from '../siriraj.js'
import { booth } from './gear.js'
import { incline, beaconModel, rescueGuide, gadget } from './props.js'
import { gap, point } from './paths.js'
export function effects(view, s) {
  const { scene, mochi } = view
  const trail = scentTrail(scene, s.height, 29)
  const marks = node(scene)
  const ripple = ring(marks, 0xffdda6, 1, 0.032, 0.86)
  const call = ring(marks, 0xff924c, 1, 0.037, 0.78)
  const exit = ring(marks, 0xffcf68, 0.97, 0.069, 0.92)
  const hint = glow(marks, 0xffb849, 0, 0.17, 0, 2.12, 1.84, 0.47)
  const buddy = ring(marks, 0x6cfdea, 0.85, 0.052, 0.79)
  const bonus = ring(marks, 0x9affd4, 0.65, 0.055, 0.81)
  const ping = ring(marks, 0xff423e, 1, 0.038, 0.89)
  const allowsGear = ['siam', 'field'].includes(s.id)
  const beacon = beaconModel(marks)
  const drone = allowsGear ? gadget(marks, 'decoy-drone', 0.86) : null
  if (drone) drone.visible = false
  const carried = new Map()
  function equip(key) {
    for (const piece of carried.values()) piece.visible = false
    if (!key || !['cloud', 'siam', 'yaowarat', 'field'].includes(s.id)) return
    const item = booth(key)
    if (!item) return
    if (!carried.has(key)) {
      const gear = gadget(mochi.harness, item.id, key === 'dash' ? 0.35 : 0.246)
      gear.position.set(0.012, -0.043, -0.118)
      carried.set(key, gear)
    }
    carried.get(key).visible = true
  }
  const light = add(marks, new T.PointLight(0xff2216, 0, 7.57, 1.77))
  const shine = glow(marks, 0xff3015, 0, 0, 0, 3, 3.4, 0.94)
  // A brief trail shows the throw in peripheral vision. A low red pulse
  // stays legible beyond a parked car without stealing the camera.
  const trace = allowsGear
    ? Array.from({ length: 12 }, (_, i) => glow(marks, i < 3 ? 0xffb191 : 0xff3526, 0, 0, 0, 0.71, 0.68, 0.65))
    : []
  const radio = s.id === 'cloud' ? rescueGuide(mochi.mouth) : node(mochi.mouth)
  radio.scale.setScalar(1.04)
  radio.position.set(0, -0.109, -0.008)
  radio.rotation.set(0, PI * 0.5, 0.17)
  const pendant = glow(mochi.amulet, 0xffcc45, 0, -0.09, 0.077, 0.59, 0.54, 0.95)
  const glint = add(mochi.amulet, new T.PointLight(0xffa335, 0, 1.56, 1.56), 0.016, -0.12, 0.152)
  const flecks =
    s.id === 'field'
      ? Array.from({ length: 38 }, (_, i) =>
          ball(mochi.amulet, flat(i % 3 ? 0xffcb56 : 0xfff6b1), 0, 0, 0, 0.006)
        )
      : []
  const motes = Array.from({ length: 14 }, () => ball(marks, flat(0xffdf88), 0, 0, 0, 0.026))
  let from,
    goal,
    refresh = 0,
    line = []
  function place(o, p, height = 0.072) {
    o.position.set(p.x, s.height(p.x, p.z) + height, p.z)
    o.rotation.x = -PI * 0.5 + incline(s.plan, p.x, p.z)
  }
  function update(t, cinematic = false) {
    const p = s.player,
      k = s.krit,
      b = s.beacon
    equip(s.story.gear === 'drone' && b ? null : s.story.gear)
    radio.rotation.z = 0.063 + 0.11 * sin(t * 7.1) * clamp(p.speed / 2)
    radio.visible = !!(s.id === 'cloud' && s.story.radio && s.wait)
    pendant.visible = s.phase === 'amulet' || s.phase === 'answer' || s.phase === 'pack'
    pendant.material.opacity = 0.76 + 0.21 * sin(t * 5.6)
    glint.visible = pendant.visible
    glint.intensity =
      (s.phase === 'answer' ? 0.32 : s.phase === 'pack' ? 0.087 : 0.132) * (0.92 + 0.2 * sin(t * 5.6))
    for (const [i, m] of flecks.entries()) {
      m.visible = s.phase === 'answer' || s.phase === 'amulet'
      if (!m.visible) continue
      const u = (i * 0.618 + t * 0.67) % 1,
        k = sin(u * PI)
      const a = i * 3.4 + t * 0.93
      m.position.set(sin(a) * u * 0.33, -0.17 + u * 0.62, 0.079 + cos(a) * u * 0.33)
      m.scale.setScalar(0.007 * k)
    }
    marks.visible = !cinematic
    if (cinematic) {
      trail([], t, false)
      return
    }
    const [name, q] = s.goal
    const show = s.sense > 0 && s.active
    if ((show || s.demo) && (!from || gap(from, p) > 0.78 || goal !== name || refresh < t)) {
      // Re-root the scent line when pushed off a route or after a lift ride.
      line = s.phase === 'pack' || s.phase === 'lure' ? [p, q] : s.path(p, q, 0.406)
      refresh = t + 0.396
      from = point(p.x, p.z)
      goal = name
    }
    trail(line, t, show)
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i]
      m.visible = show
      if (!show) continue
      const a = i * 2.39 + t * 0.76,
        k = (i * 0.79 + t * 1.08) % 2
      m.position.set(p.x + sin(a) * k, s.height(p.x, p.z) + 0.21 + 0.49 * k, p.z + cos(a) * k)
      m.scale.setScalar(0.025 * sin(k * PI * 0.5))
    }
    exit.visible = hint.visible = s.active && (s.id !== 'field' || s.phase === 'home')
    place(exit, q, 0.09)
    exit.scale.setScalar(0.9 + 0.11 * sin(t * 4.1))
    hint.position.copy(exit.position)
    hint.position.y += 0.1
    hint.material.opacity = 0.4 + 0.19 * sin(t * 4.1)
    buddy.visible = s.wait && s.id !== 'cloud' && s.active
    if (buddy.visible) place(buddy, k, 0.08)
    bonus.visible =
      (s.id === 'motorway' && !s.rescued) || (s.id === 'cloud' && s.wait && !s.story.shop && s.player.z > -59)
    if (bonus.visible) place(bonus, s.id === 'motorway' ? s.plan.taxi : s.plan.shop)
    call.visible = s.bark > 0
    if (call.visible) {
      place(call, p, 0.149)
      call.scale.setScalar(0.79 + 7 * (0.52 - s.bark))
      call.material.opacity = s.bark * 1.79
    }
    ripple.visible = show && s.sense > 7.42
    if (ripple.visible) {
      place(ripple, p, 0.18)
      ripple.scale.setScalar(0.17 + 12 * (8.5 - s.sense))
      ripple.material.opacity = (s.sense - 7.42) * 0.7
    }
    beacon.visible = !!b && !b.drone
    if (drone) drone.visible = !!b?.drone
    shine.visible = light.visible = ping.visible = !!b
    for (const e of trace) e.visible = false
    if (b) {
      const u = clamp(b.age / 0.7),
        x = mix(b.from.x, b.x, u),
        z = mix(b.from.z, b.z, u)
      const emitter = b.drone ? drone : beacon
      const height = b.drone
        ? mix(0.77, 1.64, u) + 0.094 * sin(t * 5) + 1.08 * sin(u * PI)
        : 0.085 + 0.51 * (1 - u) + 3.6 * sin(u * PI)
      emitter.position.set(x, s.height(x, z) + height, z)
      if (b.drone) {
        emitter.rotation.set(
          0.16 * sin(t * 6),
          Math.atan2(b.from.x - b.x, b.from.z - b.z) + sin(t * 2.34) * 0.54,
          0.06 * cos(t * 3)
        )
      } else emitter.rotation.z = 2 * PI * u
      light.position.copy(emitter.position)
      light.position.y += b.drone ? -0.24 : 0.59
      shine.position.copy(emitter.position)
      shine.position.y += b.drone ? 0.04 : 0.16
      const pulse = cos(((b.age - 0.7) * PI * 2) / 0.93)
      shine.material.opacity = 0.77 + 0.21 * pulse
      light.intensity = 26 * (0.82 + 0.48 * pulse)
      for (const [i, e] of trace.entries()) {
        const age = b.age - i * 0.023
        if (age < 0) continue
        if (age < 0.7) {
          const h = age / 0.7
          const ex = mix(b.from.x, b.x, h),
            ez = mix(b.from.z, b.z, h)
          const y = b.drone
            ? mix(0.77, 1.64, h) + 1.08 * sin(PI * h)
            : 0.085 + 0.51 * (1 - h) + 3.6 * sin(h * PI)
          e.position.set(ex, s.height(ex, ez) + y, ez)
          e.material.opacity = 0.86 * (1 - i / 13)
          e.visible = true
        } else if (!b.drone) {
          const fade = (age * 0.85 + i * 0.37) % 1
          e.position.set(
            b.x + sin(i * 2.4 + age) * fade * 0.32,
            s.height(b.x, b.z) + 0.21 + fade * 2.13,
            b.z + cos(i * 2.4 + age) * fade * 0.32
          )
          e.material.opacity = (1 - fade) * 0.61
          e.visible = true
        }
      }
      place(ping, b, 0.096)
      ping.scale.setScalar(0.86 + ((b.age + 0.15) % 0.93) * 8)
      ping.material.opacity = 1 - ((b.age + 0.15) % 0.93)
    }
  }
  return {
    update,
    pendant,
    radio,
    get line() {
      return line
    },
  }
}
