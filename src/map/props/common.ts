import * as THREE from 'three';
import { boxGeo, getMat } from '../style';
import { registerProp } from './registry';
import type { Params } from '../types';

// Conventions: origin = base centre on ground, forward = +z, units = metres.
type G = THREE.Group;
/** Box with its BOTTOM at y0. */
function B(g: G, mat: string, w: number, h: number, d: number, x = 0, y0 = 0, z = 0, tile = 3) {
  const m = new THREE.Mesh(boxGeo(w, h, d, tile), getMat(mat));
  m.position.set(x, y0 + h / 2, z); g.add(m); return m;
}
/** Upright cylinder with its bottom at y0 (axis: 'y' | 'x' | 'z'). */
function C(g: G, mat: string, r: number, h: number, x = 0, y0 = 0, z = 0, axis: 'x' | 'y' | 'z' = 'y', seg = 12, rTop = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, h, seg), getMat(mat));
  if (axis === 'x') { m.rotation.z = Math.PI / 2; m.position.set(x, y0 + r, z); }
  else if (axis === 'z') { m.rotation.x = Math.PI / 2; m.position.set(x, y0 + r, z); }
  else m.position.set(x, y0 + h / 2, z);
  g.add(m); return m;
}
const S = (g: G, mat: string, r: number, x: number, y: number, z: number, sy = 1) => {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), getMat(mat)); m.position.set(x, y, z); m.scale.y = sy; g.add(m); return m;
};
const grp = (f: (g: G) => void) => { const g = new THREE.Group(); f(g); return g; };
const def = (type: string, f: (g: G, p: Params) => void) => registerProp(type, (p) => grp((g) => f(g, p)));

def('box', (g, p) => { const s = p.size ?? [1, 1, 1]; B(g, p.mat ?? 'concrete', s[0], s[1], s[2]); });
def('cylinder', (g, p) => { C(g, p.mat ?? 'concrete', p.r ?? 0.5, p.h ?? 1, 0, 0, 0, 'y', p.seg ?? 16); });
def('column', (g, p) => { C(g, p.mat ?? 'limestone', p.r ?? 0.4, p.h ?? 6, 0, 0, 0, 'y', 16); });

