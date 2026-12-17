import {
  T,
  V,
  add,
  box,
  post,
  ball,
  bake,
  beam,
  node,
  PI,
  random,
  flat,
  glow,
  sign,
  pavement,
  canvasMap,
} from '../stage.js'
import { master } from './master.js'
import { stampede, goldShop } from './gold.js'
import { setPiece } from './take.js'
import { streetLight, shower } from './street.js'
import { wet, pool } from './air.js'
import { vehicle } from '../vehicles.js'

const hangs = [
  ['金龍大金行', 'ห้างทองมังกร', '#ffbd38', '#af181d'],
  ['海鮮酒家', 'ภัตตาคาร', '#efffee', '#006a6b'],
  ['大華旅店', 'โรงแรม', '#ffdf91', '#6d2141'],
  ['廣東茶樓', 'ร้านน้ำชา', '#161b24', '#f88e21'],
  ['新興金行', 'ทองคำ', '#fff2c7', '#aa1818'],
  ['林記麵家', 'บะหมี่', '#8b230e', '#ffd251'],
  ['榮發藥房', 'ขายยา', '#abf3d3', '#154564'],
]
function blade(p, x, y, z, lines, index) {
  const [cn, thai, fg, bg] = lines
  const h = cn.length * 1.03 + 1.38
  const tex = canvasMap(192, 820, (g, w, H) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, H)
    g.lineWidth = 4
    g.strokeStyle = fg
    g.strokeRect(6, 6, w - 12, H - 12)
    g.strokeRect(14, 14, w - 28, H - 28)
    g.fillStyle = g.shadowColor = fg
    g.shadowBlur = 6
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold 146px sans-serif'
    for (const [i, c] of [...cn].entries()) g.fillText(c, w * 0.5, ((i + 0.5) * 686) / cn.length + 26, 156)
    g.font = '700 44px "Noto Sans Thai", sans-serif'
    g.fillText(thai, w * 0.5, 761, w - 45)
  })
  const panel = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })
  const r = node(p, x, y, z)
  box(r, 0x50363b, 0, 0, 0, 1.68, h + 0.09, 0.29)
  for (const side of [-1, 1]) {
    box(r, flat(new T.Color(fg)), side * 0.823, 0, 0, 0.051, h, 0.34)
    box(r, 0x363638, 0, side * h * 0.36, -0.22, 2.2, 0.095, 0.12)
  }
  add(r, new T.Mesh(new T.PlaneGeometry(1.54, h), panel), 0, 0, 0.162)
  add(r, new T.Mesh(new T.PlaneGeometry(1.54, h), panel), 0, 0, -0.162).rotation.y = PI
  glow(p, new T.Color(bg), x, y, z + 0.33, 4.2, h * 1.5, 0.55)
  if (index % 2 === 1) glow(p, 0xff6438, x, y - h * 0.39, z + 0.51, 3.1, 2.4, 0.34)
}

