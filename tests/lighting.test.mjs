import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { unzlibSync } from 'fflate'
import { probeVolumes } from '../src/probes.js'

test('The offline bake contains varying indirect RGB and sky visibility in every volume', async () => {
  for (const [id, [, , , nx, ny, nz]] of Object.entries(probeVolumes)) {
    const data = unzlibSync(await readFile('src/assets/light/' + id + '.bin'))
    assert.equal(data.length, 4 * nx * ny * nz, id)
    let min = 255,
      max = 0,
      bright = 0
    for (let i = 0; i < data.length; i += 4) {
      if (i % (nx * 4)) for (let c = 0; c < 4; c++) data[i + c] += data[i + c - 4]
      min = Math.min(min, data[i + 3])
      max = Math.max(max, data[i + 3])
      bright = Math.max(bright, data[i], data[i + 1], data[i + 2])
    }
    assert.ok(max - min > 30 && bright > 5, id)
  }
})