function wheel(g: G, x: number, z: number, r = 0.33, w = 0.25) {
  C(g, 'rubber', r, w, x, 0, z, 'x', 14); C(g, 'steel', r * 0.55, w + 0.02, x, r * 0.45, z, 'x', 10);
}
function sedan(g: G, color: string) {
  B(g, color, 1.8, 0.65, 4.5, 0, 0.3); B(g, color, 1.7, 0.2, 1.1, 0, 0.75, 1.5); // body, bonnet bump
  B(g, 'glass_dark', 1.6, 0.55, 2.3, 0, 0.95, -0.2); B(g, color, 1.6, 0.06, 2.2, 0, 1.5, -0.2);
  B(g, 'lamp', 0.35, 0.12, 0.05, -0.6, 0.65, 2.26); B(g, 'lamp', 0.35, 0.12, 0.05, 0.6, 0.65, 2.26);
  B(g, 'neon_red', 0.35, 0.1, 0.05, -0.6, 0.7, -2.26); B(g, 'neon_red', 0.35, 0.1, 0.05, 0.6, 0.7, -2.26);
  for (const sx of [-0.9, 0.9]) for (const z of [-1.4, 1.4]) wheel(g, sx, z);
}
def('car', (g, p) => sedan(g, p.color ?? '#9aa0a8'));
def('taxi', (g, p) => { sedan(g, p.color ?? '#e8458b'); B(g, 'paint_white', 0.6, 0.18, 0.2, 0, 1.56, -0.2); B(g, 'neon_yellow', 0.5, 0.06, 0.05, 0, 1.62, -0.1); });
def('truck', (g, p) => { // box delivery truck, cargo behind (-z), cab at +z
  B(g, p.cargoMat ?? 'paint_white', 2.5, 2.7, 5.6, 0, 0.9, -1.2);
  B(g, p.color ?? '#2d4f86', 2.4, 1.7, 1.8, 0, 0.7, 2.5); B(g, 'glass_dark', 2.2, 0.8, 0.06, 0, 1.4, 3.41);
  B(g, 'dark_steel', 2.4, 0.4, 7.8, 0, 0.35, 0.3);
  B(g, 'lamp', 0.4, 0.15, 0.05, -0.8, 0.8, 3.42); B(g, 'lamp', 0.4, 0.15, 0.05, 0.8, 0.8, 3.42);
  for (const sx of [-1.15, 1.15]) for (const z of [-3, -1.8, 2.5]) wheel(g, sx, z, 0.5, 0.3);
});
def('motorbike', (g, p) => {
  for (const z of [-0.7, 0.7]) C(g, 'rubber', 0.3, 0.12, 0, 0, z, 'x', 12);
  B(g, p.color ?? '#c0392b', 0.3, 0.3, 0.9, 0, 0.35, 0.1); B(g, 'dark_steel', 0.28, 0.1, 0.7, 0, 0.68, -0.25);
  B(g, 'dark_steel', 0.7, 0.05, 0.05, 0, 1.0, 0.55); B(g, 'steel', 0.06, 0.6, 0.06, 0, 0.4, 0.62); B(g, 'lamp', 0.15, 0.15, 0.1, 0, 0.85, 0.7);
});
def('cart', (g, p) => { // street-food cart
  B(g, p.mat ?? 'steel', 1.6, 0.9, 0.9, 0, 0.5); B(g, 'wood', 1.65, 0.05, 0.95, 0, 1.4);
  for (const sx of [-0.7, 0.7]) B(g, 'steel', 0.05, 1.2, 0.05, sx, 1.4, 0.4);
  const t = B(g, p.canopy ?? 'fabric_stripe', 1.9, 0.05, 1.3, 0, 2.55); t.rotation.x = 0.1;
  for (const sx of [-0.85, 0.85]) C(g, 'rubber', 0.3, 0.08, sx, 0, 0, 'x');
});
def('stall', (g, p) => { // market stall
  const w = p.width ?? 3; B(g, 'wood', w, 0.9, 1.2, 0, 0);
  for (const sx of [-w / 2, w / 2]) B(g, 'steel', 0.06, 2.4, 0.06, sx, 0, 0.55);
  B(g, p.canopy ?? 'fabric_red', w + 0.4, 0.06, 1.8, 0, 2.4, 0.2).rotation.x = 0.12;
});
def('barrier', (g, p) => { // concrete jersey barrier along x, length p.len
  const l = p.len ?? 3; B(g, p.mat ?? 'concrete', l, 0.4, 0.6, 0, 0); B(g, p.mat ?? 'concrete', l, 0.5, 0.3, 0, 0.4);
});
def('bollard', (g, p) => { C(g, p.mat ?? 'paint_yellow', 0.1, 0.9, 0, 0, 0, 'y', 8); });
def('lamppost', (g, p) => {
  const h = p.h ?? 8; C(g, 'dark_steel', 0.1, h, 0, 0, 0, 'y', 8, 0.07); B(g, 'dark_steel', 0.08, 0.08, 2.2, 0, h, 1.0);
  B(g, 'lamp', 0.4, 0.1, 0.8, 0, h - 0.08, 1.9);
});
def('sign', (g, p) => { // gantry/road sign on a post, panel faces +z
  const w = p.w ?? 1.6, h = p.h ?? 0.9, y = p.y ?? 2.4; C(g, 'dark_steel', 0.05, y, 0, 0, 0, 'y', 8);
  B(g, p.mat ?? 'sign_green', w, h, 0.06, 0, y - h * 0.3, 0.06);
});
def('shophouse', (g, p) => { // Bangkok-style row house: p.floors, p.width, p.depth
  const f = p.floors ?? 3, w = p.width ?? 4.5, d = p.depth ?? 12, fh = 3.2, wall = p.mat ?? 'plaster';
  B(g, wall, w, f * fh, d, 0, 0);
  B(g, 'dark_steel', w * 0.8, 2.6, 0.1, 0, 0, d / 2 + 0.03); // ground shutter
  for (let i = 1; i < f; i++) {
    B(g, 'concrete', w + 0.2, 0.25, 0.5, 0, i * fh - 0.1, d / 2 + 0.2); // floor band / balcony
    B(g, 'glass_dark', w * 0.55, 1.5, 0.06, 0, i * fh + 0.6, d / 2 + 0.03);
    B(g, 'dark_steel', w * 0.6, 0.9, 0.06, 0, i * fh + 0.3, d / 2 + 0.45); // balcony grille
  }
  B(g, 'dark_concrete', w + 0.3, 0.4, d + 0.3, 0, f * fh); // roof slab
});
def('awning', (g, p) => {
  const w = p.width ?? 4, dd = p.depth ?? 1.6; const a = B(g, p.mat ?? 'fabric_stripe', w, 0.05, dd, 0, 2.7, dd / 2); a.rotation.x = 0.25;
  for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) B(g, 'steel', 0.04, 2.7, 0.04, sx, 0, dd - 0.1);
});
def('tree', (g, p) => {
  const h = p.h ?? 6; C(g, 'bark', 0.2, h * 0.5, 0, 0, 0, 'y', 8, 0.14);
  S(g, 'leaf', h * 0.3, 0, h * 0.7, 0, 0.9); S(g, 'leaf', h * 0.2, h * 0.15, h * 0.55, 0.1); S(g, 'leaf', h * 0.2, -h * 0.12, h * 0.6, -0.1);
});
def('fence', (g, p) => { // chain-link style along x
  const l = p.len ?? 4, h = p.h ?? 2;
  B(g, 'glass', l, h - 0.1, 0.02, 0, 0.1); B(g, 'dark_steel', l, 0.05, 0.05, 0, h);
  for (let x = 0; x <= l + 1e-6; x += 2) B(g, 'dark_steel', 0.06, h, 0.06, x - l / 2, 0);
});
def('sandbags', (g, p) => {
  const n = p.len ?? 3;
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) B(g, p.mat ?? '#8b7d5a', 0.6, 0.2, 0.35, (i - (n - 1) / 2) * 0.62 + (r % 2) * 0.3, r * 0.2);
});
def('desk', (g, p) => {
  const w = p.w ?? 1.6, d = p.d ?? 0.8; B(g, p.mat ?? 'wood', w, 0.05, d, 0, 0.72);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 'dark_steel', 0.05, 0.72, 0.05, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05));
});
def('door', (g, p) => { // frame + leaf in XY plane, bottom at floor
  const w = p.w ?? 1.0, h = p.h ?? 2.1;
  B(g, 'dark_steel', w + 0.2, 0.1, 0.2, 0, h); for (const s of [-1, 1]) B(g, 'dark_steel', 0.1, h, 0.2, s * (w / 2 + 0.05), 0);
  B(g, p.mat ?? 'paint_grey', w, h, 0.06, 0, 0);
  if (p.keypad) { B(g, 'dark_steel', 0.14, 0.2, 0.04, w / 2 + 0.3, 1.2, 0.1); B(g, 'neon_cyan', 0.08, 0.04, 0.02, w / 2 + 0.3, 1.3, 0.13); }
});
def('cctv', (g) => { // wall/ceiling dome camera, faces +z
  B(g, 'dark_steel', 0.12, 0.12, 0.3, 0, 0, 0); B(g, 'paint_white', 0.14, 0.14, 0.3, 0, 0, 0.3);
  B(g, 'glass_dark', 0.08, 0.08, 0.02, 0, 0.03, 0.46); B(g, 'neon_red', 0.02, 0.02, 0.02, 0.05, 0.12, 0.3);
});
def('pier', (g, p) => { // wooden pier along z
  const l = p.len ?? 12, w = p.width ?? 3;
  B(g, 'wood', w, 0.2, l, 0, 0.8);
  for (let z = -l / 2; z <= l / 2 + 1e-6; z += 3) for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) C(g, 'dark_wood', 0.12, 2.4, sx, -1.2, z, 'y', 8);
});
def('boat', (g, p) => { // longtail-ish river boat, bow +z
  const l = p.len ?? 8, w = p.width ?? 2.2;
  B(g, p.color ?? '#7a4a2a', w, 0.9, l, 0, -0.1); const bow = new THREE.Mesh(new THREE.ConeGeometry(w / 2 * 1.42, 3, 4), getMat(p.color ?? '#7a4a2a'));
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.6); bow.position.set(0, 0.35, l / 2 + 1.5); g.add(bow);
  B(g, 'paint_white', w * 0.8, 0.12, l * 0.6, 0, 1.55, -0.5);
  for (const sx of [-1, 1]) for (const z of [-2.5, 0.5]) B(g, 'steel', 0.05, 0.65, 0.05, sx * w * 0.38, 0.9, z);
});
def('suitcase', (g, p) => { B(g, p.mat ?? 'steel', 0.5, 0.35, 0.22, 0, 0); B(g, 'dark_steel', 0.1, 0.03, 0.04, 0, 0.35); });
def('crate', (g, p) => { const s = p.size ?? 1; B(g, p.mat ?? 'wood', s, s, s, 0, 0); });
def('bench', (g, p) => { const l = p.len ?? 1.8; B(g, 'wood', l, 0.06, 0.45, 0, 0.45); B(g, 'wood', l, 0.4, 0.05, 0, 0.5, -0.2); for (const s of [-1, 1]) B(g, 'dark_steel', 0.05, 0.45, 0.4, s * (l / 2 - 0.1), 0); });
