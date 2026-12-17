import test from 'node:test'
import assert from 'node:assert/strict'
import {
  tick,
  make,
  trust,
  dist,
  pickup,
  gate,
  blocked,
  use,
  route,
  pawAction,
  canGrip,
  holdUp,
  stranger,
} from '../src/sim.js'
const move = (s, dx, dz, n) => {
  for (let i = 0; i < n; i++) tick(s, 1 / 60, dx, dz)
}
test('Bite and pull frees Mali once, keeps her on reload and gives a reply to a bark', () => {
  let s = make()
  move(s, 0.26, -1, 77)
  assert(canGrip(s))
  assert.equal(pawAction(s), 'Bite')
  use(s, 'paw')
  assert.equal(pawAction(s), 'Pull')
  use(s, 'paw')
  move(s, 0, 0, 152)
  assert(s.rescued && s.lastCheck.rescued && !s.gripping)
  s = make(() => {}, s.lastCheck)
  assert(s.rescued && !canGrip(s))
  use(s, 'bark')
  move(s, 0, 0, 48)
  assert(s.pupBark > 0)
})
test('A wag heals one hit and charges one sprint, wait stops the pair, scent + dash leaves an echo', () => {
  let s = make()
  s.hp = 2
  use(s, 'paw')
  move(s, 0, 0, 61)
  assert(s.linked && s.hp === 3)
  use(s, 'dash')
  move(s, 0, -1, 10)
  assert(s.run > 0 && !s.linked)
  use(s, 'wait')
  assert(s.wait && s.halo > 0 && s.run === 0)
  use(s, 'wait')
  move(s, 0, 0, 181)
  use(s, 'sense')
  use(s, 'dash')
  assert(s.echo > 0 && s.decoy !== null)
})
test('Traffic checkpoint waits until both have made the crossing', () => {
  const s = make()
  for (let i = 0; i < 640 && !s.traffic; i++) {
    if (s.trafficNear > 0.15) use(s, 'bark')
    tick(s, 1 / 60, 0, -1)
  }
  assert(s.traffic && s.krit.z < 22 && s.player.z < 22)
  assert(s.lastCheck.traffic && s.lastCheck.cell === -1)
})
function walk(s, goal) {
  let path = []
  for (let i = 0; i < 3000; i++) {
    if (s.finish || s.fallen || (goal !== gate && s.cell >= 0)) break
    if (s.scared) use(s, 'paw')
    if (
      s.danger > 0.53 ||
      (dist(s.player, holdUp) < 8.7 && !s.robbery) ||
      (dist(s.player, stranger) < 8.7 && !s.aid)
    )
      use(s, 'bark')
    const p = s.player
    if (i % 35 === 0) path = route(p, goal)
    while (path.length > 1 && dist(path[0], p) < 0.3) path.shift()
    let q = path[0],
      d = Math.max(0.001, dist(p, q))
    tick(s, 1 / 60, (q.x - p.x) / d, (q.z - p.z) / d)
    assert(!blocked(p.x, p.z, 0.325))
    assert(Number.isFinite(s.krit.x + s.krit.z) && dist(p, s.krit) < 7)
  }
}
for (let [i, dest] of pickup.entries()) {
  test('Navigable route via ' + dest.name + ' including a reload, a rescue and the thunder cue', () => {
    let s = make(() => {}, { x: 0, z: 20, cell: -1, traffic: true, clock: 7 })
    walk(s, dest)
    assert.equal(s.cell, i)
    assert(i ? s.robbery : s.aid)
    const saved = structuredClone(s.lastCheck)
    for (let start of [s, make(() => {}, saved)]) {
      walk(start, gate)
      assert(start.calm && !start.scared && start.finish && !start.fallen)
    }
  })
}
test('Krit responds to learning the signals with a closer follow, and a setback can be mended', () => {
  const a = make(),
    b = make()
  b.traffic = true
  b.tugs = 1
  assert.ok(trust(b) > trust(a))
  move(a, 0, -1, 36)
  move(b, 0, -1, 36)
  assert.ok(dist(a.krit, a.player) > dist(b.krit, b.player) + 0.1)
  const before = trust(b)
  b.hits++
  assert.ok(trust(b) < before)
  b.wagCount += 2
  assert.ok(trust(b) > before)
})
