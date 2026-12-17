import test from 'node:test'
import assert from 'node:assert/strict'
import { Search, nameOf, gap, reach } from '../src/search/rules.js'

test('Terminal Watch always has exactly one silver double-click, even as the crowd moves', () => {
  for (let seed = 0; seed < 240; seed++) {
    const s = new Search('airport', seed)
    for (let j = 0; j < 12; j++) s.tick(0.07)
    assert.equal(s.crowd.filter((p) => p.silver).length, 3)
    assert.equal(s.crowd.filter((p) => p.double).length, 3)
    assert.deepEqual(
      s.crowd.filter((p) => p.silver && p.double),
      [s.crowd[s.answer]]
    )
    assert.equal(s.timer, 60)
    s.action('sense')
    s.action('listen')
    s.lock(s.answer)
    s.action('bark')
    for (let n = 0; n < 145 && s.phase === 'chase'; n++) s.tick(1 / 60)
    assert.equal(s.phase, 'won')
    assert.equal(s.timer, 60)
  }
})

test('Three mistaken chases end the search and a retry keeps the lineup', () => {
  const s = new Search('airport', 116)
  for (let p of s.crowd.filter((p) => p.id !== s.answer).slice(0, 3)) {
    s.lock(p.id)
    s.action('bark')
    for (let n = 0; n < 30 && s.phase === 'chase'; n++) s.tick(0.1)
    s.tick(1)
    assert(!s.allowed(p.id))
  }
  assert.equal(s.barks, 0)
  assert.equal(s.phase, 'lost')
  assert.equal(s.answer, new Search('airport', s.seed).answer)
})
test('The last radio holder has a unique visible match among near misses', () => {
  for (let seed = 0; seed < 320; seed++) {
    const s = new Search('memory', seed)
    assert.equal(new Set(s.crowd.map(nameOf)).size, 12)
    assert.equal(s.shortlist.length, 4)
    assert(!s.shortlist.includes(s.ton))
    assert(s.shortlist.includes(s.answer))
    assert.deepEqual(s.crowd, new Search('memory', seed).crowd)
    s.tick(6.91)
    s.action('sense')
    s.tick(1.2)
    const time = s.timer
    s.action('paw')
    assert.equal(s.phase, 'watch')
    s.tick(7)
    assert.equal(s.timer, time)
    s.action('paw')
    assert.equal(s.phase, 'search')
    s.tick(0.5)
    assert.equal(s.timer, time - 0.5)
    for (let i = 0; i < 5 && s.selected !== s.answer; i++) s.navigate(1, 0)
    assert.equal(s.selected, s.answer)
    s.action('bark')
    for (let n = 0; n < 145 && s.phase === 'chase'; n++) s.tick(1 / 60)
    assert.equal(s.phase, 'won')
  }
})
test('One Bark blocks distant alerts, distinguishes a trace, and allows just one close bark', () => {
  for (let seed = 0; seed < 96; seed++) {
    const s = new Search('pier', seed)
    s.action('sense')
    s.lock(s.answer)
    if (!s.near) {
      s.action('bark')
      assert.equal(s.barks, 1)
      assert.equal(s.phase, 'search')
    }
    for (const i of s.shortlist.slice().reverse()) {
      s.lock(i)
      for (let n = 0; n < 380 && !s.near; n++) s.tick(1 / 60)
      assert(gap(s.player, s.chosen) < reach)
      assert.equal(s.scan, i === s.answer ? 'Fever scent' : 'Old trace')
    }
    s.action('bark')
    assert.equal(s.phase, 'won')
    let f = new Search('pier', seed)
    f.lock(f.shortlist[1])
    for (let n = 0; n < 185 && !f.near; n++) f.tick(1 / 60)
    f.action('bark')
    assert.equal(f.phase, 'lost')
  }
})
test('Search timers wait for the player and respect relaxed play', () => {
  const s = new Search('airport', 1, () => {}, true)
  s.tick(6)
  s.action('listen')
  s.tick(85)
  assert.equal(s.timer, 60)
  s.relaxed = false
  s.tick(62)
  assert.equal(s.phase, 'lost')
})

import { Evacuation } from '../src/search/rescue.js'
test('The stampede can be steered through quietly or cleared by barking', () => {
  for (let loud of [true, false])
    for (let seed = 0; seed < 2; seed++) {
      const run = new Evacuation(seed, () => {})
      run.action('paw')
      for (let i = 0; i < 750 && !run.done; i++) {
        const side = run.next?.side || 0
        if (loud && run.wait) run.action('bark')
        run.tick(1 / 60, loud ? 0 : side * 2.8 - run.x, 0, false)
      }
      assert(run.done && run.air > 0)
      assert.equal(run.count, loud ? 2 : 0)
    }
})
test('Mochi faces his path and stops stepping at the rails', () => {
  for (const side of [-1, 1]) {
    const run = new Evacuation(7, () => {})
    const steer = (x, count) => {
      for (let i = 0; i < count; i++) run.tick(1 / 60, x, 0, false)
    }
    steer(side, 15)
    assert(run.heading * side > 1 && run.speed > run.running)
    steer(0, 30)
    assert(Math.abs(run.heading) < 0.01 && run.speed === run.running)
    steer(-1, 150)
    assert(run.wait && run.speed === 0)
    steer(1, 12)
    assert(run.wait && run.heading > 1 && run.speed > 4)
  }
})

test('Air drains only after you start and relaxed play removes the timer', () => {
  const run = new Evacuation(72, () => {})
  run.tick(25, 0, 0, false)
  assert.equal(run.air, 22)
  run.action('paw')
  for (let i = 0; i < 1600; i++) run.tick(1 / 60, 0, 0, true)
  assert.equal(run.air, 22)
  assert(run.wait)
  for (let i = 0; i < 1600; i++) run.tick(1 / 60, 0, 0, false)
  assert.equal(run.air, 0)
})
