// Exports src/map/scenes/*.ts layouts to layouts.json (three.js Y-up, scene-local).
// Bundles each scene with rolldown (ships with vite), then imports the bundle.
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const ids = ['airport', 'yaowarat', 'river', 'hospital'];
const keys = ['zones', 'props', 'colliders', 'anchors', 'spawns', 'cameras', 'emitters', 'lights'];
const tmp = mkdtempSync(join(root, '.layouts-tmp-')); // inside repo so bare imports (three) resolve
const out = {};
try {
  for (const id of ids) {
    const b = await rolldown({ input: join(root, 'src/map/scenes', `${id}.ts`), external: [/^three/], logLevel: 'silent' });
    const file = join(tmp, `${id}.mjs`);
    await b.write({ file, format: 'esm' });
    const def = (await import(pathToFileURL(file).href)).default;
    out[def.id ?? id] = Object.fromEntries(keys.map((k) => [k, def[k] ?? []]));
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
writeFileSync(join(here, 'layouts.json'), JSON.stringify(out));
for (const [id, s] of Object.entries(out)) console.log(id, Object.fromEntries(keys.map((k) => [k, s[k].length])));
