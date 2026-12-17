import { T, add, node, glow, ring, random, clamp, ramp, PI, TAU, sin, cos, canvasMap } from '../stage.js'
import { pool } from './air.js'
import { plume } from './signal.js'
import { gap } from './paths.js'

// One marker per attack. Red marks where a hit is possible, the white
// edge counts down, gold is reserved for the counter. The transparent
// middle leaves the footwork, blades of grass and old impacts readable.
function dangerZone(scene) {
  const material = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: {
      sweep: { value: 0 },
      isCircle: { value: 0 },
      armed: { value: 1 },
    },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float sweep,isCircle,armed;
      void main(){
        vec2 p=st*2.-1.;
        float d=mix(abs(p.x),length(p),isCircle);
        float run=mix(st.y,d,isCircle);
        float wd=max(fwidth(d),.001);
        float line=1.-smoothstep(.01,.018+wd,abs(d-.941));
        float outside=1.-smoothstep(.98,1.,d);
        float moving=1.-smoothstep(.016,.018+wd,abs(run-.96*sweep));
        float slash=mix(run*10.+abs(p.x)*.55,atan(p.y,p.x)*5.09+d,isCircle);
        float tick=smoothstep(.84,.92,fract(slash))*smoothstep(.68,.86,d);
        float fade=.08+.22*sweep+.34*pow(min(d,1.),3.);
        vec3 col=mix(vec3(1.,.017,.003),vec3(1.,.82,.38),moving+.53*line);
        gl_FragColor=vec4(col,clamp(outside*(fade+.52*line+.32*tick+.55*moving)*armed,0.,.98));
        #include <colorspace_fragment>
      }`,
  })
  const target = node(scene)
  const mark = add(target, new T.Mesh(new T.PlaneGeometry(1, 1), material), 0, 0.093, 0)
  mark.rotation.x = PI / 2
  material.side = T.DoubleSide
  const fuse = glow(target, 0xff3708, 0, 0.36, 0, 2, 2, 0.71)
  const spot = add(scene, new T.PointLight(0xff2a06, 0, 6, 1.64))
  const tell = ring(scene, 0xff623b, 1, 0.026, 0.86)
  const flare = ring(scene, 0xffd263, 1, 0.059, 0.94)
  const under = pool(scene, 0xff9326, 0, 0.093, 0, 8, 8, 0.61)
  const aura = glow(scene, 0xffc661, 0, 2, 0, 6.44, 5.88, 0.45)
  const light = add(scene, new T.PointLight(0xffbd33, 0, 9, 1.65))
  return (s, t, live) => {
    const b = s.boss
    const drop = b.attack === 'drop'
    const wind = b.move === 'brace',
      run = b.move === 'charge'
    const seen = live && (wind || run)
    const ready = live && s.open > 0
    target.visible = tell.visible = seen
    under.visible = flare.visible = aura.visible = ready
    spot.intensity = light.intensity = 0
    if (seen) {
      const meter = wind ? clamp(1 - b.timer / b.duration) : 1
      const k = drop ? (wind ? 0.54 * meter : 0.54 + 0.46 * clamp(b.modeTime / b.airTime)) : meter
      const d = wind ? Math.max(4.68, gap(b, b.mark) + 2.63) : Math.max(0.02, b.left)
      const width = drop ? b.radius * 2 : 3.45
      target.position.set(drop ? b.mark.x : b.x, 0, drop ? b.mark.z : b.z)
      target.rotation.y = drop ? 0 : b.a
      mark.position.z = drop ? 0 : d * 0.5
      mark.scale.set(width, drop ? width : d, 1)
      material.uniforms.isCircle.value = drop ? 1 : 0
      material.uniforms.sweep.value = k
      material.uniforms.armed.value = wind || drop ? 1 : clamp(d * 0.24)
      tell.position.set(b.mark.x, 0.119, b.mark.z)
      tell.scale.setScalar(drop ? b.radius * (1 - k * 0.9) : 0.71 + 1.34 * (1 - k))
      tell.material.opacity = wind ? 0.97 : 0.43
      fuse.position.z = drop ? 0 : Math.max(0, d - 2.63)
      fuse.material.opacity = 0.27 + 0.54 * k
      spot.position.set(b.mark.x, 1.66, b.mark.z)
      spot.intensity = 7.9 + 11 * k
    }
    if (ready) {
      under.position.set(b.x, 0.068, b.z)
      flare.position.set(b.x, 0.102, b.z)
      flare.scale.setScalar(2.55 + 0.22 * cos(8.75 * t))
      aura.position.set(b.x, 1.68, b.z)
      aura.material.opacity = 0.35 + 0.13 * sin(6 * t)
      light.position.set(b.x, 2.55, b.z + 0.92)
      light.intensity = 68
    }
  }
}

// Radial fractures are stamped once on contact. They stay visible across
// the next round and cool from the outside towards the centre.
function fractured(scene) {
  const r = random(4843)
  const map = canvasMap(512, 512, (g, w, h) => {
    g.translate(w * 0.5, h * 0.5)
    const soot = g.createRadialGradient(0, 0, 2, 0, 0, 203)
    soot.addColorStop(0, '#1d1014dd')
    soot.addColorStop(0.37, '#452622aa')
    soot.addColorStop(1, '#251b1d00')
    g.fillStyle = soot
    g.fillRect(-256, -256, 512, 512)
    for (let i = 0; i < 1360; i++) {
      const x = r(-211, 211),
        z = r(-211, 211),
        d = Math.hypot(x, z)
      if (d > r(67, 229)) continue
      g.fillStyle = r.pick(['#20141a94', '#55362495', '#0c11177d', '#140d1361'])
      g.fillRect(x, z, r(1, 12), r(1, 9))
    }
    const crack = (x, z, a, size, count) => {
      const points = [[x, z]]
      for (let j = 0; j < count; j++) {
        const u = a + r(-0.77, 0.77),
          step = r(9, 23)
        x += cos(u) * step
        z += sin(u) * step
        if (Math.hypot(x, z) > 238) break
        points.push([x, z])
        if (size > 2 && j > 1 && r.chance(0.46)) crack(x, z, a + r(-1, 1), size * 0.37, 5)
      }
      for (const [color, strength] of [
        ['#301713', 1.48],
        ['#0b0909', 0.87],
        ['#ed9f54', 0.21],
      ]) {
        for (let j = 1; j < points.length; j++) {
          g.lineWidth = size * strength * (1 - j / (points.length + 0.14))
          g.strokeStyle = color
          g.beginPath()
          g.moveTo(...points[j - 1])
          g.lineTo(...points[j])
          g.stroke()
        }
      }
    }
    for (let i = 0; i < 14; i++) crack(0, 0, (i * TAU) / 14 + r(-0.12, 0.12), r(3.4, 11.9), 17)
  })
  const plane = new T.PlaneGeometry(1, 1)
  const stamps = Array.from({ length: 10 }, (_, i) => {
    const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    const o = add(scene, new T.Mesh(plane, mat), 0, 0.029 + i * 0.0006, 0)
    o.rotation.x = -PI / 2
    o.visible = false
    return o
  })
  return (s) => {
    for (const [i, o] of stamps.entries()) {
      const hit = s.scars[i]
      o.visible = !!hit
      if (!hit) continue
      const a = s.time - hit.time
      const size = hit.kind === 'crater' ? 10.45 : hit.kind === 'skid' ? 4.32 : 6.47
      o.position.x = hit.x
      o.position.z = hit.z
      o.rotation.z = hit.angle
      o.scale.setScalar(size * (0.46 + 0.54 * ramp(0, 0.17, a)))
      const heat = (1 - ramp(0, 2.31, a)) ** 2
      o.material.color.setRGB(0.68 + 6.67 * heat, 0.68 + 1.62 * heat, 0.83 + 0.63 * heat)
      o.material.opacity = 0.81 + 0.19 * heat
    }
  }
}

function eruption(scene) {
  const r = random(483)
  const group = node(scene)
  group.userData.dynamic = true
  const dust = []
  for (let i = 0; i < 5; i++) {
    const angle = (TAU * i) / 5
    const puff = node(group)
    puff.rotation.y = angle
    const run = plume(puff, 0, 0.035, 0, {
      seed: i + 85,
      hot: 0xff933a,
      color: 0x594c4a,
      height: 1.84,
      width: 0.86,
      opacity: 0.36,
      duration: 2.77,
      wind: 1.3,
    })
    dust.push([puff, angle, run])
  }
  const count = globalThis.LOW ? 74 : 156
  const rocks = add(
    group,
    new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({ roughness: 0.85 }), count)
  )
  const sparks = add(group, new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), count))
  rocks.frustumCulled = sparks.frustumCulled = false
  const pose = new T.Object3D()
  const pts = []
  for (let i = 0; i < count; i++) {
    const a = r(0, TAU),
      velocity = r(1.8, 7.45)
    pts.push({
      x: sin(a) * velocity,
      z: cos(a) * velocity,
      vy: r(1.6, 7.5),
      size: r(0.029, 0.178),
      offset: r(0, 0.12),
      spin: r(-11, 11),
    })
    rocks.setColorAt(i, new T.Color(r.pick([0x796143, 0x3b3e38, 0x463027, 0x74523f])))
    sparks.setColorAt(i, new T.Color(r.pick([0xffae37, 0xfff792, 0xffc653, 0xf65314])))
  }
  const light = add(scene, new T.PointLight(0xff9948, 0, 16, 1.61))
  const flash = glow(group, 0xff7129, 0, 0.83, 0, 13, 7, 0.8)
  const flare = pool(group, 0xff6416, 0, 0.107, 0, 13, 13, 0.85)
  const shock = ring(group, 0xffd983, 1, 0.081)
  const wave = ring(group, 0xffab6d, 1, 0.018)
  return (hit, time, low) => {
    const t = hit ? time - hit.time : 100
    light.intensity = 0
    group.visible = t < 1.76
    if (!group.visible) return
    const k = hit.kind === 'counter',
      skid = hit.kind === 'skid'
    const power = skid ? 0.63 : hit.kind === 'crater' ? 1.21 : 1
    // A counter strips sparks from the guard, not chunks from the ground.
    rocks.visible = !k
    const hot = Math.exp(-t * 6)
    group.position.set(hit.x, 0.04, hit.z)
    light.color.setHex(k ? 0xffe781 : 0xff651f)
    light.position.set(hit.x, 1.65, hit.z)
    light.intensity = (low ? 44 : 156) * hot * power
    flare.material.opacity = 0.93 * Math.exp(-t * 2.94)
    flash.material.opacity = hot * (low ? 0.27 : 0.85)
    flash.material.color.setHex(k ? 0xffe57b : 0xff7944)
    for (const [puff, a, run] of dust) {
      const d = (0.175 + 3.13 * ramp(-0.07, 1.44, t)) * power
      puff.position.set(sin(a) * d, 0, cos(a) * d)
      run(1.81 + t * 1.18, ramp(0, 0.12, t) * ramp(1.13, 0.23, t) * power * (k ? 0.21 : 1))
    }
    shock.scale.setScalar((0.2 + 10.32 * ramp(-0.29, 0.82, t)) * power)
    wave.scale.setScalar((0.28 + 13.45 * ramp(-0.19, 0.83, t)) * power)
    shock.material.opacity = (k ? 0.23 : 0.58) * ramp(0.58, 0.07, t)
    wave.material.opacity = 0.73 * ramp(0.64, 0.04, t)
    for (const [i, v] of pts.entries()) {
      const h = Math.max(0, t - v.offset)
      const up = h * (v.vy - 6.41 * h)
      const size = v.size * power * ramp(0, 0.045, h) * ramp(1.51, 0.61, h)
      const travel = Math.min(h, v.vy / 12.8 + 0.31)
      pose.position.set(v.x * travel, Math.max(0, up) * power + size * 0.37, v.z * travel)
      pose.rotation.set(v.spin * h, v.spin * (h + 1), v.spin * h * 0.62)
      pose.scale.set(size, size * 0.66, size * 0.92)
      pose.updateMatrix()
      rocks.setMatrixAt(i, pose.matrix)
      const intensity = Math.max(0, 1 - h * 0.95) * ramp(0, 0.057, h)
      pose.position.set(v.x * h * 1.48, h * (v.vy * 1.56 - 7.66 * h) + 0.17, v.z * h * 1.48)
      pose.rotation.set(0, Math.atan2(v.x, v.z), 0)
      pose.rotation.x = -Math.atan2(v.vy - 9 * h, 5.1)
      pose.scale.set(0.023 * intensity, 0.021 * intensity, 0.21 * intensity)
      pose.updateMatrix()
      sparks.setMatrixAt(i, pose.matrix)
    }
    rocks.instanceMatrix.needsUpdate = sparks.instanceMatrix.needsUpdate = true
  }
}
export function collision(scene, s) {
  const hazard = dangerZone(scene),
    stamp = fractured(scene),
    throwDirt = eruption(scene)
  return (t, movie) => {
    const live = !movie && s.active && s.phase !== 'home'
    hazard(s, t, live)
    stamp(s)
    throwDirt(live ? s.impact : null, s.time, document.body.classList.contains('lowmotion'))
  }
}
