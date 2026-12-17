import {
  T,
  add,
  box,
  bake,
  ball,
  post,
  node,
  canvasMap,
  PI,
  sin,
  cos,
  random,
  glow,
  flat,
  dust,
  ramp,
  ring,
} from '../stage.js'
import { master } from './master.js'
import { plant } from './props.js'
import { palaceDoor } from './gate.js'
import { pool } from './air.js'
const amber = flat(0xffca53),
  gilt = 0xe1a144,
  white = 0xf3e6cb
function chedi(root, x, y, z, k = 1) {
  const r = node(root, x, y, z)
  r.scale.setScalar(k)
  for (let j = 0; j < 5; j++) post(r, j % 2 ? gilt : 0xd28e2e, 0, 0.37 + j * 0.56, 0, 5.1 - j * 0.33, 0.67)
  const profile = [
    [3.73, 2.68],
    [3.44, 3.22],
    [3.67, 3.31],
    [3.57, 3.6],
    [3.16, 3.97],
    [2.74, 4.44],
    [2.42, 5.4],
    [2.31, 6.8],
    [2.09, 7.91],
    [1.76, 8.78],
    [1.18, 9.68],
    [1.7, 9.72],
    [1.39, 10.4],
    [0.81, 10.99],
    [1.02, 11.18],
    [0.24, 17.48],
    [0.02, 18.85],
  ]
  add(
    r,
    new T.Mesh(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        28
      ),
      new T.MeshStandardMaterial({ color: 0xe1a345 })
    )
  )
  for (let j = 0; j < 13; j++)
    post(r, j % 4 === 0 ? amber : gilt, 0, 11.27 + 0.44 * j, 0, 1.08 - j * 0.065, 0.15)
  for (const [h, w] of [
    [3.35, 3.77],
    [5.34, 2.58],
    [9.74, 1.72],
    [10.4, 1.51],
  ])
    post(r, amber, 0, h, 0, w, 0.066)
  ball(r, amber, 0, 18.2, 0, 0.155)
  glow(r, 0xffba44, 0, 7.57, 3.55, 11, 14, 0.26)
}
export function palace(scene) {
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
      if (j % 2 === 0) {
        plant(g, x, 0, -28, 1.79, 2 * j + 44, true)
        glow(g, 0xffb347, x, 1.14, -23.88, 7.06, 5.26, 0.44)
      }
    }
    for (let j = 0; j < 13; j++) {
      const x = (21 + rng(0, 6)) * i,
        z = j * 4 - 19
      plant(g, x, 0, z, rng(1.12, 2.35), rng.int(4096))
    }
    for (let j = 0; j < 11; j++) plant(g, i * j * 4, 0, 28, 1.46, 3 + j)
    box(g, 0xf2d9a6, i * 4.1, 3.16, -25, 1.91, 6.32, 2.16)
    for (let k = 0; k < 5; k++)
      box(g, k % 2 ? gilt : white, i * 4.1, 6.36 + 0.38 * k, -25, 2.8 - 0.54 * k, 0.4, 2.8 - 0.54 * k)
  }
  for (const i of [-1, 1]) {
    chedi(g, 14.19 * i, 0.06, -41.68, 0.98)
    chedi(g, 24.71 * i, 0.13, -49.41, 1.33)
  }
  for (let j = 0; j < 11; j++) {
    box(g, 0xead7ad, 0, 6.09 + j * 0.39, -25, 10.4 - 0.88 * j, 0.44, 3.29)
    box(g, j % 2 ? gilt : amber, 0, 6.27 + j * 0.39, -25, 10.5 - 0.88 * j, 0.058, 3.44)
  }
  chedi(g, 0, 8.2, -25, 0.41)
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
  const map = canvasMap(512, 512, (g, w, h) => {
    g.fillStyle = '#455940'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 38000; i++) {
      g.fillStyle = rng.pick(['#203a39aa', '#b8a57566', '#9f9c5255', '#182f3355', '#67824b80'])
      g.fillRect(rng(0, w), rng(0, h), rng(0.4, 2.35), rng(1, 5.11))
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(21, 21)
  master(scene, 'field', new T.MeshStandardMaterial({ map, roughness: 1 }))
  const margin = add(
    scene,
    new T.Mesh(new T.PlaneGeometry(108, 108), new T.MeshStandardMaterial({ color: 0x374a35 })),
    0,
    -0.042,
    0
  )
  margin.rotation.x = -PI / 2
  const count = globalThis.LOW ? 1300 : 8400
  const blades = new T.InstancedMesh(
    new T.ConeGeometry(0.023, 0.16, 3),
    new T.MeshStandardMaterial({ color: 0x667e44 }),
    count
  )
  const p = new T.Object3D()
  for (let j = 0; j < count; j++) {
    p.position.set(rng(-19, 19), 0.024, rng(-20, 21))
    p.rotation.set(rng(-1, 1), rng(0, 6.28), rng(-0.67, 0.67))
    p.scale.setScalar(rng(0.49, 1.04))
    p.updateMatrix()
    blades.setMatrixAt(j, p.matrix)
  }
  scene.add(blades)
}
function bell(scene, p) {
  const g = node(scene, p.x, 0, p.z)
  post(g, 0x604127, 0, 0.21, 0, 0.54, 0.42)
  post(g, gilt, 0, 0.46, 0, 0.42, 0.17)
  for (const i of [-1, 1]) {
    box(g, 0x893722, i * 0.39, 1.44, 0, 0.14, 2.21, 0.193)
    for (let j = 0; j < 4; j++) box(g, gilt, i * 0.39, 0.57 + j * 0.57, 0, 0.171, 0.08, 0.21)
  }
  box(g, 0x8d3422, 0, 2.5, 0, 1.44, 0.21, 0.34)
  for (let j = 0; j < 5; j++)
    box(g, j % 2 ? gilt : 0xb14623, 0, 2.61 + 0.13 * j, 0, 1.53 - 0.26 * j, 0.13, 0.65)
  post(g, amber, 0, 3.31, 0, 0.04, 0.32)
  post(g, gilt, 0, 2.21, 0, 0.061, 0.46)
  const points = [
    [0.27, 1.14],
    [0.33, 1.19],
    [0.28, 1.38],
    [0.246, 1.86],
    [0.19, 2],
    [0.04, 2.06],
  ].map((a) => new T.Vector2(...a))
  add(g, new T.Mesh(new T.LatheGeometry(points, 20), new T.MeshStandardMaterial({ color: gilt })))
  for (const h of [1.18, 1.34, 1.82]) post(g, amber, 0, h, 0, h < 1.24 ? 0.337 : 0.289, 0.04)
  ball(g, gilt, 0, 1.12, 0, 0.092)
  bake(g)
  const shine = glow(g, 0xffb128, 0, 1.51, 0.06, 3.36, 4.11, 0.76)
  const mark = ring(g, 0xffc449, 1.58, 0.058, 0.85)
  pool(g, 0xffbe71, 0, 0.052, 0, 3.99, 3.77, 0.34)
  return { g, shine, mark, p }
}

import { guardians, heavyweightRig } from './actors.js'
import { nearestPost } from './keeper.js'
import { gap } from './paths.js'

export function field(view, s) {
  const { scene } = view
  turf(scene)
  const gate = palace(scene)
  const bells = s.plan.posts.map((p) => bell(scene, p))
  const pack = guardians(scene, s),
    yak = heavyweightRig(scene)
  const dustfall = dust(scene, 337, 19, 0, 16, 0xffde86)
  const pulse = ring(scene, 0xffcb52, 0.97, 0.08, 0.91)
  const runway = node(scene)
  const line = new T.MeshBasicMaterial({ color: 0xf2482f, transparent: true, opacity: 0.42, depthWrite: false })
  const centre = box(runway, line, 0, 0.059, 0.5, 2.88, 0.023, 1)
  const edge = flat(0xff8863)
  for (const x of [-1.47, 1.47]) box(runway, edge, x, 0.064, 0.5, 0.068, 0.021, 1)
  const flares = glow(scene, 0xffa73e, 0, 0.7, 0, 3.2, 3.2, 0.46)
  const light = add(scene, new T.PointLight(0xffc879, 15, 8, 1.61), -1.18, 2, 14)
  const mood = add(scene, new T.PointLight(0xffce81, 104, 17, 1.51), 0, 5, -18)
  function animate(t, movie = false) {
    const b = s.boss
    dustfall(t)
    const target = nearestPost(s)
    for (const o of bells) {
      const active = o.p === target && s.phase === 'lure'
      o.mark.visible = s.phase === 'lure' && o.p !== s.ringAt && !movie
      o.mark.material.opacity = active ? 0.97 : 0.29
      o.mark.scale.setScalar(active ? 1.1 + 0.12 * cos(t * 4.33) : 0.59)
      o.shine.material.opacity = active ? 0.72 + 0.23 * cos(4 * t) : 0.19
      o.g.rotation.z = o.p === s.ringAt ? 0.19 * s.shock * sin(27 * t) : 0
    }
    pulse.visible = s.open > 0 && !movie
    pulse.position.set(b.x, 0.1, b.z)
    pulse.scale.setScalar(2.33 + 0.32 * sin(7 * t))
    runway.visible = b.move === 'brace' && !movie && s.active && s.phase !== 'home'
    if (runway.visible) {
      runway.position.set(b.x, 0, b.z)
      runway.rotation.y = b.a
      runway.scale.z = Math.min(31, gap(b, b.mark) + 2.63)
      centre.material.opacity = 0.21 + 0.3 * ramp(1.38, 0.1, b.timer)
    }
    flares.visible = s.open > 0 && !movie
    flares.position.set(b.x, 1.35, b.z)
    flares.material.opacity = 0.59 + 0.23 * cos(13 * t)
    light.intensity = s.phase === 'answer' ? 71 : 12
    mood.intensity = 106 + 12 * sin(t * 4)
    gate(s.phase === 'pack' ? 1 : 0, t)
    if (movie) return
    if (s.phase === 'pack') pack.draw(t)
    else pack.hide()
    if (s.phase === 'home') yak.draw(b, t, 'fallen', 3)
    else yak.draw(b, t)
  }
  return { pack, yak, animate, gate }
}
