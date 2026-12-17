import * as T from 'three'
import { model } from './cast.js'
import { clamp, cos, sin, mix, PI } from './math.js'

const group = (parent, x = 0, y = 0, z = 0) => {
  const o = new T.Group()
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
// Insert an identity, scene-axis controller at a joint's original pivot.
// The imported joint keeps its bind orientation and all weighted children.
function poseControls(asset, prefix = '') {
  const bones = new Map()
  asset.traverse((ob) => {
    if (ob.isBone) bones.set(ob.name, ob)
  })
  const controls = new Map()
  function control(name) {
    if (controls.has(name)) return controls.get(name)
    const b = bones.get(prefix + name)
    if (!b) throw Error('Missing bone ' + prefix + name)
    const rest = group(b.parent)
    rest.position.copy(b.position)
    b.parent.getWorldQuaternion(rest.quaternion).invert()
    const g = group(rest)
    g.name = 'pose_' + name
    g.attach(b)
    controls.set(name, g)
    return g
  }
  return control
}
// The artist's mesh has no tail bones. Build a separate, softly weighted
// chain once per dog, before applying world scale to the imported binding.
function tailSkin(asset) {
  const pelvis = asset.getObjectByName('Pelvis')
  let skin
  asset.traverse((o) => {
    if (o.isSkinnedMesh) skin = o
  })
  const make = (name, x, y, z) => {
    const bone = new T.Bone()
    bone.position.set(x, y, z)
    bone.name = name
    return bone
  }
  const tail = make('Tail', 0.004, 0.333, -0.236),
    tip = make('TailTip', 0.014, 0.183, -0.35)
  tail.attach(tip)
  pelvis.attach(tail)
  asset.updateMatrixWorld(true)
  const s = skin.skeleton,
    n = s.bones.length
  skin.skeleton = new T.Skeleton(
    [...s.bones, tail, tip],
    [...s.boneInverses, tail.matrixWorld.clone().invert(), tip.matrixWorld.clone().invert()]
  )
  // The geometry remains shared by all skeleton clones. A second rig can
  // use the repaired weights without allocating or editing another buffer.
  if (skin.geometry.userData.weighted) return
  const { position: p, skinWeight: w, skinIndex: j } = skin.geometry.attributes
  const hip = s.bones.indexOf(pelvis)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (z > -0.215 || (z > -0.3 && (y < 0.163 || Math.abs(x) > 0.041))) continue
    const root = clamp((z + 0.306) / 0.089),
      end = clamp((-0.304 - z) / 0.109)
    j.setXYZW(i, hip, n, n + 1, 0)
    w.setXYZW(i, root, 1 - root - end, end, 0)
  }
  skin.geometry.userData.weighted = true
}
const socket = (parent, s, x = 0, y = 0, z = 0) => {
  const q = group(parent, x, y, z)
  q.scale.setScalar(1 / s)
  return q
}
const angle = (y, z) => Math.atan2(-z, y)
function leg(control, side, front) {
  const joint = (prefix) => control((side > 0 ? 'L_' : 'R_') + prefix)
  const hip = joint(front ? 'Upperarm' : 'Thigh'),
    knee = joint(front ? 'Forearm' : 'Calf'),
    toe = joint(front ? 'Hand' : 'Foot')
  const a = hip.getWorldPosition(new T.Vector3()),
    b = knee.getWorldPosition(new T.Vector3()),
    c = toe.getWorldPosition(new T.Vector3())
  const l1 = Math.hypot(b.y - a.y, b.z - a.z),
    l2 = Math.hypot(c.y - b.y, c.z - b.z)
  const h0 = angle(a.y - b.y, b.z - a.z),
    k0 = angle(b.y - c.y, c.z - b.z)
  // In the sagittal plane the foreleg folds back, the hock folds forward.
  const sign = front ? 1 : -1
  function reach(dz, lift, down, tilt, sit) {
    const y = a.y - c.y + down - lift,
      z = c.z - a.z + dz
    const d = clamp(Math.hypot(y, z), Math.abs(l1 - l2) + 0.004, l1 + l2 - 0.00005)
    const shoulder = angle(y, z) + sign * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * d * l1), -1, 1))
    const elbow = angle(y - l1 * cos(shoulder), z + l1 * sin(shoulder))
    hip.rotation.x = shoulder - h0 - tilt
    knee.rotation.x = elbow - k0 - shoulder + h0
    toe.rotation.x = k0 - elbow + lift * (front ? 4 : -3)
    if (!front && sit) {
      hip.rotation.x = mix(hip.rotation.x, -1.36, sit)
      knee.rotation.x = mix(knee.rotation.x, 1.47, sit)
      toe.rotation.x = mix(toe.rotation.x, 0.32, sit)
    }
  }
  return { hip, knee, toe, reach, side, front }
}

