// The officer is often only an arm's length from the lens. The cheeks,
// brow and eyelids share this surface so the silhouette holds in profile.
const sides = [-1, 1]
const section = [
  [-0.005, 0, 0.066, 0.022, 0.025, 0x945638],
  [0.001, 0, 0.057, 0.035, 0.043, 0xab6a47],
  [0.009, 0, 0.047, 0.046, 0.057, 0xb3714c],
  [0.016, 0, 0.033, 0.055, 0.071, 0xb97550],
  [0.026, 0, 0.021, 0.063, 0.081, 0xba7650],
  [0.033, 0, 0.018, 0.067, 0.087],
  [0.041, 0, 0.015, 0.069, 0.091],
  [0.051, 0, 0.013, 0.072, 0.093],
  [0.06, 0, 0.009, 0.074, 0.096],
  [0.071, 0, 0.007, 0.076, 0.097, 0xcd8056],
  [0.082, 0, 0.004, 0.079, 0.099, 0xd0845b],
  [0.091, 0, 0.002, 0.08, 0.099],
  [0.098, 0, 0.001, 0.081, 0.098],
  [0.105, 0, 0, 0.081, 0.099],
  [0.113, 0, -0.001, 0.082, 0.103],
  [0.12, 0, -0.002, 0.082, 0.104, 0xd38962],
  [0.129, 0, -0.003, 0.082, 0.104],
  [0.144, 0, -0.004, 0.082, 0.103],
  [0.163, 0, -0.007, 0.081, 0.101],
  [0.182, 0, -0.009, 0.076, 0.089],
  [0.209, 0, -0.012, 0.06, 0.063],
  [0.226, 0, -0.015, 0.02, 0.021],
]
const curve = (value, delta, width) => Math.exp(-(((value - delta) / width) ** 2))
const hollow = (x, y) => curve(x, 0.032, 0.021) * curve(y, 0.096, 0.015)
function sculpt(x, y, z) {
  if (z < 0.033) return [x, y, z]
  const d = Math.abs(x)
  const cheek = curve(d, 0.044, 0.022) * curve(y, 0.075, 0.019)
  const chin = curve(d, 0.0, 0.021) * curve(y, 0.012, 0.01)
  const ridge = curve(d, 0.034, 0.026) * curve(y, 0.115, 0.009)
  return [x, y, z + 0.006 * cheek + 0.002 * chin - 0.002 * hollow(d, y) + 0.005 * ridge]
}
// Intersect at the same latitude as the geometry to place the lids and brows.
function front(x, y) {
  let k = 1
  while (k < section.length - 1 && section[k][0] < y) k++
  const a = section[k - 1],
    b = section[k],
    t = (y - a[0]) / (b[0] - a[0])
  const at = (i) => a[i] + (b[i] - a[i]) * t
  const z = at(2) + at(4) * Math.max(0, 1 - (Math.abs(x) / at(3)) ** 2.24) ** (1 / 2.24)
  return sculpt(x, y, z)[2]
}

function features(b, skin, n) {
  b.vertical(
    skin,
    section,
    n,
    0.893,
    (k, x, z) => {
      const [y, , , w] = section[k],
        d = Math.abs(x * w)
      return (
        0.81 +
        0.18 * z -
        0.23 * hollow(d, y) -
        0.14 * curve(y, 0.058, 0.006) * curve(d, 0.003, 0.019) +
        0.05 * curve(y, 0.077, 0.028)
      )
    },
    sculpt
  )
  // Blended bridge, wings of the nose, and a warm, rounded tip.
  b.vertical(
    skin,
    [
      [0.058, 0, 0.104, 0.004, 0.004, 0x81462e],
      [0.061, 0, 0.106, 0.009, 0.008, 0x945134],
      [0.064, 0, 0.108, 0.012, 0.011, 0xab6240],
      [0.069, 0, 0.108, 0.012, 0.015, 0xc5784d],
      [0.074, 0, 0.107, 0.011, 0.016, 0xd5895c],
      [0.078, 0, 0.104, 0.009, 0.015],
      [0.093, 0, 0.098, 0.008, 0.014],
      [0.105, 0, 0.096, 0.009, 0.01],
      [0.118, 0, 0.093, 0.012, 0.008],
    ],
    16,
    0.93
  )
  for (const i of sides) {
    b.ball(0xc57750, 0.011 * i, 0.066, 0.106, 0.0062, 0.005, 0.007, 12)
    b.ball(0x6a3a29, 0.01 * i, 0.063, 0.111, 0.0031, 0.0018, 0.002, 10)
    b.ball(0xc27b53, i * 0.081, 0.077, 0.016, 0.013, 0.023, 0.015, 12)
    b.ball(0x9b543d, i * 0.087, 0.077, 0.025, 0.007, 0.014, 0.006, 12)
    b.tube(
      0xd5885e,
      [
        [0.082 * i, 0.063, 0.024],
        [0.09 * i, 0.068, 0.028],
        [0.095 * i, 0.083, 0.028],
        [0.093 * i, 0.093, 0.025],
        [0.088 * i, 0.097, 0.025],
        [0.083 * i, 0.095, 0.029],
        [0.081 * i, 0.085, 0.033],
      ],
      [0.003, 0.004, 0.003, 0.004, 0.004, 0.005, 0.002]
    )
    b.ball(0xca7e55, 0.084 * i, 0.071, 0.029, 0.004, 0.006, 0.004, 10)
  }
}

