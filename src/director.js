import { angleTo } from './lanes.js'
import { nameOf } from './search/rules.js'
import { bed } from './last-mile.js'
import { gap, point, unit } from './route/paths.js'
import { canAnswer, grabRange } from './flood.js'

// The presenter drives the same player and buttons as the audience. There
// are no recorded transforms. It waits for the game to acknowledge an action
// before moving on, even with a cold asset cache or uneven frame times.
const still = { x: 0, z: 0, turn: 0, guide: false }
const raid = point(-0.87, 11.94)
const flareCues = [point(0.2, 24), point(1.1, -4)]
export const chapterOf = (id) => (id === 'memory' ? 'yaowarat' : id === 'arrival' ? 'ward' : id)

function stick(yaw, x, z, look) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return { ...still, x: x * c + z * s, z: z * c - x * s, look }
}

export class Presenter {
  constructor(single = null) {
    this.single = single
    this.fullFilms = false
    this.planTime = 0
    this.last = performance.now()
  }
  // Time from the button press includes loading, shader compilation and
  // missed frames. Resume resets only the last sample, keeping menu time out.
  elapsed(dt, manual, now = performance.now()) {
    const seconds = manual ? dt : Math.max(0, (now - this.last) / 1000)
    this.last = now
    return seconds
  }
  // Recover stalls on travel. Give the opening clues, the last walk,
  // films, dark calls and individual demos their natural timing.
  pace(dt, mode, id, time) {
    if (this.single) return dt
    if (mode !== 'play' || id === 'airport' || id === 'ward') {
      this.planTime += dt
      return dt
    }
    const long = id === 'motorway' || id === 'cloud'
    const base = long ? 1.32 : id === 'field' ? 1.1 : 1.16
    const behind = Math.max(0, time - this.planTime - 2)
    const extra = Math.min(long ? 0.38 : id === 'field' ? 0.09 : 0.24, behind * 0.027)
    const step = Math.min(0.105, dt * (base + extra))
    this.planTime += step / base
    return step
  }
  reset(level) {
    this.level = level
    this.lastSeen = null
    this.stock = level.s?.story?.beacons ?? 0
    this.rejoin(this.planTime)
  }
  rejoin(elapsed) {
    // Re-plan from the live position, keeping witnessed clues and spent
    // supplies. Time spent playing by hand is never a delay to make up.
    this.planTime = elapsed
    this.phase = ''
    this.darkTime = 0
    const s = this.level.s
    this.flares = Math.max(0, this.stock - (s?.story?.beacons ?? 0))
    this.sprintAt = s?.beacon ? Math.max(0, 1.8 - s.beacon.age) : 0
    this.time = 0
    this.marks = new Set()
    this.cue = ''
    this.until = 0
    this.route = null
    this.arrived = 0
    this.evade = null
  }
  answer(g, dt) {
    this.darkTime += dt
    if (this.darkTime > 1.85) {
      this.darkTime = 0
      g.answer()
    }
  }
  once(key, after = 0) {
    if (this.age < after || this.marks.has(key)) return false
    this.marks.add(key)
    return true
  }
  note(label, duration = 1.45) {
    this.cue = label
    this.until = this.time + duration
  }
  press(key, label, m = still) {
    if (label) this.note(label)
    this.level.action(key, m)
    return m
  }
  // Compensate for coasting at corners. Ask the local navigator for a
  // new path if contact with another actor pushes us off the approach.
  walk(target, pace = 1, face = null) {
    const { s, cam } = this.level
    const p = s.player
    if (!this.route || this.to !== target || this.refresh < this.time) {
      this.route = s.path(p, target, 0.42).slice(1)
      this.to = target
      this.refresh = this.time + 0.12
    }
    const next = this.route.find((q) => gap(p, q) > 0.32) || target
    const v = unit({ x: p.x + p.vx * 0.049, z: p.z + p.vz * 0.049 }, next)
    const speed = Math.min(pace, gap(p, next) * 1.65)
    const look = face || next
    return stick(cam.yaw, v.x * speed, v.z * speed, gap(p, look) > 0.75 ? angleTo(p, look) : undefined)
  }
  step(g, dt) {
    this.time += dt
    if (this.time >= this.until) this.cue = ''
    const l = this.level,
      s = l.s
    const run = l.rescue?.state
    const phase = run ? 'pull' : s?.phase
    if (phase !== this.phase) {
      this.phase = phase
      this.age = 0
      this.marks.clear()
      this.arrived = 0
      this.route = null
    }
    this.age += dt
    const a = this.age
    if (!s || dt === 0) return still
    const p = s.player,
      plan = s.plan,
      near = s.near?.[0]
    if ((g.id === 'siam' || g.id === 'motorway') && s.wait) {
      if (!s.cools.wait) this.press('wait', 'Call Krit back')
      return still
    }
    switch (g.id) {
      case 'airport':
      case 'memory': {
        if (run) {
          if (!run.pulling && a > 0.57) return this.press('paw', 'Pull Krit free')
          if (run.wait && !run.cool) return this.press('bark', 'Clear the way')
          if (run.pulling && run.next && !run.lanes[0].cleared) {
            return { ...still, x: Math.max(-1, Math.min(1, (run.next.side * 2.18 - run.x) * 2)) }
          }
          return { ...still, x: Math.min(1, Math.max(-1, -run.x * 1.85)) }
        }
        if (phase !== 'search') return still
        const memory = s.memory
        if (!s.sniff && this.once('scent', 0.63))
          this.press('sense', memory ? 'Trace the handoff' : 'Scent · silver cases')
        if (!memory && !s.listen && this.once('ears', 1.98)) this.press('listen', 'Listen · two clicks')
        if (this.once('identify', memory ? 1.58 : 3.45)) {
          const target = s.crowd.findIndex((q) => (memory ? nameOf(q) === this.lastSeen : q.silver && q.double))
          if (target >= 0) s.lock(target)
          this.note(memory ? 'Last holder' : 'Both clues match')
        }
        if (a > (memory ? 2.62 : 4.61) && s.chosen) this.press('bark', memory ? 'Find the key' : 'Alert Krit')
        return still
      }
      case 'motorway':
        if (!s.rescued) {
          if (s.gripping) return still
          if (near === 'puppy') return this.press('paw', 'Free Mali')
          return this.walk(plan.taxi)
        }
        if (s.buddyStep < 0.89) return still
        if (p.z < 0 && p.z > -6 && !s.cools.dash && this.once('sprint'))
          return this.press('dash', 'Break away', this.walk(plan.end))
        return this.walk(plan.end)
      case 'cloud': {
        const shop = phase === 'out' && !s.story.shop
        const want = shop
          ? 'shop'
          : { start: 'unlink', out: 'lift', up: 'radio', down: 'lift', back: 'link' }[phase]
        if (near === want) {
          if (!this.arrived) this.arrived = this.time
          if (!s.cools.paw && this.time - this.arrived > (shop ? 0.46 : 0.21)) {
            this.arrived = 0
            return this.press(
              'paw',
              {
                shop: 'Two flares and a treat',
                link: 'Clip the lead',
                unlink: 'Wait here, Krit',
                radio: 'Fetch the guidebook',
                lift: phase === 'out' ? 'Up to 7F' : 'Back to 5F',
              }[want]
            )
          }
          return still
        }
        this.arrived = 0
        if (!shop && phase !== 'start' && this.time >= this.until && this.once('trail', 0.28))
          this.press('sense', phase === 'back' ? 'Follow his whistle' : 'Follow the scent')
        // Back out down the aisle before panning to the lift. Looking
        // toward the lift immediately would pass through the shelves.
        const path = this.walk(shop ? plan.shop : s.goal[1])
        if (phase === 'out' && !shop && p.x > 4.4 && p.z > 9.6 && p.z < 13) path.look = angleTo(p, plan.shop)
        return path
      }
      case 'siam': {
        if (s.hp < 3 && s.story.treats) this.press('snack', 'Catch your breath')
        if (this.once('quiet') && !s.quiet && !this.flares) this.press('quiet', 'Quiet steps')
        const target = flareCues[this.flares]
        if (target && s.story.beacons) {
          if (gap(p, target) < 0.62 || p.z < target.z) {
            if (!s.cools.beacon) {
              this.press('beacon', 'Red flare · draw them away')
              this.flares++
              this.sprintAt = this.time + (this.flares === 1 ? 1.86 : 1.58)
            }
            return still
          }
          if (this.time < this.sprintAt) return still
          if (this.flares && s.quiet) this.press('quiet')
          return this.walk(target)
        }
        if (this.time < this.sprintAt) return still
        if (s.quiet) this.press('quiet')
        if (p.z < -19 && this.once('escape')) return this.press('dash', 'Run for the exit', this.walk(plan.end))
        return this.walk(plan.end)
      }
      case 'yaowarat':
        if (near === 'footage') return this.press('paw', 'Watch the footage')
        if (s.nearRaid && p.z < 12.35 && !s.cools.bark) {
          this.sprintAt = this.time + 1.49
          return this.press('bark', 'Stop the thieves')
        }
        if (this.time < this.sprintAt) return still
        if (!s.story.goldReturned && p.z > 12.35) return this.walk(raid, 0.63)
        return this.walk(plan.end, p.z > 0.5 && p.z < 12 ? 0.61 : 1)
      case 'field':
        return this.field(s)
      case 'river':
        if (canAnswer(s) || (s.closeCall > 0.21 && !s.cd.bark))
          return this.press('bark', canAnswer(s) ? 'Answer his whistle' : 'Clear the debris')
        if (grabRange(s)) return this.press('paw', 'Grab the life ring')
        if (!s.pilot && (phase === 'find' || phase === 'tow') && a > 0.26)
          return this.press('paw', phase === 'find' ? 'Swim to the call' : 'Tow to safety')
        return still
      case 'ward':
        if (phase === 'choice' && a > 1.74) return this.press('paw', 'Take the lead')
        if (phase !== 'search') return still
        if (this.once('trail')) this.press('sense', 'Find Krit')
        if (gap(p, bed) < 1.67) return this.press('paw', 'Stay with him')
        return { ...still, guide: true, z: -1 }
      case 'campus':
        if (phase === 'hall' && a > 4.2) return this.press('bark', 'Answer Krit')
        return { ...still, z: -1 }
      case 'park':
        if (phase === 'walk') {
          if (s.returns) g.endShow()
          else if (a > 1.34) return this.press('bark', 'Ask to play')
          return still
        }
        if (phase === 'fetch' || phase === 'carry') {
          if (s.near) return this.press('paw', phase === 'carry' ? 'Give it back' : 'Fetch')
          if (phase === 'fetch' && this.once('scent')) this.press('sense', 'Find the ball')
          return this.walk(s.goal[1])
        }
        return still
    }
    return still
  }
  field(s) {
    const { player: p, boss: b, phase } = s
    if (phase === 'home') return s.near ? this.press('paw', 'Bring Krit home') : this.walk(s.krit)
    if (phase === 'amulet') return this.age > 0.67 ? this.press('paw', 'Touch the amulet') : still
    if (phase === 'answer') return this.age > 0.7 ? this.press('bark', 'Call the pack') : still
    if (s.open > 0 && b.modeTime > 0.84) return this.press('bark', 'Now · call the pack')
    if (b.move === 'brace' || b.move === 'charge') {
      if (b.attack === 'drop') {
        if (b.move === 'brace' || b.modeTime < 0.27) return still
      } else if (b.move === 'brace' && b.timer > 0.57) return still
      if (this.evade !== b.mark) {
        const v = unit(b, b.mark)
        // Keep the bell between the runner and the far side of the ring.
        const side = phase === 'lure' ? (p.x > b.x ? -1 : 1) : p.x * v.z - p.z * v.x > 0 ? -1 : 1
        this.evade = b.mark
        this.escape = { x: v.z * side, z: -v.x * side }
        this.stopAt = this.time + 0.64
        return this.press(
          'dash',
          b.attack === 'drop' ? 'Escape the landing' : b.followUp ? 'Slip the return' : 'Dodge',
          stick(this.level.cam.yaw, this.escape.x, this.escape.z)
        )
      }
      if (this.time < this.stopAt) return stick(this.level.cam.yaw, this.escape.x, this.escape.z)
      return still
    }
    if (phase === 'lure' && !['stun', 'rally'].includes(b.move)) {
      const bell = s.goal[1]
      if (gap(p, bell) > 2.24) return this.walk(bell, 1, b)
      if (!s.cools.bark) return this.press('bark', 'Lure him into the bell')
    }
    return still
  }
}