export function nightStreet(scene, clip = false) {
  const g = node(scene),
    rng = random(344)
  master(scene, 'yaowarat', pavement(scene, 17, 180, 0, '#34303d', 0.55, '#392b32', 'road'))
  const warm = flat(0xffe49e),
    sc = flat(0xff5339)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 25 - i * 6.3,
        idx = i === 3 ? (side < 0 ? 0 : 4) : (i + (side > 0 ? 3 : 0)) % hangs.length
      const [cn, name, fg, bg] = hangs[idx]
      const shop = node(g, side * 10.72, 0, z)
      shop.rotation.y = (-side * PI) / 2
      if (i === 3) goldShop(shop, side)
      else box(shop, 0x433239, 0, 1.32, 0.79, 6.33, 0.056, 0.091)
      sign(shop, name + '     ' + cn, bg, fg, 0, 3.19, 0.69, 6.04, 1.02)
      box(shop, sc, 0, 2.62, 0.73, 6.06, 0.053, 0.067)
      if (i !== 0 && (!clip || Math.abs(z) > 6)) {
        blade(g, side * (8.08 + rng(-0.55, 0.69)), rng(6.7, 9.6), z, hangs[idx], i)
        box(shop, 0x433239, 0, 7.09, 1.65, 0.134, 0.11, 3.34)
      }
      for (const k of [-1, 1]) {
        post(shop, 0x703126, k * 2.31, 2.37, 1.05, 0.025, 0.49)
        ball(shop, sc, k * 2.31, 2.17, 1.05, 0.241, 0.337, 0.24)
        for (const y of [1.88, 2.45]) post(shop, warm, k * 2.31, y, 1.05, 0.14, 0.045)
      }
      if (!clip || i % 2 === 0) pool(g, i % 3 ? 0xff5936 : 0x45eecf, side * 7.32, 0.038, z, 7.1, 4.55, 0.34)
    }
    box(g, 0x8d7339, side * 5.91, 0.014, 0, 0.109, 0.019, 52)
    for (let i = -5; i <= 5; i++) box(g, 0xc8b598, side * 2.76, 0.015, i * 5, 0.13, 0.016, 2.45)
  }
  for (let row = 0; row < 4; row++) {
    const z = -18 + row * 10
    if (clip && Math.abs(z) < 9) continue
    for (let j = -6; j <= 6; j++) {
      const x = j * 1.49,
        y = 6.91 + 0.023 * x * x
      if (j < 6) beam(g, 0x362d37, new V(x, y, z), new V(x + 1.49, 6.91 + 0.023 * (x + 1.49) ** 2, z), 0.023)
      ball(g, sc, x, y - 0.29, z, 0.26, 0.334, 0.26)
      for (const h of [y - 0.61, y + 0.018]) post(g, warm, x, h, z, 0.124, 0.048)
      if (j % 3 === 0) glow(g, 0xff361e, x, y - 0.31, z + 0.067, 2, 2, 0.33)
    }
  }
  // A lit gateway and closing shophouses prevent the street ending in the fog.
  for (const dir of [-1, 1]) {
    const backdrop = node(g, 0, 0, dir * 33)
    if (dir === 1) backdrop.rotation.y = PI
    for (let i = -3; i <= 3; i++) {
      const h = rng(6, 17),
        x = i * 5.34
      box(backdrop, 0x44364b, x, h * 0.5, -9, 5.29, h, 3.11)
      for (let k = 1; k < h - 1; k += 2.4)
        for (let c = -1; c <= 1; c++)
          box(backdrop, rng.chance(0.26) ? warm : 0x272539, x + c * 1.53, k, -7.42, 0.87, 1.01, 0.13)
    }
    for (const side of [-1, 1]) {
      post(backdrop, 0xaf2b20, side * 6, 3.24, 0, 0.37, 6.49)
      post(backdrop, 0xeea841, side * 6, 1.26, 0, 0.45, 0.28)
    }
    sign(backdrop, 'เยาวราช  •  耀華力', '#9d2118', '#ffc344', 0, 5.42, 0.33, 12.92, 1.71)
    box(backdrop, 0xc83d24, 0, 5.42, 0, 13, 1.99, 0.61)
    for (let j = 0; j < 6; j++)
      box(backdrop, j % 2 ? warm : 0x4d695d, 0, 6.36 + j * 0.26, 0, 15 - j * 0.76, 0.27, 2.33 - j * 0.26)
    for (let i = -4; i <= 4; i++) {
      ball(backdrop, sc, i * 1.3, 4.1, 0, 0.28, 0.39, 0.28)
      glow(backdrop, 0xff401e, i * 1.3, 4.06, 0.14, 2.42, 2.44, 0.45)
    }
    pool(backdrop, 0xff5111, 0, 0.032, 0.22, 16, 7, 0.49)
  }
  if (!clip) {
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++)
        beam(g, 0x181721, new V(side * 9, 5.01 + i * 0.16, -27), new V(side * 9, 5.27 + i * 0.16, 24), 0.028)
    for (let i = 0; i < 43; i++) {
      const x = rng(-6.77, 6.77),
        z = rng(-16, 14)
      box(g, 0xccac7d, x, 0.033, z, 0.082, 0.013, 0.18, rng(0, 5))
    }
  }
  for (const [x, z, color] of [
    [-7, 6, 0xe74436],
    [6, -6, 0x44b8ce],
    [3, 17, 0xff9055],
  ])
    add(scene, new T.PointLight(color, 44, 14, 1.74), x, 3, z)
  bake(g)
  return g
}
export function keyFob(node3d) {
  const key = node(node3d)
  const gilt = flat(0xffd368)
  add(key, new T.Mesh(new T.TorusGeometry(0.057, 0.013, 6, 22), gilt), 0, 0.109, 0)
  box(key, 0xe2321c, 0, 0, 0, 0.125, 0.148, 0.051)
  box(key, flat(0xff321c), 0, 0, 0.02, 0.112, 0.14, 0.033)
  box(key, gilt, 0.055, -0.132, 0, 0.049, 0.135, 0.025)
  box(key, gilt, 0.077, -0.181, 0, 0.062, 0.052, 0.02)
  post(key, gilt, 0, 0.007, 0.039, 0.037, 0.022).rotation.x = PI / 2
  glow(key, 0xff3923, 0, 0.022, 0.05, 0.86, 0.78, 0.91)
  bake(key)
  return key
}
export function yaowarat(view, s) {
  const { scene } = view
  nightStreet(scene)
  const mirror = wet(scene, 21, 46, 0, 0.64)
  const updateLights = streetLight(view, [0.15, 1.4, 1.7])
  const air = shower(scene, s.plan, 16, 49, { count: 1710, top: 9.36, slope: 0.037 })
  const shoot = setPiece(scene, s)
  const drama = stampede(scene, s)
  return {
    dao: shoot.dao,
    animate(t, movie) {
      drama(t, movie)
      shoot.run(t, movie)
      mirror(t)
      air(t)
      updateLights()
    },
  }
}
export function motorCab(scene) {
  const taxi = vehicle(scene, 'tuktuk')
  return taxi
}
