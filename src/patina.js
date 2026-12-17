import * as T from 'three'
import { random } from './math.js'

// Mipmapped, periodic value noise at four scales. Channels are independent.
// The static material and wet reflection sample the same low spots in metres.
let field
export function microSurface() {
  if (field) return field
  const side = 256,
    bytes = new Uint8Array(side * side * 4),
    rng = random(293)
  for (let channel = 0; channel < 4; channel++) {
    const period = [7, 19, 50, 164][channel],
      grid = Uint8Array.from({ length: period ** 2 }, () => rng.int(256))
    const get = (x, y) => grid[(x % period) + (y % period) * period]
    const interp = (x, a, b) => a + (b - a) * (x * x * (3 - 2 * x))
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const u = (x / side) * period,
          v = (y / side) * period,
          i = Math.floor(u),
          j = Math.floor(v)
        bytes[4 * (x + y * side) + channel] = interp(
          v - j,
          interp(u - i, get(i, j), get(i + 1, j)),
          interp(u - i, get(i, j + 1), get(i + 1, j + 1))
        )
      }
  }
  field = new T.DataTexture(bytes, side, side)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.minFilter = T.LinearMipmapLinearFilter
  field.magFilter = T.LinearFilter
  field.generateMipmaps = true
  field.anisotropy = 4
  field.needsUpdate = true
  return field
}

export const puddle = `
float rainDepth(vec2 p,vec4 sampleA){
 vec2 r=mat2(.8,-.6,.6,.8)*p;
 vec4 b=texture2D(gbWear,r*.037);
 float basin=.54*sampleA.r+.25*sampleA.g+.21*b.b+.11*(b.a-.5);
 // Finer capillary detail on the broken edge of the film.
 return smoothstep(.385,.583,basin);
}`

export const weatherShader = `
 uniform sampler2D gbWear;
 uniform vec4 gbStreet;
 ${puddle}
`
export const weather = `
 vec3 gbWorld=cameraPosition-vViewPosition*mat3(viewMatrix);
 vec3 gbN=normal*mat3(viewMatrix);
 vec3 gbAxis=abs(gbN);
 float gbH=gbWorld.y-gbStreet.x-gbStreet.y*clamp((gbWorld.z+17.)/26.,0.,1.);
 if(gbStreet.x>1. && gbWorld.z< -59.)gbH-=21.75;
 // Project to the major axis. Run-off stretches vertically on the walls.
 bool pavement=gbAxis.y>.69;
 vec2 surfaceUV=pavement ? gbWorld.xz : vec2(gbAxis.x>gbAxis.z?gbWorld.z:gbWorld.x,gbWorld.y);
 vec4 gbA=texture2D(gbWear,surfaceUV*.0827);
 vec4 gbB=texture2D(gbWear,surfaceUV*vec2(.534,pavement?.42:.096));
 vec4 gbC=texture2D(gbWear,surfaceUV*1.72);
 float darkSeam=(1.-smoothstep(.0,.34,abs(gbH)))*(.5+.5*gbB.r);
 float streak=smoothstep(.52,.92,gbB.b*.75+.25*gbA.g)*(.31+.69*gbA.r);
 float weathered=gbStreet.z*(.114*(gbA.r-.5)+.106*(gbB.g-.5)+.126*(gbC.a-.5)+.094*(gbC.b-.5));
 diffuseColor.rgb*=max(.54,1.+weathered-.195*darkSeam-streak*(pavement?.092:.22)*gbStreet.z);
 roughnessFactor=clamp(roughnessFactor+.14*(gbC.g-.5)+.052*gbA.b,.13,1.);
 if(gbStreet.w>.01 && pavement && abs(gbH)<.074){
   float wetness=rainDepth(gbWorld.xz,gbA)*gbStreet.w;
   if(gbStreet.w<.9){
     // Dark granite in the drop-off zone. Worn wheel tracks collect more
     // water, while the raised crosswalk paint remains legible.
     float tire=abs(mod(gbWorld.x+2.5+.21*sin(.4*gbWorld.z),5.)-2.5);
     float track=1.-smoothstep(.084,.243,abs(tire-.83)+.1*(gbC.r-.5));
     float grit=.27*(gbA.r-.5)+.36*(gbB.g-.5)+.4*(gbC.a-.5);
     float grout=max(step(.994,fract(gbWorld.z*.72)),step(.996,fract(gbWorld.x*.86)));
     diffuseColor.rgb*=mix(vec3(.38,.43,.56),vec3(.89,.87,.78),step(.012,gbH))*(1.+grit-.23*track-.35*grout);
     wetness=max(wetness,.31+.26*track);
   }
   roughnessFactor=mix(roughnessFactor,.12+.18*gbB.r,wetness);
   diffuseColor.rgb*=1.-.25*wetness;
 }
`
