import * as T from 'three'

// All textures are local, deterministic, and authored in metre coordinates.
// A 12 m right of way includes two 1.6 m walks. Traffic lanes run on the left.
export function road(scene, blocks) {
  const low = !!globalThis.LOW,
    group = new T.Group()
  group.name = 'Saphan Lek streets'
  scene.add(group)
  let seed = 42987
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const rand = (a, b) => a + rnd() * (b - a)
  const batch = new Map()
  function slab(mat, x, y, z, w, h, rotate = 0) {
    if (!batch.has(mat)) batch.set(mat, { p: [], uv: [], idx: [] })
    const { p, uv, idx } = batch.get(mat),
      i = p.length / 3
    const c = Math.cos(rotate),
      s = Math.sin(rotate)
    for (const [u, v] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ]) {
      const a = (u - 0.5) * w,
        b = (v - 0.5) * h
      p.push(x + a * c + b * s, y, z + b * c - a * s)
      uv.push(u, 1 - v)
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function material(c, water = false) {
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    return new T.MeshStandardMaterial({
      map: tex,
      roughness: water ? 0.14 : 0.79,
      metalness: water ? 0.065 : 0,
      alphaTest: water ? 0.45 : 0,
    })
  }
  function surface(w, h, ppm) {
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * ppm)
    c.height = Math.ceil(h * ppm)
    const g = c.getContext('2d', { willReadFrequently: true })
    g.scale(c.width / w, c.height / h)
    const fill = (color, x, y, b, d) => {
      g.fillStyle = color
      g.fillRect(x, y, b, d)
    }
    const wash = (color, x, y, b, d) => {
      g.save()
      g.translate(x, y)
      g.scale(b, d)
      let f = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      f.addColorStop(0, color)
      f.addColorStop(1, 'transparent')
      fill(f, -1, -1, 2, 2)
      g.restore()
    }
    function crack(x, y, theta, step, n, weight, branch = true) {
      g.beginPath()
      g.moveTo(x, y)
      let side
      for (let i = 0; i < n; i++) {
        const l = step * rand(0.1, 1.5),
          a = theta + rand(-0.75, 0.75)
        x += l * Math.cos(a)
        y += l * Math.sin(a)
        theta += rand(-0.35, 0.35)
        g.lineTo(x, y)
        if (i === n >> 1) side = [x, y, theta + 1.05]
      }
      g.lineWidth = weight * 1.9
      g.strokeStyle = '#110c0866'
      g.stroke()
      g.lineWidth = weight
      g.strokeStyle = '#201f1bd8'
      g.stroke()
      g.save()
      g.translate(0.006, 0.011)
      g.lineWidth = 0.007
      g.strokeStyle = '#d8c2a866'
      g.stroke()
      g.restore()
      if (branch && side) crack(...side, step * 0.63, n >> 1, weight * 0.47, false)
    }
    // Fractal aggregate in several scales. Wear through the painted layers
    // irregularly so the lane stripes break up at dog height.
    function grit(contrast = 1) {
      const W = c.width,
        H = c.height,
        img = g.getImageData(0, 0, W, H),
        p = img.data
      const n = new Float32Array(W * H)
      for (let span of [128, 41, 12, 4]) {
        const a = new Float32Array(2 + Math.ceil(W / span)),
          b = a.slice()
        for (let k = 0; k < a.length; k++) a[k] = rand(-10, 10)
        for (let y = 0, i = 0; y < H; y++) {
          if (y % span === 0) {
            if (y) a.set(b)
            for (let k = 0; k < b.length; k++) b[k] = rand(-10, 10)
          }
          const f = (y % span) / span
          for (let k = 0, x = 0; x < W; k++) {
            let m = a[k] + f * (b[k] - a[k]),
              d = (a[k + 1] + f * (b[k + 1] - a[k + 1]) - m) / span
            for (let j = 0; j < span && x < W; j++, x++, i++, m += d) n[i] += m
          }
        }
      }
      for (let i = 0, j = 0; i < p.length; i += 4, j++) {
        const grain = (n[j] + (rnd() + rnd() - 1) * 36 + (rnd() < 0.04 ? rand(-30, 47) : 0)) * contrast
        const erode = p[i] > 122 && grain < -11 ? 0.53 : 1
        p[i] = p[i] * erode + grain
        p[i + 1] = p[i + 1] * erode + grain
        p[i + 2] = p[i + 2] * erode + grain * 0.95
      }
      g.putImageData(img, 0, 0)
    }
    return { c, g, fill, wash, crack, grit }
  }
  function asphalt(h, cross) {
    const W = 12,
      { c, g, fill, wash, crack, grit } = surface(W, h, low ? 59 : 90)
    fill('#53504a', 0, 0, W, h)
    for (let j = 0; j < 230; j++)
      wash(j % 3 ? '#1b202155' : '#b2a18d57', rnd() * W, rnd() * h, rand(0.19, 1.79), rand(0.28, 2.57))
    for (let j = 0; j < 18; j++) {
      let x = rand(0, 11),
        y = rand(0, h),
        w = rand(0.29, 2),
        d = rand(0.3, 2.3)
      fill('#1f1c1740', x - 0.014, y - 0.015, w + 0.035, d + 0.033)
      fill(j % 2 ? '#42423f90' : '#635d5488', x, y, w, d)
    }
    if (!cross) {
      for (let x of [3.16, 4.8, 7.2, 8.84]) {
        let f = g.createLinearGradient(x - 0.32, 0, x + 0.32, 0)
        f.addColorStop(0, '#181e2100')
        f.addColorStop(0.32, '#17181c3b')
        f.addColorStop(0.75, '#1c191935')
        f.addColorStop(1, '#181e2100')
        fill(f, x - 0.32, 0, 0.64, h)
      }
      for (let y = 0.5; y < h - 0.4; y += 4) fill('#d9ae52', 5.925, y, 0.15, 2.31)
      for (let side = 0; side < 2; side++) {
        g.save()
        if (side) {
          g.translate(W, h)
          g.rotate(Math.PI)
        }
        // Worn fog line, scored channel, baked curb occlusion and metal grates.
        fill('#bcb7a8', 2.34, 0, 0.083, h)
        fill('#777166', 1.54, 0, 0.41, h)
        fill('#2b2722', 1.94, 0, 0.026, h)
        for (let y = 0.9; y < h; y += 2.45) fill('#28221f', 1.59, y, 0.368, 0.022)
        for (let y = 2; y < h; y += 8.7) {
          fill('#1f201e', 1.6, y, 0.386, 0.72)
          fill('#695b4c', 1.62, y + 0.017, 0.35, 0.68)
          for (let k = 0; k < 2; k++)
            for (let j = 0; j < 9; j++) fill('#17191b', 1.643 + 0.157 * k, y + 0.039 + j * 0.073, 0.135, 0.048)
        }
        let dark = g.createLinearGradient(1.57, 0, 4.04, 0)
        dark.addColorStop(0, '#151913c8')
        dark.addColorStop(0.18, '#1519136b')
        dark.addColorStop(0.44, '#15191332')
        dark.addColorStop(1, '#15191300')
        fill(dark, 1.57, 0, 2.47, h)
        for (let j = 0; j < 8; j++) wash('#0d151590', 1.83 + rand(-0.3, 0.3), rnd() * h, 0.43, rand(0.32, 2.4))
        g.restore()
      }
      // Broken sunlight through the elevated rail's shadow.
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(2.7, 0)
      g.lineTo(2.74, h * 0.31)
      g.lineTo(3.81, h * 0.33)
      g.lineTo(3.72, h * 0.41)
      g.lineTo(2.68, h * 0.39)
      g.lineTo(2.74, h)
      g.lineTo(0, h)
      g.fillStyle = '#17202246'
      g.fill()
      for (let y = 0; y < h; y += 2.12) fill('#100e1224', 2.74, y, 0.11, 1.8)
    } else {
      // Crosswalks placed back from the centre to leave a clear junction.
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 11; k++) fill('#d2cbbcbd', 1.89 + k * 0.77, 0.29, 0.45, 1.77)
        fill('#e4dccfa1', 1.81, 0.031, 3.91, 0.141)
        g.translate(W, h)
        g.rotate(Math.PI)
      }
      for (let x of [0, W]) for (let y of [0, h]) wash('#121715a8', x, y, 2.62, 2.91)
    }
    // Paired rubber trails from an abandoned vehicle.
    for (let j = 0; j < 2; j++) {
      let x = 6.63 + j * 1.52
      g.beginPath()
      g.moveTo(x, 0.2 * h)
      g.bezierCurveTo(x + 0.96, 0.46 * h, x + 2.3, 0.62 * h, x + 0.39, 0.79 * h)
      g.strokeStyle = '#14171b4c'
      g.lineWidth = 0.19
      g.stroke()
    }
    for (let j = 0; j < 9; j++) {
      let x = rand(2.7, 9.55),
        y = rnd() * h,
        r = rand(0.078, 0.43)
      wash('#b2926d86', x, y, r * 3, r * 2.7)
      g.beginPath()
      for (let i = 0; i < 28; i++) {
        let a = (i * Math.PI) / 14,
          d = rand(0.72, 1.2) * r
        g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.82)
      }
      g.closePath()
      g.lineWidth = 0.04
      g.strokeStyle = '#a89b847d'
      g.stroke()
      g.fillStyle = '#262a29'
      g.fill()
      wash('#120f0ebb', x, y, r, r)
    }
    for (let j = 0; j < 45; j++)
      crack(
        rnd() * W,
        rnd() * h,
        rnd() * 6.28,
        rand(0.06, 0.22),
        8 + Math.floor(rnd() * 21),
        rand(0.008, 0.028)
      )
    for (let j = 0; j < 4300; j++) {
      const x = rnd() * W,
        y = rnd() * h,
        s = rand(0.008, 0.055)
      fill(j % 5 ? '#25231e68' : '#d6c9af91', x, y, s * 1.22, s * 0.56)
    }
    grit()
    return material(c)
  }
  const street = asphalt(20, false),
    side = asphalt(24, false),
    junction = asphalt(12, true)
  for (let i = -3; i <= 3; i++)
    for (let j = -4; j <= 2; j++) {
      const z = 26 + j * 32,
        x = i * 36
      slab(junction, x, 0, z, 12, 12, (Math.floor(rnd() * 4) * Math.PI) / 2)
      slab(street, x, 0, z + 16, 12, 20, rnd() < 0.5 ? 0 : Math.PI)
      slab(side, x + 18, 0, z, 12, 24, rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2)
    }
  // A very low shadow surface beyond the district closes the horizon.
  let backing = new T.Mesh(new T.PlaneGeometry(370, 370), new T.MeshStandardMaterial({ color: 0x443f39 }))
  backing.rotation.x = -Math.PI / 2
  backing.position.y = -0.06
  backing.receiveShadow = true
  group.add(backing)
  function sidewalk(length) {
    const { c, g, fill, wash, grit, crack } = surface(length, 1.6, low ? 48 : 72)
    fill('#34312e', 0, 0, length, 1.6)
    let n = Math.round(length / 0.47),
      step = length / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        let x = i * step,
          y = 0.196 + j * 0.468
        fill('#817d71', x + 0.01, y + 0.011, step - 0.012, 0.46)
        fill(
          ['#6d695f', '#777365', '#68655d', '#625e55', '#7d7466'][(rnd() * 5) | 0],
          x + 0.021,
          y + 0.027,
          step - 0.028,
          0.443
        )
      }
    for (let i = 0; i < length; i += 0.8) {
      fill(Math.round(i / 0.8) % 2 ? '#9e3929' : '#c9c4b4', i, 0.003, 0.785, 0.176)
      fill('#eee6c56e', i, 0.001, 0.788, 0.022)
    }
    for (let j = 0; j < 180; j++)
      wash(j % 4 ? '#1e1a1868' : '#59552788', rnd() * length, rnd() * 1.6, rand(0.08, 0.65), rand(0.08, 0.48))
    for (let j = 0; j < 20; j++) crack(rnd() * length, rnd() * 1.6, rnd() * 6.28, 0.076, 18, 0.012)
    let shadow = g.createLinearGradient(0, 0, 0, 1.6)
    shadow.addColorStop(0, '#24211e00')
    shadow.addColorStop(0.53, '#131a1c47')
    shadow.addColorStop(0.92, '#14141496')
    shadow.addColorStop(1, '#141615ec')
    fill(shadow, 0, 0, length, 1.6)
    grit(0.82)
    return material(c)
  }
  const walkX = sidewalk(27.2),
    walkZ = sidewalk(20)
  let edging = new T.MeshStandardMaterial({ color: 0x4b433c })
  for (const { x, z, w, d } of blocks) {
    let base = new T.Mesh(new T.BoxGeometry(w + 3.2, 0.115, d + 3.2), edging)
    base.position.set(x, 0.0195, z)
    base.receiveShadow = true
    group.add(base)
    for (let s of [-1, 1]) {
      slab(walkX, x, 0.08, z + s * (d / 2 + 0.8), w + 3.2, 1.6, s > 0 ? Math.PI : 0)
      slab(walkZ, x + s * (w / 2 + 0.8), 0.08, z, d, 1.6, (-s * Math.PI) / 2)
    }
  }
  // Water channels have an uneven lip, broken reflections and drifting grit.
  const pools = []
  for (let a = 0; a < 4; a++) {
    const { c, g, fill } = surface(4, 5, low ? 68 : 118)
    g.beginPath()
    for (let i = 0; i < 144; i++) {
      let t = (i * Math.PI) / 72,
        r = 0.79 + 0.085 * Math.sin(5 * t + a) + 0.084 * Math.cos(7 * t) + rand(-0.06, 0.06)
      g.lineTo(2 + 2 * r * Math.cos(t), 2.5 + 2.46 * r * Math.sin(t))
    }
    g.closePath()
    g.save()
    g.clip()
    let sky = g.createLinearGradient(0, 0, 4, 0)
    for (let [t, col] of [
      [0, '#24231f'],
      [0.19, '#383731'],
      [0.42, '#746353'],
      [0.53, '#c89962'],
      [0.55, '#fae0a5'],
      [0.59, '#a3896b'],
      [0.63, '#7a7970'],
      [0.92, '#2b3030'],
      [1, '#171918'],
    ])
      sky.addColorStop(t, col)
    fill(sky, 0, 0, 4, 5)
    for (let j = 0; j < 30; j++) fill('#171b1d40', rnd() * 4, 0, rand(0.016, 0.08), 5)
    for (let j = 0; j < 1350; j++) {
      let x = rnd() * 4,
        y = rnd() * 5,
        w = rand(0.02, 0.25)
      fill(rnd() < 0.7 ? '#221f1d54' : '#bfb19e41', x, y, w, rand(0.005, 0.031))
      if (Math.abs(x - 2.08) < 0.24 && j % 2) fill('#ffe9b79b', x, y, w, 0.012)
    }
    g.restore()
    g.lineWidth = 0.053
    g.strokeStyle = '#231f1d'
    g.stroke()
    g.lineWidth = 0.009
    g.strokeStyle = '#c2ae8b'
    g.stroke()
    pools.push(material(c, true))
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -3; j <= 1; j++) {
      const z = 26 + j * 32,
        x = i * 36
      for (let k = 0; k < 3; k++) {
        const w = rand(0.62, 2.46),
          h = rand(0.63, 3.8)
        slab(
          pools[(rnd() * 4) | 0],
          x + rand(-3, 3),
          0.005 + k * 0.001,
          z + 6.9 + k * 6.9,
          w,
          h,
          rand(-0.29, 0.29)
        )
        slab(
          pools[(rnd() * 4) | 0],
          x + 7 + k * 7.8,
          0.005 + k * 0.001,
          z + rand(-3, 3),
          w,
          h,
          rand(-0.38, 0.38)
        )
      }
    }
  slab(pools[0], -1.62, 0.008, 46.92, 2.47, 3.51)
  for (const [mat, { p, uv, idx }] of batch) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    const mesh = new T.Mesh(geom, mat)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
