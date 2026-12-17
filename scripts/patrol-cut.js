import './reel-codec.js'
import { Radio, voiceBank } from '../src/patrol/radio.js'
import calls from '../src/patrol/dispatch.bin'
import voiceover from './narrator.bin'
import { pad, ramp, PI, random } from '../src/math.js'

// All the people, passes, locks, numbered suspects, paths and replays come
// from a single run through the real Watch. The edit supplies display type and
// time cuts. The portrait camera is composed for 9:16 before WebGL renders.
function titles(config, k, spoken) {
  const { width: W, height: H, vertical: phone } = config
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })
  const source = document.querySelector('#view canvas')
  const glass = k.glass
  const gold = '#ffce53',
    ivory = '#fff7e6',
    red = '#ff523f',
    mint = '#9aefcd',
    ink = '#061118'
  const w = phone ? 1080 : 1920,
    h = phone ? 1920 : 1080,
    scale = W / w
  const center = w / 2
  const line = (x, y, a, b, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, a, b)
  }
  const text = (
    str,
    x,
    y,
    size,
    color = ivory,
    align = 'center',
    face = 'Head',
    max = w * 0.91,
    shadow = true
  ) => {
    ctx.save()
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.font = size + 'px ' + face
    if (shadow) {
      ctx.shadowBlur = 11
      ctx.shadowColor = '#000b'
      ctx.shadowOffsetY = 4
    }
    ctx.fillText(str, x, y, max)
    ctx.restore()
  }
  function gradient(top, bottom, opacity, direction = false) {
    let fill = direction
      ? ctx.createLinearGradient(top, 0, bottom, 0)
      : ctx.createLinearGradient(0, top, 0, bottom)
    fill.addColorStop(0, 'rgba(3,12,18,' + opacity + ')')
    fill.addColorStop(0.48, 'rgba(5,15,21,' + opacity * 0.7 + ')')
    fill.addColorStop(1, 'rgba(3,12,18,0)')
    line(0, 0, w, h, fill)
  }
  function dot(x, y, size, color) {
    ctx.beginPath()
    ctx.arc(x, y, size, 0, 2 * PI)
    ctx.fillStyle = color
    ctx.fill()
  }
  function clip(x, y, width, height, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + width, y)
    ctx.lineTo(x + width, y + height - 12)
    ctx.lineTo(x + width - 12, y + height)
    ctx.lineTo(x, y + height)
    ctx.closePath()
    ctx.fill()
  }
  const tag = (label, x, y, size, color = gold, wide = 0) => {
    const dx = wide || label.length * size * 0.545 + size * 1.33
    clip(x - dx / 2, y - size * 0.79, dx, size * 1.58, color)
    text(label, x, y - size * 0.04, size, ink, 'center', 'Head', dx - size * 0.7, false)
  }
  const code = (c, t) => {
    const n = [25347, 55578, 72934][c.kind] + t
    return [Math.floor(n / 3600), Math.floor(n / 60) % 60, Math.floor(n) % 60, Math.floor(n * 25) % 25]
      .map((x) => pad(x))
      .join(':')
  }
  function feed(c, s, y) {
    const x = phone ? 64 : 75
    const size = phone ? 30 : 25
    dot(x + 8, y, phone ? 10 : 8, red)
    const camera = k.view.field ? (k.view.drive.eyes ? 'EYES' : 'K9') : c.camera
    text(camera + '   /   ' + c.place.toUpperCase(), x + 36, y, size, gold, 'left', 'Mono', w * 0.59)
    text(code(c, s.footage + (s.thief && s.active ? 5 : 0)), w - x, y, size, ivory, 'right', 'Mono')
  }
  function hero(t, total, closing) {
    const u = 1 - ramp(-0.12, 0.28, t)
    const x = phone ? center : 109,
      align = phone ? 'center' : 'left'
    const y = phone ? (closing ? 1252 : 1190) : closing ? 416 : 401
    if (phone) {
      gradient(h, closing ? 840 : 779, 0.97)
      gradient(0, 362, 0.67)
    } else gradient(0, 1157, 0.96, true)
    const label = closing ? 'TEAM INFINITE CORRIDOR' : 'BANGKOK    /    K9 UNIT'
    const h1 = closing ? 'GOOD BOY' : 'YOU GET'
    const h2 = closing ? 'K9 PATROL' : 'ONE BARK.'
    if (phone) {
      dot(118, 167, 11, red)
      text(label, 157, 167, 32, ivory, 'left', 'Mono', w - 211)
    } else {
      line(x, y - 130, 61, 4, gold)
      text(label, x + 88, y - 130, 25, gold, 'left', 'Mono', 706)
    }
    const size = phone ? 154 : closing ? 161 : 177
    text(h1, x - u * 43, y, size, ivory, align, 'Head', phone ? 911 : 855)
    text(h2, x + u * 55, y + size * 0.892, size, gold, align, 'Head', phone ? 943 : 877)
    const base = y + size * 0.892 + (phone ? 136 : 132)
    text(
      closing ? 'For Mochi, Krit is the whole world.' : 'You’re Mochi. Make it count.',
      x,
      base,
      phone ? 43 : 37,
      ivory,
      align,
      'Bold',
      phone ? 931 : 887
    )
    if (closing) line(0, 0, w, h, 'rgba(1,7,10,' + ramp(total - 0.63, total, t) + ')')
  }
  function challenge(c, t) {
    const words = [
      ['WHO LEFT THE', c.bag?.word.toUpperCase() + ' CASE?'],
      ['WHO LED', 'MIN AWAY?'],
      ['FIVE SECONDS.', 'REMEMBER THEM.'],
    ][c.kind]
    const notes = [
      'Watch the passengers with ' + c.bag?.word + ' suitcases.',
      'Follow the star. Find the helper, too.',
      'Someone takes Krit’s ' + c.item + '.',
    ]
    const a = 1 - ramp(-0.02, 0.23, t)
    const y = phone ? 892 : 464
    const font = phone ? 122 : 151
    if (phone) {
      gradient(0, 1330, 0.7)
      gradient(1920, 642, 0.79)
      line(0, 544, w, 771, '#06101672')
    } else {
      line(0, 0, w, h, '#05101595')
      gradient(0, 358, 0.54)
      gradient(h, 689, 0.66)
    }
    const place = pad(c.kind + 1) + '    /    ' + c.place.toUpperCase()
    text(place, center, y - font * 1.65, phone ? 33 : 27, ivory, 'center', 'Mono')
    tag(c.alert.toUpperCase(), center, y - font * 0.95, phone ? 39 : 34, red, phone ? 322 : 297)
    text(words[0], center - 62 * a, y, font, ivory)
    text(
      words[1],
      center + 62 * a,
      y + font * 0.93,
      font,
      c.kind ? gold : c.variant === 2 ? '#64caff' : '#ff6750'
    )
    text(notes[c.kind], center, y + font * 1.99, phone ? 42 : 39, ivory, 'center', 'Bold')
  }
  function live(s) {
    const c = s.file
    const witness = s.phase === 'witness' || (s.thief && s.review)
    const list = s.thief && !witness
    const seconds = s.phase === 'witness' ? 5 - s.footage : s.remaining
    const portion = seconds / (s.phase === 'witness' ? 5 : c.limit)
    const left = pad(Math.max(1, Math.ceil(seconds - 1e-6)))
    const late = seconds <= 10.00001 && s.phase !== 'witness'
    const hue = late ? red : gold
    const digits = Math.max(1, Math.floor((seconds + 1e-6) * 100))
    const pulse = late ? (seconds % 1) ** 3 : 0
    const deadline = ['GATES CLOSING', 'EXIT 2 CLOSING', 'TAXI LEAVING'][c.kind]
    function countdown(x, y, size) {
      if (!late) {
        text(left, x, y, size, hue, 'center', 'Head', size * 1.72, false)
        return
      }
      text(
        pad(Math.floor(digits / 100)),
        x - size * 0.269,
        y,
        size * (0.947 + 0.04 * pulse),
        red,
        'center',
        'Head',
        size * 1.04,
        false
      )
      text(
        '.' + pad(digits % 100),
        x + size * 0.475,
        y + size * 0.156,
        size * 0.404,
        ivory,
        'center',
        'Mono',
        size * 0.577,
        false
      )
    }
    const headline = witness
      ? 'REMEMBER THE THIEF'
      : s.two
        ? 'WHO STOPPED THEM?'
        : [
            'WHO LEFT THE ' + c.bag?.word.toUpperCase() + ' CASE?',
            'WHO LED MIN AWAY?',
            'WHICH ONE STOLE IT?',
          ][c.kind]
    const watching = s.review
      ? 'REWIND'
      : witness
        ? 'FIVE SECONDS'
        : list
          ? 'LINEUP'
          : s.two
            ? 'SECOND TAG'
            : c.alert.toUpperCase()
    const cue = s.review
      ? 'Watch the same moment again.'
      : witness
        ? 'Hat. Glasses. Strap. Shoes.'
        : s.selected >= 0
          ? s.two
            ? 'Two tags. One bark.'
            : s.thief
              ? 'Number ' + (s.selected + 1) + '. Bark?'
              : s.square
                ? 'Tag the first adult.'
                : 'One bark. Are you sure?'
          : s.two
            ? 'Find the helper.'
            : s.scent
              ? s.thief
                ? 'Compare the straps.'
                : 'Follow the scent trails.'
              : c.kind === 0
                ? 'One passenger walks away without it.'
                : c.kind === 1
                  ? 'Watch the star balloon.'
                  : 'Call out a number.'
    const lineNow = spoken()
    const words =
      lineNow?.words ||
      (late && !s.review && s.selected < 0
        ? s.thief
          ? 'They’re about to leave.'
          : s.two
            ? 'Who tried to save Min?'
            : s.square
              ? 'Don’t let them get away.'
              : 'The exits are closing.'
        : cue)
    const label = lineNow ? ['', 'DISPATCH', 'KRIT'][lineNow.mic] : ''
    const source =
      label ||
      (s.review
        ? 'REWIND'
        : k.view.field
          ? k.view.drive.eyes
            ? 'MOCHI  /  POV'
            : 'DOG CAM'
          : s.scent
            ? 'SCENT'
            : watching)
    if (phone) {
      gradient(0, 688, 0.92)
      gradient(h, 1214, 0.93)
      feed(c, s, 148)
      text(headline, center, 266, 93, ivory, 'center', 'Head', 936)
      ctx.save()
      ctx.translate(center, witness ? 411 : 441)
      if (witness) ctx.scale(0.74, 0.74)
      clip(-146, -105, 292, 210, '#07131ae6')
      countdown(0, -18, 168)
      if (late) {
        line(-146, 105, 292, 45, red)
        text(deadline, 0, 127, 32, ink, 'center', 'Head', 273, false)
      }
      line(-113, 72, 226, 8, '#364348')
      line(-113, 72, 226 * portion, 8, hue)
      ctx.restore()
      const ty = 1464
      if (!witness) tag(source, center, ty, 37, s.scent ? mint : s.review ? ivory : late ? red : gold, 300)
      if (words.length > 29) {
        const parts = words.split(' ')
        let at = 1
        while (at < parts.length - 1 && parts.slice(0, at).join(' ').length < words.length * 0.45) at++
        text(parts.slice(0, at).join(' '), center, ty + 74, 50, ivory, 'center', 'Bold', 920)
        text(parts.slice(at).join(' '), center, ty + 137, 50, ivory, 'center', 'Bold', 920)
      } else text(words, center, ty + (witness ? 95 : 90), 50, ivory, 'center', 'Bold', 910)
    } else {
      gradient(0, 308, 0.82)
      gradient(h, 817, 0.89)
      feed(c, s, 69)
      text(headline, 75, 132, 58, ivory, 'left', 'Head', 701)
      clip(center - 115, 29, 230, 131, '#07131ae5')
      countdown(center, 85, 98)
      if (late) {
        line(center - 115, 160, 230, 38, red)
        text(deadline, center, 179, 29, ink, 'center', 'Head', 213, false)
      }
      line(center - 93, 141, 186, 6, '#41484b')
      line(center - 93, 141, 186 * portion, 6, hue)
      tag(source, 195, 979, 28, s.review ? ivory : s.scent ? mint : gold, 240)
      text(words, center, 982, 43, ivory, 'center', 'Bold', 1156)
      text('CASE  ' + pad(c.kind + 1) + '  /  03', w - 75, 981, 26, gold, 'right', 'Mono')
    }
    if (s.review) {
      const a = phone ? 435 : 512,
        cy = phone ? 1628 : 1032
      line(center - a / 2, cy, a, 5, '#44484c')
      line(center - a / 2, cy, (a * s.review) / s.reviewLength, 5, ivory)
    }
    if (late) {
      const pulse = (seconds < 5.01 ? 0.217 : 0.111) + 0.158 * (seconds % 1) ** 4
      const fill = ctx.createRadialGradient(
        center,
        h * 0.5,
        w * 0.14,
        center,
        h * 0.5,
        Math.hypot(w, h) * 0.51
      )
      fill.addColorStop(0, 'transparent')
      fill.addColorStop(1, 'rgba(233,45,21,' + pulse + ')')
      line(0, 0, w, h, fill)
    }
  }
  function composite(shot, t, duration, cutTime) {
    const state = k.w
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    // First draw must be synchronous with WebGL. A fresh 3D frame is used at
    // every video timestamp, including the two closeups and all the replays.
    ctx.drawImage(source, 0, 0, w, h)
    const shade = ctx.createRadialGradient(
      center,
      h * 0.48,
      w * 0.19,
      center,
      h * 0.48,
      Math.hypot(w, h) * 0.51
    )
    shade.addColorStop(0, 'transparent')
    shade.addColorStop(1, '#000e1b70')
    line(0, 0, w, h, shade)
    if (shot === 'intro' || shot === 'end') hero(t, duration, shot === 'end')
    else if (shot === 'card') challenge(state.file, t)
    else if (shot === 'camera') {
      if ((!state.thief && !k.view.field) || state.review) {
        for (let i = 1; i < h; i += 5) line(0, i, w, 1, '#04182510')
      }
      k.hud.draw()
      k.hud.marks(state, k.view)
      ctx.drawImage(glass, 0, 0, w, h)
      live(state)
    } else {
      ctx.drawImage(glass, 0, 0, w, h)
    }
    // Short, low-opacity video switch on edits, never a full white flash.
    if (cutTime < 0.12) {
      const amount = 1 - ramp(0, 0.12, cutTime)
      ctx.save()
      ctx.globalAlpha = amount
      line(0, 0, w, h, '#90daee1c')
      for (let band = 0; band < 6; band++) {
        const y = h * ((0.731 * band + 0.32 + cutTime * 4) % 1)
        line(0, y, w, band % 2 ? 2 : 6, '#a9ebfa38')
      }
      ctx.restore()
    }
    return canvas
  }
  return composite
}

