import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { inflateSync } from 'fflate'
import { prototypes, exhibition, relayDuration, signalDuration } from '../src/route/gear.js'
import { Route } from '../src/route/run.js'
import { agent, point, block, gap, overlaps, rollingCar, slide, visible } from '../src/route/paths.js'
import { inStrikeZone, sidestep } from '../src/route/keeper.js'
import { rampHeight } from '../src/route/terrain.js'
import layout from '../src/assets/city/layout.json' with { type: 'json' }

// Advance only through ordinary movement and player actions. The browser
// separately verifies film completion, saving, reloading and touch controls.
function district(id, story = {}, demo = false, data = {}) {
  const events = []
  const s = new Route(
    id,
    story,
    data,
    (name, value) => {
      if (name === 'fx' || name === 'save') return
      events.push(name)
      if (name === 'lift') s.ride(value)
    },
    demo
  )
  function advance(time, x = 0, z = 0) {
    for (let n = time; n > 1e-7; n -= 1 / 60) s.tick(Math.min(n, 1 / 60), x, z)
  }
  function go(q, limit = 0.52) {
    for (let i = 0; i < 320; i++) {
      if (s.finished || gap(s.player, q) < limit) return
      const a = s.player
      const v =
        id === 'field'
          ? q
          : s
              .path(a, q, 0.386)
              .slice(1)
              .find((v) => gap(a, v) > 0.21) || q
      const d = gap(a, v)
      const dt = Math.max(0.06, Math.min(0.36, (d - 0.06) / (s.linked ? 4.03 : 4.78)))
      advance(dt, (v.x - a.x) / d, (v.z - a.z) / d)
    }
    assert.fail('Unreachable ' + id + ' destination ' + JSON.stringify(q) + ' from ' + JSON.stringify(s.player))
  }
  const act = (k) => {
    s.action(k)
    advance(0.62)
  }
  return { s, advance, act, go, events }
}

test('Every cast asset is a valid embedded GLB and every district matches the exported geometry', async () => {
  for (const id of ['mochi', 'worker', 'dao', 'yak', 'treat', 'medicine', 'tuk']) {
    const raw = Buffer.from(inflateSync(await readFile('src/assets/cast/' + id + '.bin')))
    assert.equal(raw.toString('ascii', 0, 4), 'glTF', id)
    assert.equal(raw.readUInt32LE(4), 2)
    assert.equal(raw.readUInt32LE(8), raw.length)
    const model = JSON.parse(raw.toString('utf8', 20, 20 + raw.readUInt32LE(12)))
    for (const tex of model.images) assert.equal(tex.uri, undefined)
    if (['mochi', 'worker', 'dao', 'yak'].includes(id)) assert.ok(model.skins?.length, id)
  }
  for (const [name, meta] of Object.entries(layout)) {
    const raw = Buffer.from(inflateSync(await readFile('src/assets/city/' + name + '.bin')))
    assert.equal(raw.readUInt32LE(12), meta.triangles, name)
    assert.ok(meta.triangles > 0 && meta.objects > 0)
  }
  for (const name of [
    'airport',
    'motorway',
    'cloud',
    'siam',
    'yaowarat',
    'temple',
    'field',
    'bank',
    'craft',
    'truepark',
    'em',
    'lumphini',
    'central',
    'wat',
  ])
    assert.ok(layout[name], name)
})

test('Every spawn and interactive landmark is on the correct side of its collider', () => {
  for (const name of ['motorway', 'cloud', 'siam', 'yaowarat', 'field']) {
    const { s } = district(name)
    for (const p of [s.player, s.krit, ...s.enemies]) assert.ok(!s.blocks.some((b) => overlaps(p, b)), name)
    for (const [label, p] of s.plan.spots)
      if (label !== 'Bell') assert.ok(!s.blocks.some((b) => overlaps(p, b, 0.34)), name + ' ' + label)
  }
  for (const phase of ['out', 'up', 'down', 'back']) {
    const { s } = district('cloud', {}, false, { phase })
    assert.ok(!s.blocks.some((b) => overlaps(s.player, b)), phase)
    assert.equal(s.height(s.player.x, s.player.z), ['up', 'down'].includes(phase) ? 23 : 1.25)
    assert.equal(s.linked, false)
    assert.equal(s.path(s.player, s.goal[1]).at(-1).x, s.goal[1].x)
  }
  assert.deepEqual([-18, -17, -4, 9, 14].map(rampHeight), [0, 0, 3.9, 7.8, 7.8])
})

