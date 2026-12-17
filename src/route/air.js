import { microSurface, puddle } from '../patina.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  T,
  V,
  add,
  box,
  bake,
  node,
  canvasMap,
  PI,
  TAU,
  sin,
  cos,
  random,
  flat,
  glow,
  post,
  beam,
  ball,
} from '../stage.js'

// Time passes westward across the city. The darkest scene has the warmest rim.
export const light = {
  dawn: {
    fog: 0xffdeb0,
    density: 0.017,
    sky: 0xfff7e6,
    ground: 0xbb8375,
    ambient: 1.43,
    key: 0xffd398,
    strength: 3.94,
    sunPos: [-13, 9, 16],
    dome: 0x4d8bb2,
    cloud: 0xffebe1,
  },
  motorway: {
    fog: 0xeeb485,
    density: 0.0122,
    sky: 0xf6f4ff,
    ground: 0xb69f85,
    ambient: 1.33,
    key: 0xffc07f,
    strength: 3.82,
    sunPos: [-9, 11, -16],
    dome: 0x216ca2,
    cloud: 0xffefe2,
  },
  cloud: {
    fog: 0xffdaa9,
    density: 0.0093,
    sky: 0xfff9ef,
    ground: 0xba9b89,
    ambient: 1.41,
    key: 0xffd099,
    strength: 3.62,
    sunPos: [14, 16, -8],
    dome: 0x3388b2,
    cloud: 0xfff1eb,
  },
  siam: {
    fog: 0x6a7183,
    density: 0.0132,
    sky: 0xb9d8ff,
    ground: 0x746985,
    ambient: 1.05,
    key: 0xff995c,
    strength: 3.19,
    sunPos: [14, 6, -17],
    dome: 0x122441,
    cloud: 0xcb9e95,
  },
  yaowarat: {
    fog: 0x523852,
    density: 0.021,
    sky: 0x9ab4f7,
    ground: 0xca7065,
    ambient: 1.32,
    key: 0xffd5b5,
    strength: 1.8,
    sunPos: [7, 16, 8],
    dome: 0x0c1638,
    cloud: 0x48425f,
  },
  field: {
    fog: 0x293753,
    density: 0.0142,
    sky: 0x97bef5,
    ground: 0x9281a0,
    ambient: 0.85,
    key: 0xa3ccff,
    strength: 2.93,
    sunPos: [-10, 14, -12],
    dome: 0x030a1e,
    cloud: 0x506485,
  },
  campus: {
    fog: 0xd5e2e7,
    density: 0.0048,
    sky: 0xf5faff,
    ground: 0xcab097,
    ambient: 1.41,
    key: 0xffe7b9,
    strength: 3.22,
    sunPos: [-18, 18, 9],
    dome: 0x3273b5,
    cloud: 0xfdfcfb,
  },
}
function noise(seed) {
  const rnd = random(seed)
  const map = canvasMap(256, 256, (ctx, w, h) => {
    const a = ctx.createImageData(w, h)
    for (let i = 0; i < a.data.length; i += 4) {
      a.data[i] = rnd(0, 256)
      a.data[i + 1] = rnd(0, 256)
      a.data[i + 2] = rnd(0, 256)
      a.data[i + 3] = 255
    }
    ctx.putImageData(a, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
export function atmosphere(view, id) {
  const l = light[id],
    { scene, cam, sun } = view,
    tex = noise(1913)
  const n = id === 'field' || id === 'yaowarat'
  const windowSun = new V(-18, 5.8, -5)
  const vector = new V(...l.sunPos)
  const sky = add(
    scene,
    new T.Mesh(
      new T.SphereGeometry(165, 40, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: {
          haze: { value: new T.Color(l.fog) },
          zenith: { value: new T.Color(l.dome) },
          cloud: { value: new T.Color(l.cloud) },
          day: { value: id === 'field' ? 0 : n ? 0.06 : 1 },
          sunset: { value: (id === 'dawn' ? new V(-8, 5.4, 25) : new V(vector.x, n ? 8 : 3, -21)).normalize() },
          noiseMap: { value: tex },
          tick: { value: 0 },
        },
        vertexShader: `
    varying vec3 pos;
    void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
        fragmentShader: `
    uniform vec3 haze,zenith,cloud,sunset;
    uniform float tick,day;
    uniform sampler2D noiseMap;
    varying vec3 pos;
    float clouds(vec2 x){
     vec2 g=x*.17;
     float f=.0;
     float m=.56;
     for(int i=0;i<5;i++){
      f+=texture2D(noiseMap,g/256.).r*m;
      g=mat2(1.61,1.21,-1.21,1.61)*g;
      m*=.49;
     }
     return smoothstep(.39,.76,f);
    }
    void main(){
     vec3 v=normalize(pos);
     float h=clamp(v.y,0.,1.);
     float c=clouds(vec2(v.x,v.z)*43./(.14+h)+vec2(tick*.04,.0));
     vec3 col=mix(haze,zenith,smoothstep(.0,.66,pow(h,.64)));
     col=mix(col,cloud,c*.71*smoothstep(.0,.21,h));
     float d=max(dot(v,sunset),0.);
     col+=vec3(1.1,.57,.26)*(pow(d,18.)*.55+pow(d,240.)*1.32)*day;
     col=mix(col,mix(vec3(.92,.94,1.),vec3(1.,.91,.76),day),smoothstep(.99948,.99962,d)*(.99-.42*c));
     if(day<.01){
       float rim=pow(d,18.);
       float c2=clouds(vec2(v.z,-v.x)*31./(.17+h)+vec2(tick*.083,.21));
       float edge=smoothstep(.12,.72,c2);
       col=mix(col*.57,cloud*.19,edge*.88);
       col+=vec3(.53,.67,1.)*(rim*.71+pow(d,280.)*1.44)*(1.-c2*.94);
       col+=vec3(.37,.1,.035)*exp(-h*8.1)*(1.-c2*.93);
       col+=vec3(.71,.86,1.)*smoothstep(.99832,.99847,d)*(1.-edge*.87);
     }
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`,
      })
    )
  )
  sky.renderOrder = -100
  sun.shadow.camera.left = -13
  sun.shadow.camera.right = 13
  sun.shadow.camera.top = 13
  sun.shadow.camera.bottom = -13
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536, 1536)
  return (t, p, y) => {
    sky.position.copy(cam.position)
    sky.material.uniforms.tick.value = t
    // Snap to shadow texels to reduce crawling along the ramp.
    sun.target.position.set(Math.round(p.x * 48) / 48, y, Math.round(p.z * 48) / 48)
    const atJam = id === 'cloud' && y > 18
    if (id === 'cloud') {
      view.hemi.intensity = atJam ? 0.91 : l.ambient
      view.hemi.color.setHex(atJam ? 0xbfdcff : l.sky)
      sun.intensity = atJam ? 6.8 : l.strength
    }
    sun.position.copy(sun.target.position).add(atJam ? windowSun : vector)
  }
}
// Projected, roughened wet reflections. A low-res buffer is sufficient for
// tarmac. The mobile fallback is a set of painted light pools.
export function wet(scene, w, d, z, amount = 0.36, varnishY = null) {
  const base = Reflector.ReflectorShader
  const rough = microSurface()
  const shader = {
    name: 'AfterRain',
    uniforms: { ...base.uniforms, gbWear: { value: null }, clock: { value: 0 }, strength: { value: amount } },
    vertexShader: base.vertexShader
      .replace('void main()', 'varying vec3 street; void main()')
      .replace('vUv = textureMatrix', 'street=(modelMatrix * vec4(position,1.)).xyz; vUv = textureMatrix'),
    fragmentShader: `
   uniform sampler2D tDiffuse,gbWear;
   uniform float strength,clock;
   varying vec4 vUv; varying vec3 street;
   ${puddle}
   vec2 rings(vec2 uv,float t) {
      vec2 id=floor(uv);
      vec4 rnd=texture2D(gbWear,fract(id*vec2(.1353,.0711)));
      float age=fract(t*(.8+.4*rnd.z)+rnd.x);
      vec2 centre=fract(uv)-.5-(rnd.yw-.5)*.46;
      float radius=length(centre);
      float crest=radius-age*.29;
      return centre*exp(-2400.*crest*crest)*(1.-age)*step(.49,rnd.a);
   }
   void main(){
    vec2 p=street.xz;
    vec2 tex=vUv.xy/vUv.w;
    vec3 V=cameraPosition-street;
    float distanceToEye=length(V);
    float grazing=pow(1.-clamp(V.y/distanceToEye,0.,1.),3.6);
    vec4 a=texture2D(gbWear,p*.0827);
    float wet=rainDepth(p,a);
    #ifdef VARNISH
      // Sanded floors have a directional finish, no rain ripples.
      wet=.53+.23*a.b;
    #endif
    float sharp=wet*(.57+.43*grazing);
    vec2 q=texture2D(gbWear,p*vec2(.32,.16)).ba-.5;
    vec2 detail=texture2D(gbWear,p*.087+.32).ba-.5;
    float near=1.-smoothstep(3.,16.,distanceToEye);
    #ifdef VARNISH
      vec2 ripple=vec2(0.);
      detail=texture2D(gbWear,p*vec2(.25,2.36)).ba-.5;
    #else
      vec2 ripple=rings(p*1.84,clock*1.55)*near*wet;
    #endif
    vec2 uv=tex+(q*.56+detail*.44)*vec2(.007,.039)*(1.19-.88*sharp)+ripple*vec2(.044,.12);
    vec2 offset=vec2(.00098,.0019+.015*(1.-sharp));
    vec3 col=texture2D(tDiffuse,uv).rgb*.38;
    col+=.22*(texture2D(tDiffuse,uv-offset).rgb+texture2D(tDiffuse,uv+offset).rgb);
    col+=.09*(texture2D(tDiffuse,uv-offset*2.).rgb+texture2D(tDiffuse,uv+offset*2.).rgb);
    float alpha=strength*mix(.095,.95,wet)*(.39+.98*grazing)+.07*grazing;
    gl_FragColor=vec4(col+length(ripple)*1.34,min(.87,alpha));
    #include <colorspace_fragment>
   }`,
  }
  const pane = new Reflector(new T.PlaneGeometry(w, d), {
    textureWidth: 864,
    textureHeight: 486,
    clipBias: 0.001,
    multisample: 0,
    shader,
  })
  if (varnishY !== null) pane.material.defines.VARNISH = 1
  pane.material.uniforms.gbWear.value = rough
  pane.material.transparent = true
  pane.material.depthWrite = false
  pane.rotation.x = -PI / 2
  pane.position.set(0, (varnishY ?? 0) + 0.008, z)
  pane.renderOrder = -2
  scene.add(pane)
  pane.visible = false
  return (t = 0, enabled = true) => {
    pane.material.uniforms.clock.value = t
    pane.visible = enabled && !globalThis.LOW
  }
}

export function pool(p, c, x, y, z, w, d, opacity = 0.31) {
  const sprite = glow(p, c, x, y, z, w, d, opacity)
  const m = new T.MeshBasicMaterial({
    map: sprite.material.map,
    transparent: true,
    color: c,
    depthWrite: false,
    opacity,
    blending: T.AdditiveBlending,
  })
  sprite.removeFromParent()
  sprite.material.dispose()
  const patch = add(p, new T.Mesh(new T.PlaneGeometry(w, d), m), x, y, z)
  patch.rotation.x = -PI / 2
  return patch
}

export function skyline(scene, id) {
  const rng = random(4431),
    night = id === 'field' || id === 'yaowarat' || id === 'siam'
  const group = node(scene)
  const map = canvasMap(512, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, night ? '#765575' : '#84b4ce')
    grad.addColorStop(0.55, night ? '#504562' : '#abc3ca')
    grad.addColorStop(1, night ? '#14253b' : '#628494')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 32; y++) {
        g.fillStyle =
          night && rng.chance(0.23)
            ? rng.pick(['#ffc574', '#efd5a7', '#e7abc3', '#73b5df'])
            : 'rgba(16,32,46,' + rng(0.05, 0.67) + ')'
        g.fillRect(x * 32 + 2, y * 32 + 2, 29, 26)
      }
    for (let j = 0; j < 32; j++) {
      g.fillStyle = '#1b303a77'
      g.fillRect(0, j * 32 + 28, w, 5)
    }
  })
  const facade = new T.MeshBasicMaterial({ map, color: id === 'field' ? 0x62788c : 0xffffff })
  const towers = []
  for (let i = 0; i < 75; i++) {
    const a = (i * TAU) / 75
    if (id === 'field' && cos(a) < -0.49) continue
    // Keep the full seventh-floor footprint clear of distant tower meshes.
    const r = id === 'cloud' && cos(a) < -0.82 ? rng(112, 150) : rng(66, 128)
    const x = r * sin(a),
      z = r * cos(a),
      w = rng(8, 17),
      height = rng(13, id === 'field' ? 31 : 63)
    const y = height / 2 - 2
    const color = night ? 0x364254 : 0x8195a0
    const o = box(group, facade, x, y, z, w, height, w * 0.89)
    towers.push(o)
    box(group, color, x, y + height / 2, z, w + 0.4, 0.68, w * 0.89 + 0.4)
    box(group, color, x, y + height / 2 + 0.9, z, w * 0.55, 2.71, w * 0.45)
    if (i % 4 === 0) {
      post(group, color, x, height + 1.43, z, 0.14, 6.6)
      ball(group, flat(0xff4011), x, height + 4.8, z, 0.21)
    }
  }
  const arr = new T.InstancedMesh(new T.BoxGeometry(), facade, towers.length)
  towers.forEach((o, i) => {
    o.updateMatrix()
    arr.setMatrixAt(i, o.matrix)
    o.removeFromParent()
  })
  bake(group)
  scene.add(arr)
}

// An overhead line, seen first from the motorway and then from the last train.
export function viaduct(scene, x, z, a, length = 95) {
  const root = node(scene, x, 0, z)
  root.rotation.y = a
  const concrete = 0x938f8a
  box(root, concrete, 0, 7.41, 0, 8.25, 1.17, length)
  for (const i of [-1, 1]) {
    box(root, 0xc7b8a3, 4.06 * i, 8.42, 0, 0.31, 0.95, length)
    box(root, 0x554f4b, 4.02 * i, 7.59, 0, 0.54, 0.19, length)
    for (const j of [-1, 1]) box(root, 0x645752, 2 * i + 0.7 * j, 8.14, 0, 0.13, 0.17, length)
  }
  for (let k = -length / 2 + 3; k < length / 2; k += 13) {
    post(root, concrete, 0, 3.2, k, 0.78, 6.42)
    box(root, concrete, 0, 6.52, k, 5.85, 0.93, 2.1)
    for (const j of [-1, 1]) beam(root, concrete, new V(0, 4, k), new V(2.35 * j, 6.62, k), 0.54)
  }
  bake(root)
  const train = node(root, 1.93, 8.21, 0)
  for (let k = -1; k <= 1; k++) {
    const t = node(train, 0, 0, k * 13.17)
    box(t, 0xe4e4d9, 0, 1.65, 0, 3, 3.27, 12.96)
    box(t, 0x1b324d, 0, 1.86, 0, 3.035, 1.57, 13)
    for (const side of [-1, 1]) {
      for (let j = -5; j <= 5; j++) {
        box(t, flat(j % 3 ? 0xffd696 : 0x77838b), 1.526 * side, 1.89, j, 0.042, 0.99, 0.85)
        if (j % 3 === 0) box(t, 0x888780, 1.53 * side, 1.37, j, 0.04, 2.24, 0.05)
      }
      box(t, 0x993322, 1.528 * side, 0.87, 0, 0.04, 0.24, 12.91)
      for (const dx of [-1, 1]) ball(t, flat(0xfff4c2), dx, 0.86, 6.52, 0.18)
    }
  }
  bake(train)
  return train
}
