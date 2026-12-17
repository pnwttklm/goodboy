import {
  T,
  add,
  box,
  bake,
  ball,
  post,
  node,
  beam,
  V,
  clamp,
  ramp,
  PI,
  sin,
  cos,
  random,
  glow,
  flat,
  dust,
  ring,
} from '../stage.js'
import { microSurface } from '../patina.js'
import { master } from './master.js'
import { brass, perimeter } from './royal.js'
import { greenery } from './street.js'
import { palaceDoor } from './gate.js'
import { pool } from './air.js'
import { collision } from './impact.js'
const amber = flat(0xffca53),
  gilt = 0xe1a144,
  white = 0xf3e6cb
export function palace(scene, metal) {
  const grove = []
  const g = node(scene),
    rng = random(903)
  master(scene, 'temple')
  for (const i of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const x = (7 + j * 5.71) * i
      box(g, white, x, 1.81, -25, 5.81, 3.62, 1.3)
      box(g, 0xd9c8aa, x, 0.48, -25, 5.72, 0.97, 1.67)
      for (let k = -2; k <= 2; k++) {
        box(g, white, x + k * 1.14, 3.85, -25, 0.73, 0.68, 0.85)
        box(g, white, x + k * 1.14, 4.2, -25, 0.52, 0.36, 0.79)
      }
    }
    for (let j = 0; j < 10; j++) grove.push([(23 + rng(-1, 4)) * i, j * 5.5 - 23.21, rng(1.27, 1.94)])
    for (let j = 0; j < 6; j++) grove.push([(3 + j * 5.49) * i, rng(26, 30), rng(1.16, 2.04)])
    box(g, 0xf2d9a6, i * 4.1, 3.16, -25, 1.91, 6.32, 2.16)
    for (let k = 0; k < 5; k++)
      box(g, k % 2 ? gilt : white, i * 4.1, 6.36 + 0.38 * k, -25, 2.8 - 0.54 * k, 0.4, 2.8 - 0.54 * k)
  }
  greenery(scene, { blocks: [] }, grove)
  perimeter(g, metal)
  for (let j = 0; j < 11; j++) {
    box(g, 0xead7ad, 0, 6.09 + j * 0.39, -25, 10.4 - 0.88 * j, 0.44, 3.29)
    box(g, j % 2 ? gilt : amber, 0, 6.27 + j * 0.39, -25, 10.5 - 0.88 * j, 0.058, 3.44)
  }
  glow(g, 0xffb13c, 0, 3.05, -23, 10, 10, 0.42)
  bake(g)
  // A ring of lights traces the playable lawn and preserves long sight lines.
  const stakes = node(scene)
  for (const i of [-1, 1])
    for (let j = -16; j <= 18; j += 2) {
      for (const [x, z] of [
        [16.35 * i, j],
        [j - 1, 18.76 * i + 0.7],
      ]) {
        post(stakes, 0x847760, x, 0.34, z, 0.055, 0.68)
        post(stakes, amber, x, 0.65, z, 0.085, 0.106)
      }
    }
  for (const i of [-1, 1]) {
    box(stakes, 0x938470, i * 16.3, 0.37, 1, 0.04, 0.04, 36)
    box(stakes, 0x938470, 0, 0.37, i * 18.76 + 0.7, 33, 0.04, 0.04)
  }
  bake(stakes)
  return palaceDoor(scene)
}
export function turf(scene) {
  const rng = random(725)
  // The master slab carries one tile of worn grass and soft, damp soil.
  // The same density controls the clumps, the mud colour and its gloss.
  const noise = microSurface().image.data
  const sample = (x, y, c) => noise[4 * ((x & 255) + ((y & 255) << 8)) + c] / 255
  const wet = (x, y) =>
    ramp(
      0.5,
      0.74,
      sample(x, y, 0) * 0.48 + sample(y, x, 1) * 0.26 + sample(x, y, 2) * 0.18 + sample(y, x, 3) * 0.08
    )
  const side = globalThis.LOW ? 512 : 1024,
    k = 256 / side
  const rgb = new Uint8Array(side * side * 4),
    surface = new Uint8Array(rgb.length)
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const o = (j * side + i) * 4,
        x = i * k,
        y = j * k
      const dirt = wet(x, y)
      const grass = 0.41 * sample(x * 2, y * 2, 1) + 0.36 * sample(x * 3, y * 3, 2) + 0.23 * sample(x, y, 0)
      const fleck = rng(-0.38, 0.39) + 0.14 * sample(x * 3, y * 3, 3)
      const value = (0.53 + 0.91 * grass + fleck) * (1 - 0.27 * dirt)
      rgb[o] = (57 + 44 * dirt + 15 * grass) * value
      rgb[o + 1] = (78 - 11 * dirt + 13 * grass) * value
      rgb[o + 2] = (46 - 3 * dirt + 6 * grass) * value
      rgb[o + 3] = 255
      surface[o] = clamp(0.09 + 0.52 * grass + 0.49 * fleck - dirt * 0.18) * 255
      surface[o + 1] = clamp(0.89 + 0.19 * fleck - dirt * 0.66) * 255
      surface[o + 3] = 255
    }
  }
  const map = new T.DataTexture(rgb, side, side)
  const height = new T.DataTexture(surface, side, side)
  map.colorSpace = T.SRGBColorSpace
  for (const tex of [map, height]) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.repeat.set(97 / 16, 97 / 16)
    tex.anisotropy = 4
    tex.needsUpdate = true
  }
  master(
    scene,
    'field',
    new T.MeshStandardMaterial({
      map,
      roughnessMap: height,
      bumpMap: height,
      bumpScale: 0.034,
      roughness: 1,
    })
  )
  const margin = add(
    scene,
    new T.Mesh(new T.PlaneGeometry(108, 108), new T.MeshStandardMaterial({ color: 0x374a35 })),
    0,
    -0.042,
    0
  )
  margin.rotation.x = -PI / 2
  const count = globalThis.LOW ? 4700 : 25100
  const blades = new T.InstancedMesh(
    new T.ConeGeometry(0.019, 0.198, 3, 1, true),
    new T.MeshStandardMaterial({ roughness: 0.93, side: T.DoubleSide }),
    count
  )
  const p = new T.Object3D()
  for (let j = 0; j < count; j++) {
    // Sparse, leaning blades border the bare patches in groups of five.
    if (j % 5 === 0) p.position.set(rng(-19, 19), 0.016, rng(-20, 21))
    else {
      p.position.x += rng(-0.1, 0.1)
      p.position.z += rng(-0.12, 0.12)
    }
    const soil = wet((48.5 + p.position.x) * 16, (48.5 - p.position.z) * 16)
    blades.setColorAt(j, new T.Color(rng.pick([0x344831, 0x757738, 0x677e44, 0x506a3e, 0x8c9147])))
    p.rotation.set(rng(-1, 1), rng(0, 6.28), rng(-0.67, 0.67))
    p.scale.setScalar(rng(0.51, 1.25) * (1 - 0.92 * soil))
    p.updateMatrix()
    blades.setMatrixAt(j, p.matrix)
  }
  scene.add(blades)
}
function bell(scene, p, metal) {
  const g = node(scene, p.x, 0, p.z)
  g.rotation.y = Math.atan2(p.x, p.z)
  post(g, 0x43352d, 0, 0.09, 0, 0.69, 0.18)
  post(g, gilt, 0, 0.19, 0, 0.61, 0.047)
  post(g, 0x603022, 0, 0.31, 0, 0.55, 0.218)
  post(g, gilt, 0, 0.424, 0, 0.49, 0.076)
  post(g, 0x311f1e, 0, 0.477, 0, 0.47, 0.04)
  for (const i of [-1, 1]) {
    post(g, 0x87291b, i * 0.41, 1.46, 0, 0.104, 2.13)
    for (let j = 0; j < 4; j++) {
      const h = 0.57 + j * 0.58
      post(g, gilt, i * 0.41, h, 0, 0.115, 0.086)
      post(g, 0x462419, i * 0.41, h + 0.064, 0, 0.111, 0.027)
      post(g, gilt, i * 0.41, h + 0.115, 0, 0.11, 0.02)
    }
    for (const k of [-1, 1]) {
      ball(g, gilt, i * 0.41, 2.17, k * 0.105, 0.049)
      beam(g, 0x923722, new V(i * 0.41, 2.14, k * 0.04), new V(i * 0.67, 2.48, k * 0.04), 0.056)
    }
    // A tiled miniature roof, brass crest and curled finials.
    const roof = node(g, i * 0.38, 2.786, 0)
    roof.rotation.z = -i * 0.528
    box(roof, 0x451e11, 0, 0, 0, 1.02, 0.159, 0.84)
    box(roof, 0x12605b, 0, 0.099, 0, 1.04, 0.083, 0.9)
    for (let j = 0; j < 11; j++) box(roof, 0x1d7874, 0, 0.146, (j - 5) * 0.081, 0.99, 0.04, 0.037)
    for (const k of [-1, 1]) {
      box(roof, gilt, 0, 0.075, k * 0.437, 1.12, 0.166, 0.064)
      box(roof, amber, 0, 0.157, k * 0.439, 1.13, 0.021, 0.075)
      const tip = new V(0.661 * i, 0.3, k * 0.44)
      beam(roof, gilt, new V(0.49 * i, 0.129, k * 0.44), tip, 0.043)
      beam(roof, amber, tip, new V(0.702 * i, 0.482, k * 0.44), 0.015)
    }
  }
  box(g, 0x89271c, 0, 2.528, 0, 1.47, 0.172, 0.41)
  box(g, gilt, 0, 2.446, 0, 1.53, 0.053, 0.439)
  for (let j = 0; j < 8; j++)
    box(g, j % 2 ? 0xe89d3f : 0x8c2518, 0, 2.663 + 0.057 * j, 0, 1.31 - 0.147 * j, 0.058, 0.52)
  for (const k of [-1, 1]) box(g, amber, 0, 2.764, 0.28 * k, 0.167, 0.167, 0.054).rotation.z = PI / 4
  post(g, gilt, 0, 3.215, 0, 0.063, 0.276)
  ball(g, amber, 0, 3.376, 0, 0.067, 0.165, 0.067)
  bake(g)
  const swing = node(g, 0, 2.436, 0),
    chime = node(swing, 0, -2.436, 0)
  post(chime, gilt, 0, 2.272, 0, 0.041, 0.361)
  const points = [
    [0.285, 1.128],
    [0.331, 1.139],
    [0.339, 1.18],
    [0.323, 1.22],
    [0.318, 1.238],
    [0.297, 1.254],
    [0.268, 1.43],
    [0.258, 1.83],
    [0.24, 1.961],
    [0.192, 2.026],
    [0.147, 2.05],
    [0.139, 2.103],
    [0.047, 2.124],
  ].map((a) => new T.Vector2(...a))
  add(chime, new T.Mesh(new T.LatheGeometry(points, 36), metal.clone()))
  for (const h of [1.176, 1.206, 1.312, 1.83, 1.88, 2.09])
    post(
      chime,
      h === 1.206 ? amber : gilt,
      0,
      h,
      0,
      h < 1.24 ? 0.346 : h < 1.4 ? 0.299 : h > 2 ? 0.147 : 0.271,
      0.024
    )
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8
    ball(chime, gilt, 0.261 * sin(a), 1.73, 0.261 * cos(a), 0.024, 0.04, 0.024)
  }
  ball(chime, 0x4a271e, 0, 1.105, 0, 0.097)
  post(chime, gilt, 0, 0.934, 0, 0.023, 0.322)
  post(chime, 0xa72316, 0, 0.736, 0, 0.041, 0.29)
  bake(chime)
  const material = []
  g.traverse((o) => {
    if (o.isMesh) material.push(o.material)
  })
  const shine = glow(g, 0xffb128, 0, 1.51, 0.06, 3.36, 4.11, 0.76)
  const mark = ring(g, 0xffc449, 1.58, 0.058, 0.85)
  const poolLight = pool(g, 0xffbe71, 0, 0.052, 0, 3.99, 3.77, 0.34)
  // Fade the upright when it would mask Mochi or the attacking knee.
  function fade(k) {
    g.visible = k > 0.035
    if (!g.visible) return
    for (const m of material) {
      if (m.alphaHash !== k < 1) {
        m.alphaHash = k < 1
        m.needsUpdate = true
      }
      m.opacity = k
    }
    poolLight.material.opacity = 0.34 * k
  }
  return { g, swing, fade, shine, mark, p }
}

