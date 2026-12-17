import { clamp, delta, damp } from '../math.js'
import { prototypes, relayDuration, signalDuration, dashRecovery } from './gear.js'
import { planFor } from './plans.js'
import {
  agent,
  direction,
  drive,
  followPath,
  gap,
  navigation,
  point,
  rollingCar,
  unit,
  visible,
  slide,
} from './paths.js'
import { listeners, patrol, shout, decoy } from './hunters.js'
import { heavyweight, nearestPost, arena, callBoss, startPack, sidestep } from './keeper.js'

const stages = {
  motorway: { start: 'Stay close. Take the ramp down.' },
  cloud: {
    start: 'Lead Krit to the food hall.',
    out: 'Follow the jasmine to the lift.',
    up: 'Find the guidebook at the jam.',
    down: 'Carry the guidebook to the lift.',
    back: 'Follow his whistle.',
  },
  siam: { start: 'Draw them away. Get Krit across.' },
  yaowarat: { start: 'Find the last tuk-tuk.' },
  field: {
    lure: 'Bark by a bell. Dodge the rush.',
    amulet: 'Touch the amulet.',
    answer: 'Call for help.',
    pack: 'Dodge. Bark on gold.',
    home: 'Go back to Krit.',
  },
}
const cools = { dash: 1.94, sense: 2.46, bark: 2.43, paw: 0.45, wait: 0.76, beacon: 7.3 }
export { cools }
export class Route {
  constructor(id, story = {}, data = {}, emit = () => {}, demo = false, plan = planFor(id)) {
    this.id = id
    this.plan = plan
    this.story = story
    this.demo = demo
    this.emit = emit
    this.path = navigation(plan)
    this.blocks = plan.blocks.slice()
    this.height = plan.height
    this.phase = data.phase || 'start'
    this.time = 0
    this.hp = data.hp || 3
    this.cools = { dash: 0, sense: 0, bark: 0, paw: 0, wait: 0, beacon: 0 }
    this.invulnerable = this.pain = this.bark = this.dash = this.heart = this.sense = this.rumble = 0
    this.alert = ''
    this.infoTime = this.growl = this.danger = this.noise = 0
    this.nextWhistle = 0
    this.quiet = false
    this.wait = false
    this.recalling = false
    this.seen = {}
    this.finished = false
    this.relaxed = false
    const { start, bench, crate } = plan
    this.player = agent(start.x, start.z)
    this.krit = agent(start.x + 0.97, start.z + 1.19, Math.PI, 0.38)
    this.shoulder = point(0.97, 0)
    this.enemies = listeners(this)
    if (id === 'motorway') {
      this.car = plan.traffic
      this.blocks.push(this.car)
      this.crate = crate
      this.pull = 0
      this.gripping = false
      this.rescued = !!story.puppy
      this.puppy = agent(crate.x, crate.z, 0, 0.2)
      this.buddyStep = 0
    }
    if (id === 'cloud' && this.phase !== 'start') {
      this.krit = agent(bench.x, bench.z, 0)
      this.wait = true
      if (this.phase === 'out') this.player = agent(bench.x + 1.54, bench.z)
      if (this.phase === 'up') this.ride(true, false)
      if (this.phase === 'down') this.player = agent(plan.radio.x, plan.radio.z + 0.54, 0)
      if (this.phase === 'back') this.ride(false, false)
    }
    if (id === 'field') heavyweight(this, data.phase === 'pack')
    if (id === 'siam' || id === 'field') {
      this.story.beacons ??= id === 'siam' ? 2 : 1
      this.story.treats ??= 0
    }
  }
  // Approach starts the getaway. Standing at the chapter entry or
  // letting a caption play cannot use up the chance to intervene.
  get nearRaid() {
    return (
      this.id === 'yaowarat' &&
      !this.seen.theft &&
      this.player.z < 15.36 &&
      !this.story.goldReturned &&
      (this.raidAt == null || this.time - this.raidAt < 4.35)
    )
  }
  get active() {
    return !['amulet', 'answer'].includes(this.phase)
  }
  get linked() {
    return !this.wait && !this.recalling && this.id !== 'field'
  }
  get title() {
    if (this.nearRaid) return 'Stop the gold shop robbery.'
    if (this.seen.theft) return 'Find the red key.'
    return stages[this.id][this.phase]
  }
  get goal() {
    const { phase, id, plan, krit } = this
    if (id === 'cloud')
      return {
        start: ['Food hall · 5F', plan.bench],
        out: ['Lift · 7F', plan.lift],
        up: ['Guidebook', plan.guidebook],
        down: ['Lift · 5F', plan.upstairs],
        back: ['Krit', krit],
      }[phase]
    if (id === 'field') {
      if (phase === 'lure') return ['Bell', nearestPost(this)]
      if (phase === 'pack') return ['Muay Kai', this.boss]
      return ['Krit', krit]
    }
    if ((this.wait || this.recalling) && gap(this.player, krit) > 6) return ['Krit', krit]
    if (id === 'yaowarat') return ['Dao', plan.end]
    return [id === 'siam' ? 'Yaowarat' : 'Cloud 11', plan.end]
  }
  get near() {
    const { plan, player: p, phase, id } = this
    const at = (q, r = 2.25) => gap(p, q) < r && visible(p, q, this.blocks, 0.1)
    if (id === 'cloud') {
      if ((phase === 'out' || phase === 'back') && !this.story.shop && at(plan.shop, 2.43))
        return ['shop', 'Take supplies']
      if (phase === 'start' && at(plan.bench, 2.36)) return ['unlink', 'Unclip']
      if (phase === 'out' && at(plan.lift)) return ['lift', 'Ride to 7']
      if (phase === 'up' && at(plan.radio)) return ['radio', 'Fetch guidebook']
      if (phase === 'up' || phase === 'down') {
        const item = prototypes.find((q) => q.key !== this.story.gear && at(q, 1.76))
        if (item) return ['gear', item.name, item]
      }
      if (phase === 'down' && at(plan.upstairs)) return ['lift', 'Ride to 5']
      if (phase === 'back' && at(this.krit, 2.31)) return ['link', 'Clip lead']
    }
    if (id === 'field') {
      if (phase === 'amulet') return ['pray', 'Bow']
      if (phase === 'home' && at(this.krit, 2.35)) return ['leave', 'Nuzzle']
      return null
    }
    if (id === 'yaowarat' && at(plan.end, 2.86)) return ['footage', 'Watch clip']
    if (id === 'motorway' && !this.rescued && at(plan.taxi, 1.92)) return ['puppy', 'Free Mali']
    if (this.wait && at(this.krit, 2.5) && id !== 'cloud') return ['join', 'Clip lead']
    return null
  }
  fx(name, p) {
    this.emit('fx', { name, at: p })
  }
  info(line, time = 2.5) {
    this.alert = line
    this.infoTime = time
  }
  once(key, fn) {
    if (!this.seen[key]) {
      this.seen[key] = true
      fn()
    }
  }
  checkpoint() {
    this.emit('save', { phase: this.phase, hp: this.hp })
  }
  ride(up, remember = true) {
    const q = up ? this.plan.upstairs : this.plan.lift
    this.player = agent(q.x, q.z + (up ? -2.26 : 2.26), up ? Math.PI : 0)
    this.phase = up ? 'up' : 'back'
    this.sense = 5.2
    this.nextWhistle = 0
    this.infoTime = 0
    if (remember) {
      this.checkpoint()
      this.emit('refocus')
    }
  }
  awaken() {
    startPack(this)
    this.checkpoint()
    this.emit('refocus')
  }
  finish(event) {
    this.finished = true
    this.emit(event)
  }
  interact() {
    const n = this.near
    if (!n) return false
    const k = this.krit
    this.cools.paw = 0.46
    switch (n[0]) {
      case 'puppy':
        this.gripping = true
        this.pull = 0.1
        this.player.a = direction(this.player, this.plan.crate)
        this.fx('grip')
        break
      case 'unlink':
        this.wait = true
        this.phase = 'out'
        Object.assign(k, agent(this.plan.bench.x, this.plan.bench.z, 0))
        this.player = agent(k.x + 1.34, k.z + 0.28, 1.45)
        this.sense = 0
        this.fx('lead')
        this.checkpoint()
        this.emit('unlink')
        break
      case 'shop':
        this.story.shop = true
        this.story.treats = 1
        this.story.beacons = 2
        this.fx('pickup')
        this.info('Bone treat  +1   ·   Red flares  +2', 3.25)
        this.checkpoint()
        this.emit('shop')
        break
      case 'gear': {
        const item = n[2]
        this.story.gear = item.key
        this.fx('pickup')
        this.info(item.name + '   ·   ' + item.label, 3)
        this.checkpoint()
        break
      }
      case 'lift':
        this.fx('door')
        this.emit('lift', this.phase === 'out')
        break
      case 'radio':
        this.phase = 'down'
        this.story.radio = true
        this.story.guidebook = true
        this.story.beacons ??= 1
        this.sense = 0
        this.fx('radio')
        this.checkpoint()
        this.emit('radio')
        break
      case 'link':
        this.wait = false
        this.fx('lead')
        this.finish('link')
        break
      case 'footage':
        this.fx('rewind')
        this.finish('footage')
        break
      case 'pray':
        this.phase = 'answer'
        this.fx('pendant')
        this.emit('pray')
        break
      case 'leave':
        this.finish('reunion')
        break
      case 'join':
        this.wait = false
        this.fx('lead')
        this.info('Together', 1.26)
        break
    }
    return true
  }
  action(key, x = 0, z = 0) {
    if (this.finished || this.hp <= 0 || this.gripping || this.cools[key] > 0) return
    const p = this.player,
      k = this.krit,
      field = this.id === 'field'
    if (!this.active) {
      if (key === 'paw' && this.phase === 'amulet') this.interact()
      else if (key === 'bark' && this.phase === 'answer') {
        this.fx('bark')
        this.emit('keepers')
      }
      return
    }
    if (key === 'paw' || (key === 'wait' && this.id === 'cloud')) {
      if (this.interact()) return
      if (key === 'paw' && !field && gap(p, k) < 2.65 && visible(p, k, this.blocks, 0.22)) {
        this.heart = 1.38
        this.cools.paw = 2.48
        this.fx('wag')
        p.a = direction(p, k)
      }
    }
    if (key === 'quiet' && this.enemies.length) {
      this.quiet = !this.quiet
      this.info(this.quiet ? 'Soft paws' : 'Normal pace', 1.2)
    }
    if (key === 'wait' && this.enemies.length) {
      this.wait = !this.wait
      this.recalling = !this.wait && (gap(p, k) > 2.64 || !visible(p, k, this.blocks, 0.16))
      if (this.recalling) {
        // Krit follows Mochi’s voice until the clip is within reach. There
        // is no leash stretched through the crowd while the two are apart.
        this.bark = 0.42
        this.fx('bark', p)
        shout(this)
      } else this.fx('lead')
      this.info(this.wait ? 'Krit stays here' : this.recalling ? 'Krit is coming' : 'Together', 1.5)
      this.cools.wait = cools.wait
    }
    if (
      key === 'beacon' &&
      this.story.beacons > 0 &&
      (this.id === 'siam' || (field && this.phase === 'lure'))
    ) {
      const drone = this.story.gear === 'drone'
      const life = drone ? relayDuration : signalDuration
      this.beacon = { ...decoy(this), from: point(p.x, p.z), age: 0, pulse: 0, life, drone }
      this.story.beacons--
      this.fx(drone ? 'rotors' : 'flareCast', this.beacon)
      this.cools.beacon = life + 0.1
      this.info(drone ? 'Rover deployed' : 'Red flare away', 0.79)
    }
    if (key === 'snack' && this.story.treats > 0 && this.hp < 3) {
      this.story.treats--
      this.hp = 3
      this.invulnerable = 2
      this.fx('pickup')
      this.info('Second wind', 1.71)
    }
    if (key === 'sense') {
      this.fx('sniff')
      this.sense = field ? 3.4 : 8.5
      this.cools.sense = cools.sense
      this.emit('scent')
    }
    if (key === 'dash' && this.phase !== 'home') {
      this.cools.dash = dashRecovery(this)
      this.dash = 0.39
      if (field && (this.boss.move === 'brace' || this.boss.move === 'charge') && Math.hypot(x, z) <= 0.15) {
        const step = sidestep(this)
        x = step.x
        z = step.z
      }
      const d = Math.hypot(x, z)
      this.dx = d > 0.15 ? x / d : Math.sin(p.a)
      this.dz = d > 0.15 ? z / d : Math.cos(p.a)
      this.quiet = false
      this.fx('dash')
    }
    if (key === 'bark') {
      this.fx('bark')
      this.bark = 0.52
      this.cools.bark = cools.bark
      if (field) callBoss(this)
      else if (this.nearRaid) {
        this.story.goldReturned = true
        this.scareAt = this.time
        this.story.treats = (this.story.treats || 0) + 1
        this.rumble = 0.52
        this.info('He dropped it!', 0.68)
      } else if (this.enemies.length) shout(this)
      else if (this.id === 'cloud' && this.wait) {
        this.nextWhistle = this.time + 0.36
      }
    }
  }
  hurt(who, source, force = 7.5) {
    if (who !== this.krit && who !== this.player) {
      who.stagger = 2.21
      who.kx = Math.sign(source.sign || 1) * 9
      return
    }
    if (this.invulnerable > 0 || this.finished) return
    const u = unit(source, who)
    who.stagger = 0.21
    who.kx = force * u.x
    who.kz = force * u.z
    this.invulnerable = this.relaxed || this.demo ? 3.8 : 2.43
    this.hp--
    this.pain = 0.85
    this.rumble = 1
    this.heart = 0
    this.fx('hit', who)
    this.story.bumps = (this.story.bumps || 0) + 1
    this.info(who === this.player ? 'Mochi stumbled' : 'Krit is hurt', 1.35)
    if (this.hp === 0) this.finish('fail')
  }