export function mochiRig(parent, badge) {
  const root = group(parent),
    body = model('mochi'),
    size = 1.42
  tailSkin(body)
  const control = poseControls(body)
  const hip = control('Hip'),
    spine = control('Spine01'),
    neck = control('NeckTwist01'),
    skull = control('Head')
  const tail = control('Tail'),
    tip = control('TailTip')
  const legs = [leg(control, 1, true), leg(control, -1, true), leg(control, 1, false), leg(control, -1, false)]
  for (const limb of legs) limb.paw = socket(limb.toe, size, 0, 0, 0)
  const harness = socket(spine, size, -0.008, 0.158, 0.097)
  const head = socket(skull, size, 0.012, 0.008, 0.046)
  const mouth = group(head, 0.024, -0.047, 0.175)
  const tag = socket(neck, size, -0.002, -0.012, 0.122)
  const pouch = socket(spine, size, 0.117, 0.021, 0.061)
  const { amulet, sample } = badge(tag, pouch)
  body.scale.setScalar(size)
  root.add(body)
  let previous = -1,
    cycle = 0
  const f = { sniff: 0, sit: 0, fear: 0, pull: 0, wag: 0, guide: 0, listen: 0, bark: 0, moving: 0, swim: 0 }
  function update(t, speed = 0, action = 'idle', look = 0) {
    const dt = previous < 0 || t < previous ? 0.1 : Math.min(0.13, t - previous)
    previous = t
    const water = action.startsWith('swim') || action === 'tow',
      burst = action === 'dash' || action === 'swimDash'
    const run = clamp((speed - 1.7) / 3.1)
    const ease = (key, to, rate = 12) => (f[key] = mix(f[key], to, 1 - Math.exp(-rate * dt)))
    for (const key of ['sniff', 'sit', 'fear', 'pull', 'wag', 'guide', 'listen'])
      ease(key, +(action === key), key === 'sit' ? 7 : 10)
    ease('bark', +(action === 'bark' || action === 'swimBark'), 25)
    ease('moving', clamp(speed / 0.68), 14)
    ease('swim', +water)
    const { sniff, sit, fear, pull, wag, listen, bark, moving, swim } = f
    cycle += dt * (water ? 11 + speed * 1.05 : Math.min(23, 3 + 8.3 * Math.sqrt(speed)))
    const step = sin(cycle),
      bounce = cos(cycle * 2)
    const bob = moving * (-0.011 + 0.009 * bounce + run * (0.016 * bounce - 0.007))
    const breath = 0.003 * sin(t * 3.9) + 0.002 * cos(t * 2.2)
    const bow = sniff * 0.156 + fear * 0.11 + pull * 0.082
    const tilt = bow - 0.54 * sit - 0.082 * bark + swim * (-0.136 + 0.053 * step) + 0.044 * run * bounce
    const rise = breath + bob - 0.162 * sit - 0.018 * fear - 0.036 * swim - 0.009 * pull
    body.position.y = rise * size
    hip.rotation.set(tilt, 0.034 * moving * step, 0.025 * sin(cycle) * moving + 0.083 * swim * step)
    spine.rotation.y = -0.041 * moving * step + 0.039 * wag * sin(10 * t)
    neck.rotation.set(
      0.795 * sniff +
        0.16 * pull -
        0.11 * listen -
        0.18 * bark -
        0.091 * wag +
        0.102 * swim -
        0.015 * sin(5 * t),
      0.17 * sniff * sin(t * 7.35) + 0.1 * listen * sin(t * 4) + 0.36 * look,
      0.054 * step * moving
    )
    skull.rotation.set(
      -tilt * 0.64 +
        0.23 * sniff -
        0.26 * bark +
        0.053 * pull +
        0.045 * moving * bounce -
        0.077 * swim +
        0.021 * cos(t * 3.43),
      -0.13 + 0.66 * look + 0.14 * listen * sin(3.72 * t) + 0.123 * sin(2.05 * t) * (1 - moving),
      -0.2 * listen + 0.058 * sin(t * 2.3) + 0.117 * wag
    )
    const swing = (0.23 + 0.54 * wag + 0.22 * moving + 0.24 * bark) * (1 - 0.79 * fear)
    tail.rotation.set(
      0.14 + 0.41 * wag + 0.19 * moving - 0.29 * fear + 0.59 * swim + 0.088 * sin(6 * t),
      swing * sin(t * (wag > 0.3 ? 11 : 7)),
      0.19 * wag * cos(10 * t)
    )
    tip.rotation.y = 0.56 * swing * sin(t * 8 - 0.62)
    tip.rotation.x = 0.17 + 0.18 * cos(5 * t)
    amulet.rotation.set(
      -0.45 * neck.rotation.x + 0.168 * moving * step - 0.12,
      0.056 * sin(5 * t),
      0.091 * sin(4.6 * t) + 0.22 * moving * step
    )
    for (const limb of legs) {
      const { front, side, hip: legBase, knee, toe } = limb
      const phase = cycle + (side > 0 ? 0 : PI) + (front ? 0 : PI + run * 0.39)
      const sweep = cos(phase),
        through = Math.max(0, -sin(phase))
      const stride = (0.068 + 0.053 * run) * moving
      const forward = sweep * stride + (front ? 0.029 * sniff + 0.036 * sit : -0.031 * pull)
      const down = rise - (front ? 0.375 : -0.041) * sin(tilt)
      limb.reach(forward, (0.041 + 0.048 * run) * through * moving, down, tilt, sit)
      if (swim > 0.005) {
        legBase.rotation.x = mix(legBase.rotation.x, (front ? -0.71 : 0.47) + 0.86 * sweep, swim)
        knee.rotation.x = mix(knee.rotation.x, (front ? -0.55 : 0.82) * cos(phase - 0.87), swim)
        toe.rotation.x = mix(toe.rotation.x, 0.31 + 0.32 * sin(phase), swim)
      }
      legBase.rotation.z = side * (sit * (front ? 0.09 : 0.4) + swim * 0.13 + (burst ? 0.066 : 0))
    }
  }
  update(0)
  return { root, harness, mouth, head, skull, update, sample, amulet, neck, spine, limbs: legs }
}

