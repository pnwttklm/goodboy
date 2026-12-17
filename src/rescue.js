// The puppy and its carrier use the same metre scale and +Z forward as Mochi.
import * as T from 'three'
import { node, shadow, box } from './world.js'
import { sin, cos, clamp, height, dist } from './sim.js'

const V = T.Vector3
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 10, 7),
  small = new T.SphereGeometry(1, 7, 4)
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })

// Collect the primitives belonging to each rigid part into a single draw.
function part(parent, x = 0, y = 0, z = 0) {
  const root = node(parent, x, y, z),
    positions = [],
    normals = [],
    colors = [],
    indices = []
  const m = new T.Matrix4(),
    n = new T.Matrix3(),
    v = new V(),
    rgb = new T.Color()
  function add(geom, tint, x, y, z, w, h, d, roll = 0, pitch = 0) {
    m.makeRotationFromEuler(new T.Euler(pitch, 0, roll))
      .scale(v.set(w, h, d))
      .setPosition(x, y, z)
    n.getNormalMatrix(m)
    rgb.set(tint)
    const offset = positions.length / 3,
      { position, normal } = geom.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m)
      positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyNormalMatrix(n)
      normals.push(v.x, v.y, v.z)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
    for (const i of geom.index.array) indices.push(offset + i)
  }
  return {
    root,
    block: (...a) => add(cube, ...a),
    oval: (...a) => add(globalThis.LOW ? small : ball, ...a),
    dot: (...a) => add(small, ...a),
    finish() {
      const g = new T.BufferGeometry()
      for (const [key, data] of [
        ['position', positions],
        ['normal', normals],
        ['color', colors],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
      g.setIndex(indices)
      const mesh = new T.Mesh(g, paint)
      mesh.castShadow = true
      mesh.receiveShadow = true
      root.add(mesh)
      return root
    },
  }
}

function kennel(scene) {
  const shell = part(scene),
    base = shell.root,
    block = shell.block
  const ivory = 0xece2c6,
    teal = 0x207f80,
    deep = 0x134c51,
    brass = 0xc89c5f,
    smoke = 0x23393c
  const steel = 0x8da4a0,
    red = 0xe44324
  shadow(base, 0, 0.015, 0, 2.35, 2.06, 0.95)
  block(deep, 0, 0.075, 0, 1.23, 0.123, 1.06)
  block(0x243a39, 0, 0.476, -0.488, 1.16, 0.81, 0.068)
  block(0x975a3c, 0, 0.148, 0, 1.12, 0.037, 0.963)
  block(teal, 0, 0.117, 0.511, 1.3, 0.104, 0.088)
  block(ivory, 0, 0.92, 0, 1.25, 0.109, 1.06)
  block(0xc8bfa7, 0, 0.884, 0.518, 1.22, 0.052, 0.082)
  block(ivory, 0, 0.98, 0, 1.122, 0.051, 0.952)
  block(smoke, 0, 1.011, -0.09, 0.595, 0.016, 0.168)
  block(teal, 0, 1.044, -0.094, 0.55, 0.057, 0.09)
  for (const side of [-1, 1]) {
    block(deep, side * 0.242, 1.022, -0.094, 0.062, 0.086, 0.128)
    block(teal, side * 0.596, 0.284, 0, 0.082, 0.409, 1.051)
    block(deep, side * 0.61, 0.488, 0, 0.123, 0.068, 1.093)
    block(ivory, side * 0.596, 0.679, -0.007, 0.077, 0.397, 1.05)
    for (let i = -3; i <= 3; i++) block(smoke, side * 0.635, 0.701, i * 0.123, 0.009, 0.191, 0.057)
    block(deep, side * 0.58, 0.506, 0.52, 0.107, 0.776, 0.08)
    for (const z of [-0.411, 0.41]) {
      block(smoke, side * 0.541, 0.031, z, 0.139, 0.062, 0.116)
      block(steel, side * 0.655, 0.478, z, 0.052, 0.144, 0.109)
      block(0x283d3a, side * 0.67, 0.523, z, 0.033, 0.038, 0.049)
    }
    for (const y of [0.285, 0.739]) block(brass, side * 0.547, y, 0.563, 0.078, 0.12, 0.056)
  }
  // Yellow paw badge on the top and a reflective stripe on each corner.
  shell.oval(teal, 0, 1.008, 0.247, 0.089, 0.009, 0.063)
  for (let i = -1.5; i <= 1.5; i++)
    shell.dot(teal, 0.054 * i, 1.008, 0.352 - 0.033 * Math.abs(i), 0.024, 0.009, 0.028)
  for (let i of [-1, 1]) block(0xf2aa2e, i * 0.511, 0.93, 0.539, 0.18, 0.071, 0.023)
  shell.finish()
  const gate = part(base, -0.543, 0, 0.569),
    bar = gate.block
  for (let x of [0, 1.078]) bar(smoke, x, 0.51, 0, 0.043, 0.709, 0.046)
  for (let y of [0.186, 0.836]) bar(smoke, 0.539, y, 0, 1.092, 0.041, 0.045)
  for (let x of [0.131, 0.258, 0.374, 0.704, 0.82, 0.947]) bar(steel, x, 0.502, 0, 0.021, 0.645, 0.021)
  bar(steel, 0.539, 0.332, 0.007, 1.056, 0.018, 0.02)
  bar(steel, 0.539, 0.755, 0.007, 1.056, 0.018, 0.02)
  bar(smoke, 0.999, 0.516, 0.028, 0.151, 0.21, 0.047)
  bar(red, 0.99, 0.511, 0.063, 0.117, 0.146, 0.043)
  bar(ivory, 0.99, 0.549, 0.089, 0.09, 0.019, 0.009)
  bar(steel, 0.99, 0.473, 0.096, 0.104, 0.023, 0.035)
  gate.finish()
  return { base, door: gate.root }
}

export function puppy(scene) {
  const root = node(scene),
    body = part(root),
    chest = body.root,
    head = part(chest, 0, 0.154, 0.152)
  const milk = 0xffefcf,
    tan = 0xc97f45,
    coffee = 0x5b382d,
    dark = 0x231d20
  shadow(root, 0, 0.014, 0, 0.72, 0.98, 0.87)
  body.oval(milk, 0, 0, 0, 0.123, 0.129, 0.244)
  body.oval(tan, 0, 0.024, -0.092, 0.122, 0.121, 0.154)
  body.oval(milk, 0, 0.042, 0.125, 0.123, 0.143, 0.116)
  body.oval(0x0b7176, 0, 0.082, 0.137, 0.142, 0.056, 0.122, 0, 0.26)
  body.dot(0xf9b335, 0, 0.016, 0.256, 0.031, 0.041, 0.015)
  body.finish()
  const ears = [],
    eyes = [],
    legs = []
  head.oval(milk, 0, 0.011, 0, 0.164, 0.145, 0.149)
  head.oval(tan, -0.07, 0.044, 0.051, 0.091, 0.117, 0.097)
  for (const side of [-1, 1]) {
    const ear = part(head.root, 0.132 * side, 0.087, -0.018)
    ear.oval(coffee, 0.032 * side, -0.089, 0.01, 0.061, 0.135, 0.075, 0.23 * side)
    ears.push(ear.finish())
    const eye = part(head.root, side * 0.075, 0.019, 0.134)
    eye.oval(dark, 0, 0, 0, 0.024, 0.029, 0.021)
    eye.dot(0xfffbee, -0.005, 0.009, 0.018, 0.008, 0.008, 0.005)
    eyes.push(eye.finish())
    head.oval(0xffe1b4, side * 0.028, -0.048, 0.133, 0.051, 0.048, 0.06)
    for (const back of [false, true]) {
      const leg = part(root, side * 0.074, 0, back ? -0.147 : 0.141)
      leg.oval(back ? tan : milk, 0, -0.059, 0, 0.048, 0.107, 0.061)
      leg.dot(milk, 0, -0.158, 0, 0.038, 0.08, 0.041)
      leg.oval(milk, 0, -0.224, 0.014, 0.046, 0.035, 0.061)
      legs.push({ side, back, pivot: leg.finish() })
    }
  }
  head.dot(dark, 0, -0.079, 0.157, 0.044, 0.023, 0.024)
  head.oval(dark, 0, -0.026, 0.187, 0.039, 0.024, 0.024)
  head.finish()
  const tongue = part(head.root, 0, -0.084, 0.173)
  tongue.dot(0xe57f76, 0, -0.018, 0, 0.023, 0.037, 0.018)
  tongue.finish()
  const tail = part(chest, 0, 0.039, -0.194)
  tail.oval(tan, 0, 0.057, -0.084, 0.033, 0.111, 0.031, 0, -0.96)
  tail.dot(milk, 0, 0.136, -0.158, 0.026, 0.064, 0.028, 0, -0.48)
  tail.finish()
  let phase = 0
  return (s, t, dt, open) => {
    const a = s.puppy,
      q = s.crate
    root.visible = !s.player || dist(a, s.player) < 41
    if (!root.visible) return
    const moving = s.rescued ? clamp(a.speed / 2, 0, 1) : 0
    const sit = 1 - open,
      step = moving * Math.min(1, a.speed / 4 + 0.42)
    phase = (phase + Math.min(35, a.speed * 7.6) * dt) % (Math.PI * 2)
    const lift = 0.033 * step * Math.abs(sin(phase))
    const pad = clamp((0.79 - dist(a, q)) * 4, 0, 1) * 0.166
    root.position.set(a.x, (s.height || height)(a.x, a.z) + pad, a.z)
    root.rotation.y = s.rescued ? a.a : 0
    chest.position.y = 0.26 - 0.057 * sit + lift + 0.004 * sin(t * 4.7)
    chest.rotation.x = -0.46 * sit + 0.074 * step * cos(phase * 2)
    const worry = 0.5 + 0.5 * sin(2.3 * t)
    head.root.rotation.set(
      0.26 * sit - 0.16 + 0.041 * cos(t * 5),
      (0.16 * sin(1.6 * t) + 0.054 * cos(t * 2.8)) * (1 - moving),
      (0.31 * sit + 0.06) * sin(2.3 * t)
    )
    for (let i = 0; i < 2; i++) {
      ears[i].rotation.z = (i ? 1 : -1) * (0.2 * open + 0.32 * step * sin(phase * 2) + 0.14 * worry)
      ears[i].rotation.x = 0.36 * step + 0.12 * cos(t * 6 + i)
      eyes[i].scale.y = 1 - 0.93 * Math.pow(Math.max(0, cos(t * 1.95)), 180)
    }
    tongue.root.visible = s.rescued
    tongue.root.rotation.x = -0.28 + 0.24 * sin(t * 9)
    tail.root.rotation.y = (0.13 + 0.89 * open) * sin(t * (9 + 8 * open))
    tail.root.rotation.x = -0.84 * sit + 0.13 * cos(phase)
    for (const { pivot, side, back } of legs) {
      const f = phase + (back ? Math.PI : 0) + (side === 1 ? Math.PI : 0)
      const swing = step * 0.81 * sin(f)
      pivot.rotation.x = swing - sit * (back ? 1.09 : 0.273)
      pivot.position.y = 0.26 - 0.211 * (1 - cos(pivot.rotation.x)) + step * 0.065 * Math.max(0, cos(f))
      pivot.position.z = back ? -0.147 : 0.139 + 0.045 * sit
    }
  }
}

export function rescue(scene) {
  const { base, door } = kennel(scene),
    animate = puppy(scene)
  const red = new T.MeshStandardMaterial({ color: 0xf13a18, emissive: 0x8c1404, roughness: 0.71 })
  const ring = new T.Mesh(new T.TorusGeometry(0.102, 0.03, 6, 22), red)
  scene.add(ring)
  const strip = box(scene, red, 0, 0, 0, 0.062, 0.022, 0.1)
  const end = new V(),
    start = new V(),
    loop = new V()
  let prior = null,
    last = 0,
    open = 0
  return {
    update(s, t, mouth) {
      if (s !== prior) {
        prior = s
        open = s.rescued ? 1 : 0
        last = t
      }
      const dt = clamp(t - last, 0, 0.14)
      last = t
      open = s.rescued ? Math.min(1, open + dt * 2.59) : 0
      const q = s.crate,
        pull = s.pull || 0
      base.position.set(q.x, (s.height || height)(q.x, q.z), q.z)
      base.visible = !s.player || dist(q, s.player) < 48
      ring.visible = strip.visible = base.visible
      if (base.visible) {
        door.rotation.y = -(1 - (1 - open) ** 3) * 1.94 - pull * 0.063 * (1 - open)
        door.localToWorld(start.set(0.99, 0.468, 0.108))
        const biting = s.gripping && !s.rescued && mouth
        if (biting) {
          ring.position.copy(mouth)
          ring.position.y -= 0.091
          ring.rotation.set(0.19, Math.atan2(mouth.x - start.x, mouth.z - start.z), 0)
          end.copy(ring.position)
          end.y += 0.084
        } else {
          door.localToWorld(loop.set(0.942 + 0.027 * sin(2.6 * t), 0.281, 0.166 + 0.022 * sin(3.5 * t)))
          ring.position.copy(loop)
          ring.rotation.set(-0.08, door.rotation.y, 0.14 * sin(2.6 * t))
          end.copy(loop)
          end.y += 0.096
        }
        strip.position.lerpVectors(start, end, 0.5)
        strip.scale.z = Math.max(0.01, start.distanceTo(end) + 0.024)
        strip.lookAt(end)
        red.emissiveIntensity = s.rescued ? 0.05 : 0.85 + 0.3 * cos(6 * t)
      }
      animate(s, t, dt, open)
    },
  }
}