test('A dash cannot tunnel through a rail or a bell even at an unusually long frame', () => {
  const rail = block(0, 0, 0.04, 5)
  const p = agent(-3, 0)
  slide(p, 10, 1.4, [rail])
  assert.ok(p.x < -0.35 && p.z > 1.3 && !overlaps(p, rail))
  assert.ok(!visible(p, point(2, 1), [rail], p.r))
})

test('Moving traffic sweeps all contacts and brakes in both directions, even at low frame rates', () => {
  for (const sign of [-1, 1])
    for (const dt of [1 / 144, 1 / 60, 0.1]) {
      const car = {
        ...block(-sign * 3.06, 0, 4.64, 1.86, 1.52),
        sign,
        v: 9.3,
        cruise: 9.3,
        impact: 0,
        stopped: 0,
      }
      const group = [agent(0, -0.5), agent(0, 0.5)]
      let hits = 0
      for (let i = 0; i < 42; i++) {
        rollingCar(car, group, { plan: { blocks: [] } }, dt, () => hits++)
        assert.ok(!group.some((p) => overlaps(p, car)))
      }
      assert.equal(hits, 2)
      assert.ok(group.every((p) => p.x * sign > 0))
    }
})

test('If one passenger is pinned, a failed vehicle contact also rolls back earlier passengers', () => {
  const car = { ...block(-2.66, 0, 4.64, 1.86), sign: 1, v: 9.3, cruise: 9.3, impact: 0, stopped: 0 }
  const group = [agent(0, -0.5), agent(0, 0.5)]
  const wall = block(0.85, 0.6, 1, 0.57)
  rollingCar(car, group, { plan: { blocks: [wall] } }, 0.1, () => assert.fail('unresolved contact'))
  assert.equal(car.x, -2.66)
  assert.equal(car.v, 0)
  assert.equal(group[0].x, 0)
  assert.equal(group[1].x, 0)
})

test('Rescue Mali and guide both partners from the elevated deck to ground level', () => {
  const { s, go, events, advance } = district('motorway', { seed: 777 })
  go(s.plan.taxi, 1.14)
  s.action('paw')
  advance(0.96)
  assert.ok(s.rescued && s.story.puppy)
  go(s.plan.end)
  assert.deepEqual(events, ['puppy', 'ramp', 'exit'])
  assert.equal(s.height(s.player.x, s.player.z), 0)
  assert.ok(s.hp > 0)
})

test('Cloud 11 takes Mochi from retail to the jam guidebook and back with or without supplies', () => {
  for (const shop of [false, true]) {
    const { s, go, act, events } = district('cloud')
    const path = [
      s.plan.bench,
      ...(shop ? [s.plan.shop] : []),
      s.plan.lift,
      s.plan.radio,
      s.plan.upstairs,
      s.plan.bench,
    ]
    for (const q of path) {
      go(q, 1.27)
      act('paw')
    }
    assert.ok(s.story.guidebook && s.story.radio && s.linked)
    assert.equal(s.plan.guidebook, s.plan.radio)
    assert.equal(s.story.beacons, shop ? 2 : 1)
    assert.equal(!!s.story.treats, shop)
    assert.deepEqual(
      events.filter((e) => e !== 'refocus' && e !== 'garden' && e !== 'shop'),
      ['unlink', 'lift', 'radio', 'lift', 'link']
    )
  }
})