window.patrolCut = async (config) => {
  const { vertical, short, pitch, frequency: fps, challenge } = config
  const g = jam.game,
    k = g.watch
  const banks = [voiceBank(calls), voiceBank(voiceover)]
  reel.radio = (sound) => new Radio(sound, ...banks)
  const script = []
  const spoken = () => (script.at(-1)?.end + 0.1 >= index / fps ? script.at(-1) : null)
  const composite = titles(config, k, spoken)
  let index = 0,
    muted = false,
    drive = ''
  const timeline = []
  const cue = (...args) => {
    if (!muted) reel.cue(...args)
  }
  const say = (when, key) => [
    when,
    () => {
      const clip = banks[0](key) || banks[1](key)
      if (!clip) throw Error('Missing line ' + key)
      const start = index / fps
      const last = script.at(-1)
      if (last && last.end + 0.024 > start)
        throw Error('Voice ' + key + ' overlaps ' + last.key + ' at ' + start + ' until ' + last.end)
      script.push({ key, words: clip.words, mic: clip.mic, start, end: start + clip.duration })
      cue('voice', key)
    },
  ]
  g.fx = (name, pan) => cue('fx', name, pan)
  g.score = (name) => cue('music', name)
  g.room = (name) => cue('ambience', name)
  g.ambience = (_dt, speed, danger) => {
    const v = Math.max(0.1, Math.round(100 * danger) / 100)
    const state = v + ' / ' + speed
    if (!muted && drive !== state) {
      cue('play', v, speed)
      drive = state
    }
  }
  const dt = 1 / fps
  const refresh = () => jam.step(1, 0)
  const edit = (seconds) => {
    muted = true
    const n = Math.ceil(seconds / 0.4)
    if (n > 0) jam.step(n, seconds / n)
    muted = false
    cue('fx', 'feed')
    refresh()
  }
  const take = async (label, shot, seconds, actions = []) => {
    const n = Math.round(seconds * fps)
    const track = actions.map(([when, fn]) => [Math.round(when * fps), fn])
    const start = index / fps
    const prefix = pad(timeline.length + 1) + '-' + label
    timeline.push({ label, start, end: start + n / fps })
    console.log('CUT', prefix, start.toFixed(2), k.w?.phase || k.screen, k.w?.remaining?.toFixed(1) || '')
    for (let frame = 0; frame < n; frame++) {
      const t = frame * dt
      const cut = frame === 0
      for (const [when, fn] of track) if (frame === when) fn()
      // Dip the eye-level view towards the shoe clue, then lift back to
      // the jackets, like a vertical drag of the live camera.
      if (label === 'eyes') {
        const tilt = (u) => ramp(0.94, 1.89, u) * (1 - ramp(2.89, 3.87, u))
        k.view.drag(0, ((tilt(t) - tilt(t - dt)) * 0.276 * Math.max(innerHeight, 400)) / 1.74)
      }
      if (frame === 0 || label === 'eyes' || track.some(([when]) => when === frame)) refresh()
      const expected = { card: ['brief'], camera: ['live', 'witness'], run: ['sent'], proof: ['proof'] }[shot]
      if (expected && !expected.includes(k.w?.phase))
        throw Error('Unexpected ' + k.w?.phase + ' in ' + label + ' at ' + t)
      const original = composite(shot, t, n * dt, t)
      if (!config.proof && timeline.length === 1 && frame === Math.round(n * 0.48))
        await window.saveStill('cover', original.toDataURL('image/jpeg', 0.964))
      if (frame === Math.round(n * 0.48) || (config.proof && frame % fps === 0)) {
        await window.saveStill(prefix + '-' + pad(frame, 3), original.toDataURL('image/jpeg', 0.9))
      }
      await reel.frame(original, cut)
      index++
      jam.step(1, dt)
    }
  }
  const scent = () => k.command('scent')
  const review = () => k.command('review')
  const zoom = () => k.command('zoom')
  const tag = () => k.command('bark')
  const lock = (id) => {
    const target = k.view.targets[id]
    if (target.x < 0 || target.y < 0 || target.x >= 1 || target.y >= 1) throw Error('Off-screen pick')
    k.w.lock(k.view.hit(target.x, target.y, k.w.scent))
    if (k.w.selected !== id) throw Error('Occluded pick at ' + index / fps)
  }
  const pick = () => lock(k.w.file.answer)
  const helper = () => lock(k.w.file.helper)
  const portraitZoom = () => {
    if (vertical && !k.w.thief) k.view.zoomBy(1.225, -1)
  }
  // All movements use the same controls and locomotion limits as live play.
  // The jumps to the end of a clock are edits, never changes to the case.
  const camera = () => k.command('camera')
  const down =
    (s = 'W') =>
    () =>
      k.key('Key' + s)
  const up =
    (s = 'W') =>
    () =>
      k.releaseKey('Key' + s)
  const cutTo = (remaining) => {
    if (k.w.phase !== 'live' || k.w.remaining < remaining || k.w.review) throw Error('Invalid clock edit')
    edit(k.w.remaining - remaining)
    cue('fx', remaining <= 5 ? 'countIn' : 'deadline')
  }
  const feedback = async (kind) => {
    tag()
    if (!k.w.success) throw Error('Call was not accepted')
    const shout = kind === 0 ? 'go' : kind === 1 ? 'chase' : 'hurry'
    const quickFinish = pitch && kind === 2
    const react = [say(quickFinish ? 1.08 : 1.6, 'safe' + kind)]
    if (kind !== 2 || !short) react.unshift(say(0.36, shout))
    await take('dash-' + kind, 'run', quickFinish ? 2 : short ? 2.5 : 2.8, react)
    if (k.w.phase === 'sent') jam.step(1, 2.86 - k.w.age)
    if (k.w.phase !== 'proof') throw Error('Replay failed')
    if (pitch) {
      // Cut straight from the interception to the next call, without a replay.
      k.command('next')
      refresh()
      return
    }
    if (!short) {
      const tags = [
        [say(0.18, 'show'), say(2.12, 'first')],
        [say(1.02, 'star'), say(4.63, 'help')],
        [say(0.44, 'last')],
      ][kind]
      await take('replay-' + kind, 'proof', k.w.duration - 0.18, tags)
    } else if (kind === 0) {
      edit(1.43)
      await take('drop', 'proof', 2, [say(0, 'first')])
    } else if (kind === 1) {
      edit(0.88)
      await take('min', 'proof', 8 / 6, [say(0.115, 'star')])
      edit(2.61)
      await take('stop', 'proof', 10 / 6, [say(0.342, 'help')])
    } else {
      edit(0.54)
      await take('match', 'proof', 13 / 6, [say(0, challenge !== null ? 'other' : 'last')])
    }
    if (k.w.phase === 'proof') k.command('next')
    refresh()
  }
  // Cut into each incident just before the clue. Keep the five-second memory
  // test intact and run the original voices and pursuit animations at 1x.
  const pitchCase = async (kind) => {
    if (kind === 0) {
      edit(k.w.file.event - 2.25)
      await take('terminal', 'camera', 26 / 6, [say(2.84, 'look')])
      cutTo(4.12)
      await take('last-call', 'camera', 22 / 6, [
        [0, scent],
        say(0.1, 'close'),
        [0.78, pick],
        [1.36, camera],
        say(1.56, 'find'),
        [1.87, scent],
        [1.94, down()],
        [2.82, up()],
      ])
    } else if (kind === 1) {
      edit(k.w.file.event - 0.77)
      await take('square', 'camera', 34 / 6, [say(1.02, 'lead'), say(3.06, 'wait')])
      cutTo(3.66)
      await take('last-call', 'camera', 19 / 6, [
        [0, scent],
        [0.2, pick],
        say(0.05, 'run1'),
        [1.02, tag],
        say(1.3, 'second'),
        [1.95, helper],
        [2.48, camera],
      ])
    } else {
      await take('witness', 'camera', 5, [say(0.89, 'fiveOnly'), say(3.54, 'face')])
      await take('lineup', 'camera', 10 / 6, [say(0.4, 'number')])
      cutTo(3.3)
      await take('last-call', 'camera', 17 / 6, [
        [0, camera],
        [0.17, down('D')],
        [0.5, up('D')],
        [0.55, down()],
        [1.12, up()],
        say(1.5, 'run2'),
        [1.62, camera],
        [2.03, pick],
      ])
    }
  }
  const alert = () => (k.w.thief ? k.w.file.item : k.w.square ? 'kid' : k.w.file.bag.word)
  if (challenge !== null) {
    // The three short films play all 22 seconds on the clock without
    // edits. They use a different cast to preserve the stage answers.
    const seed = [150, 130, 74][challenge]
    k.practice({ kind: challenge, seed, level: 2, variant: random(seed ^ 199).int(3) })
    await take('challenge', 'card', 2.5, [say(0.09, alert())])
    k.command('next')
    refresh()
    portraitZoom()
    if (challenge === 0) {
      await take('gate', 'camera', 7.66, [say(0.28, 'watch'), say(4.61, 'look')])
      await take('second-look', 'camera', 4, [[0, review], say(0.27, 'replay')])
      await take('trace', 'camera', 4.52, [
        [0, camera],
        say(0.41, 'ten'),
        [0.62, down()],
        [1.38, up()],
        [2.04, scent],
        say(2.1, 'find'),
      ])
      await take('last-call', 'camera', k.w.remaining - 0.4, [
        [0, camera],
        say(0.91, 'five'),
        [2.42, pick],
        [3.06, zoom],
        say(3.42, 'close'),
      ])
    } else if (challenge === 1) {
      await take('balloon', 'camera', 8.6, [say(0.18, 'min'), say(3.18, 'lead'), say(6.59, 'wait')])
      await take('two-tags', 'camera', 6.26, [
        [0, review],
        say(0.55, 'two'),
        say(3.59, 'ten'),
        say(4.84, 'point'),
      ])
      await take('catch-up', 'camera', 3.2, [
        [0, camera],
        [0.23, down()],
        [0.74, up()],
        [1.02, scent],
        say(0.82, 'find'),
        say(2.29, 'five'),
      ])
      await take('last-call', 'camera', k.w.remaining - 0.4, [
        [0, camera],
        [0.12, pick],
        [1.07, tag],
        say(1.17, 'second'),
        [2.42, helper],
      ])
    } else {
      await take('witness', 'camera', 5, [say(0.33, 'fiveOnly'), say(3.07, 'face')])
      await take('lineup', 'camera', 4.4, [say(0.4, 'six'), say(2.58, 'anyone')])
      await take('closer', 'camera', 4.8, [
        [0, camera],
        [0.49, down('A')],
        [0.9, up('A')],
        [1.08, down()],
        [1.87, up()],
        say(1.04, 'eyes'),
        [2.34, zoom],
        say(3.23, 'show'),
      ])
      await take('which-one', 'camera', 5.32, [[0, review], say(0.4, 'boots'), say(2.88, 'ten')])
      await take('last-call', 'camera', k.w.remaining - 0.4, [
        [0, camera],
        [0.52, scent],
        say(0.71, 'instinct'),
        say(2.58, 'five'),
        [3.25, scent],
        say(4.4, 'run2'),
        [5.68, pick],
      ])
    }
    await feedback(challenge)
  } else {
    cue('ambience', 'terminal')
    cue('music', 'patrol')
    cue('play', 0.38, 0)
    cue('fx', 'pulse')
    cue('fx', 'countIn')
    await take('one-bark', 'intro', short ? 13 / 6 : 2.65, [
      say(0.105, 'intro'),
      [short ? 1.97 : 2.1, () => cue('fx', 'bark')],
    ])
    k.run('pitch')
    for (let kind = 0; kind < 3; kind++) {
      if (k.w.file.kind !== kind) throw Error('Wrong call ' + kind)
      await take('case-' + kind, 'card', pitch ? 1.5 : short ? 14 / 6 : 2.67, [say(0.13, alert())])
      k.command('next')
      refresh()
      portraitZoom()
      if (pitch) {
        await pitchCase(kind)
      } else if (kind === 0) {
        if (short) {
          await take('terminal', 'camera', 6, [say(0.3, 'door'), say(4.75, 'look')])
          cutTo(4.12)
          await take('last-call', 'camera', 22 / 6, [
            [0, scent],
            say(0.45, 'close'),
            [0.78, pick],
            [1.61, camera],
            [1.87, scent],
            [1.94, down()],
            [2.82, up()],
          ])
        } else {
          await take('terminal', 'camera', 7.73, [say(0.36, 'door'), say(3.01, 'watch'), say(6.18, 'look')])
          await take('second-look', 'camera', 3.87, [[0, review], say(0.29, 'replay')])
          cutTo(9.97)
          await take('from-the-floor', 'camera', 4.98, [
            [0, camera],
            say(0.07, 'ten'),
            [0.27, down()],
            [1.13, up()],
            [1.53, scent],
            say(1.61, 'find'),
            [2.91, zoom],
            say(3.18, 'save'),
          ])
          await take('last-call', 'camera', 4.44, [
            [0, camera],
            say(0.1, 'five'),
            [1.47, pick],
            [2.31, zoom],
            say(2.87, 'close'),
          ])
        }
      } else if (kind === 1) {
        if (short) {
          await take('square', 'camera', 8, [say(0.26, 'min'), say(3.52, 'lead'), say(6.36, 'wait')])
          cutTo(4.66)
          await take('last-call', 'camera', 25 / 6, [
            [0, scent],
            [0.42, pick],
            say(0.05, 'run1'),
            [1.31, tag],
            say(1.49, 'second'),
            [2.72, helper],
            [3.28, camera],
          ])
        } else {
          await take('square', 'camera', 8.67, [say(0.22, 'min'), say(3.5, 'lead'), say(6.97, 'wait')])
          await take('retrace', 'camera', 6.2, [[0, review], say(0.59, 'two'), say(4.28, 'point')])
          cutTo(9.98)
          await take('on-foot', 'camera', 4.9, [
            [0, camera],
            say(0.12, 'ten'),
            [0.41, down('D')],
            [0.92, up('D')],
            [1.05, down()],
            [1.96, up()],
            [2.12, scent],
            say(2.17, 'follow'),
            say(3.5, 'run1'),
          ])
          await take('last-call', 'camera', 4.71, [
            [0, camera],
            say(0.11, 'five'),
            [0.55, pick],
            [1.52, tag],
            say(1.64, 'second'),
            [3.12, helper],
          ])
        }
      } else {
        await take('witness', 'camera', 5, [say(0.23, 'fiveOnly'), say(3, 'face')])
        if (k.w.phase !== 'live') throw Error('The lineup must open at five seconds')
        if (short) {
          await take('lineup', 'camera', 17 / 6, [say(0.1, 'number')])
          cutTo(3.97)
          await take('last-call', 'camera', 21 / 6, [
            [0, camera],
            say(0.33, 'run2'),
            [0.17, down('D')],
            [0.5, up('D')],
            [0.55, down()],
            [1.12, up()],
            [1.75, camera],
            [2.32, pick],
          ])
        } else {
          await take('lineup', 'camera', 3.37, [say(0.42, 'number')])
          await take('closer', 'camera', 4.43, [
            [0, camera],
            [0.22, down('D')],
            [0.73, up('D')],
            [1.15, down()],
            [1.8, up()],
            say(0.58, 'eyes'),
            say(2.41, 'anyone'),
          ])
          cutTo(9.85)
          await take('eyes', 'camera', 4.83, [
            [0, zoom],
            say(0.09, 'ten'),
            [0.44, down('A')],
            [0.65, up('A')],
            say(1.47, 'boots'),
            [3.23, scent],
            say(3.5, 'instinct'),
          ])
          await take('last-call', 'camera', 4.64, [
            [0, camera],
            say(0.09, 'five'),
            [1.41, scent],
            say(2, 'run2'),
            [3.36, pick],
          ])
        }
      }
      await feedback(kind)
    }
  }
  if (k.screen !== 'result' || k.session.wins !== (challenge === null ? 3 : 1))
    throw Error('Incomplete game capture')
  cue('play', 0, 0)
  cue('music', 'home')
  const duration = challenge !== null ? 3 : short ? 18 / 6 : 4.46
  await take(
    'good-boy',
    'end',
    duration,
    challenge !== null
      ? [say(0.55, 'pet')]
      : short
        ? [say(pitch ? 0.18 : 0.49, 'ending')]
        : [say(0.27, 'ending'), say(2.81, 'home')]
  )
  const data = await reel.done()
  return { ...data, timeline, script, points: k.session.points, wins: k.session.wins }
}
