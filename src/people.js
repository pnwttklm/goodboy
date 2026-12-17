// Shapes are lofted cross sections in metres. Each moving piece is a single draw.
import * as T from 'three'
import { mochiRig } from './rig.js'
const pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos
const mix = (a, b, t) => a + (b - a) * t,
  unit = (t) => Math.min(1, Math.max(t, 0))
// A shared cue clock keeps the actors' facial movement in time with the
// subtitles. Pausing a shot also pauses the mouth and breath animation.
let speaker = '',
  syllables = '',
  speakingFor = 0
export function speechCue(line = '') {
  const [who, words = ''] = line.split('|')
  speaker = who
  syllables = words
  speakingFor = 0
}
export function speechTick(dt) {
  speakingFor += dt
}
export function mouthOpen(name) {
  if (speaker !== name || !syllables) return 0
  const u = speakingFor * Math.max(12, syllables.length / 2.92),
    i = Math.floor(u)
  const c = syllables[i]
  if (!c || /[ .…?!,]/.test(c)) return 0
  const strength = /[aeiou]/i.test(c) ? 0.94 : 0.56
  return strength * (0.57 + 0.43 * sin(u * 2.28)) * (0.68 + 0.32 * cos(u * 1.86))
}
function blink(t, offset = 0) {
  const clock = t + 0.27 * sin(0.83 * t + offset) + offset
  const when = Math.min(Math.abs((clock % 4.25) - 2.61), Math.abs((clock % 10.66) - 4.91))
  const f = unit(1 - when / 0.109)
  return f * f * (3 - 2 * f)
}
const V = (...v) => new T.Vector3(...v)
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
function link(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}
const colors = new Map()
function tint(c) {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
function shape(parent, low = false) {
  let pos = [],
    col = [],
    index = []
  const add = (x, y, z, c, l = 1) => {
    pos.push(x, y, z)
    const t = tint(c)
    col.push(t.r * l, t.g * l, t.b * l)
  }
  function chain(base, count, n, reverse) {
    for (let k = 0; k < count - 1; k++)
      for (let j = 0; j < n; j++) {
        const a = base + k * n + j,
          b = base + k * n + ((j + 1) % n)
        if (reverse) index.push(a, b, a + n, b, b + n, a + n)
        else index.push(a, a + n, b, b, a + n, b + n)
      }
    const end = base + (count - 1) * n
    for (let j = 1; j < n - 1; j++) {
      if (reverse) index.push(base, base + j + 1, base + j, end, end + j, end + j + 1)
      else index.push(base, base + j, base + j + 1, end, end + j + 1, end + j)
    }
  }
  // Each section = [depth, horizontal centre, vertical centre, half width, half height, optional colour].
  function loft(c, list, z = true, n = low ? 8 : 14, exponent = 1, detail = null) {
    let start = pos.length / 3
    for (let k = 0; k < list.length; k++) {
      let [d, u, v, w, h, hue] = list[k]
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n,
          xx = cos(a),
          yy = sin(a)
        const x = u + w * Math.sign(xx) * Math.abs(xx) ** exponent,
          y = v + h * Math.sign(yy) * Math.abs(yy) ** exponent
        let l = detail ? detail(k, xx, yy) : 1
        if (z) add(x, y, d, hue ?? c, l)
        else add(x, d, y, hue ?? c, l)
      }
    }
    chain(start, list.length, n, z)
  }
  function vertical(c, list, n, e, fn) {
    loft(c, list, false, n, e, fn)
  }
  function ball(c, x, y, z, w, h = w, d = w, n = low ? 6 : 10) {
    let m = Math.max(3, n >> 1)
    vertical(
      c,
      Array.from({ length: m + 1 }, (_, j) => {
        let a = (j / m - 0.5) * 3.1
        return [y + h * sin(a), x, z, w * cos(a), d * cos(a)]
      }),
      n
    )
  }
  function tube(c, pts, r, n = low ? 4 : 7) {
    let start = pos.length / 3,
      points = pts.map((q) => V(...q)),
      norm = null
    for (let k = 0; k < points.length; k++) {
      let axis = points[Math.min(points.length - 1, k + 1)]
        .clone()
        .sub(points[Math.max(k - 1, 0)])
        .normalize()
      if (!norm) norm = Math.abs(axis.x) > 0.85 ? V(0, 0, 1) : V(1, 0, 0)
      norm.addScaledVector(axis, -axis.dot(norm)).normalize()
      let side = V().crossVectors(axis, norm)
      for (let i = 0; i < n; i++) {
        let a = (tau * (i + 0.5)) / n,
          size = Array.isArray(r) ? r[k] : r
        let point = points[k]
          .clone()
          .addScaledVector(norm, cos(a) * size)
          .addScaledVector(side, sin(a) * size)
        add(point.x, point.y, point.z, c)
      }
    }
    chain(start, points.length, n, true)
  }
  function block(c, x, y, z, w, h, d) {
    let start = pos.length / 3
    for (let i = 0; i < 8; i++)
      add(x + (i & 1 ? 0.5 : -0.5) * w, y + (i & 2 ? 0.5 : -0.5) * h, z + (i & 4 ? 0.5 : -0.5) * d, c)
    index.push(
      ...[
        0, 3, 1, 0, 2, 3, 4, 5, 7, 4, 7, 6, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7,
        3,
      ].map((i) => start + i)
    )
  }
  function finish() {
    let geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, paint)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { loft, vertical, ball, tube, block, finish }
}
const black = 0x201d19,
  metal = 0xb0aea0,
  rubber = 0x262827,
  white = 0xfff2be
