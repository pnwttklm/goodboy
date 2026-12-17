// Full story with a fast game clock. All locations are reached by controls or
// movement vectors. No teleports, award mutations or unlock shortcuts.
import { chromium, webkit } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { selectCase } from '../scripts/terminal-pick.mjs'
import { build } from '../scripts/build.mjs'
import { dist } from '../src/sim.js'
import { unzipSync } from 'fflate'
const apple = process.env.TEST_BROWSER === 'webkit'
const rehearsal = !!process.env.DEMO
let campaign,
  clips = 0
const stamp = async (name) => {
  if (rehearsal) console.log('Demo · ' + name + ' · ' + Math.round(await run(() => jam.game.demoClock)) + ' s')
}
const dir = rehearsal ? 'qa/checks-demo' : apple ? 'qa/checks-webkit' : 'qa/checks'
await mkdir(dir, { recursive: true })
const html = await build(true)
await writeFile(dir + '/journey.html', html)
const release = await readFile('dist/index.html')
const files = unzipSync(await readFile('release/Good-Boy.zip'))
assert.deepEqual(Object.keys(files), ['index.html'])
assert(!Buffer.compare(release, files['index.html']))
const browser = apple
  ? await webkit.launch()
  : await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      args: ['--enable-unsafe-swiftshader'],
    })
console.log('Testing ' + (apple ? 'WebKit' : 'Chrome') + ' ' + browser.version())
const problems = []
async function page(file, width, height, touch = false) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch })
  p.on('pageerror', (e) => {
    console.error(e.stack)
    problems.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 600))
      problems.push(m.text().slice(0, 200))
    }
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) problems.push('Unexpected network request ' + r.url())
  })
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(async () => {
    await document.fonts.ready
    window.jam?.stop(true)
  })
  return p
}
let p
async function offline() {
  p = await page('dist/index.html', 844, 390, true)
  assert.equal(await p.evaluate(() => typeof window.jam), 'undefined')
  await p.tap('#begin')
  await p.waitForSelector('#skip')
  await p.tap('#skip')
  await p.tap('#sense')
  await p.tap('#listen')
  await p.waitForSelector('#targets .mint')
  assert.equal(await p.locator('#targets .gold').count(), 3)
  await p.tap('#pause')
  await p.waitForSelector('#overlay')
  await p.getByText('Title', { exact: true }).tap()
  assert.equal((await p.locator('#begin span').textContent()).trim(), 'Continue story')
  await p.tap('#trials')
  await p.locator('#options button').filter({ hasText: 'One Bark' }).tap()
  await p.getByText('Start trial', { exact: true }).tap()
  await p.tap('#sense')
  await p.waitForSelector('#filters')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    const clear = await p.evaluate(() => {
      const b = (id) => document.getElementById(id).getBoundingClientRect()
      const left = b('stick'),
        right = b('actions'),
        info = b('filters')
      const outside = (r) =>
        r.right <= info.left || info.right <= r.left || r.top >= info.bottom || info.top >= r.bottom
      return info.width > 0 && info.height > 0 && outside(left) && outside(right)
    })
    assert(clear, 'Scent clue must stay clear of the controls at ' + width + '×' + height)
  }
  await p.close()
  console.log('✓ Offline release from file, touch controls, save and four compact screen layouts')
}
// Rehearse the jam demonstration in the shipped file using only visible clues.
async function stageDemo() {
  p = await page('dist/index.html', 1280, 720)
  const press = (k) => p.keyboard.press(k)
  const choose = (name) => p.locator('#options').getByText(name, { exact: true }).click()
  await p.click('#trials')
  await choose('Terminal Watch')
  await choose('Start trial')
  await p.waitForSelector('#sense')
  await press('f')
  await press('q')
  await selectCase(p, 5)
  await press('e')
  await choose('Trials')
  await choose('Back')
  await p.click('#showcase')
  const checkpoint = await p.evaluate(() => localStorage.getItem('gb.k9.2.save'))
  await choose('Start demo')
  await p.waitForSelector('#stageClock')
  await p.waitForSelector('#skip')
  await press('n')
  await p.waitForSelector('#answer')
  await press('n')
  for (const stop of ['SUKHUMVIT', 'SIAM PARAGON', 'YAOWARAT', 'SANAM LUANG']) {
    await p.waitForFunction(
      (q) => document.getElementById('chapterTitle').textContent.toUpperCase().includes(q),
      stop
    )
    await press('n')
  }
  await p.waitForFunction(
    () => document.getElementById('chapterTitle').textContent.toUpperCase().includes('SANAM LUANG') === false
  )
  await p.waitForSelector('#skip')
  await press('Enter')
  await p.waitForSelector('#answer')
  assert(await p.locator('body.presenting').count())
  await press('h')
  assert.equal(await p.locator('body.presenting').count(), 0)
  await press('e')
  await p.waitForSelector('#sense')
  assert.equal(await p.evaluate(() => localStorage.getItem('gb.k9.2.save')), checkpoint)
  await p.close()
  console.log('✓ Release rehearsal · solve the terminal trial, advance all stops and answer the whistle')
}
const run = (fn, arg) => p.evaluate(fn, arg)
const step = (dt = 0.02, count = 1) => run(([n, d]) => jam.step(n, d), [count, dt])
const key = async (k) => {
  await p.keyboard.press(k)
  await step()
}
const snap = async (name) => {
  if (process.env.CAPTURE) await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 88 })
}
async function scene(id, mode) {
  await p.waitForFunction(([id, mode]) => jam.game.id === id && jam.game.mode === mode, [id, mode], {
    timeout: 14000,
  })
  await step()
}
async function film() {
  assert.equal(await run(() => jam.game.mode), 'movie')
  if (rehearsal) clips += await run(() => jam.game.movieData.length)
  await run(() => {
    const d = jam.game.movieData.length - jam.game.movieData.time
    jam.step(3, d * 0.31)
    jam.step(1, d * 0.08 + 0.02)
  })
}
const state = () =>
  run(() => {
    const g = jam.game,
      s = g.level.s
    return {
      phase: s.phase,
      mode: g.mode,
      id: g.id,
      hp: s.hp,
      shake: s.scared,
      aid: s.aid,
      robbery: s.robbery,
      player: s.player,
      krit: s.krit,
      danger: s.danger,
      solved: s.finish,
      cell: s.cell,
      fallen: s.fallen,
    }
  })
