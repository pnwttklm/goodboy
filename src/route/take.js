import {
  T,
  add,
  actor,
  beam,
  box,
  V,
  post,
  ball,
  flat,
  glow,
  node,
  bake,
  sign,
  mix,
  PI,
  TAU,
  cos,
  sin,
  ramp,
  clamp,
} from '../stage.js'
import { surface, disposeScene } from '../surface.js'
import { pool } from './air.js'
import { plume } from './signal.js'

// The costume follows the original bind pose, so the colour stays on the
// sleeves as the hands pass in front of the face. Keep the red neck scarf.
export function performer(scene, mask = 0) {
  const a = actor(scene, 'dao')
  a.asset.traverse((o) => {
    if (!o.isSkinnedMesh) return
    const m = o.material
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 bindPoint;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bindPoint=position;')
      shader.fragmentShader =
        'varying vec3 bindPoint;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        vec3 cloth=diffuseColor.rgb;
        float dye=1.-smoothstep(.84,.877,bindPoint.y);
        // Exclude bare skin and the scarf.
        dye*=1.-smoothstep(.009,.064,cloth.r-cloth.g*1.35);
        float trim=smoothstep(.545,.555,bindPoint.y);
        float brightness=dot(cloth,vec3(.28,.56,.16));
        vec3 jacket=mix(vec3(.12,.14,.26),vec3(.29,.34,.58),trim);
        jacket=mix(jacket,vec3(2.3,2.26,2.12),smoothstep(.125,.24,brightness));
        float piping=1.-smoothstep(.002,.004,abs(bindPoint.y-.502));
        jacket=mix(jacket,vec3(3.7,1.16,.34),piping);
        diffuseColor.rgb=mix(cloth,brightness*jacket,dye);
        `
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.31,dye);
        `
          )
    }
    m.customProgramCacheKey = () => 'dao-silk'
    m.userData.stageCostume = true
  })
  const set = node(a.head)
  set.scale.setScalar(1 / a.asset.scale.x)
  const steel = flat(0xffebbc)
  if (mask) {
    const shade = new T.MeshStandardMaterial({ color: 0x151221, metalness: 0.37, roughness: 0.21 })
    ball(set, shade, 0, 0.06, 0.027, 0.115, 0.146, 0.122)
    const skin = flat(mask)
    for (let k = -3; k <= 3; k++) box(set, skin, k * 0.023, 0.043, 0.149 - k * k * 0.0029, 0.015, 0.006, 0.003)
    for (const d of [-1, 1]) ball(set, shade, d * 0.104, 0.036, 0.012, 0.031, 0.046, 0.051)
    return a
  }
  for (const d of [-1, 1]) {
    add(set, new T.Mesh(new T.TorusGeometry(0.028, 0.004, 6, 16), steel), d * 0.088, 0.01, 0.019)
    ball(set, 0x241b2b, d * 0.087, 0.05, 0.008, 0.024, 0.026, 0.026)
  }
  beam(set, 0x161621, new V(0.103, 0.043, 0.022), new V(0.059, 0.018, 0.097), 0.004)
  ball(set, 0x171323, 0.053, 0.018, 0.103, 0.017, 0.012, 0.012)
  bake(set)
  return a
}

