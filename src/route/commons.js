import {
  T,
  V,
  node,
  box,
  post,
  ball,
  beam,
  add,
  PI,
  TAU,
  sin,
  flat,
  glow,
  sign,
  actor,
  paint,
  pavement,
  random,
  bake,
} from '../stage.js'
import { surface } from '../surface.js'
import { microSurface } from '../patina.js'
import { pool } from './air.js'
import { plant } from './props.js'

const yellow = 0xfcb313,
  black = 0x1f292a,
  alloy = 0xadb9b9,
  ash = 0x605649,
  oak = 0xb37848,
  steel = 0x374447
const tube = flat(0xffdc93),
  white = flat(0xfff3ce)
// One local cubemap of the actual garden. Parallax-correct the reflected
// ray against the facing walls so the track and bridge move with the eye.
function facade(view) {
  const { scene } = view
  const panes = node(scene)
  const target = new T.WebGLCubeRenderTarget(globalThis.LOW ? 96 : 256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const lens = new T.CubeCamera(0.15, 155, target)
  lens.position.set(2.2, 7.3, -9)
  panes.userData.renderSurface = true
  panes.dispose = () => target.dispose()
  const glass = new T.ShaderMaterial({
    uniforms: {
      sky: { value: target.texture },
      centre: { value: lens.position },
      textureField: { value: microSurface() },
    },
    vertexShader: `
      varying vec3 wp,n;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        n=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
    varying vec3 wp,n;
    uniform vec3 centre;
    uniform samplerCube sky;
    uniform sampler2D textureField;
    void main(){
      vec3 eye=normalize(cameraPosition-wp);
      vec2 coord=vec2(dot(wp,vec3(n.z,0.,-n.x)),wp.y);
      vec2 cell=coord/vec2(1.73,3.63);
      vec3 tex=texture2D(textureField,cell*vec2(.29,.022)).rgb;
      vec2 wave=texture2D(textureField,floor(cell)*.026).rg-.5;
      vec3 ray=reflect(-eye,normalize(n+vec3(wave.x,wave.y,wave.x)*.009));
      vec3 safe=sign(ray)*max(abs(ray),vec3(.0001));
      vec3 limit=max((vec3(22.,48.,37.)-wp)/safe,(vec3(-21.,1.,-56.)-wp)/safe);
      vec3 hit=wp+ray*max(.1,min(limit.x,min(limit.y,limit.z)));
      vec3 reflectColor=textureCube(sky,normalize(hit-centre)).rgb;
      float height=smoothstep(0.,23.,wp.y);
      float facing=pow(1.-abs(dot(eye,n)),3.);
      float rib=smoothstep(.93,.97,fract(cell.y));
      float random=fract(sin(dot(floor(cell),vec2(5.431,35.728)))*3457.1);
      vec3 room=mix(vec3(.035,.065,.075),vec3(.145,.215,.279),random*.56+height*.44);
      vec3 col=mix(room,reflectColor*vec3(.64,.79,.87),.53+.37*facing);
      col+=vec3(.13,.22,.27)*smoothstep(.05,.51,ray.y);
      col*=1.-.33*rib-.082*tex.r;
      col+=vec3(.23,.175,.11)*step(.93,random)*(.26+.74*rib);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  })
  return {
    panel(x, y, z, w, h, angle = 0) {
      const m = add(panes, new T.Mesh(new T.PlaneGeometry(w, h), glass), x, y, z)
      m.rotation.y = angle
    },
    update() {
      if (!panes.visible || panes.userData.done) return
      const renderer = surface()
      const masked = [panes, view.mochi.root, view.krit.root]
      const visible = masked.map((o) => o.visible)
      const shadows = renderer.shadowMap.autoUpdate
      try {
        renderer.shadowMap.autoUpdate = false
        masked.forEach((o) => (o.visible = false))
        lens.update(renderer, scene)
        panes.userData.done = true
      } finally {
        renderer.shadowMap.autoUpdate = shadows
        masked.forEach((o, i) => (o.visible = visible[i]))
      }
    },
  }
}
function courts(g, glass) {
  const rng = random(2449)
  // Preserve the Blender inner face on the west. Continue the curtain
  // wall on the opposing volume and wrap the connecting sky bridges.
  for (const side of [-1, 1]) {
    const x = side * (side === 1 ? 21.44 : 20.28)
    const dir = side === 1 ? -PI / 2 : PI / 2
    const root = node(g, x, 1.23, -10)
    root.rotation.y = dir
    if (side === 1) box(root, steel, 0, 18.1, -7.79, 90, 36.41, 15.24)
    glass.panel(x, 19.38, -10, 90, 36.3, dir)
    for (let i = 0; i <= 52; i++)
      box(root, i % 4 === 0 ? alloy : 0x58727a, -45 + (i * 90) / 52, 18.15, 0.08, 0.049, 36.3, 0.139)
    for (let j = 0; j <= 10; j++) {
      const y = j * 3.63
      box(root, 0x354347, 0, y, 0.13, 90, 0.3, 0.21)
      box(root, 0xd4d8d3, 0, y + 0.05, 0.28, 90, j % 3 === 1 ? 0.38 : 0.09, 0.24)
      if (j === 1 || j === 4 || j === 7) {
        box(root, alloy, 0, y, 0.81, 90, 0.23, 1.5)
        box(root, 0xcbd2cc, 0, y + 0.28, 1.59, 90, 0.49, 0.137)
        box(root, tube, 0, y - 0.124, 1.32, 90, 0.041, 0.075)
        for (let k = 0; k < 92; k++) {
          const section = k % 15
          if (section > 10) continue
          const q = add(
            root,
            new T.Mesh(leaf, paint(rng.pick(greens))),
            rng(-0.4, 0.4) - 43 + 0.93 * k,
            y + 0.64,
            1.24
          )
          q.scale.set(0.94, rng(0.34, 0.73), 0.675)
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const f = -39.4 + i * 10.89
      box(root, steel, f, 1.88, 0.306, 0.23, 3.88, 0.34)
      box(root, ash, f, 1.79, 0.516, 0.1, 3.58, 0.16)
      if (i % 2 === side * 0.5 + 0.5)
        sign(
          root,
          (side > 0
            ? ['STUDIO  4', 'WORKSPACE', 'THE  GALLERY', 'SOUND  LAB']
            : ['FITNESS', 'CLOUD 11', 'RETAIL', 'THE COMMONS'])[i >> 1],
          '#203232',
          '#ffe8b4',
          f + 4.31,
          2.87,
          0.58,
          4.93,
          0.68
        )
    }
  }
  for (const [z, y, width, height] of [
    [-32.4, 16.7, 45.1, 7.26],
    [-54.91, 8.9, 43, 6.66],
    [20, 24.8, 43, 7.26],
  ]) {
    const span = node(g, 0, y, z)
    box(span, steel, 0, 0, 0, width, height, 5.84)
    for (const side of [-1, 1]) {
      glass.panel(0, y, z + 3.01 * side, width, height, side === 1 ? 0 : PI)
      for (let i = 0; i <= 26; i++) box(span, alloy, (i / 26 - 0.5) * width, 0, 3.08 * side, 0.07, height, 0.13)
      for (let j = -1; j <= 1; j++)
        box(span, alloy, 0, height * j * 0.5, 3.08 * side, width, j === 0 ? 0.125 : 0.32, 0.34)
    }
    for (let i = -15; i <= 15; i++)
      box(span, i % 6 === 0 ? tube : oak, 0, -height * 0.5 - 0.021, i * 0.19, width, 0.062, 0.151)
  }
  const grand = node(g, -2, 1.25, -54.86)
  for (let i = 0; i < 24; i++) {
    box(grand, 0xe49c19, 0, i * 0.187 + 0.074, -i * 0.296, 17, 0.2, 0.32)
    box(grand, 0xffc331, 0, i * 0.187 + 0.17, -i * 0.296, 17, 0.025, 0.31)
  }
  for (const x of [-8.22, -4, 4, 8.22]) {
    for (let i = 0; i < 23; i += 3) post(grand, alloy, x, 0.62 + i * 0.187, -i * 0.296, 0.028, 1.01)
    beam(grand, alloy, new V(x, 1.14, 0), new V(x, 5.49, -6.87), 0.041)
  }
  for (const x of [-14.85, 10.87]) {
    for (let i = 0; i < 7; i++) {
      box(grand, oak, x, i * 0.582 + 0.34, -i, 8.94, 0.68, 1.06)
      box(grand, tube, x, i * 0.582 + 0.48, -i + 0.54, 8.94, 0.042, 0.043)
    }
  }
  sign(g, 'CLOUD 11', '#1b3038', '#fff8dc', -3.3, 9.65, -51.67, 13.78, 2.42)
  sign(g, 'CREATIVE   PARK      /      05', '#ffc136', '#1c2221', -3.3, 7.54, -51.63, 8.21, 1.17)
}
const leaf = new T.IcosahedronGeometry(1, 0)
const greens = [0x43682d, 0x658439, 0x598038, 0x324d33, 0x263e2c]

function ribbon(root, points, width, colour = yellow, y = 1.268) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new V(x, y, z)))
  const n = Math.ceil(curve.getLength() / 0.34)
  const v = [],
    uv = [],
    index = []
  const pt = (t, offset = 0) => {
    const a = curve.getPointAt(t),
      dir = curve.getTangentAt(t)
    a.x -= dir.z * offset
    a.z += dir.x * offset
    return a
  }
  for (let i = 0; i <= n; i++) {
    for (const side of [-1, 1]) {
      const pos = pt(i / n, width * 0.5 * side)
      v.push(...pos.toArray())
      uv.push((side + 1) / 2, i / 6)
    }
    const j = i * 2
    if (i) index.push(j - 2, j - 1, j, j - 1, j + 1, j)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ color: colour, roughness: 0.76, side: T.DoubleSide })
  material.userData.pavement = true
  const strip = add(root, new T.Mesh(geo, material))
  strip.receiveShadow = true
  const marks = node(root)
  for (let i = 0; i < n - 2; i += 3) {
    const a = pt(i / n, width * 0.29)
    const b = pt((i + 1.54) / n, width * 0.29)
    const mark = box(
      marks,
      0xfff3cf,
      (a.x + b.x) * 0.5,
      y + 0.004,
      (a.z + b.z) * 0.5,
      0.052,
      0.005,
      a.distanceTo(b)
    )
    mark.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
  }
  bake(marks)
}
function park(scene, g, plan) {
  const floor = pavement(scene, 41, 24.6, 20.03, '#c7c1b1', 1.23, '#888878')
  floor.position.y = 1.254
  // Keep the yellow line in the actual openings of the supplied pergola.
  ribbon(
    scene,
    [
      [4.85, 32],
      [3.46, 26.8],
      [3.93, 22],
      [2.58, 18],
      [1.82, 15.2],
      [-1.38, 12.85],
      [-5.33, 11.71],
    ],
    2.25
  )
  ribbon(
    scene,
    [
      [1.88, 15.12],
      [2.4, 12.5],
      [-0.87, 7.01],
      [-1.37, 2.15],
      [-0.54, -2.43],
      [3.86, -6.12],
      [3.24, -11.72],
      [-0.22, -15.57],
      [-1.83, -22.79],
      [2.04, -28.13],
      [3.52, -33.63],
      [1.71, -38.93],
      [7.52, -44.18],
      [17.21, -46.57],
    ],
    2.29,
    yellow,
    1.276
  )
  ribbon(
    scene,
    [
      [11.95, 7.05],
      [13.5, -1.74],
      [11.4, -7.14],
      [13.17, -13.76],
      [12.41, -21.78],
      [14.67, -34.4],
      [13.29, -42.11],
      [13.86, -46.9],
    ],
    2.02,
    0xeab02b
  )
  const rng = random(7143)
  // Small leaves are single two-sided clusters grouped with the existing beds.
  for (const { kind, x, z, w, d, h } of plan.blocks)
    if (kind === 'garden') {
      for (let j = 0; j < Math.floor((w + d) * 9); j++) {
        const i = j % 4
        const u = x + (i < 2 ? (i === 0 ? 0.5 : -0.5) : rng(-0.51, 0.51)) * w
        const t = z + (i < 2 ? rng(-0.51, 0.51) : i === 2 ? 0.5 : -0.5) * d
        const v = add(g, new T.Mesh(leaf, paint(rng.pick(greens))), u, 1.25 + h + rng(-0.12, 0.16), t)
        v.scale.set(0.09, rng(0.14, 0.37), 0.119)
        v.rotation.set(rng(-1, 1), rng(0, TAU), rng(-1.3, 1.3))
      }
    }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 17 - i * 10.47
      if (side > 0 && z < -40) continue
      plant(g, side * 20.84, 1.21, z, rng(0.79, 1.62), rng.int(300), i % 3 === 0)
    }
    // Perimeter handrail at the opening to the city.
    box(g, alloy, side * 13.28, 2.46, 32.26, 20, 0.063, 0.073)
    for (let j = 0; j < 13; j++) post(g, steel, side * (3.31 + j * 1.66), 1.83, 32.26, 0.025, 1.22)
  }
  for (const { kind, x, z } of plan.blocks)
    if (kind === 'trunk') {
      plant(g, x, 1.24, z, 1.29, rng.int(500))
    }
}
function stools(p, count, x, z, spacing) {
  for (let i = 0; i < count; i++) {
    const seat = node(p, x, 0, z + i * spacing)
    post(seat, oak, 0, 0.69, 0, 0.247, 0.069)
    post(seat, black, 0, 0.36, 0, 0.05, 0.67)
    post(seat, black, 0, 0.035, 0, 0.235, 0.062)
    post(seat, alloy, 0, 0.213, 0, 0.15, 0.023)
  }
}
function coffee(p, x, y, z, c = 0xf4e4bc) {
  post(p, c, x, y + 0.073, z, 0.069, 0.146)
  post(p, black, x, y + 0.155, z, 0.076, 0.024)
  post(p, oak, x, y + 0.074, z, 0.071, 0.05)
}
function food(p, x, y, z, rng) {
  post(p, 0xebe9d7, x, y + 0.018, z, 0.194, 0.023)
  post(p, 0xe9cfa9, x, y + 0.044, z, 0.153, 0.06)
  for (let j = 0; j < 12; j++) {
    const o = add(
      p,
      new T.Mesh(leaf, paint(rng.pick([0xe4d79e, 0xbc5e35, 0x6b8439, 0xdb882e]))),
      x + rng(-0.082, 0.082),
      y + 0.079,
      z + rng(-0.082, 0.082)
    )
    o.scale.set(0.043, rng(0.025, 0.06), 0.041)
  }
  for (const a of [-1, 1]) box(p, oak, x + 0.225 + a * 0.016, y + 0.016, z, 0.012, 0.009, 0.28)
}
function counters(g) {
  const rng = random(197)
  const foodSide = node(g, -12, 1.25, 11.12)
  foodSide.rotation.y = PI / 2
  const stand = foodSide
  box(stand, 0x365047, 0, 0.59, 0, 4.72, 1.17, 3.62)
  for (let i = 0; i < 33; i++)
    box(stand, i % 2 ? 0x835136 : oak, -2.28 + i * 0.142, 0.59, 1.82, 0.109, 1.09, 0.067)
  box(stand, 0xe0d0a9, 0, 1.18, 0, 4.85, 0.127, 3.78)
  for (let i = -2; i <= 2; i++) {
    if (i % 2 === 0) food(stand, i * 0.81, 1.25, 1.34, rng)
    else coffee(stand, i * 0.81, 1.25, 1.39)
    box(stand, black, i * 0.81, 1.29, 0.29, 0.67, 0.15, 0.72)
    post(stand, alloy, i * 0.81, 1.52, 0.31, 0.26, 0.42)
    post(stand, black, i * 0.81, 1.77, 0.31, 0.285, 0.092)
    post(stand, steel, i * 0.81, 1.86, 0.31, 0.05, 0.12)
  }
  for (const i of [-1, 1]) {
    post(stand, steel, i * 2.26, 2.36, 0.01, 0.042, 2.28)
    box(stand, white, i * 1.1, 2.67, -0.1, 1.83, 0.67, 0.09)
    sign(
      stand,
      i < 0 ? 'PAD KRA PAO    85|ข้าวกะเพรา' : 'KHAO SOI    95|ข้าวซอย',
      '#19352e',
      '#fff0c7',
      i * 1.13,
      2.68,
      -0.045,
      1.78,
      0.63
    )
  }
  box(stand, steel, 0, 3.35, 0.42, 5.12, 0.29, 2.62)
  box(stand, tube, 0, 3.172, 1.43, 4.9, 0.047, 0.097)
  sign(stand, 'ครัวสวน   •   THAI KITCHEN', '#a23e26', '#ffefbd', 0, 2.82, 1.79, 4.7, 0.78)
  sign(stand, 'RICE   +   NOODLES', '#ab4427', '#fff5cd', -2.455, 1.61, 0.04, 3.52, 0.69, -PI / 2)
  stools(stand, 3, -1.53, 2.29, 0.67)
  const ledge = node(g, -6.4, 1.25, 9.38)
  for (let j = 1; j <= 3; j++) {
    const y = 0.52 + j * 0.316,
      z = -0.72 * j
    box(ledge, ash, -0.4, y * 0.5, z, 6.4, y, 0.717)
    for (let t = 0; t < 6; t++)
      box(ledge, t % 3 === 0 ? 0xb77749 : 0xc78b59, -0.4, y, z + 0.292 - 0.115 * t, 6.42, 0.055, 0.109)
    box(ledge, tube, -0.4, y - 0.101, z + 0.37, 6.35, 0.019, 0.03)
    for (let k = 0; k < 3; k++) box(ledge, oak, -0.4, y - 0.061 - 0.094 * k, z + 0.361, 6.43, 0.082, 0.013)
  }
  const rail = node(g, -5.21, 1.25, 7.22)
  for (const i of [-1, 1]) post(rail, steel, 2.17 * i, 2.03, 0, 0.028, 1.24)
  box(rail, alloy, 0, 2.63, 0, 4.41, 0.045, 0.048)
  sign(ledge, 'GRANDSTAND      /      05', '#202b2d', '#ffcb46', -0.49, 2.18, -1.84, 4.82, 0.671)
  coffee(ledge, 1.82, 0.873, -0.61)
  coffee(ledge, 1.45, 0.873, -0.73, 0x43806b)
  const table = node(g, -8.17, 1.26, 11.36)
  post(table, black, 0, 0.36, 0, 0.055, 0.76)
  post(table, black, 0, 0.033, 0, 0.281, 0.055)
  post(table, oak, 0, 0.751, 0, 0.564, 0.072)
  food(table, -0.23, 0.793, 0.07, rng)
  coffee(table, 0.23, 0.793, -0.14)
  for (const side of [-1, 1]) {
    const wall = node(g, side * 9.8, 1.25, 16.35)
    for (let j = 0; j <= 31; j++) {
      box(wall, oak, -5.06 + j * 0.326, 0.384, 0, 0.288, 0.77, 0.432)
    }
    box(wall, 0xdec5a1, 0, 0.815, 0, 10.48, 0.099, 0.57)
    box(wall, tube, 0, 0.75, 0.23, 10.41, 0.033, 0.011)
    for (let j = -4; j <= 4; j++) {
      if ((j + 2) % 3 === 0) coffee(wall, j, 0.87, 0, j < 0 ? 0x378274 : 0xebd9b5)
      if (j % 2 === 0) food(wall, j + 0.23, 0.87, 0.05, rng)
    }
    const canopy = node(g, side * 9.8, 1.25, 11.99)
    box(canopy, black, 0, 4.53, 0, 11.47, 0.36, 10.1)
    for (let k = 0; k < 37; k++) {
      box(canopy, k % 4 === 1 ? 0xa97347 : oak, 0, 4.324, -4.93 + 0.274 * k, 11.43, 0.073, 0.241)
    }
    for (const x of [-5.54, 5.54]) {
      post(canopy, steel, x, 2.21, 4.54, 0.077, 4.46)
      post(canopy, steel, x, 2.26, -4.72, 0.077, 4.55)
    }
    box(canopy, flat(0xffdc88), 0, 4.344, 5.08, 11.47, 0.037, 0.03)
    sign(
      canopy,
      side < 0 ? 'theCOMMONS    •    GRANDSTAND' : 'CLOUD 11   /   MARKET',
      '#1b2a29',
      '#fff7dc',
      0,
      3.785,
      5.095,
      10.93,
      0.99
    )
    sign(
      canopy,
      side < 0 ? 'GRANDSTAND   •   05' : 'FOOD   MARKET',
      '#192521',
      '#fff1c4',
      0,
      3.78,
      -5.13,
      10.97,
      0.87,
      PI
    )
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.01
      post(canopy, black, x, 3.73, 2.39, 0.014, 1.15)
      post(canopy, 0x393634, x, 3.15, 2.39, 0.201, 0.247)
      ball(canopy, tube, x, 3.02, 2.39, 0.151, 0.096, 0.151)
      glow(canopy, 0xffbd72, x, 2.97, 2.39, 0.95, 0.86, 0.48)
      pool(canopy, 0xffab4a, x, 0.035, 2.39, 2.92, 2.79, 0.26)
    }
  }
}

export function commons(view, plan) {
  const { scene } = view,
    g = node(scene)
  const glass = facade(view)
  courts(g, glass)
  park(scene, g, plan)
  counters(g)
  const fans = []
  for (const side of [-1, 1]) {
    const fan = node(scene, 9.8 * side, 5.03, 10.73)
    post(fan, black, 0, 0.31, 0, 0.04, 0.66)
    post(fan, steel, 0, -0.04, 0, 0.221, 0.18)
    for (let i = 0; i < 7; i++) {
      const arm = node(fan)
      arm.rotation.y = (i * TAU) / 7
      box(arm, alloy, 1.04, 0, 0, 1.83, 0.046, 0.184).rotation.x = 0.19
    }
    bake(fan)
    fans.push(fan)
  }
  for (const [x, y, z] of [
    [-6.41, 4.22, 11.36],
    [9.73, 3.88, 10.39],
    [0, 3.96, -47.6],
  ]) {
    const l = add(scene, new T.PointLight(0xffca82, 8.3, 7, 1.8), x, y, z)
    l.userData.dynamic = true
  }
  const board = node(g, 0, 1.25, 16.35)
  box(board, black, 0, 4.35, 0, 9, 0.15, 0.15)
  for (const side of [-1, 1]) {
    post(board, black, side * 2.7, 4, 0, 0.02, 0.72)
  }
  sign(board, '←   FOOD    /    5F      •      PARK   ↑', '#ffbe23', '#142124', 0, 3.54, 0.053, 6.63, 0.75)
  sign(board, '←   BTS      /      SUKHUMVIT', '#19282a', '#ffdb82', 0, 3.54, -0.053, 6.63, 0.75, PI)
  sign(g, 'CLOUD 11    /    SUKHUMVIT', '#213533', '#ffe389', -2.69, 2.012, 23.192, 8.29, 0.59)
  const arrival = node(g, 0, 1.25, 32.21)
  for (const side of [-1, 1]) box(arrival, black, side * 4.59, 2.23, 0, 0.164, 4.46, 0.17)
  sign(arrival, 'BTS    PUNNAWITHI   /   EXIT 6', '#243e43', '#fff7df', 0, 3.85, -0.1, 9.19, 1.07, PI)
  const floor = pavement(scene, 41, 9.6, -50, '#c3bfad', 1.18, '#7e8984')
  floor.position.y = 1.254
  bake(g)
  const tableHost = actor(scene, 'medic'),
    guest = actor(scene, 'survivor'),
    runner = actor(scene, 'guard')
  const monitor = actor(scene, 'survivor')
  const cup = node(scene)
  coffee(cup, 0, 0, 0)
  return (t, s) => {
    for (const fan of fans) fan.rotation.y = t * 1.52
    if (s.player.z < -58) {
      tableHost.hide()
      guest.hide()
      runner.hide()
      monitor.place(t, -8.79, -78.81, -2.81, 'duck', 0, 23)
      cup.visible = false
    } else {
      monitor.hide()
      tableHost.place(t, -8.93, 9.03, 1.25 + 0.17 * sin(t * 1.84), 'seated', 0, 1.61)
      guest.place(t, -13.65, 14.42, 1.68, 'duck', 0, 1.25)
      runner.place(t, 12.22, 13.25, -1.4 + 0.41 * sin(t * 0.67), sin(t * 1.1) > 0.21 ? 'wave' : 'idle', 0, 1.25)
      tableHost.hand.getWorldPosition(cup.position)
      cup.position.y -= 0.073
      cup.visible = true
    }
    glass.update()
  }
}
