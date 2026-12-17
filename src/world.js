import * as T from 'three'
import { road } from './road.js'
import { district } from './district.js'
import { vehicle } from './vehicles.js'
import { blocks, props, columns, pickup, gate, height, sin, cos, clamp } from './sim.js'
const pi = Math.PI
let seed = 937725
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export function node(parent, x = 0, y = 0, z = 0) {
  let o = new T.Group()
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  let tx = new T.CanvasTexture(c)
  tx.colorSpace = T.SRGBColorSpace
  return tx
}
const noise = new Float32Array(256 * 256).map(() => rnd())
function value(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y)
  let u = x - i,
    v = y - j
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const p = (j & 255) << 8,
    q = ((j + 1) & 255) << 8,
    a = i & 255,
    b = (i + 1) & 255
  return (noise[p + a] * (1 - u) + noise[p + b] * u) * (1 - v) + (noise[q + a] * (1 - u) + noise[q + b] * u) * v
}
function fbm(x, y) {
  return (
    0.47 * value(x, y) +
    0.265 * value(x * 2.14, y * 2.14) +
    0.15 * value(x * 4.37, y * 4.37) +
    0.08 * value(x * 8.45, y * 8.45) +
    0.035 * value(x * 17.4, y * 17.4)
  )
}
export function sky(canvas) {
  const W = (canvas.width = 1600),
    H = (canvas.height = 700),
    g = canvas.getContext('2d'),
    img = g.createImageData(W, H),
    v = img.data
  for (let i = 0; i < W * H; i++) {
    const x = (i % W) / W,
      y = ((i / W) | 0) / H,
      detail = fbm(x * 5, y * 5.5),
      q = fbm(x * 14 + detail * 2, y * 10),
      r = Math.hypot((x - 0.537) * 2.1, y - 0.265)
    let l = clamp(
      0.88 +
        Math.min(y, 0.6) * 0.39 -
        detail * 0.48 -
        q * 0.2 +
        0.85 * Math.exp(-r * 6) +
        Math.max(0, 0.18 - r) * 0.88,
      0,
      1.35
    )
    let lit = clamp(1 - r * 1.95, 0, 1)
    v[i * 4] = 243 * l + lit * 23
    v[i * 4 + 1] = 226 * l + lit * 6
    v[i * 4 + 2] = 205 * l - 18 * lit
    v[i * 4 + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const a = g.createLinearGradient(0, 0, 0, H)
  a.addColorStop(0, '#89857c00')
  a.addColorStop(0.33, '#eed5b300')
  a.addColorStop(0.54, '#deccb4')
  a.addColorStop(1, '#7d725e')
  g.fillStyle = a
  g.fillRect(0, 0, W, H)
}
const plane = new T.PlaneGeometry(),
  cube = new T.BoxGeometry(),
  common = new Map()
function make(p, g, m, x, y, z, w, h, d = 1) {
  let o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  p.add(o)
  return o
}
const paint = (c) => {
  if (c?.isMaterial) return c
  if (!common.has(c)) common.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.91 }))
  return common.get(c)
}
export function box(p, c, x, y, z, w, h, d, a = 0) {
  let o = make(p, cube, paint(c), x, y, z, w, h, d)
  o.rotation.y = a
  return o
}
function sprite(p, tx, x, y, z, w, h, c = 0xffffff, opacity = 0.9, light = false) {
  let m = new T.SpriteMaterial({
    map: tx,
    color: c,
    opacity,
    depthWrite: false,
    transparent: true,
    blending: light ? T.AdditiveBlending : T.NormalBlending,
  })
  let o = new T.Sprite(m)
  o.position.set(x, y, z)
  o.scale.set(w, h, 1)
  p.add(o)
  return o
}
function radial(c = '#fff') {
  return texture(128, 128, (g) => {
    let a = g.createRadialGradient(64, 64, 1, 64, 64, 63)
    a.addColorStop(0, c)
    a.addColorStop(0.29, c + 'a5')
    a.addColorStop(0.57, c + '4f')
    a.addColorStop(1, c + '00')
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  })
}
let shadowMap
export function shadow(p, x, y, z, w, d, a = 0.75) {
  shadowMap ??= radial('#080905')
  let o = make(
    p,
    plane,
    new T.MeshBasicMaterial({ map: shadowMap, depthWrite: false, transparent: true, opacity: a }),
    x,
    y,
    z,
    w,
    d
  )
  o.rotation.x = -pi / 2
  return o
}
function texSmoke() {
  return texture(256, 256, (g) => {
    let img = g.createImageData(256, 256),
      a = img.data
    for (let i = 0; i < 65536; i++) {
      let x = (i % 256) / 256,
        y = (i >> 8) / 256,
        n = fbm(x * 4.8, y * 5.8),
        m = fbm(12 + x * 11 + n, y * 13)
      let k = Math.hypot(x - 0.5, y - 0.5) * 2
      let l = clamp(1 - k, 0, 1) * (n * 0.85 + m * 0.55)
      let h = 32 + 116 * y + 66 * m
      a[i * 4] = h
      a[i * 4 + 1] = h * 0.919
      a[i * 4 + 2] = h * 0.81
      a[i * 4 + 3] = 255 * clamp(l * 2.95 - 0.34, 0, 1)
    }
    g.putImageData(img, 0, 0)
  })
}
// Merge a group of painted cubes into one indexed mesh, preserving hard normals.
function join(g) {
  let pos = [],
    norm = [],
    colors = [],
    idx = [],
    del = []
  g.updateWorldMatrix(true, true)
  let inv = g.matrixWorld.clone().invert(),
    A = new T.Matrix4(),
    N = new T.Matrix3(),
    v = new T.Vector3()
  g.traverse((o) => {
    if (
      !o.isMesh ||
      o.geometry !== cube ||
      o.material.map ||
      o.material.transparent ||
      !o.material.isMeshStandardMaterial
    )
      return
    A.multiplyMatrices(inv, o.matrixWorld)
    N.getNormalMatrix(A)
    let a = cube.attributes,
      k = pos.length / 3
    for (let j = 0; j < a.position.count; j++) {
      v.fromBufferAttribute(a.position, j).applyMatrix4(A)
      pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(a.normal, j).applyNormalMatrix(N)
      norm.push(v.x, v.y, v.z)
      colors.push(o.material.color.r, o.material.color.g, o.material.color.b)
    }
    for (let j of cube.index.array) idx.push(k + j)
    del.push(o)
  })
  del.forEach((o) => o.removeFromParent())
  if (!pos.length) return
  let b = new T.BufferGeometry()
  for (let [n, v] of [
    ['position', pos],
    ['normal', norm],
    ['color', colors],
  ])
    b.setAttribute(n, new T.Float32BufferAttribute(v, 3))
  b.setIndex(idx)
  let o = new T.Mesh(b, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))
  o.receiveShadow = o.castShadow = true
  g.add(o)
}
function wire(p, c, a, b, r) {
  let A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    D = B.clone().sub(A)
  let m = box(p, c, 0, 0, 0, r, r, D.length() + 0.012)
  m.position.lerpVectors(A, B, 0.5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), D.normalize())
  return m
}
function cable(p, x, z, xx, zz, y, sag, n = 9, r = 0.026) {
  let a = [x, y, z]
  for (let i = 1; i <= n; i++) {
    let f = i / n,
      b = [x + (xx - x) * f, y - sag * 4 * f * (1 - f), z + (zz - z) * f]
    wire(p, 0x211e19, a, b, r)
    a = b
  }
}
function railway(scene) {
  const p = node(scene),
    cement = 0x767367
  for (let { x, z } of columns) {
    box(p, cement, x, 4.2, z, 1.08, 8.4, 1.54)
    box(p, 0x575349, x, 0.71, z, 1.14, 1.45, 1.6)
    for (let i of [-1, 1]) wire(p, cement, [x, 5.9, z], [x + i * 2.45, 8.54, z], 0.79)
    box(p, 0x534e43, x, 8.26, z, 6.1, 0.7, 1.56)
    for (let i = 0; i < 4; i++)
      box(p, i % 2 ? 0xd49e35 : 0x222423, x, 0.45 + i * 0.22, z + 0.79, 0.92, 0.17, 0.03).rotation.z = 0.141
    shadow(p, x, 0.1, z + 0.36, 4.1, 3)
  }
  for (let [z, d] of [
    [43, 73],
    [-43, 71],
  ]) {
    let x = -5
    box(p, 0x776c59, x, 8.91, z, 6.82, 0.76, d)
    for (let j of [-1, 1]) {
      box(p, 0x363930, x + j * 2.64, 8.48, z, 0.5, 0.43, d)
      box(p, 0x898370, x + j * 3.36, 9.55, z, 0.21, 1.31, d)
      for (let i = 0; i < 3; i++) box(p, 0x39362c, x + j * 3.49, 9.15 + i * 0.36, z, 0.045, 0.051, d)
      for (let i = -6; i <= 6; i++) box(p, 0x5d574c, x + j * 3.51, 9.45, z + i * 5.5, 0.1, 1.52, 0.13)
    }
  }
  for (let i = 0; i < 12; i++) {
    let x = -8 + rnd() * 6
    wire(p, 0x402e1f, [x, 8.87, 6.8], [x + rnd() - 0.5, 7.5 + rnd(), 4.3 + rnd()], 0.063)
  }
  let train = node(p, -4.05, 10, 14)
  train.rotation.x = -0.114
  box(train, 0xacaaa0, 0, 1, 0, 2.75, 2.88, 21)
  for (let j of [-1, 1]) {
    box(train, 0x28393b, j * 1.39, 1.25, 0, 0.04, 1.21, 20.8)
    box(train, 0x992f25, j * 1.39, 0.38, 0, 0.055, 0.25, 20.95)
    for (let a = -6; a <= 6; a++) box(train, 0x817e6a, j * 1.42, 1.28, a * 1.5, 0.07, 1.31, 0.12)
  }
  box(train, 0x4b5552, 0, 2.65, 0, 1.78, 0.4, 17)
  box(train, 0x263032, 0, 1.45, 10.53, 2.55, 1.3, 0.05)
  join(p)
}
function grid(scene) {
  let metal = 0x4a443a
  for (let x of [-40, 4.96, 40]) {
    let g = node(scene)
    for (let z = -63; z < 62; z += 16) {
      box(g, 0x796e5b, x, 4.25, z, 0.188, 8.5, 0.21)
      for (let y of [6.8, 7.9, 8.3]) {
        box(g, metal, x, y, z, 1.44, 0.078, 0.09)
        for (let i of [-1, 1]) box(g, 0x252821, x + i * 0.57, y + 0.134, z, 0.103, 0.23, 0.122)
      }
      for (let j = 0; j < (globalThis.LOW ? 5 : 9); j++)
        cable(
          g,
          x + j * 0.123 - 0.6,
          z,
          x + j * 0.123 - 0.6,
          z + 16,
          8.3 - j * 0.29,
          1 + rnd() * 1.67,
          7,
          0.024 + j * 0.0027
        )
      if (z % 32 === 1 || z === 33 || z === -31) {
        cable(g, x, z, x - 11, z + 1.9, 6.84, 1.25)
        cable(g, x, z, x - 11, z, 7.9, 1.2)
      }
      box(g, 0x48453d, x - 0.24, 4.66, z, 0.58, 0.94, 0.49)
      wire(g, metal, [x, 4.8, z], [x - 1.74, 5.68, z], 0.077)
      box(g, 0x625846, x - 1.9, 5.68, z, 0.79, 0.17, 0.29)
      box(g, 0xc5b487, x - 1.96, 5.58, z, 0.58, 0.025, 0.22)
    }
    join(g)
  }
}
function skyline(scene) {
  let g = node(scene)
  for (let j = 0; j < 4; j++) {
    let k = node(g)
    k.rotation.y = pi * 0.5 * j
    for (let i = 0; i < 27; i++) {
      let x = -123 + 9.65 * i,
        z = -92 - rnd() * 29,
        w = 7 + rnd() * 9,
        h = 11 + rnd() ** 2 * 48,
        c = [0x4f5352, 0x373c3c, 0x777161, 0x565951][i % 4]
      box(k, c, x, h * 0.5, z, w, h, 11)
      box(k, 0x625b4f, x, h + 0.49, z, w * 0.6, 2.28, 8)
      if (i % 3 === 0) box(k, c, x, h + 3.6, z, 0.16, 7, 0.16)
      for (let s = 3; s < h; s += 2.83) box(k, 0x878473, x, s, z + 5.56, w, 0.35, 0.18)
    }
    for (let j = -2; j <= 2; j++)
      for (let i = -3; i <= 3; i++) {
        let a = j * 36 + i * 1.59
        box(k, 0x635b45, a, 0.51, -74, 1.54, 1.06, 0.61)
        box(k, i % 2 ? 0xb05530 : 0xd0cbb3, a, 0.68, -73.68, 1.46, 0.24, 0.036)
      }
  }
  join(g)
}
function rubble(scene) {
  for (let b of blocks) {
    let g = node(scene, b.x, 0.085, b.z)
    for (let j = 0; j < 4; j++) {
      let k = node(g)
      k.rotation.y = j * pi * 0.5
      let w = j % 2 ? 20 : 24,
        d = j % 2 ? 12 : 10
      for (let i = 0; i < 35; i++) {
        let x = (rnd() - 0.5) * w,
          z = d + 0.53 + rnd() ** 2 * 3.38,
          wide = 0.052 + rnd() * 0.33
        let y = z > d + 1.6 ? -0.074 : 0,
          high = rnd() ** 3 * 0.19 + 0.015
        let o = box(
          k,
          [0x3c3c32, 0xb3a07a, 0x766c59, 0x442a1f, 0x948a74][i % 5],
          x,
          y + high * 0.3,
          z,
          wide,
          high,
          wide * 0.61,
          rnd() * 6
        )
        o.rotation.x = rnd() * 0.55
      }
      for (let m = 0; m < 2; m++) {
        let x = (rnd() - 0.5) * (w - 2),
          z = d + 0.5
        for (let i = 0; i < 6; i++)
          box(
            k,
            [0x68513c, 0x584232, 0x3b4540, 0x603b29][i % 4],
            x + rnd(),
            0.15 + rnd() * 0.19,
            z + rnd() * 0.5,
            0.38,
            0.31,
            0.42,
            rnd() * 2.5
          )
        if (j !== 2 || m === 1)
          for (let i = 0; i < 10; i++) {
            let o = box(
              k,
              [0x4c532c, 0x717030, 0x313819][i % 3],
              x + 0.4 + sin(i * 0.67) * 0.27,
              0.79 + rnd() * 0.43,
              z + 0.14 + cos(i * 0.67) * 0.29,
              0.24,
              0.08,
              0.87,
              i * 0.67
            )
            o.rotation.x = -rnd() * 1.06
          }
      }
    }
    join(g)
  }
  let litter = node(scene)
  for (let j = 0; j < 680; j++) {
    let x = (rnd() - 0.5) * 10,
      z = 61 - rnd() * 131
    if (j < 430) {
      x += ((j % 3) - 1) * 36
    } else {
      x = rnd() * 138 - 69
      z = (j % 4) * 32 - 38 + rnd() * 9 - 4.5
    }
    let o = box(
      litter,
      [0x988c72, 0x2d251e, 0xe0c69c, 0x9b6937, 0x565543][j % 5],
      x,
      0.017,
      z,
      0.06 + rnd() * 0.136,
      0.009,
      0.05 + rnd() * 0.21,
      rnd() * pi
    )
    o.rotation.x = rnd() * 0.27
  }
  join(litter)
}
function flags(scene) {
  for (let [x, z] of [
    [4.41, 34],
    [-4.4, 15],
    [30.72, -5.1],
    [-5.25, -32],
    [4.8, -54.6],
    [-30.6, -15],
    [41.3, 40],
  ]) {
    let g = node(scene, x, 0, z)
    box(g, 0x756a50, 0, 2.46, 0, 0.05, 4.92, 0.05)
    for (let i = 0; i < 8; i++)
      for (let j = -2; j <= 2; j++) {
        let sign = x > 0 ? -1 : 1
        box(
          g,
          [0x922219, 0xddd4bb, 0x242848, 0xddd4bb, 0x922219][j + 2],
          sign * (i + 0.5) * 0.17,
          4.34 + j * 0.155 + Math.sign(j) * 0.08 - i * 0.033,
          cos(i) * 0.12,
          0.22,
          j ? 0.154 : 0.31,
          0.052,
          sign * 0.53 * sin(i)
        )
      }
    join(g)
  }
}
export function environment(scene) {
  const sun = new T.DirectionalLight(0xffd59c, 3.45)
  sun.position.set(-18, 38, -33)
  scene.add(sun, sun.target)
  scene.add(new T.HemisphereLight(0xfff6ea, 0xbcc5c4, 1.53))
  if (!globalThis.LOW) {
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 2, far: 108 })
    sun.shadow.normalBias = 0.033
    sun.shadow.bias = -0.00036
  }
  scene.fog = new T.FogExp2(0xd1bba0, 0.0182)
  road(scene, blocks)
  district(scene, blocks)
  railway(scene)
  grid(scene)
  skyline(scene)
  rubble(scene)
  flags(scene)
  for (let p of props) {
    let o = vehicle(scene, p.kind, p.color, p.damaged)
    o.rotation.y = p.a
    o.position.set(p.x, height(p.x, p.z), p.z)
    shadow(
      o,
      0,
      0.018,
      0,
      p.kind === 'bus' ? 5 : 3.27,
      p.kind === 'bus' ? 14 : p.kind === 'scooter' ? 2.47 : 6.56,
      0.91
    )
  }
  const flame = texture(128, 256, (g) => {
    const pic = g.createImageData(128, 256)
    for (let i = 0; i < 32768; i++) {
      let x = (i % 128) / 128,
        y = (i >> 7) / 256,
        n = fbm(x * 5, y * 5),
        m = fbm(x * 8 + n, y * 4)
      let dist = Math.abs(x - 0.5 + 0.22 * (n - 0.5) + sin(14 * y) * 0.054)
      let heat = clamp((n * 0.64 + m * 0.36) * 2 * y - dist * 2.61 - 0.16, 0, 1)
      let f = i * 4
      pic.data[f] = 255
      pic.data[f + 1] = 45 + heat * 211
      pic.data[f + 2] = 6 + heat ** 3 * 184
      pic.data[f + 3] = 255 * clamp(heat * 4, 0, 1) * clamp((1 - y) * 11, 0, 1)
    }
    g.putImageData(pic, 0, 0)
  })
  const flames = []
  const smoke = texSmoke(),
    glow = radial('#ffffff'),
    haze = [],
    fire = [],
    sparks = [],
    cells = []
  for (let [x, y, z, size] of [
    [-3.6, 0.17, 30.25, 1.43],
    [-7.8, 8.6, 5, 2.1],
    [2, 0, -21, 2.3],
    [-41, 0, -28, 3.8],
    [32, 0, 18, 2],
    [45, 0, -61, 4.5],
    [0, 0, -88, 13],
    [-28, 0, -74, 8.9],
    [53, 0, 42, 5],
    [-56, 0, 19, 7],
  ]) {
    for (let i = 0; i < 8; i++) {
      let u = i / 8
      let o = sprite(scene, smoke, x, y, z, 1, 1, i < 3 ? 0x514537 : 0x918774, 0.94)
      haze.push({ o, x, y, z, size, u })
    }
    for (let j = 0; j < 5; j++)
      flames.push(
        sprite(scene, flame, x + 1.85 * rnd() - 0.9, y + 0.9, z + rnd() * 0.7, 1.06, 1.9, 0xffdf9b, 0.93, true)
      )
    let o = sprite(scene, glow, x, y + 1, z, 3.9, 3.84, 0xff7128, 0.63, true)
    fire.push(o)
    for (let j = 0; j < 7; j++)
      fire.push(
        sprite(
          scene,
          glow,
          x + rnd() * 1.75 - 0.92,
          y + 0.32 + rnd() * 0.64,
          z + 0.28,
          1.1,
          1.97,
          0xff9725,
          0.92,
          true
        )
      )
  }
  for (let pt of pickup) {
    let o = node(scene, pt.x, 0, pt.z)
    box(o, 0x433b2b, 0, 0.28, 0, 0.96, 0.56, 0.64)
    box(o, 0xc49947, 0, 0.53, 0, 0.97, 0.137, 0.67)
    for (let i of [-1, 1]) box(o, 0x241f1a, i * 0.31, 0.31, 0, 0.1, 0.62, 0.665)
    box(o, 0x33392c, 0, 0.763, 0, 0.53, 0.32, 0.39)
    box(o, 0xf9a625, 0, 0.838, 0, 0.56, 0.13, 0.41)
    for (let i of [-1, 1]) box(o, 0xc19751, i * 0.17, 0.932, 0, 0.088, 0.078, 0.09)
    sprite(o, glow, 0, 1.09, 0, 1.75, 1.75, 0xffbf33, 0.76, true)
    shadow(o, 0, 0.016, 0, 2, 1.4)
    cells.push(o)
  }
  const light = sprite(scene, glow, gate.x, 1.6, gate.z, 5.3, 5.3, 0xffc85f, 0.55, true)
  let lamp = box(scene, new T.MeshBasicMaterial({ color: 0xffe792 }), gate.x, 1.42, gate.z, 0.26, 0.68, 0.26)
  for (let i = 0; i < 85; i++) {
    let o = box(
      scene,
      new T.MeshBasicMaterial({ color: i % 6 ? 0xb2a38e : 0xffb454 }),
      0,
      0,
      0,
      0.027,
      0.012,
      0.017
    )
    sparks.push({ o, x: rnd() * 35, y: rnd() * 12, z: rnd() * 34 })
  }
  return {
    update(s, t) {
      let p = s.player
      sun.target.position.set(p.x, 0, p.z)
      sun.position.set(p.x - 18, 38, p.z - 33)
      for (let { o, x, y, z, size, u } of haze) {
        let f = (u + t * 0.043) % 1
        o.position.set(
          x + size * (f * f * 2 + 0.12 * sin(u * 22 + t)),
          y + size * (f * 6 + 0.22),
          z + sin(f * 7) * size * 0.3
        )
        o.scale.setScalar(size * (1.43 + f * 4))
        o.material.opacity = clamp(Math.min(f * 12, 4 - 4 * f), 0, 0.93)
      }
      flames.forEach((o, i) => {
        o.scale.y = 1.79 + sin(i * 7 + t * 10.4) * 0.38 + cos(i + t * 18) * 0.27
        o.material.opacity = 0.81 + 0.17 * sin(i * 9 + t * 17)
      })
      fire.forEach((o, i) => {
        o.material.opacity = 0.55 + sin(t * 14 + i) * 0.23 + sin(t * 23 + i * 0.15) * 0.14
        o.scale.y = 1.5 + sin(t * 7 + i) * 0.42
      })
      for (let { o, x, y, z } of sparks) {
        o.position.set(
          p.x + ((x + t * 1.1 - p.x + 3500) % 35) - 17.5,
          (y - t * 0.62 + 12000) % 12,
          p.z + ((z - p.z + 3400) % 34) - 17
        )
        o.rotation.z = t * 2 + x
      }
      cells.forEach((o) => (o.visible = s.cell < 0))
      light.visible = lamp.visible = s.cell >= 0
    },
  }
}