async function select(which = 'answer') {
  const point = await run((which) => {
    const { s, view } = jam.game.level
    const i = which === 'answer' ? s.answer : s.shortlist[1]
    const q = view.project(s.crowd[i], 0.91)
    return [q.x * innerWidth, q.y * innerHeight, i]
  }, which)
  await p.mouse.click(point[0], point[1])
  await step()
  assert.equal(await run(() => jam.game.level.s.selected), point[2])
}
async function alert() {
  await key('e')
  await step(0.37, 6)
  if ((await state()).mode === 'play') await step(0.36, 5)
  assert.equal((await state()).mode, 'movie')
}
async function start() {
  p = await page(dir + '/journey.html', 1060, 620)
  await p.click('#begin')
  await scene('airport', 'movie')
  if (rehearsal) {
    campaign = await run(() => localStorage.getItem('gb.k9.2.save'))
    assert(campaign)
    await key('Escape')
    await p.locator('#options').getByText('Title', { exact: true }).click()
    await p.click('#showcase')
    await p.getByText('Play demo yourself', { exact: true }).click()
    await scene('airport', 'movie')
    assert(await run(() => jam.game.demo))
  }
  await p.waitForFunction(() => jam.sound.ready && jam.sound.ctx.state === 'running')
  await step(rehearsal ? 2.1 : 4)
  const line = await p.locator('#subtitles').textContent()
  assert.match(line, rehearsal ? /biscuit/ : /treats/)
  for (const language of ['th', 'en']) {
    await key('Escape')
    await p.getByRole('button', { name: 'Settings', exact: true }).click()
    await p.getByText(/คำบรรยายไทย/).click()
    await key('Escape')
    assert.equal(await p.locator('#copy p').last().getAttribute('lang'), language)
    await key('Escape')
    assert.equal(await p.locator('#subtitles').getAttribute('lang'), language)
    assert.equal(await run(() => jam.game.mode), 'movie')
  }
  assert.equal(await p.locator('#subtitles').textContent(), line)
  console.log('✓ Mid-scene Thai captions, pause transcript and switch back')

  await film()
  await step()
  await key('f')
  await key('q')
  await snap('terminal-watch')
  await select()
  await alert()
  await film()
  await step()
  await key('r')
  // Test the rendered rig, including the separate tracking shot. Mochi's
  // muzzle must lead his harness toward the exit, with Krit behind him.
  const facesExit = () => run(() => {
    const { mochi, krit } = jam.game.level.view
    const at = mochi.root.position.clone()
    const nose = mochi.mouth.getWorldPosition(at).z
    const harness = mochi.harness.getWorldPosition(at).z
    return nose > harness && harness > krit.root.position.z
  })
  let reached = false
  for (let i = 0; i < 19 && (await state()).mode === 'play'; i++) {
    if (await run(() => jam.game.level.rescue.state.wait)) await key('e')
    await step(0.48)
    if (!reached && await run(() => jam.game.mode === 'play' && !jam.game.level.rescue.state.next)) {
      assert(await facesExit(), 'Mochi leads toward the corridor during gameplay')
      await snap('corridor')
      reached = true
    }
  }
  assert(reached)
  await step(0.08, 6)
  assert(await facesExit(), 'Mochi keeps leading in the corridor close-up')
  await snap('corridor-film')
  await film()
  await scene('motorway', 'dark')
  await stamp('Motorway')
  await key('e')
  await film()
  await step()
  await snap('motorway')
  const a = await run(() => jam.game.level.cam.yaw)
  await p.mouse.move(344, 263)
  await p.mouse.move(440, 275, { steps: 5 })
  await step()
  assert(Math.abs((await run(() => jam.game.level.cam.yaw)) - a) > 0.2, 'mouse look with no button')
  await key('q')
  await step(0.17, 5)
  await reach('taxi', 1.14)
  await key('r')
  await step(0.96)
  assert(await run(() => jam.game.story.puppy))
  if (rehearsal) await guided('exit')
  else await reach('end')
  console.log('✓ Outbreak, pull through two crossings, bark in the dark, hover camera, rescue Mali and descend')
}
// Feed world-space vectors through the same camera-relative movement as WASD.
// Only read navigation and target positions. Movement still passes through
// the level, collision solver, leash, AI, input cooldowns and story triggers.
async function steer(x, z, dt) {
  await run(
    ([x, z, dt]) => {
      const g = jam.game
      if (g.mode !== 'play') throw Error('Expected gameplay at ' + g.id + ', got ' + g.mode)
      const yaw = g.level.cam.yaw,
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      g.time += dt
      if (g.demo) g.demoClock += dt
      g.level.update(dt, { x: x * c + z * s, z: -x * s + z * c, turn: 0 })
    },
    [x, z, dt]
  )
}
async function reach(name, limit = 0.52) {
  const q = await run((name) => {
    let s = jam.game.level.s
    if (typeof name !== 'string') return name
    const { x, z } = name === 'goal' ? s.goal[1] : name === 'krit' ? s.krit : s.plan[name]
    return { x, z }
  }, name)
  for (let i = 0; i < 116; i++) {
    const v = await run(
      ([q, limit]) => {
        const g = jam.game,
          s = g.level?.s
        if (g.mode !== 'play' || s.finished) return
        const p = s.player,
          distance = (a) => Math.hypot(a.x - p.x, a.z - p.z)
        if (distance(q) < limit) return
        const next =
          s.id === 'field'
            ? q
            : s
                .path(p, q, 0.386)
                .slice(1)
                .find((v) => distance(v) > 0.21) || q
        const d = distance(next)
        return [
          (next.x - p.x) / d,
          (next.z - p.z) / d,
          Math.max(0.06, Math.min(0.36, (d - 0.06) / (s.demo ? 5.63 : s.linked ? 4.03 : 4.78))),
        ]
      },
      [q, limit]
    )
    if (!v) return
    await steer(...v)
  }
  throw Error('Stuck approaching ' + JSON.stringify(q))
}
// Hold real keyboard inputs, including around bends. The Face control
// rotates the camera. It never places Mochi or removes a collision.
async function guided(goal) {
  await p.keyboard.down('q')
  await step(0.09, 5)
  await p.keyboard.down('w')
  const outcome = await run((goal) => {
    const g = jam.game,
      s = g.level.s
    for (let i = 0; i < 500; i++) {
      if (g.mode !== 'play' || s.finished) return 'exit'
      if (s.near?.[0] === goal) return goal
      if (goal === 'nuzzle' && Math.hypot(s.player.x - 4, s.player.z + 16) < 1.67) return goal
      jam.step(1, 0.07)
    }
    return [s.phase, s.player]
  }, goal)
  await p.keyboard.up('w')
  await p.keyboard.up('q')
  assert.deepEqual(outcome, goal, 'Hold Q and walk to ' + goal)
}
async function cross() {
  await scene('cloud', 'movie')
  await stamp('Cloud 11')
  await film()
  await step(0.08)
  await key('m')
  assert(await p.locator('#chart').isVisible())
  await key('m')
  for (const [stop, phase] of [
    ['bench', 'out'],
    ['shop', 'out'],
    ['lift', 'up'],
    ['radio', 'down'],
    ['upstairs', 'back'],
    ['bench', 'link'],
  ]) {
    if (stop === 'lift' || stop === 'bench') await key('f')
    if (!rehearsal && stop === 'radio') {
      // Borrow the prototype on the central table using normal movement.
      await reach({ x: 0.1, z: -76.52 }, 0.84)
      assert.equal(await run(() => jam.game.level.s.near?.[2]?.key), 'drone')
      await snap('workbench')
      await key('r')
      await step(0.68)
      assert.equal(await run(() => jam.game.story.gear), 'drone')
    }
    if (rehearsal && stop !== 'shop')
      await guided({ out: 'unlink', up: 'lift', down: 'radio', back: 'lift', link: 'link' }[phase])
    else await reach(stop, 1.27)
    assert(await run(() => jam.game.level.s.near), 'Missing prompt at ' + stop)
    await key('r')
    if (stop !== 'shop') await film()
    if (phase === 'link') break
    await step(0.6)
    assert.equal((await state()).phase, phase)
  }
  await scene('siam', 'movie')
  await stamp('Siam')
  assert.deepEqual(
    await run(() => {
      const a = jam.game.story
      return [a.radio, a.beacons, a.treats]
    }),
    [true, 2, 1]
  )
  await film()
  await step()
  await key('x')
  assert(await run(() => jam.game.level.s.quiet))
  await key('Space')
  assert(await run(() => jam.game.level.s.wait))
  await step(0.82)
  await key('Space')
  await key('x')
  assert(await run(() => jam.game.level.s.linked))
  await reach({ x: 0.2, z: 24 }, 0.71)
  await key('b')
  await step(0.6)
  assert.equal(await run(() => jam.game.level.s.beacon?.drone), !rehearsal)
  await snap('siam')
  await reach({ x: 1.1, z: -4 }, 0.71)
  await key('b')
  await step(0.6)
  if ((await state()).hp < 3) await key('t')
  await reach('end')
  await film()
  console.log('✓ Clinic, shop, lift, radio, whistle, Siam stealth, wait, rejoin and beacon')
  await scene('yaowarat', 'movie')
  await stamp('Yaowarat')
  await film()
  await step()
  if (rehearsal) await guided('footage')
  else await reach('end', 1.53)
  await key('r')
  await scene('memory', 'play')
  await step(1.8, 5)
  await key('r')
  await step(1.8, 5)
  await key('f')
  await snap('handoff')
  await select()
  await alert()
  await film()
  await scene('field', 'movie')
  assert(await run(() => jam.game.story.robbery))
  console.log('✓ Dashcam replay, red key and tuk-tuk ride')
}
async function city() {
  await stamp('Sanam Luang')
  await film()
  await step()
  for (let i = 0; i < (rehearsal ? 1 : 2); i++) {
    await reach('goal', 2.17)
    await key('e')
    await steer(i === 0 ? -1 : 1, 0, 1.23)
    for (
      let n = 0;
      n < 33 &&
      (await run((i) => {
        const s = jam.game.level.s
        return jam.game.mode === 'play' && s.phase === 'lure' && (s.boss.move !== 'circle' || s.bells === i)
      }, i));
      n++
    )
      await step(0.2)
  }
  assert.equal((await state()).phase, 'amulet')
  await film()
  await step(0.07)
  await key('r')
  await film()
  await step(0.54)
  assert.equal((await state()).phase, 'answer')
  await key('e')
  await film()
  assert.equal((await state()).phase, 'pack')
  for (let i = 0; i < (rehearsal ? 1 : 3); i++) {
    for (let n = 0; n < 42 && (await run(() => jam.game.level.s.boss.move !== 'brace')); n++) await step(0.19)
    await steer(i % 2 ? -1 : 1, 0, 1.15)
    for (let n = 0; n < 40 && (await run(() => !jam.game.level.s.open)); n++) await step(0.18)
    assert(await run(() => jam.game.level.s.open > 0))
    await key('e')
    await step(1.5)
  }
  assert.equal((await state()).phase, 'home')
  await film()
  await step()
  await reach('krit', 1.36)
  await key('r')
  await film()
  console.log('✓ Bell dodges, amulet, nine Keepers, pack calls and reunion')
}
async function river() {
  await scene('river', 'movie')
  await stamp('Chao Phraya')
  if (!rehearsal) {
    await film()
    await step()
  }
  for (let i = rehearsal ? 2 : 0; i < 3; i++) {
    if (i === 2) {
      await film()
      await scene('river', 'dark')
      await key('e')
      await step(0.14, 3)
      await snap('river-night')
    }
    const result = await run((i) => {
      let g = jam.game,
        { s } = g.level
      for (let n = 0; n < 102 && g.mode === 'play'; n++) {
        if (s.phase === 'find' && Math.hypot(s.player.x - s.person.x, s.player.z - s.person.z) < 2.8)
          g.level.action('paw')
        else if (!s.pilot && ['find', 'tow'].includes(s.phase)) g.level.action('paw')
        if (s.cue > 0.02 || s.closeCall > 0.21) g.level.action('bark')
        g.frame(0.39)
        if (s.saved > i && s.phase === 'find') break
      }
      return [s.saved, s.phase, s.assists, g.mode]
    }, i)
    assert.equal(result[0], i + 1)
  }
  await film()
  console.log('✓ River rescue, dark recall, timed whistle responses')
}
async function hospital() {
  await scene('arrival', 'movie')
  await stamp('Siriraj')
  await film()
  await scene('ward', 'movie')
  await film()
  await step()
  if (rehearsal) await guided('nuzzle')
  else
    for (let distance of [12, 8, 8, 12, 7]) {
      await key('f')
      await step(0.24, 3)
      await p.keyboard.down('w')
      await step(distance / 3.84)
      await p.keyboard.up('w')
    }
  assert(dist((await state()).player, { x: 4, z: -16 }) < 2)
  await key('r')
  await film()
  await film()
  await step(0.52)
  await snap('leash')
  assert.equal((await state()).phase, 'choice')
  assert(await run(() => jam.game.checkpoint.data.leash))
  const log = await run(() => jam.game.story.log)
  assert.deepEqual(
    log.map((e) => e.kind),
    ['airport', 'memory']
  )
  if (rehearsal) {
    await key('r')
    await film()
    // The demo clock is reset on completion. The photograph keeps the
    // final elapsed time visible to the presenter.
    const completed = await p.locator('#kicker').innerText()
    assert.match(completed, /Demo complete\s*\/\s*\d+:\d\d/i)
    console.log('Demo · Photograph · ' + completed)
    assert.ok(await p.locator('#options').getByText('Replay demo', { exact: true }).isVisible())
    assert.equal((await p.locator('#heading').innerText()).toLowerCase(), 'good boy.')
    assert.equal(await run(() => localStorage.getItem('gb.k9.2.save')), campaign)
    console.log(Math.round(clips) + ' seconds of film · full demo played through without Enter or N')
    await p.locator('#options').getByText('K9 Patrol', { exact: true }).click()
    await p.waitForSelector('#watch[data-screen=menu]')
    await p.locator('#watchPanel .choices button').first().click()
    await step(0.65)
    assert.equal(await run(() => jam.game.watch.session.mode), 'pitch')
    assert.equal(await run(() => localStorage.getItem('gb.k9.2.save')), campaign)
    await key('Escape')
    await p.locator('#watchPanel').getByText('Story menu', { exact: true }).click()
    assert.equal(await run(() => localStorage.getItem('gb.k9.2.save')), campaign)
    console.log('✓ Hospital photo to K9 Patrol, checkpoint unchanged')
    await p.getByText('Scent trials', { exact: true }).filter({ visible: true }).click()
    assert.equal((await p.locator('#heading').innerText()).toLowerCase(), 'scent trials')
    return
  }
  // The final answer belongs to the player even after a reload.
  await p.reload()
  await run(() => jam.stop(true))
  await p.getByText('Continue story', { exact: true }).click()
  await scene('ward', 'play')
  assert.equal((await state()).phase, 'choice')
  await key('Enter')
  await key('e')
  await step(12)
  assert.equal((await state()).phase, 'choice')
  assert(await p.locator('#pawkey').isVisible())
  assert(await run(() => jam.game.story.puppy))
  console.log('✓ Reload at the leash choice, no auto-advance or accidental skip')
  await key('r')
  await film()
  assert.equal(
    await p
      .locator('#heading')
      .innerText()
      .then((s) => s.toLowerCase()),
    'good boy.'
  )
  assert.equal(await run(() => JSON.parse(localStorage.getItem('gb.k9.2.save'))), null)
  assert(
    await p
      .locator('#copy')
      .innerText()
      .then((s) => s.includes('Mali'))
  )
  await snap('ending')
  const [photo] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Save photo' }).click(),
  ])
  assert.equal(photo.suggestedFilename(), 'Good-Boy-Bangkok.png')
  const png = await readFile(await photo.path())
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(png.readUInt32BE(16), 1400)
  assert.equal(png.readUInt32BE(20), 1207)
  assert.ok(png.length > 65000)
  console.log('✓ Downloadable family picture with Mali, 1400 × 1207')
  console.log('✓ Hospital handover, ward, player-selected leash, ending and cleared save')
}
async function sunday() {
  const checkpoint = await run(() => localStorage.getItem('gb.k9.2.save'))
  await p.getByText('Sunday walk', { exact: true }).click()
  await scene('park', 'movie')
  await film()
  await step(0.46)
  for (let n = 0; n < 3; n++) {
    await key('e')
    await step(0.27, 17)
    assert.equal((await state()).phase, 'fetch')
    await key('f')
    await reach('goal', 1.04)
    await key('r')
    assert.equal((await state()).phase, 'carry')
    if (n === 0) await snap('park')
    await key('q')
    await reach('krit', 1.4)
    await key('r')
    await step(0.27, 11)
  }
  assert.equal((await state()).mode, 'menu')
  assert.equal(await run(() => jam.game.level.s.returns), 3)
  await p.getByText('Keep playing', { exact: true }).click()
  await key('m')
  assert(await p.locator('#chart').isVisible())
  await key('m')
  assert.equal(await run(() => localStorage.getItem('gb.k9.2.save')), checkpoint)
  await key('Escape')
  await p.getByText('Title', { exact: true }).filter({ visible: true }).click()
  console.log('✓ Lumphini free walk, three fetches, map and no story checkpoint changes')
}
async function retry() {
  await p.getByText('Chapters', { exact: true }).filter({ visible: true }).click()
  await p.locator('#options button').filter({ hasText: 'Suvarnabhumi' }).click()
  await scene('airport', 'movie')
  await key('Enter')
  await key('f')
  await step(2.12, 32)
  assert.equal((await state()).mode, 'menu')
  const target = await run(() => jam.game.level.s.answer)
  await p.locator('#options').getByText('Retry', { exact: true }).click()
  await scene('airport', 'play')
  assert.equal(await run(() => jam.game.level.s.answer), target)
  await key('Escape')
  await p.getByText('Title', { exact: true }).click()
  await p.reload()
  await run(() => jam.stop(true))
  await p.getByText('Continue story', { exact: true }).click()
  await scene('airport', 'movie')
  assert.equal(await run(() => jam.game.level.s.answer), target)
  await key('v')
  assert(await run(() => jam.sound.muted))
  await key('v')
  assert(!(await run(() => jam.sound.muted)))
  console.log('✓ Failure, retry, consistent seed, reload, continue and sound toggle')
}
async function quietEnding() {
  // Try the no-rescue ending on the compact low-motion, low-graphics layout.
  await p.getByText('Title', { exact: true }).filter({ visible: true }).click()
  await p.setViewportSize({ width: 568, height: 320 })
  await p.click('#settings')
  for (const option of ['คำบรรยายไทย', 'Reduced motion', 'Relaxed', 'Graphics']) {
    const button = p.locator('#options button').filter({ hasText: option })
    if (!/on$|low$/i.test(await button.innerText())) await button.click()
  }
  await key('Escape')
  await p.click('#select')
  await p.locator('#options button').filter({ hasText: 'Siriraj' }).click()
  await scene('ward', 'movie')
  await step(3.7)
  assert.equal(await p.locator('#subtitles').getAttribute('lang'), 'th')
  await film()
  await step(0.016)
  if (rehearsal) await guided('nuzzle')
  else
    for (let distance of [12, 8, 8, 12, 7]) {
      await key('f')
      await step(0.25, 6)
      await p.keyboard.down('w')
      await step(distance / 3.84)
      await p.keyboard.up('w')
    }
  assert(dist((await state()).player, { x: 4, z: -16 }) < 2)
  await key('r')
  await film()
  await film()
  await step(0.12)
  assert.equal((await state()).phase, 'choice')
  await p.click('#pawkey')
  await film()
  const caption = await p.locator('#picture canvas').getAttribute('aria-label')
  assert.match(caption, /Krit kneels beside Mochi/)
  assert.doesNotMatch(caption, /Mali/)
  assert.match(await p.locator('#copy').innerText(), /[ก-๙]/)
  await snap('second-ending')
  await p.getByText('Next · Infinite Corridor', { exact: true }).click()
  await scene('campus', 'movie')
  await film()
  await step(0.13)
  assert.equal((await state()).phase, 'hall')
  await p.keyboard.down('w')
  await step(0.42, 3)
  await p.keyboard.up('w')
  await key('e')
  await film()
  assert.equal(await p.locator('#heading').textContent(), 'Long walk?')
  await p.getByText('Back to Bangkok', { exact: true }).click()
  console.log('✓ Compact screen, reduced motion, Thai ending and portrait without Mali')
}
async function trials() {
  await key('Escape')
  await p.locator('#options button').filter({ hasText: 'Title' }).click()
  const progress = await run(() => localStorage.getItem('gb.k9.2.save'))
  await p.locator('#trials').click()
  await p.getByText('All three', { exact: true }).click()
  for (let [id, count] of [
    ['airport', 15],
    ['memory', 16],
    ['pier', 24],
  ]) {
    await p.getByText('Start trial', { exact: true }).click()
    await scene(id, 'play')
    assert.equal(await run(() => jam.game.level.s.crowd.length), count)
    if (id === 'memory') {
      await step(1.8, 5)
    }
    await key('f')
    if (id === 'airport') {
      await key('q')
      await key('Escape')
      await p.getByRole('button', { name: 'Retry checkpoint' }).click()
      await scene('airport', 'play')
      assert.equal(await run(() => jam.game.trial.faults), 1)
      await key('f')
      await key('q')
    }
    await select()
    if (id === 'pier') await step(0.08, 48)
    await key('e')
    await step(0.13, 31)
    assert.equal((await state()).mode, 'menu')
    if (id !== 'pier') await p.getByText('Next trial', { exact: true }).click()
  }
  assert(await run(() => JSON.parse(localStorage.getItem('gb.k9.1.times')).all >= 5000))
  assert.equal(await run(() => localStorage.getItem('gb.k9.2.save')), progress)
  console.log('✓ All three optional trials without overwriting the saved story')
}
try {
  if (!process.env.STORY && !rehearsal) {
    await offline()
    await stageDemo()
  }
  await start()
  await cross()
  await city()
  await river()
  await hospital()
  if (!rehearsal) {
    await sunday()
    await retry()
    await trials()
    await quietEnding()
  }
  assert.deepEqual(problems, [])
  console.log('Passed · no uncaught page errors or network requests')
} catch (e) {
  await p?.screenshot({ path: dir + '/failed.jpg', quality: 91 }).catch(() => {})
  console.error(await state().catch(() => null))
  throw e
} finally {
  await browser.close()
}
