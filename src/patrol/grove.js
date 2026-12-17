// One opaque draw per district for the trunks, changing leaflet angles
// and snagged edges of the fan of fronds. These are folded strips of
// geometry, so the canopy also casts a broken shadow on the walkway.
import { T, V, PI, sin, cos, random, add } from '../stage.js'
export function grove(scene, trees) {
  const pos = [],
    shades = [],
    indices = []
  const r = random(30419)
  const green = [0x4d762b, 0x435f1f, 0x335425, 0x275022, 0x557533, 0x7a8728, 0x2c5626]
  const weight = new T.Color()
  const push = (v, color, f) => {
    const i = pos.length / 3
    pos.push(v.x, v.y, v.z)
    weight.setHex(color).multiplyScalar(f)
    shades.push(weight.r, weight.g, weight.b)
    return i
  }
  const quad = (n, m, k, l) => indices.push(n, m, k, n, k, l)
  const up = new V(0, 1, 0)
  // A rib, two sides with different albedo, then the tapering tip.
  function blade(base, dir, lateral, bend, width, hue, brightness) {
    const mid = base.clone().addScaledVector(dir, 0.476).addScaledVector(up, bend)
    const a = push(base, hue, 0.42 * brightness)
    const b = push(mid.clone().addScaledVector(lateral, width), hue, brightness)
    const c = push(mid.clone().addScaledVector(up, width * 0.81), hue, brightness * 1.43)
    const d = push(mid.clone().addScaledVector(lateral, -width), hue, brightness * 0.68)
    const e = push(base.clone().add(dir), hue, brightness * 0.92)
    indices.push(a, b, c, b, e, c, a, c, d, d, c, e)
  }
  for (const [x, y, z, size] of trees) {
    const base = new V(x, y, z)
    const height = r(3.42, 4.47) * size
    const lean = r(-0.094, 0.094)
    const cx = (h) => x + h * lean + sin(h * 1.22) * 0.092
    const cz = (h) => z + 0.076 * cos(h * 1.53)
    const sides = 10,
      rings = 42
    for (let j = 0; j <= rings; j++) {
      const h = (height * j) / rings
      const radius =
        size *
        (0.118 +
          0.116 * Math.exp(-h * 2) +
          0.047 * Math.max(0, h / height - 0.65) * 3 +
          (j % 2) * 0.015 +
          r(-0.004, 0.004))
      const hue = h / height > 0.87 ? 0x746d35 : r.pick([0x726147, 0x917056, 0x745839, 0x6e5d4e, 0x68584b])
      for (let k = 0; k < sides; k++) {
        const a = (k * PI * 2) / sides
        const i = push(
          new V(cx(h) + sin(a) * radius, y + h + r(-0.018, 0.018), cz(h) + cos(a) * radius),
          hue,
          r(0.74, 1.23) * (j % 2 ? 0.65 : 1.17)
        )
        const next = k < sides - 1 ? i + 1 : i + 1 - sides
        if (j) quad(i - sides, next - sides, next, i)
      }
    }
    const crown = new V(cx(height), y + height, cz(height))
    const count = globalThis.LOW ? 12 : 18
    for (let j = 0; j < count; j++) {
      const elevation = j / count
      const a = j * 2.398 + r(-0.17, 0.17)
      const outward = new V(sin(a), 0, cos(a)),
        side = new V(cos(a), 0, -sin(a))
      const span = r(1.74, 2.54) * size * (1 - 0.44 * elevation ** 3)
      const rise = elevation * 1.32 - 0.58 + r(-0.104, 0.174)
      const twist = r(-0.29, 0.29)
      const point = (t) =>
        crown
          .clone()
          .addScaledVector(outward, span * t)
          .addScaledVector(side, twist * t * t)
          .addScaledVector(up, span * (t * rise + 1.48 * t * (1 - t)))
      const hue = r.pick(green)
      const rib = 0x849143
      let prev
      const n = globalThis.LOW ? 12 : 25
      for (let k = 0; k <= n; k++) {
        const t = k / n
        const q = point(t)
        const w = (0.033 - 0.03 * t) * size
        const m = push(q.clone().addScaledVector(side, w), rib, 0.93)
        push(q.clone().addScaledVector(side, -w), rib, 0.71)
        if (k) quad(prev, prev + 1, m + 1, m)
        prev = m
        if (k < 2) continue
        for (const sign of [-1, 1]) {
          if (r.chance(0.034)) continue
          const u = Math.min(0.997, t + r(-0.017, 0.017))
          const scale = size * r(0.82, 1.16) * (1 - 0.73 * t ** 3) * (0.64 + 0.42 * sin(t * PI))
          const bladeDir = side
            .clone()
            .multiplyScalar(sign * r(0.325, 0.474))
            .addScaledVector(outward, 0.13 + t * 0.24)
          bladeDir.y = rise * 0.16 - r(0.176, 0.457) + sign * twist * 0.35
          blade(
            point(u),
            bladeDir.multiplyScalar(scale),
            outward,
            r(0.057, 0.124) * scale,
            size * r(0.052, 0.078) * (globalThis.LOW ? 1.46 : 1),
            k % 4 ? hue : r.pick(green),
            r(0.79, 1.38) * (0.74 + 0.62 * elevation)
          )
        }
      }
    }
    for (let j = 0; j < 135; j++) {
      const a = j * 2.4,
        pos = r(0.22, 0.82) * size
      const sideways = new V(cos(a), 0, -sin(a))
      const dir = new V(sin(a), 0, cos(a))
      const root = base.clone().addScaledVector(dir, pos)
      const tip = dir.clone().multiplyScalar(0.27 * size)
      tip.y = r(0.11, 0.52) * size
      blade(root, tip, sideways, r(0.06, 0.22) * size, r(0.051, 0.097) * size, r.pick(green), r(0.63, 1.59))
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geo.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.72 })
  const mesh = add(scene, new T.Mesh(geo, mat))
  mesh.castShadow = mesh.receiveShadow = true
}
