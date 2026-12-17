import {
  T,
  box,
  post,
  flat,
  sign,
  pavement,
  bake,
  node,
  add,
  PI,
  sin,
  cos,
  random,
  ramp,
  glow,
  canvasMap,
  shadow,
  ball,
} from '../stage.js'
import { master } from '../route/master.js'
import { nightStreet } from '../route/chinatown.js'
import { airport } from '../sets.js'
import { grove } from './grove.js'
import { vehicle } from '../vehicles.js'
import { wet, light, atmosphere, pool } from '../route/air.js'
import { backgroundCrowd } from '../search/crowd.js'
import { bystanders } from './bystanders.js'
import { arcades } from './arcades.js'
import { streetLight, shower } from '../route/street.js'

export const lighting = [
  {
    fog: 0xb7cfe0,
    sky: 0xd9efff,
    ground: 0xaaa69d,
    ambient: 1.7,
    key: 0xffe8cb,
    strength: 2.28,
    sunPos: [-9, 17, -9],
    density: 0.0095,
  },
  {
    ...light.siam,
    density: 0.0089,
    fog: 0xe0c6ac,
    sky: 0xfffaf0,
    ambient: 1.48,
    strength: 3.21,
    key: 0xffdeac,
    sunPos: [-14, 13, -10],
  },
  { ...light.yaowarat, density: 0.023, ambient: 1.62, strength: 2.31 },
]

// The departures hall keeps the supplied master and its aircraft, flight
// boards and seating. A separate queue leaves the centre free for play.
// Closing doors and lights are fixed scenery. They never mark an individual.
// The emergency channel follows the live clock, independent of camera or zoom.
function emergencyExit(scene, airport) {
  const z = airport ? -9.06 : -11.63
  const frame = node(scene, 0, 0, z)
  const halves = []
  const warning = []
  const glass = new T.MeshStandardMaterial({
    color: 0x66899b,
    opacity: 0.37,
    transparent: true,
    side: T.DoubleSide,
    roughness: 0.23,
    depthWrite: false,
  })
  const red = new T.MeshBasicMaterial({ color: 0xffffff })
  const green = new T.Color(0x79ffcd),
    alarm = new T.Color(0xff3418)
  const guide = airport ? 'ทางออก  EXIT' : 'ทางออก  EXIT  2'
  box(frame, 0x192533, 0, 2.81, 0, 3.93, 0.6, 0.29)
  sign(frame, guide, '#162339', '#ffffff', 0, 2.81, 0.15, 3.26, 0.43)
  const lamps = node(scene)
  for (const s of [-1, 1]) {
    box(frame, 0x394b58, 1.85 * s, 1.28, 0, 0.126, 2.6, 0.14)
    const panel = node(scene, 2.73 * s, 0, z)
    const trim = node(panel)
    box(trim, 0x6e7c87, -s * 0.92, 1.26, 0, 0.077, 2.49, 0.11)
    box(trim, 0x364653, 0, 0.046, 0, 1.91, 0.086, 0.087)
    box(trim, 0xd8d5cd, 0, 1.09, 0, 1.91, 0.104, 0.071)
    for (let j = 0; j < 5; j++) box(trim, 0xd8d5cd, 0, 0.918 + j * 0.023, 0, 1.91, 0.011, 0.068)
    bake(trim)
    box(panel, glass, 0, 1.26, 0, 1.88, 2.5, 0.044)
    box(lamps, red, s * 1.84, 2.81, z + 0.156, 0.071, 0.408, 0.065)
    box(lamps, red, s * 1.84, 1.37, z + 0.076, 0.05, 1.38, 0.038)
    halves.push([panel, s])
    for (const [x, zz] of [
      [1.84 * s, z + 0.29],
      [s * 6.91, airport ? -7.77 : -7.87],
      [s * 9.96, 4.92],
    ]) {
      const gate = Math.abs(x) < 2
      const y = gate ? 2.88 : 1.23
      if (!gate) {
        post(frame, 0x242a33, x, 0.57, zz - z, 0.055, 1.14)
        post(frame, 0x30343d, x, 0.038, zz - z, 0.145, 0.071)
        for (const a of [1.08, 1.34]) post(frame, 0x24303b, x, a, zz - z, 0.122, 0.042)
        post(lamps, red, x, y, zz, 0.092, 0.222)
      }
      const halo = glow(scene, 0xff391d, x, y, zz + 0.129, 2.3, 1.8, 0)
      const spill = pool(scene, 0xff2813, x, 0.058, zz + 1.08, 3.4, 5, 0)
      warning.push([halo, spill, s])
    }
  }
  bake(frame)
  return (w) => {
    const u = w?.closing || 0,
      phase = w?.time || 0
    const stress = ramp(0, 0.11, u)
    const blink = w?.reduced ? 0.56 : 0.52 + 0.47 * sin(phase * 7.2)
    red.color
      .copy(green)
      .lerp(alarm, stress)
      .multiplyScalar(1.6 + stress * (1.9 + blink * 4))
    for (const [panel, s] of halves) panel.position.x = s * (2.79 - 1.837 * ramp(0.13, 1, u))
    for (const [halo, spill, s] of warning) {
      const light = stress * (0.24 + 0.76 * (s > 0 ? blink : 1 - blink))
      halo.material.opacity = light
      spill.material.opacity = 0.66 * light
    }
  }
}

