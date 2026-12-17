// Passengers share tailored body sections and GPU instance buffers. The
// close lens swaps in finer face meshes, articulated hands and shoe details.
// Navigation, bags and the two-person hand-off stay on the same evidence tape.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cut, faceGeometry, hairGeometry, fold } from './studio.js'
import { clamp, cos, sin, mix } from '../math.js'

const baseSkin = [0xc68c6e, 0xcc9678, 0xb57756, 0xc48969]
const jean = [0x303d55, 0x242431, 0x645446, 0x3e424a, 0x394441]
const hat = [0x20355c, 0xc8402a, 0xeebc6d]
const shade = [0x211f1d, 0x1f1820, 0x412c23, 0x282524]
const ivory = 0xfff1da,
  ink = 0x121a26
const along = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
const torso = [
  [0.816, 0.189, 0.133, 0.002, 0.54],
  [0.84, 0.2, 0.135, 0.002, 0.86],
  [0.861, 0.193, 0.13, 0.001],
  [0.89, 0.19, 0.13, 0.006, 0.8],
  [0.904, 0.195, 0.133, 0.004],
  [0.97, 0.18, 0.125, 0.007],
  [1.051, 0.177, 0.119, 0.006, 0.96],
  [1.133, 0.182, 0.126, 0.006],
  [1.241, 0.197, 0.138, 0.004],
  [1.31, 0.213, 0.127, -0.005],
  [1.36, 0.216, 0.11, -0.012],
  [1.39, 0.197, 0.093, -0.011],
  [1.428, 0.113, 0.082, -0.003, 0.82],
  [1.435, 0.079, 0.067, -0.004, 0.58],
]
const thigh = [
  [-0.584, 0.061, 0.066, 0, 0.7],
  [-0.48, 0.077, 0.078],
  [-0.39, 0.08, 0.082, 0.002],
  [-0.2, 0.081, 0.088, 0, 0.9],
  [0.21, 0.097, 0.098, -0.003],
  [0.385, 0.098, 0.1, -0.004, 0.89],
  [0.545, 0.094, 0.101, 0, 0.58],
]
const calf = [
  [-0.536, 0.042, 0.046, 0, 0.55],
  [-0.51, 0.051, 0.052, 0, 1.05],
  [-0.457, 0.051, 0.051, 0.002, 0.72],
  [-0.413, 0.062, 0.063],
  [-0.29, 0.056, 0.059, -0.005],
  [-0.03, 0.069, 0.076, -0.016],
  [0.23, 0.077, 0.081, -0.011],
  [0.42, 0.069, 0.067, 0.002, 0.85],
  [0.57, 0.072, 0.069],
]
const sneaker = [
  [-0.021, 0.065, 0.118, 0.036, 0.57],
  [0.003, 0.073, 0.129, 0.039],
  [0.026, 0.072, 0.135, 0.039],
  [0.049, 0.071, 0.123, 0.034],
  [0.068, 0.071, 0.099, 0.009],
  [0.102, 0.067, 0.085, -0.004],
  [0.129, 0.063, 0.077, -0.006, 0.68],
]
const upper = [
  [-0.54, 0.056, 0.058],
  [-0.486, 0.063, 0.067],
  [-0.47, 0.06, 0.061, 0, 0.84],
  [-0.23, 0.069, 0.073],
  [0.2, 0.076, 0.078],
  [0.49, 0.078, 0.081],
  [0.67, 0.058, 0.061],
  [0.74, 0.021, 0.024],
]
const arm = [
  [-0.545, 0.028, 0.028],
  [-0.434, 0.03, 0.031],
  [-0.27, 0.032, 0.035],
  [0.12, 0.042, 0.046],
  [0.3, 0.044, 0.046],
  [0.47, 0.038, 0.039],
  [0.55, 0.027, 0.032],
]
function strideAt(p, t) {
  if (!p.tape) return p.phase + t * 6.52
  if (!p.strides) {
    const a = p.tape,
      b = (p.strides = new Float32Array(a.length / 2))
    for (let j = 1; j < b.length; j++) {
      const k = j * 2
      b[j] = b[j - 1] + Math.hypot(a[k] - a[k - 2], a[k + 1] - a[k - 1])
    }
  }
  const f = clamp(t * 10, 0, p.strides.length - 1.001),
    i = Math.floor(f)
  return (mix(p.strides[i], p.strides[i + 1], f - i) * 5.04) / p.size + p.phase
}
export function bystanders(scene, tex, back = false) {
  const surface = new T.MeshStandardMaterial({ roughness: 0.71 })
  const carry = new T.MeshStandardMaterial({ metalness: 0.15, roughness: 0.45 })
  const cotton = new T.MeshStandardMaterial({ roughness: 0.85, map: tex.weave, vertexColors: true })
  const skinMat = new T.MeshStandardMaterial({ roughness: 0.66, map: tex.faces, vertexColors: true })
  const batches = []
  function batch(geo, m = surface, max = 360, gain = 1) {
    const o = new T.InstancedMesh(geo, m, max)
    o.count = 0
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.frustumCulled = false
    o.castShadow = !back
    o.receiveShadow = true
    o.userData.dynamic = true
    o.userData.gain = gain
    batches.push(o)
    scene.add(o)
    return o
  }
  const n = back ? 8 : 12
  const pelvis = batch(
    cut(
      [
        [0.765, 0.13, 0.073, -0.01, 0.73],
        [0.802, 0.171, 0.105, -0.011],
        [0.833, 0.185, 0.115, -0.008],
        [0.88, 0.184, 0.101, -0.005],
        [0.926, 0.168, 0.076],
      ],
      n,
      2,
      fold
    ),
    cotton,
    192,
    4.05
  )
  const jacket = batch(cut(torso, n, 0, fold), cotton, 176, 2.26)
  const thighPart = batch(cut(thigh, n, 2, fold), cotton, 350, 4.42)
  const shin = batch(cut(calf, n, 2, fold), cotton, 350, 4.64)
  const shoe = batch(cut(sneaker, n))
  const sleeve = batch(cut(upper, n, 0, fold), cotton, 350, 2.18)
  const fore = batch(cut(arm, 8), surface, 720),
    band = batch(new T.CylinderGeometry(1, 1, 1, 12), surface, 1100)
  const hair = batch(
    hairGeometry(!back),
    new T.MeshStandardMaterial({ roughness: 0.7, map: tex.outer, vertexColors: true }),
    180,
    1
  )
  const headwear = [
    cut(
      [
        [0.13, 0.101, 0.118, 0, 0.75],
        [0.138, 0.106, 0.125],
        [0.18, 0.106, 0.123],
        [0.211, 0.098, 0.116],
        [0.238, 0.075, 0.09],
        [0.252, 0.049, 0.058],
        [0.259, 0.01, 0.013],
      ],
      n + 4,
      0
    ),
    cut(
      [
        [0.128, 0.101, 0.12, 0, 0.65],
        [0.132, 0.112, 0.136],
        [0.161, 0.114, 0.137],
        [0.168, 0.107, 0.125],
        [0.174, 0.109, 0.128],
        [0.207, 0.107, 0.123],
        [0.242, 0.094, 0.111, -0.007],
        [0.268, 0.062, 0.077, -0.015],
        [0.277, 0.019, 0.034, -0.023],
      ],
      n + 6,
      2
    ),
    cut(
      [
        [0.126, 0.11, 0.13],
        [0.132, 0.207, 0.206],
        [0.146, 0.204, 0.204],
        [0.152, 0.118, 0.134],
        [0.22, 0.114, 0.131],
        [0.247, 0.091, 0.112],
        [0.263, 0.063, 0.086],
        [0.25, 0.019, 0.03],
      ],
      n + 6,
      0
    ),
  ].map((shape, i) =>
    batch(
      shape,
      i === 1 ? new T.MeshStandardMaterial({ map: tex.outer, vertexColors: true, roughness: 0.78 }) : cotton,
      180,
      i === 1 ? 2.9 : 2.22
    )
  )
  const orb = batch(new T.SphereGeometry(1, 8, 6), surface, 4200)
  const detail = batch(new T.SphereGeometry(1, 12, 9), carry, 1800)
  const cube = batch(new T.BoxGeometry(), surface, 3200)
  const rounded = batch(new RoundedBoxGeometry(1, 1, 1, 1, 0.11), carry, 900)
  const faces = baseSkin.map((_, i) => batch(faceGeometry(i, false), skinMat, 180))
  const fine = baseSkin.map((_, i) => batch(faceGeometry(i, true), skinMat, 48))
  // Only the person the player actually selected can leave a silhouette
  // behind an obstruction. Reuse the animated limbs, with the depth test
  // inverted, so the outline is anchored even in a moving crowd.
  const traces = new Map()
  let trace = false
  const through = new T.ShaderMaterial({
    depthFunc: T.GreaterDepth,
    depthWrite: false,
    transparent: true,
    vertexShader: `
      varying float rim;
      void main(){
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec4 p=mv*vec4(position,1.);
        mat3 basis=mat3(mv);
        vec3 n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
        rim=pow(1.-abs(dot(n,normalize(-p.xyz))),1.4);
        gl_Position=projectionMatrix*p;
        gl_Position.z-=.00024;
      }
    `,
    fragmentShader: `
      varying float rim;
      void main(){
        float line=step(.57,fract(gl_FragCoord.y*.25));
        gl_FragColor=vec4(vec3(1.54,.783,.104)+vec3(.713,.65,.41)*rim,.136+.121*line+.61*rim);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  function echo(batch) {
    let part = traces.get(batch)
    if (!part) {
      part = new T.InstancedMesh(batch.geometry, through, 48)
      part.count = 0
      part.instanceMatrix.setUsage(T.DynamicDrawUsage)
      part.userData.dynamic = true
      part.renderOrder = 5
      part.frustumCulled = false
      scene.add(part)
      traces.set(batch, part)
    }
    part.setMatrixAt(part.count++, pose.matrix)
  }
  const pose = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  const base = new T.Quaternion(),
    align = new T.Quaternion(),
    axis = new T.Vector3(),
    c = new T.Color()
  let k, x0, y0, z0, cs, sn, a, light
  function push(mesh, colour, gain = 1) {
    const i = mesh.count++
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
    if (trace) echo(mesh)
    mesh.setColorAt(i, c.setHex(colour).multiplyScalar(light * mesh.userData.gain * gain))
  }
  function xy(x, y, z) {
    pose.position.set(x0 + (cs * x + sn * z) * k, y0 + y * k, z0 + (cs * z - sn * x) * k)
  }
  function part(mesh, colour, x, y, z, w, h = w, d = w, rx = 0, rz = 0, ry = 0, gain = 1) {
    xy(x, y, z)
    pose.rotation.set(rx, a + ry, rz, 'YXZ')
    pose.scale.set(w * k, h * k, d * k)
    push(mesh, colour, gain)
  }
  function limb(mesh, colour, p, q, width = 1, depth = width, extra = 0, gain = 1) {
    xy((p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5, (p[2] + q[2]) * 0.5)
    axis.set(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    pose.scale.set(width * k, (axis.length() + extra) * k, depth * k)
    align.setFromUnitVectors(up, axis.normalize())
    pose.quaternion.multiplyQuaternions(base, align)
    push(mesh, colour, gain)
  }
  const origin = new T.Vector3(),
    frame = new T.Quaternion()
  // Reuse one local frame for each wrist or head before writing the
  // instance transforms. Eyewear and hats must follow both yaw and nod.
  function pinned(mesh, colour, x, y, z, w, h = w, d = w, rx = 0, rz = 0, ry = 0, gain = 1) {
    pose.position
      .set(x * k, y * k, z * k)
      .applyQuaternion(frame)
      .add(origin)
    pose.rotation.set(rx, ry, rz, 'YXZ')
    pose.quaternion.premultiply(frame)
    pose.scale.set(w * k, h * k, d * k)
    push(mesh, colour, gain)
  }
  function person(p, t, opts = {}) {
    trace = !!opts.trace
    k = p.size || 1
    x0 = p.x
    z0 = p.z
    y0 = 0
    a = p.a
    cs = cos(a)
    sn = sin(a)
    base.setFromAxisAngle(up, a)
    light = opts.dim ? 0.165 : 1
    const phase = p.phase || 0
    const far = !opts.close || globalThis.LOW
    const id = p.hair === 2 ? 3 : p.hair === 1 ? 1 : p.hair === 3 ? 2 : 0
    const skin = baseSkin[id]
    const color = p.shirt ?? 0x6d7983
    const dark = shade[p.hair || 0],
      jeans = jean[(p.skin + p.coat) % 5] ?? jean[0]
    const width = 0.91 + 0.081 * cos(phase * 4.3) + 0.089 * (id % 2 === 0)
    const walk = clamp((p.speed || 0) * 1.5)
    const u = strideAt(p, t) + ((opts.extra || 0) * 5.04) / k
    const breath = sin(phase + t * 2.47) * 0.0035,
      swing = sin(u) * walk
    const run = clamp((p.speed - 1.67) * 0.8)
    const recoil = opts.recoil || 0,
      flinch = opts.flinch || 0
    const lean =
      0.039 * walk + 0.022 * clamp((p.speed - 1) * 0.8) + run * 0.048 - 0.032 * recoil - 0.041 * flinch
    const idle = sin(phase * 2 + t * 1.27) * (1 - walk)
    const tilt = cos(u) * 0.019 * walk + idle * 0.025
    const shift = 0.023 * swing + idle * 0.019
    const drop = breath - 0.021 * swing * swing - 0.008 * walk
    const ankleX = 0.108 + 0.007 * cos(phase * 13) + 0.026 * recoil
    const sole = p.shoes ? 0xf4ebde : 0x201e1d
    for (const s of [-1, 1]) {
      const sweep = s * swing,
        lift = Math.max(0, s * cos(u)) ** 1.38 * walk
      const front = clamp(sweep)
      const hip = [shift + s * 0.091, 0.884 + drop, 0.017 * sweep]
      const ankle = [
        s * ankleX,
        0.094 + (0.138 + 0.064 * run) * lift,
        (0.301 + 0.051 * run) * sweep + 0.026 * idle * s - 0.044 * lift,
      ]
      const half = along(hip, ankle, 0.5)
      const delta = hip[1] - ankle[1],
        advance = ankle[2] - hip[2]
      const bend = Math.sqrt(Math.max(0.001, 0.401 ** 2 - 0.25 * (delta ** 2 + advance ** 2)))
      const knee = [
        half[0] + s * 0.004,
        half[1] + bend * advance * 0.97,
        half[2] + bend * (0.71 + 0.22 * lift),
      ]
      limb(thighPart, jeans, hip, knee, width)
      limb(shin, jeans, knee, ankle, width)
      const toe = 0.45 * lift - 0.063 * front + 0.047 * Math.max(0, -sweep)
      const y = 0.021 + (0.151 + 0.064 * run) * lift + 0.013 * front
      part(shoe, sole, ankle[0], y, ankle[2], 1, 1, 1, toe, 0, s * 0.071)
      part(orb, p.shoes ? 0xbdbdb6 : 0x161a1b, ankle[0], y + 0.004, ankle[2] + 0.041, 0.073, 0.021, 0.14, toe)
      if (!far) {
        for (let m = 0; m < 3; m++)
          part(
            cube,
            p.shoes ? 0xdfd9cc : 0x4e5156,
            ankle[0],
            y + 0.089 - m * 0.007,
            ankle[2] + 0.047 + m * 0.017,
            0.069,
            0.004,
            0.007,
            toe,
            0,
            0.12 * s
          )
        part(cube, 0x222635, hip[0] + s * 0.096, 0.781 + drop, 0.003, 0.013, 0.122, 0.062, 0.07)
      }
    }
    y0 += drop * k
    part(pelvis, jeans, shift, 0, -0.002, width, 1, 1, 0, 0, 0.069 * swing)
    const torsoX = shift * 0.58
    const twist = -0.122 * swing + 0.045 * idle
    part(jacket, color, torsoX, 0, 0, width, 1, 1, lean, tilt * 0.36, twist)
    const z = 1.29 * lean
    const neck = [torsoX, 1.466, z + 0.001]
    part(band, skin, ...neck, 0.058, 0.155, 0.061)
    part(band, color, torsoX, 1.431, z, 0.094, 0.026, 0.092, 0, 0, 0, 0.58)
    if (p.mark === 0) {
      for (let i = 0; i < 3; i++)
        part(
          band,
          ivory,
          torsoX,
          1.123 + 0.079 * i,
          z + 0.004,
          0.201 * width,
          0.025,
          0.145,
          lean,
          tilt,
          twist
        )
    } else if (p.mark === 1) {
      limb(cube, 0x352619, [0.154, 1.37, z + 0.111], [-0.159, 0.875, z + 0.144], 0.054, 0.031)
      limb(cube, 0xc89757, [0.154, 1.37, z + 0.129], [-0.159, 0.875, z + 0.158], 0.029, 0.008)
      limb(cube, 0x34281e, [0.156, 1.37, z + 0.129], [0.148, 1.416, z - 0.062], 0.035, 0.036)
      limb(cube, 0x4d331f, [0.148, 1.416, z - 0.091], [-0.159, 0.875, z - 0.15], 0.055, 0.032)
      part(rounded, 0x663d24, -0.137, 0.941, z + 0.154, 0.229, 0.166, 0.102, 0, -0.127)
      part(rounded, 0x865834, -0.137, 0.98, z + 0.21, 0.229, 0.072, 0.018, 0, -0.127)
      part(cube, 0xe1b968, -0.129, 0.946, z + 0.225, 0.028, 0.028, 0.012)
    } else if (p.mark === 2) {
      limb(cube, ivory, [0.007, 1.381, z + 0.125], [0.004, 0.845, z + 0.133], 0.067, 0.021)
      limb(cube, 0x22303f, [0.007, 1.381, z + 0.143], [0.004, 0.845, z + 0.146], 0.014, 0.01)
    }
    if (p.pack) {
      const dz = z - 0.205
      part(rounded, 0x192933, torsoX, 1.166, dz, 0.332, 0.447, 0.194, lean, tilt, twist)
      part(rounded, 0x40576a, torsoX, 1.103, dz - 0.094, 0.284, 0.221, 0.068, lean, tilt, twist)
      part(cube, 0xb49c7e, torsoX, 1.12, dz - 0.132, 0.063, 0.031, 0.005)
      for (const s of [-1, 1]) {
        part(cube, 0x1e2d3a, s * 0.133, 1.25, z + 0.105, 0.047, 0.333, 0.041, 0.146, s * -0.062)
        part(orb, ink, s * 0.135, 1.385, z + 0.022, 0.032, 0.038, 0.12, 0.033)
      }
    }
    // Local hand targets double as the visible suitcase handle and the
    // opposing reaches of the adult and child.
    for (const s of [-1, 1]) {
      const sh = [torsoX + s * width * 0.192, 1.34 + s * 0.11 * tilt, z - twist * s * 0.196]
      let hand = [
        s * (0.246 * width + 0.012),
        0.774 + 0.062 * Math.abs(swing) + 0.027 * idle * s + run * 0.14,
        0.075 - s * (0.283 + run * 0.062) * swing + z + run * 0.144,
      ]
      if (opts.sleeve?.side === s) hand = along(hand, opts.sleeve.to, opts.sleeve.amount)
      if (recoil)
        hand = along(
          hand,
          [s * (0.268 + flinch * 0.062), 1.187 + 0.081 * s + 0.063 * flinch, 0.343 + 0.023 * flinch],
          recoil
        )
      const carrying = opts.bag && s === (p.side ?? -1)
      if (carrying) hand = [s * 0.465, 0.968 - drop, 0.008]
      const elbow = along(sh, hand, 0.49)
      elbow[0] += s * (0.02 + 0.019 * Math.abs(swing))
      elbow[1] -= 0.023 + 0.057 * clamp((hand[1] - 0.79) * 3)
      elbow[2] -= 0.082 + 0.037 * clamp(-swing * s)
      if (recoil && !carrying) {
        elbow[0] += s * 0.062 * recoil
        elbow[1] -= (0.085 + 0.053 * s) * recoil
        elbow[2] -= 0.029 * recoil
      }
      const cuff = along(sh, elbow, 0.68)
      limb(sleeve, color, sh, cuff, width)
      limb(band, skin, cuff, elbow, 0.046 * width, 0.047 * width, 0.029)
      part(orb, skin, ...elbow, 0.043 * width, 0.047, 0.046 * width)
      const wrist = along(elbow, hand, 0.866)
      limb(fore, skin, elbow, wrist, width)
      limb(fore, skin, wrist, hand, 0.73, 0.8, 0.02)
      if (!far) {
        part(orb, skin, ...wrist, 0.029, 0.03, 0.031)
        xy(...hand)
        origin.copy(pose.position)
        const reach = opts.sleeve?.side === s ? opts.sleeve.amount : 0
        const bend = carrying ? 0.16 : Math.max(recoil * (1.93 + 0.19 * s), reach * 1.24)
        pose.rotation.set(-0.157 - bend, a + s * bend * 0.54, 0.076 * s, 'YXZ')
        frame.copy(pose.quaternion)
        pinned(orb, skin, 0, 0, 0, 0.026, carrying ? 0.04 : 0.052, 0.039)
        pinned(orb, skin, -s * 0.027, -0.009, 0.028, 0.013, 0.036, 0.014, -0.49, s * 0.12)
        for (let j = 0; j < 4; j++) {
          const y = 0.061 - 0.003 * Math.abs(j - 2)
          pinned(
            orb,
            skin,
            -0.005 * s,
            -y,
            (j - 1.5) * 0.016 - 0.004,
            0.0089,
            0.037,
            0.0088,
            0.086,
            -s * (carrying ? 0.91 : 0.175)
          )
        }
        if (s === -1) part(band, ink, ...wrist, 0.04, 0.029, 0.041)
      } else part(orb, skin, ...hand, 0.031, carrying ? 0.042 : 0.063, 0.04, 0.207)
    }
    const hx = torsoX - 0.47 * tilt,
      hz = z + 0.019 + 0.014 * walk
    const yaw = sin(phase + t * 0.964) * 0.174 + twist * 0.37
    const nod = 0.04 * sin(u * 2) * walk + 0.051 * sin(t * 1.55 + phase) + 0.019 + recoil * 0.36
    const small = k < 0.78
    const scale = small ? 1.25 : 1.072
    const hy = 1.444
    part(
      (far ? faces : fine)[id],
      0xffffff,
      hx,
      hy,
      hz,
      scale,
      scale,
      scale,
      nod,
      tilt,
      yaw,
      0.88 + 0.058 * (p.skin || 0)
    )
    frame.copy(pose.quaternion)
    origin.copy(pose.position)
    const cover = p.hat < 3
    pinned(
      hair,
      0xfbf0e7,
      0,
      0,
      0,
      scale * (cover ? 0.965 : 1),
      scale * (cover ? 0.916 : 1),
      scale * (cover ? 0.943 : 1),
      0,
      0,
      0,
      1 + (p.hair || 0) * 0.12
    )
    if (id % 2) {
      pinned(orb, dark, 0, 0.066, -0.089, 0.087, 0.111, 0.054, 0.11)
      const tail = 0.12 + 0.016 * sin(t * 5.24)
      pinned(orb, dark, sin(u) * walk * 0.025, -0.022, -0.136, 0.061, tail, 0.049, 0.225)
      pinned(band, ink, 0, 0.069, -0.129, 0.051, 0.021, 0.05)
    }
    for (const s of [-1, 1]) {
      pinned(orb, skin, s * 0.086, 0.079, -0.004, 0.016, 0.031, 0.017)
      if (p.glasses) {
        pinned(detail, ink, s * 0.043, 0.109, 0.116, 0.04, 0.027, 0.009, 0, 0, 0.16 * s)
        pinned(cube, ink, s * 0.081, 0.112, 0.057, 0.008, 0.009, 0.116)
      }
      if (p.hat === 3) {
        pinned(orb, ink, s * 0.103, 0.084, 0, 0.031, 0.059, 0.047)
        pinned(orb, 0xfe9d2b, s * 0.119, 0.084, 0, 0.023, 0.049, 0.042)
        pinned(band, ink, 0, 0.193, -0.043, 0.101, 0.016, 0.073, 0.49)
      }
    }
    if (p.glasses) pinned(cube, ink, 0, 0.114, 0.124, 0.028, 0.007, 0.009)
    if (cover) {
      const mode = p.hat,
        size = scale / 1.072
      pinned(headwear[mode], hat[mode], 0, 0, 0, size)
      if (mode === 0) {
        pinned(detail, hat[0], 0, 0.141, 0.106, 0.109, 0.011, 0.116, 0.051)
        pinned(cube, ivory, 0, 0.174, 0.126, 0.042, 0.023, 0.005)
      } else if (mode === 1) {
        pinned(orb, ivory, 0, 0.286, -0.023, 0.033)
      } else {
        pinned(band, 0x81482a, 0, 0.176, 0, 0.121, 0.026, 0.136)
      }
    }
    if (opts.bag && !opts.externalBag) {
      const x = (p.side ?? -1) * 0.49,
        color = p.bagColor || 0x36455a
      y0 = 0
      part(rounded, color, x, 0.38, 0, 0.443, 0.61, 0.306)
      part(cube, 0x202730, x, 0.375, 0.008, 0.45, 0.604, 0.029)
      for (const s of [-1, 1]) {
        part(cube, 0x5a5e61, x + s * 0.101, 0.813, 0, 0.023, 0.294, 0.024)
        part(orb, ink, x + s * 0.144, 0.063, 0.02, 0.044, 0.057, 0.042)
      }
      if (!far) {
        for (let s of [-1, 1])
          for (let i = -2; i <= 2; i++)
            part(cube, color, x + i * 0.072, 0.37, s * 0.154, 0.037, 0.462, 0.015, 0, 0, 0, 0.75)
        part(cube, ivory, x + 0.068, 0.616, 0.166, 0.088, 0.131, 0.007)
      }
      part(cube, ink, x, 0.959, 0, 0.257, 0.037, 0.044)
    }
  }
  function start() {
    for (const m of batches) m.count = 0
    for (const q of traces.values()) q.count = 0
  }
  function finish() {
    for (const q of traces.values()) {
      q.visible = q.count > 0
      if (q.visible) q.instanceMatrix.needsUpdate = true
    }
    for (const m of batches) {
      m.visible = m.count > 0
      if (!m.visible) continue
      if (m.count > m.instanceMatrix.count)
        throw Error(
          'Passenger batch ' + batches.indexOf(m) + ' overflow ' + m.count + ' of ' + m.instanceMatrix.count
        )
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
  }
  return { start, person, finish }
}
