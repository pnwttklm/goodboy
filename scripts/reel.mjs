// A short edited pitch reel. Only this development page exposes a game clock.
// Feed Chromium screenshots to WebCodecs so HUD, subtitles and 3D frames match.
import { build as bundle } from 'esbuild'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from './build.mjs'

const small = !!process.env.STORYBOARD,
  thai = process.argv.includes('--thai')
const width = 1280,
  height = 720,
  frequency = small ? 4 : 24
const path = thai ? 'qa/reel-th' : 'qa/reel',
  pageFile = path + '/stage.html'
const out = small
  ? path + '/proof.mp4'
  : thai
    ? 'release/Good-Boy-Teaser-TH.mp4'
    : 'release/Good-Boy-Teaser.mp4'
await mkdir(path, { recursive: true })
await mkdir('release', { recursive: true })
await writeFile(pageFile, await build(true))
const codec = await bundle({
  entryPoints: ['scripts/reel-codec.js'],
  format: 'iife',
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width, height } })
  const run = (fn, data) => p.evaluate(fn, data)
  const captures = [],
    errors = []
  p.on('pageerror', (err) => {
    console.error(err)
    errors.push(err.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 300))
  })
  await p.exposeFunction('saveBlock', (str) => captures.push(Buffer.from(str, 'base64')))
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(pageFile).href)
  await p.addScriptTag({ content: codec.outputFiles[0].text })
  await p.addStyleTag({
    content:
      '#skip,#tools,#fade{display:none!important} *{transition:none!important} #title #chapters,#title #select,#title #trials,#title #begin,#links{display:none!important} #main{top:49%} #main p{max-width:31em}',
  })
  await run(
    async (config) => {
      jam.game.options.thai = config.thai
      jam.game.preferences()
      await document.fonts.ready
      reel.init(config)
    },
    { width, height, frequency, thai }
  )
  const cd = await p.context().newCDPSession(p)
  const start = async (id, data = {}) =>
    run(
      async ([id, data]) => {
        const g = jam.game
        reel.cue('ambience', id)
        await g.enter(id, data)
        if (g.mode === 'menu') throw Error(document.getElementById('copy').innerText)
      },
      [id, data]
    )
  const skip = () =>
    run(() => {
      jam.game.skip()
      jam.step(1)
    })
  const cut = async (t) =>
    run((t) => {
      const g = jam.game
      if (!g.movieData) throw Error('Missing shot ' + g.id + ' / ' + g.mode)
      g.movieData.time = Math.max(0, t - 0.27)
      const fx = g.fx
      g.fx = () => {}
      jam.step(6, 0.045)
      g.fx = fx
    }, t)
  const cue = (type, name) => run(([t, n]) => reel.cue(t, n), [type, name])
  const music = (name) => cue('music', name)
  const act = (name) =>
    run((key) => {
      const g = jam.game,
        s = g.level.s
      if (key === 'pick') s.lock(s.answer)
      else if (key === 'answer') g.answer()
      else g.level.action(key, { x: 0, z: 0, turn: 0 })
    }, name)
  let frame = 0,
    part = 0
  // X and Z are ordinary stick positions, including the two steering axes.
  async function take(name, sec, x = 0, z = 0) {
    const count = Math.round(sec * frequency)
    const prefix = String(++part).padStart(2, '0') + '-' + name
    console.log((frame / frequency).toFixed(1) + ' · ' + prefix)
    for (let j = 0; j < count; j++, frame++) {
      await run(
        ([x, z, dt, fade]) => {
          if (fade !== null) document.body.style.filter = 'brightness(' + fade + ')'
          const g = jam.game
          if (g.mode === 'menu') throw Error('Capture stopped in menu at ' + g.id)
          if (g.mode === 'play' && (x || z)) {
            g.time += dt
            g.level.update(dt, { x, z, turn: 0 })
          } else jam.step(1, dt)
        },
        [
          x,
          z,
          1 / frequency,
          name === 'title'
            ? Math.min(1, Math.max(0, (count - 1 - j) / frequency / 0.84), j / frequency / 0.46)
            : null,
        ]
      )
      const { data } = await cd.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94,
        fromSurface: true,
        optimizeForSpeed: true,
      })
      if (j === Math.floor(count * 0.52))
        await writeFile(path + '/' + prefix + '.jpg', Buffer.from(data, 'base64'))
      await run((data) => reel.frame(data), data)
      if (errors.length) throw Error(errors.join('\n'))
    }
  }
  const stage = (type, value) =>
    run(
      ([name, value]) => {
        const { s } = jam.game.level
        if (name === 'radio') {
          s.wait = true
          s.story.radio = true
          s.phase = 'down'
        }
        if (name === 'link') {
          s.wait = false
          s.story.radio = true
        }
        if (name === 'shield') s.phase = 'amulet'
        if (name === 'keepers') s.phase = 'answer'
        s.emit(name, value)
      },
      [type, value]
    )
  const resumePlay = () =>
    run(() => {
      const g = jam.game
      for (let i = 0; i < 24 && g.mode === 'play'; i++) jam.step(1, 0.2)
      if (g.mode !== 'movie') throw Error('Expected a film at ' + g.id)
    })
  await music('shift')
  await start('airport')
  await take('morning', 1.54)
  await cut(4.94)
  await take('biscuit', 3.71)
  await take('whistle', 2.81)
  await skip()
  await act('sense')
  await take('gold', 0.56)
  await act('listen')
  await take('clicks', 1.1)
  await act('pick')
  await take('alert', 0.4)
  await act('bark')
  await take('run', 1.21)
  await resumePlay()
  await cut(5.27)
  await music('quiet')
  await take('case', 2.43)
  await take('eyes', 3.12)
  await skip()
  await music('chase')
  await act('paw')
  await take('pull', 1.53, -0.68, 0)
  await act('bark')
  await take('clear', 1.13, 0.66, 0)
  await music('silence')
  await start('motorway')
  await cue('hush', true)
  await take('are-you-there', 2.51)
  await cue('hush', false)
  await act('answer')
  await cut(5.48)
  await music('quiet')
  await take('lead', 2.3)
  await take('your-way', 1.01)
  await skip()
  await music('chase')
  await take('highway', 2.12, 0, -1)
  await start('cloud')
  await music('shift')
  await take('cloud-eleven', 1.91)
  await skip()
  await run(() => {
    const s = jam.game.level.s
    s.wait = true
    s.ride(true)
    jam.step(2)
  })
  await act('sense')
  await take('jam-room', 1.58, 0, -1)
  await stage('radio')
  await take('fah', 2.9)
  await skip()
  await stage('link')
  await music('home')
  await take('answer-radio', 2.46)
  await cut(12.41)
  await take('train', 2.97)
  await cut(16.84)
  await take('park-window', 2.86)
  await start('siam')
  await music('quiet')
  await cut(3.48)
  await take('sound', 2.56)
  await take('poster', 1.58)
  await skip()
  await music('chase')
  await take('plaza', 1.44, 0, -1)
  await act('beacon')
  await take('beacon', 2.34, 0.16, -1)
  await start('yaowarat')
  await music('neon')
  await take('yaowarat', 2.34)
  await cut(5.11)
  await take('dao', 3.26)
  await start('memory', { yaowarat: true })
  await run(() => jam.step(2, 0.23))
  await take('key', 2.93)
  await run(() => jam.step(9, 0.43))
  await act('sense')
  await take('remember', 0.81)
  await act('pick')
  await act('bark')
  await resumePlay()
  await cut(7.62)
  await take('tuk-tuk', 2.64)
  await start('field')
  await music('yak')
  await cut(2.75)
  await take('champion', 3.28)
  await skip()
  await run(() => {
    const s = jam.game.level.s
    Object.assign(s.player, { x: 4.83, z: 9.01 })
    jam.step(3, 0.04)
  })
  await act('bark')
  await take('bell', 1.13)
  await act('dash')
  await take('dodge', 1.69, -1, 0)
  await stage('shield')
  await music('silence')
  await cut(3.22)
  await take('shield', 2.08)
  await cut(6.8)
  await take('charm', 2.09)
  await skip()
  await act('paw')
  await take('bow', 1.86)
  await skip()
  await music('keepers')
  await act('bark')
  await take('one-bark', 1.78)
  await take('royal-gate', 2.24)
  await take('nine-dogs', 3.12)
  await start('river')
  await music('river')
  await take('ferry', 2.06)
  await skip()
  await act('paw')
  await take('swim', 2.16)
  await start('river', { saved: 2 })
  await cut(2.62)
  await music('chase')
  await take('overboard', 4.24)
  await music('silence')
  await cue('hush', true)
  await take('two-notes', 1.71)
  await act('answer')
  await cue('hush', false)
  await act('paw')
  await take('storm', 2.55)
  await start('arrival')
  await music('quiet')
  await take('siriraj', 2.4)
  await cut(8.53)
  await take('open-door', 2.91)
  await start('ward')
  await skip()
  await run(() => Object.assign(jam.game.level.s.player, { x: 4.42, z: -15.93 }))
  await act('paw')
  await skip()
  await music('home')
  await cut(8.91)
  await take('eyes-open', 3.36)
  await skip()
  await act('paw')
  await cut(8.87)
  await take('other-half', 3.81)
  await start('park')
  await cut(4.78)
  await take('sunday', 2.65)
  await start('campus')
  await cut(6.5)
  await take('dome', 3.38)
  await skip()
  await act('bark')
  await take('corridor', 3.72)
  await run(() => {
    jam.game.home()
    document.documentElement.style.background = '#000'
    const line = document.querySelector('#main p')
    if (jam.game.options.thai) {
      line.innerHTML = 'โลกกำลังจะแตกสลาย<br>โลกทั้งใบของคุณอยู่ที่ปลายสายจูงอีกด้าน'
      line.style.font = '700 20px/1.55 "Noto Sans Thai"'
      line.lang = 'th'
    } else line.innerHTML = 'The world is ending.<br>Yours is holding the other end of the leash.'
    reel.cue('fx', 'whistle')
  })
  await take('title', 3.66)
  const summary = await run(() => reel.done())
  console.log(summary)
  if (errors.length || Math.abs(summary.duration - summary.mix.at(-1)) > 0.1)
    throw Error('Check the encoded soundtrack.')
  await writeFile(out, Buffer.concat(captures))
  console.log(out)
} finally {
  await browser.close()
}
