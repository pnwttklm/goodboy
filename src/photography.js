import * as T from 'three'

// Work in linear, high-dynamic-range light until the final display pass.
// There is just one active set of render surfaces per view, independent of
// the number of cameras, screen shots or takes. HUD canvases stay unfiltered.
const screen = `
 varying vec2 tex;
 void main(){tex=uv; gl_Position=vec4(position.xy,0.,1.);}
`
// A singular normal or out-of-range HDR reflection must not contaminate
// adjacent pixels. Validate at the first read, before any blur/downsample.
const readLinear = `
 vec4 readPixel(sampler2D src,vec2 uv){
   vec4 s=texture2D(src,uv);
   if(any(isnan(s))||any(isinf(s)))return vec4(.1,.084,.08,1.);
   return clamp(s,vec4(0.),vec4(18.,18.,18.,1.));
 }
`
const spread =
  readLinear +
  `
 varying vec2 tex;
 uniform sampler2D film;
 uniform vec2 direction;
 uniform float extract;
 vec3 tap(vec2 uv){
   vec3 col=readPixel(film,uv).rgb;
   float lum=dot(col,vec3(.29,.593,.117));
   float peak=max(col.r,max(col.g,col.b));
   vec3 bright=col*smoothstep(.34,1.1,.47*lum+.53*peak);
   return mix(col,bright,extract);
 }
 void main(){
   vec3 a=.228*tap(tex);
   a+=.314*(tap(tex-direction*1.35)+tap(tex+direction*1.35));
   a+=.072*(tap(tex-direction*3.32)+tap(tex+direction*3.32));
   gl_FragColor=vec4(a,1.);
 }
`
const finish =
  readLinear +
  `
 varying vec2 tex;
 uniform sampler2D film, lightBlur, flare, depthMap;
 uniform vec2 pixel, lens;
 uniform float nearZ,farZ, district, focus, iris, punch;
 uniform vec3 eye, sun;
 uniform mat3 rotation;
 float viewDistance(vec2 uv){
   float d=texture2D(depthMap,uv).x;
   return nearZ*farZ/(farZ-d*(farZ-nearZ));
 }
 vec3 viewRay(vec2 uv){return vec3((uv*2.-1.)*lens,-1.);}
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 // Horizon test in view space. A point on the same plane never darkens
 // itself. Screen-space radius shrinks with distance and is capped up close.
 float occlusion(vec3 P,float jitter) {
   vec3 nd=cross(dFdx(P),dFdy(P));
   vec3 n=nd*inversesqrt(max(dot(nd,nd),1.e-15));
   float reach=clamp(-P.z*.065,.19,.62);
   float maxUV=clamp(reach/(-P.z*2.*lens.y),.003,.058);
   vec2 dir=vec2(cos(jitter*6.283),sin(jitter*6.283));
   float shade=0.;
   for(int j=0;j<10;j++){
     float scale=(.64+float(j))*.1;
     vec2 sampleUV=tex+dir*maxUV*vec2(lens.y/lens.x,1.)*(.065+.935*scale*scale);
     vec3 delta=viewRay(sampleUV)*viewDistance(sampleUV)-P;
     float distanceSq=dot(delta,delta);
     float hemi=dot(n,delta)*inversesqrt(.000025+distanceSq);
     shade+=max(0.,hemi-.104)*max(0.,1.-distanceSq/(reach*reach));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   return max(.5,1.-shade*.169);
 }
 // The apertures are fixed to the terminal roof. Project the same opening
 // on people, luggage and stone, and integrate scattering up to the first
 // opaque surface. No sun streaks cross the silhouette of someone closer.
 float panes(vec3 p){
    vec2 q=p.xz+sun.xz*(8.25-p.y)/max(.15,sun.y);
    q=mat2(.914,-.406,.406,.914)*q;
    float roof=1.-smoothstep(2.32,2.9,abs(mod(q.x+1.8,8.4)-4.2));
    float a=smoothstep(.026,.13,abs(mod(q.x+.15,1.67)-.835));
    float b=smoothstep(.041,.155,abs(mod(q.y,3.25)-1.625));
    return roof*a*b;
 }
 vec3 filmic(vec3 c){
    c=max(c,vec3(0.));
    // Shoulder compresses over-white reflections, preserving neutral grey.
    vec3 soft=c*(1.47*c+.33)/(c*(1.48*c+.66)+.228);
    return mix(c/(1.+.37*c),soft,punch);
 }
 void main(){
   float d=viewDistance(tex);
   vec3 P=viewRay(tex)*d;
   vec3 ray=rotation*P;
   vec3 hit=eye+ray;
   vec3 dir=normalize(ray);
   float jitter=noise(gl_FragCoord.xy);
   float ao=occlusion(P,jitter);
   vec4 raw=readPixel(film,tex);
   // Older river and road chapters composite an animated sky below WebGL.
   // Preserve the original coverage and un-premultiply before tone mapping.
   if(raw.a<.0001){gl_FragColor=vec4(0.);return;}
   vec3 c=raw.rgb/max(.001,raw.a);
   // Physical circle of confusion is zero at the focus plane. Only used
   // during insert shots, never to hide choices or simulate a focus lock.
   float coc=clamp(abs(1.-focus/max(.1,d))*iris,0.,1.);
   if(coc>.04){
     vec2 offset=pixel*(.0039/pixel.y)*coc;
     vec3 q=c;
     vec2 a=vec2(1.,0.);
     for(int i=0;i<10;i++){
       q+=readPixel(film,tex+a*offset*sqrt((float(i)+.4)*.1)).rgb;
       a=mat2(-.73737,.67549,-.67549,-.73737)*a;
     }
     c=mix(c,q/11.,smoothstep(.0,.25,coc));
   }
   vec3 narrow=readPixel(lightBlur,tex).rgb;
   vec3 wide=readPixel(flare,tex).rgb;
   c*=ao;
   if(district==1.){
     float light=panes(hit)*(1.-smoothstep(6.7,8.5,hit.y));
     float inside=1.-smoothstep(16.,26.,length(hit.xz));
     c*=mix(vec3(1.),mix(vec3(.75,.81,.91),vec3(1.63,1.41,1.15),light),inside);
     float dist=min(length(ray),21.);
     float integral=0.;
     if(eye.y<7.4){
       for(int i=0;i<15;i++){
          vec3 s=eye+dir*dist*(float(i)+jitter)/15.;
          integral+=panes(s)*(1.-smoothstep(6.,8.3,s.y));
       }
       float beam=(.28+pow(max(dot(dir,sun),0.),4.)*1.52);
       c+=vec3(.96,.739,.46)*integral*(dist*.00069)*beam;
     }
   }
   if(district==2.){
     float lowLight=pow(max(0.,dot(sun,dir)),9.);
     c+=vec3(1.,.53,.216)*(.13*lowLight)*smoothstep(1.,17.,d);
   }
   float night=step(2.9,district);
   c+=(.141*narrow+.171*wide)*(1.+.84*night);
   vec2 edge=tex-.5;
   c*=1.065-.51*dot(edge,edge);
   float luminance=dot(c,vec3(.2126,.7152,.0722));
   vec3 shadows=vec3(.88,.964,1.026);
   c*=mix(shadows,vec3(1.045,1.008,.966),smoothstep(.004,.36,luminance));
   c=mix(vec3(luminance),c,1.041);
   c=filmic(c);
   c+=.0017+vec3(-.0005,.00021,.0012);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(jitter-.5)*.008;
   gl_FragColor*=raw.a;
 }`

