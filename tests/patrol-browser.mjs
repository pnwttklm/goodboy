// Real pointer, keyboard and touch controls against the packaged file and a
// clock-stepped development build. Reads world-space targets, never writes
// answers, outcomes, phases, checkpoint data or the player's score.
import { strict as assert } from 'node:assert'
import { chromium, webkit } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { build } from '../scripts/build.mjs'
const apple = process.env.TEST_BROWSER === 'webkit'
const engine = apple ? 'webkit' : 'chrome'
const dir = 'qa/patrol-' + engine
await mkdir(dir, { recursive: true })
const dev = dir + '/checks.html'
await writeFile(dev, await build(true))
const b = await (apple
  ? webkit.launch()
  : chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      args: ['--enable-unsafe-swiftshader'],
    }))
const errors = []
let p
async function start(file, width = 1280, height = 720, touch = false, hash = '') {
  const tab = await b.newPage({ viewport: { width, height }, hasTouch: touch })
  tab.setDefaultTimeout(12500)
  tab.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  tab.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 220))
  })
  tab.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Network ' + r.url().slice(0, 128))
  })
  await tab.context().setOffline(true)
  await tab.goto(pathToFileURL(file).href + hash)
  await tab.evaluate(async () => {
    window.jam?.stop(true)
    await document.fonts.ready
  })
  p = tab
}
const evaluate = (fn, data) => p.evaluate(fn, data)
const waitFor = (screen) => p.waitForSelector('#watch[data-screen=' + screen + ']')
const press = (key) => p.keyboard.press(key)
const button = (action) => p.locator('#watchBar [data-do=' + action + ']')
const option = (i) => p.locator('#watchPanel .choices button').nth(i)
const step = (dt = 0, n = 1) => evaluate(([dt, n]) => jam.step(n, dt), [dt, n])
const state = () =>
  evaluate(() => {
    const { screen, session: s, w, view: v, best } = jam.game.watch
    return {
      screen,
      mode: s?.mode,
      number: s?.number,
      points: s?.points,
      wins: s?.wins,
      stats: s?.stats,
      kind: w?.file.kind,
      answer: w?.file.answer,
      helper: w?.file.helper,
      level: w?.file.level,
      seed: w?.file.seed,
      selected: w?.selected,
      first: w?.first,
      short: w?.file.short,
      phase: w?.phase,
      success: w?.success,
      expired: w?.expired,
      scent: w?.scent,
      review: w?.review,
      t: w?.t,
      remaining: w?.remaining,
      zoom: v.zoom,
      best,
    }
  })
