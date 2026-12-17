import { T, add, TAU, cos, sin, node, box, beam, V, flat, post, bake, canvasMap, random } from '../stage.js'
import { surface } from '../surface.js'

// Capture the real lit street in all directions. Painted body panels and
// rain-covered glass sample the same radiance with different roughness.
export function streetLight(view, position) {
  const { scene } = view
  const cube = new T.WebGLCubeRenderTarget(globalThis.LOW ? 64 : 192, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const camera = new T.CubeCamera(0.2, 162, cube)
  camera.position.fromArray(position)
  const holder = node(scene)
  holder.userData.renderSurface = true
  holder.dispose = () => cube.dispose()
  const surroundings = { sky: cube.texture, origin: camera.position }
  scene.userData.reflectedCity = surroundings
  let ready = false
  return () => {
    if (ready) return
    const r = surface()
    const masked = []
    const auto = r.shadowMap.autoUpdate
    try {
      scene.traverse((o) => {
        if (o.visible && (o.userData.dynamic || o.isReflector || o.material?.userData?.coachwork)) {
          masked.push(o)
          o.visible = false
        }
      })
      r.shadowMap.autoUpdate = false
      camera.update(r, scene)
      ready = true
    } finally {
      r.shadowMap.autoUpdate = auto
      for (const o of masked) o.visible = true
    }
  }
}

// One rain mesh advects streaks, another emits tiny expanding crowns at
// impact. Sample roof, garden and vehicle heights at setup, not per frame.
export function shower(scene, plan, width = 38, length = 73, { top = 10, count = 6100, slope = 0.093 } = {}) {
  const rng = random(7231)
  const v = [],
    life = [],
    hits = [],
    cycles = []
  const roofs = plan.blocks.filter((b) =>
    ['vehicle', 'garden', 'barrier', 'table', 'boxes', 'canopy', 'cart'].includes(b.kind)
  )
  for (let i = 0; i < count; i++) {
    const x = rng(-width * 0.5, width * 0.5),
      z = rng(-length * 0.5, length * 0.5)
    let y = plan.height(x, z) + 0.037
    for (const b of roofs)
      if (Math.abs(b.x - x) < b.w * 0.49 && Math.abs(b.z - z) < b.d * 0.48) y = Math.max(y, b.h + 0.04)
    if (plan.id === 'siam' && z < -28.9 && Math.abs(x - 1) < 15) continue
    if (plan.id === 'yaowarat' && Math.abs(x) > 6.96) continue
    const speed = rng(0.86, 1.29)
    const f = rng(0, 1)
    v.push(x, y, z, x, y, z)
    const len = rng(0.118, 0.336)
    life.push(f, speed, 0, f, speed, len)
    if (i % 3 === 0 && y < 0.2) {
      hits.push(x, y, z)
      cycles.push(f, speed)
    }
  }
  const clock = { value: 0 }
  const wet = new T.BufferGeometry()
  wet.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  wet.setAttribute('streak', new T.Float32BufferAttribute(life, 3))
  const mist = add(
    scene,
    new T.LineSegments(
      wet,
      new T.ShaderMaterial({
        depthWrite: false,
        transparent: true,
        uniforms: { clock, top: { value: top }, wind: { value: slope } },
        vertexShader: `
    uniform float clock,top,wind;
    attribute vec3 streak;
    varying float alpha;
    void main(){
     float cycle=fract(streak.x-clock*streak.y);
     float h=cycle*(top-position.y)+streak.z;
     vec3 p=position+vec3(-h*wind,h,-h*.035);
     vec4 eye=modelViewMatrix*vec4(p,1.);
     alpha=(1.-smoothstep(4.,23.,-eye.z))*smoothstep(.44,2.6,-eye.z)*(.25-streak.z*.68);
     gl_Position=projectionMatrix*eye;
    }`,
        fragmentShader: `
   varying float alpha;
   void main(){
      gl_FragColor=vec4(.76,.85,1.,alpha);
   }`,
      })
    )
  )
  mist.frustumCulled = false
  mist.userData.dynamic = true
  const flecks = new T.BufferGeometry()
  flecks.setAttribute('position', new T.Float32BufferAttribute(hits, 3))
  flecks.setAttribute('phase', new T.Float32BufferAttribute(cycles, 2))
  const spritz = add(
    scene,
    new T.Points(
      flecks,
      new T.ShaderMaterial({
        uniforms: { clock },
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        vertexShader: `
    uniform float clock;
    attribute vec2 phase;
    varying float age;
    void main(){
     age=fract(phase.y*clock-phase.x);
     vec4 eye=modelViewMatrix*vec4(position+vec3(0.,max(0.,age*(.41-1.65*age)),0.),1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp((17.+age*96.)/max(-eye.z,.6),1.,10.);
    }`,
        fragmentShader: `
    varying float age;
    void main(){
     vec2 uv=(gl_PointCoord-.5)*vec2(2.,3.2);
     float a=1.-smoothstep(.04,.29,age);
     gl_FragColor=vec4(.71,.88,1.,a*.43*(1.-smoothstep(.13,.54,abs(length(uv)-.65))));
    }`,
      })
    )
  )
  spritz.userData.dynamic = true
  let elapsed = 0,
    last
  return (t) => {
    // Film clocks and game clocks have independent origins.
    const reduced = document.body.classList.contains('lowmotion')
    elapsed += Math.min(0.09, Math.max(0, t - (last ?? t)))
    last = t
    clock.value = elapsed
    spritz.visible = !(reduced || globalThis.LOW)
    wet.setDrawRange(0, Math.floor((v.length / 6) * (reduced ? 0.18 : globalThis.LOW ? 0.54 : 1)) * 2)
  }
}

// Cut individual leaf shapes out of small branching sprays, then distribute
// them on crossed planes. Dense silhouettes cost a single instanced draw.
function frond() {
  const rng = random(197)
  const map = canvasMap(384, 384, (g) => {
    function leaf(x, y, l, angle) {
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(l * 0.42, -l * 0.28, l * 0.69, -l * 0.22, l, 0)
      g.bezierCurveTo(l * 0.63, l * 0.186, l * 0.32, l * 0.26, 0, 0)
      const grd = g.createLinearGradient(0, 0, l, 0)
      grd.addColorStop(0, '#213834')
      grd.addColorStop(0.42, rng.pick(['#54944b', '#568051', '#7a9944', '#809641', '#374c2a']))
      grd.addColorStop(1, rng.pick(['#89ad58', '#97ae6a', '#629260']))
      g.fillStyle = grd
      g.fill()
      g.strokeStyle = '#e8e9a459'
      g.lineWidth = 0.82
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0.81 * l, 0)
      g.stroke()
      g.restore()
    }
    function branch(x, y, len, a, depth) {
      const x1 = x + cos(a) * len,
        y1 = y + sin(a) * len
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x1, y1)
      g.strokeStyle = '#66563d'
      g.lineWidth = 0.91 + depth
      g.stroke()
      if (depth > 0) {
        for (let j = -1; j <= 1; j++)
          branch(x1, y1, len * rng(0.51, 0.84), a + 0.81 * j + rng(-0.17, 0.17), depth - 1)
      } else for (let k = -2; k <= 2; k++) leaf(x1, y1, rng(24, 56), a + k * 0.76)
    }
    for (const a of [-2.32, -1.72, -1.29, -0.88]) branch(191, 333, 94, a, 3)
  })
  map.anisotropy = 2
  return map
}
export function greenery(scene, plan, grove = null) {
  const g = node(scene),
    rng = random(167),
    leaves = []
  for (const b of plan.blocks) {
    if (b.kind !== 'garden') continue
    const { x, z, w, h, d } = b
    for (let i = 0; i < w * d * 4; i++) {
      const stem = node(g, x + rng(-w * 0.48, w * 0.48), h - 0.13, z + rng(-d * 0.48, d * 0.48))
      const size = rng(0.57, 1.12)
      stem.scale.set(size, size * 0.75, size)
      stem.rotation.set(rng(-0.77, 0.77), rng(0, TAU), rng(-0.46, 0.46))
      leaves.push(stem)
    }
  }
  for (const [x, z, scale, baseY = 0] of grove || [
    [19.7, 22, 0.92],
    [21.5, 13, 1.31],
    [20.7, 5, 0.94],
    [20.9, -10, 1.22],
    [18.72, -19, 1.12],
    [-25, -31, 1.02],
    [-25, 31, 0.9],
  ]) {
    const trunk = node(g, x, baseY, z)
    trunk.scale.setScalar(scale)
    if (!grove) {
      box(trunk, 0x4d4a43, 0, 0.44, 0, 1.83, 0.86, 1.88)
      box(trunk, flat(0xffb356), 0, 0.16, 0, 1.87, 0.056, 1.92)
    }
    post(trunk, 0x43362c, 0, 1.81, 0, 0.189, 3.62)
    for (let j = 0; j < 10; j++) {
      const azimuth = j * 2.4
      const b = new V(sin(azimuth) * rng(0.51, 2.79), rng(3.58, 5.75), cos(azimuth) * rng(0.94, 2.46))
      beam(trunk, 0x534334, new V(0, rng(1.86, 3.58), 0), b, 0.073)
      for (let k = 0; k < (grove ? 7 : 13); k++) {
        const sprig = node(trunk, b.x + rng(-0.63, 0.63), b.y + rng(-0.65, 0.65), b.z + rng(-0.77, 0.77))
        sprig.scale.setScalar(grove ? rng(1.67, 2.74) : rng(1.22, 2.28))
        sprig.rotation.set(rng(-1.38, 1.38), rng(0, TAU), rng(-1.31, 1.21))
        leaves.push(sprig)
      }
    }
  }
  g.updateMatrixWorld(true)
  const mat = new T.MeshStandardMaterial({ map: frond(), roughness: 0.79, alphaTest: 0.47, side: T.DoubleSide })
  const sprays = new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(0, 0.41, 0), mat, leaves.length)
  leaves.forEach((o, i) => {
    sprays.setMatrixAt(i, o.matrixWorld)
    sprays.setColorAt(i, new T.Color().setScalar(rng(0.46, 1.05)))
    o.removeFromParent()
  })
  sprays.castShadow = !globalThis.LOW
  sprays.receiveShadow = true
  scene.add(sprays)
  bake(g)
  return sprays
}