function cameraPass(renderer, scene) {
  const film = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 2,
    depthBuffer: true,
  })
  const small = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const scratch = small(),
    near = small(),
    blur = small(),
    wide = small()
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  triangle.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const pass = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      vertexShader: screen,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: Object.fromEntries(Object.entries(uniforms).map(([key, value]) => [key, { value }])),
    })
  const direction = new T.Vector2()
  const filter = pass(spread, { film: null, direction, extract: 0 })
  const final = pass(finish, {
    film: film.texture,
    depthMap: film.depthTexture,
    lightBlur: near.texture,
    flare: wide.texture,
    pixel: new T.Vector2(),
    lens: new T.Vector2(),
    rotation: new T.Matrix3(),
    nearZ: 0,
    farZ: 0,
    district: 0,
    punch: 0,
    focus: 0,
    iris: 0,
    eye: new T.Vector3(),
    sun: new T.Vector3(),
  })
  const mesh = new T.Mesh(triangle, filter)
  mesh.frustumCulled = false
  const eye = new T.OrthographicCamera()
  function release() {
    for (const target of [film, scratch, near, blur, wide]) target.dispose()
    triangle.dispose()
    filter.dispose()
    final.dispose()
    delete scene.userData.photograph
  }
  const holder = new T.Group()
  holder.userData.renderSurface = true
  holder.dispose = release
  scene.add(holder)
  const dims = new T.Vector2()
  const blurTo = (src, dst, x, y, extract = 0) => {
    filter.uniforms.film.value = src.texture
    direction.set(x, y)
    filter.uniforms.extract.value = extract
    renderer.setRenderTarget(dst)
    renderer.render(mesh, eye)
  }
  return (cam, params) => {
    const { x: w, y: h } = renderer.getDrawingBufferSize(dims)
    const a = Math.ceil(w / 4),
      b = Math.ceil(h / 4)
    film.samples = w * h > 3400000 ? 0 : 2
    film.setSize(w, h)
    scratch.setSize(a, b)
    near.setSize(a, b)
    blur.setSize(Math.ceil(w / 12), Math.ceil(h / 12))
    wide.setSize(blur.width, blur.height)
    const u = final.uniforms
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(film)
      renderer.render(scene, cam)
      mesh.material = filter
      blurTo(film, scratch, 2.3 / w, 0, 1)
      blurTo(scratch, near, 0, 2.5 / h)
      blurTo(near, blur, 11 / w, 0)
      blurTo(blur, wide, 0, 11 / h)
      mesh.material = final
      u.depthMap.value = film.depthTexture
      u.rotation.value.setFromMatrix4(cam.matrixWorld)
      u.eye.value.copy(cam.position)
      u.sun.value.copy(params.sun).normalize()
      u.lens.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
      u.nearZ.value = cam.near
      u.farZ.value = cam.far
      u.pixel.value.set(1 / w, 1 / h)
      u.focus.value = params.focus || 0
      u.iris.value = params.iris || 0
      u.district.value = params.district || 0
      u.punch.value = params.punch ?? 0.56
      renderer.setRenderTarget(previous)
      renderer.render(mesh, eye)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
}

export function photograph(renderer, scene, camera, settings) {
  if (!settings || globalThis.LOW || !renderer.extensions.has('EXT_color_buffer_float')) {
    renderer.render(scene, camera)
    return
  }
  scene.userData.photograph ??= cameraPass(renderer, scene)
  scene.userData.photograph(camera, settings)
}
