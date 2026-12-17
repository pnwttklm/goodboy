// A warm morning after the hospital. All shadows, petals and reflections
// are in world space so the photo and the moving camera see the same garden.
import {
  T,
  V,
  TAU,
  PI,
  sin,
  cos,
  post,
  box,
  beam,
  add,
  flat,
  bake,
  node,
  canvasMap,
  random,
  shadow,
  sign,
} from './stage.js'
import { greenery } from './route/street.js'
import { wet } from './route/air.js'

function bench(set, scene, s, z) {
  const frame = node(set, s * 3.58, 0, z)
  frame.rotation.y = (-s * PI) / 2
  const iron = 0x263735
  for (let j = 0; j < 6; j++) {
    const board = j % 2 ? 0x944c2b : 0x9e5930
    box(frame, board, 0, 0.436, -0.262 + 0.099 * j, 2.37, 0.059, 0.089)
    const back = box(frame, board, 0, 0.535 + j * 0.089, -0.284 - j * 0.021, 2.37, 0.08, 0.05)
    back.rotation.x = -0.2
    for (const x of [-0.96, 0.96]) {
      post(frame, 0xae9475, x, 0.467, -0.262 + 0.099 * j, 0.011, 0.004)
      box(frame, 0xab916f, x, back.position.y, back.position.z + 0.025, 0.014, 0.014, 0.008)
    }
  }
  for (const x of [-0.96, 0.96]) {
    for (const d of [-1, 1]) {
      beam(frame, iron, new V(x, 0.018, 0.248 * d), new V(x, 0.403, 0.128 * d), 0.028)
      post(frame, iron, x, 0.018, 0.248 * d, 0.047, 0.036)
    }
    box(frame, iron, x, 0.391, -0.01, 0.076, 0.059, 0.594)
    beam(frame, iron, new V(x, 0.387, -0.29), new V(x, 0.997, -0.429), 0.031)
    beam(frame, iron, new V(x, 0.46, 0.178), new V(x, 0.646, 0.151), 0.019)
    box(frame, iron, x, 0.647, -0.076, 0.077, 0.036, 0.496)
    box(frame, 0x9d512b, x, 0.667, -0.076, 0.084, 0.021, 0.49)
  }
  shadow(scene, s * 3.58, 0.019, z, 1.65, 3.59, 0.56)
}
function terminal(set, scene) {
  // Give the entry behind Fah a lobby visible between the mullions.
  const lobby = node(set, 0, 0, -10.82)
  const light = flat(0xffedc7),
    frame = 0x435354
  for (let x = -6; x <= 6; x++) {
    box(lobby, frame, x * 1.85, 1.72, 0.04, 0.07, 3.44, 0.076)
    box(lobby, frame, x * 1.85, 3.39, 0.04, 1.86, 0.087, 0.078)
    box(lobby, light, x * 1.85, 3.52, 0.3, 1.72, 0.058, 0.06)
    for (let k = 0; k < 4; k++)
      box(lobby, k % 2 ? 0x958567 : 0xb6966e, 1.85 * x, 3.67 + k * 0.042, 1 + k * 0.75, 1.81, 0.054, 0.074)
    if (Math.abs(x) > 2) {
      box(lobby, frame, x * 1.85, 1.29, 0.04, 1.84, 0.059, 0.072)
      box(lobby, 0x476364, x * 1.85, 0.129, 0.05, 1.82, 0.236, 0.063)
    }
  }
  for (const i of [-1, 1]) {
    box(lobby, frame, 1.41 * i, 1.63, 0.14, 2.69, 3.25, 0.077)
    box(lobby, 0x406165, 1.41 * i, 1.66, 0.209, 2.59, 3.09, 0.075)
    box(lobby, 0x316064, 1.41 * i, 1.16, 0.262, 2.71, 0.216, 0.034)
    for (const y of [1.29, 1.35, 2.94]) box(lobby, 0xf4e1bc, 1.41 * i, y, 0.262, 2.71, 0.019, 0.035)
    post(lobby, 0xb1ab9f, 0.19 * i, 1.17, 0.35, 0.034, 0.74)
    sign(lobby, 'เข้า   /   ENTRY', '#246164', '#ffe9b3', 1.41 * i, 1.6, 0.271, 0.75, 0.183)
  }
  sign(lobby, 'ศิริราช      /      SIRIRAJ', '#224444', '#ffe8bc', 0, 3.05, 0.294, 3.94, 0.39)
  const glazing = new T.MeshStandardMaterial({
    color: 0x81b4be,
    roughness: 0.24,
    transparent: true,
    opacity: 0.4,
  })
  box(scene, glazing, 0, 1.96, -10.475, 24, 2.91, 0.018)
  for (const i of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = i * (4 + j * 4)
      box(set, frame, x, 0.18, -7.34, 0.94, 0.36, 0.94)
      box(set, light, x, 3.15, -6.89, 0.51, 0.11, 0.093)
      box(set, 0x365756, x, 2.4, -6.9, 0.52, 0.78, 0.049)
      sign(set, j === 0 ? '4 B' : '4 A', '#365756', '#ffead1', x, 2.49, -6.867, 0.45, 0.26)
    }
    for (let j = 0; j < 5; j++) {
      const pole = node(set, i * 4.04, 0, -4.42 + j * 4.6)
      post(pole, frame, 0, 0.27, 0, 0.066, 0.54)
      post(pole, light, 0, 0.58, 0, 0.064, 0.122)
      post(pole, frame, 0, 0.671, 0, 0.076, 0.065)
    }
  }
}

