import {
  BufferGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  Float32BufferAttribute,
  LineSegments,
  LineBasicMaterial,
  SphereGeometry,
  DataTexture,
  RepeatWrapping,
} from 'three'
import { sin, cos, clamp, ramp } from '../math.js'

// First-person meshes are cut from the team's own rig in bind pose. Leave
// the shared asset and its weights alone. The lower legs keep their original
// skin indices, so each foot lands on precisely the same beat as in CCTV.
function part(source, keep, channels) {
  const geometry = new BufferGeometry()
  for (const key of channels) geometry.setAttribute(key, source.attributes[key].clone())
  const p = geometry.attributes.position,
    indices = source.index.array,
    faces = []
  for (let i = 0; i < indices.length; i += 3) {
    if (keep(p, indices[i]) && keep(p, indices[i + 1]) && keep(p, indices[i + 2]))
      faces.push(indices[i], indices[i + 1], indices[i + 2])
  }
  geometry.setIndex(faces)
  return geometry
}
export function firstPerson(v) {
  const { scene, mochi: dog, cam } = v
  let skin
  dog.root.traverse((o) => {
    if (o.isSkinnedMesh) skin = o
  })
  const channels = ['position', 'normal', 'uv']
  const geo = part(skin.geometry, (p, i) => p.getZ(i) > 0.426, channels)
  const p = geo.attributes.position
  // Straighten the turn in the artist's mesh and pitch the nasal bridge
  // below the optical axis. Raise the tip when taking scent.
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) - 0.49,
      x = p.getX(i) - 0.038 - 0.27 * z
    p.setXYZ(i, -x * 1.24, p.getY(i) - 0.457 + 1.06 * z, -1.36 * z)
  }
  geo.computeVertexNormals()
  const coat = new MeshStandardMaterial({ map: skin.material.map, roughness: 0.65 })
  const nose = new Mesh(geo, coat)
  nose.name = 'Mochi muzzle'
  nose.frustumCulled = false
  nose.visible = false
  // A close lens resolves the wet leather on top of the nose and the
  // whiskers along the cheeks. Keep them below the target reticle.
  const noise = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < noise.length; i += 4) {
    const seed = sin(i * 23.111) * 561.907
    noise[i] = noise[i + 1] = noise[i + 2] = Math.floor((seed - Math.floor(seed)) * 255)
    noise[i + 3] = 255
  }
  const pores = new DataTexture(noise, 64, 64)
  pores.wrapS = pores.wrapT = RepeatWrapping
  pores.repeat.set(4, 2)
  pores.needsUpdate = true
  const leather = new Mesh(
    new SphereGeometry(1, 30, 18),
    new MeshStandardMaterial({ color: 0x211e1c, roughness: 0.42, bumpMap: pores, bumpScale: 0.00012 })
  )
  const shape = leather.geometry.attributes.position
  for (let i = 0; i < shape.count; i++) {
    const x = shape.getX(i),
      y = shape.getY(i),
      z = shape.getZ(i)
    shape.setXYZ(i, x * (1 + 0.13 * y), y + 0.09 * x * x - 0.052 * Math.exp(-x * x * 51), z + 0.18 * x * x)
  }
  leather.geometry.computeVertexNormals()
  leather.scale.set(0.018, 0.0105, 0.016)
  leather.position.set(0.0002, -0.009, 0.013)
  nose.add(leather)
  const hair = []
  for (const side of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const point = (u) => [
        side * (0.015 + 0.053 * u + 0.018 * u * cos(j * 2.57)),
        -0.023 - 0.0012 * j + 0.013 * u - 0.019 * u * u + 0.03 * u * sin(j * 4.12),
        0.016 + 0.001 * j + 0.011 * u,
      ]
      for (let i = 0; i < 5; i++) hair.push(...point(i * 0.2), ...point((i + 1) * 0.2))
    }
  const whiskers = new BufferGeometry()
  whiskers.setAttribute('position', new Float32BufferAttribute(hair, 3))
  nose.add(
    new LineSegments(
      whiskers,
      new LineBasicMaterial({ color: 0xd2c4ab, opacity: 0.34, transparent: true, depthWrite: false })
    )
  )
  scene.add(nose)
  const legs = skin.clone(false)
  legs.geometry = part(skin.geometry, (p, i) => p.getY(i) < 0.205 && p.getZ(i) > 0.12, [
    ...channels,
    'skinIndex',
    'skinWeight',
  ])
  const paws = legs.geometry.attributes.position
  // The upper edge of the camera model runs back under the chest, behind
  // the near plane, even at the longest stride and steepest look angle.
  for (let i = 0; i < paws.count; i++) {
    const k = ramp(0.094, 0.195, paws.getY(i))
    paws.setZ(i, paws.getZ(i) - 0.142 * k * k)
  }
  legs.name = 'Mochi forepaws'
  legs.visible = false
  legs.castShadow = false
  legs.frustumCulled = false
  legs.matrixAutoUpdate = false
  scene.add(legs)
  const anchor = new Vector3()
  return (drive, live, w) => {
    const eyes = live && drive.eyes
    nose.visible = eyes
    legs.visible = eyes && drive.pitch < -0.67
    if (!eyes) return
    dog.root.visible = false
    dog.shade.visible = true
    if (legs.visible) {
      dog.root.updateMatrixWorld(true)
      legs.matrix.copy(skin.matrixWorld)
      legs.matrixWorldNeedsUpdate = true
    }
    const pitch = drive.pitch
    const sniff = +w.scent
    const run = drive.reduced ? 0 : clamp(drive.speed / 5)
    const t = drive.reduced ? 0 : w.time
    const breathe = sin(t * 3.4) * 0.002 + sniff * (0.009 + 0.003 * sin(t * 14))
    const slope = Math.tan((cam.fov * Math.PI) / 360)
    const depth = Math.max(0.206, 0.156 / cam.aspect)
    const ratio =
      0.878 -
      breathe -
      0.045 * sniff -
      0.005 * run * cos(drive.stride * 7.26) +
      0.2 * ramp(-0.35, -1.12, pitch)
    const rise = (ratio - 0.5) * 2 * slope * depth
    anchor.set(0.0009 * sin(t * 3.62) + run * 0.005 * sin(drive.stride * 3.63), -rise, -depth)
    nose.position.copy(anchor.applyMatrix4(cam.matrixWorld))
    nose.quaternion.copy(cam.quaternion)
    nose.rotateY(0.025 * sin(t * 3.53))
  }
}
