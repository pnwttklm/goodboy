// Screenshot + perf + anchor check for all map scenes. Usage: npm run test:shots
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = 5199, BASE = `http://localhost:${PORT}`;
const SCENES = ['airport', 'yaowarat', 'river', 'hospital'];
const outDir = resolve(root, 'docs/map/screenshots');
mkdirSync(outDir, { recursive: true });

// ---- parse anchor names from map-design.md ----
function docAnchors() {
  const md = readFileSync(resolve(root, 'docs/map/map-design.md'), 'utf8');
  const res = {};
  let scene = null, inAnch = false;
  for (const line of md.split('\n')) {
    const h = line.match(/^## \d+\. `(\w+)`/);
    if (h) { scene = h[1]; res[scene] = []; inAnch = false; continue; }
    if (!scene) continue;
    if (/^\|\s*name\s*\|/.test(line)) { inAnch = true; continue; }
    if (/^\|\s*id\s*\|/.test(line)) { inAnch = false; continue; }
    if (inAnch && line.startsWith('|') && !/^\|[-\s|]+$/.test(line)) {
      const n = line.split('|')[1].trim().replace(/\s*\(boat-local\)\s*$/, '');
      if (n) res[scene].push(n);
    } else if (inAnch && !line.startsWith('|')) inAnch = false;
  }
  return res;
}

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitServer() {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/map.html')).ok) return; } catch {} await sleep(500); }
  throw new Error('vite did not start');
}

async function launch() {
  const base = { channel: 'chrome', headless: true };
  try { return await chromium.launch(base); }
  catch (e) { console.log('plain launch failed, using swiftshader args:', e.message.split('\n')[0]); }
  return chromium.launch({ ...base, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}

const perf = [], errors = [], missing = {};
let browser;
try {
  await waitServer();
  const expected = docAnchors();
  browser = await launch();
  for (const s of SCENES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`[${m.type()}] ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) errs.push(`[http ${r.status()}] ${r.url()}`); });
    page.on('pageerror', (e) => errs.push(`[pageerror] ${e.message}`));
    await page.goto(`${BASE}/map.html?scene=${s}`);
    await page.waitForFunction((id) => window.__map?.handle?.id === id, s, { timeout: 60000 });
    await sleep(1500);
    const shot = async (name, mode) => {
      await page.evaluate((m) => window.__map.setCamera(m), mode);
      await sleep(1500);
      await page.screenshot({ path: resolve(outDir, `${s}-${name}.png`) });
    };
    await shot('top', 'top');
    await shot('hero', 'orbit');
    await shot('dog', 'dog');
    if (s === 'airport') await shot('cctv', 'cctv');
    await page.evaluate(() => window.__map.setCamera('orbit'));
    await sleep(2500);
    perf.push({ s, ...(await page.evaluate(() => window.__map.info())) });
    perf[perf.length - 1].trisNoShadow = await page.evaluate(() => {
      const r = window.__map.renderer; r.shadowMap.enabled = false; window.__map.renderOnce(); return r.info.render.triangles;
    });
    const names = await page.evaluate(() => window.__map.anchorNames());
    missing[s] = (expected[s] ?? []).filter((n) => !names.includes(n));
    if (!(expected[s]?.length)) missing[s].push('(no anchors parsed from doc)');
    for (const e of errs) if (!/airport_terminal\.glb/.test(e)) errors.push(`${s}: ${e}`);
    await page.close();
  }

  const lines = ['# Map perf', '', 'Software-rendered (headless Chrome); FPS is unreliable. Flags: calls > 300, tris > 300k.', '',
    '| scene | draw calls | tris (incl. shadow pass) | tris (no shadows) | fps | anchors | nav | colliders | flag |', '|---|---|---|---|---|---|---|---|---|'];
  for (const p of perf) {
    const flag = [p.drawCalls > 300 && 'CALLS', p.triangles > 300000 && 'TRIS'].filter(Boolean).join(' ');
    lines.push(`| ${p.id} | ${p.drawCalls} | ${p.triangles.toLocaleString()} | ${p.trisNoShadow.toLocaleString()} | ${p.fps} | ${p.anchors} | ${p.navRegions} | ${p.colliders} | ${flag} |`);
  }
  lines.push('', '## Console errors/warnings', '', ...(errors.length ? errors.map((e) => `- ${e}`) : ['none']));
  writeFileSync(resolve(root, 'docs/map/perf.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  console.log('\nERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  console.log('MISSING ANCHORS:', JSON.stringify(missing));
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  await browser?.close();
  vite.kill();
}
