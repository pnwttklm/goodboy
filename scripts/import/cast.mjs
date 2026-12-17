import { mkdir } from 'node:fs/promises'
import { packTripo } from './tripo.mjs'
const assets = {
  mochi: ['dog 3d model', 11000, 1536],
  worker: ['zombie worker 3d model', 7200, 768],
  yak: ['muay gai', 23600, 1024],
  dao: ['girl static rigged', 21000, 1024],
  treat: ['bone', 1900, 384],
  medicine: ['medical supply', 6900, 640],
  tuk: ['tuk tuk 3d model', 17000, 1024],
}
const out = 'src/assets/cast'
await mkdir(out, { recursive: true })
for (const [name, [file, count, size]] of Object.entries(assets)) {
  await packTripo(
    'incoming/characters/' + file + '.glb',
    out,
    name,
    count,
    size,
    ...(name === 'tuk' ? [0.55, 0.23] : [])
  )
}
