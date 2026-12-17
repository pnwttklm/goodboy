import { T, add, glow, ring, ball, node, flat, PI, sin, cos, clamp } from '../stage.js'
import { scentTrail } from '../siriraj.js'
import { booth } from './gear.js'
import { incline, rescueGuide, gadget } from './props.js'
import { signal } from './signal.js'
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
  const flare = ['siam', 'field'].includes(s.id) ? signal(marks, s) : null
  const carried = new Map(),
    nozzles = []
  function fitGear(item) {
    if (item.key === 'pads') {
      // Individual boots share model data and follow the same articulated
      // toes as the animated paw contacts, including when sniffing.
      return mochi.limbs.map(({ paw, front, side }) => {
        const boot = gadget(paw, item.id, 0.188)
        boot.scale.set(1, 0.96, 1.43)
        boot.position.set(0.006 * side, front ? -0.071 : -0.069, front ? 0.041 : 0.04)
        boot.rotation.y = PI * 0.5
        return boot
      })
    }
    if (item.key === 'dash') {
      const vest = node(mochi.harness, 0.008, -0.118, -0.162)
      const suit = gadget(vest, item.id, 0.466)
      suit.position.y = -0.219
      vest.rotation.x = -0.77
      // Twin lights under the ends of the tubes follow shoulder roll.
      for (const d of [-1, 1]) {
        const outlet = node(mochi.harness, d * 0.185 + 0.008, -0.081, -0.372)
        glow(outlet, 0x3da9ff, 0, 0, -0.02, 0.32, 0.29, 0.81)
        ball(outlet, flat(0xbcfaff), 0, 0, -0.012, 0.022, 0.022, 0.063)
        for (let i = 0; i < 4; i++)
          glow(
            outlet,
            i ? 0xff854d : 0x58ccff,
            0,
            0,
            -0.071 - i * 0.068,
            0.18 - i * 0.024,
            0.13,
            0.77 - i * 0.156
          )
        nozzles.push(outlet)
      }
      return [vest]
    }
    const rover = gadget(mochi.harness, item.id, 0.248)
    rover.position.set(0.012, -0.032, -0.129)
    rover.rotation.y = PI
    return [rover]
  }
  function equip(key) {
    if (key && !carried.has(key) && ['cloud', 'siam', 'yaowarat', 'field'].includes(s.id)) {
      const item = booth(key)
      if (item) carried.set(key, fitGear(item))
    }
    for (const [slot, pieces] of carried) for (const p of pieces) p.visible = slot === key
  }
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
    for (const m of nozzles) {
      m.visible = s.story.gear === 'dash' && s.dash > 0 && !cinematic
      m.scale.z = clamp(s.dash * 6) * (0.83 + 0.22 * sin(t * 42))
    }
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
    flare?.(t, b)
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
