import test from 'node:test'
import assert from 'node:assert/strict'
import {
  gateState,
  gateAction,
  gateTick,
  lamps,
  wicket,
  inLight,
  wardTrail,
  bays,
  walls,
  wardStart,
  bed,
} from '../src/last-mile.js'
import { distance, clearLine, free } from '../src/lanes.js'
function run(s, pt, t, relaxed = false) {
  for (let i = 0; i < t * 60 && s.hp > 0 && s.phase !== 'safe'; i++) {
    const p = s.player,
      d = Math.max(0.035, distance(p, pt))
    gateTick(s, 1 / 60, (pt.x - p.x) / d, (pt.z - p.z) / d, relaxed)
  }
}
test('Either flank can draw the crowd away and a quiet return opens the ward', () => {
  for (let q of lamps)
    for (let relaxed of [true, false]) {
      const s = gateState()
      run(s, s.player, 7)
      assert.equal(s.hp, 3)
      gateAction(s, 'bark')
      run(s, q, 3, relaxed)
      assert.equal(s.phase, 'lure')
      assert(inLight(s.player))
      gateAction(s, 'bark')
      assert.equal(s.phase, 'cross')
      run(s, { x: q.x, z: -4.9 }, 1.58, relaxed)
      run(s, wicket, 8.21, relaxed)
      assert(s.goal >= 7)
      assert.equal(s.phase, 'safe')
      assert(s.hp > 0)
      assert(distance(s.noise, s.side) < 0.12)
    }
})
test('Remaining at the first bark is dangerous', () => {
  const s = gateState()
  gateAction(s, 'bark')
  run(s, s.player, 14)
  assert.equal(s.hp, 0)
})
test('Every ward bay including wrong turns has a navigable way back to Krit', () => {
  for (let bay of bays)
    for (let dx of [-1.4, 0, 1.4])
      for (let dz of [-1.4, 0, 1.4]) {
        const p = { x: bay.x + dx, z: bay.z + dz },
          path = wardTrail(p)
        assert(free(p, walls, 0.46))
        for (let i = 1; i < path.length; i++) assert(clearLine(path[i - 1], path[i], walls, 0.45))
        assert.equal(distance(path.at(-1), bed), 0)
      }
  assert(wardTrail(wardStart).length >= 5)
})
