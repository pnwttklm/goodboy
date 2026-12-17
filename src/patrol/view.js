import { T, V, stage, mix, clamp, PI, sin, cos, ramp, add, canvasMap, node } from '../stage.js'
import { disposeScene } from '../surface.js'
import { lightSet } from '../light.js'
import { library, refit } from './studio.js'
import { scent } from './scent.js'
import { firstPerson } from './first-person.js'
import { DogDrive } from './drive.js'
import { at, updatePose } from './cases.js'
import { bystanders } from './bystanders.js'
import { city, lighting } from './places.js'
import { suspect, star, keepsake, carryOn } from './props.js'

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const towardDog = (p, d, a, f) => {
  const turn = Math.atan2(d.x - p.x, d.z - p.z) - a
  return a + Math.atan2(sin(turn), cos(turn)) * f
}
const partner = { x: 1.12, z: 5.84, radius: 0.62 }
const masksPlayer = (p, v) => {
  const c = v.v.cam.position,
    d = v.drive
  const x = c.x - d.x,
    z = c.z - d.z
  const t = ((p.x - d.x) * x + (p.z - d.z) * z) / (x * x + z * z + 0.0001)
  return t > 0.075 && t < 1.22 && Math.hypot(p.x - d.x - x * t, p.z - d.z - z * t) < 0.43 + t * 0.26
}
function contact(scene, count) {
  const map = canvasMap(64, 64, (g) => {
    const fill = g.createRadialGradient(32, 32, 1, 32, 32, 32)
    fill.addColorStop(0, '#0c0b12c0')
    fill.addColorStop(0.32, '#100e1690')
    fill.addColorStop(1, '#1b151900')
    g.fillStyle = fill
    g.fillRect(0, 0, 64, 64)
  })
  const marks = add(
    scene,
    new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        opacity: 0.79,
      }),
      count
    )
  )
  marks.frustumCulled = false
  marks.count = 0
  const m = new T.Object3D()
  m.rotation.x = -PI / 2
  return {
    reset() {
      marks.count = 0
    },
    at(p, w = 1.23, h = 0.93) {
      m.position.set(p.x, 0.039, p.z)
      m.scale.set(w, h, 1)
      m.updateMatrix()
      marks.setMatrixAt(marks.count++, m.matrix)
      marks.instanceMatrix.needsUpdate = true
    },
  }
}
function lens(view, eye, aim, height, width = 0) {
  const { cam } = view
  cam.position.fromArray(eye)
  cam.lookAt(...aim)
  const dist = Math.hypot(...eye.map((v, i) => v - aim[i]))
  cam.fov = (360 / PI) * Math.atan(Math.max(height, width / cam.aspect) / (2 * dist))
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
// Reach the same point in the world with opposite arms. Solve the elbow
// in local space so the hand follows the strap through the snatch.
function grabWithLeft(actor, world, amount) {
  const { arm, fore } = actor.arms[0]
  const wrist = actor.torso.worldToLocal(world.clone()).sub(arm.position)
  const span = clamp(wrist.length(), 0.106, 0.574)
  const a = 0.284,
    b = 0.291
  const x = (span * span + a * a - b * b) / (2 * span)
  wrist.normalize()
  const pole = new V(-0.46, -0.75, -0.52)
  pole.addScaledVector(wrist, -wrist.dot(pole)).normalize()
  const elbow = wrist
    .clone()
    .multiplyScalar(x)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)))
  const lower = wrist.multiplyScalar(span).sub(elbow)
  const down = new V(0, -1, 0)
  const shoulder = new T.Quaternion().setFromUnitVectors(down, elbow.normalize())
  const reach = new T.Quaternion().setFromUnitVectors(down, lower.normalize())
  arm.quaternion.slerp(shoulder, amount)
  fore.quaternion.slerp(reach.premultiply(shoulder.invert()), amount)
}
function pathHides(p, from, to) {
  const x = to.x - from.x,
    z = to.z - from.z
  const k = clamp(((p.x - from.x) * x + (p.z - from.z) * z) / (x * x + z * z + 0.001))
  return Math.hypot(from.x + k * x - p.x, from.z + k * z - p.z) < 0.94
}
export class WatchView {
  constructor(kind, reduced = false) {
    this.kind = kind
    this.reduced = reduced
    this.drive = new DogDrive(kind, reduced)
    this.aim = -1
    const v = (this.v = stage(lighting[kind]))
    const { mochi, krit, scene } = v
    mochi.sample.visible = false
    krit.wrap.visible = false
    krit.radio.visible = true
    this.optics = scene.userData.optics = { district: kind + 1, sun: v.sun.position, punch: 0.79 }
    this.textures = library()
    refit(krit, this.textures, 2)
    this.city = city(v, kind, this.textures)
    this.art = bystanders(scene, this.textures)
    this.contact = contact(scene, 180)
    this.scent = scent(scene, reduced)
    this.eyes = firstPerson(v)
    this.alarm = add(scene, new T.PointLight(0xff4226, 0, 14, 1.26), 2, 4, 4)
    if (kind !== 2) lightSet(kind ? 'siam' : 'airport', v)
    this.targets = []
    this.reset()
  }
  start(file) {
    this.drive.restart()
    this.aim = -1
    this.field = false
    this.reset()
    if (this.group) {
      this.group.removeFromParent()
      disposeScene(this.group)
    }
    const group = (this.group = node(this.v.scene))
    this.file = file
    this.bags = new Map()
    this.balloon = file.kind === 1 ? star(group) : null
    if (file.kind === 0) for (const id of file.short) this.bags.set(id, carryOn(group, file.bag.color))
    if (file.kind === 2) {
      this.line = file.crowd.map((p) => suspect(group, p, this.textures))
      this.item = keepsake(group, file.item)
      // A new lineup also brings fresh actor materials.
      this.v.scene.userData.indirect?.dispose()
      lightSet('yaowarat', this.v)
    }
    this.targets = []
  }
  dispose() {
    this.v.endLighting?.()
    disposeScene(this.v.scene)
  }
  reset() {
    this.zoom = 1
    this.cx = 0
    this.cz = 0
    this.follow = false
    this.hover = -1
  }
  zoomBy(d, id, x = 0.5, y = 0.5) {
    if (this.field) {
      if (d !== 1) this.drive.eyes = d > 1
      return
    }
    if (this.kind === 2) return
    const p = this.file.crowd[id]
    const q = p || this.v.groundAt(x, y)
    this.zoom = clamp(this.zoom * d, 1, 3.2)
    if (this.zoom <= 1.02) {
      this.reset()
      return
    }
    this.follow = !!p
    if (q) {
      this.cx = clamp(q.x, -9, 9)
      this.cz = clamp(q.z, -6, 6)
    }
  }
  drag(dx, dy) {
    if (this.field) return this.drive.turn(dx, dy, innerWidth, innerHeight)
    if (this.kind === 2) return
    this.follow = false
    const scale = (this.span || 18) / innerWidth
    this.cx = clamp(this.cx - dx * scale, -10, 10)
    this.cz = clamp(this.cz - dy * scale * 1.44, -7, 7)
  }
  hit(x, y, scent = false) {
    let score = Infinity,
      id = -1
    for (let q of this.targets) {
      if (q.hidden || q.behind || (scent && !this.file.short.includes(q.id))) continue
      if (
        q.number &&
        Math.abs(x * innerWidth - q.number.x) < q.number.e * 0.6 &&
        Math.abs(y * innerHeight - q.number.y) < q.number.d * 0.65
      )
        return q.id
      const dx = (x - q.x) * innerWidth
      const dy = (y - q.y) * innerHeight
      const r = Math.max(15, q.h * (this.field ? 0.197 : 0.31))
      const target = Math.hypot(dx / r, dy / Math.max(q.h * 0.64, 17))
      // A person under the cursor at arm's length should win over a
      // perfectly centred person across the room. Scent narrows the set.
      const dist = this.field ? Math.max(0, target - 0.47) + 0.3 * Math.log1p(q.depth) : target
      if (target < 1.09 && dist < score) {
        score = dist
        id = q.id
      }
    }
    return id
  }
  move(w, dx, dy, cycle = false) {
    const choices = this.targets.filter((q) => q.id !== w.first && (!w.scent || w.file.short.includes(q.id)))
    const focus = this.targets[w.selected]
    const visible = choices.filter(
      (q) => !q.behind && !q.hidden && q.x > 0.008 && q.x < 0.992 && q.y > 0.09 && q.y < 0.91
    )
    const list = visible.length ? visible : choices
    if (!list.length) return
    let chosen
    if (cycle || w.thief) {
      const order = [...(this.field && !w.thief ? list : choices)].sort((a, b) =>
        w.thief ? a.id - b.id : a.x - b.x
      )
      let i = order.indexOf(focus)
      const step = dx || dy || 1
      if (i < 0 && step < 0) i = 0
      chosen = order[(i + step + order.length) % order.length]
    } else {
      let best = Infinity
      for (const q of list) {
        if (q === focus) continue
        const a = (q.x - (focus?.x ?? 0.5)) * innerWidth,
          b = (q.y - (focus?.y ?? 0.5)) * innerHeight
        const along = a * dx + b * dy,
          cross = Math.abs(a * dy - b * dx)
        const cost = focus
          ? along > 2
            ? along + 2 * cross
            : innerWidth + along + 2 * cross
          : Math.hypot(a, b)
        if (cost < best) {
          best = cost
          chosen = q
        }
      }
    }
    if (chosen) {
      w.lock(chosen.id)
      if (this.field) {
        this.drive.face(chosen.p)
        return
      }
      if (this.zoom > 1) this.follow = true
      if (!w.thief && !(chosen.x > 0.04 && chosen.x < 0.96 && chosen.y > 0.2 && chosen.y < 0.82)) {
        this.cx = chosen.p.x
        this.cz = chosen.p.z
      }
    }
  }
  label(p, y) {
    const v = this.v,
      q = v.project(p, y ?? 0.89 * p.size),
      f = v.project(p, 0.02),
      h = v.project(p, 1.78 * p.size)
    const depth = Math.hypot(p.x - v.cam.position.x, p.z - v.cam.position.z)
    const hidden =
      this.field &&
      (depth < (this.drive.eyes && this.kind !== 2 ? 0.56 : 0.32) ||
        (!this.drive.eyes && masksPlayer(p, this)))
    return {
      ...q,
      id: p.id,
      p,
      hidden,
      depth,
      foot: f.y,
      top: h.y,
      h: Math.max(1, (f.y - h.y) * innerHeight),
    }
  }
  // Two shots of Mochi give the patrol a face even before selecting a case.
  hero(t, closing = false) {
    const v = this.v,
      { mochi, krit, cam, render } = v
    this.scent({ active: false }, false)
    this.eyes(this.drive, false)
    const tall = cam.aspect < 1
    const u = sin(t * 0.62)
    this.art.start()
    this.art.finish()
    this.contact.reset()
    this.alarm.intensity = 0
    if (this.group) this.group.visible = false
    const z = this.kind === 2 ? 1.72 : 1.62
    const tx = tall ? 0.02 : -0.68
    if (closing) {
      krit.place(t, 0.77, z - 0.22, -1.26, 'pet')
      mochi.place(t, -0.29, z, 1.26, 'wag', 0, 0, 0.03)
      const end = mochi.head.getWorldPosition(new V())
      end.y += 0.075
      krit.touch(end, 0.93)
      lens(v, [-0.68, 1.09, z + 2.73], [tall ? 0.13 : -0.38, 0.757, z - 0.09], 2.04, tall ? 2.68 : 3.1)
    } else {
      mochi.place(t, 0, z, -0.4, 'listen', 0, 0, -0.24 + 0.28 * sin(t * 0.84))
      krit.place(t, 1.23, z - 0.97, -0.59, 'idle')
      const push = 0.043 * cos(t * 0.58)
      lens(
        v,
        [0.64 + push, 0.68 + 0.029 * u, z + 1.71 + push],
        [tx, tall ? 0.27 : 0.52, z + 0.17],
        tall ? 2.2 : 1.63,
        tall ? 1.58 : 2.46
      )
    }
    v.scene.fog.density = 0.042
    this.optics.focus = closing ? 2.97 : 1.86
    this.optics.iris = 1.37
    this.city(t)
    render(!closing)
  }
  camera(w, t, dt) {
    const v = this.v,
      c = w.file,
      tall = v.cam.aspect < 1
    if (this.field) return this.drive.camera(v, t)
    if (w.phase === 'brief') {
      const h = this.reduced ? 1 : w.age
      if (this.kind === 2) lens(v, [1.27, 1.3, 5.68], [0, 1.5, -5.71], 5.9, 5.25)
      else lens(v, [1.1, 10.6, 13.3 - h * 0.52], [0, 1.04, -2.6], 11.6, 13.95)
    } else if (w.phase === 'proof') {
      let aim = at(c.crowd[c.answer], t)
      if (!this.kind) {
        const k = clamp((t - c.event) * 0.31)
        aim = { x: mix(c.focus.x, aim.x, 0.38 + k * 0.36), z: mix(c.focus.z, aim.z, 0.38 + k * 0.36) }
      } else {
        const kid = at(c.child, t)
        aim = { x: mix(kid.x, aim.x, 0.32), z: mix(kid.z, aim.z, 0.32) }
        const ease = ramp(c.stop - 0.3, c.stop + 0.5, t)
        aim.x = mix(aim.x, kid.x + 0.58 * c.dir, ease)
        aim.z = mix(aim.z, kid.z, ease)
      }
      const [x, z] = [aim.x, aim.z]
      lens(
        v,
        [x + (this.kind ? -c.dir * 0.46 : 0.82), 5.46, z + 5.96],
        [x, 1.03, z],
        this.kind ? 5.6 : 4.86,
        5.32
      )
    } else {
      // Review the full scene even if the player was tracking a decoy.
      // Leave their zoom and position intact for the return to live play.
      const zoom = w.review ? 1 : this.zoom
      if (this.follow && w.selected >= 0 && zoom > 1) {
        const p = c.crowd[w.selected],
          k = 1 - Math.exp(-dt * 9)
        this.cx = mix(this.cx, p.x, k)
        this.cz = mix(this.cz, p.z, k)
      }
      const x = w.review ? 0 : this.cx,
        z = (w.review ? 0 : this.cz) - (tall ? 0.12 : 0.57)
      const height = (this.kind === 1 ? 17.3 : 16.35) / zoom,
        width = (tall ? 16.93 : 19.4) / zoom
      lens(v, [x, 17.5, z + 17.8], [x, 0.62, z], height, width)
      this.span = Math.max(width, height * v.cam.aspect)
    }
  }
  people(w, t, chase) {
    const { art, contact, kind } = this
    const file = w.file,
      proof = w.phase === 'proof'
    art.start()
    contact.reset()
    const focus = file.crowd[file.answer]
    const kid = file.child && at(file.child, t)
    const selected = file.crowd[w.pick]
    const between = (p) =>
      pathHides(p, this.v.cam.position, this.v.mochi.root.position) ||
      pathHides(p, this.v.cam.position, selected)
    for (const p of file.crowd) {
      const featured = file.short.includes(p.id)
      let hide =
        this.field &&
        (near(p, this.v.cam.position) < (this.drive.eyes ? 0.56 : 0.32) ||
          (!this.drive.eyes && masksPlayer(p, this)))
      if (
        proof &&
        p !== focus &&
        p.id !== file.helper &&
        [focus, kid, file.crowd[file.helper]].some(
          (q) => q && p.z > q.z && p.z < q.z + 3.4 && Math.abs(p.x - q.x) < 0.95
        )
      )
        hide = true
      if (chase && p.id !== w.pick) {
        hide = pathHides(p, this.drive, selected) || near(p, selected) < 1.42 || between(p)
      }
      if (p.drop && t >= file.event - 0.44 && t < file.event + 0.22) p.a = Math.atan2(-p.side * 4.6, 0.9)
      const hold = p.bag && (!p.drop || t < file.event)
      const bag = this.bags.get(p.id)
      if (bag) {
        bag.visible = !hide
        if (p.drop && t >= file.event - 0.34) {
          bag.position.set(file.spot.x, 0, file.spot.z)
          bag.rotation.y = Math.atan2(-p.side * 4.6, 0.9)
        } else {
          bag.position.set(
            p.x + 0.49 * p.size * p.side * cos(p.a),
            0,
            p.z - 0.49 * p.size * p.side * sin(p.a)
          )
          bag.rotation.y = p.a
        }
        bag.scale.setScalar(p.size)
        if (bag.visible) contact.at(bag.position, 0.92, 0.62)
      }
      if (hide) continue
      let sleeve
      if (p.role === 'lead') {
        const u = ramp(file.event - 0.27, file.event + 0.06, t) * ramp(file.stop + 0.21, file.stop - 0.06, t)
        if (t > file.event - 0.12 && t < file.stop + 0.13) p.a = Math.atan2(file.dir * 5.14, 0.76)
        sleeve = { side: -file.dir, amount: u, to: [-0.412 * file.dir, 0.763, -0.298] }
      }
      if (p.role === 'helper') {
        const u = ramp(file.stop - 0.6, file.stop, t) * ramp(file.stop + 1.69, file.stop + 0.7, t)
        if (t > file.stop - 0.2 && t < file.stop + 1.72) p.a = -file.dir * 1.73
        sleeve = { side: -file.dir, amount: u, to: [-0.41 * file.dir, 1.53, 0.59] }
      }
      const dim =
        (w.scent && !w.review && w.phase === 'live' && !featured) ||
        (proof && p.id !== file.answer && p.id !== file.helper)
      const chosen = chase && p.id === w.pick
      const reaction = chosen ? ramp(0.81, 1.52, w.age) : 0
      if (chosen) {
        p.a = towardDog(p, this.drive, p.a, reaction)
        p.speed *= 1 - ramp(0.56, 1.14, w.age)
      }
      art.person(p, p.poseTime, {
        trace: this.field && p.id === w.selected,
        recoil: reaction,
        flinch: chosen ? ramp(1.29, 1.62, w.age) * ramp(2.29, 1.71, w.age) : 0,
        bag: hold,
        externalBag: !!bag,
        extra: p.breakaway,
        close: this.v.cam.position.y < 7 && near(p, this.v.cam.position) < 8,
        dim,
        sleeve,
        speak: p.role === 'helper' ? sleeve.amount : 0,
      })
      contact.at(p)
    }
    if (kind === 1) {
      const child = updatePose(file.child, t)
      if (t > file.event - 0.12 && t < file.stop + 0.13) child.a = Math.atan2(file.dir * 5.14, 0.76)
      const amount =
        ramp(file.event - 0.22, file.event + 0.06, t) * ramp(file.stop + 0.21, file.stop - 0.06, t)
      art.person(child, t, {
        close: true,
        sleeve: { side: file.dir, amount, to: [0.38 * file.dir, 1.211, 0.45] },
      })
      contact.at(child, 0.76, 0.58)
      this.balloon(child, t, file.dir)
    }
    art.finish()
  }
  chase(w) {
    const v = this.v,
      q = w.file.crowd[w.pick],
      age = w.age
    const start = this.drive
    const u = ramp(0.24, 1.79, age)
    const dx = q.x - start.x,
      dz = q.z - start.z
    const a = Math.atan2(dx, dz),
      len = Math.max(0, Math.hypot(dx, dz) - 1.18)
    const x = start.x + u * len * sin(a),
      z = start.z + u * len * cos(a)
    const speed = age > 0.24 && u < 0.998 ? clamp(len * 0.94, 1.8, 6.6) : 0
    v.mochi.place(w.time, x, z, a, speed ? 'dash' : w.success || age < 1.75 ? 'bark' : 'listen', speed)
    if (age < 0.46 || this.reduced) return
    if (age < 1.51) {
      const qx = x + 0.67 * sin(a),
        qz = z + 0.67 * cos(a)
      lens(
        v,
        [x - 2.69 * sin(a) + 1.11 * cos(a), 1.15, Math.min(7.56, z - 2.69 * cos(a) - 1.11 * sin(a))],
        [qx, 0.68, qz],
        2.25,
        2.06
      )
    } else {
      const tx = q.x - 0.51 * sin(a),
        tz = q.z - 0.51 * cos(a)
      const settle = ramp(1.5, 2.83, age)
      const side = 2.57 - 0.18 * settle,
        back = 1.94 + 0.13 * settle
      lens(
        v,
        [tx + side * cos(a) - back * sin(a), 1.03 + 0.06 * settle, tz - side * sin(a) - back * cos(a)],
        [tx, 0.79, tz],
        2.67 - 0.16 * settle,
        2.33 - 0.06 * settle
      )
    }
  }
  theft(w, t) {
    const v = this.v,
      c = w.file
    const a = this.line[c.answer],
      grab = ramp(0.83, 1.36, t),
      run = ramp(1.46, 2.25, t)
    for (let i = 0; i < this.line.length; i++) if (i !== c.answer) this.line[i].hide()
    v.krit.place(t, -0.55 + 0.15 * run, -0.97 + 0.29 * run, 0.19 + 0.31 * run, t < 1.46 ? 'idle' : 'reach')
    v.krit.head.rotation.y += 0.38 * grab - 0.42 * run
    v.krit.head.rotation.x += 0.22 * (grab - run)
    v.krit.touch(new V(-0.13, 0.969, -0.666), ramp(0.12, 0.84, t) * ramp(1.79, 1.38, t))
    v.mochi.place(t, -1.36, -0.46, 0.84, t < 1.14 ? 'sniff' : 'listen')
    const z = -2.74 + 1.91 * ramp(0, 1.21, t) + Math.max(0, t - 1.4) * 1.94
    const x = 0.533 - 0.18 * grab + 0.16 * run + 0.083 * sin(t * 2)
    for (const { thigh } of a.legs) thigh.rotation.z = 0
    a.torso.position.x = 0
    a.place(t, x, z, -0.23 - 0.41 * grab + 0.63 * run, 'idle', t < 1.14 ? 1.33 : t < 1.52 ? 0.2 : 2.24)
    const hand = a.arms[0]
    const pos = v.krit.hand.getWorldPosition(new V())
    hand.arm.rotation.x -= 0.25 * run
    hand.fore.rotation.x = -0.67 - 0.19 * run
    a.head.rotation.x += 0.32 * (grab - run)
    a.head.rotation.y -= 0.31 * grab * (1 - run)
    const grip = ramp(0.58, 1.102, t) * ramp(1.87, 1.4, t)
    grabWithLeft(a, pos.clone().add(new V(0.033, 0.037, 0.009)), grip)
    const prop = this.item
    prop.visible = true
    const snatched = hand.palm.localToWorld(new V(0, -0.052, 0.021))
    const twist = -0.09 - 0.16 * sin(t * 6.12)
    prop.rotation.set(-0.031 + 0.08 * sin(t * 4.6), 0.16 * sin(t * 5), twist)
    prop.position.lerpVectors(pos, snatched, ramp(1.13, 1.35, t))
    prop.position.sub(
      new V(
        0,
        c.item === 'phone' ? 0.049 : c.item === 'satchel' ? 0.238 : 0.147,
        c.item === 'phone' ? -0.03 : -0.006
      ).applyQuaternion(prop.quaternion)
    )
    if (t < 1.53) {
      lens(v, [-0.48, 1.25, 1.88], [-0.149, 1.07, -0.63], 2.31, 1.89)
    } else {
      const f = ramp(2.08, 3.64, t) * ramp(5, 4.28, t)
      lens(
        v,
        [x + 0.57 - 0.44 * run, 1.04 + f * 0.37, z + 3.07],
        [x, 1.02 + 0.29 * f, z + 0.08],
        2.71 - 1.06 * f,
        1.61 - 0.56 * f
      )
    }
  }
  lineup(w, t, dt) {
    const v = this.v,
      c = w.file
    const n = c.crowd.length
    const gap = v.cam.aspect < 0.95 ? 0.804 : 1.066
    v.krit.hide()
    v.mochi.hide()
    this.item.visible = false
    for (let i = 0; i < n; i++) {
      const p = c.crowd[i]
      p.x = gap * (i - (n - 1) * 0.5)
      p.z = 0
      const a = this.line[i]
      if (i === c.answer && w.escape) {
        const haste = w.escape
        const u = ramp(0, 0.45, haste)
        const angle = Math.atan2(2.71 - p.x, -5.3)
        // Take the first step behind the line and then cut to the taxi.
        const step = ramp(0.16, 2.35, haste)
        p.z = -5.3 * step - 0.35 * ramp(0.12, 0.49, haste)
        p.x += (2.71 - p.x) * step
        for (const { thigh } of a.legs) thigh.rotation.z = 0
        a.torso.position.x = 0
        a.place(t + haste, p.x, p.z, angle * u, 'idle', u * 3.57 * ramp(2.47, 2.1, haste))
        continue
      }
      const stopped = w.phase === 'sent' && !w.expired
      const instant = t + (w.phase === 'sent' ? w.age : 0)
      const close = stopped && w.pick === i
      const turn = close ? ramp(0.67, 1.35, w.age) : 0
      const recoil = close ? ramp(1.23, 1.69, w.age) : 0
      const flinch = recoil * ramp(2.25, 1.75, w.age)
      const angle = towardDog(p, this.drive, 0, turn)
      a.place(instant + i * 0.91, p.x, p.z, angle, 'idle')
      const idle = instant * (1.12 + 0.032 * i) + i * 3.79
      const weight = sin(idle) * 0.76 + 0.23 * sin(2.91 * idle + i)
      a.head.rotation.y = (0.158 + 0.32 * w.closing) * sin(idle - 0.14) + 0.086 * cos(i * 3.12 + t)
      a.head.rotation.z = 0.052 * cos(idle * 0.78)
      a.head.rotation.x += turn * 0.48
      a.head.rotation.y *= 1 - turn
      a.torso.rotation.x -= 0.113 * flinch + 0.054 * recoil
      a.torso.rotation.z = 0.039 * weight
      a.torso.position.x = 0.032 * weight
      a.torso.rotation.y = 0.099 * sin(idle - 0.49)
      for (const [j, { arm, fore }] of a.arms.entries()) {
        arm.rotation.x += 0.15 * sin(idle + 0.71 + j * PI)
        fore.rotation.x -= 0.096 + 0.135 * (1 + cos(idle * 0.87 + j * PI))
        arm.rotation.z += (j ? 1 : -1) * recoil * (0.32 + 0.13 * flinch)
        arm.rotation.x -= recoil * (0.29 + 0.14 * j)
        fore.rotation.x -= recoil * (0.66 + 0.18 * j) + 0.16 * flinch
      }
      for (const [j, { thigh }] of a.legs.entries()) {
        thigh.rotation.z = (j ? 1 : -1) * (0.045 + 0.025 * sin(i * 5.9))
        thigh.rotation.x += (j ? 1 : -1) * 0.09 * cos(i * 2.47)
      }
      // The item comes back into view only after the decision. It uses
      // the same joint and prop as the original snatch and the replay.
      if (close && w.success && w.age > 1.61) {
        this.item.visible = true
        this.item.rotation.set(-0.06, angle - 0.44, 0.15 * sin(w.age * 9.4))
        this.item.position.copy(a.arms[0].palm.localToWorld(new V(0, -0.052, 0.021)))
        this.item.position.sub(
          new V(
            0,
            c.item === 'phone' ? 0.049 : c.item === 'satchel' ? 0.238 : 0.147,
            c.item === 'phone' ? -0.03 : -0.006
          ).applyQuaternion(this.item.quaternion)
        )
      }
    }
    const width = gap * n + 0.14
    if (this.field) {
      this.placeDog(w, dt)
      this.drive.camera(v, t)
      for (const p of c.crowd)
        if (near(p, v.cam.position) < 0.32 || (!this.drive.eyes && masksPlayer(p, this)))
          this.line[p.id].hide()
    } else if (w.expired && w.age > 0.67 && !this.reduced) {
      const q = c.crowd[c.answer]
      lens(v, [q.x - 2.76, 1.13, q.z + 2.81], [q.x + 0.164, 0.83, q.z - 0.24], 2.87, 2.68)
      for (const p of c.crowd)
        if (p.id !== c.answer && pathHides(p, v.cam.position, q)) this.line[p.id].hide()
    } else lens(v, [0.015, 1.25, 6.69], [0, 0.86, 0], 3.39, width)
    this.targets = c.crowd.map((p) => this.label({ ...p, size: 0.95 }, 0.84))
  }
  placeDog(w, dt) {
    const d = this.drive,
      c = w.file,
      dog = this.v.mochi
    if (this.field) {
      const solids = c.crowd.slice()
      if (!w.thief) solids.push(partner)
      if (c.child) solids.push(at(c.child, w.t))
      if (c.bag)
        for (const id of c.short) {
          const p = c.crowd[id]
          solids.push(
            p.drop && w.t >= c.event - 0.34
              ? c.spot
              : {
                  x: p.x + 0.49 * p.side * cos(p.a),
                  z: p.z - 0.49 * p.side * sin(p.a),
                  radius: 0.46,
                }
          )
        }
      d.advance(dt, c.crowd[w.selected], solids)
    }
    const speed = this.field ? d.speed : 0
    dog.place(
      w.time,
      d.x,
      d.z,
      d.a,
      speed > 4 ? 'dash' : w.scent ? 'sniff' : speed > 0.15 ? 'idle' : 'listen',
      speed
    )
    if (this.field && d.eyes) dog.root.rotation.y = PI - d.yaw
  }
  render(w, dt = 0) {
    const v = this.v,
      c = w.file,
      t = w.footage
    const chase = w.phase === 'sent' && !w.expired,
      proof = w.phase === 'proof'
    const witness = w.phase === 'witness' || w.review || proof
    this.field = this.drive.close && w.active
    this.group.visible = true
    const pressure = w.closing
    const flash = this.reduced ? 0.52 : 0.54 + 0.46 * sin(w.time * 7.2)
    this.alarm.intensity = (w.phase === 'sent' ? 45 : 21) * ramp(0, 0.14, pressure) * (0.22 + 0.78 * flash)
    this.alarm.position.set(
      this.kind === 2 ? 3.14 : 5.3 * sin(w.time * 0.87),
      this.kind === 2 ? 2.7 : 3.4,
      this.kind === 2 ? 0.97 : -3.43
    )
    v.scene.fog.density = lighting[this.kind].density
    if (w.thief) {
      if (witness || w.phase === 'brief') {
        this.theft(w, w.phase === 'brief' ? 0 : t)
        if (w.phase === 'brief') this.camera(w, t, dt)
      } else this.lineup(w, t, dt)
      if (chase) {
        this.chase(w)
        if (!this.reduced && w.age > 0.46) {
          const lens = v.cam.position,
            dog = v.mochi.root.position
          for (const p of c.crowd) {
            if (p.id === w.pick) continue
            if (
              pathHides(p, lens, c.crowd[w.pick]) ||
              pathHides(p, lens, dog) ||
              pathHides(p, this.drive, c.crowd[w.pick])
            )
              this.line[p.id].hide()
          }
        }
      }
    } else {
      for (const p of c.crowd) {
        // Let the surrounding passengers walk through the cut. The
        // subject stays at the precise location where the player barked.
        p.poseTime =
          t +
          (w.phase === 'sent' && p.id !== (w.expired ? c.answer : w.pick)
            ? Math.max(0, w.age - 0.14) * (w.expired ? 1.19 : 0.74)
            : 0)
        updatePose(p, p.poseTime)
        p.breakaway = 0
        if (w.escape && p.id === c.answer) {
          const q = Math.hypot(p.x, 9 + p.z)
          const d = Math.min(q, 3.45 * Math.max(0, w.escape - 0.1))
          const u = ramp(0, 0.23, w.escape)
          const turn = Math.atan2(-p.x, -9 - p.z) - p.a
          p.a += u * Math.atan2(sin(turn), cos(turn))
          p.speed = mix(p.speed, 3.45, u)
          p.x -= (d * p.x) / q
          p.z -= (d * (9 + p.z)) / q
          p.breakaway = d
        }
      }
      v.krit.place(w.time, 1.12, 5.84, -2.86, w.phase === 'sent' ? 'reach' : 'idle')
      if (!chase) this.placeDog(w, dt)
      this.camera(w, t, dt)
      if (
        this.field &&
        (near(partner, v.cam.position) < (this.drive.eyes ? 0.38 : 1.95) ||
          (!this.drive.eyes && masksPlayer(partner, this)))
      )
        v.krit.hide()
      if (chase) {
        this.chase(w)
        if (!this.reduced && w.age > 0.46) v.krit.hide()
      }
      if (w.expired && w.age > 0.68 && !this.reduced) {
        const q = c.crowd[c.answer],
          scale = ramp(0.6, 1.33, w.age)
        lens(v, [q.x + 1.82, 5.67, q.z + 4.92], [q.x, 0.92, q.z - 0.19], 6.74 - 2.1 * scale, 5.82)
      }
      this.people(w, t, chase && !this.reduced && w.age > 0.46)
      this.targets = c.crowd.map((p) => this.label(p))
    }
    if (this.field) {
      this.aim = this.hit(0.5, 0.5, w.scent)
      if (this.aim === w.first) this.aim = -1
    } else this.aim = -1
    const close = w.thief && witness
    this.optics.focus = close ? 2.58 : chase ? 3.02 : 0
    this.optics.iris = close ? 0.9 : chase ? 0.55 : 0
    this.scent(w, this.field)
    this.eyes(this.drive, this.field, w)
    this.city(t, w)
    v.render(!w.thief && !chase && !this.drive.roamed && !this.field)
  }
}
