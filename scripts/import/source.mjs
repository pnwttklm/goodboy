import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const folder = process.env.MASTER_DIR || 'qa/export'
export const path = (file) => resolve(folder, file)
export const { objects, materials, meshes } = JSON.parse(readFileSync(path('scene.json')))
const buffer = readFileSync(path('mesh.dat'))
const array = (Type, p, n) => new Type(buffer.buffer, buffer.byteOffset + p, n)
export function read(id) {
  const [p, v, t, u] = meshes[id]
  const start = p + v * 12
  return {
    positions: array(Float32Array, p, v * 3),
    indices: array(Uint32Array, start, t * 3),
    slots: array(Uint32Array, start + t * 12, t),
    uv: u ? array(Float32Array, start + t * 16, t * 6) : null,
  }
}
// The master is in metres, Z up and up to 30 km from the origin. Transform in
// double precision before quantizing to avoid jitter in third person.
export function local(o, [x0, y0, angle = 0, z0 = 0], scale = [1, 1, 1]) {
  const a = (angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    m = o.matrix
  const pos = read(o.geometry).positions,
    points = new Float32Array(pos.length)
  const min = [Infinity, Infinity, Infinity],
    max = min.map((n) => -n)
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    const bx = m[0] * x + m[1] * y + m[2] * z + (m[3] - x0),
      by = m[4] * x + m[5] * y + m[6] * z + (m[7] - y0)
    points[i] = (c * bx + s * by) * scale[0]
    points[i + 1] = (m[8] * x + m[9] * y + m[10] * z + m[11] - z0) * scale[1]
    points[i + 2] = (s * bx - c * by) * scale[2]
    for (let j = 0; j < 3; j++) {
      if (min[j] > points[i + j]) min[j] = points[i + j]
      if (max[j] < points[i + j]) max[j] = points[i + j]
    }
  }
  const size = min.map((v, i) => max[i] - v)
  const center = min.map((v, i) => (v + max[i]) * 0.5)
  return { ...o, min, max, size, center, points }
}

export const pivots = {
  airport: [0, 0, 0, -0.01],
  cloud: [-16400, -1830, 21],
  siam: [-23450, 4382],
  yaowarat: [-25555.29, 3725.78, 65, -0.01],
  temple: [-27790, 4990, 4],
  craft: [-28368, 5933, 80],
  field: [-27700, 5430, -12, 0.15],
  bank: [-28475, 5933, -90, 1.53],
  motorway: [-6050, 2850, 84.245, 0.25],
  truepark: [-16200, -1694, 21],
  em: [-20117, 3413, 145],
  lumphini: [-22600, 3289],
  central: [-22800, 4500],
  wat: [-23150, 4449],
}
export const source = {
  airport: 'master',
  cloud: 'Cloud_11',
  siam: 'Siam_Paragon',
  yaowarat: 'Yaowarat',
  temple: 'master',
  field: 'master',
  craft: 'Chao_Phraya',
  bank: 'Chao_Phraya',
  motorway: 'master',
  truepark: 'True_Digital_Park',
  em: 'Emsphere',
  lumphini: 'Lumphini',
  central: 'CentralWorld',
  wat: 'Wat_Pathum',
}
export function choose(id) {
  return objects.filter((o) => {
    if (!o.src.startsWith(source[id])) return false
    if (id === 'craft') return o.collection.startsWith('09') && !o.name.includes('wake')
    if (id === 'airport') return o.collection !== 'Scene Collection' && !o.collection.startsWith('08')
    if (id === 'temple') return /^(Geom3D|Wat Phra)/.test(o.name)
    if (id === 'field') return o.name.startsWith('Sanam Luang')
    if (id === 'motorway') return o.name.startsWith('Motorway 7')
    return true
  })
}
