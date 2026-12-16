import * as THREE from 'three';
import { boxGeo, getMat } from '../style';
import { registerProp } from './registry';

type G = THREE.Group;
function B(g: G, mat: string, w: number, h: number, d: number, x = 0, y0 = 0, z = 0) {
  const m = new THREE.Mesh(boxGeo(w, h, d, 3), getMat(mat)); m.position.set(x, y0 + h / 2, z); g.add(m); return m;
}
function Cyl(g: G, mat: string, rBot: number, rTop: number, h: number, x: number, y0: number, z: number, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), getMat(mat)); m.position.set(x, y0 + h / 2, z); g.add(m); return m;
}
const mk = (type: string, f: (g: G, p: Record<string, any>) => void) =>
  registerProp(type, (p) => { const g = new THREE.Group(); f(g, p); return g; });

/** Queue rail along x (centred), len m, post every 2 m, rope + top bar. */
mk('river_rail', (g, p) => {
  const l = p.len ?? 16, h = 1.0;
  for (let x = -l / 2; x <= l / 2 + 1e-6; x += 2) { Cyl(g, 'steel', 0.06, 0.05, h, x, 0, 0, 8); Cyl(g, 'steel', 0.12, 0.12, 0.04, x, 0, 0, 8); }
  B(g, 'steel', l, 0.05, 0.05, 0, h - 0.05); B(g, 'paint_red', l, 0.04, 0.03, 0, 0.55);
});

/** Ticket booth, front (window) faces +z. */
mk('river_booth', (g) => {
  B(g, 'plaster', 3, 2.6, 2.4, 0, 0); B(g, 'glass_dark', 1.6, 0.9, 0.06, 0, 1.3, 1.21); B(g, 'wood', 2.0, 0.08, 0.5, 0, 1.2, 1.4);
  B(g, 'fabric_red', 3.6, 0.08, 1.8, 0, 2.7, 0.6).rotation.x = 0.1; B(g, 'dark_concrete', 3.2, 0.2, 2.6, 0, 2.6);
  B(g, 'paint_white', 1.8, 0.4, 0.06, 0, 2.15, 1.22); B(g, 'neon_red', 1.6, 0.1, 0.04, 0, 2.3, 1.26);
});

/** Gangway along x, rises toward +x by p.rise over p.len. Origin at mid-point of the deck surface. */
mk('river_gangway', (g, p) => {
  const l = p.len ?? 8, w = p.width ?? 3, rise = p.rise ?? 1, a = Math.atan2(rise, l), len = Math.hypot(l, rise);
  const t = new THREE.Group(); t.rotation.z = a; g.add(t);
  B(t, 'steel', len, 0.12, w, 0, -0.12);
  for (let s = -len / 2; s <= len / 2; s += 0.6) B(t, 'dark_steel', 0.06, 0.03, w - 0.1, s, 0);
  for (const sz of [-1, 1]) {
    B(t, 'steel', len, 0.05, 0.05, 0, 0.95, sz * (w / 2 - 0.05)); B(t, 'steel', len, 0.04, 0.04, 0, 0.5, sz * (w / 2 - 0.05));
    for (let s = -len / 2; s <= len / 2 + 1e-6; s += len / 4) B(t, 'steel', 0.05, 1.0, 0.05, s, 0, sz * (w / 2 - 0.05));
  }
});

/** Short steel ladder down to the water. */
mk('river_ladder', (g) => {
  for (const z of [-0.25, 0.25]) B(g, 'steel', 0.05, 1.8, 0.05, 0, -1.2, z);
  for (let y = -1.1; y < 0.6; y += 0.3) B(g, 'steel', 0.05, 0.04, 0.5, 0, y, 0);
});

