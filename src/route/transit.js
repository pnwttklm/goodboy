import {
  T,
  V,
  add,
  node,
  box,
  post,
  beam,
  bake,
  flat,
  sign,
  glow,
  ramp,
  sin,
  random,
  canvasMap,
} from '../stage.js'
import { master } from './master.js'
import { atmosphere, skyline } from './air.js'

// The last westbound train. The camera and passengers share the carriage
// frame. Only scenery moves, so paws, fingers and brass remain in contact.
export function lastTrain(view, reduced = false) {
  const { scene, mochi, krit, shot, sun } = view
  const at = new V()
  const X = 423
  const car = node(scene, X, 0, 0),
    wall = node(car),
    land = node(scene, X, 0, 0)
  const sky = atmosphere(view, 'siam')
  const dawn = node(scene, X, -14, -54)
  skyline(dawn, 'siam')
  const rng = random(1781)
  scene.fog.color.setHex(0xf0ab85)
  scene.fog.density = 0.0127
  sun.color.setHex(0xffa260)
  sun.intensity = 3.1
  const blush = add(car, new T.PointLight(0xffb766, 1.64, 4.22, 1.63), 0.83, 1.27, -1)
  add(car, new T.PointLight(0xb7e5ff, 1.12, 3.23, 1.79), -0.64, 1.74, 1.23)
  const white = 0xe9e4d9,
    rubber = 0x172934,
    steel = 0x8795a0
  const strip = flat(0xffe3ae)
  box(wall, 0x485962, 0, -0.061, 0, 14, 0.12, 3.48)
  box(wall, white, 0, 2.43, 0, 14, 0.16, 3.48)
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.51
    box(wall, 0x758084, x, 0, 0, 0.018, 0.005, 3.44)
    box(wall, 0x52636c, x, 2.347, 0, 0.008, 0.014, 3.44)
  }
  for (const z of [-0.58, 0.58]) {
    box(wall, steel, 0, 2.32, z, 14, 0.09, 0.31)
    box(wall, strip, 0, 2.267, z, 14, 0.04, 0.24)
    beam(wall, steel, new V(-7, 2.13, z), new V(7, 2.13, z), 0.019)
  }
  const straps = []
  for (let i = -10; i < 11; i++) {
    const x = i * 0.53
    const p = node(car, x, 2.13, -0.58)
    box(p, 0xd39e34, 0, -0.093, 0, 0.039, 0.202, 0.02)
    for (const side of [-1, 1]) beam(p, 0xffba3d, new V(0, -0.17, 0), new V(side * 0.082, -0.304, 0), 0.015)
    beam(p, 0xffba3d, new V(-0.081, -0.304, 0), new V(0.081, -0.304, 0), 0.017)
    straps.push(bake(p))
  }
  for (let i = -1; i <= 1; i++) {
    const g = node(wall, i * 4.32, 0, -1.51)
    box(g, white, 0, 0.422, 0, 4.32, 0.844, 0.16)
    box(g, white, 0, 2.182, 0, 4.32, 0.54, 0.16)
    box(g, 0x8c9c9e, 0, 0.12, 0.09, 4.32, 0.24, 0.024)
    box(g, 0x174857, 0, 0.286, 0.31, 3.55, 0.29, 0.41)
    for (const y of [0.826, 1.94]) {
      box(g, rubber, 0, y, 0.018, 4.09, 0.11, 0.197)
      box(g, steel, 0, y, 0.118, 4.094, 0.048, 0.021)
    }
    for (const side of [-1, 1]) {
      box(g, white, side * 2.036, 1.41, 0, 0.248, 1.26, 0.16)
      box(g, rubber, side * 1.93, 1.41, 0.05, 0.064, 1.076, 0.144)
      post(g, steel, side * 1.85, 1.165, 0.714, 0.024, 2.33)
      box(g, 0x276778, side * 1.85, 0.49, 0.359, 0.15, 0.83, 0.665)
      beam(g, steel, new V(side * 1.85, 0.908, 0.22), new V(side * 1.85, 0.908, 0.716), 0.029)
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.502
      box(g, 0x1d5c6a, x, 0.415, 0.352, 0.499, 0.092, 0.527)
      box(g, 0x328695, x, 0.462, 0.38, 0.487, 0.036, 0.49)
      box(g, 0x2b7586, x, 0.613, 0.137, 0.482, 0.409, 0.112).rotation.x = -0.16
      box(g, 0x47949e, x, 0.461, 0.621, 0.499, 0.055, 0.041)
    }
    box(g, 0x173638, 0, 2.141, 0.081, 2.77, 0.235, 0.037)
    sign(g, 'สยาม     S I A M      →', '#11242b', '#ffc770', 0, 2.141, 0.103, 1.71, 0.184)
    box(g, strip, 0, 2.004, 0.088, 4.12, 0.016, 0.042)
  }
  const film = canvasMap(1024, 256, (ctx, w, h) => {
    let grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#99bddb')
    grad.addColorStop(0.66, '#789fa500')
    grad.addColorStop(1, '#44637a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(240,247,251,.41)'
      ctx.fillRect(rng(0, w), rng(15, 70), rng(16, 140), rng(1, 5))
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = 'rgba(250,255,252,.64)'
      ctx.fillRect(rng(0, w), rng(0, h), rng(1, 3), rng(0.8, 1.8))
    }
  })
  add(
    car,
    new T.Mesh(
      new T.PlaneGeometry(12.91, 1.14),
      new T.MeshBasicMaterial({ map: film, transparent: true, opacity: 0.19, depthWrite: false })
    ),
    0,
    1.364,
    -1.51
  )
  glow(car, 0xffbf64, 1.22, 1.36, -1.39, 2.4, 1.72, 0.18)
  bake(wall)
  // The actual master landmarks pass in route order, with the park as a
  // wider view between the two commercial districts.
  for (const [id, x, y, z] of [
    ['truepark', -8, -10, -31],
    ['em', 44, -7.1, -26],
    ['lumphini', 100, -4.5, -65],
    ['central', 157, -8, -42],
    ['wat', 209, -6.95, -38],
  ]) {
    const g = master(land, id)
    g.position.set(x, y, z)
    g.traverse((o) => {
      o.castShadow = o.receiveShadow = false
    })
  }
  const parapet = node(land)
  box(parapet, 0x968582, 95, -0.86, -3.72, 345, 1.7, 0.33)
  for (const y of [0.23, 0.54]) box(parapet, 0x635e63, 95, y, -3.68, 345, 0.065, 0.076)
  for (let n = -10; n <= 48; n++) {
    const x = n * 5.38
    post(parapet, 0x6d6b73, x, 0.14, -3.68, 0.052, 0.98)
    if (n % 5 === 2) {
      box(parapet, 0x52545e, x, -0.42, -10, 0.37, 13, 0.47)
      box(parapet, 0x634754, x, 3.13, -9.95, 0.72, 0.64, 0.47)
      box(parapet, flat(0xffd698), x, 3.16, -9.69, 0.61, 0.38, 0.1)
    }
    if (n % 3 === 1 && (x < 68 || x > 128)) {
      const y = rng(-6.5, -3.1)
      box(parapet, rng.pick([0x7c978c, 0x837373, 0xcaab83]), x, y - 3.1, -15, 13, 6.2, 6)
      box(parapet, 0xb99b82, x, y, -15, 13.21, 0.26, 6.2)
    }
  }
  bake(parapet)
  return (t, now) => {
    land.position.x = X - t * 18.9
    dawn.position.x = X + 19 - t * 3.15
    const sway = reduced ? 0 : 0.013 * sin(t * 2.32) + 0.002 * sin(t * 16)
    for (const [i, h] of straps.entries()) h.rotation.z = 2 * sway + 0.004 * sin(3.3 * t + i * 0.52)
    blush.intensity = 1.68 + 0.3 * sin(t * 3.6) + 0.46 * sin(t * 0.67)
    const turn = ramp(4.46, 6.1, t)
    const pet = ramp(7.41, 9.33, t)
    krit.place(now, X - 0.32, -0.988, 0.12, 'seated')
    krit.head.rotation.y += 0.45 * turn
    krit.head.rotation.x += 0.19 * pet
    mochi.place(
      now,
      X + 0.37,
      -0.18,
      0.87 - 3.13 * turn,
      t > 5.36 && t < 5.76 ? 'bark' : t < 7 ? 'listen' : 'wag',
      0,
      0.02,
      -0.76 * pet
    )
    krit.touch(mochi.head.localToWorld(at.set(0.021, 0.109, 0.043 * sin(8 * t))), pet)
    const take = (a, b, p, q) => {
      for (const k of [p, q]) {
        k[0] += X
        k[3] += X
        k[1] += sway
      }
      shot(t, a, b, p, q)
    }
    if (t < 3.7)
      take(0, 3.7, [1.39, 1.47, 2.71, -0.16, 0.86, -0.89, 45], [0.58, 1.09, 2.12, 0.12, 0.82, -0.81, 49])
    else if (t < 7.23)
      take(3.7, 7.23, [0.79, 1.36, 0.21, 0.09, 1.19, -6, 52], [0.59, 1.39, -0.71, 0.69, 0.91, -6, 44])
    else
      take(7.23, 11.52, [1.47, 1.09, 0.21, 0.16, 0.96, -0.72, 43], [1.17, 0.81, 0.11, 0.11, 0.89, -0.684, 38])
    sky(now, { x: X, z: 0 }, 0)
    return true
  }
}
