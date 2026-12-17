import {
  T,
  V,
  add,
  actor,
  box,
  node,
  flat,
  ball,
  post,
  beam,
  bake,
  glow,
  sign,
  random,
  PI,
  sin,
  cos,
  ramp,
  mix,
} from '../stage.js'
import { pool } from './air.js'
import { plume } from './signal.js'

// Red velvet, polished trim, trays of rings, a broken front and the
// gold-weight board seen at the entrance of Thai gold shops.
export function goldShop(shop, side) {
  const amber = flat(0xffbc38),
    white = flat(0xffefac),
    fire = flat(0xff4122),
    red = 0x810d12
  const rng = random(908 + side)
  box(shop, red, 0, 1.33, 0.86, 6.19, 2.57, 0.12)
  for (const x of [-2.91, -0.04, 2.91]) {
    box(shop, 0x641319, x, 1.31, 1.08, 0.19, 2.62, 0.46)
    box(shop, amber, x, 1.31, 1.32, 0.034, 2.57, 0.03)
  }
  for (const k of [-1, 1]) {
    box(shop, 0x351318, k * 1.47, 1.7, 0.968, 2.68, 1.59, 0.06)
    box(shop, flat(0xaa1519), k * 1.47, 1.7, 1.004, 2.45, 1.36, 0.044)
    for (let i = 0; i < 9; i++) {
      const x = k * 1.47 + (i - 4) * 0.26
      const h = rng(0.31, 0.68)
      for (const m of [-1, 1])
        beam(shop, i % 3 ? amber : white, new V(x + m * 0.078, 2.27, 1.079), new V(x, 2.27 - h, 1.066), 0.009)
      box(shop, amber, x, 2.25 - h, 1.07, 0.04, 0.078, 0.014).rotation.z = PI / 4
    }
  }
  sign(shop, 'ทองคำ   ๙๖.๕%', '#630a10', '#ffd87a', 1.91, 1.18, 1.2, 1.41, 0.38)
  const glass = new T.MeshStandardMaterial({
    color: 0x95e6fa,
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
    roughness: 0.14,
  })
  for (const x of [-1.56, 1.56]) {
    const b = node(shop, x, 0, 1.92)
    box(b, red, 0, 0.42, 0, 2.73, 0.84, 0.72)
    for (const h of [0.13, 0.7, 0.83, 0.93, 1.16])
      box(b, h === 1.16 ? white : amber, 0, h, 0.37, 2.75, 0.026, 0.027)
    for (const j of [-1, 1]) box(b, amber, j * 1.34, 0.94, 0.32, 0.028, 0.48, 0.043)
    for (let k = -5; k <= 5; k++) {
      box(b, k % 3 ? 0xd6912f : 0xffbd56, 0.21 * k, 0.907, 0.066, 0.17, 0.091, 0.4)
      box(b, amber, 0.21 * k, 0.966, 0.05, 0.16, 0.019, 0.36)
    }
    if (x === 1.56) box(b, glass, 0, 1.03, 0.37, 2.63, 0.28, 0.023)
    else
      for (let k = 0; k < 22; k++) {
        box(
          b,
          k % 2 ? 0xeacfa2 : 0x8fc3ba,
          rng(-0.94, 0.96),
          0.046,
          rng(0.39, 2.12),
          rng(0.034, 0.133),
          0.021,
          0.16,
          rng(0, PI)
        )
      }
  }
  box(shop, 0x740e1a, 0, 2.59, 1.58, 6.24, 0.11, 2.16)
  for (let k = -5; k <= 5; k++) {
    post(shop, white, k * 0.527, 2.51, 2.44, 0.056, 0.079)
    if (k % 2) {
      post(shop, 0x441a0c, k * 0.527, 1.59, 2.38, 0.025, 1.82)
      post(shop, fire, k * 0.527, 1.47, 2.384, 0.016, 1.4)
    }
  }
  glow(shop, 0xff5a08, 0, 2.07, 2.22, 6.1, 2.31, 0.28)
  pool(shop, 0xff811c, 0, 0.048, 2.62, 6.86, 5.6, 0.47)
  // A section of the security grille sags over the broken counter.
  const bars = node(shop, -1.59, 2.43, 2.49)
  bars.rotation.z = 0.27 * side
  for (let i = 0; i < 7; i++) box(bars, 0x837270, 0, -i * 0.087, 0, 2.35, 0.053, 0.061)
  for (let i = -4; i <= 4; i++) box(bars, 0x857671, i * 0.256, -0.26, 0, 0.019, 0.53, 0.028)
}

