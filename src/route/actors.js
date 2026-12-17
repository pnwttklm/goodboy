import {
  T,
  add,
  actor,
  box,
  bake,
  node,
  PI,
  TAU,
  sin,
  cos,
  glow,
  flat,
  clamp,
  ramp,
  ring,
  dust,
} from '../stage.js'
import { gap } from './paths.js'

const gold = flat(0xffd269),
  silver = flat(0xffefba)
export function heavyweightRig(scene) {
  const a = actor(scene, 'yak')
  // Keep his guard visible in silhouette. Light at each palm stays
  // attached through the elbow swing and the airborne knee strike.
  a.root.scale.setScalar(1.67)
  const hands = [a.hand, a.freeHand].map((q) => glow(q, 0xff5415, 0, -0.03, 0.06, 1.06, 1.09, 0.31))
  const floor = glow(scene, 0xff571c, 0, 0, 0, 5, 1.56, 0.14)
  const back = add(scene, new T.PointLight(0x467cff, 31, 9, 1.63), 0, 3, -4)
  const rim = add(scene, new T.PointLight(0xff5124, 6, 5, 1.52), 0, 2, -3)
  const draw = (p, t, move = p.move, u = p.modeTime || 0) => {
    a.root.rotation.set(0, 0, 0, 'YXZ')
    const fall = move === 'fallen' ? ramp(0, 1.21, u) : 0
    const fly = move === 'charge' && p.attack === 'drop'
    const airborne = fly ? clamp(p.altitude / 3.98) : 0
    const rush = +(move === 'charge' && !fly)
    const wind = move === 'brace' ? ramp(0, 0.41, u) : 0
    const stun = move === 'stun' || move === 'opening' ? ramp(0, 0.19, u) * (1 - ramp(1.22, 1.99, u)) : 0
    const punch = move === 'rally' ? ramp(0.29, 0.54, u) * (1 - ramp(0.92, 1.4, u)) : 0
    const stomp = move === 'opening' && p.attack === 'drop' ? 1 - ramp(0.04, 0.67, u) : 0
    const power = (wind * (0.7 + 0.3 * sin(t * 11.13)) + airborne + rush) * (1 - fall)
    const knee = fly ? ramp(0, 0.36, u) * (1 - ramp(0.76, 0.97, u)) : 0
    const low = stun * 0.15 + wind * 0.1 + stomp * 0.16
    const facing = sin(p.a),
      front = cos(p.a)
    a.place(t, p.x, p.z, p.a, 'idle', fly || stun || fall ? 0 : rush ? 5.24 : Math.min(p.speed || 0, 2.63))
    a.root.rotation.x = fall * 1.51
    a.root.position.y = (p.altitude || 0) + 0.59 * fall
    a.main.position.y -= low * 0.44
    a.torso.rotation.x =
      0.12 +
      0.38 * wind +
      0.26 * rush +
      0.39 * stun +
      0.35 * stomp -
      0.42 * punch -
      0.31 * knee +
      0.026 * sin(6.1 * t)
    a.torso.rotation.y = 0.13 * sin(t * 4.11) - 0.51 * wind + 0.19 * rush + 0.41 * knee
    a.torso.rotation.z = 0.09 * sin(4 * t) + 0.21 * stun - 0.27 * punch
    a.head.rotation.x = 0.17 - 0.31 * rush + 0.046 * cos(4 * t) - 0.33 * wind - 0.35 * punch + 0.28 * knee
    a.head.rotation.y = 0.09 * sin(t * 5.31) + wind * 0.32
    for (const { side, arm, fore } of a.arms) {
      const lead = side === 1
      const reach = rush * (lead ? 1 : 0.21)
      const cock = wind * (lead ? 0.5 : 1)
      arm.rotation.set(
        -0.84 -
          side * 0.24 +
          0.16 * sin(t * 4 + side) +
          0.26 * stun -
          0.38 * reach -
          0.36 * side * wind -
          0.37 * knee,
        side * 0.45 - 0.31 * side * reach,
        side * (0.37 + 0.63 * cock + 1.31 * punch + 0.28 * stun + knee * (lead ? -0.36 : 1.67))
      )
      fore.rotation.set(
        -1.83 + 0.12 * side + 0.47 * wind + 1.39 * reach + 1.65 * fall + 0.96 * stun + 0.82 * punch,
        -0.54 * side,
        0.09 * side
      )
    }
    for (const { side, thigh, calf, foot } of a.legs) {
      const lift = knee * (side > 0 ? 1 : 0)
      thigh.rotation.x += -low * 2.12 - 1.84 * lift + 0.21 * (knee - lift)
      thigh.rotation.z += side * (0.11 + 0.17 * wind + 0.094 * stun)
      calf.rotation.x += low * 4.38 + 1.38 * lift + 0.92 * (knee - lift)
      foot.rotation.x -= low * 2.14 + 0.42 * lift
    }
    for (const q of hands) q.material.opacity = 0.066 + 0.59 * power + 0.41 * punch
    const y = p.altitude || 0
    rim.position.set(p.x + facing * 1.48, 2.61 + y, p.z + front * 1.48)
    rim.intensity = (5.52 + 21.7 * wind + 13.4 * rush + 14 * airborne) * (1 - fall)
    back.position.set(p.x - facing * 1.41 - front * 1.45, 3.96 + y, p.z - front * 1.41 + facing * 1.45)
    back.intensity = (33 + 19.76 * wind + 43 * airborne) * (1 - fall)
    a.shade.position.y = 0.034
    a.shade.scale.set(4.48 + airborne, 4.19 + airborne + 3.3 * fall, 1)
    floor.position.set(p.x, 0.27, p.z)
    floor.material.opacity = (0.031 + 0.24 * wind + 0.31 * rush) * (1 - airborne) * (1 - fall)
    a.shade.position.z += front * fall * 1.84
    a.shade.position.x += facing * fall * 1.84
  }
  return { a, draw }
}

