import {
  T,
  PI,
  TAU,
  cos,
  sin,
  V,
  add,
  node,
  box,
  flat,
  paint,
  post,
  ball,
  beam,
  sign,
  bake,
  glow,
  canvasMap,
  pavement,
  random,
} from './stage.js'
import { wet } from './route/air.js'
import { master } from './route/master.js'
import { skylineWalk } from './bangkok.js'
import { vehicle } from './vehicles.js'

const cream = 0xd6e0e1,
  steel = 0x677f8b,
  brass = 0xcc9236
const white = flat(0xfffbdc),
  sun = flat(0xffb947),
  ink = 0x132332
export function skyline(p, z, skyColor = 0x688894, seed = 103) {
  const r = random(seed)
  for (let i = -17; i <= 17; i++) {
    let x = i * 3.56,
      h = r(4, 17),
      w = r(3.2, 5.82),
      d = z + r(-8, 0)
    box(p, i % 2 ? skyColor : 0x44617a, x, h / 2 - 2, d, w, h, 3)
    if (i % 3 === 0) {
      box(p, ink, x, h - 1, d, 0.089, 3, 0.09)
      ball(p, sun, x, h + 0.49, d, 0.112)
    }
    for (let j = 1; j < h - 2.4; j += 1.23) {
      box(p, 0x2a465b, x, j, d + 1.51, w * 0.93, 0.716, 0.055)
      if (r.chance(0.66))
        box(p, r.chance(0.72) ? sun : white, x + r(-0.27, 0.27) * w, j, d + 1.57, w * 0.28, 0.54, 0.032)
    }
  }
}
function board(parent, x, y, z) {
  const map = canvasMap(1024, 540, (g, w, h) => {
    g.fillStyle = '#101f2e'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffc242'
    g.fillRect(0, 0, w, 80)
    g.fillStyle = '#092743'
    g.font = '44px Head'
    g.fillText('✈   INTERNATIONAL DEPARTURES', 37, 55)
    const names = ['CHIANG MAI', 'SEOUL', 'SINGAPORE', 'NAIROBI', 'TOKYO', 'PHUKET', 'PARIS', 'HANOI']
    for (let i = 0; i < 8; i++) {
      const y = 85 + i * 56
      g.fillStyle = i % 2 ? '#233448' : '#152739'
      g.fillRect(0, y, w, 52)
      g.fillStyle = '#fff9eb'
      g.font = '31px Mono'
      g.fillText('0' + (6 + (i > 4 ? 1 : 0)) + ':' + (14 + (i % 5) * 9), 33, y + 37)
      g.fillText('GB ' + (128 + i * 83), 194, y + 37)
      g.fillText(names[i], 384, y + 37)
      g.fillText('C' + (5 + i), 675, y + 37)
      g.fillStyle = i < 2 ? '#fbb146' : '#80eadd'
      g.fillText(i < 2 ? 'LAST CALL' : 'ON TIME', 778, y + 37)
    }
  })
  box(parent, ink, x, y, z, 6.35, 3.41, 0.22)
  add(parent, new T.Mesh(new T.PlaneGeometry(6.1, 3.2), new T.MeshBasicMaterial({ map })), x, y, z + 0.12)
}
export function airport(scene) {
  const floor = pavement(scene, 64, 68, 0, '#929d9f', 1.2, '#697572')
  floor.material.roughness = 0.38
  const base = master(scene, 'airport', floor)
  const polished = wet(scene, 33, 32, 0, 0.267, -0.005)
  polished()
  const set = node(base),
    roof = base.userData.roof
  set.userData.roof = roof
  skyline(set, -88)
  const plane = node(set, 0, 0.4, -49)
  ball(plane, cream, 0, 2.76, 0, 13, 1.67, 1.61)
  ball(plane, 0x274362, 0, 2.58, 0, 12.6, 0.79, 1.67)
  for (let i = -15; i < 15; i++)
    ball(plane, 0x162334, i * 0.63, 3.16, 1.635 * Math.sqrt(1 - ((i * 0.63) / 13) ** 2), 0.129, 0.18, 0.062)
  box(plane, cream, 1.41, 2.23, 3, 2.87, 0.184, 11, 0.34)
  box(plane, 0x1c4862, -10.1, 5.1, 0, 2.48, 5.41, 0.28).rotation.z = 0.49
  beam(plane, cream, new V(0.12, 1.61, 4.88), new V(3.4, 1.61, 4.88), 0.85)
  for (let x of [-10, 10]) {
    board(set, x, 4.51, -8.33)
    for (let j of [-1, 1]) post(set, steel, x + j * 2, 6.79, -8.33, 0.045, 2.4)
  }
  for (let x of [-3, 3]) post(set, steel, x, 6.19, -7.9, 0.044, 3.49)
  sign(set, '↑    C 10 – 16    |    SECURITY CHECK', '#102535', '#ffcf56', 0, 4.69, -7.9, 8.93, 1.06)
  sign(set, 'ผู้โดยสารขาออก    DEPARTURES', '#102535', '#ffffff', 0, 3.94, -7.9, 8.93, 0.48)
  // Gate markers and clock strips stay to the sides of the search grid.
  for (const i of [-1, 1]) {
    const g = node(set, 12.68 * i, 0, -4.09)
    g.rotation.y = -i * PI * 0.5
    for (const j of [-1, 1]) {
      const tab = node(g, j * 6.4, 0, 0)
      box(tab, 0x1e3544, 0, 1.57, 0, 1.14, 3.14, 0.291)
      box(tab, sun, 0, 2.88, 0.154, 0.973, 0.139, 0.035)
      sign(tab, 'C' + (j < 0 ? '12' : '14'), '#132434', '#ffd873', 0, 2.32, 0.158, 1.04, 0.82)
      sign(tab, 'BKK  /  06:14', '#19354c', '#d5f4ff', 0, 1.69, 0.158, 1.04, 0.259)
      for (let k = 0; k < 12; k++) box(tab, 0x8f989b, 0, 0.172 + k * 0.089, 0.14, 1.02, 0.021, 0.058)
    }
  }
  // Sun from the apron falls through successive panes. Fade out of the
  // overhead CCTV angle so the silver case and moving clues stay legible.
  const shaft = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){
      float edge=smoothstep(0.,.18,min(v.x,1.-v.x));
      float stripe=.34+.43*smoothstep(.08,.17,abs(v.x-.4))+.21*sin(41.*v.x);
      float alpha=.105*stripe*edge*smoothstep(0.,.42,v.y)*(1.-smoothstep(5.2,11.,cameraPosition.y));
      gl_FragColor=vec4(1.,.71,.37,alpha);
      #include <colorspace_fragment>
    }`,
  })
  for (let j = 0; j < 9; j++) {
    const ray = add(
      scene,
      new T.Mesh(new T.PlaneGeometry(2.74, 14), shaft),
      -12.11 + 3.51 * j,
      4.3,
      -6.15 + (j % 3) * 3.11
    )
    ray.rotation.set(-0.74, 0.43, 0.57)
  }
  for (let j = 0; j < 4; j++) box(set, brass, 0, 0.008, 4.2 + j * 0.055, 19, 0.01, 0.029)
  bake(set)
  glow(scene, 0xffd296, 2, 3.3, -8.99, 14, 10, 0.58)
  glow(scene, 0xc1edff, -10, 6, -4, 7, 5, 0.28)
  return set
}
export function suitcase(scene) {
  const root = node(scene),
    body = node(root),
    hinge = node(root, 0, 0.26, -0.31),
    lid = node(hinge, 0, 0, 0.31)
  box(body, 0x9dabb5, 0, 0.139, 0, 1.01, 0.27, 0.63)
  box(body, ink, 0, 0.266, 0, 0.97, 0.049, 0.597)
  box(lid, 0xb7c1cb, 0, 0.076, 0, 1.01, 0.17, 0.63)
  for (const j of [-1, 1]) {
    box(lid, 0x54606a, 0.41 * j, 0.11, 0, 0.08, 0.121, 0.659)
    box(body, brass, 0.367 * j, 0.23, 0.327, 0.098, 0.109, 0.033)
    box(body, ink, 0.13 * j, 0.18, 0.369, 0.027, 0.03, 0.093)
  }
  // Black gasket, cold-chain foam, slotted catches and the C12 luggage tag.
  for (let i of [-1, 1]) {
    box(body, 0x4f5862, 0, 0.084, 0.317 * i, 0.991, 0.012, 0.009)
    box(body, 0x5f7078, 0, 0.221, 0.319 * i, 0.982, 0.007, 0.008)
    box(body, 0x444d50, i * 0.499, 0.15, 0, 0.021, 0.233, 0.587)
    box(body, 0x1c232a, i * 0.452, 0.307, 0, 0.031, 0.061, 0.574)
    for (let k of [-1, 1]) {
      box(body, 0x465161, i * 0.473, 0.131, k * 0.301, 0.073, 0.262, 0.047)
      ball(body, cream, i * 0.474, 0.203, k * 0.326, 0.011, 0.011, 0.004)
      ball(body, cream, i * 0.474, 0.064, k * 0.326, 0.011, 0.011, 0.004)
      box(body, 0x49505b, i * 0.222, 0.306, k * 0.148, 0.287, 0.075, 0.087)
      box(body, 0x253039, i * 0.222, 0.349, k * 0.148, 0.256, 0.019, 0.052)
      box(lid, steel, i * 0.474, 0.082, k * 0.298, 0.068, 0.17, 0.047)
    }
    box(body, 0x574032, i * 0.367, 0.233, 0.348, 0.059, 0.079, 0.012)
    box(body, 0xfad189, i * 0.367, 0.244, 0.356, 0.045, 0.029, 0.009)
    post(body, 0x151c23, i * 0.449, 0.031, 0.241, 0.036, 0.045)
    post(body, 0x151c23, i * 0.449, 0.031, -0.241, 0.036, 0.045)
  }
  const tag = node(body, 0.171, 0.16, 0.387)
  tag.rotation.z = -0.16
  box(tag, 0xf6ecd8, 0, -0.038, 0, 0.107, 0.141, 0.011)
  sign(tag, 'BKK', '#e7ddc9', '#1a2732', 0, -0.002, 0.006, 0.098, 0.047)
  for (let i = 0; i < 16; i++)
    box(tag, ink, -0.041 + i * 0.0053, -0.067, 0.006, 0.0023 + 0.0018 * (i % 2), 0.039, 0.003)
  box(body, ink, 0, 0.18, 0.41, 0.28, 0.04, 0.034)
  for (let k = -3; k <= 3; k++) box(lid, cream, k * 0.103, 0.162, 0, 0.04, 0.018, 0.529)
  let vials = []
  for (let i of [-1, 1]) {
    let vial = node(body, i * 0.22, 0.309, 0)
    vial.rotation.x = PI / 2
    vials.push(vial)
    post(vial, flat(i < 0 ? 0xff9a3a : 0x58fff3), 0, 0, 0, 0.053, 0.31)
    post(vial, cream, 0, 0.09, 0, 0.055, 0.072)
    post(vial, steel, 0, 0.17, 0, 0.058, 0.054)
    for (const y of [-0.133, -0.116, 0.049, 0.143, 0.191]) post(vial, 0x344651, 0, y, 0, 0.057, 0.008)
    post(vial, 0xe6d5b2, 0, -0.044, 0, 0.054, 0.061)
    for (let k = 0; k < 3; k++) post(vial, 0x222c31, 0, -0.061 + k * 0.009, 0, 0.055, 0.004)
  }
  return { root, hinge, vials }
}
export function vapor(scene) {
  const r = random(70)
  const clouds = Array.from({ length: 31 }, () => ({
    o: glow(scene, 0xffc764, 0, 0, 0, 1),
    a: r(0, TAU),
    speed: r(0.33, 2.07),
    up: r(0.26, 1),
    v: r(0, 1.5),
  }))
  for (const [i, { o }] of clouds.entries()) {
    o.material.blending = T.NormalBlending
    o.material.color.setHex(i % 4 === 0 ? 0x996036 : i % 2 ? 0xe39254 : 0xfece78)
  }
  return (x, z, time) => {
    for (const { o, a, speed, up, v } of clouds) {
      o.visible = time >= v
      if (!o.visible) continue
      let u = Math.min(5, time - v),
        d = u * speed
      o.position.set(x + d * cos(a), 0.33 + up * u, z + sin(a) * d)
      o.scale.setScalar(0.8 + u * 1.83)
      o.material.opacity = 0.69 / (1 + 0.137 * u)
    }
  }
}
export function market(scene) {
  let set = node(scene)
  pavement(scene, 38, 40, 0, '#635d58', 1.05, '#514339')
  skyline(set, -36)
  const r = random(933)
  for (let i = -3; i <= 3; i++) {
    let x = i * 4.46,
      c = [0x13756f, 0x943624, 0xb07531, 0x406168][(i + 4) % 4]
    box(set, 0xbf9c72, x, 4, -9, 4.42, 9 + r(0, 2), 4)
    box(set, 0x35414b, x, 1.57, -6.96, 4.39, 3.05, 0.11)
    for (let j = -1; j <= 1; j++) {
      box(set, 0x334355, x + j * 1.26, 5.49, -6.93, 1, 1.78, 0.07)
      box(set, cream, x + j * 1.26, 5.49, -6.84, 0.042, 1.78, 0.045)
    }
    box(set, cream, x, 4.33, -6.6, 4.46, 0.154, 1)
    for (let j = 0; j < 10; j++) {
      let col = j % 2 ? c : cream
      box(set, col, x + (j - 4.5) * 0.446, 3.27, -5.91, 0.45, 0.13, 2.55).rotation.x = 0.29
      box(set, col, x + (j - 4.5) * 0.446, 2.779, -4.7, 0.45, 0.326, 0.13)
    }
    sign(
      set,
      ['ไก่ย่าง', 'ตลาดเก่า', 'ก๋วยเตี๋ยว', 'ผลไม้', 'ร้านยา', 'กาแฟ', 'ข้าวแกง'][i + 3],
      '#91291d',
      '#fff0ce',
      x,
      3.91,
      -6.44,
      3.76,
      0.78
    )
    for (let j of [-1, 1]) {
      post(set, steel, x + j * 2.1, 1.51, -4.75, 0.041, 3.09)
      ball(set, flat(0xee4825), x + j * 1.79, 2.372, -4.821, 0.234, 0.314, 0.233)
      box(set, brass, x + j * 1.79, 2.021, -4.821, 0.09, 0.27, 0.082)
    }
    box(set, 0x99491d, x, 0.5, -5.77, 3.82, 0.97, 1.04)
    box(set, 0xbe8f49, x, 1, -5.77, 3.97, 0.2, 1.08)
    for (let j = 0; j < 29; j++)
      ball(
        set,
        [0xdd4a21, 0xf59316, 0x8ebb24][Math.floor(j / 10)],
        x + r(-1.78, 1.78),
        1.14 + r(0, 0.15),
        -5.78 + r(-0.41, 0.41),
        0.146
      )
    glow(scene, 0xffb257, x, 2.52, -5.1, 3, 3, 0.36)
  }
  bake(set)
  for (let i of [-1, 1]) {
    const v = vehicle(scene, 'tuktuk', i === 1 ? 0xb23023 : 0x235157, false)
    v.position.set(8.6 * i, 0.018, -1.3)
    v.rotation.y = -i * 0.32
  }
}
export function pier(scene) {
  const set = node(scene)
  box(set, 0x416879, 0, -0.85, -15, 120, 0.3, 65)
  pavement(scene, 25, 20, 2, '#845d41', 1, '#452e23', 'plank')
  skylineWalk(scene, set)
  skyline(set, -44, 0x8b7d75)
  for (let j = -2; j <= 2; j++) {
    let x = j * 3.74 - 9
    box(set, 0xecd5a6, x, 1.17, -29, 3.85, 3.8, 4.74)
    for (let k = 0; k < 3; k++) {
      let o = add(
        set,
        new T.Mesh(new T.ConeGeometry(3.9 - k * 0.65, 2, 4), paint(0xae401e)),
        x,
        3.84 + k * 0.51,
        -29
      )
      o.rotation.y = PI / 4
      box(set, brass, x, 2.88 + k * 0.51, -29, 5.13 - k * 0.84, 0.088, 5.11 - k * 0.84)
    }
    post(set, brass, x, 5, -29, 0.141, 2.31)
  }
  for (let x of [-9, -4, 4, 9]) {
    post(set, 0x3c3432, x, 1.92, -7.21, 0.135, 5.37)
    post(set, cream, x, 2.84, -7.21, 0.15, 0.53)
    post(set, 0x93351c, x, 3.14, -7.21, 0.15, 0.21)
  }
  for (let side of [-1, 1]) {
    box(set, 0x244351, side * 7.71, 0.58, -7.23, 7.47, 1.24, 0.09)
    box(set, cream, side * 7.71, 1.22, -7.23, 7.48, 0.082, 0.108)
    for (let j = 0; j < 5; j++) post(set, 0x4f2819, side * 10.72, 1.62, j * 3 - 6, 0.111, 3.49)
    for (let j = 0; j < 2; j++) box(set, 0xc8ae87, side * 10.72, 0.42 + j * 0.52, 0, 0.052, 0.048, 13)
    for (let j = -6; j < 7; j++) {
      let x = side * (1.58 + j * 0.045)
      box(set, 0xfeb84e, x, 0.012, -6.86, 0.021, 0.018, 2.12)
    }
  }
  sign(
    set,
    'ท่าช้าง    THA CHANG  |  N9     •     WANG LANG    ↑',
    '#10304a',
    '#fff0ce',
    0,
    3.68,
    -7.19,
    8.33,
    1.37
  )
  box(set, white, 0, 2.93, -7.2, 8, 0.089, 0.068)
  let r = random(37)
  for (let i = 0; i < 164; i++)
    box(set, i % 3 ? 0x808f90 : 0xd9a064, r(-33, 33), -0.68, r(-29, -8.5), r(0.5, 3.14), 0.019, 0.102)
  bake(set)
  const ferry = node(scene, 1, 0, -11)
  box(ferry, 0x19384a, 0, -0.27, 0, 19, 1.08, 3.46)
  box(ferry, 0xd98321, 0, 0.26, 0, 19, 0.2, 3.48)
  box(ferry, 0xf1d196, 0, 2.69, 0, 18, 0.24, 3.51)
  for (let i = -8; i <= 8; i += 2) for (let k of [-1, 1]) post(ferry, cream, i, 1.49, 1.62 * k, 0.047, 2.4)
  bake(ferry)
  glow(scene, 0xffbd70, -3, 4.5, -20, 23, 19, 0.68)
  return (t) => {
    ferry.position.y = sin(1.4 * t) * 0.09
    ferry.rotation.x = cos(t) * 0.034
  }
}
