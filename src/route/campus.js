import {
  T,
  PI,
  sin,
  cos,
  stage,
  box,
  node,
  bake,
  post,
  ball,
  flat,
  random,
  glow,
  sign,
  add,
  pavement,
  dust,
  clamp,
  canvasMap,
} from '../stage.js'
import { plant } from './props.js'
import { light, atmosphere } from './air.js'
import { turf } from './palace.js'
import { action, hide, text, html, display, touch } from '../ui.js'
import { movement, lens, step, follow, body } from '../lanes.js'

const stone = 0xd5c6ae,
  trim = 0xede0c4,
  shadow = 0x998f80,
  door = 0x343230,
  pane = 0x52728a
function pillar(p, x, z) {
  const g = node(p, x, 2.37, z)
  box(g, stone, 0, 0.26, 0, 2.42, 0.52, 2.42)
  for (const [y, r, h] of [
    [0.59, 1.07, 0.23],
    [0.9, 0.98, 0.34],
    [7.51, 0.825, 13.21],
    [13.99, 1.02, 0.29],
    [14.52, 1.11, 0.19],
  ])
    post(g, stone, 0, y, 0, r, h)
  for (let i = 0; i < 20; i++) {
    const a = (i * PI) / 10
    post(g, trim, 0.81 * sin(a), 7.41, 0.81 * cos(a), 0.073, 12.86)
  }
  for (const i of [-1, 1]) {
    ball(g, trim, i * 0.82, 14.21, 0.017, 0.51, 0.414, 1.04)
    const roll = post(g, shadow, i * 0.82, 14.21, 1.04, 0.31, 0.067)
    roll.rotation.x = PI / 2
    post(g, trim, i * 0.82, 14.21, 1.092, 0.189, 0.08).rotation.x = PI / 2
  }
  box(g, trim, 0, 14.78, 0, 2.53, 0.43, 2.47)
}
function facade(parent, x, z, units, yaw = 0) {
  const g = node(parent, x, 0, z)
  g.rotation.y = yaw
  const width = units * 4.2
  box(g, stone, 0, 9.4, -7.1, width, 18.8, 14.1)
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < units; j++) {
      const w = node(g, (j - (units - 1) * 0.5) * 4.2, row * 4.34 + 1.48, 0)
      box(w, shadow, 0, 1.31, 0.08, 2.97, 3.19, 0.17)
      box(w, pane, 0, 1.39, 0.19, 2.69, 2.81, 0.08)
      for (const i of [-1, 1]) box(w, door, i * 0.45, 1.42, 0.28, 0.056, 2.86, 0.054)
      for (let i = 0; i < 3; i++) box(w, door, 0, 0.71 + i * 0.73, 0.28, 2.82, 0.058, 0.052)
      box(w, trim, 0, -0.12, 0.13, 3.22, 0.23, 0.65)
      box(w, trim, 1.95, 1.32, 0.11, 0.22, 4.46, 0.62)
    }
  }
  for (const y of [1, 5.06, 13.81, 18.61]) box(g, trim, 0, y, 0.53, width + 0.4, 0.41, 1.06)
  box(g, stone, 0, 19.16, -6, width + 0.57, 0.53, 15.42)
  box(g, trim, 0, 19.52, -6, width + 1, 0.25, 16.04)
}
function killian(scene) {
  const g = node(scene)
  const drum = node(g, 0, 0, -10.53)
  const pad = 0xcbbaa0
  for (const [y, r, h, c] of [
    [17.9, 14.63, 4, pad],
    [19.75, 14.87, 0.71, trim],
    [22.34, 13.51, 5.13, stone],
    [24.91, 13.95, 0.72, trim],
    [25.63, 14.24, 0.51, shadow],
    [26.11, 14.25, 0.35, trim],
  ])
    post(drum, c, 0, y, 0, r, h)
  const dome = add(
    drum,
    new T.Mesh(
      new T.SphereGeometry(14.12, 64, 28, 0, 2 * PI, 0, PI * 0.5),
      new T.MeshStandardMaterial({ color: 0xc8baa1 })
    ),
    0,
    26.21,
    0
  )
  dome.scale.y = 0.72
  for (let j = 0; j < 40; j++) {
    const a = (j * PI) / 20
    const detail = node(drum)
    detail.rotation.y = a
    box(detail, 0x555b5f, 0, 22.64, 13.59, 1.22, 2.15, 0.16)
    box(detail, trim, 1.01, 22.51, 13.65, 0.27, 3.95, 0.34)
    for (const k of [-1, 1]) box(detail, stone, 0.66 * k, 22.64, 13.68, 0.1, 2.41, 0.18)
  }
  for (let j = 0; j < 7; j++) {
    const a = 0.19 + j * 0.19
    post(drum, pad, 0, 26.21 + 10.17 * cos(a), 0, 14.16 * sin(a), 0.077)
  }
  post(drum, trim, 0, 36.46, 0, 1.09, 0.23)
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 4.44
    pillar(g, x, 6.55 - 0.52 * (x / 19.98) ** 2)
  }
  facade(g, 0, 0, 11)
  for (let i = 0; i < 15; i++) box(g, stone, 0, i * 0.166, 7.59 - i * 0.31, 46 - i * 0.13, 0.169, 9.46)
  for (const y of [17.58, 19.84, 20.17, 20.62]) box(g, trim, 0, y, 3.56, 44.83, 0.32, 10.2)
  box(g, stone, 0, 18.67, 3.59, 44, 1.84, 9.88)
  // Stone lettering instead of a borrowed seal or photographic backdrop.
  const letters = canvasMap(2048, 96, (c, w, h) => {
    c.fillStyle = '#d9cbb4'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '58px Georgia, serif'
    c.fillStyle = '#675640'
    c.fillText('M A S S A C H U S E T T S    I N S T I T U T E    O F    T E C H N O L O G Y', w / 2, 51, 1960)
  })
  add(g, new T.Mesh(new T.PlaneGeometry(41, 1.61), new T.MeshBasicMaterial({ map: letters })), 0, 18.7, 8.59)
  for (let j = -1; j <= 1; j++) {
    box(g, door, j * 4.12, 4.57, 0.56, 3.72, 4.86, 0.29)
    for (let k of [-1, 1]) box(g, 0x29495a, j * 4.12 + k * 0.81, 4.63, 0.74, 1.47, 3.74, 0.16)
  }
  for (const side of [-1, 1]) {
    facade(g, side * 39.21, -3, 8)
    facade(g, side * 56.21, 44.61, 23, (-side * PI) / 2)
    facade(g, side * 56.21, 92.44, 6)
    for (let j = 0; j < 7; j++)
      plant(g, side * (31 + (j % 2) * 10), 0, 19 + 10.83 * j, 2.19 + (j % 3) * 0.32, j * 97 - 10)
  }
  const ground = node(scene, 0, -0.01, 49)
  ground.scale.set(1.41, 1, 1.24)
  turf(ground)
  pavement(g, 7.46, 107, 59, '#cfc3ac', 1.89, '#a09787')
  pavement(g, 115, 7.3, 15.31, '#cfc3ac', 1.75, '#a09787').position.y = 0.007
  bake(g)
  return g
}
function hall(scene) {
  const room = node(scene)
  const polished = 0xece6d7,
    wood = 0x88603d
  pavement(room, 5.78, 107, -34, '#aca496', 0.67, '#918b80')
  box(room, polished, 0, 4.2, -34, 6, 0.19, 107)
  const rng = random(88)
  for (const side of [-1, 1]) {
    box(room, 0xdfdad0, 2.99 * side, 2.06, -34, 0.29, 4.26, 107)
    box(room, 0x564e46, 2.77 * side, 0.17, -34, 0.16, 0.34, 107)
    box(room, 0x4b4337, 2.51 * side, 0.014, -34, 0.127, 0.015, 107)
  }
  for (let j = 0; j < 18; j++) {
    const z = 14 - j * 5.84
    box(room, 0xb9b0a4, 0, 3.92, z, 5.89, 0.35, 0.31)
    box(room, flat(0xfff8dc), 0, 4.03, z - 2.84, 0.64, 0.087, 3.66)
    for (const side of [-1, 1]) {
      box(room, trim, 2.68 * side, 1.97, z, 0.36, 3.96, 0.44)
      box(room, door, 2.81 * side, 1.46, z - 1.39, 0.16, 2.93, 1.79)
      box(room, wood, 2.71 * side, 1.37, z - 1.39, 0.06, 2.71, 1.48)
      box(room, 0x4e5d62, 2.64 * side, 1.82, z - 1.49, 0.065, 0.77, 0.55)
      ball(room, 0xe6c480, 2.61 * side, 1.19, z - 0.83, 0.065)
      box(room, 0xe7dfca, 2.73 * side, 2.01, z - 3.97, 0.16, 1.73, 2.14)
      for (const n of [-1, 1])
        box(
          room,
          rng.pick([0xbc684d, 0xd59f37, 0x51777d, 0x95a19b]),
          2.61 * side,
          1.99,
          z - 3.97 + 0.49 * n,
          0.1,
          1.29,
          0.84
        )
      if (j < 8)
        sign(
          room,
          '10 – ' + (101 + 2 * j + (side > 0 ? 1 : 0)),
          '#742d30',
          '#fff9ea',
          2.62 * side,
          2.54,
          z - 1.47,
          0.94,
          0.31,
          (-PI / 2) * side
        )
    }
    if (j % 4 === 0) sign(room, 'EXIT', '#147657', '#ecfceb', 0, 3.58, z, 0.91, 0.38)
  }
  box(room, flat(0xfff7cb), 0, 2.1, -84, 5.64, 4.21, 0.35)
  glow(room, 0xffd282, 0, 2, -65, 15, 17, 0.76)
  add(room, new T.PointLight(0xffdd99, 51, 10, 1.72), 0, 2.4, -16)
  bake(room)
  room.visible = false
  return room
}
export function campusScene(g) {
  const view = stage(light.campus)
  const { scene, mochi, krit, shot, render } = view
  const sky = atmosphere(view, 'campus')
  const court = killian(scene)
  // Keep the two sets independent even as their local origins overlap.
  const outside = [...scene.children].filter((o) => o === court || o.children.some((c) => c.isInstancedMesh))
  const corridor = hall(scene)
  const fall = dust(scene, 261, 15, 22, 32, 0xffefca)
  const s = { player: body(-0.21, 6), krit: body(0.92, 6.63), trace: [], phase: 'court' }
  let yaw = 0,
    pitch = 0
  function end() {
    if (g.presenter) return g.endShow()
    g.panel(
      'Team Infinite Corridor    /    Bangkok',
      'Long walk?',
      '<p>One partner is home. The rest of the city is waiting.</p>',
      [
        ['Scent trials', () => g.trials()],
        ['Back to Bangkok', () => g.home()],
        [
          'Credits',
          () => {
            g.menuFrom = 'title'
            g.credits()
          },
        ],
      ],
      () => g.home()
    )
  }
  function call() {
    if (s.phase !== 'hall') return
    s.phase = 'end'
    g.fx('bark')
    const z = s.player.z
    g.film(
      6.88,
      ['TO BE CONTINUED', 'Team Infinite Corridor'],
      [
        [0.14, '', 'whistle'],
        [1.18, '', 'bark'],
        [3.26, 'Krit|Good boy.'],
      ],
      (t) => {
        mochi.place(t, -0.35, z - 2.54 * t, PI, 'guide', 2.52)
        krit.place(t, 0.48, z + 0.63 - 2.54 * t, PI, 'idle', 2.52)
        shot(t, 0, 6.88, [-0.11, 0.89, z + 3.53, 0, 1.24, z, 57], [0.16, 1.7, z + 4.16, 0, 1.9, z - 8, 51])
        render()
      },
      end
    )
  }
  function enter() {
    s.phase = 'hall'
    outside.forEach((o) => (o.visible = false))
    corridor.visible = true
    scene.fog.density = 0.0179
    scene.fog.color.setHex(0xffe6b6)
    view.hemi.intensity = 1.68
    g.say('Krit|Long walk?', 4.6)
    g.fx('whistle')
    for (const id of ['mission', 'controls', 'stick', 'actions']) hide(id, false)
    action('bark', 'Answer', true)
    text('district', 'MIT    /    Cambridge')
    text('objective', 'One more walk')
    hide('protection')
    display('alert', g.presenter ? '' : touch() ? 'Tap Answer' : 'E  ·  Answer Krit')
    html('controls', '<b>WASD</b> Move &nbsp; <b>Mouse</b> Look')
  }
  function start() {
    g.score('home')
    krit.cane.visible =
      krit.radio.visible =
      krit.pack.visible =
      krit.wrap.visible =
      mochi.sample.visible =
        false
    g.film(
      13.88,
      ['MONTHS LATER    /    CAMBRIDGE, MA', 'Killian Court'],
      [
        [0.14, 'Dr. Fah|Krit, we heard back from Cambridge.', 'radio'],
        [3.39, 'Dr. Fah|They think we can help the ones who turned.'],
        [7.07, 'Krit|Then we’re bringing it home to Bangkok.'],
        [10.44, 'Krit|Mochi, wait till you see the length of this place.', 'wag'],
      ],
      (t) => {
        const z = 76 - 1.78 * t
        mochi.place(t, -0.43, z, PI, 'guide', 1.78)
        krit.place(t, 0.62, z + 0.59, PI, 'idle', 1.78)
        if (t < 6.4)
          shot(t, 0, 6.4, [0.42, 0.62, 78.27, -0.28, 0.63, 75.12, 45], [1.46, 4.86, 74.67, 0, 13.26, 3.25, 49])
        else if (t < 10.36)
          shot(t, 6.4, 10.36, [-9.46, 6.11, 62, 0, 15.79, 4, 46], [-4.19, 11.1, 56.9, 0, 19.31, 3, 44])
        else
          shot(
            t,
            10.35,
            13.88,
            [-2.99, 1.04, z - 3.31, 0.1, 1.07, z, 42],
            [-2.4, 1.27, z - 2.34, 0.38, 1.19, z, 46]
          )
        sky(t, s.player, 0)
        fall(t)
        render()
      },
      enter
    )
  }
  const walls = [
    { x: -2.97, z: -30, w: 0.89, d: 104 },
    { x: 2.97, z: -30, w: 0.89, d: 104 },
    { x: 0, z: 10, w: 7, d: 1 },
  ]
  return {
    s,
    view,
    start,
    help: '<p>Take a few steps inside the Infinite Corridor, then answer Krit with E.</p>',
    drag(dx, dy) {
      yaw -= dx * 0.0065
      pitch = clamp(pitch - dy * 0.006, -0.43, 0.77)
    },
    action(k) {
      if (k === 'bark') call()
    },
    update(dt, m) {
      const p = s.player,
        k = s.krit
      yaw += m.turn * dt * 2.58
      const [x, z] = movement(m, yaw)
      step(p, x, z, 3.6, dt, walls)
      follow(s, dt, walls)
      mochi.place(g.time, p.x, p.z, p.a, 'guide', p.speed)
      krit.place(g.time, k.x, k.z, k.a, 'idle', k.speed)
      lens(view, p, walls, yaw, pitch)
      render()
      g.ambience(dt, p.speed, 0, 0, true)
      if (p.z < -37) call()
    },
  }
}
