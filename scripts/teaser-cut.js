// The same camera, actors, lighting and effects as the campaign. Render
// straight from WebGL into the master before the browser clears the buffer.
import './reel-codec.js'
import { random } from '../src/math.js'
import { Radio, voiceBank } from '../src/patrol/radio.js'
import narration from './teaser.bin'
import artwork from '../src/assets/cover-v2.webp'
import grit from '../src/assets/grit.png'

const speech = [
  [0.28, 'biscuit', 'ตอนนี้ครึ่งชิ้น ถึงบ้านแล้วค่อยกินอีกครึ่งนะ'],
  [5.99, 'eyes', 'โมจิ พี่มองไม่เห็น!'],
  [9.03, 'lead', 'เขาเคยนำทางให้เธอ คราวนี้ถึงตาเธอแล้ว'],
  [12.49, 'flare', 'พวกมันตามเสียงมา ใช้พลุไฟสีแดง!'],
  [21.27, 'cry', 'โมจิ!'],
  [23.12, 'far', 'เธอจะไปได้ไกลแค่ไหน…'],
  [24.94, 'world', 'เพื่อช่วยโลกทั้งใบของเธอ'],
]
const unit = (n) => Math.min(1, Math.max(0, n))
const picture = async (src) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
function card(cover, texture) {
  // Freeze on the same illustrated skyline as the game's title screen.
  const poster = document.createElement('canvas')
  poster.width = 1920
  poster.height = 1080
  const c = poster.getContext('2d')
  c.fillStyle = '#fff4db'
  c.font = '226px Head'
  c.letterSpacing = '-4px'
  c.fillText('GOOD BOY', 118, 578, 910)
  c.globalCompositeOperation = 'destination-in'
  c.fillStyle = c.createPattern(texture, 'repeat')
  c.fillRect(0, 0, 1920, 1080)
  c.globalCompositeOperation = 'destination-over'
  const veil = c.createLinearGradient(0, 0, 1390, 0)
  veil.addColorStop(0, '#060c11f0')
  veil.addColorStop(0.54, '#090e13b9')
  veil.addColorStop(1, '#09101600')
  c.fillStyle = veil
  c.fillRect(0, 0, 1920, 1080)
  const scale = Math.max(1920 / cover.width, 1080 / cover.height)
  const w = scale * cover.width,
    h = scale * cover.height
  c.drawImage(cover, (1920 - w) / 2, (1080 - h) / 2, w, h)
  c.globalCompositeOperation = 'source-over'
  c.letterSpacing = '7px'
  c.font = '41px Label'
  c.fillStyle = '#ffbd64'
  c.fillText('THE OTHER END OF THE LEASH', 129, 650)
  c.font = '23px Mono'
  c.letterSpacing = '4px'
  c.fillStyle = '#ffe9c8'
  c.fillText('TEAM INFINITE CORRIDOR', 130, 863)
  return poster
}

