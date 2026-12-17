import { shore } from './route/riverbanks.js'
import { clamp, angle, dist } from './sim.js'
import { destination, stops, docking, grabRange, gameAction, canAnswer } from './flood.js'
const $ = (id) => document.getElementById(id)
function label(id, value) {
  const b = $(id),
    title = b.querySelector('span')
  if (title.textContent !== value) title.textContent = value
  if (b.getAttribute('aria-label') !== value) b.setAttribute('aria-label', value)
}
export function chapterUI(on) {
  document.body.classList.toggle('flood', on)
  $('wait').hidden = on
  $('protection').querySelector('span').textContent = on ? 'MOCHI' : 'KRIT'
  $('controls').innerHTML =
    '<b>W A S D</b> ' + (on ? 'Swim' : 'Move') + ' &nbsp; <b>Mouse</b> Look &nbsp; <b>M</b> Map'
  label('sense', on ? 'Listen' : 'Scent')
  label('bark', 'Bark')
  for (const el of ['timing', 'talk', 'hear', 'alert', 'bond']) $(el).hidden = true
  $('rescueCount').hidden = !on
  $('actions').classList.remove('pull')
  $('dash').classList.remove('lit', 'charged')
  $('pawkey').classList.remove('sleep', 'urgent')
  $('bark').classList.remove('answer')
  $('alert').style.background = ''
  $('direction').classList.remove('mint')
  $('direction').setAttribute('aria-label', on ? 'Face your target' : 'Face the route')
  $('radar').setAttribute('aria-label', on ? 'Open river map' : 'Open district map')
  $('actions').hidden = $('stick').hidden = $('controls').hidden = $('radar').hidden = false
  $('mission').hidden = false
}
export function waterGoal(s) {
  if (s.finish) return 'Everyone is aboard'
  if (s.phase === 'haul') return s.saved === 2 ? 'Lek is pulling you in' : 'Krit is pulling you in'
  if (s.phase === 'sail') return 'Next stop · ' + stops[s.saved].label
  if (s.phase === 'snag') return 'Free the tangled line'
  if (s.phase === 'tow') return 'Tow ' + stops[s.saved].name + (s.saved === 2 ? ' to the boat' : ' to Krit')
  if (grabRange(s)) return 'Grab the life ring'
  if (s.saved === 2) return 'Follow Krit’s whistle'
  return 'Reach ' + stops[s.saved].name + '’s life ring'
}
export function canalMap(s, yaw, large = false) {
  const size = large ? 800 : 320,
    c = $(large ? 'chart' : 'mini'),
    g = c.getContext('2d'),
    p = s.player
  if (c.width !== size) c.width = c.height = size
  let mid = size / 2
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#152325'
  g.fillRect(0, 0, size, size)
  g.translate(mid, mid)
  let scale = large ? 9 : 6.7
  g.scale(scale, scale)
  if (large) g.translate(0, 19)
  else {
    g.rotate(-yaw)
    g.translate(-p.x, -p.z)
  }
  g.fillStyle = '#21474f'
  g.beginPath()
  for (let side of [-1, 1]) for (let i = -64; i <= 64; i += 2) g.lineTo(i * side, shore(i * side, side))
  g.closePath()
  g.fill()
  g.fillStyle = '#305e63'
  g.fillRect(-10.44, -61.9, 20.88, 81)
  for (const side of [-1, 1]) {
    g.fillStyle = '#e7bb6c'
    for (let i = 0; i < 14; i++) g.fillRect(side * 10.66 - 0.24, 19 - i * 5.59, 0.48, 0.53)
    g.fillStyle = '#867755'
    g.fillRect(side < 0 ? -42 : 11, -19.6, 31, 3.2)
  }
  g.fillStyle = '#cca95b6b'
  g.fillRect(-11, -19, 22, 2)
  function disc(a, r, color, edge) {
    g.beginPath()
    g.arc(a.x, a.z, r, 0, Math.PI * 2)
    g.fillStyle = color
    g.fill()
    if (edge) {
      g.lineWidth = 0.31
      g.strokeStyle = edge
      g.stroke()
    }
  }
  for (let h of s.hazards)
    if (h.off <= 0) {
      g.fillStyle = '#ef6e46'
      g.fillRect(h.x - h.w / 2, h.z - 0.46, h.w, 0.92)
    }
  if (!docking(s)) {
    g.beginPath()
    g.strokeStyle = '#ffcc73'
    g.lineWidth = 0.28
    g.setLineDash([0.84, 0.84])
    const q = destination(s)
    g.moveTo(p.x, p.z)
    g.lineTo(q.x, q.z)
    g.stroke()
    g.setLineDash([])
    disc(s.person, 1, '#da6629', '#fff4de')
  }
  g.fillStyle = '#fed07a'
  g.fillRect(s.boat.x - 1.03, s.boat.z - 3, 2.06, 6)
  if (large) {
    g.font = '2.5px Label'
    g.textBaseline = 'middle'
    for (let [i, row] of stops.entries()) {
      g.fillStyle = s.saved > i ? '#91e2c0' : '#ffeabf'
      g.textAlign = 'left'
      g.fillText(row.label.toUpperCase(), -42, row.person.z - 1.5)
      g.font = '1.9px Mono'
      g.fillText(s.saved > i ? 'ABOARD' : row.name.toUpperCase(), -42, row.person.z + 1.5)
      g.font = '2.5px Label'
      if (i > s.saved) disc(row.person, 0.75, '#dca871')
    }
    g.fillStyle = '#ffeabf'
    g.fillText('N', -0.68, -60)
    g.fillText(s.saved === 2 ? 'BOAT' : 'KRIT', 18, s.boat.z)
  }
  g.translate(p.x, p.z)
  g.rotate(yaw)
  g.beginPath()
  g.moveTo(0, -1.52)
  g.lineTo(1.02, 1.02)
  g.lineTo(0, 0.64)
  g.lineTo(-1.02, 1.02)
  g.closePath()
  g.fillStyle = '#fff'
  g.fill()
}
export function riverHUD(s, world, yaw, touch, stamp, notice, presenting = false) {
  const p = s.player,
    q = destination(s),
    d = dist(p, q),
    quiet = docking(s) || s.fallen
  const near = grabRange(s),
    tow = s.phase === 'tow',
    snag = s.phase === 'snag',
    cue = canAnswer(s)
  const aim = angle(yaw, Math.atan2(q.x - p.x, p.z - q.z)),
    where = world.project(q, tow ? 2.35 : 1.3)
  let edge = Math.abs(aim) > 1.13 || where.x < 0.045 || where.x > 0.955 || where.behind
  const margin = Math.min(0.21, Math.max(0.07, 67 / innerWidth))
  const x = edge ? (aim < 0 ? margin : 1 - margin) : clamp(where.x, margin, 1 - margin)
  const y = edge ? 0.48 : clamp(where.y, 0.31, 0.57)
  $('talk').hidden = notice < stamp || s.fallen || s.finish || (s.phase === 'snag' && cue)
  $('mission').hidden = s.finish
  $('district').textContent = 'High Water  /  ' + (stops[s.saved]?.label || 'Bangkok')
  $('objective').textContent = waterGoal(s)
  $('follow').textContent = s.saved + ' / 3 SAFE'
  document.querySelectorAll('#protection i').forEach((v, i) => (v.style.opacity = i < s.hp ? 1 : 0.22))
  document.querySelectorAll('#rescueCount i').forEach((v, i) => {
    v.className = i < s.saved ? 'safe' : i === s.saved ? 'next' : ''
  })
  $('actions').hidden = $('stick').hidden = $('controls').hidden = $('radar').hidden = quiet
  $('direction').hidden = quiet || near || snag || d < 2.5
  $('direction').style.left = x * 100 + '%'
  $('direction').style.top = y * 100 + '%'
  $('direction').classList.toggle('mint', tow)
  $('meters').textContent = q.name + ' · ' + Math.ceil(d) + ' m'
  $('arrow').textContent = edge ? '➤' : '◆'
  $('arrow').style.transform = 'rotate(' + (edge ? aim - Math.PI / 2 : 0) + 'rad)'
  $('senseGlow').style.opacity = s.listening > 0 ? 0.54 : 0
  $('red').style.opacity = s.flash > 0 ? Math.min(0.83, s.flash) : s.closeCall * 0.19
  let name = gameAction(s)
  label('pawkey', name)
  label('dash', 'Dash')
  label('bark', cue ? 'Now!' : 'Bark')
  $('pawkey').classList.toggle('urgent', near || (snag && cue))
  $('pawkey').style.setProperty('--cool', '0%')
  $('bark').classList.toggle('answer', cue)
  for (let [k, n] of [
    ['sense', 6.55],
    ['bark', 1.55],
    ['dash', 2.7],
  ])
    $(k).style.setProperty('--cool', (100 * s.cd[k]) / n + '%')
  let msg = ''
  if (s.pupSave > 0 && !quiet && !snag && !cue) msg = 'Mali saved you!'
  else if (!quiet && !snag && !tow) {
    if (near) msg = touch ? 'Tap Grab to hook the ring' : 'R · Grab the life ring'
    else if (s.closeCall > 0.12) msg = touch ? 'Bark to clear debris!' : 'E · Bark to clear debris!'
    else if (!s.active)
      msg = touch ? 'Tap Swim or steer with the stick' : 'R · Swim to the ring    /    WASD · Steer'
    else if (s.listening > 0) msg = 'Follow the sound'
    else if (s.saved === 2 && s.pilot)
      msg = touch ? 'Tap Listen to slow the current' : 'F · Listen to slow the current'
  }
  if (presenting && !s.pupSave)
    msg = s.closeCall > 0.12 ? 'Debris in the current' : near ? 'The ring is within reach' : ''
  $('alert').hidden = !msg
  $('alert').textContent = msg
  $('alert').style.background = s.pupSave > 0 ? '#13544fed' : msg.includes('!') ? '#702614ed' : '#0c1d22d9'
  let bar = $('timing')
  bar.hidden = quiet || (!tow && !snag) || (s.pupSave > 0 && !cue)
  if (!bar.hidden) {
    bar.classList.toggle('open', cue)
    bar.classList.toggle('great', s.perfect > 0)
    const fill = cue ? s.cue / (s.relaxed ? 2.26 : 1.22) : 1 - clamp(s.beat / s.waitTime, 0, 1)
    $('tide').style.transform = 'scaleX(' + fill + ')'
    $('beat').textContent = cue
      ? touch
        ? 'Bark now!'
        : 'E · Bark now!'
      : s.perfect > 0
        ? s.saved === 2
          ? 'In sync · Lek pulls'
          : 'In sync · Krit pulls'
        : s.miss > 0
          ? 'Wait for Krit’s whistle'
          : snag
            ? 'Bark on the whistle'
            : s.pilot
              ? 'Wait for Krit’s whistle'
              : touch
                ? 'Tap Swim or bark on cue'
                : 'R · Swim or bark on cue'
    if (presenting && !s.perfect) $('beat').textContent = cue ? 'Two short notes' : 'Listening for Krit'
  }
}
