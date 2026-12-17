import layout from '../assets/city/layout.json' with { type: 'json' }
import { rampHeight } from './terrain.js'
import { block, point as P } from './paths.js'

// North is -Z. Each obstacle is also the placement for its visible prop.
// The two floors at Cloud 11 are disconnected until the lift doors open.
const paint = [0xb8b9ab, 0x974236, 0x48617a, 0x3a5351, 0xd7d8d4, 0x66707c, 0x34615c]
export function planFor(id) {
  const blocks = [],
    night = id === 'yaowarat' || id === 'field'
  const add = (...a) => {
    const b = block(...a)
    blocks.push(b)
    return b
  }
  const car = (x, z, kind = 'sedan', turn = 2, damaged = false) => {
    const [w, d, h] = {
      bus: [2.55, 10.35, 3.42],
      pickup: [1.98, 5.15, 1.88],
      scooter: [0.72, 1.98, 1.32],
      tuktuk: [1.6, 3.45, 1.92],
    }[kind] || [1.87, 4.58, 1.53]
    Object.assign(add(x, z, turn % 2 ? d : w, turn % 2 ? w : d, h, 'vehicle'), {
      turn,
      model: kind,
      damaged,
      color: paint[(blocks.length * 3) % paint.length],
    })
  }
  const hedge = (x, z, w, d, h = 0.77) => add(x, z, w, d, h, 'garden')
  const wall = (x, z, w, d, h = 4.4) => add(x, z, w, d, h, 'partition')
  const floor = () => 0
  const plan = { id, night, blocks, height: floor, hunters: [], spots: [], links: [] }
  if (id === 'motorway') {
    Object.assign(plan, {
      title: 'The last exit',
      district: 'Airport motorway',
      bounds: [-layout.motorway.marks.deck[2] / 2 + 0.4, -36, layout.motorway.marks.deck[2] / 2 - 0.4, 40],
      height: (x, z) => rampHeight(z),
      start: P(0.3, 33),
      end: P(5, -33),
      crate: P(-4.4, 21),
      taxi: P(-4.4, 22.18),
      hunters: [
        [2.1, 15, -2, 0.08],
        [-4, -6, 2.5, 3],
        [5, -13, -1, 3],
        [1, -29, 3, 1],
      ],
      spots: [
        ['Mali', P(-4.4, 22.18)],
        ['Cloud 11', P(5, -33)],
      ],
      links: [P(0, 11), P(5, -18)],
    })
    car(3.6, 35, 'pickup', 2)
    car(-3.3, 35, 'sedan', 0)
    car(7.8, 29, 'bus', 2)
    car(-7.3, 28, 'pickup', 2, true)
    car(2.1, 25, 'sedan', 2)
    car(-4.4, 17.65, 'taxi', 2)
    car(5, 17, 'pickup', 0)
    add(-4.4, 21, 1.34, 1.07, 1.03, 'crate')
    car(-8, 14.5, 'sedan', 0, true)
    car(-0.7, 5, 'sedan', 2, true)
    car(7.1, 3, 'taxi', 2)
    car(-6, 1, 'pickup', 2)
    car(-1.4, -9, 'pickup', 2)
    car(-7.7, -10, 'sedan', 2, true)
    car(7.1, -7, 'sedan', 2)
    car(2.2, -18, 'taxi', 1)
    car(-4, -19, 'scooter', 1)
    car(-7, -31, 'pickup', 1)
    car(-2, -28, 'taxi', 0, true)
    add(-5.4, -34.6, 9.2, 0.69, 1.13, 'barrier')
    plan.traffic = {
      ...block(-20, -23.6, 4.64, 1.86, 1.52, 'traffic'),
      sign: 1,
      v: 9.3,
      cruise: 9.3,
      stopped: 0,
      impact: 0,
      delay: 0,
    }
  } else if (id === 'cloud') {
    const [lx, lz, lw, ld] = layout.cloud.marks.lift
    const lift = P(lx, lz + ld / 2 + 0.87),
      radio = P(-7.5, -82.65),
      shop = P(9.35, 11.35),
      bench = P(-6.3, 10.6)
    Object.assign(plan, {
      title: 'Wait here',
      district: '01   /   Cloud 11',
      bounds: [-20.05, -86, 20.05, 32],
      start: P(3.8, 28),
      bench,
      shop,
      lift,
      upstairs: P(5.6, -65.9),
      radio,
      guidebook: radio,
      end: bench,
      height: (x, z) => (z < -59 ? 23 : 1.25),
      spots: [
        ['Market', shop],
        ['GrandStand', bench],
        ['Lift', lift],
        ['Jam room', radio],
      ],
    })
    hedge(-11.88, 20.7, 9.82, 2.36, 0.64)
    hedge(12.38, 20.7, 11.38, 2.36, 0.64)
    hedge(-2.65, 22.33, 8.54, 1.65, 0.59)
    add(-9.8, 16.35, 10.4, 0.45, 1.03, 'frontage')
    add(9.8, 16.35, 10.4, 0.45, 1.03, 'frontage')
    add(-6.4, 9.38, 4.35, 0.9, 1, 'bench')
    add(-8.17, 11.36, 1.09, 1.09, 0.8, 'table')
    add(-9.04, 12.65, 1.94, 0.45, 0.72, 'stools')
    add(-12, 11.12, 3.63, 4.8, 2.55, 'kitchen')
    add(-6.81, 8.01, 6.4, 2.07, 1.5, 'stand')
    add(10.8, 10.9, 1.25, 5.5, 1.13, 'counter')
    for (const z of [9.68, 12.9]) add(6.56, z, 2.9, 0.75, 1.34, 'goods')
    add(10.75, 7.6, 8.5, 0.55, 3.15, 'bar')
    hedge(-5.5, 1.7, 4.1, 4)
    hedge(3.17, 1.78, 5.4, 5.92)
    hedge(10.7, 0, 3.72, 5.1)
    hedge(-1.65, -5.72, 7.25, 2.37)
    hedge(9, -8.7, 4.84, 1.85)
    for (const side of [-1, 1]) {
      for (const z of [5, -6.8]) add(13.5 * side, z, 0.95, 0.95, 9, 'pillar')
      add(4.22 * side, 16, 0.76, 0.76, 9, 'pillar')
    }
    hedge(-6.74, -14.52, 4.78, 8.65, 0.81)
    hedge(4.51, -21.34, 8.31, 2.71, 0.91)
    hedge(-3.29, -31.17, 7.84, 2.21, 0.68)
    hedge(8.45, -39.14, 5.65, 4.8, 0.96)
    for (const [x, z] of [
      [7.22, -24.1],
      [-11.8, -23.9],
      [-5.6, -39.8],
    ])
      add(x, z, 0.36, 0.36, 4.8, 'trunk')
    for (const [x, z] of [
      [3.46, -13.18],
      [7.78, -35.44],
    ])
      add(x, z, 0.14, 0.14, 2.87, 'post')
    add(lx, lz, lw, ld, 4.42, 'lift')
    add(0, -59, 42, 7.9, 1, 'void')
    add(5.6, -63.56, 4.96, 2.96, 4.32, 'lift')
    // Solid outer frame of the elevator lobby, including the return trip.
    for (const side of [-1, 1]) wall(15.23 * side, -64.9, 9.74, 5.08, 4.2)
    wall(0, -61.87, 21, 0.3, 4.2)
    add(0, -86.18, 21, 0.38, 4.32, 'edge')
    wall(-6, -69, 18, 0.28, 4.2)
    wall(11.8, -69, 6.4, 0.28, 4.2)
    for (const side of [-1, 1]) add(15.23 * side, -76.84, 9.74, 18.82, 4.52, 'glazing')
    for (const x of [-6.1, 0.1, 6.3]) for (const z of [-73, -77.9]) add(x, z, 3.75, 1.63, 1.29, 'workbench')
    add(-7.49, -84, 4.35, 1.17, 0.89, 'desk')
    add(4.66, -84, 8.11, 1.85, 0.4, 'stage')
  } else if (id === 'siam') {
    Object.assign(plan, {
      title: 'Red light',
      district: '02   /   Siam Paragon',
      bounds: [-23.35, -36.65, 17.6, 35],
      start: P(0.45, 30.5),
      end: P(2.4, -34.15),
      links: [P(-19.67, 24), P(-20.4, -21.2), P(-6.4, -25.7)],
      hunters: [
        [-7, 15, 1, 0.8],
        [0.2, 17, 2, -1],
        [5.9, 12, -2, -3],
        [-3.4, 6, -2, 2],
        [2.2, 4, 1.9, 3],
        [10, 3, 1, -4],
        [-5, -3, 3, 1],
        [0.2, -6, -1, -3],
        [6.6, -7, -1, -3],
        [-6, -13, 2, 2],
        [3.4, -16, -2, -3],
        [9.3, -15, 4, -1],
        [-0.4, -24, 3, -1],
        [-19.4, -7, -1, -2],
        [15, 18, -1.5, 3],
      ],
      spots: [
        ['Service lane', P(-20, 15)],
        ['Shortcut', P(1, 9)],
        ['Exit', P(2.4, -34.15)],
      ],
    })
    // Two sheltered paths wrap a noisy, faster central plaza.
    car(-5, 28, 'pickup', 2)
    car(7, 29, 'sedan', 1, true)
    car(-9.85, 15, 'bus', 2)
    car(-10, 4, 'pickup', 2, true)
    car(-10, -2.15, 'taxi')
    car(-10, -15.7, 'bus', 0, true)
    car(-10, -24, 'taxi', 0)
    car(-15.4, 13, 'scooter', 2)
    car(-15.91, -22, 'pickup', 2)
    car(12.1, 16, 'taxi', 2)
    car(12.25, 8, 'sedan', 0)
    car(13, -6, 'bus', 0, true)
    car(11, -22.5, 'pickup', 2)
    car(-3.45, 19, 'taxi', 1)
    car(4.6, 21, 'pickup', 2)
    car(-3.55, 11, 'sedan', 2, true)
    car(6.74, 5.88, 'taxi', 0)
    car(-5.8, -8.12, 'pickup', 1)
    car(3.4, -9.55, 'sedan', 0)
    car(-1.74, -19, 'taxi', 1, true)
    hedge(-1.42, 0.07, 5.12, 2.25, 0.95)
    hedge(6.02, -23.2, 5.1, 2.55)
    hedge(-5.35, -28, 7, 2.6)
    hedge(16.45, 3.5, 2.6, 5.1)
    for (const z of [-29, -11, 6, 24]) add(-23.02, z, 0.9, 0.9, 8, 'pillar')
    for (const x of [-12, 12]) add(x, -32, 7.9, 0.8, 1.2, 'barrier')
  } else if (id === 'yaowarat') {
    Object.assign(plan, {
      title: 'One more take',
      district: '03   /   Yaowarat',
      bounds: [-10, -22, 10, 22],
      start: P(-0.65, 17),
      end: P(2.4, -12),
      dao: P(3.41, -12.46),
      spots: [['Dao', P(2.4, -12)]],
    })
    car(5.39, -12.38, 'tuktuk', 0)
    car(-5.87, 0.33, 'pickup', 2, true)
    car(6.29, 12.5, 'scooter', 1)
    car(-5.61, -7.62, 'taxi', 0)
    car(6.27, -4.12, 'scooter', 2)
    car(5.96, 18.3, 'taxi', 2)
    for (const side of [-1, 1])
      for (let z of [-15.5, -3.3, 1.44, 14.6]) {
        if (side === 1 && z === -15.5) continue
        add(8.66 * side, z, 2.25, 3.87, 2.36, 'food')
      }
    add(0, -16.5, 11.6, 1.1, 6.9, 'edge')
    add(0, -13.22, 9.28, 1.51, 1.2, 'edge')
    add(-9.34, 6.18, 2.1, 5.91, 2.5, 'edge')
    add(9.34, 6.18, 2.1, 5.91, 2.5, 'edge')
    add(2.8, 2, 1.76, 1.19, 1.34, 'boxes')
    add(-2.67, -0.47, 1.69, 1.73, 1.09, 'boxes')
  } else if (id === 'field') {
    const posts = [P(0, -10.8), P(9.92, -3.4), P(6.1, 7.34), P(-6.1, 7.34), P(-9.92, -3.4)]
    Object.assign(plan, {
      title: 'The answering call',
      district: '04   /   Sanam Luang',
      bounds: [-16, -17.5, 16, 19],
      start: P(0, 12.1),
      end: P(-1.18, 14.9),
      posts,
      spots: posts.map((p) => ['Bell', p]),
    })
    posts.forEach((p) => add(p.x, p.z, 0.86, 0.86, 2.62, 'bell'))
    for (const side of [-1, 1]) add(12.6 * side, -16, 6.3, 0.76, 1.04, 'barrier')
  } else throw Error('Unknown route ' + id)
  for (const args of layout[id].solids) add(...args, 'master')
  const [a, b, c, d] = plan.bounds
  for (const x of [a - 0.5, c + 0.5]) add(x, (b + d) / 2, 1, d - b + 2, 2.2, 'edge')
  for (const z of [b - 0.5, d + 0.5]) add((a + c) / 2, z, c - a + 2, 1, 2.2, 'edge')
  return plan
}
