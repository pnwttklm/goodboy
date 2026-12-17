import * as T from 'three'

// All shop fronts and signage are original, generated locally. Dimensions in metres.
const PI = Math.PI,
  floor = 2.96,
  base = 3.64
const shops = [
  ['ข้าวแกงป้าดา', 'PA DA   •   CURRY & RICE', '#842f24', '#ead799'],
  ['รวมชัยอะไหล่', 'RUAM CHAI   MOTOR PARTS', '#245156', '#f1e4bb'],
  ['ร้านตัดผม', 'SOMCHAI    B A R B E R', '#42342e', '#f3c385'],
  ['เจริญโภชนา', 'CHAROEN   RESTAURANT', '#b69b56', '#562820'],
  ['ร้านขายยา', 'P H A R M A C Y', '#216854', '#e1e5ce'],
  ['ช่างกุญแจ', 'SAPHAN LEK   KEY SERVICE', '#994b2d', '#f3da9e'],
  ['ร้านซ่อมวิทยุ', 'R A D I O    •    T V', '#3c5358', '#e9c578'],
  ['อรุณการยาง', 'ARUN   TYRE   SERVICE', '#c8b889', '#732423'],
  ['บ้านริมคลอง', 'RIVERSIDE   RESIDENCE', '#304845', '#cab98e'],
  ['ตลาดเช้า', 'MORNING   MARKET', '#983e22', '#f0cd78'],
  ['คลินิกสะพานเหล็ก', 'SAPHAN LEK   CLINIC', '#803e37', '#ebe4cc'],
  ['สะพานเหล็ก', 'SAPHAN LEK    •    BTS', '#233943', '#faf4e0'],
  ['วัดอรุณน้อย', 'WAT   ARUN   NOI', '#6b231c', '#f7c76f'],
  ['ศูนย์พักพิง', 'RELIEF   CENTER', '#1f615a', '#f4e9bc'],
]
const basalt = [
  0xaca389, 0x8d9283, 0x99988b, 0xc2ab90, 0x7e9587, 0x857a69, 0xa39d8d, 0xad9b7e, 0xa6967b, 0x958977, 0xc7bcaa,
  0x7d817b, 0xe0d2b5,
]
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function paint(W, H, generate) {
  let c = document.createElement('canvas')
  c.width = W
  c.height = H
  let g = c.getContext('2d')
  generate(g, W, H)
  let t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return new T.MeshStandardMaterial({ map: t, roughness: 0.92 })
}
function drawSign(g, x, y, w, h, i) {
  const [name, sub, bg, fg] = shops[i]
  g.save()
  g.translate(x, y)
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.lineWidth = Math.max(1, h / 61)
  g.strokeStyle = fg
  g.strokeRect(4, 4, w - 8, h - 8)
  if (i === 10 || i === 13) {
    g.fillStyle = fg
    g.fillRect(15, h * 0.4, h * 0.4, h * 0.12)
    g.fillRect(15 + h * 0.14, h * 0.26, h * 0.12, h * 0.4)
    g.translate(h * 0.26, 0)
    w -= h * 0.52
  }
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.fillStyle = fg
  g.font = 'bold ' + h * 0.54 + 'px "Noto Sans Thai", Tahoma, sans-serif'
  g.fillText(name, w * 0.5, h * 0.422, w * 0.91)
  g.font = 'bold ' + h * 0.15 + 'px Arial, sans-serif'
  g.fillText(sub, w * 0.5, h * 0.808, w * 0.89)
  g.restore()
}
function weather(g, W, H, R, low) {
  let rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  // Layered water stains, rain tracks, chipped stucco, surface grain and cracked plaster.
  for (let j = 0; j < W * 0.6; j++) {
    let x = R() * W,
      y = R() * H,
      w = 1 + R() * 13,
      h = R() * 78
    let grad = g.createLinearGradient(0, y, 0, y + h)
    grad.addColorStop(0, R() < 0.8 ? '#171c1956' : '#f0cb9e35')
    grad.addColorStop(1, '#160e1200')
    rect(x, y, w, h, grad)
  }
  for (let j = 0; j < (W * H) / 3000; j++) {
    let x = R() * W,
      y = R() * H
    for (let k = 0; k < 8; k++) {
      rect(x, y, R() * 6, R() * 4, R() < 0.8 ? '#191c1780' : '#d3c0a660')
      x += R() * 10 - 5
      y += R() * 6 - 3
    }
  }
  for (let j = 0; j < H / 180; j++) {
    let x = R() * W,
      y = R() * H
    g.strokeStyle = '#141611ae'
    g.lineWidth = 0.7 + R()
    g.beginPath()
    g.moveTo(x, y)
    for (let k = 0; k < 12; k++) {
      x += R() * 15 - 9
      y += R() * 8
      g.lineTo(x, y)
    }
    g.stroke()
  }
  const img = g.getImageData(0, 0, W, H),
    a = img.data
  for (let i = 0; i < a.length; i += 4) {
    let change = (R() - 0.5) * (low ? 21 : 30)
    a[i] += change
    a[i + 1] += change
    a[i + 2] += change
  }
  g.putImageData(img, 0, 0)
}
function boards(g, x, y, len, angle, R) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.fillStyle = '#100f0b96'
  g.fillRect(-len * 0.5 - 2, -6, len + 6, 22)
  g.fillStyle = R() < 0.4 ? '#86674e' : '#645346'
  g.fillRect(-len * 0.5, -9, len, 18)
  for (let n = 0; n < 25; n++) {
    g.fillStyle = R() < 0.5 ? '#13171343' : '#f8c99535'
    g.fillRect((R() - 0.5) * len * 0.7, R() * 16 - 8, R() * len * 0.155, 1)
  }
  for (let m of [-1, 1]) {
    g.fillStyle = '#1a1714'
    g.fillRect(m * (len * 0.5 - 9), -3, 3, 3)
  }
  g.restore()
}
function facade(i, n, low) {
  const R = rng(5246 + i * 234 + n * 531)
  return paint(384, 320 + n * 260 + 54, (g, W, H) => {
    const rect = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    const shade = (x, y, w, h, c) => {
      let v = g.createLinearGradient(0, y, 0, y + h)
      v.addColorStop(0, c)
      v.addColorStop(1, '#100d0c00')
      rect(x, y, w, h, v)
    }
    let wall = '#' + basalt[i].toString(16) || i === 12
    rect(0, 0, W, H, wall)
    for (let f = 0; f < n; f++) {
      let y = 54 + f * 260
      rect(10, y, 364, 250, '#332c2340')
      if (i === 10) {
        rect(0, y + 194, 384, 60, '#773429')
        rect(0, y + 186, 384, 6, '#a24034')
      }
      if (i === 11) {
        for (let k = 0; k < 6; k++) {
          rect(0, y + 35 * k, 384, 32, '#697175')
          shade(0, y + 35 * k, 384, 28, '#17201fe0')
        }
      }
      if (i === 12) {
        rect(0, y, 384, 254, '#ded0b9')
        rect(0, y + 194, 384, 62, '#ad7e40')
      }
      for (let j = 0; j < 2; j++) {
        let x = 30 + j * 169,
          wy = y + 38
        rect(x - 4, wy - 4, 151, 154, '#5b5248')
        rect(x, wy, 143, 148, '#222322')
        for (let l = 0; l < 3; l++) {
          let xx = x + 4 + l * 46
          let reflect = g.createLinearGradient(xx, wy, xx + 24, wy + 124)
          reflect.addColorStop(0, R() < 0.5 ? '#556263' : '#314042')
          reflect.addColorStop(0.65, '#20302f')
          reflect.addColorStop(1, '#151d1b')
          rect(xx, wy + 2, 42, 140, R() < 0.23 ? '#141813' : reflect)
          if (R() < 0.38) {
            rect(xx, wy + 3, 27, 139, '#96836966')
            for (let k = 0; k < 6; k++) rect(xx + 4 * k, wy + 3, 1, 139, '#3f342d90')
          }
          if (R() < 0.25) {
            g.fillStyle = '#131712'
            g.beginPath()
            g.moveTo(xx, wy + 22)
            g.lineTo(xx + 23, wy + 49)
            g.lineTo(xx + 42, wy + 23)
            g.lineTo(xx + 42, wy + 140)
            g.lineTo(xx + 8, wy + 111)
            g.fill()
          }
        }
        rect(x, wy + 32, 143, 5, '#706c56')
        if (i % 3 === 0) {
          for (let l = 1; l < 17; l++) rect(x + 8.3 * l, wy, 1.85, 149, '#292a22')
          rect(x, wy + 96, 143, 3, '#373934')
        }
        rect(x - 8, wy + 147, 161, 6, '#bab29e')
        shade(x - 8, wy + 153, 160, 24, '#17170edb')
        if (i < 10 && R() < 0.14) {
          boards(g, x + 68, wy + 66, 168, -0.29, R)
          boards(g, x + 68, wy + 87, 173, 0.58, R)
        }
        if (i === 12) {
          rect(x, wy, 143, 148, '#56251c')
          for (let k = 0; k < 4; k++) {
            rect(x + 5 + k * 35, wy + 4, 25, 138, '#85422b')
            rect(x + 5 + k * 35, wy + 4, 2, 138, '#cc9f4a')
          }
        }
      }
      shade(0, y, 384, 98, '#111913cd')
      if (f > 0 && i !== 11) {
        for (let k = 0; k < 8; k++) {
          rect(24 + k * 42, y - 47, 20, 14, '#4a4436')
          rect(24 + k * 42, y - 32, 20, 3, '#cabda7')
        }
      }
    }
    const ground = H - 320
    rect(13, ground + 6, 356, 306, '#272923')
    for (let k = 0; k < 8; k++) rect(26 + k * 42, ground + 113, 39, 194, '#1b201e')
    if (i === 10 || i === 4 || i === 11) {
      for (let k = 0; k < 5; k++) {
        let x = 22 + k * 69
        rect(x, ground + 102, 65, 203, '#283835')
        rect(x, ground + 106, 63, 55, '#4b5756')
        rect(x, ground + 193, 64, 13, i === 10 ? '#913629' : '#bfb091')
        rect(x, ground + 238, 65, 4, '#80735c')
      }
    } else {
      let slats = [0, 2, 5, 9].includes(i) ? 12 + R() * 11 : 27
      let color = ['#565e52', '#6c756d', '#5d6159', '#85624a', '#796e5b'][i % 5]
      for (let k = 0; k < slats; k++) {
        let y = ground + 99 + k * 7.8
        rect(21, y, 343, 8, color)
        rect(21, y, 343, 2, '#282c27')
        rect(21, y + 3, 343, 1, '#e5d5c54f')
        if (R() < 0.29) rect(20, y + 5, 344, 1, '#8e4328')
      }
      for (let k = 0; k < 3; k++) rect(28 + k * 161, ground + 103, 5, 201, '#201e19ad')
      for (let k = 0; k < 4; k++)
        if (R() < 0.6) {
          g.save()
          g.translate(54 + R() * 254, ground + 125 + R() * 79)
          g.rotate(R() * 0.48 - 0.24)
          rect(-13, -16, 26, 34, '#a79e83')
          rect(-10, -12, 21, 6, '#6c3933')
          for (let j = 0; j < 5; j++) rect(-9, -4 + j * 3, R() * 19, 1, '#645852')
          g.restore()
        }
    }
    if ([0, 2, 5, 9].includes(i)) {
      boards(g, 192, ground + 216, 354, -0.136, R)
      boards(g, 192, ground + 244, 355, 0.189, R)
      boards(g, 192, ground + 276, 353, 0.043, R)
    }
    if (i === 10) {
      for (let j = 0; j < 2; j++) {
        g.save()
        g.translate(186, ground + 172 + j * 38)
        g.rotate(j ? 0.163 : -0.124)
        rect(-170, -4, 342, 8, '#d6a241')
        for (let k = 0; k < 25; k++) rect(-168 + k * 14, -4, 6, 8, '#3d3625')
        g.restore()
      }
    }
    rect(0, ground + 304, W, 16, '#584e3c')
    drawSign(g, 8, ground + 7, 368, 92, i)
    shade(0, ground + 97, W, 108, '#151612e0')
    rect(0, 0, 14, H, '#7e7567')
    rect(13, 0, 7, H, '#403d36a0')
    rect(369, 0, 15, H, wall)
    for (let k = 0; k < 4; k++) rect(6 + k * 0.6, 0, 1, H, '#c9b092')
    for (let k = 0; k < 9; k++) rect(9, 128 * k + 8, 6, 3, '#131713')
    rect(0, 10, 384, 6, '#564c3c')
    let dirt = g.createLinearGradient(0, H - 60, 0, H)
    dirt.addColorStop(0, '#14251a00')
    dirt.addColorStop(1, '#202315c6')
    rect(0, H - 60, W, 60, dirt)
    weather(g, W, H, R, low)
  })
}
function sign(i, blade) {
  let R = rng(487 + i)
  if (!blade)
    return paint(768, 152, (g, w, h) => {
      drawSign(g, 0, 0, w, h, i)
      weather(g, w, h, R, true)
    })
  return paint(120, 456, (g, w, h) => {
    let [thai, eng, bg, fg] = shops[i]
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.strokeStyle = fg
    g.lineWidth = 2
    g.strokeRect(5, 6, w - 10, h - 12)
    g.save()
    g.translate(63, 230)
    g.rotate(-PI / 2)
    g.fillStyle = fg
    g.font = 'bold 60px "Noto Sans Thai", sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillText(thai, 0, -11, 415)
    g.font = 'bold 16px sans-serif'
    g.fillText(eng, 0, 29, 420)
    g.restore()
    weather(g, w, h, R, true)
  })
}

