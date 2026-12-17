// A common lens and articulated pair for the terminal, market, pier and hospital.
import * as T from 'three'
import { surface, fit } from './surface.js'
import { photograph } from './photography.js'
import { biped } from './rig.js'
import { dog, guardianDog, human } from './people.js'
import { box, node, shadow } from './world.js'
import { clamp, mix, PI, TAU, sin, cos, random, ramp } from './math.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export { T, box, node, shadow, clamp, mix, PI, TAU, sin, cos, random, ramp }
export const V = T.Vector3,
  add = (p, o, x = 0, y = 0, z = 0) => {
    p.add(o)
    o.position.set(x, y, z)
    return o
  }
export const flat = (color) => new T.MeshBasicMaterial({ color })
export const paint = (color) => new T.MeshStandardMaterial({ color, roughness: 0.74 })
export const skin = (color, opacity) =>
  new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: T.DoubleSide })
const postGeom = new T.CylinderGeometry(1, 1, 1, 12),
  ballGeom = new T.SphereGeometry(1, 12, 9)
export function post(p, c, x, y, z, r, h) {
  let o = add(p, new T.Mesh(postGeom, c.isMaterial ? c : paint(c)), x, y, z)
  o.scale.set(r, h, r)
  return o
}
export function ball(p, c, x, y, z, w, h = w, d = w) {
  let o = add(p, new T.Mesh(ballGeom, c.isMaterial ? c : paint(c)), x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function canvasMap(w, h, fn) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  fn(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function sign(p, text, bg, fg, x, y, z, w, h, a = 0) {
  const lines = text.split('|')
  const map = canvasMap(Math.min(2048, Math.floor((184 * w) / h)), 184, (g, W, H) => {
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [i, s] of lines.entries()) {
      const thai = /[ก-๙]/.test(s)
      g.font =
        (thai ? 'bold ' : '') +
        Math.round(H * (lines.length > 1 ? (i ? 0.3 : 0.47) : 0.7)) +
        'px ' +
        (thai ? '"Noto Sans Thai"' : 'Head') +
        ', sans-serif'
      g.fillText(s, W / 2, H * (lines.length > 1 ? (i ? 0.775 : 0.32) : 0.506), W * 0.9)
    }
  })
  const m = add(p, new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })), x, y, z)
  m.rotation.y = a
  return m
}
let flare
export function glow(p, c, x, y, z, w, h = w, opacity = 0.65) {
  flare ??= canvasMap(128, 128, (g) => {
    let fill = g.createRadialGradient(64, 64, 1, 64, 64, 64)
    for (const [t, c] of [
      [0, 1],
      [0.16, 0.51],
      [0.49, 0.14],
      [1, 0],
    ])
      fill.addColorStop(t, 'rgba(255,255,255,' + c + ')')
    g.fillStyle = fill
    g.fillRect(0, 0, 128, 128)
  })
  let o = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: flare,
        blending: T.AdditiveBlending,
        color: c,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    ),
    x,
    y,
    z
  )
  o.scale.set(w, h, 1)
  return o
}
export function ring(p, color, r = 0.6, width = 0.035, opacity = 1) {
  const o = add(p, new T.Mesh(new T.RingGeometry(r - width, r, 56), skin(color, opacity)))
  o.rotation.x = -PI / 2
  o.position.y = 0.04
  return o
}
export function beam(group, c, a, b, r = 0.03) {
  let d = new V().subVectors(b, a)
  let rod = post(group, c, 0, 0, 0, r, d.length())
  rod.position.lerpVectors(a, b, 0.5)
  rod.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
  return rod
}
// Collapse fixed untextured scenery to two colored meshes per set.
export function bake(group) {
  group.updateWorldMatrix(true, true)
  const inv = group.matrixWorld.clone().invert(),
    batches = [[], []],
    remove = []
  group.traverse((o) => {
    if (!o.isMesh || !o.material.color || o.material.map || o.material.transparent || o.material.vertexColors)
      return
    let m = o.material,
      g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    if (!g.attributes.normal) g.computeVertexNormals()
    g.deleteAttribute('uv')
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
    let rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) m.color.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    batches[+!!m.isMeshBasicMaterial].push(g)
    remove.push(o)
  })
  remove.forEach((o) => o.removeFromParent())
  batches.forEach((gs, i) => {
    if (!gs.length) return
    let m = i
      ? new T.MeshBasicMaterial({ vertexColors: true })
      : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
    let mesh = new T.Mesh(mergeGeometries(gs), m)
    mesh.receiveShadow = true
    group.add(mesh)
  })
  return group
}
export function tether(scene, color = 0xf44726) {
  const parts = node(scene),
    mat = paint(color),
    rows = Array.from({ length: 20 }, () => box(parts, mat, 0, 0, 0, 0.027, 0.024, 1))
  const v = new V(),
    u = new V()
  parts.userData.dynamic = true
  return (a, b, tension = 0.34, via = null) => {
    parts.visible = !!a
    if (!a) return
    u.copy(a)
    const path = Array.isArray(via) ? [a, ...via, b] : null
    rows.forEach((o, i) => {
      let f = (i + 1) / rows.length
      if (path) {
        const k = f * (path.length - 1),
          j = Math.min(path.length - 2, Math.floor(k))
        v.lerpVectors(path[j], path[j + 1], k - j)
      } else v.lerpVectors(a, b, f)
      v.y = Math.max(0.045, v.y - sin(f * PI) * tension)
      o.position.lerpVectors(v, u, 0.5)
      o.scale.z = v.distanceTo(u) + 0.006
      o.lookAt(v)
      u.copy(v)
    })
  }
}
export function actor(scene, kind, costume) {
  const isDog = kind === 'dog' || kind === 'keeper',
    a =
      kind === 'keeper'
        ? guardianDog(scene)
        : isDog
          ? dog(scene)
          : ['worker', 'dao', 'yak'].includes(kind)
            ? biped(scene, kind)
          : human(scene, kind, costume)
  a.root.userData.dynamic = true
  a.root.traverse((m) => {
    if (m.isMesh) m.castShadow = true
  })
  const shade = shadow(scene, 0, 0.016, 0, isDog ? 1.27 : 1.04, isDog ? 2 : 1.13, 0.95)
  a.shade = shade
  a.place = (t, x, z, angle, action = 'idle', speed = 0, y = 0, look = 0) => {
    a.root.visible = shade.visible = true
    a.root.position.set(x, y, z)
    a.root.rotation.y = angle
    shade.position.set(x, Math.max(y, 0) + 0.017, z)
    shade.rotation.order = 'YXZ'
    shade.rotation.y = angle
    a.update(t, speed, action, look)
    return a
  }
  a.hide = () => {
    a.root.visible = shade.visible = false
  }
  return a
}
export function stage({
  fog = 0x95b5cd,
  density = 0.027,
  sky = 0xe4f4ff,
  ground = 0x9c8a78,
  ambient = 1.65,
  key = 0xffdbac,
  strength = 2.45,
  sunPos = [-7, 12, -8],
} = {}) {
  const renderer = surface(),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(50, 1, 0.035, 220)
  scene.fog = new T.FogExp2(fog, density)
  scene.background = new T.Color(fog)
  const hemi = new T.HemisphereLight(sky, ground, ambient),
    sun = new T.DirectionalLight(key, strength)
  sun.position.set(...sunPos)
  scene.userData.optics = { sun: sun.position, punch: 0.51 }
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 0.1, far: 64 })
  sun.shadow.normalBias = 0.032
  sun.shadow.bias = -0.00028
  const rim = new T.DirectionalLight(0xd4eaff, 0.64)
  rim.position.set(7, 5, 7)
  scene.add(hemi, sun, sun.target, rim)
  const mochi = actor(scene, 'dog'),
    krit = actor(scene, 'krit'),
    lead = tether(scene),
    A = new V(),
    B = new V(),
    v = new V()
  const resize = () => fit(cam)
  resize()
  function frame(from, look, fov = 45) {
    cam.position.fromArray(from)
    cam.lookAt(...look)
    cam.fov = Math.min(
      100,
      (2 * Math.atan(Math.tan((fov * PI) / 360) * Math.max(1, 1.32 / cam.aspect)) * 180) / PI
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  function shot(t, start, end, a, b) {
    let f = ramp(start, end, t)
    const shortMove = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 2.8
    if (shortMove && document.body.classList.contains('lowmotion')) f = 0.5
    const g = (p, j) => mix(p, b[j], f)
    frame(
      a.slice(0, 3).map(g),
      a.slice(3, 6).map((p, i) => g(p, i + 3)),
      g(a[6], 6)
    )
  }
  function render(cord = true, sag = 0.53, grip = krit.hand) {
    if (cord && mochi.root.visible && krit.root.visible) {
      mochi.harness.getWorldPosition(A)
      grip.getWorldPosition(B)
      lead(A, B, clamp(1.58 - A.distanceTo(B) * 0.69, 0.035, sag), cord)
    } else lead(null)
    photograph(renderer,scene,cam,scene.userData.optics)
  }
  function project(p, y = 1.3) {
    v.set(p.x, y, p.z).project(cam)
    return { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5, behind: v.z > 1 }
  }
  function groundAt(x, y) {
    v.set(2 * x - 1, 1 - 2 * y, 0.5)
      .unproject(cam)
      .sub(cam.position)
      .normalize()
    if (v.y >= -0.0005) return null
    return v
      .multiplyScalar(-cam.position.y / v.y)
      .add(cam.position)
      .clone()
  }
  return { scene, cam, mochi, krit, hemi, sun, rim, resize, project, groundAt, frame, shot, render }
}
export function pavement(p, width, length, z, base, cell = 1, seam = '#364148', type = 'tile') {
  const rng = random(2310)
  const map = canvasMap(1024, 1024, (g, w, h) => {
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    if (type === 'tile') {
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          g.fillStyle = seam
          g.fillRect(128 * i, 128 * j, 128, 2)
          g.fillRect(128 * i, 128 * j, 2, 128)
          g.fillStyle = 'rgba(255,255,255,' + rng(0, 0.064) + ')'
          g.fillRect(128 * i + 2, 128 * j + 2, 126, 126)
        }
    }
    if (type === 'plank')
      for (let j = 0; j < 32; j++) {
        g.fillStyle = seam
        g.fillRect(0, 32 * j, w, 2)
        g.fillStyle = 'rgba(255,220,180,' + rng(0, 0.13) + ')'
        g.fillRect(0, 32 * j + 3, w, 29)
        for (let i = 0; i < 125; i++) {
          g.fillStyle = 'rgba(25,18,12,.13)'
          g.fillRect(rng(0, 1024), j * 32 + rng(0, 32), rng(4, 95), rng(0.1, 1.6))
        }
      }
    const im = g.getImageData(0, 0, w, h)
    for (let i = 0; i < im.data.length; i += 4) {
      const n = rng(-1, 1) * (type === 'road' ? 25 : 9)
      for (let j = 0; j < 3; j++) im.data[i + j] += n
    }
    g.putImageData(im, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(width / (8 * cell), length / (8 * cell))
  let m = add(
    p,
    new T.Mesh(new T.PlaneGeometry(width, length), new T.MeshStandardMaterial({ map, roughness: 0.57 })),
    0,
    0,
    z
  )
  m.rotation.x = -PI / 2
  m.material.userData.pavement=true
  m.material.bumpMap=map
  m.material.bumpScale=type==='road'?.037:type==='tile'?.058:.027
  m.receiveShadow = true
  return m
}
export function dust(scene, n, width, z, depth, color = 0xffd9ae, rain = false) {
  const rng = random(80),
    pos = new Float32Array(3 * n),
    geo = new T.BufferGeometry()
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      color,
      opacity: rain ? 0.48 : 0.65,
      transparent: true,
      depthWrite: false,
      size: rain ? 0.032 : 0.023,
    })
  )
  for (let i = 0; i < n; i++) {
    pos[3 * i] = rng(-width, width)
    pos[3 * i + 1] = rng(0, 8)
    pos[3 * i + 2] = rng(z - depth, z + depth)
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  scene.add(points)
  let t = 0
  return (now) => {
    const dt = Math.max(0, Math.min(0.15, now - t))
    t = now
    for (let i = 0; i < n; i++) {
      pos[3 * i + 1] = (8 + pos[3 * i + 1] + dt * (rain ? -7 : 0.087 + 0.04 * sin(i))) % 8
      pos[3 * i] += dt * (rain ? 0.79 : 0.16 * sin(i + now))
    }
    geo.attributes.position.needsUpdate = true
  }
}
