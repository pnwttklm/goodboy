import * as THREE from 'three';
import { boxGeo, getMat } from '../style';
import { registerProp } from './registry';
import type { Params } from '../types';

// Yaowarat-specific props. Origin = base centre, forward = +z, metres. Decorative text only (no real brands).
type G = THREE.Group;
function B(g: G, mat: string | THREE.Material, w: number, h: number, d: number, x = 0, y0 = 0, z = 0) {
  const m = new THREE.Mesh(boxGeo(w, h, d, 3), typeof mat === 'string' ? getMat(mat) : mat);
  m.position.set(x, y0 + h / 2, z); g.add(m); return m;
}

// ---- canvas sign materials (few, cached -> merged by material) ----
const VERT: { bg: string; fg: string; zh: string; th: string }[] = [
  { bg: '#b3201c', fg: '#ffd84a', zh: '龍華藥行', th: 'ยาจีน' },
  { bg: '#0f5f4a', fg: '#fff2b0', zh: '金豐茶樓', th: 'ติ่มซำ' },
  { bg: '#f2c230', fg: '#8a0f12', zh: '福壽粥麵', th: 'ข้าวต้ม' },
  { bg: '#1b2f6b', fg: '#ffe9a0', zh: '永興海味', th: 'ของแห้ง' },
  { bg: '#d6246e', fg: '#ffffff', zh: '老街燒臘', th: 'เป็ดย่าง' },
  { bg: '#1a1a1d', fg: '#ff4040', zh: '大吉利市', th: 'เฮงเฮง' },
];
const HORIZ: { bg: string; fg: string; text: string }[] = [
  { bg: '#7d1613', fg: '#ffd84a', text: 'ห้างทอง  金行  ทองคำแท้' },
  { bg: '#16352f', fg: '#fff2b0', text: 'ร้านยาสมุนไพร 藥行' },
  { bg: '#2a2a2e', fg: '#ff7a3a', text: 'เยาวราช 唐人街 ซอย' },
];
const cache = new Map<string, THREE.Material>();
function signMat(kind: 'v' | 'h', i: number): THREE.Material {
  const key = kind + i; let m = cache.get(key); if (m) return m;
  const spec = kind === 'v' ? VERT[i % VERT.length] : HORIZ[i % HORIZ.length];
  if (typeof document === 'undefined') { m = getMat('neon_red'); cache.set(key, m); return m; }
  const c = document.createElement('canvas'); const v = kind === 'v';
  c.width = v ? 128 : 512; c.height = v ? 512 : 128;
  const x = c.getContext('2d')!;
  x.fillStyle = spec.bg; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = spec.fg; x.lineWidth = 5; x.strokeRect(5, 5, c.width - 10, c.height - 10);
  x.fillStyle = spec.fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (v) {
    const zh = (spec as typeof VERT[0]).zh; x.font = 'bold 74px "Noto Sans TC","PingFang TC",sans-serif';
    [...zh].forEach((ch, k) => x.fillText(ch, 64, 56 + k * 80));
    x.font = 'bold 34px "Noto Sans Thai","Thonburi",sans-serif'; x.fillText((spec as typeof VERT[0]).th, 64, 470);
  } else {
    x.font = 'bold 52px "Noto Sans Thai","Noto Sans TC","PingFang TC",sans-serif'; x.fillText((spec as typeof HORIZ[0]).text, 256, 66, 480);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.1, roughness: 0.5 });
  cache.set(key, m); return m;
}

const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** Shophouse + fascia sign, blade signs, canopy. p.floors,width,depth,seed,mat. Front = +z. */
function house(g: G, p: Params) {
  const f = p.floors ?? 3, w = p.width ?? 4.5, d = p.depth ?? 14, fh = 3.6, s = p.seed ?? 0;
  const walls = ['plaster', 'plaster_teal', 'plaster_pink', 'paint_yellow', 'paint_green', 'paint_pink', 'brick'];
  const wall = p.mat ?? walls[Math.floor(hash(s + 1) * walls.length)];
  B(g, wall, w, f * fh, d, 0, 0);
  B(g, 'dark_concrete', w + 0.3, 0.4, d + 0.3, 0, f * fh);
  B(g, 'dark_steel', w * 0.85, 2.5, 0.1, 0, 0, d / 2 + 0.03);               // shutter
  B(g, signMat('h', Math.floor(hash(s + 2) * 3)), w * 0.9, 0.7, 0.12, 0, 2.7, d / 2 + 0.1); // fascia
  for (let i = 1; i < f; i++) {
    B(g, 'concrete', w + 0.2, 0.25, 0.7, 0, i * fh - 0.1, d / 2 + 0.3);
    B(g, 'glass_dark', w * 0.55, 1.7, 0.06, 0, i * fh + 0.7, d / 2 + 0.03);
    B(g, 'dark_steel', w * 0.7, 1.0, 0.06, 0, i * fh + 0.15, d / 2 + 0.65);
  }
  const aw = ['fabric_stripe', 'fabric_red', 'paint_green', 'paint_yellow'];
  B(g, ['neon_red', 'neon_pink', 'neon_cyan', 'neon_yellow'][Math.floor(hash(s + 4) * 4)], w * 0.9, 0.08, 0.06, 0, 2.3, d / 2 + 0.12); // neon strip
  const a = B(g, aw[Math.floor(hash(s + 6) * 4)], w * 0.9, 0.05, 1.0, 0, 3.35, d / 2 + 0.5); a.rotation.x = 0.2; // canopy above reach
  // dense vertical blade signs (neon, x-facing), high enough to clear everyone
  const n = 1 + Math.floor(hash(s + 3) * 2.99);
  for (let k = 0; k < n; k++) {
    const sx = k % 2 ? -1 : 1, hgt = 1.6 + hash(s + 5 + k) * 1.3;
    B(g, signMat('v', Math.floor(hash(s + 7 + k) * 6)), 0.12, hgt, 0.6, sx * (w / 2 - 0.08), 4.0 + k * 0.3 + (2.6 - hgt) * 0.2, d / 2 + 0.55 + k * 0.1);
    if (f > 2 && k === 0) B(g, signMat('v', Math.floor(hash(s + 11) * 6)), 0.12, 2.2, 0.6, -sx * (w / 2 - 0.08), 6.8, d / 2 + 0.5);
  }
}
registerProp('yw_house', (p) => { const g = new THREE.Group(); house(g, p); return g; });

