import { halfBiscuit } from '../biscuit.js'
import { nightStreet, keyFob } from '../route/chinatown.js'
import { rideOut } from '../route/ride.js'
import { light, wet } from '../route/air.js'
import { evacuation } from './pull.js'
import { Search, gap, nameOf } from './rules.js'
import { crowdArt, backgroundCrowd, extras } from './crowd.js'
import {
  stage,
  actor,
  PI,
  V,
  box,
  flat,
  ring,
  glow,
  node,
  clamp,
  mix,
  sin,
  cos,
  ramp,
  dust,
  ball,
} from '../stage.js'
import { airport, market, pier, suitcase, vapor } from '../sets.js'
import { $, hide, text, html, display, action, labels, reticle, life, touch } from '../ui.js'

export function searchScene(g, data = {}) {
  const kind = g.id,
    cam = kind === 'airport',
    memory = kind === 'memory',
    street = memory && !g.trial,
    dock = kind === 'pier'
  let hint = '',
    until = 0,
    phase = '',
    zoom = 1,
    panX = 0,
    panY = memory ? 0.43 : 0
  const tell = (message, d = 2.3) => {
    hint = message
    until = s.clock + d
  }
  const s = new Search(
    kind,
    g.story.seed ^ (memory ? 0x7f3a : cam ? 0x683 : 0xaa81),
    (name, at) => {
      if (name === 'hint') {
        tell(at)
        return
      }
      if (name === 'save')
        g.story.log.push({ kind, misses: s.misses.length, sniff: s.sniff, replayed: s.replay })
      g.fx(name, at ? at.x / 9 : 0)
    },
    g.options.relaxed,
    !!g.trial
  )
  const view = stage(
    cam
      ? { fog: 0xb9d7e8, sky: 0xc8e7ff, ground: 0x9db6cb, sunPos: [-7, 12, -11] }
      : memory
        ? street
          ? light.yaowarat
          : { fog: 0xe7ba8a, density: 0.042 }
        : { fog: 0xf7bd92, sky: 0xffe4d2, sunPos: [-8, 9, -13], strength: 2.9 }
  )
  const { scene, mochi, krit, frame, shot, render, project } = view
  scene.userData.optics.district = cam ? 1 : street ? 3 : 0
  const back = cam ? airport(scene) : memory ? (street ? nightStreet(scene, true) : market(scene)) : pier(scene)
  const crowd = crowdArt(scene),
    group = backgroundCrowd(cam ? 35 : 13)
  const mirror = street ? wet(scene, 21, 47, 0, 0.49) : null
  const motes = dust(scene, 290, 14, -3, 9, cam ? 0xffffe5 : 0xffda99, dock)
  const bag = cam ? suitcase(scene) : null,
    fog = cam ? vapor(scene) : null
  if (cam) {
    bag.root.visible = false
    fog(0, 0, -1)
  }
  const turned = cam ? [actor(scene, 'worker'), actor(scene, 'worker')] : []
  turned.forEach((m) => m.hide())
  const rescue = cam ? evacuation(g, view, crowd, group, back, bag, fog) : null
  const radio = street ? keyFob(scene) : node(scene)
  if (!street) {
    box(radio, 0xcc301f, 0, 0, 0, 0.138, 0.242, 0.079)
    box(radio, 0x111a20, 0.044, 0.195, 0, 0.019, 0.179, 0.021)
    box(radio, flat(0xaffbff), 0, 0.036, 0.042, 0.097, 0.046, 0.016)
    glow(radio, 0xff491a, 0, 0.056, 0.077, 1.14, 1.08, 0.92)
  }
  radio.visible = false
  const treat = halfBiscuit(scene)
  treat.visible = false
  krit.wrap.visible = !cam
  mochi.sample.visible = !cam
  const fx = node(scene),
    mark = ring(fx, 0xffcc4d, 0.61, 0.052),
    wave = ring(fx, 0xfff7b0, 1, 0.047)
  const targetRing = ring(fx, 0xaaffdf, 0.51, 0.063)
  const pulse = s.crowd.map(() => [ring(fx, 0x7cfde0, 1, 0.051), ring(fx, 0x7cfde0, 1, 0.047)])
  const scent = s.crowd.map(() =>
    Array.from({ length: 22 }, (_, i) => ball(fx, flat(i % 3 === 0 ? 0xffffbe : 0xffb340), 0, 0, 0, 0.062))
  )
  const highlight = flat(0xff5c36)
  const personH = (p) => p.size * 1.6
  let selectedRadius = 0.04,
    closeView = 0,
    heldOn = -1,
    seeUntil = 0
  const help = cam
    ? '<p>Find a <b>silver case</b> that makes <b>two clicks</b>. Toggle F to pick out the tagged cases by scent. Toggle Q to hear wheels and see each rhythm. Keep both on to compare.</p><p>Tap a passenger or use the arrows to lock on. Hold the passenger or press E to send Mochi. Scroll to zoom, drag to pan, 0 to reset. Three alerts.</p>'
    : memory
      ? '<p>Watch ' +
        (street ? 'Dao’s red key' : 'Krit’s red radio') +
        ' change hands. Remember the <b>last holder</b>. Tap a person or select with the arrow keys and press E to bark. You have three tries.</p><p>F narrows the crowd. R replays the handoff once. The clock pauses during the replay.</p>'
      : '<p>One passenger is turning. Use <b>F</b> to see amber scent trails. Tap someone to follow or move with WASD. A close sniff distinguishes <b>fever</b> from an old trace. E alerts the boatman within reach. You have one bark.</p>'
  function pose(p, t, options) {
    return crowd.person(p, t, options)
  }
  function transfer(a, b, u) {
    radio.visible = true
    radio.position.set(
      mix(a.x, b.x, u),
      mix(a.y, b.y, u) + 0.055 + 0.24 * sin(PI * u),
      mix(a.z, b.z, u) + 0.076
    )
    radio.rotation.z = 0.24 * sin(PI * 2 * u)
  }
  function init() {
    document.body.classList.add('search')
    $('stage').classList.toggle('cctv', cam)
    hide('searchUI', false)
    hide('stick', !dock)
    hide('radar')
    hide('wait')
    reticle(null)
    hide('protection', false)
    text(
      'district',
      cam
        ? 'BKK   /   CCTV   •   C12'
        : memory
          ? street
            ? 'Yaowarat   /   Dashcam 03'
            : 'Old town   /   The handoff'
          : 'Tha Chang   /   Last boat'
    )
    html(
      'controls',
      dock
        ? '<b>WASD</b> Move &nbsp; <b>Click</b> Follow'
        : '<b>Click</b> Select &nbsp; <b>← →</b> Cycle &nbsp; <b>E</b> Bark'
    )
    scene.fog.density = 0.011
    s.active = !!g.trial
    g.score(cam ? 'shift' : memory ? (street ? 'neon' : 'quiet') : 'river')
    phase = 'search'
    s.clock = 0
  }
  function showIntro() {
    g.score('shift')
    fx.visible = false
    g.sequence(
      'morning',
      14.3,
      ['SUVARNABHUMI   •   06:14', 'Routine check'],
      [
        [0.5, '', 'bell'],
        [2.4, 'Krit|No treats on duty. So keep this quiet.'],
        [5.1, 'Krit|Half a biscuit now. Half when we get home.', 'wag'],
        [7.05, null, 'crunch'],
        [7.53, null, 'pendant'],
        [8.7, 'Krit|Two notes, officer. That’s how you find me.', 'whistle'],
        [11.6, 'Dispatch|Gate C12. Silver case. A double click in the wheels.', 'radio'],
      ],
      (t) => {
        motes(t)
        crowd.start()
        extras(crowd, group, t)
        for (let p of s.crowd) if (Math.abs(p.x) > 3.2) pose(p, t, { bag: true })
        crowd.finish()
        const u = ramp(0, 3.46, t)
        mochi.place(
          t,
          -0.48,
          2.4 + u * 1.61,
          1.03 * ramp(2.7, 4.1, t),
          t < 3.18 ? 'walk' : t < 7.32 ? 'sit' : t < 8.24 ? 'sniff' : t < 11 ? 'listen' : 'idle',
          t < 3.15 ? 0.73 : 0
        )
        krit.place(
          t,
          0.48,
          2.32 + u * 1.63,
          -1.1 * ramp(2.6, 4, t),
          t > 3.45 && t < 8.38 ? 'pet' : 'idle',
          t < 3.15 ? 0.73 : 0
        )
        treat.visible = t > 4 && t < 7.1
        const nose = mochi.mouth.getWorldPosition(new V())
        krit.touch(nose, ramp(4.82, 6.62, t) * ramp(7.51, 7.08, t))
        if (t > 7.12 && t < 8.58)
          krit.touch(
            mochi.amulet.localToWorld(new V(0, -0.07, 0.014)),
            ramp(7.12, 7.53, t) * ramp(8.55, 7.94, t)
          )
        krit.hand.getWorldPosition(treat.position)
        treat.position.lerp(nose, 0.13 + 0.87 * ramp(6.73, 7.09, t))
        treat.position.y += 0.028
        if (t < 3.62) shot(t, 0, 3.6, [6, 4.2, 9, -1, 1.6, 0.3, 49], [3, 2, 9, -0.34, 1.05, 3.72, 42])
        else if (t < 8.51)
          shot(t, 3.62, 8.5, [-0.73, 0.95, 6.54, 0, 0.82, 4, 39], [-0.61, 1.03, 6.54, -0.08, 0.82, 4, 39])
        else if (t < 11.6)
          shot(t, 8.5, 11.6, [0.47, 0.76, 5.07, -0.4, 0.77, 4, 34], [0.22, 0.73, 4.98, -0.4, 0.73, 4.02, 36])
        else shot(t, 11.6, 14.3, [-2, 1.73, 6, 0.31, 1.29, 3.8, 37], [-2.6, 1.87, 6, 0.34, 1.29, 3.8, 41])
        render(true, 0.44, krit.freeHand)
      },
      () => {
        treat.visible = false
        init()
      }
    )
  }
  function handoff(t) {
    const a = s.crowd[s.ton],
      b = s.crowd[s.answer]
    if (s.trial) {
      doubleHandoff(t)
      return
    }
    const w = ramp(1.89, 2.51, t),
      v = ramp(4.86, 6.65, t)
    crowd.start()
    extras(crowd, group, t, 0)
    const lift = ramp(0.96, 1.91, t) * (1 - ramp(2.58, 3.69, t))
    const send = pose(
      { ...a, x: -0.97 - 1.52 * v + 0.12 * lift, z: 0.2 - v, a: 0.31 - v * 2 + 0.36 * lift, speed: v ? 1 : 0 },
      t,
      { hold: 1, lift }
    )
    const receive = pose(
      {
        ...b,
        x: 0.99 + 1.61 * v - 0.12 * lift,
        z: 0.18 - 0.61 * v,
        a: -0.3 + v * 1.26 - 0.36 * lift,
        speed: v ? 1 : 0,
      },
      t,
      { hold: -1, lift }
    )
    crowd.finish()
    transfer(send, receive, w)
    if (w === 1 && g.demoDriver) g.demoDriver.lastSeen = nameOf(b)
    mochi.hide()
    krit.hide()
    fx.visible = false
    shot(t, 0, 6.6, [0, 1.42, 5.53, 0, 1.07, 0, 34], [0.35, 1.42, 5.46, 0.49, 1.03, 0, 36])
    render(false)
    text('objective', street ? 'Watch the red key' : 'Watch the red key')
    text('filters', t > 2.69 ? 'Remember the last holder' : 'Watch the handoff')
    hide('protection')
    hide('actions')
    hide('controls')
    text('timer', '')
    labels([])
    reticle(null)
    hide('alert')
  }
  function doubleHandoff(t) {
    const a = s.crowd[s.ton],
      mid = s.crowd[s.relay],
      b = s.crowd[s.answer]
    const left = a.id % 2 ? -1 : 1
    const w = ramp(1.57, 2.23, t),
      u = ramp(3.93, 4.6, t),
      v = ramp(6.58, 8.12, t)
    const run = t > 6.71 ? 1.45 : 0
    crowd.start()
    const start = ramp(0.7, 1.63, t) * (1 - ramp(2.34, 2.98, t)),
      end = ramp(3.17, 3.96, t) * (1 - ramp(4.79, 5.88, t))
    const send = pose(
      {
        ...a,
        x: left * (-1.91 - 1.85 * v + 0.17 * start),
        z: -0.12 - v,
        a: (0.26 + 0.41 * start) * left - 2 * v,
        speed: run,
      },
      t,
      { hold: left, lift: start }
    )
    const relay = pose(
      { ...mid, x: 0, z: 0.05 - 2 * v, a: -0.1 + 2.4 * v + left * (end - 0.72 * start), speed: run },
      t,
      { hold: -left, lift: start + end, pass: end }
    )
    const receive = pose(
      {
        ...b,
        x: left * (1.91 + 1.92 * v - 0.17 * end),
        z: -0.17 - v,
        a: (-0.27 - 0.41 * end) * left + 2.36 * v,
        speed: run,
      },
      t,
      { hold: -left, lift: end }
    )
    crowd.finish()
    if (w < 1) transfer(send, relay, w)
    else transfer(relay, receive, u)
    mochi.hide()
    krit.hide()
    fx.visible = false
    shot(t, 0, 8.3, [0, 1.64, 6.57, 0, 1, 0, 37], [0, 1.51, 6.2, 0, 1, 0, 38])
    render(false)
    text('objective', 'Watch both handoffs')
    text('filters', u === 1 ? 'Remember the last holder' : 'Watch the red key')
    hide('protection')
    hide('actions')
    hide('controls')
    text('timer', '')
    labels([])
    reticle(null)
    hide('alert')
  }
  function found() {
    if (g.trial) {
      g.finishTrial(s)
      return
    }
    fx.visible = false
    scene.fog.density = 0.029
    document.body.classList.remove('search')
    if (street) {
      rideOut(g, view, crowd, radio, mirror)
      return
    }
    rupture()
  }
  function rupture() {
    $('stage').classList.remove('cctv')
    back.userData.roof.visible = true
    bag.root.visible = true
    bag.root.position.set(0, 0, 0.07)
    fx.visible = false
    g.score('quiet')
    g.sequence(
      'case',
      18.86,
      null,
      [
        [0.1, 'Krit|Good boy. Silver case. Let’s have a look.'],
        [2.76, '', 'growl'],
        [3.61, 'Krit|It’s all right. I’ve got it.'],
        [5.41, '', 'grip'],
        [6.75, '', 'glass'],
        [6.97, '', 'hiss'],
        [8.82, 'Krit|My eyes… Mochi, stay back!', 'sirens'],
        [11.48, 'Krit|One vial’s intact. In your vest, okay?', 'grip'],
        [14, 'Dispatch|Cameras thirteen and fourteen. What’s happening to them?', 'radio'],
        [17.29, 'Krit|Get me out.', 'breath'],
      ],
      (t) => {
        const cut = t >= 14.07 && t < 17.31
        $('stage').classList.toggle('cctv', cut)
        if (cut) {
          mochi.hide()
          krit.hide()
          back.userData.roof.visible = false
          const u = t - 14.07
          crowd.start()
          for (const [i, q] of group.entries()) {
            const x = 2.08 + (i % 7) * 1.4 + 0.43 * sin(i * 17)
            const z = -4.68 + Math.floor(i / 7) * 1.34 + 2.79 * u
            pose({ ...q, x, z, a: 0.18, speed: 3.8 }, t, { reach: 0.76, bag: !(i % 3) })
          }
          crowd.finish()
          turned[0].place(t, 4.8, -4.51 + u * 1.85, 0.22, 'stumble', 1.82)
          turned[1].place(t, 7.46, -3.25 + u * 1.67, -0.32, 'stumble', 1.85)
          frame([9.1, 6.68, 6.39], [5.66, 0.74, -2.12 + u * 1.11], 37)
          render(false)
          return
        }
        for (const a of turned) a.hide()
        back.userData.roof.visible = true
        crowd.start()
        extras(crowd, group, t, ramp(6.91, 12, t) * 9)
        crowd.finish()
        mochi.place(t, -0.85, 0.44, 1.93, t > 6.78 ? 'fear' : t > 2.53 && t < 3.14 ? 'bark' : 'sniff')
        krit.place(t, 0.63, 0.16, -1.45, t > 7.07 && t < 11.57 ? 'sit' : 'pet')
        krit.touch(new V(0.23, 0.34, 0.16), ramp(3.78, 5.31, t) * ramp(6.97, 6.17, t))
        bag.hinge.rotation.x = -1.46 * ramp(5.01, 6.2, t)
        bag.vials[0].visible = t < 6.98
        bag.vials[1].visible = t < 12.62
        if (t > 11.3) {
          const hand = krit.hand.getWorldPosition(new V()),
            vest = mochi.sample.getWorldPosition(new V())
          bag.vials[1].position
            .set(0.22, 0.31, 0.07)
            .lerp(hand, ramp(11.35, 11.9, t))
            .lerp(vest, ramp(11.89, 12.62, t))
          bag.vials[1].rotation.x = PI / 2 + 0.8 * ramp(11.4, 12.5, t)
        }
        fog(-0.22, 0.11, t - 6.9)
        mochi.sample.visible = t > 12.56
        if (t < 4.85)
          shot(t, 0, 4.85, [0.78, 1.52, 4.05, 0, 0.7, 0.12, 43], [-0.16, 0.83, 3.05, 0, 0.57, 0.22, 38])
        else if (t < 7.7)
          shot(t, 4.85, 7.7, [-0.81, 1.45, 1.53, 0, 0.24, 0.12, 36], [-0.39, 1.2, 1.28, -0.01, 0.31, 0.1, 33])
        else if (t < 11.3) frame([-0.41, 1.03, 1.65], [0.63, 1, 0.2], 38)
        else frame([-1.83, 1.24, 2.61], [-0.33, 0.775, 0.33], 42)
        render(true, 0.05, krit.freeHand)
      },
      beginRescue
    )
  }
  function beginRescue() {
    phase = 'pull'
    fx.visible = false
    turned.forEach((m) => m.hide())
    rescue.start()
  }
  function searchHud() {
    const playing = s.phase === 'search'
    const selection = s.chosen
    const q = selection && project(selection, 0.91)
    selectedRadius = selection ? Math.abs(q.y - project(selection, 0).y) : 0.05
    hide('protection', false)
    hide('actions', !playing)
    hide('controls', !playing)
    life(s.barks, 'BARK' + (s.barks === 1 ? '' : 'S'), dock ? 'ONE CHANCE' : s.barks + ' LEFT')
    text('timer', !s.active || s.relaxed ? '' : Math.ceil(s.timer) + ' s')
    text(
      'objective',
      cam
        ? 'Silver case · Two clicks'
        : dock
          ? 'Find the sick passenger'
          : street
            ? 'Who has the red key?'
            : 'Who has the radio?'
    )
    action('sense', memory ? 'Sniff' : 'Scent', false, false)
    $('sense').classList.toggle('on', s.sniff)
    action('listen', cam ? 'Listen' : null)
    $('listen').classList.toggle('on', s.listen)
    action('bark', 'Bark', selection && (!dock || s.scan === 'Fever scent'), !selection || (dock && !s.near))
    action('dash', dock ? 'Dash' : null, false, false, s.rest / 2.1)
    action('pawkey', memory ? 'Replay' : null, false, s.replay)
    let msg = '',
      info = ''
    if (s.phase === 'miss') {
      msg = 'Wrong person. Try again.'
    } else if (s.phase === 'chase') msg = 'Mochi is on the trail'
    else if (s.phase === 'won')
      msg = cam ? 'Case located' : dock ? 'The boatman heard you' : street ? 'Key recovered' : 'Radio recovered'
    else if (s.phase === 'lost') msg = 'Too late'
    else if (cam) {
      info = [s.sniff ? '◆ Silver trail' : '', s.listen ? '◉ Wheel clicks' : '']
        .filter(Boolean)
        .join('    /    ')
      if (selection && (s.sniff || s.listen)) {
        const smell = s.sniff ? (selection.silver ? '◆ Silver case' : 'No trace') : ''
        const wheels = s.listen ? (selection.double ? '● ● Two clicks' : '● One click') : ''
        info = [smell, wheels].filter(Boolean).join('  /  ')
      }
      if (!s.sniff || !s.listen)
        msg = !s.sniff
          ? touch()
            ? 'Tap Scent to find the silver cases'
            : 'F · Smell the silver cases'
          : touch()
            ? 'Tap Listen for two clicks'
            : 'Q · Listen for two clicks'
      else if (!selection) msg = touch() ? 'Tap the one with ◆ and ● ●' : 'Click the passenger with ◆ and ● ●'
      else msg = touch() ? 'Tap Bark to alert Krit' : 'E · Send Mochi to the case'
    } else if (memory) {
      info = s.sniff
        ? street
          ? 'Only the key’s scent remains'
          : 'Only the radio’s scent remains'
        : 'Match the hat, shirt and accessories'
      if (selection) msg = nameOf(selection) + '   /   ' + (touch() ? 'Bark' : 'E · Bark')
      else msg = touch() ? 'Tap a person, then Bark' : 'Click a person, then E to bark'
    } else {
      info = s.scan || (s.sniff ? 'Approach an amber trail' : 'Watch for a cough')
      msg = !s.sniff
        ? touch()
          ? 'Tap Scent to track fever'
          : 'F · Track the fever scent'
        : s.scan === 'Fever scent'
          ? touch()
            ? 'Bark now!'
            : 'E · Bark now!'
          : s.scan
            ? 'Try a different scent'
            : touch()
              ? 'Tap a passenger to approach'
              : 'Click to follow or steer with WASD'
    }
    if (playing && until > s.clock) msg = hint
    if (g.presenter && playing) {
      // Let the audience see the two clues before the recall.
      if (cam) msg = selection ? '' : s.listen ? 'One passenger matches both' : ''
      if (memory) msg = selection ? nameOf(selection) : ''
    }
    display('alert', msg)
    text('filters', info)
    $('senseGlow').style.opacity = s.sniff ? 0.78 : 0
    if (q && playing && closeView < 0.56) reticle(q, selectedRadius * innerHeight * 2.72)
    else reticle(null)
  }
  function drawSearch() {
    if (cam)
      back.userData.roof.visible =
        s.phase === 'won' || (s.phase === 'chase' && s.age > 0.69 && !g.options.reduced)
    const t = s.t,
      angle = cam ? 0.89 : memory ? 0.63 : 0.81
    // stage.frame already adjusts vertical FOV below 1.32. Compensate only once.
    const span = ((memory ? 13.6 : 22.9) / Math.max(1.32, view.cam.aspect)) * zoom
    const height = Math.max(span, (memory ? 10.61 : 16.12) * zoom)
    const dist = height / (2 * Math.tan((34 * PI) / 360))
    if (s.phase === 'chase' && !g.options.reduced) {
      const v = ramp(0, 0.65, s.age),
        p = s.player
      frame(
        [mix(panX, p.x + 0.6, v), mix(dist * sin(angle), 3.5, v), mix(dist * cos(angle) + panY, p.z + 4.2, v)],
        [mix(panX, p.x, v), 0.71, mix(panY, p.z - 0.9, v)],
        34 + v * 13
      )
    } else if (s.phase === 'won' && s.chosen) {
      let p = s.chosen
      frame([p.x + 1.56, 1.7, p.z + 4], [p.x, 0.76, p.z], 48)
    } else {
      frame([panX, 0.72 + dist * sin(angle), panY + dist * cos(angle)], [panX, 0.72, panY], 34)
    }
    if (dock && closeView > 0.004 && s.chosen) {
      const p = s.player,
        q = s.chosen
      const mid = (a, b) => (a + b) * 0.5
      const a = Math.atan2(q.x - p.x, q.z - p.z) + 0.63
      const v = closeView,
        from = view.cam.position,
        target = [mid(p.x, q.x), 0.935, mid(p.z, q.z)]
      frame(
        [mix(from.x, p.x - 2.94 * sin(a), v), mix(from.y, 0.96, v), mix(from.z, p.z - 2.94 * cos(a), v)],
        [mix(panX, target[0], v), 0.932, mix(panY, target[2], v)],
        34 + v * 12
      )
    }
    let notes = []
    crowd.start()
    if (cam) extras(crowd, group, t)
    fx.visible = true
    radio.visible = false
    for (let i = 0; i < s.crowd.length; i++) {
      let p = s.crowd[i],
        dim = !s.allowed(i)
      if (s.phase === 'won' && p !== s.chosen && gap(p, s.chosen) < 4) {
        pulse[i].forEach((o) => (o.visible = false))
        scent[i].forEach((o) => (o.visible = false))
        continue
      }
      if (closeView > 0.5 && s.chosen !== p && gap(p, s.player) < 4) {
        scent[i].forEach((o) => (o.visible = false))
        continue
      }
      const cough = s.shortlist.indexOf(i)
      const fever = s.pier && cough >= 0 && cough <= 2 && (t + 1.53 * cough) % 4.6 < 0.72
      pose(p, t, { bag: cam, dim, cough: fever })
      if (s.phase === 'search') {
        if (s.misses.includes(i)) notes.push([project(p, 1.75), '×', 'danger'])
        else if (cam && s.listen) notes.push([project(p, personH(p) + 0.55), p.double ? '● ●' : '●', 'mint'])
        else if (dock && fever && closeView < 0.16) notes.push([project(p, 2.03), 'Cough', 'danger'])
        else if (memory && s.sniff && !dim) notes.push([project(p, 1.95), '◆', 'gold'])
        if (cam && s.sniff && p.silver) notes.push([project(p, 0.12), '◆', 'gold'])
      }
      const show = (cam || dock) && s.sniff && p.silver && s.phase === 'search'
      for (const [j, dot] of scent[i].entries()) {
        dot.visible = show
        if (show) {
          const a = j * 0.872 + s.clock * 2.21,
            where = p.trail.at(-1 - j) || p.trail[0] || p
          dot.position.set(where.x + 0.25 * sin(a), 0.18 + 0.4 * (1 + sin(a * 2)), where.z + 0.26 * cos(a))
          dot.material =
            dock && s.near && s.selected === i && i === s.answer
              ? highlight
              : (dot.userData.base ??= dot.material)
          dot.scale.setScalar((0.086 - 0.0029 * j) * (1 - closeView * 0.71) * (0.88 + 0.24 * sin(3 * a)))
        }
      }
      for (let j = 0; j < 2; j++) {
        const o = pulse[i][j],
          v = (t % 2.05) - j * 0.24
        o.visible = cam && s.listen && (j === 0 || p.double) && v >= 0 && v < 1.41
        if (o.visible) {
          o.scale.setScalar(0.3 + v * 0.87)
          o.position.set(p.x, 0.055, p.z)
          o.material.opacity = 1 - v * 0.58
        }
      }
    }
    crowd.finish()
    const d = s.player,
      h = s.krit
    let trot = d.speed
    if (s.phase === 'won' || s.phase === 'miss') trot = 0
    mochi.place(
      s.clock,
      d.x,
      d.z,
      d.a,
      s.waves > 0.43 ? 'bark' : s.sniff ? 'sniff' : trot > 6 ? 'dash' : 'idle',
      trot
    )
    if (cam) {
      const left = clamp(d.x + 0.92, -8.3, 8.3)
      h.x = left
      h.z = d.z + 0.73
      h.a = d.a
    }
    if (memory || s.phase === 'won' || (dock && closeView > 0.15)) krit.hide()
    else krit.place(s.clock, h.x, h.z, h.a, dock ? 'weak' : 'idle', cam ? trot : 0)
    mark.position.set(d.x, 0.047, d.z)
    mark.visible = !memory
    targetRing.visible = !!s.chosen
    if (s.chosen) targetRing.position.set(s.chosen.x, 0.041, s.chosen.z)
    wave.visible = s.waves > 0
    if (s.waves) {
      wave.position.set(d.x, 0.25, d.z)
      wave.scale.setScalar((0.8 - s.waves) * 5)
      wave.material.opacity = s.waves
    }
    if (!memory && s.phase === 'search' && closeView < 0.5) notes.push([project(d, 1.67), 'YOU', 'selected'])
    if (s.phase === 'won' && memory) {
      radio.visible = true
      mochi.mouth.getWorldPosition(radio.position)
      radio.position.y -= 0.093
    }
    if (dock) back(t)
    labels(notes)
    searchHud()
    render(!memory && gap(d, h) < 2.75)
  }
  function update(dt, move) {
    if (phase === 'pull') {
      rescue.update(dt, move)
      return
    }
    s.relaxed = g.options.relaxed
    if (g.trial && s.relaxed) g.trial.relaxed = true
    s.tick(dt, move.x, move.z)
    motes(s.clock)
    mirror?.(s.clock)
    // One close-up per approach. Return to the crowd after a cold trace.
    const focus =
      dock &&
      s.sniff &&
      s.near &&
      s.phase === 'search' &&
      !g.options.reduced &&
      Math.hypot(move.x, move.z) < 0.02
    if (!focus) {
      heldOn = -1
      seeUntil = 0
    }
    if (focus && heldOn !== s.selected) {
      heldOn = s.selected
      seeUntil = s.clock + (s.selected === s.answer ? 3.6 : 1.62)
    }
    closeView += ((focus && s.clock < seeUntil ? 1 : 0) - closeView) * (1 - Math.exp(-dt * 7))
    if (s.phase === 'watch') handoff(s.age)
    else drawSearch()
    if (s.phase === 'won' && s.age > 1.54) found()
    if (s.phase === 'lost' && s.age > 1.17)
      g.fail(
        s.timer <= 0 ? 'Time ran out' : 'Another try?',
        cam
          ? 'Combine Scent and Listen. Look for a gold diamond and two mint dots on the same person.'
          : memory
            ? 'Follow the red object to its last holder. Sniff narrows the crowd. Replay shows the handoff again.'
            : 'Follow an amber scent, then wait for “Fever scent” up close before barking.'
      )
  }
  function keys(k) {
    if (phase === 'pull') return false
    if (k === 'Enter' || k === 'Space') {
      s.action('bark')
      return true
    }
    if (k === 'Tab') {
      s.navigate(1, 0)
      return true
    }
    if (k === 'Digit0') {
      zoom = 1
      panX = panY = 0
      return true
    }
    if (!dock) {
      const dir = {
        ArrowRight: [1, 0],
        ArrowLeft: [-1, 0],
        ArrowDown: [0, 1],
        ArrowUp: [0, -1],
        KeyA: [-1, 0],
        KeyD: [1, 0],
        KeyS: [0, 1],
        KeyW: [0, -1],
      }[k]
      if (dir) {
        s.navigate(...dir)
        return true
      }
    }
  }
  function tap(x, y, held) {
    if (phase === 'pull') {
      rescue.action('paw')
      return
    }
    if (closeView > 0.5) {
      seeUntil = 0
      return
    }
    if (s.phase !== 'search') return
    let id = -1,
      d = Infinity
    for (let [i, p] of s.crowd.entries()) {
      if (!s.allowed(i)) continue
      const q = project(p, 0.91),
        r = project(p, 0),
        dx = (x - q.x) * innerWidth,
        dy = (y - q.y) * innerHeight,
        h = Math.abs(q.y - r.y) * innerHeight
      // Include the clues as pick targets, especially when zoomed in.
      let dist = Math.hypot(dx, dy * 0.72)
      if (cam && s.listen) {
        const dot = project(p, personH(p) + 0.55)
        dist = Math.min(dist, Math.hypot((x - dot.x) * innerWidth, (y - dot.y) * innerHeight))
      }
      if (cam && s.sniff && p.silver) {
        const gold = project(p, 0.12)
        dist = Math.min(dist, Math.hypot((x - gold.x) * innerWidth, (y - gold.y) * innerHeight))
      }
      if (dist < d && dist < Math.max(touch() ? 29 : 23, h * 1.32)) {
        id = i
        d = dist
      }
    }
    if (id < 0) {
      s.selected = -1
      if (dock) {
        s.destination = view.groundAt(x, y)
        s.active = true
      }
    } else {
      const same = s.selected === id
      s.lock(id)
      if (!dock && (held > 0.49 || same)) s.action('bark')
    }
  }
  return {
    view,
    s,
    get help() {
      return phase === 'pull'
        ? '<p>Press <b>R</b> to pull Krit away from the cloud. Steer left or right through the mint circles. Bark with <b>E</b> when the crowd blocks you.</p>'
        : help
    },
    rescue,
    keys,
    tap,
    update,
    start() {
      if (data.evacuating) beginRescue()
      else if (cam && !g.retry && !g.trial) showIntro()
      else init()
    },
    action(k) {
      if (phase === 'pull') {
        rescue.action(k)
        return
      }
      s.action(k)
    },
    zoom(z) {
      if (cam) zoom = clamp(zoom + z * 0.08, 0.55, 1.2)
    },
    drag(dx, dy) {
      if (cam) {
        panX = clamp(panX - dx * 0.022, -6, 6)
        panY = clamp(panY - dy * 0.022, -3, 3)
      }
    },
  }
}