function loot(scene) {
  const box3d = node(scene)
  box3d.userData.dynamic = true
  box(box3d, 0x65251d, 0, 0.062, 0, 0.51, 0.11, 0.36)
  box(box3d, flat(0xffca45), 0, 0.121, 0, 0.49, 0.029, 0.344)
  for (let i = -1; i < 2; i++) box(box3d, flat(0xffe392), i * 0.143, 0.158, 0, 0.12, 0.087, 0.24)
  const lid = node(box3d, 0, 0.115, -0.17)
  lid.rotation.x = -0.63
  box(lid, 0xb81913, 0, 0.156, 0, 0.51, 0.312, 0.032)
  box(lid, flat(0xffc152), 0, 0.155, 0.017, 0.48, 0.024, 0.015)
  glow(box3d, 0xff9c24, 0, 0.23, 0, 1.13, 0.68, 0.63)
  bake(box3d)
  return box3d
}

function pavementLitter(scene) {
  const r = random(742)
  const root = node(scene)
  for (let i = 0; i < 127; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * r(2.17, 7.06),
      z = r(-9, 14.43)
    const note = box(
      root,
      r.pick([0xded3b9, 0x768e83, 0xf7b79e, 0x8d8181]),
      x,
      0.036,
      z,
      r(0.072, 0.19),
      0.009,
      r(0.11, 0.24),
      r(0, PI)
    )
    note.rotation.x = r(-0.19, 0.18)
    if (i % 5 === 0) {
      const tin = post(root, r.pick([0x8b1018, 0xa58053, 0x777f84]), x, 0.067, z, 0.046, 0.16)
      tin.rotation.set(PI / 2, 0, r(0, PI))
    }
  }
  // Fallen signs and a trail of spilled tangerines by the breakfast carts.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++)
      ball(root, i % 3 ? 0xf08615 : 0xa9a330, side * r(4.8, 7.66), 0.087, r(3.21, 4.43), r(0.057, 0.09))
    const ad = node(root, side * 6.76, 0.39, 10.33)
    ad.rotation.set(0.21, side > 0 ? -0.86 : 0.87, side * 0.27)
    box(ad, 0xb6a094, 0, 0, 0, 0.93, 1.02, 0.064)
    sign(ad, side > 0 ? 'น้ำส้ม|๒๐ ฿' : 'บะหมี่|๔๐ ฿', '#94201a', '#ffe18a', 0, 0.02, 0.036, 0.86, 0.91)
  }
  bake(root)
  const motes = [],
    wind = new T.InstancedMesh(
      new T.PlaneGeometry(0.195, 0.128),
      new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0xf2cb9c }),
      42
    )
  const tform = new T.Object3D()
  for (let i = 0; i < wind.count; i++) motes.push([r(-0.53, 0.53), r(-6, 13.6), r(0, 8), r(0.55, 1.31)])
  wind.frustumCulled = false
  wind.userData.dynamic = true
  scene.add(wind)
  return (t) => {
    for (const [i, [x, z, offset, speed]] of motes.entries()) {
      const now = t * speed + offset,
        phase = (now % 8) / 8
      const h = 0.056 + (1.32 + 0.71 * cos(now * 2)) * sin(phase * PI) ** 4
      tform.position.set(mix(-7, 7, phase) + x, h, z + 0.62 * cos(now * 2.73))
      tform.rotation.set(PI / 2 + sin(now * 9) * h, now * 2, now * 1.7)
      tform.scale.setScalar(ramp(0, 0.085, phase) * (1 - ramp(0.93, 1, phase)))
      tform.updateMatrix()
      wind.setMatrixAt(i, tform.matrix)
    }
    wind.instanceMatrix.needsUpdate = true
  }
}

function jacket(scene, tint) {
  const a = actor(scene, 'worker')
  a.asset.traverse((o) => {
    if (o.isSkinnedMesh) o.material.userData.uniformTint = tint
  })
  return a
}

function tussle(a, b, t, scatter) {
  const u = t * 3.7,
    breakUp = ramp(0, 0.61, scatter)
  for (const [i, q] of [a, b].entries()) {
    const d = i === 0 ? -1 : 1
    const swing = Math.max(0, sin(u) * d) ** 5 * (1 - breakUp)
    const flinch = Math.max(0, sin(u - 0.46) * -d) ** 5 * (1 - breakUp)
    const space = 0.48 + 0.83 * breakUp + 0.11 * flinch - 0.125 * swing
    const x = 3.85 + 0.36 * cos(u * 0.5) + d * space
    q.place(
      t,
      x,
      7.89 + 0.36 * d - 0.23 * cos(u * 0.43) - breakUp * d,
      -1.95 * d + 0.123 * sin(u),
      breakUp > 0.8 ? 'shield' : 'idle'
    )
    q.torso.rotation.x = 0.21 + 0.18 * swing - 0.46 * flinch
    q.torso.rotation.y = d * 0.32 * swing
    q.head.rotation.y = -0.13 + d * (0.42 * flinch + 1.2 * breakUp)
    for (const { side, arm, fore } of q.arms) {
      const press = side === d ? swing : 0
      arm.rotation.set(-0.79 - 0.64 * press + 0.42 * breakUp, 0, side * (0.24 + 0.34 * flinch))
      fore.rotation.set(-1.76 + 1.63 * press, -side * 0.24, side * 0.12)
    }
  }
}

