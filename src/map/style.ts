import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------- procedural textures ----------
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function speckle(g: CanvasRenderingContext2D, r: () => number, size: number, n: number, light: number, dark: number, maxA = 0.25) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? dark : light;
    g.fillStyle = `rgba(${v},${v},${v},${r() * maxA})`;
    const s = 1 + r() * 2;
    g.fillRect(r() * size, r() * size, s, s);
  }
}

function noiseTex(base: string, n = 6000, seed = 1) {
  return canvasTex(256, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); speckle(g, r, 256, n, 255, 0); }, seed);
}

function tilesTex(base: string, grout: string, cells = 4) {
  return canvasTex(256, (g, r) => {
    g.fillStyle = grout; g.fillRect(0, 0, 256, 256);
    const s = 256 / cells;
    for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
      const v = 0.92 + r() * 0.08;
      g.fillStyle = base; g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      g.fillStyle = `rgba(0,0,0,${(1 - v) * 1.5})`; g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }, 7);
}

function brushedTex() {
  return canvasTex(256, (g, r) => {
    g.fillStyle = '#b8bcc2'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { const v = r() < 0.5 ? 255 : 60; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.12})`; g.fillRect(0, r() * 256, 256, 1); }
  }, 3);
}

function woodTex(base: string) {
  return canvasTex(256, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(30,15,5,${r() * 0.18})`; g.fillRect(r() * 256, 0, 1 + r() * 2, 256); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 1.5);
  }, 5);
}

function brickTex() {
  return canvasTex(256, (g, r) => {
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const o = (y % 2) * 16;
      g.fillStyle = `rgb(${150 + r() * 40},${70 + r() * 20},${55 + r() * 15})`;
      g.fillRect(x * 32 + o + 1, y * 16 + 1, 30, 14);
    }
  }, 11);
}

function waterNormal() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, img = g.createImageData(N, N);
  const h = (x: number, y: number) => {
    const a = (x / N) * Math.PI * 2, b = (y / N) * Math.PI * 2;
    return Math.sin(a * 3 + Math.sin(b * 2)) * 0.5 + Math.sin(b * 5 + a * 2) * 0.3 + Math.sin((a + b) * 7) * 0.15;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), k = 2.2;
    const l = Math.hypot(dx * k, dy * k, 1), i = (y * N + x) * 4;
    img.data[i] = (-dx * k / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy * k / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  return t;
}

function stripeTex(a: string, b: string) {
  return canvasTex(128, (g) => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, 128); }, 2);
}

// ---------- material library ----------
type M = THREE.MeshStandardMaterial;
const std = (color: string, rough: number, metal = 0, map?: THREE.Texture, extra: Partial<M> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map: map ?? null, ...extra });

const paint = (c: string) => () => std(c, 0.45, 0.1);

const LIB: Record<string, () => THREE.Material> = {
  asphalt: () => std('#8a8a8c', 0.92, 0, noiseTex('#3a3a3d', 9000, 21)),
  wet_asphalt: () => std('#8a8a8c', 0.25, 0.1, noiseTex('#2c2d31', 5000, 22)),
  concrete: () => std('#ffffff', 0.85, 0, noiseTex('#a7a7a3', 5000, 23)),
  dark_concrete: () => std('#ffffff', 0.9, 0, noiseTex('#6f6f6d', 5000, 24)),
  tiles: () => std('#ffffff', 0.35, 0.02, tilesTex('#d9d6cf', '#8f8c85')),
  dark_tiles: () => std('#ffffff', 0.3, 0.05, tilesTex('#4a4d52', '#2a2c30')),
  limestone: () => std('#ffffff', 0.4, 0.02, noiseTex('#d8cfba', 2500, 25)),
  brick: () => std('#ffffff', 0.85, 0, brickTex()),
  plaster: () => std('#ffffff', 0.9, 0, noiseTex('#d9cdb4', 2500, 26)),
  plaster_teal: () => std('#ffffff', 0.9, 0, noiseTex('#6f9d98', 2500, 27)),
  plaster_pink: () => std('#ffffff', 0.9, 0, noiseTex('#d49a9a', 2500, 28)),
  hospital_wall: () => std('#ffffff', 0.8, 0, noiseTex('#cfd8d6', 1500, 29)),
  wood: () => std('#ffffff', 0.7, 0, woodTex('#8a5f3a')),
  dark_wood: () => std('#ffffff', 0.65, 0, woodTex('#4d3220')),
  steel: () => std('#ffffff', 0.35, 0.9, brushedTex()),
  dark_steel: () => std('#2e3135', 0.4, 0.85),
  rubber: () => std('#17181a', 0.95),
  glass: () => new THREE.MeshPhysicalMaterial({ color: '#9fc4d4', roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.35, envMapIntensity: 1.5, side: THREE.DoubleSide, userData: { noShadow: true } }),
  glass_dark: () => new THREE.MeshPhysicalMaterial({ color: '#1c2a33', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.7, envMapIntensity: 1.5, userData: { noShadow: true } }),
  water: () => new THREE.MeshPhysicalMaterial({ color: '#0f3a44', roughness: 0.12, metalness: 0.35, normalMap: waterNormal(), normalScale: new THREE.Vector2(1.4, 1.4), clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.95, envMapIntensity: 3.2, userData: { noShadow: true } }),
  grass: () => std('#ffffff', 1, 0, noiseTex('#4d6b3a', 9000, 31)),
  leaf: () => std('#3f6a35', 0.9),
  bark: () => std('#4a3a2c', 0.95),
  road_line: () => std('#e8e8e0', 0.7),
  road_yellow: () => std('#e0b52a', 0.7),
  hazard: () => std('#ffffff', 0.6, 0, stripeTex('#e8c020', '#202020')),
  paint_white: paint('#e9eaec'), paint_black: paint('#1b1c1e'), paint_red: paint('#a62a28'), paint_blue: paint('#274c8c'),
  paint_green: paint('#2f6b45'), paint_yellow: paint('#e2b52c'), paint_pink: paint('#d9578f'), paint_grey: paint('#7c8087'),
  sign_green: () => std('#0f6b3c', 0.5, 0.1, undefined, { emissive: new THREE.Color('#031a0d') }),
  fabric_red: () => std('#a8302c', 1), fabric_blue: () => std('#2d4f86', 1), fabric_stripe: () => std('#ffffff', 1, 0, stripeTex('#c8302c', '#f1ece0')),
  tarp: () => std('#3f6aa3', 0.9),
  lamp: () => std('#fff1c8', 0.4, 0, undefined, { emissive: new THREE.Color('#ffd98a'), emissiveIntensity: 2.5 }),
  neon_pink: () => std('#ff3d9a', 0.4, 0, undefined, { emissive: new THREE.Color('#ff2a8a'), emissiveIntensity: 3 }),
  neon_cyan: () => std('#38e8ff', 0.4, 0, undefined, { emissive: new THREE.Color('#20d8ff'), emissiveIntensity: 3 }),
  neon_red: () => std('#ff3030', 0.4, 0, undefined, { emissive: new THREE.Color('#ff1010'), emissiveIntensity: 3 }),
  neon_yellow: () => std('#ffd23a', 0.4, 0, undefined, { emissive: new THREE.Color('#ffc010'), emissiveIntensity: 3 }),
  screen: () => std('#101820', 0.2, 0, undefined, { emissive: new THREE.Color('#3aa0ff'), emissiveIntensity: 1.2 }),
  magenta: () => new THREE.MeshBasicMaterial({ color: '#ff00ff' }),
};

