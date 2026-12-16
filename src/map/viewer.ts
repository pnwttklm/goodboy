import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildScene } from './build';
import { applyStyle } from './style';
import { SCENE_IDS } from './scenes';
import type { MapHandle, NavTag } from './types';

type Mode = 'orbit' | 'dog' | 'krit' | 'top' | 'cctv';
const EYE: Partial<Record<Mode, number>> = { dog: 0.45, krit: 1.75 };
const NAV_COL: Record<NavTag, number> = { krit: 0x3b82f6, dog: 0xf59e0b, both: 0x22c55e, swim: 0x06b6d4 };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI;

let handle: MapHandle | null = null;
let mode: Mode = 'orbit';
let cctvIdx = -1;
let showNav = false, showAnch = false;
let navGroup: THREE.Group | null = null;
let yaw = 0, pitch = 0;
const keys = new Set<string>();
const bounds = new THREE.Box3();
let fps = 0, frames = 0, tPrev = performance.now(), tFps = tPrev;

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function buildNav() {
  if (navGroup) {
    scene.remove(navGroup);
    navGroup.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
    navGroup = null;
  }
  if (!handle || !showNav) return;
  navGroup = new THREE.Group();
  for (const n of handle.navRegions) {
    const { x0, z0, x1, z1 } = n.rect;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color: NAV_COL[n.tag], transparent: true, opacity: 0.6, depthWrite: false, fog: false, toneMapped: false }));
    m.renderOrder = 2;
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, n.y + 0.06, (z0 + z1) / 2);
    navGroup.add(m);
  }
  scene.add(navGroup);
}

const labelsEl = $('labels');
function buildLabels() {
  labelsEl.innerHTML = '';
  if (!handle || !showAnch) return;
  for (const [name, p] of Object.entries(handle.anchors)) {
    const d = document.createElement('div'); d.textContent = name; d.dataset.name = name;
    d.title = handle.def.anchors.find((a) => a.name === name)?.note ?? '';
    labelsEl.appendChild(d); void p;
  }
}
const _v = new THREE.Vector3();
function updateLabels() {
  if (!handle || !showAnch) return;
  for (const d of Array.from(labelsEl.children) as HTMLElement[]) {
    _v.copy(handle.anchors[d.dataset.name!]).project(camera);
    const vis = _v.z < 1 && _v.z > -1;
    d.style.display = vis ? '' : 'none';
    d.style.left = `${(_v.x * 0.5 + 0.5) * innerWidth}px`; d.style.top = `${(-_v.y * 0.5 + 0.5) * innerHeight}px`;
  }
}

function syncButtons() {
  document.querySelectorAll<HTMLButtonElement>('#cams button').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
  $('nav').classList.toggle('on', showNav); $('anch').classList.toggle('on', showAnch);
}

/** Overview modes (orbit/top): hide roofs (userData.roof or object name 'roof*'), add fill light, push fog out. */
let fill: THREE.Light[] = [];
let fogSaved: { near: number; far: number } | null = null;
function setOverview(on: boolean) {
  fill.forEach((l) => scene.remove(l)); fill = [];
  const fog = scene.fog as THREE.Fog | null;
  if (fog) {
    if (on && !fogSaved) fogSaved = { near: fog.near, far: fog.far };
    if (on) { fog.near = 1e4; fog.far = 2e4; }
    else if (fogSaved) { fog.near = fogSaved.near; fog.far = fogSaved.far; fogSaved = null; }
  }
  if (on) { fill = [new THREE.AmbientLight('#ffffff', 0.25), new THREE.HemisphereLight('#dfe8ff', '#8a8f99', 0.6)]; scene.add(...fill); }
  handle?.root.traverse((o) => { if (o.userData.roof || /^roof/.test(o.name)) o.visible = !on; });
  for (const [k, o] of Object.entries(handle?.objects ?? {})) if (/^roof/.test(k)) o.visible = !on;
}

function setCamera(m: Mode) {
  if (!handle) return;
  if (document.pointerLockElement) document.exitPointerLock();
  const want = m === 'dog' || m === 'krit' ? m : undefined;
  const spawn = (want && handle.spawns.find((x) => x.who === want)) || handle.spawns[0];
  const sp = spawn?.pos ?? [bounds.getCenter(_v).x, 0, bounds.getCenter(_v).z];
  const c = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
  camera.up.set(0, 1, 0);
  if (m === 'cctv') {
    const cams = handle.cameras.filter((x) => x.name.startsWith('cctv')).concat(handle.cameras.filter((x) => !x.name.startsWith('cctv')));
    if (!cams.length) { console.warn('[viewer] scene has no cameras'); return; }
    cctvIdx = (mode === 'cctv' ? cctvIdx + 1 : 0) % cams.length;
    const k = cams[cctvIdx];
    camera.position.set(...k.pos); camera.lookAt(...k.target); camera.fov = k.fov ?? 60; camera.updateProjectionMatrix();
    controls.enabled = false;
    $('perf').dataset.cam = k.name;
  } else if (m === 'orbit' || m === 'top') {
    camera.fov = 60; camera.updateProjectionMatrix();
    const span = Math.max(size.x, size.z, 20);
    if (m === 'top') { camera.position.set(c.x, (span / 2) / Math.tan(THREE.MathUtils.degToRad(30)) * 1.05, c.z + 0.01); }
    else camera.position.set(c.x + span * 0.6, span * 0.45, c.z + span * 0.6);
    controls.target.set(c.x, 0, c.z); controls.enabled = true; controls.update();
  } else {
    camera.fov = 75; camera.updateProjectionMatrix();
    camera.position.set(sp[0], EYE[m]!, sp[2]);
    yaw = (spawn?.rot ?? 0) + Math.PI; pitch = 0; controls.enabled = false;
  }
  setOverview(m === 'orbit' || m === 'top');
  mode = m;
  if (m !== 'cctv') $('perf').dataset.cam = '';
  syncButtons();
}

