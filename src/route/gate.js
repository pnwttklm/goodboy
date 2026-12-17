import {
  T,
  V,
  add,
  node,
  box,
  beam,
  ball,
  bake,
  glow,
  flat,
  sin,
  cos,
  PI,
  canvasMap,
  random,
} from '../stage.js'
import { pool } from './air.js'

// A fictional ceremonial door. The flame on each door is the same shape
// as the brass charm on the dog's collar. Its two halves answer one bark.
function lacquer() {
  const map = canvasMap(512, 1024, (g, w, h) => {
    const rng = random(417)
    g.fillStyle = '#621d17'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 750; i++) {
      g.fillStyle = i % 3 ? '#85312547' : '#4421136b'
      g.fillRect(rng(0, w), 0, rng(0.4, 3.2), h)
    }
    for (const [n, c, t] of [
      [4, '#d79d44', 6],
      [16, '#541812', 10],
      [32, '#ffdc7c', 7],
      [42, '#efb350', 3],
      [61, '#e6b767', 6],
    ]) {
      g.strokeStyle = c
      g.lineWidth = t
      g.strokeRect(n, n, w - 2 * n, h - 2 * n)
    }
    const petal = (x, y, size, angle, bold = false) => {
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      g.scale(size, size)
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(-0.47, -0.02, -0.35, -0.64, 0, -1)
      g.bezierCurveTo(0.35, -0.64, 0.47, -0.02, 0, 0)
      g.fillStyle = bold ? '#ffc952' : '#cd8640'
      g.fill()
      g.scale(0.58, 0.8)
      g.fillStyle = bold ? '#8f2012' : '#591c13'
      g.fill()
      g.scale(0.52, 0.69)
      g.fillStyle = '#ffdf80'
      g.fill()
      g.restore()
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 13; j++) {
        let x = 96 + 64 * i,
          y = 135 + 64 * j
        if ((x - 256) ** 2 + (y - 537) ** 2 >= 33800) petal(x, y, 57, 0)
      }
    for (let k = 0; k < 28; k++) {
      const a = (2 * Math.PI * k) / 28
      petal(256 + 129 * Math.sin(a), 518 - 129 * Math.cos(a), 58, a, true)
    }
    for (const [r, c] of [
      [132, '#c69448'],
      [125, '#502328'],
      [119, '#ffdc84'],
      [113, '#6c130f'],
    ]) {
      g.beginPath()
      g.arc(256, 518, r, 0, Math.PI * 2)
      g.fillStyle = c
      g.fill()
    }
    petal(256, 605, 178, 0, true)
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.18,
    side: T.DoubleSide,
    emissive: 0x371504,
  })
}

