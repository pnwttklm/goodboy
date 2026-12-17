import {
  T,
  V,
  add,
  node,
  box,
  post,
  beam,
  ball,
  flat,
  PI,
  glow,
  random,
  bake,
  canvasMap,
  sign,
  dust,
} from '../stage.js'
import { wet, pool } from './air.js'

// The jam occupies a separate slab. The narrow window bars are physical
// casters so strips of sunlight stay put when the camera or the dog moves.
const black = 0x18272e,
  nickel = 0x869795,
  ivory = 0xe0dcca,
  warm = flat(0xffdea2),
  cyan = flat(0x9cfff1)
function windows(top) {
  const glass = new T.MeshBasicMaterial({
    color: 0xb2e7ed,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  })
  const r = random(728)
  for (const side of [-1, 1]) {
    const band = node(top, side * 10.45, 0, -36.98)
    band.rotation.y = (-side * PI) / 2
    box(band, black, 0, 0.215, 0, 18.47, 0.43, 0.28)
    box(band, nickel, 0, 0.44, 0.028, 18.47, 0.086, 0.39)
    box(band, black, 0, 4.26, 0, 18.47, 0.43, 0.27)
    box(band, black, 0, 3.39, 0.02, 18.47, 0.074, 0.164)
    box(band, nickel, 0, 1.08, 0.11, 18.47, 0.031, 0.041)
    box(band, glass, 0, 2.27, 0.013, 18.43, 3.76, 0.036)
    for (let i = 0; i <= 12; i++) {
      const x = (i - 6) * 1.53
      box(band, black, x, 2.22, 0, i % 3 === 0 ? 0.149 : 0.064, 4.43, 0.236)
      box(band, 0x566b70, x, 2.28, 0.122, 0.027, 4.07, 0.023)
      if (i < 12) {
        const length = r(0.08, 0.34) + (i % 4 === 3 ? 0.865 : 0)
        box(band, 0xcfc1a4, x + 0.768, 4.12 - length / 2, 0.139, 1.44, length, 0.034)
        box(band, nickel, x + 0.768, 4.12 - length, 0.151, 1.467, 0.031, 0.05)
      }
    }
    for (let i = -1; i <= 1; i++) {
      const x = i * 5.67
      box(band, black, x, 2.71, 0.318, 1.21, 0.464, 0.083)
      sign(band, 'TEAM   0' + (i + 2 + (side > 0 ? 3 : 0)), '#14252b', '#ffcf69', x, 2.71, 0.366, 1.17, 0.425)
      for (const a of [-1, 1]) post(band, black, x + a * 0.48, 3.68, 0.318, 0.008, 1.52)
    }
    if (side < 0) {
      // The glints live on the panes, behind people and foreground objects.
      for (let i = -2; i <= 2; i++) glow(band, 0xffcf88, 3.24 * i, 3.46, 0.16, 4.14, 4.38, 0.51)
    }
  }
}
function keynote(top) {
  const tex = canvasMap(1536, 640, (g, w, h) => {
    const rng = random(11)
    const bg = g.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#101b2b')
    bg.addColorStop(0.61, '#11494d')
    bg.addColorStop(1, '#fa8a2b')
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.save()
    g.translate(w * 0.83, h * 0.5)
    g.strokeStyle = '#ffe17a91'
    g.lineWidth = 3
    g.rotate(-0.37)
    for (let i = 0; i <= 24; i++) {
      const a = (i - 12) / 12
      g.beginPath()
      g.ellipse(a * 244, 0, Math.sqrt(1 - a * a) * 77 + 1, Math.sqrt(1 - a * a) * 236 + 1, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
    for (let i = 0; i < 75; i++) {
      g.fillStyle = rng.pick(['#53f8e0', '#ff8350', '#fff3bd'])
      g.fillRect(rng(15, w), rng(17, h), 6, 6)
    }
    g.textBaseline = 'bottom'
    g.fillStyle = '#ffcc54'
    g.font = '53px Head, sans-serif'
    g.fillText('BANGKOK    /    AI GAME JAM', 70, 96)
    g.fillStyle = '#fff6dc'
    g.font = '202px Head, sans-serif'
    g.fillText('SAVE THE', 62, 313)
    g.fillText('WORLD', 62, 501)
    g.fillStyle = '#ffcc54'
    g.fillRect(70, 560, 196, 15)
    g.fillStyle = '#fff4dc'
    g.font = '36px Head, sans-serif'
    g.fillText('CLOUD 11     /     07     •     INFINITE CORRIDOR', 305, 592)
  })
  add(
    top,
    new T.Mesh(new T.PlaneGeometry(8.31, 3.44), new T.MeshBasicMaterial({ map: tex })),
    3.99,
    2.39,
    -45.72
  )
  box(top, black, 3.99, 2.39, -45.88, 8.57, 3.69, 0.226)
  box(top, cyan, 4.6, 0.318, -43.051, 8.08, 0.026, 0.065)
  for (const i of [-1, 1]) {
    const x = 4 + 4.63 * i
    post(top, black, x, 1.11, -44.89, 0.049, 2.14)
    box(top, black, x, 2.38, -44.92, 0.55, 1.04, 0.53)
    for (const j of [-1, 1]) ball(top, 0x253440, x, 2.38 + j * 0.233, -44.645, 0.197, 0.197, 0.035)
    glow(top, 0x63b6ed, x, 3.1, -45.01, 4.84, 4.07, 0.3)
    pool(top, 0x59a0e7, x, 0.028, -43, 5.6, 5.64, 0.37)
  }
}
function evacuation(top) {
  // The handwritten map ties the book to the clinic on the other bank.
  const desk = node(top, -7.52, 0, -43.86)
  const board = node(desk, -0.27, 1.99, -1.76)
  box(board, 0x875332, 0, 0, 0, 3.584, 1.753, 0.096)
  const rng = random(845)
  for (let j = 0; j < 26; j++) {
    const p = node(board, rng(-1.52, 1.483), rng(-0.58, 0.66), 0.063 + j * 0.002)
    p.rotation.z = rng(-0.32, 0.32)
    const col = rng.pick([0xd7d2c3, 0xf9e28f, 0xfec189, 0x9abeb0])
    box(p, col, 0, 0, 0, 0.255, 0.226, 0.006)
    for (let l = -1; l < 2; l++) box(p, black, 0, l * 0.031, 0.005, rng(0.086, 0.185), 0.009, 0.003)
  }
  const tag = node(desk, -1.26, 0.87, 0.225)
  box(tag, 0x1f6159, 0, 0.012, 0, 0.19, 0.016, 0.263)
  for (const side of [-1, 1])
    box(tag, 0xda5d32, 0.044 * side, 0.009, 0.227, 0.016, 0.01, 0.283).rotation.y = side * 0.125
  sign(desk, 'EMERGENCY   /   จุดช่วยเหลือ', '#1c5549', '#fff4d2', 0.09, 0.49, 0.462, 3.48, 0.376)
  const lamp = node(desk, 1.71, 0.862, -0.27)
  post(lamp, black, 0, 0.028, 0, 0.166, 0.054)
  beam(lamp, black, new V(), new V(0.16, 0.453, 0), 0.025)
  beam(lamp, black, new V(0.16, 0.453, 0), new V(-0.39, 0.69, 0), 0.024)
  post(lamp, 0xdf973c, -0.39, 0.69, 0, 0.14, 0.18)
  post(lamp, warm, -0.39, 0.59, 0, 0.13, 0.025)
  glow(lamp, 0xffc76e, -0.39, 0.58, 0.04, 0.92, 0.78, 0.74)
  pool(desk, 0xffbe61, 1.32, 0.861, -0.16, 2.3, 1.17, 0.62)
  for (let i = 0; i < 41; i++) {
    const x = rng(-9.45, 8.92),
      z = rng(-43.24, -29.5)
    const paper = node(top, x, 0.015 + i * 0.0004, z)
    paper.rotation.y = rng(0, PI * 2)
    if (i % 4 === 3) {
      paper.position.y += 0.064
      post(paper, 0xb55a2c, 0, 0, 0, 0.063, 0.18).rotation.z = PI / 2
      post(paper, ivory, 0.09, 0, 0, 0.066, 0.016).rotation.z = PI / 2
      continue
    }
    box(paper, rng.pick([ivory, 0xe1c298, 0xe8ebd5]), 0, 0, 0, 0.212, 0.004, 0.292)
    for (let row = 0; row < 4; row++)
      box(
        paper,
        row === 0 ? 0x126552 : 0x867c6d,
        -0.023,
        0.004,
        -0.087 + row * 0.042,
        0.132,
        0.002,
        row === 0 ? 0.027 : 0.008
      )
  }
}
function ceiling(top) {
  for (let i = -4; i < 5; i++) {
    const z = i * 1.873 - 37
    box(top, 0x435056, 0, 4.37, z, 20.84, 0.195, 0.075)
    if (i % 2 === 0)
      for (const side of [-1, 1]) {
        const x = side * 5.12
        const sign = node(top, x, 4.05, z)
        for (const a of [-1, 1]) beam(sign, black, new V(a * 2.75, 0, 0), new V(a * 2.75, 0.34, 0), 0.012)
        box(sign, black, 0, 0, 0, 6.43, 0.127, 0.121)
        box(sign, warm, 0, -0.06, 0, 6.4, 0.032, 0.1)
      }
  }
  for (const x of [-9.5, -3.11, 3.11, 9.5]) {
    const duct = node(top, x, 4.31, -37)
    duct.rotation.x = PI / 2
    post(duct, 0x67787b, 0, 0, 0, 0.196, 17.66)
    for (let j = -4; j <= 4; j++) post(duct, 0x253c43, 0, j * 1.873, 0, 0.212, 0.062)
  }
}
export function jamRoom(scene, top) {
  windows(top)
  ceiling(top)
  keynote(top)
  evacuation(top)
  const reflection = wet(scene, 20.62, 23.28, -74.32, 0.303, 23)
  const mote = node(scene, 0, 23, 0)
  const float = dust(mote, 477, 10, -76, 8.43, 0xffedc2)
  const lamp = add(scene, new T.PointLight(0xffc57c, 2.32, 3.15, 1.78), -6.277, 24.33, -83.94)
  lamp.userData.dynamic = true
  bake(top)
  for (const o of top.children)
    if (o.material?.isMeshStandardMaterial && o.material.vertexColors) o.castShadow = true
  return (t, up) => {
    reflection(t, up)
    mote.visible = up
    if (up) float(t)
  }
}