const cache = new Map<string, THREE.Material>();
/** Material by library key, or '#rrggbb' for a plain painted colour. Cached & shared (don't dispose). */
export function getMat(key: string): THREE.Material {
  let m = cache.get(key);
  if (m) return m;
  if (key.startsWith('#')) m = std(key, 0.5, 0.05);
  else if (LIB[key]) m = LIB[key]();
  else { console.warn(`[style] unknown material "${key}"`); m = LIB.magenta(); }
  cache.set(key, m);
  return m;
}
export const materialKeys = () => Object.keys(LIB);

/** Box with UVs scaled to world metres (tile = metres per texture repeat) so textures don't stretch. */
export function boxGeo(w: number, h: number, d: number, tile = 3) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, (uv.getX(k) * dims[f][0]) / tile, (uv.getY(k) * dims[f][1]) / tile);
  }
  return g;
}

// ---------- lighting presets ----------
interface Preset {
  top: string; bottom: string; fog: string; fogNear: number; fogFar: number;
  sun: string; sunI: number; sunDir: [number, number, number]; env: number; exposure: number; hemi: number; shadow: number;
}
export const PRESETS: Record<string, Preset> = {
  airport: { top: '#5f9fdc', bottom: '#d6e6f2', fog: '#cfe0ee', fogNear: 120, fogFar: 520, sun: '#fff3dc', sunI: 3.4, sunDir: [60, 100, 40], env: 0.7, exposure: 1.0, hemi: 0.3, shadow: 130 },
  yaowarat: { top: '#38284f', bottom: '#e8905a', fog: '#b4694f', fogNear: 30, fogFar: 200, sun: '#ff9a5a', sunI: 1.8, sunDir: [-50, 28, 30], env: 0.4, exposure: 1.0, hemi: 0.25, shadow: 80 },
  river: { top: '#4f4373', bottom: '#f4b36a', fog: '#c98f78', fogNear: 150, fogFar: 900, sun: '#ffb966', sunI: 2.6, sunDir: [-80, 22, -30], env: 0.45, exposure: 1.0, hemi: 0.25, shadow: 130 },
  hospital: { top: '#0a1226', bottom: '#2a3b5c', fog: '#1a263d', fogNear: 40, fogFar: 220, sun: '#8fb0ff', sunI: 1.6, sunDir: [30, 70, -40], env: 0.45, exposure: 1.3, hemi: 0.9, shadow: 70 },
};

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function gradient(top: string, bottom: string) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Applies renderer settings + scene background/fog/env + one shadow-casting sun. Returns the sun. */
export function applyStyle(renderer: THREE.WebGLRenderer, scene: THREE.Scene, presetKey: string, center = new THREE.Vector3()): THREE.DirectionalLight {
  const p = PRESETS[presetKey] ?? (console.warn(`[style] unknown preset "${presetKey}"`), PRESETS.airport);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = p.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let env = envCache.get(renderer);
  if (!env) { env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; envCache.set(renderer, env); }
  scene.environment = env;
  scene.environmentIntensity = p.env;
  if (scene.background instanceof THREE.Texture) scene.background.dispose();
  scene.background = gradient(p.top, p.bottom);
  scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);

  for (const o of [...scene.children]) if (o.userData.styleLight) { scene.remove(o); (o as THREE.DirectionalLight).dispose?.(); }
  const sun = new THREE.DirectionalLight(p.sun, p.sunI);
  sun.userData.styleLight = sun.target.userData.styleLight = true;
  const dir = new THREE.Vector3(...p.sunDir).normalize();
  sun.position.copy(center).addScaledVector(dir, 250);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = p.shadow, cam = sun.shadow.camera;
  cam.left = -s; cam.right = s; cam.top = s; cam.bottom = -s; cam.near = 10; cam.far = 600;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const hemi = new THREE.HemisphereLight(p.top, p.bottom, p.hemi);
  hemi.userData.styleLight = true;
  scene.add(sun, sun.target, hemi);
  return sun;
}