const checkpoint = () => evaluate(() => localStorage.getItem('gb.k9.2.save'))
const shot = async (name) => {
  if (process.env.CAPTURE) await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
}
async function hit(target, touch = false, wrong = false, number = false) {
  const [x, y, id] = await evaluate(
    ([target, wrong, number]) => {
      const { w, view } = jam.game.watch
      let index = w.file[target]
      if (wrong) index = w.file.short.find((i) => i !== w.file.answer && i !== w.file.helper)
      const q = view.targets[index]
      return number ? [q.number.x, q.number.y, q.id] : [q.x * innerWidth, q.y * innerHeight, q.id]
    },
    [target, wrong, number]
  )
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await step()
  assert.equal((await state()).selected, id, 'Target at ' + [x, y])
}
async function next() {
  assert.equal((await state()).phase, 'sent')
  await step(0.62)
  await step(1.19)
  await step(1.24)
  assert.equal((await state()).phase, 'proof')
  await press('Enter')
  await step()
}
async function watch() {
  assert.equal((await state()).phase, 'brief')
  await step(3.46)
  if ((await state()).kind === 2) {
    await step(3.1)
    assert.equal((await state()).phase, 'witness')
    await step(1.9)
  }
  const s = await state()
  assert.equal(s.phase, 'live')
  if (s.kind === 0) await step(8.5)
  if (s.kind === 1) await step(10)
  if (s.kind === 2) await step(3.25)
}
async function solve(touch = false) {
  await watch()
  const { kind: k, mode, remaining } = await state()
  if (mode === 'endless') {
    assert.ok(await p.locator('#watchVote').isHidden())
    await press('h')
    await step(0.25)
    assert.equal((await state()).remaining, remaining - 0.25)
    assert.equal(await evaluate(() => jam.game.watch.holding), false)
  }
  if (touch) await button('scent').tap()
  else await press('f')
  await step()
  assert.ok((await state()).scent)
  await hit('answer', touch, false, k === 2)
  if (k === 1) {
    if (touch) await button('bark').tap()
    else await press('e')
    await step()
    const s = await state()
    assert.equal(s.first, s.answer)
    assert.equal(s.selected, -1)
    await hit('helper', touch)
  }
  if (touch) await button('bark').tap()
  else await press('e')
  assert.ok((await state()).success)
  await next()
}
async function release() {
  for (let direct of [true, false]) {
    await start(
      direct ? 'release/Good-Boy-K9-Patrol.html' : 'dist/index.html',
      844,
      390,
      true,
      direct ? '' : '#patrol'
    )
    assert.equal(await evaluate(() => typeof window.jam), 'undefined')
    await waitFor('menu')
    await option(0).tap()
    await p.tap('#watchNext')
    await p.tap('#watchLens button')
    await p.waitForSelector('#dogStick')
    await button('zoom').tap()
    await p.tap('#watchLens button')
    await button('scent').tap()
    await p.waitForSelector('#watchBar [aria-pressed=true]')
    await p.tap('#pause')
    await waitFor('paused')
    await option(0).tap()
    await waitFor('round')
    await p.tap('#pause')
    await option(2).tap()
    assert.ok(await p.locator('#patrol').isVisible())
    assert.equal(await checkpoint(), null)
    await p.close()
  }
  console.log('✓ Both standalone and #patrol entry points offline with touch, no development controls')
}
async function pitch() {
  await start(dev)
  await p.click('#begin')
  await p.waitForSelector('#skip')
  const save = await checkpoint()
  assert.ok(save)
  await press('Escape')
  await p.locator('#options').getByText('Title', { exact: true }).click()
  await p.click('#patrol')
  await waitFor('menu')
  await press('Enter')
  await waitFor('round')
  await watch()
  await press('v')
  assert.ok(await evaluate(() => jam.sound.muted))
  await press('v')
  assert.ok(!(await evaluate(() => jam.sound.muted)))
  await p.waitForFunction(() => jam.sound.ready && jam.sound.ctx.state === 'running')
  assert.equal(await evaluate(() => jam.music.part), 'patrol')
  const initial = await evaluate(() => {
    const { w, view } = jam.game.watch
    const q = view.targets[w.file.answer]
    return { x: q.x * innerWidth, y: q.y * innerHeight, span: view.span, id: q.id }
  })
  await p.mouse.move(initial.x, initial.y)
  await step()
  assert.equal(await evaluate(() => jam.game.watch.view.hover), initial.id)
  await press('z')
  await step()
  assert.ok((await evaluate(() => jam.game.watch.view.span)) < initial.span)
  await press('r')
  await step(1)
  const rewind = await state()
  assert.equal(await evaluate(() => jam.game.watch.view.span), initial.span)
  assert.equal(rewind.t, 8.5)
  assert.equal(rewind.remaining, 20.5)
  assert.ok(rewind.review > 0)
  await evaluate(() => window.dispatchEvent(new Event('blur')))
  await waitFor('paused')
  await step(8.4)
  assert.equal((await state()).remaining, rewind.remaining)
  await press('Escape')
  await step(2.61)
  assert.ok((await evaluate(() => jam.game.watch.view.span)) < initial.span)
  await press('0')
  await step()
  await p.mouse.move(initial.x + 1, initial.y)
  await step()
  assert.equal(await evaluate(() => jam.game.watch.view.hover), initial.id)
  // The carrier changes direction after crossing the concourse.
  await step(7)
  const hovered = await evaluate(
    ([x, y]) => {
      const { w, view } = jam.game.watch
      return [view.hover, view.hit(x / innerWidth, y / innerHeight, w.scent)]
    },
    [initial.x + 1, initial.y]
  )
  assert.equal(hovered[0], hovered[1])
  assert.notEqual(hovered[1], initial.id)
  assert.ok(await button('review').isDisabled())
  await press('f')
  await step()
  await press('Tab')
  await step()
  const choice = await state()
  assert.ok(choice.short.includes(choice.selected))
  await press('x')
  await step()
  const beforeVote = await state()
  await press('h')
  await step(30)
  assert.equal((await state()).remaining, beforeVote.remaining)
  assert.ok(await button('bark').isDisabled())
  await shot('vote')
  await hit('answer')
  await press('e')
  await step(1)
  assert.equal((await state()).phase, 'live')
  await press('Escape')
  await press('Escape')
  await step(1)
  assert.equal((await state()).t, beforeVote.t)
  await p.click('#watchVote')
  assert.ok(!(await button('bark').isDisabled()))
  await press('z')
  await step(0.04)
  assert.ok((await state()).zoom > 1.8)
  await p.mouse.move(650, 260)
  await p.mouse.down()
  await p.mouse.move(584, 338, { steps: 4 })
  await p.mouse.up()
  assert.equal((await state()).selected, choice.answer)
  await press('0')
  await step(0.04)
  assert.equal((await state()).zoom, 1)
  await press('Space')
  assert.ok((await state()).success)
  await next()
  await solve()
  await watch()
  const badge = await evaluate(() => jam.game.watch.view.targets[3].number)
  await p.mouse.move(badge.x, badge.y + badge.d * 0.3)
  await step()
  assert.equal(await evaluate(() => jam.game.watch.view.hover), 3)
  await press('4')
  await step()
  await shot('lineup')
  assert.equal((await state()).selected, 3)
  await press('Enter')
  await next()
  const done = await state()
  assert.equal(done.screen, 'result')
  assert.deepEqual(done.stats, [true, true, true])
  assert.ok(done.points >= 500)
  assert.equal(await checkpoint(), save)
  await shot('results')
  console.log(
    '✓ Checkpoint, real audio, pause on blur, rewind, keyboard, drag, click and three correct cases'
  )
  await option(1).click()
  await watch()
  await hit('answer', false, true)
  await press('e')
  assert.equal((await state()).success, false)
  await next()
  await watch()
  await step(22)
  assert.ok((await state()).expired)
  await next()
  await watch()
  await press('4')
  await press('e')
  await next()
  assert.deepEqual((await state()).stats, [false, false, true])
  assert.equal(await checkpoint(), save)
  console.log('✓ Wrong bark and a timeout still reach Yaowarat and finish the pitch')
  await option(0).click()
  await press('h')
  assert.equal(await evaluate(() => jam.game.watch.holding), false)
  let seen = []
  for (let i = 0; i < 7; i++) {
    const s = await state()
    assert.equal(s.level, Math.floor(i / 3))
    assert.notEqual(s.kind, seen.at(-1))
    seen.push(s.kind)
    if (i % 3 === 2) assert.equal(new Set(seen.slice(-3)).size, 3)
    await solve()
    assert.equal((await state()).best.streak, i + 1)
  }
  const last = (await state()).seed
  await watch()
  await step(40)
  await next()
  assert.equal((await state()).screen, 'result')
  await option(1).click()
  assert.equal((await state()).seed, last)
  await solve()
  assert.equal((await state()).mode, 'single')
  await press('Escape')
  await press('Escape')
  assert.equal(await checkpoint(), save)
  await p.click('#patrol')
  await waitFor('menu')
  assert.equal((await state()).best.streak, 7)
  console.log(
    '✓ Seven calls, difficulty increases, saved streak and practice retry without affecting the story'
  )
  await option(2).click()
  await option(2).click()
  await watch()
  await press(String((await state()).answer + 1))
  await press('e')
  await next()
  const s = await state()
  assert.equal(s.best.time2, 3250)
  await option(1).click()
  assert.equal((await state()).seed, s.seed)
  await press('Enter')
  await step(5.1)
  await press(String(s.answer + 1))
  await press('e')
  await next()
  assert.equal((await state()).best.time2, 3250)
  assert.equal(await checkpoint(), save)
  await p.close()
  console.log('✓ Clean practice times persist and same-crowd replays do not replace them')
}
const dogPose = () =>
  evaluate(() => {
    const { view, holding, radio } = jam.game.watch
    const { drive: d, field, v, aim } = view
    const { x, z, yaw, pitch, eyes, speed } = d
    return {
      x,
      z,
      yaw,
      pitch,
      eyes,
      speed,
      field,
      aim,
      holding,
      height: v.cam.position.y,
      visible: v.mochi.root.visible,
      muzzle: v.scene.getObjectByName('Mochi muzzle').visible,
      paws: v.scene.getObjectByName('Mochi forepaws').visible,
      keys: d.keys.size,
      paused: radio.paused?.key,
      speaking: radio.speaking,
      line: radio.voice?.key,
    }
  })
