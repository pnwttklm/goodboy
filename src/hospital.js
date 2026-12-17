import { T, stage, actor, node, box, flat, glow, post, sign, bake, add, V, ramp, PI } from './stage.js'
import { plaza } from './siriraj.js'
import { model } from './cast.js'

// A warm rectangle through the last layer of glass. Both leaves stay open
// on the final frame so the handler's request carries into the ward.
function intake(scene) {
  const vestibule = node(scene, 0, 0, -10.2)
  const still = node(vestibule)
  const metal = 0x547379,
    teal = 0x226165,
    white = 0xede6d5
  const peach = flat(0xffe2bd),
    amber = flat(0xeeb588),
    sun = flat(0xfff5d3)
  box(still, sun, 0, 1.58, -4.15, 4.6, 3.16, 0.062)
  box(still, peach, 0, 0.006, -2.01, 4.67, 0.014, 4.23)
  box(still, amber, 0, 3.03, -2.02, 4.93, 0.1, 4.26)
  for (let n = 0; n < 6; n++) {
    const z = -0.12 - n * 0.77,
      w = 2.19 - 0.109 * n
    box(still, metal, 0, 0.016, z, 4.43, 0.003, 0.01)
    box(still, sun, 0, 2.934 - n * 0.047, z, 1.03 - 0.077 * n, 0.04, 0.176)
    for (const side of [-1, 1]) {
      box(still, peach, side * w, 1.46, z, 0.18, 2.97, 0.88)
      box(still, amber, side * (w - 0.093), 1.13, z, 0.096, 0.16, 0.775)
      box(still, teal, side * (w - 0.12), 1.27, z, 0.048, 0.047, 0.78)
      box(still, amber, side * (w - 0.11), 1.39, z - 0.39, 0.117, 2.78, 0.067)
      box(still, teal, side * 0.95, 0.017, z, 0.083, 0.003, 0.86)
    }
  }
  for (const side of [-1, 1]) {
    box(still, flat(0xf6c799), side * 1.26, 1.54, -4.02, 0.69, 3.08, 0.05)
    box(still, peach, side * 1.21, 1.28, -3.96, 0.71, 2.5, 0.08)
    box(still, teal, side * 1.21, 1.1, -3.87, 0.71, 0.108, 0.06)
    box(still, teal, side * 1.21, 2.14, -3.87, 0.39, 0.32, 0.06)
    box(still, white, side * 1.21, 2.14, -3.81, 0.072, 0.213, 0.06)
    box(still, white, side * 1.21, 2.14, -3.81, 0.213, 0.072, 0.06)
  }
  sign(still, 'หอผู้ป่วย    ↑    WARDS', '#28535a', '#fff4dc', 0, 2.63, -2.68, 1.98, 0.378)
  box(still, teal, 0, 3.14, 0, 9.21, 0.41, 0.28)
  box(still, flat(0xffe6b5), 0, 2.916, 0.08, 4.36, 0.044, 0.06)
  sign(still, 'ฉุกเฉิน   •   EMERGENCY', '#1a5256', '#fff6e4', 0, 3.14, 0.151, 3.24, 0.32)
  const doors = []
  for (const side of [-1, 1]) {
    box(still, metal, side * 2.16, 1.5, 0, 0.096, 3, 0.143)
    box(still, flat(0x9cc2bc), side * 3.36, 1.47, -0.04, 2.34, 2.92, 0.08)
    for (const y of [0.21, 1.27]) box(still, teal, side * 3.36, y, 0.022, 2.37, 0.156, 0.054)
    const door = node(vestibule)
    box(door, 0x9abdb5, 0, 1.48, 0.038, 2.13, 2.89, 0.056)
    box(door, flat(0x9fc7bd), 0, 1.76, 0.08, 2, 2.11, 0.02)
    box(door, teal, 0, 1.26, 0.104, 2.104, 0.186, 0.013)
    for (const y of [0.11, 2.85]) box(door, metal, 0, y, 0.075, 2.13, 0.092, 0.074)
    for (const x of [-1.03, 1.03]) box(door, metal, x, 1.49, 0.057, 0.061, 2.89, 0.098)
    for (const y of [1.47, 1.53]) box(door, white, 0, y, 0.099, 2.03, 0.03, 0.024)
    post(door, metal, -0.84 * side, 1.2, 0.168, 0.022, 0.74)
    doors.push({ side, door: bake(door) })
    glow(vestibule, 0xffdf98, side * 1.61, 2.78, 0.3, 2.43, 0.92, 0.31)
  }
  const cart = node(still, 1.71, 0, 1.29)
  cart.rotation.y = -0.34
  for (const y of [0.25, 0.76]) box(cart, white, 0, y, 0, 1.09, 0.045, 0.67)
  for (const x of [-0.47, 0.47])
    for (const z of [-0.269, 0.269]) {
      post(cart, metal, x, 0.48, z, 0.023, 0.76)
      post(cart, 0x17293a, x, 0.12, z, 0.064, 0.124)
    }
  box(cart, teal, 0, 0.48, 0, 1.02, 0.42, 0.56)
  for (const y of [0.38, 0.58]) box(cart, white, 0, y, 0.31, 0.24, 0.03, 0.046)
  const kit = model('medicine')
  kit.scale.setScalar(0.67)
  const bounds = new T.Box3().setFromObject(kit)
  kit.position.set(0, 0.788 - bounds.min.y, 0)
  cart.add(kit)
  const lamp = add(vestibule, new T.PointLight(0xffd6a3, 0, 5, 1.8), 0, 1.56, 0.16)
  const light = glow(vestibule, 0xffdb9f, 0, 1.48, 0.36, 6.38, 4.71, 0)
  bake(still)
  return (t) => {
    const fraction = ramp(7.93, 9.82, t)
    for (const { door, side } of doors) door.position.x = side * (1.067 + fraction * 2.18)
    lamp.intensity = 0.41 + 3.22 * fraction
    light.material.opacity = 0.28 * fraction
  }
}

