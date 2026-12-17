import { local, choose, pivots, read } from './source.mjs'
import { rampHeight } from '../../src/route/terrain.js'

// These are editorial cuts of the *evaluated master*. X and Z remain in
// metres for all character interactions. Longer empty spans compress to fit
// the playable sequence. Y is re-based at each walking surface.
const stage = {
  airport: {},
  motorway: { angle: 84.25, scale: [0.52, 1, 52 / 6483] },
  cloud: { scale: [0.88, 0.86, 0.64], offset: [0, 1.06, 1] },
  siam: { scale: [1, 1, 1.58], offset: [0, -0.015, -9.4] },
  yaowarat: { offset: [0, -0.006, 0] },
  field: { scale: [0.26, 0.9, 0.146] },
  temple: { angle: 184, scale: [0.61, 0.7, 0.61], offset: [0, -0.04, -74] },
  craft: { scale: [0.43, 0.65, 0.43], offset: [0, 0, -18] },
  bank: { angle: 80, scale: [0.43, 0.49, 0.43] },
  // Compact the skyline as a whole for the travelling window shots.
  truepark: { transit: true, scale: [0.37, 0.42, 0.37] },
  em: { transit: true, scale: [0.45, 0.46, 0.45] },
  lumphini: { transit: true, scale: [0.42, 0.41, 0.42] },
  central: { transit: true, scale: [0.55, 0.58, 0.55] },
  wat: { transit: true, scale: [0.39, 0.46, 0.39] },
}
const num = (v) => Math.round(v * 1000) / 1000
const box = (o, h = o.size[1]) => [o.center[0], o.center[2], o.size[0], o.size[2], h].map(num)
const fits = (o, w, d) => Math.abs(o.center[0]) < w && Math.abs(o.center[2]) < d
const shift = (o, v) => {
  for (let i = 0; i < o.points.length; i++) o.points[i] += v[i % 3]
  for (let i = 0; i < 3; i++) {
    o.min[i] += v[i]
    o.max[i] += v[i]
    o.center[i] += v[i]
  }
}
function rootAt(o) {
  const ps = o.points,
    base = o.min[1] + 0.46
  let x = 0,
    z = 0,
    n = 0
  for (let i = 0; i < ps.length; i += 3)
    if (ps[i + 1] < base) {
      x += ps[i]
      z += ps[i + 2]
      n++
    }
  return [num(x / n), num(z / n)]
}

// Intersect the actual water triangles with horizontal rows. Adjacent
// channels are merged so the dog and ball follow the irregular lakeshore.
function lakeshore(o) {
  const { indices, slots } = read(o.geometry),
    ps = o.points,
    rows = []
  const unit = 0.55
  for (let z = o.min[2]; z <= o.max[2] + 0.001; z += unit) {
    const spans = []
    for (let face = 0; face < slots.length; face++) {
      if (slots[face] !== 1) continue
      const xs = []
      for (let i = 0; i < 3; i++) {
        const a = indices[3 * face + i] * 3,
          b = indices[3 * face + ((i + 1) % 3)] * 3
        const u = (z - ps[a + 2]) / (ps[b + 2] - ps[a + 2])
        if (u >= 0 && u <= 1) xs.push(ps[a] + (ps[b] - ps[a]) * u)
      }
      if (xs.length > 1) spans.push([Math.min(...xs), Math.max(...xs)])
    }
    spans.sort((a, b) => a[0] - b[0])
    const out = []
    for (const [a, b] of spans) {
      const last = out.at(-1)
      if (last && last[1] + 0.09 >= a) last[1] = Math.max(last[1], b)
      else out.push([a, b])
    }
    for (const [a, b] of out)
      rows.push([num((a + b) * 0.5), num(z), num(b - a + 0.19), num(unit + 0.01), 0.066])
  }
  return rows
}

