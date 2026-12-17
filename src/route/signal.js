import { T, add, node, glow, ring, flat, ball, random, PI, TAU, cos, sin, clamp, mix } from '../stage.js'
import { microSurface } from '../patina.js'
import { beaconModel, gadget } from './props.js'
import { pool } from './air.js'

// Advected puffs share one instanced draw. Their vertical motion is in
// world space, so they also have depth in the wet pavement camera.
export function plume(
  parent,
  x,
  y,
  z,
  {
    color = 0x453942,
    hot = 0xff8b35,
    height = 6,
    duration = 3.5,
    width = 1,
    opacity = 0.52,
    wind = 0.57,
    seed = 6,
  } = {}
) {
  const n = 26,
    r = random(seed),
    plane = new T.PlaneGeometry(1, 1)
  const geo = new T.InstancedBufferGeometry()
  geo.index = plane.index
  geo.setAttribute('position', plane.attributes.position)
  geo.setAttribute('uv', plane.attributes.uv)
  const att = []
  for (let i = 0; i < n; i++) att.push(i / n, r(-1, 1), r(-1, 1), r(0.67, 1.4))
  geo.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(att), 4))
  geo.instanceCount = n
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      field: { value: microSurface() },
      tick: { value: 0 },
      height: { value: height },
      width: { value: width },
      duration: { value: duration },
      wind: { value: wind },
      fogColor: { value: new T.Color(color) },
      lit: { value: new T.Color(hot) },
      power: { value: opacity },
    },
    vertexShader: `
    attribute vec4 cell;
    uniform float tick,height,width,duration,wind;
    varying vec2 tile;
    varying float a,life,phase;
    void main(){
      float t=max(tick,0.)/duration;
      life=fract(t-cell.x);
      phase=cell.y*6.28;
      a=step(cell.x,t)*(1.-smoothstep(.42,1.,life))*smoothstep(0.,.035,life);
      vec3 offset=vec3(wind*height*life*life,life*height*.97,0.);
      offset.xz+=width*(.13+.6*life)*(cell.yz+vec2(sin(phase+life*5.+tick*.63),cos(life*9.+cell.z*3.5+tick*.5))*.52);
      vec4 eye=modelViewMatrix*vec4(offset,1.);
      float rot=phase+life*cell.z*3.5;
      vec2 pt=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*position.xy;
      eye.xy+=pt*width*(.54+life*2.55)*cell.w;
      a*=smoothstep(.15,2.,-eye.z);
      tile=uv*2.-1.;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    varying vec2 tile;
    varying float a,life,phase;
    uniform float tick,power;
    uniform vec3 fogColor,lit;
    uniform sampler2D field;
    void main(){
      vec2 coord=tile*.132+vec2(phase*.56,life*.29-tick*.022);
      vec4 n=texture2D(field,coord);
      vec4 q=texture2D(field,coord*1.72+n.rg*.056);
      float turbulence=.42*n.r+.31*n.g+.19*q.g+.08*q.b;
      float shape=1.-smoothstep(.15,.83,length(tile)+(turbulence-.52)*1.14);
      float density=a*shape*smoothstep(.21,.72,turbulence+.072*n.b);
      float core=exp(-life*4.45);
      vec3 col=mix(fogColor,lit*1.34,core);
      col*=.35+1.29*turbulence;
      col+=lit*.21*(1.-life)*smoothstep(.4,.71,n.g)*shape;
      col+=lit*exp(-life*16.)*2.43;
      gl_FragColor=vec4(col,clamp(density*power,0.,.97));
      #include <colorspace_fragment>
    }`,
  })
  const m = add(parent, new T.Mesh(geo, mat), x, y, z)
  m.renderOrder = 2
  m.frustumCulled = false
  m.visible = false
  return (t, gain = 1) => {
    m.visible = t > 0 && gain > 0
    mat.uniforms.tick.value = t
    mat.uniforms.power.value = gain * opacity
    geo.instanceCount = globalThis.LOW ? 18 : n
  }
}
function flyaway(parent) {
  const r = random(112),
    n = 85,
    a = new Float32Array(n * 3),
    geo = new T.BufferGeometry()
  for (let i = 0; i < n; i++) {
    a[i * 3] = i / n
    a[i * 3 + 1] = r(0, TAU)
    a[i * 3 + 2] = r(0.55, 1.24)
  }
  geo.setAttribute('position', new T.BufferAttribute(a, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { tick: { value: 0 }, gain: { value: 1 } },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
     uniform float tick;
     varying float powered,age;
     void main(){
       float t=tick*1.13;
       age=fract(t-position.x);
       float theta=position.y+floor(t-position.x)*3.74;
       vec3 p=vec3(cos(theta),0.,sin(theta))*(1.-exp(-age*2.2))*.67*position.z;
       p.y=age*(2.94*position.z-age*1.12);
       p.x+=age*age*.92;
       vec4 eye=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp(41.*position.z*(1.-age*.69)/max(-eye.z,.12),1.2,13.);
       powered=step(position.x,t);
     }`,
    fragmentShader: `
     uniform float gain;
     varying float powered,age;
     void main(){
       vec2 p=gl_PointCoord*2.-1.;
       float glow=1.-smoothstep(.01,.95,dot(p,p));
       gl_FragColor=vec4(mix(vec3(1.,.77,.38),vec3(1.,.024,.004),age),glow*(1.-age*age)*powered*gain);
       #include <colorspace_fragment>
     }`,
  })
  const points = add(parent, new T.Points(geo, mat))
  points.renderOrder = 3
  points.frustumCulled = false
  return (age, strength) => {
    mat.uniforms.tick.value = age
    mat.uniforms.gain.value = strength
  }
}

export function signal(scene, s) {
  const group = node(scene),
    ground = node(group),
    lamp = node(group)
  group.userData.dynamic = true
  const drone = gadget(group, 'decoy-drone', 0.86),
    beacon = beaconModel(group)
  const light = add(scene, new T.PointLight(0xff1a0d, 0, 12.6, 1.67))
  const haze = glow(lamp, 0xff1606, 0, 0.42, 0, 6.31, 6.07, 0.93)
  const hot = glow(lamp, 0xff3415, 0, 0.18, 0, 1.84, 2.4, 0.96)
  const streak = glow(lamp, 0xff5733, 0, 0.047, 0, 4.53, 0.115, 0.97)
  const core = glow(lamp, 0xffe7b7, 0, 0.08, 0, 0.88, 0.82, 1)
  for (const item of [haze, hot, streak, core]) item.renderOrder = 4
  ball(lamp, flat(0xfffee3), 0, 0.033, 0, 0.116, 0.192, 0.116)
  const groundLight = pool(ground, 0xff1905, 0, 0.061, 0, 10.79, 9.95, 0.83)
  const wave = ring(ground, 0xff5431, 1, 0.039, 0.73)
  const smoke = plume(lamp, 0, 0.08, 0, {
    color: 0x871322,
    hot: 0xff1707,
    height: 5.77,
    duration: 2.63,
    width: 1.29,
    wind: 0.38,
    opacity: 0.96,
  })
  const spark = flyaway(lamp)
  const trace = Array.from({ length: 13 }, (_, i) =>
    glow(group, i < 3 ? 0xffca85 : 0xff2313, 0, 0, 0, 0.53, 0.54, 0.73)
  )
  function flight(b, u, pos) {
    const x = mix(b.from.x, b.x, u),
      z = mix(b.from.z, b.z, u)
    const h = b.drone ? mix(0.61, 1.62, u) + 1.12 * sin(u * PI) : 0.026 + 0.581 * (1 - u) + 11.9 * u * (1 - u)
    pos.set(x, s.height(x, z) + h, z)
  }
  return (t, b) => {
    group.visible = !!b
    if (!b) {
      light.intensity = 0
      return
    }
    const age = b.age - 0.7,
      progress = clamp(b.age / 0.7)
    const reduced = document.body.classList.contains('lowmotion')
    const strength = clamp((b.life - b.age) * 2)
    const pulse = reduced ? 1 : 1 + 0.08 * cos(age * 6.76) + 0.059 * sin(age * 20.13)
    const bloom = (reduced ? 0.27 : 0.91) * Math.exp(-Math.abs(age) * 6.42)
    const power = (pulse + bloom) * strength
    drone.visible = b.drone
    beacon.visible = !b.drone
    const prop = b.drone ? drone : beacon
    flight(b, progress, prop.position)
    if (b.drone) {
      prop.position.y += 0.09 * sin(t * 5)
      prop.rotation.set(
        0.16 * sin(t * 6),
        Math.atan2(b.from.x - b.x, b.from.z - b.z) + sin(t * 2.34) * 0.54,
        0.06 * cos(t * 3)
      )
    } else prop.rotation.z = 2 * PI * progress
    lamp.position.copy(prop.position)
    lamp.position.y += b.drone ? -0.156 : 0.28
    ground.position.set(b.x, s.height(b.x, b.z), b.z)
    ground.visible = age >= 0
    light.position.copy(lamp.position)
    light.position.y += b.drone ? 0 : 0.97
    // Keep the light count constant on the first and last active frames.
    light.intensity = (age > 0 ? 106 : 31) * power
    haze.material.opacity = 0.93 * power
    hot.material.opacity = 0.88 * power
    core.material.opacity = streak.material.opacity = strength
    streak.scale.x = 4.63 * power
    groundLight.material.opacity = 0.83 * power
    wave.scale.setScalar(0.36 + (age % 0.93) * 6.7)
    wave.position.y = 0.07
    wave.material.opacity = (0.81 - 0.82 * (age % 0.93)) * strength
    smoke(age, strength)
    spark(Math.max(0, age), strength)
    for (const [i, e] of trace.entries()) {
      const a = b.age - i * 0.021
      e.visible = a > 0 && a < 0.7
      if (!e.visible) continue
      flight(b, a / 0.7, e.position)
      e.position.y += b.drone ? -0.151 : 0.27
      e.material.opacity = 0.88 * (1 - i / 13)
    }
  }
}
