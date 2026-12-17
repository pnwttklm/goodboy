import * as T from 'three'
let screen,
  mode = 'auto',
  scale = 1,
  slow = 0
export function quality(value) {
  if (mode === value && screen) return
  mode = value
  scale = value === 'low' ? 0.7 : 1
  slow = 0
  if (screen) fit()
}
export function surface() {
  if (screen) return screen
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) throw Error('WebGL 2 unavailable. Turn on graphics acceleration and reopen the game.')
  const r = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFShadowMap
  screen = r
  fit()
  document.getElementById('view').replaceChildren(r.domElement)
  return r
}
function ratio(w, h) {
  if (mode === 'native') return devicePixelRatio
  const limit = mode === 'high' ? 3800000 : mode === 'low' ? 850000 : 1760000
  return Math.min(devicePixelRatio, 1.8, Math.sqrt(limit / (w * h))) * scale
}
export function resolution() {
  const dpr = ratio(innerWidth, innerHeight)
  return (
    (screen?.domElement.width || Math.floor(innerWidth * dpr)) +
    ' × ' +
    (screen?.domElement.height || Math.floor(innerHeight * dpr))
  )
}
export function fit(cam) {
  const r = surface(),
    w = innerWidth,
    h = innerHeight
  if (cam) {
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  const dpr = ratio(w, h)
  if (Math.abs(r.getPixelRatio() - dpr) > 0.001) r.setPixelRatio(dpr)
  if (r.domElement.width !== Math.floor(w * dpr) || r.domElement.height !== Math.floor(h * dpr))
    r.setSize(w, h, false)
  r.shadowMap.enabled = mode !== 'low' && scale > 0.64
  globalThis.LOW = mode === 'low' || scale < 0.64
}
export function monitor(dt) {
  if (mode !== 'auto' || !screen || scale <= 0.58) return
  slow = Math.max(0, slow + (dt > 0.039 ? 1 : -0.65))
  if (slow > 36) {
    scale = Math.max(0.57, scale - 0.15)
    slow = 0
    fit()
  }
}
export function disposeScene(scene) {
  scene.userData.indirect?.dispose()
  delete scene.userData.indirect
  const resources = new Set()
  scene.traverse((o) => {
    if (o.isReflector || o.userData?.renderSurface) resources.add(o)
    if (o.isInstancedMesh) resources.add(o)
    if (o.skeleton) resources.add(o.skeleton)
    if (o.geometry) resources.add(o.geometry)
    if (o.shadow) resources.add(o.shadow)
    if (o.material)
      for (const m of [o.material].flat()) {
        resources.add(m)
        for (const a of Object.values(m)) if (a?.isTexture) resources.add(a)
        if (m.uniforms)
          for (const u of Object.values(m.uniforms)) if (u.value?.isTexture) resources.add(u.value)
      }
  })
  for (const item of resources) item.dispose()
  scene.clear()
}
