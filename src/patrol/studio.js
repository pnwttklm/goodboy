import * as T from 'three'
import terraces from '../assets/k9/terraces.webp'
import photos from '../assets/k9/faces.webp'
import outerwear from '../assets/k9/outerwear.webp'
import cloth from '../assets/k9/weave.webp'
import shops from '../assets/k9/shops.webp'
import { PI, sin, cos, clamp } from '../math.js'

let ready
export function prepareLibrary() {
  ready ??= Promise.all(
    [photos, cloth, shops, outerwear, terraces].map(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    })
  ).then((list) => {
    art = list
  })
  return ready
}
let art
export function library() {
  const [faces, weave, windows, outer, buildings] = art.map((img) => {
    const t = new T.Texture(img)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })
  return { faces, weave, windows, outer, buildings }
}
export function tile(id, u, v) {
  return [(0.017 + clamp(u) * 0.966 + (id & 1)) * 0.5, (0.017 + clamp(v) * 0.966 + (id < 2 ? 1 : 0)) * 0.5]
}
// Variable cross sections. A point is [height, half width, depth, forward
// displacement, occlusion]. Pinched hems and seams get their own normals.
export function cut(rows, n = 12, slot = 0, form = null) {
  const points = [],
    uv = [],
    shade = [],
    tris = []
  for (let i = 0; i < rows.length; i++) {
    const [h, w, d = w, z = 0, ao = 1] = rows[i]
    const along = (h - rows[0][0]) / (rows.at(-1)[0] - rows[0][0])
    for (let j = 0; j < n; j++) {
      const a = (j * PI * 2) / n,
        sx = sin(a),
        sz = cos(a)
      const q = { x: w * sx, y: h, z: d * sz + z, u: 0.5 + sx * 0.5, v: along, ao }
      // Use front/back projections. The side seam joins two adjacent
      // columns of texels, even at the end of a triangle strip.
      form?.(q, sx, sz, i, j)
      points.push(q.x, q.y, q.z)
      uv.push(...tile(slot, q.u, q.v))
      shade.push(q.ao, q.ao, q.ao)
      if (i) {
        const k = (i - 1) * n + j,
          b = (i - 1) * n + ((j + 1) % n)
        tris.push(k, b, k + n, k + n, b, b + n)
      }
    }
  }
  const last = n * (rows.length - 1)
  for (let j = 1; j < n - 1; j++) tris.push(0, j + 1, j, last, last + j, last + j + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  return geo
}
const jaw = [
  [-0.006, 0.023, 0.029, 0.062, 0.65],
  [0.001, 0.038, 0.047, 0.052, 0.76],
  [0.011, 0.051, 0.062, 0.041, 0.92],
  [0.025, 0.063, 0.073, 0.032],
  [0.042, 0.071, 0.081, 0.023],
  [0.053, 0.075, 0.082, 0.021],
  [0.062, 0.077, 0.083, 0.018],
  [0.07, 0.08, 0.084, 0.017],
  [0.078, 0.082, 0.086, 0.015],
  [0.09, 0.083, 0.088, 0.012],
  [0.106, 0.083, 0.09, 0.01],
  [0.119, 0.083, 0.093, 0.009],
  [0.136, 0.084, 0.098, 0.006],
  [0.155, 0.084, 0.097, 0.003],
  [0.174, 0.079, 0.093, 0.002],
  [0.194, 0.069, 0.078, 0.001],
  [0.214, 0.042, 0.043, 0.004],
  [0.22, 0.007, 0.01, 0.004],
]
const gauss = (x, width) => Math.exp(-(x * x) / (width * width))
// A continuous 3D jawline, recessed eye sockets, chin, brow ridge,
// cheekbones, bridge and alar contours. Faces are lit by the scene.
export function faceGeometry(index, fine = true) {
  const chart = fine ? jaw : jaw.filter((_, i) => [0, 2, 5, 7, 10, 13, 15, 17].includes(i))
  return cut(chart, fine ? 44 : 16, index, (q, sx, sz) => {
    const h = q.y
    const weight = clamp(sz * 2.3)
    const eye = Math.abs(q.x) - 0.034
    const nose =
      gauss(q.x, 0.012) * (0.019 * gauss(h - 0.078, 0.019) + 0.009 * gauss(h - 0.105, 0.023)) +
      0.008 * gauss(Math.abs(q.x) - 0.011, 0.01) * gauss(h - 0.07, 0.008)
    const socket = gauss(eye, 0.019) * (-0.009 * gauss(h - 0.106, 0.012) + 0.004 * gauss(h - 0.124, 0.009))
    const cheek = 0.005 * gauss(eye - 0.011, 0.027) * gauss(h - 0.077, 0.019)
    const mouth = gauss(q.x, 0.035) * (0.005 * gauss(h - 0.041, 0.009) + 0.003 * gauss(h - 0.01, 0.013))
    q.z += weight * (nose + cheek + socket + mouth + 0.007 * sx * sx)
    q.u = (index === 0 ? 0.515 : 0.507) + sx * (0.228 + 0.1 * clamp((h - 0.002) / 0.064))
    q.v = clamp((h + 0.008) / 0.204, 0.022, 0.988)
    if (sz < -0.06) {
      q.u = 0.5 + sx * 0.188
      q.v = 0.54
    }
    if (h > 0.135) q.ao *= 1 - 0.17 * clamp((h - 0.135) * 32)
    if (index % 2) q.x *= 0.957
  })
}
export function hairGeometry(fine = true) {
  return cut(
    [
      [0.028, 0.068, 0.08, -0.03, 0.69],
      [0.052, 0.083, 0.092, -0.021, 0.8],
      [0.112, 0.089, 0.105, -0.012],
      [0.156, 0.09, 0.109, -0.006],
      [0.187, 0.085, 0.106, -0.002],
      [0.21, 0.069, 0.091, 0],
      [0.226, 0.037, 0.067, -0.007],
      [0.23, 0.008, 0.017, -0.007],
    ],
    fine ? 40 : 14,
    3,
    (q, sx, sz, i, j) => {
      const line = 0.136 * clamp(sz * 1.15) + 0.009 * sin(sx * 5.8) + 0.008 * cos(4.7 * sx) * sz * sz
      q.y += line * [1, 0.85, 0.49, 0.26, 0.107, 0.04, 0.01, 0][i]
      q.z += 0.0025 * sin(j * 27 + i * 0.59)
      q.y += 0.003 * sin(j * 37 + i * 0.32)
      q.u = 0.51 + 0.47 * sx
      q.v = clamp(0.97 - (q.y - 0.027) * 4.79)
      q.z += sz * (0.0015 * sin(j * 31) + 0.003 * cos(i * 2.5) + 0.009 * clamp(q.y * 7 - 1))
    }
  )
}
function sculpt(parent, geo, mat) {
  const m = new T.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
// Replace only the visible head surfaces. The original neck, skull, pose
// controls, headwear, hand sockets and inverse kinematics remain active.
export function refit(actor, library, slot, cap = false) {
  const { head, torso, arms, legs } = actor
  head.traverse((o) => {
    if (o.isMesh) o.visible = false
  })
  const skin = new T.MeshStandardMaterial({ map: library.faces, vertexColors: true, roughness: 0.65 })
  const hair = new T.MeshStandardMaterial({
    color: 0xe6dedb,
    map: library.outer,
    roughness: 0.67,
    bumpMap: library.outer,
    bumpScale: 0.0027,
  })
  const face = sculpt(head, faceGeometry(slot), skin)
  const crop = sculpt(head, hairGeometry(), hair)
  if (cap) crop.scale.set(0.984, 0.926, 0.979)
  head.scale.multiplyScalar(cap ? 1.058 : 1.088)
  crop.position.z = -0.003
  for (const s of [-1, 1]) {
    const ear = sculpt(
      head,
      new T.SphereGeometry(1, 12, 10),
      new T.MeshStandardMaterial({ color: slot === 0 ? 0xc38361 : 0xbc7e5f, roughness: 0.65 })
    )
    ear.position.set(s * 0.083, 0.081, 0.0004)
    ear.scale.set(0.014, 0.031, 0.019)
    ear.rotation.z = -s * 0.24
  }
  const fabric = new T.MeshStandardMaterial({ vertexColors: true, map: library.weave, roughness: 0.74 })
  const shell = new T.MeshStandardMaterial({
    map: library.outer,
    vertexColors: true,
    roughness: 0.59,
    bumpMap: library.outer,
    bumpScale: 0.0029,
  })
  const tailor = (group, slot, w, y, h) => {
    for (const m of group.children) {
      if (!m.isMesh || !m.geometry.attributes.color || m.geometry.attributes.uv) continue
      if (group === torso && m.geometry.index) {
        const before = m.geometry
        m.geometry = before.toNonIndexed()
        before.dispose()
      }
      const { position: p, color: c } = m.geometry.attributes
      const coords = []
      const gain = [2.09, 2.52, 3.52][slot]
      for (let i = 0; i < p.count; i++) {
        const u = clamp(0.5 + p.getX(i) / w),
          v = clamp((p.getY(i) - y) / h)
        const offset = i - (i % 3)
        const front = group === torso && p.getZ(offset) + p.getZ(offset + 1) + p.getZ(offset + 2) > 0.03
        // Leave the neck out of the projected zipper. The torso is
        // split by triangle so the collar can keep its stitched edge.
        const neck = group === torso && p.getY(i) > 0.47 && c.getX(i) > 1.65 * c.getY(i)
        if (neck) {
          coords.push(...tile(1, 0.58, 0.37))
          c.setXYZ(i, c.getX(i) * 2.05, c.getY(i) * 2.06, c.getZ(i) * 2.32)
          continue
        }
        coords.push(...tile(slot === 1 && front ? 0 : slot, front ? 0.505 + 0.988 * (u - 0.5) : u, v))
        const occ = slot === 1 ? 1 - 0.23 * clamp((v - 0.91) * 11) : 1
        c.setXYZ(i, c.getX(i) * gain * occ, c.getY(i) * gain * occ, c.getZ(i) * gain * occ)
      }
      m.geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
      m.material = slot === 1 ? shell : fabric
    }
  }
  tailor(torso, 1, 0.44, -0.09, 0.62)
  for (const a of arms) {
    tailor(a.arm, 1, 0.18, -0.31, 0.36)
    if (cap) tailor(a.fore, 1, 0.18, -0.3, 0.33)
    // Taper the exposed forearm independently from the sleeve, leaving
    // the wrist socket and hand at their original size and reach.
    for (const m of a.fore.children)
      if (m.isMesh) {
        if (cap) {
          m.scale.set(0.924, 1, 0.923)
          continue
        }
        const { position: p, color: c } = m.geometry.attributes
        for (let i = 0; i < p.count; i++) {
          const k = 0.812 - 0.146 * clamp((-p.getY(i) - 0.048) * 5.2)
          p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
          if (c.getX(i) > 1.6 * c.getY(i)) c.setXYZ(i, c.getX(i) * 0.79, c.getY(i) * 0.78, c.getZ(i) * 0.91)
        }
        m.geometry.computeVertexNormals()
      }
  }
  for (const l of legs) {
    tailor(l.thigh, 2, 0.22, -0.41, 0.46)
    tailor(l.calf, 2, 0.18, -0.45, 0.47)
  }
  return face
}
export function fold(q, sx, sz, i, j) {
  const f = 0.019 * sin(5.17 * i + j) + 0.017 * sin(j * 4.6 - i * 0.57)
  q.x *= 1 + f
  q.z *= 1 + f * 0.86
  q.ao *= 1 + f * 3.2
  q.y += 0.0058 * sin(i * 0.89 + j * 0.84)
}
