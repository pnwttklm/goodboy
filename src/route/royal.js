import { T, V, add, node, box, post, beam, ball, glow, flat, PI, TAU, random, canvasMap } from '../stage.js'
import { pool } from './air.js'

// A lightly pitted gilded finish. Keep the hall lights separate from
// the direct light rig so each rib catches a narrow travelling highlight.
export function brass() {
  const r = random(719)
  const foil = canvasMap(512, 512, (g, w, h) => {
    g.fillStyle = '#efaf54'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 400; i++) {
      const tone = r(0.05, 0.3)
      g.fillStyle = r.chance(0.66) ? 'rgba(124,54,17,' + tone + ')' : 'rgba(255,255,173,' + tone + ')'
      g.fillRect(r.int(19) * 28, r.int(19) * 28, 27, 27)
    }
    for (let i = 0; i < 17000; i++) {
      g.fillStyle = r.pick(['#fff5cd63', '#692b1c3d', '#fff9ac2d'])
      g.fillRect(r(0, w), r(0, h), r(0.4, 1.7), r(0.32, 2.07))
    }
    for (let i = 0; i < 512; i += 87) {
      g.fillStyle = '#4311023d'
      g.fillRect(0, i, w, 1.43)
      g.fillStyle = '#ffe6aa73'
      g.fillRect(0, i + 1.3, w, 1.7)
    }
  })
  foil.wrapS = T.RepeatWrapping
  foil.repeat.x = 3
  const lights = canvasMap(512, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    for (const [t, color] of [
      [0, '#324c74'],
      [0.36, '#7697c9'],
      [0.47, '#fbdb84'],
      [0.508, '#241b1e'],
      [0.56, '#ad7b42'],
      [0.79, '#352927'],
      [1, '#15131b'],
    ])
      sky.addColorStop(t, color)
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 10; i++) {
      g.fillStyle = r.pick(['#fff6df', '#fde094', '#ffd573'])
      g.fillRect(51 * i + r(0, 11), 105, r(5, 27), r(26, 65))
    }
  })
  lights.mapping = T.EquirectangularReflectionMapping
  return new T.MeshStandardMaterial({
    map: foil,
    bumpMap: foil,
    bumpScale: 0.017,
    envMap: lights,
    envMapIntensity: 1.6,
    metalness: 0.68,
    roughness: 0.31,
    emissive: 0xff8b20,
    emissiveIntensity: 0.114,
  })
}

export function tower(root, metal, x, y, z, k) {
  const g = node(root, x, y, z)
  g.scale.setScalar(k)
  const profile = [[5, 0]]
  function step(r, y, h) {
    profile.push(
      [r, y],
      [r + 0.08, y + 0.048],
      [r + 0.08, y + 0.116],
      [r - 0.13, y + 0.16],
      [r - 0.13, y + h - 0.106],
      [r + 0.04, y + h - 0.05],
      [r + 0.02, y + h]
    )
  }
  for (let j = 0; j < 6; j++) step(4.97 - 0.249 * j, 0.06 + j * 0.534, 0.45)
  profile.push([3.71, 3.28], [3.47, 3.47], [3.54, 3.56], [3.45, 3.71])
  for (let j = 0; j < 5; j++) step(3.31 - 0.154 * j, 3.76 + j * 0.34, 0.33)
  for (let i = 0; i < 38; i++) {
    const a = i / 37
    const lip = i % 4 === 1 ? 0.054 : 0
    profile.push([2.6 - 0.53 * a - 1.01 * a * a + lip, 5.47 + 4.75 * a])
  }
  step(1.59, 10.31, 0.44)
  step(1.27, 10.79, 0.47)
  step(1.04, 11.31, 0.48)
  for (let j = 0; j < 18; j++) {
    const u = j / 18,
      r = 1.13 - u * 0.91,
      h = 11.89 + j * 0.338
    profile.push([r, h], [r + 0.013, h + 0.074], [r - 0.16, h + 0.21], [r - 0.15, h + 0.33])
  }
  profile.push([0.155, 18.03], [0.092, 18.22], [0.148, 18.42], [0.025, 19.48], [0, 19.76])
  const shell = new T.LatheGeometry(
    profile.map((q) => new T.Vector2(...q)),
    40
  )
  const body = add(g, new T.Mesh(shell, metal))
  body.receiveShadow = true
  const rim = flat(0xf8ae35)
  for (let h of [1.14, 3.35, 3.47, 5.44, 10.49, 10.68, 11.39, 13.64, 15.23]) {
    const radius =
      h < 2 ? 4.64 : h < 3.7 ? 3.61 : h < 6 ? 2.83 : h < 11 ? 1.68 : h < 12 ? 1.09 : h < 14 ? 0.96 : 0.67
    post(g, rim, 0, h, 0, radius, 0.033)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32
    const trim = node(g)
    trim.rotation.y = a
    beam(trim, 0xc49042, new V(0, 3.01, 3.47), new V(0, 4.1, 3.15), 0.06)
    ball(trim, rim, 0, 10.46, 1.68, 0.036, 0.082, 0.04)
  }
  glow(g, 0xffc04b, 0, 18.28, 0.043, 1.4, 1.6, 0.54)
  glow(g, 0xff9c23, 0, 6.07, 3.92, 11, 14, 0.19)
}

