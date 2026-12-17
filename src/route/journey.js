import { stage, V, PI, cos, sin, clamp, add, T } from '../stage.js'
import { movement } from '../lanes.js'
import { rescue, puppy } from '../rescue.js'
import { Route } from './run.js'
import { delta, damp } from '../math.js'
import { gap, point, agent, followPath, direction } from './paths.js'
import { light, atmosphere, skyline } from './air.js'
import { props, incline } from './props.js'
import { motorway, siam } from './city.js'
import { cloud } from './cloud.js'
import { yaowarat } from './chinatown.js'
import { field } from './palace.js'
import { hunters } from './actors.js'
import { lens, curvedLead } from './lens.js'
import { routeHud, controls } from './hud.js'
import { effects } from './effects.js'
import { films } from './films.js'

const districts = { motorway, cloud, siam, yaowarat, field }
export function districtScene(g, data = {}, id = g.id) {
  const storyAtEntry = id === g.id ? g.story : { ...g.story }
  const s = new Route(id, storyAtEntry, data, emit, g.demo)
  // The live pitch has time to show the feint after the first knee.
  // Keep the shortened, player-controlled rehearsal at one opening.
  if (id === 'field' && g.presenter) s.winCount = 2
  const view = stage(light[id])
  const { scene, mochi, krit, render } = view
  const sky = atmosphere(view, id)
  skyline(scene, id)
  const world = districts[id](view, s)
  const objects = props(scene, s.plan)
  const walkers = s.enemies.length ? hunters(scene, s) : null
  const kennel = id === 'motorway' ? rescue(scene) : null
  const friend = g.story.puppy && id !== 'motorway' && id !== 'field' ? puppy(scene) : null
  if (friend) {
    s.puppy = agent(s.krit.x - 0.63, s.krit.z + 0.68, PI, 0.204)
    s.crate = point(-100, 80)
    s.rescued = true
  }
  const cam = lens(view, s, g),
    leash = curvedLead(view, s)
  const fx = effects(view, s)
  const hud = routeHud(g, s, view, cam, fx)
  const story = films({ g, id, s, view, world, cam, fx, objects, pose, ambience })
  const at = new V()
  let nextStep = 0,
    glance = 0,
    tension = 0
  krit.wrap.visible = true
  krit.radio.visible = !!g.story.radio || ['siam', 'yaowarat', 'field'].includes(id)
  mochi.sample.visible = true
  const warm = add(scene, new T.PointLight(0xffdda5, 1.95, 4, 1.63))
  function emit(type, value) {
    if (type === 'fx') {
      const q = value.at,
        p = s.player
      const d = q ? gap(q, p) : 1
      const pan = q
        ? clamp(((q.x - p.x) * cos(cam.yaw) + (q.z - p.z) * sin(cam.yaw)) / Math.max(1, d), -0.93, 0.93)
        : 0
      g.fx(value.name, pan)
    } else if (type === 'save') g.remember(id, value)
    else if (type === 'scent') cam.focus()
    else if (type === 'refocus') cam.focus(true)
    else if (type === 'fail') {
      g.fail(
        id === 'field' ? 'Try the bell again' : 'Stay with him',
        id === 'field'
          ? 'Bark at a bell and sidestep the rush. Run out of the red circle before he lands. After the double charge, bark on gold.'
          : 'Cross with quiet steps. A parked car muffles footsteps. Use your bark away from Krit, then lead him out.'
      )
    } else story.on(type, value)
  }
  function pose(t, dt, movie = false) {
    const { player: p, krit: k } = s
    const y = s.height(p.x, p.z),
      ky = s.height(k.x, k.z)
    const worship = !s.active
    const dogPose = s.gripping
      ? 'pull'
      : s.bark > 0.12
        ? 'bark'
        : s.dash > 0
          ? 'dash'
          : s.pain > 0.48
            ? 'fear'
            : s.heart > 0
              ? 'wag'
              : s.phase === 'answer'
                ? 'sniff'
                : worship
                  ? 'fear'
                  : s.sense > 7.25 || s.quiet
                    ? 'sniff'
                    : s.linked
                      ? 'guide'
                      : 'idle'
    const hPose =
      s.heart > 0
        ? 'pet'
        : worship
          ? 'shield'
          : s.id === 'cloud' && s.wait
            ? 'seated'
            : s.id === 'field'
              ? s.boss.move === 'charge' || s.shock > 0.49
                ? 'shield'
                : 'idle'
              : s.wait
                ? 'duck'
                : k.stagger > 0
                  ? 'weak'
                  : 'idle'
    const taut = s.linked ? clamp((gap(p, k) - 1.6) * 0.87) : 0
    tension = damp(tension, taut, 12, dt)
    const check = s.linked && (tension > 0.36 || k.stagger || (p.speed < 0.26 && sin(t * 1.72) > 0.59))
    const turn = delta(p.a, Math.atan2(p.vx, p.vz))
    glance = damp(
      glance,
      check
        ? clamp(delta(p.a, direction(p, k)), -0.72, 0.72)
        : p.speed > 0.3
          ? clamp(turn * 0.64, -0.51, 0.51)
          : 0,
      9,
      dt
    )
    const dog = mochi.place(t, p.x, p.z, p.a, dogPose, Math.min(8, p.speed), y + 0.026, glance)
    dog.root.rotation.x = incline(s.plan, p.x, p.z)
    dog.root.rotation.order = 'XYZ'
    dog.root.rotation.z = s.pain * 0.038 * sin(32 * t) + p.stagger * 0.88 * sin(p.a) * cos(t * 8)
    const impact = clamp(p.stagger / 0.21)
    dog.root.position.y += 0.119 * sin(PI * impact)
    dog.root.rotation.x += 0.21 * sin(PI * impact)
    dog.shade.rotation.x = -PI / 2 + incline(s.plan, p.x, p.z)
    dog.shade.position.y = y + 0.048
    const seated = hPose === 'seated'
    const man = krit.place(
      t,
      k.x,
      seated ? k.z - 1.028 : k.z,
      seated ? 0.19 : k.a,
      hPose,
      Math.min(5.6, k.speed),
      ky + 0.013
    )
    if (seated) krit.head.rotation.y -= 0.5
    else if (s.linked && !movie && !s.heart && !k.stagger) {
      // Draw the actual grip toward the harness under load.
      const reach = direction(k, p)
      krit.head.rotation.y += clamp(delta(k.a, reach), -0.55, 0.55) * 0.61
      krit.touch(
        at.set(k.x + 0.51 * sin(reach), ky + 1.026 + 0.09 * tension, k.z + 0.51 * cos(reach)),
        0.32 + 0.63 * tension
      )
    }
    man.shade.rotation.x = -PI / 2 + incline(s.plan, k.x, k.z)
    man.shade.position.y = ky + 0.043
    if (s.heart > 0.18) {
      mochi.head.localToWorld(at.set(0.032, 0.136, -0.027 + 0.063 * sin(t * 10.4)))
      krit.touch(at, clamp((1.38 - s.heart) * 4) * clamp(s.heart * 3))
    }
    if (s.id === 'cloud' && s.wait && p.z < -59) krit.hide()
    warm.position.set(p.x + 0.58, y + 1.34, p.z + 0.63)
    if (friend) {
      if (!movie && dt) {
        const next = (s.wait && s.id === 'cloud') || gap(p, k) > 4 ? k : p
        followPath(s.puppy, next, Math.max(4.23, p.speed + 0.6), dt, s, 0.86)
      }
      friend(s, t, dt, 1)
    }
    if (kennel) kennel.update(s, t, mochi.mouth.getWorldPosition(at))
  }
  function ambience(t, movie = false) {
    if (movie) leash(0, false)
    const p = s.player
    walkers?.(t)
    world.animate(t, movie)
    for (const { lamp, b, v } of objects) {
      if (lamp) lamp.material.opacity = 0.42 + 0.38 * cos(4 * t + b.z)
      if (id !== 'yaowarat') v.visible = gap(p, b) < 66
    }
    sky(t, p, s.height(p.x, p.z))
    fx.update(t, movie)
  }
  function update(dt, m) {
    const [x, z] = movement(m, cam.yaw)
    for (let n = dt; n > 1e-6; n -= 1 / 60) {
      s.tick(Math.min(n, 1 / 60), x, z, g.options.relaxed)
      if (g.mode !== 'play') return
    }
    const t = s.time
    pose(t, dt)
    const fade = cam.update(dt, m)
    ambience(t)
    render(leash(dt, fade), 0.44)
    hud.draw()
    const traffic = s.car ? clamp((16 - gap(s.car, s.player)) / 14) : 0
    if (!s.wait && s.krit.speed > 0.64 && t > nextStep) {
      nextStep = t + 0.57 / (1 + s.krit.speed * 0.27)
      g.fx(s.quiet ? 'softStep' : 'boot', -0.13)
    }
    g.ambience(dt, s.player.speed, s.danger, traffic, ['field', 'cloud'].includes(id))
  }
  function action(key, m = { x: 0, z: 0 }) {
    if (key === 'listen') {
      cam.focus()
      g.fx('listen')
      return
    }
    s.action(key, ...movement(m, cam.yaw))
  }
  return {
    view,
    s,
    world,
    cam,
    fx,
    start() {
      hud.init()
      if (s.phase !== 'start' && id === 'cloud') cam.focus(true)
      story.start()
    },
    action,
    update,
    drag: cam.drag,
    zoom: cam.zoom,
    focus: () => cam.focus(),
    map: hud.map,
    mapKey: '<p>White arrow · Mochi and view   /   Mint · Krit   /   Gold · Destination   /   Red · Danger</p>',
    help:
      controls[id] +
      '<p>WASD or stick to move. Move the mouse or drag on touch to look. Hold Q or Face to keep the trail in view. M opens the map. L locks the pointer for longer turns.</p>',
  }
}
