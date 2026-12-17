import {
  stage,
  actor,
  bake,
  PI,
  box,
  node,
  ball,
  post,
  sign,
  glow,
  ring,
  flat,
  skin,
  dust,
  pavement,
  shadow,
  random,
  ramp,
  sin,
  cos,
  clamp,
} from './stage.js'
import { skyline } from './sets.js'
import { vehicle } from './vehicles.js'
import { body, distance, angleTo, step, seek, follow, lens, inside, movement, clearLine } from './lanes.js'
import { $, hide, text, html, display, goal, action, life, touch } from './ui.js'
const glass = [
  { x: 1.65, z: 5, w: 7.71, d: 2 },
  { x: -3.62, z: -2.6, w: 4.1, d: 1.3 },
  { x: -2.4, z: -16, w: 6.26, d: 1.7 },
  { x: 4.77, z: -21, w: 2.6, d: 1.75 },
]
const door = { x: -3.2, z: -8, w: 4.2, d: 0.34 }
const benches = [
  [-4.73, 1.5, 2.46],
  [4.5, 10, 3.15],
  [4, -3.67, 3.6],
  [2.26, 1.64, 3.33],
  [-4.69, -20, 2.51],
  [3.87, -13, 4],
]
const walls = [
  { x: -6.5, z: -6, w: 1, d: 46 },
  { x: 6.5, z: -6, w: 1, d: 46 },
  { x: 0, z: 16, w: 14, d: 1 },
  { x: 0, z: -28, w: 14, d: 1 },
  { x: -5.65, z: -8, w: 1.2, d: 0.77 },
  { x: 2.42, z: -8, w: 7.16, d: 0.77 },
  ...benches.map(([x, z, w]) => ({ x, z, w, d: 0.91 })),
]
const panel = { x: -1.41, z: -7.21 },
  truck = { x: 1.04, z: -25.25 }