function eyes(b, g, iris, arch) {
  for (const i of sides) {
    const at = (x, y, p) => [i * x, y - 0.094, front(x, y) + p]
    const skinLine = (x, y, p = 0) => [i * x, y, front(x, y) + p]
    // Build the white of each eye alongside the lid and curve it to the cheek.
    const upper = [],
      lower = [],
      edge = [],
      lift = [],
      center = [],
      radius = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        s = Math.sin(Math.PI * t),
        x = 0.0165 + 0.0325 * t
      const y = 0.092 + 0.004 * t + 0.00045 * i
      const top = y + 0.0069 * s,
        base = y - 0.0052 * s
      upper.push(at(x, top, 0.0019 + 0.001 * s))
      lower.push(at(x, base, 0.0015 + 0.0004 * s))
      edge.push(skinLine(x, top + 0.004, 0.0007))
      lift.push(skinLine(x, base - 0.004, 0.00025))
      center.push(at(x, y + 0.0007 * s, 0.00055))
      radius.push(0.0006 + 0.0056 * s)
    }
    g.tube(0xf8ddbd, center, radius, 12)
    g.tube(
      0x351f1a,
      upper,
      radius.map((v) => v * 0.255 + 0.00034),
      7
    )
    g.tube(
      0x995337,
      lower,
      radius.map((v) => v * 0.217 + 0.00034),
      6
    )
    b.tube(
      0xa25d42,
      edge,
      radius.map((v) => v * 0.12 + 0.0001),
      5
    )
    b.tube(
      0xc37a55,
      lift,
      radius.map((v) => v * 0.15 + 0.0001),
      5
    )
    const x = 0.033 * i,
      y = 0.0006 + i * 0.00045,
      z = front(x, 0.094)
    iris.ball(0x38211a, x, y, z + 0.005, 0.0073, 0.0067, 0.0036, 16)
    iris.ball(0x784326, x, y - 0.0005, z + 0.0058, 0.0056, 0.0056, 0.0031, 12)
    iris.ball(0x211917, x, y + 0.0001, z + 0.0073, 0.0041, 0.0048, 0.0024, 12)
    iris.ball(0xfff4d4, x - 0.002, y + 0.0022, z + 0.0095, 0.00155, 0.00154, 0.00077, 9)
    iris.ball(0xeba266, x + 0.0021, y - 0.0024, z + 0.0094, 0.00076, 0.0008, 0.0004, 7)
    const brow = [
      [0.013, 0.115],
      [0.02, 0.116],
      [0.029, 0.1168],
      [0.04, 0.117],
      [0.05, 0.116],
      [0.057, 0.113],
      [0.063, 0.11],
    ]
    arch.tube(
      0x32241f,
      brow.map(([x, y]) => skinLine(x, y + (i === 1 ? 0.0007 : 0), 0.0008)),
      [0.0018, 0.003, 0.0036, 0.0035, 0.0027, 0.0019, 0.0004]
    )
    arch.tube(
      0x211919,
      brow.map(([x, y]) => skinLine(x, y + 0.001, 0.0023)),
      [0.0006, 0.0017, 0.002, 0.002, 0.0014, 0.001, 0.0003]
    )
  }
}
function mouth(lip, grin) {
  const shape = (b, smile) => {
    let border = [],
      bottom = [],
      join = []
    for (let k = 0; k <= 12; k++) {
      const t = (k - 6) / 6,
        x = t * (smile ? 0.026 : 0.023)
      const y = smile ? -0.002 + 0.008 * t * t + 0.0016 * t : -0.001 + 0.00065 * t * t
      const z = front(x, 0.041 + y)
      border.push([x, y + 0.0023 + 0.00092 * Math.sin(Math.abs(t) * Math.PI * 2), z + 0.0008])
      bottom.push([x, y - 0.0028, z + 0.001])
      join.push([x, y, z + 0.0025])
    }
    const r = (k) => join.map((q, j) => 0.00055 + k * Math.sin((j * Math.PI) / 12))
    b.tube(0x9d5344, border, r(0.00208))
    b.tube(0xbc6855, bottom, r(0.00248))
    b.tube(0x4b2520, join, r(smile ? 0.001 : 0.0024))
    for (let i of sides)
      b.ball(
        0x884335,
        i * (smile ? 0.026 : 0.023),
        smile ? 0.006 + 0.0016 * i : 0,
        front(0.023, 0.041),
        0.0018,
        0.0013,
        0.0014,
        8
      )
  }
  shape(lip, false)
  shape(grin, true)
}