// Grounded gait with a stationary stance phase. Positive offset gives a forward bend at the joint.
function stride(t, duty, reach, lift) {
  t -= Math.floor(t)
  if (t < duty) return [(1 - (2 * t) / duty) * reach, 0]
  const a = (t - duty) / (1 - duty)
  return [-cos(pi * a) * reach, sin(pi * a) * lift]
}
function bend(top, lower, y, z, a, b, sign) {
  const d = Math.min(a + b - 0.0001, Math.hypot(y, z))
  const joint = Math.acos(Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))
  const inner = Math.acos(Math.min(1, (b * b + d * d - a * a) / (2 * b * d)))
  top.rotation.x = -Math.atan2(z, y) - sign * joint
  lower.rotation.x = sign * (joint + inner)
  return -(top.rotation.x + lower.rotation.x)
}
function badge(tag, pouch) {
  const amulet = link(tag),
    brass = shape(amulet)
  brass.ball(0xb5762d, 0, -0.013, 0, 0.019, 0.02, 0.011)
  brass.vertical(
    0xffdb7c,
    [
      [-0.149, 0, 0, 0.019, 0.009],
      [-0.128, 0, 0, 0.052, 0.013],
      [-0.077, 0, 0, 0.046, 0.014],
      [-0.024, 0, 0, 0.016, 0.01],
      [-0.01, 0, 0, 0.004, 0.005],
    ],
    12,
    0.56
  )
  brass.vertical(
    0x842719,
    [
      [-0.135, 0, 0.009, 0.018, 0.01],
      [-0.12, 0, 0.009, 0.041, 0.01],
      [-0.076, 0, 0.009, 0.035, 0.011],
      [-0.036, 0, 0.008, 0.011, 0.013],
    ],
    10,
    0.61
  )
  brass.vertical(
    0xffde6d,
    [
      [-0.119, 0, 0.024, 0.008, 0.002],
      [-0.098, 0, 0.024, 0.022, 0.005],
      [-0.058, 0, 0.024, 0.003, 0.004],
    ],
    9
  )
  brass.ball(0xfff4a3, 0, -0.098, 0.029, 0.009, 0.011, 0.006)
  brass.finish()
  amulet.scale.setScalar(0.83)
  const sample = link(pouch),
    b = shape(sample)
  b.block(0x313a35, 0.008, 0.014, 0, 0.048, 0.122, 0.161)
  b.block(0xf09b22, 0.035, 0.04, 0, 0.021, 0.054, 0.147)
  b.block(0x3bbccb, 0.036, -0.015, 0, 0.018, 0.044, 0.11)
  b.block(0xf5eee0, 0.046, -0.015, 0, 0.004, 0.034, 0.012)
  b.block(0xf5eee0, 0.046, -0.015, 0, 0.004, 0.013, 0.034)
  b.finish()
  return { amulet, sample }
}
export const dog = (parent) => mochiRig(parent, badge)
export function guardianDog(parent) {
  const low = !!globalThis.LOW,
    root = link(parent),
    spine = link(root),
    neck = link(spine, 0, 0.47, 0.255)
  const head = link(neck, 0, 0.197, 0.14),
    tail = link(spine, 0, 0.524, -0.35),
    tip = link(tail, 0.082, 0.18, -0.199)
  const mouth = link(head, 0, -0.073, 0.238)
  tail.rotation.order = 'YXZ'
  const harness = link(spine, 0, 0.772, 0.09)
  const coat = 0xc28342,
    chest = 0xe3ab67,
    dark = 0x815230,
    brown = 0x4d3322,
    muzzle = 0x342a21,
    cream = 0xf1cd91,
    amber = 0xf8ab08,
    strap = 0x211f19
  let b = shape(spine, low)
  b.loft(
    coat,
    [
      [-0.41, 0, 0.462, 0.046, 0.076],
      [-0.36, 0, 0.455, 0.119, 0.119],
      [-0.28, 0, 0.448, 0.146, 0.148],
      [-0.15, 0, 0.445, 0.134, 0.13],
      [-0.078, 0, 0.446, 0.127, 0.124],
      [0.015, 0, 0.424, 0.139, 0.161],
      [0.15, 0, 0.426, 0.153, 0.196],
      [0.24, 0, 0.435, 0.149, 0.205],
      [0.313, 0, 0.441, 0.121, 0.177, chest],
      [0.357, 0, 0.48, 0.064, 0.106, cream],
    ],
    true,
    low ? 10 : 18,
    1,
    (_, x, y) => 0.95 - 0.17 * y - 0.28 * Math.max(0, y) ** 8
  )
  // Rotate the entire throat at the shoulder so the nose can reach the street.
  const throat = shape(neck, low)
  throat.vertical(
    chest,
    [
      [-0.046, 0, 0, 0.128, 0.092],
      [0.064, 0, 0.004, 0.144, 0.145],
      [0.125, 0, 0.027, 0.127, 0.129],
      [0.195, 0, 0.083, 0.114, 0.137],
      [0.259, 0, 0.122, 0.103, 0.1],
      [0.277, 0, 0.13, 0.081, 0.089],
    ],
    low ? 8 : 15,
    1,
    (i, x, y) => 0.82 + 0.24 * y
  )
  throat.vertical(
    0x82321b,
    [
      [0.056, 0, 0.002, 0.151, 0.149],
      [0.094, 0, 0.012, 0.149, 0.152],
    ],
    16
  )
  throat.vertical(
    0xf6ac32,
    [
      [0.086, 0, 0.012, 0.151, 0.153],
      [0.093, 0, 0.012, 0.15, 0.154],
    ],
    16
  )
  throat.finish()
  // The amulet swings from the collar. Its little flame is also stitched
  // into the Keepers' breastplates on the field.
  const amulet = link(neck, 0.008, 0.084, 0.166),
    brass = shape(amulet)
  brass.ball(0x9c5320, 0, -0.009, 0, 0.017, 0.021, 0.009)
  brass.ball(0xffda7e, 0, -0.009, 0.002, 0.011, 0.015, 0.011)
  brass.vertical(
    0xfdd276,
    [
      [-0.141, 0, 0, 0.024, 0.006],
      [-0.126, 0, 0, 0.051, 0.01],
      [-0.073, 0, 0, 0.045, 0.011],
      [-0.026, 0, 0, 0.014, 0.009],
      [-0.017, 0, 0, 0.004, 0.005],
    ],
    10,
    0.65
  )
  brass.vertical(
    0x972e1a,
    [
      [-0.131, 0, 0.007, 0.019, 0.007],
      [-0.121, 0, 0.007, 0.041, 0.009],
      [-0.079, 0, 0.008, 0.035, 0.01],
      [-0.036, 0, 0.006, 0.009, 0.005],
    ],
    10,
    0.6
  )
  brass.vertical(
    0xffd45b,
    [
      [-0.117, 0, 0.017, 0.008, 0.002],
      [-0.096, 0, 0.017, 0.022, 0.005],
      [-0.059, 0, 0.016, 0.004, 0.003],
    ],
    9
  )
  brass.ball(0xfff0b9, 0, -0.095, 0.02, 0.009, 0.011, 0.005)
  brass.finish()
  // Webbing wraps around the rib cage. The top panel is tapered at the waist.
  b.loft(
    strap,
    [
      [-0.108, 0, 0.447, 0.137, 0.136],
      [-0.052, 0, 0.443, 0.143, 0.145],
    ],
    true,
    14
  )
  b.loft(
    amber,
    [
      [-0.089, 0, 0.447, 0.14, 0.14],
      [-0.072, 0, 0.443, 0.144, 0.146],
    ],
    true,
    14
  )
  b.loft(
    amber,
    [
      [-0.13, 0, 0.52, 0.133, 0.082],
      [-0.06, 0, 0.505, 0.161, 0.1],
      [0.103, 0, 0.501, 0.171, 0.14],
      [0.207, 0, 0.534, 0.163, 0.119],
      [0.244, 0, 0.549, 0.13, 0.113],
    ],
    true,
    low ? 10 : 16,
    0.76
  )
  b.loft(
    strap,
    [
      [0.113, 0, 0.446, 0.167, 0.217],
      [0.173, 0, 0.45, 0.175, 0.223],
    ],
    true,
    16
  )
  b.loft(
    white,
    [
      [0.125, 0, 0.451, 0.171, 0.218],
      [0.145, 0, 0.45, 0.177, 0.226],
    ],
    true,
    16
  )
  b.loft(
    strap,
    [
      [-0.14, 0, 0.522, 0.134, 0.083],
      [-0.126, 0, 0.521, 0.139, 0.087],
    ],
    true,
    14,
    0.7
  )
  b.tube(
    strap,
    [
      [0, 0.592, -0.076],
      [0, 0.739, -0.031],
      [0, 0.77, 0.016],
      [0, 0.77, 0.127],
      [0, 0.748, 0.157],
      [0, 0.641, 0.19],
    ],
    0.018
  )
  b.tube(
    amber,
    [
      [0, 0.769, 0.018],
      [0, 0.769, 0.129],
    ],
    0.02
  )
  for (const side of [-1, 1]) {
    b.tube(
      strap,
      [
        [side * 0.103, 0.599, 0.204],
        [side * 0.146, 0.525, 0.28],
        [side * 0.113, 0.444, 0.327],
        [side * 0.016, 0.383, 0.359],
      ],
      0.027
    )
    b.tube(
      strap,
      [
        [side * 0.098, 0.571, -0.115],
        [side * 0.118, 0.596, 0.046],
        [side * 0.092, 0.627, 0.195],
      ],
      0.013
    )
    b.block(rubber, side * 0.164, 0.501, 0.046, 0.019, 0.059, 0.128)
    b.block(white, side * 0.176, 0.501, 0.046, 0.008, 0.015, 0.093)
    if (!low) {
      b.ball(metal, side * 0.042, 0.616, -0.011, 0.012)
      for (let j = 0; j < 4; j++)
        b.tube(
          dark,
          [
            [side * 0.115, 0.555, -0.216 + j * 0.019],
            [side * 0.13, 0.521, -0.245 + j * 0.019],
          ],
          [0.008, 0.001],
          4
        )
    }
  }
  // Stitched K-9 insignia on either side of the yellow harness.
  if (!low)
    for (const i of [-1, 1]) {
      const ink = 0x171e24,
        pale = 0xffefc3
      b.block(ink, i * 0.176, 0.494, 0.048, 0.012, 0.083, 0.145)
      const line = (p, q) =>
        b.tube(
          pale,
          [p, q].map(([z, y]) => [i * 0.184, y + 0.496, 0.048 + z * i]),
          0.0052,
          5
        )
      for (const seg of [
        [
          [0.046, -0.026],
          [0.046, 0.026],
        ],
        [
          [0.046, -0.005],
          [0.015, 0.026],
        ],
        [
          [0.034, 0.007],
          [0.014, -0.026],
        ],
        [
          [-0.041, 0.026],
          [-0.041, -0.026],
        ],
        [
          [-0.041, 0.026],
          [-0.015, 0.026],
        ],
        [
          [-0.015, 0.026],
          [-0.015, 0.001],
        ],
        [
          [-0.015, 0.001],
          [-0.041, 0.001],
        ],
        [
          [-0.041, -0.026],
          [-0.019, -0.026],
        ],
      ])
        line(...seg)
    }
  b.finish()
  let f = shape(head, low)
  f.loft(
    coat,
    [
      [-0.128, 0, 0.021, 0.056, 0.064],
      [-0.069, 0, 0.034, 0.119, 0.124],
      [0.017, 0, 0.038, 0.126, 0.135],
      [0.078, 0, 0.022, 0.111, 0.109],
      [0.123, 0, -0.005, 0.078, 0.077, brown],
      [0.185, 0, -0.021, 0.067, 0.055, muzzle],
      [0.235, 0, -0.02, 0.05, 0.042, muzzle],
    ],
    true,
    low ? 10 : 17,
    0.9,
    (k, x, y) => (y < -0.56 ? 1.29 : 1)
  )
  f.loft(black, [
    [0.095, 0, -0.079, 0.068, 0.024],
    [0.178, 0, -0.075, 0.06, 0.019],
    [0.229, 0, -0.066, 0.042, 0.01],
  ])
  f.ball(black, 0, 0.002, 0.235, 0.049, 0.032, 0.032)
  const eyes = link(head, 0, 0.046, 0),
    iris = shape(eyes, low)
  const brows = link(head, 0, 0.08, 0),
    mask = shape(brows, low)
  let ears = []
  for (const i of [-1, 1]) {
    f.ball(0x764825, i * 0.08, 0.047, 0.081, 0.037, 0.03, 0.023, 12)
    iris.ball(0x4b2b18, i * 0.087, -0.001, 0.094, 0.029, 0.024, 0.02, 12)
    iris.ball(0xab642b, i * 0.089, -0.003, 0.098, 0.024, 0.021, 0.019, 12)
    iris.ball(0x1d1714, i * 0.089, 0.001, 0.102, 0.0205, 0.019, 0.019, 13)
    iris.ball(0xfffae1, i * 0.099, 0.008, 0.117, 0.0064)
    iris.ball(0xffdfae, i * 0.081, 0.004, 0.12, 0.0028)
    mask.tube(
      chest,
      [
        [i * 0.056, -0.004, 0.103],
        [i * 0.077, 0.004, 0.086],
        [i * 0.101, -0.002, 0.063],
      ],
      [0.007, 0.013, 0.004]
    )
    if (!low) {
      f.ball(0x544234, i * 0.026, 0.022, 0.25, 0.012, 0.004, 0.006)
      for (let j = 0; j < 3; j++)
        f.ball(0x201811, i * (0.064 - j * 0.004), -0.039 + j * 0.004, 0.164 + 0.019 * j, 0.0027)
    }
    f.ball(muzzle, i * 0.017, 0.005, 0.261, 0.01, 0.006, 0.006)
    const ear = link(head, i * 0.076, 0.099, -0.025),
      a = shape(ear, low)
    if (i < 0) {
      a.vertical(
        dark,
        [
          [-0.015, 0, 0, 0.058, 0.039],
          [0.04, 0.015 * i, -0.011, 0.061, 0.034],
          [0.106, 0.031 * i, -0.035, 0.041, 0.025],
          [0.172, 0.041 * i, -0.056, 0.009, 0.007, brown],
        ],
        low ? 6 : 10
      )
      a.vertical(
        0x713b2e,
        [
          [0.017, 0, 0.028, 0.031, 0.008],
          [0.059, i * 0.018, 0.016, 0.039, 0.008],
          [0.141, i * 0.038, -0.027, 0.005, 0.005],
        ],
        6
      )
    } else {
      // The curled tip is how Krit recognises him through the blur.
      a.vertical(
        dark,
        [
          [-0.015, 0, 0, 0.058, 0.039],
          [0.048, 0.021, -0.009, 0.062, 0.033],
          [0.098, 0.036, -0.016, 0.047, 0.021],
          [0.119, 0.043, -0.004, 0.032, 0.017],
        ],
        10
      )
      a.vertical(
        0x6b392c,
        [
          [0.023, 0.016, 0.027, 0.041, 0.008],
          [0.089, 0.038, 0.011, 0.028, 0.005],
        ],
        6
      )
      a.loft(
        0xaa6837,
        [
          [-0.018, 0.041, 0.102, 0.046, 0.018],
          [0.008, 0.043, 0.109, 0.047, 0.017],
          [0.044, 0.059, 0.083, 0.031, 0.014],
          [0.062, 0.068, 0.048, 0.009, 0.008, brown],
        ],
        true,
        10
      )
    }
    a.finish()
    ears.push(ear)
  }
  f.finish()
  iris.finish()
  mask.finish()
  let jaw = link(head, 0, -0.068, 0.08),
    j = shape(jaw, low)
  j.loft(brown, [
    [-0.028, 0, -0.015, 0.072, 0.042],
    [0.055, 0, -0.014, 0.063, 0.026],
    [0.128, 0, -0.01, 0.045, 0.016],
  ])
  j.loft(
    0xdc786b,
    [
      [0.053, 0, 0.008, 0.033, 0.007],
      [0.135, 0, 0.006, 0.029, 0.009],
      [0.16, 0, -0.008, 0.026, 0.008],
      [0.172, 0, -0.025, 0.012, 0.006],
    ],
    true,
    7
  )
  j.finish()
  let ta = shape(tail, low),
    end = shape(tip, low)
  ta.tube(
    coat,
    [
      [0, 0, 0],
      [0.024, 0.017, -0.083],
      [0.055, 0.086, -0.167],
      [0.082, 0.18, -0.199],
    ],
    [0.044, 0.052, 0.061, 0.059],
    low ? 7 : 11
  )
  end.tube(
    coat,
    [
      [-0.005, -0.029, 0],
      [0, 0, 0],
      [0.026, 0.076, 0.019],
      [0.036, 0.149, 0.084],
      [0.027, 0.171, 0.157],
    ],
    [0.056, 0.06, 0.051, 0.044, 0.034],
    low ? 7 : 11
  )
  end.tube(
    cream,
    [
      [0.028, 0.166, 0.147],
      [0.023, 0.174, 0.204],
      [0, 0.15, 0.273],
    ],
    [0.037, 0.03, 0.004],
    8
  )
  ta.finish()
  end.finish()
  let limbs = []
  for (let i of [-1, 1])
    for (let rear of [false, true]) {
      const a = rear ? 0.224 : 0.193,
        bb = rear ? 0.231 : 0.207,
        y = rear ? 0.459 : 0.433,
        z = rear ? -0.27 : 0.224
      let upper = link(root, i * (rear ? 0.108 : 0.115), y, z),
        lower = link(upper, 0, -a, 0),
        paw = link(lower, 0, -bb, 0)
      const l = shape(upper, low),
        k = shape(lower, low),
        p = shape(paw, low)
      l.vertical(
        coat,
        [
          [-a - 0.03, 0, 0.005, 0.038, 0.035],
          [-a + 0.019, 0, -0.007, 0.054, 0.063],
          [-0.105, 0, -0.018, 0.063, rear ? 0.105 : 0.074],
          [0, 0, -0.004, rear ? 0.071 : 0.064, rear ? 0.109 : 0.087],
          [0.073, 0, 0, 0.038, 0.058],
        ],
        low ? 7 : 10
      )
      k.vertical(
        chest,
        [
          [-bb - 0.015, 0, 0, 0.028, 0.034, cream],
          [-bb + 0.042, 0, rear ? -0.03 : 0.003, 0.032, 0.038, cream],
          [-bb + 0.091, 0, rear ? -0.049 : 0.007, 0.031, 0.04],
          [-0.06, 0, -0.011, 0.039, 0.052],
          [-0.018, 0, 0, 0.046, 0.05, coat],
          [0.018, 0, 0, 0.036, 0.039, coat],
        ],
        low ? 6 : 9
      )
      p.loft(
        cream,
        [
          [-0.037, 0, -0.006, 0.023, 0.025],
          [0.007, 0, -0.006, 0.041, 0.038],
          [0.05, 0, -0.015, 0.043, 0.028],
          [0.084, 0, -0.02, 0.026, 0.016],
        ],
        true,
        low ? 6 : 10
      )
      if (!low)
        for (let q = -1; q <= 1; q++)
          p.ball(brown, 0.021 * q, -0.029, 0.079 - Math.abs(q) * 0.004, 0.006, 0.006, 0.011, 6)
      l.finish()
      k.finish()
      p.finish()
      limbs.push({ i, rear, a, bb, y, z, upper, lower, paw })
    }
  let prev = 0,
    phase = 0,
    sit = 0,
    listen = 0,
    sniff = 0,
    wag = 0,
    pull = 0,
    guide = 0,
    fear = 0,
    yaw = 0
  let stroke = 0,
    paddling = false,
    load = 0,
    burst = 0,
    call = 0
  // The waterline is 43 cm above the origin. A resting dog treads water,
  // with one forepaw recovering just below the surface as the other pushes.
  function paddle(t, dt, speed, action) {
    const effort = unit(Math.abs(speed) / 4.8),
      ease = 1 - Math.exp(-14 * dt)
    load = mix(load, +(action === 'tow'), ease)
    burst = mix(burst, +(action === 'swimDash'), ease)
    call = mix(call, +(action === 'swimBark'), 1 - Math.exp(-27 * dt))
    stroke = (stroke + dt * tau * (0.92 + 0.93 * effort + 0.36 * load + 0.77 * burst)) % tau
    const roll = sin(stroke),
      lift = sin(2 * stroke - 0.65),
      drive = 0.57 + 0.37 * effort + 0.12 * burst
    const pitch = -0.089 + 0.029 * lift - 0.078 * call + 0.04 * burst
    spine.rotation.set(pitch, 0.062 * roll * drive, 0.094 * roll * drive)
    spine.position.set(0.039 * roll * drive, 0.012 * lift + 0.021 * call - 0.014 * load, -0.449 * sin(pitch))
    // The neck compensates for the chest heave to keep the muzzle steady.
    neck.rotation.set(0.062 + load * 0.085 + burst * 0.136 - 0.043 * lift, 0.04 * roll, 0)
    head.rotation.set(
      -0.117 - 0.29 * call - 0.088 * load - 0.117 * burst + 0.026 * cos(t * 2.71),
      0.11 * sin(t * 1.73) * (1 - effort) + 0.36 * yaw,
      -0.057 * roll + 0.054 * sin(t * 1.43)
    )
    jaw.rotation.x = 0.155 + 0.055 * sin(2 * stroke + 0.37) + 0.446 * call - 0.065 * load
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1,
        bounce = sin(2 * stroke - 0.78 + i * 0.58)
      ears[i].rotation.set(
        -0.15 - 0.63 * burst - 0.39 * load + 0.19 * bounce + 0.32 * call + 0.24 * i,
        0.11 * side * roll,
        -side * (0.23 + 0.24 * i + 0.105 * bounce + 0.15 * burst)
      )
    }
    tail.position.set(0, 0.524, -0.35)
    tail.rotation.set(-1.12 - 0.38 * load - 0.22 * burst + 0.095 * lift, 0.4 * sin(stroke - 0.7), -0.12 * roll)
    tip.rotation.set(-0.78 + 0.11 * lift, -0.37 * sin(stroke - 1.54), 0.085 * roll)
    for (const { i, rear, a, bb, y, z, upper, lower, paw } of limbs) {
      const theta = stroke + (i < 0 ? pi : 0) + (rear ? 2.75 : 0)
      const sweep = cos(theta),
        push = sin(theta)
      upper.position
        .set(i * (rear ? 0.108 : 0.115), y, z)
        .applyQuaternion(spine.quaternion)
        .add(spine.position)
      upper.rotation.z = i * (rear ? 0.14 : 0.27) + i * 0.11 * push
      const skim = rear ? 0 : 0.071 * Math.max(0, cos(theta + 0.7)) ** 4
      const down = (rear ? 0.24 : 0.218) + drive * (0.093 * push - 0.061 * sweep - skim)
      const reach = (rear ? -0.113 : 0.086) + drive * (rear ? 0.188 : 0.217) * sweep
      const level = bend(upper, lower, down, reach, a, bb, rear ? 1 : -1)
      // Flex the wrist on recovery, then turn the paw broadside to the water.
      paw.rotation.x = level + 0.54 + 0.63 * push + 0.22 * sweep
    }
  }
  function update(t, speed = 0, action = 'idle', look = 0) {
    const dt = Math.min(0.09, Math.abs(t - prev))
    prev = t
    const blend = 1 - Math.exp(-13 * dt)
    listen = mix(listen, +(action === 'listen'), blend)
    sniff = mix(sniff, +(action === 'sniff'), blend)
    pull = mix(pull, +(action === 'pull'), blend)
    guide = mix(guide, +(action === 'guide'), blend)
    fear = mix(fear, +(action === 'fear'), blend)
    wag = mix(wag, +(action === 'wag'), blend)
    eyes.scale.y = (1 - blink(t, 1.037) * 0.92) * (1 - 0.127 * wag - 0.16 * sniff + 0.066 * listen)
    brows.position.y = 0.08 + 0.008 * listen + 0.004 * fear + 0.003 * cos(t * 2.4)
    amulet.rotation.x = -0.16 - 0.27 * unit(speed / 4) * Math.sin(11 * t) - neck.rotation.x * 0.64
    amulet.rotation.z = 0.07 * Math.sin(4 * t) + 0.31 * unit(speed / 4) * Math.sin(7.8 * t)
    yaw = mix(yaw, Math.max(-1.12, Math.min(1.12, look)), blend)
    if (action === 'swim' || action === 'tow' || action === 'swimBark' || action === 'swimDash') {
      paddling = true
      sit = 0
      paddle(t, dt, speed, action)
      return
    }
    if (paddling) {
      for (const l of limbs) l.upper.rotation.z = 0
      paddling = false
      load = burst = call = 0
    }
    const run = unit((speed - 2.5) / 3) * (1 - pull),
      move = unit(speed * 1.7),
      dash = action === 'dash',
      bark = action === 'bark'
    sit = mix(sit, action === 'sit' ? 1 : 0, unit(8 * dt))
    const strideLen = mix(0.72, 1.62, run)
    phase = (phase + (speed * dt) / strideLen) % 1
    const wriggle = wag * sin(14 * t),
      tremble = fear * sin(35 * t),
      brace = pull * sin(9 * t)
    const heave = 0.003 * sin(t * 3) + move * 0.016 * sin(phase * tau * 2) * (1 - sniff)
    const crouch =
      0.018 * sniff + 0.042 * pull + 0.012 * brace + 0.139 * fear + wag * (0.022 + 0.02 * cos(14 * t))
    const lean = 0.14 * sniff + 0.16 * pull + 0.08 * fear + 0.023 * brace
    const gait = run * (0.045 + 0.078 * sin(phase * tau)) * (1 - sniff)
    // Pitch about the ribs, not the floor. The shoulder and hip offsets drive
    // the two-bone legs below, leaving each stance paw planted through the bow.
    spine.position.set(
      0.034 * wriggle + 0.006 * tremble,
      heave - sit * 0.082 - crouch,
      -0.45 * sin(lean) - 0.025 * brace
    )
    spine.rotation.set(
      -sit * 0.345 + gait + lean,
      -0.136 * wriggle,
      0.02 * sin(phase * tau) * move + 0.058 * wriggle + 0.016 * tremble
    )
    neck.rotation.x =
      sniff * (1.393 + 0.032 * sin(t * 23)) + 0.9 * pull + 0.28 * fear - 0.07 * listen - 0.08 * wag
    neck.rotation.y = 0.28 * listen * yaw + 0.24 * sniff * sin(t * 5.6)
    const neutral = 1 - listen - sniff - pull - guide - fear - wag
    const tilt = yaw < 0 ? 1 : -1
    head.rotation.x =
      -0.1 +
      (dash ? 0.24 : 0) +
      (bark ? -0.32 : 0) -
      0.07 * move * cos(phase * tau * 2) * neutral -
      sit * 0.18 +
      0.05 * cos(2.03 * t) -
      sniff * 0.57 -
      pull * (0.79 + 0.047 * sin(9 * t)) -
      0.087 * listen +
      guide * 0.2 +
      fear * 0.24 +
      wag * (-0.26 + 0.091 * sin(14 * t))
    head.rotation.y =
      (1 - move) * (0.25 * sin(1.27 * t) + 0.11 * sin(0.78 * t)) * neutral +
      0.72 * listen * yaw +
      0.18 * sniff * sin(t * 5.6) +
      0.136 * wriggle +
      0.027 * tremble
    head.rotation.z =
      0.046 * sin(t * 2.21) +
      listen * tilt * (0.38 + 0.085 * sin(6 * t)) +
      0.14 * wag * sin(8 * t) +
      0.069 * brace
    const pinned = fear + guide + pull
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1,
        ear = ears[i]
      const twitch = sin(t * 25 + i) * (0.5 + 0.5 * sin(6 * t + i)) ** 6
      const idleX = i === 0 ? -0.15 - run * 0.48 + 0.078 * sin(4 * t) : 0.55 + 0.19 * sin(phase * tau * 2)
      const idleZ = i === 0 ? 0.18 : -0.48 + 0.19 * sin(t * 3.22) + move * 0.21 * sin(phase * tau * 2)
      ear.rotation.x =
        idleX * neutral +
        listen * (0.18 + 0.33 * twitch) -
        1.18 * pinned -
        0.54 * sniff +
        wag * (0.3 + 0.49 * sin(14 * t + i))
      ear.rotation.y = 0.29 * listen * yaw
      ear.rotation.z =
        idleZ * neutral -
        side *
          (0.045 * listen +
            0.39 * guide +
            0.55 * pull +
            1.02 * fear +
            0.5 * sniff +
            wag * (0.51 + 0.28 * cos(14 * t + i)))
    }
    jaw.rotation.x = bark
      ? 0.5
      : (0.065 + 0.022 * sin(10 * t) + move * 0.142) * neutral +
        wag * (0.49 + 0.09 * sin(15 * t)) +
        0.09 * pull +
        0.15 * guide +
        0.035 * fear
    tail.position.set(-0.064 * fear, 0.524, -0.35 - 0.05 * fear)
    tail.rotation.y =
      sin(t * (sit > 0.5 ? 11 : 6)) * 0.59 * neutral -
      0.98 * wriggle +
      sniff * 0.48 * sin(5.6 * t) +
      0.12 * guide * sin(phase * tau)
    tail.rotation.x =
      (-0.125 - run * 0.85 + 0.08 * sin(t * 7)) * neutral -
      0.65 * wag -
      0.35 * sniff -
      0.96 * guide -
      0.85 * pull -
      2.1 * fear
    tail.rotation.z =
      0.18 * sin(7 * t) * neutral - sit * 0.65 - 0.75 * wriggle - 0.18 * listen + 0.23 * fear + 0.06 * tremble
    tip.rotation.set(
      2.5 * fear - 0.71 * guide - 0.5 * pull,
      0.59 * wag * sin(14 * t - 1.07),
      -0.5 * wag * sin(14 * t - 0.98)
    )
    for (const l of limbs) {
      const { i, rear, a, bb, y, z, upper, lower, paw } = l,
        duty = 0.59 - 0.26 * run
      const phaseShift = (rear ? 0.5 : 0) + (i < 0 ? 0.5 - 0.37 * run : 0)
      let [step, rise] = stride(
        phase + phaseShift,
        duty,
        move * duty * strideLen * 0.5,
        move * mix(0.108, 0.172, run)
      )
      upper.position.x = i * ((rear ? 0.108 : 0.115) + 0.022 * pull + 0.02 * fear) - 0.136 * wriggle * z
      upper.position.y = y + heave - sit * (rear ? 0.25 : 0.01) - 0.019 * run - crouch - z * lean
      upper.position.z = z - sit * (rear ? 0.035 : 0.12) - 0.025 * brace
      const reach =
        step * (1 - 1.72 * pull) +
        (rear ? -0.027 : 0.023) +
        sit * (rear ? 0.129 : 0.18) +
        pull * (rear ? -0.056 : 0.126) +
        0.026 * brace
      paw.rotation.x = bend(upper, lower, upper.position.y - 0.049 - rise, reach, a, bb, rear ? 1 : -1)
    }
  }
  update(0)
  // Sealed sample pouch on Mochi's working harness.
  const sample = link(spine, 0.158, 0.472, -0.019)
  let pouch = shape(sample)
  pouch.block(strap, 0, 0, 0, 0.05, 0.136, 0.18)
  pouch.block(amber, 0.03, 0.036, 0, 0.026, 0.065, 0.17)
  pouch.block(0x2ec7d1, 0.037, -0.032, 0, 0.022, 0.04, 0.09)
  pouch.block(white, 0.047, -0.024, 0, 0.007, 0.032, 0.014)
  pouch.finish()
  sample.visible = true
  return { root, harness, mouth, head, update, sample, amulet, neck, spine, limbs }
}

