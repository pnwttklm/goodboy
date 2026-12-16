import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MapHandle } from './types';
import { boxGeo, getMat } from './style';
import { createProp } from './props';
import { loadSceneDef } from './scenes';

const KEEP = ['position', 'normal', 'uv'];
const CELLS = [30, 60, 100, 160, 260, 1e6]; // m; merge per material per cell (frustum culling); smallest that keeps merged count low
const MAX_MERGED = 70;

/** Merge static meshes sharing a material within a spatial cell into one mesh (skips subtrees with userData.noMerge). */
function mergeStatics(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const groups = new Map<string, { mat: THREE.Material; meshes: THREE.Mesh[] }>();
  const box = new THREE.Box3(), ctr = new THREE.Vector3();
  const items: { m: THREE.Mesh; x: number; z: number }[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o.userData.noMerge) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material) && !(m as any).isInstancedMesh && !(m as any).isSkinnedMesh) {
      box.setFromObject(m).getCenter(ctr);
      items.push({ m, x: ctr.x, z: ctr.z });
    }
    o.children.forEach(walk);
  };
  walk(root);
  for (const cell of CELLS) {
    groups.clear();
    for (const { m, x, z } of items) {
      const mat = m.material as THREE.Material;
      const key = `${mat.uuid}|${Math.floor(x / cell)}|${Math.floor(z / cell)}`;
      (groups.get(key) ?? groups.set(key, { mat, meshes: [] }).get(key)!).meshes.push(m);
    }
    if (groups.size <= MAX_MERGED) break;
  }
  for (const { mat, meshes } of groups.values()) {
    const geos = meshes.map((m) => {
      const g = m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.applyMatrix4(m.matrixWorld);
      return g.index ? g.toNonIndexed() : g;
    });
    const merged = new THREE.Mesh(mergeGeometries(geos, false), mat);
    merged.castShadow = !mat.userData.noShadow; merged.receiveShadow = true;
    geos.forEach((g) => g.dispose());
    meshes.forEach((m) => m.removeFromParent());
    root.add(merged);
  }
}

export async function buildScene(id: string, scene3d: THREE.Object3D): Promise<MapHandle> {
  const def = await loadSceneDef(id);
  const root = new THREE.Group();
  root.name = `map_${id}`;
  const objects: Record<string, THREE.Object3D> = {};

  for (const z of def.zones) {
    const m = new THREE.Mesh(boxGeo(z.size[0], z.size[1], z.size[2], z.tile), getMat(z.mat));
    m.position.set(...z.pos); m.rotation.y = z.rot ?? 0;
    root.add(m);
  }
  for (const p of def.props) {
    const o = createProp(p.type, p.params);
    o.position.set(...p.pos); o.rotation.y = p.rot ?? 0;
    if (p.scale !== undefined) typeof p.scale === 'number' ? o.scale.setScalar(p.scale) : o.scale.set(...p.scale);
    if (p.params?.name) { o.userData.noMerge = true; objects[p.params.name] = o; }
    root.add(o);
  }
  for (const l of def.lights ?? []) {
    const light = l.type === 'spot' ? new THREE.SpotLight(l.color, l.intensity, l.distance) : new THREE.PointLight(l.color, l.intensity, l.distance);
    light.position.set(...l.pos);
    if (light instanceof THREE.SpotLight) { light.target.position.set(...(l.target ?? [l.pos[0], 0, l.pos[2]])); root.add(light.target); }
    root.add(light);
  }
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = !(m.material as THREE.Material).userData.noShadow; m.receiveShadow = true; } });

  const glbMats = new Set<THREE.Material>();
  if (def.glbModel) {
    try {
      const gltf = await new GLTFLoader().loadAsync(def.glbModel);
      gltf.scene.userData.noMerge = true;
      gltf.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      gltf.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => glbMats.add(x)); });
      root.add(gltf.scene);
    } catch (e) { console.warn(`[map] glb "${def.glbModel}" not loaded:`, e); }
  }

  mergeStatics(root);

  const anchors: Record<string, THREE.Vector3> = {};
  for (const a of def.anchors) anchors[a.name] = new THREE.Vector3(...a.pos);
  scene3d.add(root);

  return {
    id, def, preset: def.preset, root, anchors, objects,
    colliders: def.colliders, navRegions: def.navRegions, emitters: def.emitters, spawns: def.spawns, cameras: def.cameras,
    dispose() {
      root.removeFromParent();
      root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      for (const mat of glbMats) {
        for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose();
        mat.dispose();
      }
    },
  };
}
