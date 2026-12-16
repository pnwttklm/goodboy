import type { SceneDef } from '../types';

export const SCENE_IDS = ['airport', 'yaowarat', 'river', 'hospital'] as const;

// Each scenes/<id>.ts default-exports a SceneDef; loaded lazily.
const mods = import.meta.glob<{ default: SceneDef }>(['./*.ts', '!./index.ts', '!./helpers.ts']);

export async function loadSceneDef(id: string): Promise<SceneDef> {
  const l = mods[`./${id}.ts`];
  if (!l) throw new Error(`[map] no scene file for "${id}"`);
  return (await l()).default;
}
