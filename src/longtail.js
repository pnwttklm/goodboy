// Local axes: the bow points down -Z, the waterline is Y=0, the deck is Y=.45.
// Static and animated parts are batched separately to keep the same model usable
// in the software renderer.
import * as T from 'three'

const V = T.Vector3,
  { sin, cos, PI } = Math,
  TAU = PI * 2
const wood = 0x9f512b,
  oak = 0x63301e,
  rim = 0x391c16,
  pine = 0xd68c49,
  teal = 0x137973,
  deep = 0x0e4c4c
const cream = 0xffe7ba,
  sun = 0xffb72e,
  orange = 0xfb5120,
  red = 0xb53526
const black = 0x212728,
  iron = 0x455255,
  steel = 0x9caca5,
  brass = 0xc28f49,
  hemp = 0xd2a462
const box = new T.BoxGeometry(),
  orb = new T.SphereGeometry(1, 7, 5)
const cylinder = new T.CylinderGeometry(1, 1, 1, 8, 1),
  slim = new T.CylinderGeometry(1, 1, 1, 5, 1)
const Y = new V(0, 1, 0)
function batch() {
  const pos = [],
    norm = [],
    rgb = [],
    tri = [],
    tints = new Map()
  const mat = new T.Matrix4(),
    nm = new T.Matrix3(),
    v = new V(),
    d = new V(),
    a = new V(),
    b = new V(),
    q = new T.Quaternion()
  function tint(c) {
    if (!tints.has(c)) tints.set(c, new T.Color(c))
    return tints.get(c)
  }
  function primitive(g, color, x, y, z, sx, sy, sz, orientation) {
    const base = pos.length / 3,
      m = tint(color),
      { position, normal } = g.attributes
    mat.compose(v.set(x, y, z), orientation, d.set(sx, sy, sz))
    nm.getNormalMatrix(mat)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mat)
      pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyNormalMatrix(nm)
      norm.push(v.x, v.y, v.z)
      rgb.push(m.r, m.g, m.b)
    }
    for (let i of g.index.array) tri.push(base + i)
  }
  function block(c, x, y, z, w, h, l, pitch = 0, yaw = 0, roll = 0) {
    primitive(box, c, x, y, z, w, h, l, q.setFromEuler(new T.Euler(pitch, yaw, roll)))
  }
  function bead(c, x, y, z, w, h = w, l = w) {
    primitive(orb, c, x, y, z, w, h, l, q.identity())
  }
  function line(c, start, end, r, h = 0) {
    a.set(...start)
    b.set(...end)
    d.subVectors(b, a)
    const len = d.length()
    if (len < 0.00001) return
    a.lerp(b, 0.5)
    if (h) {
      q.setFromUnitVectors(Y, d.normalize())
      primitive(box, c, a.x, a.y, a.z, r, len + 0.004, h, q)
    } else {
      q.setFromUnitVectors(Y, d.normalize())
      primitive(r < 0.027 ? slim : cylinder, c, a.x, a.y, a.z, r, len + 0.002, r, q)
    }
  }
  function path(c, pts, r) {
    for (let i = 1; i < pts.length; i++) line(c, pts[i - 1], pts[i], r)
  }
  function face(c, p0, p1, p2, p3, shade = 1) {
    const i = pos.length / 3,
      m = tint(c)
    a.set(...p1)
    b.set(...p2)
    v.set(...p0)
    a.sub(v).cross(b.sub(v)).normalize()
    for (const p of [p0, p1, p2, p3]) {
      pos.push(...p)
      norm.push(a.x, a.y, a.z)
      rgb.push(m.r * shade, m.g * shade, m.b * shade)
    }
    tri.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function finish(parent, name, material) {
    const g = new T.BufferGeometry()
    for (const [k, data] of [
      ['position', pos],
      ['normal', norm],
      ['color', rgb],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(data, 3))
    g.setIndex(tri)
    const mesh = new T.Mesh(
      g,
      material || new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 })
    )
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = !material
    parent.add(mesh)
    return mesh
  }
  return { face, block, bead, line, path, finish }
}

