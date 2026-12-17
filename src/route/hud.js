import { $, action, display, hide, text, html, goal, life, touch } from '../ui.js'
import { PI, clamp } from '../math.js'
import { gap } from './paths.js'
import { inStrikeZone } from './keeper.js'
import { cools } from './run.js'
import { prototypes, dashRecovery, relayDuration } from './gear.js'

export function map(s, yaw, full = false, line = []) {
  const canvas = $(full ? 'chart' : 'mini'),
    ctx = canvas.getContext('2d')
  const { plan, player: p, krit: k } = s
  const [x0, z0, x1, z1] = plan.bounds
  const top = s.id === 'cloud' && p.z < -59
  const min = top ? -86 : s.id === 'cloud' ? -55 : z0,
    max = top ? -63 : z1
  const W = full ? 720 : 240,
    H = full ? Math.max(450, Math.min(910, Math.round((max - min) * 17))) : 240
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  ctx.fillStyle = '#0d2028'
  ctx.fillRect(0, 0, W, H)
  ctx.save()
  ctx.translate(W / 2, H / 2)
  const scale = full ? Math.min((W - 106) / (x1 - x0), (H - 96) / (max - min)) : s.id === 'field' ? 5 : 6.98
  if (!full) ctx.rotate(-yaw)
  ctx.scale(scale, scale)
  ctx.translate(full ? -(x0 + x1) / 2 : -p.x, full ? -(min + max) / 2 : -p.z)
  ctx.fillStyle = '#254046'
  ctx.fillRect(x0, min, x1 - x0, max - min)
  const dot = (p, c, r) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(p.x, p.z, r, 0, 2 * PI)
    ctx.fill()
  }
  const stroke = (pts, c, w) => {
    if (!pts.length) return
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.beginPath()
    for (const p of pts) ctx.lineTo(p.x, p.z)
    ctx.stroke()
  }
  for (const b of s.blocks) {
    if (b.z < min - 1 || b.z > max + 1 || b.kind === 'edge') continue
    ctx.fillStyle =
      {
        tree: '#436655',
        water: '#348998',
        garden: '#467663',
        bell: '#e3b961',
        traffic: '#dfa478',
        vehicle: '#667d80',
        lift: '#b5aa8b',
      }[b.kind] || '#527072'
    ctx.fillRect(b.x - b.w * 0.5, b.z - b.d * 0.5, b.w, b.d)
  }
  if (s.id === 'park' && s.phase === 'fetch') dot(s.ball, '#ff895f', 0.84)
  if (full && s.id === 'siam') stroke([s.player, ...s.plan.links, s.plan.end], '#a1c8bb77', 0.3)
  if (s.sense > 0) stroke(line, '#ffc750', 0.2)
  for (const h of s.enemies) {
    dot(
      h,
      h.mode === 'hunt' && h.focus === 'beacon'
        ? '#91eedc'
        : h.mode === 'hunt' || h.mode === 'swing'
          ? '#ff574b'
          : '#d88b70',
      full ? 0.54 : 0.68
    )
  }
  if (s.boss && s.phase !== 'home') dot(s.boss, '#ff4d39', 1.12)
  if (top) for (const item of prototypes) dot(item, item.key === s.story.gear ? '#ffbf4c' : '#90eed1', 0.62)
  if (s.beacon) {
    const ring = (s.beacon.age + 0.15) % 0.93
    ctx.strokeStyle = '#ff7a68'
    ctx.lineWidth = 0.27
    ctx.beginPath()
    ctx.arc(s.beacon.x, s.beacon.z, 0.93 + ring * 4.2, 0, 2 * PI)
    ctx.stroke()
    dot(s.beacon, '#ff243f', 0.91)
  }
  const target = s.goal[1]
  dot(target, '#ffbf4c', 1.01)
  if (!(s.id === 'cloud' && top)) dot(k, '#87f6d1', full ? 0.67 : 1.15)
  for (const [label, v] of plan.spots) {
    if (v.z < min || v.z > max || label === 'Bell') continue
    if (label === 'Mali' && s.story.puppy) continue
    dot(v, '#ffe6ab', 0.54)
    if (full) {
      ctx.save()
      ctx.translate(v.x, v.z)
      ctx.scale(1 / scale, 1 / scale)
      ctx.font = '23px Label, sans-serif'
      ctx.fillStyle = '#ffedc2'
      ctx.textAlign = 'center'
      ctx.shadowColor = '#040809'
      ctx.shadowBlur = 5
      ctx.fillText(label, 0, -17)
      ctx.restore()
    }
  }
  ctx.save()
  ctx.translate(p.x, p.z)
  ctx.rotate(yaw)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(0, -1.93)
  ctx.lineTo(1.26, 1.08)
  ctx.lineTo(0, 0.56)
  ctx.lineTo(-1.26, 1.08)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.restore()
  if (full) {
    ctx.fillStyle = '#99cac1'
    ctx.font = '19px Label, sans-serif'
    ctx.fillText('N ↑', 18, 31)
  }
}

