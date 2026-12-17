// Fixed detailing for the height of the dog's eyes. Each shop has a deep,
// lit interior behind physical canopies, door jambs, glass and local props.
import {
  T,
  V,
  node,
  box,
  post,
  ball,
  beam,
  add,
  bake,
  glow,
  flat,
  PI,
  random,
  sin,
  cos,
  sign,
  canvasMap,
  dust,
} from '../stage.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tile } from './studio.js'
import { frontage } from './frontage.js'
import { pool, skyline, viaduct, wet } from '../route/air.js'
import { greenery } from '../route/street.js'

const metal = 0x4a524e,
  dark = 0x1d2932,
  cream = 0xf3e7c8
const lamp = (color, intensity = 1.6) => flat(new T.Color(color).multiplyScalar(intensity))
const gold = lamp(0xffcb7e, 1.7),
  white = lamp(0xfff1d3, 2.16),
  blue = lamp(0x98dcff, 1.93),
  red = lamp(0xff321b, 2.67)
const noop = () => {}

// Take one photographic swatch and layer it with the authored grout,
// wear and tile colours. UV repetition respects the real dimensions.
function terrazzo(scene, tex, kind) {
  const tiles = []
  scene.traverse((o) => {
    if (o.material?.userData.pavement && (!kind || o.geometry.parameters?.width < 31)) tiles.push(o)
  })
  for (const m of tiles) {
    const original = m.material.map
    const mosaic = canvasMap(1536, 1536, (g, w, h) => {
      g.drawImage(original.image, 0, 0, w, h)
      g.globalCompositeOperation = 'overlay'
      g.globalAlpha = kind ? 0.4 : 0.55
      const { width: a, height: b } = tex.weave.image
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 3; y++) {
          g.save()
          g.translate(((x + 0.5) * w) / 3, ((y + 0.5) * h) / 3)
          g.rotate(PI * 0.5 * ((3 * y + x) % 4))
          g.drawImage(tex.weave.image, a * 0.51, b * 0.51, a * 0.48, b * 0.48, -w / 6, -h / 6, w / 3, h / 3)
          g.restore()
        }
    })
    mosaic.wrapT = mosaic.wrapS = T.RepeatWrapping
    mosaic.repeat.copy(original.repeat)
    m.material.map = m.material.bumpMap = mosaic
    m.material.bumpScale = 0.011
    m.material.roughness = kind ? 0.58 : 0.36
    original.dispose()
  }
}