// Each station stores Z, half beam and height of the gunwale. The pinched
// rising bow and the broader, square transom have different cross sections.
const stations = [
  [-3.62, 0.064, 1.22],
  [-3.48, 0.186, 1.051],
  [-3.21, 0.39, 0.907],
  [-2.84, 0.637, 0.787],
  [-2.46, 0.83, 0.721],
  [-2, 0.995, 0.68],
  [-1.48, 1.117, 0.655],
  [-0.82, 1.199, 0.645],
  [0, 1.242, 0.647],
  [0.86, 1.249, 0.658],
  [1.64, 1.21, 0.68],
  [2.34, 1.147, 0.703],
  [2.97, 1.062, 0.757],
  [3.46, 0.959, 0.8],
]
function section(z) {
  let i = 1
  while (i < stations.length - 1 && stations[i][0] < z) i++
  const [za, wa, ha] = stations[i - 1],
    [zb, wb, hb] = stations[i],
    u = (z - za) / (zb - za)
  return [z, wa + (wb - wa) * u, ha + (hb - ha) * u]
}
function hull(g, low) {
  const { face, block, line, bead, path } = g
  const stripes = [
    [-0.93, 0.5, rim],
    [-0.705, 0.765, oak],
    [-0.635, 0.816, red],
    [-0.592, 0.843, sun],
    [-0.55, 0.864, cream],
    [-0.433, 0.914, teal],
    [-0.388, 0.934, deep],
    [-0.351, 0.94, sun],
    [-0.27, 0.951, red],
    [-0.237, 0.96, cream],
    [-0.12, 0.988, wood],
    [-0.085, 0.994, brass],
    [-0.053, 1, deep],
    [0, 1.009, rim],
  ]
  const rail = (st, k, y = 0, w = 1) => [k * st[1] * w, st[2] + y, st[0]]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    for (const k of [-1, 1]) {
      for (let j = 1; j < stripes.length; j++) {
        const [y, w, c] = stripes[j],
          [yy, ww] = stripes[j - 1]
        const points = [rail(a, k, yy, ww), rail(a, k, y, w), rail(b, k, y, w), rail(b, k, yy, ww)]
        if (k < 0) points.reverse()
        face(c, ...points, 0.93 + 0.07 * sin(i * 0.69 + j * 0.48))
      }
      face(pine, rail(a, k), rail(b, k), rail(b, k, 0, 0.918), rail(a, k, 0, 0.918))
      face(
        wood,
        rail(a, k, 0, 0.918),
        rail(b, k, 0, 0.918),
        [k * b[1] * 0.918, 0.43, b[0]],
        [k * a[1] * 0.918, 0.43, a[0]]
      )
      line(0xbc6c3c, rail(a, k, 0.006, 0.973), rail(b, k, 0.006, 0.973), 0.027)
      // Brass heads, ribs and the under-gunwale stringer.
      if (!low || i % 2) bead(brass, k * b[1], b[2] - 0.053, b[0], 0.019)
      block(oak, k * b[1] * 0.919, (b[2] + 0.439) * 0.5, b[0], 0.052, b[2] - 0.438, 0.068)
    }
    face(oak, rail(a, -1, -0.93, 0.5), rail(a, 1, -0.93, 0.5), rail(b, 1, -0.93, 0.5), rail(b, -1, -0.93, 0.5))
  }
  for (const end of [stations[0], stations.at(-1)]) {
    for (let i = 1; i < stripes.length; i++) {
      const [y, w, c] = stripes[i],
        [yy, ww] = stripes[i - 1]
      face(c, rail(end, -1, yy, ww), rail(end, 1, yy, ww), rail(end, 1, y, w), rail(end, -1, y, w))
    }
  }
  // Curved teak deck cut to the hull. Dark gaps are backed by the subfloor.
  const shades = [0xb76a35, 0x98582f, 0xbc7545, 0xa86134, 0xc17c49, 0xae6434, 0xce8a50]
  for (let i = 1; i < stations.length; i++) {
    const [a, aw] = stations[i - 1],
      [b, bw] = stations[i]
    face(rim, [-aw * 0.94, 0.432, a], [-bw * 0.94, 0.432, b], [bw * 0.94, 0.432, b], [aw * 0.94, 0.432, a])
    for (let j = -6; j < 6; j++) {
      const u = j * 0.154 + 0.003,
        v = (j + 1) * 0.154 - 0.003
      face(shades[(j + 7) % 7], [u * aw, 0.45, a], [u * bw, 0.45, b], [v * bw, 0.45, b], [v * aw, 0.45, a])
      if (!low && i > 3 && i < 13) {
        const p = u + 0.038 + sin(i * 13 + j) * 0.026
        face(
          0x7c3b22,
          [p * aw, 0.451, a],
          [(p + 0.004) * bw, 0.451, b],
          [(p + 0.007) * bw, 0.451, b],
          [(p + 0.01) * aw, 0.451, a]
        )
      }
    }
  }
  for (const k of [-1, 1]) {
    for (const z of [-1.14, 0.29, 1.54, 2.59]) {
      const [, w, h] = section(z),
        x = k * w
      // Cleats and ropes securing painted liferings on the outside.
      block(brass, x * 0.947, h + 0.05, z, 0.048, 0.064, 0.072)
      block(iron, x * 0.947, h + 0.088, z, 0.05, 0.036, 0.22)
      if (z === 0.29 || z === 2.59) continue
      const cx = x + k * 0.04,
        cy = 0.377
      for (const offset of [-0.132, 0.132])
        line(hemp, [x * 0.947, h + 0.086, z], [cx, cy + 0.15, z + offset], 0.018)
      // Rounded tube with four white reflective patches.
      const ringPoint = (u, v) => [
        cx + 0.064 * cos(v),
        cy + (0.207 + 0.064 * sin(v)) * cos(u),
        z + (0.207 + 0.064 * sin(v)) * sin(u),
      ]
      const slices = low ? 16 : 24,
        n = low ? 5 : 8
      for (let i = 0; i < slices; i++)
        for (let j = 0; j < n; j++) {
          const a = (TAU * i) / slices,
            b = (TAU * (i + 1)) / slices,
            c = (TAU * j) / n,
            d = (TAU * (j + 1)) / n
          face(
            i % (slices / 4) < slices / 16 ? cream : orange,
            ringPoint(a, c),
            ringPoint(b, c),
            ringPoint(b, d),
            ringPoint(a, d),
            0.89 + 0.11 * cos(c)
          )
        }
    }
    // A short rope railing leaves the passenger boarding area open.
    for (const z of [0.88, 1.99, 2.89]) {
      const [, w, h] = section(z)
      line(steel, [k * w * 0.955, h, z], [k * w * 0.955, 1.08, z], 0.023)
      bead(brass, k * w * 0.955, 1.08, z, 0.038)
    }
    for (const [za, zb] of [
      [0.88, 1.99],
      [1.99, 2.89],
    ]) {
      const pts = []
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          z = za + t * (zb - za)
        pts.push([k * section(z)[1] * 0.955, 1.069 - 0.125 * sin(PI * t), z])
      }
      path(hemp, pts, 0.014)
    }
  }
  block(wood, 0, 0.617, 3.395, 1.909, 0.359, 0.115)
  block(pine, 0, 0.804, 3.402, 1.981, 0.059, 0.141)
  // Rope coil at the very front of the deck.
  const coil = []
  for (let i = 0; i <= (low ? 25 : 49); i++) {
    const v = i / (low ? 25 : 49),
      a = v * TAU * 3.4,
      r = 0.063 + 0.141 * v
    coil.push([r * cos(a), 0.468 + 0.006 * v, -2.965 + r * sin(a)])
  }
  path(hemp, coil, 0.017)
}
function bow(g, low) {
  const { block, path, bead } = g
  path(
    oak,
    [
      [0, 0.31, -3.33],
      [0, 0.66, -3.54],
      [0, 1.16, -3.64],
      [0, 1.69, -3.808],
      [0, 1.873, -3.926],
    ],
    0.105
  )
  block(pine, 0, 1.68, -3.8, 0.193, 0.409, 0.147, -0.38)
  block(0x35221b, 0, 1.872, -3.909, 0.235, 0.092, 0.177, -0.38)
  block(brass, 0, 1.916, -3.923, 0.258, 0.044, 0.191, -0.38)
  const cloth = [teal, 0xe94773, 0xffbd18, 0xeb3c28, 0x56cc87, cream, orange]
  for (let i = 0; i < cloth.length; i++) {
    const y = 1.106 + i * 0.081,
      z = -3.63 - i * 0.025
    block(cloth[i], 0, y, z, 0.276, 0.091, 0.267, -0.305, 0.08 * sin(i * 8), 0.065 * cos(i * 1.17))
    bead(cloth[i], 0.115, y, z + 0.104, 0.063, 0.052, 0.076)
  }
  // Brass bells and strands of marigold blossoms.
  for (const side of [-1, 1]) {
    const n = low ? 11 : 19
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = side * (0.089 + 0.28 * t),
        y = 1.547 - 0.648 * t - 0.23 * sin(t * PI),
        z = -3.744 + 0.564 * t
      bead(i % 6 === 0 ? cream : i % 2 ? 0xff9212 : 0xffc250, x, y, z, 0.049, 0.049, 0.05)
    }
    bead(brass, 0.37 * side, 0.823, -3.18, 0.045, 0.073, 0.049)
    block(sun, 0.37 * side, 0.749, -3.18, 0.116, 0.029, 0.097)
  }
}
function canopy(g, glow, haze) {
  const { line, block, face, path, bead } = g
  for (const k of [-1, 1]) {
    line(steel, [k * 1.108, 0.643, 1.02], [k * 1.014, 2.458, 1.02], 0.029)
    line(steel, [k * 0.905, 0.694, 3.118], [k * 1.014, 2.458, 3.118], 0.029)
    line(brass, [k * 1.01, 2.44, 0.923], [k * 1.01, 2.44, 3.245], 0.036)
    for (const z of [1.02, 3.118]) {
      block(brass, k * 1.014, 2.37, z, 0.086, 0.129, 0.085)
      line(steel, [k * 1.013, 2.12, z], [k * 1.013, 2.437, z + (z < 2 ? 0.36 : -0.36)], 0.02)
    }
    // Hanging storm lanterns, metal cage and lit core.
    for (const z of [1.035, 3.099]) {
      const x = k * 0.922
      line(black, [x, 2.502, z], [x, 2.329, z], 0.012)
      bead(black, x, 2.327, z, 0.091, 0.047, 0.086)
      block(brass, x, 2.149, z, 0.147, 0.043, 0.135)
      glow.bead(0xffdda1, x, 2.234, z, 0.071, 0.098, 0.071)
      for (let i = 0; i < 4; i++) {
        const r = 0.104 + i * 0.065
        haze.bead([0xff872e, 0xc25b1d, 0x773411, 0x421b07][i], x, 2.234, z, r, r * 1.09, r)
      }
      for (const j of [-1, 1]) line(brass, [x + j * 0.069, 2.136, z], [x + j * 0.069, 2.339, z], 0.009)
    }
  }
  const roof = (x, z) => [x, 2.634 - 0.173 * (x / 1.162) ** 2 + 0.014 * cos((z - 0.854) * 8), z]
  const strips = [0.862, 0.954, 1.006, 1.16, 2.976, 3.094, 3.155, 3.249]
  for (let i = 1; i < strips.length; i++) {
    const a = strips[i - 1],
      b = strips[i],
      color = [deep, cream, sun, teal, sun, cream, deep][i - 1]
    for (let j = -6; j < 6; j++) {
      const u = j * 0.194,
        v = (j + 1) * 0.194
      face(color, roof(u, a), roof(u, b), roof(v, b), roof(v, a), 1 - 0.046 * (j & 1))
    }
    for (const k of [-1, 1]) {
      const w = k * 1.164
      face(color, roof(w, a), roof(w, b), [w, 2.35, b], [w, 2.35, a])
    }
  }
  for (const z of [0.861, 1.993, 3.25]) {
    const pts = []
    for (let j = -6; j <= 6; j++) {
      let [x, y] = roof(0.194 * j, z)
      pts.push([x, y - 0.016, z])
    }
    path(z === 1.993 ? steel : cream, pts, 0.021)
  }
  // Rescue insignia on the awning.
  for (const [w, d] of [
    [0.19, 0.732],
    [0.757, 0.174],
  ]) {
    for (let i = 0; i < 4; i++) {
      let l = w * (i / 4 - 0.5),
        r = l + w * 0.25
      const top = (x, z) => [x, 2.658 - 0.173 * (x / 1.162) ** 2, z]
      face(cream, top(l, 2.078 - d / 2), top(l, 2.078 + d / 2), top(r, 2.078 + d / 2), top(r, 2.078 - d / 2))
    }
  }
  // Stern cargo and rolled tarpaulin.
  for (const k of [-1, 1]) {
    block(oak, k * 0.685, 0.569, 2.679, 0.389, 0.235, 0.879)
    block(0xc57d39, k * 0.685, 0.703, 2.679, 0.414, 0.052, 0.891)
    for (let n = 0; n < 3; n++) block(orange, k * 0.685, 0.773 + n * 0.069, 2.667, 0.369, 0.061, 0.635)
    for (const z of [2.499, 2.813]) block(black, k * 0.685, 0.817, z, 0.382, 0.236, 0.049)
  }
  line(steel, [-0.859, 0.786, 3.355], [-0.859, 2.991, 3.355], 0.018)
  bead(brass, -0.859, 3.013, 3.355, 0.038)
}
function engine(g) {
  const { line, path, block, bead } = g
  // Local pivot at the top edge of the transom.
  block(iron, 0, 0.086, -0.264, 0.558, 0.275, 0.765)
  block(teal, 0, 0.275, -0.264, 0.471, 0.152, 0.745)
  block(0x234843, 0, 0.366, -0.265, 0.499, 0.044, 0.746)
  block(steel, 0, 0.427, -0.267, 0.328, 0.084, 0.667)
  for (let i = -3; i <= 3; i++) block(black, 0, 0.479, -0.267 + i * 0.083, 0.279, 0.024, 0.036)
  line(steel, [0, 0.485, 0.011], [0, 0.522, 0.011], 0.068)
  for (const k of [-1, 1]) {
    block(black, 0.282 * k, 0.08, -0.268, 0.018, 0.192, 0.577)
    for (let i = 0; i < 4; i++) {
      const z = -0.54 + i * 0.155
      path(
        steel,
        [
          [0.203 * k, 0.283, z],
          [0.335 * k, 0.24, z],
          [0.346 * k, 0.052, z + 0.043],
        ],
        0.028
      )
    }
    line(iron, [k * 0.335, 0.053, -0.566], [k * 0.335, 0.053, 0.102], 0.045)
    line(iron, [k * 0.221, -0.069, 0.06], [0, -0.192, 0.285], 0.044)
  }
  path(
    steel,
    [
      [0.335, 0.053, 0.102],
      [0.337, 0.07, 0.19],
      [0.337, 0.332, 0.311],
      [0.34, 0.357, 0.5],
    ],
    0.047
  )
  line(black, [0.34, 0.357, 0.493], [0.34, 0.357, 0.536], 0.053)
  block(iron, 0, 0.177, -0.653, 0.557, 0.465, 0.074)
  for (let i = -4; i <= 4; i++) block(steel, i * 0.051, 0.178, -0.695, 0.024, 0.393, 0.015)
  line(black, [0, 0.071, 0.107], [0, 0.071, 0.189], 0.196)
  line(steel, [0, 0.071, 0.19], [0, 0.071, 0.227], 0.141)
  line(brass, [0, 0.071, 0.223], [0, 0.071, 0.259], 0.058)
  path(
    iron,
    [
      [-0.233, 0.08, -0.418],
      [-0.391, 0.141, -0.731],
      [-0.412, 0.314, -1.299],
    ],
    0.024
  )
  line(black, [-0.412, 0.314, -1.299], [-0.413, 0.353, -1.461], 0.034)
  line(iron, [0, -0.134, 0.146], [0, -0.971, 1.861], 0.045)
  line(steel, [0, -0.169, 0.211], [0, -0.261, 0.399], 0.069)
  bead(iron, 0, -0.962, 1.845, 0.094, 0.094, 0.151)
}

