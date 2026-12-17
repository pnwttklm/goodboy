import test from 'node:test'
import assert from 'node:assert/strict'
import { action, flow, launch, grabRange, canAnswer, gameAction } from '../src/flood.js'

const tick = (s, n = 1) => {
  for (let i = 0; i < n; i++) flow(s, 1 / 60, 0, 0)
}
function complete(s) {
  for (let i = 0; i < 6000 && !s.finish && !s.fallen; i++) {
    if (grabRange(s) || (!s.pilot && (s.phase === 'find' || s.phase === 'tow'))) action(s, 'paw')
    if (canAnswer(s) || s.closeCall > 0.18) action(s, 'bark')
    tick(s)
  }
  assert(!s.fallen && s.finish)
  assert.equal(s.saved, 3)
}
test('All three rescues are reachable on the river with assisted swimming and timed barks', () => {
  const checkpoints = []
  const s = launch(
    (event) => {
      if (event === 'checkpoint') checkpoints.push({ ...s.lastCheck })
    },
    { hasMali: true }
  )
  complete(s)
  assert(s.assists >= 3)
  assert.deepEqual(
    checkpoints.map((x) => x.saved),
    [1, 2]
  )
  for (const saved of checkpoints) {
    let fresh = launch(() => {}, saved)
    assert.equal(fresh.saved, saved.saved)
    assert(fresh.hasMali)
    assert.equal(fresh.hp, 3)
    complete(fresh)
  }
})
test('The last rescue requires an answer and missing one cue is recoverable', () => {
  const s = launch(() => {}, { saved: 2 })
  action(s, 'paw')
  assert(s.pilot)
  flow(s, 0.016, 1, 0)
  assert(!s.pilot)
  action(s, 'paw')
  for (let i = 0; i < 420 && !grabRange(s); i++) {
    if (s.closeCall > 0.18) action(s, 'bark')
    tick(s)
  }
  assert.equal(gameAction(s), 'Grab')
  action(s, 'paw')
  action(s, 'bark')
  assert.equal(s.phase, 'snag')
  assert(s.miss > 0)
  tick(s, 90)
  assert(canAnswer(s))
  tick(s, 100)
  assert(!canAnswer(s))
  s.relaxed = true
  tick(s, 102)
  assert(canAnswer(s) && s.cue > 2)
  action(s, 'bark')
  assert.equal(s.phase, 'tow')
  assert.equal(s.assists, 1)
  complete(s)
})
test('Mali can prevent one last hit, including across a checkpoint', () => {
  let s = launch(() => {}, { hasMali: true })
  function knock() {
    s.hp = 1
    s.inv = 0
    s.stun = 0
    Object.assign(s.hazards[0], { off: 0, x: s.player.x, z: s.player.z })
    tick(s)
  }
  knock()
  assert(s.maliHelped && !s.fallen && s.hp === 1)
  s = launch(() => {}, s.lastCheck)
  knock()
  assert(s.fallen)
})
