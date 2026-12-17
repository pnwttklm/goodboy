import { T, add, box, node, canvasMap, PI, random } from '../stage.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tile } from './studio.js'

// All repeated bays share one texture and one geometry buffer. The front
// and the returns of the buildings are separate planes. Pilasters, balcony
// lips, awnings and the roof parapets have their own thickness.
function panel(scene, tex) {
  const bays = []
  return {
    bay(parent, index, width, height, x, y, z, angle, light = 1, flip = false, depth = 0.12) {
      parent.updateWorldMatrix(true, false)
      const g = new T.PlaneGeometry(width, height, 8, 1)
      const { position: p, uv } = g.attributes
      const levels = []
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i)
        uv.setXY(i, ...tile(index, flip ? 1 - u : u, v))
        p.setZ(i, Math.sin(PI * u) * -depth)
        const k = light * (0.82 + 0.18 * v)
        levels.push(k, k, k)
      }
      g.setAttribute('color', new T.Float32BufferAttribute(levels, 3))
      g.rotateY(angle).translate(x, y, z).applyMatrix4(parent.matrixWorld)
      bays.push(g)
    },
    close() {
      if (!bays.length) return
      const mat = new T.MeshBasicMaterial({ map: tex.buildings, vertexColors: true })
      const mesh = add(scene, new T.Mesh(mergeGeometries(bays), mat))
      for (const geo of bays) geo.dispose()
      return mesh
    },
  }
}
// Physical counter emitters in Bangkok_Master_WIP are spaced 3.15 m apart.
// Keep their bezels and supports and map departure data onto the lit face.
function counters(scene) {
  const destinations = ['CHIANG MAI', 'PHUKET', 'HONG KONG', 'TOKYO', 'SINGAPORE', 'PARIS', 'LONDON', 'SEOUL']
  const gates = canvasMap(2048, 2048, (c, w, h) => {
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate((i % 2) * 1024, Math.floor(i / 2) * 256)
      const bg = c.createLinearGradient(0, 0, 1024, 0)
      bg.addColorStop(0, '#181c3b')
      bg.addColorStop(1, '#133e68')
      c.fillStyle = bg
      c.fillRect(0, 0, 1024, 256)
      c.fillStyle = i % 3 === 1 ? '#166060' : '#633457'
      c.fillRect(6, 5, 1012, 67)
      c.font = '41px Head'
      c.fillStyle = '#fffcee'
      c.fillText(i % 3 === 1 ? 'PRIORITY CHECK-IN' : 'BANGKOK   /   INTERNATIONAL', 28, 55)
      c.textAlign = 'right'
      c.fillText((i % 2 ? 'B' : 'A') + ' ' + String(1 + Math.floor(i / 2)).padStart(2, '0'), 990, 55)
      c.textAlign = 'left'
      c.fillStyle = '#ffdd76'
      c.font = '58px Head'
      c.fillText('IC ' + (207 + i * 21), 28, 165)
      c.font = '82px Head'
      c.fillStyle = '#f9ffff'
      c.fillText(destinations[(i * 5) % 8], 253, 166, 706)
      c.font = '34px Label'
      c.fillStyle = '#b5dcee'
      c.fillText(i % 3 === 1 ? 'BUSINESS CLASS' : 'ECONOMY CLASS', 28, 231)
      c.fillText('0' + (7 + Math.floor(i / 6)) + ' : ' + String((20 + 5 * i) % 60).padStart(2, '0'), 839, 232)
      c.fillStyle = '#06152844'
      for (let j = 3; j < 255; j += 5) c.fillRect(4, j, 1016, 1)
      c.restore()
    }
  })
  const quads = []
  for (const s of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const slot = (i * 2 + (s === 1 ? 1 : 0)) % 16
      const g = new T.PlaneGeometry(1.558, 0.64)
      const uv = g.attributes.uv
      for (let j = 0; j < uv.count; j++)
        uv.setXY(
          j,
          ((slot & 1) + 0.008 + uv.getX(j) * 0.984) * 0.5,
          1 - (Math.floor(slot / 2) + 0.983 - uv.getY(j) * 0.966) / 8
        )
      g.rotateY((-s * PI) / 2).translate(12.074 * s, 2.521, 13.406 - i * 3.15)
      quads.push(g)
    }
  const mat = new T.MeshBasicMaterial({ map: gates })
  mat.color.setScalar(1.36)
  add(scene, new T.Mesh(mergeGeometries(quads), mat))
  for (const g of quads) g.dispose()
}
export function frontage(scene, root, kind, tex) {
  const { bay, close } = panel(scene, tex)
  const r = random(71223)
  if (kind === 0) {
    counters(scene)
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        bay(root, 0, 14.72, 15.7, 31 * s, 7.87, j * 14.72, (-s * PI) / 2, 1.22, j === 1)
        bay(root, 0, 14.72, 15.7, 31 * s, 23.55, j * 14.72, (-s * PI) / 2, 1.19, j !== 1)
        bay(root, 3, 9.1, 6.53, j * 9.11, 7.88, 19.51, PI, 1.33, j === 0)
      }
      for (let i = 0; i < 7; i++) {
        const x = s * (i * 2.46 + 1.33)
        for (let j = 0; j < 3; j++) {
          const y = 4.73 + j * 1.04
          box(root, 0x66727c, x, y, 15.36, 2.433, 0.063, 0.17)
          if (!j) box(root, 0x98a5a8, x, 5.32, 15.36, 0.061, 1.57, 0.084)
        }
      }
    }
  } else if (kind === 1) {
    for (const s of [-1, 1]) {
      const angle = (-s * PI) / 2
      for (let i = -3; i <= 3; i++) {
        const z = i * 12.7
        const tower = node(root, s * r(24.9, 26.91), 0, z)
        tower.rotation.y = angle
        const level = i % 3 !== 0 ? 0 : 1
        const height = r(26, 31)
        box(tower, 0x374350, 0, height * 0.5, -2.14, 12.8, height, 3.8)
        bay(tower, i % 3 === 1 ? 0 : 3, 12.66, 8.3, 0, 4.15, 0.06, 0, 1.26, i % 2 === 1)
        bay(tower, level, 12.68, 12.7, 0, 14.55, 0.037, 0, 1.08, !!(i % 2))
        bay(tower, level, 12.68, height - 20.9, 0, 20.9 + (height - 20.9) * 0.5, 0.034, 0, 1.33, !!(i % 2))
        for (let j = 0; j < 5; j++)
          box(tower, j % 2 ? 0x6b8081 : 0x525e67, (j - 2) * 3.154, 4.26, 0.25, 0.142, 8.41, 0.35)
        for (const y of [4.21, 8.31, 20.93, height]) box(tower, 0x687479, 0, y, 0.118, 12.74, 0.172, 0.66)
      }
      for (let j = 0; j < 3; j++)
        bay(root, 3, 10.71, 6.41, s * (5.4 + j * 10.71), 8.96, -15.5, 0, 1.12, j % 2 === 1)
      for (let j = 0; j < 3; j++)
        bay(root, 0, 12.35, 14.82, s * (6.2 + j * 12.35), 19.61, -19, 0, 1.09, j % 2 === 1)
    }
    for (let j = -4; j <= 4; j++) {
      const tower = node(root, 11.83 * j, 0, r(30.7, 34.73))
      const height = r(17, 34)
      tower.rotation.y = PI
      box(tower, 0x49525a, 0, height * 0.5, -2.8, 11.93, height, 5.14)
      for (const s of [-1, 1])
        bay(tower, 1, 5.26, height, 5.967 * s, height / 2, -2.79, (s * PI) / 2, 1.22, false, 0.018)
      const top = height - 7.81
      bay(tower, 3, 11.85, 7.82, 0, 3.91, 0, 0, 1.15, j % 2 === 0)
      const n = Math.ceil(top / 14.34)
      for (let i = 0; i < n; i++)
        bay(
          tower,
          Math.abs(j) % 2,
          11.87,
          top / n,
          0,
          7.81 + ((i + 0.5) * top) / n,
          0,
          0,
          r(1.04, 1.22),
          j % 2 === 1
        )
      for (let i = 0; i < 4; i++)
        box(tower, 0x849297, (i - 1.5) * 3.91, height * 0.5, 0.147, 0.118, height, 0.24)
      for (let i = 0; i < 3; i++) box(tower, 0x849297, 0, 7.86 + i * 0.175, 0.187, 11.91, 0.07, 0.366)
      box(tower, 0x727375, 0, height, -2.05, 12.04, 0.361, 5.1)
    }
  } else {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const block = node(root, s * 9.904, 0, 37.6 - j * 12.6)
        block.rotation.y = (-s * PI) / 2
        bay(block, 2, 12.59, 6.91, 0, 7.18, 0.063, 0, r(0.71, 1.1), j % 3 === 1)
        for (const y of [3.86, 7.18, 10.71]) box(block, 0x372e31, 0, y, 0.048, 12.61, 0.146, 0.66)
        for (let i = -1; i <= 1; i++) {
          const x = i * 4.19
          box(block, 0x4c4041, x + 2.09, 7.17, 0.04, 0.17, 6.62, 0.28)
          box(block, 0x673f34, x, 6.88, 0.24, 3.98, 0.081, 0.52).rotation.x = 0.16
          box(block, i % 2 ? 0x274b43 : 0x89857e, x, 7.13, 0.124, 4.03, 0.08, 0.191)
        }
      }
    }
  }
  close()
}