/** Gold-shop frontage, width 10: red/gold pillars, glowing window, big fascia. */
registerProp('yw_gold', (p) => {
  const g = new THREE.Group(); const w = 10, d = 14, fh = 3.6;
  B(g, 'plaster', w, 3 * fh, d, 0, 0); B(g, 'dark_concrete', w + 0.3, 0.4, d + 0.3, 0, 3 * fh);
  B(g, 'lamp', w * 0.78, 2.2, 0.08, 0, 0.35, d / 2 + 0.05);                   // lit window
  for (let i = 0; i < 6; i++) B(g, 'paint_yellow', 0.04, 2.2, 0.1, -w * 0.39 + i * (w * 0.78 / 5), 0.35, d / 2 + 0.1); // grille
  for (const sx of [-1, 1]) B(g, 'paint_red', 0.5, 3.0, 0.4, sx * (w / 2 - 0.25), 0, d / 2 + 0.2);
  B(g, 'paint_yellow', w, 0.15, 0.5, 0, 2.7, d / 2 + 0.25);
  B(g, signMat('h', 0), w * 0.95, 0.9, 0.2, 0, 2.9, d / 2 + 0.2);
  for (let i = 1; i < 3; i++) {
    B(g, 'concrete', w + 0.2, 0.25, 0.7, 0, i * fh - 0.1, d / 2 + 0.3);
    for (const sx of [-2.4, 0, 2.4]) B(g, 'glass_dark', 1.6, 1.7, 0.06, sx, i * fh + 0.7, d / 2 + 0.03);
  }
  for (const [k, sx] of [[0, -1], [1, 1], [3, 1], [4, -1]]) B(g, signMat('v', k as number), 0.12, 2.6, 0.6, (sx as number) * (w / 2 - 0.1), 4.2 + (k % 2) * 0.5, d / 2 + 0.6);
  return g;
});

/** Food cart on legs with open space underneath (dog crawl). Footprint 2.8 x 1.8. */
registerProp('yw_cart', () => {
  const g = new THREE.Group();
  B(g, 'wood', 2.8, 0.1, 1.8, 0, 0.75);
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.8, 0.8]) B(g, 'steel', 0.07, 0.75, 0.07, sx, 0, sz);
  B(g, 'steel', 1.2, 0.45, 0.8, -0.5, 0.85, 0); B(g, 'dark_steel', 0.9, 0.05, 0.6, -0.5, 1.3, 0);
  B(g, 'paint_white', 0.7, 0.3, 0.6, 0.8, 0.85, 0.1);
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.8, 0.8]) B(g, 'steel', 0.05, 1.7, 0.05, sx, 0.8, sz);
  B(g, 'fabric_red', 3.1, 0.06, 2.1, 0, 2.5); B(g, 'lamp', 2.0, 0.06, 0.06, 0, 2.4, 0.9);
  return g;
});

/** Low hanging sign: board 3 x 0.3 x 0.4, bottom edge at params.y. Origin at ground below board centre. */
registerProp('yw_lowsign', (p) => {
  const g = new THREE.Group(); const y = p.y ?? 1.4; const L = p.len ?? 3;
  B(g, signMat('h', p.v ?? 0), L, 0.3, 0.4, 0, y, 0);
  for (const sx of [-L / 2 - 0.05, L / 2 + 0.05]) B(g, 'dark_steel', 0.04, 0.6, 0.04, sx, y + 0.3, 0.0);
  for (const sx of [-L / 2 + 0.1, L / 2 - 0.1]) B(g, 'dark_steel', 0.02, 1.0, 0.02, sx, y + 0.3, 0.19);
  return g;
});

/** Small radio on a crate base (crate is separate). Origin = radio base. */
registerProp('yw_radio', () => {
  const g = new THREE.Group();
  B(g, 'dark_steel', 0.45, 0.25, 0.18, 0, 0, 0); B(g, 'lamp', 0.12, 0.06, 0.02, -0.12, 0.1, 0.1);
  B(g, 'steel', 0.015, 0.4, 0.015, 0.17, 0.25, 0); B(g, 'neon_red', 0.03, 0.03, 0.02, 0.15, 0.17, 0.1);
  return g;
});