function cut(b, low, ink) {
  const n = low ? 14 : 32
  b.vertical(
    ink,
    [
      [0.019, 0, -0.054, 0.046, 0.037, 0x4a342d],
      [0.036, 0, -0.056, 0.064, 0.045, 0x3b2824],
      [0.07, 0, -0.043, 0.079, 0.064, 0x322520],
      [0.105, 0, -0.028, 0.086, 0.083, 0x291f1d],
      [0.137, 0, -0.023, 0.089, 0.093],
      [0.152, 0, -0.013, 0.09, 0.105],
      [0.17, 0, -0.009, 0.092, 0.111],
      [0.197, 0.001, -0.009, 0.088, 0.106],
      [0.223, 0.007, -0.006, 0.074, 0.083],
      [0.234, 0.013, -0.002, 0.046, 0.062],
      [0.238, 0.01, -0.005, 0.027, 0.025],
    ],
    n,
    0.94,
    (k, x, z) => 0.97 + 0.16 * Math.sin(41 * x + 13 * z + k * 0.36)
  )
  // The part runs diagonally from one temple, with a short loose fringe.
  for (let i of sides) {
    b.tube(
      0x30221c,
      [
        [0.068 * i, 0.158, 0.061],
        [0.074 * i, 0.138, 0.052],
        [0.078 * i, 0.115, 0.038],
        [0.08 * i, 0.083, 0.032],
      ],
      [0.016, 0.013, 0.008, 0.004],
      9
    )
    for (let j = 0; j < (low ? 4 : 9); j++) {
      const v = j / 10 + 0.018 * Math.sin(7 * j)
      b.tube(
        j % 3 ? 0x231c19 : 0x2a201b,
        [
          [0.079 * i, 0.089 + v * 0.076, -0.022],
          [i * (0.078 + 0.005 * Math.sin(v * 3)), 0.115 + 0.067 * v, 0.005],
          [i * 0.074, 0.119 + v * 0.064, 0.052],
          [i * 0.064, 0.143 + v * 0.047, 0.08],
        ],
        [0.002, 0.003, 0.004, 0.0009],
        5
      )
    }
  }
  for (let j = 0; j < 17; j++) {
    const f = (j - 8) / 8,
      x = 0.076 * f,
      u = f * f
    const dir = j < 4 ? -0.011 : 0.026
    const height = 0.005 * Math.sin(2.4 * j) + 0.005 * Math.cos(j)
    const path = [
      [x + dir * 0.24, 0.225 - 0.043 * u, -0.066 + 0.032 * u],
      [x + dir * 0.48, 0.238 - 0.044 * u + 0.003 * Math.cos(j), 0.004],
      [x + dir * 0.46, 0.236 - 0.039 * u, 0.038 - 0.016 * u],
      [x + dir * 0.4, 0.225 - 0.041 * u + 0.003 * Math.sin(j), 0.063 - 0.026 * u],
      [x + dir * 0.24, 0.213 - 0.028 * u, 0.081 - 0.021 * u],
      [x, 0.19 - 0.021 * u, 0.096 - 0.021 * u],
      [x - dir * 0.25, 0.171 - 0.016 * u + height, 0.1 - 0.023 * u],
      [x - dir * 0.55, 0.157 - 0.013 * u + height + 0.007 * Math.sin(2 * j), 0.099 - 0.026 * u],
    ]
    b.tube(
      [0x281d1a, 0x231916, 0x211a18, 0x30231d][j % 4],
      path,
      [0.005, 0.01, 0.012, 0.012, 0.011, 0.01, 0.005, 0.00045],
      7
    )
    if (!low)
      b.tube(
        0x49332b,
        path
          .slice(1)
          .map(([x, y, z], k) => [
            x + 0.003,
            y + [0.009, 0.01, 0.008, 0.007, 0.004, 0.002, 0][k],
            z + [0.002, 0.003, 0.008, 0.009, 0.009, 0.005, 0][k],
          ]),
        [0.0004, 0.0008, 0.0009, 0.0008, 0.0005, 0.0004, 0.0001],
        5
      )
  }
}

