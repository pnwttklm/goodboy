import { T, box, flat, post, sign, canvasMap, random, PI, TAU, sin, cos } from '../stage.js'

// Wrap four hand-lettered labels around the refrigerated drinks and cans.
// All of the packages take four draw calls regardless of shelf length.
function print(name, thai, tint, fruit) {
  return canvasMap(512, 256, (g) => {
    g.fillStyle = tint
    g.fillRect(0, 0, 512, 256)
    g.fillStyle = '#fff1cb'
    for (let x = 0; x < 512; x += 256) {
      g.beginPath()
      g.moveTo(x, 160)
      g.quadraticCurveTo(x + 93, 112, x + 256, 173)
      g.lineTo(x + 256, 228)
      g.lineTo(x, 228)
      g.fill()
      g.fillStyle = fruit
      g.beginPath()
      g.arc(x + 124, 155, 43, 0, TAU)
      g.fill()
      g.strokeStyle = '#fff1c3'
      g.lineWidth = 4
      for (let i = 0; i < 8; i++) {
        g.beginPath()
        g.moveTo(x + 124, 155)
        g.lineTo(x + 124 + 32 * cos((i * PI) / 4), 155 + 32 * sin((i * PI) / 4))
        g.stroke()
      }
      g.textAlign = 'center'
      g.font = '55px Head, sans-serif'
      g.fillStyle = '#fff6e0'
      g.fillText(name, x + 128, 80, 193)
      g.font = 'bold 23px "Noto Sans Thai", sans-serif'
      g.fillText(thai, x + 128, 107, 212)
      g.fillStyle = '#1e393b'
      g.font = '16px Mono,monospace'
      g.fillText('BKK   •   330 ML', x + 128, 218)
      g.fillStyle = '#fff1cb'
      for (let j = 0; j < 7; j++) g.fillRect(x + 11 + j * 3, 100, 1, 32)
    }
    const foil = g.createLinearGradient(0, 0, 512, 0)
    for (let j = 0; j <= 10; j++) foil.addColorStop(j / 10, j % 2 ? '#fcf4d4' : '#797a70')
    for (const y of [0, 229]) {
      g.fillStyle = foil
      g.fillRect(0, y, 512, 27)
      g.fillStyle = '#5d5a4e'
      g.fillRect(0, y + 9, 512, 3)
      g.fillRect(0, y + 22, 512, 2)
    }
    const film = g.createLinearGradient(0, 0, 512, 0)
    for (let i = 0; i <= 8; i++) film.addColorStop(i / 8, i % 2 ? '#fff7e336' : '#141c242b')
    g.fillStyle = film
    g.fillRect(0, 0, 512, 256)
  })
}
export function minimart(scene) {
  const r = random(191)
  const labels = [
    ['MANA', 'น้ำส้ม', '#dc4d28', '#fb9129'],
    ['NAM', 'น้ำแร่', '#267497', '#1c9fb5'],
    ['MALI', 'ชามะลิ', '#167351', '#85b640'],
    ['SODA', 'มะนาว', '#d78c16', '#518f4c'],
  ]
  const stacks = labels.map(() => [])
  const item = new T.Object3D()
  function drink(index, x, y, z, h, a) {
    item.position.set(x, y, z)
    item.rotation.y = a + r(-0.31, 0.31)
    item.scale.set(0.064, h, 0.064)
    item.updateMatrix()
    stacks[index].push(item.matrix.clone())
  }
  return {
    cooler(g, x, z, j) {
      const cold = flat(0xd4faff)
      for (let k = 0; k < 4; k++) {
        const y = 1.61 + k * 0.437
        box(g, 0x788988, x - 0.742, y, z, 0.38, 0.047, 1.55)
        box(g, cold, x - 0.935, y - 0.012, z, 0.021, 0.018, 1.432)
        for (let i = 0; i < 8; i++) drink((j + k) % 4, x - 0.791, y + 0.024, z - 0.624 + i * 0.178, 0.299, PI)
      }
      for (const i of [-1, 1]) {
        box(g, 0x233336, x - 0.956, 2.48, z + i * 0.746, 0.069, 2.26, 0.084)
        box(g, cold, x - 0.927, 2.48, z + i * 0.685, 0.036, 2.14, 0.026)
      }
      post(g, 0x203638, x - 1.044, 2.396, z + 0.56, 0.029, 0.84)
      box(
        scene,
        new T.MeshStandardMaterial({ color: 0xa6e0ed, transparent: true, opacity: 0.169, roughness: 0.12 }),
        x - 0.97,
        2.47,
        z,
        0.014,
        2.02,
        1.45
      )
    },
    aisle(shelf, { x, z, w, d }, y) {
      const lamp = flat(0xffeec0)
      box(shelf, 0x414442, 0, 0.689, 0, w, 1.38, 0.051)
      box(shelf, 0x272f2f, 0, 0.083, 0, w, 0.166, d * 0.93)
      for (const i of [-1, 1]) {
        box(shelf, 0x353f3e, i * (w * 0.5 - 0.046), 0.726, 0, 0.075, 1.45, 0.128)
        box(shelf, 0x816244, i * w * 0.5, 0.738, 0, 0.037, 1.38, d * 0.97)
        sign(
          shelf,
          z < 11 ? 'TEA    /    05' : 'SODA    /    04',
          '#1b3835',
          '#ffda8d',
          i * (w * 0.5 + 0.021),
          1.11,
          0,
          0.692,
          0.181,
          (i * PI) / 2
        )
        sign(
          shelf,
          'CLOUD 11',
          '#b54b24',
          '#fff0d3',
          i * (w * 0.5 + 0.022),
          0.747,
          0,
          0.694,
          0.519,
          (i * PI) / 2
        )
      }
      for (let j = 0; j <= 4; j++) {
        const level = 0.188 + j * 0.313
        box(shelf, 0x998a75, 0, level, 0, w, 0.038, d)
        for (const side of [-1, 1]) {
          box(shelf, 0x414d4a, 0, level - 0.008, 0.5 * d * side, w, 0.053, 0.033)
          box(shelf, lamp, 0, level - 0.03, 0.462 * d * side, w, 0.013, 0.021)
          if (j === 4) continue
          for (let i = 0; i < 16; i++) {
            let k = (j + (z < 11 ? 2 : 0) + Math.floor(i / 4)) % 4
            const u = -1.26 + i * 0.168
            if (i % 4 === 1)
              box(shelf, i === 5 ? 0xfc9622 : 0xf4edce, u, level - 0.004, 0.527 * d * side, 0.138, 0.04, 0.008)
            if (r() > 0.94) continue
            drink(k, x + u, y + level + 0.019, z + side * r(0.224, 0.261), k === 1 ? 0.232 : 0.211, PI * 0.5)
          }
        }
      }
    },
    stock() {
      const profile = [
        [0, 0],
        [0.87, 0],
        [0.89, 0.034],
        [1, 0.084],
        [1, 0.876],
        [0.89, 0.938],
        [0.93, 0.968],
        [0.93, 1],
        [0.85, 1],
        [0.85, 0.987],
        [0, 0.987],
      ]
      const geo = new T.LatheGeometry(
        profile.map((v) => new T.Vector2(...v)),
        globalThis.LOW ? 8 : 14
      )
      for (let i = 0; i < geo.attributes.uv.count; i++)
        geo.attributes.uv.setY(i, geo.attributes.position.getY(i))
      for (const [i, list] of stacks.entries()) {
        const material = new T.MeshStandardMaterial({
          map: print(...labels[i]),
          metalness: 0.23,
          roughness: 0.29,
        })
        const drinks = new T.InstancedMesh(geo, material, list.length)
        list.forEach((m, j) => drinks.setMatrixAt(j, m))
        drinks.receiveShadow = true
        drinks.userData.dynamic = true
        scene.add(drinks)
      }
    },
  }
}
