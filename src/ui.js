import { dialogue } from './dialogue.js'
import { clamp } from './math.js'
export const $ = (id) => document.getElementById(id)
export function hide(id, h = true) {
  const n = $(id)
  if (n.hidden !== !!h) n.hidden = !!h
}
export function text(id, value) {
  const n = $(id)
  if (n.textContent !== value) n.textContent = value
}
export function display(id, value) {
  text(id, value)
  hide(id, !value)
}
export function html(id, value) {
  const n = $(id)
  if (n.innerHTML !== value) n.innerHTML = value
}
export const touch = () => matchMedia('(pointer:coarse)').matches || innerWidth <= 950
export function caption(id, line) {
  const el = $(id)
  el.dataset.line = line
  const displayLine = dialogue(line, document.body.classList.contains('thai'))
  el.lang = displayLine !== line ? 'th' : 'en'
  let [who, words] = displayLine.split('|')
  if (!words) {
    text(id, who)
    return
  }
  const b = document.createElement('b')
  b.textContent = who
  $(id).replaceChildren(b, document.createTextNode(' ' + words))
}
export function action(id, title, hot = false, used = false, cool = 0) {
  let n = $(id)
  hide(id, !title)
  if (!title) return
  let s = n.querySelector('span')
  if (s.textContent !== title) s.textContent = title
  n.setAttribute('aria-label', title)
  n.classList.toggle('hot', !!hot)
  n.classList.toggle('used', !!used)
  n.style.setProperty('--cool', clamp(cool) * 100 + '%')
}
export function life(hp, who = 'KRIT', condition = '') {
  const tag = $('protection').querySelector('span')
  if (tag.textContent !== who) tag.textContent = who
  text('follow', condition)
  document.querySelectorAll('#protection i').forEach((v, i) => (v.style.opacity = i < hp ? 1 : 0.18))
}
export function resetHud() {
  for (let key of [
    'dark',
    'kit',
    'resonance',
    'cinema',
    'talk',
    'alert',
    'timing',
    'hear',
    'radar',
    'stick',
    'direction',
    'bond',
    'rescueCount',
    'searchUI',
    'skip',
  ])
    hide(key)
  for (let key of ['stage', 'hud', 'tools', 'pause', 'mission', 'protection', 'controls', 'actions'])
    hide(key, false)
  hide('expand', !document.fullscreenEnabled)
  for (let k of ['pawkey', 'bark', 'wait', 'dash', 'listen', 'sense']) {
    $(k).className = ''
    $(k).style.removeProperty('--cool')
    hide(k)
  }
  $('actions').className = ''
  $('alert').style.background = ''
  $('stage').className = ''
  $('red').style.opacity = $('senseGlow').style.opacity = 0
  $('direction').className = ''
  document.body.classList.remove('search', 'flood', 'quiet', 'district-view', 'field-view', 'travel')
  $('alert').className = ''
  $('hear').style.opacity = '1'
  text('targets', '')
  text('filters', '')
  text('timer', '')
  text('controls', '')
  life(3)
}
export function goal(proj, title, d, mint = false, down = false) {
  hide('direction', !proj)
  if (!proj) return
  const side = proj.x < 0 || proj.x > 1 || proj.behind || down
  let fx = proj.behind ? 1 - proj.x : proj.x
  let x = clamp(fx, Math.min(0.2, 72 / innerWidth), 1 - Math.min(0.2, 72 / innerWidth)),
    y = clamp(proj.y, 0.27, 0.59)
  if (down) {
    x = 0.5
    y = 0.67
  } else if (side) y = 0.48
  $('direction').style.left = x * 100 + '%'
  $('direction').style.top = y * 100 + '%'
  $('direction').classList.toggle('mint', mint)
  text('arrow', side ? '➤' : '◆')
  $('arrow').style.transform = side ? 'rotate(' + (down ? 90 : fx < 0.5 ? 180 : 0) + 'deg)' : 'rotate(45deg)'
  text('meters', title + (d != null ? ' · ' + Math.ceil(d) + ' m' : ''))
}
const slots = []
export function labels(items) {
  for (let i = 0; i < Math.max(items.length, slots.length); i++) {
    if (!slots[i]) slots.push(document.createElement('div'))
    let el = slots[i]
    if (!el.isConnected) $('targets').append(el)
    let data = items[i]
    el.hidden = !data
    if (!data) continue
    const [q, label, style = ''] = data
    if (q.behind || q.x < 0 || q.x > 1 || q.y < 0.08 || q.y > 0.94) {
      el.hidden = true
      continue
    }
    if (el.textContent !== label) el.textContent = label
    el.className = style
    el.style.left = q.x * 100 + '%'
    el.style.top = q.y * 100 + '%'
  }
}
export function reticle(q, size = 50) {
  hide('reticle', !q)
  if (!q) return
  const a = $('reticle')
  a.style.left = q.x * 100 + '%'
  a.style.top = q.y * 100 + '%'
  a.style.fontSize = clamp(size / 5, 6, 32) + 'px'
}
