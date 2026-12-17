import * as T from 'three'
import { microSurface, weatherShader, weather } from './patina.js'
import { unzlibSync } from 'fflate'
import baked from './assets/light/index.js'
import { probeVolumes, radianceRange, upperDeckOffset, upperDeckZ } from './probes.js'

// RGB stores incident diffuse radiance. A stores sky visibility separately,
// so comparing the bounce never moves the sun or changes camera exposure.
const strength = { value: 1 }
export function bouncedLight(enabled) {
  strength.value = enabled ? 1 : 0
}
const uniforms = `
 uniform highp sampler3D gbGrid;
 uniform vec3 gbOrigin,gbExtent;
 uniform float gbGain,gbRegion,gbActive,gbLift,gbSpacing;
`
const sample = `
 #include <lights_fragment_maps>
 // Reconstruct the surface hit after instancing and skinning. It also
 // works in a reflected camera, where the view matrix changes per draw.
 vec3 gbHit=cameraPosition - vViewPosition*mat3(viewMatrix);
 vec3 gbNormal=normal*mat3(viewMatrix);
 if(gbHit.z<${upperDeckZ.toFixed(2)} && gbHit.y>18.)gbHit.y-=gbLift;
 vec3 gbUVW=(gbHit+gbNormal*gbSpacing*.68-gbOrigin)/gbExtent;
 vec3 gbEdge=min(gbUVW,1.-gbUVW)*gbExtent;
 float gbWeight=smoothstep(0.,1.15,min(min(gbEdge.x,gbEdge.y),gbEdge.z))*gbActive;
 vec4 gb=texture(gbGrid,clamp(gbUVW,vec3(0.),vec3(1.)));
 irradiance*=mix(1.,.36+.68*gb.a,gbWeight);
 irradiance+=gb.rgb*(${radianceRange.toFixed(3)}*gbWeight*gbGain*gbRegion)*(.86-.25*gbNormal.y);
`
const coachwork = `
 // Parallax-corrected city on the windscreen and clear coat. The small
 // vertex attribute keeps rubber, paint, trim and lights in a single draw.
 vec3 toEye=normalize(cameraPosition-gbWorld);
 vec3 ray=reflect(-toEye,gbN);
 float finish=gbCoat>1.01?.57:gbCoat;
 vec3 backdrop=textureCube(gbCity,normalize(ray+(gbWorld-gbCapture)/33.+.015*(gbB.rgb-.5)),(1.-finish)*2.6).rgb;
 float grazing=pow(1.-clamp(dot(gbN,toEye),0.,1.),3.);
 roughnessFactor=mix(.77,.148,finish)+.067*gbB.a;
 metalnessFactor=mix(.12,.46,finish);
 totalEmissiveRadiance+=min(backdrop,vec3(1.7))*finish*(.07+.22*finish*finish+.43*grazing);
 if(gbCoat>2.5)totalEmissiveRadiance+=vec3(.93,.76,.52);
 else if(gbCoat>1.5)totalEmissiveRadiance+=vec3(.62,.017,.003);
`
const gains = {
  airport: 1.78,
  motorway: 2.1,
  cloud: 1.92,
  siam: 2.36,
  yaowarat: 3.15,
  field: 2.41,
  ward: 1.85,
  arrival: 1.66,
}
export function lightSet(id, view) {
  if (!baked[id] || !view?.scene) return
  const [x, y, z, w, h, d, spacing] = probeVolumes[id]
  const data = unzlibSync(Uint8Array.from(atob(baked[id]), (c) => c.charCodeAt(0)))
  if (data.length !== 4 * w * h * d) throw Error('Lighting grid does not match ' + id)
  for (let i = 4; i < data.length; i++) if (i % (w * 4) >= 4) data[i] += data[i - 4]
  const grid = new T.Data3DTexture(data, w, h, d)
  grid.minFilter = grid.magFilter = T.LinearFilter
  grid.needsUpdate = true
  const active = { value: 1 }
  view.scene.userData.indirect = grid
  view.endLighting = () => {
    active.value = 0
  }
  const bindings = {
    gbStreet: {
      value: new T.Vector4(
        id === 'cloud' ? 1.25 : 0,
        id === 'motorway' ? 7.8 : 0,
        id === 'cloud' || id === 'airport' ? 0.68 : 1.18,
        id === 'yaowarat' ? 1 : id === 'siam' ? 0.77 : 0
      ),
    },
    gbWear: { value: microSurface() },
    gbGrid: { value: grid },
    gbOrigin: { value: new T.Vector3(x, y, z) },
    gbExtent: { value: new T.Vector3(w, h, d).multiplyScalar(spacing) },
    gbGain: strength,
    gbActive: active,
    gbRegion: { value: gains[id] },
    gbSpacing: { value: spacing },
    gbLift: { value: id === 'cloud' ? upperDeckOffset : 0 },
  }
  const city = view.scene.userData.reflectedCity
  if (city) {
    bindings.gbCity = { value: city.sky }
    bindings.gbCapture = { value: city.origin }
  }
  const done = new Set()
  view.scene.traverse((o) => {
    const m = o.material
    if (!m?.isMeshStandardMaterial || done.has(m)) return
    done.add(m)
    const detail = (m.vertexColors || m.userData.pavement) && !o.isSkinnedMesh && !m.transparent
    const car = !!(m.userData.coachwork && city)
    const tint = m.userData.uniformTint
    const costume = m.userData.stageCostume && m.onBeforeCompile
    m.onBeforeCompile = (shader) => {
      if (costume) costume(shader)
      Object.assign(shader.uniforms, bindings)
      if (detail)
        shader.fragmentShader =
          weatherShader +
          shader.fragmentShader.replace(
            '#include <lights_physical_fragment>',
            weather + '\n#include <lights_physical_fragment>'
          )
      if (tint) {
        shader.uniforms.jacket = { value: new T.Color(tint) }
        shader.fragmentShader =
          'uniform vec3 jacket;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        // Shift the high-chroma orange work vest, preserving the face and
        // neutral check pattern of the scanned character.
        float hiVis=smoothstep(.025,.19,diffuseColor.r-2.77*diffuseColor.g-.031);
        diffuseColor.rgb=mix(diffuseColor.rgb,jacket*(diffuseColor.r*1.6+.03),hiVis*.87);
        `
          )
      }
      if (car) {
        shader.vertexShader =
          'attribute float finishType; varying float gbCoat;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gbCoat=finishType;')
        shader.fragmentShader =
          'uniform samplerCube gbCity; uniform vec3 gbCapture; varying float gbCoat;\n' +
          shader.fragmentShader.replace(
            '#include <lights_physical_fragment>',
            coachwork + '\n#include <lights_physical_fragment>'
          )
      }
      shader.fragmentShader =
        uniforms + shader.fragmentShader.replace('#include <lights_fragment_maps>', sample)
    }
    m.customProgramCacheKey = () =>
      costume
        ? 'bangkok-silk'
        : tint
          ? 'bangkok-hunter'
          : car
            ? 'bangkok-gloss'
            : detail
              ? 'bangkok-radiance-masonry'
              : 'bangkok-radiance-actor'
    m.needsUpdate = true
  })
}
