import { $ } from './ui.js'

const actions = {
  KeyR: 'paw',
  KeyE: 'bark',
  KeyF: 'sense',
  KeyQ: 'listen',
  KeyX: 'quiet',
  KeyB: 'beacon',
  KeyT: 'snack',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  Space: 'wait',
}
export function inputs(g) {
  const keys = new Set(),
    stick = $('stick'),
    view = $('stage')
  let mouse = null,
    pointer = null,
    guidePointer = null,
    joystick = null,
    joyX = 0,
    joyZ = 0
  const axis = (a, b) => +(keys.has(a) || keys.has(b))
  function move() {
    const x = joyX + axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft')
    const z = joyZ + axis('KeyS', 'ArrowDown') - axis('KeyW', 'ArrowUp')
    return {
      x,
      z,
      guide: keys.has('KeyQ') || guidePointer !== null,
      turn: +keys.has('KeyC') - keys.has('KeyZ'),
    }
  }
  function clear() {
    keys.clear()
    mouse = null
    if (document.pointerLockElement === view) document.exitPointerLock()
    joyX = joyZ = 0
    pointer = joystick = guidePointer = null
    stick.firstElementChild.style.transform = ''
  }
  function act(key) {
    if (g.presenter) return
    if (g.mode === 'dark') {
      g.answer()
      return
    }
    if (g.mode === 'play') g.level.action?.(key, move())
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    let k = e.code
    if (g.mode === 'patrol') {
      if (k === 'KeyV') $('sound').click()
      else if (g.watch.key(k, e.shiftKey)) e.preventDefault()
      return
    }
    if (k === 'Tab' && g.mode === 'menu') {
      const buttons = [...$('options').children],
        current = buttons.indexOf(document.activeElement)
      e.preventDefault()
      buttons[(current + buttons.length + (e.shiftKey ? -1 : 1)) % buttons.length]?.focus()
      return
    }
    if (k === 'Escape' || k === 'KeyP') {
      if (g.mode === 'menu') g.back?.()
      else if (['play', 'movie', 'dark'].includes(g.mode)) g.pause()
      return
    }
    if (k === 'KeyV') {
      $('sound').click()
      return
    }
    if(k==='KeyG' && ['play','movie'].includes(g.mode)){
      e.preventDefault()
      g.toggleLighting()
      return
    }
    if ((k === 'Enter' || k === 'Space') && $('demoBar').contains(document.activeElement)) return
    if (k === 'KeyH' && g.demo && ['play', 'movie', 'dark'].includes(g.mode)) {
      e.preventDefault()
      g.toggleAuto()
      return
    }
    if (k === 'KeyN' && g.demo && ['play', 'movie', 'dark'].includes(g.mode)) {
      e.preventDefault()
      g.advanceDemo()
      return
    }
    if (k === 'KeyM' && g.mapOpen) {
      g.resume()
      return
    }
    if (g.mode === 'title' && k === 'Enter' && document.activeElement === document.body) {
      e.preventDefault()
      $('begin').click()
      return
    }
    if (g.mode === 'movie' && k === 'Enter') {
      e.preventDefault()
      g.skip()
      return
    }
    if (g.mode === 'dark' && ['Space', 'KeyE', 'Enter'].includes(k)) {
      e.preventDefault()
      g.answer()
      return
    }
    if (g.mode !== 'play' || g.presenter) return
    if (k === 'KeyL' && freeLook()) {
      if (document.pointerLockElement === view) document.exitPointerLock()
      else view.requestPointerLock?.()?.catch(() => {})
      return
    }
    if (k === 'KeyM') {
      g.map()
      return
    }
    if (k.startsWith('Arrow') || k === 'Space' || k === 'Enter' || (k === 'Tab' && g.level.keys))
      e.preventDefault()
    if (g.level.keys?.(k)) return
    keys.add(k)
    if (actions[k]) act(actions[k])
  })
  addEventListener('keyup', (e) => {
    keys.delete(e.code)
    if(g.mode==='patrol') g.watch?.releaseKey(e.code)
  })
  for (let [id, key] of Object.entries({
    softwalk: 'quiet',
    beacon: 'beacon',
    biscuit: 'snack',
    pawkey: 'paw',
    wait: 'wait',
    bark: 'bark',
    dash: 'dash',
    sense: 'sense',
    listen: 'listen',
  })) {
    $(id).onpointerdown = (e) => {
      e.preventDefault()
      if (id === 'listen') guidePointer = e.pointerId
      act(key)
    }
    $(id).onclick = (e) => {
      if (!e.detail) act(key)
    }
  }
  const releaseGuide = (e) => {
    if (guidePointer === e.pointerId) guidePointer = null
  }
  addEventListener('pointerup', releaseGuide)
  addEventListener('pointercancel', releaseGuide)
  $('direction').onclick = () => {
    if (!g.presenter) g.level?.focus?.()
    $('direction').blur()
  }
  $('radar').onclick = () => g.map()
  function steer(e) {
    if (joystick !== e.pointerId) return
    let r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2
    let len = Math.max(r.width * 0.311, Math.hypot(x, z))
    joyX = x / len
    joyZ = z / len
    stick.firstElementChild.style.transform = 'translate(' + joyX * 29 + 'px,' + joyZ * 29 + 'px)'
  }
  stick.onpointerdown = (e) => {
    joystick = e.pointerId
    stick.setPointerCapture(joystick)
    steer(e)
  }
  stick.onpointermove = steer
  stick.onlostpointercapture = (e) => {
    if (e.pointerId === joystick) {
      joyX = joyZ = 0
      joystick = null
      stick.firstElementChild.style.transform = ''
    }
  }
  view.onpointerdown = (e) => {
    if (g.mode !== 'play' || g.presenter) return
    view.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, start: g.time, dist: 0 }
  }
  const freeLook = () => !g.presenter && g.mode === 'play' && !!g.level?.drag && !g.level.tap && g.options.mouse !== false
  // Keep overhead picks and menu clicks independent of the chase camera.
  // Uncaptured motion is the default. L optionally enables an unlimited turn.
  // The route marker floats over the centre of the level. Keep mouse look
  // continuous across it while preserving the button's click / tap action.
  const marker = $('direction')
  view.onpointerleave = marker.onpointerleave = (e) => {
    if (!marker.contains(e.relatedTarget) && !view.contains(e.relatedTarget)) mouse = null
  }
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === view && freeLook())
      g.level.drag(-e.movementX * 0.64, -e.movementY * 0.48)
  })
  view.onpointermove = marker.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && freeLook()) {
      if (document.pointerLockElement === view) return
      const prev = mouse
      mouse = { x: e.clientX, y: e.clientY }
      if (prev) {
        const dx = prev.x - e.clientX,
          dy = prev.y - e.clientY
        if (Math.abs(dx) + Math.abs(dy) > 0) g.level.drag(dx * 0.67, dy * 0.48)
      }
      return
    }
    if (!pointer || pointer.id !== e.pointerId || g.mode !== 'play') return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    pointer.dist += Math.hypot(dx, dy)
    pointer.x = e.clientX
    pointer.y = e.clientY
    if (pointer.dist > 6) g.level.drag?.(dx, dy)
  }
  view.onpointerup = (e) => {
    if (!pointer || pointer.id !== e.pointerId || g.mode !== 'play') return
    if (pointer.dist <= 9)
      g.level.tap?.(e.clientX / innerWidth, e.clientY / innerHeight, g.time - pointer.start)
    pointer = null
  }
  view.onlostpointercapture = (e) => {
    if (pointer?.id === e.pointerId) pointer = null
  }
  view.addEventListener('wheel', (e) => {
    if (g.mode === 'play' && !g.presenter) g.level.zoom?.(Math.sign(e.deltaY))
  })
  const lost = () => {
    if (g.mode === 'patrol') g.watch.pause(true)
    if (['play', 'movie', 'dark'].includes(g.mode)) g.pause()
    clear()
  }
  addEventListener('blur', lost)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lost()
  })
  addEventListener('resize', () => {
    if (g.mode === 'patrol') g.watch.resize()
    g.level?.view?.resize()
    if (g.mapOpen) g.level?.map?.()
  })
  return { move, clear }
}
