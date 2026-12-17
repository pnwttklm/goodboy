import { master } from './route/master.js'
// A fictional east entrance. The same facade is seen again in daylight.
import {
  T,
  PI,
  V,
  box,
  ball,
  post,
  node,
  beam,
  glow,
  sign,
  flat,
  add,
  bake,
  dust,
  pavement,
  random,
  sin,
  cos,
} from './stage.js'
import { skylineWalk } from './bangkok.js'
import { skyline } from './sets.js'
import { vehicle } from './vehicles.js'
import { bays, bed } from './last-mile.js'
const cream = 0xecdfc2,
  steel = 0x314555,
  glass = 0x18363e,
  foam = 0x368d88,
  slate = 0x283645
const amber = flat(0xffc567),
  white = flat(0xfffee4),
  blue = flat(0x99f4ed),
  red = flat(0xf65337)
function health(set, x, y, z, scale = 1, color = white) {
  box(set, color, x, y, z, 0.32 * scale, 1 * scale, 0.11)
  box(set, color, x, y, z, 1 * scale, 0.32 * scale, 0.1)
}
function tree(set, x, z, r) {
  const trunk = 0x75513e
  post(set, trunk, x, 1.58, z, 0.182, 3.16)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      u = r(1, 2.3),
      y = r(3.7, 5)
    const q = new V(x + sin(a) * u, y, z + cos(a) * u)
    beam(set, trunk, new V(x, r(1.4, 2.42), z), q, 0.083)
    const crown = add(
      set,
      new T.Mesh(
        new T.IcosahedronGeometry(1, 0),
        new T.MeshStandardMaterial({
          color: [0x6c9147, 0x80a451, 0x375c3b, 0x77913f][i % 4],
          flatShading: true,
        })
      ),
      ...q.toArray()
    )
    crown.scale.set(1.74, 1.4, 1.67)
    crown.rotation.y = i
    for (let j = 0; j < 8; j++)
      ball(
        set,
        j % 2 ? 0xdf7d54 : 0xfacf6e,
        q.x + r(-1, 1),
        q.y + r(-0.71, 1.01),
        q.z + r(-1.14, 1.14),
        r(0.064, 0.18)
      )
  }
}
function barrier(set, x, z, wide = 2) {
  const a = node(set, x, 0, z)
  box(a, 0xd7d3c8, 0, 0.4, 0, wide, 0.82, 0.24)
  box(a, 0x4b5250, 0, 0.142, 0, wide, 0.27, 0.53)
  box(a, 0xb73929, 0, 0.53, 0, wide, 0.34, 0.26)
  for (let j = -wide / 2 + 0.3; j < wide / 2; j += 0.69)
    box(a, cream, j, 0.529, 0, 0.38, 0.332, 0.285).rotation.z = -0.46
}
function ambulance(set, scene, x, z, a) {
  const van = node(set, x, 0, z)
  van.rotation.y = a
  const car = vehicle(van, 'pickup', 0xebdeca, false)
  car.scale.setScalar(1.12)
  box(van, 0xe9dfcb, 0, 1.5, -0.64, 2.12, 1.42, 3.72)
  box(van, foam, 0, 1.06, -0.641, 2.143, 0.25, 3.737)
  box(van, 0xc7432e, 0, 1.25, -0.641, 2.16, 0.053, 3.746)
  for (let s of [-1, 1]) {
    box(van, glass, s * 1.062, 1.69, -1.69, 0.06, 0.62, 1.24)
    const badge = node(van, 1.09 * s, 1.71, 0.2)
    badge.rotation.y = (PI / 2) * s
    health(badge, 0, 0, 0, 0.68, red)
    box(van, s === 1 ? red : blue, s * 0.61, 2.303, 0.89, 0.72, 0.18, 0.28)
    box(van, white, s * 0.84, 0.73, 2.7, 0.348, 0.25, 0.11)
  }
  sign(van, 'AMBULANCE', '#315967', '#effcd4', 0, 2, 1.24, 1.7, 0.261)
  const lamp = glow(scene, 0xff5733, x, 2.49, z, 4.4, 4.4)
  return lamp
}
export function plaza(scene, day = false) {
  const r = random(965),
    set = node(scene),
    lampsFx = []
  const life = day ? skylineWalk(scene, set, true) : null
  const floor = pavement(scene, 76, 58, 0, day ? '#cdaf84' : '#465773', 1.25, day ? '#9b8870' : '#273b56')
  floor.material.roughness = day ? 0.91 : 0.28
  skyline(set, -38, day ? 0x9aabab : 0x425673)
  const faculty = master(set, 'bank')
  faculty.position.set(11.4, 0, -10.96)
  // At night the intake doors open to a lit, recessed corridor.
  if (day) {
    box(set, 0xd2c4ae, 0, 2.21, -15.97, 53, 4.42, 8.01)
    box(set, glass, 0, 2, -11.88, 40, 4, 0.36)
  } else {
    for (const side of [-1, 1]) {
      box(set, 0x668198, side * 14.52, 2.21, -15.97, 23.96, 4.42, 8.01)
      box(set, glass, side * 11.27, 2, -11.88, 17.46, 4, 0.36)
    }
    box(set, 0x668198, 0, 3.9, -15.97, 5.08, 1.03, 8.01)
  }
  for (let i = -6; i <= 6; i++) {
    if (!day && Math.abs(i) <= 1) continue
    box(set, day ? 0x74a4ac : flat(0x98c1b3), i * 1.85, 1.72, -11.32, 1.76, 3.23, 0.17)
    box(set, foam, i * 1.85, 1.28, -11.21, 1.76, 0.28, 0.065)
  }
  box(set, 0x294957, 0, 4.3, -9.38, 26, 0.78, 5.65)
  box(set, white, 0, 3.86, -6.54, 26, 0.096, 0.2)
  box(set, 0x164a4c, 0, 4.59, -6.55, 14, 1.68, 0.51)
  sign(
    set,
    'โรงพยาบาลศิริราช|S I R I R A J    H O S P I T A L',
    '#164a4c',
    '#fbf7d9',
    0.94,
    4.6,
    -6.26,
    9,
    1.54
  )
  health(set, -4.92, 4.6, -6.239, 1.12, blue)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (4 + j * 4)
      box(set, cream, x, 1.95, -7.34, 0.87, 3.9, 0.85)
      box(set, foam, x, 1.54, -7.34, 0.94, 0.266, 0.94)
      box(set, white, x, 3.81, -8.36, 0.55, 0.091, 2)
      if (!day) glow(scene, 0xbeffef, x, 3.79, -7.43, 4, 3, 0.47)
    }
    sign(set, 'ฉุกเฉิน|EMERGENCY', '#ac4032', '#fff1d1', s * 9.5, 4.25, -6.51, 4.23, 0.91)
    for (let i = 0; i < 4; i++) tree(set, s * (day ? 6.31 : 23) + r(-1.7, 1.7), i * 7 - 5, r)
    if (!day) {
      for (let i = 0; i < 6; i++) barrier(set, s * (3 + i * 2.17), -6.22, 2.06)
      for (let i = 0; i < 4; i++) {
        let v = node(set, 13.83 * s, 0, -4.6 + 4 * i)
        v.rotation.y = PI / 2
        barrier(v, 0, 0, 3.86)
      }
      lampsFx.push(ambulance(set, scene, s * 16, -0.3, -s * 0.71))
      for (let j = 0; j < 2; j++) {
        const tent = node(set, s * 18, 0, -7 + j * 14.67)
        box(tent, 0xd7d6c7, 0, 1.32, -2.09, 7, 2.65, 0.18)
        for (let x of [-3.4, 3.4]) {
          post(tent, steel, x, 1.38, 2, 0.062, 2.77)
          post(tent, steel, x, 1.38, -2, 0.062, 2.77)
        }
        for (let a of [-1, 1]) box(tent, 0xe3e3d7, 0, 3.13, 1.25 * a, 7.5, 0.14, 2.72).rotation.x = a * 0.31
        box(tent, red, 0, 2.7, 2.58, 7.5, 0.26, 0.053)
        health(tent, 0, 1.62, -1.9, 1.06, red)
      }
      for (let z of [-4.9, 9]) {
        post(set, steel, s * 13.31, 2.94, z, 0.071, 5.8)
        box(set, white, s * 13.31, 5.83, z, 1.23, 0.49, 0.32)
        glow(scene, 0xb7ebff, s * 13.31, 5.78, z, 6.2, 4.4, 0.86)
      }
      add(scene, new T.PointLight(s > 0 ? 0x80f4e4 : 0xffaf71, 22, 10), s * 3.41, 2.98, -5.9)
      for (let i = 0; i < 8; i++) box(set, 0xb4b89d, s * 6.62, 0.006, -5 + i * 2, 0.085, 0.009, 1.19)
      glow(scene, 0x92fbe8, s * 3.88, 0.038, -6.61, 4.9, 2.7, 0.3)
      box(set, 0xd0b264, s * 1.8, 0.014, 1.47, 0.074, 0.019, 15.78)
      for (let j = 0; j < 20; j++)
        box(set, j % 2 ? 0x203340 : 0xdcb25a, (j * 0.59 + 1.94) * s, 0.016, -5.2, 0.5, 0.019, 0.44, 0.21)
    } else {
      const lawn = node(set, s * 9, 0, 5.71)
      box(lawn, 0xd5b07a, 0, 0.12, 0, 10, 0.25, 22)
      box(lawn, 0x83a540, 0, 0.28, 0, 9.75, 0.22, 21.7)
      for (let j = 0; j < 60; j++)
        ball(lawn, j % 2 ? 0x78893d : 0x527435, r(-4.3, 4.3), 0.42, r(-10, 10), 0.6, 0.44, 0.64)
      for (let j = 0; j < 116; j++)
        ball(lawn, j % 2 ? 0xf38c5f : 0xffc869, r(-4.82, 4.82), r(0.59, 0.8), r(-9.81, 9.81), 0.127)
      for (let j = 0; j < 4; j++) {
        const bench = node(set, s * 3.53, 0, j * 5 - 3)
        bench.rotation.y = (-s * PI) / 2
        for (let k = 0; k < 4; k++) box(bench, 0x915136, 0, 0.45, 0.16 * k - 0.27, 2.58, 0.1, 0.14)
        for (let k = 0; k < 3; k++) box(bench, 0x985439, 0, 0.677 + 0.153 * k, -0.352, 2.57, 0.14, 0.1)
        for (let x of [-1, 1]) {
          box(bench, steel, x, 0.21, 0, 0.065, 0.44, 0.41)
          post(bench, steel, x, 0.57, -0.41, 0.038, 0.95)
        }
      }
    }
  }
  const halves = []
  if (!day)
    for (let side of [-1, 1]) {
      const part = node(scene, side * 1.08, 0, -6.33)
      for (let i = -4; i <= 4; i++) post(part, steel, i * 0.25, 0.9, 0, 0.041, 1.78)
      for (let y of [0.23, 1.74]) box(part, 0x6a7e88, 0, y, 0, 2.25, 0.063, 0.11)
      box(part, foam, 0, 1, 0, 2.22, 0.38, 0.14)
      health(part, 0, 1, 0.089, 0.3, white)
      bake(part)
      halves.push(part)
    }
  if (day) {
    for (let j = 0; j < 118; j++)
      box(set, j % 3 ? 0xdda338 : 0xc67237, r(-4, 4), 0.018, r(-6, 14), 0.059, 0.017, 0.169, r(0, 6))
    for (let x of [-3, 3]) box(set, 0xe3ab50, x, 0.01, 3.1, 0.32, 0.015, 18)
  } else {
    for (let j = 0; j < 72; j++) {
      const x = r(-12.7, 12.7),
        z = r(-5.15, 9.29)
      if (j % 3 === 0) box(set, 0xa3a9b0, x, 0.027, z, 0.21, 0.02, 0.27, r(-3, 3))
      else box(set, 0x566e86, x, 0.009, z, r(0.02, 0.056), 0.014, r(0.39, 2.24))
    }
    for (let j = -3; j <= 3; j++)
      if (j !== 0) {
        const car = vehicle(set, j % 2 ? 'sedan' : 'pickup', j % 3 ? 0x756c63 : 0xd9dae3, true)
        car.position.set(j * 5.53, 0, r(13, 15))
        car.rotation.y = PI / 2 + r(-0.5, 0.5)
      }
  }
  bake(set)
  const specks = dust(scene, day ? 178 : 1060, 16, 1, 14, day ? 0xffe6ab : 0xb4ebff, !day)
  return (t, open = 0, reduced = false) => {
    halves.forEach((m, i) => (m.position.x = (i ? 1 : -1) * (1.08 + open * 2.51)))
    lampsFx.forEach((l, i) => (l.material.opacity = reduced ? 0.71 : 0.57 + 0.32 * cos(t * 5 + i * PI)))
    specks(t)
    life?.(t)
  }
}

