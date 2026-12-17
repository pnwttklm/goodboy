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
  const done = new Set()
  view.scene.traverse((o) => {
    const m = o.material
    if (!m?.isMeshStandardMaterial || done.has(m)) return
    done.add(m)
    const detail = (m.vertexColors || m.userData.pavement) && !o.isSkinnedMesh && !m.transparent
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, bindings)
      if (detail)
        shader.fragmentShader =
          weatherShader +
          shader.fragmentShader.replace(
            '#include <lights_physical_fragment>',
            weather + '\n#include <lights_physical_fragment>'
          )
      shader.fragmentShader =
        uniforms + shader.fragmentShader.replace('#include <lights_fragment_maps>', sample)
    }
    m.customProgramCacheKey = () => (detail ? 'bangkok-radiance-masonry' : 'bangkok-radiance-actor')
    m.needsUpdate = true
  })
}
