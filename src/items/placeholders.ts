import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadModel } from '../assets/loadModel';

const P = { body: [0x5e6b3a, 0.65, 0], fabric: [0x8c7a55, 0.9, 0], rubber: [0x2b2b2b, 0.7, 0.1], metal: [0x9a9a94, 0.4, 0.85], accent: [0xb22222, 0.8, 0], led: [0xe8601c, 0.4, 0] } as const;
type K = keyof typeof P;
const part = (g: THREE.BufferGeometry, k: K, x = 0, y = 0, z = 0) => {
  const [c, r, m] = P[k];
  const mat = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  if (k === 'led') { mat.emissive.setHex(c); mat.emissiveIntensity = 1.2; }
  const me = new THREE.Mesh(g, mat);
  me.position.set(x, y, z);
  return me;
};
const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const C = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 12);
const S = (r: number) => new THREE.SphereGeometry(r, 12, 8);

const BUILD: Record<string, () => THREE.Mesh[]> = {
  'decoy-drone': () => [part(B(0.2, 0.08, 0.2), 'body'), part(C(0.07, 0.02), 'rubber', 0.12, 0.06, 0.12), part(C(0.07, 0.02), 'rubber', -0.12, 0.06, -0.12), part(S(0.03), 'led', 0, 0.07, 0)],
  'chili-bomb': () => [part(S(0.11), 'accent'), part(C(0.03, 0.06), 'rubber', 0, 0.12, 0), part(S(0.025), 'led', 0.08, 0.05, 0.08)],
  'tesla-coil': () => [part(C(0.09, 0.1), 'body'), part(C(0.03, 0.14), 'metal', 0, 0.12, 0), part(S(0.05), 'led', 0, 0.22, 0)],
  'smoke-canister': () => [part(C(0.08, 0.22), 'body'), part(C(0.05, 0.04), 'metal', 0, 0.13, 0), part(C(0.082, 0.03), 'led', 0, 0.04, 0)],
  'firecracker-string': () => [part(C(0.025, 0.2), 'accent', -0.1, 0, 0), part(C(0.025, 0.2), 'accent', 0, 0, 0), part(C(0.025, 0.2), 'accent', 0.1, 0, 0), part(B(0.3, 0.02, 0.02), 'fabric', 0, 0.1, 0)],
  'rocket-harness': () => [part(B(0.26, 0.05, 0.14), 'fabric'), part(C(0.05, 0.2), 'metal', 0, 0.08, 0), part(S(0.04), 'led', 0, 0.2, 0)].map((m, i) => (i === 1 && m.rotateZ(Math.PI / 2), m)),
  'transistor-radio': () => [part(B(0.24, 0.16, 0.08), 'body'), part(C(0.045, 0.02), 'rubber', -0.05, 0, 0.045), part(S(0.015), 'led', 0.07, 0.05, 0.045)].map((m, i) => (i === 1 && m.rotateX(Math.PI / 2), m)),
  'silent-pads': () => [part(B(0.1, 0.06, 0.18), 'rubber', -0.07, 0, 0), part(B(0.1, 0.06, 0.18), 'rubber', 0.07, 0, 0), part(B(0.04, 0.02, 0.04), 'led', 0, 0.04, 0)],
};

export function makeItemMesh(id: string): THREE.Group {
  const g = new THREE.Group();
  g.add(...(BUILD[id]?.() ?? [part(B(0.15, 0.15, 0.15), 'body')]));
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  const target = Math.max(size.x, size.y, size.z) || 0.2;
  loadModel(id).then((src) => {
    if (!src) return;
    const m = skClone(src) as THREE.Object3D; // cached model is shared: clone per spawn
    const box = new THREE.Box3().setFromObject(m);
    if (box.isEmpty()) return;
    const s = box.getSize(new THREE.Vector3());
    m.scale.multiplyScalar(target / (Math.max(s.x, s.y, s.z) || 1));
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    m.position.sub(c);
    g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    g.clear();
    g.add(m);
  }).catch(() => {});
  return g;
}