export function nightWard(scene) {
  const room = node(scene),
    set = node(room),
    r = random(842)
  const teal = 0x366977,
    paper = 0x9cb6be
  const floor = pavement(room, 36, 40, -4, '#77979f', 0.8, '#526c75')
  floor.material.roughness = 0.32
  box(set, 0x3e5e69, 0, 3.68, -4, 36, 0.4, 40)
  let i = 0
  for (let b of bays) {
    const { x, z } = b
    const dark = i++ % 3 === 1
    box(set, steel, x, 3.47, z, 0.69, 0.09, 2.48)
    box(set, dark ? 0x738687 : blue, x, 3.41, z, 0.53, 0.061, 2.32)
    for (let j of [-1, 1]) box(set, teal, x + 1.9 * j, 3.44, z, 0.052, 0.031, 4)
    if (!dark) {
      glow(room, 0x80e3f1, x, 3.3, z, 3.11, 1.71, 0.32)
      box(set, flat(0x758d97), x, 0.007, z, 0.45, 0.009, 1.84)
    }
    for (let theta of b.sides) {
      const wall = node(set, x - sin(theta) * 2, 0, z - cos(theta) * 2)
      wall.rotation.y = theta
      box(wall, paper, 0, 1.76, -0.072, 4, 3.58, 0.144)
      box(wall, teal, 0, 0.61, 0.005, 4, 1.22, 0.032)
      box(wall, glass, 0, 0.085, 0.021, 4, 0.17, 0.03)
      box(wall, cream, 0, 1.24, 0.022, 4, 0.04, 0.042)
      box(wall, teal, 0, 3.27, 0.032, 4, 0.094, 0.065)
      box(wall, 0x284752, 0, 0.89, 0.056, 4, 0.121, 0.11)
      if (r.chance(0.39)) {
        box(wall, steel, 0, 1.96, 0.029, 3.16, 1.47, 0.062)
        for (let j = -1; j <= 1; j++) {
          box(wall, glass, j, 1.96, 0.077, 0.934, 1.29, 0.05)
          for (let k = 0; k < 5; k++)
            box(wall, k % 3 ? 0x355671 : amber, j + r(-0.4, 0.4), r(1.37, 2.33), 0.11, 0.065, 0.041, 0.021)
        }
        box(wall, cream, 0, 1.28, 0.153, 3.38, 0.088, 0.23)
        for (let h = 0; h < 6; h++)
          box(wall, 0x6d8b93, 0, 2.67 - h * 0.079, 0.134, 3.05, 0.031, 0.092).rotation.x = 0.34
      } else if (r.chance(0.65)) {
        box(wall, slate, 0, 1.29, 0.091, 1.56, 2.58, 0.135)
        box(wall, 0x357377, 0, 1.26, 0.169, 1.37, 2.49, 0.048)
        box(wall, glass, 0, 1.82, 0.202, 0.88, 0.65, 0.04)
        box(wall, 0xa5c1bd, 0, 0.208, 0.21, 1.37, 0.404, 0.047)
        box(wall, cream, -0.49, 1.1, 0.251, 0.239, 0.048, 0.078)
        sign(wall, String(401 + Math.floor(r() * 50)), '#244350', '#b6f2ee', 1.13, 1.65, 0.066, 0.56, 0.29)
        box(wall, dark ? amber : blue, 0, 2.69, 0.093, 0.54, 0.091, 0.086)
      } else {
        sign(wall, 'งดใช้เสียง|QUIET   PLEASE', '#134652', '#ebffe4', -0.6, 1.95, 0.042, 1.42, 0.68)
        const n = node(wall, 0.93, 1.59, 0.095)
        box(n, 0xe9ddca, 0, 0, 0.036, 0.85, 0.66, 0.058)
        health(n, 0, 0.04, 0.088, 0.31, teal)
      }
    }
  }
  for (let [x, z, ang] of [
    [0, 3, 0],
    [4, -10, 0],
    [-4, -8, PI / 2],
    [-8, -1, 0],
  ]) {
    const hang = node(set, x, 0, z)
    hang.rotation.y = ang
    for (let s of [-1, 1]) post(hang, steel, s * 0.87, 3.19, 0, 0.018, 0.48)
    box(hang, teal, 0, 2.8, 0, 2.99, 0.54, 0.14)
    sign(
      hang,
      x === 0 ? 'หอผู้ป่วย   WARDS' : x === 4 ? '4 B    ↑' : '4 A    /    4 B',
      '#14535d',
      '#deffeb',
      0,
      2.8,
      0.082,
      2.94,
      0.456
    )
  }
  // The only warm pool of light is at Krit's bedside.
  const { x, z } = bed,
    ward = node(set, x + 0.12, 0, z - 1.17)
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) post(ward, steel, 0.92 * s, 0.326, 0.42 * t, 0.047, 0.65)
    box(ward, cream, 1.063 * s, 0.57, 0, 0.078, 0.71, 1.04)
  }
  box(ward, teal, 0, 0.48, 0, 2.11, 0.16, 1.09)
  box(ward, 0xecdec1, 0, 0.635, 0, 2.1, 0.19, 1.04)
  ball(ward, 0xffedcd, -0.73, 0.758, 0, 0.26, 0.105, 0.47)
  box(ward, foam, 0.68, 0.751, 0, 0.69, 0.08, 1.046)
  box(ward, 0xba784e, 1.56, 0.48, 0, 0.79, 0.92, 0.668)
  box(ward, cream, 1.56, 0.93, 0, 0.86, 0.066, 0.7)
  box(ward, glass, 1.56, 1.207, 0, 0.67, 0.434, 0.37)
  box(ward, 0x071923, 1.56, 1.21, 0.204, 0.569, 0.318, 0.08)
  for (let j = 0; j < 12; j++) {
    let h = j === 4 ? 0.135 : j === 5 ? -0.082 : 0
    box(ward, blue, 1.297 + 0.046 * j, 1.21 + h * 0.5, 0.254, 0.045, Math.abs(h) + 0.013, 0.017)
  }
  glow(room, 0x6cfad0, x + 1.68, 1.21, z - 0.83, 1.03, 0.99, 0.47)
  const light = add(room, new T.PointLight(0xffaf54, 15, 7), x - 0.86, 1.85, z - 0.31)
  post(ward, steel, -1.4, 1.2, 0, 0.033, 2.35)
  post(ward, amber, -1.4, 2.19, 0, 0.27, 0.43)
  glow(room, 0xffba56, x - 1.32, 2.21, z - 1.1, 2.47, 2.47, 0.66)
  bake(set)
  return { room, light }
}

