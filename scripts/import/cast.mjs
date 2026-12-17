/** Prepare the original Tripo models for the offline build. Keep bind matrices,
 * UV seams and joint order. Quantize only what the glTF spec supports. */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { MeshoptSimplifier } from 'meshoptimizer'
import { deflateSync } from 'fflate'
import sharp from 'sharp'
await MeshoptSimplifier.ready
const assets = {
  mochi: ['dog 3d model', 11000, 1536],
  worker: ['zombie worker 3d model', 7200, 768],
  yak: ['muay gai', 23600, 1024],
  dao: ['girl static rigged', 21000, 1024],
  treat: ['bone', 1900, 384],
  medicine: ['medical supply', 6900, 640],
  tuk: ['tuk tuk 3d model', 17000, 1024],
}
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1, MAT4: 16 }
const int = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(n)
  return b
}
const pad = (b, v = 0) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, v)])
const out = 'src/assets/cast'
await mkdir(out, { recursive: true })
for (const [name, [file, count, size]] of Object.entries(assets)) {
  const source = await readFile('incoming/characters/' + file + '.glb')
  const len = source.readUInt32LE(12)
  const g = JSON.parse(source.toString('utf8', 20, 20 + len))
  if (g.meshes.length !== 1 || g.meshes[0].primitives.length !== 1 || g.bufferViews.some((v) => v.byteStride))
    throw Error('Inspect updated Tripo file ' + file)
  const b = source.subarray(28 + len)
  const view = (i) => {
    const v = g.bufferViews[i]
    return b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)
  }
  const read = (i) => {
    const a = g.accessors[i],
      v = view(a.bufferView)
    return new types[a.componentType](v.buffer, v.byteOffset + (a.byteOffset || 0), width[a.type] * a.count)
  }
  const chunks = [],
    views = [],
    accessors = []
  let bytes = 0
  const push = (data) => {
    const i = views.length,
      s = Buffer.from(data.buffer, data.byteOffset, data.byteLength),
      chunk = pad(s)
    views.push({ buffer: 0, byteLength: s.length, byteOffset: bytes })
    bytes += chunk.byteLength
    chunks.push(chunk)
    return i
  }
  const store = (data, type, normalized = false) => {
    const accessor = {
      bufferView: push(data),
      componentType: Number(Object.keys(types).find((c) => data instanceof types[c])),
      count: data.length / width[type],
      type,
    }
    if (normalized) accessor.normalized = true
    return accessors.push(accessor) - 1
  }
  const prim = g.meshes[0].primitives[0]
  const pos = read(prim.attributes.POSITION)
  let index = new Uint32Array(read(prim.indices))
  if (index.length > count * 3) [index] = MeshoptSimplifier.simplify(index, pos, 3, count * 3, 0.016)
  const remap = new Map()
  for (let i = 0; i < index.length; i++) {
    if (!remap.has(index[i])) remap.set(index[i], remap.size)
    index[i] = remap.get(index[i])
  }
  prim.indices = store(remap.size >= 65536 ? index : new Uint16Array(index), 'SCALAR')
  for (const [semantic, i] of Object.entries(prim.attributes)) {
    const a = g.accessors[i],
      src = read(i),
      stride = width[a.type]
    let data = new src.constructor(remap.size * stride)
    for (const [before, after] of remap)
      for (let k = 0; k < stride; k++) data[after * stride + k] = src[before * stride + k]
    let normalized = false
    if (semantic === 'POSITION' || semantic === 'NORMAL') {
      const snap = semantic === 'POSITION' ? 32768 : 512
      for (let i = 0; i < data.length; i++) data[i] = Math.round(data[i] * snap) / snap
    } else if (semantic === 'WEIGHTS_0') {
      const weights = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i += 4) {
        let sum = 0,
          peak = i
        for (let j = i; j < i + 4; j++) {
          if (data[j] > data[peak]) peak = j
          sum += weights[j] = Math.round(data[j] * 255)
        }
        weights[peak] += 255 - sum
      }
      data = weights
      normalized = true
    } else if (semantic === 'TEXCOORD_0' && data.every((v) => v >= 0 && v <= 1)) {
      data = Uint16Array.from(data, (v) => Math.round(v * 65535))
      normalized = true
    }
    const dst = (prim.attributes[semantic] = store(data, a.type, normalized))
    if (semantic === 'POSITION') {
      const min = [Infinity, Infinity, Infinity],
        max = min.map((v) => -v)
      data.forEach((v, i) => {
        min[i % 3] = Math.min(min[i % 3], v)
        max[i % 3] = Math.max(max[i % 3], v)
      })
      Object.assign(accessors[dst], { min, max })
    }
  }
  for (const skin of g.skins || []) skin.inverseBindMatrices = store(read(skin.inverseBindMatrices), 'MAT4')
  const images = [],
    textures = []
  const map = async (idx, w, quality) => {
    const t = g.textures[idx],
      src = g.images[t.source]
    const jpg = await sharp(view(src.bufferView))
      .resize({ width: w, withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer()
    return textures.push({ source: images.push({ bufferView: push(jpg), mimeType: 'image/jpeg' }) - 1 }) - 1
  }
  const m = g.materials[0],
    p = m.pbrMetallicRoughness
  p.baseColorTexture = { index: await map(p.baseColorTexture.index, size, name === 'mochi' ? 91 : 85) }
  if (m.normalTexture && ['mochi', 'yak', 'tuk'].includes(name)) {
    m.normalTexture = { index: await map(m.normalTexture.index, 512, 81), scale: 0.47 }
  } else delete m.normalTexture
  delete p.metallicRoughnessTexture
  p.metallicFactor = name === 'tuk' ? 0.23 : 0.025
  p.roughnessFactor = name === 'tuk' ? 0.55 : 0.84
  g.materials[0].name = name
  g.meshes[0].name = name
  Object.assign(g, { images, textures, accessors, bufferViews: views, buffers: [{ byteLength: bytes }] })
  const meta = pad(Buffer.from(JSON.stringify(g)), 32)
  const glb = Buffer.concat([
    Buffer.from('glTF'),
    int(2),
    int(28 + meta.length + bytes),
    int(meta.length),
    Buffer.from('JSON'),
    meta,
    int(bytes),
    Buffer.from('BIN\0'),
    ...chunks,
  ])
  const data = deflateSync(glb, { level: 9 })
  await writeFile(out + '/' + name + '.bin', data)
  console.log(name, index.length / 3, 'triangles,', Math.round(data.length / 1024), 'KiB')
}
