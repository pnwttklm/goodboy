import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, weld, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp unavailable: no texture resize'); }

const ROOT = 'incoming', OUT = 'public/models';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return e.name === 'reference' ? [] : walk(p);
  return e.name.toLowerCase().endsWith('.glb') ? [p] : [];
});
const kebab = (f) => path.basename(f, path.extname(f))
  .toLowerCase().replace(/3d model/g, '').replace(/static rigged/g, '')
  .trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(OUT, { recursive: true });
const mb = (n) => (n / 1048576).toFixed(2);
console.log('name'.padEnd(28), 'in MB'.padStart(8), 'out MB'.padStart(8));
for (const f of walk(ROOT)) {
  const out = path.join(OUT, kebab(f) + '.glb');
  const inSize = fs.statSync(f).size;
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(f).mtimeMs) {
    console.log(path.basename(out).padEnd(28), mb(inSize).padStart(8), (mb(fs.statSync(out).size) + ' (skip)').padStart(8));
    continue;
  }
  try {
    const doc = await io.read(f);
    const max = f.split(path.sep).includes('items') ? 512 : 1024;
    await doc.transform(dedup(), prune(), weld());
    if (sharp) await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [max, max] }));
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    await io.write(out, doc);
    console.log(path.basename(out).padEnd(28), mb(inSize).padStart(8), mb(fs.statSync(out).size).padStart(8));
  } catch (e) { console.error('FAIL', f, e.message); }
}