export const controls = {
  motorway:
    '<p><b>F</b> follows the route. <b>Q</b> faces the next corner. Try <b>X</b> to tread quietly. Free Mali beside the taxi with <b>R</b>. Wait for the crossing to clear.</p>',
  cloud:
    '<p>Use <b>R</b> or <b>Space</b> in the 5F food hall to unclip. <b>F</b> follows jasmine up to the jam room and the whistle back. The shop on the right has extra supplies. Use <b>R</b> by the counter, lift doors, guidebook and Krit. A volunteer radio is clipped to the book. Upstairs you can borrow one K9 prototype. Use <b>R</b> by a green stand to equip it or swap before you leave.</p>',
  siam: '<p><b>X</b> toggles quiet steps. <b>Space</b> asks Krit to wait or follow. Calling from far away makes a noise. Return to his side to reclip quietly. <b>B</b> sets off a red flare to one side. Run when the crowd turns. The service lane on the left offers a quiet way through. <b>E</b> draws attention to you and startles anyone close. <b>T</b> uses a treat. Reach the far exit together.</p>',
  yaowarat:
    '<p>When the glass breaks, <b>E</b> scares off the thieves. The shopkeeper gives you a treat to restore health in the next fight. Follow the lights to Dao. Press <b>R</b> at the tuk-tuk to watch her dashcam clip.</p>',
  field:
    '<p>At a gold bell, bark with <b>E</b>. Tap <b>Shift</b> to sidestep or steer the dash with <b>WASD</b>. Find another bell. With the pack, run out of the red circle, watch for a return charge and bark on gold.</p>',
}
export function routeHud(g, s, view, cam, fx) {
  const { id, plan } = s,
    field = id === 'field',
    sound = !!s.enemies.length
  let last = -1
  function init() {
    document.body.classList.add('district-view')
    if (field) document.body.classList.add('field-view')
    for (const id of ['radar', 'stick', 'mission', 'actions']) hide(id, false)
    text('district', plan.district)
    html('controls', '<b>WASD</b> Move &nbsp; <b>Mouse</b> Look &nbsp; <b>M</b> Map')
  }
  function draw() {
    const { player: p, phase, krit: k, near } = s
    const { time: t, active } = s
    const atBell = phase === 'lure' && gap(s.goal[1], p) < 3.31
    const home = phase === 'home'
    const supplies = s.story.beacons || s.story.treats
    const soundMeter = sound || (field && active && !home)
    hide('resonance', !soundMeter)
    hide('protection', !soundMeter)
    hide('radar', !active)
    hide('stick', !active)
    hide('controls', !active)
    hide('kit', !(sound || (supplies && field && active && !home)))
    hide('bond', s.heart <= 0)
    text('objective', s.title)
    if (id === 'cloud')
      text(
        'district',
        phase === 'up' || phase === 'down'
          ? 'Cloud 11   /   7F    ·    Game Jam'
          : 'Cloud 11   /   5F    ·    theCOMMONS'
      )
    if (soundMeter) {
      life(
        s.hp,
        field ? 'MOCHI' : 'BOND',
        field ? '' : s.wait ? 'Waiting' : s.recalling ? 'Coming' : 'Together'
      )
      let label, c
      if (sound) {
        label =
          s.chasing > 0
            ? s.chasing + ' alert'
            : s.diverted
              ? s.diverted + ' distracted'
              : s.quiet
                ? s.story.gear === 'pads'
                  ? 'Padded steps'
                  : 'Quiet steps'
                : s.noise
                  ? 'Footsteps'
                  : 'Listening'
        c = clamp(s.noise / 14)
      } else {
        const b = s.boss,
          lure = phase === 'lure'
        const count = lure ? s.bells : s.strikes
        const goal = lure ? s.need : s.winCount
        const strike = b.move === 'brace' || b.move === 'charge'
        const tag = strike
          ? b.attack === 'drop'
            ? 'Flying knee'
            : b.followUp
              ? 'Return charge'
              : 'Rush'
          : s.open
            ? 'Counter'
            : b.move === 'rally'
              ? 'Pack strike'
              : (lure ? 'Bells ' : 'Pack ') + count + ' / ' + goal
        label = 'Muay Kai  ·  ' + tag
        c =
          b.move === 'brace'
            ? 1 - clamp(b.timer / b.duration)
            : b.move === 'charge'
              ? 1
              : s.open
                ? clamp(s.open / b.duration)
                : 0
        const bar = $('segments')
        if (bar.childElementCount !== goal)
          bar.replaceChildren(...Array.from({ length: goal }, () => document.createElement('i')))
        for (let i = 0; i < goal; i++) bar.children[i].classList.toggle('lit', i < count)
      }
      text('phaseLabel', label)
      $('measure').firstElementChild.style.width = c * 100 + '%'
      $('resonance').className =
        s.open || s.rally || (s.diverted && !s.chasing)
          ? 'ready'
          : s.chasing > 0 || s.boss?.move === 'brace' || s.boss?.move === 'charge'
            ? 'risk'
            : ''
    }
    const [name, target] = s.goal
    const d = gap(p, target)
    let label = name,
      pt = target,
      highlight = false
    if (near && near[0] !== 'gear') {
      label = near[1]
      highlight = true
      pt = near[0] === 'shop' ? plan.shop : near[0] === 'puppy' ? plan.taxi : target
    } else if (id === 'motorway' && !s.rescued && gap(p, plan.taxi) < 10.3) {
      label = 'Mali'
      pt = plan.taxi
      highlight = true
    } else if (id === 'cloud' && s.wait && !s.story.shop && gap(p, plan.shop) < 6.5) {
      label = 'Supplies'
      pt = plan.shop
      highlight = true
    }
    const distance = gap(p, pt)
    const showGoal =
      active &&
      !s.nearRaid &&
      near?.[0] !== 'gear' &&
      phase !== 'pack' &&
      !(field && ['brace', 'charge', 'stun'].includes(s.boss.move))
    goal(
      showGoal ? view.project(pt, s.height(pt.x, pt.z) + (distance < 2.7 ? 1.43 : field ? 3.42 : 2.28)) : null,
      label,
      near ? null : distance,
      highlight
    )
    action(
      'pawkey',
      near ? near[1] : !field && gap(k, p) < 2.54 ? 'Wag' : '',
      !!near,
      false,
      s.cools.paw / 2.46
    )
    action('wait', sound ? (s.wait ? 'Call' : 'Wait') : '', s.wait, false, s.cools.wait / cools.wait)
    action(
      'sense',
      !field ? 'Scent' : '',
      id === 'cloud' && s.wait && !s.sense,
      false,
      s.cools.sense / cools.sense
    )
    action('listen', active && !field ? 'Face' : '', false)
    action(
      'dash',
      active && !home ? (s.story.gear === 'dash' ? 'Quick dash' : 'Dash') : '',
      s.boss?.move === 'brace',
      false,
      s.cools.dash / dashRecovery(s)
    )
    action(
      'bark',
      phase === 'amulet' || home ? '' : phase === 'answer' ? 'Call' : phase === 'pack' ? 'Rally' : 'Bark',
      atBell || phase === 'answer' || s.open > 0 || s.nearRaid,
      false,
      s.cools.bark / cools.bark
    )
    action(
      'softwalk',
      sound ? (s.story.gear === 'pads' ? 'Pads' : s.quiet ? 'Soft paws' : 'Quiet') : '',
      s.quiet
    )
    action(
      'beacon',
      (phase === 'lure' || id === 'siam') && s.story.beacons !== undefined
        ? (s.story.gear === 'drone' ? 'Drone ×' : 'Flare ×') + s.story.beacons
        : '',
      id === 'siam' && s.cools.beacon <= 0 && s.story.beacons > 0,
      !s.story.beacons,
      s.cools.beacon / (s.story.gear === 'drone' ? relayDuration + 0.1 : cools.beacon)
    )
    action('biscuit', s.story.treats ? 'Treat' : '', s.hp < 2, s.hp >= 3)
    let info = s.infoTime > 0 ? s.alert : ''
    if (near?.[0] === 'gear')
      info = (touch() ? 'Tap ' : 'R  ·  ') + (s.story.gear ? 'Swap' : 'Borrow') + '   /   ' + near[2].label
    else if (near && s.active) info = (touch() ? 'Tap ' : 'R  ·  ') + near[1]
    else if (sound && s.wait && d < 6 && name !== 'Krit') info = 'Call Krit to you'
    else if (s.gripping) info = 'Pull…'
    else if (!info) {
      if (id === 'motorway' && p.z < -19 && p.z > -22.7 && Math.abs(p.x - s.car.x) < 10)
        info = 'Watch the crossing'
      else if (id === 'cloud' && s.wait && !s.sense && s.time > 4)
        info = touch() ? 'Tap Scent for the trail' : 'F  ·  Follow the trail'
      else if (id === 'siam' && s.beacon && s.beacon.age > 0.7 && s.diverted)
        info =
          (s.beacon.drone ? 'Flare rover' : 'Red flare') +
          '   ·   ' +
          Math.ceil(s.beacon.life - s.beacon.age) +
          's'
      else if (id === 'siam' && s.story.beacons && s.cools.beacon <= 0 && !s.wait && p.x > -15 && p.z > -26)
        info = g.presenter
          ? 'They follow sound'
          : (touch() ? 'Tap Flare' : 'B   ·   Red flare') + '   /   Draw them away'
      else if (id === 'siam' && t < 6) info = 'Quiet route   /   Service lane left'
      else if (sound && s.chasing > 0 && s.nearest < 3 && !s.quiet) info = 'They heard you'
      else if (id === 'motorway' && t < 5) info = 'Watch their heads turn'
      else if (s.nearRaid)
        info = g.presenter ? 'The gold shop' : touch() ? 'Tap Bark to stop them' : 'E   ·   Bark to stop them'
      else if (field && !active) info = phase === 'amulet' ? 'Bow to the amulet' : 'Let him hear you'
      else if (atBell && s.boss.move !== 'brace')
        info = touch() ? 'Tap Bark by the bell' : 'E  ·  Bark by the bell'
    }
    if (g.presenter) {
      // Discovery, danger and feedback stay on screen. The controls
      // come back on the first frame after manual takeover.
      if (id === 'cloud') info = ''
      else if (field) info = s.pain > 0.37 ? 'Mochi stumbled' : ''
      else if (id === 'motorway')
        info = s.gripping ? 'The latch is stuck' : s.chasing ? 'They heard the leash' : ''
      else if (id === 'yaowarat' && near) info = ''
      else if (id === 'siam' && !s.beacon) info = s.chasing ? 'They heard us' : ''
    }
    if (g.presenter && id === 'siam' && s.beacon?.age > 0.69 && s.diverted) {
      info =
        (s.beacon.age < 1.79 ? 'They’re turning' : 'Red flare') +
        '   ·   ' +
        Math.ceil(s.beacon.life - s.beacon.age) +
        's'
    }
    if (field && active && !home) {
      const b = s.boss
      if (b.move === 'brace' || b.move === 'charge') {
        const dash = touch() ? 'Dash' : 'Shift'
        if (!inStrikeZone(s) || s.dash > 0) info = ''
        else if (b.attack === 'drop') info = g.presenter ? 'Mochi is in the landing zone' : 'Leave the circle'
        else if (g.presenter) info = b.followUp ? 'He turns back' : 'The charge is locked'
        else if (s.cools.dash > 0.16) info = 'Run clear!'
        else info = dash + '  ·  Sidestep'
      } else if (s.open)
        info = g.presenter ? 'The pack has an opening' : touch() ? 'Rally now!' : 'E  ·  Rally now!'
      else if (s.rally) info = g.presenter ? '' : 'Together!'
      else if (b.move === 'stun') info = s.bells < s.need ? 'Find a different bell' : 'His guard breaks'
      else if (g.presenter && atBell) info = ''
    }
    display('alert', info)
    $('alert').classList.toggle('risk', !!info && (s.danger > 0.81 || s.pain > 0.21) && !s.open)
    $('red').style.opacity = clamp(
      (g.options.reduced ? 0.3 : 0.73) * s.pain + (s.hp === 1 ? 0.139 : 0) + (!active ? 0.31 : 0)
    )
    $('senseGlow').style.opacity = s.sense > 0.1 ? 0.38 : 0
    if (t > last + 0.115 || t === 0) {
      last = t
      map(s, cam.yaw, false, fx.line)
    }
  }
  return { init, draw, map: () => map(s, cam.yaw, true, fx.line) }
}
