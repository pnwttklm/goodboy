import { test } from 'node:test'
import assert from 'node:assert/strict'
import { at, deck, makeCase, missions, Watch, lookName, pitchSeeds, updatePose } from '../src/patrol/cases.js'

const pitch = pitchSeeds.map((seed, i) => makeCase(i, seed))
function open(kind = 0, relaxed = false) {
  const cues = []
  const w = new Watch(pitch[kind], (name) => cues.push(name), relaxed)
  w.next()
  if (w.thief) w.tick(5)
  return { w, cues }
}

test('The stage challenges have repeatable visible answers and no input during the briefing', () => {
  const [terminal, square, theft] = pitch
  assert.deepEqual(terminal.short.length, 4)
  assert.equal(terminal.bag.word, 'red')
  assert.equal(terminal.crowd[terminal.answer].shirt, 0x1b8194)
  assert.equal(square.dir, -1)
  assert.equal(square.crowd[square.answer].hat, 1)
  assert.equal(square.crowd[square.helper].shirt, 0xf0a331)
  assert.equal(theft.item, 'camera')
  assert.equal(theft.answer + 1, 4)
  assert.equal(lookName(theft.crowd[3]), 'beanie · no glasses · zip jacket · black shoes')
  for (const c of pitch) {
    const w = new Watch(c)
    w.lock(c.answer)
    w.bark()
    w.toggle()
    w.rewind()
    assert.equal(w.phase, 'brief')
    assert.equal(w.selected, -1)
    assert.ok(!w.usedScent && !w.usedReview)
    const file = makeCase(c.kind, c.seed)
    assert.deepEqual(file.short, c.short)
    assert.equal(file.answer, c.answer)
    if (!w.thief) assert.deepEqual(file.crowd[c.answer].tape, c.crowd[c.answer].tape)
  }
})
test('Only one passenger drops a case and both plaza actors are distinguishable at the intervention', () => {
  for (let j = 0; j < 18; j++) {
    const level = j % 3,
      variant = (j + 1) % 3
    for (const kind of [0, 1]) {
      const c = makeCase(kind, j * 193, level, variant)
      assert.equal(c.limit, 30 - 4 * level)
      assert.equal(new Set(c.short).size, c.short.length)
      assert.ok(c.short.includes(c.answer))
      assert.ok(c.short.length >= 4)
      assert.ok(c.ready < c.limit / 2)
      const a = c.crowd[c.answer]
      assert.ok(c.crowd.length > 60)
      if (kind === 0) {
        assert.equal(c.crowd.filter((p) => p.drop).length, 1)
        for (const id of c.short) assert.equal(c.crowd[id].bagColor, c.bag.color)
        const dist = (t) => {
          const p = at(a, t)
          return Math.hypot(p.x - c.spot.x, p.z - c.spot.z)
        }
        assert.ok(Math.abs(dist(c.event) - 0.49) < 0.01)
        assert.ok(dist(c.event + 2.55) > 2.65)
        assert.ok(dist(c.limit) > 2)
      } else {
        assert.ok(c.short.includes(c.helper))
        assert.notEqual(c.helper, c.answer)
        for (let t = c.event; t < c.stop; t += 0.19) {
          let lead = at(a, t),
            child = at(c.child, t)
          assert.ok(Math.abs(lead.x - child.x - 0.69 * c.dir) < 0.03)
          assert.ok(Math.abs(child.z - lead.z - 0.55) < 0.03)
        }
        const h = at(c.crowd[c.helper], c.stop)
        const q = at(a, c.stop)
        assert.ok((h.x - q.x) * c.dir > 0.8)
        const kid = at(c.child, c.stop + 1),
          suspect = at(a, c.stop + 1)
        assert.ok(Math.hypot(kid.x - suspect.x, kid.z - suspect.z) > 1.36)
      }
      for (const p of c.crowd)
        for (const t of [-1, 0, c.event, c.ready, c.limit, c.limit + 5]) {
          const posed = updatePose(p, t)
          assert.ok([posed.x, posed.z, posed.a, posed.speed].every(Number.isFinite))
          assert.ok(Math.abs(posed.x) < 13 && Math.abs(posed.z) < 9)
        }
      const watched = kind === 0 ? [a] : [a, c.crowd[c.helper], c.child]
      for (let i = 0; i < c.limit * 10; i += 2) {
        for (const q of watched) {
          const pt = at(q, i / 10)
          for (const p of c.crowd) {
            if (p === q) continue
            const dx = p.tape[2 * i] - pt.x,
              dz = p.tape[2 * i + 1] - pt.z
            assert.ok(dx * dx + dz * dz > 0.48 ** 2, 'The crowd should give the key people room')
          }
        }
      }
    }
  }
})
test('One real match for every lineup and all four memory clues vary', () => {
  const found = new Set(),
    slots = new Set()
  for (let i = 0; i < 250; i++) {
    const file = makeCase(2, i, i % 3, (i + 1) % 3)
    const clues = file.crowd.map(lookName)
    slots.add(file.answer)
    assert.equal(clues.length, i % 3 === 0 ? 5 : 6)
    assert.equal(new Set(clues).size, clues.length)
    const key = clues[file.answer]
    found.add(key)
    assert.ok(file.short.includes(file.answer) && file.short.length >= 3)
    for (const [idx, descr] of clues.entries()) {
      const diffs = descr.split(' · ').filter((s, j) => s !== key.split(' · ')[j]).length
      assert.ok(idx === file.answer ? diffs === 0 : diffs === 1 || diffs === 2)
    }
  }
  assert.equal(found.size, 16)
  assert.equal(slots.size, 6)
})
test('Each block of three in an endless shift covers all cases without back-to-back repeats', () => {
  let last = -1
  const orders = new Set()
  for (let i = 0; i < 200; i++) {
    const block = deck(i, last)
    assert.notEqual(block[0], last)
    assert.deepEqual([...block].sort(), [0, 1, 2])
    last = block[2]
    orders.add(block.join())
  }
  assert.equal(orders.size, 6)
  assert.equal(missions.length, 3)
})
test('A single bark settles a case and awards speed plus clean search bonuses only once', () => {
  for (let assist = 0; assist <= 1; assist++) {
    const { w, cues } = open()
    w.lock(w.file.answer)
    w.bark()
    w.rewind()
    assert.ok(w.active && !w.usedReview)
    w.tick(8)
    if (assist) w.toggle()
    w.bark()
    w.bark()
    assert.ok(!w.active && w.changed && w.success)
    assert.equal(w.points, 100 + 22 * 4 + 25 + (assist ? 0 : 40))
    assert.equal(cues.filter((x) => x === 'bark').length, 1)
    w.tick(1.7)
    w.tick(1.2)
    assert.equal(w.phase, 'proof')
    w.tick(5)
    assert.equal(w.phase, 'end')
    assert.ok(cues.includes('clear') && cues.includes('whistle'))
  }
})
test('Siam needs two different people, in order. Both tags can be corrected before barking', () => {
  for (const mode of ['correct', 'reverse', 'wrong helper']) {
    const { w, cues } = open(1)
    const { answer, helper, ready, crowd } = w.file
    w.tick(ready)
    w.lock(answer)
    w.bark()
    assert.ok(w.two)
    w.lock(helper)
    w.clear()
    assert.equal(w.first, answer)
    w.lock(answer)
    assert.equal(w.first, -1)
    assert.equal(w.selected, -1)
    w.lock(mode === 'reverse' ? helper : answer)
    w.bark()
    const wrong = crowd.find((p) => p.id !== answer && p.id !== helper).id
    w.lock(mode === 'reverse' ? answer : mode === 'correct' ? helper : wrong)
    w.bark()
    assert.equal(w.success, mode === 'correct')
    assert.equal(cues.filter((x) => x === 'bark').length, 1)
    assert.equal(w.phase, 'sent')
  }
})
test('Five-second eyewitness sequence, one rewind, no time or future footage exploit', () => {
  for (let kind = 0; kind < 3; kind++) {
    const cues = [],
      w = new Watch(pitch[kind], (n) => cues.push(n))
    w.next()
    if (kind === 2) {
      w.tick(4.96)
      w.lock(3)
      w.bark()
      w.rewind()
      assert.equal(w.phase, 'witness')
      assert.equal(w.selected, -1)
      w.tick(0.04)
      assert.equal(w.remaining, 30)
    } else {
      w.tick(w.file.ready)
    }
    assert.ok(w.active)
    w.rewind()
    assert.ok(w.usedReview)
    const before = w.remaining,
      t = w.t
    for (let i = 0; i < 99; i++) {
      assert.ok(w.footage <= (w.thief ? 5 : t) + 0.0001)
      w.lock(w.file.answer)
      w.bark()
      assert.equal(w.selected, -1)
      w.tick(w.reviewLength / 100)
    }
    w.tick(w.reviewLength / 100)
    assert.ok(w.active)
    assert.ok(Math.abs(w.remaining - before + w.reviewLength) < 0.001)
    assert.equal(t, w.t)
    w.rewind()
    assert.equal(w.review, 0)
    assert.equal(cues.filter((v) => v === 'rewind').length, 1)
  }
})
test('Wrong barks, expiry and mid-review expiry give no points. Relaxed practice can still be completed', () => {
  const { w } = open(2)
  w.lock(1)
  w.bark()
  assert.equal(w.success, false)
  assert.equal(w.points, 0)
  assert.equal(w.phase, 'sent')
  for (const k of [0, 1, 2]) {
    const { w, cues } = open(k)
    w.tick(w.file.limit - 0.15)
    w.lock(w.file.answer)
    w.rewind()
    w.tick(0.19)
    assert.ok(w.expired && !w.success)
    assert.equal(w.points, 0)
    assert.equal(w.review, 0)
    assert.ok(cues.includes('lostSignal') && !cues.includes('bark'))
  }
  const practice = open(0, true).w
  practice.tick(500)
  assert.ok(practice.active)
  assert.equal(practice.remaining, practice.file.limit)
  practice.lock(practice.file.answer)
  practice.bark()
  assert.equal(practice.success, true)
})
test('Even three consecutive timeouts fit a three-minute live slot including every evidence replay', () => {
  for (const fps of [12, 24, 30, 60, 120]) {
    let duration = 0
    for (const c of pitch) {
      const w = new Watch(c)
      for (let i = 0; w.phase !== 'end' && i < fps * 60; i++) {
        w.tick(1 / fps)
        duration += 1 / fps
      }
      assert.ok(w.expired)
      assert.equal(w.phase, 'end')
    }
    assert.ok(
      duration >= 130.37 - 1e-6 && duration < 131.6,
      `Timed out at ${duration.toFixed(2)}s on ${fps} fps`
    )
  }
})