export function district(id) {
  const { scale, offset, angle } = stage[id]
  const pivot = pivots[id].slice()
  if (angle != null) pivot[2] = angle
  const solids = [],
    items = [],
    marks = {},
    seen = new Set()
  const manifest = { pivot, scale, offset, solids, marks }
  let seed = 16
  const coin = (weight) => (seed = (seed * 48271) % 2147483647) / 2147483647 < weight
  for (const src of choose(id)) {
    // Some text is present both as a linked curve and an evaluated mesh.
    const key = [src.name, ...src.matrix].join('/')
    if (seen.has(key)) continue
    seen.add(key)
    const o = local(src, pivot, scale)
    if (offset) shift(o, offset)
    const { name, collection, min, max, center, points } = o
    const k = Number.parseInt(collection, 10)
    const [x, , z] = center
    let step = 1,
      cap = Infinity,
      roof = false
    if (stage[id].transit) {
      if (
        /vehicles|traffic|pedestrians|people|overhead structure|elevated railway|Utility poles/i.test(
          collection
        )
      )
        continue
      if (/tree|palm|plant|garden|hedge/i.test(collection)) {
        if (id !== 'lumphini' && !coin(0.19)) continue
        step = 22
        cap = id === 'lumphini' ? 109 : 34
      } else if (/signage|lettering/i.test(collection)) {
        step = 4
        cap = 310
      } else {
        step = 10
        cap = 263
      }
    }
    if (id === 'lumphini') {
      if (name.startsWith('Ground |')) marks.ground = box(o)
      if (name.startsWith('Park |')) {
        step = 2
        cap = 3700
      }
      if (name.startsWith('Park lake')) {
        solids.push(...lakeshore(o))
        marks.lake = box(o)
        step = 1
        cap = 1800
      }
      if (/^(Canopy |Plaza rain tree|Palm )/.test(name)) {
        // The small-area bark mesh vanishes in a full crown simplification.
        // Budget it independently, and restore vertical clearance along
        // walking paths after compressing the large park.
        const [u, v] = rootAt(o)
        if (/^Palm 07/.test(name)) continue
        if (u > -21 && u < 41 && v > -49 && v < 22) solids.push([u, v, 0.372, 0.372, 3.44])
        for (let j = 1; j < points.length; j += 3) {
          points[j] = Math.max(0.026, points[j] * 1.51 + 0.53 * Math.min(1, points[j] / 0.79) - 0.071)
        }
        if (name.startsWith('Palm')) {
          step = 3
          cap = 1330
        } else {
          o.tree = true
          cap = 373
          step = 6
        }
      }
      if (name.startsWith('White park lamp') && z < 22) solids.push([num(x), num(z), 0.17, 0.17, 1.75])
      if (name.startsWith('Park benches')) {
        // Seats may be packed into one Blender mesh. Group them by centre.
        const parts = []
        for (let i = 0; i < points.length; i += 3) {
          const x = points[i],
            z = points[i + 2]
          const part = parts.find((g) => Math.hypot(g[0] - x, g[1] - z) < 1.76)
          if (!part) parts.push([x, z, x, z, x, z])
          else {
            part[2] = Math.min(x, part[2])
            part[3] = Math.min(z, part[3])
            part[4] = Math.max(x, part[4])
            part[5] = Math.max(z, part[5])
          }
        }
        for (const [, , x, z, x2, z2] of parts)
          if (z < 22) solids.push([(x + x2) * 0.5, (z + z2) * 0.5, x2 - x, z2 - z, 0.52].map(num))
      }
    }
    if (id === 'airport') {
      if ((k === 4 || k === 6) && fits(o, 9.75, 13.5)) continue
      if (k === 6 && Math.abs(x) < 10.2) continue
      if (k === 5 && Math.abs(x) < 9.1 && max[1] < 2.51) continue
      // Flight board rows become live CanvasTexture text in sets.js.
      if (/Flight information row|Counter number|Counter status|Conveyor belt rib|Kiosk label/.test(name))
        continue
      if (k === 5 && Math.abs(z) < 9.1 && Math.abs(x) < 9.3) continue
      if (k === 7) {
        cap = 130
        step = 2
      }
      if (k === 2) {
        step = 4
        cap = 56
      }
      if (k === 3 || k === 4) {
        step = 3
        cap = 36
      }
      if (k === 6) {
        step = 4
        cap = 36
      }
      if (k === 5) cap = 310
      if (k === 9) step = 6
      if (min[1] > 8) roof = true
      if (name === 'Main polished concourse') marks.floor = box(o)
    }
    if (id === 'motorway') {
      // Section the deck on its two grade breaks. Keep the master width,
      // thickness and origin. The collision solver reads this same profile.
      const { indices } = read(o.geometry)
      const cells = []
      for (const [start, end] of [
        [min[2], -17],
        [-17, 9],
        [9, max[2]],
      ]) {
        const span = points.slice()
        for (let i = 0; i < span.length; i += 3) {
          const z = span[i + 2] < 0 ? start : end
          span[i + 1] += rampHeight(z)
          span[i + 2] = z
        }
        cells.push({ ...o, points: span, indices, step })
      }
      items.push(...cells)
      marks.deck = box(o)
      continue
    }
    if (id === 'cloud') {
      if (/sign terrace railing|Garden benches|North terrace|North upper lawn/i.test(name)) continue
      if (/freestanding white logo/.test(name)) {
        cap = 5000
        marks.sign = box(o, 2.62)
        solids.push(marks.sign)
      }
      if (/glazed lift pavilion base/.test(name)) {
        // Keep the authored footprint. The interactive replacement has
        // a flush threshold and sliding panels on both floors.
        marks.lift = box(o, 4.42)
        continue
      }
      if (
        /lift pavilion interior core|Glass pavilion \| individual window panes and frame/.test(name) &&
        x > 14 &&
        z < -45
      )
        continue
      if (/timber stake support/.test(name)) continue
      if (/trunk|branches/.test(name)) {
        const [u, v] = rootAt(o)
        if (v > 5 && v < 13 && Math.abs(u) < 12) continue
        if (Math.abs(u) < 20.1 && v > -51 && v < 31) solids.push([u, v, 0.59, 0.59, 5.1])
        cap = 360
        step = 4
      }
      if (/foliage|leaves/.test(name)) {
        if (z > 5 && z < 13 && Math.abs(x) < 12) continue
        cap = 1480
        step = 13
      }
      if (k === 8) {
        if (!/plant [0-9]|understory/.test(name)) continue
        // No shrubs or sloping terrain across the clinic threshold.
        if (z > 17 && z < 33 && Math.abs(x) < 9) continue
        if (Math.abs(x) < 14.1 && z > 4.6 && z < 16.6) continue
        if (z > 16 && z < 30 && Math.abs(x) < 5 && x > 1.12) continue
        if (Math.abs(x) < 5.4 && z < 1) continue
        if (!coin(0.105)) continue
        step = 8
        cap = 49
      }
      if (/grass blades/.test(name)) continue
      if (/walkways|great central lawn|concrete base|podium structural slab/i.test(name)) {
        for (let i = 1; i < points.length; i += 3)
          points[i] = /walkways/i.test(name)
            ? Math.min(1.25, 1.264 + (points[i] - 1.27) * 0.42)
            : /great central lawn/i.test(name)
              ? Math.min(1.238, points[i])
              : /concrete base/i.test(name)
                ? Math.min(1.225, 1.225 + (points[i] - 1.086) * 0.9)
                : points[i]
      }
      if (/garden pergola/i.test(name)) {
        // Only columns that reach the ground need to enter the path solver.
        const posts = new Set()
        for (let i = 0; i < points.length; i += 3) {
          if (points[i + 1] > 1.5) continue
          const px = Math.round(points[i] * 2) / 2,
            pz = Math.round(points[i + 2] * 2) / 2
          if (Math.abs(px) < 4.2) posts.add(px + ',' + pz)
        }
        for (const b of posts) solids.push([...b.split(',').map(Number), 0.35, 0.37, 4.1])
      }
    }
    if (id === 'siam') {
      if (/Recessed reflecting pool basin/.test(name)) {
        marks.pool = box(o, 0.69)
        solids.push(marks.pool)
      }
      if (/Elevated rail pier/.test(name) && Math.abs(x) < 23) solids.push(box(o))
      if (/trunk section 00/.test(name) && Math.abs(x) < 23) solids.push([num(x), num(z), 0.78, 0.78, 6.1])
      if (/Stone bench seat/.test(name) && Math.abs(x) < 23) solids.push(box(o, 0.72))
      if (/Direction label|Fine gold plate border/.test(name)) continue
      if (k === 8) {
        step = 2
        cap = 38
      }
      if (k === 5) cap = 75
      if (k === 10) cap = 102
      if (k === 4) cap = 1300
      if (k === 9) cap = 55
    }
    if (id === 'yaowarat') {
      if (k === 7 || /Helmeted rider/.test(name)) continue
      if (
        /cart, canopy|menu fascia|food stools|tyres and alloy|body, cabin|scooter body|traffic cone|bus body/i.test(
          name
        ) &&
        Math.abs(z) < 29
      )
        continue
      if (/utility line|over-road utility cable/i.test(name)) {
        cap = 50
        step = 2
      }
      if (/Asphalt carriageway/.test(name)) marks.road = box(o)
      if (Math.abs(z) > 36) {
        step = 4
        cap = 170
      }
      if (/projecting sign|market sign/i.test(name)) cap = 420
    }
    if (id === 'field') marks.lawn = box(o)
    if (id === 'temple') {
      step = 5
      cap = 1300
    }
    if (id === 'craft' && (Math.abs(x) > 125 || Math.abs(x) < 16)) continue
    if (id === 'bank') {
      if (k === 9 || k === 4 || k === 5) continue
      step = 3
      cap = 17000
    }
    items.push({ ...o, step, cap, roof })
  }
  return { items, manifest }
}
export const districts = Object.keys(stage)
