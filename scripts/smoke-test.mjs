// Headless smoke test: node scripts/smoke-test.mjs [url]
// Loads the game, presses a few keys, reports console errors, saves tasks/smoke.png.
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';

const url = process.argv[2] || 'http://localhost:5173';
await mkdir('tasks', {recursive:true});
const channel = process.env.BROWSER_CHANNEL || (existsSync(chromium.executablePath()) ? undefined : 'chrome');
const browser = await chromium.launch({ channel, args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('response', (response) => {
  if (!response.ok() && response.status() !== 304) errors.push(response.status() + ' ' + response.url());
});
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000); // let GLBs load
// teleport onto each pickup in turn and use it (frame-rate independent)
for (const a of [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2)) {
  await page.evaluate((a) => window.__game.dog.position.set(Math.cos(a) * 6, 0.25, Math.sin(a) * 6), a);
  await page.waitForTimeout(150); await page.keyboard.press('KeyE'); await page.waitForTimeout(150);
}
for (const k of ['KeyE', 'Space', 'KeyQ', 'KeyR']) { await page.keyboard.press(k); await page.waitForTimeout(300); }
const hud = await page.evaluate(() => [...document.body.querySelectorAll('div')].map((d) => d.textContent).join(' | '));
await page.screenshot({ path: 'tasks/smoke.png' });
await browser.close();
console.log('HUD:', hud.slice(0, 300));
console.log(errors.length ? `ERRORS (${errors.length}):\n` + errors.join('\n') : 'OK: no console errors');
process.exit(errors.length ? 1 : 0);