function displayWindows(scene, tex) {
  const panes = []
  function interior(g, slot, w, h, depth = 0.08, elevation = 0.14, reverse = false) {
    const geo = new T.PlaneGeometry(w, h, 10, 1)
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const x = uv.getX(i)
      position.setZ(i, -Math.sin(x * PI) * depth)
      const [u, v] = tile(slot, reverse ? 1 - x : x, uv.getY(i))
      uv.setXY(i, u, v)
    }
    g.updateWorldMatrix(true, false)
    geo.translate(0, h * 0.5 + elevation, 0)
    geo.applyMatrix4(g.matrixWorld)
    panes.push(geo)
    // Sill, reveal, dividers and hardware are separate from the panel.
    box(g, dark, 0, h + elevation + 0.037, 0.081, w + 0.14, 0.13, 0.35)
    box(g, slot === 1 || slot === 3 ? blue : white, 0, h + elevation - 0.049, 0.23, w - 0.06, 0.034, 0.041)
    box(g, 0x66635f, 0, elevation / 2, 0.065, w, elevation, 0.39)
    for (let s of [-1, 1]) {
      box(g, metal, s * w * 0.5, elevation + h * 0.5, 0.078, 0.102, h, 0.24)
      box(g, 0xa9a49e, s * w * 0.192, elevation + h * 0.5, 0.073, 0.042, h, 0.09)
      box(g, 0x928a78, s * w * 0.204, elevation + 1.02, 0.143, 0.026, 0.61, 0.038)
      box(g, 0x2e383a, s * w * 0.34, elevation + 0.088, 0.068, w * 0.31, 0.153, 0.11)
      box(g, 0xb8ab9a, s * w * 0.34, elevation + 0.179, 0.069, w * 0.31, 0.022, 0.116)
    }
  }
  function finish() {
    if (!panes.length) return
    const mats = new T.MeshBasicMaterial({ map: tex.windows })
    mats.color.setScalar(1.38)
    add(scene, new T.Mesh(mergeGeometries(panes), mats))
    for (const p of panes) p.dispose()
  }
  return { interior, finish }
}
function airports(view, g, shop, tex) {
  const { scene } = view
  terrazzo(scene, tex, 0)
  const specks = dust(scene, 720, 14, 0, 15, 0xfde7aa)
  const truss = node(scene)
  for (let j = -2; j <= 2; j++) {
    const z = j * 6.35
    for (let k = -5; k <= 5; k++) {
      const x = 3.14 * k
      beam(truss, 0x707881, new V(x, 6.58, z), new V(x + 1.57, 7.88, z), 0.061)
      beam(truss, 0x6c7a83, new V(x + 1.57, 7.88, z), new V(x + 3.14, 6.58, z), 0.061)
      ball(truss, 0x4b5662, x, 6.58, z, 0.098)
      if (k % 2 === 0) {
        post(truss, dark, x, 6.39, z, 0.133, 0.16)
        post(truss, white, x, 6.29, z, 0.119, 0.038)
      }
    }
    for (let i = 0; i < 2; i++)
      beam(truss, 0x9aa4a1, new V(-17, 6.58 + i * 1.31, z), new V(18.8, 6.58 + i * 1.31, z), 0.09)
    for (const s of [-1, 1]) {
      box(truss, white, 9.8 * s, 6.58, z - 0.35, 8.87, 0.036, 0.09)
      box(truss, 0x56626a, 9.8 * s, 6.64, z - 0.35, 8.96, 0.09, 0.15)
    }
  }
  bake(truss)
  for (const s of [-1, 1]) {
    for (let i = -1; i < 2; i++) {
      const x = (i * 6.61 + 10.36) * s
      const g2 = node(g, x, 0, 14.12)
      g2.rotation.y = PI
      shop.interior(g2, i === 0 ? 2 : 3, 6.46, 3.39, 0.18, 0.09, s < 0)
      sign(
        g2,
        i === 0 ? 'T H A I    S I L K' : 'D U T Y   F R E E',
        '#111e27',
        '#ead6aa',
        0,
        3.93,
        0.21,
        6.61,
        0.67
      )
      box(g2, dark, 0, 4.42, 0, 6.63, 0.23, 0.55)
    }
    for (let k = 0; k < 4; k++) {
      const front = node(g, s * (3.02 + k * 2), 0, -12)
      box(front, 0xa3aeb3, 0, 0.486, -0.023, 1.81, 0.86, 0.062)
      for (let i = 0; i < 11; i++)
        box(front, i % 2 ? 0x4c576d : 0x363e49, 0, 0.11 + i * 0.072, 0.024, 1.79, 0.019, 0.026)
      box(front, blue, 0, 0.956, 0.008, 1.79, 0.021, 0.046)
      box(front, 0x253545, 0.37, 1.076, 0.08, 0.32, 0.158, 0.31)
      box(front, 0x20242e, 0.35, 1.261, 0.046, 0.522, 0.245, 0.088).rotation.x = -0.27
      for (let j = 0; j < 3; j++) box(front, 0xcab58a, -0.62 + j * 0.088, 1.164, 0.096, 0.032, 0.188, 0.15)
    }
    for (let i = 0; i < 2; i++) {
      const x = s * 12.1,
        z = -7 + i * 14
      const screen = node(g, x, 0, z)
      screen.rotation.y = -s * 0.74
      const c = i ? 'BAGGAGE    ↓' : 'CHECK-IN    ↑'
      post(screen, 0x656b74, 0, 2.02, 0, 0.117, 4.21)
      box(screen, dark, 0, 3.6, 0, 2.25, 1.15, 0.25)
      sign(screen, c, '#22354a', '#ffca45', 0, 3.59, 0.146, 2.18, 0.44)
      box(screen, white, 0, 3.162, 0.144, 2.25, 0.014, 0.047)
    }
    // Airside light at the tall side glazing.
    for (let i = -3; i <= 3; i++) {
      const bay = node(g, s * 18.14, 0, i * 4.2)
      bay.rotation.y = (-s * PI) / 2
      box(bay, 0x828991, 0, 4.11, 0, 0.134, 8.21, 0.32)
      for (let h = 1; h < 4; h++) box(bay, 0x838a8a, 0, h * 2, 0.047, 4.2, 0.09, 0.13)
      beam(bay, 0x839298, new V(0, 0, 0), new V(4.21, 7.92, 0), 0.041)
      if (i % 2 === 0) box(bay, white, 0, 5.16, 0, 4.21, 0.034, 0.111)
      if (i % 3 === 0) glow(scene, 0xffe9ce, s * 17.41, 5.38, i * 4.2, 9.8, 7.5, 0.37)
    }
  }
  const glare = glow(scene, 0xffdb91, -9.84, 5.43, -14.5, 17, 13, 0.51)
  const time = node(scene, -0.18, 5.53, -7.92)
  box(time, 0x152333, 0, 0, -0.059, 1.21, 0.454, 0.091)
  sign(time, '07 : 02', '#0d1928', '#ffba4a', 0, 0, 0.01, 1.13, 0.34)
  bake(time)
  return (t) => {
    truss.visible = view.cam.position.y < 6.24
    specks(t)
    glare.material.opacity = 0.44 + 0.018 * cos(t * 1.28)
  }
}
function square(view, g, shop, tex) {
  const { scene } = view
  terrazzo(scene, tex, 1)
  skyline(scene, 'siam')
  const train = viaduct(scene, -3, 21, PI / 2, 107)
  const planted = []
  for (const side of [-1, 1]) {
    for (const z of [-9.14, -2, 5.64])
      planted.push({ kind: 'garden', x: side * 12.47, z, w: 1.33, d: 1.33, h: 0.825 })
    for (let i = -1; i <= 1; i++) {
      const storefront = node(g, side * (10.74 + 6.51 * i), 0, 27.72)
      storefront.rotation.y = PI
      shop.interior(storefront, i ? 2 : 3, 6.34, 3.89, 0.19, 0.18, i === 1)
      box(storefront, dark, 0, 5.022, 0, 6.72, 1.94, 0.47)
      box(storefront, gold, 0, 4.23, 0.26, 6.69, 0.031, 0.056)
    }
    for (let i = 0; i < 2; i++) {
      const mall = node(g, side * (5.28 + 5.24 * i), 0, -12.765)
      shop.interior(mall, i === 0 ? 3 : 2, 5.11, 3.62, 0.069, 0.072, side === 1)
      for (let k = 0; k < 7; k++) {
        box(mall, 0x3c4854, (k - 3) * 0.773, 6.36, -0.43, 0.051, 1.57, 0.083)
        box(mall, k % 3 ? gold : blue, (k - 3) * 0.773, 6.43, -0.58, 0.74, 1.324, 0.131)
      }
      for (let k = 0; k < 11; k++) box(mall, metal, 0, 5.8 + k * 0.122, -0.27, 5.26, 0.045, 0.354)
    }
    for (let i = 0; i < 3; i++) {
      const x = (10.5 + i * 8.17) * side
      const head = node(g, x, 0, 16.88)
      post(head, dark, 0, 2.81, 0, 0.089, 5.62)
      post(head, 0xa58654, 0, 0.45, 0, 0.16, 0.9)
      for (let s of [-1, 1]) {
        beam(head, dark, new V(0, 4.36, 0), new V(s * 0.632, 5.54, 0), 0.057)
        box(head, 0x1e3041, s * 0.94, 5.56, 0, 0.743, 0.128, 0.21)
        box(head, white, s * 0.94, 5.5, 0, 0.67, 0.042, 0.16)
      }
      glow(scene, 0xffda8e, x, 5.56, 16.88, 2.25, 1.32, 0.39)
      pool(scene, 0xf6aa57, x, 0.035, 16.57, 5.4, 3.88, 0.34)
    }
    // Bell-shaped street banners hang from the outer canopy.
    for (let i = 0; i < 4; i++) {
      const x = (4.04 + 2.64 * i) * side
      box(g, 0xb8976e, x, 5.84, -12.05, 0.049, 1.03, 0.5)
      box(g, 0x465065, x, 6.42, -12.12, 0.06, 0.143, 0.121)
    }
  }
  greenery(scene, { blocks: planted })
  const sheen = wet(scene, 27, 22, -3.77, 0.263, 0.006)
  const sparkle = glow(scene, 0xffae65, 16.6, 5.35, -21, 15.3, 13.5, 0.65)
  return (t) => {
    train.position.z = ((t * 9.8 + 47) % 165) - 82.5
    sheen(t)
    sparkle.material.opacity = 0.53 + 0.031 * sin(t * 0.63)
  }
}
function noodleCart(g, s) {
  const pole = 0x716959
  box(g, 0x385159, 0, 0.72, 0, 2.16, 0.643, 0.767)
  box(g, metal, 0, 1.067, 0, 2.32, 0.089, 0.836)
  box(g, pole, 0, 1.98, 0, 2.61, 0.094, 1.23)
  box(g, s > 0 ? 0x9c241e : 0x20635d, 0, 1.931, 0.561, 2.62, 0.243, 0.064)
  box(g, white, 0, 1.838, 0.47, 2.39, 0.037, 0.061)
  box(g, 0xbec5ac, 0, 0.801, 0.396, 2.08, 0.407, 0.041)
  for (let p of [-1, 1]) {
    post(g, pole, 1.011 * p, 1.15, -0.252, 0.027, 1.75)
    for (let j = 0; j < 2; j++)
      post(g, j ? 0x968c82 : dark, p * 0.734, 0.273, 0.18, 0.252 - j * 0.042, 0.142 + j * 0.044).rotation.x =
        PI / 2
    post(g, 0x8b8370, 0.344 * p, 1.192, -0.094, 0.25, 0.182)
    post(g, 0xc2aa7c, 0.344 * p, 1.295, -0.094, 0.268, 0.047)
    post(g, metal, 0.344 * p, 1.353, -0.094, 0.042, 0.081)
  }
  for (let i = 0; i < 7; i++) {
    post(g, i % 2 ? 0xcf906a : cream, -0.74 + i * 0.237, 1.158, 0.25, 0.098, 0.109)
    ball(g, i % 2 ? 0xffb139 : 0x80a849, -0.74 + i * 0.237, 1.205, 0.25, 0.087, 0.054, 0.066)
  }
}
function lanterns(view, g, shop) {
  const { scene } = view
  const r = random(1942)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 25 - 6.3 * i
      const shopfront = node(g, s * 9.879, 0, z)
      shopfront.rotation.y = (-s * PI) / 2
      const cool = s === 1 ? i % 3 === 1 : i % 4 === 0
      if (i !== 3 && i !== 1 && i !== 8) {
        shop.interior(shopfront, cool ? 1 : 0, 5.93, 2.33, 0.074, 0.19, i % 2 === 0)
        for (let j = -2; j <= 2; j++)
          box(shopfront, i % 2 ? 0x983a26 : 0x225b60, j * 1.13, 2.625, 0.317, 1.09, 0.047, 0.77).rotation.x =
            0.13
        box(shopfront, cool ? blue : gold, 0, 2.41, 0.354, 5.77, 0.051, 0.048)
      }
      for (let k = -1; k <= 1; k++) {
        const unit = node(shopfront, k * 1.75, 4.26, 0.49)
        if (k === 0 || r.chance(0.36)) {
          box(unit, 0x817775, 0, 0.203, 0, 0.901, 0.566, 0.456)
          box(unit, 0xaea69a, 0, 0.22, 0.226, 0.889, 0.513, 0.013)
          for (let j = 0; j < 10; j++) box(unit, dark, -0.244, 0.024 + j * 0.044, 0.241, 0.314, 0.021, 0.026)
          post(unit, 0x4c4950, 0.14, 0.22, 0.254, 0.214, 0.031).rotation.x = PI / 2
          for (let d = 0; d < 6; d++)
            box(unit, 0x897660, 0.14, 0.22, 0.276, 0.387, 0.018, 0.018).rotation.z = (d * PI) / 6
        }
      }
      for (let j = 0; j < 5; j++) {
        const height = 5.48 + j * 0.12 + r(-0.22, 0.21)
        let last = new V(-3.15, height, 1.204)
        for (let q = 1; q <= 4; q++) {
          const next = new V(-3.15 + q * 1.575, height - 0.27 * sin((PI * q) / 4), 1.204)
          beam(shopfront, 0x201a2b, last, next, 0.024)
          last = next
        }
      }
      if (i === 2 || i === 5 || i === 6) {
        const cart = node(shopfront, -0.94, 0.08, 1.5)
        noodleCart(cart, i % 2 ? 1 : -1)
        for (let j = 0; j < 2; j++) {
          const p = node(shopfront, 1.022 + j * 0.81, 0.06, 1.48)
          post(p, 0xf6e1b8, 0, 0.742, 0, 0.379, 0.048)
          post(p, metal, 0, 0.356, 0, 0.032, 0.69)
          post(p, 0xe04720, 0, 0.84, 0, 0.081, 0.131)
          for (const side of [-1, 1]) post(p, 0xb52222, 0.24 * side, 0.23, 0.32 * side, 0.143, 0.46)
        }
      }
      if (i > 0 && i < 8) {
        pool(scene, cool ? 0x42eee5 : 0xff9130, s * 7.18, 0.047, z, 5.61, 3.71, 0.43)
        const l = glow(scene, cool ? 0x78d9ff : 0xffaf50, s * 9.05, 2.64, z, 4.99, 2.6, 0.29)
        l.renderOrder = 2
      }
    }
    // Cable anchors, pavement drains and discarded receipts.
    for (let j = -4; j <= 4; j++) {
      const z = j * 4.55
      box(g, 0x272733, s * 5.64, 0.027, z, 0.28, 0.013, 0.83)
      for (let k = -3; k < 4; k++) box(g, 0x131a23, s * 5.64, 0.036, z + k * 0.093, 0.212, 0.014, 0.042)
    }
    for (let j = 0; j < 48; j++) {
      const c = r.pick([0xd2b386, 0xcaaba0, 0x8b684d, 0xae6942, 0xb5ac93])
      box(g, c, r(3.24, 5.71) * s, 0.026, r(-15, 17), r(0.042, 0.109), 0.009, r(0.04, 0.193), r(-PI, PI))
    }
  }
  // A low second string of lamps stays clear of the memory lineup.
  for (let z of [-13.1, 17.27]) {
    let last
    for (let j = -8; j <= 8; j++) {
      const next = new V(j * 1.13, 4.84 + j * j * 0.026, z)
      if (last) beam(g, 0x201d24, last, next, 0.014)
      const y = next.y - 0.267
      ball(g, red, next.x, y, z, 0.187, 0.247, 0.187)
      for (const s of [-1, 1]) post(g, gold, next.x, y + s * 0.22, z, 0.096, 0.055)
      for (let k = 0; k < 5; k++)
        post(
          g,
          0xe96733,
          next.x,
          y - 0.16 + k * 0.082,
          z,
          Math.sqrt(0.19 ** 2 - (0.16 - k * 0.082) ** 2 * 0.47),
          0.009
        )
      post(g, gold, next.x, y - 0.298, z, 0.017, 0.103)
      if (j % 2 === 0) glow(scene, 0xff6539, next.x, y, z + 0.08, 1.3, 1.62, 0.48)
      last = next
    }
  }
  return noop
}
export function arcades(view, kind, textures) {
  const group = node(view.scene)
  const cases = [airports, square, lanterns]
  const panels = displayWindows(view.scene, textures)
  const tick = cases[kind](view, group, panels, textures)
  panels.finish()
  frontage(view.scene, group, kind, textures)
  bake(group)
  return tick
}
