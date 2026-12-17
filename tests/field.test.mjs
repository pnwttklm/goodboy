import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera } from 'three'
import { DogDrive, travelKey } from '../src/patrol/drive.js'
import { Watch, makeCase, pitchSeeds } from '../src/patrol/cases.js'
import { packVoice, unpackVoice } from '../src/patrol/codec.js'
import { Dispatcher, voiceBank } from '../src/patrol/radio.js'

const epsilon = 1e-6
const run = (frames, keys) => {
  const d = new DogDrive(0)
  d.click()
  d.keys = new Set(keys)
  for (let i = 0; i < frames; i++) d.advance(1 / frames)
  return d
}
test('WASD uses camera space. Diagonals, analog movement and sprint are bounded across frame rates', () => {
  for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyL', 'ShiftLeft', 'ShiftRight'])
    assert.ok(travelKey(key))
  for (const key of ['KeyC', 'KeyZ', 'KeyE', 'ArrowLeft', 'ControlLeft']) assert.ok(!travelKey(key))
  const walk = run(60, ['KeyW'])
  const diag = run(60, ['KeyW', 'KeyD'])
  assert.ok(Math.abs(diag.stride - walk.stride) < epsilon)
  assert.ok(Math.abs(5.54 - diag.z - diag.x) < epsilon)
  const sprint = run(60, ['KeyW', 'ShiftRight'])
  assert.ok(sprint.stride > 1.8 * walk.stride && sprint.stride < 5.68)
  assert.ok(Math.abs(run(12, ['KeyW', 'ShiftLeft']).z - sprint.z) < 0.015)
  const d = new DogDrive(1)
  d.turn((1000 * Math.PI) / 2 / 3.42, 0, 1000, 600)
  d.click()
  d.stickY = -0.54
  d.advance(1)
  assert.ok(Math.abs(d.z - 5.54) < epsilon && d.x > 1.2 && d.x < 1.62)
  d.release()
  assert.equal(d.speed, 0)
  assert.equal(d.stickY, 0)
})

test('The dog cannot sprint through an obstacle on a lost frame, cross the perimeter or move from CCTV', () => {
  for (const kind of [0, 1, 2]) {
    const d = new DogDrive(kind, true)
    const z = d.z
    d.keys.add('KeyW')
    d.advance(0.7)
    assert.equal(d.z, z)
    d.click()
    d.keys = new Set(['KeyW', 'ShiftLeft'])
    const q = { x: 0, z: 1 }
    d.advance(1.5, q, [q])
    assert.ok(d.z >= 1.64 - epsilon && d.z < 1.641)
    const frozen = d.z
    d.click()
    d.advance(1.5, q, [q])
    assert.equal(d.z, frozen)
    assert.equal(d.speed, 0)
    assert.equal(d.keys.size, 0)
    d.click(q)
    assert.ok(d.tracking)
    d.turn(0, 9999, 1280, 720)
    assert.ok(!d.tracking)
    const cam = new PerspectiveCamera(60, 16 / 9)
    d.camera({ cam }, 0)
    assert.ok(cam.position.y > 0.4 && cam.position.z > frozen)
    d.eyes = true
    d.camera({ cam }, 0)
    assert.ok(cam.position.z < frozen)
    assert.equal(cam.position.y, 0.815)
    d.keys.add('KeyA')
    d.advance(9)
    assert.ok(d.x >= -9.61 && d.x <= -4.52)
    d.restart()
    assert.ok(!d.eyes && !d.close && !d.roamed)
    assert.equal(d.z, z)
  }
})
test('Speech packets decode independently and preserve the signal', () => {
  const wave = Float32Array.from(
    { length: 4801 },
    (_, n) => 0.56 * Math.sin(n * 0.163) + 0.17 * Math.sin(n * 0.38)
  )
  const bytes = packVoice(wave)
  assert.equal(bytes.length, 2401)
  const out = unpackVoice(bytes, new Float32Array(wave.length))
  const rms = Math.sqrt(out.reduce((sum, v, i) => sum + (v - wave[i]) ** 2, 0) / out.length)
  assert.ok(rms < 0.023, 'speech error ' + rms)
  assert.deepEqual(unpackVoice(bytes, new Float32Array(wave.length)), out)
})
const getBank = (path) => voiceBank(readFileSync(new URL(path, import.meta.url)).toString('base64'))
const cast = getBank('../src/patrol/dispatch.bin')
const narrator = getBank('../scripts/narrator.bin')
const context = {
  createBuffer(ch, n, rate) {
    const data = new Float32Array(n)
    return { duration: n / rate, getChannelData: () => data }
  },
}
test('Every live call and the trailer narrator decode without a speech service or clipped PCM', () => {
  for (const key of [
    'red',
    'blue',
    'yellow',
    'camera',
    'phone',
    'satchel',
    'kid',
    'face',
    'door',
    'look',
    'lead',
    'second',
    'lineup',
    'ten',
    'five',
    'go',
    'chase',
    'wrong',
    'memory',
    'first',
    'star',
    'help',
    'pet',
    'run0',
    'run1',
    'run2',
    'safe0',
    'safe1',
    'safe2',
    'out0',
    'out1',
    'out2',
    'ending',
    'home',
  ]) {
    const take = cast(key, context) || narrator(key, context)
    assert.ok(take && take.words.length > 3, key)
    assert.equal(take.duration, take.buffer.duration)
    assert.ok(take.duration > 0.35 && take.duration < 4, key)
    const samples = take.buffer.getChannelData(0)
    let peak = 0
    for (const v of samples) peak = Math.max(peak, Math.abs(v))
    assert.ok(peak > 0.18 && peak < 1, key + ' ' + peak)
  }
})
test('Dispatch follows events only once, respects practice and does not resume countdown lines over a result', () => {
  for (const [kind, seed] of pitchSeeds.entries())
    for (const practice of [true, false]) {
      const w = new Watch(makeCase(kind, seed), () => {}, practice)
      const calls = []
      const radio = {
        speaking: false,
        stop() {},
        take(key) {
          assert.ok(cast(key), key)
          calls.push(key)
        },
      }
      const dispatch = new Dispatcher(radio)
      dispatch.reset()
      for (let i = 0; i < 12 * 45; i++) {
        w.tick(1 / 12)
        dispatch.update(w)
      }
      assert.equal(calls[0], ['red', 'kid', 'camera'][kind])
      assert.equal(new Set(calls).size, calls.length)
      const danger = calls.filter((key) => /^(run\d|ten|five|out\d)$/.test(key))
      assert.deepEqual(danger, practice ? [] : ['run' + kind, 'ten', 'five', 'out' + kind])
      assert.equal(Boolean(w.expired), !practice)
      if (practice) assert.equal(w.phase, 'live')
    }
})
