import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group | null>>();

export function loadModel(id: string): Promise<THREE.Group | null> {
  let p = cache.get(id);
  if (!p) {
    p = loader
      .loadAsync(`${import.meta.env.BASE_URL}models/${id}.glb`)
      .then((g) => g.scene as THREE.Group)
      .catch(() => null);
    cache.set(id, p);
  }
  return p;
}
