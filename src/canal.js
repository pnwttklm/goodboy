// The low setting keeps the moving vertex-colour surface and its foam.
import { Reflector } from 'three/addons/objects/Reflector.js'
import { shore, reach } from './route/riverbanks.js'
import * as T from 'three'
const { sin, cos, exp, abs, max, min, sqrt, PI, floor } = Math,
  TAU = 2 * PI
const clip = (x) => min(1, max(0, x)),
  mix = (a, b, t) => a + (b - a) * t
const smooth = (x) => ((x = clip(x)), x * x * (3 - 2 * x))
const azimuth = -0.127,
  elevation = 0.228
const seedRandom = (s) => () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
const random = seedRandom(70841)
const lattice = Float32Array.from({ length: 65536 }, random)
function noise(x, y, mask = 255) {
  const i = floor(x),
    j = floor(y),
    a = i & mask,
    b = (i + 1) & mask,
    c = (j & mask) << 8,
    d = ((j + 1) & mask) << 8
  const u = smooth(x - i),
    v = smooth(y - j)
  return mix(mix(lattice[c + a], lattice[c + b], u), mix(lattice[d + a], lattice[d + b], u), v)
}
function clouds(x, y) {
  let n = 0.46 * noise(x, y) + 0.26 * noise(x * 2.14 + 59, y * 2.14) + 0.15 * noise(x * 4.58, y * 4.58)
  return (
    n +
    0.081 * noise(x * 9.5 + 73, y * 9.5) +
    0.04 * noise(x * 19.2, y * 19.2 + 27) +
    0.018 * noise(x * 39, y * 39)
  )
}
function texture(bytes, w, h) {
  const tx = new T.DataTexture(bytes, w, h)
  tx.colorSpace = T.SRGBColorSpace
  tx.magFilter = T.LinearFilter
  tx.minFilter = T.LinearMipmapLinearFilter
  tx.generateMipmaps = true
  tx.needsUpdate = true
  return tx
}
// Azimuth is clockwise, starting at the temple. Scattering, light shafts,
// and cloud lining are integrated once over the panorama at chapter load.
function paintSky(low) {
  const w = low ? 1536 : 2560,
    h = low ? 320 : 496,
    pixels = new Uint8ClampedArray(w * h * 4)
  const ct = cos(elevation),
    st = sin(elevation)
  for (let x = 0; x < w; x++) {
    const a = ((x + 0.5) / w - 0.5) * TAU
    const sx = sin(a),
      sz = cos(a),
      sunX = cos(a - azimuth)
    for (let y = 0; y < h; y++) {
      const b = ((y + 0.5) / h) * 1.04 - 0.1,
        cb = cos(b),
        sb = sin(b)
      const delta = max(0, 2 - 2 * (sunX * ct * cb + st * sb)),
        r = sqrt(delta)
      const ix = 4.3 * sx + 5 * sz + 23,
        iy = 3.1 * sx - 4 * sz + 9.5 * b + 50
      const roll = clouds(ix, iy),
        curl = noise(ix * 3.8, iy * 5)
      const n = clouds(ix * 1.72 + roll * 1.34, iy * 2 + roll * 1.43 + curl * 0.15)
      const anvil = 0.5 * roll + 0.5 * n
      const coast = smooth((b + 0.014) * 3.2),
        day = smooth((b + 0.05) * 2.2),
        storm = smooth((b - 0.1) * 2.85)
      const gap = exp(-delta * 31),
        halo = 1 / (1 + delta * 11),
        sunset = exp(-delta * 2.9)
      const density = (anvil - 0.535) * 6.5 + storm * 0.81 + 0.16 - gap * 1.01
      const cover = smooth(density + 0.36) * coast
      const fringe = exp(-density * density * 4.9) * sunset * coast
      const silver = smooth(0.59 + (0.51 - n) * 3.5)
      const beam = noise(Math.atan2(b - elevation, sx - sin(azimuth)) * 7 + 53, 31.62)
      const shafts = beam * sunset * min(1, r * 5) * (1 - cover)
      let red = 172 - 133 * day,
        green = 162 - 87 * day,
        blue = 161 - 65 * day
      red += sunset * 84 + halo * 46 + shafts * 29
      green += sunset * 19 + halo * 25 + shafts * 18
      blue += sunset * -27 - halo * 12 + shafts * 10
      const dark = clip(0.76 * storm + (anvil - 0.43) * 2.1)
      red = mix(red, 129 - 91 * dark + sunset * (41 + 64 * silver), cover)
      green = mix(green, 134 - 78 * dark + sunset * (10 + 33 * silver), cover)
      blue = mix(blue, 142 - 76 * dark + sunset * (-6 + 13 * silver), cover)
      const bloom = exp(-r * 9),
        flare = exp(-r * 28),
        disc = 1 - smooth((r - 0.031) * 310)
      const lining = fringe * (1.12 + curl * 0.33)
      let scatter = 1 - cover * 0.8
      red += lining * 70 + scatter * (bloom * 135 + flare * 99 + disc * 99)
      green += lining * 38 + scatter * (bloom * 68 + flare * 73 + disc * 90)
      blue += lining * 15 + scatter * (bloom * 15 + flare * 53 + disc * 124)
      const grit = (random() - 0.5) * 3
      let k = (x + y * w) * 4
      pixels[k] = red + grit
      pixels[k + 1] = green + grit
      pixels[k + 2] = blue + grit
      pixels[k + 3] = 255
    }
  }
  const tx = texture(new Uint8Array(pixels.buffer), w, h)
  tx.wrapS = T.RepeatWrapping
  return tx
}
function skyDome(scene, low) {
  const g = new T.PlaneGeometry(1, 1, 64, 18),
    p = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const a = (uv.getX(i) - 0.5) * TAU,
      b = uv.getY(i) * PI - 0.5 * PI
    p.setXYZ(i, sin(a) * cos(b) * 152, sin(b) * 152, -cos(a) * cos(b) * 152)
    uv.setY(i, (b + 0.1) / 1.04)
  }
  const mat = new T.MeshBasicMaterial({ map: paintSky(low), side: T.DoubleSide, fog: false, depthWrite: false })
  const o = new T.Mesh(g, mat)
  o.frustumCulled = false
  o.renderOrder = -100
  scene.add(o)
  return o
}
// Periodic capillary ripples in two directions, distorted by broader swells.
function ripples() {
  const w = 512,
    h = 512,
    p = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = x / w,
        b = y / h
      let drift = noise(a * 8, b * 16, 7) - 0.5,
        curl = noise(a * 16, b * 48, 15) - 0.5
      const u = a + 0.03 * drift,
        v = b + 0.032 * drift + 0.009 * curl + 0.006 * sin(4 * TAU * a + 3 * TAU * b)
      let n =
        0.39 * noise(u * 16, v * 80, 15) +
        0.3 * noise(u * 32, v * 160, 31) +
        0.21 * noise(u * 64, v * 256, 63) +
        0.1 * noise(u * 128, v * 512, 127)
      let c =
        159 + (n - 0.5) * 266 + drift * 56 + curl * 23 + smooth((n - 0.63) * 9) * 64 + (random() - 0.5) * 18
      let k = (y * w + x) * 4
      p[k] = c
      p[k + 1] = c
      p[k + 2] = c
      p[k + 3] = 255
    }
  const tx = texture(new Uint8Array(p.buffer), w, h)
  tx.wrapT = tx.wrapS = T.RepeatWrapping
  return tx
}
// Reflect the boat, people, bridge and hospital in the undulating surface.
// Keep the still plane just above the displacement crests. Two travelling
// slope fields break up the image in the same direction as the current.
function reflection(scene, water) {
  const source = Reflector.ReflectorShader
  const pane = new Reflector(new T.PlaneGeometry(153, 96.82), {
    textureWidth: 768,
    textureHeight: 432,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: 'WangLang',
      uniforms: { ...source.uniforms, ripple: { value: null }, tide: { value: 0 } },
      vertexShader: source.vertexShader
        .replace('void main()', 'varying vec3 hit; void main()')
        .replace('vUv = textureMatrix', 'hit=(modelMatrix*vec4(position,1.)).xyz;vUv = textureMatrix'),
      fragmentShader: `
      uniform sampler2D ripple,tDiffuse;
      uniform float tide;
      varying vec4 vUv;
      varying vec3 hit;
      void main(){
        vec3 eye=cameraPosition-hit;
        float dist=length(eye);
        vec3 view=eye/dist;
        float grazing=pow(1.-clamp(view.y,0.,1.),3.);
        vec2 uv=hit.xz;
        float t=tide;
        float swell=sin(uv.x*1.94+t*.97)*sin(uv.y*3.71+t*2.4)+cos(uv.x*2.38-t*1.11)*sin(uv.y*.9-t*1.4);
        vec2 p=uv*vec2(.128,.186)+vec2(t*.012,-t*.045)+swell*.012;
        float h=texture2D(ripple,p).r;
        float g=texture2D(ripple,p*vec2(.77,.71)-vec2(.16,t*.016)).r;
        vec2 slopes=vec2(h-.34,g-.34)+.21*swell;
        float falloff=1.-smoothstep(15.,88.,dist);
        vec2 offset=vec2(.021,.063)*slopes*(.27+.73*falloff);
        vec2 tex=vUv.xy/vUv.w+offset;
        vec2 spread=vec2(.0016,.0045+.007*falloff);
        vec3 reflected=texture2D(tDiffuse,tex).rgb*.56;
        reflected+=.22*(texture2D(tDiffuse,tex-spread).rgb+texture2D(tDiffuse,tex+spread).rgb);
        vec3 N=normalize(vec3(slopes.x*.39,1.,slopes.y*.57));
        float gloss=pow(max(0.,dot(reflect(-view,N),normalize(vec3(-.127,.228,-1.)))),95.);
        vec3 col=reflected*vec3(.81,.94,1.)+vec3(1.68,1.04,.47)*gloss;
        float alpha=.136+.49*grazing+.16*gloss;
        gl_FragColor=vec4(col,alpha*smoothstep(.62,1.82,dist));
        #include <colorspace_fragment>
      }`,
    },
  })
  pane.position.set(0, 0.073, -13.57)
  pane.rotation.x = -PI * 0.5
  pane.material.transparent = true
  pane.material.depthWrite = false
  pane.material.uniforms.ripple.value = water.material.map
  pane.renderOrder = -5
  scene.add(pane)
  const reflect = pane.onBeforeRender
  pane.onBeforeRender = function (...args) {
    water.visible = false
    try {
      reflect.apply(this, args)
    } finally {
      water.visible = true
    }
  }
  return (t) => {
    pane.visible = !globalThis.LOW
    pane.material.uniforms.tide.value = t
  }
}
function sheet(scene, low) {
  // Subdivide the original cross-sections. Spend most of the vertices in
  // the section of water the player can reach and taper toward the skyline.
  const w = low ? 84 : 148,
    d = low ? 126 : 204
  const geo = new T.PlaneGeometry(1, 1, w, d)
  const p = geo.attributes.position,
    uv = geo.attributes.uv
  for (let j = 0; j <= w; j++) {
    const u = (2 * j) / w - 1
    const x = 24 * u + (u < 0 ? -reach[0] - 24 : reach[1] - 24) * u ** 5
    const north = shore(x),
      south = shore(x, 1)
    for (let k = 0; k <= d; k++) p.setXYZ(k * (w + 1) + j, x, 0, mix(north, south, k / d))
  }
  const c = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  geo.setAttribute('color', c)
  for (let a of [p, c, uv]) a.setUsage(T.DynamicDrawUsage)
  const water = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map: ripples(), vertexColors: true, side: T.DoubleSide })
  )
  water.renderOrder = 1
  scene.add(water)
  const mirror = low ? null : reflection(scene, water)
  const dx = new Float32Array(w + 1),
    dy = new Float32Array(w + 1)
  return (cam, t) => {
    mirror?.(t)
    const h = max(0.55, cam.position.y),
      cx = cam.position.x,
      cz = cam.position.z
    const q = h / (h + 2.95)
    for (let j = 0; j <= w; j++) {
      let x = p.getX(j)
      dx[j] = sin(x * 1.94 + t * 0.97)
      dy[j] = cos(x * 2.38 - t * 1.11)
    }
    for (let i = 0, k = 0; i <= d; i++) {
      const z = p.getZ(k + (w >> 1)),
        dz = cz - z,
        far = smooth(abs(dz) / 29)
      const s1 = sin(z * 3.71 + t * 2.4),
        s2 = cos(z * 2.13 + t * 1.36),
        s3 = sin(z * 0.9 - t * 1.4)
      const sun = dz > 0 ? smooth((dz - 1) / 4) * (0.78 + 0.27 * s1 + 0.16 * s2) : 0
      const band = 1.02 + 0.125 * max(0, dz)
      const lampZ = cz + (35 - cz) * q,
        cycle = 8 * q,
        phase = (z - lampZ) / cycle
      const lamps = smooth(1 - abs(phase - Math.round(phase)) * 2)
      const bridge = smooth(1 - abs(z + 18) * 0.24)
      for (let j = 0; j <= w; j++, k++) {
        const x = p.getX(k),
          a = s1 * dx[j] + s3 * dy[j],
          b = s2 * dy[j] + s1 * 0.34
        p.setY(k, 0.021 * a + 0.017 * b)
        uv.setXY(k, x * 0.128 + t * 0.012 + a * 0.012, z * 0.186 - t * 0.045 + b * 0.013)
        const diff = (x - cx - dz * azimuth + 0.55 * a + 0.4 * b) / band
        const gold = sun / (1 + diff * diff)
        const edge =
          smooth((abs(x) + b * 0.45 - 7) * 0.14) * 0.42 + smooth((abs(i / d - 0.5) - 0.39) * 9) * 0.55
        const rim = abs(x - cx * (1 - q) + a * 0.74) - 11.75 * q
        const lamp = ((0.56 * lamps) / (1 + rim * rim * 2.2)) * smooth(abs(x - cx) * 0.7)
        const shade = (1 - 0.54 * edge) * (1 - 0.59 * bridge)
        const l = (0.78 + far * 0.32 + 0.08 * b + 0.045 * a) * shade
        c.setXYZ(
          k,
          (0.045 + 0.92 * gold + 0.49 * lamp) * l,
          (0.222 + 0.2 * gold + 0.16 * lamp) * l,
          (0.256 - 0.078 * gold - 0.038 * lamp) * l
        )
      }
    }
    p.needsUpdate = uv.needsUpdate = c.needsUpdate = true
  }
}
// A batch of tapered ribbons. All the small details below share these
// buffers and materials instead of creating an object per ripple or drop.
function ribbons(scene, n, opacity, additive) {
  const p = new T.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T.DynamicDrawUsage)
  const c = new T.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T.DynamicDrawUsage)
  const idx = new Uint16Array(n * 6)
  for (let i = 0; i < n; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 3, i * 4], i * 6)
  const g = new T.BufferGeometry()
  g.setAttribute('position', p)
  g.setAttribute('color', c)
  g.setIndex(new T.BufferAttribute(idx, 1))
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    opacity,
    side: T.DoubleSide,
    fog: !additive,
  })
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  scene.add(o)
  let k = 0
  return {
    stroke(x, y, z, dx, dy, dz, wx, wy, wz, r, g, b) {
      if (k >= p.count) return
      p.setXYZ(k, x - dx, y - dy, z - dz)
      p.setXYZ(k + 1, x - wx, y - wy, z - wz)
      p.setXYZ(k + 2, x + dx, y + dy, z + dz)
      p.setXYZ(k + 3, x + wx, y + wy, z + wz)
      const a = additive ? 0.13 : 0.96
      c.setXYZ(k, r * a, g * a, b * a)
      c.setXYZ(k + 1, r, g, b)
      c.setXYZ(k + 2, r * a, g * a, b * a)
      c.setXYZ(k + 3, r, g, b)
      k += 4
    },
    flush() {
      p.needsUpdate = c.needsUpdate = true
      g.setDrawRange(0, k * 1.5)
      k = 0
    },
  }
}
function shimmer(scene, low, rnd) {
  const glints = ribbons(scene, low ? 800 : 1390, 0.93, true)
  const seeds = (n) => Array.from({ length: n }, () => [rnd() + rnd() - 1, rnd(), rnd(), rnd() * TAU, rnd()])
  const sun = seeds(low ? 348 : 558),
    house = seeds(low ? 44 : 87)
  return (cam, t) => {
    const { x: cx, y: cy, z: cz } = cam.position,
      h = max(0.7, cy)
    // The solar path stays beneath the sun when the swimmer turns around.
    for (let [x, z, w, p, f] of sun) {
      const dist = 2.9 + z * z * 28,
        roll = sin(t * (1.26 + f * 2.6) + p)
      const px = cx + azimuth * dist + (x + roll * 0.17) * (0.38 + 0.157 * dist),
        pz = cz - dist + 0.17 * cos(p + t)
      if (abs(px) > 11.7 || pz < -95) continue
      let incidence = abs(h / dist - 0.226),
        q = 1 / (1 + incidence * incidence * 28)
      let power = q * (0.58 + 0.39 * roll) * (1 - x * x * 0.85)
      if (power < 0.048) continue
      let l = (0.045 + 0.026 * dist) * (0.18 + w) * (0.68 + roll * 0.32),
        b = 0.019 + dist * 0.0038
      glints.stroke(
        px,
        0.054 + 0.015 * roll,
        pz,
        l,
        0,
        l * 0.031 * sin(p + t),
        0,
        b * 0.25,
        b,
        power * 2.35,
        power * (0.75 + f * 0.4),
        power * 0.26
      )
    }
    // Broken lantern reflections are anchored to each lamp's mirror point.
    for (let side of [-1, 1])
      for (let z = 35; z >= -77; z -= 8) {
        if (abs(z - cz) > 30) continue
        const dx = 11.75 * side - cx,
          dz = z - cz,
          length = sqrt(dx * dx + dz * dz)
        const unitX = dx / length,
          unitZ = dz / length
        for (let [a, b, w, p, f] of house) {
          const roll = sin(t * (1.5 + w * 1.73) + p + z)
          const power = ((0.5 + 0.49 * roll) * (1 - a * a) * (0.46 + 0.54 * f)) / (1 + length * length * 0.0028)
          if (power < 0.08) continue
          const ratio = clip(h / (h + 2.95) + (b - 0.5) * 0.57 + 0.027 * roll)
          let u = cx + dx * ratio + (a * 0.64 + roll * 0.19) * unitZ,
            v = cz + dz * ratio - (a * 0.64 + roll * 0.19) * unitX
          if (abs(u) > 11.7) continue
          const l = (0.078 + 0.23 * w) * (0.66 + 0.33 * roll) * min(1, length * ratio * 0.19)
          glints.stroke(
            u,
            0.054 + 0.02 * roll,
            v,
            l * unitZ,
            0,
            -l * unitX,
            0.048 * unitX,
            0.008,
            0.048 * unitZ,
            power * 1.78,
            power * 0.48,
            power * 0.076
          )
        }
      }
    glints.flush()
  }
}
function storm(scene, low, rnd) {
  const rain = ribbons(scene, low ? 160 : 330, 0.32, false)
  const skyDrops = Array.from({ length: low ? 140 : 300 }, () => [rnd(), rnd(), rnd(), rnd()])
  const rings = ribbons(scene, low ? 300 : 510, 0.34, false)
  const impacts = Array.from({ length: low ? 25 : 42 }, () => [rnd(), rnd(), rnd(), rnd()])
  const right = new T.Vector3()
  const wrap = (x) => x - floor(x)
  return (cam, t) => {
    right.set(1, 0, 0).applyQuaternion(cam.quaternion)
    const v = cam.position
    for (const [x, y, z, w] of skyDrops) {
      const px = v.x + (wrap(x - v.x / 18 + t * 0.086) - 0.5) * 18
      const pz = v.z + (wrap(z - v.z / 18 + t * 0.014) - 0.5) * 18
      const py = wrap(y - t * (1.12 + w * 0.54)) * 8
      const size = 0.085 + w * 0.13,
        thick = 0.0038 + w * 0.003
      rain.stroke(
        px,
        py,
        pz,
        -size * 0.13,
        size,
        -size * 0.03,
        right.x * thick,
        0,
        right.z * thick,
        0.67,
        0.83,
        0.87
      )
    }
    for (const [x, z, a, w] of impacts) {
      const k = wrap(t * (1.7 + w) + a),
        r = (0.024 + 0.16 * k) * (0.6 + 0.5 * w)
      const px = v.x + (wrap(x - v.x / 17) - 0.5) * 17,
        pz = v.z + (wrap(z - v.z / 17) - 0.5) * 17
      if (abs(px) > 11.5) continue
      const width = 0.009 * (1 - k)
      for (let i = 0; i < 10; i++) {
        const c = cos((i * TAU) / 10),
          s = sin((i * TAU) / 10)
        rings.stroke(
          px + r * c,
          0.051,
          pz + r * s,
          -s * r * 0.34,
          0,
          c * r * 0.34,
          width * c,
          0.003,
          width * s,
          0.54,
          0.81,
          0.85
        )
      }
    }
    rain.flush()
    rings.flush()
  }
}
// Record actual movement so the wake follows a curved course and carries on
// spreading after Mochi stops. A second, wider trail belongs to the longtail.
function wake(scene, low, rnd) {
  const foam = ribbons(scene, low ? 380 : 600, 0.58, false)
  const paths = [[], []],
    count = low ? 24 : 38
  const spouts = Array.from({ length: low ? 40 : 72 }, () => [rnd(), rnd(), rnd()])
  function fan(o, id, t, big) {
    let path = paths[id],
      width = big ? 0.89 : 0.24
    const a = big ? PI : o.a,
      dx = sin(a),
      dz = cos(a),
      gap = big ? 2.64 : 0.18
    const x = o.x - dx * gap,
      z = o.z - dz * gap
    const speed = min(1, o.speed / (big ? 4 : 5))
    if (!path.length || path[0].t > t || abs(path[0].z - z) + abs(path[0].x - x) > 4) path.length = 0
    if (!path.length || t - path[0].t > 0.045) path.unshift({ x, z, dx, dz, t, speed })
    if (path.length > count) path.pop()
    for (const side of [-1, 1]) {
      for (let i = 0; i < path.length; i++) {
        const p = path[i],
          u = t - p.t
        if (u > 1.46 || p.speed < 0.07) continue
        let k = 1 - u / 1.46,
          f = side * (width + u * (big ? 1.43 : 0.84))
        let px = p.x + p.dz * f,
          pz = p.z - p.dx * f
        const len = (big ? 0.39 : 0.22) * k * (0.72 + p.speed * 0.77)
        const br = (big ? 0.11 : 0.065) * k * p.speed
        for (let j = 0; j < 3; j++) {
          let n = u * 5 + j * 17 + p.t * 43,
            off = sin(n) * (1 - k + 0.24) * (big ? 0.73 : 0.35)
          let l = len * (0.69 + 0.31 * cos(n))
          const drift = side * (big ? 0.2 : 0.26) * (1 + 0.45 * sin(n))
          let c = (0.27 + 0.72 * k) * (0.73 + 0.26 * sin(n))
          foam.stroke(
            px + p.dz * off,
            0.066 + 0.021 * sin(n),
            pz - p.dx * off,
            (p.dx - drift * p.dz) * l,
            0.012,
            (p.dz + drift * p.dx) * l,
            p.dz * br,
            0.015 * sin(n),
            -p.dx * br,
            c * 0.79,
            c,
            c
          )
        }
      }
    }
    if (big) return
    // Small surface ripples at the swimmer's chest.
    for (let i = 0; i < 30; i++) {
      const b = (i * TAU) / 30,
        cs = cos(b),
        sn = sin(b)
      let r = 0.28 + 0.017 * cos(b * 7 + 5 * t) + 0.017 * sin(9 * t)
      let x = o.x + cs * r,
        z = o.z + sn * r
      foam.stroke(
        x,
        0.057 + 0.03 * speed,
        z,
        -sn * 0.036,
        0,
        cs * 0.036,
        cs * 0.024,
        0.007,
        sn * 0.024,
        0.52,
        0.8,
        0.86
      )
    }
    for (const [angle, start, height] of spouts) {
      if (speed < 0.06) break
      const p = (t * 3 + start) % 1,
        side = angle > 0.5 ? 1 : -1
      const f = side * (0.18 + (0.36 + height * 0.49) * p * speed)
      const back = 0.1 - p * (0.38 + height * 0.48)
      const h = 0.041 + 4 * p * (1 - p) * (0.08 + height * 0.25) * speed
      const width = (0.01 + height * 0.017) * (0.65 + 0.35 * speed)
      foam.stroke(
        o.x + dz * f + dx * back,
        h,
        o.z - dx * f + dz * back,
        -dx * width,
        width * 1.76,
        -dz * width,
        width * dz,
        0,
        -width * dx,
        0.73,
        0.93,
        1
      )
    }
  }
  let last
  return (s, t) => {
    if (last !== s) {
      last = s
      paths.forEach((a) => (a.length = 0))
    }
    fan(s.player, 0, t, false)
    if (s.boat) fan(s.boat, 1, t, true)
    foam.flush()
  }
}

export function canal(scene, skyCanvas) {
  const low = !!globalThis.LOW,
    rnd = seedRandom(734762)
  // The panorama is drawn directly in 3D to follow horizontal camera turns.
  const dome = skyDome(scene, low),
    water = sheet(scene, low)
  const glints = shimmer(scene, low, rnd),
    rain = storm(scene, low, rnd),
    foam = wake(scene, low, rnd)
  return {
    update(s, cam, t) {
      dome.position.copy(cam.position)
      dome.rotation.y = 0.009 * sin(t * 0.036)
      water(cam, t)
      glints(cam, t)
      rain(cam, t)
      foam(s, t)
    },
  }
}