function concourse(scene) {
  const r = random(23),
    metal = 0x364a60,
    white = flat(0xf6ffe7),
    warm = flat(0xffb74d),
    red = flat(0xff4631),
    steel = 0x7f909a
  const set = node(scene)
  pavement(scene, 20, 52, -5, '#526579', 1, '#263e4e')
  skyline(set, -48, 0x526d8f)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = 14 - i * 4.37
      box(set, metal, 6.19 * s, 3, z, 0.23, 6.21, 0.19)
      box(set, 0x455568, 6.1 * s, 0.402, z, 0.25, 0.815, 4.37)
      box(set, 0x1d2837, 6.01 * s, 1.17, z, 0.14, 0.107, 4.37)
      box(set, 0x1c2b3b, 6.16 * s, 4.33, z, 0.144, 0.15, 4.37)
      box(set, 0x688294, 6.24 * s, 2.8, z, 0.26, 5.6, 4.37)
      box(set, 0x1d3349, 6.09 * s, 2.67, z, 0.18, 2.88, 4.06)
      box(set, 0xafbccc, 6.008 * s, 3.02, z, 0.041, 0.064, 4.04)
      box(set, 0xffbe65, 6.02 * s, 0.56, z, 0.044, 0.043, 4.37)
      if (i % 2 === 0) {
        box(set, 0xf1e0c1, s * 5.958, 2.41, z, 0.17, 2.66, 1.96)
        sign(
          set,
          i % 4 ? '→   C12|DEPARTURES' : 'BKK|AIRPORT LINK',
          '#0d4658',
          '#ffdc74',
          5.84 * s,
          2.83,
          z,
          1.94,
          0.96,
          (-s * PI) / 2
        )
      }
      box(set, i % 3 ? white : steel, s * 3.4, 5.32, z, 0.43, 0.095, 3.31)
      if (i % 3) box(set, flat(0x77878f), s * 3.4, 0.009, z, 0.31, 0.01, 2.8)
      if (i % 2) box(set, warm, s * 5.75, 0.06, z, 0.087, 0.121, 1.6)
    }
  }
  for (let z = 15; z > -26; z -= 1.08) box(set, 0x293842, 0, 5.71, z, 13, 0.37, 0.26)
  box(set, metal, 0, 6, -4, 13, 0.2, 48)
  for (let [x, z, w] of benches) {
    box(set, steel, x, 0.382, z, w, 0.104, 0.83)
    for (let i = 0; i < Math.floor(w / 0.57); i++) {
      let q = x - w / 2 + 0.33 + 0.59 * i
      box(set, 0x253548, q, 0.502, z, 0.532, 0.138, 0.6)
      box(set, 0x2c4257, q, 0.851, z - 0.32, 0.51, 0.634, 0.13).rotation.x = -0.21
      post(set, steel, q, 0.23, z, 0.037, 0.42)
      box(set, steel, q + 0.26, 0.74, z, 0.038, 0.044, 0.48)
    }
    shadow(scene, x, 0.014, z, w * 1.62, 1.98, 0.81)
  }
  for (let b of walls.slice(4, 6)) {
    box(set, 0x596672, b.x, 2.88, -8, b.w, 5.74, 0.67)
    for (let z of [-7.62, -8.38]) {
      box(set, 0x22354b, b.x, 0.47, z, b.w, 1.05, 0.1)
      box(set, 0xebb852, b.x, 1.047, z, b.w, 0.041, 0.094)
      for (let i = 0; i < b.w; i += 0.91) box(set, 0x3f4d5f, b.x - b.w / 2 + i, 2.77, z, 0.027, 5.43, 0.076)
    }
  }
  box(set, metal, -3.11, 4.15, -8, 4.22, 2.81, 0.7)
  sign(set, '↑   ทางออก   EXIT', '#146355', '#edffdf', -3.1, 3.33, -7.588, 3.81, 0.63)
  sign(set, 'STAFF ONLY  |  SERVICE BAY   ←', '#14273b', '#ffcb67', 2.51, 2.43, -7.57, 4.65, 1.11)
  box(set, 0x132c35, panel.x, 1.24, -7.53, 0.41, 0.54, 0.21)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      box(set, white, panel.x + (i - 1) * 0.095, 1.15 + j * 0.077, -7.413, 0.051, 0.043, 0.022)
  const led = box(scene, red, panel.x, 1.412, -7.413, 0.22, 0.058, 0.012)
  const doorMesh = node(scene, -3.13, 0, -8)
  box(doorMesh, steel, 0, 1.423, 0, 4.04, 2.85, 0.19)
  for (let x of [-0.95, 0.95]) {
    box(doorMesh, 0x263747, x, 1.805, 0.11, 1.38, 1.16, 0.064)
    box(doorMesh, 0x0c1519, x, 0.88, 0.18, 0.089, 0.33, 0.069)
    box(doorMesh, 0x1e2f3b, x, 1.02, 0.26, 1.48, 0.094, 0.14)
  }
  for (let j = 0; j < 15; j++) {
    box(set, j % 2 ? 0x1b232c : 0xe9ae39, -5.1 + 0.285 * j, 0.012, -7.42, 0.274, 0.01, 0.292, 0.12)
  }
  for (let x of [-5.3, 5.3]) {
    box(set, red, x, 3.22, -7.527, 0.23, 0.32, 0.21)
    glow(scene, 0xff461e, x, 3.21, -7.3, 2, 2, 0.67)
    box(set, metal, x, 2.15, -25.2, 3.3, 4.3, 0.95)
  }
  sign(set, 'BAY  03   |   LOADING', '#edb141', '#132c37', 1.03, 4.43, -24.91, 6.44, 0.85)
  const car = vehicle(scene, 'pickup', 0xdadac6, false)
  car.position.set(1.04, 0, -29.37)
  car.rotation.y = PI
  box(set, 0x151d26, 1.04, -0.2, -40, 30, 0.38, 31)
  for (let x of [-0.74, 0.74]) {
    box(set, red, x + 1.04, 0.74, -26.66, 0.3, 0.28, 0.06)
    glow(scene, 0xff5225, x + 1.04, 0.71, -26.54, 1.47, 1.29, 0.8)
  }
  bake(set)
  const shards = glass.map((b) => {
    let parts = node(scene)
    for (let j = 0; j < b.w * 18; j++) {
      const m = box(
        parts,
        j % 4 ? 0x99d1df : flat(0xd0ffff),
        b.x + r(-0.48, 0.48) * b.w,
        0.026,
        b.z + r(-0.48, 0.48) * b.d,
        r(0.04, 0.27),
        0.025,
        r(0.043, 0.16),
        r(0, 6)
      )
      m.rotation.z = r(-0.16, 0.16)
    }
    bake(parts)
    const warn = box(scene, skin(0xffad54, 0.25), b.x, 0.02, b.z, b.w, 0.024, b.d)
    return { parts, warn }
  })
  const trolley = node(scene, -2.69, 0, 9)
  box(trolley, steel, 0, 0.27, 0, 0.98, 0.08, 0.94)
  for (let x of [-0.44, 0.44]) {
    post(trolley, metal, x, 0.65, 0.47, 0.046, 0.93)
    for (let z of [-0.33, 0.33]) ball(trolley, 0x171d27, x, 0.145, z, 0.075, 0.132, 0.132)
  }
  box(trolley, 0xd4b052, 0, 1.09, 0.47, 0.99, 0.074, 0.089)
  for (let i = 0; i < 2; i++) {
    box(trolley, i ? 0x8c3825 : 0x314152, 0.06 * i, 0.46 + i * 0.273, 0, 0.81, 0.26, 0.645)
    box(trolley, 0xf2cf68, 0.24, 0.46 + i * 0.273, 0, 0.072, 0.265, 0.657)
  }
  bake(trolley)
  const dustFx = dust(scene, 290, 6, -5, 19)
  return { doorMesh, trolley, led, dustFx, shards }
}
export function escapeScene(g, save) {
  const view = stage({
    fog: 0x557692,
    sky: 0xc4e9f8,
    ground: 0x6f7e9b,
    strength: 1.43,
    ambient: 1.63,
    density: 0.048,
    key: 0xf9f2da,
  })
  const { scene, krit, mochi, project, shot, render } = view
  const set = concourse(scene)
  const noiseStart = -1.22 + (g.story.airportCalls || 0) * 1.17
  const mobs = [
    [-0.32, noiseStart],
    [3.7, -18.3],
    [-3.92, -23.3],
  ].map(([x, z], i) => ({
    ...body(x, z),
    origin: { x, z },
    id: i,
    art: actor(scene, 'wanderer'),
    alert: 0,
    signal: ring(scene, 0xff7942),
  }))
  const s = {
    player: save.open ? body(-3, -10) : body(-0.7, 12.84),
    krit: save.open ? body(-2.57, -9.25) : body(0.35, 14),
    wait: false,
    trace: [],
    hp: 3,
    open: !!save.open,
    glass: glass.map(() => true),
    noise: null,
    wave: 0,
    inv: 0,
    rest: 0,
    boost: 0,
    dash: 0,
    listen: 0,
    bark: 0,
    cart: 0,
    pushed: false,
    flash: 0,
    t: 0,
  }
  let yaw = 0,
    pitch = 0,
    ping = 0
  const soundRing = ring(scene, 0xffdc57, 1, 0.027),
    marker = ring(scene, 0x95ffcc, 0.65, 0.038)
  const glowKey = glow(scene, 0xffa038, panel.x, 1.42, -7.34, 0.92, 0.92, 0.8)
  const blocks = () => (s.open ? walls : [...walls, door])
  const way = () => (s.open ? truck : panel)
  const atDoor = () => !s.open && distance(s.player, panel) < 2.45
  const canPush = () => !s.pushed && !s.open && distance(s.player, set.trolley.position) < 2.42
  const atTruck = () => s.open && distance(s.player, truck) < 2.43
  function noise(where, r) {
    s.noise = { ...where }
    s.wave = 1
    for (const m of mobs) {
      if (distance(m, where) < r && (s.open || m.z > -8)) {
        m.alert = 5.2
        m.target = s.noise
      }
    }
  }
  function setup() {
    text('district', '02   /   Service corridor')
    html('controls', '<b>WASD</b> Move &nbsp; <b>Drag</b> Look &nbsp; <b>R</b> Interact')
    hide('stick', false)
    g.score('quiet')
    if (!s.open)
      g.say(
        g.story.airportCalls
          ? 'Krit|They followed those barks. Mind the glass.'
          : 'Krit|They follow noise. Mind the glass.',
        4.6
      )
    else g.say('Driver|This way! I’ve got room for both of you.')
  }
  function answer() {
    g.fx('bark')
    g.film(
      16.41,
      ['02   /   TERMINAL   •   06:21', 'Are you there?'],
      [
        [1.47, 'Krit|There you are. Good boy.', 'breath'],
        [4.34, 'Dr. Fah|Krit? It’s Fah at Siriraj. We need that second vial.', 'radio'],
        [8.32, 'Dr. Fah|The lab can make a treatment. Bring it to me.'],
        [11.8, 'Krit|Harness tied. Heel, Mochi…', 'lead'],
        [13.94, 'Krit|No. You lead.'],
      ],
      (t) => {
        set.shards.forEach((q) => (q.warn.visible = false))
        marker.visible = soundRing.visible = false
        mochi.place(
          t,
          -0.7,
          12.84,
          t < 10 ? 0.85 : 0.85 + 2.3 * ramp(10, 12.7, t),
          t < 0.5 ? 'bark' : t < 5 ? 'wag' : 'listen'
        )
        krit.place(t, 0.35, 14, -2.36, t < 4.05 ? 'pet' : t < 8 ? 'weak' : t < 11.87 ? 'comfort' : 'idle')
        mobs[0].art.place(t, -0.32, noiseStart - 3.11 + t * 0.19, 0, 'stumble', 0.43)
        if (t < 4.48)
          shot(
            t,
            0,
            4.48,
            [0.16, 1.09, 10.6, -0.23, 0.97, 13.12, 39],
            [0.05, 0.97, 11.51, -0.24, 0.86, 13.34, 38]
          )
        else if (t < 11.64)
          shot(
            t,
            4.48,
            11.64,
            [-1.09, 1.46, 12.43, 0.33, 1.37, 13.92, 34],
            [-0.83, 1.29, 12.18, 0.25, 1.36, 13.92, 36]
          )
        else
          shot(t, 11.64, 16.4, [-1.51, 0.56, 15, -0.35, 0.85, 11.98, 49], [-1.17, 1.63, 15.46, 0, 0.65, 6, 62])
        render()
      },
      setup
    )
  }
  function unlock() {
    if (s.wait || distance(s.krit, s.player) > 2.9) {
      s.wait = false
      g.say('Krit|Hold on. Let me get to the panel.')
      return
    }
    g.fx('tugs')
    s.open = true
    s.wait = false
    s.trace.length = 0
    g.film(
      5.49,
      null,
      [
        [0, 'Krit|There’s a keypad. Give me a second.'],
        [1.46, null, 'double'],
        [2.49, null, 'door'],
        [3.12, 'Krit|Got it. Together, now.'],
      ],
      (t) => {
        mobs.forEach((m) => m.art.hide())
        marker.visible = false
        glowKey.visible = false
        soundRing.visible = false
        krit.place(t, -1.89, -6.91, 2.8, t < 3.14 ? 'reach' : 'idle')
        mochi.place(t, -3.06, -6.74, 2.11 + t * 0.19, 'listen')
        set.doorMesh.position.y = 3.33 * ramp(2.48, 4.77, t)
        shot(
          t,
          0,
          5.49,
          [-4.37, 1.22, -4.18, -2.05, 1.03, -7.12, 41],
          [-3.91, 0.98, -3.04, -2.38, 1.21, -7.29, 47]
        )
        render()
      },
      () => {
        Object.assign(s.player, body(-3.06, -6.74))
        Object.assign(s.krit, body(-1.89, -6.91))
        s.inv = 4
        s.hp = 3
        yaw = pitch = 0
        g.remember('terminal', { open: true })
        setup()
      }
    )
  }
  function leave() {
    g.film(
      7.58,
      null,
      [
        [0.1, 'Driver|All the bridges are shut. I can get you to the old town.', 'motor'],
        [4.21, 'Krit|Then we’ll go by boat. Right, officer?', 'wag'],
      ],
      (t) => {
        mobs.forEach((m) => m.art.hide())
        marker.visible = soundRing.visible = false
        let z = -22 - ramp(0, 5, t) * 3.56
        mochi.place(t, 0.71, z, PI - 0.88 * ramp(5, 7, t), t < 5 ? 'walk' : 'listen', t < 5 ? 0.82 : 0)
        krit.place(t, 1.46, z + 0.92, PI, 'weak', t < 5 ? 0.82 : 0)
        shot(t, 0, 7.6, [3.7, 1.18, -19.4, 0.7, 1, -22.6, 47], [4.1, 1.36, -24.86, 1.1, 0.83, -25, 41])
        render()
      },
      () => g.enter('street')
    )
  }
  function actionKey(k) {
    if (k === 'paw') {
      if (canPush()) {
        s.pushed = true
        s.cart = 2.47
        g.fx('motor')
        g.say('Krit|The trolley! Go while they’re listening.')
        return
      }
      if (atDoor()) {
        unlock()
        return
      }
      if (atTruck()) {
        if (s.wait || distance(s.krit, s.player) > 3) {
          s.wait = false
          g.say('Driver|Wait for your partner!')
        } else leave()
        return
      }
    }
    if (k === 'wait') {
      s.wait = !s.wait
      g.say(s.wait ? 'Krit|I’ll stay put.' : 'Krit|Right here.', 2)
      g.fx('tugs')
    }
    if ((k === 'sense' || k === 'listen') && s.listen < 0.2) {
      s.listen = 5
      g.fx('listen')
    }
    if (k === 'dash' && !s.rest) {
      s.rest = 2.35
      s.boost = 0.42
      g.fx('dash')
      noise(s.player, 7.61)
    }
    if (k === 'bark' && !s.bark) {
      s.bark = 1.35
      g.fx('bark')
      noise(s.player, 18)
    }
  }
  function sim(dt, x, z) {
    const p = s.player,
      h = s.krit,
      B = blocks()
    s.t += dt
    for (let k of ['rest', 'boost', 'listen', 'inv', 'wave', 'bark', 'flash']) s[k] = Math.max(0, s[k] - dt)
    step(p, x, z, s.boost ? 8.92 : 3.71, dt, B)
    if (s.wait && distance(h, p) > 10) s.wait = false
    follow(s, dt, B)
    if (s.cart > 0) {
      s.cart -= dt
      const c = set.trolley.position
      c.x = -2.69 + Math.min(1, (2.47 - s.cart) / 1.81) * 6.92
      c.z = 9 - (2.47 - s.cart) * 2.31
      if (s.wave < 0.28) {
        noise(c, 14)
        g.fx('double')
      }
    }
    for (let i = 0; i < glass.length; i++)
      if (s.glass[i] && (inside(p, glass[i], 0.04) || inside(h, glass[i], 0.05))) {
        s.glass[i] = false
        noise(p, 14.5)
        g.fx('glass')
        g.say('Krit|Glass. They heard us!', 2.45)
      }
    const d = dt * (s.listen > 0 ? 0.42 : 1)
    for (const m of mobs) {
      m.alert = Math.max(0, m.alert - d)
      let q = distance(m, p) < distance(m, h) ? p : h
      if (distance(m, q) < 2.1 && clearLine(m, q, B)) {
        m.target = q
        m.alert = 1.62
      }
      if (m.alert) seek(m, m.target, 3.28, d, B, 0.27, 0.14)
      else
        seek(
          m,
          { x: m.origin.x + sin(0.83 * s.t + m.id) * 1.78, z: m.origin.z + cos(0.71 * s.t) * 0.95 },
          0.85,
          d,
          B
        )
      if (!s.inv && distance(m, q) < 0.86) {
        s.inv = 2.85
        s.flash = 0.87
        s.hp--
        m.alert = 0
        g.story.bumps++
        g.fx('hit')
        g.say('Krit|Keep moving. I’m still with you!', 2)
      }
    }
  }
  function update(dt, m) {
    yaw += m.turn * dt * 1.9
    const [x, z] = movement(m, yaw)
    for (let t = dt; t > 1e-6; t -= 1 / 60) sim(Math.min(t, 1 / 60), x, z)
    const p = s.player,
      h = s.krit,
      B = blocks(),
      d = distance(p, h)
    set.doorMesh.position.y = s.open ? 3.37 : 0
    set.dustFx(s.t)
    glowKey.visible = !s.open
    const eye = lens(view, p, B, yaw, pitch, 0.21)
    mochi.place(s.t, p.x, p.z, p.a, s.bark > 1 ? 'bark' : s.listen > 0 ? 'listen' : 'walk', p.speed)
    const side = distance(p, h) < 3 ? 0.71 : 0
    krit.place(s.t, h.x + cos(yaw) * side, h.z + sin(yaw) * side, h.a, 'walk', h.speed)
    if (distance(eye, h) < 1.31) krit.hide()
    let danger = 0
    for (const m of mobs) {
      m.art.place(s.t, m.x, m.z, m.a, 'stumble', m.speed)
      m.signal.visible = m.alert > 0 || s.listen > 0
      m.signal.position.set(m.x, 0.038, m.z)
      if (m.alert) danger = Math.max(danger, clamp(1 - distance(m, p) / 11))
    }
    for (let i = 0; i < glass.length; i++) {
      set.shards[i].parts.visible = !!s.glass[i]
      set.shards[i].warn.visible = !!s.glass[i] && (s.listen > 0 || distance(p, glass[i]) < 5)
    }
    soundRing.visible = s.wave > 0
    if (s.wave) {
      soundRing.position.set(s.noise.x, 0.13, s.noise.z)
      soundRing.scale.setScalar(0.13 + 6 * (1 - s.wave))
      soundRing.material.opacity = s.wave
    }
    const dest = way()
    marker.position.set(dest.x, 0.052, dest.z)
    marker.visible = true
    render(!s.wait && d < 4.6, s.open ? 0.307 : 0.115 + 0.054 * sin(13 * s.t))
    g.ambience(dt, p.speed, danger)
    const next = atDoor() || atTruck() || canPush()
    text('objective', s.open ? 'Reach the delivery truck' : 'Guide Krit to the keypad')
    life(s.hp, 'KRIT', s.wait ? 'WAITING' : danger ? 'HEARD' : 'WITH YOU')
    $('red').style.opacity = Math.max(s.flash * 0.64, danger * 0.44)
    $('senseGlow').style.opacity = s.listen > 0 ? 0.8 : 0
    action('pawkey', atDoor() ? 'Open' : atTruck() ? 'Ride' : canPush() ? 'Push' : '', next)
    action('wait', s.wait ? 'Call' : 'Wait')
    action('sense', 'Listen', s.listen > 0)
    action('dash', 'Dash', false, false, s.rest / 2.35)
    action('bark', 'Bark', false, false, s.bark / 1.35)
    goal(next ? null : project(dest, 1.82), s.open ? 'Truck' : 'Keypad', distance(p, dest))
    if (s.open && p.z > -8) goal(project({ x: -3.1, z: -9.5 }, 1.44), 'Exit', distance(p, { x: -3.1, z: -9.5 }))
    let msg = next
      ? (touch() ? 'Tap ' : 'R · ') +
        (atDoor()
          ? 'Open the service door'
          : atTruck()
            ? 'Ride to the old town'
            : 'Push the trolley to distract them')
      : danger > 0.21
        ? 'They heard you · Move away'
        : p.z > 7
          ? 'Move quietly · Avoid broken glass'
          : ''
    display('alert', msg)
    if (s.hp <= 0)
      g.fail(
        'Stay quiet',
        'Walk around the glass. Push the luggage trolley to draw the infected away. Barking and dashing also make noise.'
      )
  }
  return {
    view,
    s,
    update,
    action: actionKey,
    help: '<p>Walk with WASD or the stick. Glass, barking and dashes attract the infected. They investigate the last place they heard you. Use <b>F</b> to slow them and see glass. Press <b>R</b> beside the cart to push it away as a distraction.</p><p>Stay near the keypad with Krit, then <b>R</b> to let him open it. Guide him to the truck and press <b>R</b> again.</p>',
    start() {
      if (s.open) setup()
      else {
        g.dark('“Mochi? I can’t see. Are you there?”', touch() ? 'Bark' : 'E · Bark', answer)
        g.fx('breath')
      }
    },
    black(dt) {
      ping += dt
      if (ping > 1.84) {
        g.fx('pulse')
        ping = 0
      }
    },
    drag(dx, dy) {
      yaw -= dx * 0.005
      pitch = clamp(pitch - dy * 0.007, -0.65, 1.72)
    },
    focus() {
      yaw = angleTo(s.player, way())
      pitch = 0
    },
  }
}