// Original sixteen-count routine at 120 BPM. A pose contains the hip
// shift and turn, level, chest roll, then shoulder and elbow for each arm.
// Pin one foot while the other steps, instead of moving a stationary rig.
const take = [
  [0, 0, 0.145, -0.09, -0.38, 0.84, -1.27, -0.68, 0.9, -1.19],
  [-0.14, -0.46, 0.075, -0.18, -0.31, 2.7, -0.32, -0.36, 0.27, -0.81],
  [-0.08, -0.18, 0.135, -0.04, -1.51, 0.53, -0.27, -0.71, 0.56, -1.74],
  [0.14, 0.32, 0.082, 0.24, -0.28, 0.4, -1.05, -0.64, 2.72, -0.19],
  [0.02, 0.18, 0.181, 0.16, -0.6, 0.92, -1.73, -0.35, 1.04, -1.8],
  [0.14, 0.6, 0.1, -0.23, -0.14, 1.68, -0.11, -0.3, 0.18, -0.24],
  [-0.14, -0.56, 0.11, 0.19, -0.3, 0.12, -0.26, -0.23, 1.74, -0.16],
  [-0.01, -0.1, 0.047, 0.04, -0.05, 2.56, -0.28, -0.29, 2.61, -0.14],
  [0, 0.28, 0.177, -0.04, -0.6, 1.06, -1.54, -0.6, 1.06, -1.54],
  [0.12, 0.52, 0.07, -0.2, -1.7, 0.42, -0.17, 0.2, 0.38, -1.24],
  [0.08, -0.32, 0.155, -0.21, -0.22, 1.57, -1.58, -0.21, 1.63, -1.49],
  [-0.12, -0.5, 0.073, 0.28, 0.21, 0.38, -1.24, -1.66, 0.46, -0.24],
  [-0.09, 0.61, 0.125, -0.17, -0.29, 1.44, -0.14, -0.25, 1.54, -0.18],
  [0.05, 0.32, 0.09, -0.16, -0.34, 2.92, -0.13, -0.54, 0.24, -0.57],
  [0.13, -0.49, 0.105, 0.2, -0.24, 0.26, -1.27, -0.25, 2.66, -0.26],
  [0, -0.18, 0.071, 0.05, -1.43, 0.29, -0.12, -1.53, 0.32, -0.17],
]
function dance(a, t, x, z, offset = 0) {
  const beat = (((t * 2 + offset) % 16) + 16) % 16
  const i = Math.floor(beat),
    f = beat - i,
    k = ramp(0.09, 0.82, f)
  const get = (j) => mix(take[i][j], take[(i + 1) % 16][j], k)
  const hit = Math.pow(1 - f, 3),
    shift = get(0),
    twist = get(1),
    drop = get(2) + 0.023 * hit
  const lift = sin(PI * f) ** 2
  a.place(t, x + shift, z, 0, 'idle')
  a.main.position.y = -drop / a.asset.scale.x
  a.main.rotation.set(0, 0, 0)
  a.torso.rotation.set(0.051 + 0.17 * hit + 0.068 * sin(beat * PI), twist, get(3))
  a.head.rotation.set(-0.114 + 0.105 * cos(beat * PI * 2), -0.71 * twist, -get(3) * 0.7)
  for (const { side, arm, fore, palm } of a.arms) {
    const j = side === -1 ? 4 : 7
    arm.rotation.set(get(j), -0.18 * side + 0.21 * twist, side * get(j + 1))
    fore.rotation.set(get(j + 2), side * 0.08, side * (-0.17 - 0.42 * hit))
    palm.rotation.set(0.19 - 0.31 * lift, 0, side * (0.15 + 0.27 * sin(PI * beat)))
  }
  // Two-link leg solve, using the measured knee and ankle heights on Dao.
  for (const { side, thigh, calf, foot } of a.legs) {
    const free = (i % 2 ? 1 : -1) === side ? lift : 0
    const dx = 0.176 * side - shift + 0.064 * free * side,
      dy = 0.768 - drop - free * (i % 4 === 1 ? 0.157 : 0.036),
      dz = -0.04 + free * 0.21
    const angle = Math.atan2(dx, dy),
      bend = Math.acos(clamp(Math.hypot(dx, dy, dz) / 0.775, -1, 1))
    const pitch = -Math.atan2(dz, Math.hypot(dx, dy))
    thigh.rotation.set(pitch - bend, 0, angle - 0.046 * side, 'ZXY')
    calf.rotation.x = bend * 2
    foot.rotation.set(-pitch - bend + 0.1 * free, 0, -angle + 0.046 * side)
  }
}