async function field() {
  await start(dev, 1280, 720, false, '#patrol')
  await waitFor('menu')
  await option(0).click()
  await p.waitForFunction(() => jam.sound.ready && jam.sound.ctx.state === 'running')
  await step(0.25)
  let pose = await dogPose()
  assert.equal(pose.line, 'red')
  assert.ok(pose.speaking)
  await press('p')
  pose = await dogPose()
  assert.equal(pose.paused, 'red')
  assert.ok(!pose.speaking)
  await step(11)
  await press('p')
  assert.equal((await dogPose()).line, 'red')
  assert.equal((await state()).phase, 'brief')
  // Holding forward enters the dog camera from the briefing. Key-up
  // must work across the in-game menu and after a change of view.
  await p.keyboard.down('w')
  await step(0.082, 5)
  await p.keyboard.up('w')
  pose = await dogPose()
  assert.ok(pose.field && pose.z < 4.8 && pose.visible && pose.speed > 1 && !pose.keys)
  await shot('walking')
  await press('h')
  const held = await dogPose()
  const frozen = (await state()).remaining
  await p.keyboard.down('a')
  await step(1.1)
  await p.keyboard.up('a')
  await press('e')
  assert.equal((await state()).remaining, frozen)
  assert.equal((await dogPose()).x, held.x)
  assert.equal((await dogPose()).z, held.z)
  await press('h')
  await press('z')
  await step()
  pose = await dogPose()
  assert.ok(pose.eyes && !pose.visible && Math.abs(pose.height - 0.815) < 0.02)
  assert.ok(pose.muzzle && !pose.paws)
  await shot('eyes')
  await p.mouse.move(510, 22)
  await p.mouse.down()
  await p.mouse.move(510, 704, { steps: 4 })
  await p.mouse.up()
  await step()
  assert.ok((await dogPose()).paws)
  await shot('paws')
  await p.mouse.move(510, 704)
  await p.mouse.down()
  await p.mouse.move(510, 22, { steps: 4 })
  await p.mouse.up()
  await step()
  assert.ok(!(await dogPose()).paws)
  await p.mouse.move(520, 320)
  await p.mouse.down()
  await p.mouse.move(774, 245, { steps: 5 })
  await p.mouse.up()
  await step()
  pose = await dogPose()
  assert.ok(pose.yaw > 0.5 && pose.pitch > 0.1)
  assert.equal((await state()).selected, -1)
  await p.keyboard.down('j')
  await step(0.09, 3)
  await p.keyboard.up('j')
  assert.ok((await dogPose()).yaw < pose.yaw - 0.5)
  await press('z')
  await press('c')
  await step()
  pose = await dogPose()
  assert.ok(!pose.field && pose.visible && !pose.paws && !pose.muzzle)
  await step(8)
  await press('f')
  await step()
  await hit('answer')
  await press('c')
  await step(0.03, 3)
  assert.ok((await dogPose()).field)
  assert.equal((await state()).selected, (await state()).answer)
  await shot('tracked')
  const beforeReview = await dogPose(),
    left = (await state()).remaining
  await press('r')
  await step(0.55)
  assert.ok((await state()).review > 0)
  assert.equal((await dogPose()).field, false)
  await press('r')
  await step()
  pose = await dogPose()
  assert.ok(pose.field)
  assert.equal(pose.z, beforeReview.z)
  assert.equal(pose.x, beforeReview.x)
  assert.ok(Math.abs((await state()).remaining - left + 0.55) < 1e-5)
  await press('e')
  await next()
  await watch()
  await p.keyboard.down('d')
  await step(0.09, 4)
  await press('p')
  assert.equal((await dogPose()).keys, 0)
  await p.keyboard.up('d')
  await press('p')
  pose = await dogPose()
  assert.ok(pose.x > 0.65 && pose.field)
  await press('c')
  await press('f')
  await step()
  await hit('answer')
  await press('c')
  await press('e')
  await step()
  assert.equal((await state()).first, (await state()).answer)
  await press('c')
  await step()
  await hit('helper')
  await press('c')
  await press('e')
  await next()
  // Switching view during the memory challenge must leave the full
  // five-second witness sequence visible before the lineup opens.
  await press('c')
  await step(4.85)
  assert.equal((await state()).phase, 'witness')
  assert.ok(!(await dogPose()).field)
  await step(0.16)
  assert.equal((await state()).phase, 'live')
  assert.ok((await dogPose()).field)
  await press('z')
  await step()
  assert.equal((await dogPose()).aim, 2)
  await press('q')
  await step()
  assert.equal((await state()).selected, 2)
  await press('x')
  await press('e')
  await step()
  assert.equal((await state()).selected, 2)
  assert.equal((await state()).phase, 'live')
  await press('4')
  await step(0.08, 3)
  await shot('lock-4')
  await press('e')
  await next()
  assert.deepEqual((await state()).stats, [true, true, true])
  await p.close()
  console.log(
    '✓ Spoken dispatch, pause, camera switches, WASD, drag, eye level, vote, rewind and three dog-camera saves'
  )
}
async function stick() {
  const lens = p.locator('#watchLens button')
  await lens.tap()
  await step()
  assert.equal(await lens.getAttribute('aria-pressed'), 'true')
  const pad = p.locator('#dogStick')
  assert.ok(await pad.isVisible())
  const box = await pad.boundingBox()
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.5
  const before = await dogPose()
  // Native pointer capture on a touch viewport. The event remains with
  // the stick even when the pointer crosses the original hit circle.
  // This seed has a passenger walking straight at the dog. Steer left.
  if (apple) {
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x - box.width, y - 0.68 * box.height, { steps: 4 })
    await step(0.08, 4)
    await p.mouse.up()
  } else {
    const input = await p.context().newCDPSession(p)
    const drag = (type, points) => input.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await drag('touchStart', [{ x, y }])
    await drag('touchMove', [{ x: Math.max(1, x - box.width), y: y - 0.48 * box.height }])
    await step(0.08, 4)
    await drag('touchEnd', [])
    await input.detach()
  }
  const after = await dogPose()
  assert.ok(after.field && after.x < before.x - 0.7 && after.z < before.z - 0.35, JSON.stringify(after))
  assert.equal(await evaluate(() => jam.game.watch.view.drive.stickY), 0)
  await button('zoom').tap()
  await step()
  assert.ok((await dogPose()).eyes)
  await shot('touch-eyes')
  await lens.tap()
  await step()
  assert.ok(!(await dogPose()).field)
  assert.ok(await pad.isHidden())
}
async function compact() {
  await start(dev, 390, 844, true, '#patrol')
  await waitFor('menu')
  await option(0).tap()
  await step(3.46)
  await step(1)
  for (const [width, height] of [
    [568, 320],
    [320, 568],
    [844, 390],
    [1280, 720],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    const ok = await evaluate(async () => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const c = document.getElementById('watchGlass')
      const data = c.getContext('2d').getImageData(0, 0, c.width, Math.ceil(c.height * 0.32)).data
      const inside = [...document.querySelectorAll('#watchBar button:not([hidden])')].every((el) => {
        const r = el.getBoundingClientRect()
        return r.left >= 0 && r.right <= innerWidth + 0.1 && r.bottom <= innerHeight + 0.1
      })
      return data.some((val, j) => j % 4 === 3 && val > 230) && inside
    })
    assert.ok(ok, 'Countdown and buttons after resizing to ' + width)
  }
  await stick()
  await step(7.5 - 0.08 * 4)
  await p.tap('#watchVote')
  await step(2.44)
  assert.ok(Math.abs((await state()).t - 8.5) < 1e-6)
  await shot('vote-touch')
  await p.tap('#watchVote')
  await button('scent').tap()
  await step()
  await hit('answer', true)
  await button('bark').tap()
  await next()
  await solve(true)
  await solve(true)
  assert.deepEqual((await state()).stats, [true, true, true])
  await p.close()
  console.log('✓ Resize redraws, portrait touch play including both Siam picks and tapping the lineup number')
}
try {
  console.log('Testing K9 Patrol in', engine, b.version())
  await release()
  await pitch()
  await field()
  await compact()
  assert.deepEqual(errors, [])
  console.log('Passed · no network requests or browser errors')
} catch (e) {
  if (p && !p.isClosed()) {
    await p.screenshot({ path: dir + '/failed.jpg', quality: 92 }).catch(() => {})
    console.error(await state().catch(() => null))
  }
  console.error(errors)
  throw e
} finally {
  await b.close()
}