function terminal(view) {
  const { scene } = view
  const hall = airport(scene)
  hall.userData.roof.visible = false
  const stat = node(scene),
    trees = []
  // The story hall may already have a polished floor. Share that reflection
  // camera so each live frame draws the departure board and crowd once in
  // the mirror, even when switching between overhead and eye height.
  const floor = scene.children.find((o) => o.isReflector && o.material.defines?.VARNISH)
  if (floor) floor.material.uniforms.strength.value = 0.55
  const sheen = floor
    ? () => {
        floor.visible = !globalThis.LOW
      }
    : wet(scene, 32, 35, 0, 0.55, 0)
  const blue = 0x143557,
    white = flat(0xfffaf0)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = (3.02 + i * 2) * side
      box(stat, blue, x, 0.51, -12.6, 1.88, 1, 1.05)
      box(stat, 0xdfe3e2, x, 1.036, -12.6, 1.92, 0.113, 1.17)
      box(stat, 0x3a5360, x, 1.24, -12.77, 0.65, 0.37, 0.17)
      box(stat, white, x, 1.06, -12.03, 1.86, 0.055, 0.027)
      box(stat, blue, x, 2.36, -12.82, 1.89, 0.81, 0.1)
      sign(
        stat,
        'C ' + (11 + i + (side > 0 ? 4 : 0)) + '    BKK',
        '#12447a',
        '#edfcfe',
        x,
        2.34,
        -12.75,
        1.75,
        0.43
      )
      post(stat, 0x354048, x, 1.52, -12.85, 0.039, 1.02)
    }
    for (let i = 0; i < 5; i++) {
      const x = side * (2.02 + i * 1.98)
      for (let j = 0; j < 3; j++) {
        post(stat, 0x58687c, x, 0.46, -11.55 + j * 1.84, 0.033, 0.9)
        post(stat, 0x1f2932, x, 0.054, -11.55 + j * 1.84, 0.17, 0.063)
        if (j < 2) box(stat, 0x264ca1, x, 0.81, -10.62 + j * 1.84, 0.021, 0.082, 1.83)
      }
    }
    for (const z of [-5.2, 3.3]) {
      const x = side * 13.95
      post(stat, 0xe5e3d7, x, 0.42, z, 0.75, 0.84)
      post(stat, 0x54371f, x, 0.86, z, 0.66, 0.071)
      trees.push([x, 0.9, z, 0.787])
    }
    pool(scene, 0xffeac6, side * 4, 0.022, -1, 7, 14, 0.135)
  }
  // Repeating pools of light cast by the glazed roof.
  const map = canvasMap(512, 512, (g, w, h) => {
    const fill = g.createLinearGradient(0, 0, 0, h)
    fill.addColorStop(0, '#fff7d800')
    fill.addColorStop(0.5, '#fff7d8a0')
    fill.addColorStop(1, '#fff7d800')
    g.fillStyle = fill
    for (let x = 0; x < w; x += 61) g.fillRect(x, 0, 53, h)
  })
  const wash = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(30, 31),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    ),
    0,
    0.024,
    1
  )
  wash.rotation.set(-PI / 2, 0, 0.47)
  bake(stat)
  grove(scene, trees)
  return () => {
    hall.userData.roof.visible = view.cam.position.y < 7.61
    sheen()
  }
}

