import * as T from 'three'
import { at } from './cases.js'

// Each mote belongs to an instant on the actual footpath. Rebuilding this
// small window from the tape makes the trail independent of frame rate,
// time spent on CCTV and the player's choice of camera. Opaque geometry
// occludes it. No code here knows the answer to a case.
const vertexShader = `
  attribute vec3 drift;
  uniform float height;
  varying float opacity;
  void main(){
    vec4 p = modelViewMatrix * vec4(position, 1.);
    float z = max(.2,-p.z);
    gl_Position = projectionMatrix * p;
    gl_PointSize = clamp(height * (.072 + .085*drift.y) * projectionMatrix[1][1] / z, 4., 60.);
    opacity = drift.x * smoothstep(.28,.96,z) * (.64 + .48*drift.z);
  }
`
const fragmentShader = `
  varying float opacity;
  void main(){
    vec2 loc = 2.*gl_PointCoord-1.;
    float f = dot(loc,loc);
    float halo = exp(-6.*f)*.24;
    float core = exp(-68.*f);
    gl_FragColor = vec4(vec3(3.1,1.33,.13) + vec3(1.,.7,.36)*core,(halo+core)*opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const fract = (n) => n - Math.floor(n)
const random = (n) => fract(Math.sin(n * 47.71 + 31.18) * 41792.35)
export function scent(scene, still) {
  const perSecond = 26,
    length = 4,
    count = perSecond * length * 2 * 16
  const geometry = new T.BufferGeometry()
  const attribute = (name) => {
    const a = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, a)
    return a
  }
  const position = attribute('position'),
    drift = attribute('drift')
  const height = { value: 720 }
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { height },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const dust = new T.Points(geometry, material)
  dust.frustumCulled = false
  dust.renderOrder = 4
  dust.visible = false
  dust.onBeforeRender = (renderer) => {
    height.value = renderer.getRenderTarget()?.height || renderer.domElement.height
  }
  scene.add(dust)
  return (w, field) => {
    dust.visible = field && w.active && w.scent && !w.thief
    if (!dust.visible) return
    let i = 0
    const now = w.footage
    for (const id of w.file.short) {
      const p = w.file.crowd[id]
      // When a person stops, do not let four seconds of particles pile
      // up in one place and obscure their shoes or the dropped bag.
      let last
      for (let j = Math.floor(now * perSecond); j >= 0 && j > (now - length) * perSecond; j--) {
        const q = at(p, j / perSecond)
        if (last && Math.hypot(q.x - last.x, q.z - last.z) < 0.026 && j % 6) continue
        last = q
        const age = now - j / perSecond
        const weight = 1 - age / length
        const r = j + id * 907
        const y = still ? 0 : age
        for (let k = 0; k < 2 && i < count; k++) {
          const n = r + k * 4728
          const radius = (0.02 + random(n * 0.271) * 0.11) * (1 + 0.47 * y)
          const u = n * 22.7 + (still ? 0 : 1.73 * y)
          const h = k ? 0.056 + (0.12 + 0.25 * random(n)) * Math.sqrt(y) : 0.074
          position.setXYZ(i, q.x + radius * Math.sin(u), h, q.z + radius * Math.cos(u))
          drift.setXYZ(i, weight * (k ? 0.43 : 0.97), random(n * 0.789), random(n * 1.864))
          i++
        }
      }
    }
    position.needsUpdate = drift.needsUpdate = true
    geometry.setDrawRange(0, i)
  }
}