export function biped(parent, id) {
  const root = group(parent),
    asset = model(id)
  const control = poseControls(asset, 'mixamorig')
  const main = control('Hips'),
    torso = control('Spine'),
    head = control('Head')
  const arms = [],
    legs = []
  const isYak = id === 'yak',
    isDao = id === 'dao'
  const height = isYak ? 2.87 : isDao ? 1.72 : 1.82
  const left = new T.Vector3(),
    right = new T.Vector3()
  const box = new T.Box3().setFromObject(asset, true)
  const scale = height / (box.max.y - box.min.y)
  for (const side of [-1, 1]) {
    const joint = (name) => control((side > 0 ? 'Left' : 'Right') + name)
    const arm = joint('Arm'),
      fore = joint('ForeArm'),
      palm = joint('Hand')
    const thigh = joint('UpLeg'),
      calf = joint('Leg'),
      foot = joint('Foot')
    const base = (a, b) => {
      a.getWorldPosition(left)
      b.getWorldPosition(right)
      return Math.atan2(right.x - left.x, left.y - right.y)
    }
    arms.push({ side, arm, fore, palm, shoulder: base(arm, fore), bend: base(fore, palm) })
    legs.push({ side, thigh, calf, foot })
  }
  // Bring the source A-pose to a neutral fall. Applying this to the rest
  // frames keeps choreography independent of different shoulder widths.
  for (const { arm, fore, shoulder, bend } of arms) {
    arm.parent.rotation.z = -shoulder
    fore.parent.rotation.z = shoulder - bend
  }
  asset.scale.setScalar(scale)
  root.add(asset)
  const hand = socket(arms[1].palm, scale, 0, -0.031, 0.013)
  const freeHand = socket(arms[0].palm, scale, 0, -0.028, 0.015)
  let last = -1,
    phase = 0
  function update(t, speed = 0, action = 'idle') {
    const dt = last < 0 || last > t ? 0 : Math.min(t - last, 0.12)
    if (last < 0 || last > t) phase = t * 3.71
    last = t
    const walk = clamp(speed / 0.92),
      fast = clamp((speed - 1.5) / 3.1)
    phase += dt * (3.48 + Math.min(speed, 5.2) * 2.09)
    const swing = sin(phase) * walk,
      step = cos(phase * 2) * walk
    const sit = +(action === 'sit'),
      lean = +(action === 'pet'),
      hurt = +(action === 'weak')
    const stumble = +(action === 'stumble')
    const wave = +(action === 'wave'),
      sway = sin(2.76 * t)
    main.position.y = -0.175 * sit - 0.033 * lean + 0.0021 * sway - 0.021 * walk + 0.019 * step
    main.rotation.set(0, 0.083 * swing, 0.033 * swing)
    torso.rotation.set(
      0.051 + 0.55 * lean + 0.45 * hurt + 0.275 * stumble + 0.071 * walk - 0.018 * sway,
      0.075 * sway - 0.18 * swing,
      0.041 * sin(t) + 0.083 * stumble * cos(t * 3)
    )
    torso.position.y = 0
    head.rotation.set(
      0.073 + 0.305 * lean - 0.1 * stumble + 0.053 * sin(t * 3.9),
      -0.05 + 0.14 * sway + 0.1 * swing,
      0.034 * cos(t * 2.19) - 0.097 * lean
    )
    for (const { arm, fore, side, palm } of arms) {
      const raise = +(side === 1 && wave)
      arm.rotation.set(
        swing * (0.52 + 0.22 * fast) * side -
          0.139 -
          0.19 * lean -
          stumble * (0.84 + 0.26 * sin(t * 4 + side)) -
          0.12 * sit -
          raise * 0.66,
        -side * (0.16 + 0.19 * lean),
        side * ((isYak ? 0.46 : 0.201) + 0.036 * sway + raise * 1.79)
      )
      fore.rotation.set(
        -0.205 - 0.25 * fast - 0.056 * sway - 0.37 * lean - 0.67 * sit - 0.38 * raise,
        -0.06 * side,
        side * (-0.023 + raise * (0.64 + 0.42 * sin(7.84 * t)))
      )
      palm.rotation.z = side * (-0.09 + raise * 0.19 * cos(7.84 * t))
    }
    for (const { side, thigh, calf, foot } of legs) {
      const bend = walk * Math.max(0, -side * cos(phase))
      const stride = side * swing * (0.47 + 0.24 * fast)
      thigh.rotation.set(
        -stride - 0.13 * walk - 0.31 * bend - 0.24 * lean - 1.53 * sit - 0.048 * stumble,
        0,
        side * (-0.032 + 0.066 * sit)
      )
      calf.rotation.x = 0.063 * stumble + 0.088 * walk + bend * (0.64 + 0.52 * fast) + 0.43 * lean + 1.24 * sit
      foot.rotation.x = 0.08 * walk + 0.21 * stride - 0.35 * bend - 0.19 * lean + 0.22 * sit
    }
  }
  return { root, torso, head, arms, legs, hand, freeHand, main, asset, update }
}
