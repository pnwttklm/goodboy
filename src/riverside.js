import * as T from 'three'
import { master } from './route/master.js'
import { shore } from './route/riverbanks.js'
import { sign } from './stage.js'
import { node } from './world.js'

// Houses are built in a local frame with their +Z facade facing the water.
// Each plot has a single painted batch plus its sign, frontage and lantern halo.
const pi = Math.PI,
  { cos, sin } = Math
function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
function paint(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
const signs = [
  ['ก๋วยเตี๋ยวเรือ', 'BOAT NOODLES', '#85271c', '#ffcf74'],
  ['บ้านริมคลอง', 'BAN RIM KHLONG', '#185553', '#ffdfa1'],
  ['ตลาดริมน้ำ', 'RIVERSIDE MARKET', '#7c261b', '#ffebad'],
  ['ศาลาท่าน้ำ', 'FERRY PIER', '#133e44', '#9be2d5'],
  ['ร้านชำป้าแดง', 'PA DAENG STORE', '#634032', '#ffd784'],
  ['ท่าเรือวัดอรุณน้อย', 'WAT ARUN NOI PIER', '#872b19', '#ffe6aa'],
  ['ร้านขายยา', 'PHARMACY', '#12454b', '#b5efd5'],
  ['ข้าวต้มปลา', 'FISH CONGEE', '#8e3020', '#ffdda4'],
]
function words(g, i, w, h) {
  const [thai, english, bg, fg] = signs[i]
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.lineWidth = 3
  g.strokeStyle = fg
  g.strokeRect(5, 5, w - 10, h - 10)
  g.fillStyle = fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 ' + h * 0.57 + 'px "Noto Sans Thai",Tahoma,sans-serif'
  g.fillText(thai, w / 2, h * 0.444, w * 0.88)
  g.font = 'bold ' + h * 0.15 + 'px sans-serif'
  g.fillText(english, w / 2, h * 0.818, w * 0.86)
}
function wall(i, low) {
  const rand = seed(890 + i * 13),
    colors = ['#653f33', '#365853', '#80613e', '#4e3331', '#a18258', '#30615b', '#453c38', '#815242']
  return paint(low ? 384 : 640, low ? 300 : 500, (g, w, h) => {
    g.scale(w / 640, h / 500)
    const rect = (x, y, l, a, c) => {
      g.fillStyle = c
      g.fillRect(x, y, l, a)
    }
    function shade(x, y, l, d, c) {
      let f = g.createLinearGradient(0, y, 0, y + d)
      f.addColorStop(0, c)
      f.addColorStop(1, '#10171a00')
      rect(x, y, l, d, f)
    }
    const hue = colors[i],
      aged = i % 3 !== 1
    rect(0, 0, 640, 500, hue)
    if (aged)
      for (let y = 1; y < 500; y += 16) {
        rect(0, y, 640, 2, '#191415b3')
        rect(0, y + 2, 640, 1, '#efc68956')
        for (let j = 0; j < 18; j++)
          rect(rand() * 640, y + rand() * 13, rand() * 125, 1, rand() > 0.5 ? '#0f131751' : '#ffb16921')
      }
    for (let j = 0; j < 100; j++)
      shade(rand() * 640, rand() * 500, 1 + rand() * 9, 10 + rand() * 120, '#1014134d')
    // Warm backlit glazing broken up with rails, transoms and curtains.
    function window(x, y, w, h, lit) {
      rect(x - 7, y - 7, w + 14, h + 15, '#24191a')
      rect(x - 4, y - 4, w + 8, h + 8, aged ? '#976345' : '#b39b72')
      const f = g.createLinearGradient(x, y, x + 24, y + h)
      f.addColorStop(0, lit ? '#d77d36' : '#3b5158')
      f.addColorStop(0.47, lit ? '#ffcf7e' : '#273335')
      f.addColorStop(1, lit ? '#b34d22' : '#141b1d')
      rect(x, y, w, h, f)
      if (lit) {
        for (let n = 0; n < 6; n++) rect(x + rand() * (w - 15), y, rand() * 12 + 3, h, '#69261445')
        rect(x + w * 0.5, y, 2, h * 0.26, '#653628')
        rect(x + w * 0.5 - 11, y + h * 0.25, 24, 7, '#fff2b8')
        for (let n = 0; n < 7; n++) {
          const hh = rand() * h * 0.28
          rect(x + rand() * (w - 17), y + h - hh, 6 + rand() * 11, hh, '#4426209a')
        }
      }
      for (let k = 0; k < 8; k++) rect(x + rand() * (w - 6), y, 1 + rand() * 3, h, '#0b161829')
      for (let k = 1; k < 4; k++) rect(x + (w * k) / 4 - 2, y, 4, h, '#292223')
      rect(x, y + h * 0.26, w, 6, '#292223')
      rect(x - 10, y + h + 5, w + 20, 6, '#c89556')
      shade(x - 10, y + h + 11, w + 20, 34, '#161315c9')
      if (rand() > 0.5) for (let k = 0; k < h; k += 10) rect(x, y + k, w, 3, '#3026248a')
    }
    for (let n = 0; n < 3; n++) window(39 + 203 * n, 48, 152, 132, (n + i) % 3 === 1 || rand() > 0.62)
    for (let x of [16, 216, 420, 624]) {
      rect(x - 8, 0, 16, 500, '#372623')
      rect(x - 6, 0, 2, 500, '#a37449')
    }
    rect(0, 210, 640, 14, '#251f20')
    shade(0, 220, 640, 105, '#121519dc')
    window(43, 303, 144, 143, i % 3 === 0)
    window(462, 303, 134, 143, i % 2 === 0)
    rect(230, 289, 181, 211, '#191c1e')
    if (i % 2 === 0) {
      for (let y = 293; y < 500; y += 8) {
        rect(232, y, 177, 7, '#47433a')
        rect(232, y, 177, 1, '#926848')
      }
      shade(231, 291, 178, 80, '#121213cb')
    } else {
      window(242, 302, 157, 195, i !== 3)
      rect(312, 291, 10, 209, '#352322')
    }
    for (let k = 0; k < 5; k++) {
      rect(24 + k * 114, 14, 81, 12, '#2a221e')
      for (let m = 0; m < 7; m++) rect(26 + k * 114 + m * 11, 14, 3, 12, hue)
    }
    g.save()
    g.translate(115, 224)
    g.scale(410 / 550, 61 / 105)
    words(g, i, 550, 105)
    g.restore()
    shade(0, 0, 640, 114, '#0e1618db')
    for (let j = 0; j < 3800; j++)
      rect(rand() * 640, rand() * 500, rand() * 2 + 1, 1, rand() < 0.5 ? '#190f194f' : '#ffb56928')
    const fog = g.createLinearGradient(0, 408, 0, 500)
    fog.addColorStop(0, '#0a181a00')
    fog.addColorStop(1, '#08181dd9')
    rect(0, 408, 640, 92, fog)
  })
}
function towerTexture(i) {
  const r = seed(502 + i)
  return paint(160, 384, (g) => {
    g.fillStyle = ['#263642', '#27323d', '#354148'][i]
    g.fillRect(0, 0, 160, 384)
    for (let y = 0; y < 384; y += 16) {
      g.fillStyle = '#1a242a'
      g.fillRect(0, y + 1, 160, 10)
      for (let j = 0; j < 10; j++) {
        g.fillStyle = r() > 0.82 ? (r() > 0.22 ? '#d39756' : '#eed28b') : r() > 0.43 ? '#3c5058' : '#283e49'
        g.fillRect(j * 16 + 1, y + 2, 13, 8)
      }
    }
    for (let x of [0, 39, 79, 119, 158]) {
      g.fillStyle = '#202a32'
      g.fillRect(x, 0, 3, 384)
    }
  })
}
export function riverside(scene) {
  const low = !!globalThis.LOW,
    rand = seed(26),
    root = node(scene),
    flat = new T.PlaneGeometry(),
    cube = new T.BoxGeometry()
  root.name = 'Khlong at dusk'
  const mat = new T.MeshBasicMaterial({ vertexColors: true }),
    fronts = [],
    boards = [],
    towers = [],
    flags = [],
    flicker = []
  const surface = (map) => new T.MeshBasicMaterial({ map })
  for (let i = 0; i < 8; i++) {
    fronts.push(surface(wall(i, low)))
    boards.push(surface(paint(384, 112, (g, w, h) => words(g, i, w, h))))
  }
  for (let i = 0; i < 3; i++) towers.push(surface(towerTexture(i)))
  const halo = paint(64, 64, (g) => {
    let f = g.createRadialGradient(32, 32, 1, 32, 32, 32)
    for (let [p, c] of [
      [0, '#ffefbafd'],
      [0.11, '#ffca74af'],
      [0.32, '#ff97375c'],
      [0.67, '#ff681527'],
      [1, '#ff541500'],
    ])
      f.addColorStop(p, c)
    g.fillStyle = f
    g.fillRect(0, 0, 64, 64)
  })
  const glare = new T.SpriteMaterial({
    map: halo,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.8,
  })
  const temp = new T.Vector3(),
    u = new T.Vector3(),
    m = new T.Matrix4(),
    n = new T.Vector3(),
    col = new T.Color(),
    e = new T.Euler()
  let p, xyz, nor, rgb, indices
  function begin(x = 0, z = 0, turn = 0) {
    p = node(root, x, 0, z)
    p.rotation.y = turn
    xyz = []
    nor = []
    rgb = []
    indices = []
  }
  function end() {
    const g = new T.BufferGeometry()
    for (let [name, array] of [
      ['position', xyz],
      ['normal', nor],
      ['color', rgb],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, 3))
    g.setIndex(indices)
    g.computeBoundingSphere()
    const o = new T.Mesh(g, mat)
    p.add(o)
  }
  // Bake dusk-facing highlights so both renderers read the same silhouettes.
  function shape(geometry, c, x, y, z, w = 1, h = 1, d = 1, rz = 0, rx = 0, ry = 0, lit = false) {
    const { position: v, normal: a } = geometry.attributes,
      k = xyz.length / 3
    const sy = sin(p.rotation.y),
      cy = cos(p.rotation.y)
    m.makeRotationFromEuler(e.set(rx, ry, rz))
    col.set(c)
    for (let i = 0; i < v.count; i++) {
      temp.set(v.getX(i) * w, v.getY(i) * h, v.getZ(i) * d).applyMatrix4(m)
      n.fromBufferAttribute(a, i).applyMatrix4(m)
      const sun = Math.max(0, (n.x * sy - n.z * cy) * 0.83 + n.y * 0.35),
        light = 0.49 + n.y * 0.24
      xyz.push(x + temp.x, y + temp.y, z + temp.z)
      nor.push(n.x, n.y, n.z)
      rgb.push(
        col.r * (lit ? 1 : light + sun * 0.86),
        col.g * (lit ? 1 : light + 0.04 + sun * 0.45),
        col.b * (lit ? 1 : light + 0.08 + sun * 0.14)
      )
    }
    for (let i of geometry.index.array) indices.push(k + i)
  }
  function box(c, ...args) {
    shape(cube, c, ...args)
  }
  function face(c, x, y, z, w, h, rz = 0, rx = 0, ry = 0, lit = false) {
    shape(flat, c, x, y, z, w, h, 1, rz, rx, ry, lit)
  }
  function glow(c, x, y, z, w, h, d) {
    shape(cube, c, x, y, z, w, h, d, 0, 0, 0, true)
  }
  function panel(material, x, y, z, w, h, ry = 0, rz = 0) {
    const o = new T.Mesh(flat, material)
    p.add(o)
    o.scale.set(w, h, 1)
    o.position.set(x, y, z)
    o.rotation.set(0, ry, rz)
    return o
  }
  function haze(x, y, z, size, twinkle = false) {
    let a = new T.Sprite(glare)
    a.position.set(x, y, z)
    a.scale.set(size, size, 1)
    p.add(a)
    if (twinkle) flicker.push([a, rand() * 6, size])
  }
  function rod(c, x1, y1, z1, x2, y2, z2, r, lit = false) {
    u.set(x2 - x1, y2 - y1, z2 - z1)
    const len = u.length(),
      az = Math.atan2(-u.x, Math.hypot(u.y, u.z)),
      ax = Math.atan2(u.z, u.y)
    shape(cube, c, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, r, len + 0.009, r, az, ax, 0, lit)
  }
  function cord(x1, y1, z1, x2, y2, z2, sag, r = 0.025, N = 7) {
    let a = [x1, y1, z1]
    for (let i = 1; i <= N; i++) {
      let f = i / N,
        b = [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f - 4 * f * (1 - f) * sag, z1 + (z2 - z1) * f]
      rod(0x191d22, ...a, ...b, r)
      a = b
    }
  }
  function foliage(x, y, z, sz) {
    box(0x995134, x, y + 0.19 * sz, z, 0.43 * sz, 0.38 * sz, 0.43 * sz)
    box(0xbd7352, x, y + 0.35 * sz, z, 0.51 * sz, 0.09 * sz, 0.51 * sz)
    for (let j = 0; j < (low ? 7 : 12); j++) {
      const a = j * 2.4,
        w = 0.5 * sz,
        h = 0.35 * sz + rand() * sz * 0.67
      face(
        [0x4f753e, 0x366353, 0x243a30, 0x698244][j % 4],
        x + 0.26 * sz * cos(a),
        y + 0.38 * sz + h * 0.23,
        z + sin(a) * 0.23 * sz,
        w * 0.45,
        h,
        (a % 2) - 1.12,
        (rand() - 0.5) * 1.4
      )
    }
  }
  function palm(x, z, h) {
    const lean = rand() > 0.5 ? 0.95 : -0.95
    rod(0x403930, x, -0.2, z, x + lean, h - 0.65, z + 0.2, 0.2)
    rod(0x384138, x + lean, h - 0.9, z + 0.2, x + lean * 0.95, h, z + 0.25, 0.24)
    const count = low ? 10 : 15
    for (let j = 0; j < count; j++) {
      let a = (j * 2 * pi) / count,
        ux = cos(a),
        uz = sin(a)
      let v = ((0.58 + rand()) * h) / 9,
        L = Math.min(1.88, ((1.5 + rand()) * h) / 9),
        tone = [0x1c3434, 0x273e39, 0x41553b, 0x53603c][j % 4]
      let ox = x + lean * 0.95,
        oz = z + 0.24
      let path = [
        [0, 0, 0.015],
        [L * 0.47, v, 0.32],
        [L, v * 0.82, 0.38],
        [L * 1.44, -0.88, 0.02],
      ]
      for (let i = 1; i < path.length; i++) {
        let id = xyz.length / 3
        for (let k of [i - 1, i]) {
          let [l, up, w] = path[k]
          for (let side of [-1, 1]) {
            col.set(tone)
            xyz.push(ox + ux * l + side * uz * w, h + up - side * w * 0.68, oz + uz * l - side * ux * w)
            nor.push(0, 1, 0)
            rgb.push(col.r, col.g, col.b)
          }
        }
        for (let q of [0, 1, 2, 2, 1, 3, 2, 1, 0, 3, 1, 2]) indices.push(id + q)
      }
    }
  }
  const flaggeo = new T.PlaneGeometry(1.58, 1, 7, 1),
    flagskin = surface(
      paint(60, 40, (g) => {
        for (let [col, offset, h] of [
          ['#bf382d', 0, 40],
          ['#e7d0b1', 7, 26],
          ['#233956', 13, 14],
        ]) {
          g.fillStyle = col
          g.fillRect(0, offset, 60, h)
        }
      })
    )
  flaggeo.translate(0.79, 0, 0)
  flagskin.side = T.DoubleSide
  function thaiFlag(x, y, z) {
    rod(0x483c33, x, y - 2.3, z, x, y + 0.6, z, 0.045)
    let o = new T.Mesh(flaggeo, flagskin)
    p.add(o)
    o.position.set(x, y, z)
    flags.push([o, rand() * 6])
  }
  const ends = [0x674237, 0x386257, 0x836849, 0x754133, 0x97815c, 0x38675f, 0x4d4642, 0x91533b]
  const wood = 0x332823,
    red = 0x913827
  for (let side of [-1, 1]) {
    for (let j = 0; j < 34; j++) {
      const x = -132 + j * 8
      const z = shore(x, side)
      const angle = side < 0 ? 0 : pi
      begin(x, z + 6.65 * side, angle)
      box(0x48403b, 0, -0.43, 0, 8.1, 2.39, 14.18)
      box(0x9c7854, 0, 0.7, 6.81, 8.14, 0.24, 0.77)
      glow(0xfbc575, 0, 0.97, 6.52, 0.195, 0.21, 0.18)
      end()
      if ((side < 0 && x > -52 && x < 25) || Math.abs(x) > 87 || (side > 0 && Math.abs(x) < 11)) continue
      const id = (j * 3 + (side === 1 ? 2 : 5)) % 8
      const g = 2.65 + rand() * 0.62
      begin(x, z - 0.36 * side, angle)
      const H = 5.54 + rand() * 0.94,
        base = 0.62 + rand() * 0.29,
        w = 7.76 - rand() * 0.55
      box(ends[id], 0, base + H * 0.5, -3.89, w, H, 7.75)
      panel(fronts[id], 0, base + H * 0.5, 0.012, w, H)
      // Mixed corrugated eaves, steep older roofs and replacement awnings.
      const roof = [0x474843, 0x8b4632, 0x2a554f, 0x5b4036][j % 4],
        slope = id % 2 === 0 ? 0.42 : 0.2
      for (let edge of [-1, 1]) {
        const rheight = base + H + 0.44
        box(roof, edge * w * 0.257, rheight, -3.8, w * 0.57, 0.18, 8.83, -edge * slope)
        box(0xb77c4b, edge * w * 0.257, rheight, 0.644, w * 0.57, 0.144, 0.11, -edge * slope)
        if (edge === 1)
          for (let i = 0; i < 3; i++) {
            const width = w * (0.78 - 0.29 * i)
            box(ends[id], 0, H + base + 0.067 + i * 0.23, -0.18, width, 0.25, 0.34)
          }
        box(0x282626, edge * (w * 0.5 - 0.18), base + H * 0.5, 0.045, 0.15, H, 0.16)
      }
      box(wood, 0, base - 0.12, 1, w, 0.27, 3.18)
      box(0x855d42, 0, base - 0.02, 2.58, w, 0.12, 0.14)
      box(wood, 0, base - 0.32, 2.31, w, 0.21, 0.28)
      for (let edge of [-1, 1]) {
        let x = edge * (w * 0.5 - 0.47)
        box(0x47352d, x, -0.23, 2.24, 0.245, 2.92, 0.254)
        box(0x715747, x, 0.33, 2.24, 0.258, 0.29, 0.267)
        rod(wood, x * 0.6, -0.44, 2.24, x, base - 0.2, 2.24, 0.104)
        if (id % 3 === 1) {
          box(0x583b2d, x, base + 1.26, 1.83, 0.13, 2.52, 0.136)
          box(0x865c37, x * 0.79, base + 0.52, 2.22, 1.6, 0.09, 0.12)
        }
      }
      // Some canalside steps already disappear into the water.
      if (id % 2 === 0)
        for (let i = 0; i < 4; i++)
          box(i % 2 ? 0x62483a : 0x735645, -1.8, base - 0.18 - 0.218 * i, 2.5 + 0.192 * i, 1.98, 0.2, 0.41)
      if (id % 3 !== 0) {
        let y = base + 0.567 * H
        box(wood, 0, y, 0.52, w * 0.83, 0.14, 1.32)
        box(0x8f6645, 0, y + 0.81, 1.14, w * 0.82, 0.09, 0.12)
        box(0x49382d, 0, y + 0.33, 1.14, w * 0.82, 0.086, 0.085)
        for (let i = -5; i <= 5; i++) face(0x735343, i * w * 0.078, y + 0.433, 1.15, 0.075, 0.78)
        if (id % 2 === 1) {
          cord(-2.7, y + 1.72, 1.25, 2.67, y + 1.64, 1.25, 0.36, 0.017, 5)
          for (let k = 0; k < 5; k++) {
            let x = k * 0.68 - 0.97,
              shirt = [0xbe815b, 0x396574, 0xcd5c3b, 0xadb5a1, 0x6b8589][k],
              yy = y + 0.91 + x * x * 0.046
            face(shirt, x, yy, 1.31, 0.45, 0.86, k * 0.025 - 0.041)
            if (k % 2 === 0) face(shirt, x, yy + 0.25, 1.32, 0.65, 0.22, k * 0.025 - 0.041)
          }
        }
      }
      const awn = [0xba5036, 0xd2b475, 0x418277, 0x854836][id % 4]
      box(awn, 0, base + 2.54, 0.9, w - 0.1, 0.09, 2.27, 0, 0.208)
      box(awn, 0, base + 2.22, 2.02, w - 0.1, 0.21, 0.074)
      if (id % 3 === 0)
        for (let i = -4; i <= 4; i++) face(0xcfaf77, i * w * 0.11, base + 2.21, 2.061, 0.36, 0.2)
      if (j % 3 === 1 || id === 2) thaiFlag(2.48, H * 0.47 + base + 1.57, 1.91)
      if (j % 2 === 0 || id === 1) {
        const x = -2.81,
          y = base + 4.74
        box(0x353133, x, y, 0.96, 0.18, 2.84, 1.017)
        for (let edge of [-1, 1])
          panel(boards[id], x + 0.101 * edge, y, 0.96, 2.77, 0.88, pi * 0.5 * edge, pi * 0.5)
        for (let o of [-1, 1]) box(wood, x, y + 1.19 * o, 0.35, 0.092, 0.092, 0.936)
      }
      const roofLamp = 2.95
      box(0x3e3029, 0, 1.64, g, 0.099, 3.71, 0.113)
      rod(wood, 0, 3.32, g, 0, 3.64, g + 0.34, 0.051)
      box(0x332421, 0, 3.24, g + 0.02, 0.44, 0.064, 0.46)
      glow(0xffb356, 0, roofLamp, g + 0.06, 0.33, 0.465, 0.328)
      glow(0xffefb0, 0, roofLamp, g + 0.235, 0.21, 0.364, 0.016)
      box(0x54291d, 0, 2.69, g + 0.05, 0.39, 0.073, 0.371)
      haze(0, roofLamp, g + 0.22, 2.74, true)
      if (id === 2 || id === 4) {
        for (let k = -2; k <= 2; k++) {
          let x = k * 1.22
          glow(0xff8131, x, base + 1.93, 2.13, 0.235, 0.29, 0.25)
          box(0x551e1b, x, base + 2.115, 2.12, 0.25, 0.095, 0.25)
          if (!low) haze(x, base + 1.91, 2.25, 0.84)
        }
      }
      if (j % 2 === 0) {
        box(0x363639, 3.36, 3.76, g, 0.152, 8.87, 0.175)
        for (let k = 0; k < 2; k++) box(0x393132, 3.36, 7.56 + 0.51 * k, g, 0.134, 0.108, 1.05)
        if (j < 14) {
          for (let k = 0; k < (low ? 2 : 3); k++)
            cord(
              3.36,
              8.02 - k * 0.48,
              g + 0.22,
              3.36 - 16 * side,
              8.02 - k * 0.48,
              g + 0.22,
              0.68 + k * 0.24,
              0.029
            )
        }
      }
      foliage(2.15, base, 1.72, 0.91 + rand() * 0.55)
      if (j % 4 === 0 || id === 6) palm(-3.69, 0.4, 7.3 + rand() * 4.3)
      if (j % 4 === 2) {
        box(0x34434b, 1.82, base + H + 1.42, -2.33, 1.58, 2.01, 1.5)
        box(0x695d50, 1.82, base + H + 2.49, -2.33, 1.74, 0.11, 1.64)
        box(0x3d342f, 2.86, base + H + 1.86, -2.64, 0.07, 5.2, 0.071)
        for (let k = 0; k < 3; k++)
          box(0x403830, 2.86, base + H + 4 - k * 0.25, -2.64, 1.33 - k * 0.21, 0.056, 0.061)
      }
      end()
    }
  }
  // The illuminated tow lane runs between floating piers. The central arch
  // reads as the last obstruction before the hospital lights.
  begin()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (15.22 + 7.62 * i)
      box(0x594332, x, 0.34, -18, 7.7, 1.5, 4.45)
      box(0xb1844b, x, 1.17, -18, 7.76, 0.23, 4.63)
      for (const k of [-1, 1]) {
        box(0x49342d, x, 1.83, -18 + 2.1 * k, 0.15, 1.39, 0.18)
        box(0x7e5742, x, 2.32, -18 + 2.1 * k, 7.72, 0.105, 0.115)
        glow(0xffc575, x, 2.57, -18 + 2.1 * k, 0.22, 0.33, 0.23)
        haze(x, 2.57, -18 + 2.1 * k, 2.3)
      }
    }
    for (let i = 0; i < 14; i++) {
      const z = 19 - i * 5.59,
        x = side * (10.66 + 0.12 * cos(z))
      box(0x27262a, x, 0.15, z, 0.41, 0.67, 0.42)
      box(0xd46929, x, 0.51, z, 0.28, 0.21, 0.29)
      glow(0xffda7c, x, 0.63, z, 0.15, 0.134, 0.146)
      if (i % 3 === 0) haze(x, 0.72, z, 1.6)
    }
  }
  end()
  const hospital = master(scene, 'bank')
  hospital.position.set(15.22, 0.68, -63.45)
  master(scene, 'craft')
  // Light a real disembarkation point against the long glass face.
  begin(0, -62.6)
  for (let i = -14; i <= 14; i++) {
    const x = i * 2.09
    box(0x516666, x, 2.08, -0.841, 0.139, 4.96, 0.21)
    for (let j = 0; j < 3; j++) {
      const y = 3.22 + j * 3.98
      box(0x1e3d41, x, y, -1.08, 2.07, 2.44, 0.29)
      box(0x21444a, x, y, -0.794, 0.086, 3.31, 0.48)
      box(0x849897, x, y - 1.31, -0.721, 2.105, 0.086, 0.72)
      if ((i + 17 * j) % 7 === 1 || (i + 4 * j) % 4 === 0)
        glow((i + j) % 2 ? 0xffd6a3 : 0xbff0ef, x + 0.24, y + 0.43, -0.912, 1.24, 0.399, 0.087)
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = side * (8.81 + j * 2.62)
      box(0x56382a, x, 0.03, 1.64, 0.39, 2.66, 0.41)
      box(0x805335, x, 1.01, 1.64, 0.411, 0.216, 0.438)
      glow(0xffb365, x, 1.33, 1.64, 0.267, 0.21, 0.28)
      haze(x, 1.46, 1.74, 2.39, true)
      if (j < 5) cord(x, 1.25, 1.62, x + side * 2.62, 1.25, 1.62, 0.376, 0.053)
    }
    const x = 6.44 * side
    box(0x264345, x, 3.34, 1.93, 0.113, 3.1, 0.125)
    box(0x345c62, x, 4.63, 1.93, 2.44, 2.42, 0.143)
    glow(0xffebe0, x, 4.63, 2.04, 1.66, 0.48, 0.068)
    glow(0xffebe0, x, 4.63, 2.04, 0.48, 1.66, 0.068)
    haze(x, 4.63, 2.1, 3.87)
    box(0x513928, x, 2.48, 2, 0.15, 1.16, 0.21)
  }
  box(0x20404e, 0, 6.03, 1.04, 16.22, 0.217, 3.33)
  glow(0xffd196, 0, 5.91, 2.66, 16.04, 0.063, 0.117)
  for (let i = -7; i <= 7; i++) box(0xab7657, i, 0.88, 2.46, 0.181, 2.17, 0.119)
  box(0x644435, 0, 0.78, 0, 17.64, 2.21, 4.89)
  for (const i of [-1, 1]) {
    box(0x294c4e, i * 3.19, 3.57, 1.82, 0.25, 4.53, 0.25)
    glow(0xffebba, i * 3.17, 5.71, 2.19, 0.56, 0.54, 0.32)
    haze(i * 3.17, 5.6, 2.34, 3.91)
  }
  box(0x176763, 0, 4.89, 1.81, 10, 2.01, 0.21)
  end()
  sign(scene, 'โรงพยาบาลศิริราช|SIRIRAJ', '#13635e', '#fff9dd', 0, 4.91, -60.66, 9.94, 1.92)
  // A shallow, gilded pedestrian arch. The navigation channel is clear below.
  begin(0, -18)
  const rail = (x) => 6.37 + 0.55 * (1 - (x / 13) ** 2)
  for (let side of [-1, 1]) {
    box(0x635039, side * 12.07, 2.64, 0, 1.43, 7.52, 3.76)
    box(0x966445, side * 12.07, 5.66, 0, 1.74, 0.38, 4.02)
    for (let i = 0; i < 3; i++) box(0xe6a449, side * 12.07, 6.19 + i * 0.26, 0, 1.84 + i * 0.26, 0.27, 4.14)
  }
  for (let i = -6; i < 6; i++) {
    let x = i * 2,
      y = rail(x),
      z = rail(x + 2),
      mid = x + 1,
      ht = (y + z) / 2
    box(0x473632, mid, ht, 0, 2.03, 0.38, 3.42, Math.atan2(z - y, 2))
    for (let side of [-1, 1]) {
      const rim = 1.74 * side
      rod(0xb88444, x, y, rim, x + 2, z, rim, 0.13)
      rod(red, x, y + 0.2, rim, x, y + 1.35, rim, 0.127)
      rod(0x963b2d, x, y + 1.11, rim, x + 2, z + 1.11, rim, 0.152)
      rod(0xd38633, x, y + 0.27, rim, x + 2, z + 0.27, rim, 0.071)
      for (let m = 0; m < 4; m++) {
        const a = x + 0.445 + m * 0.36,
          b = rail(a)
        rod(0x713826, a, b + 0.28, rim, a, b + 1.08, rim, 0.06)
      }
      if (i % 2 === 0) {
        glow(0xffbf65, x, y + 1.45, rim, 0.248, 0.41, 0.25)
        box(wood, x, y + 1.71, rim, 0.43, 0.095, 0.39)
        haze(x, y + 1.49, rim + 0.19 * side, 1.47)
      }
    }
  }
  for (let side of [-1, 1]) {
    panel(boards[5], 0, 6.97, side * 1.84, 3.08, 0.68, side < 0 ? pi : 0)
    box(0x822e1a, 0, 6.97, side * 1.77, 3.21, 0.76, 0.11)
  }
  end()

  // A stalled Skytrain above the flooded southern entrance.
  begin(0, 36, pi)
  for (let i of [-1, 1]) {
    box(0x666463, i * 9.45, 2.14, 0, 1.16, 6, 2.6)
    box(0x45413e, i * 9.45, 0.76, 0, 1.31, 2.28, 2.72)
    box(0x827968, i * 9.45, 4.69, 0, 4.65, 0.62, 3.14)
    for (let j of [-1, 1]) rod(0x655e58, i * 9.45, 3.38, 1.03, i * 9.45 + j * 1.74, 4.66, 1.03, 0.38)
    glow(0xffb352, i * 9.45, 2.8, 1.35, 0.32, 0.21, 0.1)
    haze(i * 9.45, 2.8, 1.48, 2.8)
  }
  box(0x666468, 0, 5.48, 0, 52, 1.05, 3.9)
  box(0x3a3737, 0, 5.39, 1.99, 52, 0.25, 0.15)
  box(0xada596, 0, 6.02, 1.98, 52, 0.14, 0.21)
  for (let k = 0; k < 3; k++) {
    const x = -11 + k * 10.7
    box(0x334459, x, 7.58, 0, 10.55, 2.94, 2.58)
    box(0xb9b5aa, x, 8.68, 0, 10.53, 0.57, 2.62)
    box(0x962b24, x, 8.55, 1.34, 10.53, 0.17, 0.06)
    box(0x355f84, x, 6.69, 1.34, 10.53, 0.72, 0.11)
    for (let j = -3; j <= 3; j++) {
      const lit = (k === 2 && j === 1) || (k === 0 && j === -2)
      box(lit ? 0xe2ad6d : 0x142932, x + j * 1.43, 7.75, 1.32, 1.18, 1.05, 0.11)
      if (lit) haze(x + j * 1.43, 7.75, 1.46, 2.05)
    }
  }
  glow(0xee412c, 15, 6.65, 1.4, 0.34, 0.15, 0.09)
  end()
  // The distant skyline stays below the sunset corridor to the left of the chedi.
  for (let side of [-1, 1]) {
    begin(0, side < 0 ? -101 : 89, side === 1 ? pi : 0)
    box(0x323c40, 0, 1.42, 0, 148, 7, 8)
    for (let k = -6; k <= 6; k++) {
      const x = k * 8.8 + 2 * rand(),
        z = rand() * 12,
        h = Math.abs(k) <= 2 ? 5 + rand() * 4 : 11 + rand() * 22,
        w = 6 + rand() * 5
      box(0x26353a, x, h * 0.5, z, w, h, w * 0.86)
      panel(towers[(k + 6) % 3], x, h * 0.5, z + w * 0.43 + 0.033, w, h)
      box(0x243039, x, h + 0.57, z, w * 0.67, 1.14, w * 0.55)
      if (h > 20) {
        box(0x263035, x + 0.8, h + 1.65, z, 0.31, 5.88, 0.33)
        glow(0xff4b22, x + 0.8, h + 4.56, z, 0.22, 0.46, 0.27)
      }
    }
    end()
  }
  for (let side of [-1, 1])
    for (let k = 0; k < 8; k++) {
      let w = 10 + rand() * 6,
        h = 12 + rand() * 17
      begin(side * (113 + rand() * 13), 30 - k * 15, (-side * pi) / 2)
      box(0x2e393f, 0, h / 2, 0, w, h, w * 0.86)
      panel(towers[k % 3], 0, h / 2, w * 0.43 + 0.02, w, h)
      box(0x384442, 0, h + 0.22, 0, w + 1, 0.44, w * 0.93)
      box(0x272d33, 1, h + 1.04, 0, w * 0.66, 2.14, w * 0.48)
      end()
    }
  begin(53, -80)
  const gold = 0xffcb60,
    brass = 0xd48232
  box(0xa0845a, 0, 1.12, -2, 50, 3.38, 9)
  for (let j = -5; j <= 5; j++) {
    box(0xe2b977, j * 4, 1.83, 2.84, 0.72, 4.22, 1.25)
    glow(0xffda7c, j * 4, 3.8, 3.06, 0.45, 0.62, 0.45)
    haze(j * 4, 3.9, 3.32, 2.14)
  }
  function pagoda(x, z, y, k) {
    const levels = [
      [0, 3.67],
      [0.56, 3.67],
      [0.96, 3.08],
      [1.18, 3.45],
      [1.59, 2.79],
      [2.06, 3],
      [2.41, 2.81],
      [3.28, 2.56],
      [4.05, 2.84],
      [4.29, 2.44],
      [5.24, 2.36],
      [6.38, 1.88],
      [7.48, 1.12],
      [7.89, 1.41],
      [8.06, 1.17],
      [8.61, 0.87],
    ]
    for (let i = 0; i < 10; i++) {
      levels.push([8.68 + i * 0.39, 1.01 - i * 0.076], [8.86 + i * 0.39, 0.93 - i * 0.076])
    }
    levels.push([12.92, 0.21], [15.88, 0.025])
    for (let i = 1; i < levels.length; i++) {
      let [a, r] = levels[i - 1],
        [b, s] = levels[i]
      let g = new T.CylinderGeometry(s * k, r * k, (b - a) * k, low ? 10 : 16, 1, true)
      shape(g, i % 2 ? gold : brass, x, y + (a + b) * 0.5 * k, z, 1, 1, 1, 0, 0, 0, i % 2 === 1 && i > 9)
      g.dispose()
    }
    haze(x, y + 15.1 * k, z, 2.7 * k)
  }
  pagoda(3.9, -0.96, 2.84, 1.37)
  for (let edge of [-1, 1]) pagoda(19 * edge, 1, 2.75, 0.87)
  // Layered gable with gold bargeboards, upward hooks and chofa.
  function sala(x, z, scale) {
    const b = (c, u, y, v, w, h, d, rz = 0) =>
      box(c, x + u * scale, 2.7 + y * scale, z + v * scale, w * scale, h * scale, d * scale, rz)
    b(0x68261d, 0, 2.1, 0, 7.37, 4.2, 4.2)
    for (let side of [-1, 1])
      for (let j = 0; j < 2; j++) {
        b(0xe1b16d, side * (1.36 + j * 2), 2.09, 2.22, 0.4, 4.18, 0.49)
        b(0xf9be54, side * (1.36 + j * 2), 3.88, 2.22, 0.7, 0.5, 0.73)
      }
    for (let j = -1; j <= 1; j++)
      glow(
        0xff9d3e,
        x + j * 2.25 * scale,
        2.7 + scale * 1.64,
        z + 2.13 * scale,
        1.21 * scale,
        2.62 * scale,
        0.13
      )
    for (let tier = 0; tier < 3; tier++) {
      let span = 5.34 - 0.84 * tier,
        a = 0.56 + 0.067 * tier,
        y = 4.15 + tier * 1.35,
        h = span * Math.tan(a),
        length = span / cos(a),
        d = 6.75 - 0.75 * tier
      for (let side of [-1, 1]) {
        b(
          tier === 1 ? 0x2e5d43 : 0xa2351e,
          side * span * 0.5,
          y + h * 0.5,
          0,
          length + 0.17,
          0.43,
          d,
          -side * a
        )
        b(0xffb94b, side * span * 0.5, y + h * 0.5, d / 2, length + 0.38, 0.26, 0.16, -side * a)
        b(gold, side * (span + 0.31), y + 0.21, d / 2, 0.14, 1.35, 0.13, -side * 0.51)
        b(gold, side * (span + 0.64), y + 1, d / 2, 0.075, 0.68, 0.091, -side * 0.28)
        for (let l = 0; l < 9; l++)
          b(
            brass,
            (side * span * (l + 0.5)) / 9,
            y + h * (1 - (l + 0.5) / 9) + 0.24,
            d / 2,
            0.088,
            0.52,
            0.12,
            -side * (0.4 + a)
          )
      }
      b(brass, 0, y + h + 0.58, d / 2, 0.22, 1.4, 0.19)
      b(gold, 0.1, y + h + 1.48, d / 2, 0.1, 0.73, 0.12, -0.41)
      b(0x923418, 0, y + 0.33, 0, span * 1.6, 0.82, d - 0.22)
      b(0xbb672b, 0, y + 1.19, 0, span * 0.92, 1.06, d - 0.22)
      b(0x91301f, 0, y + 2.07, 0, span * 0.45, 1.13, d - 0.22)
    }
  }
  sala(-4.07, 3.16, 0.94)
  sala(11.25, 2.6, 0.81)
  end()
  return {
    update(t) {
      for (const [o, f] of flags) {
        o.rotation.y = -0.76 + 0.13 * sin(t * 1.9 + f)
        o.rotation.z = 0.041 * cos(f + t * 2) - 0.156
      }
      const a = flaggeo.attributes.position
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i)
        a.setZ(i, x * (sin(5 * x - t * 4.6) * 0.095 + 0.053 * sin(t * 2 + x * 2)))
      }
      a.needsUpdate = true
      for (let [o, phase, size] of flicker) {
        const s = size * (1 + 0.048 * sin(phase + t * 4.2) + 0.02 * cos(phase + 7 * t))
        o.scale.set(s, s, 1)
      }
    },
  }
}
