import { T, V, node, box, actor, ball, post, glow, bake, flat, beam, add, PI, cos, sin } from '../stage.js'

import { cut, refit } from './studio.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const ink = 0x161a24,
  cream = 0xfff3cf,
  brass = 0xf1aa3a,
  coral = 0xe43c29
function round(parent, color, x, y, z, w, h, d, r = 0.008) {
  const geo = new RoundedBoxGeometry(w, h, d, r > 0.018 ? 2 : 1, r)
  return add(parent, new T.Mesh(geo, new T.MeshStandardMaterial({ color })), x, y, z)
}
function cylinder(parent, color, x, y, z, r, depth, n = 40) {
  const barrel = new T.CylinderGeometry(r, r, depth, n)
  const o = add(parent, new T.Mesh(barrel, new T.MeshStandardMaterial({ color })), x, y, z)
  o.rotation.x = PI / 2
  return o
}
function finish(group, metal = 0.07, rough = 0.67) {
  bake(group)
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true
      if (o.material.isMeshStandardMaterial && !o.material.map) {
        o.material.metalness = metal
        o.material.roughness = rough
      }
    }
  })
  return group
}
export function carryOn(scene, colour) {
  const g = node(scene)
  // Two moulded shells meet at the flexible rubber zip. A bar code, brass
  // pulls, caster forks and telescoping handle read at Mochi's eye level.
  round(g, ink, 0, 0.394, 0, 0.478, 0.626, 0.298, 0.049)
  for (const s of [-1, 1]) {
    round(g, colour, 0, 0.391, s * 0.088, 0.484, 0.633, 0.15, 0.042)
    round(g, 0x727c85, s * 0.118, 0.839, 0, 0.019, 0.297, 0.023, 0.006)
    round(g, 0x364047, s * 0.118, 0.76, 0, 0.026, 0.162, 0.028, 0.006)
    round(g, ink, s * 0.118, 0.959, 0, 0.04, 0.052, 0.046, 0.012)
    for (let i = -3; i <= 3; i++) round(g, colour, 0.054 * i, 0.381, s * 0.165, 0.019, 0.517, 0.019, 0.009)
    for (const k of [-1, 1]) {
      post(g, 0x151c28, s * 0.17, 0.077, k * 0.101, 0.041, 0.047)
      const wheel = cylinder(g, ink, s * 0.17, 0.047, k * 0.101, 0.043, 0.062, 14)
      wheel.rotation.set(0, 0, PI / 2)
      for (const f of [-1, 1])
        cylinder(g, 0x53575a, s * 0.17 + f * 0.032, 0.047, k * 0.101, 0.014, 0.004, 10).rotation.set(
          0,
          0,
          PI / 2
        )
    }
    round(g, 0x151b26, s * 0.244, 0.549, 0.009, 0.011, 0.094, 0.049)
    for (const m of [-1, 1]) round(g, brass, s * 0.251, 0.555, 0.014 * m, 0.009, 0.044, 0.008, 0.003)
    const label = node(g, 0.097, 0.571, 0.179 * s)
    label.rotation.set(0, s < 0 ? PI : 0, 0.094 * s)
    round(label, cream, 0, 0, 0, 0.087, 0.127, 0.003, 0.001)
    for (let j = 0; j < 13; j++)
      box(label, ink, -0.033 + j * 0.0056, -0.013, 0.002, j % 3 ? 0.002 : 0.004, 0.048, 0.001)
    box(label, 0x31456c, 0, 0.042, 0.002, 0.086, 0.019, 0.001)
    box(label, 0x293145, -0.006, -0.05, 0.002, 0.048, 0.004, 0.001)
  }
  round(g, ink, 0, 0.972, 0, 0.274, 0.043, 0.054, 0.016)
  round(g, 0x535566, 0, 0.993, 0, 0.084, 0.008, 0.029, 0.003)
  return finish(g, 0.18, 0.37)
}
export function star(scene, colour = 0xffd51d) {
  const g = node(scene),
    shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      r = i % 2 ? 0.238 : 0.447
    shape[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r)
  }
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.094,
    steps: 1,
    bevelThickness: 0.12,
    bevelSize: 0.04,
    bevelSegments: 4,
  })
  const object = add(
    g,
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: colour,
        emissive: colour,
        emissiveIntensity: 0.56,
        roughness: 0.29,
      })
    ),
    0,
    0,
    -0.05
  )
  const twinkle = ball(g, flat(0xfffce2), -0.095, 0.115, 0.16, 0.066, 0.029, 0.021)
  twinkle.rotation.z = 0.42
  post(g, brass, 0, -0.318, 0, 0.036, 0.14)
  glow(g, colour, 0, 0, 0.09, 1.7, 1.7, 0.35)
  const thread = post(scene, 0x745037, 0, 0, 0, 0.014, 1)
  const a = new V(),
    b = new V(),
    up = new V(0, 1, 0)
  return (kid, t, dir) => {
    object.rotation.y = 0.23 * sin(t * 2.8)
    a.set(kid.x - 0.084 * dir, kid.size * 0.86, kid.z + 0.144)
    b.set(kid.x - 0.48 * dir + 0.107 * sin(t * 1.83), 2.18 + 0.076 * cos(3.4 * t), kid.z + 0.19)
    g.scale.setScalar(0.83)
    g.position.copy(b)
    g.rotation.z = 0.09 * cos(t * 2)
    b.y -= 0.26
    thread.position.lerpVectors(a, b, 0.5)
    thread.scale.y = b.distanceTo(a)
    thread.quaternion.setFromUnitVectors(up, b.sub(a).normalize())
  }
}

