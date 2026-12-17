// High Water. Distances in metres. The ferry crosses west toward Siriraj.
import { shore } from './route/riverbanks.js'
import { point, clamp, dist, sin, cos, angle } from './sim.js'
const pi = Math.PI
export const stops = [
  { x: -4.7, z: 16, person: { x: 0, z: -5.6 }, name: 'Noi', label: 'Market pier' },
  { x: 4.7, z: -5.5, person: { x: 6, z: -27.3 }, name: 'Lek', label: 'Old bridge' },
  { x: -4.7, z: -26.8, person: { x: -6.4, z: -50.3 }, name: 'Krit', label: 'Wang Lang' },
]
const firstLines = [
  'Krit|I hear someone by the pier. Bring their life ring to me.',
  'Krit|Driftwood under the bridge. Bark to clear a path!',
  'Lek|Your partner’s in the water! Listen for his whistle.',
]
const smooth = (f) => f * f * (3 - 2 * f)
const startPos = (i) => point(0, stops[i].z - 6.5)
function hazards(i) {
  // [z, x, width, type, lateral drift speed]
  return [
    [
      [4, -5.7, 1.6, 'box', 0.82],
      [0.1, 4.4, 2.8, 'log', -0.81],
    ],
    [
      [-14, 1, 1.5, 'box', -1.15],
      [-18, -7.1, 4.6, 'log', 0],
      [-18, -1.45, 5.2, 'log', 0],
      [-18, 4.25, 5.6, 'log', 0],
      [-18, 8.7, 2.5, 'log', 0],
      [-22.5, 5, 1.45, 'barrel', -1.4],
    ],
    [
      [-37.5, -5.5, 1.6, 'barrel', 1.2],
      [-38.7, 5.3, 3.54, 'log', -1.45],
      [-42, -6.1, 3.9, 'log', 1.34],
      [-42, 1.2, 1.36, 'box', 1.47],
      [-45, 2, 3.17, 'log', -1.9],
      [-46.15, -7, 1.34, 'barrel', -0.82],
    ],
  ][i].map(([z, x, w, type, v], k) => ({ x, z, w, type, v, k, off: 0, hx: 0, hz: 0 }))
}
export function launch(emit, progress = {}) {
  const i = clamp(progress.saved || 0, 0, 2),
    base = stops[i],
    pos = startPos(i)
  const s = {
    flood: true,
    emit,
    clock: progress.clock || 0,
    t: 0,
    active: false,
    saved: i,
    hasMali: progress.hasMali ?? false,
    hasStory: !!progress.hasStory,
    maliHelped: !!progress.maliHelped,
    pupSave: 0,
    assists: progress.assists || 0,
    hits: progress.hits || 0,
    retries: progress.retries || 0,
    player: { ...pos, a: pi, speed: 0, vx: 0, vz: 0 },
    boat: { x: base.x, z: base.z, speed: 0 },
    person: { ...base.person, a: pi / 2 },
    hazards: hazards(i),
    phase: 'find',
    age: 0,
    phaseTime: 0,
    hp: 3,
    inv: i > 0 ? 1 : 0,
    flash: 0,
    stun: 0,
    boost: 0,
    bark: 0,
    listening: 0,
    pull: 0,
    cd: { bark: 0, dash: 0, sense: 0 },
    wave: null,
    cue: 0,
    beat: 0,
    perfect: 0,
    closeCall: 0,
    finish: false,
    fallen: false,
    strokes: 0,
    aim: false,
    pilot: false,
    miss: 0,
    hint: 0,
    sawDebris: false,
    wasNear: false,
    moveReady: false,
    drift: 0,
    first: true,
    lastCheck: { ...progress, saved: i, hasMali: progress.hasMali ?? false },
  }
  return s
}
export function brief(s) {
  s.emit('say', firstLines[s.saved], 5.8)
  s.emit(s.saved === 2 ? 'whistle' : 'call', s.person)
}
export const docking = (s) => s.phase === 'haul' || s.phase === 'sail' || s.phase === 'end'
export function destination(s) {
  if (s.phase === 'find' || s.phase === 'snag') return { ...s.person, name: stops[s.saved].name }
  return { x: s.boat.x - Math.sign(s.boat.x) * 1.5, z: s.boat.z - 2.85, name: s.saved === 2 ? 'Boat' : 'Krit' }
}
export function grabRange(s) {
  return s.phase === 'find' && dist(s.player, s.person) < 2.8
}
export function canAnswer(s) {
  return s.cue > 0 && (s.phase === 'tow' || s.phase === 'snag')
}
export function gameAction(s) {
  if (grabRange(s)) return 'Grab'
  if (s.phase === 'snag') return 'Bark'
  return s.pilot ? 'Stop' : 'Swim'
}
export function resumeData(s) {
  return {
    saved: s.saved,
    hasMali: s.hasMali,
    hasStory: s.hasStory,
    maliHelped: s.maliHelped,
    clock: s.clock,
    hits: s.hits,
    assists: s.assists,
    retries: s.retries,
  }
}
function stage(s, name) {
  s.phase = name
  s.age = 0
  s.pilot = false
  s.stun = 0
  s.pull = 0
  s.boost = 0
  s.player.vx = s.player.vz = s.player.speed = 0
  s.cue = 0
  s.beat = 0
  s.miss = 0
}
function takeLine(s) {
  const { emit, player: p } = s
  stage(s, s.saved === 2 ? 'snag' : 'tow')
  s.inv = 1.65
  s.cd.bark = 0
  s.listening = 0
  s.person.a = Math.atan2(p.x - s.person.x, p.z - s.person.z)
  s.aim = s.phase === 'tow'
  s.beat = s.waitTime = 1.42
  emit('ring')
  emit(
    'say',
    s.phase === 'snag'
      ? 'Krit|Bark when I whistle. We’ll pull it free together.'
      : 'Krit|Bark back on my whistle. I’ll pull you both in.',
    4.4
  )
}
function castVoice(s) {
  const { player: p, emit } = s
  if (!canAnswer(s) && s.cd.bark > 0) return
  s.cd.bark = 1.55
  s.bark = 0.83
  s.wave = point(p.x, p.z)
  emit('bark')
  let cleared = 0
  for (let obstacle of s.hazards) {
    if (obstacle.off > 0) continue
    const dx = obstacle.x - p.x,
      dz = obstacle.z - p.z
    if (Math.hypot(Math.max(0, Math.abs(dx) - obstacle.w / 2), dz) < 6.4) {
      obstacle.off = 3.3
      obstacle.hx = dx >= 0 ? 1 : -1
      obstacle.hz = Math.sign(dz)
      cleared++
    }
  }
  if (s.phase === 'snag' || s.phase === 'tow') {
    if (canAnswer(s)) {
      const wasStuck = s.phase === 'snag'
      if (wasStuck) {
        stage(s, 'tow')
        s.aim = true
        s.beat = s.waitTime = 3.1
      }
      s.waitTime = s.beat
      s.assists++
      s.cue = 0
      s.perfect = 1.3
      s.pull = 1.52
      s.inv = 1.65
      s.stun = 0
      s.miss = 0
      emit('haul')
      if (s.hasMali) emit('yip', s.boat)
      emit(
        'say',
        wasStuck
          ? 'Lek|It’s loose! We’ll pull you both in.'
          : s.saved === 2
            ? 'Krit|There you are. I’ve got your harness.'
            : s.hasMali
              ? 'Krit|Mali heard you too. Hold on!'
              : 'Krit|I hear you! Hang on.',
        2.65
      )
    } else {
      s.miss = 0.78
    }
  } else if (cleared) {
    emit('splash')
    emit('say', s.saved === 2 ? 'Noi|I hear him, too!' : 'Krit|The gap is open. Go!', 2.35)
  } else if (s.phase === 'find') emit(s.saved === 2 ? 'whistle' : 'call', s.person)
}
export function action(s, k) {
  if (docking(s) || s.fallen) return
  const { emit } = s
  if (k === 'paw' && s.phase === 'snag') k = 'bark'
  if (k === 'paw' && grabRange(s)) {
    takeLine(s)
    return
  }
  if (k === 'bark') {
    castVoice(s)
    return
  }
  if (k === 'sense' && s.cd.sense <= 0) {
    s.listening = 4.25
    s.cd.sense = 6.55
    s.aim = true
    emit('listen')
    if (s.phase === 'find') emit(s.saved === 2 ? 'whistle' : 'call', destination(s))
    return
  }
  if (s.phase === 'snag') return
  if (k === 'dash' && s.cd.dash <= 0) {
    s.boost = 0.62
    s.cd.dash = 2.7
    s.inv = Math.max(0.8, s.inv)
    s.stun = 0
    emit('splash')
    return
  }
  if (k === 'paw' || k === 'wait') {
    s.pilot = !s.pilot
    if (s.pilot) {
      s.aim = true
      emit('paddle')
    }
  }
}
function comeAboard(s) {
  stage(s, 'haul')
  s.inv = 3
  s.listening = 0
  s.bark = 0
  s.emit('rescue')
  s.startPlayer = { ...s.player }
  s.startPerson = { ...s.person }
  const lines = [
    'Noi|My brother’s by the bridge. Please find him.',
    'Lek|Thank you. Wait, look out for that wave!',
    'Krit|You came back for me.',
  ]
  s.emit('say', lines[s.saved], 3.5)
}
function sail(s) {
  const { boat: b, player: p, emit } = s
  if (s.phase === 'haul') {
    const f = smooth(clamp(s.age / 1.72, 0, 1))
    let berth = destination(s)
    p.x = s.startPlayer.x + (berth.x - s.startPlayer.x) * f
    p.z = s.startPlayer.z + (berth.z - s.startPlayer.z) * f
    s.person.x = s.startPerson.x + (b.x - s.startPerson.x) * f
    s.person.z = s.startPerson.z + (b.z - 1.3 - s.startPerson.z) * f
    if (s.age > 1.78) {
      s.saved++
      s.hp = 3
      if (s.saved === 3) {
        stage(s, 'end')
        s.finish = true
        emit('win')
        return
      }
      stage(s, 'sail')
      s.lastCheck = resumeData(s)
      emit('checkpoint')
      emit('boat')
    }
    return
  }
  if (s.phase !== 'sail') return
  const a = stops[s.saved - 1],
    q = stops[s.saved]
  const f = clamp(s.age / 4.5, 0, 1),
    t = smooth(f)
  b.x = a.x + (q.x - a.x) * t
  b.z = a.z + (q.z - a.z) * t
  b.speed = 7.2 * sin(f * pi)
  p.x = b.x - 0.3
  p.z = b.z - 2.05
  p.a = pi
  if (f >= 1) {
    Object.assign(p, startPos(s.saved))
    b.speed = 0
    s.hazards = hazards(s.saved)
    s.person = { ...q.person, a: pi }
    s.inv = 1
    s.active = false
    s.sawDebris = s.wasNear = false
    s.drift = 0
    stage(s, 'find')
    s.aim = true
    s.first = true
    s.phaseTime = 0
    emit('splash')
    brief(s)
  }
}
function bump(s, h) {
  if (s.inv > 0 || s.stun > 0 || s.boost > 0 || s.pull > 0) return
  // The puppy from the street gets one chance to return the favor.
  if (s.hp === 1 && s.hasMali && !s.maliHelped) {
    s.maliHelped = true
    s.pupSave = 2.55
    s.inv = 2.7
    s.bark = 0.83
    s.wave = point(s.player.x, s.player.z)
    s.emit('yip', s.boat)
    s.emit('splash')
    s.emit(
      'say',
      s.saved === 2 ? 'Lek|Mali warned us! We’ve got you.' : 'Krit|Mali warned me! I’ve got you, Mochi.',
      3.3
    )
    s.lastCheck = { ...s.lastCheck, maliHelped: true }
    s.emit('checkpoint')
    for (const near of s.hazards)
      if (dist(near, s.player) < 6.4) {
        near.off = 3.3
        near.hx = near.x < s.player.x ? -1 : 1
        near.hz = -1
      }
    return
  }
  s.hp--
  s.hits++
  s.flash = 0.74
  s.stun = 0.42
  s.inv = 2.5
  s.emit('hit')
  s.emit('say', 'Bark to move the debris, or dash past it.', 3.1)
  h.off = 3.3
  h.hx = h.x < s.player.x ? -1 : 1
  h.hz = -1
  if (!s.hp) {
    s.fallen = true
    s.emit('fail')
  }
}
export function flow(s, dt, x, z) {
  if (s.fallen || s.finish) return
  const { player: p, emit, boat: b } = s
  s.age += dt
  s.phaseTime += dt
  if (s.saved === 2 && s.phase === 'find' && s.phaseTime > 2.92) {
    emit('whistle', s.person)
    s.phaseTime = 0
  }
  for (const k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - dt)
  for (const k of [
    'inv',
    'flash',
    'pupSave',
    'stun',
    'boost',
    'bark',
    'listening',
    'pull',
    'cue',
    'perfect',
    'miss',
    'hint',
  ])
    s[k] = Math.max(0, s[k] - dt)
  if (docking(s)) {
    sail(s)
    return
  }
  if (Math.hypot(x, z) > 0.09 || s.pilot || s.boost > 0) {
    s.active = true
  }
  if (s.active) s.clock += dt
  const worldDt = dt * (s.listening > 0 ? 0.36 : 1)
  s.t += worldDt
  const tow = s.phase === 'tow',
    stuck = s.phase === 'snag'
  if (tow || stuck) {
    s.beat -= dt
    if (s.beat <= 0) {
      s.beat = 3.38
      s.cue = s.relaxed ? 2.26 : 1.22
      s.waitTime = 2.16
      s.cd.bark = 0
      s.miss = 0
      emit('whistle', s.saved === 2 ? s.person : b)
    }
  }
  if (stuck) {
    p.a = Math.atan2(s.person.x - p.x, s.person.z - p.z)
    return
  }
  const q = destination(s),
    d = dist(p, q),
    input = Math.hypot(x, z)
  if (input > 0.12 && s.pilot) s.pilot = false
  if (s.pilot || s.pull > 0 || (s.boost > 0 && input < 0.1)) {
    x = (q.x - p.x) / Math.max(0.1, d)
    z = (q.z - p.z) / Math.max(0.1, d)
  }
  if (tow && s.age < 0.77) {
    x = z = 0
  }
  if (s.stun > 0) {
    x = z = 0
  }
  let mag = Math.max(1, Math.hypot(x, z)),
    speed = s.pull > 0 ? 8.4 : s.boost > 0 ? 9.8 : tow ? 3.4 : 4.55
  if (s.stun > 0) speed = 0
  const current = s.saved === 2 ? 1.23 * sin(s.t * 0.8) + 0.55 : s.saved === 1 ? -0.62 : 0
  s.drift = s.stun > 0 ? -1 : current * (s.listening > 0 ? 0.25 : 1)
  const lerp = 1 - Math.exp(-dt * 9)
  const drift = s.pull > 0 || s.boost > 0 || d < 3.55 || !s.active || Math.hypot(x, z) < 0.01 ? 0 : s.drift
  p.vx += ((speed * x) / mag + drift - p.vx) * lerp
  p.vz += ((speed * z) / mag - p.vz) * lerp
  p.x = clamp(p.x + p.vx * dt, -9.55, 9.55)
  p.z = clamp(
    p.z + p.vz * dt,
    Math.max(shore(p.x) + 2, stops[s.saved].person.z - 5),
    Math.min(shore(p.x, 1) - 2, b.z - 2.25)
  )
  p.speed = Math.hypot(p.vx, p.vz)
  if (p.speed > 0.23) p.a += angle(p.a, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 9)
  if (p.speed > 0.6) {
    s.strokes += dt * (1.1 + p.speed * 0.47)
    if (s.strokes >= 1) {
      s.strokes %= 1
      emit('paddle')
    }
  }
  if (tow) {
    // The line tightens gradually and lets the buoy swing around turns.
    let u = s.person,
      dx = u.x - p.x,
      dz = u.z - p.z,
      m = Math.max(0.01, Math.hypot(dx, dz))
    if (m > 1.84) {
      u.x = p.x + (1.84 * dx) / m
      u.z = p.z + (1.84 * dz) / m
    } else if (m < 1.32) {
      u.x = p.x - 1.32 * sin(p.a)
      u.z = p.z - 1.32 * cos(p.a)
    }
    u.a += angle(u.a, Math.atan2(p.x - u.x, p.z - u.z)) * Math.min(1, dt * 7)
    if (dist(p, q) < 2.85) {
      comeAboard(s)
      return
    }
  } else {
    s.person.a = Math.atan2(p.x - s.person.x, p.z - s.person.z)
    if (dist(p, q) < 2.8) {
      if (!s.wasNear) {
        emit('ring')
        s.wasNear = true
      }
      if (s.pilot || s.boost > 0) {
        s.pilot = false
        s.boost = 0
        p.vx = p.vz = 0
      }
      if (dist(q, p) < 1.15) {
        const a = Math.atan2(p.x - q.x, p.z - q.z)
        p.x = q.x + 1.15 * sin(a)
        p.z = q.z + 1.15 * cos(a)
      }
    } else if (d > 3.3) s.wasNear = false
  }
  s.closeCall = 0
  for (const h of s.hazards) {
    if (h.off > 0) {
      h.off = Math.max(0, h.off - worldDt)
      continue
    }
    if (s.active) h.x += worldDt * h.v
    if (Math.abs(h.x) > 10 && h.v * h.x > 0) h.v *= -1
    const range = Math.hypot(Math.max(Math.abs(h.x - p.x) - h.w / 2, 0), h.z - p.z)
    if (range < 5.5) {
      s.closeCall = Math.max(s.closeCall, 1 - range / 5.5)
      if (!s.sawDebris && s.saved > 0) {
        s.sawDebris = true
        emit('say', s.saved === 2 ? 'Lek|Watch the current!' : 'Krit|Bark now, Mochi. Make a gap!', 3)
      }
    }
    if (range < 0.8) bump(s, h)
  }
}