// Reuse one articulated rig for each body in a crowd. Three draws per material
// group would lose independent joints, so instance the corresponding joints
// across bodies instead. Shadows have a separate distance budget.
function replicas(scene, main, count, lit = false) {
  const meshes = []
  main.root.traverse((o) => {
    if (!o.isMesh) return
    let mat = o.material
    if (lit) {
      mat = new T.MeshStandardMaterial({
        vertexColors: true,
        emissive: 0xffae35,
        emissiveIntensity: 0.22,
        roughness: 0.5,
      })
    }
    const mesh = add(scene, new T.InstancedMesh(o.geometry, mat, count))
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.castShadow = false
    meshes.push([o, mesh])
  })
  const state = { n: 0 }
  main.root.visible = false
  const shadows = Array.from({ length: count }, () => {
    const copy = main.shade.clone()
    scene.add(copy)
    return copy
  })
  const begin = () => {
    state.n = 0
    main.hide()
  }
  const capture = (r = 1, color = 0xffffff) => {
    main.root.scale.setScalar(r)
    main.root.updateWorldMatrix(true, true)
    const i = state.n++
    const col = new T.Color(color)
    for (const [o, mesh] of meshes) {
      mesh.setMatrixAt(i, o.matrixWorld)
      mesh.setColorAt(i, col)
    }
    const shade = shadows[i]
    shade.position.copy(main.shade.position)
    shade.visible = true
    shade.rotation.copy(main.shade.rotation)
    shade.scale.copy(main.shade.scale).multiplyScalar(r)
  }
  return {
    begin,
    capture,
    finish() {
      for (const [, m] of meshes) {
        m.visible = state.n > 0
        m.count = state.n
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
      for (let i = state.n; i < shadows.length; i++) shadows[i].visible = false
      main.hide()
    },
  }
}

export function hunters(scene, s) {
  const colors = [0xb4c8cb, 0xffdaac, 0xaed0cd, 0xe2cab6, 0xbed2b7, 0xabc2e1]
  const actors = s.enemies.map((_, i) => {
    const a = actor(scene, 'worker')
    a.asset.traverse((ob) => {
      if (!ob.isMesh) return
      ob.material.color.set(colors[i % colors.length])
      ob.material.userData.uniformTint = [0x8c7960, 0xe15d20, 0x2b737f, 0xd4ac61, 0x135372, 0xa34b2c, 0x708457][
        i % 7
      ]
      ob.castShadow = !globalThis.LOW
    })
    a.root.scale.set(0.93 + 0.138 * sin(i * 8), 0.99 + 0.061 * cos(i * 32), 1)
    a.hide()
    return a
  })
  const icons = s.enemies.map(() => ring(scene, 0xf8673d, 0.58, 0.044, 0.86))
  return (t) => {
    s.enemies.forEach((h, i) => {
      const a = actors[i]
      const alert = h.mode === 'hunt',
        attack = h.mode === 'swing'
      const dist = gap(h, s.player),
        y = s.height(h.x, h.z)
      const icon = icons[i]
      icon.visible = attack || ((s.sense > 0 || alert) && dist < 13)
      icon.material.color.set(
        attack ? 0xff3c1e : alert && h.focus === 'beacon' ? 0x7dffdf : alert ? 0xff9244 : 0xffb16b
      )
      icon.position.set(h.x, y + 0.107, h.z)
      icon.scale.setScalar(attack ? 1.98 + h.swing * 0.62 : alert ? 1.18 : 0.85)
      if (dist > 43 || (!dist && s.time < 0.12)) return a.hide()
      // A deterministic phase per body keeps arms and feet out of unison.
      const at = t + i * 4.79
      const recoil = i === 1 && s.canCue ? s.canCue : 0
      a.place(
        at,
        h.x,
        h.z,
        h.a + (0.25 - h.a) * recoil,
        h.stagger > 0 ? 'weak' : 'stumble',
        Math.min(4, h.speed)
      )
      a.head.rotation.z = 0.17 * sin(i * 1.73) + 0.05 * cos(at * 1.88)
      a.root.position.y = y
      a.shade.position.y = y + 0.042
      a.torso.rotation.x += alert ? 0.16 : 0.075 * cos(i + 2 * t)
      a.torso.rotation.y += 0.14 * cos(i + at * 2.4)
      a.head.rotation.x -= (alert ? 0.42 : 0.27) + 0.28 * recoil
      a.head.rotation.y += 0.28 * recoil
      if (alert && h.focus === 'beacon' && s.beacon) {
        const aim = Math.atan2(s.beacon.x - h.x, s.beacon.z - h.z) - h.a
        a.head.rotation.y += clamp(Math.atan2(sin(aim), cos(aim)), -0.72, 0.72)
        a.torso.rotation.x += 0.11 * sin(Math.min(1, s.beacon.age - 0.7) * PI)
      }
      for (const { arm, fore, side } of a.arms) {
        arm.rotation.x = attack
          ? -1.68 - 0.67 * sin(h.swing * 8)
          : alert
            ? -1.23 + 0.32 * sin(9 * at + side)
            : -0.51 - 0.38 * sin(side + at)
        arm.rotation.z = side * (0.27 + 0.12 * cos(at * 5))
        fore.rotation.x = attack ? -0.104 : -0.47 + 0.22 * cos(at * 3)
      }
    })
  }
}

// Short, tapering ribbons follow the nine actual paths. Their leading
// ends touch the Keepers' collars as they close on the guard.
function rushTrails(scene, n) {
  const geo = new T.BufferGeometry()
  const segments = 15
  const pos = new T.BufferAttribute(new Float32Array(n * (segments + 1) * 6), 3)
  const color = new T.BufferAttribute(new Float32Array(n * (segments + 1) * 8), 4)
  const faces = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= segments; j++) {
      const k = (i * (segments + 1) + j) * 2,
        u = j / segments
      for (let h = 0; h < 2; h++) color.setXYZW(k + h, 1, 0.38 + 0.47 * (1 - u), 0.14, 1 - u)
      if (j) faces.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
  geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color', color)
  geo.setIndex(faces)
  const mesh = add(
    scene,
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: T.AdditiveBlending,
      })
    )
  )
  mesh.frustumCulled = false
  mesh.visible = false
  const reset = () => {
    mesh.visible = false
  }
  const draw = (i, x, z, v, h, amount) => {
    mesh.visible = amount > 0.01
    if (!mesh.visible) return
    mesh.material.opacity = amount * 0.81
    for (let j = 0; j <= segments; j++) {
      const k = (i * (segments + 1) + j) * 2,
        u = j / segments
      const d = 3.19 * amount * u
      const y = 0.64 + Math.max(0.02, h - 0.3 * u) - 0.58 * u + 0.19 * sin(PI * u)
      const w = 0.012 + 0.088 * (1 - u) * amount
      const px = x + sin(v - u * 0.23) * d,
        pz = z + cos(v - u * 0.23) * d
      pos.setXYZ(k, px, y + w, pz)
      pos.setXYZ(k + 1, px, y - w, pz)
    }
    if (i === n - 1) pos.needsUpdate = true
  }
  return { draw, reset }
}

