import type { AnchorDef, CameraDef, ColliderDef, EmitterDef, NavRegionDef, NavTag, Params, PropDef, SceneDef, SpawnDef, Vec3, ZoneDef } from '../types';

/** Box zone, pos = CENTRE. */
export const box = (pos: Vec3, size: Vec3, mat: string, o: Partial<ZoneDef> = {}): ZoneDef => ({ pos, size, mat, ...o });
/** Horizontal slab spanning x0..x1, z0..z1 whose TOP surface is at y (default 0). */
export const slab = (x0: number, z0: number, x1: number, z1: number, mat: string, y = 0, thick = 0.3, o: Partial<ZoneDef> = {}): ZoneDef =>
  box([(x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2], [Math.abs(x1 - x0), thick, Math.abs(z1 - z0)], mat, o);
/** Wall from (x0,z0) to (x1,z1) axis-aligned or diagonal, base at y, given height & thickness. */
export const wall = (x0: number, z0: number, x1: number, z1: number, h: number, mat: string, t = 0.3, y = 0): ZoneDef =>
  box([(x0 + x1) / 2, y + h / 2, (z0 + z1) / 2], [Math.hypot(x1 - x0, z1 - z0), h, t], mat, { rot: -Math.atan2(z1 - z0, x1 - x0) });
export const prop = (type: string, pos: Vec3, params?: Params, rot?: number, scale?: number | Vec3): PropDef => ({ type, pos, rot, scale, params });
/** Box collider, pos = centre. */
export const colBox = (pos: Vec3, size: Vec3, rot?: number, tag?: string): ColliderDef => ({ kind: 'box', pos, size, rot, tag });
/** Box collider from a zone/box def (same centre+size). */
export const colOf = (z: ZoneDef, tag?: string): ColliderDef => ({ kind: 'box', pos: z.pos, size: z.size, rot: z.rot, tag });
export const colCapsule = (pos: Vec3, radius: number, height: number, tag?: string): ColliderDef => ({ kind: 'capsule', pos, radius, height, tag });
export const rectNav = (tag: NavTag, x0: number, z0: number, x1: number, z1: number, y = 0): NavRegionDef =>
  ({ tag, rect: { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) }, y });
export const anchor = (name: string, pos: Vec3, note?: string): AnchorDef => ({ name, pos, note });
export const emitter = (name: string, kind: string, pos: Vec3, radius?: number, params?: Params): EmitterDef => ({ name, kind, pos, radius, params });
export const spawn = (name: string, pos: Vec3, rot?: number, who?: SpawnDef['who']): SpawnDef => ({ name, pos, rot, who });
export const cam = (name: string, pos: Vec3, target: Vec3, fov?: number): CameraDef => ({ name, pos, target, fov });

/** Fill-in defaults so scene files only list what they use. */
export function scene(id: string, name: string, preset: string, p: Partial<SceneDef> = {}): SceneDef {
  return { id, name, preset, zones: [], props: [], colliders: [], navRegions: [], anchors: [], emitters: [], spawns: [], cameras: [], ...p };
}
