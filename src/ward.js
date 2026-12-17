import { light, atmosphere } from './route/air.js'
import { halfBiscuit } from './biscuit.js'
import { T, V, stage, PI, actor, add, node, tether, flat, clamp, ramp, sin, cos } from './stage.js'
import { plaza, nightWard, scentTrail } from './siriraj.js'
import { body, distance, step, angleTo, lens, movement } from './lanes.js'
import { wardTrail, wardStart, bed, walls } from './last-mile.js'
import { printPhoto } from './photo.js'
import { puppy } from './rescue.js'
import { delta } from './math.js'
import { $, hide, text, html, display, goal, action, touch } from './ui.js'

export function wardScene(g, save) {
  const view = stage({
    fog: 0x233c52,
    density: 0.058,
    sky: 0xa1d6e2,
    ground: 0x476188,
    key: 0xe7e2c7,
    ambient: 1.31,
    strength: 1.27,
  })
  const { scene, mochi, krit, shot, render, project } = view
  const set = nightWard(scene),
    tracks = scentTrail(set.room)
  const s = { phase: 'search', player: body(wardStart.x, wardStart.z), t: 0, sniff: 0, howl: 0, reminder: 0 }
  function portrait(d = 0, iris = 0) {
    if (scene.userData.optics) Object.assign(scene.userData.optics, { focus: d, iris })
  }
  const p = s.player
  const a = new V(),
    b = new V(),
    c = new V()
  let yaw = 0,
    pitch = 0,
    auto = null,
    beat = 0,
    daylight,
    mali,
    kid,
    stay,
    offer,
    loop,
    dr,
    token
  mochi.sample.visible = krit.pack.visible = krit.radio.visible = false
  const close = () => distance(p, bed) < 2.03
  const bounds = [
    ...walls,
    { x: bed.x + 0.45, z: bed.z - 1.17, w: 3.44, d: 1.11 },
    { x: 4.1, z: -16.4, w: 0.56, d: 0.61 },
  ]
  function search() {
    text('district', 'SIRIRAJ   /   4th floor')
    text('objective', 'Find Krit by scent')
    html('controls', '<b>WASD</b> Move &nbsp; <b>Mouse</b> Look &nbsp; <b>F</b> Scent')
    hide('protection')
    hide('stick', false)
    g.score('silence')
  }
  function start() {
    if (save.leash) {
      sunrise()
      choice()
      return
    }
    g.score('silence')
    g.sequence(
      'ward',
      6.52,
      ['SIRIRAJ   /   23:47', 'The way back'],
      [
        [0.34, null, 'pulse'],
        [2.7, 'Dr. Fah|He keeps reaching for you in his sleep.'],
        [5.84, null, 'whimper'],
      ],
      (t) => {
        tracks([], 0, false)
        krit.hide()
        mochi.place(t, 0, 12, PI, 'listen')
        shot(t, 0, 6.52, [-1.37, 0.43, 9.68, 0, 0.66, 11.94, 39], [-1.06, 0.69, 10.49, 0, 0.68, 12.04, 38])
        render(false)
      },
      search
    )
  }
  function sniff(held = false) {
    s.sniff = g.options.relaxed ? 14 : 8.4
    s.path = wardTrail({ ...p })
    s.last = { ...p }
    let target = s.path[1]
    if (distance(p, target) < (held ? 0.43 : 1) && s.path[2]) target = s.path[2]
    if (!close()) auto = angleTo(p, target)
    if (!held) g.fx('sniff')
  }
  let nextTurn = 0
  function ward(dt, m) {
    const dx = m.turn * dt * 2.27
    if (m.guide && !dx && s.t > nextTurn && !close()) {
      sniff(true)
      nextTurn = s.t + 0.11
    }
    if (dx) auto = null
    yaw += dx
    if (auto !== null) {
      const d = delta(yaw, auto)
      yaw += d * Math.min(dt * (g.options.reduced ? 4.2 : 6.1), 1)
      if (Math.abs(d) < 0.025) auto = null
    }
    const [x, z] = movement(m, yaw)
    for (let t = dt; t > 1e-7; t -= 1 / 60) step(p, x, z, 3.84, Math.min(t, 1 / 60), bounds, 0.46)
    s.sniff = Math.max(s.sniff - dt, 0)
    if (s.sniff && distance(p, s.last) > 6) {
      s.path = wardTrail({ ...p })
      s.last = { ...p }
    }
    const d = distance(p, bed)
    if (!s.reminder && p.x < -5.3 && p.z < 2) {
      g.say('Krit, earlier|Two notes, officer. That’s how you find me.', 3.4)
      g.fx('whistle')
      s.reminder++
    }
    if (s.reminder < 2 && d < 8.47 && p.z < -7) {
      g.say('Krit|Mochi…?', 2)
      g.fx('breath')
      s.reminder = 2
    }
    beat += dt
    if (beat > (d < 8 ? 1.37 : 3.5)) {
      if (d < 8 || s.sniff) g.fx(d < 8 ? 'monitor' : 'pulse', clamp((bed.x - p.x) * 0.12, -0.9, 0.9))
      beat = 0
    }
    const near = close(),
      active = s.sniff > 0 && !near
    mochi.place(
      s.t,
      p.x,
      p.z,
      p.a,
      near ? 'wag' : s.sniff > 7.75 ? 'sniff' : p.speed ? 'walk' : 'listen',
      p.speed
    )
    krit.place(s.t, 4.1, -16.43, 0.04, 'faint')
    lens(view, p, walls, yaw, pitch, -0.03)
    tracks(s.path, s.t, active)
    render(false)
    g.ambience(dt, p.speed, 0)
    action('sense', near ? '' : 'Scent', active)
    action('pawkey', near ? 'Nuzzle' : '', near)
    $('senseGlow').style.opacity = active ? 0.65 : 0
    const next = active ? wardTrail(p)[1] : null
    goal(
      active && distance(p, next) > 1.25 && Math.abs(delta(yaw, angleTo(p, next))) > 0.91
        ? project(next, 1.1)
        : null,
      'Scent',
      null,
      true
    )
    display(
      'alert',
      g.presenter
        ? ''
        : near
          ? touch()
            ? 'Tap Nuzzle'
            : 'R · Nuzzle Krit'
          : active
            ? 'Follow the golden pawprints'
            : touch()
              ? 'Tap Scent to find Krit'
              : 'F · Pick up Krit’s scent'
    )
  }
  function reunion() {
    g.score('quiet')
    s.phase = 'found'
    tracks([], 0, false)
    $('senseGlow').style.opacity = 0
    g.sequence(
      'bedside',
      13.93,
      null,
      [
        [0.54, null, 'whimper'],
        [2.24, 'Krit|Mochi?', 'breath'],
        [5.25, 'Krit|I can’t see. Are you there?'],
        [8.21, '', 'yip'],
        [9.82, 'Krit|There you are.', 'wag'],
      ],
      (t) => {
        let u = ramp(0, 2.48, t)
        krit.place(t, 4.09, -16.46, 0.24, t < 2 ? 'faint' : t < 5.2 ? 'pet' : 'comfort')
        mochi.place(
          t,
          4.49,
          -14.36 - 1.18 * u,
          PI + 0.29,
          t < 2.28 ? 'walk' : t < 8 ? 'sit' : 'wag',
          t < 2.27 ? 0.61 : 0
        )
        krit.touch(
          mochi.head.localToWorld(a.set(0.032, 0.153, -0.042 + 0.047 * sin(t * 6))),
          ramp(2.12, 4.16, t)
        )
        portrait(t < 4.12 ? 2.47 : t < 8.18 ? 1.39 : 1.82, 1.19)
        if (t < 4.12)
          shot(
            t,
            0,
            4.12,
            [2.37, 1.56, -13.97, 4.25, 0.88, -15.82, 46],
            [2.45, 1.23, -14.8, 4.26, 0.78, -15.98, 43]
          )
        else if (t < 8.18)
          shot(
            t,
            4.12,
            8.18,
            [5.04, 1.09, -14.97, 4.21, 1.11, -15.97, 35],
            [4.91, 1.02, -15.11, 4.27, 1.09, -16.04, 37]
          )
        else
          shot(
            t,
            8.18,
            13.93,
            [2.41, 0.91, -15.41, 4.34, 0.917, -15.9, 38],
            [2.73, 0.81, -15.81, 4.37, 0.937, -15.91, 36]
          )
        render(false)
      },
      () => {
        sunrise()
        weeks()
      }
    )
  }

  // The open hand is deliberately held until the player answers.
  function sunrise() {
    view.endLighting?.()
    set.room.visible = false
    const life = plaza(scene, true),
      morning = atmosphere(view, 'dawn')
    const sky = light.dawn
    scene.background.setHex(sky.fog)
    scene.fog.color.setHex(sky.fog)
    scene.fog.density = sky.density
    view.hemi.color.setHex(sky.sky)
    view.hemi.groundColor.setHex(sky.ground)
    view.hemi.intensity = sky.ambient
    view.sun.color.setHex(sky.key)
    view.sun.intensity = sky.strength
    view.sun.shadow.normalBias = 0.014
    view.rim.color.setHex(0xfff1d6)
    view.rim.intensity = 1.51
    view.sun.shadow.map?.setSize(1536, 1536)
    const rim = add(scene, new T.PointLight(0xffc275, 5.35, 5, 1.75), -1.56, 2.37, 1.25)
    daylight = (t) => {
      life(t)
      morning(t, { x: 0, z: 3 }, 0)
      rim.position.z = 1.27 + clamp(t - 32.93, 0, 10)
    }
    krit.wrap.visible = false
    krit.cane.visible = false
    dr = actor(scene, 'medic')
    if (g.story.puppy) {
      kid = node(scene)
      mali = puppy(kid)
      stay = { player: { x: 0, z: 0 }, crate: { x: 77, z: 0 }, rescued: true, puppy: body(1.69, 2.24, PI) }
    }
    offer = tether(scene)
    loop = add(scene, new T.Mesh(new T.TorusGeometry(0.095, 0.015, 6, 18), flat(0xf45027)))
    token = halfBiscuit(scene, true)
    token.visible = false
    g.room('morning')
    g.score('home')
  }
  function pup(t, dt, moving = 0) {
    if (!mali) return
    let dog = stay.puppy
    dog.z = 2.42 + moving + 1.75 * (1 - ramp(0, 2, moving))
    dog.x = 1.91 + 0.21 * sin(moving) - 1.16 * (1 - ramp(0, 2, moving))
    dog.speed = moving > 0.01 ? 1.17 : 0
    dog.a = moving > 0.01 ? 0 : PI + 1.17
    mali(stay, t, dt, 1)
  }
  function loose(t, f = 0) {
    krit.hand.getWorldPosition(a)
    mochi.mouth.getWorldPosition(b)
    c.copy(a)
    c.y -= 0.63
    c.z += 0.11 + 0.022 * sin(t * 1.63)
    c.lerp(b, f)
    loop.position.copy(c)
    loop.rotation.set(0.18, 0.54, 0.18 * sin(t))
    offer(a, c, 0.126)
  }
  function tableau(t, dt) {
    dr.place(t, -1.62, -6.43, 0.17)
    krit.place(t, -0.42, 0.04, 0.32, 'offer')
    mochi.place(t, 0.88, 2.72, PI + 0.44, 'sit')
    pup(t, dt)
    loose(t)
    daylight(t)
  }
  function weeks() {
    s.phase = 'weeks'
    g.sequence(
      'sight',
      17.56,
      ['WEEKS LATER   /   BANGKOK', 'The same leash'],
      [
        [0.67, null, 'bell'],
        [1.27, null, 'sparrow'],
        [3.34, 'Dr. Fah|The treatment worked. Read the smallest line.'],
        [6.64, 'Dr. Fah|Or tell me what you see.'],
        [9.5, 'Krit|Your red scarf. Every single whisker.'],
        [13.55, 'Krit|I can see all the way home, Mochi.'],
      ],
      (t, dt) => {
        const u = ramp(0.4, 9.1, t)
        portrait(t < 6.78 ? 6.2 : t < 10.01 ? 2.05 : 3.88, t < 6.78 ? 0.24 : 1.16)
        if (t < 10.01) {
          dr.place(t, -1.62, -6.43, 0.17, t < 7.4 ? 'wave' : 'idle')
          krit.place(
            t,
            -0.42,
            -7 + 7.04 * u,
            0.32 * ramp(8, 10, t),
            t < 9.22 ? 'walk' : 'offer',
            t < 8.91 ? 1.13 : 0
          )
          // Follow the scarf with his eyes before he names its color.
          krit.head.rotation.x += 0.29 * (ramp(7.25, 9.22, t) - (t >= 9.22 ? 1 : 0))
          krit.head.rotation.y += 0.1 * ramp(7.6, 9.18, t)
          mochi.place(t, 0.88, 2.72, PI + 0.44, 'sit')
          pup(t, dt)
          loose(t)
          daylight(t)
          if (t < 6.78)
            shot(
              t,
              0,
              6.78,
              [-4.18, 1.55, 7.64, 0, 2.36, -6.57, 49],
              [-2.83, 1.26, 5.91, -0.12, 1.44, -3.22, 46]
            )
          else
            shot(
              t,
              6.78,
              10,
              [0.17, 1.44, 2.08, -0.4, 1.4, -0.69, 37],
              [0.31, 1.49, 1.77, -0.42, 1.4, 0.01, 36]
            )
        } else {
          tableau(t, dt)
          shot(
            t,
            10,
            17.56,
            [3.65, 1.03, -0.54, 0.16, 1.025, 1.48, 39],
            [3.83, 1.07, 2.63, 0.16, 0.969, 1.42, 38]
          )
        }
        render(false)
      },
      choice
    )
  }
  function choice() {
    text('district', '')
    text('objective', '')
    text('controls', '')
    g.remember('ward', { leash: true })
    portrait(3.8, 0.71)
    s.phase = 'choice'
    s.t = 0
    for (let k of [
      'mission',
      'controls',
      'direction',
      'stick',
      'talk',
      'alert',
      'sense',
      'bark',
      'wait',
      'dash',
      'listen',
    ])
      hide(k)
    g.sayUntil = 0
    $('actions').className = 'single'
    action('pawkey', 'Take the leash', true)
  }
  function take() {
    s.phase = 'home'
    g.fx('wag')
    g.sequence(
      'leash',
      21.78,
      null,
      [
        [1.92, null, 'lead'],
        [3.41, 'Krit|It’s Sunday. Let’s go to the park.'],
        [6.59, 'Krit|I owe you something.'],
        [9.14, 'Krit|The other half.', 'wag'],
        [10.38, null, 'crunch'],
        [12.73, '', 'whistle'],
        ...(mali ? [[14.03, 'Krit|Mali, you too.', 'yip']] : []),
        [15.61, null, 'sparrow'],
        [16.89, 'Krit|Good boy, Mochi.'],
        [20.31, ''],
      ],
      (t, dt) => {
        const step = ramp(0.21, 2.05, t),
          walk = clamp(t - 11.93, 0, 10) * 1.05
        const feed = t > 6 && t < 11.82
        krit.place(
          t,
          -0.42,
          0.04 + walk,
          0.32 * (1 - ramp(10, 12.2, t)),
          t < 2.7 ? 'offer' : t < 5.9 ? 'pet' : feed ? 'comfort' : 'walk',
          walk ? 1.08 : 0
        )
        mochi.place(
          t,
          0.88 - 0.64 * step + 0.42 * ramp(10.6, 12.8, t),
          2.72 - 1.57 * step + walk + 0.19 * ramp(10.44, 12.88, t),
          PI + 0.44 + 0.14 * step + 2.56 * ramp(10.33, 12.46, t),
          t < 2.2 ? 'walk' : t < 10.6 ? 'wag' : 'guide',
          walk ? 1.05 : t < 2.11 ? 0.97 : 0
        )
        krit.touch(
          mochi.head.localToWorld(b.set(0.048, 0.152, -0.045 + 0.059 * sin(t * 5))),
          ramp(2.51, 3.8, t) * ramp(6.69, 5.63, t)
        )
        krit.touch(mochi.mouth.getWorldPosition(b), ramp(7.51, 9.61, t) * ramp(11.28, 10.47, t))
        pup(t, dt, walk)
        daylight(21 + t)
        portrait(t < 3.67 ? 1.74 : t < 6.21 ? 2.91 : t < 11.4 ? 2.14 : 3.89, t < 11.4 ? 1.4 : 0.12)
        if (t < 3.67) loose(t, ramp(1.06, 1.83, t))
        else {
          offer(null)
          loop.visible = false
        }
        token.visible = t >= 7.12 && t < 10.42
        if (token.visible) {
          krit.hand.getWorldPosition(a)
          mochi.mouth.getWorldPosition(b)
          token.position.lerpVectors(a, b, 0.11 + 0.89 * ramp(9.41, 10.3, t))
          token.position.y += 0.034
        }
        if (t < 3.67)
          shot(t, 0, 3.67, [2.41, 0.56, 2.36, 0.29, 0.7, 1.23, 37], [1.81, 0.56, 1.08, 0.18, 0.74, 0.97, 36])
        else if (t < 6.21)
          shot(
            t,
            3.67,
            6.21,
            [-2.89, 1.06, 1.44, -0.04, 1.03, 0.76, 38],
            [-2.81, 0.95, 1.05, 0.03, 1.01, 0.77, 38]
          )
        else if (t < 11.4)
          shot(
            t,
            6.21,
            11.4,
            [2.28, 1.13, 0.33, 0.04, 1.02, 0.73, 38],
            [2.03, 0.77, 0.47, -0.03, 0.975, 0.72, 37]
          )
        else if (t < 16.7)
          shot(
            t,
            11.4,
            16.7,
            [-1.83, 0.46, 5.89, 0.24, 0.95, 1.36, 38],
            [-1.66, 0.63, 10.02, 0.34, 0.92, 5.86, 39]
          )
        else
          shot(
            t,
            16.7,
            21.78,
            [1.73, 1.06, 1.29, 0.33, 1.14, 5.76, 47],
            [0.24, 1.08, 1.63, 0.03, 1.97, 11.04, 53]
          )
        render(t >= 3.67, 0.45, krit.freeHand)
      },
      finish
    )
  }
  function finish() {
    // Krit kneels for the photograph. Settle the procedural rig even if the
    // player skipped the previous shot, then expose a single frame.
    let print
    try {
      print = printPhoto(
        view,
        () => {
          token.visible = loop.visible = false
          offer(null)
          dr.hide()
          krit.cane.visible = false
          const turn = 3.46,
            co = cos(turn),
            si = sin(turn)
          const x = (x, z) => x * co + z * si,
            z = (x, z) => z * co - x * si + 4.28
          for (let i = 0; i <= 19; i++) {
            const t = 6.7 + i * 0.079
            krit.place(t, x(-0.28, 0), z(-0.28, 0), turn + 0.4, 'pet')
            mochi.place(t, x(0.36, 0.47), z(0.36, 0.47), turn - 0.34, 'sit')
          }
          krit.head.rotation.x = -0.54
          krit.head.rotation.y = -0.37
          krit.head.rotation.z = 0.065
          mochi.skull.rotation.set(0.3, 0.35, -0.13)
          krit.touch(mochi.head.localToWorld(a.set(-0.081, 0.099, -0.041)), 1)
          if (mali) {
            Object.assign(stay.puppy, { x: x(-0.51, 0.71), z: z(-0.51, 0.71), speed: 0, a: turn + 0.29 })
            mali(stay, 4.61, 0.01, 1)
          }
          daylight(26)
          view.rim.position.set(-3, 4, -8)
          view.rim.intensity = 1.89
          view.frame([x(0.08, 3.31), 1.06, z(0.08, 3.31)], [x(0, 0.28), 0.638, z(0, 0.28)], 34.5)
          render(true, 0.38, krit.freeHand)
        },
        !!mali,
        g.options.thai
      )
    } catch (e) {
      // A device without enough GPU memory for a high-res print can still finish.
      console.warn('Photograph unavailable', e)
    }
    g.complete(print)
  }
  function update(dt, m) {
    s.t += dt
    if (s.phase === 'choice') {
      if (Math.floor((s.t - dt) / 8) !== Math.floor(s.t / 8)) g.fx('sparrow', 0.66 * sin(s.t))
      tableau(18 + s.t, dt)
      view.frame([3.83, 1.07, 2.63], [0.16, 0.969, 1.42], 38)
      render(false)
      return
    }
    ward(dt, m)
  }
  return {
    s,
    view,
    start,
    update,
    action(k) {
      if (s.phase === 'choice') {
        if (k === 'paw') take()
        return
      }
      if (s.phase !== 'search') return
      if (k === 'sense' || k === 'listen') sniff()
      if (k === 'paw' && close()) reunion()
    },
    focus() {
      if (s.phase === 'search') sniff()
    },
    drag(dx, dy) {
      auto = null
      yaw -= dx * 0.006
      pitch = clamp(pitch - dy * 0.006, -0.46, 0.77)
    },
    help: '<p>Move with WASD or the stick. Use <b>F</b> to sniff. Hold <b>Q</b> as you walk to follow the turns. Press <b>R</b> near Krit.</p>',
  }
}
