import test from 'node:test'
import { strict as assert } from 'node:assert'
import { edits, editFilm } from '../src/demo.js'

test('Every demo shot keeps the original clock and never leaks dialogue across a cut', () => {
  for (const [key, ranges] of Object.entries(edits)) {
    let t = -1,
      dt = 0,
      last = 0
    const events = []
    for (const [start, end] of ranges) {
      assert(start >= last && end > start, key)
      if (start > last) events.push([(last + start) / 2, 'exclude', 'other'])
      events.push([start + 0.03, 'line', 'sound'])
      last = end
    }
    const stage = editFilm(key, last, events, (time, step) => {
      t = time
      dt = step
    })
    let now = 0
    for (const [i, [start, end]] of ranges.entries()) {
      const cue = stage.cues[i * 2]
      assert.equal(cue[1], 'line')
      assert.equal(cue[2], 'sound')
      assert.ok(Math.abs(cue[0] - now - 0.03) < 1e-5)
      if (i) assert.deepEqual(stage.cues[i * 2 - 1], [now, ''])
      stage.draw(now, 0.06)
      assert.ok(Math.abs(t - start) < 1e-5, key)
      assert.equal(dt, 0.06)
      now += end - start
      stage.draw(now - 0.01, 0.01)
      assert.ok(Math.abs(t - end + 0.01) < 1e-5, key)
    }
    assert.equal(stage.cues.length, ranges.length * 2 - 1, key)
    assert.equal(stage.length, now)
  }
})
test('Unedited moments retain the original film and invalid cut points fail visibly', () => {
  const cues = [[0, 'Krit', 'whistle']],
    raw = (t) => t
  const scene = editFilm('pray', 2.97, cues, raw)
  assert.equal(scene.length, 2.97)
  assert.equal(scene.cues, cues)
  assert.equal(scene.draw, raw)
  assert.throws(() => editFilm('morning', 1, cues, raw), /Invalid film edit/)
})