function sick(scene, x, z, d) {
  const tired = actor(scene, 'civilian'),
    help = actor(scene, 'medic')
  const shelter = node(scene, x + d * 0.15, 0, z - 0.27)
  box(shelter, 0x493e35, 0, 0.19, 0, 0.7, 0.37, 0.71)
  for (const i of [-1, 1]) box(shelter, 0x906857, 0, 0.12 + i * 0.09, 0, 0.77, 0.036, 0.74)
  box(shelter, 0xe3ddd4, d * 0.74, 0.146, 0.52, 0.43, 0.29, 0.31)
  box(shelter, 0xb3191b, d * 0.74, 0.146, 0.68, 0.186, 0.057, 0.018)
  box(shelter, 0xb3191b, d * 0.74, 0.146, 0.68, 0.057, 0.176, 0.018)
  bake(shelter)
  return (t) => {
    tired.place(t, x, z, 0.59 * d, 'seated')
    tired.torso.rotation.x = 0.53 + 0.064 * sin(3.61 * t)
    tired.head.rotation.x = 0.43 + 0.11 * sin(1.26 * t)
    help.place(t, x + d * 0.89, z + 0.32, -1.88 * d, 'comfort')
    help.torso.rotation.x = 0.52 + 0.037 * cos(t * 5.4)
    help.head.rotation.y = 0.42 * cos(t * 1.2)
    for (const { arm, fore } of help.arms) {
      arm.rotation.x = -0.91 + 0.12 * sin(t * 4.3)
      fore.rotation.x = -0.37
    }
  }
}