test('Every booth prop comes from a textured Tripo mesh, without external resources or a decoder', async () => {
  const ids = prototypes.map((p) => p.id).concat(exhibition, 'transistor-radio')
  assert.equal(new Set(ids).size, 8)
  for (const id of ids) {
    const bytes = Buffer.from(inflateSync(await readFile('src/assets/gadgets/' + id + '.bin')))
    assert.equal(bytes.toString('utf8', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(8), bytes.length)
    const file = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
    assert.ok(file.meshes.length > 0 && file.materials.length > 0)
    assert.equal(file.materials[0].name, id)
    assert.ok(file.images[0].bufferView >= 0 && file.meshes[0].primitives[0].attributes.TEXCOORD_0 != null)
    assert.ok(!file.extensionsRequired?.some((ext) => /meshopt|draco/i.test(ext)))
    assert.ok(!file.buffers.some((b) => b.uri) && !file.images?.some((i) => i.uri))
  }
})

test('All three optional stations are reachable, exchange gear, and leave the clue and supplies intact', () => {
  const story = { seed: 6238 }
  const { s, go, act } = district('cloud', story)
  for (const q of [s.plan.bench, s.plan.shop, s.plan.lift]) {
    go(q, 1.14)
    act('paw')
  }
  for (const p of prototypes) {
    go(p, 0.66)
    assert.equal(s.near?.[2]?.key, p.key)
    act('paw')
    assert.equal(story.gear, p.key)
    assert.equal(s.near, null)
    assert.equal(s.phase, 'up')
    assert.equal(story.radio, undefined)
  }
  go(s.plan.radio, 1.3)
  act('paw')
  assert.equal(story.radio, true)
  go(prototypes[1], 0.75)
  act('paw')
  assert.equal(story.gear, 'drone')
  for (const q of [s.plan.upstairs, s.plan.bench]) {
    go(q, 1.14)
    act('paw')
  }
  assert.equal(s.linked, true)
  assert.equal(story.beacons, 2)
  assert.equal(story.treats, 1)
  assert.equal(story.gear, 'drone')
})

test('Each prototype modifies one familiar control without stacking bonuses or spending another charge', () => {
  const walk = (gear) => {
    const { s, advance } = district('siam', { seed: 6238, gear })
    s.action('quiet')
    advance(0.61, 0, -1)
    return s
  }
  const pads = walk('pads'),
    quiet = walk(null)
  assert.ok(pads.player.speed > quiet.player.speed + 0.86)
  assert.equal(pads.noise, 0)
  assert.ok(quiet.noise > 0)
  pads.action('bark')
  assert.ok(pads.bark > 0)
  for (const id of ['siam', 'field']) {
    const { s, advance } = district(id, { gear: 'dash', seed: 6238 })
    s.action('dash', 1, 0)
    advance(1.21)
    assert.equal(s.cools.dash, 0)
    const base = district(id, { seed: 6238 })
    base.s.action('dash', 1, 0)
    base.advance(1.21)
    assert.ok(base.s.cools.dash > 0)
  }
  const { s, advance } = district('siam', { gear: 'drone', seed: 6238, beacons: 2 })
  s.action('beacon')
  assert.equal(s.beacon.life, relayDuration)
  assert.ok(s.beacon.drone)
  advance(signalDuration + 0.33)
  assert.ok(s.beacon)
  s.action('beacon')
  assert.equal(s.story.beacons, 1)
  advance(relayDuration - signalDuration)
  assert.equal(s.beacon, null)
  s.action('beacon')
  assert.equal(s.story.beacons, 0)
})

test('The wheeled decoy fits the route from either pitch mark and never goes through parked cars', () => {
  const s = new Route('siam', { gear: 'drone', beacons: 2 })
  for (const z of [24, -4]) {
    s.player = agent(z === 24 ? 0.2 : 1.1, z)
    s.cools.beacon = 0
    s.action('beacon')
    assert.ok(gap(s.player, s.beacon) > 3.5)
    assert(visible(s.player, s.beacon, s.blocks, 0.26))
    assert(!s.blocks.some((b) => overlaps(s.beacon, b, 0.45)))
  }
})

test('Hearing distinguishes footsteps, soft steps, a bark and the stronger red flare', () => {
  const { s, act, advance } = district('siam', { seed: 6238 })
  const target = s.enemies[0]
  s.enemies = [target]
  Object.assign(target, { x: 0.42, z: 24.1 })
  s.action('quiet')
  advance(0.24, 0, -1)
  assert.equal(target.mark, null)
  s.action('quiet')
  advance(0.05, 0, -1)
  assert.equal(target.focus, 'foot')
  s.action('beacon')
  advance(1.1)
  assert.equal(target.focus, 'beacon')
  assert.equal(s.diverted, 1)
  assert.equal(s.chasing, 0)
  assert.ok(!s.blocks.some((b) => overlaps(s.beacon, b, 0.35)))
  act('bark')
  assert.equal(target.focus, 'bark')
  assert.equal(s.diverted, 0)
  assert.equal(s.chasing, 1)
  assert.equal(target.urge, 4)
})

test('Paragon flares land in sight at both crossings, pull crowds away and expire', () => {
  for (const seed of [0, 41, 6238, 587967]) {
    for (const [x, z] of [
      [0.45, 30.5],
      [0.22, 24.56],
      [1.14, -3.82],
    ]) {
      const { s, advance } = district('siam', { seed })
      s.player = agent(x, z)
      s.krit = agent(x + 1, z + 1.24)
      s.action('beacon')
      const b = s.beacon
      assert.ok(b.z < z - 6 && Math.abs(b.x - x) > 4.2)
      assert.ok(visible(s.player, b, s.blocks, 0.09))
      assert.ok(!s.blocks.some((block) => overlaps(b, block, 0.54)))
      s.action('beacon')
      assert.equal(s.story.beacons, 1)
      advance(0.6)
      assert.ok(!s.diverted)
      advance(0.32)
      assert.ok(s.diverted >= 4)
      const h = s.enemies.find((h) => h.focus === 'beacon' && gap(h, b) > 6 && visible(h, b, s.blocks, 0.42))
      assert.ok(h)
      const d = gap(h, b)
      advance(1.24)
      assert.ok(gap(h, b) < d - 1)
      if (x === 0.45) {
        advance(b.life)
        assert.equal(s.beacon, null)
        assert.equal(s.diverted, 0)
      }
    }
  }
})

test('A red flare interrupts a reach before it can hurt Krit', () => {
  const { s, advance } = district('siam', { seed: 41 })
  s.action('beacon')
  advance(0.67)
  const h = s.enemies[0]
  s.enemies = [h]
  Object.assign(h, agent(s.krit.x - 0.69, s.krit.z), {
    mode: 'swing',
    swing: 0.205,
    target: s.krit,
    focus: 'foot',
    urge: 1,
    remember: 2,
  })
  advance(0.43)
  assert.equal(s.hp, 3)
  assert.equal(h.focus, 'beacon')
  assert.equal(h.mode, 'hunt')
  assert.equal(h.swing, 0)
})

test('A long recall makes sound, keeps the lead off until Krit is close and cannot end the level alone', () => {
  const { s, advance } = district('siam')
  s.action('wait')
  advance(1.03, 0, -1)
  assert.ok(gap(s.player, s.krit) > 4)
  s.action('wait')
  assert.ok(s.recalling && s.bark > 0 && !s.linked)
  advance(1.21)
  assert.ok(s.linked)
})

test('The service lane is slower and safer than charging across Siam without supplies', () => {
  for (const seed of [0, 41, 5272]) {
    const loud = district('siam', { seed, beacons: 0 })
    loud.go(loud.s.plan.end)
    assert.equal(loud.events.at(-1), 'fail')
    const soft = district('siam', { seed, beacons: 0 })
    soft.s.action('quiet')
    for (const q of [...soft.s.plan.links, soft.s.plan.end]) soft.go(q, 0.72)
    assert.equal(soft.events.at(-1), 'exit')
    assert.ok(soft.s.hp > 0 && soft.s.time > loud.s.time)
  }
})

test('The centre of Siam is viable with supplies and reaches the red-key recording', () => {
  const story = { seed: 0, beacons: 2, treats: 1 }
  const { s, go, act, events } = district('siam', story)
  go(point(0.2, 24), 0.71)
  act('beacon')
  go(point(1.1, -4), 0.71)
  act('beacon')
  if (s.hp < 3) act('snack')
  go(s.plan.end)
  assert.equal(story.beacons, 0)
  assert.equal(events.at(-1), 'exit')
  const night = district('yaowarat', story)
  night.go(night.s.plan.end, 1.53)
  night.act('paw')
  assert.deepEqual(night.events, ['theft', 'footage'])
})

test('The gold shop alarm waits for Mochi. One bark recovers the case, with at most one treat.', () => {
  const story = { treats: 0 }
  const { s, advance, go, act, events } = district('yaowarat', story)
  advance(28)
  assert(!s.nearRaid)
  assert.equal(s.raidAt, undefined)
  go(point(-0.65, 12))
  assert(s.nearRaid)
  act('bark')
  assert.equal(story.treats, 1)
  assert(story.goldReturned)
  assert(!story.robbery)
  advance(3)
  act('bark')
  assert.equal(story.treats, 1)
  go(s.plan.end, 1.53)
  act('paw')
  assert.deepEqual(events, ['rescueGold', 'theft', 'footage'])
  const pass = district('yaowarat', { treats: 0 })
  pass.go(point(-0.65, 11))
  pass.advance(5)
  assert(!pass.s.nearRaid)
  pass.act('bark')
  assert(!pass.s.story.goldReturned)
  assert.equal(pass.s.story.treats, 0)
  pass.go(pass.s.plan.end, 1.5)
  pass.act('paw')
  assert.deepEqual(pass.events, ['theft', 'footage'])
})

test('The palace requires a bow and answering call, then timed openings, in story and demo', () => {
  for (const demo of [false, true]) {
    const { s, go, advance, act, events } = district('field', {}, demo)
    for (let i = 0; i < s.need; i++) {
      go(s.goal[1], 2.17)
      s.action('bark')
      advance(1.25, i === 0 ? -1 : 1)
      for (let n = 0; n < 31 && s.phase === 'lure' && (s.boss.move !== 'circle' || s.bells === i); n++)
        advance(0.2)
    }
    assert.equal(s.phase, 'amulet')
    assert.equal(s.bells, demo ? 1 : 2)
    s.action('bark')
    assert.equal(s.phase, 'amulet')
    act('paw')
    s.action('bark')
    assert.equal(events.at(-1), 'keepers')
    s.awaken()
    s.action('bark')
    assert.equal(s.strikes, 0)
    for (let j = 0; j < s.winCount; j++) {
      for (let n = 0; n < 42 && s.boss.move !== 'brace'; n++) advance(0.19)
      advance(1.15, j % 2 ? -1 : 1)
      for (let n = 0; n < 40 && !s.open; n++) advance(0.18)
      assert.ok(s.open > 0)
      s.action('bark')
      advance(1.52)
    }
    assert.equal(s.phase, 'home')
    go(s.krit, 1.36)
    act('paw')
    assert.equal(events.at(-1), 'reunion')
  }
})
test('The knee commits at takeoff and hurts once, only at contact. A timed dash can pass through it.', () => {
  for (const response of ['stay', 'run', 'dash']) {
    const { s, advance } = district('field', {}, false, { phase: 'pack' })
    advance(1.87)
    const b = s.boss
    assert.equal(b.attack, 'drop')
    const lock = { ...b.mark }
    assert.equal(inStrikeZone(s), true)
    advance(1.53, response === 'run' ? 1 : 0)
    assert.deepEqual(b.mark, lock)
    assert(b.altitude > 3.92)
    assert.equal(inStrikeZone(s), response !== 'run')
    assert.equal(s.hp, 3)
    assert.equal(s.impact, null)
    advance(0.31)
    if (response === 'dash') s.action('dash')
    advance(0.48)
    assert.equal(b.altitude, 0)
    assert(s.open > 0)
    assert.equal(s.hp, response === 'stay' ? 2 : 3)
    assert.equal(s.scars.length, 1)
    assert.equal(s.impact.kind, 'crater')
    if (response === 'dash') assert.equal(s.story.dodges, 1)
    s.action('bark')
    advance(0.81)
    assert.equal(s.strikes, 1)
    assert.equal(s.scars.length, 2)
    assert.equal(s.impact.kind, 'counter')
  }
})
test('Flight avoids posts. A neutral sidestep steers clear of the edge. Directed input wins.', () => {
  const { s, advance } = district('field', {}, false, { phase: 'pack' })
  const b = s.boss,
    post = s.plan.posts[2]
  Object.assign(s.player, { x: post.x - 0.79, z: post.z })
  advance(1.87)
  assert.equal(b.attack, 'drop')
  assert(s.blocks.every((w) => !overlaps(b.mark, w, b.r)))
  advance(2.19, 0, -1)
  assert(s.blocks.every((w) => !overlaps(b, w, b.r)))
  const duel = district('field', {}, false, { phase: 'pack' })
  duel.s.strikes = 1
  duel.s.player.x = 15.57
  duel.advance(1.96)
  assert(sidestep(duel.s).x < 0)
  duel.s.action('dash', 0, 1)
  assert.equal(duel.s.dz, 1)
})

test('The second round gives no early opening. Both rushes can be dodged without steering.', () => {
  const { s, advance } = district('field', {}, false, { phase: 'pack' })
  s.strikes = 1
  const b = s.boss
  for (const reverse of [false, true]) {
    for (let i = 0; i < 320 && !(b.move === 'brace' && b.timer < 0.49); i++) advance(1 / 60)
    assert.equal(b.attack, 'rush')
    assert.equal(b.followUp, reverse)
    assert.equal(b.move, 'brace')
    assert.equal(inStrikeZone(s), true)
    assert.equal(s.cools.dash, 0)
    s.action('dash')
    advance(0.51)
    assert.equal(inStrikeZone(s), false)
    assert.equal(s.open, 0)
    for (let i = 0; i < 220 && b.move === 'charge'; i++) advance(1 / 60)
    assert.equal(s.open > 0, reverse)
    assert.equal(s.hp, 3)
  }
  assert.deepEqual(
    s.scars.map((x) => x.kind),
    ['skid', 'skid']
  )
})
import { Fetch } from '../src/route/fetch.js'

test('Park throws roll to a stop on reachable land and can always be returned', () => {
  const events = [],
    s = new Fetch(3581, (name) => events.push(name))
  const tick = (n, x = 0, z = 0) => {
    for (let j = 0; j < n; j++) s.tick(1 / 60, x, z)
  }
  const reach = (q) => {
    for (let j = 0; j < 270 && !s.near; j++) {
      const a = s.player,
        v = s.path(a, q, 0.351)[1],
        d = gap(a, v)
      assert.ok(d > 0)
      tick(4, (v.x - a.x) / d, (v.z - a.z) / d)
    }
    assert.ok(s.near)
  }
  for (const a of [0, 0.6, 1.2, 1.8, 2.4, 3.1, 3.86, 4.17, 4.5, 4.8, 5.35, 5.91]) {
    tick(29)
    s.action('bark', a)
    tick(360)
    assert.equal(s.phase, 'fetch')
    assert.ok(Math.hypot(s.ball.vx, s.ball.vz) < 0.01)
    assert.ok(!s.blocks.some((b) => overlaps(s.ball, b, 0.42)))
    assert.ok(Math.abs(s.ball.y - 0.133) < 0.001)
    reach(s.ball)
    s.action('paw')
    assert.equal(s.phase, 'carry')
    reach(s.krit)
    s.action('paw')
    tick(150)
  }
  assert.equal(s.returns, 12)
  assert.equal(events.filter((k) => k === 'rest').length, 4)
})
