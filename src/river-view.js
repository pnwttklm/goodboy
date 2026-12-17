import * as T from 'three'
import { surface, fit } from './surface.js'
import { photograph } from './photography.js'
import { canal } from './canal.js'
import { riverside } from './riverside.js'
import { longtail } from './longtail.js'
import { puppy } from './rescue.js'
import { dog, human } from './people.js'
import { box, node } from './world.js'
import { vehicle } from './vehicles.js'
import { clamp, dist, cos, sin } from './sim.js'
import { destination, stops, docking } from './flood.js'
const pi = Math.PI,
  ta = 2 * pi,
  V = T.Vector3
const unit = (t) => clamp(t, 0, 1),
  ease = (t) => ((t = unit(t)), t * t * (3 - 2 * t))
const paint = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.76 })
const glow = (c) => new T.MeshBasicMaterial({ color: c })
function hoop(scene, r, t, color) {
  const o = new T.Mesh(new T.TorusGeometry(r, t, 6, 40), color)
  scene.add(o)
  o.rotation.x = -pi / 2
  return o
}
function flotation(scene) {
  let g = node(scene)
  hoop(g, 0.403, 0.113, paint(0xfc501b))
  for (let i = 0; i < 4; i++) {
    let r = (i * pi) / 2 + pi / 4
    box(g, 0xf9f2d8, cos(r) * 0.403, 0, sin(r) * 0.403, 0.224, 0.217, 0.142, -r)
  }
  hoop(g, 0.526, 0.014, paint(0xf1deaa))
  return g
}
function rope(scene, n, w, color) {
  const str = node(scene),
    parts = Array.from({ length: n }, () => box(str, color, 0, 0, 0, w, w, 1)),
    v = new V(),
    u = new V()
  return (a, b, sag = 0.09) => {
    str.visible = !!a
    if (!a) return
    u.copy(a)
    for (let i = 0; i < n; i++) {
      let f = (i + 1) / n,
        o = parts[i]
      v.lerpVectors(a, b, f)
      v.y = Math.max(0.07, v.y - sag * sin(f * pi))
      o.position.lerpVectors(u, v, 0.5)
      o.scale.z = u.distanceTo(v) + 0.004
      o.lookAt(v)
      u.copy(v)
    }
  }
}
function wreckage(scene) {
  // The half-submerged street vehicles connect the canal to the first journey.
  for (let [x, z, kind, a] of [
    [-10.58, -4, 'taxi', 0.25],
    [10.73, -14, 'tuktuk', -0.32],
    [-10.5, -34, 'pickup', 0.04],
    [10.62, -49, 'taxi', 0.47],
  ]) {
    const v = vehicle(scene, kind, 0x824233, true)
    v.position.set(x, -0.89, z)
    v.rotation.set(0.08, a, -Math.sign(x) * 0.27)
  }
  let seed = 615
  const rand = () => (seed = (Math.imul(seed, 214013) + 2531011) >>> 0) / 4294967296
  const leafy = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), paint(0xffffff), 330)
  const cursor = new T.Object3D(),
    c = new T.Color()
  for (let j = 0; j < 33; j++) {
    let x = (rand() > 0.5 ? 1 : -1) * (9.9 + rand() * 1.45),
      z = rand() * 90 - 63
    for (let i = 0; i < 10; i++) {
      cursor.position.set(x + (rand() - 0.5) * 1.24, 0.018 + rand() * 0.072, z + rand() * 2.6)
      cursor.rotation.set(rand() * 0.7, rand() * ta, rand() * 0.5)
      cursor.scale.set(0.12 + rand() * 0.16, 0.033, 0.11 + rand() * 0.13)
      cursor.updateMatrix()
      leafy.setMatrixAt(j * 10 + i, cursor.matrix)
      leafy.setColorAt(j * 10 + i, c.setHex([0x526442, 0x7d8647, 0x3f5744, 0x9f9860][i % 4]))
    }
  }
  scene.add(leafy)
}
function debris(scene, h) {
  const g = node(scene)
  if (h.type === 'log') {
    for (let i = -1; i < 2; i++) {
      const b = new T.Mesh(
        new T.CylinderGeometry(0.145, 0.14, h.w - 0.12 * i, 9),
        paint(i ? 0x7e502c : 0xc18b45)
      )
      b.position.set(0, 0.02, i * 0.265)
      b.rotation.z = pi / 2
      g.add(b)
    }
    for (let i of [-1, 1]) {
      box(g, 0x3d2b20, i * h.w * 0.31, 0, 0, 0.16, 0.38, 0.88)
      box(g, glow(0xffb631), i * h.w * 0.31, 0.015, 0, 0.085, 0.39, 0.902)
    }
  } else if (h.type === 'barrel') {
    const b = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 1.34, 12), paint(0x006e81))
    b.rotation.z = pi / 2
    g.add(b)
    for (let i of [-1, 1]) {
      let o = hoop(g, 0.446, 0.045, glow(0xff922e))
      o.rotation.y = pi / 2
      o.rotation.x = 0
      o.position.x = i * 0.44
    }
  } else {
    box(g, 0x775137, 0, 0, 0, 1.32, 0.88, 0.98)
    for (let i of [-1, 1]) {
      box(g, 0xba8050, i * 0.6, 0, 0, 0.13, 0.97, 1.05)
      box(g, 0x563820, 0, i * 0.39, 0, 1.39, 0.125, 1.045)
      box(g, 0xffb54c, i * 0.41, 0, 0, 0.055, 0.979, 1.06)
    }
    for (let d of [-1, 1]) box(g, 0xdba766, 0, 0, d * 0.51, 1.24, 0.13, 0.07).rotation.z = d * 0.54
  }
  const warn = hoop(g, 0.88, 0.021, glow(0xff6031))
  warn.position.y = 0.14
  warn.scale.set(h.w * 0.82, 0.95, 1)
  return { g, warn }
}
export function createRiver() {
  const renderer = surface(),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.074, 200)
  scene.fog = new T.Fog(0xddac95, 24, 144)
  let sky = new T.HemisphereLight(0xffdfc7, 0x9ab8c1, 1.84),
    sun = new T.DirectionalLight(0xffbe81, 3.13)
  sun.position.set(-14, 15, -35)
  scene.userData.optics = { sun: sun.position, punch: 0.46 }
  scene.add(sky, sun)
  const rim = new T.DirectionalLight(0xffedce, 1.07)
  rim.position.set(5, 8, 13)
  scene.add(rim)
  const landscape = riverside(scene),
    river = canal(scene, document.getElementById('sky'))
  wreckage(scene)
  const long = longtail(scene),
    deck = long.root,
    krit = human(deck),
    mochi = dog(scene)
  const deckPup = node(deck, -0.12, 0.71, -1.04),
    mali = puppy(deckPup)
  // Give Mali a step above the gunwale so she can watch Mochi from both sides.
  box(deck, 0x9e6033, -0.12, 0.575, -1.04, 0.78, 0.25, 0.69)
  box(deck, 0xc1854e, -0.12, 0.695, -1.04, 0.82, 0.03, 0.72)
  const pupState = {
    player: { x: 0, z: 0 },
    crate: { x: 55, z: 0 },
    puppy: { x: 0, z: 0, a: pi, speed: 0 },
    rescued: true,
  }
  const folk = ['civilian', 'survivor', 'krit'].map((variant, i) => {
    const person = human(scene, variant)
    return person
  })
  const ring = flotation(scene),
    tether = rope(scene, 10, 0.032, glow(0xffbe4a)),
    winch = rope(scene, 20, 0.029, glow(0xffdf90))
  const snag = rope(scene, 9, 0.052, paint(0x4d3625))
  const buoy = node(scene, -9.2, 0, -50.3)
  box(buoy, 0x49301e, 0, 0.18, 0, 0.29, 1.83, 0.28)
  for (let i = 0; i < 2; i++) box(buoy, 0xe6c388, 0, 0.78 + i * 0.19, 0, 0.32, 0.102, 0.32)
  const waves = Array.from({ length: 3 }, (_, i) => {
    const o = hoop(
      scene,
      1,
      0.009,
      new T.MeshBasicMaterial({ color: i === 2 ? 0x87fcee : 0xffde77, transparent: true, depthWrite: false })
    )
    return o
  })
  const debrisGroup = node(scene),
    cache = new Map()
  const mooring = new V(),
    A = new V(),
    B = new V(),
    focus = new V(),
    v = new V(),
    tmp = new V()
  const trace = Array.from({ length: 25 }, () => {
    let o = hoop(scene, 0.108, 0.027, glow(0x82ffde))
    return o
  })
  let time = 0,
    lastState = null,
    offset = 0,
    cin = 0
  function resize() {
    fit(cam)
    renderer.setClearColor(0x111015, 0)
  }
  resize()
  function draw(s, dt, yaw, pitch) {
    time += dt
    if (lastState !== s) {
      lastState = s
      offset = cin = 0
    }
    const p = s.player,
      b = s.boat,
      q = destination(s),
      u = s.person
    const transit = s.phase === 'sail',
      end = s.phase === 'end',
      haul = s.phase === 'haul',
      tow = s.phase === 'tow'
    const aboard = transit || end || s.inFilm,
      linked = tow || s.phase === 'snag' || haul
    const deckTurn = transit ? Math.sign(b.x - stops[s.saved - 1].x) * -0.41 * sin((pi * s.age) / 4.5) : 0
    const bob = sin(time * 2.28) * 0.028
    deck.position.set(b.x, bob + (s.swell || 0) * 0.33, b.z)
    deck.rotation.set(0.012 * cos(time * 1.77), deckTurn, 0.016 * sin(time * 2.05) + (s.swell || 0) * 0.32)
    long.update(time, b.speed)
    landscape.update(time)
    krit.root.visible = s.saved !== 2 || transit || !!s.inFilm
    const fall = s.fall || 0
    krit.root.position.set(0.42 + fall * 1.85, 0.45 - 1.94 * fall * fall, -1.72 + fall * 0.4)
    krit.root.rotation.z = -fall * 1.44
    krit.root.rotation.y = end ? -1.72 : transit ? pi : Math.atan2(p.x - b.x - 0.42, p.z - b.z + 1.72)
    krit.update(
      time,
      0,
      fall > 0.02 ? 'wave' : end ? 'pet' : s.pull > 0 || haul ? 'comfort' : s.cue > 0 ? 'wave' : 'idle'
    )
    deckPup.visible = s.hasMali
    if (s.hasMali) {
      pupState.puppy.a = transit
        ? pi + 0.25 * sin(time)
        : end
          ? pi
          : Math.atan2(p.x - b.x + 0.12, p.z - b.z + 1.04)
      deckPup.position.y = 0.71 + (s.pupSave > 0 || s.perfect > 0 ? 0.17 * Math.max(0, sin(time * 13)) : 0)
      mali(pupState, time, dt, 1)
    }
    deck.updateMatrixWorld(true)
    function deckAt(x, z) {
      return deck.localToWorld(new V(x, 0.45, z))
    }
    const boarding = haul ? ease((s.age - 0.72) / 1.04) : 0
    let dogPos = new V(p.x, -0.43 + 0.021 * sin(time * 5.75), p.z)
    if (aboard || boarding > 0) {
      dogPos.lerp(deckAt(-0.37, -1.95), aboard ? 1 : boarding)
      dogPos.y += 0.62 * sin(pi * boarding)
    }
    const lift = s.boost > 0 ? 0.32 * sin((s.boost / 0.62) * pi) : 0
    dogPos.y += lift
    mochi.root.position.copy(dogPos)
    mochi.root.rotation.y = s.inFilm ? 1.58 : end ? 1.32 : transit ? pi + deckTurn : p.a
    mochi.update(
      time,
      p.speed,
      s.inFilm
        ? 'listen'
        : aboard || boarding > 0.8
          ? 'wag'
          : s.bark > 0.52
            ? 'swimBark'
            : s.boost > 0
              ? 'swimDash'
              : linked
                ? 'tow'
                : 'swim'
    )
    ring.visible = !aboard && boarding < 0.48
    let buoyY = 0.055 + sin(time * 3.3) * 0.036
    ring.position.set(u.x, buoyY, u.z)
    ring.rotation.y = u.a
    ring.rotation.z = 0.06 * sin(time * 2.7)
    for (let i = 0; i < folk.length; i++) {
      const h = folk[i],
        prior = i < s.saved,
        active = i === s.saved && !aboard
      h.root.visible = i === 2 ? active : prior || active
      if (!h.root.visible) continue
      let seat = deckAt(i === 1 ? -0.55 : i === 2 ? 0.42 : 0.51, i === 2 ? -1.72 : -0.31)
      if (prior) {
        h.root.position.copy(seat)
        h.root.rotation.y = pi + (i % 2 ? -0.64 : 0.64) + deckTurn
        h.update(time, 0, end ? 'wave' : 'idle')
      } else {
        h.root.position.set(u.x, buoyY - 1.09, u.z).lerp(seat, boarding)
        h.root.position.y += 0.4 * sin(pi * boarding)
        h.root.rotation.y = u.a
        h.update(time, 0, boarding > 0.48 ? 'idle' : linked ? 'float' : 'floatWave')
      }
    }
    mochi.harness.getWorldPosition(A)
    const anchor = tmp
      .set(p.x - u.x, 0, p.z - u.z)
      .normalize()
      .multiplyScalar(0.49)
    B.copy(ring.position).add(anchor)
    B.y += 0.1
    tether(linked && boarding < 0.44 ? A : null, B, 0.07)
    ;(s.saved === 2 ? folk[1] : krit).hand.getWorldPosition(mooring)
    winch((s.pull > 0 || haul) && boarding < 0.68 ? mooring : null, A, 0.32)
    snag(
      s.saved === 2 && (s.phase === 'snag' || s.phase === 'find') ? B : null,
      tmp.set(-9.2, 0.72, -50.3),
      0.35
    )
    let group = cache.get(s.saved)
    if (!group && !aboard) {
      group = s.hazards.map((h) => debris(debrisGroup, h))
      cache.set(s.saved, group)
    }
    for (const [index, objects] of cache)
      for (let i = 0; i < objects.length; i++) {
        const { g, warn } = objects[i],
          h = s.hazards[i]
        g.visible = !aboard && index === s.saved
        if (!g.visible) continue
        let k = h.off > 0 ? unit((3.3 - h.off) * 2.7) * unit(h.off * 2) : 0
        g.position.set(h.x + h.hx * k * 3.6, 0.062 + 0.052 * sin(time * 2 + i) - k * 0.86, h.z + h.hz * k)
        g.rotation.set(
          0.068 * sin(i + time * 1.32),
          h.type === 'log' ? 0.04 * sin(time + i) : i * 0.51,
          0.049 * sin(time * 1.5 + i) + k * 1.2
        )
        warn.visible = !h.off && dist(h, p) < (s.listening > 0 ? 16 : 5)
      }
    waves.forEach((o, i) => {
      if (i === 2) {
        let f = (time * 0.83) % 1
        o.visible = !docking(s) && !linked
        o.position.set(u.x, 0.093, u.z)
        o.material.opacity = (1 - f) * 0.93
        o.scale.setScalar(0.7 + f * 1.58)
      } else {
        let f = 1 - s.bark / 0.83 - i * 0.24
        o.visible = s.bark > 0 && f > 0
        if (o.visible) {
          o.position.set(s.wave.x, 0.135 + 0.09 * f, s.wave.z)
          o.scale.setScalar(0.21 + f * 6.54)
          o.material.opacity = 1 - f
        }
      }
    })
    for (let [i, o] of trace.entries()) {
      let j = 1.12 + i * 0.94 + ((time * 1.81) % 1),
        d = dist(p, q)
      o.visible = s.listening > 0 && j < d - 0.45 && !docking(s)
      if (o.visible) o.position.set(p.x + ((q.x - p.x) * j) / d, 0.095, q.z - (q.z - p.z) * (1 - j / d))
    }
    const phone = cam.aspect < 0.89
    let shift = tow ? 0.98 : 0,
      x = sin(yaw),
      z = -cos(yaw)
    offset += (shift - offset) * Math.min(1, dt * 5)
    let back = (phone ? 4 : 3.54) + offset * (phone ? 1.38 : 0.94)
    cam.fov = (phone ? 73 : 59) + (s.boost > 0 ? 5 : 0) + (s.pull > 0 ? 4 : 0)
    cam.updateProjectionMatrix()
    cam.position.set(
      p.x - x * back - z * offset,
      1.18 + offset * 1.21 + pitch * 0.62,
      p.z - z * back + x * offset
    )
    focus.set(p.x + x * (3.35 - 2.25 * offset), 0.21 - 0.37 * pitch, p.z + z * (3.35 - 2.25 * offset))
    // On narrow screens, follow the midpoint as the life ring swings around Mochi.
    if (phone && offset > 0.001 && !aboard) {
      const pan = offset * (0.61 * ((u.x - p.x) * -z + (u.z - p.z) * x) - 0.36)
      cam.position.x -= z * pan
      cam.position.z += x * pan
      focus.x -= z * pan
      focus.z += x * pan
    }
    cam.position.x = clamp(cam.position.x, -10.4, 10.4)
    // Frame the rescue on the lit side of the boat, then track its movement.
    if (s.inFilm) cin = 0
    else cin += ((docking(s) ? 1 : 0) - cin) * Math.min(1, dt * 4.6)
    if (cin > 0.001) {
      const side = b.x < 0 ? 1 : -1,
        phase = unit(s.age / 4.5),
        near = phone ? 1.18 : 1
      if (transit) {
        const side0 = -Math.sign(stops[s.saved - 1].x)
        v.set(b.x + side0 * (5.7 + 1.1 * cos(phase * pi)) * near, 2.68, b.z + 3.95 + 2.2 * phase)
        tmp.set(b.x, 0.9, b.z - 1.65)
      } else if (end) {
        v.set(b.x + 4.65 * near, 1.87, b.z - 4.05 + unit(s.age / 3) * 0.94)
        tmp.set(b.x, 1.23, b.z - 1.38)
      } else {
        v.set(b.x + side * 6.4 * near, 2.12, b.z - 5.4)
        tmp.set(b.x + side * 0.96, 0.86, b.z - 2)
      }
      cam.position.lerp(v, cin)
      focus.lerp(tmp, cin)
    }
    if (s.shot) {
      cam.position.fromArray(s.shot)
      focus.fromArray(s.shot, 3)
      cam.fov = s.shot[6] + (phone ? 23 : 0)
      cam.updateProjectionMatrix()
    }
    cam.lookAt(focus)
    river.update(s, cam, time)
    photograph(renderer, scene, cam, scene.userData.optics)
  }
  function project(q, y = 1.2) {
    v.set(q.x, y, q.z).project(cam)
    return { x: v.x * 0.5 + 0.5, y: 0.5 - 0.5 * v.y, behind: v.z > 1 }
  }
  return { scene, cam, resize, draw, project, mochi, krit }
}
