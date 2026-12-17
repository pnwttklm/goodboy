// Three related ways of searching. All picks, shortlists and paths are seeded.
import { random, shuffle, clamp, PI, TAU, sin, cos, delta } from '../math.js'
export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const reach = 2.16
export const shades = [0xe3513b, 0x218e91, 0xe9a62c, 0x7f63ae, 0x477dc5, 0xd05a87, 0x47835b]
export const colors = ['red', 'teal', 'gold', 'purple', 'blue', 'rose', 'green']
export const hats = ['cap', 'beanie', 'sun hat', 'headphones']
export const details = ['white stripes', 'shoulder strap', 'white jacket trim', 'plain shirt']
export const nameOf = (a) => [colors[a.coat], hats[a.hat], details[a.mark]].join(' · ')
function look(r, id) {
  return {
    id,
    coat: r.int(7),
    hat: r.int(4),
    mark: r.int(4),
    hair: r.int(4),
    skin: r.int(5),
    glasses: r.chance(0.31),
    size: r(0.93, 1.047),
    phase: r(0, TAU),
  }
}
const point = (x, z, a = 0) => ({ x, z, a, speed: 0 })
const facing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
function step(p, q, speed, dt, stop) {
  const d = gap(p, q),
    u = Math.min(1, Math.max(0, d - stop) / Math.max(0.001, d), (speed * dt) / Math.max(d, 0.001))
  if (d > 0.05) p.a += delta(p.a, facing(p, q)) * Math.min(1, dt * 15)
  p.speed = (d * u) / Math.max(0.001, dt)
  p.x += u * (q.x - p.x)
  p.z += u * (q.z - p.z)
  return d < stop + 0.055
}
// As in Save My World, the last holder has near matches but a unique combination.
export function lineup(seed, trial = false) {
  const r = random(seed),
    target = look(r, 0),
    group = [target]
  target.glasses = true
  const seen = new Set([nameOf(target)])
  while (group.length < (trial ? 16 : 12)) {
    const p = look(r, group.length)
    if (group.length < 4) {
      p.coat = target.coat
      p.glasses = true
      if (group.length === 1) p.hat = target.hat
      if (group.length === 2) p.mark = target.mark
    }
    if (seen.has(nameOf(p)) || (group.length > 3 && target.coat === p.coat)) continue
    group.push(p)
    seen.add(nameOf(p))
  }
  const crowd = shuffle(group, r)
  const answer = crowd.indexOf(target),
    shortlist = []
  crowd.forEach((p, i) => {
    if (p.coat === target.coat) shortlist.push(i)
    Object.assign(
      p,
      point(((i % 4) - 1.5) * 2.47, (Math.floor(i / 4) - (trial ? 1.5 : 1)) * (trial ? 2.04 : 2.74))
    )
  })
  const ton = crowd.findIndex((p) => p.coat !== target.coat && p.hat !== target.hat)
  return {
    answer,
    shortlist,
    crowd,
    relay: shortlist.find((i) => i !== answer),
    ton: ton < 0 ? crowd.findIndex((p) => p.coat !== target.coat) : ton,
  }
}
function patrol(seed, pier, trial) {
  const columns = pier ? 6 : trial ? 5 : 4,
    rows = pier ? (trial ? 4 : 3) : trial ? 3 : 2
  const r = random(seed),
    crowd = [],
    N = columns * rows,
    order = shuffle(
      Array.from({ length: N }, (_, i) => i),
      r
    )
  const answer = order[0]
  const count = trial ? 5 : pier ? 4 : 3
  const shortlist = order.slice(0, count),
    bells = [answer, ...order.slice(count, count * 2 - 1)]
  for (let id = 0; id < N; id++) {
    const i = id % columns,
      j = Math.floor(id / columns)
    const x = (i - (columns - 1) * 0.5) * (pier ? 2.95 : trial ? 3.26 : 4.28),
      z = (j - (rows - 1) * 0.5) * (pier ? (trial ? 2.37 : 3.05) : trial ? 3.16 : 4.5)
    const p = Object.assign(look(r, id), point(x, z), {
      cx: x,
      cz: z,
      pace: r(0.39, 0.7),
      side: r.chance(0.5) ? 1 : -1,
      trail: [],
    })
    p.silver = shortlist.includes(id)
    p.double = bells.includes(id)
    crowd.push(p)
  }
  return { answer, shortlist, crowd }
}
export class Search {
  constructor(kind, seed, emit = () => {}, relaxed = false, trial = false) {
    this.trial = trial
    this.elapsed = 0
    this.kind = kind
    this.seed = seed
    this.emit = emit
    this.relaxed = relaxed
    const memory = kind === 'memory',
      pier = kind === 'pier'
    this.memory = memory
    this.pier = pier
    this.camera = !pier && !memory
    Object.assign(this, memory ? lineup(seed, trial) : patrol(seed, pier, trial))
    this.phase = memory ? 'watch' : 'search'
    this.t = 0
    this.age = 0
    this.clock = 0
    this.active = false
    this.selected = -1
    this.sniff = false
    this.listen = false
    this.replay = false
    this.misses = []
    this.timer = trial ? (memory ? 20 : pier ? 35 : 30) : memory ? 24 : pier ? 42 : 60
    this.player = point(0, memory ? 5.8 : 5.55, PI)
    this.home = { ...this.player }
    this.krit = point(1.2, 5.9, PI)
    this.destination = null
    this.dash = 0
    this.rest = 0
    this.waves = 0
    this.nextBeat = 0
    this.plan(0)
  }
  plan(dt) {
    if (this.memory) return
    for (const p of this.crowd) {
      const a = p.pace * this.t + p.phase,
        oldX = p.x,
        oldZ = p.z
      p.x = p.cx + cos(a) * (this.trial ? 0.96 : this.pier ? 1.13 : 1.47) * p.side
      p.z = p.cz + sin(a) * (this.trial ? 0.78 : this.pier ? 1.23 : 1.19)
      if (dt > 0) {
        p.a += delta(p.a, Math.atan2(p.x - oldX, p.z - oldZ)) * Math.min(1, dt * 9)
        p.speed = Math.hypot(p.x - oldX, p.z - oldZ) / dt
      }
      if (!p.trail.length || gap(p.trail.at(-1), p) > 0.135) {
        p.trail.push({ x: p.x, z: p.z })
        if (p.trail.length > 29) p.trail.shift()
      }
    }
  }
  go(phase) {
    this.phase = phase
    this.age = 0
  }
  get chosen() {
    return this.crowd[this.selected]
  }
  get near() {
    return !!this.chosen && gap(this.player, this.chosen) < reach
  }
  get barks() {
    return (this.pier ? 1 : 3) - this.misses.length
  }
  get scan() {
    if (!this.near || !this.sniff || !this.pier) return ''
    return this.selected === this.answer
      ? 'Fever scent'
      : this.shortlist.includes(this.selected)
        ? 'Old trace'
        : 'Clear'
  }
  allowed(i) {
    return (
      !!this.crowd[i] && !this.misses.includes(i) && (!this.sniff || !this.memory || this.shortlist.includes(i))
    )
  }
  lock(i) {
    if (this.phase !== 'search' || !this.allowed(i)) return
    this.active = true
    this.selected = i
    this.destination = null
    this.emit('lock')
  }
  navigate(dx, dy) {
    if (this.phase !== 'search') return
    const a = this.crowd.map((p, i) => ({ ...p, i })).filter((p) => this.allowed(p.i))
    if (!a.length) return
    if (this.selected < 0) {
      this.lock(a[0].i)
      return
    }
    if (!dy) {
      const i = a.findIndex((p) => p.i === this.selected)
      this.lock(a[(i + dx + a.length) % a.length].i)
      return
    }
    const rows = (this.camera ? 2 : 3) + Number(this.trial),
      n = this.crowd.length / rows
    for (let k = 1; k <= rows; k++) {
      const row = (Math.floor(this.selected / n) + k * dy + rows) % rows
      const b = a
        .filter((p) => Math.floor(p.i / n) === row)
        .sort((p, q) => Math.abs(p.x - this.chosen.x) - Math.abs(q.x - this.chosen.x))
      if (b.length) {
        this.lock(b[0].i)
        return
      }
    }
  }
  action(k) {
    if (this.phase !== 'search') return
    this.active = true
    if (k === 'sense') {
      this.sniff = this.memory || !this.sniff
      if (!this.allowed(this.selected)) this.selected = -1
      this.emit(this.sniff ? 'sniff' : 'lock')
      return
    }
    if (k === 'listen' && this.camera) {
      this.listen = !this.listen
      this.nextBeat = this.t
      this.emit('listen')
      return
    }
    if (k === 'paw' && this.memory && !this.replay) {
      this.replay = true
      this.go('watch')
      this.emit('rewind')
      return
    }
    if (k === 'dash' && this.pier && !this.rest) {
      this.rest = 2.1
      this.dash = 0.29
      this.emit('dash')
      return
    }
    if (k !== 'bark') return
    if (this.pier && !this.near) {
      this.emit('hint', 'Move closer to a passenger first')
      return
    }
    if (this.selected < 0) {
      this.emit('hint', 'Select a person first')
      return
    }
    if (this.pier) this.judge()
    else {
      this.go('chase')
      this.emit('dash')
    }
  }
  judge() {
    this.emit('bark')
    this.waves = 0.76
    if (this.answer === this.selected) {
      this.go('won')
      this.emit('save')
    } else {
      this.misses.push(this.selected)
      this.go(this.barks ? 'miss' : 'lost')
    }
  }
  tick(dt, dx = 0, dz = 0) {
    this.clock += dt
    this.age += dt
    this.dash = Math.max(0, this.dash - dt)
    this.rest = Math.max(0, this.rest - dt)
    this.waves = Math.max(0, this.waves - dt)
    if (this.phase === 'watch') {
      if (this.age > (this.trial ? 8.29 : 6.8)) {
        this.go('search')
        this.active = this.trial || this.replay
        this.emit('lock')
      }
      return
    }
    if (this.phase === 'chase') {
      if (step(this.player, this.chosen, 8.9, dt, 1.05)) this.judge()
      return
    }
    if (this.phase === 'miss') {
      if (this.age > 0.85) {
        this.selected = -1
        this.go('search')
      }
      return
    }
    if (this.phase !== 'search') return
    const m = Math.hypot(dx, dz)
    if (m > 0.09) this.active = true
    if (this.active || this.trial) this.elapsed += dt
    if (this.active && !this.relaxed) this.timer = Math.max(0, this.timer - dt)
    if (this.timer <= 0) {
      this.go('lost')
      this.emit('fail')
      return
    }
    const d = dt * (this.sniff && this.pier ? 0.62 : 1)
    this.t += d
    this.plan(d)
    if (this.listen && this.camera && this.t >= this.nextBeat) {
      const p = this.chosen || this.crowd[this.answer]
      this.emit(p.double ? 'double' : 'click', p)
      this.nextBeat = this.t + 2.05
    }
    const p = this.player
    if (!this.pier) {
      p.speed = 0
      return
    }
    const speed = this.dash ? 10 : 4.65
    if (m > 0.09) {
      this.destination = null
      step(p, { x: p.x + dx / m, z: p.z + dz / m }, speed, dt, 0.01)
      const next = this.crowd.map((q, i) => [gap(p, q), i]).sort((a, b) => a[0] - b[0])[0]
      this.selected = next[0] < reach + 0.43 ? next[1] : -1
    } else if (this.destination) {
      if (step(p, this.destination, speed, dt, 0.06)) this.destination = null
    } else if (this.chosen) step(p, this.chosen, speed, dt, 1.1)
    else p.speed = 0
    p.x = clamp(p.x, -9.55, 9.55)
    p.z = clamp(p.z, -5.46, 6.39)
  }
}
