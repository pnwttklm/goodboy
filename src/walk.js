import {
  pawAction,
  crate,
  clear,
  make,
  tick,
  use,
  gate,
  dist,
  angle,
  sin,
  cos,
  route,
  blocks,
  target,
  clamp,
  stranger,
  holdUp,
  pickup,
} from './sim.js'
import { create } from './render.js'
import { ramp, box, node, sign, post, mix, PI } from './stage.js'
import { chapterUI } from './river-ui.js'
import { $, hide, action, display, touch as hasTouch } from './ui.js'
import { movement } from './lanes.js'

const firstSign = 35.23,
  lastSign = -50.45
function overhead(scene, x, z) {
  let pivot = node(scene, x, 1.99, z)
  for (const j of [-1, 1]) {
    post(scene, 0x66543b, x + j * 2.45, 1.68, z, 0.048, 3.36)
    post(scene, 0xa99e82, x + j * 1.85, 2.57, z, 0.023, 1.39)
  }
  box(scene, 0x8d724a, x, 3.24, z, 5.36, 0.075, 0.075)
  box(pivot, 0x343c42, 0, -0.3, 0, 4.16, 0.666, 0.107)
  sign(pivot, 'ท่าเรือ    ↑    PIER', '#184847', '#fce7b0', 0, -0.28, 0.061, 4.09, 0.566)
  for (let i = -10; i < 11; i++)
    box(pivot, i % 2 ? 0x151f2a : 0xe8ac41, i * 0.196, -0.637, 0, 0.196, 0.12, 0.136)
  return pivot
}
export function walkScene(g, data) {
  const before = g.id === 'street'
  const saved =
    data.checkpoint ||
    (!before ? { x: 0, z: 19.51, traffic: true, cell: -1, clock: 0, rescued: g.story.puppy } : null)
  const s = make(emit, saved)
  const world = create(s)
  const hanging = overhead(world.scene, 0.16, firstSign),
    underpass = overhead(world.scene, 3.49, lastSign)
  let stamp = 0,
    yaw = 0,
    pitch = 0,
    goal = null,
    path = [],
    lastPath = -1,
    routeTime = 0,
    autoYaw = null,
    notice = 0,
    completed = 0
  let signMet = !before || s.player.z < firstSign,
    ducked = false,
    lastSaved = s.lastCheck,
    touch = hasTouch()
  s.tugs = g.story.tugs || 0
  let signalSent = false
  s.duck = 0
  s.reduced = g.options.reduced
  world.signs = [hanging, underpass]
  const early = () =>
    before && !signMet && s.player.z <= 39.2 && s.player.z > firstSign - 0.52 && Math.abs(s.player.x) < 2.6
  const late = () =>
    !before &&
    s.cell >= 0 &&
    Math.abs(s.player.z - lastSign) < 4.2 &&
    Math.abs(s.player.x - 3.5) < 3.37 &&
    !s.scared
  function emit(kind, words, secs = 3.55) {
    if (kind === 'say') {
      g.say(words, secs)
      notice = stamp + secs
      return
    }
    let pan = 0
    if (words && typeof words === 'object') {
      let d = dist(words, s.player)
      if (d > 0.05)
        pan = clamp((((words.x - s.player.x) * cos(yaw) + (words.z - s.player.z) * sin(yaw)) / d) * 1.45, -1, 1)
    }
    if (kind !== 'win') g.fx(kind, pan)
    if (kind === 'win' || kind === 'fail') completed = stamp
  }
  function actionKey(name) {
    if (name === 'paw' && (early() || late())) {
      if (s.duck > 1.3) return
      if (!signalSent) {
        signalSent = true
        s.tugs++
        g.story.tugs = s.tugs
      }
      s.duck = 2.84
      g.fx('tugs')
      g.say(
        before ? 'Krit|Two tugs for head down? That’s our signal now.' : 'Krit|Two tugs. Head down. Got it.',
        2.89
      )
      return
    }
    if (name === 'dash' && s.linked && !s.wait && s.cd.dash <= 0 && s.sense <= 0 && !s.gripping && !s.scared)
      s.player.a = Math.PI - yaw
    use(s, name)
    routeTime = 0
    if (s.gripping) {
      autoYaw = 0
      pitch = 0
    }
  }
  function objective() {
    if (s.scared) return 'Listen to Krit’s whistle'
    if (s.gripping) return s.pull > 0 ? 'Pull the strap · ' + Math.floor(s.pull * 100) + '%' : 'Free the puppy'
    if (s.release > 0) return 'Mali joined the family'
    if (s.run > 0) return 'Run together'
    if (s.wag > 0) return s.linked ? 'Leash charged' : 'Reassure Krit'
    if (!s.wait && target(s).name === 'Puppy') return 'Follow the whimper'
    if (s.wait && s.halo > 0) return 'Wait · ' + Math.ceil(s.halo) + ' s'
    if (s.wait) return 'Call Krit when the way is clear'
    if (s.cell >= 0) return dist(s.player, gate) < 4.5 ? 'Stay close to Krit' : 'Follow the bells to the pier'
    if (!s.traffic) return 'Cross the avenue with Krit'
    return 'Fetch a battery · Market or clinic'
  }
  function getPath() {
    let p = s.player,
      q = target(s)
    if (!goal || goal.name !== q.name || dist(q, goal) > 1.5 || stamp >= routeTime) {
      goal = q
      path = route(p, goal)
      routeTime = stamp + 0.68
    }
    while (path.length > 1 && (dist(p, path[0]) < 0.25 || (dist(p, path[0]) < 1.45 && clear(p, path[1], 0.38))))
      path.shift()
  }
  function drawMap(large = false) {
    let c = $(large ? 'chart' : 'mini'),
      size = large ? 800 : 300
    if (c.width !== size || c.height !== size) c.width = c.height = size
    let g = c.getContext('2d'),
      p = s.player
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#36413c'
    g.fillRect(0, 0, size, size)
    g.translate(size * 0.5, size * 0.5)
    let scale = large ? 5 : 3.6
    g.scale(scale, scale)
    if (large) g.translate(0, 4)
    else {
      g.rotate(-yaw)
      g.translate(-p.x, -p.z)
    }
    for (let b of blocks) {
      g.fillStyle = '#141e1f'
      g.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
      g.strokeStyle = '#82877b77'
      g.lineWidth = 0.28
      g.strokeRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
    }
    g.fillStyle = '#b760353d'
    g.fillRect(-74, 24, 148, 4)
    g.beginPath()
    g.moveTo(p.x, p.z)
    for (let v of path) g.lineTo(v.x, v.z)
    g.strokeStyle = '#ffbb4f'
    g.lineWidth = 0.91
    g.setLineDash([1.6, 1.3])
    g.stroke()
    g.setLineDash([])
    function marker(q, col, r = 1.6) {
      g.beginPath()
      g.arc(q.x, q.z, r, 0, Math.PI * 2)
      g.fillStyle = col
      g.fill()
    }
    for (let v of [s.aid ? null : stranger, s.robbery ? null : holdUp])
      if (v) {
        g.fillStyle = '#8cdedb'
        g.fillRect(v.x - 1.8, v.z - 0.56, 3.6, 1.12)
        g.fillRect(v.x - 0.56, v.z - 1.8, 1.12, 3.6)
      }
    if (s.cell < 0) for (let b of pickup) marker(b, '#ffbb46', 1.6)
    marker(gate, s.cell < 0 ? '#c5baa5' : '#ffba42', 2)
    for (let d of s.crowd) if (d.alarm || s.sense > 0) marker(d, '#ff6b50', 1.1)
    if (large) {
      g.textAlign = 'center'
      g.font = '3.8px Label'
      g.fillStyle = '#efe8ce'
      for (let [label, x, z] of [
        ['TEMPLE', 18, -53],
        ['CLINIC', 18, -21],
        ['MARKET', -18, -21],
        ['STATION', -18, 11],
        ['START', 17, 43],
        ['N', 0, -73],
      ])
        g.fillText(label, x, z)
    }
    if (!s.rescued) marker(crate, '#84f9ce', 1.45)
    else marker(s.puppy, '#84f9ce', 1.23)
    if (s.heard) {
      const a = s.heard,
        f = large ? 1 : Math.min(1, 34 / Math.max(0.2, a.d))
      g.strokeStyle = '#a4ffe5'
      g.lineWidth = 0.68
      g.beginPath()
      g.arc(p.x + (a.x - p.x) * f, p.z + (a.z - p.z) * f, 2.25 + ((stamp * 2.8) % 2.6), 0, Math.PI * 2)
      g.stroke()
    }
    if (s.echo > 0) marker(s.decoy, '#56f7ff', 1.7)
    marker(s.krit, s.halo > 0 ? '#56f7ff' : '#ee7b5e', 1.51)
    g.translate(p.x, p.z)
    g.rotate(yaw)
    g.beginPath()
    g.moveTo(0, -3.5)
    g.lineTo(2.7, 2.2)
    g.lineTo(0, 1.25)
    g.lineTo(-2.7, 2.2)
    g.closePath()
    g.fillStyle = '#fff'
    g.fill()
  }
  function hud() {
    touch = hasTouch()
    let p = s.player
    $('district').textContent =
      p.z < -39
        ? 'Wat Arun Noi'
        : p.x < -8
          ? 'Old Market'
          : p.x > 8
            ? 'Clinic district'
            : p.z > 28
              ? 'Saphan Lek'
              : 'Station road'
    $('objective').textContent = objective()
    const quiet = s.scared || s.finish,
      closeup = s.gripping || s.wag > 0 || s.release > 0
    const what = pawAction(s),
      isWag = what === 'Wag'
    const linked = s.linked && !s.wait && dist(p, s.krit) < 3.4 && s.sense <= 0
    let paw = $('pawkey'),
      sleep = isWag && s.rest > 0
    paw.querySelector('span').textContent = sleep ? 'Wag ' + Math.ceil(s.rest) : what
    paw.setAttribute('aria-label', what)
    paw.classList.toggle('urgent', what === 'Bite' || s.gripping || s.scared)
    paw.classList.toggle('sleep', sleep)
    paw.style.setProperty('--cool', (s.gripping ? s.pull * 100 : sleep ? s.rest * 10 : 0) + '%')
    $('actions').classList.toggle('pull', s.gripping)
    let listen = s.heard && !quiet && !closeup && !s.fallen
    hide('hear', !listen)
    if (listen) {
      let a = s.heard,
        bearing = angle(yaw, Math.atan2(a.x - p.x, p.z - a.z))
      const dirs = [
        'ahead',
        'ahead right',
        'right',
        'behind right',
        'behind',
        'behind left',
        'left',
        'ahead left',
      ]
      $('bearing').textContent =
        a.label +
        ' · ' +
        dirs[(Math.round((bearing * 4) / Math.PI) + 8) % 8] +
        ' · ' +
        Math.max(1, Math.round(a.d)) +
        ' m'
    }
    hide('bond', !(s.wag > 0 && s.care && !s.release))
    if (!$('bond').hidden) {
      const loc = world.project(p, 1.13)
      $('bond').style.left = clamp(loc.x, 0.14, 0.86) * 100 + '%'
      $('bond').style.top = clamp(loc.y, 0.22, 0.68) * 100 + '%'
    }
    $('direction').classList.toggle('mint', goal.name === 'Puppy')
    hide('talk', notice < stamp || s.finish)
    hide('direction', quiet || s.fallen || closeup)
    $('follow').textContent = s.wait
      ? 'WAITING'
      : dist(p, s.krit) > 4
        ? 'CATCHING UP'
        : linked
          ? 'LEASH READY'
          : s.rescued
            ? 'WITH MALI'
            : 'WITH YOU'
    document.querySelectorAll('#protection i').forEach((n, i) => (n.style.opacity = i < s.hp ? 1 : 0.22))
    let call = s.wait || s.scared,
      combo = s.sense > 0 && !s.echo
    $('wait').querySelector('span').textContent = call ? 'Call' : 'Wait'
    $('wait').setAttribute('aria-label', call ? 'Call' : 'Wait')
    $('dash').querySelector('span').textContent = combo ? 'Echo' : linked || s.run > 0 ? 'Sprint' : 'Dash'
    $('dash').classList.toggle('lit', combo)
    $('dash').classList.toggle('charged', linked || s.run > 0)
    $('wait').classList.toggle('lit', s.halo > 0)
    $('dash').setAttribute(
      'aria-label',
      combo ? 'Dash and project an echo' : linked || s.run > 0 ? 'Sprint with Krit' : 'Dash'
    )
    for (let [k, n] of [
      ['sense', 7],
      ['bark', 3.2],
      ['dash', 2.35],
    ])
      $(k).style.setProperty('--cool', Math.min(100, (100 * s.cd[k]) / n) + '%')
    $('red').style.opacity =
      s.flash > 0 ? Math.min(0.65, s.flash) * (0.75 + 0.25 * sin(stamp * 7)) : s.danger * 0.47 || 0
    $('senseGlow').style.opacity = s.sense > 0 ? 0.9 : 0
    let msg = ''
    if (s.scared) msg = touch ? 'Tap Nuzzle to lean into Krit' : 'R · Nuzzle Krit'
    else if (s.gripping)
      msg = s.tug ? 'Keep pulling…' : touch ? 'Back up or tap Pull' : 'Back up or press R to pull'
    else if (s.release > 0) msg = 'Mali will answer your bark'
    else if (what === 'Bite') msg = touch ? 'Tap Bite to grab the red loop' : 'R · Bite the red loop'
    else if (s.wag > 0) msg = s.linked ? 'Gold leash · Sprint ready' : 'Krit reaches down to pet you'
    else if (s.run > 0) msg = 'Together · Wait to stop'
    else if (!s.ready) msg = touch ? 'Use the stick to follow the prints' : 'WASD · Follow the paw prints'
    else if (goal.name === 'Puppy')
      msg =
        s.sense > 0 || s.cd.sense > 0
          ? 'Follow the mint paw prints'
          : touch
            ? 'Tap Scent to track the puppy'
            : 'F · Track the puppy’s scent'
    else if (s.wait) msg = touch ? 'Krit is waiting · Tap Call' : 'Krit is waiting · Space to call'
    else if (!s.robbery && dist(p, holdUp) < 8.7)
      msg = combo ? 'Use Echo to distract the thief' : 'Bark or use Scent + Dash'
    else if (!s.aid && dist(p, stranger) < 8.7) msg = 'Bark to call the volunteer'
    else if ((!s.traffic || p.z > 23) && Math.abs(p.z - 26) < 8 && s.cars.some((c) => c.stop > 0))
      msg = 'Car stopped · Cross now'
    else if ((!s.traffic || p.z > 23) && Math.abs(p.z - 26) < 9 && s.trafficNear > 0.08)
      msg = touch ? 'Traffic! Tap Bark' : 'Traffic! Press E to bark'
    else if (s.rescued && p.z > 34 && isWag && !s.rest && !s.linked && !s.wagCount)
      msg = touch ? 'Tap Wag to charge the leash' : 'R · Wag to charge the leash'
    else if (linked && p.z > 24 && p.z < 44)
      msg = touch ? 'Tap Sprint to run together' : 'Shift · Run together on the gold leash'
    else if (combo && s.cd.dash <= 0) msg = touch ? 'Tap Echo to lure the infected' : 'Shift · Project a decoy'
    else if (s.danger > 0.44) msg = touch ? 'The infected! Tap Bark' : 'The infected! Press E to bark'
    else if (s.traffic && s.cell < 0 && s.sense === 0)
      msg = touch ? 'Tap Scent to find a route' : 'F · Follow the scent trail'
    if (
      listen &&
      msg &&
      !linked &&
      !s.wait &&
      what !== 'Bite' &&
      s.ready &&
      s.danger < 0.44 &&
      !msg.includes('!') &&
      goal.name !== 'Puppy' &&
      (!s.rescued || p.z <= 34)
    )
      msg = ''
    $('alert').textContent = msg
    $('alert').style.background = msg.includes('!') ? '#712815ed' : '#19201fd9'
    hide('alert', !msg || (quiet && !s.scared))
    if ((early() || late()) && s.duck <= 0 && !s.scared) {
      action('pawkey', 'Tug ×2', true)
      display('alert', touch ? 'Low sign! Tap Tug ×2' : 'Low sign! R · Give two tugs')
    } else $('pawkey').classList.remove('hot')
    let q = path[0] || goal,
      where = world.project(q, 2.2),
      x = clamp(where.x, 0.08, 0.92),
      y = clamp(where.y, 0.26, 0.66)
    let delta = angle(yaw, Math.atan2(q.x - p.x, p.z - q.z)),
      edge = where.behind || Math.abs(delta) > 1.18 || where.x < 0.04 || where.x > 0.96
    if (edge) {
      x = delta > 0 ? 0.91 : 0.09
      y = 0.47
    }
    let margin = Math.min(0.22, 65 / innerWidth)
    x = clamp(x, margin, 1 - margin)
    if (!edge && goal.name === 'Puppy') y = Math.max(y, 0.365)
    $('direction').style.left = x * 100 + '%'
    $('direction').style.top = y * 100 + '%'
    $('arrow').textContent = edge ? '➤' : '◆'
    $('arrow').style.transform = 'rotate(' + (edge ? delta - Math.PI / 2 : 0) + 'rad)'
    $('meters').textContent = (goal.name || 'Goal') + ' · ' + Math.ceil(dist(p, goal)) + ' m'
    if (stamp - lastPath > 0.083) {
      drawMap()
      lastPath = stamp
    }
  }
  function begin() {
    s.shot = s.kritPose = s.dogPose = null
    chapterUI(false)
    hide('listen')
    for (let id of ['pawkey', 'bark', 'dash', 'sense', 'wait']) hide(id, false)
    getPath()
    if (!saved) emit('say', 'Krit|Hear that? A puppy, by the taxi.', 3.5)
    else if (!before && s.cell < 0) emit('say', 'Krit|Find a radio battery. Market left, clinic right.', 5.15)
    else emit('say', 'Krit|I’m with you.', 2)
  }
  function start() {
    g.score('shift')
    if (!before || saved || g.retry) {
      begin()
      return
    }
    g.film(
      9.54,
      ['03   /   SAPHAN LEK   •   13:06', 'Listen'],
      [
        [0.8, null, 'horn'],
        [2.42, 'Krit|I never taught you to guide me.'],
        [5.51, 'Krit|Guess it’s my turn to learn.'],
        [8.19, null, 'whimper'],
      ],
      (t, dt) => {
        const f = g.options.reduced ? 0.72 : ramp(0, 6.4, t)
        s.shot =
          t < 5.38
            ? [mix(2.1, -0.4, f), mix(5.2, 1.89, f), mix(53.63, 51.43, f), -0.52, 1.28, 40, 56]
            : [-2.7, 1.16, 46.87, -0.42, 0.77, 48.2, 38]
        s.dogPose = t > 7.73 ? 'listen' : 'idle'
        world.draw(s, dt, 0, 0, [])
      },
      begin
    )
  }
  function bump() {
    signMet = true
    const p = s.player,
      h = s.krit
    p.speed = h.speed = 0
    p.x = -0.48
    p.z = 34.13
    p.a = 0
    h.x = 0.41
    h.z = 35.65
    h.a = PI
    s.trace = []
    s.wag = s.run = s.sense = s.boost = 0
    s.wait = false
    g.film(
      9.45,
      null,
      [
        [0, null, 'hit'],
        [0.44, 'Krit|Ow! Mochi, watch where you’re going!'],
        [3.69, 'Krit|…Sorry. You walked right under it, didn’t you?'],
        [6.84, 'Krit|Two tugs for anything over my head. Deal?', 'tugs'],
      ],
      (t, dt) => {
        hanging.rotation.x = 0.86 * sin(6 * t) * Math.exp(-1.21 * t)
        s.kritPose = t < 2.74 ? 'weak' : 'comfort'
        s.dogPose = t < 3.91 ? 'fear' : t < 7.52 ? 'listen' : 'wag'
        s.shot = t < 3.36 ? [-2.24, 1.18, 33.27, 0.3, 1.12, 35.44, 47] : [2.28, 1.09, 34.15, 0, 0.84, 34.91, 41]
        world.draw(s, dt, 0, 0, [])
      },
      () => {
        s.kritPose = s.dogPose = s.shot = null
        h.z = 34.91
        h.a = p.a = PI
        s.duck = 1.29
        hanging.rotation.x = 0
        s.inv = 2
        yaw = 0
        emit('say', 'Krit|All right. Your lead.', 2.1)
      }
    )
  }
  function focus() {
    if (path[0]) {
      const p = s.player,
        q = path[0]
      autoYaw = Math.atan2(q.x - p.x, p.z - q.z)
      pitch = 0
    }
  }
  function update(dt, move) {
    stamp += dt
    s.reduced = g.options.reduced
    if (autoYaw != null) {
      const diff = angle(yaw, autoYaw)
      yaw += diff * Math.min(1, dt * 11)
      if (Math.abs(diff) < 0.012) autoYaw = null
    }
    if (!s.gripping) yaw += move.turn * dt * 2.1
    const [x, z] = movement(move, yaw)
    for (let t = dt; t > 0.000001; t -= 1 / 60) {
      const small = Math.min(t, 1 / 60)
      s.duck = Math.max(0, s.duck - small)
      tick(s, small, x, z)
      if (before && s.traffic) break
    }
    if (s.rescued) g.story.puppy = true
    if (s.aid) g.story.aid = true
    if (s.robbery) g.story.robbery = true
    if (before && !signMet && s.krit.z < firstSign + 0.48) {
      signMet = true
      if (Math.abs(s.krit.x - 0.15) < 2.21 && s.duck <= 0 && !s.wait) {
        bump()
        return
      }
    }
    if (!before && !ducked && Math.abs(s.krit.z - lastSign) < 0.42 && Math.abs(s.krit.x - 3.49) < 2.1) {
      ducked = true
      if (!s.duck) {
        s.duck = 1.61
        underpass.rotation.x = 0.26
        g.fx('hit')
        emit('say', 'Krit|Another sign! Two tugs, remember?')
        if (s.hp > 1 && !g.options.relaxed) s.hp--
      } else emit('say', 'Krit|You remembered. Good boy.')
    }
    underpass.rotation.x *= Math.exp(-dt * 3)
    if (s.lastCheck !== lastSaved) {
      lastSaved = s.lastCheck
      if (before && s.traffic) {
        g.story.street = lastSaved
        g.enter('memory')
        return
      }
      g.remember(g.id, { checkpoint: lastSaved })
    }
    g.ambience(dt, s.player.speed, s.danger || 0, s.trafficNear || 0, dist(s.player, gate) < 23)
    g.score(s.danger > 0.26 ? 'chase' : s.cell >= 0 ? 'river' : 'shift')
    getPath()
    world.draw(s, dt, yaw, pitch, path, world.signs)
    hud()
    if (s.finish && stamp - completed > 1.48) {
      g.story.route = s.cell === 0 ? 'market' : 'clinic'
      g.story.bumps += s.hits
      g.enter('pier')
    } else if (s.fallen && stamp - completed > 0.75)
      g.fail(
        'A moment to breathe',
        'Bark to scatter the infected, or use Scent followed by Dash to lure them away with an echo. Wag beside Krit to restore a life.'
      )
  }
  return {
    s,
    view: world,
    start,
    update,
    action: actionKey,
    focus,
    drag(dx, dy) {
      if (s.gripping || s.release > 1.7) return
      autoYaw = null
      yaw -= dx * 0.0067
      pitch = clamp(pitch - dy * 0.007, -0.73, 1.98)
    },
    keys(k) {
      if (k === 'KeyQ') {
        focus()
        return true
      }
    },
    map() {
      drawMap(true)
    },
    mapKey: '<p>Gold marks your route. Mint marks the puppy. Blue crosses are people you can help.</p>',
    help: '<p><b>WASD</b> Move. <b>Drag</b> or Z/C to look. <b>Q</b> or tap the diamond to face your route. <b>M</b> Map.</p><p><b>R</b> Wag beside Krit to heal and charge a shared sprint. Near a low sign, tug twice. Near a puppy, bite the strap, then pull with R or back up.</p><p><b>F</b> Follow paw prints in slow motion. <b>Shift</b> Dash, sprint on a gold lead, or project an echo during Scent.</p><p><b>E</b> Bark to stop cars, scatter infected or help people. <b>Space</b> Have Krit wait under a short shield. Press again to call him.</p>',
  }
}