// A cluster of hanging yellow cassia blossoms. Draw just one atlas, then
// hang the clusters at the actual branch positions in the canopy.
function flowerMap(r) {
  return canvasMap(256, 512, (g) => {
    function flower(x, y, k) {
      for (let i = 0; i < 5; i++) {
        const a = ((i + 0.2) * TAU) / 5
        g.fillStyle = r.pick(['#ffd040', '#efa927', '#ffc13c', '#fff184', '#ffdf4a'])
        g.beginPath()
        g.ellipse(x + cos(a) * k * 0.47, y + sin(a) * k * 0.47, k * 0.58, k * 0.39, a, 0, TAU)
        g.fill()
      }
      g.fillStyle = '#e97521'
      g.beginPath()
      g.arc(x, y, k * 0.28, 0, TAU)
      g.fill()
    }
    for (let j = 0; j < 8; j++) {
      const h = r(225, 485),
        x = 42 + j * 24,
        y = r(0, 35)
      g.strokeStyle = '#648239'
      g.lineWidth = 2.6
      g.beginPath()
      g.moveTo(124, y)
      g.lineTo(x, 123)
      g.lineTo(x, h)
      g.stroke()
      for (let i = 0; i < 26; i++) {
        const z = i / 26
        flower(x + r(-20, 20) * (1 - z), y + 82 + (h - 86 - y) * z, r(9, 18) * (1 - 0.65 * z))
      }
    }
  })
}
function droopingFlowers(scene, canopy, r) {
  const site = new T.Matrix4(),
    p = new V(),
    item = new T.Object3D(),
    list = []
  for (let i = 0; i < canopy.count; i++) {
    canopy.getMatrixAt(i, site)
    p.setFromMatrixPosition(site)
    if (p.y < 2.9 || p.y > 6.35 || Math.abs(p.x) > 12 || r() > 0.38) continue
    item.position.copy(p)
    item.scale.set(r(0.43, 0.97), r(0.58, 1.68), 1)
    item.rotation.set(r(-0.23, 0.23), r(0, TAU), r(-0.13, 0.13))
    item.updateMatrix()
    list.push(item.matrix.clone())
  }
  const mat = new T.MeshStandardMaterial({
    map: flowerMap(r),
    side: T.DoubleSide,
    alphaTest: 0.46,
    emissive: 0x492100,
  })
  const bloom = add(
    scene,
    new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(0, -0.34, 0), mat, list.length)
  )
  list.forEach((m, i) => bloom.setMatrixAt(i, m))
  bloom.receiveShadow = true
}

