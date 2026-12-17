// Screen-space marks sit on the projected bodies and the actual paths.
// They stay crisp when the renderer lowers its 3D resolution.
import { clamp, pad, PI, sin, ramp } from '../math.js'
import { at, lookName } from './cases.js'
const gold = '#ffcd53',
  red = '#ff674f',
  ivory = '#fff7e7',
  mint = '#83efce',
  ink = '#08171d'
const tau = PI * 2
export function overlay(canvas) {
  const g = canvas.getContext('2d')
  let W, H, S, tall, small
  const px = (f) => f * S
  function resize() {
    W = innerWidth
    H = innerHeight
    const d = Math.min(2, devicePixelRatio)
    canvas.width = Math.round(W * d)
    canvas.height = Math.round(H * d)
    g.setTransform(d, 0, 0, d, 0, 0)
    tall = W / H < 1
    small = W <= 700 || H < 510
    S = Math.min(tall ? W / 480 : W / 1280, H / (tall ? 840 : 720))
    S = Math.max(small ? 0.63 : 0.75, S)
  }
  resize()
  function rect(x, y, w, h, col) {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  function txt(
    label,
    x,
    y,
    n,
    colour = ivory,
    align = 'center',
    font = 'Head',
    max = W * 0.94,
    shadow = true
  ) {
    g.save()
    g.fillStyle = colour
    g.textAlign = align
    g.textBaseline = 'middle'
    g.font = px(n) + 'px ' + font + ', sans-serif'
    if (shadow) {
      g.shadowColor = '#020808ea'
      g.shadowBlur = px(6)
      g.shadowOffsetY = px(1.8)
    }
    g.fillText(label, x, y, max)
    g.restore()
  }
  function band(x, y, w, h, accent, fill = '#07141ae8') {
    const cut = px(7)
    g.fillStyle = fill
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + w, y)
    g.lineTo(x + w, y + h - cut)
    g.lineTo(x + w - cut, y + h)
    g.lineTo(x, y + h)
    g.fill()
    if (accent) rect(x, y, px(3), h, accent)
  }
  function dot(x, y, r, colour) {
    g.fillStyle = colour
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    g.fill()
  }
  function corners(x, y, hw, hh, col, w = 2, L = 11) {
    g.save()
    g.shadowColor = '#000b'
    g.shadowBlur = px(3)
    g.strokeStyle = col
    g.lineWidth = px(w)
    g.lineJoin = 'round'
    const l = Math.min(px(L), hw * 0.63, hh * 0.54)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        g.beginPath()
        g.moveTo(x + hw * i, y + (hh - l) * j)
        g.lineTo(x + hw * i, y + hh * j)
        g.lineTo(x + (hw - l) * i, y + hh * j)
        g.stroke()
      }
    g.restore()
  }
  function gradient(top, h, opacity, clr = '6,15,20') {
    const bg = g.createLinearGradient(0, top, 0, top + h)
    bg.addColorStop(0, 'rgba(' + clr + ',' + opacity + ')')
    bg.addColorStop(1, 'rgba(' + clr + ',0)')
    rect(0, top, W, h, bg)
  }
  function stamp(w, x, y) {
    const sec = [25347, 55578, 72934][w.file.kind] + Math.max(0, w.footage) + (w.thief && w.active ? 5 : 0)
    const code = [
      pad(Math.floor(sec / 3600)),
      pad(Math.floor(sec / 60) % 60),
      pad(Math.floor(sec) % 60),
      pad(Math.floor(sec * 25) % 25),
    ].join(':')
    txt(code, x, y, 13, '#fffaefc7', 'right', 'Mono')
  }
  function ring(q, colour, r, alpha = 1) {
    const x = q.x * W,
      y = q.foot * H
    g.save()
    g.globalAlpha = alpha
    g.lineWidth = px(2.25)
    g.strokeStyle = colour
    g.shadowColor = ink
    g.shadowBlur = px(3)
    g.beginPath()
    g.ellipse(x, y, r, r * 0.42, 0, 0, tau)
    g.stroke()
    g.restore()
  }
  function badge(text, x, y, color, fs = 15, wide = 0) {
    const width = px(wide || text.length * fs * 0.56 + 22),
      h = px(fs + 8)
    band(x - width / 2, y - h / 2, width, h, null, color)
    txt(text, x, y - 0.6 * S, fs, ink, 'center', 'Head', width * 0.92, false)
  }
  function track(v, w, id, colour = gold, duration = 4) {
    const p = w.file.crowd[id],
      t = w.footage
    if (!p.track) return
    let prev
    for (let j = 0; j <= 42; j++) {
      const f = j / 42,
        q = v.v.project(at(p, Math.max(0, t - duration * (1 - f))), 0.05)
      if (q.behind || Math.abs(q.x) > 3 || Math.abs(q.y) > 3) {
        prev = null
        continue
      }
      const x = q.x * W,
        y = q.y * H
      g.save()
      g.globalAlpha = 0.12 + 0.85 * f
      g.strokeStyle = colour
      g.lineWidth = px(0.8 + f * 2.1)
      g.lineCap = 'round'
      g.shadowColor = '#301200'
      g.shadowBlur = px(4)
      if (prev) {
        g.beginPath()
        g.moveTo(...prev)
        g.lineTo(x, y)
        g.stroke()
      }
      if (j % 3 === 0) dot(x, y, px(1 + f * 2.6), ivory)
      prev = [x, y]
      g.restore()
    }
  }
  function tag(q, colour, word, thin = false) {
    if (!q || q.behind || q.hidden || q.h > H * 2 || q.x < -0.1 || q.x > 1.1) return
    const height = Math.max(px(36), q.h),
      width = height * 0.412
    const x = q.x * W,
      y = (q.top + q.foot) * 0.5 * H
    if (q.number) {
      corners(x, y, height * 0.21, height * 0.526, colour, thin ? 1.6 : 3.8, thin ? 11 : 22)
      return
    }
    corners(x, y, width, height * 0.57, colour, thin ? 1.38 : 2.75, thin ? 7 : 14)
    if (!thin && height < H * 0.41) ring(q, colour, width * 0.91)
    if (word) badge(word, x, y - height * 0.57 - px(17), colour, 15)
  }
  function timer(w, witness = false) {
    const total = witness ? 5 : w.file.limit
    const left = witness ? total - w.footage : w.remaining
    const critical = left <= 10.001 && !witness && !w.relaxed
    const color = critical ? red : witness ? ivory : gold
    const x = W / 2,
      y = (tall ? 103 : 17) * S,
      d = tall ? (w.thief ? 0.92 : 1.13) : 1
    const width = px((critical ? 171 : 144) * d),
      height = px(78 * d)
    band(x - width / 2, y, width, height, null, '#061015eb')
    const value =
      w.relaxed && !witness
        ? '∞'
        : pad(critical ? Math.floor(left + 1e-6) : Math.ceil(Math.max(0.0001, left - 1e-6)))
    const pulse = critical && !w.reduced ? (left % 1) ** 4 : 0
    txt(
      value,
      x - (critical ? px(19 * d) : 0),
      y + px(33 * d),
      (61 + 3 * pulse) * d,
      color,
      'center',
      'Head',
      width * 0.85,
      false
    )
    if (critical) {
      txt(
        '.' + pad(Math.floor(left * 100 + 1e-6) % 100),
        x + px(39 * d),
        y + px(41 * d),
        27 * d,
        ivory,
        'center',
        'Mono',
        px(53 * d),
        false
      )
      rect(x - width / 2, y, width, px(3), red)
    }
    if (!w.relaxed || witness) {
      const line = width - px(18),
        ly = y + height - px(10)
      rect(x - line / 2, ly, line, px(4), '#3b4341')
      rect(x - line / 2, ly, line * clamp(left / total), px(4), color)
    }
    if (critical && !w.relaxed) {
      if (!w.review && (!w.thief || !tall)) {
        rect(x - width / 2, y + height, width, px(23), red)
        txt(
          ['GATES CLOSING', 'EXIT 2 CLOSING', 'TAXI LEAVING'][w.file.kind],
          x,
          y + height + px(10.65),
          16,
          ink,
          'center',
          'Head',
          width * 0.9,
          false
        )
      }
      const opacity = 0.065 + (left < 5 ? 0.105 : 0.04) + 0.16 * pulse
      gradient(0, H * 0.25, opacity, '234,48,19')
      gradient(H, -H * 0.32, opacity, '234,48,19')
      const glow = g.createRadialGradient(
        x,
        H * 0.5,
        Math.min(W, H) * 0.32,
        x,
        H * 0.5,
        Math.hypot(x, H * 0.5)
      )
      glow.addColorStop(0, 'transparent')
      glow.addColorStop(1, 'rgba(221,35,9,' + (opacity + 0.13) + ')')
      g.fillStyle = glow
      g.fillRect(0, 0, W, H)
    }
  }
  function liveLook(w, unit, what) {
    const e = px(tall ? 19 : 32)
    const y = px(tall ? 32 : 39)
    gradient(0, tall ? px(145) : px(194), 0.81)
    gradient(H, -px(tall ? 228 : 158), 0.82)
    dot(e + px(5), y, px(4.5), red)
    txt(unit.toUpperCase(), e + px(19), y, small ? 16 : 14, gold, 'left', 'Mono', W * (tall ? 0.62 : 0.38))
    txt(what, e, y + px(34), tall ? 31 : 30, ivory, 'left', 'Head', W * (tall ? 0.91 : 0.399))
    if (!tall) stamp(w, W - px(33), px(90))
  }
  function opener(w, state) {
    const c = w.file,
      t = w.age
    const gone = ramp(3.45, 3.09, t)
    const u = clamp(t * 4 + 0.15)
    const h = H * (tall ? 0.48 : 0.51),
      fs = tall ? 52 : 74
    const lines = [
      ['WHO LEFT THE', c.bag?.word.toUpperCase() + ' CASE?'],
      ['WHO TOOK MIN', 'BY THE HAND?'],
      ['FIVE SECONDS.', 'REMEMBER THEM.'],
    ][c.kind]
    const words = [c.clue, 'Tag the kidnapper, then the helper.', 'Watch who takes Krit’s ' + c.item + '.'][
      c.kind
    ]
    g.save()
    g.globalAlpha = gone
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, '#03111642')
    grd.addColorStop(0.33, '#051318c9')
    grd.addColorStop(0.65, '#051318dc')
    grd.addColorStop(1, '#05131843')
    rect(0, 0, W, H, grd)
    const info = state.mode === 'endless' ? 'CALL ' + pad(state.number + 1) : 'CASE ' + pad(c.kind + 1)
    const top = h - px(tall ? 115 : 139)
    txt(
      info + '   /   ' + c.place.toUpperCase(),
      W * 0.5,
      top - px(26),
      tall ? 15 : 16,
      ivory,
      'center',
      'Mono'
    )
    badge(c.alert.toUpperCase(), W * 0.5, top + px(9), red, 18, 168)
    txt(lines[0], W * 0.5 - px((1 - u) * 42), h - px(fs * 0.61), fs, ivory, 'center', 'Head', W * 0.91)
    txt(lines[1], W * 0.5 + px((1 - u) * 42), h + px(fs * 0.29), fs, gold, 'center', 'Head', W * 0.91)
    txt(words, W * 0.5, h + px(tall ? 74 : 91), tall ? 21 : 24, ivory, 'center', 'Bold', W * 0.91)
    const yy = h + px(tall ? 119 : 140)
    rect(W / 2 - px(86), yy, px(172), px(3), '#eef2ed44')
    rect(W / 2 - px(86), yy, px((172 * t) / 3.45), px(3), gold)
    g.restore()
  }
  // Numbers and people are both touch targets. Lay them out before the
  // pointer hit test so the visible highlight also works over a number.
  function lineup(v) {
    const d = px(tall ? 47 : 44)
    const e = Math.min(W / (v.targets.length + 1.7), d * 1.24)
    for (const q of v.targets) {
      const y = q.foot * H + px(tall ? 34 : 31)
      q.number = { x: q.x * W, y: v.field ? Math.min(y, H - px(tall ? 205 : 115)) : y, e, d }
    }
  }
  function targeting(w, v) {
    const q = v.targets[w.selected],
      d = v.drive
    const tint = v.aim >= 0 ? gold : ivory
    const centerX = W * 0.5,
      centerY = H * 0.5
    g.save()
    g.shadowColor = ink
    g.shadowBlur = px(4)
    const focus = v.targets[v.aim]
    if (!q && focus && !focus.hidden && !focus.behind) {
      const u = clamp(focus.h * 0.17, px(15), W * 0.155)
      const r = clamp(focus.h * 0.38, px(26), H * 0.27)
      corners(focus.x * W, clamp(focus.y * H, r + px(18), H - r - px(26)), u, r, ivory, 2.1, 13)
    }
    dot(centerX, centerY, px(4.7), ink)
    dot(centerX, centerY, px(3), tint)
    corners(centerX, centerY, px(12), px(12), tint, 2, 5.5)
    if (q) {
      const metres = Math.hypot(q.p.x - d.x, q.p.z - d.z)
      const off = q.behind || q.hidden || q.x < 0.04 || q.x > 0.96 || q.y < 0.14 || q.y > 0.84
      if (off) {
        const angle = d.bearing(q.p) - d.yaw
        const dir = sin(angle) > 0 ? 1 : -1
        const x = dir > 0 ? W - px(55) : px(55)
        badge(
          (dir < 0 ? '< ' : '') + metres.toFixed(1) + ' M' + (dir > 0 ? ' >' : ''),
          x,
          H * 0.49,
          gold,
          18,
          86
        )
      }
    }
    g.restore()
  }
  function marks(w, v) {
    const c = w.file
    if (w.phase === 'live' && !w.review) {
      if (w.scent && !w.thief) {
        for (const id of c.short) {
          if (!v.field) track(v, w, id)
          const q = v.targets[id]
          if (q.hidden || q.behind || q.h > H * 1.6) continue
          if (!v.field) ring(q, gold, Math.max(q.h * 0.4, px(12)))
          const x = q.x * W,
            y = q.top * H - px(10)
          dot(x, y, px(5.5), ink)
          dot(x, y, px(3.6), gold)
        }
      }
      if (w.thief) {
        for (const q of v.targets) {
          if (q.hidden || q.behind || q.x < -0.06 || q.x > 1.06) continue
          const on = q.id === w.selected,
            near = q.id === v.hover
          const colour = on ? gold : near ? ivory : '#0a171dee'
          const { x, y, e, d } = q.number
          if (w.scent && !c.short.includes(q.id)) {
            const width = v.field ? Math.min(W * 0.23, q.h * 0.43) : v.targets[1].x * W - v.targets[0].x * W
            rect(x - width * 0.48, q.top * H - px(18), width * 0.96, q.h + px(40), '#07121da6')
          }
          band(x - e / 2, y - d / 2, e, d, on ? ivory : gold, colour)
          txt(String(q.id + 1), x, y - px(1), 31, near || on ? ink : ivory, 'center', 'Head', e * 0.78, false)
        }
      }
      if (v.field) targeting(w, v)
      if (w.first >= 0) tag(v.targets[w.first], red, '1')
      if (v.hover !== w.selected && v.hover !== w.first) tag(v.targets[v.hover], ivory, '', true)
      if (w.selected >= 0) {
        const q = v.targets[w.selected]
        tag(
          q,
          gold,
          w.thief
            ? ''
            : w.two
              ? '2'
              : v.field
                ? Math.hypot(q.p.x - v.drive.x, q.p.z - v.drive.z).toFixed(1) + ' M'
                : 'LOCK'
        )
      }
    }
  }
  function live(w, v, state, holding) {
    const c = w.file,
      witness = w.phase === 'witness' || (w.thief && w.review)
    const label = holding
      ? 'ON HOLD'
      : w.review
        ? 'REWIND'
        : witness
          ? 'WITNESS'
          : w.thief
            ? 'LINEUP'
            : 'LIVE'
    const title = witness ? 'Remember the thief' : w.two ? 'Who stepped in?' : c.ask
    marks(w, v)
    const unit =
      v.field && !holding
        ? v.drive.eyes
          ? 'MOCHI   /   EYE LEVEL'
          : 'MOCHI   /   K9 CAM'
        : label + '  /  ' + c.camera + '  ' + c.place
    liveLook(w, unit, title)
    timer(w, witness && !w.review)
    if (w.review) {
      const y = tall ? H - px(188) : H - px(131)
      badge('REWIND   /   ' + w.review.toFixed(1) + ' s', W / 2, y, gold, 17, 186)
      rect(W / 2 - px(94), y + px(20), px((188 * w.review) / w.reviewLength), px(3), gold)
    } else if (witness) {
      txt(
        'HAT    /    GLASSES    /    STRAP    /    SHOES',
        W / 2,
        H - px(tall ? 102 : 53),
        tall ? 15 : 18,
        gold,
        'center',
        'Mono'
      )
    } else {
      const y = tall ? H - px(149) : H - px(47)
      const label = holding
        ? w.selected < 0
          ? 'Vote now. Pick a person.'
          : 'Resume to confirm your pick'
        : w.flash > 0
          ? w.hint
          : w.waiting
            ? w.square
              ? 'Follow the star balloon'
              : 'Watch the ' + c.bag.word + ' cases'
            : w.closing > 0 && w.selected < 0 && !w.two
              ? w.thief
                ? 'They’re leaving. Pick a number!'
                : w.square
                  ? 'They’re getting away. Tag the adult!'
                  : 'Exits closing. Who left the case?'
              : v.field && w.selected < 0 && v.aim >= 0
                ? w.two
                  ? 'Lock on to the helper'
                  : w.thief
                    ? 'Lock on to number ' + (v.aim + 1)
                    : 'Lock on to this person'
                : w.two
                  ? w.selected < 0
                    ? 'Select the helper'
                    : 'Bark to confirm both'
                  : w.selected >= 0
                    ? w.square
                      ? 'Tag the kidnapper'
                      : 'Bark to stop them'
                    : w.square
                      ? 'Select who led Min away'
                      : w.thief
                        ? 'Pick a number'
                        : 'Select a passenger'
      if (!tall && W > 850) {
        txt(label, W * 0.5, y - px(5), 22, ivory, 'center', 'Label', W * 0.31)
        txt(
          (state.mode === 'endless'
            ? 'STREAK  ' + state.wins
            : state.mode === 'pitch'
              ? 'CASE  ' + (state.number + 1) + ' / 3'
              : 'PRACTICE') + '    •    ONE BARK',
          W * 0.5,
          y + px(19),
          12,
          gold,
          'center',
          'Mono',
          W * 0.32
        )
      } else {
        const y2 = tall ? Math.min(y, H - Math.max(px(123), 87)) : H - Math.max(px(83), 67)
        const size = Math.min(px(346), W * 0.9)
        band((W - size) / 2, y2 - px(17), size, px(34), null, '#081217d9')
        txt(label, W / 2, y2, tall ? 22 : 21, ivory, 'center', 'Label', size - px(12))
      }
    }
  }
  function proof(w, v) {
    const c = w.file
    const age = w.age
    gradient(0, px(177), 0.83)
    gradient(H, -px(176), 0.92)
    const corner = px(32)
    badge('REPLAY', corner + px(51), px(42), gold, 17, 102)
    stamp(w, W - corner, px(tall ? 101 : 86))
    const t = w.footage
    let line = '',
      sub = ''
    if (w.thief) {
      line = 'Number ' + (c.answer + 1) + ' took the ' + c.item + '.'
      sub = lookName(c.crowd[c.answer])
    } else {
      const helper = w.square && t > c.stop - 0.42
      const id = helper ? c.helper : c.answer
      const q = v.targets[id]
      track(v, w, id, helper ? mint : gold, 2.7)
      if (helper) tag(v.targets[c.answer], red, '1')
      tag(q, helper ? mint : red, helper ? 'HELPER' : w.square ? 'KIDNAPPER' : 'CASE OWNER')
      if (w.square) {
        line = helper ? 'The helper blocked the way.' : 'Watch who takes Min’s hand.'
        sub = helper ? 'Min stays. The first adult walks away.' : 'The star balloon moves with them.'
      } else {
        const p = v.v.project(c.spot, 0.39)
        if (t > c.event) corners(p.x * W, p.y * H, px(44), px(62), gold, 3, 19)
        line = t < c.event ? 'Watch the ' + c.bag.word + ' case.' : 'The case stays. The passenger leaves.'
      }
    }
    const y = H - px(tall ? 123 : 83)
    txt(line, W / 2, y, 32, ivory, 'center', 'Head', W * 0.94)
    if (sub) txt(sub, W / 2, y + px(32), tall ? 18 : 19, gold, 'center', 'Bold', W * 0.9)
    rect(0.05 * W, H - px(20), W * 0.9, px(3), '#fff9ee33')
    rect(0.05 * W, H - px(20), (W * 0.9 * age) / w.duration, px(3), gold)
  }
  function sent(w) {
    const success = w.success,
      tint = success ? mint : red
    if (w.expired) rect(0, 0, W, H, '#08131631')
    if (w.age < 1.52 && !w.expired) {
      gradient(H, -H * 0.23, 0.66)
      txt('MOCHI   /   K9 UNIT', W / 2, H - px(48), 18, gold, 'center', 'Mono')
      return
    }
    const a = w.expired ? 1 : ramp(1.52, 1.67, w.age)
    g.save()
    g.globalAlpha = a
    const y = H * (w.expired ? 0.76 : 0.8)
    const title = success
      ? w.file.solved
      : w.expired
        ? 'Time’s up'
        : w.square && w.pick === w.file.answer
          ? 'Wrong helper'
          : 'Wrong person'
    gradient(H, -H * 0.43, 0.86)
    const h = px(86),
      d = Math.min(W * 0.93, px(445))
    band((W - d) / 2, y - h * 0.5, d, h, tint)
    txt(title.toUpperCase(), W / 2, y - px(13), 39, tint, 'center', 'Head', d * 0.9)
    txt(
      success ? '+' + w.points + ' PTS' : w.file.missed,
      W / 2,
      y + px(21),
      17,
      ivory,
      'center',
      'Mono',
      d * 0.89
    )
    g.restore()
  }
  return {
    resize,
    lineup,
    marks,
    draw(w, v, state, holding = false) {
      if (innerWidth !== W || innerHeight !== H) resize()
      g.clearRect(0, 0, W, H)
      if (!w) return
      if (w.phase === 'brief') opener(w, state)
      else if (w.phase === 'proof') proof(w, v)
      else if (w.phase === 'sent') sent(w)
      else if (w.phase === 'live' || w.phase === 'witness') live(w, v, state, holding)
    },
  }
}
