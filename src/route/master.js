import * as T from 'three'
import { inflateSync } from 'fflate'
import districts from '../assets/city/districts.js'
import layout from '../assets/city/layout.json' with { type: 'json' }

// Expand only the current stop. Flat-shaded surfaces, emitters and glazing
// have their own batches. No per-object materials or draw calls in the loop.
export function unpack(bytes) {
  const data = inflateSync(bytes)
  const [step, count, n, faces] = new Uint32Array(data.buffer, data.byteOffset, 4)
  let cursor = 16
  const unsigned = () => {
    let v = 0,
      shift = 0
    do {
      const b = data[cursor++]
      v |= (b & 127) << shift
      if (b < 128) return v
      shift += 7
    } while (shift < 32)
    throw Error('Corrupt map')
  }
  const delta = () => {
    const v = unsigned()
    return (v >>> 1) ^ -(v & 1)
  }
  const colors = [],
    types = []
  for (let i = 0; i < n; i++) {
    const rgb = data[cursor++] * 65536 + data[cursor++] * 256 + data[cursor++]
    colors.push(new T.Color(rgb))
    types.push(data[cursor++])
  }
  let x = 0,
    y = 0,
    z = 0
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < pos.length; ) {
    pos[i++] = (x += delta()) / step
    pos[i++] = (y += delta()) / step
    pos[i++] = (z += delta()) / step
  }
  const counts = new Uint32Array(8),
    triangles = new Uint32Array(faces * 4)
  let prev = 0
  for (let i = 0; i < triangles.length; ) {
    const key = unsigned()
    counts[types[key]]++
    triangles[i++] = key
    triangles[i++] = prev += delta()
    triangles[i++] = prev += delta()
    triangles[i++] = prev += delta()
  }
  if (cursor !== data.length) throw Error('Incomplete district')
  const bins = Array.from(counts, (num) =>
    num
      ? {
          pos: new Float32Array(num * 9),
          rgb: new Uint8Array(num * 9),
          cursor: 0,
        }
      : null
  )
  for (let i = 0; i < triangles.length; ) {
    const key = triangles[i++],
      { r, g, b } = colors[key],
      dst = bins[types[key]]
    let k = dst.cursor
    for (let j = 0; j < 3; j++) {
      const l = triangles[i++] * 3
      dst.pos[k] = pos[l]
      dst.rgb[k++] = Math.round(r * 255)
      dst.pos[k] = pos[l + 1]
      dst.rgb[k++] = Math.round(g * 255)
      dst.pos[k] = pos[l + 2]
      dst.rgb[k++] = Math.round(b * 255)
    }
    dst.cursor = k
  }
  return bins
}

export function master(parent, id, ground = null, water = null) {
  const root = new T.Group(),
    roof = new T.Group()
  root.name = 'Bangkok_Master_WIP / ' + id
  root.userData.roof = roof
  root.userData.source = layout[id]
  parent.add(root)
  root.add(roof)
  // A custom ground material gets mapped onto the source slab itself.
  if (ground?.isMesh) ground.removeFromParent()
  const bytes = Uint8Array.from(atob(districts[id]), (c) => c.charCodeAt(0))
  const bins = unpack(bytes)
  bins.forEach((bin, i) => {
    if (!bin) return
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(bin.pos, 3))
    geo.computeVertexNormals()
    const style = i === 7 ? 0 : i % 3
    let mat
    if (i === 7 && water) {
      mat = water
    } else if (i === 6 && ground) {
      mat = ground.material || ground
      const uv = new Float32Array((bin.pos.length * 2) / 3)
      const w = ground.geometry?.parameters?.width || 97,
        d = ground.geometry?.parameters?.height || 97
      for (let a = 0, k = 0; a < bin.pos.length; a += 3) {
        uv[k++] = bin.pos[a] / w + 0.5
        uv[k++] = -bin.pos[a + 2] / d + 0.5
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
      mat.side = T.DoubleSide
      ground.geometry?.dispose()
    } else {
      geo.setAttribute('color', new T.BufferAttribute(bin.rgb, 3, true))
      const opts = { vertexColors: true, side: T.DoubleSide }
      mat =
        style === 1
          ? new T.MeshBasicMaterial(opts)
          : new T.MeshStandardMaterial({
              ...opts,
              roughness: style === 2 ? 0.24 : 0.77,
              metalness: style === 2 ? 0.14 : 0.035,
              transparent: style === 2,
              opacity: style === 2 ? 0.42 : 1,
              depthWrite: style !== 2,
            })
      if (id === 'temple') {
        mat.emissive?.setHex(0xffb340)
        mat.emissiveIntensity = 0.098
      }
      if (style === 2) mat.forceSinglePass = true
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.name =
      id + ' / ' + ['structure', 'illuminated', 'glass', 'roof', 'lights', 'skylight', 'ground', 'lake'][i]
    mesh.receiveShadow = !style
    mesh.castShadow = !(globalThis.LOW || i !== 0 || id === 'airport' || id === 'temple' || id === 'bank')
    ;(i >= 3 && i < 6 ? roof : root).add(mesh)
  })
  return root
}