import { guardians, heavyweightRig } from './actors.js'
import { nearestPost } from './keeper.js'
import { gap } from './paths.js'

export function field(view, s) {
  const { scene } = view
  turf(scene)
  const metal = brass()
  const gate = palace(scene, metal)
  const bells = s.plan.posts.map((p) => bell(scene, p, metal))
  const pack = guardians(scene, s),
    yak = heavyweightRig(scene)
  const dustfall = dust(scene, 337, 19, 0, 16, 0xffde86)
  const contact = collision(scene, s)
  const light = add(scene, new T.PointLight(0xffc879, 15, 8, 1.61), -1.18, 2, 14)
  const mood = add(scene, new T.PointLight(0xffce81, 104, 17, 1.51), 0, 5, -18)
  function animate(t, movie = false) {
    const b = s.boss
    dustfall(t)
    const target = nearestPost(s)
    for (const o of bells) {
      const eye = view.cam.position
      const near = gap(o.p, eye)
      const toPlayer = gap(eye, s.player)
      const cross = gap(o.p, s.player) + near - toPlayer
      const toBoss = gap(eye, b)
      const middle = gap(o.p, b) + near - toBoss
      const k = movie
        ? 1
        : Math.min(
            ramp(1.45, 3.22, near),
            near < toPlayer + 0.21 ? ramp(0.09, 0.71, cross) : 1,
            near < toBoss - 1.5 && near < toPlayer + 1.7 ? ramp(0.05, 0.43, middle) : 1
          )
      o.fade(k)
      const active = o.p === target && s.phase === 'lure'
      o.mark.visible = s.phase === 'lure' && o.p !== s.ringAt && !movie
      o.mark.material.opacity = (active ? 0.97 : 0.29) * Math.max(0.36, k)
      o.mark.scale.setScalar(active ? 1.1 + 0.12 * cos(t * 4.33) : 0.59)
      o.shine.material.opacity = k * (active ? 0.67 + 0.109 * cos(4 * t) : 0.18)
      const age = s.impact?.kind === 'bell' && gap(o.p, s.impact) < 0.1 ? s.time - s.impact.time : 10
      o.swing.rotation.x = 1.32 * Math.exp(-1.96 * age) * sin(age * 9.73)
      o.g.rotation.z = 0.14 * Math.exp(-4.7 * age) * sin(26 * age)
    }
    contact(t, movie)
    light.intensity = s.phase === 'answer' ? 71 : 12
    mood.intensity = 48 + 8 * sin(t * 4)
    gate(s.phase === 'pack' ? 1 : 0, t)
    if (movie) return
    if (s.phase === 'pack') pack.draw(t)
    else pack.hide()
    if (s.phase === 'home') yak.draw(b, t, 'fallen', 3)
    else yak.draw(b, t)
  }
  return { pack, yak, animate, gate }
}
