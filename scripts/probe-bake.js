// Offline authoring pass. Rasterize the actual scene into a fine occupancy
// grid, estimate direct radiance on the occupied faces, then integrate the
// diffuse return at a lattice of probes. Moving subjects use the same probes
// as walls in the browser, but don't cast a permanent shadow into the bake.
import { Vector3, Color, Matrix4 } from 'three'
import { zlibSync } from 'fflate'
import { probeVolumes, radianceRange, upperDeckOffset, upperDeckZ } from '../src/probes.js'

const { floor, ceil, min, max, abs, round, sqrt } = Math
const saturate = (x) => min(1, max(0, x))
const axes = [
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
]
const axesVec = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]
const materials = new WeakMap()
function swatch(material) {
  if (materials.has(material)) return materials.get(material)
  const rgb = material.color.clone()
  const img = material.map?.image
  if (
    (img instanceof HTMLCanvasElement || img instanceof ImageBitmap || img instanceof HTMLImageElement) &&
    img.width > 0
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 8
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, 8, 8)
    const pixels = ctx.getImageData(0, 0, 8, 8).data
    const sum = new Color(0)
    for (let i = 0; i < pixels.length; i += 4) {
      const c = new Color().setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, 'srgb')
      sum.add(c.multiplyScalar(pixels[i + 3] / 255))
    }
    rgb.multiply(sum.multiplyScalar(1 / 64))
  }
  materials.set(material, rgb)
  return rgb
}
function traceDirections(count, stride, distance, upward = false) {
  const out = []
  for (let i = 0; i < count; i++) {
    const y = 1 - (upward ? 1 : 2) * ((i + 0.5) / count)
    const angle = i * 2.39996323,
      r = sqrt(1 - y * y)
    const dir = [Math.cos(angle) * r, y, Math.sin(angle) * r]
    out.push({ y, steps: ray(dir, stride, distance) })
  }
  return out
}
// Exact DDA for rays starting at cell centres. Precompute their offsets.
// A single sentinel around the lattice marks escape for all ray directions.
function ray(dir, stride, distance) {
  const half = dir.map((d) => 0.5 / max(abs(d), 0.00001))
  const step = dir.map((d, i) => Math.sign(d) * stride[i])
  const t = [...half]
  let pos = 0
  const out = []
  for (;;) {
    const i = t[0] <= t[1] && t[0] <= t[2] ? 0 : t[1] <= t[2] ? 1 : 2
    if (t[i] > distance) break
    pos += step[i]
    out.push(pos)
    t[i] += 2 * half[i]
  }
  return Int32Array.from(out)
}
export function bake(scene, sun, id, samples = 80) {
  const [ox, oy, oz, nx, ny, nz, spacing] = probeVolumes[id]
  const border = 10,
    scale = 2,
    cell = spacing / scale
  const X = nx * scale + 2 * border,
    Y = ny * scale + border + max(18, ceil(10 / cell)),
    Z = nz * scale + 2 * border
  const size = X * Y * Z,
    stride = [1, X, X * Y],
    limits = [X, Y, Z]
  const faces = new Uint8Array(size),
    albedo = new Uint32Array(size)
  const radiance = new Float32Array(size * 3)
  const list = []
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++) {
      const i = z * stride[2] + y * X
      if (y === 0 || y === Y - 1 || z === 0 || z === Z - 1) faces.fill(255, i, i + X)
      else faces[i] = faces[i + X - 1] = 255
    }
  const a = [0, 0, 0],
    b = [0, 0, 0],
    c = [0, 0, 0],
    v = new Vector3()
  const write = (i, n, rgb) => {
    if (!faces[i]) list.push(i)
    if (faces[i] !== 255 && (!(albedo[i] >>> 24) || rgb >>> 24)) {
      faces[i] = n
      albedo[i] = rgb
    }
  }
  function point(q, p, index, m) {
    v.fromBufferAttribute(p, index).applyMatrix4(m)
    q[0] = (v.x - ox) / cell + border
    q[1] = (v.y - oy - (id === 'cloud' && v.z < upperDeckZ && v.y > 18 ? upperDeckOffset : 0)) / cell + border
    q[2] = (v.z - oz) / cell + border
  }
  function raster(rgb) {
    for (let k = 0; k < 3; k++) if (min(a[k], b[k], c[k]) >= limits[k] - 1 || max(a[k], b[k], c[k]) < 1) return
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      ex = c[0] - a[0],
      ey = c[1] - a[1],
      ez = c[2] - a[2]
    const xx = abs(dy * ez - dz * ey),
      yy = abs(dz * ex - dx * ez),
      zz = abs(dx * ey - dy * ex)
    const dominant = xx > yy && xx > zz ? 0 : yy > zz ? 1 : 2
    const [u, v, w] = axes[dominant]
    const bu = b[u] - a[u],
      bv = b[v] - a[v],
      cu = c[u] - a[u],
      cv = c[v] - a[v]
    const det = bu * cv - bv * cu
    if (abs(det) < 0.018) return
    const normal = 1 + w * 2 + +(det < 0)
    const u0 = max(1, floor(min(a[u], b[u], c[u]))),
      u1 = min(limits[u] - 2, floor(max(a[u], b[u], c[u])))
    const v0 = max(1, floor(min(a[v], b[v], c[v]))),
      v1 = min(limits[v] - 2, floor(max(a[v], b[v], c[v])))
    const du = b[w] - a[w],
      dv = c[w] - a[w]
    for (let j = v0; j <= v1; j++) {
      const y = j + 0.5 - a[v]
      for (let i = u0; i <= u1; i++) {
        const x = i + 0.5 - a[u],
          f = (x * cv - y * cu) / det,
          g = (y * bu - x * bv) / det
        if (f < -0.003 || g < -0.003 || f + g > 1.003) continue
        const k = floor(a[w] + du * f + dv * g)
        if (k < 1 || k >= limits[w] - 1) continue
        write(i * stride[u] + j * stride[v] + k * stride[w], normal, rgb)
      }
    }
  }
  const mc = new Color(),
    matrix = new Matrix4(),
    tmp = new Matrix4()
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    const mat = o.material
    if (
      !o.isMesh ||
      o.isSkinnedMesh ||
      !mat?.color ||
      mat.transparent ||
      mat.isShaderMaterial ||
      !o.geometry.attributes.position
    )
      return
    for (let q = o; q; q = q.parent) if (q.userData.dynamic || q.isBone || !q.visible) return
    const { position: p, color } = o.geometry.attributes,
      index = o.geometry.index
    const base = swatch(mat)
    const emissive = mat.isMeshBasicMaterial ? 1 : 0
    for (let instance = 0; instance < (o.isInstancedMesh ? o.count : 1); instance++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(instance, tmp)
        matrix.multiplyMatrices(o.matrixWorld, tmp)
      } else matrix.copy(o.matrixWorld)
      for (let i = 0; i < (index?.count || p.count); i += 3) {
        const ia = index ? index.getX(i) : i
        point(a, p, ia, matrix)
        point(b, p, index ? index.getX(i + 1) : i + 1, matrix)
        point(c, p, index ? index.getX(i + 2) : i + 2, matrix)
        const rgb = mat.vertexColors && color ? mc.fromBufferAttribute(color, ia).multiply(base) : base
        raster(
          round(saturate(rgb.r) * 255) |
            (round(saturate(rgb.g) * 255) << 8) |
            (round(saturate(rgb.b) * 255) << 16) |
            (emissive << 24)
        )
      }
    }
  })
  const sunDir = sun.position.clone().sub(sun.target.position).normalize()
  const sunSteps = ray(sunDir.toArray(), stride, ceil(40 / cell))
  const hemi = traceDirections(7, stride, ceil(6 / cell), true)
  function hit(origin, offsets) {
    for (let k = 0; k < offsets.length; k++) {
      const i = origin + offsets[k]
      if (faces[i]) return faces[i] === 255 ? 0 : i
    }
    return 0
  }
  for (const i of list) {
    const packed = albedo[i],
      face = faces[i] - 1
    const n = axesVec[face]
    const j = i + n[0] + n[1] * X + n[2] * X * Y
    const daylight = n[0] * sunDir.x + n[1] * sunDir.y + n[2] * sunDir.z
    const source = daylight > 0 && !faces[j] && !hit(j, sunSteps) ? daylight * sun.intensity : 0
    let sky = 0
    if (!faces[j]) for (const r of hemi) if (!hit(j, r.steps)) sky += 1 / hemi.length
    const emission = packed >>> 24 ? 2.6 : 0
    const diffuse = (0.17 + 0.56 * sky) * (0.73 + 0.27 * n[1]) + emission
    const k = 3 * i
    radiance[k] = ((packed & 255) / 255) * (diffuse + source * sun.color.r)
    radiance[k + 1] = (((packed >> 8) & 255) / 255) * (diffuse + source * sun.color.g)
    radiance[k + 2] = (((packed >> 16) & 255) / 255) * (diffuse + source * sun.color.b)
  }
  const rays = traceDirections(samples, stride, ceil(13 / cell))
  const pixels = new Uint8Array(nx * ny * nz * 4)
  const rgbScale = 255 / (rays.length * radianceRange)
  let ptr = 0
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const i = x * scale + border + 1 + X * (y * scale + border + 1) + stride[2] * (z * scale + border + 1)
        let r = 0,
          g = 0,
          b = 0,
          occ = 0
        for (const dir of rays) {
          const steps = dir.steps
          for (let k = 0; k < steps.length; k++) {
            const j = i + steps[k]
            if (!faces[j]) continue
            if (faces[j] !== 255) {
              const dist = k * cell * 0.68
              const att = 1 / (1 + dist * 0.112)
              occ += (dir.y > 0 ? 1.58 : 0.33) * att
              r += radiance[j * 3] * att
              g += radiance[j * 3 + 1] * att
              b += radiance[j * 3 + 2] * att
            }
            break
          }
        }
        pixels[ptr++] = min(255, round(r * rgbScale))
        pixels[ptr++] = min(255, round(g * rgbScale))
        pixels[ptr++] = min(255, round(b * rgbScale))
        pixels[ptr++] = round(255 * saturate(1 - occ / rays.length))
      }
  // Reversible X prediction tightens the offline package, especially in air.
  for (let i = pixels.length - 1; i >= 4; i--) if (i % (nx * 4) >= 4) pixels[i] -= pixels[i - 4]
  const compressed = zlibSync(pixels, { level: 9 })
  let str = ''
  for (let i = 0; i < compressed.length; i += 0x4000)
    str += String.fromCharCode(...compressed.subarray(i, i + 0x4000))
  return { payload: btoa(str), surfaces: list.length, probes: nx * ny * nz }
}
