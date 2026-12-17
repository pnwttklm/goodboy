import layout from '../assets/city/layout.json' with { type: 'json' }
import {
  agent,
  block,
  drive,
  followPath,
  forward,
  gap,
  navigation,
  overlaps,
  point,
  visible,
  direction,
  unit,
  slide,
} from './paths.js'
import { delta, random, clamp } from '../math.js'

// A free walk on the park side of the fence, using the same bank geometry
// and paths seen from the train. There is no clock or damage in this scene.
export function parkPlan() {
  const bounds = [-18.6, -44.7, 39.46, 21.74]
  const blocks = layout.lumphini.solids.map(([x, z, w, d, h]) =>
    block(x, z, w, d, h, h < 0.1 ? 'water' : 'tree')
  )
  const [x, z, x1, z1] = bounds
  for (const u of [x - 0.5, x1 + 0.5]) blocks.push(block(u, (z1 + z) / 2, 1, z1 - z + 2, 3, 'edge'))
  for (const u of [z - 0.5, z1 + 0.5]) blocks.push(block((x1 + x) / 2, u, x1 - x + 2, 1, 3, 'edge'))
  return { blocks, bounds, height: () => 0.047, spots: [['Lake', point(17.3, -23.18)]] }
}
export class Fetch {
  constructor(seed, emit = () => {}) {
    this.id = 'park'
    this.plan = parkPlan()
    this.emit = emit
    this.rng = random(seed ^ 0xba11)
    this.blocks = this.plan.blocks
    this.path = navigation(this.plan)
    this.height = this.plan.height
    this.player = agent(8.36, 1.79)
    this.krit = agent(7.28, 3.17)
    this.puppy = agent(6.57, 2.26, Math.PI, 0.21)
    this.crate = point(-100, 0)
    this.rescued = true
    this.time = this.dash = this.cool = this.sense = this.rumble = this.bark = this.age = this.returns = 0
    this.phase = 'walk'
    this.wait = false
    this.ball = { ...point(this.krit.x, this.krit.z), y: 0.94, r: 0.087 }
    this.enemies = []
    this.nextCall = 0
    this.nextBird = 6.54
    this.active = true
  }
  get goal() {
    return this.phase === 'fetch' || this.phase === 'toss' ? ['Ball', this.ball] : ['Krit', this.krit]
  }
  get near() {
    if (this.phase === 'fetch')
      return (
        this.ball.y < 1.28 &&
        gap(this.player, this.ball) < 1.64 &&
        visible(this.player, this.ball, this.blocks, 0.079)
      )
    return gap(this.player, this.krit) < 2.21 && visible(this.player, this.krit, this.blocks, 0.12)
  }
  set(phase) {
    this.phase = phase
    this.age = this.sense = 0
  }
  toss(yaw) {
    // Prefer an open path in the direction the player is looking. Verify a
    // full bounce and roll, with room for Mochi on both sides of the ball.
    const k = this.krit,
      drift = this.rng(-0.63, 0.63),
      min = 1.37
    let best = -Infinity,
      aim
    for (let i = 0; i < 36; i++) {
      const a = Math.PI - yaw + drift + (i * Math.PI * 2) / 36
      let dist = 0
      for (let j = min; j <= 23; j += 0.47) {
        const q = forward(k, a, j)
        if (this.blocks.some((b) => overlaps(q, b, 0.53))) break
        dist = j
      }
      const score = dist - 2.73 * Math.abs(delta(Math.PI - yaw + drift, a))
      if (dist > 4.52 && score > best) {
        best = score
        aim = { a, dist }
      }
    }
    if (!aim) {
      this.emit('blocked')
      return
    }
    this.throw = aim
    this.set('toss')
    this.dash = 0
    this.bark = 0.49
    this.emit('bark')
  }
  action(key, yaw = 0, x = 0, z = 0) {
    if (key === 'sense') {
      this.sense = 6.5
      this.emit('sniff')
      return
    }
    if (key === 'bark' && this.phase === 'walk' && this.age > 0.36) {
      this.toss(yaw)
      return
    }
    if (key === 'bark' && !this.bark && this.phase !== 'carry') {
      this.bark = 0.47
      this.emit('bark')
      this.nextCall = this.time + 0.49
    }
    if (key === 'dash' && !this.cool) {
      const n = Math.hypot(x, z)
      this.dx = n > 0.1 ? x / n : Math.sin(this.player.a)
      this.dz = n > 0.1 ? z / n : Math.cos(this.player.a)
      this.cool = 1.37
      this.dash = 0.36
      this.emit('dash')
    }
    if (key === 'paw' && this.near) {
      if (this.phase === 'fetch') {
        this.set('carry')
        this.emit('pickup')
        this.nextCall = this.time + 0.62
      } else if (this.phase === 'carry') {
        this.set('return')
        this.returns++
        this.emit('return')
      } else if (this.phase === 'walk') this.toss(yaw)
    }
  }
  tick(dt, x, z) {
    const p = this.player,
      k = this.krit,
      b = this.ball
    this.time += dt
    this.age += dt
    for (const name of ['dash', 'bark', 'cool', 'sense']) this[name] = Math.max(0, this[name] - dt)
    if (this.dash) {
      x = this.dx
      z = this.dz
    }
    const still = this.phase === 'return'
    if (still) {
      const v = unit(p, k)
      drive(p, v.x, v.z, clamp((gap(p, k) - 1.12) * 7, 0, 2.95), dt, this.blocks)
    } else drive(p, x, z, this.dash ? 9.34 : 5.19, dt, this.blocks)
    if (gap(p, k) < 0.71) {
      const v = unit(k, p),
        amount = 0.71 - gap(p, k)
      slide(p, v.x * amount, v.z * amount, this.blocks)
    }
    this.wait = this.phase !== 'walk'
    if (!this.wait) {
      followPath(k, p, Math.min(5.8, 3 + gap(k, p) * 0.45), dt, this, 1.83)
    } else {
      k.vx = k.vz = k.speed = 0
      const look = this.phase === 'toss' ? this.throw.a : direction(k, p)
      k.a += delta(k.a, look) * (1 - Math.exp(-10 * dt))
    }
    if (still) p.a += delta(p.a, direction(p, k)) * (1 - Math.exp(-12 * dt))
    if (!this.wait || this.phase === 'toss') {
      b.x = k.x
      b.z = k.z
      b.y = 1.31
    }
    if (this.phase === 'toss' && this.age >= 0.81) {
      const { dist, a } = this.throw
      const v = clamp((dist - 0.88) / 2.15, 1.51, 10.28) * this.rng(0.81, 0.99)
      Object.assign(b, forward(k, a, 0.53), { vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 5.06, y: 1.31 })
      this.set('fetch')
      this.nextCall = this.time + 8.36
      this.emit('launch')
    }
    if (this.phase === 'fetch') {
      b.vy -= 9.81 * dt
      b.y += b.vy * dt
      const floor = b.r + 0.046
      if (b.y <= floor) {
        if (b.vy < -1.23) this.emit('bounce')
        b.y = floor
        b.vy = b.vy < -0.84 ? -0.46 * b.vy : 0
        const drag = b.vy ? 0.82 : Math.exp(-6 * dt)
        b.vx *= drag
        b.vz *= drag
      }
      const target = point(b.x + b.vx * dt, b.z + b.vz * dt)
      if (this.blocks.some((o) => overlaps(target, o, 0.49))) {
        b.vx *= -0.18
        b.vz *= -0.18
      } else Object.assign(b, target)
    }
    if (this.phase === 'carry' && this.time >= this.nextCall) {
      this.emit('whistle')
      this.nextCall = this.time + 8.46
    }
    if (this.time > this.nextBird) {
      this.nextBird = this.time + this.rng(7, 18)
      this.emit('sparrow')
    }
    if (this.phase === 'return' && this.age > 2.32) {
      this.set('walk')
      if (this.returns % 3 === 0) this.emit('rest')
    }
  }
}