function plaza(view) {
  const { scene } = view,
    raw = master(scene, 'siam')
  const sky = atmosphere(view, 'siam')
  const g = node(scene)
  // Join the station apron to the original mall district.
  const floor = pavement(scene, 27.8, 23.5, -3.8, '#bdb5a7', 1.04, '#7d867f')
  floor.position.y = 0.008
  raw.position.y = -0.08
  const lane = pavement(scene, 62, 9, 12.43, '#46515e', 0.9, '#333d48', 'road')
  lane.position.y = 0.004
  const brass = 0xebb947,
    trees = []
  for (const x of [-10.66, 10.66]) {
    for (const k of [-1, 1]) box(g, 0x817c6a, x + k * 0.18, 0.019, -2.8, 0.049, 0.015, 21)
    box(g, brass, x, 0.019, -2.8, 0.264, 0.014, 21)
  }
  const tile = canvasMap(1024, 1024, (c, w, h) => {
    c.translate(w / 2, h / 2)
    for (let i = 0; i < 32; i++) {
      c.rotate(PI / 16)
      c.fillStyle = i % 2 ? '#948879' : '#a29889'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-52, 454)
      c.lineTo(52, 454)
      c.fill()
    }
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = i % 2 ? '#c0b294' : '#817969'
      c.lineWidth = i === 2 ? 22 : 5
      c.beginPath()
      c.arc(0, 0, [470, 456, 423, 298][i], 0, PI * 2)
      c.stroke()
    }
    c.fillStyle = '#ded2b3'
    c.textAlign = 'center'
    c.font = '104px Head'
    c.fillText('S I A M', 0, 33)
  })
  const emblem = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(8.6, 8.6),
      new T.MeshStandardMaterial({
        map: tile,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      })
    ),
    0,
    0.026,
    -0.38
  )
  emblem.rotation.x = -PI / 2
  emblem.receiveShadow = true
  for (let z of [8.01, 8.19]) box(g, brass, 0, 0.031, z, 26, 0.037, 0.09)
  for (let j = -12; j <= 12; j++) box(g, j % 2 ? 0xe9e0c1 : 0xc03523, j * 1.08, 0.091, 7.95, 1.08, 0.17, 0.26)
  for (let i = -3; i <= 3; i++) box(g, 0xefebd8, i * 0.738, 0.018, 11.81, 0.427, 0.022, 6.12)
  for (let j = -5; j <= 5; j++) if (j !== 0) box(g, 0xeac782, j * 4.6, 0.019, 12.22, 2.54, 0.021, 0.083)
  for (const s of [-1, 1]) {
    for (const z of [-9.14, -2, 5.64]) {
      const x = s * 12.47
      post(g, 0xc5b497, x, 0.372, z, 1.04, 0.754)
      post(g, 0x75553d, x, 0.759, z, 0.98, 0.065)
      trees.push([x, 0.78, z, 1.2])
      for (let j = 0; j < 9; j++)
        ball(
          g,
          j % 2 ? 0x528344 : 0x275739,
          x + 0.77 * sin(j * 4.2),
          0.84,
          z + 0.77 * cos(j * 4.2),
          0.267,
          0.253,
          0.343
        )
    }
    for (let j = 0; j < 7; j++) {
      let x = s * (3.9 + j * 1.22)
      post(g, 0x323841, x, 0.43, 7.44, 0.076, 0.883)
      post(g, 0xf6b642, x, 0.69, 7.44, 0.078, 0.1)
    }
    const a = vehicle(scene, s === 1 ? 'taxi' : 'tuktuk')
    a.position.set(8.76 * s, 0.03, 9.76)
    a.rotation.y = PI / 2
    shadow(scene, a.position.x, 0.046, a.position.z, 6, 2.34, 0.75)
    // Glazed station frontage and directional signs.
    for (let j = 0; j < 5; j++) {
      const x = s * (3.99 + j * 2.35)
      box(g, 0x3b5256, x, 2.14, -13.1, 2.34, 4.28, 0.28)
      box(g, 0x809591, x, 2.23, -12.93, 2.2, 3.87, 0.06)
      box(g, 0xc1cac2, x, 2.99, -12.86, 2.27, 0.071, 0.083)
      box(g, 0x2f4353, x, 1.56, -12.85, 0.061, 3.15, 0.09)
      box(g, 0xd9d7be, x, 1.48, -12.8, 2.21, 0.092, 0.042)
    }
    box(g, 0x27394a, 7.36 * s, 4.5, -12.82, 9.5, 1.57, 1.17)
    sign(
      g,
      s === 1 ? 'ทางออก   EXIT  2   ↗' : 'สยาม    SIAM STATION',
      s === 1 ? '#164c52' : '#23334d',
      '#fff6df',
      7.36 * s,
      4.49,
      -12.21,
      8.24,
      0.91
    )
  }
  grove(scene, trees)
  for (let j = 0; j < 5; j++) box(g, 0x979989, 0, j * 0.176, -11.6 - j * 0.46, 5.84, 0.34, 0.49)
  box(g, 0x445560, 0, 5.54, -13.6, 30, 0.49, 6)
  box(g, flat(0xffdf97), 0, 5.41, -10.56, 30, 0.14, 0.04)
  sign(g, 'SIAM   •   ปทุมวัน', '#793f31', '#fff1cc', 0, 4.43, -12.11, 5.02, 1.02)
  const car = vehicle(scene, 'taxi')
  car.rotation.y = -PI / 2
  bake(g)
  return (t) => {
    sky(t, { x: 0, z: -3 }, 0)
    car.position.set(23 - ((t * 6 + 18) % 47), 0.008, 13.82)
  }
}