  tick(dt, x, z, relaxed = false) {
    if (this.finished || dt <= 0) return
    this.relaxed = relaxed
    this.time += dt
    for (const k in this.cools) this.cools[k] = Math.max(0, this.cools[k] - dt)
    for (const k of ['pain', 'bark', 'dash', 'sense', 'heart', 'invulnerable', 'infoTime', 'rumble', 'growl'])
      this[k] = Math.max(0, this[k] - dt)
    const { player: p, krit: k, id, phase, plan } = this
    if (!this.active) return
    if (this.beacon) {
      const b = this.beacon
      b.age += dt
      if (b.age > 0.7 + b.pulse * 0.93) {
        this.fx(b.pulse === 0 ? 'flareBloom' : b.drone ? 'beep' : 'flareCall', b)
        if (!b.pulse) this.rumble = Math.max(this.rumble, 0.48)
        b.pulse++
      }
      if (b.age > b.life) this.beacon = null
    }
    const still = this.gripping || this.heart > 0.58
    if (this.heart > 0 && Math.hypot(x, z) > 0.21) this.heart = 0
    const pace = this.quiet
      ? this.story.gear === 'pads'
        ? 2.81
        : 1.73
      : this.demo
        ? 5.63
        : this.linked
          ? 4.03
          : 4.78
    let speed = this.dash > 0 ? 9.65 : pace
    if (this.linked && gap(p, k) > 3.32) {
      const away = unit(k, p)
      if (away.x * x + away.z * z > 0.02) speed *= clamp((4.92 - gap(p, k)) * 0.78, 0.01, 1)
    }
    if (this.dash > 0) {
      x = this.dx
      z = this.dz
    }
    drive(p, x, z, still ? 0 : speed, dt, this.blocks, this.dash > 0 ? 31 : 16)
    if (this.recalling && gap(p, k) < 2.4 && visible(p, k, this.blocks, 0.16)) {
      this.recalling = false
      this.fx('lead')
      this.info('Together', 1.27)
    }
    if (this.linked || this.recalling) {
      // Krit takes the outside shoulder when both can pass. Collapse to
      // single file before a pinch point and never pull him through a corner.
      const forward = unit({ x: 0, z: 0 }, { x: p.vx, z: p.vz })
      const across = point(-forward.z * 1.03, forward.x * 1.03)
      const side = point(p.x + across.x, p.z + across.z)
      const clear =
        !this.recalling &&
        !this.heart &&
        gap(p, k) < 3.1 &&
        visible(p, side, this.blocks, k.r + 0.08) &&
        visible(k, side, this.blocks, k.r + 0.04)
      if (p.speed > 0.2 || this.heart || this.recalling) {
        this.shoulder.x = damp(this.shoulder.x, clear ? across.x : 0, clear ? 6 : 14, dt)
        this.shoulder.z = damp(this.shoulder.z, clear ? across.z : 0, clear ? 6 : 14, dt)
      }
      const track = point(p.x + this.shoulder.x, p.z + this.shoulder.z)
      const offset =
        !this.heart &&
        !this.recalling &&
        visible(p, track, this.blocks, k.r + 0.01) &&
        visible(k, track, this.blocks, k.r - 0.01)
      const stop = this.heart > 0 ? 0.73 : offset ? 1.27 : 1.48
      followPath(
        k,
        offset ? track : p,
        Math.max(this.quiet ? 2.27 : 4.58, p.speed * 0.98) + (gap(p, k) > 2 ? 1.57 : 0),
        dt,
        this,
        stop
      )
      if (offset && k.speed < 0.24) k.a += delta(k.a, direction(k, p)) * Math.min(dt * 3.6, 1)
    } else drive(k, 0, 0, 0, dt, this.blocks)
    if (gap(p, k) < 0.72) {
      // A partner following the lead yields to a turning dog. Always pushing
      // Mochi backwards can otherwise pin him beside a hedge after an impact.
      const u = gap(p, k) < 0.001 ? point(Math.sin(p.a), Math.cos(p.a)) : unit(k, p)
      if (this.linked || this.recalling) {
        const shift = 0.72 - gap(p, k)
        slide(k, -u.x * shift, -u.z * shift, this.blocks)
      }
      const diff = Math.max(0, 0.72 - gap(p, k))
      slide(p, u.x * diff, u.z * diff, this.blocks)
    }
    if (this.heart > 0) {
      p.a += delta(p.a, direction(p, k)) * Math.min(dt * 13, 1)
      k.a += delta(k.a, direction(k, p)) * Math.min(dt * 13, 1)
    }
    if (this.enemies.length) patrol(this, dt)
    if (this.finished) return
    if (id === 'motorway') this.road(dt)
    if (id === 'field') arena(this, dt)
    if (id === 'cloud') {
      if (phase === 'out' && p.z < 4) this.once('garden', () => this.emit('garden'))
      if ((phase === 'back' || phase === 'down' || this.bark) && this.nextWhistle <= this.time) {
        this.nextWhistle = this.time + 6.43
        this.fx('whistle', k)
      }
      if (!this.story.shop && gap(p, plan.shop) < 5.7 && this.wait) this.once('shop', () => this.fx('door'))
    }
    if (id === 'yaowarat') {
      if (this.nearRaid && this.raidAt == null) {
        this.raidAt = this.time
        this.fx('glass', point(-7.5, 6.3))
      }
      if (this.scareAt != null && this.time - this.scareAt > 0.51)
        this.once('gold', () => {
          this.fx('pickup', point(-4.6, 8))
          this.info('Gold recovered   /   Treat +1', 2.16)
          this.emit('rescueGold')
        })
      if (p.z < 3.1)
        this.once('theft', () => {
          this.cutAt = this.time
          this.emit('theft')
        })
    }
    if ((id === 'motorway' || id === 'siam') && gap(p, plan.end) < 3.72) {
      if (this.linked && gap(k, plan.end) < 5.73) this.finish('exit')
      else this.info('Call Krit to you', 0.66)
    }
  }
  road(dt) {
    const { player: p, car, puppy: m, crate } = this
    car.impact -= dt
    if (car.x * car.sign > 23) {
      car.sign *= -1
      car.delay = 2.36
    }
    if (car.delay > 0) car.delay -= dt
    else
      rollingCar(car, [p, this.krit, ...this.enemies, ...(this.rescued ? [m] : [])], this, dt, (a, c) => {
        this.fx('skid', c)
        this.hurt(a, c, 10)
      })
    if (Math.abs(p.z - car.z) < 5 && Math.abs(car.x) < 12) this.once('car', () => this.fx('horn', car))
    if (this.gripping) {
      this.pull += dt
      if (this.pull >= 0.73) {
        this.gripping = false
        this.rescued = true
        this.story.puppy = true
        this.buddyStep = 0
        this.fx('unlatch')
        this.emit('puppy')
      }
    }
    if (!this.rescued && gap(p, crate) < 11) this.once('mali', () => this.fx('whimper', crate))
    if (p.z < 8) this.once('ramp', () => this.emit('ramp'))
    if (this.rescued) {
      this.buddyStep += dt
      if (this.buddyStep < 1.12) {
        m.z = crate.z + clamp((this.buddyStep - 0.21) / 0.9) * 1.61
        m.speed = 1.79
      } else followPath(m, p, Math.max(4.37, p.speed * 1.05), dt, this, 0.88)
    }
  }
}
