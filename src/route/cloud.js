import { master } from './master.js'
import { model } from '../cast.js'
import {
  T,
  paint,
  add,
  box,
  post,
  ball,
  bake,
  node,
  PI,
  random,
  flat,
  glow,
  sign,
  pavement,
  dust,
} from '../stage.js'
import { prototypes, exhibition } from './gear.js'
import { radioModel, beaconModel, treats, gadget } from './props.js'
import { pool, viaduct } from './air.js'

const cream = 0xe6ddc8,
  steel = 0x504940,
  white = 0xe6e4de,
  brass = 0xb58a59,
  oak = 0xad6f47
const line = flat(0xffe5a4),
  screen = flat(0x203952)
function lift(p, b) {
  const r = node(p, b.x, b.z < -59 ? 23 : 1.25, b.z + (b.z < -59 ? 0 : b.d / 2 - 1.44))
  if (b.z < -59) r.rotation.y = PI
  box(r, 0x584c3e, 0, 2.34, 0, 4.96, 4.68, 2.96)
  for (const i of [-1, 1]) {
    box(r, 0xc7c0ae, 0.705 * i, 1.62, 1.51, 1.393, 3.23, 0.077)
    box(r, brass, 1.47 * i, 1.65, 1.54, 0.118, 3.32, 0.19)
    box(r, line, 1.59 * i, 1.65, 1.55, 0.052, 3.34, 0.062)
  }
  box(r, brass, 0, 3.32, 1.56, 2.99, 0.196, 0.15)
  box(r, 0x342e2a, -1.82, 1.076, 1.53, 0.32, 0.5, 0.071)
  ball(r, line, -1.82, 1.06, 1.611, 0.061, 0.061, 0.012)
  sign(
    r,
    b.z < -59 ? '↓   G   /   Courtyard' : '↑   7   /   Game Jam',
    '#362e28',
    '#ffe3ae',
    0,
    3.88,
    1.52,
    3.31,
    0.72
  )
  pool(r, 0xffdc89, 0, 0.044, 1.89, 5, 2.84, 0.4)
}
function miniMart(g) {
  const rng = random(101)
  const orange = flat(0xff7326),
    green = flat(0x13976b),
    red = flat(0xe34323)
  const front = node(g, 9.05, 1.25, 14.29)
  box(front, cream, 0, 3.22, 0, 9, 0.9, 0.27)
  for (const [i, c] of [green, red, orange].entries()) box(front, c, 0, 3.03 + i * 0.18, 0.17, 9, 0.149, 0.052)
  sign(front, '7-ELEVEN', '#fcf9e8', '#087248', 0, 3.33, 0.234, 3.51, 0.96)
  sign(g, 'OPEN   24 H', '#176950', '#ffecae', 13.16, 3.05, 11.14, 2.64, 0.61, -PI / 2)
  for (const i of [-1, 1]) box(front, 0x6f6a5f, i * 4.43, 1.42, 0, 0.12, 2.84, 0.26)
  box(front, 0x91867b, 0, 3.93, -3.08, 10, 0.24, 7)
  for (let i = -1; i <= 1; i++) box(front, flat(0xfefde8), i * 3.14, 3.77, -3.17, 0.23, 0.086, 5.66)
  for (let j = 0; j < 4; j++) {
    const x = 13.57
    const z = 8.63 + j * 1.71
    box(g, 0x262b30, x, 2.49, z, 1.12, 2.46, 1.57)
    box(g, 0xd1e6df, x - 0.58, 2.63, z, 0.096, 2.14, 1.42)
    box(g, flat(0xe4fbf0), x - 0.64, 3.45, z, 0.066, 0.28, 1.47)
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 7; col++)
        box(
          g,
          rng.pick([0xad4632, 0xf9c044, 0x57a4bd, 0xe3ecb6, 0x91c874]),
          x - 0.66,
          1.81 + row * 0.442,
          z - 0.61 + col * 0.205,
          0.089,
          0.326,
          0.149
        )
  }
}
function room(g) {
  const top = node(g, 0, 23, -40)
  pavement(top, 32, 24, -34.5, '#796f66', 0.57, '#5a4f43', 'plank')
  box(top, cream, 0, 4.62, -34.5, 32, 0.17, 24)
  box(top, 0x282b31, 0, 2.18, -46.16, 31, 4.49, 0.38)
  for (const x of [-8.4, -2.8, 2.8, 8.4]) {
    box(top, steel, x, 4.15, -36.2, 0.13, 0.27, 19)
    box(top, line, x, 3.99, -36.2, 0.11, 0.075, 18)
  }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 9; j++) {
      const x = -10.47 + i * 20.94,
        z = -30.6 - j * 1.86
      box(top, steel, x, 2.25, z, 0.35, 4.5, 0.13)
      sign(
        top,
        j % 3 === 0 ? 'TEAM   0' + (j + i + 1) : j % 3 === 1 ? 'AI    GAME    JAM' : 'MAKE   •   PLAY',
        '#323640',
        '#ffce6a',
        x + (i ? -0.29 : 0.29),
        2.37,
        z,
        1.82,
        0.38,
        i ? -PI / 2 : PI / 2
      )
    }
  sign(top, 'SAVE THE WORLD|BANGKOK    /    AI GAME JAM', '#151b27', '#ffcf62', 3.99, 2.4, -45.77, 8.31, 3.4)
  sign(top, '07     /     Jam room', '#292f39', '#fbe8ad', 6.08, 3.52, -28.8, 5.44, 0.94)
  sign(top, 'INFINITE   CORRIDOR', '#292f39', '#c4f0db', -6, 2.75, -45.77, 6.91, 0.86)
  for (let j = -1; j <= 1; j++) {
    post(top, steel, 3.77 + 3.13 * j, 1.01, -43.83, 0.043, 1.62)
    ball(top, 0x222125, 3.77 + 3.13 * j, 1.83, -43.83, 0.084)
  }
}
// A volunteer left the same jasmine garland at the bench and on the desk.
const petal = new T.IcosahedronGeometry(1, 0)
function jasmine(root, x, y, z) {
  const strand = node(root, x, y, z)
  const bud = (c, x, y, z, w, h = w, d = w) => {
    const part = add(strand, new T.Mesh(petal, paint(c)), x, y, z)
    part.scale.set(w, h, d)
  }
  const flowers = [0xefecce, 0xdedfb8, 0xfff4de, 0xf2eac7]
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    const posX = 0.162 * Math.cos(a),
      posZ = 0.116 * Math.sin(a)
    const color = flowers[i % 4]
    bud(color, posX, 0.028, posZ, 0.031, 0.029, 0.028)
    for (let n = 0; n < 4; n++) {
      const t = n * PI * 0.5 + i
      bud(color, posX + 0.023 * Math.sin(t), 0.046, posZ + 0.023 * Math.cos(t), 0.016, 0.016, 0.019)
    }
    bud(0xe6b459, posX, 0.053, posZ, 0.009)
  }
  for (const side of [-1, 1]) {
    const leaf = node(strand, 0.075 * side, 0.017, 0.09)
    leaf.rotation.y = 0.68 * side
    ball(leaf, 0x526839, 0, 0, 0.029, 0.034, 0.012, 0.084)
    for (let i = 0; i < 6; i++)
      bud(i % 2 ? 0xb74427 : 0xd5622f, 0.017 * side, 0.039, 0.124 + 0.025 * i, 0.023, 0.022, 0.021)
  }
}
function jamPrototypes(scene, g, s) {
  // Three student stations on the way to Fah's radio. The other Blender
  // props are display pieces and share a separate interactive test lab.
  const available = prototypes.map((item, i) => {
    const { x } = item,
      z = -77.9
    const station = node(g, x, 23, z)
    post(station, 0x20343a, 0, 0.888, 0, 0.439, 0.082)
    post(station, flat(0x83f5d4), 0, 0.937, 0, 0.405, 0.016)
    post(station, 0x182832, 0, 0.956, 0, 0.388, 0.025)
    for (const side of [-1, 1]) post(station, steel, side * 0.518, 1.437, -0.38, 0.017, 1.19)
    const plaque = sign(
      station,
      item.name.toUpperCase() + '|' + item.label,
      '#123231',
      '#b9ffdb',
      0,
      1.97,
      -0.34,
      2.35,
      0.67
    )
    const display = gadget(scene, item.id, 0.58)
    display.position.set(x, 23.975, z)
    const pulse = glow(scene, 0x70efc6, x, 24.168, z + 0.19, 1.12, 1.17, 0.32)
    const picked = sign(scene, 'EQUIPPED', '#a6f9cf', '#142825', x, 24.207, z + 0.088, 1.03, 0.274)
    return (t) => {
      // Keep labels out of the camera boom after passing a desk.
      plaque.visible = s.player.z > z - 0.24
      const active = s.story.gear === item.key
      display.visible = pulse.visible = !active
      picked.visible = active
      display.rotation.y = t * 0.56 + i * 2.11
      pulse.material.opacity = 0.22 + 0.09 * Math.sin(t * 3.3 + i)
    }
  })
  for (const [i, id] of exhibition.entries()) {
    const x = (i > 1 ? 6.3 : -6.1) + (i % 2 ? 0.26 : -0.26)
    const art = gadget(scene, id, 0.316)
    art.position.set(x, 23.855, -73)
    art.rotation.y = i % 2 ? -0.39 : 0.67
  }
  const entry = sign(
    g,
    'K9    /    FIELD  TEST|Borrow one for the road',
    '#202934',
    '#ffd389',
    0.1,
    24.54,
    -73,
    2.5,
    0.758
  )
  return (t) => {
    entry.visible = s.player.z > -72.94
    for (const display of available) display(t)
  }
}
export function cloud(view, s) {
  const { scene } = view,
    g = node(scene)
  const rng = random(7722)
  master(scene, 'cloud')
  // A clinic and a shop have moved into the garden under the real pergola.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const z = 10 - j * 4.51
      box(g, 0x524940, side * 4.36, 1.49, z, 0.12, 0.48, 0.12)
      box(g, line, side * 4.36, 1.72, z, 0.126, 0.095, 0.126)
    }
  }
  for (const [x, z, angle] of [
    [3.46, -13.18, 0],
    [7.78, -35.44, -0.84],
  ]) {
    const a = node(g, x, 1.25, z)
    a.rotation.y = angle
    post(a, steel, 0, 1.43, 0, 0.059, 2.86)
    sign(a, '7F    /    GAME JAM   ↗', '#264c46', '#f6eecc', 0, 2.53, 0.079, 3.91, 0.81)
    sign(a, 'CLINIC   ↓', '#21504b', '#fbecd2', 0, 2.53, -0.079, 3.91, 0.81, PI)
  }
  for (const b of s.plan.blocks) {
    const { kind, x, z, w, d, h } = b
    if (kind === 'lift') {
      lift(g, b)
      continue
    }
    const p = node(g, x, s.height(x, z), z)
    if (kind === 'workbench' || kind === 'desk') {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) box(p, steel, (w * 0.5 - 0.19) * i, 0.38, 0.43 * j, 0.067, 0.76, 0.067)
      box(p, oak, 0, 0.79, 0, w, 0.11, 1.19)
      if (kind === 'workbench')
        for (const i of [-1, 1]) {
          box(p, 0x353f47, i * 0.91, 0.881, 0, 0.56, 0.047, 0.4)
          box(p, 0x2c343f, i * 0.91, 1.074, -0.16, 0.56, 0.37, 0.042).rotation.x = -0.11
          box(p, screen, i * 0.91, 1.074, -0.134, 0.51, 0.337, 0.028).rotation.x = -0.11
          for (let k = 0; k < 6; k++)
            box(
              p,
              k % 2 ? line : flat(0x85dfbe),
              i * 0.91 - 0.052,
              1.185 - k * 0.04,
              -0.107,
              0.14 + rng(0, 0.22),
              0.009,
              0.007
            )
          post(p, 0xb55231, i * 1.42, 0.95, 0.09, 0.073, 0.215)
          post(p, 0xe7decb, i * 1.42, 1.061, 0.09, 0.076, 0.027)
          const seat = node(p, i * 0.92, 0, 0.72)
          seat.rotation.y = rng(-0.76, 0.81)
          box(seat, 0x426466, 0, 0.46, 0, 0.52, 0.094, 0.52)
          box(seat, 0x355457, 0, 0.79, 0.26, 0.52, 0.6, 0.086)
          post(seat, steel, 0, 0.23, 0, 0.046, 0.45)
          post(seat, steel, 0, 0.042, 0, 0.289, 0.071)
        }
      else {
        box(p, cream, 1, 0.91, 0, 0.83, 0.13, 0.63)
        // The check-in badge carries the same cross as the clinic sign.
        box(p, 0x4a8b6f, 1, 0.981, 0, 0.772, 0.024, 0.57)
        box(p, cream, 1, 1.001, 0, 0.311, 0.022, 0.086)
        box(p, cream, 1, 1.003, 0, 0.086, 0.022, 0.311)
        jasmine(p, 0.313, 0.849, 0.072)
      }
    }
    if (kind === 'stage') box(p, 0x333138, 0, h * 0.5, 0, w, h, d)
    if (kind === 'clinic') {
      box(p, 0xdae0d6, 0, 1.14, 0, w, 2.28, d)
      box(p, 0x508376, 0, 1.09, 0, w + 0.04, 0.53, d + 0.06)
      box(p, 0x365b50, 0, 2.43, 0, w + 0.16, 0.24, d + 0.24)
      sign(p, '+   FIRST AID', '#296251', '#f3f8e9', w * 0.5 + 0.039, 1.48, 0, 3.46, 0.77, PI / 2)
      sign(p, '+', '#296251', '#f3f8e9', 0, 1.57, d * 0.5 + 0.09, 1.19, 1.19)
    }
    if (kind === 'bench') {
      box(p, steel, 0, 0.26, 0, w * 0.89, 0.51, d * 0.66)
      for (let j = 0; j < 5; j++) box(p, oak, 0, 0.51, -0.36 + j * 0.177, w, 0.077, 0.158)
      for (let j = 0; j < 3; j++) box(p, oak, 0, 0.68 + j * 0.119, -0.36, w, 0.09, 0.094)
      sign(p, 'Mobile clinic    +', '#21665b', '#fbf8e6', -0.51, 2.12, -1.29, 3.97, 0.79)
    }
    if (kind === 'goods') {
      const shelf = node(g, x, s.height(x, z), z)
      box(shelf, white, 0, 0.68, 0, w, 1.36, 0.056)
      for (let j = 0; j < 4; j++) {
        box(shelf, 0xded7c6, 0, 0.19 + j * 0.326, 0, w, 0.058, d)
        for (let i = 0; i < 14; i++)
          for (const side of [-1, 1])
            box(
              shelf,
              rng.pick([0xfd9a31, 0xc54229, 0x679e79, 0xefe8da, 0xccbd3b]),
              -1.29 + i * 0.2,
              0.338 + j * 0.326,
              0.184 * side,
              0.16,
              rng(0.13, 0.24),
              0.178
            )
      }
    }
    if (kind === 'counter') {
      box(p, 0xe5dcd0, 0, 0.5, 0, w, 1, d)
      box(p, oak, 0, 1.05, 0, w + 0.09, 0.1, d + 0.08)
      box(p, 0x3c3b35, 0, 1.31, -1.55, 0.57, 0.41, 0.76)
    }
  }
  miniMart(g)
  room(g)
  const students = jamPrototypes(scene, g, s)
  // Flight of jasmine from the clinic lanyard.
  jasmine(g, -5.59, 1.802, 9.45)
  sign(g, 'FOOD    /    STUDIO    /    PARK', '#353a35', '#fff3d6', -5.17, 4.03, 7.91, 6.62, 0.81)
  sign(g, 'LIFT  ↑    •    7F   JAM', '#353a35', '#fff3d6', 2.48, 3.49, 6.92, 4.79, 0.81)
  sign(g, 'CLOUD   11', '#efeddf', '#232723', 0, 14.66, 28.57, 10.8, 2.21)
  const train = viaduct(scene, 0, 36, PI / 2, 121)
  const radio = radioModel(scene),
    supplies = node(scene, 10.51, 2.39, 11.33)
  radio.position.set(-7.52, 23.97, -83.7)
  radio.scale.setScalar(1.47)
  radio.rotation.y = -0.35
  const kit = model('medicine')
  kit.scale.setScalar(0.76)
  kit.position.set(-7.76, 1.8, 9.38)
  scene.add(kit)
  const bone = treats(supplies)
  bone.rotation.y = 0.92
  const beacon = beaconModel(supplies)
  beacon.position.z = 0.43
  glow(supplies, 0xffc75e, -0.18, 0.17, 0, 1.011, 1.03, 0.68)
  const shine = glow(scene, 0xffc75e, -7.54, 24.02, -83.48, 1.75, 1.74, 0.62)
  const air = dust(scene, 557, 14, 1, 23)
  bake(g)
  return {
    radio,
    train,
    supplies,
    animate(t) {
      students(t)
      air(t)
      train.position.z = 46 - ((t * 2) % 92)
      radio.visible = shine.visible = !s.story.radio
      shine.material.opacity = 0.54 + 0.27 * Math.cos(t * 3.6)
      supplies.visible = !s.story.shop
    },
  }
}
