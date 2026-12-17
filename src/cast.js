import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { inflateSync } from 'fflate'
import gadgets from './assets/gadgets/index.js'
import mochi from './assets/cast/mochi.bin'
import dao from './assets/cast/dao.bin'
import yak from './assets/cast/yak.bin'
import worker from './assets/cast/worker.bin'
import medicine from './assets/cast/medicine.bin'
import treat from './assets/cast/treat.bin'
import tuk from './assets/cast/tuk.bin'

const models = { mochi, dao, yak, worker, medicine, treat, tuk, ...gadgets }
const inFlight = new Map(),
  originals = new Map()
const loader = new GLTFLoader()
const cast = {
  airport: ['worker'],
  motorway: ['worker'],
  cloud: ['treat', 'medicine', ...Object.keys(gadgets)],
  siam: ['worker', 'decoy-drone', 'rocket-harness', 'silent-pads'],
  yaowarat: ['tuk', 'dao', 'worker', 'decoy-drone', 'rocket-harness', 'silent-pads'],
  memory: ['tuk', 'dao'],
  river: ['tuk'],
  pier: ['tuk'],
  field: ['yak', 'decoy-drone', 'rocket-harness', 'silent-pads'],
  arrival: ['medicine'],
  ward: ['tuk'],
}
async function decode(id) {
  const bytes = inflateSync(Uint8Array.from(atob(models[id]), (c) => c.charCodeAt(0)))
  const gltf = await loader.parseAsync(bytes.buffer, '')
  gltf.scene.name = id
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    if (o.isSkinnedMesh) o.frustumCulled = false
    if (o.material.map) o.material.map.anisotropy = 4
  })
  originals.set(id, gltf.scene)
}
export function prepareCast(id) {
  return Promise.all(
    ['mochi', ...(cast[id] || [])].map((name) => {
      if (!inFlight.has(name)) inFlight.set(name, decode(name))
      return inFlight.get(name)
    })
  )
}
// Skeletons, uniforms and poses are local. Geometry and image data are shared.
export function model(name) {
  if (!originals.has(name)) throw Error('Missing actor for this chapter: ' + name)
  const rig = clone(originals.get(name))
  rig.traverse((o) => {
    if (o.isMesh) o.material = o.material.clone()
  })
  return rig
}