// Entering the hospital is the release after the crossing. The transfer
// starts on Mochi's vest and ends in Fah's hand in one continuous shot.
export function admission(g) {
  const view = stage({
    fog: 0x344a6b,
    density: 0.027,
    sky: 0xb5dafa,
    ground: 0x7074a5,
    key: 0xffdbb7,
    ambient: 1.67,
    strength: 2.1,
    sunPos: [-6, 13, 6],
  })
  const { scene, mochi, krit, shot, render } = view
  const surroundings = plaza(scene),
    open = intake(scene)
  const fah = actor(scene, 'medic')
  const packageNode = node(scene)
  box(packageNode, 0xdf781b, 0, 0, 0, 0.153, 0.096, 0.085)
  box(packageNode, 0x302924, 0, 0, 0.016, 0.042, 0.097, 0.078)
  box(packageNode, flat(0x74fce8), 0.042, 0.003, 0.05, 0.026, 0.04, 0.012)
  glow(packageNode, 0x71f3d1, 0, 0.011, 0.044, 0.39, 0.29, 0.54)
  krit.wrap.visible = true
  const a = new V(),
    b = new V()
  return {
    view,
    start() {
      g.score('quiet')
      g.sequence(
        'admit',
        11.76,
        ['SIRIRAJ    /    WANG LANG', 'The handover'],
        [
          [0.09, 'Dr. Fah|Krit! This way!', 'door'],
          [2.51, 'Krit|Take it. He got it all the way across.'],
          [5.71, 'Dr. Fah|The seal’s good. We can start.', 'save'],
          [7.66, null, 'lead'],
          [8.02, null, 'door'],
          [8.41, 'Krit|Leave the door open for him.', 'breath'],
        ],
        (t) => {
          const f = ramp(0, 2.76, t),
            handoff = ramp(3.45, 5.68, t),
            leave = ramp(8.67, 11.76, t)
          surroundings(39 + t, 1, g.options.reduced)
          open(t)
          mochi.place(
            t,
            -0.39,
            -3.85 - 3.47 * f,
            PI - 0.5 * f + 0.5 * leave,
            t < 2.78 ? 'guide' : t < 6 ? 'listen' : 'sit',
            t < 2.77 ? 1.37 : 0
          )
          krit.place(
            t,
            -1.11,
            -4.46 - 3.62 * f - 2.89 * leave,
            PI - 1.27 * f * (1 - leave),
            t > 7.76 ? 'weak' : 'idle',
            t < 2.78 ? 1.33 : t > 8.68 ? 0.94 : 0
          )
          fah.place(
            t,
            0.63,
            -7.75 - 2.89 * leave,
            -1.29 - 1.81 * leave,
            t > 2.18 && t < 6.31 ? 'pet' : 'idle',
            t > 8.68 ? 0.94 : 0
          )
          mochi.sample.visible = t < 3.45
          mochi.sample.getWorldPosition(a)
          fah.touch(a, ramp(2.67, 3.44, t) * ramp(5.77, 3.46, t))
          packageNode.visible = !mochi.sample.visible
          packageNode.position.lerpVectors(a, fah.hand.getWorldPosition(b), handoff)
          if (t < 3.24)
            shot(
              t,
              0,
              3.24,
              [1.13, 0.79, -9.93, -0.64, 0.91, -4.49, 54],
              [1.08, 0.86, -9.25, -0.54, 0.81, -6.67, 51]
            )
          else if (t < 6.66)
            shot(
              t,
              3.24,
              6.66,
              [0.32, 0.84, -4.83, -0.25, 0.91, -7.56, 40],
              [0.49, 1.11, -5.04, -0.18, 0.96, -7.49, 39]
            )
          else if (t < 8.34)
            shot(
              t,
              6.66,
              8.34,
              [-2.99, 1.37, -6.9, -0.51, 1.19, -7.81, 44],
              [-2.88, 1.29, -6.83, -0.43, 1.15, -7.82, 42]
            )
          else
            shot(
              t,
              8.34,
              11.76,
              [-0.41, 0.76, -4.66, -0.22, 1.18, -9.49, 43],
              [-0.69, 0.68, -5.44, -0.18, 1.09, -9.55, 39]
            )
          render(t < 7.69)
        },
        () => g.enter('ward')
      )
    },
  }
}
