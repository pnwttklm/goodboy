import { $, hide, text, html, caption, resetHud } from './ui.js'
import { dialogue } from './dialogue.js'
import { prepareCast } from './cast.js'
import { quality, monitor, disposeScene, resolution } from './surface.js'
import { lightSet, bouncedLight } from './light.js'
import { inputs } from './input.js'
import { Sound } from './sound.js'
import { speechCue, speechTick } from './people.js'
import { Score } from './score.js'
import { searchScene } from './search/play.js'
import { NextDistrict } from './route/ahead.js'
import { districtScene } from './route/journey.js'
import { riverScene } from './river.js'
import { trialMenu, trialWon } from './trials.js'
import { Patrol } from './patrol/patrol.js'
import { download } from './photo.js'
import { admission } from './hospital.js'
import { wardScene } from './ward.js'
import { campusScene } from './route/campus.js'
import { Presenter, chapterOf } from './director.js'
import { editFilm } from './demo.js'
import { sunday } from './route/park.js'
const chapters = {
  airport: ['00', 'Suvarnabhumi', searchScene],
  motorway: ['00', 'The last exit', districtScene],
  cloud: ['01', 'Cloud 11', districtScene],
  siam: ['02', 'Siam Paragon', districtScene],
  yaowarat: ['03', 'Yaowarat', districtScene],
  memory: ['03', 'The handoff', searchScene],
  field: ['04', 'Sanam Luang', districtScene],
  river: ['05', 'Chao Phraya', riverScene],
  arrival: ['06', 'Wang Lang', admission],
  ward: ['06', 'Siriraj', wardScene],
  campus: ['07', 'Infinite Corridor', campusScene],
  park: ['+', 'Sunday walk', sunday],
  pier: ['K9', 'One bark', searchScene],
}
const stops = Object.keys(chapters).filter(
  (id) => id !== 'pier' && id !== 'memory' && id !== 'arrival' && id !== 'park'
)
const allStops = [...stops, 'park']
// Approximate standalone rehearsal times, in seconds. Continuous mode
// quickens longer walks and stops at the family portrait.
const chapterSeconds = {
  airport: 33, motorway: 20, cloud: 66, siam: 23, yaowarat: 31,
  field: 46, river: 25, ward: 47, campus: 25, park: 19,
}
const durationLabel = (seconds) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const fresh = () => ({
  seed: crypto.getRandomValues(new Uint32Array(1))[0],
  puppy: false,
  tugs: 0,
  aid: false,
  robbery: false,
  assists: 0,
  bumps: 0,
  retries: 0,
  log: [],
})
function get(k) {
  try {
    return JSON.parse(localStorage.getItem((k === 'save' ? 'gb.k9.2.' : 'gb.k9.1.') + k))
  } catch {
    return null
  }
}
function save(k, data) {
  try {
    localStorage.setItem((k === 'save' ? 'gb.k9.2.' : 'gb.k9.1.') + k, JSON.stringify(data))
  } catch {}
}
let progress = get('save')
if (!chapters[progress?.id] || progress?.id === 'park' || !Array.isArray(progress?.story?.log)) progress = null
const options = {
  muted: false,
  score: true,
  reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
  relaxed: false,
  quality: 'auto',
  bounce: true,
  ...get('options'),
}
const sound = new Sound(),
  music = new Score(sound)
const nextFrame = () => new Promise((r) => requestAnimationFrame(r))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let prev = 0,
  manual = false
const defaultHelp =
  '<p>Use <b>WASD</b> or the stick to move. Move the mouse to look or drag on touch. L toggles continuous mouse capture.  Tap the gold diamond to face the route. Hold <b>Q</b> or Face as you walk to follow its turns. Press <b>M</b> for a map where available.</p><div class="keylist"><p><b>E</b> Bark</p><p><b>F</b> Scent</p><p><b>R</b> Interact</p><p><b>Shift</b> Dash</p><p><b>Space</b> Wait or call</p><p><b>V</b> Mute</p><p><b>Esc</b> Pause</p><p><b>Enter</b> Skip film</p></div><p>In crowds, tap a person or cycle targets with Tab. Actions and instructions change with the scene.</p>'
