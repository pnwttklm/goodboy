import { T, V, PI, cos, sin, add, clamp, random } from '../stage.js'
import { shades } from './rules.js'

// One instance buffer per shape, even with dozens of distinct moving passengers.
export function crowdArt(scene, capacity = 2600, patrol = false) {
  const sphere = new T.SphereGeometry(1, patrol ? 7 : 9, patrol ? 5 : 7),
    cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(1, 1, 1, 10)
  const mat = new T.MeshStandardMaterial({ roughness: 0.85 })
  const batch = [cube, sphere, cyl].map((geometry) => {
    const mesh = add(scene, new T.InstancedMesh(geometry, mat, capacity))
    if (patrol) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.castShadow = mesh.receiveShadow = true
    }
    mesh.frustumCulled = false
    mesh.count = 0
    return mesh
  })
  const pose = new T.Object3D(),
    tint = new T.Color()
  const hatColors = [0x1b2a41, 0xa53032, 0xf7ce87, 0x211c28]
  const skinColors = [0xcf8f68, 0x955f3f, 0xd79865, 0xb9714a, 0xe7b48a]
  const hairColors = [0x201c22, 0x2a201e, 0x553628, 0x282526]
  const white = 0xfff1d6,
    ink = 0x192438
  let co, si, x0, y0, z0, yaw, k, light
  function item(index, c, x, y, z, w, h, d, rx = 0, rz = 0) {
    pose.position.set(x0 + (co * x + si * z) * k, y0 + y * k, z0 + (co * z - si * x) * k)
    pose.rotation.set(rx, yaw, rz, 'YXZ')
    pose.scale.set(w * k, h * k, d * k)
    pose.updateMatrix()
    let b = batch[index],
      j = b.count++
    b.setMatrixAt(j, pose.matrix)
    b.setColorAt(j, tint.setHex(c).multiplyScalar(light))
  }
  // Segments use local coordinates and point along the two end anchors.
  // The same anchors feed the radio handoff and the suitcase grip.
  const up = new V(0, 1, 0),
    slope = new V(),
    axis = new T.Quaternion(),
    rotation = new T.Quaternion()
  function limb(color, a, b, w, h = w) {
    const x = (a[0] + b[0]) * 0.5,
      y = (a[1] + b[1]) * 0.5,
      z = (a[2] + b[2]) * 0.5
    pose.position.set(x0 + (co * x + si * z) * k, y0 + y * k, z0 + (co * z - si * x) * k)
    slope.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    pose.scale.set(w * k, (slope.length() + 0.012) * k, h * k)
    rotation.setFromUnitVectors(up, slope.normalize())
    pose.quaternion.multiplyQuaternions(axis, rotation)
    pose.updateMatrix()
    let set = batch[2],
      i = set.count++
    set.setMatrixAt(i, pose.matrix)
    set.setColorAt(i, tint.setHex(color).multiplyScalar(light))
  }
  const blend = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
  function person(p, t, options = {}) {
    const { size = 1, hat, skin: shade = 0, mark, glasses } = p
    const hair = hairColors[p.hair || 0],
      flesh = skinColors[shade],
      shirt = p.shirt ?? shades[p.coat]
    const pants = [0x27364b, 0x21283a, 0x494341, 0x393646, 0x364145][(shade + p.coat) % 5]
    const walk = clamp((p.speed || 0) * 1.21)
    const phase = t * (patrol ? 6.12 : p.speed > 1.55 ? 9.86 : 5.67) + p.phase,
      stride = sin(phase) * walk
    k = size * (options.scale || 1)
    light = options.dim ? 0.19 : 1
    yaw = p.a
    axis.setFromAxisAngle(up, yaw)
    co = cos(yaw)
    si = sin(yaw)
    x0 = p.x
    z0 = p.z
    y0 = options.y || 0
    const shoe = (p.shoes ?? (p.id % 2)) ? white : ink
    if (!patrol) item(1, 0x34323a, 0, 0.012, 0, 0.381, 0.008, 0.27)
    const y = -0.025 + 0.024 * Math.abs(stride) + 0.006 * sin(2.8 * t + p.phase)
    for (const s of [-1, 1]) {
      const lift = 0.143 * walk * Math.max(0, s * cos(phase)) ** 1.45
      const toe = lift * 0.56 + 0.024 * s * stride
      const hip = [s * 0.094, 0.848 + y, 0],
        ankle = [s * 0.1, 0.097 + lift, s * stride * (p.speed > 1.55 ? 0.264 : 0.184)]
      const knee = [s * 0.093, 0.472 + y + 0.32 * lift, ankle[2] * 0.53 + 0.05 + lift * 0.85]
      limb(pants, hip, knee, 0.09, 0.095)
      limb(pants, knee, ankle, 0.072, 0.074)
      item(1, pants, ...knee, 0.083, 0.085, 0.083)
      item(1, shoe, ankle[0], 0.074 + lift, ankle[2] + 0.045, 0.079, 0.077, 0.142, toe)
      item(
        1,
        shoe === white ? 0xc8c4b9 : 0x141722,
        ankle[0],
        0.026 + lift,
        ankle[2] + 0.045,
        0.082,
        0.024,
        0.147,
        toe
      )
    }
    y0 += y * k
    item(1, pants, 0, 0.855, 0, 0.191, 0.136, 0.131)
    item(2, shirt, 0, 1.107, 0, 0.191, 0.489, 0.135)
    item(1, shirt, 0, 1.284, 0, 0.212, 0.192, 0.15)
    item(1, shirt, 0, 1.378, 0, 0.233, 0.089, 0.133)
    item(2, shirt, 0, 0.878, 0, 0.201, 0.053, 0.144)
    if (p.pack) {
      item(0, ink, 0, 1.16, -.19, .346, .4, .18)
      item(1, ink, 0, 1.36, -.197, .17, .076, .09)
      item(0, 0x4c6172, 0, 1.109, -.3, .27, .19, .059)
      for (let side of [-1,1]) item(0, ink, side*.139, 1.28, .117, .046, .363, .044)
    }
    if (mark === 0) for (let j = 0; j < 3; j++) item(2, white, 0, 1.118 + j * 0.097, 0, 0.221, 0.033, 0.151)
    if (mark === 1) {
      item(0, 0x382e2a, 0, 1.181, 0.156, 0.078, 0.637, 0.035, 0, -0.57)
      item(0, 0x573c25, -0.148, 0.97, 0.162, 0.249, 0.194, 0.115)
      item(0, 0x996a3a, -0.148, 1.032, 0.221, 0.254, 0.068, 0.015)
      item(0, 0xffda88, -0.148, 0.997, 0.228, 0.021, 0.035, 0.016)
    }
    if (mark === 2) {
      item(0, white, 0, 1.15, 0.148, 0.161, 0.547, 0.023)
      item(0, 0x324353, 0, 1.152, 0.16, 0.029, 0.54, 0.018)
    }
    item(2, flesh, 0, 1.46, 0, 0.072, 0.115, 0.074)
    item(2, mark === 2 ? white : shirt, 0, 1.452, 0, 0.102, 0.025, 0.11)
    item(1, flesh, 0, 1.588, 0.009, 0.117, 0.141, 0.119)
    item(1, hair, 0, 1.657, -0.019, 0.128, 0.114, 0.14)
    item(1, hair, 0, 1.591, -0.068, 0.113, 0.11, 0.081)
    if (p.hair === 2 || p.hair === 1) {
      item(1, hair, 0, 1.523, -0.11, 0.098, 0.161, 0.083)
      item(1, hair, 0.019 * sin(t * 4.25 + p.phase), 1.397, -0.142, 0.081, 0.148, 0.074, 0.25)
    }
    item(1, flesh, 0, 1.564, 0.126, 0.017, 0.02, 0.021)
    const speak = options.speak || 0
    item(1, 0x63322c, 0, 1.537, 0.12, 0.027, 0.005 + 0.014 * speak, 0.005)
    let held
    for (const s of [-1, 1]) {
      item(1, flesh, s * 0.112, 1.573, 0.007, 0.022, 0.039, 0.024)
      item(1, hair, s * 0.101, 1.634, 0.037, 0.023, 0.063, 0.037)
      const lift = s === 1 ? options.reach || 0 : 0
      const shoulder = [s * 0.217, 1.36, 0]
      let wrist = [s * 0.253, 0.801 + Math.abs(stride) * 0.036, 0.066 - s * stride * 0.217]
      if (options.sleeve?.side === s) wrist = blend(wrist,options.sleeve.to,options.sleeve.amount)
      else if (options.bag && s === (p.side ?? -1)) wrist = [s*0.455, 0.963, 0.012]
      else if (options.cough && s === 1) wrist = [0.018, 1.53, 0.183]
      else if (lift) wrist = blend(wrist, [s * 0.159, 1.291, 0.537], lift)
      if (options.bagHand && s === -1) {
        wrist = [-0.385, 0.734 + 0.036 * Math.abs(stride), 0.057 + 0.176 * stride]
        options.bagHand.set(
          x0 + (co * wrist[0] + si * wrist[2]) * k,
          y0 + wrist[1] * k,
          z0 + (co * wrist[2] - si * wrist[0]) * k
        )
      }
      if (options.hold === s) {
        const u = options.lift || 0
        const across = options.pass || 0
        wrist = [s * (0.263 + 0.18 * u - 0.48 * across), 0.863 + u * 0.383, 0.124 + 0.19 * u + 0.129 * across]
        held = {
          x: x0 + (co * wrist[0] + si * wrist[2]) * k,
          y: y0 + wrist[1] * k,
          z: z0 + (co * wrist[2] - si * wrist[0]) * k,
        }
      }
      const elbow = blend(shoulder, wrist, 0.49)
      if (options.pass) elbow[2] += 0.084 * options.pass
      elbow[1] -= options.cough && s === 1 ? 0.283 : 0.049
      elbow[2] -= options.cough && s === 1 ? -0.108 : 0.075
      elbow[0] += s * (options.cough && s === 1 ? 0.158 : 0.019)
      const cuff = blend(shoulder, elbow, 0.69)
      limb(shirt, shoulder, cuff, 0.082)
      item(1, shirt, ...shoulder, 0.08, 0.081, 0.081)
      item(1, shirt, ...cuff, 0.083, 0.046, 0.084)
      limb(flesh, cuff, elbow, 0.055)
      limb(flesh, elbow, wrist, 0.044)
      item(1, flesh, ...elbow, 0.051, 0.05, 0.052)
      item(1, flesh, ...wrist, 0.048, 0.066, 0.05)
      if (glasses) {
        item(1, 0x171b26, s * 0.049, 1.594, 0.129, 0.05, 0.033, 0.012)
        item(0, ink, s * 0.096, 1.603, 0.063, 0.011, 0.012, 0.131)
        item(0, 0x767f86, s * 0.058, 1.607, 0.139, 0.026, 0.006, 0.003, 0, 0.14)
      } else {
        const blink = Math.abs(sin((t + p.phase) * 1.05)) < 0.077
        item(1, 0x241c1f, s * 0.045, 1.595, 0.122, 0.012, blink ? 0.002 : 0.01, 0.009)
        if (!blink) item(1, white, s * 0.045 - 0.003, 1.599, 0.131, 0.0029, 0.0029, 0.002)
      }
      item(1, hair, s * 0.046, 1.625, 0.116, 0.025, 0.006, 0.007, 0, -s * 0.13)
      if (hat === 3) {
        item(1, 0x292c37, s * 0.131, 1.586, 0, 0.049, 0.079, 0.073)
        item(1, 0xffba3c, s * 0.144, 1.586, 0, 0.045, 0.069, 0.064)
      }
    }
    if (glasses) item(0, ink, 0, 1.598, 0.127, 0.113, 0.012, 0.011)
    if (hat < 3) {
      item(1, hatColors[hat], 0, 1.705, 0, 0.148, 0.112, 0.151)
      if (hat === 0) {
        item(1, hatColors[hat], 0, 1.686, 0.112, 0.151, 0.019, 0.146)
        item(1, white, 0, 1.73, 0.142, 0.027, 0.024, 0.007)
      }
      if (hat === 1) {
        item(1, white, 0, 1.834, 0, 0.048, 0.048, 0.048)
        item(2, 0xe85a39, 0, 1.699, 0, 0.161, 0.054, 0.161)
      }
      if (hat === 2) {
        item(2, 0xf8cc84, 0, 1.715, 0, 0.258, 0.033, 0.258)
        item(2, 0x885129, 0, 1.745, 0, 0.143, 0.031, 0.142)
      }
    } else if (hat === 3) item(1, 0xf9ab27, 0, 1.74, 0, 0.15, 0.035, 0.044)
    if (options.bag && !options.externalBag) {
      const c = p.bagColor ?? (p.silver ? 0xdbe1e9 : [0x953222, 0x175352, 0x264169][p.id % 3])
      const side = (p.side ?? -1)*0.49
      y0 -= y * k
      item(0, c, side, 0.375, 0, 0.446, 0.62, 0.298)
      for (let s of [-1, 1]) {
        item(0, 0x30353d, side + 0.111 * s, 0.814, 0, 0.021, 0.286, 0.03)
        item(1, ink, side + s * 0.144, 0.067, 0.024, 0.048, 0.059, 0.048)
        item(0, 0x59636d, side + 0.2 * s, 0.653, 0, 0.04, 0.065, 0.311)
      }
      for (let j = -2; j <= 2; j++)
        item(0, p.silver ? 0xa6b4c6 : 0x182b3b, side + j * 0.076, 0.378, 0.15, 0.019, 0.483, 0.016)
      item(0, ink, side, 0.948, 0, 0.26, 0.037, 0.047)
      if (p.bagColor) {
        item(0, white, side+.065, .69, .07, .126, .015, .19)
        item(0, white, side+.065, .604, .156, .126, .18, .019)
      }
    }
    return held
  }
  function start() {
    for (let m of batch) m.count = 0
  }
  function finish() {
    for (let m of batch) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
  return { start, person, finish }
}
export function backgroundCrowd(n = 36) {
  const r = random(622)
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    a: i % 2 ? -PI / 2 : PI / 2,
    speed: r(0.5, 1.33),
    cx: r(0, 32),
    cz: r(-9.2, -5.71),
    phase: r(0, 6),
    size: r(0.9, 1.074),
    coat: r.int(7),
    mark: r.int(4),
    glasses: r.chance(0.23),
    hat: r.int(6),
    hair: r.int(4),
    skin: r.int(5),
  }))
}
export function extras(batch, group, t, away = 0) {
  for (let p of group) {
    const d = p.id % 2 ? -1 : 1
    p.x = ((p.cx + 64 + d * t * p.speed) % 32) - 16
    p.z = p.cz + sin(t + p.phase) * 0.21 - away
    batch.person(p, t, { dim: false })
  }
}
