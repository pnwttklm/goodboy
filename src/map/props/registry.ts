import * as THREE from 'three';
import type { Params } from '../types';
import { getMat } from '../style';

export type PropFactory = (params: Params) => THREE.Object3D;
const registry = new Map<string, PropFactory>();

/** Register (or override, e.g. with a Tripo GLB loader result) a prop type. */
export function registerProp(type: string, factory: PropFactory) { registry.set(type, factory); }
export const propTypes = () => [...registry.keys()];

export function createProp(type: string, params: Params = {}): THREE.Object3D {
  const f = registry.get(type);
  if (!f) {
    console.warn(`[props] unknown prop type "${type}"`);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), getMat('magenta'));
    m.position.y = 0.5;
    const g = new THREE.Group(); g.add(m); return g;
  }
  return f(params);
}
