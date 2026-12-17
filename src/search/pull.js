import { Evacuation } from './rescue.js'
import { ring, PI, cos, sin, clamp } from '../stage.js'
import { $, hide, text, html, display, life, action, touch, goal } from '../ui.js'

export function evacuation(g, view, crowd, group, back, bag, fog) {
  const { mochi, krit, frame, render, project, scene } = view
  let run
  const green = ring(scene, 0x85ffbc, 0.97, 0.069),
    rim = ring(scene, 0xffca50, 0.61, 0.069),
    call = ring(scene, 0xffbd48, 1, 0.069)
  function hideMarks() {
    green.visible = rim.visible = call.visible = false
  }
  hideMarks()
  function start() {
    run = new Evacuation(g.story.seed, (event) => {
      if (event === 'alarm') g.fx('tugs')
      else g.fx(event)
    })
    g.remember('airport', { evacuating: true })
    g.score('chase')
    mochi.sample.visible = true
    krit.wrap.visible = false
    bag.root.visible = true
    bag.hinge.rotation.x = -1.47
    bag.vials.forEach((v) => (v.visible = false))
    back.userData.roof.visible = false
    document.body.classList.remove('search')
    $('stage').className = 'cctv rescue'
    for (let id of ['searchUI', 'talk', 'sense', 'listen', 'dash', 'protection']) hide(id)
    for (let id of ['actions', 'controls', 'mission', 'stick']) hide(id, false)
    html('controls', '<b>A D</b> Steer &nbsp; <b>E</b> Bark &nbsp; <b>R</b> Pull')
    text('district', 'Terminal   /   Camera C14')
    $('senseGlow').style.opacity = 0
  }
  function draw() {
    const { x, z, hx, hz, t, next, wait, cool, running, lanes } = run
    crowd.start()
    for (let i = 0; i < group.length; i++) {
      let q = group[i],
        lane = lanes[i % 2],
        dir = -lane.side
      let p = Math.floor(i / 2)
      const c = lane.cleared ? clamp((t - lane.at) / 1.45, 0, 1) : 0
      const step = (p * 1.12 + t * (p % 2 ? 3.1 : 2.8)) % 10.1
      const x = dir * (step - 1.19 + c * 10.2)
      const z = lane.z + 0.43 * sin(7 * p) + 0.068 * cos(11 * t + p)
      if (Math.abs(x) < 13.71)
        crowd.person({ ...q, x, z, a: (dir * PI) / 2, speed: 3 }, t * 1.73, {
          bag: i % 4 === 0,
          reach: i % 7 === 0 ? 0.6 : 0.11,
        })
    }
    crowd.finish()
    const pose = cool > 1.19 ? 'bark' : run.pulling ? 'pull' : 'listen'
    mochi.place(t, x, z, run.heading, pose, run.speed)
    krit.place(t, hx, hz, Math.atan2(x - hx, z - hz), 'weak', running)
    rim.visible = true
    rim.position.set(x, 0.047, z)
    call.visible = cool > 0.53
    if (call.visible) {
      call.scale.setScalar(0.5 + 5 * (1.51 - cool))
      call.position.set(x, 0.19, z)
      call.material.opacity = cool - 0.53
    }
    green.visible = !!next
    if (next) {
      green.scale.setScalar(1 + 0.095 * cos(t * 4.9))
      green.position.set(next.side * 2.79, 0.056, next.z)
    }
    fog(0, z * 0.36 - 0.68, 1.69 + 0.22 * Math.min(t, 10))
    const narrow = view.cam.aspect < 1,
      focus = z + 1
    frame([0, 10.49, focus + 6.36], [0, 0.69, focus], narrow ? 49 : 48)
    render()
    const arrow = next?.side > 0 ? 'right' : 'left'
    const gap = next ? { x: next.side * 2.78, z: next.z } : null
    text(
      'objective',
      !run.pulling
        ? 'Pull Krit clear of the cloud'
        : !next
          ? 'Reach the corridor'
          : wait
            ? 'Make a gap in the crowd'
            : 'Steer through the gap'
    )
    action('pawkey', run.pulling ? '' : 'Pull', true)
    action('bark', run.pulling ? 'Bark' : '', wait, false, cool / 1.51)
    if (!g.options.relaxed && run.pulling) {
      hide('protection', false)
      life(Math.ceil(run.air / 7.34), 'AIR', Math.ceil(run.air) + ' s')
    } else hide('protection')
    goal(next && run.pulling ? project(gap, 0.088) : null, 'Gap', null, true)
    display(
      'alert',
      g.presenter
        ? wait
          ? 'The crowd closes in'
          : ''
        : !run.pulling
          ? touch()
            ? 'Tap Pull to help Krit'
            : 'R · Take the strain'
          : !next
            ? 'Keep pulling…'
            : (touch() ? 'Steer ' : 'Move ') + arrow + (touch() ? ' or tap Bark' : ' or bark with E')
    )
    $('red').style.opacity = g.options.relaxed ? 0 : clamp(0.56 - run.air / 25, 0, 0.5)
  }
  function update(dt, move) {
    for (let n = dt; n > 1e-6; n -= 1 / 60) run.tick(Math.min(1 / 60, n), move.x, move.z, g.options.relaxed)
    g.ambience(dt, run.speed, 0.69)
    draw()
    if (!run.air) {
      g.fail(
        'Out of breath',
        'Steer toward each mint circle to get around the stampede. A bark can also clear a gap.'
      )
      return
    }
    if (!run.done) return
    hideMarks()
    $('red').style.opacity = 0
    g.story.airportCalls = run.count
    g.film(
      2.58,
      null,
      [
        [0.05, 'Krit|I’ve got you…', 'breath'],
        [1.34, '', 'static'],
      ],
      (t) => {
        // Carry the last stride and turn into the tracking shot.
        const ease = Math.exp(-6 * t)
        const z = run.z + 0.79 * t + ((run.running - 0.79) * (1 - ease)) / 6
        const speed = 0.79 + (run.running - 0.79) * ease
        mochi.place(run.t + t, run.x, z, run.heading * ease, 'pull', speed)
        krit.place(run.t + t, run.hx, z - 1.36, Math.atan2(run.x - run.hx, 1.36), 'weak', speed)
        $('stage').classList.toggle('lostSignal', t > 1.33)
        frame([run.x - 2.41, 1.02, z + 2.15], [run.x, 0.78, z - 0.35], 43)
        back.userData.roof.visible = true
        render()
      },
      () => g.enter('motorway')
    )
  }
  return {
    start,
    update,
    action: (k) => run.action(k),
    get state() {
      return run
    },
  }
}