// Accessories are parented to the same animated joints in the street and
// in the lineup. A replay can never substitute a different silhouette.
export function suspect(scene, p, textures) {
  const a = actor(scene, 'thief', p)
  refit(a, textures, 0, true)
  const cap = node(a.head)
  if (p.hat) {
    const wool = new T.MeshStandardMaterial({
      map: textures.outer,
      color: new T.Color(0xff4e1f).multiplyScalar(2.55),
      bumpMap: textures.outer,
      bumpScale: 0.0019,
      vertexColors: true,
      roughness: 0.76,
    })
    const knit = cut(
      [
        [0.14, 0.094, 0.114, 0, 0.65],
        [0.144, 0.106, 0.121, 0, 0.78],
        [0.151, 0.109, 0.125],
        [0.19, 0.108, 0.122],
        [0.195, 0.103, 0.116, 0, 0.69],
        [0.199, 0.1, 0.119],
        [0.231, 0.095, 0.108],
        [0.25, 0.082, 0.096, -0.006],
        [0.27, 0.056, 0.064, -0.018],
        [0.28, 0.021, 0.029, -0.028],
        [0.281, 0.004, 0.006, -0.036],
      ],
      48,
      2,
      (q, x, z, i) => {
        q.y -= 0.017 * (1 - z)
        q.x += 0.002 * sin(9.1 * x + z * 3) * i * 0.21
        q.u = 0.5 + 0.473 * x
      }
    )
    add(cap, new T.Mesh(knit, wool))
    round(cap, 0x77321d, 0, 0.161, 0.126, 0.051, 0.027, 0.005, 0.003)
    box(cap, cream, 0, 0.161, 0.129, 0.035, 0.006, 0.002)
  } else {
    const top = cut(
      [
        [0.144, 0.099, 0.119],
        [0.151, 0.101, 0.121],
        [0.175, 0.103, 0.123],
        [0.212, 0.094, 0.107],
        [0.237, 0.067, 0.079],
        [0.25, 0.04, 0.054],
        [0.252, 0.013, 0.016],
      ],
      38,
      1,
      (q, x, z) => {
        q.y -= 0.021 * (1 - z)
      }
    )
    const cotton = new T.MeshStandardMaterial({
      map: textures.outer,
      color: new T.Color(0xff561c).multiplyScalar(1.98),
      roughness: 0.68,
    })
    add(cap, new T.Mesh(top, cotton))
    const visor = ball(cap, 0xda4317, 0, 0.147, 0.115, 0.113, 0.008, 0.109)
    visor.rotation.x = 0.064
    ball(cap, 0x8d2e21, 0, 0.235, 0, 0.011, 0.009, 0.011)
    box(cap, cream, 0, 0.184, 0.122, 0.036, 0.015, 0.005)
  }
  if (p.glasses) {
    for (let s of [-1, 1]) {
      ball(cap, ink, s * 0.047, 0.098, 0.111, 0.045, 0.036, 0.013)
      ball(cap, 0x68a4ae, s * 0.05, 0.112, 0.121, 0.026, 0.003, 0.003, 0.08)
      box(cap, ink, s * 0.087, 0.103, 0.058, 0.011, 0.011, 0.115)
    }
    box(cap, ink, 0, 0.102, 0.11, 0.049, 0.012, 0.021)
  }
  finish(cap)
  const jacket = node(a.torso)
  for (const s of [-1, 1]) {
    box(jacket, 0x19222b, s * 0.115, 0.094, 0.133, 0.092, 0.021, 0.021).rotation.z = s * 0.29
    const arm = node(a.arms[s === 1 ? 1 : 0].arm)
    for (const y of [-0.12, -0.16]) {
      const trim = post(arm, 0xd8d7ba, 0, y, 0.003, y > -0.14 ? 0.077 : 0.073, 0.018)
      trim.scale.z *= 1.096
    }
    finish(arm)
  }
  if (p.strap) {
    round(jacket, brass, 0, 0.253, 0.168, 0.073, 0.618, 0.051).rotation.z = -0.53
    round(jacket, 0x54351e, 0, 0.25, 0.196, 0.052, 0.6, 0.016).rotation.z = -0.53
    round(jacket, 0x633722, -0.142, 0.071, 0.178, 0.238, 0.167, 0.087, 0.019)
    round(jacket, 0x9c5828, -0.142, 0.108, 0.229, 0.25, 0.091, 0.031)
    round(jacket, brass, -0.142, 0.075, 0.251, 0.032, 0.04, 0.01)
    round(jacket, 0x36201a, 0, 0.254, -0.139, 0.071, 0.614, 0.023).rotation.z = -0.51
    round(jacket, 0x37231b, 0.147, 0.489, 0.016, 0.068, 0.041, 0.302).rotation.x = 0.13
    for (let j = 0; j < 27; j++) {
      const y = 0.18 + j * 0.0125
      for (const s of [-1, 1])
        box(jacket, 0xcda97b, (y - 0.251) * 0.585 + s * 0.023, y, 0.205, 0.002, 0.004, 0.001).rotation.z =
          -0.53
    }
  } else {
    const path = [
      [-0.055, 0.148],
      [0.017, 0.151],
      [0.064, 0.139],
      [0.14, 0.122],
      [0.221, 0.143],
      [0.31, 0.168],
      [0.368, 0.163],
      [0.425, 0.145],
      [0.475, 0.128],
      [0.494, 0.143],
      [0.527, 0.139],
    ]
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [y, z] = path[i]
      const dist = Math.hypot(z - b, y - a)
      for (const s of [-1, 1])
        box(jacket, cream, 0.009 * s, (a + y) * 0.5, (b + z) * 0.5, 0.012, dist + 0.008, 0.011).rotation.x =
          Math.atan2(z - b, y - a)
      box(jacket, 0x968470, 0, (a + y) * 0.5, (b + z) * 0.5, 0.006, dist + 0.008, 0.013).rotation.x =
        Math.atan2(z - b, y - a)
    }
    round(jacket, brass, 0, 0.417, 0.158, 0.023, 0.029, 0.015)
    round(jacket, 0xe9a341, 0.001, 0.384, 0.175, 0.013, 0.06, 0.007).rotation.z = 0.087
  }
  finish(jacket)
  return a
}