export function palaceDoor(scene) {
  const base = node(scene, 0, 0, -24.7),
    fixed = node(base),
    leaves = []
  const panel = lacquer(),
    gold = 0xdd9b36,
    red = 0x7d201c,
    light = flat(0xffdd90)
  const source = add(base, new T.PointLight(0xffaa4c, 0, 21, 1.62), 0, 2.5, 1.4)
  const ray = glow(base, 0xffd266, 0, 2.89, 0.61, 16.33, 15, 0.16)
  const line = glow(base, 0xffe8ac, 0, 3.1, 0.21, 0.91, 11.51, 0.46)
  const flare = pool(base, 0xffcc67, 0, 0.087, 5.5, 16.8, 24.6, 0.22)
  box(fixed, flat(0xffdaa3), 0, 3.36, -6.61, 9, 6.9, 0.26)
  for (const side of [-1, 1]) {
    const door = node(base, 3.17 * side, 0, 0)
    const leaf = node(door, -side * 1.585, 3.03, 0)
    box(leaf, red, 0, 0, 0, 3.17, 6.12, 0.27)
    add(leaf, new T.Mesh(new T.PlaneGeometry(3.16, 6.11), panel), 0, 0, 0.143)
    for (const i of [-1, 1]) {
      box(leaf, gold, 1.541 * i, 0, 0.174, 0.081, 6.11, 0.082)
      for (let j = 0; j < 13; j++) ball(leaf, gold, 1.35 * i, j * 0.43 - 2.58, 0.192, 0.048)
    }
    add(
      leaf,
      new T.Mesh(
        new T.TorusGeometry(0.211, 0.046, 8, 27),
        new T.MeshStandardMaterial({ color: 0xffbd4a, metalness: 0.28 })
      ),
      -side * 1.02,
      -0.24,
      0.286
    )
    ball(leaf, gold, -side * 1.02, -0.061, 0.198, 0.11, 0.114, 0.142)
    bake(leaf)
    leaves.push([side, door])
    for (const x of [3.36, 4.94]) {
      const u = x * side
      box(fixed, gold, u, 3.2, 1.02, 0.176, 6.4, 0.17)
      for (let i = 0; i < 6; i++) {
        const y = 0.21 + i * 0.188
        box(fixed, i % 2 ? red : gold, u, y, 1.07, 0.34 - 0.024 * i, 0.16, 0.32)
        box(fixed, i % 2 ? red : gold, u, 6.33 - y, 1.07, 0.34 - 0.024 * i, 0.16, 0.32)
      }
    }
    box(fixed, red, 4.12 * side, 3.27, 1.025, 1.21, 5.9, 0.21)
    for (let k = -2; k <= 2; k++) {
      const o = box(fixed, gold, 4.12 * side, 3.17 + 0.94 * k, 1.141, 0.51, 0.51, 0.087)
      o.rotation.z = PI * 0.25
      const p = box(fixed, red, 4.12 * side, 3.17 + 0.94 * k, 1.181, 0.32, 0.32, 0.038)
      p.rotation.z = PI * 0.25
      ball(fixed, light, 4.12 * side, 3.17 + 0.94 * k, 1.214, 0.071)
    }
    // Upturned golden eaves on the stepped ceremonial gate.
    for (let i = 0; i < 3; i++) {
      const x = side * (5.12 - 1.31 * i),
        y = 6.21 + i * 1.17,
        z = 1.42
      box(fixed, red, 0, y, z, Math.abs(x) * 2, 0.312, 0.34)
      box(fixed, gold, 0, y + 0.17, z, Math.abs(x) * 2, 0.096, 0.36)
      beam(fixed, gold, new V(x, y, z), new V(x + 0.42 * side, y + 0.31, z), 0.136)
      beam(fixed, gold, new V(x + 0.42 * side, y + 0.31, z), new V(x + 0.65 * side, y + 0.94, z), 0.081)
      ball(fixed, light, x + 0.65 * side, y + 0.94, z, 0.096)
    }
  }
  bake(fixed)
  const count = globalThis.LOW ? 65 : 244
  const geometry = new T.BufferGeometry(),
    points = new Float32Array(count * 3)
  geometry.setAttribute('position', new T.BufferAttribute(points, 3))
  const ember = add(
    base,
    new T.Points(
      geometry,
      new T.PointsMaterial({
        color: 0xffcd65,
        size: 0.068,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
  )
  ember.frustumCulled = false
  return (open, clock) => {
    for (const [side, door] of leaves) door.rotation.y = side * 1.53 * open
    source.intensity = 14 + open * 36 + 3 * sin(3 * clock)
    ray.material.opacity = 0.052 + 0.31 * open
    line.material.opacity = 0.21 + 0.086 * sin(4.83 * clock) + 0.089 * open
    line.scale.x = 0.37 + open * 5.71
    flare.material.opacity = 0.12 + open * 0.41
    ember.visible = open > 0.07
    if (!ember.visible) return
    ember.material.opacity = open
    for (let i = 0; i < count; i++) {
      const a = 2.39 * i,
        t = (clock * 0.55 + i * 0.618) % 1
      points[3 * i] = sin(a) * (2 + 11 * t)
      points[3 * i + 1] = 0.29 + 4.88 * t + 0.84 * cos(i) + 0.36 * sin(5 * t + i)
      points[3 * i + 2] = 0.51 + 20.1 * t
    }
    geometry.attributes.position.needsUpdate = true
  }
}