function cloth(parent, color, steps, width, height, flag = false) {
  const pos = [],
    rgb = [],
    index = [],
    bands = flag ? [0xa32d3b, cream, 0x252f59, 0x252f59, cream, 0xa32d3b] : [color]
  const mesh = new T.BufferGeometry()
  for (let j = 0; j < bands.length; j++) {
    const c = new T.Color(bands[j])
    for (let i = 0; i <= steps; i++) {
      const offset = pos.length / 3
      pos.push(0, 0, 0, 0, 0, 0)
      rgb.push(c.r, c.g, c.b, c.r, c.g, c.b)
      if (i > 0) index.push(offset - 2, offset - 1, offset, offset, offset - 1, offset + 1)
    }
  }
  const p = new T.Float32BufferAttribute(pos, 3)
  mesh.setAttribute('position', p)
  mesh.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  mesh.setIndex(index)
  const o = new T.Mesh(mesh, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  o.frustumCulled = false
  parent.add(o)
  return (t, u) => {
    let n = 0
    for (let j = 0; j < bands.length; j++)
      for (let i = 0; i <= steps; i++) {
        const f = i / steps,
          wave = sin(9.8 * f - t * (4 + 4 * u) + color * 0.01)
        for (let v of [j, j + 1]) {
          const h = v / bands.length
          if (flag) {
            p.setXYZ(
              n++,
              -0.852 + f * (-0.46 + 0.193 * u + 0.115 * wave),
              2.972 - h * height - f * (0.13 - 0.1 * u) + f * 0.034 * sin(f * 6 - t * 4 + h),
              3.357 + width * f
            )
          } else {
            const k = color === 0xffcc33 ? -1 : 1
            p.setXYZ(
              n++,
              k * (0.092 + f * (0.37 + 0.082 * wave)),
              1.406 + k * 0.081 - height * h - f * (0.653 - 0.369 * u) + f * 0.055 * cos(f * 10 - 6 * t),
              -3.718 + f * width
            )
          }
        }
      }
    p.needsUpdate = true
  }
}

export function longtail(scene) {
  const root = new T.Group()
  root.name = 'Longtail'
  scene.add(root)
  const g = batch(),
    glow = batch(),
    haze = batch(),
    motor = batch()
  hull(g, !!globalThis.LOW)
  bow(g, !!globalThis.LOW)
  canopy(g, glow, haze)
  engine(motor)
  g.block(iron, 0, 0.668, 3.11, 0.408, 0.295, 0.562)
  g.block(black, 0, 0.82, 3.11, 0.286, 0.035, 0.418)
  g.finish(root, 'Teak hull')
  const lamps = glow.finish(root, 'Lanterns', new T.MeshBasicMaterial({ vertexColors: true, color: 0xffefc4 }))
  const halo = haze.finish(
    root,
    'Lantern haze',
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.11,
    })
  )
  const drive = motor.finish(root, 'Motor')
  drive.position.set(0, 0.87, 3.143)
  const flag = cloth(root, 0, 11, 0.741, 0.432, true)
  const yellow = cloth(root, 0xffcc33, 12, 0.707, 0.093),
    pink = cloth(root, 0xf04476, 13, 0.949, 0.107)
  function update(t, speed = 0) {
    const u = Math.min(1, Math.abs(speed) / 7)
    flag(t, u)
    yellow(t, u)
    pink(t, u)
    drive.rotation.y = 0.024 * sin(t * 2.77) * u
    drive.rotation.x = (0.0028 + 0.005 * u) * sin(47 * t)
    halo.material.opacity = 0.119 + 0.009 * sin(t * 7.1)
    lamps.material.color.setRGB(1, 0.921 + 0.056 * cos(t * 8.1), 0.66 + 0.053 * sin(t * 6.7))
  }
  update(0)
  return { root, update }
}