// Three overlapping roofs with a gilded bargeboard and upswept finials.
export function hall(parent, x, z, size, yaw) {
  const g = node(parent, x, 0, z)
  g.scale.setScalar(size)
  g.rotation.y = yaw
  const trim = flat(0xfcbd63),
    red = 0x922814,
    wood = 0x552625
  box(g, 0xd7c3ac, 0, 3.41, 0, 10.61, 6.82, 14.11)
  for (const side of [-1, 1]) {
    for (let i = -4; i < 5; i++) {
      const pillar = node(g, side * 5.17, 3.76, i * 1.74)
      post(pillar, 0xe9d6ac, 0, 0, 0, 0.21, 6.53)
      post(pillar, trim, 0, 2.61, 0, 0.245, 0.092)
      box(pillar, 0xbd5127, -0.24 * side, 0.59, 0, 0.89, 4, 0.81)
    }
  }
  for (let row = 0; row < 3; row++) {
    const w = 7.42 - row * 0.95,
      h = 4.57 + row * 0.47,
      d = 18.64 - row * 3.22,
      y = 5.95 + row * 1.32
    const l = Math.hypot(w, h),
      a = Math.atan2(h, w)
    for (const side of [-1, 1]) {
      const p = node(g, side * w * 0.5, y + h * 0.5, 0)
      p.rotation.z = -side * a
      box(p, 0x873e2b, 0, 0, 0, l, 0.53, d)
      box(p, row === 0 ? 0x13494a : red, 0, 0.313, 0, l, 0.21, d)
      box(p, trim, 0, -0.264, 0, l, 0.06, d + 0.08)
      for (let j = 0; j < 36; j++)
        box(p, row ? 0xc86b37 : 0x4b7a68, 0, 0.425, d * (j / 36 - 0.5), l, 0.067, 0.094)
      for (const k of [-1, 1]) {
        box(p, 0xf1a349, 0, 0.1, k * d * 0.5, l, 0.48, 0.29)
        box(p, trim, 0, 0.37, k * d * 0.5, l, 0.083, 0.34)
        const tip = node(g, side * w, y, k * d * 0.5)
        const stem = new V()
        for (let i = 1; i <= 7; i++) {
          const f = i / 7,
            b = new V(side * (1.14 * f - 0.25 * f * f), 0.09 * f + 1.73 * f * f, 0)
          beam(tip, i % 3 ? 0xd38935 : trim, stem, b, 0.23 - 0.171 * f)
          stem.copy(b)
        }
      }
    }
    box(g, 0xe09e43, 0, y + h + 0.07, 0, 0.31, 0.34, d)
    const face = node(g, 0, 0, d * 0.5 - 0.19)
    for (let j = 0; j < 16; j++) {
      const part = 1 - j / 16
      box(face, j % 2 ? wood : red, 0, y + (j * h) / 16, 0, 2 * w * part, h / 12, 0.29)
      box(face, j % 4 === 0 ? trim : 0xc48036, 0, y + (j * h) / 16, 0.159, 1.47 * w * part, 0.046, 0.041)
    }
    for (let j = -4; j <= 4; j++) {
      const f = 1 - Math.abs(j) / 5
      const o = box(face, 0xe6b052, j * 0.77, y + 1.11, 0.179, 0.41 * f + 0.13, 0.41 * f + 0.13, 0.17)
      o.rotation.z = PI / 4
    }
    beam(face, 0xed9c30, new V(0, y + h, 0), new V(0, y + h + 0.65, 0.32), 0.145)
    beam(face, trim, new V(0, y + h + 0.65, 0.32), new V(0, y + h + 1.67, 0.44), 0.066)
  }
}

export function perimeter(root, metal) {
  const stone = flat(0xfcca78)
  for (const side of [-1, 1]) {
    tower(root, metal, 18.93 * side, 0.08, -40.2, 1.46)
    tower(root, metal, 29.24 * side, 0.08, -47, 1.18)
    tower(root, metal, 9.38 * side, 0, -44, 0.99)
    hall(root, 11.86 * side, -33.17, 0.86, -side * 0.16)
    hall(root, 31.31 * side, -39.34, 1.17, -side * 0.46)
    for (let j = 0; j < 5; j++) {
      const x = side * (6.14 + j * 8.04)
      const mount = node(root, x, 0, -24.13)
      box(mount, 0xb3a187, 0, 1.93, 0, 0.31, 3.86, 0.36)
      box(mount, 0xd4bc90, 0, 0.42, 0, 0.53, 0.85, 0.56)
      for (let i = 0; i < 3; i++)
        box(mount, 0xd1b777, 0, 3.84 + 0.17 * i, 0, 0.59 - 0.122 * i, 0.12, 0.61 - 0.122 * i)
      const lens = glow(mount, 0xffb455, 0, 1.18, 0.33, 6.1, 6.23, 0.34)
      lens.center.y = 0.48
      post(mount, stone, 0, 2.33, 0.31, 0.091, 0.38)
      pool(mount, 0xffae51, 0, 0.042, 1.1, 6.1, 7.5, 0.49)
    }
  }
  tower(root, metal, 0, 8.18, -25, 0.42)
}