// The interval before the dog gets close is a standoff. Carry the case
// with the thief's hand. The two possible endings play in the same street.
export function stampede(scene, s) {
  const cash = loot(scene)
  const thief = actor(scene, 'thief'),
    accomplice = actor(scene, 'thief')
  const vendor = jacket(scene, 0xb11718),
    clerk = actor(scene, 'civilian')
  const man = actor(scene, 'survivor'),
    other = actor(scene, 'guard')
  const patient = sick(scene, 6.46, 0.87, -1),
    patient2 = sick(scene, -6.64, 15.29, 1)
  const bystanders = [
    actor(scene, 'guard'),
    actor(scene, 'thief'),
    actor(scene, 'survivor'),
    actor(scene, 'medic'),
    actor(scene, 'civilian'),
  ]
  const runner = jacket(scene, 0x2b9492)
  const smoke = plume(scene, -5.8, 1.11, -1.45, {
    height: 5.83,
    width: 1.21,
    duration: 4.33,
    color: 0x39253b,
    hot: 0xfc7526,
    opacity: 0.58,
  })
  const vapour = plume(scene, 7.81, 1.26, -3.38, {
    height: 2.3,
    duration: 2.57,
    width: 0.69,
    hot: 0xeacc8e,
    color: 0xb0b9ba,
    opacity: 0.24,
    wind: -0.46,
  })
  const beam1 = glow(scene, 0xff271c, -7.52, 2.61, 6.05, 5, 3, 0.36)
  const flash = add(scene, new T.PointLight(0xff4621, 17, 7, 1.8), -6.26, 2.32, 7.38)
  const litter = pavementLitter(scene)
  const hand = new V(),
    loose = new V(),
    drop = new V()
  let arrested = false
  return (t, movie) => {
    const intro = movie ? t - 11 : 0
    const escape = movie || s.raidAt == null ? 0 : s.time - s.raidAt
    const sc = s.scareAt != null ? s.time - s.scareAt : 0
    const alarm = movie ? intro : escape
    const startled = s.scareAt != null
    const split = startled ? sc : Math.max(0, escape - 4.35)
    const phase = ramp(0.06, 1.42, startled ? escape - sc : escape)
    const dash = ramp(0.23, 4.14, split)
    const headOut = ramp(1.9, 6.93, escape)
    const run = startled ? dash : headOut
    const x = -6.87 + 3.57 * phase
    const z = 6.17 + 2.69 * phase
    const step = startled ? ramp(0, 0.5, sc) : headOut
    thief.place(
      t,
      x - 1.09 * run,
      z + run * 19,
      mix(0.98, 0.02, phase) - 0.23 * step,
      'idle',
      3.8 * sin(phase * PI) + 6.05 * sin(run * PI)
    )
    thief.torso.rotation.x = 0.17 + 0.24 * (1 - step) + 0.11 * sin(3.67 * t)
    thief.head.rotation.y = 0.51 * sin(t * 1.83) - 0.64 * step
    const { arm, fore } = thief.arms[1]
    arm.rotation.x = -0.49 + 0.17 * sin(4.4 * t)
    fore.rotation.x = -0.97
    thief.hand.getWorldPosition(hand)
    cash.position.copy(hand)
    cash.position.y -= 0.067
    cash.rotation.y = 0.46 + 0.18 * sin(t * 2.8)
    if (startled) {
      if (!arrested) {
        drop.copy(cash.position)
        arrested = true
      }
      const fall = ramp(0, 0.58, sc),
        reach = ramp(1.87, 2.66, sc)
      loose.set(x + 0.39, 0.052, z + 0.47)
      cash.position.lerpVectors(drop, loose, fall)
      cash.position.y += 0.29 * sin(PI * fall)
      cash.rotation.z = -0.66 * sin(PI * fall)
      const grab = ramp(0.18, 1.91, sc)
      const dx = mix(-5.95, x + 0.13, grab)
      vendor.place(
        t,
        dx,
        mix(7.61 + 0.83 * phase, z + 0.88, grab) + 0.21 * sin(PI * reach),
        1.19 - 1.06 * phase + grab * 1.63 - 2.69 * reach,
        sc > 1.47 && sc < 2.44 ? 'pet' : 'idle',
        2.37 * sin(PI * ramp(0.36, 1.84, sc))
      )
      if (sc > 2.24) vendor.arms[1].fore.rotation.x = -1.36 * ramp(2.24, 2.66, sc)
      vendor.hand.getWorldPosition(hand)
      cash.position.lerp(hand, reach)
      cash.position.y -= 0.08 * reach
    } else {
      vendor.place(t, -5.94, 7.61 + 0.83 * phase, 1.23 - 1.06 * phase, 'wave')
    }
    if (run > 0.99) {
      thief.hide()
      if (!startled) cash.visible = false
    }
    const move = ramp(0.12, 4.41, escape)
    accomplice.place(
      t,
      -7.59 + 3.78 * move,
      4.62 + 21.4 * move,
      move ? 0.22 : -1.51,
      'threat',
      6.4 * sin(PI * move)
    )
    if (move > 0.98) accomplice.hide()
    clerk.place(t, -7.24, 5.49 + 0.14 * sin(t * 2.39), 1.72, 'shield')
    tussle(man, other, t, split)
    patient(t)
    patient2(t)
    // The second robbery, a panicked crossing and runners between the
    // carts. Their starts are staggered so the whole street never resets.
    const flee = ramp(0, 4.8, alarm)
    bystanders[0].place(t, 6.38, 7.05, -1.33, 'shield')
    bystanders[1].place(
      t,
      7.65 - 4.25 * flee,
      5.48 + 21.76 * flee,
      flee > 0.01 ? -0.28 : 1.46,
      'threat',
      6.6 * sin(flee * PI)
    )
    if (flee > 0.99) bystanders[1].hide()
    for (let i = 2; i < 5; i++) {
      const d = i % 2 ? -1 : 1
      const h = ramp((i - 2) * 0.69, (i - 2) * 0.69 + 6.72, alarm)
      bystanders[i].place(
        t,
        d * (3.34 + 0.81 * sin(i + PI * h)),
        5.37 - (i - 2) * 3.38 + 22 * h,
        0.15 * cos(i + PI * h),
        h > 0 ? 'idle' : 'shield',
        5.14 * sin(h * PI)
      )
      if (h > 0.975) bystanders[i].hide()
    }
    const cross = ramp(0, 2.17, alarm)
    runner.place(t, 5.85 - 10.42 * cross, 5.61 - 0.36 * sin(PI * cross), -1.64, 'idle', 5.67 * sin(PI * cross))
    if (cross === 1) runner.head.rotation.y = 1.8
    const w = 0.5 + 0.5 * cos(t * 8)
    beam1.material.opacity = 0.28 + 0.47 * w
    flash.intensity = 9 + 16 * w
    smoke(t + 3)
    vapour(t + 4)
    litter(t + 6)
  }
}