export function district(scene, blocks) {
  const low = !!globalThis.LOW,
    R = rng(194017),
    model = new T.Group()
  scene.add(model)
  model.name = 'Saphan Lek · architecture'
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 })
  const surfaces = new Map(),
    color = new T.Color(),
    point = new T.Vector3(),
    normal = new T.Vector3(),
    matrix = new T.Matrix4(),
    euler = new T.Euler()
  let root, pos, norm, colors, index
  function section(parent, x, y, z, turn = 0) {
    root = new T.Group()
    parent.add(root)
    root.position.set(x, y, z)
    root.rotation.y = turn
    pos = []
    norm = []
    colors = []
    index = []
  }
  function flush() {
    if (!index.length) return
    let g = new T.BufferGeometry()
    for (let [key, data] of [
      ['position', pos],
      ['normal', norm],
      ['color', colors],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
    g.setIndex(index)
    g.computeBoundingSphere()
    let mesh = new T.Mesh(g, material)
    mesh.castShadow = !low
    mesh.receiveShadow = true
    root.add(mesh)
  }
  function add(geom, x, y, z, w, h, d, tint, rz = 0, rx = 0) {
    let n = pos.length / 3,
      v = geom.attributes.position,
      no = geom.attributes.normal
    color.set(tint)
    matrix.makeRotationFromEuler(euler.set(rx, 0, rz))
    for (let i = 0; i < v.count; i++) {
      point.set(v.getX(i) * w, v.getY(i) * h, v.getZ(i) * d).applyMatrix4(matrix)
      normal.fromBufferAttribute(no, i).applyMatrix4(matrix)
      pos.push(x + point.x, y + point.y, z + point.z)
      norm.push(normal.x, normal.y, normal.z)
      let f = normal.y < -0.4 ? 0.64 : 1
      colors.push(color.r * f, color.g * f, color.b * f)
    }
    for (let i of geom.index.array) index.push(n + i)
  }
  const box = (...args) => add(cube, ...args),
    flat = (...args) => add(plane, ...args)
  function photo(x, y, z, w, h, id, make, ay = 0, az = 0) {
    if (!surfaces.has(id)) surfaces.set(id, make())
    let a = new T.Mesh(plane, surfaces.get(id))
    root.add(a)
    a.position.set(x, y, z)
    a.scale.set(w, h, 1)
    a.rotation.set(0, ay, az)
    a.receiveShadow = true
  }
  function drum(x, y, z, top, bottom, h, c, n = 10) {
    let g = new T.CylinderGeometry(top, bottom, h, n)
    add(g, x, y, z, 1, 1, 1, c)
    g.dispose()
  }
  function vines(x, y, z, scale = 1) {
    // Wind-torn cascades of creepers below parapet ledges.
    let N = low ? 4 : 11
    for (let j = 0; j < N; j++) {
      let X = x + (R() - 0.5) * 0.95 * scale,
        len = (0.44 + R() * 1.97) * scale
      flat(X, y - len / 2, z, 0.053, len, 1, 0x323d22, 0.035 * R())
      for (let i = 0; i < (low ? 3 : 9); i++)
        flat(
          X + R() * 0.16 - 0.08,
          y - R() * len,
          z + 0.02 + R() * 0.03,
          (0.07 + R() * 0.13) * scale,
          (0.15 + R() * 0.14) * scale,
          1,
          [0x4e552d, 0x5f6641, 0x414933, 0x2f4331][i % 4],
          R() * 2 - 0.9
        )
    }
  }
  function air(x, y) {
    box(x, y, 0.31, 0.86, 0.59, 0.48, 0xa8a594)
    flat(x + 0.26, y, 0.566, 0.216, 0.452, 1, 0x6d705f)
    if (low) {
      flat(x - 0.13, y, 0.558, 0.47, 0.456, 1, 0x525952)
      return
    }
    drum(x, y - 0.39, 0.3, 0.025, 0.025, 0.12, 0x3e3e32, 6)
    add(new T.CircleGeometry(0.222, 16), x - 0.126, y, 0.565, 1, 1, 1, 0x313732)
    for (let i = -4; i <= 4; i++) flat(x - 0.127, y + i * 0.047, 0.57, 0.45, 0.012, 1, 0x777c70)
    for (let i = -1; i <= 1; i += 2) box(x + i * 0.29, y - 0.34, 0.31, 0.042, 0.07, 0.55, 0x46473d)
  }
  function balcony(x, y, w, railing) {
    box(x, y, 0.465, w, 0.21, 1.02, 0x8d8976)
    if (!railing) return
    let guard = R() < 0.4
    if (guard) {
      box(x, y + 0.51, 0.92, w, 0.81, 0.181, 0x84836d)
      for (let j = -3; j <= 3; j++) flat(x + (j * w) / 8, y + 0.63, 1.019, 0.185, 0.22, 1, 0x3d4037)
    } else {
      box(x, y + 1.05, 0.96, w, 0.058, 0.078, 0x46473c)
      if (!low) box(x, y + 0.53, 0.96, w, 0.034, 0.068, 0x414439)
      let N = low ? 7 : 15
      for (let j = 0; j <= N; j++) flat(x + (j / N - 0.5) * w, y + 0.552, 0.971, 0.044, 0.97, 1, 0x474537)
    }
    if (R() < 0.38) vines(x + R() * 0.93 - 0.42, y + 0.89, 1.075, 0.8 + R() * 0.43)
    if (!low && R() < 0.23)
      flat(x - 0.34, y + 0.61, 1.036, 0.88, 0.94, 1, R() < 0.5 ? 0x785144 : 0x4d625a, R() * 0.12 - 0.06)
  }
  function blade(x, id) {
    let y = 6.7 + R() * 1.8,
      a = R() * 0.17 - 0.085
    for (let j of [-1, 1]) box(x, y + j * 1.38, 0.73, 0.078, 0.08, 1.52, 0x373932)
    box(x, y, 1.156, 0.177, 4.494, 1.206, 0x39392d, 0, a)
    for (let j of [-1, 1])
      photo(x + j * 0.098, y, 1.156, 1.16, 4.45, 'blade' + id, () => sign(id, true), PI * j * 0.5, -a * j)
  }
  function districtFront(b, k, W, H) {
    let special = { station: 11, temple: 12, market: 9, clinic: 10 }[k]
    if (!special) return
    let id = k === 'temple' && b % 2 === 1 ? 13 : special
    let w = Math.min(W * 0.66, k === 'temple' ? 8.7 : 10.5),
      h = w * 0.2
    let y = k === 'station' ? 5.31 : k === 'temple' ? 4.12 : 4.21
    box(0, y, 1.18, w + 0.16, h + 0.19, 0.25, k === 'temple' ? 0xba8b47 : 0x48483a)
    photo(0, y, 1.32, w, h, 'board' + id, () => sign(id))
    if (k === 'clinic') {
      box(0, H + 0.92, -0.7, 7, 1.82, 0.56, 0x8b322c)
      photo(0, H + 0.92, -0.39, 6.96, 1.49, 'board' + id, () => sign(id))
    }
    if (k === 'station') {
      box(0, 4.16, 0.4, W, 1.15, 1.77, 0x6d726b)
      box(0, 7.64, 0.46, W + 0.68, 0.56, 2.32, 0x405358)
      box(0, 7.43, 1.63, W + 0.7, 0.14, 0.08, 0xa8523b)
      box(0, 6.411, 0.6, W, 0.98, 1.18, 0x242e2e)
      for (let i = 0; i < 8; i++)
        box(((i - 3.5) * W) / 8, 6.176, 0.97, 0.16, 2.52, 0.44, 0x767a71, 0.36 * (i % 2 ? 1 : -1))
    }
    if (k === 'market') {
      for (let i = 0; i < 2; i++) box(0, 5.5 + i * 0.74, -0.2 - i * 0.5, W + 1, 0.22, 3.69, 0x675547, 0, 0.24)
    }
    if (k === 'temple') {
      for (let side of [-1, 1]) {
        let x = side * (w * 0.5 + 0.45)
        box(x, 2.4, -0.42, 0.84, 4.8, 0.84, 0xd0b894)
        box(x, 4.81, 0.1, 1.06, 0.23, 1.2, 0x855526)
        drum(x, 5.59, -0.3, 0.01, 0.395, 1.52, 0xc39644)
      }
      box(0, 5.08, 0.19, w + 1.82, 0.41, 2.59, 0x6c271f)
      box(0, 5.27, 1.492, w + 1.81, 0.12, 0.11, 0xb99349)
    }
  }
  function roofTemple(w, d) {
    // Swept stacked gables with a gilded ridge and multiple chofa finials.
    let span = Math.min(w * 0.375, d * 0.46)
    box(0, 5.27, 0, span * 1.45, 5.26, d * 0.69, 0xe5cda7)
    for (let tier = 0; tier < 3; tier++) {
      let width = span * (1 - tier * 0.196),
        a = 0.54 + tier * 0.072,
        y = 7.74 + tier * 1.93,
        L = width / Math.cos(a),
        high = width * Math.tan(a),
        deep = d * (0.835 - 0.12 * tier)
      for (let j of [-1, 1]) {
        box(width * j * 0.5, y + high * 0.5, 0, L, 0.515, deep, tier === 1 ? 0x44624f : 0x8b3424, -j * a)
        box(width * j * 0.5, y + high * 0.5 + 0.31, 0, L, 0.11, deep + 0.1, 0xb58c45, -j * a)
        for (let m of [-1, 1]) {
          box(
            width * j * 0.5,
            y + high * 0.5 - 0.065,
            m * (deep * 0.5 + 0.068),
            L + 0.36,
            0.28,
            0.17,
            0xcfa44f,
            -j * a
          )
          box((width + 0.239) * j, y + 0.34, m * (deep * 0.5 + 0.072), 0.155, 1.1, 0.17, 0xcaa54f, -j * 0.56)
          if (!low)
            for (let l = 0; l < 11; l++)
              box(
                (j * width * (l + 0.5)) / 11,
                y + high * (1 - (l + 0.5) / 11) + 0.407,
                m * (deep * 0.5 + 0.04),
                0.088,
                0.48,
                0.1,
                0xc99748,
                -j * (0.63 + a)
              )
        }
      }
      box(0, y + high + 0.28, 0, 0.3, 0.37, deep + 0.4, 0xb78743)
      for (let m of [-1, 1]) {
        box(0, y + high + 1, m * (deep * 0.5 + 0.465), 0.21, 1.88, 0.237, 0xd0a553, 0, m * 0.47)
        box(0, y + high + 2.09, m * (deep * 0.5 + 0.931), 0.111, 0.96, 0.11, 0xe3b962, 0, m * 0.18)
      }
    }
    let y = 11.5,
      x = w * 0.25,
      z = -d * 0.236
    for (let i = 0; i < 7; i++)
      drum(x, y + i * 0.46, z, 2.74 - i * 0.197, 2.99 - i * 0.197, 0.59, i % 2 ? 0xcb9c53 : 0x8b592c)
    drum(x, y + 4.33, z, 0.75, 1.68, 2.6, 0xb78340)
    for (let i = 0; i < 10; i++)
      drum(x, y + 5.73 + i * 0.29, z, 0.896 - i * 0.076, 1.01 - i * 0.075, 0.32, 0xd0a14c)
    drum(x, y + 10.32, z, 0.012, 0.29, 3.77, 0xe2b45e)
  }
  for (let { x, z, w, d, kind } of blocks) {
    let block = new T.Group()
    block.position.set(x, 0, z)
    block.name = kind
    model.add(block)
    let storeys = { clinic: 4, apartments: 5, market: 0, temple: 0, station: 1 }[kind] ?? 2
    let H = base + floor * storeys + 0.61
    section(block, 0, 0, 0)
    box(0, H * 0.486, 0, w - 0.82, H * 0.972, d - 0.82, 0x736f5e)
    if (kind === 'temple') roofTemple(w, d)
    if (kind === 'station') {
      box(0, H + 0.2, 0, w + 0.2, 0.456, d + 0.2, 0x717771)
      for (let i = -1; i <= 1; i += 2) {
        box(i * w * 0.205, H + 1.45, 0, w * 0.485, 0.28, d + 0.26, 0x52686b, -i * 0.23)
        box(i * w * 0.208, H + 1.6, 0, w * 0.485, 0.09, d + 0.3, 0x94958a, -i * 0.23)
      }
    }
    if (kind === 'market') {
      for (let i = 0; i < 4; i++)
        box((i - 1.5) * w * 0.245, 5.36, 0, w * 0.265, 0.19, d, 0x79573d, i % 2 ? 0.32 : -0.32)
    }
    if (kind === 'apartments' || kind === 'shops' || kind === 'clinic') {
      for (let i = -1; i <= 1; i += 2) {
        let x0 = (0.13 + R() * 0.14) * w * i,
          z0 = (0.26 - R() * 0.54) * d
        box(x0, H + 1.4, z0, 3.26, 3.6, 3.22, 0x736d60)
        drum(x0, H + 4.36, z0, 0.95, 0.96, 2.46, 0x46534d)
        for (let l = 0; l < 4; l++) drum(x0, H + 3.44 + l * 0.67, z0, 1, 1, 0.086, 0x827d6e)
        box(x0 + 1.25, H + 4.42, z0, 0.042, 5.92, 0.042, 0x604f3a)
        for (let j = 0; j < 4; j++)
          box(x0 + 1.25, H + 7.16 - j * 0.24, z0, 1.25 - j * 0.11, 0.03, 0.031, 0x51453b)
      }
    }
    flush()
    for (let side = 0; side < 4; side++) {
      let W = side % 2 ? d : w,
        a = (side * PI) / 2,
        N = Math.max(2, Math.round(W / 4.54)),
        width = W / N
      section(block, Math.sin(a) * (side % 2 ? w : d) * 0.5, 0, Math.cos(a) * (side % 2 ? w : d) * 0.5, a)
      let offset = Math.floor(R() * 8)
      for (let j = 0; j < N; j++) {
        let X = (j - (N - 1) / 2) * width,
          shop = (offset + j) % 8
        let id = { station: 11, market: j % 2 ? 9 : shop, temple: 12, clinic: 10, apartments: 8 }[kind] ?? shop
        let floors = storeys + (kind === 'shops' ? +(shop === 1 || shop === 3 || shop === 6) : 0)
        let h = base + floor * floors + 0.61
        box(X, h / 2, -1.28, width - 0.01, h, 2.531, basalt[id])
        photo(X, h * 0.5, 0, width, h, 'wall' + id + '_' + floors, () => facade(id, floors, low))
        box(X, h, -0.12, width, 0.18, 0.68, 0x948d7c)
        box(X - width * 0.5 + 0.12, 1.8, -0.088, 0.227, 3.6, 0.174, 0x6b6857)
        if (!low && kind === 'shops' && shop % 3 === 1) {
          let tankX = X + width * 0.17
          box(tankX, h + 0.364, -1.32, 1.59, 0.184, 1.53, 0x39392e)
          drum(tankX, h + 1.314, -1.32, 0.733, 0.744, 1.79, 0x7c6954, 12)
          for (let m of [0, 0.711, 1.507]) drum(tankX, h + 0.549 + m, -1.32, 0.773, 0.781, 0.122, 0x433e37, 12)
          box(X - width * 0.25, h + 1.34, -0.377, 0.05, 3.8, 0.06, 0x433e33, shop % 2 ? 0.29 : -0.13)
          for (let j = 0; j < 3; j++)
            box(
              X - width * 0.25 + (shop % 2 ? -0.37 : 0.21),
              h + 2.49 + j * 0.24,
              -0.376,
              1.357 - j * 0.247,
              0.04,
              0.043,
              0x453d35,
              0.18
            )
        }
        let ordinary = kind === 'shops' || kind === 'apartments'
        if (kind !== 'temple' && kind !== 'station') {
          for (let f = 0; f < floors; f++) {
            let y = base + floor * f
            if (!low || f < 2 || f === floors - 1)
              balcony(X, y, width - 0.015, kind !== 'clinic' && (f % 2 === 0 || (!low && R() < 0.7)))
            if ((!low || f === 0) && R() < 0.46) air(X + width * 0.348, y + 1.79)
          }
          if (R() < 0.77 && kind !== 'clinic') {
            let pitch = 0.15 + R() * 0.22,
              shade = [0x66423a, 0x455952, 0x927451, 0x665841, 0x82392e, 0x697771][shop % 6]
            box(X, 3.499, 0.656, width - 0.03, 0.1, 1.47, shade, 0, pitch)
            if (!low)
              for (let m = 0; m < 13; m++)
                box(
                  X + width * (m / 13 - 0.453),
                  3.552,
                  0.656,
                  0.052,
                  0.019,
                  1.46,
                  m % 2 === 0 ? 0x997a5e : 0x5b5544,
                  0,
                  pitch
                )
            box(X, 3.47 - Math.sin(pitch) * 0.75, 1.352, width - 0.06, 0.113, 0.08, shade)
          }
          if (ordinary && j % 3 === 0) blade(X + width * 0.27, id)
          if (ordinary && R() < 0.51) vines(X, h + 0.026, 0.263, 1.6)
        }
      }
      districtFront(side, kind, W, H)
      flush()
    }
  }
  return model
}