async function load(id: string) {
  setOverview(false);
  handle?.dispose();
  handle = null;
  handle = await buildScene(id, scene);
  bounds.setFromObject(handle.root);
  if (bounds.isEmpty()) bounds.set(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 5, 20));
  fogSaved = null; fill = [];
  applyStyle(renderer, scene, handle.preset, bounds.getCenter(new THREE.Vector3()));
  ($('scene') as HTMLSelectElement).value = id;
  buildNav(); buildLabels();
  mode = 'orbit'; setCamera('orbit');
  history.replaceState(null, '', `?scene=${id}`);
}

function toggleNav() { showNav = !showNav; buildNav(); syncButtons(); }
function toggleAnchors() { showAnch = !showAnch; buildLabels(); syncButtons(); }

function info() {
  const r = renderer.info.render;
  return { id: handle?.id, mode, fps: Math.round(fps), drawCalls: r.calls, triangles: r.triangles, anchors: Object.keys(handle?.anchors ?? {}).length, navRegions: handle?.navRegions.length ?? 0, colliders: handle?.colliders.length ?? 0 };
}

// ---- UI ----
const sel = $('scene') as HTMLSelectElement;
SCENE_IDS.forEach((s) => sel.add(new Option(s, s)));
sel.onchange = () => load(sel.value);
const MODES: [Mode, string][] = [['orbit', '1 Orbit'], ['dog', '2 Dog'], ['krit', '3 Krit'], ['top', '4 Top'], ['cctv', '5 CCTV']];
for (const [m, label] of MODES) {
  const b = document.createElement('button'); b.textContent = label; b.dataset.mode = m; b.onclick = () => setCamera(m); $('cams').appendChild(b);
}
$('nav').onclick = toggleNav; $('anch').onclick = toggleAnchors;

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); keys.add(k);
  const n = Number(k);
  if (n >= 1 && n <= 5) setCamera(MODES[n - 1][0]);
  else if (k === 'c') setCamera('cctv');
  else if (k === 'n') toggleNav();
  else if (k === 'l') toggleAnchors();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('click', () => { if (EYE[mode]) renderer.domElement.requestPointerLock(); });
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || !EYE[mode]) return;
  yaw -= e.movementX * 0.002; pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.002, -1.4, 1.4);
});

function walk(dt: number) {
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const sp = (keys.has('shift') ? 2.5 : 1) * (mode === 'dog' ? 4 : 2.5) * dt;
  const f = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), r = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
  camera.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * r) * sp;
  camera.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * r) * sp;
  camera.position.y = EYE[mode]!;
}

renderer.setAnimationLoop(() => {
  const t = performance.now(), dt = Math.min((t - tPrev) / 1000, 0.1); tPrev = t;
  if (EYE[mode]) walk(dt); else if (controls.enabled) controls.update();
  renderer.render(scene, camera);
  updateLabels();
  frames++;
  if (t - tFps > 500) {
    fps = (frames * 1000) / (t - tFps); frames = 0; tFps = t;
    const i = info(), cc = $('perf').dataset.cam;
    $('perf').textContent = `${i.id ?? '-'} | ${mode}${cc ? ' ' + cc : ''}\nFPS ${i.fps}  calls ${i.drawCalls}  tris ${i.triangles.toLocaleString()}`;
  }
});

(window as any).__map = {
  load, setCamera: (m: Mode) => setCamera(m), toggleNav, renderer, renderOnce: () => renderer.render(scene, camera), toggleAnchors, info,
  anchorNames: () => Object.keys(handle?.anchors ?? {}),
  get handle() { return handle; },
};

const q = new URLSearchParams(location.search);
load(q.get('scene') && (SCENE_IDS as readonly string[]).includes(q.get('scene')!) ? q.get('scene')! : SCENE_IDS[0]).then(() => {
  const c = q.get('cam') as Mode | null;
  if (c && MODES.some(([m]) => m === c)) setCamera(c);
  if (q.has('nav')) toggleNav();
  if (q.has('anchors')) toggleAnchors();
});
