import { commons } from './commons.js'
import { jamRoom } from './jam.js'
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
import { rescueGuide, beaconModel, treats, gadget } from './props.js'
import { pool, viaduct } from './air.js'

const cream = 0xe6ddc8,
  steel = 0x504940,
  white = 0xe6e4de,
  brass = 0xb58a59,
  oak = 0xad6f47
const line = flat(0xffe5a4),
  screen = flat(0x203952)
function lift(scene, p, b) {
  const top = b.z < -59
  const x = b.x,
    y = top ? 23 : 1.25,
    z = b.z + (top ? 0 : b.d / 2 - 1.44)
  const r = node(p, x, y, z),
    gate = node(scene, x, y, z)
  if (top) r.rotation.y = gate.rotation.y = PI
  const glass = new T.MeshStandardMaterial({
    color: 0x588994,
    roughness: 0.13,
    metalness: 0.27,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  })
  box(r, 0x334244, 0, 2.24, -1.42, 4.95, 4.52, 0.22)
  box(r, 0xd0b28d, 0, 0.86, -1.17, 4.26, 0.062, 0.072)
  for (let i = -8; i <= 8; i++) box(r, 0x425256, 0.247 * i, 1.76, -1.306, 0.218, 3.46, 0.012)
  for (const i of [-1, 1]) {
    box(r, 0x57696a, 2.32 * i, 2.24, 0, 0.31, 4.49, 2.98)
    box(r, glass, 1.84 * i, 1.74, 1.48, 1.15, 3.49, 0.062)
    box(r, brass, 1.27 * i, 1.71, 1.56, 0.089, 3.43, 0.112)
    box(r, 0xaabcbb, 2.43 * i, 2.19, 1.49, 0.14, 4.44, 0.14)
    box(r, line, 1.36 * i, 1.72, 1.566, 0.041, 3.43, 0.045)
    box(r, line, 1.09 * i, 1.66, -1.29, 0.042, 3.37, 0.058)
  }
  const doors = [-1, 1].map((side) => {
    const slab = node(gate, 0, 0, 1.43)
    box(slab, 0x607775, 0, 1.713, 0, 1.235, 3.39, 0.095)
    box(slab, glass, 0, 1.831, 0.057, 1.095, 2.89, 0.042)
    for (const i of [-1, 1]) box(slab, 0xc9cfca, i * 0.59, 1.713, 0.091, 0.044, 3.39, 0.075)
    box(slab, 0xe7b346, 0, 1.22, 0.116, 1.161, 0.082, 0.036)
    sign(slab, side < 0 ? '‹' : '›', '#263233', '#ffdb6d', 0, 1.48, 0.134, 0.193, 0.182)
    bake(slab)
    return slab
  })
  box(r, 0xe2d7bf, 0, 0.038, 0, 4.34, 0.075, 2.97)
  box(r, 0x183030, 0, 3.99, 1.388, 4.92, 1.12, 0.31)
  box(r, 0x354544, 0, 4.47, 0, 4.91, 0.138, 3)
  box(r, line, 0, 3.48, 0.33, 3.47, 0.075, 1.89)
  box(r, brass, 0, 3.43, 1.57, 3.14, 0.119, 0.133)
  box(r, 0x252e2f, -1.78, 1.1, 1.56, 0.29, 0.8, 0.07)
  ball(r, line, -1.78, 1.07, 1.612, 0.065, 0.065, 0.014)
  sign(
    r,
    top ? '↓  5F   /   theCOMMONS' : '↑  7F   /   GAME JAM',
    '#163033',
    '#fbe6bd',
    0,
    3.936,
    1.571,
    4.58,
    0.72
  )
  sign(r, top ? '07' : '05', '#172928', '#ffca4c', 1.821, 2.23, 1.531, 0.82, 0.88)
  sign(r, top ? 'FLOOR 7' : 'FLOOR 5', '#253f3f', '#ffda84', 0, 2.33, -1.275, 1.82, 0.52)
  const halo = glow(gate, 0xffb44a, 0, 3.78, 1.43, 3.9, 1.04, 0.38)
  pool(r, 0xffdc89, 0, 0.043, 1.89, 5, 2.84, 0.4)
  gate.userData.dynamic = true
  return (open) => {
    doors.forEach((slab, i) => (slab.position.x = (i ? 1 : -1) * (0.62 + open * 1.15)))
    halo.material.opacity = 0.21 + 0.19 * open
  }
}
function miniMart(g) {
  const rng = random(101)
  const front = node(g, 9.05, 1.25, 14.29)
  box(front, 0x2a4343, 0, 3.22, 0, 9, 0.9, 0.27)
  box(front, 0x40736b, 0, 3.52, 0.15, 9, 0.056, 0.045)
  sign(front, 'MARKET  +  SUPPLIES     /     05', '#1f3d38', '#ffdc68', 0, 3.23, 0.234, 7.77, 0.638)
  sign(g, 'น้ำดื่ม   •   COLD DRINKS', '#176950', '#ffecae', 13.16, 3.05, 11.14, 2.64, 0.61, -PI / 2)
  sign(g, 'G  ↓     7-ELEVEN    /    BTS', '#132f34', '#fff1cc', 7.8, 3.78, 7.29, 4.21, 0.675, PI)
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
function room(scene) {
  const top = node(scene, 0, 23, -40)
  pavement(top, 21.08, 24, -34.5, '#605144', 0.57, '#2b2523', 'plank')
  box(top, 0x232f37, 0, 4.62, -34.5, 21, 0.17, 24)
  box(top, 0x282b31, 0, 2.18, -46.16, 31, 4.49, 0.38)
  sign(top, '07     /     Jam room', '#292f39', '#fbe8ad', 6.08, 3.52, -28.8, 5.44, 0.94)
  sign(top, 'INFINITE   CORRIDOR', '#292f39', '#c4f0db', -6, 3.572, -45.77, 6.91, 0.86)
  for (let j = -1; j <= 1; j++) {
    post(top, steel, 3.77 + 3.13 * j, 1.01, -43.83, 0.043, 1.62)
    ball(top, 0x222125, 3.77 + 3.13 * j, 1.83, -43.83, 0.084)
  }
  return jamRoom(scene, top)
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
    display.traverse((o) => {
      if (o.isMesh) {
        o.material.emissiveMap = o.material.map
        o.material.emissive?.setHex(0xffedc6)
        o.material.emissiveIntensity = 0.39
      }
    })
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
  const commonsLife = commons(view, s.plan)
  const doors = []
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
    sign(a, 'FOOD HALL   ↑', '#21504b', '#fbecd2', 0, 2.53, -0.079, 3.91, 0.81, PI)
  }
  for (const b of s.plan.blocks) {
    const { kind, x, z, w, d, h } = b
    if (kind === 'lift') {
      doors[b.z < -59 ? 1 : 0] = lift(scene, g, b)
      continue
    }
    const table = kind === 'workbench' || kind === 'desk'
    const p = node(table ? scene : g, x, s.height(x, z), z)
    if (table) {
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
      bake(p)
      for (const o of p.children) if (o.material?.isMeshStandardMaterial) o.castShadow = true
    }
    if (kind === 'stage') box(p, 0x333138, 0, h * 0.5, 0, w, h, d)
    if (kind === 'bar') {
      box(p, steel, 0, 1.12, 0, w, 2.24, d)
      sign(p, 'MARKET    •    ทางออก   /   EXIT', '#13413e', '#ffc154', 0, 2.07, -0.32, w, 0.81, PI)
    }
    if (kind === 'bench') {
      box(p, steel, 0, 0.26, 0, w * 0.89, 0.51, d * 0.66)
      for (let j = 0; j < 5; j++) box(p, oak, 0, 0.51, -0.36 + j * 0.177, w, 0.077, 0.158)
      for (let j = 0; j < 3; j++) box(p, oak, 0, 0.68 + j * 0.119, -0.36, w, 0.09, 0.094)
      box(p, line, 0, 0.387, 0.315, w * 0.88, 0.04, 0.037)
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
  const jam = room(scene)
  const students = jamPrototypes(scene, g, s)
  // The same jasmine garland ties the waiting place to the upstairs desk.
  jasmine(g, -5.59, 1.802, 9.45)
  sign(g, 'theCOMMONS  /  05', '#163732', '#ffcd62', -9.85, 3.37, 7.21, 5.63, 0.89, PI)
  sign(g, 'LIFT   ↗    •    7F   JAM', '#273531', '#fff3d6', 2.46, 4.42, 6.92, 4.79, 0.71)
  for (const i of [-1, 1]) post(g, steel, 2.46 + i * 1.94, 5.06, 6.92, 0.018, 0.66)
  sign(g, 'CLOUD   11', '#efeddf', '#232723', 0, 14.66, 28.57, 10.8, 2.21)
  const train = viaduct(scene, 0, 36, PI / 2, 121)
  const radio = rescueGuide(scene),
    supplies = node(scene, 10.51, 2.39, 11.33)
  radio.position.set(-7.52, 24.063, -83.516)
  radio.scale.setScalar(1.04)
  radio.rotation.y = -0.35
  radio.userData.dynamic = true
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
    setDoor(up, amount) {
      doors[up ? 1 : 0](amount)
    },
    supplies,
    animate(t) {
      commonsLife(t, s)
      jam(t, s.player.z < -59)
      for (const [i, pt] of [s.plan.lift, s.plan.upstairs].entries()) {
        const d = Math.hypot(s.player.x - pt.x, s.player.z - pt.z)
        doors[i](Math.min(1, Math.max(0, (3.87 - d) / 1.61)))
      }
      students(t)
      air(t)
      train.position.z = 46 - ((t * 2) % 92)
      radio.visible = shine.visible = !(s.story.radio || s.story.guidebook)
      shine.material.opacity = 0.54 + 0.27 * Math.cos(t * 3.6)
      supplies.visible = !s.story.shop
    },
  }
}