export function scentTrail(scene, height = () => 0, count = 18) {
  const marks = [],
    material = flat(0xffd16d)
  for (let i = 0; i < count; i++) {
    const p = node(scene)
    // Four toe prints and a pad, turned to face the next corner.
    ball(p, material, 0, 0, -0.029, 0.096, 0.009, 0.063)
    for (let j of [-1.5, -0.5, 0.5, 1.5])
      ball(p, material, j * 0.06, 0, 0.099 - 0.029 * Math.abs(j), 0.024, 0.01, 0.037)
    bake(p)
    glow(p, 0xffb428, 0, 0.07, 0, 0.88, 0.77, 0.55)
    marks.push(p)
  }
  return (path, t, show) => {
    let index = 0
    if (show)
      for (let i = 0; i < path.length - 1; i++) {
        let a = path[i],
          b = path[i + 1],
          ang = Math.atan2(b.x - a.x, b.z - a.z)
        let len = Math.hypot(a.x - b.x, a.z - b.z)
        for (let d = 0.52; d < len && index < marks.length; d += 0.685) {
          let p = marks[index],
            side = (index % 2 ? 1 : -1) * 0.166
          p.position.set(a.x + sin(ang) * d + side * cos(ang), 0.038, a.z + cos(ang) * d - side * sin(ang))
          p.position.y += height(p.position.x, p.position.z)
          p.rotation.x = -Math.atan(
            (height(p.position.x, p.position.z + 0.17) - height(p.position.x, p.position.z - 0.17)) / 0.34
          )
          p.rotation.y = ang
          p.scale.setScalar(1.17 + 0.158 * cos(t * 3 - index * 0.81))
          index++
        }
      }
    for (let i = 0; i < marks.length; i++) marks[i].visible = i < index
  }
}
