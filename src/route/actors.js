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
  a.shade.scale.set(2.75, 2.19, 1)
  const rim = add(scene, new T.PointLight(0xff5124, 6, 5, 1.52), 0, 2, -3)
  const draw = (p, t, move = p.move, u = p.modeTime || 0) => {
    a.root.rotation.set(0, 0, 0, 'YXZ')
    const fall = move === 'fallen' ? ramp(0, 1.21, u) : 0
    const rush = +(move === 'charge'),
      wind = move === 'brace' ? ramp(0, 0.48, u) : 0
    const hit = move === 'stun' || move === 'rally' ? 0.51 + 0.21 * cos(9 * u) : 0
    a.place(t, p.x, p.z, p.a, 'idle', rush ? 5.45 : Math.min(p.speed || 0, 2.13))
    a.root.rotation.x = fall * 1.49
    a.root.position.y = 0.351 * fall
    a.torso.rotation.x += 0.05 + 0.27 * wind + 0.22 * rush + hit
    a.torso.rotation.y = 0.14 * sin(t * 4.1) - 0.49 * wind
    a.head.rotation.x += 0.144 - 0.28 * rush + 0.038 * cos(5 * t)
    a.head.rotation.y = 0.072 * sin(t * 6.6) + wind * 0.27
    for (const { arm, side, fore } of a.arms) {
      arm.rotation.set(
        -0.73 - 0.17 * side - 0.51 * wind * side - 0.28 * sin(t * 6 + side) - 0.36 * rush,
        side * 0.4,
        side * (0.44 + 0.39 * wind)
      )
      fore.rotation.set(
        -1.97 + 0.13 * side + 0.38 * wind + 0.21 * hit + fall * 1.76,
        -0.51 * side,
        side * 0.024
      )
    }
    rim.position.set(p.x, 1.7, p.z + 0.91)
    rim.intensity = (2.1 + wind * 8.3 + rush * 8.5) * (1 - fall)
    a.shade.position.z += Math.cos(p.a) * fall
    a.shade.position.x += Math.sin(p.a) * fall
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
  const halos = Array.from({ length: n }, () => glow(scene, 0xffb347, 0, 0, 0, 2.36, 1.94, 0.5))
  const splash = ring(scene, 0xffd37b, 1, 0.053, 0.68)
  const front = add(scene, new T.PointLight(0xffc95d, 0, 21, 1.8), 0, 2, -2)
  const sparks = dust(scene, 690, 13, 0, 15, 0xffdc77)
  const hide = () => {
    group.begin()
    group.finish()
    halos.forEach((v) => (v.visible = false))
    splash.visible = false
    front.intensity = 0
  }
  hide()
  function draw(t, mode = 'pack', clock = t) {
    group.begin()
    sparks(clock)
    const b = s.boss
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? 1 : -1,
        k = Math.ceil(i / 2)
      const v = (i * TAU) / n + clock * 0.23
      let x,
        z,
        ahead,
        speed = 0
      const r = 1.23 + 0.04 * sin(39 * i) - (i === 0 ? 0.27 : 0)
      const wind = ramp(1.5, 1.07, s.rally) * ramp(0, 0.71, s.rally)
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
        x = b.x + sin(v) * d
        z = b.z + cos(v) * d
        ahead = v + PI
        speed = s.rally > 0 ? 5.29 : 1.26
      }
      a.place(
        clock + 0.23 * i,
        x,
        z,
        ahead,
        s.rally > 0.85 ? 'dash' : mode === 'arrival' && speed === 0 ? 'bark' : 'guide',
        speed,
        wind * 0.59
      )
      group.capture(r, i % 2 ? 0xffe1b8 : 0xfff8c9)
      const h = halos[i]
      h.visible = true
      h.position.set(x, 0.76 + wind * 0.53, z)
      h.material.opacity = 0.36 + 0.16 * sin(2.2 * clock + i)
    }
    group.finish()
    splash.visible = mode === 'arrival' || s.shock > 0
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
