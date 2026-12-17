// A second riverbank for the audience to see behind the pair on their way home.
import { T, PI, add, box, ball, glow, node, post, beam, flat, paint, V, cos, sin, random } from './stage.js'
import { hall, brass, tower } from './route/royal.js'
import { vehicle } from './vehicles.js'

export function skylineWalk(scene, set, daylight = false) {
  const r = random(daylight ? 974 : 301),
    bronze = 0xb5762b,
    leaf = 0x677e46
  const far = node(set, 0, 0, daylight ? 26 : 19)
  const amber = flat(0xffd593)
  for (let i = -18; i <= 18; i++) {
    let x = i * 3.4,
      y = r(5.1, 18.4),
      z = r(7, 15) + (daylight ? 10 : 0)
    if (Math.abs(x) < 11) y *= daylight ? 0.25 : 0.56
    box(far, r.chance(0.5) ? 0x8491a6 : 0xb99b87, x, y / 2 - 1, z, 3.5, y, 5)
    for (let k = 0; k < y - 2; k += 1.12) {
      box(far, 0x50637b, x, k, z - 2.53, 3.32, 0.52, 0.12)
      if (k > 2 && r.chance(0.53)) box(far, amber, x + r(-1, 1), k, z - 2.61, 0.72, 0.46, 0.084)
    }
    if (i % 5 === 0) post(far, 0x5b5360, x, y, z, 0.064, 5.4)
  }
  // Receding tiers and a bell-shaped spire on the opposite bank.
  if (daylight) {
    const gold = brass()
    tower(far, gold, 1.8, 0, 7.6, 0.614)
    glow(scene, 0xffc664, -3.79, 6.4, 29.7, 18.4, 17.6, 0.62)
    for (let i of [-1, 1]) {
      hall(far, i * 8.09, 2.17, 0.47, PI + i * 0.12)
      tower(far, gold, i * 18.94, 0, 5.92, 0.63)
    }
  } else
    for (let j of [-2, -1, 0, 1, 2]) {
      const x = 3.8 * j + 2.37,
        z = 2 + 0.5 * Math.abs(j)
      const base = node(far, x, 0, z)
      box(base, 0xd3ab79, 0, 1.92, 0, 4.16, 4.12, 4.2)
      for (let k = -1; k <= 1; k++) {
        box(base, 0x694332, k * 1.17, 1.81, -2.11, 0.61, 2.58, 0.079)
        box(base, bronze, k * 1.17, 3.18, -2.11, 0.72, 0.162, 0.09)
      }
      for (let h = 0; h < 3; h++) {
        const roof = add(
          base,
          new T.Mesh(new T.ConeGeometry(3.8 - h * 0.51, 1.98, 4), paint(h % 2 ? 0xd58a3e : 0xad4422)),
          0,
          4.86 + h * 0.57,
          0
        )
        roof.rotation.y = PI / 4
        const d = 5.3 - h * 0.74
        box(base, bronze, 0, 3.88 + h * 0.57, 0, d, 0.095, d)
        for (let s of [-1, 1])
          beam(
            base,
            bronze,
            new V(d * 0.42 * s, 3.89 + h * 0.57, -d * 0.45),
            new V(d * 0.54 * s, 4.68 + h * 0.57, -d * 0.54),
            0.059
          )
      }
      const k = j === 0 ? 1.77 : j % 2 ? 0.39 : 0.91
      for (let i = 0; i < 8; i++)
        post(base, i % 3 ? bronze : 0xf2b447, 0, 6 + k * i * 0.285, 0, k * (1.02 - i * 0.104), 0.41 * k)
      add(base, new T.Mesh(new T.ConeGeometry(k * 0.39, 2.39 * k, 11), paint(0xe8a741)), 0, 6 + 3.4 * k, 0)
      post(base, 0xe4bd64, 0, 6 + 4.62 * k, 0, 0.034, 2.36 * k)
      ball(base, amber, 0, 6 + 5.81 * k, 0, 0.113)
    }
  if (!daylight)
    for (let j = -15; j <= 15; j++) {
      let x = j * 1.97,
        h = r(1.6, 3.4)
      if (Math.abs(x) < 4) continue
      post(far, 0x65523e, x, h * 0.43, -2.65, 0.13, h)
      const canopy = add(
        far,
        new T.Mesh(new T.IcosahedronGeometry(r(1.36, 1.94), 0), paint(j % 3 ? leaf : 0x4a7464)),
        x,
        h,
        -2.68
      )
      canopy.rotation.y = x
    }
  const gold = 0xffc870
  const sunX = daylight ? -6 : 8.12,
    sunY = daylight ? 6.98 : 11
  const sunZ = daylight ? 36 : 31
  if (!daylight) {
    ball(set, flat(0xffeda8), sunX, sunY, sunZ, 2.23)
    glow(scene, gold, sunX, sunY, sunZ - 3.4, 24, 22, 0.74)
    box(set, 0x766146, 0, 0.36, 11.86, 25, 0.72, 0.27)
    for (let i = -8; i <= 8; i++) post(set, 0x604330, 1.45 * i, 1.12, 11.86, 0.069, 2.35)
    box(set, 0x503a37, 0, 2.14, 11.86, 25, 0.063, 0.13)
    return
  }
  box(set, 0x706259, 0, 0.034, 19.76, 60, 0.06, 6.69)
  for (let i = -9; i <= 9; i++) {
    box(set, 0xe8d6ac, i * 3, 0.077, 19.76, 1.6, 0.021, 0.121)
    post(set, 0x41352c, i * 3.36, 0.51, 23.14, 0.065, 1.06)
    box(set, 0xc8aa79, i * 3.32, 0.16, 16.56, 3.29, 0.26, 0.33)
  }
  box(set, 0x404031, 0, 1.05, 23.13, 60, 0.062, 0.096)
  box(set, 0x404031, 0, 0.59, 23.13, 60, 0.051, 0.051)
  const taxi = vehicle(scene, 'taxi', 0xe3b44d, false),
    tuk = vehicle(scene, 'tuktuk', 0xcc4321, false)
  taxi.rotation.y = PI / 2
  tuk.rotation.y = -PI / 2
  const birds = []
  for (let i = 0; i < 7; i++) {
    const wing = node(scene),
      a = box(wing, 0x784837, -0.21, 0, 0, 0.45, 0.037, 0.092),
      b = box(wing, 0x784837, 0.21, 0, 0, 0.45, 0.037, 0.092)
    birds.push({ wing, a, b, i })
  }
  return (t) => {
    taxi.position.set((((t + 1) * 5) % 64) - 32, 0.061, 21.09)
    tuk.position.set(29 - (((t + 6) * 4.9) % 57), 0.061, 18.21)
    for (let { wing, a, b, i } of birds) {
      let flap = sin(t * 6 + i * 4) * 0.47
      a.rotation.z = flap - 0.36
      b.rotation.z = -a.rotation.z
      wing.position.set(
        25 - ((t * 2.1 + i * 0.95) % 48),
        6.46 + 0.57 * i + 0.2 * cos(1.6 * t + i),
        22 + 0.51 * i
      )
    }
  }
}
