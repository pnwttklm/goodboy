import { clamp, delta } from '../math.js'
import { agent, direction, drive, forward, gap, point, slide, unit } from './paths.js'

export function heavyweight(s, pack = false) {
  s.wait = true
  s.phase = pack ? 'pack' : 'lure'
  s.krit = agent(-1.18, 14.9)
  s.boss = {
    ...agent(0.15, -4.6, 0, 0.82),
    move: 'circle',
    timer: 3.9,
    modeTime: 0,
    cycle: 0,
    mark: null,
    hits: 0,
  }
  s.bells = 0
  s.open = 0
  s.rally = 0
  s.shock = 0
  s.strikes = 0
  s.ringAt = null
  s.need = s.demo ? 1 : 2
  s.winCount = s.demo ? 1 : 3
  if (pack) startPack(s)
}
export function nearestPost(s) {
  let best = Infinity,
    target
  for (const post of s.plan.posts) {
    if (post === s.ringAt && s.phase === 'lure') continue
    const d = gap(post, s.player)
    if (d < best) {
      best = d
      target = post
    }
  }
  return target
}
function change(b, move, time) {
  b.move = move
  b.timer = time
  b.modeTime = 0
}
function charge(s, mark, time) {
  const b = s.boss
  b.mark = point(mark.x, mark.z)
  b.a = direction(b, b.mark)
  b.vx = b.vz = 0
  s.fx('roar', b)
  change(b, 'brace', time)
}
export function callBoss(s) {
  const b = s.boss
  if (s.phase === 'pack') {
    if (s.open > 0) {
      s.strikes++
      s.open = 0
      s.rally = 1.33
      s.fx('chorus', b)
      change(b, 'rally', 1.37)
      s.cools.bark = 1
    } else {
      s.info('Wait for the gold ring', 1.04)
      s.cools.bark = 0.46
    }
    return
  }
  if (s.phase !== 'lure' || b.move === 'charge' || b.move === 'stun') return
  const post = nearestPost(s)
  if (gap(s.player, post) < 3.35) {
    charge(s, post, s.relaxed ? 2.16 : 1.54)
    s.info('Move clear of the red line!', 1.52)
  } else {
    charge(s, s.player, 1.33)
    s.info('Bark beside a gold bell', 1.19)
  }
}
export function startPack(s) {
  s.phase = 'pack'
  s.hp = 3
  s.invulnerable = 1.85
  s.boss = Object.assign(s.boss, agent(0, -3, 0, 0.82))
  s.player = agent(0, 7)
  s.krit = agent(-1.18, 14.9)
  s.cools.bark = 0
  s.cools.dash = 0
  change(s.boss, 'circle', 1.8)
}
function strikeBell(s, post) {
  s.fx('gong', post)
  s.shock = 1.03
  s.rumble = 0.85
  if (s.phase === 'lure' && s.ringAt !== post) {
    s.bells++
    s.ringAt = post
    s.emit('bell', post)
  }
  change(s.boss, 'stun', 1.92)
}
function miss(s) {
  if (s.phase === 'pack') {
    s.fx('bell', s.boss)
    s.open = s.relaxed || s.demo ? 3.5 : 2.33
    change(s.boss, 'opening', s.open)
  } else change(s.boss, 'recover', 1.66)
}
// The dog invites a charge with a bark. Muay Kai commits to the sound's last
// position for the full run. A side step is as valid as a timed dash.
export function arena(s, dt) {
  const b = s.boss,
    p = s.player
  s.open = Math.max(0, s.open - dt)
  s.shock = Math.max(0, s.shock - dt)
  s.rally = Math.max(0, s.rally - dt)
  b.timer -= dt
  b.modeTime += dt
  s.danger = b.move === 'charge' ? 1 : b.move === 'brace' ? 0.92 : 0.54
  if (s.phase === 'home' || s.phase === 'amulet' || s.phase === 'answer') {
    s.danger = s.phase === 'home' ? 0 : 0.24
    return
  }
  const walk = () => {
    b.a += delta(b.a, direction(b, p)) * Math.min(1, dt * 5.55)
  }
  switch (b.move) {
    case 'circle': {
      const focus = s.beacon?.age > 0.65 && s.beacon.age < s.beacon.life - 0.7 ? s.beacon : p
      const to = unit(b, focus),
        d = gap(b, focus)
      const sidestep = Math.cos(s.time * 1.27) * 0.47
      const dir = d > 5 ? 1 : d < 3 ? -0.72 : 0.05
      drive(b, to.x * dir - to.z * sidestep, to.z * dir + to.x * sidestep, 1.56, dt, s.blocks)
      b.a = direction(b, focus)
      if (b.timer <= 0) charge(s, focus, s.relaxed ? 1.9 : 1.32)
      break
    }
    case 'brace':
      b.speed = 0
      if (b.timer <= 0) {
        b.a = direction(b, b.mark)
        b.tilt = 0
        b.swiped = false
        b.left = clamp(gap(b, b.mark) + 2.63, 4.68, 32)
        change(b, 'charge', 3.55)
        s.fx('rush', b)
      }
      break
    case 'charge': {
      const speed = (s.relaxed ? 9.4 : 13.5) * clamp(0.39 + 3.21 * b.modeTime, 0.35, 1)
      const q = forward(b, b.a, speed * dt)
      const last = point(b.x, b.z)
      slide(b, q.x - b.x, q.z - b.z, s.blocks)
      b.speed = gap(last, b) / dt
      b.left -= speed * dt
      const post = s.plan.posts.find((m) => gap(m, b) < 1.45)
      if (!b.swiped && gap(p, b) < 1.69) {
        b.swiped = true
        if (s.dash <= 0) s.hurt(p, b, 13.3)
        else {
          s.fx('echo')
          s.story.dodges = (s.story.dodges || 0) + 1
        }
      }
      if (post) {
        if (s.phase === 'lure') strikeBell(s, post)
        else miss(s)
      } else if (b.left <= 0 || b.timer <= 0 || b.speed < speed * 0.18) miss(s)
      break
    }
    case 'stun':
      b.speed = 0
      if (b.timer <= 0) {
        if (s.bells >= s.need) {
          s.phase = 'amulet'
          s.beacon = null
          s.bark = 0
          s.hp = Math.max(1, s.hp)
          s.emit('shield')
        } else change(b, 'circle', 3.45)
      }
      break
    case 'rally':
      b.speed = 0
      if (b.modeTime > 0.44 && s.rally > 0.45) {
        if (!b.tilt) {
          s.rumble = 0.9
          s.shock = 0.84
          s.fx('thump', b)
          b.tilt = 1
        }
        const u = unit(p, b)
        slide(b, u.x * 4 * dt, u.z * 4 * dt, s.blocks)
      }
      if (b.timer <= 0) {
        if (s.strikes >= s.winCount) {
          s.phase = 'home'
          s.beacon = null
          s.emit('fallen')
        } else change(b, 'circle', 1.27)
      }
      break
    default:
      b.speed = 0
      if (b.move === 'recover') walk()
      if (b.timer <= 0) change(b, 'circle', s.phase === 'pack' ? 1.57 : 3.34)
  }
  if (gap(p, b) < 1.18 && s.dash <= 0 && b.move !== 'charge') {
    const u = unit(b, p)
    slide(p, u.x * (1.18 - gap(p, b)), u.z * (1.18 - gap(p, b)), s.blocks)
  }
}
