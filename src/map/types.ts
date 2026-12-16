import type * as THREE from 'three';

export type Vec3 = [number, number, number];
export type Params = Record<string, any>;
export type NavTag = 'krit' | 'dog' | 'both' | 'swim';

/** Static box (ground, wall, slab...). pos = box CENTRE. mat = style.ts material key (or '#rrggbb'). */
export interface ZoneDef { pos: Vec3; size: Vec3; mat: string; rot?: number; tile?: number /* metres per texture repeat, default 3 */ }
/** type = registered prop key (props/common.ts). Origin at base centre, forward = +z. rot = yaw radians. */
export interface PropDef { type: string; pos: Vec3; rot?: number; scale?: number | Vec3; params?: Params }
export type ColliderDef =
  | { kind: 'box'; pos: Vec3; size: Vec3; rot?: number; tag?: string }     // pos = centre
  | { kind: 'capsule'; pos: Vec3; radius: number; height: number; tag?: string }; // pos = base centre
export interface NavRegionDef { tag: NavTag; rect: { x0: number; z0: number; x1: number; z1: number }; y: number }
export interface AnchorDef { name: string; pos: Vec3; note?: string }
export interface EmitterDef { name: string; kind: string; pos: Vec3; radius?: number; params?: Params }
export interface SpawnDef { name: string; pos: Vec3; rot?: number; who?: 'krit' | 'dog' | 'npc' | 'vehicle' }
export interface CameraDef { name: string; pos: Vec3; target: Vec3; fov?: number }
export interface LightDef { type: 'point' | 'spot'; pos: Vec3; color?: string; intensity?: number; distance?: number; target?: Vec3 }

export interface SceneDef {
  id: string;
  name: string;
  variant?: string;           // e.g. 'morning'
  preset: string;             // lighting preset key in style.ts
  zones: ZoneDef[];
  props: PropDef[];
  colliders: ColliderDef[];
  navRegions: NavRegionDef[];
  anchors: AnchorDef[];
  emitters: EmitterDef[];
  spawns: SpawnDef[];
  cameras: CameraDef[];       // cctv cameras named cctv_1.. ; viewer cycles them
  lights?: LightDef[];
  glbModel?: string;          // e.g. '/models/airport_terminal.glb' (missing file tolerated)
}

export interface MapHandle {
  id: string;
  def: SceneDef;
  preset: string;
  root: THREE.Group;
  colliders: ColliderDef[];
  navRegions: NavRegionDef[];
  anchors: Record<string, THREE.Vector3>;
  emitters: EmitterDef[];
  spawns: SpawnDef[];
  cameras: CameraDef[];
  objects: Record<string, THREE.Object3D>; // props with params.name (kept unmerged)
  dispose(): void;
}
