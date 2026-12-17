import { $, hide } from '../ui.js'
import { prepareCast } from '../cast.js'
import { clamp, pad, random } from '../math.js'
import { monitor } from '../surface.js'
import { Watch, makeCase, missions, pitchSeeds, lookName, deck } from './cases.js'
import { travelKey } from './drive.js'
import { prepareLibrary } from './studio.js'
import { WatchView } from './view.js'
import { overlay } from './hud.js'
import dispatch from './dispatch.bin'
import { voiceBank, Radio, Dispatcher } from './radio.js'
let dispatchTakes

const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const button = (cmd, label, symbol, key) =>
  '<button data-do="' +
  cmd +
  '">' +
  (symbol ? icon(symbol) : '') +
  '<span>' +
  label +
  '</span>' +
  (key ? '<kbd>' + key + '</kbd>' : '') +
  '</button>'
const shell =
  '<canvas id="watchGlass" aria-label="K9 observation camera"></canvas>' +
  '<div id="watchLive" aria-live="polite"></div>' +
  '<div id="watchLens" hidden>' +
  button('camera', 'Dog cam', 'paw', 'C') +
  '<span class="learn">WASD &nbsp; Move</span></div>' +
  '<div id="dogStick" role="group" aria-label="Move Mochi" hidden><i></i></div>' +
  '<div id="watchBar" hidden><div class="senses">' +
  button('scent', 'Scent', 'senseicon', 'F') +
  button('review', 'Rewind', 'replayicon', 'R') +
  '</div><div class="commit">' +
  button('zoom', '1×', 'cameraicon', 'Z') +
  button('bark', 'Bark', 'barkicon', 'E') +
  '</div></div><button id="watchVote" data-do="vote" title="Hold the picture for an audience vote" hidden><span>Vote</span><kbd>H</kbd></button>' +
  '<button id="watchNext" data-do="next" hidden>Skip <kbd>Enter</kbd></button>' +
  '<div id="watchPanel" hidden><section><div class="unit"></div><h2></h2><div class="desc"></div>' +
  '<div class="choices"></div><div class="foot"></div></section></div>'