export function keepsake(scene, item) {
  const g = node(scene)
  if (item === 'camera') {
    // A weathered rangefinder. A red cord and brass shutter stay readable
    // on a phone. The front element catches actual moving street light.
    const body = node(g)
    round(body, 0x131822, 0, 0, 0, 0.192, 0.116, 0.071, 0.011)
    round(body, 0x8e8c86, 0, 0.052, 0, 0.193, 0.027, 0.072, 0.005)
    round(body, 0x988c78, 0, -0.052, 0, 0.192, 0.013, 0.072, 0.005)
    round(body, 0x26252a, -0.071, -0.009, 0.037, 0.049, 0.094, 0.038, 0.012)
    round(body, 0x282934, 0.046, 0.069, -0.002, 0.054, 0.021, 0.058, 0.005)
    round(body, 0x382c2c, 0.06, 0.05, 0.037, 0.043, 0.022, 0.003, 0.001)
    round(body, 0x79969a, 0.066, 0.052, 0.039, 0.022, 0.014, 0.002, 0.001)
    round(body, 0x222437, 0, -0.004, -0.037, 0.129, 0.079, 0.006)
    post(body, 0x332c29, -0.067, 0.074, -0.011, 0.016, 0.014)
    post(body, brass, -0.067, 0.083, -0.011, 0.01, 0.006)
    post(body, 0xa3a0a2, -0.024, 0.069, 0.013, 0.013, 0.014)
    cylinder(body, coral, -0.033, 0.047, 0.038, 0.009, 0.007, 18)
    cylinder(body, cream, -0.033, 0.047, 0.043, 0.003, 0.003, 12)
    for (let j = 0; j < 5; j++) box(body, 0xb7c5c2, 0.06 + j * 0.006, -0.036, 0.037, 0.003, 0.007, 0.002)
    for (const s of [-1, 1]) post(body, 0xb5b2ac, 0.099 * s, 0.031, 0.004, 0.005, 0.016)
    for (const [z, r, col, d] of [
      [0.046, 0.052, 0x3c4042, 0.022],
      [0.055, 0.051, 0xb1afa4, 0.005],
      [0.062, 0.05, 0x201f21, 0.012],
      [0.074, 0.049, 0x111521, 0.014],
      [0.083, 0.049, 0x6f787c, 0.004],
      [0.089, 0.05, 0x191820, 0.008],
      [0.095, 0.047, 0x36393e, 0.005],
      [0.098, 0.042, 0x121827, 0.004],
      [0.1, 0.037, 0x242535, 0.003],
      [0.103, 0.034, 0x0a121c, 0.003],
    ])
      cylinder(body, col, 0.011, -0.005, z, r, d)
    for (let i = 0; i < 48; i++) {
      const a = (i * PI) / 24
      box(
        body,
        i % 4 ? 0x333a3f : 0x70737a,
        0.011 + 0.0498 * sin(a),
        -0.005 + 0.0498 * cos(a),
        0.072,
        0.002,
        0.001,
        0.016
      ).rotation.z = -a
    }
    finish(body, 0.48, 0.32)
    const lens = new T.MeshPhysicalMaterial({
      color: 0x1c3a4a,
      roughness: 0.11,
      metalness: 0.34,
      clearcoat: 1,
    })
    ball(g, lens, 0.011, -0.005, 0.105, 0.031, 0.031, 0.012)
    ball(g, flat(0x8bc1c9), -0.001, 0.005, 0.116, 0.008, 0.003, 0.001).rotation.z = 0.48
    ball(g, flat(0xe0c7b5), 0.025, -0.013, 0.116, 0.003, 0.0015, 0.001)
    // Both ends of the cord are attached to the metal lugs. The middle
    // rests in the hand at the transition between Krit and the thief.
    const cord = new T.CatmullRomCurve3([
      new V(-0.1, 0.03, 0.004),
      new V(-0.087, 0.096, 0.017),
      new V(-0.038, 0.126, 0.005),
      new V(0.017, 0.135, 0),
      new V(0.048, 0.112, 0.009),
      new V(0.101, 0.082, 0),
      new V(0.1, 0.03, 0.004),
    ])
    const band = new T.TubeGeometry(cord, 24, 0.005, 7, false)
    const strap = add(g, new T.Mesh(band, new T.MeshStandardMaterial({ color: 0xff4826 })))
    strap.castShadow = true
    g.scale.setScalar(1.17)
    return g
  } else if (item === 'satchel') {
    round(g, 0x81301d, 0, -0.025, 0, 0.381, 0.256, 0.112)
    round(g, 0xc96031, 0, 0.045, 0.058, 0.395, 0.134, 0.049)
    box(g, brass, 0, -0.011, 0.087, 0.076, 0.056, 0.02)
    for (const d of [-1, 1]) beam(g, ink, new V(d * 0.151, 0.072, 0), new V(d * 0.046, 0.218, 0), 0.019)
    box(g, ink, 0, 0.218, 0, 0.098, 0.035, 0.03)
  } else {
    round(g, coral, 0, 0, 0, 0.107, 0.201, 0.016)
    round(g, 0x192936, 0, 0, 0.008, 0.102, 0.196, 0.005)
    box(g, flat(0x95deef), 0, 0, 0.011, 0.094, 0.174, 0.002)
    for (let j = -1; j <= 1; j++) box(g, flat(0xf4fdff), 0, 0.027 * j, 0.012, 0.068, 0.016, 0.003)
  }
  g.scale.setScalar(1.14)
  return finish(g)
}
