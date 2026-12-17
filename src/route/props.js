import { model } from '../cast.js'
import {
  T,
  V,
  add,
  box,
  post,
  ball,
  beam,
  bake,
  node,
  PI,
  TAU,
  sin,
  cos,
  random,
  flat,
  glow,
  shadow,
  sign,
  canvasMap,
  paint,
} from '../stage.js'
import { vehicle } from '../vehicles.js'
import { pool } from './air.js'

export function incline(plan, x, z, length = 1) {
  return -Math.atan((plan.height(x, z + length * 0.5) - plan.height(x, z - length * 0.5)) / length)
}
export function plant(root, x, y, z, size = 1, seed = 74, palm = false) {
  const rng = random(seed)
  const trunk = 0x584337
  const crown = node(root, x, y, z)
  crown.scale.setScalar(size)
  post(crown, trunk, 0, 1.48, 0, 0.14, 3.15)
  if (palm) {
    for (let i = 0; i < 15; i++) {
      const stem = node(crown, 0, 3.12, 0)
      stem.rotation.y = 2.39 * i
      const top = rng(0, 0.83)
      for (let j = 0; j < 5; j++) {
        const d = 0.24 + j * 0.49
        const rot = j * 0.32 - top
        const o = box(
          stem,
          rng.pick([0x36693e, 0x315d38, 0x58873f]),
          0,
          top * d - 0.25 * d * d,
          d,
          0.57 - 0.085 * j,
          0.06,
          0.68
        )
        o.rotation.x = rot
        o.rotation.z = rng(-0.4, 0.4)
      }
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        r = rng(0.7, 1.82)
      const tip = new V(r * sin(a), rng(2.76, 4.32), r * cos(a))
      beam(crown, trunk, new V(0, rng(1.45, 2.59), 0), tip, 0.07)
      for (let j = 0; j < 5; j++) {
        const leaf = add(
          crown,
          new T.Mesh(sprig, paint(rng.pick([0x32573b, 0x3c663b, 0x6c953c, 0x255242, 0x7b9e4a]))),
          tip.x + rng(-0.51, 0.51),
          tip.y + rng(0, 0.97),
          tip.z + rng(-0.51, 0.51)
        )
        leaf.scale.set(rng(0.57, 1.1), rng(0.38, 0.67), rng(0.49, 0.98))
        leaf.rotation.y = rng(0, 6)
      }
    }
  }
  return crown
}
const sprig = new T.IcosahedronGeometry(1)
export function shopAwning(g, x, y, z, w, c = 0xb7382a) {
  const n = Math.ceil(w / 0.42)
  for (let j = 0; j < n; j++) {
    const col = j % 2 === 0 ? 0xf4dfb1 : c,
      dx = x + w * ((j + 0.5) / n - 0.5)
    box(g, col, dx, y, z + 0.57, w / n, 0.064, 1.57).rotation.x = 0.32
    box(g, col, dx, y - 0.37, z + 1.29, w / n, 0.27, 0.07)
  }
}
// Register each prop at its resting surface before attaching it to
// a table, harness or jaw. Source models have different local pivots.
export function gadget(parent, id, span) {
  const root = node(parent),
    asset = model(id)
  const bounds = new T.Box3().setFromObject(asset)
  const center = bounds.getCenter(new V()),
    size = bounds.getSize(new V())
  const scale = span / Math.max(size.x, size.y, size.z, 0.0001)
  asset.scale.multiplyScalar(scale)
  asset.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
  root.add(asset)
  return bake(root)
}
// A softbound evacuation atlas in a webbing sleeve. The transmitter on
// the back lets Krit use it by touch. Its pickup loop is the mouth socket.
export function rescueGuide(parent) {
  const g = node(parent)
  const paper = 0xefe0bd,
    green = 0x116658
  box(g, paper, 0, -0.068, 0, 0.24, 0.256, 0.048)
  for (let i = 0; i < 6; i++) box(g, 0xcab99a, 0.1206, -0.07, -0.018 + i * 0.007, 0.0016, 0.243, 0.001)
  for (const side of [-1, 1]) box(g, green, 0.003, -0.069, side * 0.027, 0.256, 0.274, 0.007)
  box(g, 0x173e36, -0.121, -0.069, 0, 0.023, 0.275, 0.061)
  const radio = gadget(g, 'transistor-radio', 0.162)
  radio.position.set(0.009, -0.123, -0.075)
  radio.rotation.y = PI
  for (const side of [-1, 1]) {
    box(g, 0xd09d52, side * 0.071, -0.098, -0.093, 0.012, 0.143, 0.019)
    box(g, 0xe57f25, side * 0.087, 0.079, 0, 0.014, 0.081, 0.014).rotation.z = side * 0.73
  }
  box(g, 0xe99034, 0, 0.108, 0, 0.131, 0.014, 0.015)
  const cover = canvasMap(416, 460, (ctx, w, h) => {
    ctx.fillStyle = '#f2e5be'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#125344'
    ctx.fillRect(11, 11, w - 22, 119)
    ctx.fillStyle = '#ffb944'
    ctx.fillRect(32, 44, 69, 22)
    ctx.fillRect(55, 20, 22, 70)
    ctx.font = '61px Head'
    ctx.fillStyle = '#fff7d8'
    ctx.fillText('GUIDEBOOK', 116, 73, 269)
    ctx.font = 'bold 27px "Noto Sans Thai"'
    ctx.fillText('คู่มืออพยพ  ·  กรุงเทพฯ', 34, 112, 354)
    ctx.save()
    ctx.beginPath()
    ctx.rect(13, 135, w - 26, h - 214)
    ctx.clip()
    ctx.strokeStyle = '#c1b390'
    ctx.lineWidth = 4
    for (let i = -4; i < 14; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 37, 112)
      ctx.lineTo(i * 37 + 130, h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, 150 + i * 31)
      ctx.lineTo(w, 33 + i * 31)
      ctx.stroke()
    }
    ctx.strokeStyle = '#468c93'
    ctx.lineWidth = 35
    ctx.beginPath()
    ctx.moveTo(117, 117)
    ctx.bezierCurveTo(177, 244, 24, 253, 155, 390)
    ctx.stroke()
    ctx.strokeStyle = '#b23b22'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 12
    ctx.beginPath()
    ctx.moveTo(355, 348)
    ctx.lineTo(219, 270)
    ctx.lineTo(212, 213)
    ctx.lineTo(51, 253)
    ctx.stroke()
    for (const [x, y] of [
      [355, 348],
      [51, 253],
    ]) {
      ctx.fillStyle = '#b23b22'
      ctx.beginPath()
      ctx.arc(x, y, 16, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fcf1cf'
      ctx.beginPath()
      ctx.arc(x, y, 7, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    ctx.fillStyle = '#b13d26'
    ctx.fillRect(11, 387, w - 22, 62)
    ctx.font = '46px Head'
    ctx.fillStyle = '#fff4db'
    ctx.fillText('SIRIRAJ   /   K9', 46, 434, 340)
  })
  const face = add(
    g,
    new T.Mesh(new T.PlaneGeometry(0.227, 0.255), new T.MeshStandardMaterial({ map: cover, roughness: 0.58 })),
    0.011,
    -0.069,
    0.0314
  )
  const back = face.clone()
  back.rotation.y = PI
  back.position.z = -0.0314
  g.add(back)
  return g
}
export function treats(parent) {
  const g = model('treat')
  g.scale.setScalar(0.48)
  parent.add(g)
  return g
}
export function beaconModel(parent) {
  const g = node(parent)
  for (const [y, c, r, h] of [
    [0.028, 0x351e2a, 0.097, 0.045],
    [0.118, 0xa82220, 0.079, 0.162],
    [0.23, flat(0xff5833), 0.076, 0.105],
    [0.295, 0x45252c, 0.079, 0.03],
  ])
    post(g, c, 0, y, 0, r, h)
  for (let i = 0; i < 3; i++) post(g, 0x49292a, 0, 0.072 + i * 0.035, 0, 0.081, 0.012)
  return bake(g)
}

export function props(scene, plan) {
  const fixed = node(scene),
    objects = [],
    rng = random(4821)
  for (const b of plan.blocks) {
    const { x, z, w, d, h, kind } = b
    if (kind === 'edge' || kind === 'void' || kind === 'crate') continue
    const y = plan.height(x, z),
      ground = node(fixed, x, y, z)
    ground.rotation.x = incline(plan, x, z, d)
    const p = ground
    if (kind === 'vehicle') {
      const v = vehicle(scene, b.model, b.color, b.damaged)
      v.position.set(x, y + 0.006, z)
      v.rotation.set(p.rotation.x, (b.turn * PI) / 2, 0, 'XYZ')
      const shade = shadow(scene, x, y + 0.043, z, w * 1.73, d * 1.53, 0.97)
      shade.rotation.x += p.rotation.x
      objects.push({ b, v })
      if (b.damaged && b.model !== 'scooter') {
        const lamp = glow(p, 0xff4824, 0, 0.74, d * 0.51, 2.18, 1.15, 0.68)
        if (plan.night) pool(p, 0xff4021, 0, 0.046, d * 0.6, w * 1.7, 3.16, 0.39)
        objects.at(-1).lamp = lamp
      }
      continue
    }
    if (kind === 'partition') {
      box(p, 0xc1bbab, 0, h / 2, 0, w, h, d)
      box(p, 0x71675b, 0, 0.13, 0, w + 0.08, 0.26, d + 0.08)
      box(p, 0x675144, 0, h - 0.27, 0, w + 0.26, 0.12, d + 0.25)
      box(p, flat(0xffd88b), 0, h - 0.38, 0, w + 0.18, 0.054, d + 0.15)
      for (let j = 0; j < Math.floor(w / 0.52); j++) {
        const a = -w / 2 + (j + 0.5) * 0.52
        for (const side of [-1, 1]) box(p, 0x927d66, a, h / 2, side * (d * 0.5 + 0.015), 0.046, h, 0.074)
      }
      continue
    }
    if (kind === 'garden') {
      box(p, 0xa1978a, 0, h * 0.45, 0, w, h * 0.91, d)
      box(p, 0xd9ceba, 0, h * 0.86, 0, w + 0.16, 0.16, d + 0.16)
      box(p, 0x40382b, 0, h, 0, w, 0.12, d)
      box(p, flat(0xffd471), 0, 0.09, 0, w + 0.03, 0.038, d + 0.03)
      if (plan.id === 'cloud') continue
      const count = Math.round(w * d * (plan.id === 'siam' ? 2 : 5))
      for (let j = 0; j < count; j++) {
        const l = add(
          p,
          new T.Mesh(sprig, paint(rng.pick([0x778d41, 0x577031, 0x43632f, 0x667c32, 0x335134]))),
          rng(-w * 0.49, w * 0.49),
          h + 0.12,
          rng(-d * 0.49, d * 0.49)
        )
        l.scale.set(0.23, rng(plan.id === 'siam' ? 0.12 : 0.18, plan.id === 'siam' ? 0.21 : 0.51), 0.31)
        l.rotation.set(rng(-0.68, 0.68), rng(0, TAU), rng(-0.65, 0.65))
      }
      if (plan.id !== 'siam' && (d > 2 || w > 5)) plant(p, 0, h, 0, rng(0.75, 1.2), rng.int(2000), d < 2.9)
      continue
    }
    if (kind === 'pillar') {
      post(p, 0xc6bfae, 0, h / 2, 0, w * 0.55, h)
      for (const f of [0.09, 1.96, h - 0.26]) post(p, 0x65574b, 0, f, 0, w * 0.61, 0.12)
      post(p, flat(0xffd48e), 0, 1.83, 0, w * 0.59, 0.15)
      continue
    }
    if (kind === 'barrier') {
      for (let i = 0; i < Math.floor(w / 2); i++) {
        const a = ((i + 0.5) * w) / Math.floor(w / 2) - w / 2
        box(p, 0xb8ab91, a, 0.38, 0, 1.89, 0.76, d)
        box(p, 0xb8ab91, a, 0.85, 0, 1.87, 0.32, d * 0.59)
        for (let k = -2; k <= 2; k++)
          box(p, k % 2 ? 0x9a3028 : 0xf1e7cb, a + k * 0.37, 0.72, 0, 0.34, 0.34, d + 0.024)
      }
      continue
    }
    if (kind === 'food') {
      p.rotation.y = x > 0 ? -PI / 2 : PI / 2
      box(p, 0x45605c, 0, 0.52, 0, 3.52, 1, 0.92)
      box(p, 0xb5bbb2, 0, 1.03, 0, 3.68, 0.12, 1.53)
      for (const i of [-1, 1]) for (const j of [-1, 1]) post(p, 0x404546, i * 1.68, 1.16, j * 0.49, 0.039, 2.32)
      shopAwning(p, 0, 2.32, -0.62, 3.79, rng.chance(0.5) ? 0xab2829 : 0x248179)
      for (let j = -2; j < 3; j++) {
        post(p, 0xe0c78d, j * 0.59, 1.21, 0.28, 0.238, 0.22)
        for (let k = -1; k <= 1; k++)
          ball(p, rng.pick([0x59913a, 0xb53a26, 0xf5a834]), j * 0.59 + k * 0.093, 1.39, 0.26, 0.099)
      }
      box(p, flat(0xfff4cb), 0, 2.09, 0, 2.7, 0.07, 0.07)
      sign(
        p,
        rng.pick(['ข้าวมันไก่', 'น้ำเต้าหู้', 'บะหมี่', 'ขนมปังปิ้ง']),
        '#a4261d',
        '#ffdd78',
        0,
        1.63,
        -0.31,
        2.3,
        0.57
      )
      continue
    }
    if (kind === 'boxes') {
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 2 + (i === 1 ? 1 : 0); j++) {
          const c = node(p, i * 0.56, 0.23 + j * 0.445, 0.12 * i)
          c.rotation.y = rng(-0.09, 0.14)
          box(c, 0xb08051, 0, 0, 0, 0.541, 0.437, 0.61)
          box(c, 0xe7c88e, 0, 0.016, 0, 0.079, 0.419, 0.618)
          box(c, 0xe7c88e, 0, 0.217, 0, 0.086, 0.01, 0.616)
          box(c, 0xf8ebce, -0.16, 0.037, 0.306, 0.113, 0.078, 0.01)
        }
    }
  }
  bake(fixed)
  return objects
}