const bestTime = (n) => (n / 1000).toFixed(2) + ' s'
const directions = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
}
export class Patrol {
  constructor(game, sound, music, best, save) {
    this.game = game
    this.sound = sound
    dispatchTakes ??= voiceBank(dispatch)
    this.radio = new Radio(sound, dispatchTakes)
    this.dispatcher = new Dispatcher(this.radio)
    this.music = music
    this.best = best
    this.save = save
    this.clock = 0
    this.screen = 'loading'
    this.root = document.createElement('div')
    this.root.id = 'watch'
    this.root.innerHTML = shell
    document.body.appendChild(this.root)
    this.bar = $('watchBar')
    this.lens = $('watchLens')
    this.pad = $('dogStick')
    this.panel = $('watchPanel')
    this.glass = $('watchGlass')
    this.hud = overlay(this.glass)
    this.buttons = {}
    this.root.querySelectorAll('[data-do]').forEach((b) => {
      this.buttons[b.dataset.do] = b
      b.onclick = () => {
        b.blur()
        this.command(b.dataset.do)
      }
    })
    this.bind()
  }
  async open() {
    document.body.classList.add('watching')
    hide('main')
    hide('load', false)
    hide('tools')
    $('load').firstElementChild.textContent = 'K9 Patrol   /   Bangkok'
    try {
      await Promise.all([
        prepareCast('memory'),
        prepareLibrary(),
        document.fonts.load('700 24px "Noto Sans Thai"', 'กรุงเทพ'),
        ...['Head', 'Label', 'Text', 'Bold', 'Mono'].map((face) => document.fonts.load('24px ' + face)),
      ])
      if (this.dead) return
      hide('title')
      hide('load')
      hide('stage', false)
      hide('tools', false)
      this.location(0)
      this.menu()
    } catch (e) {
      console.error(e)
      this.game.home()
      this.game.panel(
        'Bangkok',
        'Couldn’t start K9 Patrol',
        e.message,
        [['Title', () => this.game.home()]],
        () => this.game.home()
      )
    }
  }
  close() {
    this.dead = true
    this.radio.stop()
    this.view?.dispose()
    this.root.remove()
    this.game.score('silence')
    document.body.classList.remove('watching')
  }
  location(kind) {
    if (this.view?.kind === kind) return
    this.view?.dispose()
    this.view = new WatchView(kind, this.game.options.reduced)
  }
  resize() {
    this.clearHover()
    this.view?.v.resize()
    this.hud.resize()
    if (this.view && this.screen !== 'loading') this.draw()
  }
  clearHover() {
    this.cursor = null
    if (this.view) this.view.hover = -1
    this.glass.style.cursor = ''
  }
  releaseKey(key) {
    const keys = this.view?.drive.keys
    keys?.delete(key)
    if (key.startsWith('Shift')) {
      keys?.delete('ShiftLeft')
      keys?.delete('ShiftRight')
    }
  }
  release() {
    this.view?.drive.release()
    this.stickId = null
    this.pointer = null
    this.pad.firstElementChild.style.transform = ''
  }
  bind() {
    const pad = this.pad
    const stick = (e) => {
      if (this.stickId !== e.pointerId || !this.view.field || this.holding) return
      const { left, top, width, height } = pad.getBoundingClientRect()
      const dx = e.clientX - left - width / 2,
        dy = e.clientY - top - height / 2
      const radius = width * 0.376,
        d = Math.max(Math.hypot(dx, dy), radius)
      const drive = this.view.drive
      drive.stickX = dx / d
      drive.stickY = dy / d
      pad.firstElementChild.style.transform =
        'translate(' + drive.stickX * radius + 'px,' + drive.stickY * radius + 'px)'
    }
    pad.onpointerdown = (e) => {
      if (!this.view.field || this.holding) return
      if (this.stickId != null) return
      pad.setPointerCapture(e.pointerId)
      this.stickId = e.pointerId
      stick(e)
    }
    pad.onpointermove = stick
    pad.onlostpointercapture =
      pad.onpointerup =
      pad.onpointercancel =
        (e) => {
          if (e.pointerId !== this.stickId) return
          this.stickId = null
          const d = this.view.drive
          d.stickX = d.stickY = 0
          pad.firstElementChild.style.transform = ''
        }
    const a = this.glass
    const pick = (e) => this.view.hit(e.clientX / innerWidth, e.clientY / innerHeight, this.w.scent)
    a.onpointerdown = (e) => {
      if (this.screen !== 'round' || !this.w.active) return
      this.clearHover()
      if (e.button === 2) {
        this.w.clear()
        return
      }
      a.setPointerCapture(e.pointerId)
      this.pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, distance: 0, hit: pick(e) }
    }
    a.onpointermove = (e) => {
      if (this.screen !== 'round' || !this.w.active) return
      const p = this.pointer
      if (!p || p.id !== e.pointerId) {
        if (e.pointerType === 'mouse') this.cursor = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
        return
      }
      const x = e.clientX - p.x,
        y = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      p.distance += Math.hypot(x, y)
      if (p.distance > 7) this.view.drag(x, y)
    }
    a.onpointerup = (e) => {
      const p = this.pointer
      if (!p || p.id !== e.pointerId) return
      this.pointer = null
      if (this.screen !== 'round' || !this.w.active || p.distance > 7) return
      // Take the person under the finger on contact, not after they walk away.
      this.w.lock(p.hit)
      if (this.view.field) this.view.drive.tracking = p.hit >= 0
      else if (this.view.zoom > 1) this.view.follow = true
      this.view.hover = -1
    }
    a.onlostpointercapture = (e) => {
      if (e.pointerId === this.pointer?.id) this.pointer = null
    }
    a.onpointerleave = () => this.clearHover()
    a.onwheel = (e) => {
      if (!this.w?.active || this.screen !== 'round') return
      e.preventDefault()
      this.view.zoomBy(
        Math.exp(-clamp(e.deltaY, -180, 180) * 0.003),
        this.w.selected,
        e.clientX / innerWidth,
        e.clientY / innerHeight
      )
    }
    a.oncontextmenu = (e) => e.preventDefault()
  }
  show(screen, unit, title, desc, items, back, foot = '') {
    this.pointer = null
    this.clearHover()
    this.screen = screen
    this.root.dataset.screen = screen
    this.release()
    this.bar.hidden =
      this.lens.hidden =
      this.pad.hidden =
      this.buttons.next.hidden =
      this.buttons.vote.hidden =
        true
    this.panel.hidden = false
    this.panel.querySelector('.unit').innerHTML = unit
    this.panel.querySelector('h2').innerHTML = title
    this.panel.querySelector('.desc').innerHTML = desc
    this.panel.querySelector('.foot').innerHTML = foot
    const rows = this.panel.querySelector('.choices')
    rows.replaceChildren()
    this.back = back
    this.actions = items.map(([label, action, aside]) => {
      const b = document.createElement('button')
      b.innerHTML = '<span>' + label + '</span>' + (aside ? '<small>' + aside + '</small>' : '')
      b.onclick = () => {
        this.sound.unlock()
        action()
      }
      rows.append(b)
      return b
    })
    hide('pause')
    hide('tools', screen === 'paused')
    this.panel.scrollTop = 0
    document.activeElement?.blur()
  }
  menu() {
    this.radio.stop()
    this.w = null
    this.holding = false
    this.location(0)
    this.view.reset()
    this.clock = 0
    this.sound.pause(false)
    this.game.room('terminal')
    this.game.score('silence')
    this.session = null
    this.show(
      'menu',
      icon('paw') + ' Good Boy &nbsp; / &nbsp; Bangkok',
      'K9 <em>Patrol</em>',
      matchMedia('(pointer:coarse)').matches
        ? 'Spot them on CCTV. Tap <b>Dog cam</b> to run as Mochi. One bark tells Krit who to stop.'
        : 'Spot them on CCTV. Press <b>WASD</b> to run as Mochi. One bark tells Krit who to stop.',
      [
        ['Three cases', () => this.run('pitch'), 'Pitch run  ›'],
        [
          'Endless shift',
          () => this.run('endless'),
          this.best.streak ? 'Best  ' + this.best.streak : 'Keep going  ›',
        ],
        ['Case files', () => this.files(), 'Practice  ›'],
        ['Back to story menu', () => this.game.home()],
      ],
      () => this.game.home(),
      'SUVARNA­BHUMI &nbsp; / &nbsp; SIAM &nbsp; / &nbsp; YAOWARAT'
    )
    this.draw()
  }
  files() {
    this.show(
      'files',
      'K9 unit   /   Bangkok',
      'Case files',
      'Choose a call. Each run gives you a new crowd.',
      [
        ...missions.map((c, i) => [
          pad(i + 1) + ' &nbsp; ' + c.name,
          () => this.run('single', i),
          this.best['time' + i] ? bestTime(this.best['time' + i]) : c.place,
        ]),
        ['Back', () => this.menu()],
      ],
      () => this.menu(),
      'PERSONAL BESTS &nbsp; / &nbsp; CLEAN SEARCHES'
    )
  }
  run(mode, kind = 0) {
    this.session = { mode, kind, number: 0, stats: [], points: 0, wins: 0, bag: [], last: -1 }
    this.deal()
  }
  practice({ kind, seed, level, variant }) {
    this.session = { mode: 'single', kind, seed, level, variant, number: 0, stats: [], points: 0, wins: 0 }
    this.deal(true)
  }
  deal(again = false) {
    const s = this.session
    if (!again) {
      if (s.mode === 'pitch') s.kind = s.number
      if (s.mode === 'endless') {
        if (!s.bag.length) {
          s.bag = deck(seed(), s.last)
        }
        s.kind = s.bag.shift()
        s.last = s.kind
      }
      s.seed = s.mode === 'pitch' ? pitchSeeds[s.kind] : seed()
      s.level = s.mode === 'endless' ? Math.min(2, Math.floor(s.number / 3)) : 0
      s.variant = s.mode === 'pitch' ? 0 : random(s.seed ^ 199).int(3)
    }
    s.retry = again
    const c = makeCase(s.kind, s.seed, s.level, s.variant)
    this.location(c.kind)
    this.release()
    this.view.start(c)
    this.screen = 'round'
    this.root.dataset.screen = 'round'
    this.panel.hidden = true
    this.buttons.next.hidden = true
    this.sound.pause(false)
    this.game.room(c.kind ? c.scene : 'terminal')
    this.game.score('patrol')
    this.w = new Watch(
      c,
      (name, pan) => this.game.fx(name, pan),
      s.mode === 'single' && this.game.options.relaxed
    )
    this.dispatcher.reset()
    this.w.reduced = this.game.options.reduced
    this.lastPhase = ''
    this.holding = false
    this.roundDone = false
    this.pointer = null
    this.clock = 0
    hide('tools', false)
    hide('pause', false)
    document.activeElement?.blur()
    this.draw()
  }
  score() {
    if (this.roundDone) return
    const s = this.session,
      w = this.w,
      c = w.file
    this.roundDone = true
    if (s.mode === 'pitch') s.stats.push(w.success)
    s.points += w.points
    s.wins += +w.success
    s.record = false
    if (s.mode === 'endless' && s.wins > (this.best.streak || 0)) {
      this.best.streak = s.wins
      s.record = true
    }
    if (s.mode === 'single' && w.success && !w.relaxed && !s.retry && !w.usedScent && !w.usedReview) {
      const time = Math.round(1000 * (c.limit - w.remaining)),
        key = 'time' + c.kind
      if (!this.best[key] || time < this.best[key]) {
        this.best[key] = time
        s.record = true
      }
    }
    if (s.record) this.save(this.best)
  }
  finish() {
    const s = this.session,
      w = this.w,
      c = w.file
    this.score()
    if ((s.mode === 'pitch' && s.number < 2) || (s.mode === 'endless' && w.success)) {
      s.number++
      this.deal()
      return
    }
    const back = () => this.menu(),
      again = () => this.deal(true)
    const fresh = () => this.run(s.mode, c.kind)
    let title, summary, items
    if (s.mode === 'pitch') {
      title = s.wins === 3 ? 'Good boy.' : s.wins + ' of 3 solved'
      summary = missions
        .map(
          (m, i) =>
            '<p><b class="' +
            (s.stats[i] ? 'ok' : 'no') +
            '">' +
            (s.stats[i] ? '✓' : '×') +
            '</b> ' +
            m.place +
            '</p>'
        )
        .join('')
      items = [
        ['Endless shift', () => this.run('endless'), 'New crowd  ›'],
        ['Run again', fresh],
        ['K9 menu', back],
      ]
    } else if (s.mode === 'endless') {
      title = 'Shift over'
      summary =
        '<b>' +
        s.wins +
        ' solved</b> &nbsp; / &nbsp; Best streak ' +
        (this.best.streak || 0) +
        '<br>' +
        c.missed +
        '.'
      items = [
        ['New shift', fresh],
        ['Practice this case', () => this.practice(c)],
        ['K9 menu', back],
      ]
    } else {
      title = w.success ? c.solved : w.expired ? 'Time’s up' : 'Missed call'
      summary =
        (w.success ? 'Good nose, Mochi.' : c.missed + '.') +
        '<br>' +
        (w.thief
          ? 'No. ' + (c.answer + 1) + ' · ' + lookName(c.crowd[c.answer])
          : w.square
            ? 'The helper stopped the adult who took Min’s hand.'
            : 'The passenger walked away from the ' + c.bag.word + ' case.')
      if (s.record) summary += '<br>New best · ' + bestTime(this.best['time' + c.kind])
      items = [
        ['New crowd', fresh],
        [
          'Same crowd',
          () => {
            Object.assign(s, { stats: [], points: 0, wins: 0 })
            again()
          },
        ],
        ['Case files', () => this.files()],
        ['K9 menu', back],
      ]
    }
    this.radio.stop()
    if (w.success) this.radio.take('pet')
    this.game.score(w.success ? 'home' : 'silence')
    this.show(
      'result',
      'K9 Patrol &nbsp; / &nbsp; ' + s.points + ' pts',
      title,
      summary,
      items,
      back,
      s.mode === 'pitch' ? 'KRIT &nbsp; / &nbsp; “I’VE GOT YOU, TOO.”' : 'BANGKOK &nbsp; / &nbsp; K9 UNIT'
    )
    this.clock = 0
    this.draw()
  }
  pause(lost = false) {
    if (this.screen === 'paused' && !lost) {
      this.resume()
      return
    }
    if (this.screen !== 'round') return
    this.radio.pause(true)
    this.sound.pause(true)
    const w = this.w
    const help = w.thief
      ? 'Watch for five seconds. Compare the hat, glasses, strap and shoes. Press a number to select.'
      : w.square
        ? 'Follow the star balloon. Tag who led Min away with E. Then pick who stepped in and press E to bark. Tap the first tag to undo.'
        : 'Track the passenger who leaves the ' + w.file.bag.word + ' case. Keep watching as they walk away.'
    const actions = [
      ['Resume', () => this.resume()],
      ['K9 menu', () => this.menu()],
      ['Story menu', () => this.game.home()],
    ]
    this.show(
      'paused',
      w.file.place + ' &nbsp; / &nbsp; ' + w.file.alert,
      'Paused',
      help +
        '<br><br><b>C</b> switches CCTV and Mochi. <b>WASD</b> moves, <b>Shift</b> runs. Drag to look or turn with <b>J / L</b>. <b>Z</b> changes zoom or drops to eye level.' +
        '<br><br>Tap or use arrows to select. <b>Q</b> tracks the centre. <b>F</b> shows scent. <b>R</b> rewinds once as time runs. <b>E</b> confirms.' +
        (this.session.mode === 'pitch' ? ' <b>H</b> holds the live picture for a vote.' : ''),
      actions,
      () => this.resume()
    )
  }
  resume() {
    this.screen = 'round'
    this.root.dataset.screen = 'round'
    this.sound.unlock()
    this.sound.pause(this.holding)
    this.radio.pause(this.holding)
    this.panel.hidden = true
    hide('tools', false)
    hide('pause', false)
    document.activeElement?.blur()
    this.draw()
  }
  command(name) {
    if (this.screen !== 'round') return
    const w = this.w
    // Only the three fixed, unranked cases have a presenter hold. Keep
    // selection available while the room votes, but require a live bark.
    if (name === 'vote') {
      if (this.session.mode !== 'pitch' || !w.active) return
      this.release()
      this.holding = !this.holding
      this.sound.pause(this.holding)
      this.radio.pause(this.holding)
      if (!this.holding) this.game.fx('feed')
      this.draw()
      return
    }
    if (this.holding && name !== 'zoom' && name !== 'camera') return
    const v = this.view,
      d = v.drive
    if (name === 'camera' && w.active) {
      this.release()
      this.clearHover()
      d.click(w.file.crowd[w.selected])
      if (!d.close && w.selected >= 0 && v.zoom > 1) v.follow = true
      if (!this.holding) this.game.fx(d.close ? 'fieldCut' : 'feed')
      this.draw()
    }
    if (name === 'next' && (w.phase === 'brief' || w.phase === 'proof')) w.next()
    if (name === 'review') {
      this.release()
      w.rewind()
    }
    if (name === 'scent') {
      w.toggle()
      if (w.scent && !v.field) v.reset()
    }
    if (name === 'bark') {
      if (v.field && w.selected < 0 && v.aim >= 0) {
        w.lock(v.aim)
        d.tracking = true
      } else {
        w.bark()
        if (!w.active) this.release()
        else if (w.two) d.tracking = false
      }
    }
    if (name === 'zoom' && w.active) {
      if (v.field) d.eyes = !d.eyes
      else v.zoomBy(v.zoom < 1.9 ? 2.06 : 0.01, w.selected)
    }
  }
  key(key, shift) {
    if (this.screen === 'loading') return false
    this.clearHover()
    if (this.screen !== 'round') {
      if (key === 'Escape' || (key === 'KeyP' && this.screen === 'paused')) {
        this.back?.()
        return true
      }
      let i = this.actions.indexOf(document.activeElement)
      if (key === 'Enter' || key === 'Space') {
        if (i < 0 && document.activeElement === document.body) {
          this.actions[0].click()
          return true
        }
        return false
      }
      if (directions[key] || key === 'Tab') {
        const d = key === 'Tab' ? (shift ? -1 : 1) : directions[key][0] || directions[key][1]
        if (i === -1 && d < 0) i = 0
        this.actions[(i + d + this.actions.length) % this.actions.length]?.focus()
        return true
      }
      return false
    }
    const w = this.w
    if (key === 'Escape' || key === 'KeyP') {
      this.pause()
      return true
    }
    if (key === 'KeyH') {
      this.command('vote')
      return true
    }
    if (key === 'Enter' && w.phase !== 'live') {
      this.command('next')
      return true
    }
    if (key === 'KeyR') {
      this.command('review')
      return true
    }
    if (w.phase === 'brief' && (key === 'KeyC' || (travelKey(key) && !key.startsWith('Shift')))) {
      this.command('next')
      this.draw()
    }
    const v = this.view,
      d = v.drive
    if (w.phase === 'witness' && (key === 'KeyC' || travelKey(key))) {
      if (key === 'KeyC') d.click()
      else {
        if (!d.close && !key.startsWith('Shift')) d.click()
        d.keys.add(key)
      }
      return true
    }
    if (!w.active) return false
    if (key === 'KeyC') this.command('camera')
    else if (travelKey(key)) {
      if (this.holding) return true
      if (!d.close && !key.startsWith('Shift')) this.command('camera')
      d.keys.add(key)
      if (shift && !d.keys.has('ShiftRight')) d.keys.add('ShiftLeft')
    } else if (key === 'KeyQ' && v.field) {
      if (v.aim >= 0) w.lock(v.aim)
      d.face(w.file.crowd[w.selected])
    } else if (directions[key]) this.view.move(w, ...directions[key])
    else if (key === 'Tab') this.view.move(w, shift ? -1 : 1, 0, true)
    else if (['Space', 'KeyE', 'Enter'].includes(key)) this.command('bark')
    else if (key === 'KeyF') this.command('scent')
    else if (key === 'KeyZ') this.command('zoom')
    else if (key === 'Backspace' || key === 'KeyX') w.clear()
    else if (key === 'Digit0') {
      if (v.field) d.face(w.file.crowd[w.selected])
      else v.reset()
    } else if (['Minus', 'Equal'].includes(key)) this.view.zoomBy(key === 'Minus' ? 0.78 : 1.28, w.selected)
    else if (/^Digit[1-6]$/.test(key) && w.thief) {
      w.lock(Number(key.at(-1)) - 1)
      if (v.field) d.face(w.file.crowd[w.selected])
    } else return false
    return true
  }
  draw(dt = 0) {
    const w = this.w,
      s = this.session,
      v = this.view
    if (this.screen === 'round' || this.screen === 'paused') {
      v.render(w, dt)
      if (w.thief && w.active) this.hud.lineup(v)
      // People can cross under a stationary mouse. Use the same projected
      // positions for the highlight and the next click.
      if (this.cursor) {
        if (!w.active) this.clearHover()
        else {
          v.hover = v.hit(this.cursor.x, this.cursor.y, w.scent)
          const cursor = v.hover < 0 ? 'crosshair' : 'pointer'
          if (this.glass.style.cursor !== cursor) this.glass.style.cursor = cursor
        }
      }
      this.hud.draw(w, v, s, this.holding)
      if (this.screen === 'paused') return
      const live = w.phase === 'live',
        review = !!w.review,
        b = this.buttons
      this.bar.hidden = !live
      this.lens.hidden = !w.active
      this.pad.hidden = !v.field || this.holding
      this.root.classList.toggle('fieldCamera', v.field)
      b.vote.hidden = s.mode !== 'pitch' || !w.active
      if (!b.vote.hidden) {
        const caption = this.holding ? 'Resume' : 'Vote'
        const span = b.vote.querySelector('span')
        if (span.textContent !== caption) span.textContent = caption
        b.vote.setAttribute('aria-pressed', String(this.holding))
        b.vote.title = this.holding ? 'Return to live play' : 'Hold the picture for an audience vote'
      }
      this.root.classList.toggle('liveCamera', (live && !v.field && !w.thief) || w.phase === 'proof')
      b.next.hidden = !['brief', 'proof'].includes(w.phase)
      if (live) {
        const label = (n, v) => {
          const span = b[n].querySelector('span')
          if (span.textContent !== v) span.textContent = v
        }
        label('bark', v.field && w.selected < 0 ? 'Lock' : w.square && !w.two ? 'Tag' : 'Bark')
        label('review', review ? 'Return' : 'Rewind')
        label('camera', v.field ? 'CCTV' : 'Dog cam')
        const tip = this.lens.querySelector('.learn')
        const hint = v.field ? 'Drag to look  ·  Shift to run' : 'WASD  Move'
        if (tip.textContent !== hint) tip.textContent = hint
        b.camera.setAttribute('aria-pressed', String(v.field))
        b.camera.title = v.field ? 'Switch to CCTV' : 'Drop into the crowd'
        label(
          'zoom',
          v.field ? (v.drive.eyes ? 'Follow' : 'Eyes') : v.zoom > 1.03 ? v.zoom.toFixed(1) + '×' : 'Zoom'
        )
        b.zoom.hidden = w.thief && !v.field
        b.review.disabled = this.holding || (w.usedReview && !review)
        b.zoom.disabled = review
        b.scent.disabled = b.bark.disabled = review || this.holding
        b.scent.setAttribute('aria-pressed', String(w.scent))
        b.bark.classList.toggle(
          'ready',
          (!w.waiting && w.selected >= 0) || (v.field && w.selected < 0 && v.aim >= 0)
        )
        b.bark.dataset.active = String(!w.waiting && w.selected >= 0)
      }
      const line =
        (w.two ? 'Who stepped in?' : w.file.ask) +
        ' ' +
        (w.phase === 'proof'
          ? w.success
            ? 'Solved'
            : 'Missed'
          : w.phase === 'live' && w.thief && w.selected >= 0
            ? 'Selected number ' + (w.selected + 1)
            : w.phase)
      const status = this.holding ? 'Audience vote. ' + line : line
      if ($('watchLive').textContent !== status) $('watchLive').textContent = status
    } else {
      this.root.classList.remove('liveCamera')
      this.hud.draw()
      v.hero(this.game.options.reduced ? 1 : this.clock, this.screen === 'result')
    }
  }
  frame(dt) {
    if (this.screen === 'loading' || this.screen === 'paused') return
    if (this.holding) {
      this.draw()
      return
    }
    this.clock += dt
    if (this.screen === 'round') {
      monitor(dt)
      const w = this.w
      w.tick(dt)
      this.dispatcher.update(w)
      if (w.phase === 'end') {
        this.finish()
        return
      }
      if (this.lastPhase !== w.phase) {
        this.lastPhase = w.phase
        if (w.phase === 'proof') this.game.score('quiet')
        if (w.phase === 'sent') this.game.score('silence')
        this.clearHover()
      }
      const danger = w.pressure
      this.game.ambience(
        dt,
        w.phase === 'sent' && !w.expired && w.age > 0.35 && w.age < 1.56
          ? 5
          : w.active
            ? this.view.drive.speed
            : 0,
        danger
      )
      this.music.play(danger, this.radio.speaking)
    } else if (this.screen === 'result') this.music.play(0)
    this.draw(dt)
  }
}