export function guardians(scene, s) {
  const n = 9,
    a = actor(scene, 'keeper')
  a.sample.clear()
  for (const i of [-1, 1]) {
    const mantle = node(a.spine)
    box(mantle, gold, 0.164 * i, 0.576, 0.079, 0.037, 0.113, 0.291)
    box(mantle, silver, 0.183 * i, 0.578, 0.08, 0.024, 0.092, 0.096).rotation.x = 0.79
    bake(mantle)
  }
  const group = replicas(scene, a, n, true)
  const trails = rushTrails(scene, n)
  const formation = { x: 0, z: -3 }
  let stamp = null
  const halos = Array.from({ length: n }, () => glow(scene, 0xffb347, 0, 0, 0, 2.36, 1.94, 0.5))
  const splash = ring(scene, 0xffd37b, 1, 0.053, 0.68)
  const front = add(scene, new T.PointLight(0xffc95d, 0, 21, 1.8), 0, 2, -2)
  const sparks = dust(scene, 690, 13, 0, 15, 0xffdc77)
  const hide = () => {
    group.begin()
    group.finish()
    halos.forEach((v) => (v.visible = false))
    trails.reset()
    stamp = null
    splash.visible = false
    front.intensity = 0
  }
  hide()
  function draw(t, mode = 'pack', clock = t) {
    group.begin()
    sparks(clock)
    const b = s.boss
    const dt = stamp == null ? 0 : clamp(clock - stamp, 0, 0.1)
    stamp = clock
    // Keep the ring grounded while the boss leaps or rushes past it.
    const run = Math.min(1, (dt * (s.open || s.rally ? 11.02 : 5.82)) / Math.max(0.01, gap(formation, b)))
    if (mode === 'pack') {
      formation.x += (b.x - formation.x) * run
      formation.z += (b.z - formation.z) * run
    } else trails.reset()
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? 1 : -1,
        k = Math.ceil(i / 2)
      const v = (i * TAU) / n + clock * 0.23
      let x,
        z,
        ahead,
        speed = 0
      const r = 1.23 + 0.04 * sin(39 * i) - (i === 0 ? 0.27 : 0)
      const wind = mode === 'pack' ? ramp(1.43, 1.01, s.rally) * ramp(0.15, 0.94, s.rally) : 0
      const leap = wind * (0.63 + 0.22 * cos(i * 7))
      if (mode === 'arrival') {
        const f = ramp(2.05 + k * 0.182, 5.57 + k * 0.36, t)
        x = side * k * (0.5 + 1.19 * f)
        z = -26.1 + (21.24 - k * 0.96) * f
        // The front dog leads around the north bell instead of crossing its post.
        if (i === 0) x = -1.05 * ramp(-15, -11, z) * ramp(-7.43, -10.3, z)
        ahead = side * k * 0.071
        speed = f > 0.005 && f < 0.99 ? 5.31 : 0
      } else if (mode === 'leave') {
        const f = ramp(i === 0 ? 3.51 : 0.16 + k * 0.2, i === 0 ? 7.18 : 3.12 + k * 0.31, t)
        x = i === 0 ? s.player.x + 1.36 - 2 * f : 7 * sin(v)
        z = i === 0 ? s.player.z - 1 - 20 * f : -4 - 21 * f
        ahead = i === 0 && f === 0 ? -1.27 : PI
        speed = f > 0 ? 6.94 : 0
      } else {
        const d = 4.66 + 0.45 * cos(3 * clock + i) - 3.39 * wind
        x = clamp(formation.x + sin(v) * d, -15.55, 15.55)
        z = clamp(formation.z + cos(v) * d, -17, 18.41)
        // Let the player hold the foreground without a guardian
        // doubling over Mochi's face or clipping the nearest bell.
        for (const block of [s.player, ...s.plan.posts]) {
          const dx = x - block.x,
            dz = z - block.z,
            r = Math.hypot(dx, dz)
          const space = block === s.player ? 1.38 : 1.04
          if (r < space && r > 0.001) {
            x = block.x + (dx / r) * space
            z = block.z + (dz / r) * space
          }
        }
        ahead = Math.atan2(b.x - x, b.z - z)
        speed = s.rally > 0 ? 5.29 : Math.min(5.8, 1.26 + gap(b, formation) * 1.9)
        trails.draw(i, x, z, v, leap, wind)
      }
      a.place(
        clock + 0.23 * i,
        x,
        z,
        ahead,
        s.rally > 0.85 ? 'dash' : mode === 'arrival' && speed === 0 ? 'bark' : 'guide',
        speed,
        leap
      )
      group.capture(r, i % 2 ? 0xffe1b8 : 0xfff8c9)
      const h = halos[i]
      h.visible = true
      h.position.set(x, 0.76 + leap, z)
      h.material.opacity = 0.24 + 0.12 * sin(2.2 * clock + i) + wind * 0.14
    }
    group.finish()
    splash.visible = mode === 'arrival' || (s.shock > 0 && s.impact?.kind === 'counter')
    const f = mode === 'arrival' ? ramp(0.7, 5.11, t) : 1 - clamp(s.shock)
    splash.position.set(mode === 'arrival' ? 0 : b.x, 0.085, mode === 'arrival' ? -22 : b.z)
    splash.scale.setScalar(0.03 + f * (mode === 'arrival' ? 34 : 10))
    splash.material.opacity = 1 - f
    front.position.set(mode === 'arrival' ? 0 : b.x, 2, mode === 'arrival' ? -17 : b.z)
    front.intensity = mode === 'arrival' ? 168 * ramp(0.77, 2.13, t) : 64 + 44 * windLight(s.rally)
  }
  return { hide, draw }
}
const windLight = (u) => ramp(0, 0.77, u)
