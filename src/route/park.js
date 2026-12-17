import { T, V, stage, ball, glow, ring, shadow, random, canvasMap, sin, ramp, dust, PI } from '../stage.js'
import { master } from './master.js'
import { light, atmosphere } from './air.js'
import { Fetch } from './fetch.js'
import { lens } from './lens.js'
import { movement } from '../lanes.js'
import { followPath, gap } from './paths.js'
import { action, hide, text, html, goal, touch, display } from '../ui.js'
import { map } from './hud.js'
import { scentTrail } from '../siriraj.js'
import { puppy } from '../rescue.js'

function parkScene(view) {
  const { scene } = view
  const rng = random(1422)
  const grass = canvasMap(512, 512, (g, w, h) => {
    g.fillStyle = '#6b8542'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 11000; i++) {
      g.fillStyle = rng.pick(['#ccbc5d33', '#26473255', '#a7b6544d', '#89a75d48', '#49613060'])
      g.fillRect(rng(0, w), rng(0, h), rng(1, 5), rng(2, 13))
    }
  })
  grass.wrapS = grass.wrapT = T.RepeatWrapping
  grass.repeat.set(24, 24)
  const water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
    varying vec3 pt;
    void main(){
     pt=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
   uniform float time;
   varying vec3 pt;
   void main(){
    vec2 q=pt.xz;
    float a=sin(3.*q.x+9.2*q.y+1.8*time+sin(3.1*q.y+time));
    float b=sin(15.*q.y+1.1*q.x+2.*a+2.4*time);
    float v=sin(26.*q.y+sin(2.4*q.x+time)+3.9*a);
    vec3 n=normalize(vec3(.051*b,1.,.073*v));
    vec3 ray=normalize(cameraPosition-pt);
    float f=pow(1.-max(.0,dot(n,ray)),2.);
    vec3 c=mix(vec3(.019,.139,.124),vec3(.35,.61,.67),f*.86);
    c*=.95+.086*b+.035*v;
    float d=dot(reflect(-ray,n),normalize(vec3(.6,.16,-.78)));
    c+=vec3(1.,.79,.35)*(pow(max(.0,d),121.)*1.6+.39*smoothstep(2.63,2.97,v+b+a));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
  })
  master(scene, 'lumphini', new T.MeshStandardMaterial({ map: grass }), water)
  // Clusters of short blades and small fallen blossoms on either side of
  // the paths. They share a single draw and sit below the printed trail.
  const blades = new T.InstancedMesh(
    new T.ConeGeometry(0.014, 0.12, 3),
    new T.MeshStandardMaterial({ roughness: 0.91 }),
    globalThis.LOW ? 1450 : 7910
  )
  const o = new T.Object3D(),
    dye = new T.Color()
  let x, z
  for (let i = 0; i < blades.count; i++) {
    if (i % 9 === 0) {
      x = rng(-18.6, 39.46)
      z = rng(-44.7, 21.74)
    }
    // Keep the lake and its footpath open.
    const off = (x > 1 && z < -9) || (x < 1 && Math.abs(z + 1) < 2)
    o.position.set(x + rng(-0.41, 0.41), -0.004, z + rng(-0.33, 0.33))
    o.rotation.set(rng(-0.63, 0.39), rng(0, 6.28), rng(-0.57, 0.83))
    o.scale.setScalar(off ? 0 : rng(0.48, 1.32))
    o.updateMatrix()
    blades.setMatrixAt(i, o.matrix)
    blades.setColorAt(i, dye.setHex(rng.pick([0x507142, 0x678449, 0x709243, 0xabbf48, 0xa69a43])))
  }
  scene.add(blades)
  const petals = dust(scene, 242, 31, -14, 27, 0xffdf9d)
  return (t) => {
    water.uniforms.time.value = t
    petals(t)
  }
}

function tennisBall(scene) {
  const rng = random(342)
  const map = canvasMap(512, 256, (g, w, h) => {
    g.fillStyle = '#e58725'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#fff6c7'
    g.lineWidth = 9
    g.beginPath()
    for (let i = 0; i <= w; i++) g.lineTo(i, h * (0.5 + 0.31 * sin((i / w) * 4 * PI)))
    g.stroke()
    for (let j = 0; j < 4000; j++) {
      g.fillStyle = rng.pick(['#5c37144f', '#f8ec9d44', '#71451299'])
      g.fillRect(rng(0, w), rng(0, h), rng(1, 3), rng(1, 4))
    }
    for (let j = 0; j < 24; j++) {
      g.fillStyle = '#63311170'
      g.beginPath()
      g.arc(rng(0, w), rng(0, h), rng(3, 16), 0, 2 * PI)
      g.fill()
    }
  })
  return ball(scene, new T.MeshStandardMaterial({ map, roughness: 0.84, emissive: 0x401002 }), 0, 0, 0, 0.089)
}

