import {
  T,
  V,
  add,
  box,
  post,
  beam,
  bake,
  node,
  PI,
  sin,
  random,
  flat,
  glow,
  shadow,
  sign,
  pavement,
  dust,
} from '../stage.js'
import { master } from './master.js'
import { streetLight, shower, greenery } from './street.js'
import { paragon } from './paragon.js'
import { wet, pool, viaduct } from './air.js'
import { plant } from './props.js'
import { championPoster } from './poster.js'
import { vehicle } from '../vehicles.js'

function lamp(p, x, y, z, i) {
  post(p, 0x4e5056, x, y + 3.8, z, 0.084, 7.6)
  post(p, 0x35464a, x, y + 0.68, z, 0.15, 1.36)
  beam(p, 0x4e5056, new V(x, y + 7.51, z), new V(x - 1.74 * i, y + 8.29, z), 0.077)
  box(p, 0x52585e, x - 2 * i, y + 8.23, z, 1.15, 0.21, 0.41)
  box(p, flat(0xffeda3), x - 2 * i, y + 8.11, z, 1.01, 0.092, 0.32)
  glow(p, 0xffcb7b, x - 2 * i, y + 8, z, 4, 1.7, 0.36)
}
function caution(p, x, y, z) {
  for (const side of [-1, 1]) {
    const o = node(p, x + side * 0.44, y, z)
    box(o, 0x403d37, 0, 0.056, 0, 0.43, 0.102, 0.43)
    add(
      o,
      new T.Mesh(new T.ConeGeometry(0.192, 0.66, 8), new T.MeshStandardMaterial({ color: 0xea6127 })),
      0,
      0.397,
      0
    )
    post(o, 0xfbdcae, 0, 0.34, 0, 0.121, 0.13)
  }
}
function panel(r, x, y, z, w, h, title, sub) {
  box(r, 0xc6c1ad, x, y, z, w + 0.15, h + 0.15, 0.14)
  sign(r, title + '|' + sub, '#115751', '#f8f4e3', x, y, z + 0.085, w, h)
  for (let j = 0; j < 3; j++) {
    const a = x + (j - 1) * w * 0.32
    box(r, 0x384243, a, y + h * 0.5 + 0.21, z + 0.27, 0.27, 0.22, 0.51)
    box(r, flat(0xffecb8), a, y + h * 0.5 + 0.14, z + 0.51, 0.28, 0.14, 0.08)
  }
}

export function motorway(view, s) {
  const { scene } = view,
    stat = node(scene)
  // Trapezoid between the two decks. All road markings use deck local space.
  master(scene, 'motorway', pavement(scene, 20.8, 104, 0, '#57595c', 0.68, '#41444b', 'road'))
  const parts = [
    [9, 78, 7.8, 7.8],
    [-17, 9, 0, 7.8],
    [-52, -17, 0, 0],
  ]
  for (const [a, b, low, high] of parts) {
    const length = Math.hypot(b - a, high - low),
      c = node(stat, 0, (low + high) / 2, (a + b) / 2)
    c.rotation.x = -Math.atan2(high - low, b - a)
    if (a === -52) pavement(c, 49, length, 0, '#57595c', 0.68, '#41444b', 'road').position.y = -0.014
    if (a === 9) pavement(c, 20, 27, 21.5, '#57595c', 0.68, '#41444b', 'road').position.y = -0.014
    box(c, 0x8b8a84, 0, -0.79, 0, 20.3, 1.48, length + 0.35)
    for (const side of [-1, 1]) {
      if (a !== -52) {
        box(c, 0xafa89c, 10.13 * side, 0.5, 0, 0.58, 0.99, length)
        box(c, 0x655d56, 9.87 * side, 0.067, 0, 0.137, 0.13, length)
        box(c, 0x746c67, 10.13 * side, 1.21, 0, 0.175, 0.13, length)
        for (let j = 0; j <= length; j += 3.2) {
          post(c, 0x837d76, 10.13 * side, 1.11, j - length * 0.5, 0.062, 0.39)
          box(c, flat(j % 2 ? 0xffd473 : 0xffb755), 9.835 * side, 0.73, j - length * 0.5, 0.06, 0.084, 0.247)
        }
        box(c, 0xeacc84, side * 9.26, 0.012, 0, 0.124, 0.018, length)
      }
    }
    if (a !== -52)
      for (let x of [-5, 0, 5])
        for (let i = 0.82; i < length - 0.51; i += 4.64)
          box(c, 0xded9c7, x, 0.011, i - length / 2, 0.12, 0.016, 1.57)
  }
  for (let z = 15; z < 75; z += 13) {
    for (let i of [-1, 1]) {
      post(stat, 0x868680, 5.67 * i, 0, z, 1.24, 13)
      lamp(stat, 10 * i, 7.8, z, i)
    }
  }
  for (const i of [-1, 1]) {
    for (const z of [-14, 1]) lamp(stat, i * 10, s.height(0, z), z, i)
    post(stat, 0x726e65, 9.67 * i, 11.33, 10.7, 0.158, 7.15)
    for (const z of [-30, -35]) caution(stat, 10 * i, 0, z)
  }
  beam(stat, 0x515d5a, new V(-9.8, 14.59, 10.7), new V(9.8, 14.59, 10.7), 0.18)
  panel(stat, -4, 14.47, 10.96, 8.6, 2.39, 'กรุงเทพฯ   ↑', 'BANGKOK')
  panel(stat, 4.5, 14.47, 10.96, 7.42, 2.39, 'สุขุมวิท   ↗', 'SUKHUMVIT   •   EXIT  1')
  const city = viaduct(scene, 0, -39, PI / 2, 139)
  city.position.z = 38
  for (let i = 0; i < 23; i++) box(stat, 0xe9d9c0, -9.3 + i * 0.84, 0.016, -23.61, 0.44, 0.017, 5.7)
  for (const z of [-19.7, -27.45]) box(stat, 0xe2d2c4, 0, 0.016, z, 51, 0.016, 0.18)
  for (let j = 0; j < 19; j++) plant(stat, j * 4 - 35, 0, -43, 1.43, j * 21, j % 4 === 0)
  for (const i of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const x = (20 + 5 * (j % 2)) * i,
        z = 7 * j - 8
      box(stat, 0x9f9085, x, 1.99, z, 9, 7.62, 6.56)
      for (let level = 0; level < 3; level++) box(stat, 0x435865, x, 1 + level * 2, z, 9.08, 1.24, 6.64)
      box(stat, 0x8f8376, x, 6, z, 9.5, 0.52, 7.2)
      plant(stat, 14 * i, -1, z, 1.26, j * 19)
    }
  panel(stat, 5, 3.12, -36, 7.78, 1.62, 'คลาวด์ อีเลฟเว่น  →', 'CLOUD 11     /     350 m')
  for (const i of [2, 8]) post(stat, 0x675d55, i, 1.5, -36, 0.099, 3)
  const van = vehicle(scene, 'pickup', 0xd2d3c9)
  van.position.set(0.55, 7.8, 43.46)
  van.rotation.y = PI
  sign(van, 'AIRPORT   •   K9', '#1d354d', '#fff6dc', 0, 0.87, -2.58, 1.54, 0.32, PI)
  for (let i = 0; i < 9; i++) {
    const v = vehicle(scene, ['sedan', 'taxi', 'pickup'][i % 3], i % 2 ? 0x455468 : 0xa6b3b4)
    v.position.set(-7.34 + (i % 4) * 4.75, 7.81, 50 + Math.floor(i / 4) * 8)
    v.rotation.y = PI
  }
  const moving = vehicle(scene, 'sedan', 0x914334)
  for (const sign of [-1, 1]) {
    glow(moving, 0xffec9d, 0.69 * sign, 0.74, 2.31, 2.35, 1, 0.49)
    pool(moving, 0xffcc8e, 0.64 * sign, 0.043, 3.62, 2.87, 4.96, 0.26)
  }
  shadow(moving, 0, 0.032, 0, 3.43, 6.21)
  const brakes = [-1, 1].map((i) => glow(moving, 0xff3116, i * 0.68, 0.75, -2.31, 2.39, 1.46, 0.1))
  const clouds = dust(scene, 536, 14, 8, 37, 0xffdc97)
  bake(stat)
  return {
    van,
    animate(t) {
      moving.position.set(s.car.x, 0, s.car.z)
      moving.rotation.y = PI * 0.5 * s.car.sign
      const impact = Math.max(0, s.car.impact - 1.31)
      moving.rotation.x = 0.026 * sin(impact * 26) * impact
      for (const glow of brakes) glow.material.opacity = s.car.stopped > 0 ? 0.85 : 0.1
      if (s.time === 0) city.position.z = 38 - t * 2.28
      clouds(t)
    },
  }
}