window.makeTeaser = async function makeTeaser(config) {
  const { width, height, frequency: fps, thai } = config
  const { jam, reel } = window
  const g = jam.game
  const bank = voiceBank(narration)
  reel.radio = (sound) => new Radio(sound, bank)
  reel.init(config)
  g.options.quality = 'native'
  g.preferences()
  const [cover, texture] = await Promise.all([
    picture(artwork),
    picture(grit),
    ...['226px Head', '41px Label', '23px Mono', '43px Bold'].map((s) => document.fonts.load(s)),
    document.fonts.load('700 44px "Noto Sans Thai"', 'โมจิ'),
  ])
  const title = card(cover, texture)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.scale(width / 1920, height / 1080)
  const vignette = ctx.createRadialGradient(960, 500, 370, 960, 512, 1140)
  vignette.addColorStop(0, 'rgba(3,8,12,0)')
  vignette.addColorStop(1, 'rgba(2,5,12,0.39)')
  const lower = ctx.createLinearGradient(0, 744, 0, 1012)
  lower.addColorStop(0, 'transparent')
  lower.addColorStop(1, '#03080bc2')
  const lines = speech.map(([at, key, th]) => {
    const clip = bank(key)
    const start = Math.round(at * fps) / fps
    return {
      start,
      end: start + Math.max(1, clip.duration + 0.2),
      key,
      words: thai ? th : key === 'world' ? 'to save your whole world?' : clip.words,
    }
  })
  let frame = 0,
    number = 0,
    speaking = 0,
    live = false
  const cue = (name, key, pan) => reel.cue(name, key, pan)
  const fx = (key, pan) => cue('fx', key, pan)
  const music = (part) => cue('music', part)
  g.fx = (key, pan) => {
    if (live && !['growl', 'rasp', 'snarl'].includes(key)) fx(key, pan)
  }
  const move = (x = 0, z = 0) => ({ x, z, turn: 0 })
  const act = (action, x, z) => g.level.action(action, move(x, z))
  async function scene(id, data = {}) {
    await g.enter(id, data)
    if (g.mode === 'menu') throw Error('Could not load ' + id)
    cue('ambience', id)
    cue('play', 0, 0)
  }
  // Allow procedural limbs, fog and lights to settle before each in-point.
  function seek(t) {
    if (g.mode !== 'movie') throw Error('Missing film in ' + g.id)
    g.movieData.time = Math.max(0, t - 0.3)
    jam.step(6, Math.min(t, 0.3) / 6)
  }
  function skip() {
    g.skip()
    jam.step()
  }
  const drive = (dx, dz) => (dt) => {
    g.time += dt
    g.level.update(dt, move(dx, dz))
  }
  function expose(color, alpha) {
    if (alpha <= 0) return
    ctx.globalAlpha = unit(alpha)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1920, 1080)
    ctx.globalAlpha = 1
  }
  function compose(t, poster) {
    const line = lines[speaking]
    if (line && frame === Math.round(line.start * fps)) {
      cue('voice', line.key)
      speaking++
    }
    ctx.drawImage(poster ? title : document.querySelector('#view canvas'), 0, 0, 1920, 1080)
    expose(vignette, 0.88)
    expose('#ffefcc', 0.7 - Math.abs(t - 5.56) * 6)
    expose('#041016', 0.89 - Math.abs(t - 7.69) * 3)
    expose('#03060a', 1 - Math.abs(t - 22.76) * 4)
    const sub = lines[speaking - 1]
    if (sub && t <= sub.end) {
      expose(lower, 0.96)
      ctx.save()
      ctx.globalAlpha = unit((sub.end - t) / 0.09)
      ctx.textAlign = 'center'
      ctx.font = thai ? '700 45px "Noto Sans Thai"' : '46px Bold'
      ctx.fillStyle = '#fff8e9'
      ctx.shadowColor = '#000'
      ctx.shadowBlur = 6
      ctx.shadowOffsetY = 3
      ctx.fillText(sub.words, 960, 951, 1610)
      ctx.restore()
    }
    ctx.fillStyle = '#030608'
    ctx.fillRect(0, 0, 1920, 63)
    ctx.fillRect(0, 1017, 1920, 63)
    expose('#020507', Math.max(1 - t * 6, 1 - (30 - t) * 2.2))
  }
  async function shot(name, until, update, rate = 1) {
    const start = frame,
      end = Math.round(until * fps)
    const label = String(++number).padStart(2, '0') + '-' + name
    console.log('SHOT', label, (start / fps).toFixed(2), g.mode)
    live = true
    for (; frame < end; frame++) {
      const dt = rate / fps
      if (update) update(dt, (frame - start) / fps)
      else if (name !== 'title') jam.step(1, dt)
      if (['menu', 'loading'].includes(g.mode)) throw Error('Invalid shot in ' + label)
      compose(frame / fps, name === 'title')
      await reel.frame(canvas, start === frame)
      if (frame === Math.floor((start + end) / 2))
        await window.saveStill(label, canvas.toDataURL('image/jpeg', 0.91).split(',')[1])
    }
    live = false
  }
  // A promise, a familiar whistle, then a single broken vial.
  await scene('airport')
  cue('scoreGain', 2.1)
  music('shift')
  seek(4.74)
  await shot('promise', 2.83)
  seek(8.53)
  await shot('whistle', 3.9)
  skip()
  const search = g.level.s
  act('sense')
  act('listen')
  search.lock(search.answer)
  act('bark')
  for (let i = 0; i < 40 && g.mode === 'play'; i++) jam.step(1, 0.13)
  seek(5.11)
  music('silence')
  fx('double')
  fx('pulse')
  await shot('case', 5.57)
  fx('fieldCut')
  fx('glass')
  fx('hiss')
  seek(7.74)
  await shot('cloud', 7.73)
  seek(14.68)
  cue('scoreGain', 2.02)
  music('patrol')
  cue('play', 0.45, 0)
  fx('bark')
  await shot('stampede', 8.5)
  skip()
  act('paw')
  while (g.mode === 'play' && g.level.rescue.state.t < 10) {
    if (g.level.rescue.state.wait) act('bark')
    jam.step(1, 0.09)
  }
  seek(0.06)
  cue('play', 0.68, 1.9)
  fx('lead')
  await shot('corridor', 9.9)
  await scene('motorway')
  g.answer()
  skip()
  fx('tyres', 0.3)
  cue('play', 0.7, 3)
  await shot('highway', 11.19, drive(0, -1))
  await scene('cloud')
  seek(0.55)
  await shot('bangkok', 12.32)

  // Throw the actual flare. The crowd turns on its own at the landing.
  await scene('siam')
  seek(4.5)
  cue('play', 0.55, 0)
  fx('clack', -0.4)
  await shot('infected', 13.67)
  skip()
  for (let i = 0; i < 18; i++) drive(0, -1)(0.066)
  act('beacon')
  if (!g.level.s.beacon) throw Error('Paragon flare did not launch')
  cue('play', 0.82, 4)
  cue('scoreGain', 2.5)
  fx('flareCast', 0.32)
  const runPast = drive(0.08, -1)
  await shot('cast', 14.33, runPast)
  // Cut along the throw, staying in the same simulation as the wide shot.
  const {
    view,
    s: { beacon },
  } = g.level
  const dx = beacon.from.x - beacon.x,
    dz = beacon.from.z - beacon.z
  const range = Math.hypot(dx, dz)
  await shot('red-flare', 15.59, (dt, elapsed) => {
    runPast(dt)
    const back = (3.55 - elapsed * 0.54) / range
    view.frame(
      [beacon.x + dx * back, 0.65 - elapsed * 0.18, beacon.z + dz * back],
      [beacon.x - 0.73, 0.68, beacon.z - 0.29],
      48
    )
    view.render(false)
  })
  await scene('yaowarat')
  seek(4.95)
  cue('play', 1, 0)
  fx('fieldCut')
  await shot('neon', 16.8)
  await scene('field')
  cue('play', 1, 0)
  cue('scoreGain', 2.7)
  seek(4.16)
  fx('countIn')
  await shot('muay-kai', 18.07, null, 1.3)
  skip()
  const field = g.level.s
  Object.assign(field.player, { x: 4.83, z: 9.01 })
  jam.step(3, 0.04)
  act('bark')
  fx('bell', 0.1)
  await shot('bell', 18.83, null, 1.4)
  act('dash', -1, 0)
  fx('rush', -0.33)
  await shot('dodge', 19.86, drive(-1, 0), 1.2)
  field.phase = 'answer'
  field.emit('keepers')
  seek(4.35)
  fx('palaceDoor')
  fx('chorus')
  await shot('pack', 21.1, null, 1.66)

  // Leave the answer to the player.
  await scene('river', { saved: 2 })
  music('silence')
  seek(3.13)
  fx('thunder')
  await shot('fall', 22.76)
  g.skip()
  g.answer()
  act('paw')
  cue('scoreGain', 2)
  music('quiet')
  cue('play', 0.44, 1.3)
  await shot('swim', 24.77)
  await scene('field')
  skip()
  g.level.s.phase = 'amulet'
  g.level.s.emit('shield')
  seek(6.72)
  fx('breath')
  await shot('touch', 26.95, null, 0.89)
  cue('play', 0, 0)
  cue('hush', true)
  cue('scoreGain', 2.4)
  music('home')
  fx('countIn')
  await shot('title', 28.23)
  fx('whistle')
  await shot('title', 30)
  if (frame !== fps * 30 || speaking !== lines.length) throw Error('Incomplete edit')
  // Match synthesized room tone and percussion across caption languages.
  const savedRandom = Math.random
  try {
    Math.random = random(6238)
    return { ...(await reel.done()), lines }
  } finally {
    Math.random = savedRandom
  }
}