export function sunday(g) {
  const s = new Fetch(g.story.seed, emit)
  const view = stage({
    ...light.cloud,
    fog: 0xffe3b9,
    density: 0.0158,
    ground: 0x8e8c69,
    key: 0xffd59e,
    ambient: 1.53,
  })
  const { scene, mochi, krit, render, shot } = view
  const sky = atmosphere(view, 'cloud'),
    air = parkScene(view),
    cam = lens(view, s, g)
  const mali = g.story.puppy ? puppy(scene) : null
  const route = scentTrail(scene, s.height, 25)
  const prop = tennisBall(scene),
    mark = ring(scene, 0xffcd5a, 0.57, 0.037, 0.81)
  const spot = shadow(scene, 0, 0.072, 0, 0.4, 0.4, 0.88)
  const glimmer = glow(scene, 0xffce77, 0, 0, 0, 0.88, 0.87, 0.41)
  const a = new V(),
    b = new V()
  let next = 0,
    rest = false,
    preview = [],
    refresh = 0
  krit.pack.visible = krit.radio.visible = krit.wrap.visible = krit.cane.visible = mochi.sample.visible = false
  function emit(name) {
    switch (name) {
      case 'launch':
        g.fx('wag')
        g.say('Krit|Go on, get it!', 1.8)
        break
      case 'return':
        g.fx('yip')
        g.say(
          s.returns % 3 === 0 ? 'Krit|You could do this all day.' : 'Krit|Oh, lovely. Right on my trousers.',
          2.1
        )
        break
      case 'blocked':
        g.say('Krit|Let’s find a little more room.')
        break
      case 'rest':
        rest = true
        break
      case 'bounce':
        g.fx('ball')
        break
      case 'pickup':
        cam.focus()
        g.fx('grip')
        break
      case 'whistle':
        g.fx('whistle')
        break
      default:
        g.fx(name)
    }
  }
  function pose(t, dt) {
    const p = s.player,
      k = s.krit,
      u = s.age,
      h = s.phase
    const handoff = h === 'return'
    const wind = h === 'toss' ? ramp(0.02, 0.56, u) : h === 'fetch' ? ramp(0.62, 0, u) : 0
    const arc = h === 'toss' ? ramp(0.48, 0.86, u) : h === 'fetch' ? ramp(0.62, 0, u) : 0
    const moving = s.dash > 0 ? 'dash' : s.bark ? 'bark' : s.sense > 5.91 && h === 'fetch' ? 'sniff' : 'guide'
    mochi.place(t, p.x, p.z, p.a, handoff ? 'wag' : moving, p.speed, 0.05)
    krit.place(t, k.x, k.z, k.a, handoff ? 'pet' : h === 'walk' ? 'idle' : 'offer', k.speed, 0.047)
    if (handoff) {
      krit.touch(mochi.mouth.getWorldPosition(a), ramp(0, 0.71, u) * ramp(1.96, 1, u))
      krit.touch(
        mochi.head.localToWorld(b.set(0.02, 0.134, -0.031 + 0.049 * sin(t * 8.4))),
        ramp(1.13, 1.7, u) * ramp(2.26, 1.81, u)
      )
    }
    const arm = krit.arms[1]
    if (wind > 0) {
      krit.torso.rotation.y += wind * 0.54 - arc * 0.84
      arm.arm.rotation.x += wind * 1.41 - arc * 3.12
      arm.fore.rotation.x -= wind * 0.63 - arc * 0.81
    }
    krit.hand.getWorldPosition(a)
    mochi.mouth.getWorldPosition(b)
    prop.rotation.x += dt * (h === 'fetch' ? -Math.hypot(s.ball.vx, s.ball.vz) * 1.84 : 1)
    if (h === 'fetch') {
      const q = s.ball
      prop.position.set(q.x, q.y, q.z)
      spot.position.set(q.x, 0.074, q.z)
      spot.material.opacity = 0.69 / (1 + q.y * 0.86)
      mark.position.set(q.x, 0.08, q.z)
      mark.scale.setScalar(0.78 + 0.11 * sin(6 * t))
    } else if (h === 'carry') prop.position.copy(b)
    else if (handoff) prop.position.lerpVectors(b, a, ramp(0.54, 0.93, u))
    else prop.position.copy(a)
    mark.visible = spot.visible = glimmer.visible = h === 'fetch'
    glimmer.position.copy(prop.position)
    if (mali) {
      followPath(s.puppy, s.player, Math.min(6.1, 3.12 + p.speed), dt, s, 1.04)
      mali(s, t, dt, 1)
    }
    air(t)
    sky(t, p, 0.03)
  }
  function resume() {
    document.body.classList.add('district-view')
    for (const key of ['mission', 'controls', 'actions', 'stick', 'radar']) hide(key, false)
    hide('protection')
    html('controls', '<b>WASD</b> Move &nbsp; <b>Mouse</b> Look &nbsp; <b>M</b> Map')
  }
  function start() {
    g.score('home')
    g.film(
      7.67,
      ['SUNDAY    /    LUMPHINI PARK', 'Off duty'],
      [
        [0.4, '', 'sparrow'],
        [1.86, 'Krit|Found it. Under the passenger seat.'],
        [4.86, 'Krit|Still muddy. Ready?', 'wag'],
      ],
      (t, dt) => {
        const p = s.player,
          k = s.krit
        p.a = -0.7 + t * 0.013
        k.a = 2.473
        pose(t, dt)
        if (t < 3.79)
          shot(t, 0, 3.79, [18.34, 7.13, -8.41, 7.8, 0.7, 1.1, 48], [13.31, 3.61, -4.98, 7.8, 0.79, 2.37, 46])
        else
          shot(
            t,
            3.79,
            7.67,
            [10.68, 1.29, 4.33, 7.88, 0.96, 2.51, 45],
            [10.36, 0.92, 4.29, 7.89, 0.97, 2.51, 42]
          )
        render(false)
      },
      () => {
        s.age = 1
        s.player.a = PI
        s.krit.a = PI
        resume()
        cam.drag(0, 0)
      }
    )
  }
  function update(dt, m) {
    const [x, z] = movement(m, cam.yaw)
    for (let n = dt; n > 1e-6; n -= 1 / 60) s.tick(Math.min(n, 1 / 60), x, z)
    const h = s.phase,
      p = s.player,
      t = s.time
    pose(t, dt)
    cam.update(dt, m)
    const [name, q] = s.goal
    if (s.sense > 0 && t > refresh) {
      preview = s.path(p, q, 0.4)
      refresh = t + 0.3
    }
    route(preview, t, s.sense > 0)
    render(false)
    if (t > next) {
      map(s, cam.yaw, false, preview)
      next = t + 0.11
    }
    text('district', 'Lumphini Park    /    ' + s.returns + ' fetched')
    text(
      'objective',
      {
        walk: 'Go for a walk or ask to play.',
        toss: 'Watch his hand.',
        fetch: 'Find the muddy ball.',
        carry: 'Bring it back to Krit.',
        return: 'Good boy.',
      }[h]
    )
    goal(
      h === 'fetch' || h === 'carry' ? view.project(q, h === 'fetch' ? s.ball.y + 0.52 : 1.95) : null,
      name,
      gap(q, p),
      h === 'carry'
    )
    action('bark', h === 'walk' ? 'Play' : h === 'fetch' ? 'Bark' : '', h === 'walk')
    action('pawkey', s.near && h === 'fetch' ? 'Fetch' : s.near && h === 'carry' ? 'Give ball' : '', s.near)
    action('sense', 'Scent', false)
    action('dash', 'Dash', false, false, s.cool / 1.37)
    action('listen', 'Face')
    let msg = ''
    if (h === 'walk' && s.age < 6) msg = touch() ? 'Tap Play for a throw' : 'E   ·   Ask Krit to throw'
    if (h === 'fetch' && s.near) msg = touch() ? 'Tap Fetch' : 'R   ·   Fetch the ball'
    if (h === 'carry' && s.near) msg = touch() ? 'Tap Give ball' : 'R   ·   Give it to Krit'
    display('alert', g.presenter ? '' : msg)
    g.ambience(dt, p.speed, 0, 0, true)
    if (rest) {
      rest = false
      g.menuFrom = 'play'
      g.panel(
        'Lumphini Park    /    Sunday',
        'One more?',
        '<p>Krit has grass on his knees. The ball is muddy again.</p>',
        [
          ['Keep playing', () => g.resume()],
          ['Infinite Corridor', () => g.enter('campus')],
          ['Scent trials', () => g.trials()],
          ['Title', () => g.home()],
        ],
        () => g.resume()
      )
    }
  }
  return {
    s,
    view,
    cam,
    start,
    update,
    drag: cam.drag,
    zoom: cam.zoom,
    focus: () => cam.focus(),
    map: () => map(s, cam.yaw, true, preview),
    help: '<p>Take a walk with Krit. Press <b>E</b> for a throw, then <b>R</b> near the ball and again by Krit. <b>F</b> shows a trail. Hold <b>Q</b> to keep facing it. Play as long as you like.</p>',
    action(key, m = { x: 0, z: 0 }) {
      if (key === 'listen') {
        cam.focus()
        return
      }
      s.action(key, cam.yaw, ...movement(m, cam.yaw))
      if (key === 'sense') cam.focus()
    },
  }
}