function bandages(b, low) {
  // Two slightly different bias angles keep the gauze wound all the way
  // around the hair. Follow the bridge of the nose and rise over the ears.
  const n = low ? 20 : 42
  for (let j = 0; j < 2; j++) {
    const y = 0.086 + j * 0.019,
      w = 0.095 + j * 0.002,
      h = 0.126 + j * 0.0023
    b.vertical(
      j ? 0xf1e9d5 : 0xe2d7c4,
      [
        [y - 0.014, 0, -0.004, w - 0.002, h - 0.001, 0xc3b6a4],
        [y - 0.012, 0, -0.004, w, h],
        [y - 0.009, 0, -0.004, w + 0.0005, h + 0.0009],
        [y - 0.007, 0, -0.004, w, h],
        [y + 0.003, 0, -0.004, w + 0.0003, h],
        [y + 0.012, 0, -0.004, w, h],
        [y + 0.014, 0, -0.004, w - 0.001, h - 0.001, 0xd7cbb8],
      ],
      n,
      0.965,
      (k, x, z) => 0.93 + 0.032 * Math.sin(8 * x + k * 5),
      (x, y, z) => [
        x,
        y + 0.022 * curve(z, 0.02, 0.055) + 0.009 * curve(z, -0.09, 0.08) + x * (j === 0 ? 0.037 : -0.036),
        z + 0.003 * curve(x, 0, 0.023) * +(z > 0.06),
      ]
    )
  }
  b.ball(0xccbea5, 0.034, 0.108, -0.122, 0.022, 0.02, 0.017, 12)
  b.tube(
    0xeee4cd,
    [
      [0.015, 0.107, -0.127],
      [0.027, 0.113, -0.135],
      [0.042, 0.108, -0.134],
      [0.05, 0.099, -0.123],
    ],
    [0.008, 0.011, 0.01, 0.008],
    8
  )
  // Broad folded ends with a flat edge, attached at the knot.
  for (const i of sides)
    b.vertical(
      i > 0 ? 0xd7cbb8 : 0xe3d8c1,
      [
        [0.011 + i * 0.016, 0.044 + i * 0.016, -0.111, 0.01, 0.003],
        [0.017 + i * 0.012, 0.044 + i * 0.016, -0.11, 0.011, 0.004],
        [0.053 + i * 0.007, 0.034 + i * 0.009, -0.112, 0.0115, 0.0045],
        [0.083, 0.042 + i * 0.005, -0.129, 0.011, 0.005],
        [0.106, 0.035, -0.129, 0.009, 0.006],
      ],
      10,
      0.65,
      (k, x, z) => 0.94 + 0.08 * x + 0.11 * Math.sin(k)
    )
}

export function handlerPortrait({ head, mask, lips, grin, gaze, iris, brows, skin, hair, low }) {
  features(head, skin, low ? 24 : 48)
  eyes(head, gaze, iris, brows)
  mouth(lips, grin)
  cut(head, low, hair)
  bandages(mask, low)
  for (const part of [head, mask, lips, grin, gaze, iris, brows]) part.finish()
}
