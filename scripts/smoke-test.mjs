// Headless smoke test: node scripts/smoke-test.mjs [url]
// Loads the game, presses a few keys, reports console errors, saves tasks/smoke.png.
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.keyboard.down('KeyW'); await page.waitForTimeout(1150); await page.keyboard.up('KeyW');
for (const k of ['KeyE', 'Space', 'KeyQ', 'KeyR']) { await page.keyboard.press(k); await page.waitForTimeout(300); }
const hud = await page.evaluate(() => [...document.body.querySelectorAll('div')].map((d) => d.textContent).join(' | '));
await page.screenshot({ path: 'tasks/smoke.png' });
await browser.close();
console.log('HUD:', hud.slice(0, 300));
console.log(errors.length ? `ERRORS (${errors.length}):\n` + errors.join('\n') : 'OK: no console errors');
process.exit(errors.length ? 1 : 0);