// A cantilevered glass entrance with the amber crest and curved canopy.
export function siam(view, s) {
  const { scene } = view,
    stat = node(scene),
    rng = random(746)
  master(scene, 'siam')
  const glints = streetLight(view, [0.1, 3.68, 3.25])
  const downpour = shower(scene, s.plan, 46, 75, { count: 9680 })
  greenery(scene, s.plan)
  const storm = paragon(view, s)
  const bus = s.plan.blocks.find((b) => b.model === 'bus' && b.turn === 2)
  championPoster(stat, bus)
  const rail = viaduct(scene, -27, 3, 0, 111)
  const mirror = wet(scene, 48, 75, 0, 0.61)
  pavement(scene, 50, 81, 0, '#4c545d', 0.92, '#343743', 'road').position.y = -0.091
  for (let i = -2; i <= 3; i++)
    for (let z = -32; z < 36; z += 4.55)
      box(stat, i === -2 ? 0xffcc59 : 0xd7cec1, i * 5, 0.015, z, 0.121, 0.018, 2.17)
  for (const z of [-27, 23]) {
    for (let j = 0; j < 18; j++) box(stat, 0xb6b7ad, -7 + j * 0.85, 0.014, z, 0.451, 0.018, 3.64)
  }
  for (let j = 0; j < 161; j++) {
    const x = rng(-16, 16),
      z = rng(-34, 30)
    const paper = box(
      stat,
      rng.pick([0x776a5a, 0xc9bfab, 0x485057, 0x967e5d]),
      x,
      0.027,
      z,
      rng(0.08, 0.33),
      0.016,
      rng(0.11, 0.39),
      rng(0, PI)
    )
    paper.rotation.z = rng(-0.1, 0.1)
  }
  for (const [x, z, text] of [
    [-13.6, 20, '←   SERVICE  LANE'],
    [0.4, 22, 'PARAGON   ↑'],
  ]) {
    const side = x < 0 ? -1 : 1
    const g = node(stat, x + 0.8 * side, 0, z)
    post(g, 0x483c36, 0, 2.74, 0, 0.07, 5.55)
    sign(g, text, '#1b4b4a', '#ede7d1', 0, 5, 0.06, 4.94, 0.86)
    if (x < 0) g.position.x = -10.04
    else g.position.x = 4.56
  }
  const can = post(scene, 0xa0948c, -1.1, 0.115, 18, 0.11, 0.33)
  can.rotation.z = PI / 2

  bake(stat)
  return {
    can,
    rail,
    animate(t) {
      glints()
      mirror(t)
      downpour(t)
      storm(t)
      rail.position.z = 16.36
    },
  }
}
