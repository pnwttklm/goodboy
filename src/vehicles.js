import * as T from 'three'
import { model } from './cast.js'

// All vehicle geometry lives in a single vertex-coloured mesh per vehicle.
// The profile coordinates are in metres. Front is +Z.
const templates = new Map()
const finish = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.67,
  metalness: 0.16,
})
finish.userData.coachwork = true
const tire = 0x1c1e1d,
  steel = 0x96a09a,
  dark = 0x2d3736,
  rearLight = 0xa21e16,
  pale = 0xfff0bd,
  signal = 0xf5a329,
  glass = 0x28434a,
  chrome = 0xc9d0bc,
  yellow = 0xe9ac1a,
  rocker = 0x454a44
function build(kind, color, damaged, low) {
  let vertices = [],
    enamel = [],
    colours = [],
    palette = new Map(),
    seed = 454
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tint = (c, k) => new T.Color(c).multiplyScalar(k).getHex()
  function vertex(p, c, k) {
    let a = palette.get(c)
    if (!a) {
      a = new T.Color(c)
      palette.set(c, a)
    }
    vertices.push(...p)
    enamel.push(
      c === glass
        ? 1
        : c === rearLight
          ? 2
          : c === pale
            ? 3
            : c === tire
              ? 0.02
              : c === chrome || c === steel
                ? 0.77
                : 0.49
    )
    colours.push(a.r * k, a.g * k, a.b * k)
  }
  function triangle(a, b, c, col, ka = 1, kb = 1, kc = 1) {
    vertex(a, col, ka)
    vertex(b, col, kb)
    vertex(c, col, kc)
  }
  function q(a, b, c, d, col, bottom = 1, top = 1) {
    triangle(a, b, c, col, bottom, bottom, top)
    triangle(a, c, d, col, bottom, top, top)
  }
  const side = (x, y, z, w, h, c, b = 1, t = 1) =>
    q(
      [x, y - h / 2, z - w / 2],
      [x, y - h / 2, z + w / 2],
      [x, y + h / 2, z + w / 2],
      [x, y + h / 2, z - w / 2],
      c,
      b,
      t
    )
  const end = (x, y, z, w, h, c, b = 1, t = 1) =>
    q(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      c,
      b,
      t
    )
  const deck = (x, y, z, w, d, c) =>
    q(
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      [x - w / 2, y, z - d / 2],
      c
    )
  function box(x, y, z, w, h, d, c) {
    side(x - w / 2, y, z, d, h, c, 0.79, 1)
    side(x + w / 2, y, z, d, h, c, 0.79, 1)
    end(x, y, z - d / 2, w, h, c, 0.8, 1)
    end(x, y, z + d / 2, w, h, c, 0.8, 1)
    deck(x, y + h / 2, z, w, d, c)
    if (!low) deck(x, y - h / 2, z, w, d, c)
  }
  // Chamfered horizontal cross-sections with separate front/rear overhangs
  function hull(levels) {
    let last
    for (let [y, w, z0, z1, corner, c] of levels) {
      const r = [
        [w - corner, y, z1],
        [w, y, z1 - corner],
        [w, y, z0 + corner],
        [w - corner, y, z0],
        [-w + corner, y, z0],
        [-w, y, z0 + corner],
        [-w, y, z1 - corner],
        [-w + corner, y, z1],
      ]
      if (last) for (let i = 0; i < 8; i++) q(last[i], last[(i + 1) % 8], r[(i + 1) % 8], r[i], c, 0.73, 1)
      last = r
    }
    const c = levels.at(-1)[5]
    for (let i = 1; i < 7; i++) triangle(last[0], last[i], last[i + 1], c)
  }
  function cylinder(a, b, r, c, n, cap = true) {
    let axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    let u = new T.Vector3(0, Math.abs(axis.y) > 0.92 ? 0 : 1, Math.abs(axis.y) > 0.92 ? 1 : 0)
      .cross(axis)
      .normalize()
    let v = axis.clone().cross(u)
    let pa, pb
    for (let j = 0; j <= n; j++) {
      let t = (j * Math.PI * 2) / n,
        offset = u
          .clone()
          .multiplyScalar(r * Math.cos(t))
          .addScaledVector(v, r * Math.sin(t))
      let A = a.map((x, i) => x + offset.getComponent(i)),
        B = b.map((x, i) => x + offset.getComponent(i))
      if (j) {
        q(pa, A, B, pb, c)
        if (cap) {
          triangle(b, pb, B, c)
          if (!low) triangle(a, A, pa, c)
        }
      }
      pa = A
      pb = B
    }
  }
  const pipe = (a, b, r = 0.02, c = steel) => cylinder(a, b, r, c, low ? 3 : 6, false)
  function wheel(x, z, r, width, s = 1) {
    let f = x + (s * width) / 2,
      n = low ? 14 : 30
    cylinder([x - (s * width) / 2, r, z], [f, r, z], r, tire, n)
    cylinder([f, r, z], [f + s * 0.016, r, z], r * 0.595, steel, n)
    if (low) {
      side(f + s * 0.018, r, z, r * 0.46, r * 0.46, rocker)
      for (let i = 0; i < 4; i++)
        side(
          f + s * 0.02,
          r + 0.391 * r * Math.sin((Math.PI * i) / 2),
          z + 0.391 * r * Math.cos((Math.PI * i) / 2),
          r * 0.173,
          r * 0.173,
          dark
        )
    } else {
      const rim = (dr, a, depth) => [f + depth * s, r + dr * r * Math.cos(a), z + dr * r * Math.sin(a)]
      cylinder([f + s * 0.014, r, z], [f + s * 0.018, r, z], r * 0.53, 0x222826, 20)
      cylinder([f + s * 0.018, r, z], [f + s * 0.036, r, z], r * 0.177, steel, 12)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        q(
          rim(0.123, a - 0.23, 0.033),
          rim(0.153, a + 0.23, 0.033),
          rim(0.55, a + 0.19, 0.023),
          rim(0.55, a + 0.057, 0.023),
          i % 2 ? chrome : steel
        )
        q(
          rim(0.8, a - 0.07, 0.001),
          rim(0.8, a + 0.07, 0.001),
          rim(0.85, a + 0.057, 0.001),
          rim(0.85, a - 0.057, 0.001),
          0x292a28
        )
      }
    }
  }
  function mirror(s, x, h, z, d = 0.08) {
    pipe([s * x, h - 0.1, z], [s * (x + 0.12), h, z], 0.023, dark)
    box(s * (x + 0.13), h, z, 0.157, 0.094, d, dark)
    end(s * (x + 0.13), h, z - d * 0.5 - 0.002, 0.13, 0.067, steel)
  }
  function plate(x, y, z, s = 1, taxi = false) {
    end(x, y, z, 0.33, 0.153, taxi ? yellow : 0xc7c5ac)
    if (!low) {
      for (let i = 0; i < 7; i++)
        end(x - 0.116 + 0.038 * i, y + 0.013, z + 0.002 * s, 0.016 + 0.006 * (i % 2), 0.055, dark)
      end(x, y - 0.043, z + 0.002 * s, 0.14, 0.012, dark)
    }
  }
  function scuffs(w, h, z0, z1) {
    for (let s of [-1, 1])
      for (let i = 0; i < (low ? 9 : 39); i++) {
        let z = z0 + random() * (z1 - z0),
          y = h + random() * 0.33,
          d = random() * 0.14 + 0.013
        triangle(
          [w * s, y, z],
          [w * s, y + 0.006, z + d],
          [w * s, y + random() * 0.022, z - 0.062],
          i % 4 === 0 ? steel : 0x655549
        )
      }
  }
  function glassDamage(a, b, y0, y1, z0, z1) {
    function point(x, y) {
      return [x, y, z0 + ((z1 - z0) * (y - y0)) / (y1 - y0) + 0.013]
    }
    const x = (a + b) * 0.5,
      y = (y0 + y1) * 0.5
    for (let i = 0; i < 9; i++) {
      let t = i * 2.4,
        r = 0.075 + random() * 0.15
      triangle(
        point(x - 0.006, y),
        point(x + 0.005, y + 0.007),
        point(x + Math.sin(t) * r, y + Math.cos(t) * r),
        0xa1bbb3
      )
    }
  }
  function car() {
    const truck = kind === 'pickup',
      taxi = kind === 'taxi',
      paint = taxi ? 0x08734a : color,
      upper = taxi ? yellow : paint
    const w = truck ? 0.946 : 0.887,
      f = truck ? 2.52 : 2.21,
      b = truck ? -2.52 : -2.2,
      mid = truck ? 1.15 : 0.987,
      H = truck ? 1.78 : 1.468
    const cab0 = truck ? -0.77 : -1.604,
      cab1 = truck ? 1.324 : 1.189,
      roof0 = truck ? -0.674 : -0.97,
      roof1 = truck ? 0.763 : 0.479,
      R = w - 0.195
    hull([
      [0.205, w - 0.111, b + 0.116, f - 0.165, 0.18],
      [0.31, w - 0.048, b + 0.029, f - 0.066, 0.18, rocker],
      [0.45, w, b, f, 0.136, paint],
      [mid - 0.221, w, b, f, 0.136, paint],
      [mid - 0.111, w - 0.016, b + 0.025, f - 0.028, 0.167, paint],
      [mid - 0.044, w - 0.05, b + 0.063, f - 0.131, 0.156, paint],
      [mid, w - 0.079, b + 0.098, f - 0.164, 0.174, upper],
    ])
    hull([
      [mid - 0.004, w - 0.055, cab0, cab1, 0.082],
      [H - 0.055, R, roof0, roof1, 0.095, glass],
      [H, R - 0.065, roof0 + 0.04, roof1 - 0.057, 0.08, upper],
    ])
    const z0 = cab1 + 0.01,
      z1 = roof1 + 0.01,
      top = H - 0.055
    q([-w + 0.135, mid, z0], [w - 0.135, mid, z0], [R - 0.09, top, z1], [-R + 0.09, top, z1], glass, 0.34, 2.3)
    for (let s of [-1, 1]) {
      let lower = s * (w - 0.052),
        high = s * (R + 0.004)
      function pillar(a, b, d, c) {
        q([lower, mid, a - d], [lower, mid, a + d], [high, top, b + d], [high, top, b - d], c)
      }
      pillar(cab0 + 0.089, roof0 + 0.103, 0.061, upper)
      pillar(cab1 - 0.087, roof1 - 0.09, 0.047, upper)
      pillar(truck ? 0.227 : -0.056, truck ? 0.2 : -0.085, 0.036, tire)
      if (!truck) pillar(-1.085, -0.757, 0.024, tire)
      pipe([s * (w - 0.128), mid, z0], [s * (R - 0.084), top, z1], 0.034, upper)
      if (!low)
        pipe([s * 0.073, mid + 0.032, z0 - 0.015], [s * 0.56, mid + 0.071, z0 + (z1 - z0) * 0.067], 0.012, tire)
      // Sills and panel shut lines
      side(s * (w + 0.003), mid - 0.245, (cab1 + cab0) / 2, cab1 - cab0, 0.032, truck ? steel : dark)
      side(s * (w + 0.003), 0.48, (b + f) * 0.5, f - b - 0.38, 0.055, rocker)
      for (let u of [cab0 + 0.277, truck ? 0.2 : -0.065, cab1 - 0.085])
        side(s * (w + 0.004), (mid + 0.235) / 2, u, 0.016, mid - 0.681, dark)
      for (let u of [cab0 + 0.422, truck ? 0.32 : 0.093])
        side(s * (w + 0.006), mid - 0.302, u, 0.153, 0.034, chrome)
      mirror(s, w - 0.071, mid + 0.051, cab1 - 0.291)
      for (let z of [truck ? -1.642 : -1.341, truck ? 1.651 : 1.394]) {
        const r = truck ? 0.379 : 0.323
        wheel(s * (w - 0.061), z, r, 0.23, s)
        for (let i = 0; i < 8; i++) {
          const v = (i, d) => [
            s * (w + 0.017),
            r + Math.sin((Math.PI * i) / 8) * (r + d),
            z + Math.cos((Math.PI * i) / 8) * (r + d),
          ]
          q(v(i, 0.002), v(i + 1, 0.002), v(i + 1, 0.038), v(i, 0.038), dark)
        }
      }
      if (taxi) {
        side(s * (w + 0.005), 0.686, 0.468, 0.61, 0.064, 0xeadfb8)
        for (let j = 0; j < 5; j++) side(s * (w + 0.008), 0.683, 0.23 + 0.083 * j, 0.025, 0.047, paint)
        side(s * (w + 0.005), 0.601, 0.42, 0.39, 0.021, 0xebcd79)
      }
      if (truck) {
        box(s * (w - 0.137), mid + 0.041, -1.617, 0.108, 0.087, 1.58, steel)
        side(s * (w + 0.007), 0.85, b + 0.263, 0.189, 0.062, rearLight)
      }
    }
    if (!truck && taxi) {
      box(0, H + 0.067, -0.1, 0.47, 0.119, 0.165, 0xffdf7a)
      end(0, H + 0.064, -0.014, 0.426, 0.092, 0x39563f)
      for (let i = 0; i < 4; i++) end(-0.118 + i * 0.08, H + 0.066, -0.01, 0.037, 0.061, pale)
    }
    if (truck) {
      deck(0, mid + 0.016, -1.61, 1.48, 1.503, dark)
      for (let i = -5; i <= 5; i++) box(i * 0.119, mid + 0.037, -1.61, 0.021, 0.043, 1.39, rocker)
      end(0, mid - 0.258, b - 0.012, 0.298, 0.074, dark)
    }
    // Broad chrome nose, recessed intake grille, lens clusters
    const y = mid - 0.317
    end(0, y, f + 0.008, truck ? 0.875 : 0.762, truck ? 0.346 : 0.164, 0x182223)
    end(0, 0.444, f + 0.014, 1.174, 0.132, dark)
    for (let i = 0; i < (truck ? 4 : 2); i++)
      end(0, y + 0.05 - i * 0.064, f + 0.015, truck ? 0.865 : 0.748, 0.019, chrome)
    for (let s of [-1, 1]) {
      end(0.561 * s, y, f + 0.012, 0.351, 0.149, damaged && s === -1 ? dark : pale, 0.52, 1.31)
      end(0.737 * s, y, f + 0.015, 0.044, 0.119, signal)
      if (!low) {
        end(0.544 * s, y - 0.053, f + 0.022, 0.318, 0.011, chrome)
        for (let k = 0; k < 4; k++) end(s * (0.44 + 0.073 * k), y + 0.012, f + 0.021, 0.008, 0.087, steel)
        end(0.648 * s, y + 0.042, b - 0.014, 0.204, 0.013, pale)
        end(0.676 * s, y + 0.064, b - 0.014, 0.167, 0.011, signal)
      }
      q(
        [0.752 * s, y - 0.057, f + 0.008],
        [s * (w - 0.019), y - 0.057, f - 0.113],
        [s * (w - 0.019), y + 0.042, f - 0.113],
        [0.752 * s, y + 0.061, f + 0.008],
        damaged && s === -1 ? dark : signal
      )
      side((w + 0.002) * s, y, f - 0.233, 0.175, 0.071, signal)
      side((w + 0.002) * s, y, b + 0.23, 0.144, 0.113, rearLight)
      end(0.632 * s, y, b - 0.009, 0.26, 0.147, rearLight)
      end(0.637 * s, y - 0.044, b - 0.015, 0.169, 0.027, chrome)
      if (!low) end(0.57 * s, 0.449, f + 0.021, 0.141, 0.059, pale)
    }
    box(0, 0.365, b - 0.011, w * 1.84, 0.103, 0.131, rocker)
    if (!low) {
      scuffs(w + 0.01, 0.462, b + 0.2, f - 0.2)
      for (let i = 0; i < 23; i++) {
        let x = (random() - 0.5) * 1.28,
          z = cab1 + 0.11 + random() * 0.57
        triangle(
          [x, mid + 0.005, z],
          [x + 0.023, mid + 0.005, z + 0.047],
          [x + 0.01, mid + 0.005, z + 0.081],
          0x998971
        )
      }
    }
    if (damaged) {
      glassDamage(-0.61, -0.13, mid, top, z0, z1)
      q(
        [-0.738, mid + 0.186, f - 0.165],
        [0.733, mid + 0.052, f - 0.161],
        [0.733, mid + 0.01, cab1],
        [-0.731, mid + 0.02, cab1],
        tint(upper, 0.676)
      )
      q(
        [-0.738, mid + 0.185, f - 0.163],
        [0.73, mid + 0.05, f - 0.163],
        [0.732, mid, f - 0.167],
        [-0.738, mid, f - 0.169],
        dark
      )
      pipe([-0.763, 0.237, f + 0.056], [0.721, 0.399, f + 0.038], 0.069, rocker)
      scuffs(w + 0.013, 0.498, b + 0.198, f - 0.349)
    } else box(0, 0.339, f + 0.013, w * 1.74, 0.099, 0.112, rocker)
    plate(0, 0.514, f + 0.024, 1, taxi)
    plate(0, 0.567, b - 0.019, -1, taxi)
  }
  function bus() {
    const w = 1.234
    hull([
      [0.33, 1.169, -5.102, 5.112, 0.204],
      [0.661, w, -5.242, 5.227, 0.169, 0x9b241d],
      [1.355, w, -5.242, 5.227, 0.169, 0xbf3326],
      [2.926, w, -5.242, 5.227, 0.169, 0xd2c49f],
      [3.102, 1.109, -5.16, 5.148, 0.17, 0xc4bca0],
      [3.151, 0.913, -5.059, 5.054, 0.162, steel],
    ])
    for (let s of [-1, 1]) {
      side(s * 1.24, 1.237, 0, 9.957, 0.079, 0xf0a535)
      side(s * 1.24, 1.418, 0, 9.97, 0.032, 0x863129)
      side(s * 1.24, 2.769, 0, 9.98, 0.067, 0x943a2d)
      for (let i = 0; i < 10; i++) {
        const z = -4.524 + 1.002 * i
        if (s === 1 && (i === 9 || i === 4)) {
          side(s * 1.246, 1.546, z, 0.921, 2.135, dark)
          for (let j of [-1, 1]) {
            side(s * 1.25, 1.486, z + j * 0.209, 0.387, 1.938, rocker)
            side(s * 1.255, 1.966, z + j * 0.209, 0.289, 0.907, glass, 0.29, 1.85)
          }
        } else {
          side(s * 1.242, 2.082, z, 0.928, 1.063, dark)
          side(s * 1.246, 2.09, z, 0.866, 0.943, damaged && i % 4 === 1 ? tire : glass, 0.355, 1.992)
          side(s * 1.249, 2.315, z, 0.904, 0.032, steel)
          if (!low) side(s * 1.251, 2.09, z - 0.21, 0.023, 0.943, steel)
        }
        if (i < 2) for (let v = 0; v < 5; v++) side(s * 1.247, 0.683 + 0.068 * v, z, 0.86, 0.029, dark)
        else if (i !== 4 && i !== 9) side(s * 1.248, 0.71, z - 0.4, 0.019, 0.45, 0x6f2921)
      }
      for (let z of [-3.035, 2.917]) wheel(s * 1.168, z, 0.527, 0.279, s)
      pipe([s * 1.155, 2.592, 4.973], [s * 1.439, 2.731, 5.237], 0.034, dark)
      box(s * 1.424, 2.52, 5.238, 0.136, 0.385, 0.093, dark)
      end(s * 0.525, 2.055, 5.237, 1.007, 1.056, glass, 0.31, 2.247)
      end(s * 0.525, 2.117, -5.252, 0.963, 0.963, glass, 0.273, 1.82)
      end(s * 0.823, 0.955, 5.247, 0.361, 0.24, dark)
      end(s * 0.806, 0.955, 5.254, 0.264, 0.169, pale)
      end(s * 0.957, 0.966, 5.26, 0.071, 0.154, signal)
      end(s * 0.862, 0.819, -5.26, 0.214, 0.325, rearLight)
      if (!low) pipe([s * 0.927, 1.592, 5.264], [s * 0.4, 2.047, 5.264], 0.015, tire)
    }
    end(0, 2.781, 5.236, 1.735, 0.278, 0x25322e)
    end(0, 2.784, 5.247, 1.396, 0.033, 0x9f9673)
    for (let i = 0; i < 5; i++) end(0, 0.783 + i * 0.079, 5.234, 1.094, 0.045, dark)
    for (let s of [-1, 1]) box(0, 0.504, 5.22 * s, 2.351, 0.194, 0.159, rocker)
    for (let i of [-1, 0, 1]) box(0, 3.184, i * 3.025, 1.29, 0.073, 0.732, rocker)
    plate(0.66, 0.592, 5.307, 1, true)
    if (damaged) {
      glassDamage(0.24, 0.8, 1.535, 2.55, 5.237, 5.237)
      scuffs(1.257, 0.715, -4.42, 4.626)
    }
  }
  function scooter() {
    const paint = color || 0x942f1e
    for (let z of [-0.651, 0.661]) wheel(0, z, 0.274, 0.149)
    box(0, 0.235, -0.02, 0.395, 0.13, 1.193, dark)
    hull([
      [0.281, 0.145, -0.84, -0.022, 0.054],
      [0.479, 0.227, -0.85, 0.013, 0.059, paint],
      [0.641, 0.201, -0.871, -0.079, 0.066, paint],
      [0.738, 0.194, -0.873, -0.13, 0.074, tire],
    ])
    hull([
      [0.225, 0.142, 0.248, 0.461, 0.064],
      [0.54, 0.215, 0.276, 0.715, 0.075, paint],
      [0.789, 0.22, 0.352, 0.695, 0.071, paint],
      [0.911, 0.135, 0.51, 0.656, 0.032, dark],
    ])
    for (let s of [-1, 1]) {
      pipe([s * 0.102, 0.287, 0.666], [s * 0.099, 0.811, 0.475], 0.024, steel)
      pipe([s * 0.146, 0.864, 0.528], [s * 0.251, 1.153, 0.51], 0.012, steel)
      box(s * 0.262, 1.143, 0.51, 0.127, 0.072, 0.045, dark)
    }
    pipe([-0.195, 0.95, 0.56], [0.195, 0.95, 0.56], 0.025, chrome)
    pipe([-0.37, 0.937, 0.526], [0.37, 0.937, 0.526], 0.036, tire)
    box(0, 0.945, 0.578, 0.328, 0.175, 0.174, paint)
    end(0, 0.93, 0.672, 0.235, 0.128, pale)
    end(0, 0.595, -0.866, 0.175, 0.081, rearLight)
    cylinder([0.197, 0.297, -0.233], [0.197, 0.342, -0.842], 0.061, steel, low ? 5 : 9)
    if (damaged) pipe([-0.125, 0.248, -0.255], [-0.294, 0.011, -0.18], 0.014, steel)
  }
  if (kind === 'bus') bus()
  else if (kind === 'scooter') scooter()
  else car()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  g.setAttribute('finishType', new T.Float32BufferAttribute(enamel, 1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
export function vehicle(parent, kind = 'sedan', color = 0x8b958d, damaged = false) {
  if (kind === 'tuktuk') {
    const root = new T.Group()
    root.name = kind
    const cab = model('tuk')
    cab.scale.setScalar(3.45)
    root.add(cab)
    parent.add(root)
    return root
  }
  const low = !!globalThis.LOW,
    key = [kind, kind === 'sedan' || kind === 'pickup' || kind === 'scooter' ? color : 0, !!damaged, low].join(
      ':'
    )
  if (!templates.has(key)) templates.set(key, build(kind, color ?? 0x8b958d, !!damaged, low))
  const root = new T.Group(),
    mesh = new T.Mesh(templates.get(key), finish)
  mesh.castShadow = !low
  mesh.receiveShadow = !low
  root.add(mesh)
  root.name = kind
  parent.add(root)
  return root
}