class Journey {
  constructor() {
    this.mode = 'title'
    this.options = options
    this.story = fresh()
    this.time = 0
    this.input = inputs(this)
    this.sayUntil = 0
    this.level = null
    this.history = []
    this.menuFrom = 'title'
    for (let i = 0; i < 49; i++) {
      const e = document.createElement('i')
      e.style.cssText =
        'left:' +
        Math.random() * 99 +
        '%;bottom:' +
        Math.random() * 56 +
        '%;animation-duration:' +
        (5 + Math.random() * 7) +
        's;animation-delay:-' +
        Math.random() * 10 +
        's'
      $('embers').append(e)
    }
    $('sound').onclick = () => {
      options.muted = !options.muted
      this.preferences()
      if (!options.muted) {
        sound.unlock()
        sound.play('lock')
      }
      $('sound').blur()
    }
    $('expand').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen().catch(() => {})
      $('expand').blur()
    }
    $('begin').onclick = () => (progress ? this.load(progress) : this.newGame())
    $('showcase').onclick = () => this.pitch()
    $('toggleAuto').onclick = () => this.toggleAuto()
    $('stageClock').onclick = () => this.advanceDemo()
    $('select').onclick = () => this.chapters()
    $('trials').onclick = () => this.trials()
    $('patrol').onclick = () => this.patrol()
    $('pause').onclick = () => this.pause()
    $('help').onclick = () => this.help()
    $('credits').onclick = () => this.credits()
    $('settings').onclick = () => this.settings()
    $('skip').onclick = () => this.skip()
    $('answer').onclick = () => this.answer()
    this.preferences()
    this.home()
    if (document.body.dataset.start === 'patrol' || location.hash === '#patrol') this.patrol(false)
  }
  preferences() {
    quality(options.quality)
    bouncedLight(options.bounce)
    music.enabled = options.score
    sound.mute(options.muted)
    document.body.classList.toggle('lowmotion', !!options.reduced)
    const thai = !!options.thai
    if (document.body.classList.contains('thai') !== thai) {
      document.body.classList.toggle('thai', thai)
      for (const id of ['subtitles', 'talk', 'recall']) if ($(id).dataset.line) caption(id, $(id).dataset.line)
    }
    $('sound').setAttribute('aria-label', options.muted ? 'Unmute' : 'Mute')
    $('sound')
      .querySelector('use')
      .setAttribute('href', options.muted ? '#off' : '#vol')
    save('options', options)
  }
  // The session owns the clock, chapter boundary and save guard. Only
  // expose a presenter to the input and HUD layers while it is driving.
  get demo() {
    return !!this.demoDriver
  }
  setPresenter(driver = null) {
    this.presenter = driver
    document.body.classList.toggle('presenting', !!driver)
    text('demoMode', driver ? 'Auto' : 'You')
    text('handoffLabel', driver ? 'Take control' : 'Resume demo')
    if (this.mode === 'dark' && this.answerTitle)
      text('answer', driver ? this.answerTitle.replace(/^E\s*·\s*/, '') : this.answerTitle)
    text('showCue', '')
    hide('showCue')
    this.input.clear()
  }
  toggleAuto() {
    if (!this.demo || !['play', 'movie', 'dark'].includes(this.mode)) return
    $('toggleAuto').blur()
    if (this.presenter) {
      this.demoDriver.fullFilms = true
      if (this.mode === 'movie') this.movieData.expand?.()
      if (this.id === 'river' && this.level.s) this.level.s.pilot = false
      this.setPresenter()
    } else {
      this.demoDriver.rejoin(this.demoClock)
      this.setPresenter(this.demoDriver)
    }
  }
  clearDemo() {
    this.ahead?.release()
    this.ahead = null
    this.demoDriver = null
    this.setPresenter()
    this.demoClock = 0
    hide('demoBar')
  }
  pitch() {
    this.menuFrom = 'title'
    this.panel(
      'Team Infinite Corridor   /   Pitch mode',
      'Watch the story',
      '<p>Mochi plays live from the airport to Siriraj in about 4½ minutes. Your story checkpoint stays intact.</p><p><b>H</b> Take control or resume the demo at any time<br><b>Enter</b> Skip film  ·  <b>N</b> Skip chapter  ·  <b>Esc</b> Pause</p>',
      [
        ['Start demo', () => this.show('airport')],
        ['Start at Cloud 11', () => this.show('cloud')],
        ['Chapters', () => this.chapters(false, () => this.pitch())],
        ['Play demo yourself', () => this.show('airport', false, false)],
        ['Back', () => this.home()],
      ],
      () => this.home()
    )
  }
  show(id, single = false, automatic = true) {
    this.newGame(id === 'ward' ? 'arrival' : id, { single: single ? id : null, automatic })
  }
  nextDemo() {
    const next = allStops[allStops.indexOf(chapterOf(this.id)) + 1]
    return !this.demoDriver.single && next === 'campus' ? null : next
  }
  advanceDemo() {
    if (!this.demo || !['play', 'movie', 'dark'].includes(this.mode)) return
    const id = this.nextDemo()
    if (this.mode === 'dark') sound.hush(false)
    if (!id) return this.endShow()
    if (this.demoDriver.single) return this.show(id, true, !!this.presenter)
    this.enter(id === 'ward' ? 'arrival' : id, id === 'river' ? { saved: 2 } : {})
  }
  endShow() {
    const id = chapterOf(this.id)
    const next = this.nextDemo()
    const automatic = !!this.presenter
    const single = this.demoDriver.single
    const clock = durationLabel(this.demoClock)
    this.clearDemo()
    this.menuFrom = 'title'
    this.panel(
      (single ? 'Chapter demo' : 'Story demo') + '   /   ' + clock,
      chapters[id][1],
      '<p>Demo complete. Your story checkpoint is unchanged.</p>',
      [
        ...(next ? [['Next demo · ' + chapters[next][1], () => this.show(next, true)]] : []),
        ['Replay demo', () => this.show(single || 'airport', !!single, automatic)],
        ['Play chapter', () => this.newGame(id)],
        ['Chapters', () => this.chapters()],
        ['Title', () => this.home()],
      ],
      () => this.chapters()
    )
  }
  home() {
    this.watch?.close()
    this.watch = null
    this.clearDemo()
    this.trial = null
    this.input.clear()
    this.mode = 'title'
    this.mapOpen = false
    this.movieData = null
    sound.pause(true)
    sound.fadeEnding()
    this.releaseLevel()
    $('begin').querySelector('span').textContent = progress ? 'Continue story' : 'Start story'
    for (let i of ['stage', 'overlay', 'hud', 'cinema', 'dark', 'load', 'pause']) hide(i)
    for (let i of ['main', 'title', 'tools']) hide(i, false)
    hide('expand', !document.fullscreenEnabled)
    $('fade').className = ''
    document.activeElement?.blur()
    this.menuFrom = 'title'
  }
  panel(kicker, title, copy, entries, back, style = '') {
    this.mode = 'menu'
    this.input.clear()
    sound.pause(true)
    hide('overlay', false)
    hide('chart', style !== 'map')
    hide('tools')
    hide('picture', style !== 'album')
    if (style !== 'album') $('picture').replaceChildren()
    $('sheet').className = style
    text('kicker', kicker)
    text('heading', title)
    html('copy', copy)
    $('options').replaceChildren()
    entries.forEach(([label, fn], i) => {
      let b = document.createElement('button')
      b.textContent = label
      if (!i && (!style || style === 'album')) b.className = 'primary'
      b.onclick = fn
      $('options').append(b)
      if (!i) b.focus({ preventScroll: true })
    })
    $('sheet').scrollTop = 0
    this.back = back
  }
  trials() {
    this.clearDemo()
    this.trial = null
    this.menuFrom = 'title'
    trialMenu(this, get('times') || {})
  }
  patrol(gesture = true) {
    this.home()
    this.mode = 'patrol'
    if (gesture) sound.unlock()
    sound.hush(false)
    sound.pause(false)
    this.score('silence')
    this.watch = new Patrol(this, sound, music, get('patrol') || {}, (best) => save('patrol', best))
    this.watch.open()
  }
  finishTrial(s) {
    trialWon(this, s, get('times') || {}, (best) => save('times', best))
  }
  chapters(paused = false, back = paused ? () => this.pause() : () => this.home()) {
    const buttons = allStops.flatMap((id) => {
      const [idx, name] = chapters[id]
      return [
        [idx + '   ' + name, () => this.newGame(id)],
        ['Demo', () => this.show(id, true)],
      ]
    })
    this.panel(
      'Bangkok   /   Choose a stop',
      'Chapters',
      '<p>A story chapter replaces your checkpoint. <b>Demo</b> plays it hands-free and keeps your save. Times are approximate.</p>',
      [...buttons, ['Watch full story', () => this.show('airport')], ['Back', back]],
      back,
      'chapter-list'
    )
    const list = $('options').children
    allStops.forEach((id, i) => {
      const play = list[2 * i],
        demo = list[2 * i + 1]
      play.dataset.play = id
      demo.dataset.show = id
      demo.dataset.time = durationLabel(chapterSeconds[id])
      demo.title = 'Watch ' + chapters[id][1] + ' · about ' + demo.dataset.time
      demo.setAttribute('aria-label', 'Demo · ' + chapters[id][1])
      if (paused && chapterOf(this.id) === id) play.setAttribute('aria-current', 'step')
    })
  }
  credits() {
    this.panel(
      'Made for the Bangkok game jam',
      'Good Boy',
      '<p>Story, game design and creative direction by Team Infinite Corridor. Built with AI assistance for the theme “Save the World”.</p><p>Bangkok map and K9 prototypes by the team in Blender. Characters, props and tuk-tuk made with Tripo. Title artwork made with OpenAI image generation. Original synthesized score and effects.</p><p>Three.js · fflate · Web Audio · Barlow · IBM Plex Mono · Noto Sans Thai</p><p><small>The events and characters are fictional. Bangkok locations have been adapted for play.</small></p>',
      [['Back', () => this.home()]],
      () => this.home()
    )
  }
  toggleLighting() {
    options.bounce = !options.bounce
    this.preferences()
  }
  settings() {
    let back = () => (this.menuFrom === 'title' ? this.home() : this.pause())
    const flip = (k) => () => {
      options[k] = !options[k]
      this.preferences()
      this.settings()
    }
    const cycle = () => {
      options.quality = { auto: 'low', low: 'high', high: 'native', native: 'auto' }[options.quality] || 'auto'
      this.preferences()
      this.settings()
    }
    const on = (v) => (v ? 'On' : 'Off')
    this.panel(
      'Local preferences',
      'Settings',
      '<p>Relaxed mode removes search timers and gives more time to react. Sound cues also appear on screen.</p><p><small>WebGL 2 &nbsp; / &nbsp; ' +
        resolution() +
        ' &nbsp; · &nbsp; G toggles bounced light in supported scenes.</small></p>',
      [
        ['Sound · ' + on(!options.muted), flip('muted')],
        ['Music · ' + on(options.score), flip('score')],
        ['คำบรรยายไทย · ' + on(options.thai), flip('thai')],
        [
          'Mouse look · ' + on(options.mouse !== false),
          () => {
            options.mouse = options.mouse === false
            this.preferences()
            this.settings()
          },
        ],
        ['Reduced motion · ' + on(options.reduced), flip('reduced')],
        ['Relaxed · ' + on(options.relaxed), flip('relaxed')],
        ['Graphics · ' + options.quality, cycle],
        ['Bounced light · ' + on(options.bounce), flip('bounce')],
        ['Back', back],
      ],
      back,
      'mode-list'
    )
  }
  help() {
    const title = this.menuFrom === 'title'
    let close = () => (title ? this.home() : this.resume())
    this.panel(
      title ? 'Field guide' : chapters[this.id][1],
      'Controls',
      title ? defaultHelp : this.level.help || defaultHelp,
      [[title ? 'Back' : 'Resume', close]],
      close
    )
  }
  pause() {
    if (this.mode === 'patrol') return this.watch.pause()
    if (this.mode !== 'menu') this.menuFrom = this.mode
    let resume = () => this.resume(),
      restart = () => {
        if (this.trial) this.trial.faults++
        this.load(this.checkpoint)
      }
    const items = [
      ['Resume', resume],
      ['Controls', () => this.help()],
      ['Settings', () => this.settings()],
      [
        this.presenter ? 'Restart demo chapter' : 'Retry checkpoint',
        this.presenter ? () => this.show(chapterOf(this.id), !!this.presenter.single) : restart,
      ],
      ['Chapters', () => this.chapters(true)],
      ['Title', () => this.home()],
    ]
    if (this.demo)
      items.splice(1, 0, [
        this.presenter ? 'Take control' : 'Resume demo',
        () => {
          this.resume()
          this.toggleAuto()
        },
      ])
    if (this.level.map && this.menuFrom === 'play') items.splice(1, 0, ['Map', () => this.map()])
    const last = this.history
      .slice(-3)
      .map(
        (line) =>
          '<p lang="' +
          (options.thai ? 'th' : 'en') +
          '">' +
          dialogue(line, options.thai).replace('|', ' · ') +
          '</p>'
      )
      .join('')
    this.panel(
      'Chapter ' + chapters[this.id][0] + '   /   Paused',
      chapters[this.id][1],
      last || '<p>When you’re ready, carry on.</p>',
      items,
      resume
    )
  }
  map() {
    if (!this.level?.map) return
    if (this.mode === 'play') this.menuFrom = 'play'
    this.mapOpen = true
    this.panel(
      'North up   /   ' + chapters[this.id][1],
      'Route',
      this.level.mapKey || '',
      [['Resume', () => this.resume()]],
      () => this.resume(),
      'map'
    )
    this.level.map()
  }
  resume() {
    this.mode = this.menuFrom
    this.mapOpen = false
    hide('tools', false)
    hide('overlay')
    this.input.clear()
    document.activeElement?.blur()
    prev = performance.now()
    if (this.demo) this.demoDriver.last = prev
    sound.unlock()
    sound.pause(false)
  }
  fail(title, reason) {
    if (this.mode === 'menu') return
    this.story.retries++
    this.fx('fail')
    const retry = () => {
      if (this.trial) this.trial.faults++
      this.checkpoint.story.retries = this.story.retries
      this.load(this.checkpoint, true)
    }
    this.panel(
      'Regroup   /   ' + chapters[this.id][1],
      title,
      '<p>' + reason + '</p>',
      [
        ['Retry', retry],
        ['Title', () => this.home()],
      ],
      retry
    )
  }
  remember(id = this.id, data = {}) {
    this.checkpoint = structuredClone({ id, data, story: this.story })
    if (!this.trial && !this.demo && id !== 'campus' && id !== 'park') {
      progress = this.checkpoint
      save('save', progress)
    }
  }
  load(p, retry = false) {
    this.story = structuredClone(p.story)
    this.enter(p.id, structuredClone(p.data), retry)
  }
  newGame(id = 'airport', demo = null) {
    this.trial = null
    this.clearDemo()
    if (demo) {
      this.demoDriver = new Presenter(demo.single)
      if (!demo.single) this.ahead = new NextDistrict()
      if (demo.automatic) this.setPresenter(this.demoDriver)
    }
    this.story = fresh()
    this.enter(id, demo && id === 'river' ? { saved: 2 } : {})
  }
  releaseLevel() {
    if (this.level?.view?.scene) disposeScene(this.level.view.scene)
    this.level = null
    this.respond = null
  }
  async enter(id, data = {}, retry = false) {
    if (this.mode === 'loading') return
    if (this.demoDriver?.single && chapterOf(id) !== this.demoDriver.single) return this.endShow()
    if (!this.demoDriver?.single && (id === 'park' || id === 'campus')) this.clearDemo()
    const fromTitle = this.mode === 'title' || (this.menuFrom === 'title' && this.mode === 'menu')
    this.mode = 'loading'
    this.input.clear()
    sound.unlock()
    sound.pause(false)
    this.id = id
    if (!this.trial && ['siam', 'yaowarat', 'memory', 'field', 'river', 'ward'].includes(id)) {
      this.story.radio = this.story.guidebook = true
      this.story.beacons ??= id === 'siam' ? 2 : 1
    }
    this.retry = retry
    this.history = []
    this.movieData = null
    this.mapOpen = false
    this.menuFrom = 'play'
    this.sayUntil = 0
    this.danger = 0
    speechCue()
    hide('overlay')
    hide('tools')
    if (fromTitle) {
      hide('load', false)
      hide('main')
      $('load').firstElementChild.textContent = 'Loading   /   ' + chapters[id][1]
    } else $('fade').className = 'black'
    try {
      await Promise.all([
        prepareCast(id),
        document.fonts.load('700 32px "Noto Sans Thai"', 'กรุงเทพ'),
        document.fonts.load('32px Head'),
        nextFrame(),
        wait(manual ? 0 : fromTitle ? 64 : this.presenter ? 172 : 342),
      ])
      this.releaseLevel()
      resetHud()
      hide('title')
      hide('load')
      hide('overlay')
      document.activeElement?.blur()
      this.mode = 'play'
      this.time = 0
      this.remember(id, data)
      hide('demoBar', !this.demo)
      if (this.demo) text('skipChapterLabel', this.nextDemo() ? 'Skip chapter' : 'End demo')
      sound.hush(false)
      sound.scene(id)
      const prepared = this.ahead?.take(id, this.story)
      this.level = prepared || chapters[id][2](this, data)
      if (!prepared) lightSet(id, this.level.view)
      this.demoDriver?.reset(this.level)
      this.level.start?.()
      this.frame(0)
      prev = performance.now()
      $('fade').className = ''
    } catch (e) {
      console.error(e)
      $('fade').className = ''
      this.panel(
        'Display error',
        'Couldn’t start',
        e.message,
        [
          ['Reload', () => location.reload()],
          ['Title', () => this.home()],
        ],
        () => this.home()
      )
    }
  }
  log(line) {
    if (line && line !== this.history.at(-1)) {
      this.history.push(line)
      if (this.history.length > 10) this.history.shift()
    }
  }
  say(line, secs = 3.8) {
    speechCue(line)
    this.sayUntil = this.time + secs
    caption('talk', line)
    hide('talk', false)
    this.log(line)
  }
  fx(name, pan = 0) {
    sound.play(name, pan)
  }
  score(name) {
    music.set(name)
  }
  room(id) {
    sound.scene(id)
  }
  ambience(dt, speed, danger = 0, traffic = 0, temple = false) {
    this.danger = danger
    sound.update(dt, speed, danger, traffic, temple)
  }
  dark(words, title, cb) {
    this.mode = 'dark'
    this.input.clear()
    hide('hud')
    hide('dark', false)
    hide('cinema')
    caption('recall', words)
    this.answerTitle = title
    text('answer', this.presenter ? title.replace(/^E\s*·\s*/, '') : title)
    this.respond = cb
    this.log(words)
    this.score('silence')
    sound.hush(true)
  }
  answer() {
    if (this.mode !== 'dark') return
    this.mode = 'play'
    hide('dark')
    hide('hud', false)
    this.input.clear()
    sound.hush(false)
    this.respond()
  }
  sequence(name, length, title, cues, draw, done) {
    if (!this.demo || (!this.presenter && this.demoDriver.fullFilms))
      return this.film(length, title, cues, draw, done)
    const edit = editFilm(name, length, cues, draw, !!this.presenter)
    this.film(edit.length, title, edit.cues, edit.draw, done)
    const movie = this.movieData
    // Taking over mid-shot restores the rest of the original film at
    // this frame. Never replay a line or jump forward on handing back.
    if (edit.sourceTime) {
      movie.expand = () => {
        const time = edit.sourceTime(movie.time)
        const pos = cues.findIndex(([at]) => at > time)
        Object.assign(movie, { time, length, cues, draw, pos: pos < 0 ? cues.length : pos, expand: null })
      }
    }
  }
  film(length, title, cues, draw, done) {
    this.input.clear()
    this.mode = 'movie'
    hide('hud')
    hide('cinema', false)
    hide('skip', false)
    $('chapterTitle').querySelector('small').textContent = title?.[0] || ''
    $('chapterTitle').querySelector('strong').textContent = title?.[1] || ''
    speechCue()
    caption('subtitles', '')
    this.movieData = { time: 0, titleTime: 0, length, title, cues, draw, done, pos: 0 }
    this.playFilm(0)
  }
  playFilm(dt) {
    const m = this.movieData
    m.time += dt
    m.titleTime += dt
    while (m.pos < m.cues.length && m.time >= m.cues[m.pos][0]) {
      const [, line, fx] = m.cues[m.pos++]
      if (line != null) {
        speechCue(line)
        caption('subtitles', line)
        this.log(line)
      }
      if (fx) this.fx(fx)
    }
    $('chapterTitle').style.opacity = m.title
      ? Math.max(0, Math.min(1, m.titleTime * 2, (3.68 - m.titleTime) * 2, (m.length - m.time) * 2))
      : 0
    m.draw(Math.min(m.time, m.length), dt)
    if (m.time >= m.length) this.skip()
  }
  skip() {
    if (this.mode !== 'movie' || !this.movieData) return
    speechCue()
    const m = this.movieData
    this.movieData = null
    this.input.clear()
    hide('cinema')
    hide('hud', false)
    this.mode = 'play'
    m.done()
  }
  frame(dt) {
    if (this.mode === 'patrol') return this.watch.frame(dt)
    if (!['play', 'movie', 'dark'].includes(this.mode)) return
    if (this.demo) {
      this.demoClock += this.demoDriver.elapsed(dt, manual)
      if (this.presenter) {
        if (!manual && dt) this.ahead?.plan(this)
        dt = this.presenter.pace(dt, this.mode, this.id, this.demoClock)
      }
      text('demoTime', durationLabel(this.demoClock))
    }
    speechTick(dt)
    if (this.mode === 'movie') this.playFilm(dt)
    else if (this.mode === 'play') {
      this.time += dt
      hide('talk', this.sayUntil <= this.time)
      const m = this.presenter ? this.presenter.step(this, dt) : this.input.move()
      if (this.mode === 'play') this.level.update(dt, m)
      if (this.presenter) {
        text('showCue', this.presenter.cue)
        hide('showCue', !this.presenter.cue)
      }
    } else {
      this.level.black?.(dt)
      this.presenter?.answer(this, dt)
    }
    music.play(this.danger, this.mode === 'movie')
  }
  complete(photo) {
    hide('hud')
    this.input.clear()
    if (!this.demo) {
      save('save', null)
      progress = null
    }
    // Taking over with H ends automatic movement, but the player is still
    // rehearsing. Keep the elapsed time and a demo replay on the photo.
    const rehearsal = this.demo
    const automatic = !!this.presenter
    const single = this.demoDriver?.single
    const total = durationLabel(this.demoClock)
    this.clearDemo()
    if (options.score) this.fx('win')
    const st = this.story
    let details = [
      st.puppy ? 'Mali has a home.' : '',
      st.aid ? 'A stranger got help at the market.' : '',
      st.robbery ? 'Dao drove the convoy home.' : '',
      st.assists ? 'You answered ' + st.assists + ' river ' + (st.assists === 1 ? 'call.' : 'calls.') : '',
    ]
      .filter(Boolean)
      .join(' ')
    if (options.thai)
      details = [
        st.puppy ? 'มะลิมีบ้านแล้ว' : '',
        st.aid ? 'คนเจ็บที่ตลาดได้รับความช่วยเหลือ' : '',
        st.robbery ? 'ดาวขับรถพาทุกคนกลับบ้าน' : '',
        st.assists ? 'แกตอบเสียงผิวปากกลางแม่น้ำ ' + st.assists + ' ครั้ง' : '',
      ]
        .filter(Boolean)
        .join('  ')
    const ending = ['“They keep asking who trained you to guide me.”', '“I tell them you trained me.”']
      .map((line) => '<p lang="' + (options.thai ? 'th' : 'en') + '">' + dialogue(line, options.thai) + '</p>')
      .join('')
    const entries = [
      ['Play again', () => this.newGame()],
      ['Chapters', () => this.chapters()],
      ['Credits', () => this.credits()],
      ['Title', () => this.home()],
    ]
    if (rehearsal) {
      const replay = () => this.show(single || 'airport', !!single, automatic)
      entries.splice(0, 1, ['Replay demo', replay])
    }
    if (photo) {
      photo.setAttribute('role', 'img')
      photo.setAttribute(
        'aria-label',
        st.puppy
          ? 'Krit kneels with Mochi and Mali outside Siriraj.'
          : 'Krit kneels beside Mochi outside Siriraj.'
      )
      $('picture').replaceChildren(photo)
      entries.unshift(['Save photo', () => download(photo)])
    }
    entries.unshift(
      ['K9 Patrol', () => this.patrol()],
      ['Next · Infinite Corridor', () => this.enter('campus')],
      ['Sunday walk', () => this.enter('park')],
      ['Scent trials', () => this.trials()]
    )
    this.panel(
      rehearsal ? 'Demo complete   /   ' + total : 'Bangkok   /   The other end of the leash',
      'Good boy.',
      ending +
        (details ? '<p lang="' + (options.thai ? 'th' : 'en') + '"><small>' + details + '</small></p>' : ''),
      entries,
      () => this.home(),
      photo ? 'album' : ''
    )
  }
}
const game = new Journey()
if (__DEV__) {
  window.jam = {
    game,
    sound,
    music,
    stop: (v) => (manual = v),
    step: (n = 1, dt = 1 / 60) => {
      for (let i = 0; i < n; i++) game.frame(dt)
    },
  }
}
function loop(t) {
  const dt = (t - prev) * 0.001
  prev = t
  if (!manual && dt > 0) {
    if (game.mode === 'play') monitor(dt)
    game.frame(Math.min(0.105, dt))
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