const outfits = {
  krit: [0x26364a, 0x162136, 0x212838, 0xba754d, 0x211b1b],
  medic: [0xe7e8e1, 0x97c3bd, 0x3b7276, 0xc9865f, 0x251c19],
  dao: [0xc43750, 0x6b1932, 0x23344d, 0xcb805c, 0x281e27],
  yak: [0x75514c, 0x543735, 0x781e26, 0x825f52, 0x191d29],
  guard: [0x314340, 0x243633, 0x1f333a, 0xaa6740, 0x251c19],
  civilian: [0x4b716e, 0x395654, 0x544a3b, 0xac6440, 0x251c19],
  thief: [0x3d4244, 0x1f2125, 0x232b37, 0xad6d47, 0x241c1d],
  survivor: [0xbc8745, 0x6c5327, 0x373132, 0x9f5e3a, 0x291c1b],
  wanderer: [0x62574a, 0x3f4035, 0x393831, 0x86917c, 0x241c16],
}
export function human(parent, variant = 'krit', costume = null) {
  const krit = variant === 'krit',
    low = !costume && (!!globalThis.LOW || !(krit || variant === 'dao' || variant === 'yak'))
  const [coat, shadow, denim, skin, hair] = costume
    ? [costume.jacket, 0x172030, 0x212737, 0xb87955, 0x251d1e]
    : outfits[variant] || outfits.civilian
  const seam = 0x463f34,
    sock = 0xb9ae98,
    canvas = krit ? 0x242d3b : 0x4c5242,
    sole = costume?.shoes ? 0xe7e7db : 0x252422
  const root = link(parent),
    torso = link(root, 0, 0.872, 0),
    head = link(torso, 0, 0.573, 0.021)
  const pack = link(torso, 0, 0.308, -0.117),
    ponytail = link(head, 0, 0.14, -0.09)
  const n = low ? 9 : 16
  const b = shape(torso, low)
  if (krit) {
    torso.scale.set(1.095, 1.04, 1.03)
    head.scale.set(1.02, 1.03, 1.02)
  }
  // The rain jacket falls over the hips, with ridged seams at the waist.
  b.vertical(
    denim,
    [
      [-0.119, 0, 0, 0.141, 0.09],
      [-0.087, 0, -0.022, 0.183, 0.103],
      [0.019, 0, -0.013, 0.178, 0.12],
      [0.067, 0, 0, 0.152, 0.084],
    ],
    n
  )
  b.vertical(
    coat,
    [
      [-0.093, 0, 0, 0.192, 0.119, shadow],
      [-0.076, 0, 0, 0.207, 0.126, shadow],
      [-0.057, 0, 0.012, 0.202, 0.13],
      [0.017, 0, 0.013, 0.198, 0.129],
      [0.062, 0, 0.01, 0.17, 0.116, shadow],
      [0.074, 0, 0.009, 0.179, 0.122],
      [0.145, 0, 0.002, 0.169, 0.108],
      [0.222, 0, 0.016, 0.174, 0.115],
      [0.302, 0, 0.017, 0.184, 0.138],
      [0.363, 0, 0.008, 0.193, 0.142],
      [0.418, 0, 0.006, 0.218, 0.128],
      [0.476, 0, 0, 0.216, 0.11],
      [0.509, 0, 0.003, 0.147, 0.089],
      [0.515, 0, 0.016, 0.097, 0.071],
    ],
    n,
    0.87,
    (k, x, z) => 0.96 + 0.048 * sin(27 * x + 3 * z + 1.6 * k) + 0.044 * sin(13 * x - 3 * z + k)
  )
  b.vertical(
    skin,
    [
      [0.479, 0, 0.01, 0.067, 0.062],
      [0.56, 0, 0.015, 0.057, 0.062],
      [0.62, 0, 0.021, 0.067, 0.074],
    ],
    n
  )
  if (variant === 'thief') {
    b.vertical(
      shadow,
      [
        [0.354, 0, -0.122, 0.069, 0.047],
        [0.394, 0, -0.11, 0.167, 0.082],
        [0.464, 0, -0.082, 0.183, 0.106],
        [0.525, 0, -0.053, 0.144, 0.113, coat],
        [0.544, 0, -0.037, 0.125, 0.102, coat],
      ],
      n
    )
    b.vertical(
      coat,
      [
        [0.484, 0, 0.011, 0.129, 0.122],
        [0.531, 0, 0.018, 0.108, 0.109],
        [0.552, 0, 0.018, 0.095, 0.101, shadow],
      ],
      n
    )
  }
  if (krit) {
    // Collar, brass tabs, pockets and the handler's radio.
    for (const i of [-1, 1]) {
      b.block(shadow, i * 0.103, 0.32, 0.127, 0.107, 0.107, 0.027)
      b.block(coat, i * 0.103, 0.355, 0.143, 0.113, 0.028, 0.014)
      b.block(0xb5a071, i * 0.115, 0.427, 0.131, 0.065, 0.014, 0.012)
      b.tube(
        shadow,
        [
          [i * 0.108, 0.49, 0.03],
          [i * 0.074, 0.456, 0.115],
          [i * 0.049, 0.416, 0.142],
        ],
        [0.043, 0.037, 0.008]
      )
    }
    b.block(black, 0, 0.015, 0.003, 0.398, 0.063, 0.302)
    b.block(metal, 0, 0.016, 0.16, 0.083, 0.045, 0.009)
  }
  if (!low && variant !== 'yak') {
    b.tube(
      shadow,
      [
        [0, -0.06, 0.144],
        [0, 0.021, 0.146],
        [0, 0.14, 0.115],
        [0, 0.326, 0.16],
        [0, 0.421, 0.134],
        [0, 0.532, 0.121],
      ],
      0.007
    )
    b.block(metal, 0, 0.439, 0.144, 0.013, 0.032, 0.009)
    for (let i of [-1, 1]) {
      b.tube(
        shadow,
        [
          [i * 0.118, -0.04, 0.124],
          [i * 0.076, 0.082, 0.13],
        ],
        0.009
      )
      b.tube(
        0xb4b191,
        [
          [i * 0.041, 0.523, 0.121],
          [i * 0.058, 0.451, 0.137],
          [i * 0.055, 0.383, 0.148],
        ],
        0.003
      )
      b.block(black, i * 0.055, 0.383, 0.147, 0.009, 0.021, 0.009)
    }
  }
  if (variant === 'wanderer') {
    for (let i = 0; i < 8; i++)
      b.block(
        i % 2 === 0 ? 0x433728 : 0x594338,
        0.128 * sin(i * 4.4),
        0.26 + 0.14 * cos(i),
        0.137,
        0.041,
        0.127,
        0.011
      )
    b.tube(
      0x89836b,
      [
        [0.103, 0.46, 0.112],
        [-0.07, 0.245, 0.165],
        [-0.151, 0.069, 0.098],
      ],
      0.027
    )
  }
  b.finish()
  let face = shape(head, low)
  face.vertical(
    skin,
    [
      [-0.006, 0, 0.059, 0.032, 0.037],
      [0.016, 0, 0.04, 0.057, 0.066],
      [0.064, 0, 0.025, 0.078, 0.081],
      [0.106, 0, 0.017, 0.081, 0.087],
      [0.139, 0, 0.015, 0.081, 0.083],
      [0.18, 0, 0.008, 0.073, 0.069],
      [0.214, 0, 0.011, 0.038, 0.034],
    ],
    n,
    0.87,
    (k, x, z) => 0.84 + 0.15 * z + 0.07 * sin(2 * k)
  )
  face.vertical(
    hair,
    [
      [0.018, 0, -0.029, 0.059, 0.061],
      [0.065, 0, -0.03, 0.092, 0.084],
      [0.127, 0, -0.011, 0.095, 0.101],
      [0.172, 0, 0.002, 0.091, 0.108],
      [0.205, 0, 0.004, 0.082, 0.088],
      [0.231, 0, 0.012, 0.054, 0.063],
      [0.238, 0, 0.012, 0.017, 0.028],
    ],
    n
  )
  face.vertical(
    skin,
    [
      [0.058, 0, 0.105, 0.014, 0.009],
      [0.069, 0, 0.11, 0.014, 0.014],
      [0.112, 0, 0.093, 0.009, 0.012],
    ],
    7
  )
  const who = costume ? 'Witness' : { krit: 'Krit', medic: 'Dr. Fah', guard: 'Guard', dao: 'Dao' }[variant]
  const eyes = who ? link(head, 0, 0.094, 0) : null
  const lips = who ? link(head, 0, 0.041, 0) : null
  const gaze = eyes ? shape(eyes) : null
  const grin = krit ? link(head, 0, 0.041, 0) : null
  if (grin) {
    const bow = shape(grin)
    bow.tube(
      0x5e2920,
      [
        [-0.028, 0.009, 0.102],
        [-0.016, 0, 0.106],
        [0, -0.004, 0.108],
        [0.016, 0, 0.106],
        [0.028, 0.01, 0.103],
      ],
      [0.0019, 0.0032, 0.0033, 0.0032, 0.0017]
    )
    bow.finish()
    grin.visible = false
  }
  if (who) {
    const lip = shape(lips)
    lip.ball(0x492025, 0, 0, 0.107, 0.022, 0.009, 0.004, 10)
    lip.tube(
      0x622d27,
      [
        [-0.023, 0.003, 0.105],
        [0, 0.001, 0.109],
        [0.023, 0.003, 0.105],
      ],
      0.002,
      5
    )
    lip.finish()
  } else
    face.tube(
      0x733f36,
      [
        [-0.02, 0.042, 0.105],
        [0, 0.041, 0.108],
        [0.02, 0.042, 0.105],
      ],
      0.003,
      5
    )
  for (let i of [-1, 1]) {
    face.ball(skin, i * 0.082, 0.073, 0.018, 0.016, 0.029, 0.02, 6)
    if (who) {
      gaze.ball(0xd5aa89, i * 0.033, 0, 0.104, 0.016, 0.009, 0.005, 10)
      gaze.ball(0x2b1c18, i * 0.032, 0, 0.106, 0.0108, 0.009, 0.006, 10)
      gaze.ball(0xfff7d9, i * 0.032 - 0.0025, 0.003, 0.112, 0.0024)
      gaze.tube(
        hair,
        [
          [i * 0.018, 0, 0.109],
          [i * 0.031, 0.008, 0.106],
          [i * 0.049, 0.005, 0.1],
        ],
        0.0025,
        6
      )
      face.tube(
        hair,
        [
          [i * 0.014, 0.114, 0.108],
          [i * 0.041, 0.116, 0.101],
          [i * 0.062, 0.111, 0.082],
        ],
        0.0047
      )
      if (krit)
        face.tube(
          hair,
          [
            [i * 0.058, 0.174, 0.082],
            [i * 0.08, 0.143, 0.068],
            [i * 0.083, 0.091, 0.017],
          ],
          [0.017, 0.01, 0.005]
        )
    } else {
      if (variant === 'wanderer') {
        face.ball(0x262727, i * 0.033, 0.094, 0.101, 0.026, 0.016, 0.009, 5)
        face.ball(0xffcc6d, i * 0.033, 0.094, 0.111, 0.013, 0.007, 0.005, 5)
        face.ball(0x34332b, 0, 0.041, 0.105, 0.019, 0.014, 0.009, 6)
      } else face.ball(black, i * 0.033, 0.094, 0.101, 0.011, 0.004, 0.003, 5)
      face.tube(
        hair,
        [
          [i * 0.012, 0.111, 0.105],
          [i * 0.039, 0.114, 0.098],
          [i * 0.057, 0.112, 0.087],
        ],
        0.004,
        4
      )
    }
  }
  gaze?.finish()
  const wrap = link(head)
  if (krit) {
    face.ball(hair, 0, 0.198, -0.006, 0.097, 0.06, 0.113, n)
    for (let i = -3; i <= 3; i++) {
      let x = 0.021 * i
      const taper = 0.0028 * i * i
      face.tube(
        hair,
        [
          [x, 0.175 - taper * 0.28, 0.079],
          [x + 0.008, 0.224 - taper, 0.07],
          [x + 0.022, 0.248 - taper, 0.046],
          [x - 0.01, 0.231 - taper, -0.056],
        ],
        [0.017, 0.02, 0.015, 0.012],
        7
      )
    }
    const gauze = shape(wrap)
    gauze.vertical(
      0xded9c6,
      [
        [0.072, 0, 0.01, 0.097, 0.111],
        [0.083, 0, 0.012, 0.098, 0.112],
        [0.129, 0, 0.012, 0.098, 0.113],
        [0.137, 0, 0.011, 0.095, 0.113],
      ],
      n,
      0.93
    )
    gauze.tube(
      0xbdb5a2,
      [
        [0.066, 0.093, -0.071],
        [0.081, 0.034, -0.113],
        [0.04, -0.048, -0.114],
      ],
      [0.018, 0.018, 0.011]
    )
    gauze.finish()
  }
  if (variant === 'medic' || variant === 'dao') {
    const pony = shape(ponytail, low)
    pony.tube(
      hair,
      [
        [0, 0, 0],
        [0, 0.022, -0.058],
        [0.023, -0.012, -0.099],
        [0.031, -0.08, -0.13],
        [0.024, -0.162, -0.156],
        [-0.002, -0.214, -0.178],
      ],
      [0.041, 0.051, 0.05, 0.045, 0.029, 0.006],
      n
    )
    pony.tube(
      0x9e5830,
      [
        [0, 0.014, -0.029],
        [0, 0.018, -0.044],
      ],
      0.049,
      n
    )
    pony.finish()
  }
  if (!costume && (variant === 'survivor' || variant === 'thief' || variant === 'guard')) {
    face.ball(shadow, 0, 0.197, 0.006, 0.106, 0.068, 0.119, 8)
    face.ball(shadow, 0, 0.17, 0.105, 0.105, 0.011, 0.091, 8)
  }
  face.finish()
  const radio = link(torso, -0.14, 0.282, 0.161)
  if (krit) {
    let unit = shape(radio)
    unit.block(0xbf3327, 0, 0, 0, 0.086, 0.132, 0.05)
    unit.block(0xbce9f4, 0, 0.016, 0.027, 0.061, 0.022, 0.009)
    unit.block(black, -0.028, 0.11, -0.015, 0.009, 0.113, 0.009)
    unit.finish()
  }
  if (krit || variant === 'survivor') {
    const bag = shape(pack, low)
    bag.vertical(
      canvas,
      [
        [-0.198, 0, -0.092, 0.124, 0.068],
        [-0.181, 0, -0.102, 0.164, 0.094],
        [-0.134, 0, -0.094, 0.165, 0.102],
        [-0.015, 0, -0.09, 0.171, 0.099],
        [0.119, 0, -0.089, 0.161, 0.095],
        [0.153, 0, -0.085, 0.146, 0.083],
        [0.176, 0, -0.072, 0.117, 0.069],
      ],
      n,
      0.45
    )
    bag.vertical(
      0x61614a,
      [
        [-0.161, 0, -0.167, 0.121, 0.047],
        [-0.142, 0, -0.171, 0.132, 0.065],
        [-0.036, 0, -0.171, 0.132, 0.065],
        [-0.024, 0, -0.167, 0.12, 0.05],
      ],
      n,
      0.32
    )
    bag.vertical(
      0x545444,
      [
        [0.021, 0, -0.156, 0.132, 0.05],
        [0.033, 0, -0.163, 0.149, 0.052],
        [0.119, 0, -0.128, 0.149, 0.072],
        [0.17, 0, -0.095, 0.123, 0.086],
      ],
      n,
      0.36
    )
    bag.tube(
      seam,
      [
        [-0.052, 0.13, -0.079],
        [-0.051, 0.194, -0.085],
        [0.051, 0.194, -0.085],
        [0.052, 0.13, -0.079],
      ],
      0.011
    )
    for (let i of [-1, 1]) {
      bag.tube(
        0x363728,
        [
          [i * 0.105, 0.113, -0.035],
          [i * 0.134, 0.191, 0.054],
          [i * 0.134, 0.199, 0.128],
          [i * 0.129, 0.164, 0.211],
          [i * 0.138, 0.047, 0.237],
          [i * 0.164, -0.086, 0.181],
          [i * 0.17, -0.139, 0.096],
          [i * 0.139, -0.145, -0.031],
        ],
        0.026
      )
      bag.block(0x32362e, i * 0.098, 0.003, -0.212, 0.025, 0.173, 0.012)
      bag.block(rubber, i * 0.098, 0.016, -0.224, 0.036, 0.05, 0.017)
      bag.block(0xa48856, i * 0.098, 0.014, -0.233, 0.027, 0.009, 0.005)
      bag.block(0x383b2f, 0, -0.101, -0.238, 0.221, 0.014, 0.007)
      if (!low) {
        bag.tube(
          0x9b7b54,
          [
            [i * 0.117, -0.15, -0.228],
            [i * 0.13, -0.102, -0.233],
            [i * 0.123, -0.039, -0.226],
          ],
          0.0038
        )
        bag.block(metal, i * 0.116, -0.039, -0.236, 0.008, 0.037, 0.009)
        bag.block(0x222923, i * 0.138, 0.015, 0.232, 0.037, 0.049, 0.016)
      }
    }
    bag.block(0xe8a932, 0, 0.078, -0.221, 0.101, 0.056, 0.009)
    bag.block(black, 0, 0.078, -0.227, 0.076, 0.032, 0.004)
    bag.block(white, 0, 0.078, -0.231, 0.046, 0.007, 0.003)
    if (!low) {
      bag.tube(
        0x718985,
        [
          [0.161, -0.162, -0.105],
          [0.161, -0.023, -0.105],
          [0.161, -0.011, -0.105],
          [0.161, 0.009, -0.105],
        ],
        [0.043, 0.043, 0.039, 0.026],
        9
      )
      bag.tube(
        metal,
        [
          [0.161, 0.009, -0.105],
          [0.161, 0.025, -0.105],
        ],
        0.025,
        9
      )
      bag.tube(
        canvas,
        [
          [0.161, -0.165, -0.105],
          [0.161, -0.073, -0.105],
        ],
        0.046,
        9
      )
      for (let j = 0; j < 3; j++) bag.block(0x69664e, -0.163, -0.125 + j * 0.027, -0.104, 0.046, 0.012, 0.082)
    }
    bag.finish()
  }
  let legs = [],
    arms = [],
    hand,
    cane,
    freeHand
  for (let side of [-1, 1]) {
    const thigh = link(root, side * 0.094, 0.853, 0),
      calf = link(thigh, 0, -0.394, 0),
      foot = link(calf, 0, -0.394, 0)
    const upper = shape(thigh, low),
      lower = shape(calf, low),
      shoe = shape(foot, low)
    upper.vertical(
      denim,
      [
        [-0.425, 0, 0.003, 0.061, 0.065],
        [-0.387, 0, 0.012, 0.077, 0.075],
        [-0.33, 0, 0.008, 0.072, 0.077],
        [-0.214, 0, 0.014, 0.083, 0.086],
        [-0.109, 0, 0.001, 0.094, 0.112],
        [-0.036, 0, -0.005, 0.101, 0.122],
        [0.024, 0, 0, 0.081, 0.099],
      ],
      n,
      0.86
    )
    if (!low) {
      upper.block(0x40463e, side * 0.08, -0.211, 0, 0.029, 0.13, 0.125)
      upper.block(0x535549, side * 0.086, -0.157, 0, 0.033, 0.042, 0.14)
      upper.block(black, side * 0.104, -0.161, 0, 0.006, 0.012, 0.016)
      upper.tube(
        0x4e5143,
        [
          [side * 0.068, -0.32, 0.002],
          [side * 0.077, -0.24, 0.006],
          [side * 0.089, -0.102, 0],
        ],
        0.004
      )
    }
    lower.vertical(
      denim,
      [
        [-0.383, 0, 0, 0.057, 0.06],
        [-0.341, 0, -0.004, 0.067, 0.073],
        [-0.305, 0, -0.006, 0.058, 0.069],
        [-0.237, 0, -0.012, 0.062, 0.066],
        [-0.155, 0, -0.014, 0.07, 0.084],
        [-0.067, 0, 0, 0.068, 0.071],
        [-0.047, 0, 0.004, 0.078, 0.074],
        [0.018, 0, 0, 0.064, 0.071],
      ],
      n,
      0.9
    )
    shoe.loft(
      sole,
      [
        [-0.072, 0, -0.046, 0.044, 0.024],
        [-0.048, 0, -0.049, 0.063, 0.026],
        [0.136, 0, -0.049, 0.063, 0.024],
        [0.181, 0, -0.04, 0.046, 0.017],
        [0.193, 0, -0.035, 0.022, 0.013],
      ],
      true,
      n,
      0.55
    )
    shoe.loft(
      costume ? (costume.shoes ? 0xfff7da : 0x161822) : 0x644630,
      [
        [-0.066, 0, 0.007, 0.051, 0.039],
        [-0.026, 0, 0.022, 0.066, 0.061],
        [0.048, 0, 0.017, 0.065, 0.054],
        [0.125, 0, -0.01, 0.065, 0.035],
        [0.18, 0, -0.018, 0.038, 0.019],
      ],
      true,
      n,
      0.65
    )
    if (!low)
      for (let k = 0; k < 3; k++)
        shoe.tube(
          sock,
          [
            [-0.044, 0.069 - k * 0.016, 0.045 + k * 0.02],
            [0.044, 0.069 - k * 0.016, 0.045 + k * 0.02],
          ],
          0.0035,
          4
        )
    upper.finish()
    lower.finish()
    shoe.finish()
    legs.push({ side, thigh, calf, foot })
    const arm = link(torso, side * 0.2, 0.443, 0.005),
      fore = link(arm, 0, -0.284, 0),
      palm = link(fore, 0, -0.291, 0)
    const sleeve = shape(arm, low),
      cuff = shape(fore, low),
      fingers = shape(palm, low)
    sleeve.vertical(
      coat,
      [
        [-0.306, 0, 0.003, 0.055, 0.053],
        [-0.262, 0, 0, 0.066, 0.064],
        [-0.226, 0, -0.006, 0.067, 0.07],
        [-0.172, 0, 0.004, 0.065, 0.072],
        [-0.071, 0, -0.002, 0.077, 0.081],
        [-0.027, 0, 0.002, 0.085, 0.086],
        [0.037, 0, 0.006, 0.069, 0.064],
        [0.053, 0, 0.004, 0.041, 0.04],
      ],
      n
    )
    cuff.vertical(
      krit ? skin : coat,
      [
        [-0.286, 0, 0, 0.044, 0.045, shadow],
        [-0.261, 0, 0, 0.046, 0.048, shadow],
        [-0.239, 0, 0.004, 0.061, 0.058],
        [-0.196, 0, 0.006, 0.057, 0.063],
        [-0.11, 0, 0.001, 0.066, 0.067],
        [-0.073, 0, -0.011, 0.071, 0.075],
        [-0.044, 0, -0.003, 0.062, 0.067, shadow],
        [-0.031, 0, 0.003, 0.076, 0.072],
        [0.015, 0, -0.006, 0.058, 0.063],
      ],
      n
    )
    if (!low) {
      // Individual finger joints make the handler’s reach legible in close-up.
      fingers.vertical(
        skin,
        [
          [-0.066, 0, 0.013, 0.028, 0.044],
          [-0.043, 0, 0.011, 0.035, 0.049],
          [-0.016, 0, 0.003, 0.034, 0.041],
          [0.016, 0, 0, 0.029, 0.03],
        ],
        10
      )
      for (let j = 0; j < 4; j++) {
        const z = 0.042 - j * 0.02,
          length = [0.05, 0.056, 0.052, 0.041][j]
        fingers.tube(
          skin,
          [
            [0, -0.049, z],
            [-side * 0.003, -0.064, z],
            [-side * 0.012, -0.057 - length * 0.77, z],
            [-side * 0.027, -0.059 - length, z + 0.001],
          ],
          [0.0125, 0.0115, 0.0105, 0.008],
          7
        )
        fingers.ball(skin, -side * 0.027, -0.059 - length, z + 0.001, 0.008, 0.008, 0.009)
      }
    } else
      fingers.vertical(
        skin,
        [
          [-0.101, 0, 0.017, 0.017, 0.027],
          [-0.081, 0, 0.019, 0.033, 0.047],
          [-0.043, 0, 0.011, 0.037, 0.046],
          [0.02, 0, -0.001, 0.03, 0.032],
        ],
        low ? 6 : 10
      )
    fingers.tube(
      skin,
      [
        [-side * 0.018, -0.013, 0.021],
        [-side * 0.038, -0.038, 0.032],
        [-side * 0.033, -0.069, 0.028],
      ],
      [0.018, 0.017, 0.012]
    )
    if (side === 1) hand = link(palm, 0, -0.054, 0.046)
    if (krit && side === -1) {
      freeHand = link(palm, 0, -0.054, 0.046)
      cane = link(palm, 0, -0.068, 0.032)
      let stick = shape(cane, low)
      cane.visible = false
      stick.tube(
        black,
        [
          [0, 0.096, 0],
          [0, -0.142, 0],
        ],
        0.016
      )
      stick.tube(
        0xfffbdf,
        [
          [0, -0.13, 0],
          [0, -1.039, 0],
        ],
        0.011
      )
      stick.tube(
        0xbe3923,
        [
          [0, -1.039, 0],
          [0, -1.227, 0],
        ],
        0.012
      )
      for (let k = 1; k <= 4; k++)
        stick.tube(
          0x83888b,
          [
            [0, -0.244 * k, 0],
            [0, -0.244 * k - 0.018, 0],
          ],
          0.013
        )
      stick.ball(0xecece6, 0, -1.233, 0, 0.022)
      stick.finish()
    }
    if (krit) {
      sleeve.block(shadow, side * 0.071, -0.093, 0, 0.012, 0.096, 0.089)
      sleeve.ball(0xeab858, side * 0.078, -0.088, 0, 0.008, 0.029, 0.029, 8)
      sleeve.block(0x344557, 0, -0.254, 0, 0.13, 0.05, 0.143)
      if (side === 1) cuff.block(black, 0, -0.241, 0, 0.097, 0.032, 0.103)
    }
    sleeve.finish()
    cuff.finish()
    fingers.finish()
    arms.push({ side, arm, fore, palm })
  }
  // Solve the handler's arm in torso space, keeping the elbow to the outside.
  // The palm anchor reaches an animated muzzle, ear or another hand.
  const reachTarget = V(),
    pole = V(),
    upperDir = V(),
    lowerDir = V()
  const armGoal = new T.Quaternion(),
    foreGoal = new T.Quaternion()
  function touch(worldPoint, weight = 1) {
    if (weight <= 0) return
    const { arm, fore, palm } = arms[1]
    torso.worldToLocal(reachTarget.copy(worldPoint))
    reachTarget.sub(arm.position)
    const length = reachTarget.length()
    if (length < 0.0001) return
    const foreLength = 0.291 + Math.hypot(0.054, 0.046)
    const span = Math.min(0.284 + foreLength - 0.001, Math.max(0.083, length))
    const along = (0.284 * 0.284 + span * span - foreLength * foreLength) / (2 * span)
    const bend = Math.sqrt(Math.max(0, 0.284 * 0.284 - along * along))
    reachTarget.normalize()
    pole.set(0.51, -0.88, -0.54)
    pole.addScaledVector(reachTarget, -pole.dot(reachTarget)).normalize()
    upperDir.copy(reachTarget).multiplyScalar(along).addScaledVector(pole, bend)
    lowerDir.copy(reachTarget).multiplyScalar(span).sub(upperDir)
    armGoal.setFromUnitVectors(down, upperDir.normalize())
    foreGoal.setFromUnitVectors(down, lowerDir.normalize())
    arm.quaternion.slerp(armGoal, weight)
    fore.quaternion.slerp(foreGoal.premultiply(armGoal.invert()), weight)
    palm.rotation.x = mix(palm.rotation.x, Math.atan2(0.046, 0.054), weight)
  }
  let phase = 0,
    prev = 0,
    bow = 0,
    pet = 0,
    comfort = 0,
    sink = 0,
    protect = 0
  let floating = false,
    signal = 0
  const down = V(0, -1, 0),
    path = V(),
    elbow = new T.Quaternion()
  // Center the life ring at local y=1.09. Elbows rest on the two outer
  // shoulders of the ring, wrists on the front. A wave frees only one hand.
  function afloat(t, dt, speed, wave) {
    const kick = t * 4.65,
      sway = sin(t * 2.31),
      drift = unit(speed / 4.5)
    signal = floating ? mix(signal, +wave, 1 - Math.exp(-8 * dt)) : +wave
    floating = true
    torso.position.y = 0.875 + 0.006 * sin(kick)
    torso.rotation.set(0.017 + 0.02 * sin(t * 2.51), 0.06 * sway, 0.024 * sin(t * 3.51) - 0.033 * signal)
    head.rotation.set(-0.047 + 0.06 * sin(t * 2.18) - 0.04 * signal, 0.22 * cos(t * 1.24), 0.041 * sway)
    pack.rotation.x = 0.025 * sin(kick)
    ponytail.rotation.set(0.052 * sin(kick), 0, -0.078 * sway)
    for (const { side, thigh, calf, foot } of legs) {
      thigh.position.y = 0.854
      thigh.rotation.x = -0.38 + 0.34 * side * sin(kick) + 0.41 * drift
      calf.rotation.x = 0.74 - 0.31 * side * sin(kick - 0.8)
      foot.rotation.x = 0.49 + 0.16 * side * cos(kick)
    }
    for (const { side, arm, fore, palm } of arms) {
      const up = side === 1 ? signal : 0,
        shake = sin(7.6 * t)
      path.set(side * (0.69 + 0.055 * up), -0.182 + 0.781 * up, 0.7 - 0.41 * up).normalize()
      arm.quaternion.setFromUnitVectors(down, path)
      path.set(side * mix(-0.765, 0.083 + 0.49 * shake, up), -0.103 + 1.067 * up, 0.63 - 0.37 * up).normalize()
      elbow.copy(arm.quaternion).invert()
      fore.quaternion.setFromUnitVectors(down, path).premultiply(elbow)
      palm.rotation.set(0.12 + 0.085 * up, 0, up * 0.21 * sin(7.6 * t - 0.6))
    }
    if (cane) cane.visible = false
  }
  function update(t, speed = 0, action = 'idle') {
    const dt = Math.min(0.1, Math.abs(t - prev))
    prev = t
    if (who) {
      const open = mouthOpen(who)
      eyes.visible = !krit || !wrap.visible
      eyes.scale.y = action === 'faint' ? 0.07 : 1 - blink(t, krit ? 0.3 : 1.91) * 0.93
      lips.scale.y = mix(lips.scale.y, 0.33 + open * 1.14, unit(22 * dt))
      lips.position.y = 0.042 - 0.005 * open
      lips.scale.x = 1 + 0.12 * open
      if (grin) {
        grin.visible =
          !wrap.visible && (action === 'pet' || action === 'offer' || cane.visible) && lips.scale.y < 0.43
        lips.visible = !grin.visible
      }
    }
    if (action === 'float' || action === 'floatWave') {
      bow = pet = comfort = 0
      afloat(t, dt, speed, action === 'floatWave')
      return
    }
    if (floating) {
      floating = false
      for (const { arm, fore, palm } of arms) {
        arm.rotation.set(0, 0, 0)
        fore.rotation.set(0, 0, 0)
        palm.rotation.set(0, 0, 0)
      }
      if (cane) cane.visible = false
    }
    const move = unit(speed * 2.1),
      run = unit((speed - 1.6) * 0.56),
      unsteady = variant === 'wanderer' || action === 'stumble'
    const length = mix(1.24, 2.15, run)
    phase = (phase + (speed * dt) / length) % 1
    const step = sin(phase * tau) * move,
      sway = sin(phase * tau + 0.4) * move
    bow = mix(bow, action === 'pet' || action === 'comfort' || action === 'sit' ? 1 : 0, unit(5 * dt))
    pet = mix(pet, krit && (action === 'pet' || action === 'comfort') ? 1 : 0, unit(6 * dt))
    comfort = mix(comfort, +(action === 'comfort'), unit(6 * dt))
    sink = mix(sink, +(action === 'faint'), unit(5 * dt))
    protect = mix(protect, +(action === 'shield'), unit(8 * dt))
    let bodyY = 0.853 - 0.461 * sink - 0.033 * move - 0.202 * bow - 0.021 * move * cos(phase * tau * 2)
    torso.position.y = bodyY + 0.021 + 0.003 * sin(t * 2.12)
    torso.rotation.y = 0.12 * sway
    torso.rotation.z = -0.037 * step + (unsteady ? 0.17 * sin(t * 3.5) : 0)
    torso.rotation.x = 0.032 + 0.7 * sink + 0.08 * protect + 0.13 * run + 0.64 * bow + (unsteady ? 0.26 : 0)
    head.rotation.x = 0.041 + 0.48 * sink + 0.038 * sin(t * 1.64) - run * 0.075 + bow * 0.38
    head.rotation.y = 0.12 * cos(1.31 * t) - 0.1 * sway + (unsteady ? 0.37 * sin(t * 2) : 0)
    head.rotation.z = unsteady ? 0.31 : 0
    const seated = action === 'seated'
    if (seated) {
      bodyY = 0.529
      torso.position.y = bodyY + 0.02 + 0.002 * sin(t * 2.12)
      torso.rotation.x = 0.115
      head.rotation.x += 0.23
      head.rotation.y += 0.55
    }
    if (action === 'weak' || action === 'duck') {
      torso.rotation.x += action === 'duck' ? 1.06 : 0.38
      head.rotation.x += 0.34
    }
    if (action === 'offer') head.rotation.x += 0.29
    ponytail.rotation.z = 0.25 * step + 0.04 * sin(3 * t)
    ponytail.rotation.x = 0.07 * sin(t * 3.2) + 0.17 * cos(phase * tau * 2) * move - 0.5 * bow
    pack.rotation.x = 0.031 * step
    const duty = 0.54 - 0.17 * run
    for (let { side, thigh, calf, foot } of legs) {
      let [reach, rise] = stride(
        phase + (side === 1 ? 0.5 : 0),
        duty,
        move * duty * length * 0.5,
        move * (0.113 + 0.143 * run)
      )
      thigh.position.y = bodyY
      if (seated) {
        thigh.rotation.set(-1.436, 0, side * 0.081)
        calf.rotation.set(1.417, 0, 0)
        foot.rotation.x = 0.019
        continue
      }
      foot.rotation.x = bend(
        thigh,
        calf,
        bodyY - 0.078 - rise,
        reach + 0.09 * side * bow - 0.22 * sink + 0.17 * side * protect,
        0.394,
        0.394,
        1
      )
    }
    for (let { side, arm, fore, palm } of arms) {
      arm.rotation.y = fore.rotation.y = 0
      const wave = action === 'wave'
      arm.rotation.z = side * (0.116 + 0.038 * move + (wave ? 1.71 : 0))
      arm.rotation.x = wave
        ? -0.17
        : krit
          ? side === 1
            ? -0.12 + 0.08 * step
            : 0.043 - 0.033 * step
          : side * 0.43 * step
      fore.rotation.x = wave ? -1.47 : krit ? (side === 1 ? -0.65 - 0.19 * bow : -0.85) : -0.18 - 0.5 * run
      fore.rotation.z = wave ? 0.24 * sin(8 * t) : -side * 0.066
      palm.rotation.x = 0.13
      if (unsteady) {
        arm.rotation.x = -1.05 + side * 0.39 + 0.22 * sin(t * 4.2 + side)
        fore.rotation.x = -0.23 + 0.115 * sin(t * 6 + side)
        palm.rotation.x = 0.62
      }
      if (variant === 'thief' && action === 'threat' && side === 1) {
        arm.rotation.x = -1.2
        fore.rotation.x = -0.46
      }
      if (action === 'pet' || action === 'comfort') {
        arm.rotation.x = -0.16
        fore.rotation.x = -0.52
      }
      if (krit && side === 1) {
        // The leash hand strokes Mochi behind the ear as Krit crouches.
        arm.rotation.x = mix(arm.rotation.x, -0.035 + 0.1 * sin(7 * t) - 0.115 * comfort, pet)
        arm.rotation.z = mix(arm.rotation.z, 0.055, pet)
        fore.rotation.x = mix(fore.rotation.x, -2.19 + 0.06 * sin(7 * t + 0.6) + 0.81 * comfort, pet)
        fore.rotation.y = -0.33 * pet
        fore.rotation.z = mix(fore.rotation.z, -0.375, pet)
        palm.rotation.x += 0.36 * pet
      }
      if (action === 'reach' && side === 1) {
        arm.rotation.x = -1.26
        fore.rotation.x = -0.45
      }
      if (action === 'offer' && side === 1) {
        arm.rotation.x = -0.72
        fore.rotation.x = -0.63
      }
      if (protect > 0.001) {
        arm.rotation.z = mix(arm.rotation.z, side === 1 ? 0.65 : -1.06, protect)
        arm.rotation.x = mix(arm.rotation.x, side === 1 ? -1.21 : -0.23, protect)
        fore.rotation.x = mix(fore.rotation.x, side === 1 ? -0.81 : -0.67, protect)
      }
      if (action === 'faint') {
        arm.rotation.x = -0.52
        fore.rotation.x = -0.35
        arm.rotation.z = side * 0.25
      }
      if (action === 'weak') {
        arm.rotation.x = -0.31
        fore.rotation.x = side === 1 ? -0.51 : -1.91
      }
      if (action === 'sit') {
        arm.rotation.x = -0.86
        fore.rotation.x = -1.93
        arm.rotation.z = 0.16 * side
      }
    }
    if (cane) {
      const wr = new T.Vector3(),
        origin = new T.Vector3()
      cane.getWorldPosition(wr)
      root.getWorldPosition(origin)
      const drop = unit((wr.y - origin.y - 0.018) / 1.233)
      const swing = 0.31 * sin(phase * tau + 0.7) * move
      let dir = V(sin(swing) * Math.sqrt(1 - drop * drop), -drop, cos(swing) * Math.sqrt(1 - drop * drop))
      dir.applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
      dir.applyQuaternion(cane.parent.getWorldQuaternion(new T.Quaternion()).invert())
      cane.quaternion.setFromUnitVectors(V(0, -1, 0), dir.normalize())
    }
  }
  update(0)
  return { root, hand, freeHand, touch, update, wrap, head, cane, radio, pack, torso, arms, legs, ponytail }
}