function chinatown(view) {
  const { scene } = view
  nightStreet(scene, true)
  const sky = atmosphere(view, 'yaowarat')
  const rain = shower(scene, { blocks: [], id: 'yaowarat', height: () => 0 }, 16, 44, {
    top: 10,
    count: 1350,
    slope: 0.084,
  })
  const sheen = wet(scene, 17, 72, 0, 0.4)
  const tuk = vehicle(scene, 'tuktuk')
  tuk.position.set(-4.66, 0.035, -6.65)
  tuk.rotation.y = 0.55
  const taxi = vehicle(scene, 'taxi')
  taxi.position.set(4.85, 0.055, -25.44)
  taxi.rotation.y = -0.07
  const lights = []
  for (const s of [-1, 1]) {
    lights.push(glow(taxi, 0xffd998, s * 0.699, 0.57, 2.31, 1.91, 1.92, 0.78))
    lights.push(pool(taxi, 0xffc579, s * 0.69, 0.017, 3.98, 2.54, 5.4, 0.38))
  }
  shadow(taxi, 0, 0.01, 0, 2.42, 5.56, 0.82)
  for (const [x, z] of [
    [-5.09, -5.47],
    [-3.94, -6.11],
  ]) {
    glow(scene, 0xffdfaf, x, 0.54, z, 1.36, 1.36, 0.68)
    pool(scene, 0xffbd73, x, 0.047, z + 1, 2.9, 5, 0.38)
  }
  const rim = add(scene, new T.PointLight(0xf4795b, 17, 8, 1.62), -1, 2.8, -1.43)
  add(scene, new T.PointLight(0x80edff, 12, 7, 1.4), 2.3, 2.65, 2.1)
  return (t, w) => {
    const urgency = w?.closing || 0
    const approach = ramp(0, 1, urgency)
    const drive = ramp(0, 16, t)
    taxi.position.z =
      -17.5 + 7.24 * drive + 5.04 * approach + (w?.expired ? 0.84 * ramp(1.92, 2.87, w.age) : 0)
    taxi.position.x = 4.84 - 0.99 * approach
    taxi.rotation.y = -0.11 - 0.065 * approach
    for (let j = 0; j < lights.length; j++)
      lights[j].material.opacity = (j % 2 ? 0.32 : 0.62) + 0.32 * approach
    rain(t)
    rim.intensity = 17 + 0.5 * sin(17 * t)
    sheen(t)
    sky(t, { x: 0, z: 0 }, 0)
  }
}

