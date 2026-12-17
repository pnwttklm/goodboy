import { clamp, delta, mix, ramp } from '../math.js'
import { agent, direction, drive, forward, gap, overlaps, point, slide, unit } from './paths.js'

export function heavyweight(s, pack = false) {
  s.wait = true
  s.phase = pack ? 'pack' : 'lure'
  s.krit = agent(-1.18, 14.9)
  s.boss = {
    ...agent(0.15, -4.6, 0, 0.82),
    move: 'circle',
    timer: 3.9,
    modeTime: 0,
    mark: null,
    attack: 'rush',
    altitude: 0,
    followUp: false,
  }
  s.bells = 0
  s.open = 0
  s.rally = 0
  s.shock = 0
  s.strikes = 0
  s.impact = null
  s.ringAt = null
  s.scars = []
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
// Test the same finite lane or landing disc that the player sees on the lawn.
export function inStrikeZone(s, p = s.player) {
  const b = s.boss
  if (b.move !== 'brace' && b.move !== 'charge') return false
  if (b.attack === 'drop') return gap(p, b.mark) < b.radius
  const dx = p.x - b.x,
    dz = p.z - b.z,
    sn = Math.sin(b.a),
    cs = Math.cos(b.a)
  const along = dx * sn + dz * cs
  const end = b.move === 'brace' ? Math.max(gap(b, b.mark) + 2.63, 4.68) : b.left
  return along > -1.69 && along < end + 1.69 && Math.abs(dx * cs - dz * sn) < 1.69
}

// A tap of Dash with no movement key is a sidestep. Prefer the side
// that gives Mochi room to run and avoids rails, bells and the landing.
export function sidestep(s) {
  const b = s.boss,
    p = s.player
  let best = -Infinity,
    v
  for (const side of [1, -1]) {
    const d = forward(point(0, 0), b.a + (side * Math.PI) / 2, 1)
    const q = point(p.x, p.z)
    slide(q, 5.6 * d.x, 5.6 * d.z, s.blocks, p.r)
    const score = (inStrikeZone(s, q) ? -9 : 0) + gap(q, p) - 0.17 * Math.hypot(q.x, q.z)
    if (score > best) {
      best = score
      v = d
    }
  }
  return v
}

function change(b, move, time) {
  b.move = move
  b.duration = b.timer = time
  b.modeTime = 0
}
// Effects and camera share a timestamp with the simulation. A single
// contact is a single event even when a frame contains multiple ticks.
function impact(s, at, kind) {
  s.impact = { x: at.x, z: at.z, time: s.time, angle: s.boss.a, kind }
  s.scars.push(s.impact)
  if (s.scars.length > 10) s.scars.shift()
  s.rumble = 1
  s.shock = 1
  s.fx(kind === 'counter' || kind === 'skid' ? 'thump' : 'thunder', at)
}

function lock(s, mark, time, attack = 'rush') {
  const b = s.boss
  b.attack = attack
  b.altitude = 0
  b.radius = s.relaxed ? 3.1 : s.strikes === 2 ? 4.7 : 3.97
  b.start = point(b.x, b.z)
  b.airTime = s.relaxed ? 1.19 : 0.94
  b.warned = false
  if (attack === 'drop') s.fx('liftOff', b)
  else s.fx('roar', b)
  b.mark = point(mark.x, mark.z)
  // Aim with the boss' footprint. A player hugging a post can slip
  // past it after the lock, and the knee lands on unobstructed ground.
  if (attack === 'drop') {
    for (const wall of s.blocks) {
      if (!overlaps(b.mark, wall, b.r)) continue
      const dx = b.mark.x - wall.x,
        dz = b.mark.z - wall.z
      const cutX = wall.w * 0.5 + b.r + 0.015,
        cutZ = wall.d * 0.5 + b.r + 0.015
      if (cutX - Math.abs(dx) < cutZ - Math.abs(dz)) b.mark.x = wall.x + (dx < 0 ? -cutX : cutX)
      else b.mark.z = wall.z + (dz < 0 ? -cutZ : cutZ)
    }
  }
  b.a = direction(b, b.mark)
  b.vx = b.vz = 0
  change(b, 'brace', time)
}
export function callBoss(s) {
  const b = s.boss
  if (s.phase === 'pack') {
    if (s.open > 0) {
      s.strikes++
      b.tilt = 0
      s.open = 0
      s.rally = 1.43
      s.fx('chorus', b)
      change(b, 'rally', 1.45)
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
    lock(s, post, s.relaxed ? 2.16 : 1.54)
    s.infoTime = 0
  } else {
    lock(s, s.player, 1.33)
    s.info('Bark beside a gold bell', 1.19)
  }
}
export function startPack(s) {
  s.phase = 'pack'
  s.hp = 3
  s.open = s.shock = 0
  s.impact = null
  s.boss.followUp = false
  s.boss.altitude = 0
  s.boss.attack = 'rush'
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
  impact(s, post, 'bell')
  if (s.phase === 'lure' && s.ringAt !== post) {
    s.bells++
    s.ringAt = post
    s.emit('bell', post)
  }
  change(s.boss, 'stun', 1.92)
}
function miss(s) {
  const b = s.boss
  b.speed = 0
  if (b.attack === 'rush') {
    impact(s, b, 'skid')
    // Round two adds a short reverse charge. The new line always
    // telegraphs the second mark and gives the dodge time to recharge.
    if (s.phase === 'pack' && s.strikes === 1 && !b.followUp) {
      b.followUp = true
      lock(s, s.player, s.relaxed ? 1.91 : 1.4)
      return
    }
  }
  if (s.phase === 'pack') {
    s.fx('bell', s.boss)
    s.open = s.relaxed || s.demo ? 3.5 : 2.46 - s.strikes * 0.17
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
  if (p.speed < 0.4 && (s.phase === 'pack' || b.move !== 'circle') && !p.stagger)
    p.a += delta(p.a, direction(p, b)) * Math.min(1, dt * 9.3)
  const watch = b.move === 'charge' || b.move === 'brace' ? b : p
  s.krit.a += delta(s.krit.a, direction(s.krit, watch)) * Math.min(1, dt * 4.85)
  switch (b.move) {
    case 'circle': {
      const focus = s.beacon?.age > 0.65 && s.beacon.age < s.beacon.life - 0.7 ? s.beacon : p
      const to = unit(b, focus),
        d = gap(b, focus)
      const sidestep = Math.cos(s.time * 1.27) * 0.47
      const dir = d > 5 ? 1 : d < 4 ? -0.73 : 0.05
      drive(
        b,
        to.x * dir - to.z * sidestep,
        to.z * dir + to.x * sidestep,
        2.17 + s.strikes * 0.31,
        dt,
        s.blocks
      )
      b.a = direction(b, focus)
      if (b.timer <= 0) {
        b.followUp = false
        const drop = s.phase === 'pack' && s.strikes !== 1
        lock(s, focus, s.relaxed ? 1.94 : drop ? 1.12 : 1.39, drop ? 'drop' : 'rush')
      }
      break
    }
    case 'brace':
      b.speed = 0
      if (!b.warned && b.timer < 0.39) {
        b.warned = true
        s.fx('windCue', b.mark)
      }
      if (b.timer <= 0) {
        b.a = direction(b, b.mark)
        b.tilt = 0
        b.swiped = false
        b.left = clamp(gap(b, b.mark) + 2.63, 4.68, 32)
        change(b, 'charge', b.attack === 'drop' ? b.airTime : 3.55)
        s.fx('rush', b)
      }
      break
    case 'charge': {
      if (b.attack === 'drop') {
        // A flying knee lands on the committed mark. Leave its circle
        // on foot or dash through contact. The trailing wave is visual.
        const u = clamp(b.modeTime / b.airTime)
        const d = ramp(0, 0.94, u)
        b.x = mix(b.start.x, b.mark.x, d)
        b.z = mix(b.start.z, b.mark.z, d)
        b.altitude = 3.98 * 4 * u * (1 - u)
        if (u >= 1) {
          b.altitude = 0
          impact(s, b, 'crater')
          const dist = gap(p, b.mark)
          if (dist < b.radius && s.dash <= 0) s.hurt(p, b, 14)
          else if (dist < b.radius + 0.86) {
            s.story.dodges = (s.story.dodges || 0) + 1
            s.fx('echo')
          }
          if (!s.finished) miss(s)
        }
        break
      }
      const speed = (s.relaxed ? 9.4 : 15.9) * clamp(0.39 + 3.21 * b.modeTime, 0.35, 1)
      const q = forward(b, b.a, speed * dt)
      const last = point(b.x, b.z)
      slide(b, q.x - b.x, q.z - b.z, s.blocks)
      b.speed = gap(last, b) / dt
      b.left -= speed * dt
      const post = s.plan.posts.find((m) => gap(m, b) < 1.45 && gap(m, b) <= gap(m, last))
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
          impact(s, b, 'counter')
          b.tilt = 1
        }
        const u = unit(p, b)
        const speed = 11 * ramp(0.92, 0.39, b.modeTime)
        slide(b, u.x * speed * dt, u.z * speed * dt, s.blocks)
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
  if (gap(p, b) < 1.52 && s.dash <= 0 && b.move !== 'charge' && s.phase !== 'home') {
    const u = unit(b, p)
    slide(p, u.x * (1.52 - gap(p, b)), u.z * (1.52 - gap(p, b)), s.blocks)
  }
}