// Live close-up on the LED wall. The same count, pose and costume drive
// both views, with a separate lens and a compact offscreen light rig.
function wall(scene) {
  const set = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1.93, 0.03, 20)
  const renderer = surface(),
    target = new T.WebGLRenderTarget(globalThis.LOW ? 416 : 720, globalThis.LOW ? 216 : 372)
  const material = new T.MeshBasicMaterial({ map: target.texture, toneMapped: false })
  const feed = { value: 1 },
    frame = { value: 0 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { feed, frame })
    shader.fragmentShader =
      'uniform float feed,frame;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        vec2 p=(vMapUv-vec2(.5,.063))*vec2(1.93,1.);
        float r=length(p);
        float angle=atan(p.y,p.x);
        float facet=smoothstep(.51,.57,cos(angle*34.+frame));
        float sparks=1.-smoothstep(.003,.013,abs(fract(r*5.-frame*.25)-.5));
        float horizon=1.-smoothstep(.42,.92,r);
        vec3 screen=mix(vec3(.025,.005,.055),vec3(.94,.027,.084),horizon);
        screen+=vec3(.42,.15,.044)*(.35*facet+sparks)*(1.-horizon*.53);
        screen+=vec3(1.,.48,.102)*(1.-smoothstep(.37,.375,r));
        float dimples=.78+.20*smoothstep(-.14,.01,sin(vMapUv.y*962.));
        diffuseColor.rgb=mix(screen,diffuseColor.rgb,feed)*dimples;
      `
      )
  }
  const screen = add(scene, new T.Mesh(new T.PlaneGeometry(10.32, 5.34), material), 0, 4.65, -16.24)
  screen.userData.renderSurface = true
  screen.dispose = () => {
    disposeScene(set)
    target.dispose()
  }
  const rig = node(scene, 0, 4.65, -16.55)
  box(rig, 0x161525, 0, 0, 0, 10.61, 5.61, 0.53)
  for (const s of [-1, 1]) {
    for (const d of [-0.19, 0.19]) post(rig, 0x39273b, s * 4.87 + d, -1.17, 0, 0.06, 6.96)
    for (let k = 0; k < 6; k++) {
      beam(rig, 0x76544d, new V(s * 5.62, -4.6 + k, 0), new V(s * 5.31, -3.59 + k, 0), 0.035)
      beam(rig, 0x76544d, new V(s * 5.31, -4.6 + k, 0), new V(s * 5.62, -3.59 + k, 0), 0.035)
    }
    post(rig, 0x302633, s * 5.62, -0.9, 0, 0.061, 7.42)
    box(rig, flat(0xff6e28), 0, 2.72 * s, 0.3, 10.5, 0.052, 0.06)
  }
  sign(rig, 'D A O     /     Y A O W A R A T     •     0 3', '#120f1c', '#ffe7bf', 0, -3.31, 0.34, 7.79, 0.7)
  bake(rig)
  const star = performer(set)
  add(set, new T.DirectionalLight(0xfff4dc, 3.68), 1, 3, 3)
  add(set, new T.DirectionalLight(0xff2449, 5.8), -1.5, 1, -2)
  add(set, new T.HemisphereLight(0xffd1ea, 0x6381ff, 2.15))
  const backdrop = node(set, 0, 0, -1.46)
  box(backdrop, flat(0x611225), 0, 1, 0, 9, 6, 0.12)
  sign(backdrop, 'DAO', '#611225', '#ffbf62', 0, 1.16, 0.08, 5.57, 2.86)
  for (let i = -3; i <= 3; i++)
    box(backdrop, flat(0xff7938), i * 1.09, 1, 0.147, 0.014, 4.6, 0.027).rotation.z = -0.52
  bake(backdrop)
  let previous = -10
  return (t, live) => {
    feed.value = live
    frame.value = t
    if (live < 0.001 && previous > -1) return
    if (t >= previous && t - previous < (globalThis.LOW ? 0.077 : 0.034)) return
    previous = t
    dance(star, t, 0, 0)
    cam.position.set(0.37 * sin(t * 1.57), 0.95, 2.59 + 0.37 * cos(t * 1.57))
    cam.lookAt(0, 1.13, 0)
    const before = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(set, cam)
    } finally {
      renderer.setRenderTarget(before)
    }
  }
}

// Stage light with a narrow core in humid air. The cone is open at both
// ends. Fade the edge against the camera to avoid a hard triangle.
function sweep(scene, rig, d, top, color, z) {
  const base = new V(d * (top ? 4.28 : 3.06), top ? 5.13 : 0.48, z)
  const boxLight = node(rig, ...base.toArray())
  box(boxLight, 0x151425, 0, 0, 0, 0.52, 0.48, 0.34)
  post(boxLight, flat(color), 0, 0, 0.2, 0.168, 0.059).rotation.x = PI / 2
  const lens = glow(scene, color, base.x, base.y, base.z + 0.26, 1.89, 1.85, 0.91)
  const haze = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) }, gain: { value: 0.12 } },
    vertexShader: `
      varying float edge,fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        edge=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
        fade=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying float edge,fade;
      uniform float gain;
      uniform vec3 tint;
      void main(){
        float a=gain*smoothstep(.0,.53,edge)*pow(fade,1.52);
        gl_FragColor=vec4(tint,a);
        #include <colorspace_fragment>
      }`,
  })
  const shaft = add(scene, new T.Mesh(new T.CylinderGeometry(0.109, 1.23, 1, 26, 1, true), haze))
  const down = new V(0, -1, 0),
    dir = new V()
  const floor = top && pool(scene, color, 0, 0.045, z, 4.1, 4.5)
  return (t, pulse, dim) => {
    const x = d * (top ? sin(t * 1.57) * 3.81 : 2.83 + sin(t * 1.57) * 2.36)
    const dz = top ? 4.53 + cos(t * 1.57) * 1.28 : 3.4
    dir.set(x, top ? 0 : 6.61, z + dz).sub(base)
    shaft.position.copy(base).addScaledVector(dir, 0.5)
    shaft.scale.y = dir.length()
    shaft.quaternion.setFromUnitVectors(down, dir.normalize())
    lens.material.opacity = dim * (0.65 + pulse * 0.32)
    haze.uniforms.gain.value = (0.123 + 0.064 * pulse) * dim
    if (floor) {
      floor.position.set(x, 0.044, z + dz)
      floor.material.opacity = (0.54 + 0.22 * pulse) * dim
    }
  }
}

export function setPiece(scene, s) {
  const dao = performer(scene),
    rig = node(scene),
    live = wall(scene)
  const key = add(scene, new T.PointLight(0xffe1cb, 17, 6.5, 1.83), -0.41, 3.02, -6.5)
  const fills = [],
    sweeps = [],
    steam = [],
    dancers = []
  const spot = pool(rig, 0xffc686, 0, 0.033, -8.3, 4.9, 4.85, 0.57)
  for (const d of [-1, 1]) {
    const x = d * 4.28,
      z = -13.24,
      c = d === -1 ? 0x37d9ff : 0xff2359
    dancers.push([d, performer(scene, c)])
    fills.push(add(scene, new T.PointLight(c, 54, 9, 1.72), d * 2.4, 2.2, -10.27))
    sweeps.push(sweep(scene, rig, d, true, c, z), sweep(scene, rig, d, false, c, z + 1.32))
    for (let i = 0; i < 3; i++)
      post(rig, 0x635568, x + cos((i * TAU) / 3) * 0.17, 2.68, z + sin((i * TAU) / 3) * 0.17, 0.037, 5.36)
    for (let i = 0; i < 10; i++)
      beam(rig, 0x736573, new V(x - 0.09, i * 0.5, z + 0.144), new V(x + 0.17, i * 0.5 + 0.5, z), 0.025)
    for (let i = 0; i < 3; i++) {
      const px = d * (1.3 + i * 0.5)
      box(rig, 0x271925, px, 1.09, z - 1, 0.12, 2.18, 0.13)
      box(rig, flat(c), px, 1.09, z - 0.91, 0.061, 1.97, 0.05)
    }
    box(rig, 0x15151e, d * 3.58, 0.64, z, 0.78, 1.28, 0.74)
    for (let h of [0.34, 0.93]) post(rig, 0x292432, d * 3.58, h, z + 0.37, 0.241, 0.046).rotation.x = PI / 2
    glow(rig, c, d * 2.8, 0.63, -11.23, 6.53, 2.13, 0.34)
    steam.push(
      plume(scene, d * 2.64, 0.11, -10.3, {
        hot: c,
        color: d > 0 ? 0x774459 : 0x326989,
        wind: d * 0.81,
        width: 0.97,
        height: 2.81,
        duration: 4.38,
        seed: 30 + d,
        opacity: 0.33,
      })
    )
  }
  // Shoulder camera on a short side track. Keep the central lane open.
  const camera = node(scene),
    op = actor(scene, 'guard')
  box(camera, 0x111221, 0, 0, 0, 0.28, 0.26, 0.5)
  box(camera, 0x242430, 0.21, 0.07, -0.07, 0.19, 0.12, 0.046)
  box(camera, 0x4a91a4, 0.21, 0.07, -0.04, 0.18, 0.11, 0.013)
  post(camera, 0x25262a, 0, 0, -0.34, 0.12, 0.26).rotation.x = PI / 2
  box(camera, flat(0xff1c08), 0.102, 0.108, 0.251, 0.04, 0.03, 0.03)
  bake(camera)
  bake(rig)
  let cutTime = 0
  return {
    dao,
    run(t, movie) {
      // Preserve the count on the cut from the introduction to play.
      if (movie) cutTime = t
      const now = movie ? t : t + cutTime
      const cut = s.seen.theft ? Math.max(0, s.time - s.cutAt) : 0
      const pulse = (0.5 + 0.5 * cos(now * TAU * 2)) ** 3
      const dim = 1 - 0.71 * ramp(0, 1.19, cut)
      live(now, movie ? 0 : 1 - ramp(0.03, 1, cut))
      for (const [i, fill] of fills.entries())
        fill.intensity = (39 + 22 * pulse + 9 * sin(i * PI + now * PI)) * dim
      key.position.x = ramp(0.13, 1.8, cut) * 3.96 - 0.47
      key.position.z = -6.48 - ramp(0.21, 1.82, cut) * 4.3
      spot.material.opacity = dim * (0.47 + 0.14 * pulse)
      for (const move of sweeps) move(now, pulse, dim)
      for (const update of steam) update(now, dim)
      if (cut > 0) {
        const run = ramp(0.02, 1.72, cut)
        dao.place(
          now,
          run * s.plan.dao.x,
          mix(-8.32, s.plan.dao.z, run),
          mix(2.42, -0.53, ramp(1.15, 1.73, cut)),
          cut > 1.62 ? 'wave' : 'idle',
          4.33 * sin(run * PI)
        )
      } else dance(dao, now, 0, -8.32)
      for (const [d, a] of dancers) {
        const start = ramp(0, 1.4, cut)
        if (!cut) dance(a, now, d * 1.82, -9.29, d === 1 ? 4.07 : 8.07)
        else {
          const px = d * (1.82 + 0.69 * start)
          a.place(
            now,
            px,
            -9.29 - 2.37 * start,
            d * 2.7 * (1 - start),
            start === 1 ? 'weak' : 'idle',
            2.2 * sin(PI * start)
          )
        }
      }
      const px = -2.33 + 0.41 * cos(now * 1.37),
        pz = -3.65 + 0.61 * sin(now * 1.37)
      const angle = Math.atan2(-px, -8.32 - pz)
      op.place(now, px, pz, angle, cut ? 'idle' : 'duck', 0.62)
      for (const { arm, fore } of op.arms) {
        arm.rotation.x = -0.71
        fore.rotation.x = -1.36
      }
      camera.position.set(px + 0.43 * sin(angle), 1.32, pz + 0.43 * cos(angle))
      camera.rotation.set(0.09, angle - PI, 0, 'YXZ')
    },
  }
}