export function city(view, kind, textures) {
  const { scene, sun } = view
  const tick = kind === 0 ? terminal(view) : kind === 1 ? plaza(view) : chinatown(view)
  const walk = arcades(view, kind, textures)
  const doors = kind === 2 ? null : emergencyExit(scene, kind === 0)
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, bottom: -17, top: 17 })
  sun.shadow.camera.updateProjectionMatrix()
  // Dense, non-intersecting queues and passers-by beyond the working area.
  const terminalView = kind === 0,
    square = kind === 1
  const r = random(473 + kind)
  const back = bystanders(scene, textures, true)
  const guests = backgroundCrowd(terminalView ? 148 : square ? 76 : 24)
  const shirts = [
    0x294866, 0x6f3457, 0x3d7c75, 0xd8a05a, 0x9a616c, 0xdbddd1, 0x212d3f, 0x717673, 0x663733, 0x68a8bd,
  ]
  for (const [i, p] of guests.entries()) {
    p.shirt = r.pick(shirts)
    p.hat = r.int(11)
    p.pack = r.chance(0.32)
    const side = i % 2 ? 1 : -1,
      k = Math.floor(i / 2)
    p.speed = 0
    if (terminalView) {
      if (k < 32) {
        p.x = side * (2.64 + (k % 8) * 0.974) + r(-0.135, 0.135)
        p.z = -11.7 + Math.floor(k / 8) * 1.074 + r(-0.13, 0.13)
        p.a = PI + r(-0.34, 0.34)
      } else if (k < 55) {
        p.x = side * (10.96 + r(-0.25, 0.25))
        p.z = -11 + (k - 32) * 1.022
        p.a = r(-0.5, 0.5) + PI * (i % 3 === 0 ? 1 : 0)
      } else {
        p.x = side * ((k - 55) * 0.61 + 0.51)
        p.z = 8.35 + r(-0.31, 0.39)
        p.a = r(-0.6, 0.6) + PI * (i % 4 < 2 ? 1 : 0)
      }
    } else if (square) {
      p.x = side * ((k % 11) * 1.05 + 0.58) + r(-0.27, 0.24)
      p.z = -10.72 + Math.floor(k / 11) * 0.97 + r(-0.25, 0.23)
      p.a = r(0, 2 * PI)
    } else {
      p.x = side * (6.31 + r(-0.28, 1.45))
      p.z = -11 + k * 1.28
      p.a = -side * 1.42 + r(-1, 1)
    }
    p.cx = p.x
    p.cz = p.z
    p.bagColor = 0x374556
  }
  let prev = -1
  const capture = streetLight(view, [0, 1.83, 1.56])
  return (t, w) => {
    tick(t, w)
    doors?.(w)
    walk(t)
    capture()
    // Idle animation is deliberately cheaper for the distant queues.
    if (Math.abs(t - prev) < 0.119) return
    prev = t
    back.start()
    for (const p of guests) {
      p.z = p.cz + 0.091 * sin(p.phase + t)
      p.x = p.cx + 0.054 * cos(p.phase + t * 0.51)
      back.person(p, t, { bag: terminalView && p.id % 4 === 1 })
    }
    back.finish()
  }
}
