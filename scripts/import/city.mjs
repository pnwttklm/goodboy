/** Offline converter for the evaluated Blender master. JS performs every
 * gameplay cut and exports its collision landmarks beside the geometry. */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { deflateSync } from 'fflate'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { objects, local, materials, read, path } from './source.mjs'
import { districts, district } from './districts.mjs'
const out = 'src/assets/city/'
await mkdir(out, { recursive: true })
await MeshoptSimplifier.ready
const clamp = (x) => Math.max(0, Math.min(1, x))
const sRGB = (x) => Math.round(255 * (x < 0.00313 ? clamp(12.92 * x) : clamp(1.055 * x ** (1 / 2.4) - 0.055)))
// Distant temple ornaments use low-frequency vertex colours from the 232
// packed photographs. Avoid a separate sampler and draw per material.
const photos = new Map()
async function photosFor(list) {
  const keys = new Set(list.flatMap((o) => o.mats.map((i) => materials[i][3])).filter((i) => i != null))
  for (const id of keys)
    if (!photos.has(id)) {
      const im = await sharp(await readFile(path('i' + id)))
        .resize(16, 16, { fit: 'fill' })
        .removeAlpha()
        .toColourspace('srgb')
        .raw()
        .toBuffer()
      photos.set(id, im)
    }
}
function color(o, i, face, uv) {
  const [name, rgba, light, tex] = materials[i]
  let [r, g, b, a] = rgba
  if (o.name.startsWith('Ground | continuous park')) return (6 << 24) | 0x628343
  if (o.name.startsWith('Park lake') && name.startsWith('Lake |')) return (7 << 24) | 0x286269
  if (/^(Main polished concourse|Motorway 7 |Sanam Luang - field|Asphalt carriageway 17)/.test(o.name))
    return 6 << 24
  let mode = light > 0.05 ? 1 : a < 0.8 || /clear glass|transparent|entrance door glazing/i.test(name) ? 2 : 0
  if (/Polished warm brass \| emblem and letters/.test(name)) return (1 << 24) | 0xffdc89
  if (o.roof) mode += 3
  if (/roof membrane|bark|concrete|Reflecting pool basin/i.test(name)) mode = 0
  if (/Mown grass/.test(name)) {
    r = 0.073
    g = 0.123
    b = 0.067
  }
  if (/Asphalt - route/.test(name)) {
    r = 0.091
    g = 0.087
    b = 0.088
  }
  if (/dark glazing|deep glazing|shadowed soffit/i.test(name)) {
    r = 0.049
    g = 0.083
    b = 0.109
  }
  if (tex != null && uv && face >= 0) {
    const k = face * 6,
      u = (uv[k] + uv[k + 2] + uv[k + 4]) / 3,
      v = (uv[k + 1] + uv[k + 3] + uv[k + 5]) / 3
    const sample = photos.get(tex)
    const h = 3 * (16 * (15 - Math.floor(16 * (v - Math.floor(v)))) + Math.floor(16 * (u - Math.floor(u))))
    const round = (n) => Math.min(255, (n >> 4) * 16 + 12)
    return (round(sample[h]) << 16) | (round(sample[h + 1]) << 8) | round(sample[h + 2])
  }
  return (mode << 24) | (sRGB(r) << 16) | (sRGB(g) << 8) | sRGB(b)
}
// Unsigned LEB128, ZigZag deltas and DEFLATE. Quantization is in local
// metres so the road markings and the edges of steps survive export.
const zig = (n) => (n << 1) ^ (n >> 31)
function push(arr, n) {
  while (n >= 128) {
    arr.push((n & 127) | 128)
    n >>>= 7
  }
  arr.push(n)
}
function encode(items) {
  const step = 128
  const verts = [],
    faces = [],
    paint = []
  const table = new Map(),
    materialsByColor = new Map()
  let lastX = 0,
    lastY = 0,
    lastZ = 0,
    lastIndex = 0,
    triangles = 0
  function add(x, y, z) {
    const key = (x + 65536) * 17179869184 + (y + 65536) * 131072 + z + 65536
    if (table.has(key)) return table.get(key)
    const i = table.size
    table.set(key, i)
    push(verts, zig(x - lastX))
    push(verts, zig(y - lastY))
    push(verts, zig(z - lastZ))
    lastX = x
    lastY = y
    lastZ = z
    return i
  }
  for (const o of items) {
    const raw = read(o.geometry),
      ps = o.points,
      slots = raw.slots
    let index = o.indices || raw.indices
    let original
    if (index.length > o.cap * 3) {
      // Recover the original face material at surviving vertices.
      if (o.mats.length > 1 || raw.uv) {
        original = new Uint32Array(ps.length / 3)
        for (let j = 0; j < index.length; j++) original[index[j]] = Math.floor(j / 3)
      }
      if (o.tree) {
        const wood = [],
          crown = []
        for (let j = 0; j < index.length; j += 3) {
          const into = slots[j / 3] === 0 ? wood : crown
          into.push(index[j], index[j + 1], index[j + 2])
        }
        const [bark] = MeshoptSimplifier.simplify(Uint32Array.from(wood), ps, 3, 179 * 3, 0.016)
        const [leaves] = MeshoptSimplifier.simplify(Uint32Array.from(crown), ps, 3, o.cap * 3, 0.048)
        index = new Uint32Array(bark.length + leaves.length)
        index.set(bark)
        index.set(leaves, bark.length)
      } else {
        ;[index] = MeshoptSimplifier.simplify(index, ps, 3, o.cap * 3, 0.064)
      }
    }
    const ids = new Int32Array(ps.length / 3).fill(-1)
    const snap = o.step || 1
    function vertex(i) {
      if (ids[i] >= 0) return ids[i]
      const a = i * 3
      return (ids[i] = add(
        Math.round((ps[a] * step) / snap) * snap,
        Math.round((ps[a + 1] * step) / snap) * snap,
        Math.round((ps[a + 2] * step) / snap) * snap
      ))
    }
    const mats = o.mats.map((i) => color(o, i, -1))
    for (let i = 0; i < index.length; i += 3) {
      const a = vertex(index[i]),
        b = vertex(index[i + 1]),
        c = vertex(index[i + 2])
      if (a === b || b === c || a === c) continue
      const face = original ? original[index[i]] : Math.floor(i / 3)
      const slot = slots[face] || 0
      const key = raw.uv ? color(o, o.mats[slot] ?? o.mats[0], face, raw.uv) : (mats[slot] ?? mats[0])
      if (!materialsByColor.has(key)) {
        materialsByColor.set(key, materialsByColor.size)
        paint.push((key >> 16) & 255, (key >> 8) & 255, key & 255, key >> 24)
      }
      push(faces, materialsByColor.get(key))
      push(faces, zig(a - lastIndex))
      push(faces, zig(b - a))
      push(faces, zig(c - b))
      lastIndex = c
      triangles++
    }
  }
  const header = new Uint32Array([step, table.size, materialsByColor.size, triangles])
  const payload = Buffer.concat([
    Buffer.from(header.buffer),
    Buffer.from(paint),
    Buffer.from(verts),
    Buffer.from(faces),
  ])
  return { data: deflateSync(payload, { level: 9 }), triangles }
}
// Section the actual water surface in its local coordinate frame. Along
// the cross-river axis the east pier is behind us and Siriraj is ahead.
const river = objects.find((o) => o.name.startsWith('River surface'))
const points = local(river, [-28368, 5933, -10]).points
const sections = []
for (let i = 0; i < points.length; i += 6) {
  const x = -points[i + 2] * 0.43
  if (Math.abs(x) > 140) continue
  sections.push([x, points[i] * 0.43 - 18, points[i + 3] * 0.43 - 18].map((v) => Math.round(v * 1000) / 1000))
}
sections.sort((a, b) => a[0] - b[0])
await writeFile(
  out + 'banks.js',
  '// Generated from the Chao Phraya reach of Bangkok_Master_WIP.blend\nexport default [\n' +
    sections.map((a) => '  ' + JSON.stringify(a) + ',').join('\n') +
    '\n]\n'
)
const index = {}
let total = 0
const selected = process.argv.slice(2)
if (selected.length) Object.assign(index, JSON.parse(await readFile(out + 'layout.json', 'utf8')))
for (const id of selected.length ? selected : districts) {
  const { items, manifest } = district(id)
  await photosFor(items)
  const { data, triangles } = encode(items)
  index[id] = { ...manifest, triangles, objects: items.length }
  await writeFile(out + id + '.bin', data)
  total += data.length
  console.log(id, items.length, 'objects', triangles, 'triangles', Math.round(data.length / 1024), 'KiB')
}
await writeFile(out + 'layout.json', JSON.stringify(index, null, 2) + '\n')
await writeFile(
  out + 'districts.js',
  [
    '// Generated by scripts/import/city.mjs',
    ...Object.keys(index).map((id) => 'import ' + id + " from './" + id + ".bin'"),
    'export default { ' + Object.keys(index).join(', ') + ' }',
    '',
  ].join('\n')
)
console.log('Packed', Math.round(total / 1024), 'KiB')
