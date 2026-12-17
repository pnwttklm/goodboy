// Run with node tests/chapters.mjs. This test uses the public buttons
// and a stepped clock, never a teleport, award flag or scripted answer.
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { build } from '../scripts/build.mjs'
import { showEdits } from '../src/demo.js'

const stops = ['airport', 'motorway', 'cloud', 'siam', 'yaowarat', 'field', 'river', 'ward', 'campus', 'park']
const apple = process.env.TEST_BROWSER === 'webkit'
const dir = 'qa/presentation-' + (apple ? 'webkit' : 'chrome')
const dt = Number(process.env.DT || 0.05)
const touch = !!process.env.TOUCH
const viewport = touch ? { width: 844, height: 390 } : { width: 1240, height: 698 }
const errors = []
await mkdir(dir, { recursive: true })
await writeFile(dir + '/game.html', await build(true))
const browser = apple
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport, hasTouch: touch })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('at its chapter boundary'))
      errors.push(m.text().slice(0, 160))
  })
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(dir + '/game.html').href)
  await p.evaluate(async () => {
    await document.fonts.ready
    jam.stop(true)
  })
  const click = async (item) => (touch ? item.tap() : item.click())
  const choose = (name) => click(p.locator('#options').getByText(name, { exact: true }))
  const check = () => p.evaluate(() => localStorage.getItem('gb.k9.2.save'))
  const key = (k) => p.keyboard.press(k)
  const ready = () => p.waitForFunction(() => jam.game.mode !== 'loading')
  const screen = async (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 86 })
  const assertId = async (id, auto) => {
    await ready()
    assert.deepEqual(await p.evaluate(() => [jam.game.id, !!jam.game.presenter]), [id, auto])
  }
  await click(p.locator('#begin'))
  await assertId('airport', false)
  const save = await check()
  assert(save, 'No initial checkpoint')
  await key('Escape')
  await choose('Chapters')
  await screen('selector')
  assert.deepEqual(await p.locator('[data-show]').evaluateAll((rows) => rows.map((r) => r.dataset.show)), stops)
  assert.deepEqual(await p.locator('[data-play]').evaluateAll((rows) => rows.map((r) => r.dataset.play)), stops)
  const estimates = await p
    .locator('[data-show]')
    .evaluateAll((nodes) => Object.fromEntries(nodes.map((n) => [n.dataset.show, n.dataset.time])))
  assert.equal(await p.getAttribute('[data-play=airport]', 'aria-current'), 'step')
  await key('Escape')
  await choose('Resume')
  await key('Escape')
  await choose('Chapters')
  await click(p.locator('[data-show=cloud]'))
  await assertId('cloud', true)
  await key('Enter')
  await p.evaluate(() => jam.step(2))
  const before = await p.evaluate(() => jam.game.demoClock)
  await key('Escape')
  await choose('Chapters')
  await p.evaluate(() => jam.step(30))
  assert.equal(await p.evaluate(() => jam.game.demoClock), before, 'The clock ran while paused')
  await choose('Back')
  await choose('Resume')
  await key('n')
  await assertId('siam', true)
  await key('Enter')
  await key('h')
  await p.evaluate(() => jam.step())
  await assertId('siam', false)
  assert(await p.locator('#beacon').isVisible())
  assert(await p.evaluate(() => jam.game.demo), 'Taking over must keep the save guard')
  const handoff = () => click(p.locator('#toggleAuto'))
  const skipChapter = () => click(p.locator('#stageClock'))
  const step = (n) => p.evaluate((n) => jam.step(n, 0.05), n)
  const position = () =>
    p.evaluate(() => {
      const { x, z } = jam.game.level.s.player
      return [x, z, jam.game.demoClock]
    })
  // Use a supply, ask Krit to wait, then hand back while still moving.
  await key('b')
  await key('Space')
  await p.keyboard.down('w')
  await step(9)
  const here = await position()
  await handoff()
  await assertId('siam', true)
  assert.deepEqual(await position(), here, 'Handoff moved the dog or reset the clock')
  assert.equal(await p.evaluate(() => jam.game.input.move().z), 0)
  await p.keyboard.up('w')
  await step(25)
  assert.deepEqual(
    await p.evaluate(() => {
      const g = jam.game
      return [g.level.s.wait, g.story.beacons, g.presenter.flares, g.presenter.single]
    }),
    [false, 1, 1, 'siam']
  )
  await key('Escape')
  await choose('Take control')
  await skipChapter()
  await assertId('yaowarat', false)
  await key('Escape')
  await choose('Resume demo')
  await assertId('yaowarat', true)
  assert.equal(await p.evaluate(() => jam.game.presenter.single), 'yaowarat')
  await key('Escape')
  await choose('Title')
  assert.equal(await check(), save)
  console.log('✓ Manual movement, supplies, held input, single-chapter boundary, pause and safe handoff')

  // Switch during the opening, a clue and the off-screen call. Let the
  // player use both clues before the presenter makes its identification.
  await click(p.locator('#showcase'))
  await choose('Start demo')
  await assertId('airport', true)
  await step(28)
  const line = await p.textContent('#subtitles')
  const source = (await p.evaluate(() => jam.game.movieData.time)) + showEdits.morning[0][0]
  await handoff()
  assert.equal(await p.textContent('#subtitles'), line)
  assert.deepEqual(
    await p.evaluate(() => {
      const m = jam.game.movieData
      return [m.time, m.length]
    }),
    [source, 14.3]
  )
  await click(p.locator('#skip'))
  await key('f')
  await key('q')
  await key('h')
  await step(43)
  assert.deepEqual(
    await p.evaluate(() => {
      const { sniff, listen } = jam.game.level.s
      return [sniff, listen]
    }),
    [true, true]
  )
  await key('h')
  await skipChapter()
  await assertId('motorway', false)
  await step(43)
  assert.equal(await p.evaluate(() => jam.game.mode), 'dark')
  await key('h')
  assert.doesNotMatch(await p.textContent('#answer'), /^E\s*·/)
  await step(39)
  assert.equal(await p.evaluate(() => jam.game.mode), 'movie')
  await key('Enter')
  await key('h')
  await step(2)
  assert(await p.locator('#actions').isVisible())
  await key('h')
  await step(8)
  await assertId('motorway', true)
  await key('Escape')
  await choose('Title')
  assert.equal(await check(), save)
  console.log('✓ Story cutscene, skip film, clues, skip chapter, dark call and repeated switching')

  await click(p.locator('#showcase'))
  await choose('Play demo yourself')
  await assertId('airport', false)
  await handoff()
  await assertId('airport', true)
  await key('Escape')
  await choose('Title')
  assert.equal(await check(), save)
  assert(await p.locator('#demoBar').isHidden())

  async function watch(id) {
    const full = id === 'story',
      trail = [],
      contacts = new Set(),
      seen = new Set()
    // MIXED=1 rehearses the live pitch with mouse/touch handoffs in
    // three different mechanics. The default measures uninterrupted Auto.
    const mixed = full && !!process.env.MIXED
    const swaps = new Set()
    let elapsed = 0,
      done = false
    for (let i = 0; i < 315 && elapsed < (full ? 305 : 110); i++) {
      await ready()
      if (mixed) {
        const part = await p.evaluate(() => {
          const { id, mode, level } = jam.game
          if (mode !== 'play') return
          if (id === 'cloud' && level.s.phase === 'start') return id
          if (id === 'memory' && level.s.phase === 'watch') return id
          if (id === 'river' && level.s.pilot) return id
        })
        if (part && !swaps.has(part)) {
          swaps.add(part)
          await handoff()
          await assertId(part, false)
          if (part === 'memory') {
            // Watch the entire key transfer by hand, then hand back.
            await step(139)
            assert.equal(await p.evaluate(() => jam.game.level.s.phase), 'search')
            await key('f')
          } else {
            if (part === 'river') assert.equal(await p.evaluate(() => jam.game.level.s.pilot), false)
            await p.keyboard.down('d')
            await step(6)
            await p.keyboard.up('d')
          }
          await handoff()
          await assertId(part, true)
          await step(1)
        }
      }
      const result = await p.evaluate((dt) => {
        const g = jam.game
        const initial = g.id
        const actions = [],
          clues = []
        let t = g.demoClock
        for (
          let i = 0;
          i < Math.ceil(2.4 / dt) && g.id === initial && ['movie', 'play', 'dark'].includes(g.mode);
          i++
        ) {
          const s = g.level.s
          if (g.id === 'ward' && g.mode === 'movie') {
            const { mochi, krit } = g.level.view
            const hand = krit.hand.getWorldPosition(krit.hand.position.clone())
            const point = hand.clone()
            if (
              s.phase === 'found' &&
              krit.wrap.visible &&
              hand.distanceTo(mochi.head.localToWorld(point.set(0.032, 0.153, -0.042))) < 0.06
            )
              actions.push('head pat')
            if (
              s.phase === 'home' &&
              !krit.wrap.visible &&
              hand.distanceTo(mochi.mouth.getWorldPosition(point)) < 0.02
            )
              actions.push('biscuit')
          }
          if (g.mode === 'play') {
            if (s?.impact) actions.push(s.impact.kind)
            if (s?.boss?.followUp) actions.push('return')
            if (s?.beacon && s.diverted > 0) actions.push('divert')
            if (g.presenter?.flares === 2) actions.push('two flares')
            for (const id of ['alert', 'beat']) {
              const tag = document.getElementById(id)
              if (tag?.offsetWidth && /\b(Tap|WASD|Click|Shift)\b|\b[EFQR]\s*·/.test(tag.innerText))
                clues.push(tag.innerText)
            }
          }
          jam.step(1, g.mode === 'movie' ? Math.min(0.17, g.movieData.length - g.movieData.time + 0.0001) : dt)
          t = Math.max(t, g.demoClock)
        }
        return {
          id: initial,
          mode: g.mode,
          t,
          actions: [...new Set(actions)],
          clues: [...new Set(clues)],
          heading: document.getElementById('heading').textContent,
        }
      }, dt)
      assert.deepEqual(
        result.clues,
        [],
        result.id + ' left a manual control prompt in the demo: ' + result.clues.join(', ')
      )
      if (!seen.has(result.id)) {
        trail.push(result.id)
        seen.add(result.id)
      }
      for (const action of result.actions) contacts.add(action)
      elapsed = Math.max(result.t, elapsed)
      if (result.mode === 'menu') {
        assert(
          await p.getByText('Replay demo', { exact: true }).isVisible(),
          id + ' stopped at ' + result.heading
        )
        done = true
        break
      }
      assert.deepEqual(errors, [])
    }
    assert(done, id + ' exceeded time budget')
    if (mixed) assert.deepEqual([...swaps], ['cloud', 'memory', 'river'])
    assert.equal(await check(), save, id + ' altered the campaign')
    if (!full) {
      const [m, s] = estimates[id].split(':').map(Number)
      assert(Math.abs(m * 60 + s - elapsed) < 6, 'Refresh the time estimate for ' + id)
    }
    if (id === 'field' || full)
      for (const e of ['bell', 'crater', 'counter', 'return']) assert(contacts.has(e), e)
    if (id === 'siam' || full) for (const e of ['two flares', 'divert']) assert(contacts.has(e), e)
    if (id === 'ward' || full) {
      for (const gesture of ['head pat', 'biscuit']) assert(contacts.has(gesture), gesture)
      assert.equal(await p.textContent('#heading'), 'Good boy.')
      assert(await p.locator('#picture canvas').isVisible())
    }
    if (full) {
      assert.deepEqual(trail, [
        'airport',
        'motorway',
        'cloud',
        'siam',
        'yaowarat',
        'memory',
        'field',
        'river',
        'arrival',
        'ward',
      ])
      assert(elapsed < 285)
      const st = await p.evaluate(() => jam.game.story)
      assert(st.puppy && st.shop && st.radio && st.goldReturned && st.robbery && st.assists && !st.retries)
    }
    console.log('✓ ' + id + ' · ' + elapsed.toFixed(1) + ' s · ' + trail.join(' → '))
    await choose('Title')
  }
  if (!process.env.FULL_ONLY) {
    for (const id of stops) {
      await click(p.locator('#select'))
      await click(p.locator('[data-show=' + id + ']'))
      await assertId(id === 'ward' ? 'arrival' : id, true)
      await watch(id)
    }
  }
  if (!process.env.SINGLES_ONLY) {
    await click(p.locator('#showcase'))
    await choose('Start demo')
    await watch('story')
  }
  await click(p.locator('#begin'))
  await assertId('airport', false)
  await key('Escape')
  await choose('Chapters')
  await click(p.locator('[data-play=field]'))
  await assertId('field', false)
  assert.equal(JSON.parse(await check()).id, 'field')
  assert.deepEqual(errors, [])
  console.log('✓ Only Play chapter replaced the checkpoint. No network requests or page errors.')
} finally {
  await browser.close()
}
