import {
  T,
  V,
  PI,
  box,
  post,
  beam,
  sign,
  glow,
  add,
  node,
  bake,
  canvasMap,
  random,
  flat,
  sin,
  cos,
} from '../stage.js'
import { pool } from './air.js'
import { plume } from './signal.js'

const steel = 0x21333d,
  rim = 0x86735b,
  ivory = 0xd9cfb6,
  tube = flat(0xffdda2),
  cold = flat(0xacdeef)
function retail(g) {
  const rng = random(7219)
  // A darkened bank of stores backs the actual glass and escalators. Some
  // units lose power. Each lit display still shows its rail of clothes.
  for (const side of [-1, 1]) {
    const arcade = node(g, 1 + side * 23.15, 0, -37.46)
    for (let store = 0; store < 3; store++) {
      const shop = node(arcade, (store - 1) * 6.42, 0, 0)
      box(shop, steel, 0, 3, -0.39, 6.46, 6, 0.81)
      box(shop, 0x324247, 0, 2.73, 0.049, 6.13, 4.91, 0.1)
      box(shop, 0xc7ba9e, 0, 0.23, 0.539, 6.2, 0.46, 1.09)
      const lit = store !== (side < 0 ? 1 : 0)
      if (lit) {
        const wall = lit && side === 1 ? flat(0x91734e) : flat(0x5b7885)
        box(shop, wall, 0, 2.35, 0.124, 6.09, 3.78, 0.03)
        box(shop, tube, 0, 4.21, 0.67, 6.13, 0.038, 0.75)
        for (const rack of [-1, 1]) {
          box(shop, steel, rack * 1.45, 2.63, 0.7, 2.59, 0.058, 0.061)
          for (let i = -1; i <= 1; i += 2) post(shop, rim, rack * 1.45 + 1.24 * i, 1.53, 0.7, 0.023, 2.26)
          for (let j = 0; j < 10; j++) {
            const x = rack * 1.45 + (j - 4.5) * 0.204
            const y = rng(1.36, 2.19)
            box(
              shop,
              rng.pick([0xb77555, 0x173647, 0x373540, 0x6c8c8b, 0xc1a070]),
              x,
              y * 0.5 + 0.67,
              0.65,
              0.156,
              y - 0.33,
              0.613
            )
          }
        }
      } else for (let j = 0; j < 33; j++) box(shop, 0x405362, 0, 0.49 + j * 0.124, 0.68, 6.1, 0.087, 0.048)
      box(shop, steel, 0, 4.68, 0.499, 6.24, 0.822, 1.25)
      for (let j = -2; j <= 2; j++) box(shop, 0x22292a, j * 1.52, 2.38, 1.14, 0.06, 3.84, 0.073)
      box(shop, tube, 0, 5.12, 1.09, 6.28, 0.033, 0.063)
    }
    sign(
      arcade,
      side < 0 ? 'A   R   I   A' : 'M A I S O N    ๙',
      '#182025',
      '#ffe0be',
      0,
      4.686,
      1.14,
      5.38,
      0.72
    )
    const wall = node(g, 1 + side * 21.68, 0, -38.16)
    const hue = side > 0 ? 0x7adcd9 : 0xffb363
    for (let j = -4; j <= 4; j++) {
      box(wall, steel, j * 1.73, 10.3, 0, 0.16, 7.96, 0.34)
      if (j % 2 === 0) box(wall, side > 0 ? cold : tube, j * 1.73, 10.3, 0.175, 0.023, 7.96, 0.043)
    }
    glow(wall, hue, 0, 11.62, 0.2, 14, 10, 0.35)
    const hotel = node(g, 1 + side * 10.71, 0, -35.92)
    for (let i = 0; i < 66; i++)
      box(hotel, i % 4 === 1 ? tube : rim, side * (0.27 + i * 0.034), 6.28, 0.088, 0.018, 11.21, 0.115)
    box(hotel, steel, side * 1.27, 3.85, 0.1, 2.51, 0.35, 0.126)
  }
  for (let j = -4; j < 5; j++) {
    box(g, steel, 1.09 + j * 2.65, 3.734, -37.041, 0.08, 7.38, 0.086)
    box(g, j % 2 === 0 ? tube : rim, 1.09 + j * 2.65, 4.92, -36.95, 0.063, 2.61, 0.092)
  }
  for (let i = 0; i < 4; i++) {
    const y = 4.18 + i * 4.54
    box(g, steel, 1, y, -40.1, 24, 0.38, 0.51)
    box(g, i % 2 === 0 ? tube : cold, 1, y - 0.17, -39.79, 24, 0.045, 0.076)
    for (let j = 0; j < 19; j++) {
      const x = -10.5 + j * 1.31
      post(g, rim, x, y + 0.77, -40.1, 0.024, 1.32)
      if (i !== 0) box(g, rng.chance(0.28) ? flat(0x7c684b) : 0x2a3c48, x, y + 1.79, -41.7, 1.21, 2.83, 0.074)
    }
    box(g, rim, 1, y + 1.44, -40.1, 24, 0.07, 0.067)
  }
  for (const x of [-10, -6, -2, 2, 6, 10]) {
    box(g, tube, 1 + x, 4.62, -36.76, 3.91, 0.063, 0.052)
    glow(g, 0xffcf75, 1 + x, 4.58, -36.69, 6.42, 1.44, 0.46)
    pool(g, 0xffc17c, 1 + x, 0.084, -35.27, 6.88, 4.09, 0.42)
  }
  // The flat screen is inset below the illuminated Blender lettering.
  sign(
    g,
    'ทางออก     /     TRANSFER     •     YAOWARAT     ↑',
    '#123c36',
    '#e3ffde',
    2.4,
    3.49,
    -35.96,
    7.44,
    0.676
  )
  for (const i of [-1, 1]) post(g, steel, 2.4 + i * 3.17, 4.17, -35.99, 0.025, 0.88)
}
function district(g) {
  const rng = random(7762)
  // East of the playing boundary, a row of deep shopfronts and an elevated
  // crossing close the gap between the forecourt and the distant skyline.
  for (let j = 0; j < 9; j++) {
    const z = 32 - j * 7.18
    const front = node(g, 22.66 + rng(-0.29, 0.3), 0, z)
    front.rotation.y = -PI / 2
    const height = rng.int(5) + 3
    box(
      front,
      rng.pick([0x4c5157, 0x5e5d57, 0x4f615d, 0x314253]),
      0,
      1.77 * height,
      -4.43,
      7.22,
      3.54 * height,
      8.86
    )
    for (let floor = 0; floor < height; floor++) {
      for (let k = -2; k <= 2; k++) {
        const c = rng.chance(0.3) ? flat(rng.pick([0xcfa96f, 0xaa8769, 0x609bb3, 0xb5c7c9])) : 0x172c38
        box(front, c, k * 1.34, 1.63 + floor * 3.5, 0.031, 1.22, 2.51, 0.078)
        box(front, 0x23323b, k * 1.34, 1.92 + floor * 3.5, 0.102, 1.22, 0.068, 0.082)
      }
      box(front, rim, 0, 3.12 + floor * 3.5, 0.112, 7.3, 0.25, 0.52)
    }
    box(front, steel, 0, 3.52, 0.56, 7.18, 0.2, 2.18)
    box(front, j % 3 ? cold : tube, 0, 3.42, 1.62, 7.21, 0.055, 0.057)
    const color = j % 3 === 0 ? '#962b21' : j % 3 === 1 ? '#103947' : '#192a38'
    sign(
      front,
      [
        'ยา   /   PHARMACY',
        'ATM     24 H',
        'รับแลกเงิน',
        'สยาม    •    SIAM',
        'COFFEE',
        'เอ็ม   /   M',
        'EXCHANGE',
        'โรงภาพยนตร์',
        'FOOD COURT',
      ][j],
      color,
      '#fff1d5',
      0,
      3.91,
      1.73,
      6.43,
      0.878
    )
    if (j % 2 === 1) {
      const pole = node(front, -2.37, 0, 2.51)
      post(pole, 0x47515a, 0, 5.06, 0, 0.107, 10.12)
      for (let k = 0; k < 3; k++) {
        box(pole, steel, 0, 8 + k * 0.68, 0, 2.43, 0.107, 0.085)
        for (const i of [-1, 1]) post(pole, steel, 0.95 * i, 8.19 + k * 0.68, 0, 0.064, 0.316)
      }
      for (let k = 0; k < 5; k++) {
        const y = 6.95 + k * 0.49
        for (let i = 0; i < 6; i++) {
          const pos = (n) => new V(-2.41 * n, y - 0.81 * sin((PI * n) / 6), 0.09 * k)
          beam(pole, steel, pos(i), pos(i + 1), 0.026)
        }
      }
    }
  }
  const p = node(g, 0, 0, 39.5)
  box(p, steel, 0, 4.36, -0.5, 64, 9, 1.21)
  for (let i = -19; i < 20; i++) {
    box(p, 0x253c42, i * 1.61, 2.66, -1.09, 1.53, 4.47, 0.16)
    box(p, i % 3 === 0 ? cold : tube, i * 1.61, 5.07, -1.27, 1.48, 0.066, 0.055)
  }
  sign(p, 'สถานีสยาม    /    SIAM STATION', '#142a3f', '#e5f6ee', 0.88, 3.89, -1.36, 11.3, 1.1, PI)
}
function lamps(g, scene) {
  const states = []
  for (const side of [-1, 1]) {
    for (const z of [-28, -8, 10, 25]) {
      const x = side < 0 ? -23.42 : 18.8
      const y = 6.26
      const p = node(g, x, 0, z)
      const arm = -1.46 * side
      post(p, steel, 0, y / 2, 0, 0.089, y)
      post(p, steel, 0, 0.65, 0, 0.143, 1.3)
      for (let i = 0; i < 4; i++) post(p, i % 2 ? 0xf19c19 : 0x282927, 0, 0.38 + 0.219 * i, 0, 0.149, 0.216)
      beam(p, steel, new V(0, y - 0.31, 0), new V(arm * 0.43, y + 0.082, 0), 0.068)
      box(p, steel, arm * 0.79, y + 0.064, 0, 1.12, 0.096, 0.308)
      box(p, cold, arm * 0.88, y + 0.01, 0, 0.815, 0.049, 0.228)
      glow(p, 0x93daff, arm * 0.92, y - 0.03, 0, 2.51, 1.052, 0.87)
      pool(p, 0x8bcbff, arm * 1.54, 0.051, 0, 4.7, 5.1, 0.19)
    }
  }
  for (const [x, y, z, color] of [
    [-8, 1.39, 11.41, 0xff6637],
    [11.61, 1.62, -8.87, 0x59bcff],
    [0.22, 3.81, -34.5, 0xffc062],
  ]) {
    const light = add(scene, new T.PointLight(color, 9.48, 9.46, 1.72), x, y, z)
    const halo = glow(g, color, x, y, z, 2.46, 1.78, 0.76)
    const rim = glow(g, color, x, y, z, 5.05, 0.19, 0.73)
    const wet = pool(g, color, x, 0.073, z, 8.29, 4.17, 0.34)
    states.push({ light, halo, rim, wet, x })
  }
  return (t, steady) => {
    for (const { light, halo, rim, wet, x } of states) {
      const q =
        x > 0 && x < 1
          ? 0.85
          : steady
            ? 0.41
            : 0.27 + 0.27 * sin(t * 4 + x) + 0.46 * Math.pow(Math.max(0, cos(t * 7 + x)), 5)
      light.intensity = x > 0 && x < 1 ? 26 : q * 32
      halo.material.opacity = q * 0.92
      rim.material.opacity = 0.75 * q
      wet.material.opacity = 0.47 * q
    }
  }
}
function alarm(g) {
  const art = canvasMap(576, 1024, (draw, w, h) => {
    draw.fillStyle = '#15212b'
    draw.fillRect(0, 0, w, h)
    draw.fillStyle = '#ffba41'
    draw.fillRect(0, 718, w, 318)
    draw.fillStyle = '#14252d'
    draw.textBaseline = 'middle'
    draw.textAlign = 'center'
    draw.font = '102px Head, sans-serif'
    draw.fillText('LAST TRAIN', w / 2, 828, w - 64)
    draw.font = 'bold 57px "Noto Sans Thai"'
    draw.fillText('รถไฟเที่ยวสุดท้าย', w / 2, 936, w - 66)
    draw.fillStyle = '#ffd876'
    draw.font = '62px Head'
    draw.fillText('SIAM     •     BTS', w / 2, 98)
    for (let j = 0; j < 3; j++) {
      draw.strokeStyle = j === 0 ? '#ff4a29' : j === 1 ? '#f88935' : '#ffd47f'
      draw.lineWidth = 47
      draw.beginPath()
      draw.moveTo(117, 391 + j * 96)
      draw.lineTo(w / 2, 244 + j * 96)
      draw.lineTo(w - 117, 391 + j * 96)
      draw.stroke()
    }
    draw.fillStyle = '#121c292e'
    for (let i = 1; i < h; i += 6) draw.fillRect(0, i, w, 2)
  })
  const mat = new T.MeshBasicMaterial({ map: art })
  for (const side of [-1, 1]) {
    const x = 1 + side * 17.85
    box(g, steel, x, 10.11, -37.51, 6.63, 11.56, 0.35)
    add(g, new T.Mesh(new T.PlaneGeometry(6.35, 11.23), mat), x, 10.11, -37.28)
  }
}
export function paragon(view, s) {
  const { scene } = view
  const g = node(scene)
  district(g)
  lampside(g, s)
  retail(g)
  alarm(g)
  const switches = lamps(g, scene)
  const smoke = [
    plume(scene, -9.77, 1.31, 1.86, { height: 7.81, width: 1.21, color: 0x262e39, hot: 0x614848, seed: 27 }),
    plume(scene, 13.64, 2.66, -8.76, { height: 12.11, width: 2.14, color: 0x2d353a, hot: 0x53473e, seed: 7 }),
    plume(scene, 18.4, 3, -23.74, {
      height: 21.37,
      width: 3.63,
      wind: -0.36,
      color: 0x253043,
      hot: 0x84372d,
      seed: 803,
    }),
  ]
  bake(g)
  return (t) => {
    switches(t, document.body.classList.contains('lowmotion'))
    smoke.forEach((f, i) => f(11.1 + s.time + t * 0.24, 0.94 - i * 0.14))
  }
}
function lampside(g, s) {
  // Ground the parked vehicle reflections with tyres, working running lights,
  // and the fragments of glass around the damaged vehicles.
  const rng = random(174)
  for (const b of s.plan.blocks) {
    if (b.kind !== 'vehicle' || b.model === 'scooter') continue
    const p = node(g, b.x, 0, b.z)
    p.rotation.y = (b.turn * PI) / 2
    const truck = b.model === 'pickup',
      bus = b.model === 'bus'
    const nose = bus ? 5.1 : truck ? 2.52 : 2.21
    for (const side of [-1, 1]) {
      const x = (bus ? 0.88 : 0.57) * side
      const y = bus ? 0.76 : truck ? 0.84 : 0.68
      if (!(b.damaged && side < 0)) {
        glow(p, 0xffedcc, x, y, nose + 0.058, 0.94, 0.42, 0.68)
        pool(p, 0xffd7ad, x, 0.045, nose + 0.87, 1.37, 3.11, 0.28)
      }
      glow(p, 0xff3126, side * 0.64, y, -nose - 0.084, 0.861, 0.429, 0.821)
      pool(p, 0xff3a25, side * 0.63, 0.051, -nose - 0.52, 1.46, 2.92, 0.39)
    }
    if (b.damaged)
      for (let j = 0; j < 54; j++) {
        const part = box(
          p,
          rng.pick([0x647779, 0x4d5f5a, 0xb2c3bb, 0x292e30, 0x39332b]),
          rng(-1.61, 1.67),
          0.043,
          nose + rng(-0.81, 1.27),
          rng(0.035, 0.113),
          0.014,
          rng(0.027, 0.071)
        )
        part.rotation.y = rng(-PI, PI)
        part.rotation.z = rng(-0.24, 0.24)
      }
  }
  for (let i = 0; i < 48; i++) {
    const a = node(g, rng(-12.03, 12.96), 0.046, rng(-30, 28.2))
    a.rotation.y = rng(0, PI * 2)
    box(a, ivory, 0, 0, 0, 0.21, 0.011, 0.29)
    box(a, i % 3 === 1 ? 0xa63421 : 0x275443, 0, 0.008, -0.096, 0.17, 0.004, 0.037)
    for (let k = 0; k < 5; k++) box(a, steel, 0, 0.008, -0.031 + 0.026 * k, rng(0.08, 0.174), 0.006, 0.004)
  }
}
