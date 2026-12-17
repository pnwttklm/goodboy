import * as T from 'three'
import { rescue } from './rescue.js'
import { surface, fit } from './surface.js'
import { dog, human } from './people.js'
import { vehicle } from './vehicles.js'
import { environment, sky, shadow, box } from './world.js'
import { angle, len, sin, cos, dist, clamp, blocked, height, trust } from './sim.js'
const V = T.Vector3,
  pi = Math.PI
export function create(s) {
  const renderer = surface()
  const cam = new T.PerspectiveCamera(57, 1, 0.075, 184),
    scene = new T.Scene(),
    v = new V(),
    u = new V(),
    B = new V(),
    A = new V(),
    tmp = new V(),
    focus = new V()
  const world = environment(scene),
    sk = document.getElementById('sky')
  sky(sk)
  function resize() {
    fit(cam)
    renderer.setClearColor(0x111015, 0)
  }
  resize()
  const mochi = dog(scene),
    krit = human(scene),
    mob = s.crowd.map(() => human(scene, 'wanderer')),
    characters = {
      thief: human(scene, 'thief'),
      patient: human(scene, 'civilian'),
      rescuer: human(scene, 'survivor'),
      witness: human(scene, 'civilian'),
    }
  const quest = rescue(scene),
    mouth = new V()
  const echo = dog(scene)
  const holo = new T.MeshBasicMaterial({ color: 0x57e4fa, transparent: true, opacity: 0.72 })
  echo.root.traverse((o) => {
    if (o.isMesh) o.material = holo
  })
  function ring(r, w) {
    let m = new T.Mesh(
      new T.TorusGeometry(r, w, 4, 44),
      new T.MeshBasicMaterial({ color: 0x6befff, transparent: true, depthWrite: false })
    )
    m.rotation.x = pi * 0.5
    scene.add(m)
    return m
  }
  const signal = ring(1, 0.031),
    shield = [ring(2, 0.028), ring(2, 0.018), ring(2, 0.016)]
  const dome = new T.Mesh(
    new T.SphereGeometry(2, 24, 12, 0, pi * 2, 0, pi * 0.5),
    new T.MeshBasicMaterial({
      color: 0x52dcfe,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: T.DoubleSide,
    })
  )
  scene.add(dome)
  const heroLight = new T.DirectionalLight(0xffe2b5, 1.14)
  heroLight.position.set(7, 5, -12)
  scene.add(heroLight)
  let battery = box(mochi.root, 0xc3b679, 0, 0.65, -0.06, 0.23, 0.15, 0.2)
  for (let o of [krit, mochi, ...mob, ...Object.values(characters)]) {
    let doggy = o === mochi
    o.root.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true
        m.receiveShadow = true
      }
    })
    shadow(o.root, 0, 0.021, 0, doggy ? 1.27 : 1.24, doggy ? 2 : 0.97, 0.84)
    o.sh = shadow(scene, 0, 0.02, 0, doggy ? 0.62 : 0.85, doggy ? 2.25 : 3.38, 0.5)
    o.sh.rotation.order = 'YXZ'
    o.sh.rotation.y = 0.48
  }
  const cars = s.cars.map((c, i) => {
    let a = vehicle(scene, i ? 'pickup' : 'sedan', i ? 0x788088 : 0x862d1d, false)
    shadow(a, 0, 0.02, 0, 4, 7)
    for (let j of [-1, 1])
      box(
        a,
        new T.MeshBasicMaterial({ color: 0xffe99f }),
        0.703 * j,
        0.68,
        i ? 2.58 : 2.29,
        0.354,
        0.118,
        0.117
      )
    a.rotation.y = c.a
    return a
  })
  function band(c, width, howmany) {
    let m = new T.MeshBasicMaterial({ color: c })
    return Array.from({ length: howmany }, () => box(scene, m, 0, 0, 0, width, width, 1))
  }
  let cord = band(0xe65730, 0.033, 15)
  const hoops = [0xffba40, 0xffead0].map((c) => {
    let o = new T.Mesh(
      new T.TorusGeometry(1, 0.012, 4, 54),
      new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })
    )
    o.rotation.x = pi * 0.5
    scene.add(o)
    return o
  })
  // A scented track is two alternating rows of luminous paw prints.
  const pads = new T.BufferGeometry(),
    xyz = []
  for (let [x, z, w, d] of [
    [0, -0.05, 0.104, 0.079],
    [-0.116, 0.047, 0.042, 0.056],
    [-0.044, 0.11, 0.042, 0.06],
    [0.044, 0.11, 0.042, 0.06],
    [0.116, 0.047, 0.042, 0.056],
  ]) {
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * pi) / 9,
        b = ((i + 1) * 2 * pi) / 9
      xyz.push(x, 0, z, x + cos(b) * w, 0, z + sin(b) * d, x + cos(a) * w, 0, z + sin(a) * d)
    }
  }
  pads.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  pads.computeVertexNormals()
  const inks = [0xffd67d, 0xffac2d, 0x8df5dc, 0x52d5bd].map(
    (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
  )
  const trails = Array.from({ length: 34 }, () => {
    let t = new T.Mesh(pads, inks[0])
    scene.add(t)
    return t
  })
  const reply = ring(1, 0.014),
    whine = ring(1, 0.024)
  const spark = new T.Mesh(new T.SphereGeometry(0.056, 7, 4), new T.MeshBasicMaterial({ color: 0xffed9b }))
  scene.add(spark)
  let sigils = mob.map(() => {
    let o = new T.Mesh(new T.TorusGeometry(0.56, 0.022, 4, 24), new T.MeshBasicMaterial({ color: 0xf96b38 }))
    o.rotation.x = pi * 0.5
    scene.add(o)
    return o
  })
  let aT = 0,
    eff = 0,
    lastX = 0,
    lastZ = 0,
    crateView = 0,
    hugView = 0,
    previous = null
  function pose(o, state, action, t, offsetX = 0, offsetZ = 0, look = 0) {
    let x = state.x + offsetX,
      z = state.z + offsetZ,
      y = height(x, z)
    o.root.position.set(x, y, z)
    o.root.rotation.y = state.a
    o.update(t, state.speed, action, look)
    let d = o === mochi ? 0.34 : 0.85
    o.sh.position.set(x + 0.48 * d, y + 0.018, z + d)
    o.sh.visible = o.root.visible
  }
  function draw(s, dt, yaw, pitch, route, signs) {
    let p = s.player,
      h = s.krit
    if (previous !== s) {
      previous = s
      crateView = hugView = lastX = lastZ = eff = 0
    }
    aT += dt
    world.update(s, aT)
    let offset = cam.aspect < 0.9 ? 0.55 : 0.77,
      ox = -cos(h.a) * offset,
      oz = sin(h.a) * offset
    const together = s.wag > 0 && s.release <= 0 && !s.wait && dist(p, h) < 3
    const nearBox = s.gripping || s.release > 0
    let shift = !s.shot && !s.finish && !s.scared && !together && dist(p, h) < 3
    // On a narrow shoulder, ease toward the available side to keep Mochi visible.
    if (shift && blocked(h.x + ox, h.z + oz, 0.32)) {
      if (!blocked(h.x - ox, h.z - oz, 0.3)) {
        ox = -ox
        oz = -oz
      } else shift = false
    }
    const slideIn = aT <= 0.14 ? 1 : Math.min(dt * 8, 1)
    lastX += (shift ? ox - lastX : -lastX) * slideIn
    lastZ += (shift ? oz - lastZ : -lastZ) * slideIn
    let poseName =
      s.dogPose ||
      (s.finish
        ? 'wag'
        : s.scared
          ? 'fear'
          : s.gripping
            ? 'pull'
            : s.bark > 0.37
              ? 'bark'
              : s.wag > 0
                ? 'wag'
                : s.run > 0
                  ? 'guide'
                  : s.boost
                    ? 'dash'
                    : s.sense > 0 && p.speed > 0.1
                      ? 'sniff'
                      : s.heard
                        ? 'listen'
                        : 'walk')
    let look = s.heard ? angle(p.a, Math.atan2(s.heard.x - p.x, s.heard.z - p.z)) : 0
    pose(mochi, p, poseName, aT, 0, 0, look)
    pose(
      krit,
      h,
      s.kritPose ||
        (s.duck > 0 ? 'duck' : null) ||
        (s.scared && dist(p, h) < 1.25
          ? 'comfort'
          : s.finish || (together && dist(p, h) < 1.25)
            ? 'pet'
            : 'walk'),
      aT,
      lastX,
      lastZ
    )
    if (together || s.finish || s.scared) {
      const turn = Math.atan2(h.x - p.x, h.z - p.z)
      mochi.root.rotation.y = turn
      krit.root.rotation.y = turn + pi
    }
    const stroking = (together || s.scared || s.finish || s.kritPose === 'comfort') && dist(p, h) < 1.28
    if (stroking) {
      const reach = clamp((1.28 - dist(p, h)) * 7, 0, 1)
      krit.touch(mochi.head.localToWorld(v.set(0.025, 0.145, -0.042 + 0.05 * sin(5.4 * aT))), reach)
    }
    quest.update(s, aT, mochi.mouth.getWorldPosition(mouth))
    reply.visible = s.pupBark > 0
    if (reply.visible) {
      reply.position.set(s.answer.x, 0.29, s.answer.z)
      reply.material.opacity = s.pupBark / 0.64
      reply.scale.setScalar(0.08 + 7 * (1 - s.pupBark / 0.64))
    }
    whine.visible = !!s.heard && s.heard.d < 28
    if (whine.visible) {
      let beat = (aT * 1.13) % 1
      whine.position.set(s.heard.x, 0.16 + beat * 0.6, s.heard.z)
      whine.material.opacity = 1 - beat
      whine.scale.setScalar(0.32 + beat * 1.12)
    }
    dome.visible = s.halo > 0
    if (dome.visible) dome.position.set(h.x + lastX, height(h.x, h.z), h.z + lastZ)
    shield.forEach((o, i) => {
      o.visible = dome.visible
      if (!o.visible) return
      let t = i === 0 ? 0 : (aT * 0.67 + i * 0.5) % 1
      o.position.copy(dome.position)
      o.position.y += 0.09 + 1.87 * t
      o.scale.setScalar(Math.sqrt(1 - t * t))
      o.material.opacity = (1 - t) * Math.min(1, s.halo * 2)
    })
    echo.root.visible = signal.visible = s.echo > 0
    if (s.echo > 0) {
      const d = s.decoy,
        y = height(d.x, d.z),
        pulse = (aT * 1.6) % 1
      echo.root.position.set(d.x, y + 0.1, d.z)
      echo.root.rotation.y = d.a
      echo.update(aT, 0, pulse < 0.35 ? 'bark' : 'idle')
      holo.opacity = (0.69 + 0.14 * sin(15 * aT)) * Math.min(1, s.echo * 2)
      signal.position.set(d.x, y + 0.075, d.z)
      signal.scale.setScalar(0.31 + 2 * pulse)
      signal.material.opacity = 1 - pulse
    }
    battery.visible = false
    for (let [i, o] of mob.entries()) {
      let d = s.crowd[i]
      o.root.visible = dist(p, d) < 43
      if (o.root.visible) pose(o, d, 'stumble', s.t)
      else o.sh.visible = false
      let q = sigils[i]
      q.visible = (d.alarm || s.sense > 0) && d.stun <= 0 && o.root.visible
      q.position.set(d.x, height(d.x, d.z) + 0.1, d.z)
    }
    for (let [k, o] of Object.entries(characters)) {
      let q = s[k]
      o.root.visible = dist(q, p) < 44 && !(k === 'thief' && q.x > 37)
      if (o.root.visible)
        pose(
          o,
          q,
          k === 'patient'
            ? 'sit'
            : k === 'thief' && !s.robbery
              ? 'threat'
              : k === 'witness' && !s.robbery
                ? 'wave'
                : k === 'rescuer' && s.aid && q.speed < 0.05
                  ? 'pet'
                  : 'walk',
          s.t
        )
      else o.sh.visible = false
    }
    for (let [i, c] of s.cars.entries()) {
      cars[i].visible = c.delay <= 0
      cars[i].position.set(c.x, 0, c.z)
    }
    mochi.harness.getWorldPosition(A)
    ;(stroking ? krit.freeHand : krit.hand).getWorldPosition(B)
    let sag = s.run > 0 ? 0.035 : clamp(2.26 - A.distanceTo(B), 0.06, 0.16 + 0.37 * trust(s))
    if (s.duck > 2.22) {
      const tug = (2.84 - s.duck) / 0.265
      sag = Math.max(0.018, sag - 0.5 * Math.max(0, sin(tug * 2 * pi)))
    }
    let glow = s.linked || s.run > 0
    cord[0].material.color.setHex(glow ? 0xffc443 : 0xea5834)
    tmp.copy(A)
    let show = !s.wait && dist(p, h) < 5.4 && !s.finish && !s.gripping
    spark.visible = glow && show
    if (spark.visible) {
      let f = (aT * (s.run > 0 ? 2.5 : 1.2)) % 1
      spark.position.lerpVectors(A, B, f)
      spark.position.y -= sag * sin(f * pi)
    }
    cord.forEach((o, i) => {
      o.visible = show
      if (!show) return
      let f = (i + 1) / cord.length
      u.lerpVectors(A, B, f)
      u.y -= sag * sin(f * pi)
      o.position.lerpVectors(tmp, u, 0.5)
      o.scale.z = u.distanceTo(tmp) + 0.006
      o.lookAt(u)
      tmp.copy(u)
    })
    hoops.forEach((o, i) => {
      let progress = 1 - s.bark / 0.7 - i * 0.18
      o.visible = s.bark > 0 && progress >= 0
      if (o.visible) {
        o.position.set(s.wave.x, 0.3 + progress * 0.41, s.wave.z)
        o.scale.setScalar(0.18 + progress * 10)
        o.material.opacity = 1 - progress
      }
    })
    let index = 0
    if (!s.shot && (s.sense > 0 || s.clock < 6) && !nearBox && !together && !s.scared && !s.finish) {
      let last = p
      for (let q of route) {
        let dx = q.x - last.x,
          dz = q.z - last.z,
          d = len(dx, dz)
        for (let i = 0.98 + ((aT * 0.57) % 0.92); i < d && index < 34; i += 0.92) {
          let side = index % 2 ? 0.145 : -0.145
          let o = trails[index++],
            x = last.x + (dx * i + dz * side) / d,
            z = last.z + (dz * i - dx * side) / d
          o.material = inks[(route.at(-1)?.name === 'Puppy' ? 2 : 0) + (index % 2)]
          o.visible = true
          o.position.set(x, height(x, z) + 0.065, z)
          o.rotation.y = Math.atan2(dx, dz)
        }
        last = q
      }
    }
    for (let i = index; i < 34; i++) trails[i].visible = false
    eff += ((s.sense > 0 ? 1 : 0) - eff) * Math.min(1, dt * 5)
    let mobile = cam.aspect < 0.9,
      fov = (mobile ? 73 : 57) + (s.reduced ? 0 : eff * 4 + (s.run > 0 ? 7 : s.boost > 0 ? 4 : 0))
    cam.fov = fov
    cam.updateProjectionMatrix()
    let behind = mobile ? 4.9 : 3.74,
      side = mobile ? 0.16 : -0.48,
      eye = (mobile ? 2.55 : 1.87) + height(p.x, p.z) + pitch
    let dir = sin(yaw),
      fwd = -cos(yaw)
    let cx = -dir * behind - fwd * side,
      cz = -fwd * behind + dir * side
    let cameraDist = 1
    for (let i = 0.12; i <= 1; i += 0.04)
      if (blocked(p.x + cx * i, p.z + cz * i, 0.16)) {
        cameraDist = i - 0.055
        break
      }
    let clipped = cameraDist < 0.78
    cam.position.set(p.x + cx * cameraDist, clipped ? eye + 0.48 : eye, p.z + cz * cameraDist)
    let viewBlocked = cam.position.distanceTo(krit.root.position) < 2.07 && !s.scared && !s.finish
    krit.root.visible = !viewBlocked
    focus.set(p.x + dir * 3 + side * 0.48, 0.76 - 0.33 * pitch + height(p.x, p.z), p.z + fwd * 3)
    if (clipped) focus.lerp(v.set(p.x, 0.75, p.z), clamp((0.79 - cameraDist) * 1.45, 0, 1))
    // A close side view shows the bite, the stretching strap and the latch opening.
    crateView += ((s.gripping ? 1 : clamp(s.release * 1.6, 0, 1)) - crateView) * Math.min(1, dt * 8)
    if (crateView > 0.004) {
      const q = s.crate,
        k = crateView
      cam.position.lerp(v.set(q.x + (mobile ? 4.72 : 3.03), 1.28, q.z + (mobile ? 3.95 : 2.44)), k)
      focus.lerp(v.set(q.x + 0.12, 0.55, q.z + 1.21), k)
    }
    hugView += ((together ? clamp(s.wag * 2.4, 0, 1) : 0) - hugView) * Math.min(1, dt * 7)
    if (hugView > 0.004 && !s.reduced) {
      const a = Math.atan2(h.x - p.x, h.z - p.z),
        cx = (h.x + p.x) / 2,
        cz = (h.z + p.z) / 2
      const w = mobile ? 3.12 : 2.45
      let bx = cx - cos(a) * w - sin(a) * 0.37,
        bz = cz + sin(a) * w - cos(a) * 0.37
      if (blocked(bx, bz, 0.12)) {
        bx = cx + cos(a) * w
        bz = cz - sin(a) * w
      }
      if (!blocked(bx, bz, 0.12)) {
        cam.position.lerp(v.set(bx, 1.06, bz), hugView)
        const gap = mobile && s.rescued ? 0.16 : 0
        focus.lerp(v.set(cx - sin(a) * gap, 0.75, cz - cos(a) * gap), 1 - (1 - hugView) ** 3)
        krit.root.visible = true
      }
    }
    if ((s.scared || s.finish) && !s.reduced) {
      let a = clamp((s.pulse || 0.05) * 0.75, 0, 1)
      if (s.finish) a = 1
      let lookX = (h.x + p.x) * 0.5,
        lookZ = (h.z + p.z) * 0.5
      cam.position.lerp(v.set(lookX - 2.76, 1.27, lookZ - 1.64), a)
      focus.lerp(v.set(lookX, 0.747, lookZ), a)
    }
    if (s.shot) {
      cam.position.fromArray(s.shot)
      focus.fromArray(s.shot, 3)
      cam.fov = s.shot[6] + (mobile ? 23 : 0)
      cam.updateProjectionMatrix()
      krit.root.visible = true
    }
    // Hide a low board while it lies between the lens and Mochi's head.
    if (signs)
      for (const sign of signs) {
        const dz = cam.position.z - p.z,
          f = (sign.position.z - p.z) / dz
        sign.visible = !(
          f > -0.04 &&
          f < 1.08 &&
          Math.abs(p.x + f * (cam.position.x - p.x) - sign.position.x) < 2.75
        )
      }
    cam.lookAt(focus)
    renderer.render(scene, cam)
  }
  function project(pt, y = 1.68) {
    u.set(pt.x, y, pt.z).project(cam)
    return { x: u.x * 0.5 + 0.5, y: 0.5 - 0.5 * u.y, behind: u.z > 1 }
  }
  return { scene, cam, draw, resize, project, mochi, krit }
}