function petals(scene, r) {
  const resting = globalThis.LOW ? 150 : 442,
    n = globalThis.LOW ? 18 : 80
  const mesh = add(
    scene,
    new T.InstancedMesh(
      new T.SphereGeometry(1, 5, 3),
      new T.MeshStandardMaterial({ roughness: 0.55 }),
      resting + n
    )
  )
  const obj = new T.Object3D(),
    moves = []
  function place(i, x, y, z, size, a, tilt) {
    obj.position.set(x, y, z)
    obj.scale.set(size, size * 0.12, size * 0.57)
    obj.rotation.set(tilt, a, tilt * 0.75)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
  }
  for (let i = 0; i < n + resting; i++) {
    const size = r(0.013, 0.048)
    mesh.setColorAt(i, new T.Color(r.pick([0xffd772, 0xdfa22b, 0xd57431, 0xffb91e, 0xffdc60])))
    if (i < resting) {
      const x = (r() < 0.5 ? 1 : -1) * 3.4 * Math.pow(r(), 0.61)
      place(i, x, 0.015, r(-5, 15), size, r(0, PI), r(-0.16, 0.15))
    } else moves.push({ i, x: r(-6.44, 6.18), z: r(-5.85, 13.94), start: r(0, 1), rate: r(0.057, 0.149), size })
  }
  mesh.frustumCulled = false
  return (t) => {
    const k = document.body.classList.contains('lowmotion') ? 0 : t
    for (const { i, x, z, start, rate, size } of moves) {
      const f = (k * rate + start) % 1
      place(
        i,
        x + 0.62 * sin(10 * f + i) + 0.91 * f,
        5.7 * (1 - f) + 0.029,
        z + 0.45 * cos(16 * f + i) + 0.35 * f,
        size,
        17 * f + i,
        14 * f
      )
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

export function garden(scene, set) {
  const r = random(9199),
    grove = [],
    blocks = []
  terminal(set, scene)
  const floor = node(scene)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      bench(floor, scene, side, j * 5 - 3)
      grove.push([side * r(5.63, 7.8), -4.52 + 5.93 * j, r(0.91, 1.25)])
      grove.push([side * r(10.1, 13.7), -5.62 + 6.2 * j, r(1.14, 1.83)])
    }
    for (let j = 0; j < 5; j++) grove.push([side * r(17, 21), -6.4 + 5.52 * j, r(1.7, 2.19)])
    const lawn = node(floor, side * 9.5, 0, 5.54)
    box(lawn, 0xad9072, 0, 0.148, 0, 10.19, 0.296, 21.67)
    box(lawn, 0xe3d3b2, 0, 0.295, 0, 10.24, 0.076, 21.79)
    box(lawn, 0x596944, 0, 0.319, 0, 9.85, 0.041, 21.42)
    blocks.push({ kind: 'garden', x: side * 7.92, z: 5.43, h: 0.432, w: 6.79, d: 21.78 })
    blocks.push({ kind: 'garden', x: side * 5.43, z: 5.96, h: 0.633, w: 1.84, d: 20.64 })
    for (const x of [2.68, 2.83]) {
      box(floor, 0x84664b, x * side, 0.006, 2.8, 0.049, 0.011, 23.2)
      box(floor, 0xd9b873, (x + 0.034) * side, 0.009, 2.8, 0.02, 0.01, 23.2)
    }
    for (let j = 0; j < 32; j++)
      box(floor, 0x926c46, 2.75 * side, 0.011, -7.36 + j * 0.68, 0.056, 0.01, 0.056, PI / 4)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) grove.push([s * (8.26 + 3.6 * i), r(23.9, 25.16), r(0.63, 0.91)])
  bake(floor)
  floor.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  const foliage = greenery(scene, { blocks }, grove)
  foliage.material.map.anisotropy = 8
  droopingFlowers(scene, foliage, r)
  const fall = petals(scene, r)
  const shine = wet(scene, 6.91, 27, 3.44, 0.239, -0.006)
  let last = 0,
    elapsed = 0
  return (t) => {
    elapsed += Math.min(0.073, Math.max(0, t - last))
    last = t
    fall(elapsed)
    shine(elapsed)
  }
}