/** Ferry. Origin hull centre, +z bow, waterline y=0, deck top y=1.0, hull 5.4 x 24. East (+x) rail open at z[-1.5,1.5]. */
mk('river_boat', (g, p) => {
  const hull = p.color ?? '#e9e4d2', W = 5.4, L = 24;
  B(g, hull, W, 1.4, L, 0, -0.5); B(g, 'paint_white', W + 0.02, 0.2, L + 0.02, 0, 0.5); B(g, 'paint_red', W + 0.03, 0.12, L + 0.03, 0, -0.1);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(W / 2 * 1.42, 3, 4), getMat(hull));
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.28); bow.position.set(0, 0.2, L / 2 + 1.5); g.add(bow);
  B(g, 'wood', W - 0.2, 0.1, L - 0.2, 0, 0.9); // deck top = 1.0
  const rail = (x: number, z0: number, z1: number) => {
    const l = z1 - z0; B(g, 'steel', 0.05, 0.05, l, x, 1.95, (z0 + z1) / 2); B(g, 'steel', 0.04, 0.04, l, x, 1.5, (z0 + z1) / 2);
    for (let z = z0; z <= z1 + 1e-6; z += 3) B(g, 'steel', 0.05, 1.0, 0.05, x, 1.0, z);
  };
  const x = W / 2 - 0.15;
  rail(-x, -12, 12); rail(x, -12, -1.5); rail(x, 1.5, 12);
  for (const z of [-12, 12]) { B(g, 'steel', W - 0.3, 0.05, 0.05, 0, 1.95, z); B(g, 'steel', W - 0.3, 0.04, 0.04, 0, 1.5, z); }
  for (const sx of [-2.3, 2.3]) for (const z of [-8, -2, 4]) B(g, 'steel', 0.08, 2.6, 0.08, sx, 1.0, z); // canopy
  B(g, 'fabric_blue', W + 0.3, 0.1, 13, 0, 3.6, -2);
  B(g, 'dark_steel', 1.4, 1.0, 0.6, 0, 1.0, -11.4); B(g, 'screen', 0.5, 0.02, 0.3, 0, 2.0, -11.3); // helm
  B(g, 'paint_white', 0.4, 0.4, 0.15, -x + 0.1, 1.2, 8); B(g, 'lamp', 0.3, 0.2, 0.3, 0, 3.4, 11.5);
  // Boat-LOCAL deck collider/nav data (same shape as ColliderDef/NavRegionDef; types.ts has no parenting).
  // Gameplay should apply boat.position/rotation to these when the boat moves; the scene's world-space
  // copies are only valid for the docked state at (62.7,0,0).
  g.userData.colliders = [
    { kind: 'box', pos: [-2.55, 1.5, 0], size: [0.1, 1, 24], tag: 'boat' },
    { kind: 'box', pos: [2.55, 1.5, -6.75], size: [0.1, 1, 10.5], tag: 'boat' },
    { kind: 'box', pos: [2.55, 1.5, 6.75], size: [0.1, 1, 10.5], tag: 'boat' },
    { kind: 'box', pos: [0, 1.5, -12], size: [5.4, 1, 0.1], tag: 'boat' },
    { kind: 'box', pos: [0, 1.5, 12], size: [5.4, 1, 0.1], tag: 'boat' },
    { kind: 'box', pos: [0, 1.5, -11.4], size: [1.4, 1, 0.6], tag: 'boat' },
  ];
  g.userData.nav = [{ tag: 'both', rect: { x0: -2.2, z0: -11, x1: 2.2, z1: 11 }, y: 1.0 }];
});

/** Flat roof slab (top at origin y); name it roof_* via params.name so the viewer top view hides it. */
mk('river_roof', (g, p) => {
  g.name = p.name ?? 'roof'; g.userData.roof = true;
  B(g, p.mat ?? 'paint_red', p.w ?? 20, 0.4, p.d ?? 14, 0, -0.4);
});

/** Distant low-detail skyline in WORLD coords (place prop at origin): Wat Arun, Grand Palace, low-rise rows. */
mk('river_skyline', (g) => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const prang = (x: number, z: number, h: number, mat: string) => {
    const w = h * 0.3;
    B(g, mat, w, h * 0.35, w, x, 0, z); B(g, mat, w * 0.75, h * 0.22, w * 0.75, x, h * 0.35, z);
    B(g, mat, w * 0.5, h * 0.18, w * 0.5, x, h * 0.57, z); Cyl(g, mat, w * 0.22, 0.2, h * 0.25, x, h * 0.75, z, 6);
  };
  // Wat Arun (-150,0,140)
  B(g, 'limestone', 60, 5, 60, -150, 0, 140);
  prang(-150, 140, 70, 'limestone');
  for (const [dx, dz] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) prang(-150 + dx, 140 + dz, 36, 'limestone');
  // Grand Palace (160,0,-80)
  for (let i = 0; i < 4; i++) {
    const x = 150 + i * 12, z = -88 + (i % 2) * 16;
    B(g, 'plaster', 10, 9, 22, x, 0, z); B(g, 'paint_red', 12, 1.5, 24, x, 9, z); B(g, 'paint_red', 8, 1.5, 20, x, 10.5, z);
    Cyl(g, 'neon_yellow', 0.1, 0.5, 5, x, 12, z, 6);
  }
  Cyl(g, 'neon_yellow', 5, 0.3, 40, 175, 0, -95, 8);
  for (const [x, z] of [[160, -60], [180, -70], [170, -105]]) prang(x, z, 38, 'paint_white');
  // low-rise rows: north/south (|z|>125) and east/west (|x|>155)
  const block = (x: number, z: number) => {
    const h = 8 + rnd() * 30, w = 8 + rnd() * 14;
    B(g, rnd() > 0.5 ? 'plaster' : 'dark_concrete', w, h, w, x, 0, z);
    if (rnd() > 0.7) B(g, 'glass_dark', w * 0.9, 0.8, w + 0.1, x, h * 0.6, z);
  };
  for (let i = 0; i < 24; i++) { const x = -300 + rnd() * 600; block(x, 130 + rnd() * 25); block(x, -135 - rnd() * 25); }
  for (let i = 0; i < 16; i++) { const z = -120 + rnd() * 240; block(165 + rnd() * 50, z); block(-165 - rnd() * 50, z); }
});
