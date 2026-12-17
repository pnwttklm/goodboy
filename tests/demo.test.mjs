import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Presenter } from '../src/director.js'
import { edits, showEdits, editFilm } from '../src/demo.js'

test('Every demo shot keeps the original clock and never leaks dialogue across a cut', () => {
  for (const presenting of [false, true])
    for (const [key, ranges] of Object.entries(presenting ? showEdits : edits)) {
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
      const stage = editFilm(
        key,
        last,
        events,
        (time, step) => {
          t = time
          dt = step
        },
        presenting
      )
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

test('Pitch timer includes loading. Repeated travel can absorb a stall without rushing the dialogue or a single chapter.', () => {
  const run = new Presenter()
  const start = run.last
  assert.ok(Math.abs(run.elapsed(0, false, start + 6400) - 6.4) < 1e-8)
  assert.ok(Math.abs(run.elapsed(0.1, false, start + 8300) - 1.9) < 1e-8)
  assert.equal(run.elapsed(0.041, true, start + 9600), 0.041)
  for (const mode of ['movie', 'dark']) assert.equal(run.pace(0.03, mode, 'cloud', 18), 0.03)
  const steady = new Presenter().pace(0.03, 'play', 'cloud', 0.03)
  const late = run.pace(0.03, 'play', 'cloud', 20)
  assert(steady > 0.03 && late > steady)
  assert(run.pace(0.03, 'play', 'field', 21) < late, 'The fight needs readable windups')
  assert.equal(run.pace(0.084, 'play', 'cloud', 210), 0.105, 'Respect the gameplay tick cap')
  assert.equal(new Presenter('cloud').pace(0.03, 'play', 'cloud', 33), 0.03)
  for (const id of ['airport', 'ward']) assert.equal(run.pace(0.03, 'play', id, 210), 0.03)
})

test('Handing back after a long live segment starts a fresh path without skipping time or losing clues', () => {
  const run = new Presenter()
  const level = { s: { story: { beacons: 2 } } }
  run.reset(level)
  run.route = [{ x: 1, z: 2 }]
  run.lastSeen = 'Key holder'
  run.darkTime = 1.8
  run.note('Move')
  level.s.story.beacons--
  run.rejoin(65)
  assert.equal(run.level, level)
  assert.equal(run.route, null)
  assert.equal(run.lastSeen, 'Key holder')
  assert.equal(run.flares, 1)
  assert.equal(run.darkTime, 0)
  assert.equal(run.cue, '')
  assert.equal(run.pace(0.03, 'play', 'cloud', 65.03), new Presenter().pace(0.03, 'play', 'cloud', 0.03))
  run.reset({ s: {} })
  assert.equal(run.lastSeen, null)
  assert.equal(run.flares, 0)
})
