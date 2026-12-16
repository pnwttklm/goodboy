import type { SceneDef } from '../types';
import { anchor, box, prop, rectNav, scene, slab, spawn } from './helpers';

// STUB - overwritten by the river builder.
const def: SceneDef = scene('river', 'River (stub)', 'river', {
  zones: [slab(-60, -60, 0, 60, 'concrete'), box([30, -0.5, 0], [60, 1, 120], 'water', { tile: 20 })],
  props: [prop('pier', [-4, 0, 0], { len: 16 }), prop('boat', [10, 0.1, 5])],
  navRegions: [rectNav('both', -60, -60, 0, 60), rectNav('swim', 0, -60, 60, 60, 0)],
  anchors: [anchor('spawn', [-20, 0, 0]), anchor('overboard_point', [-2, 1, 0])],
  spawns: [spawn('start', [-20, 0, 0], 0, 'dog')],
});
export default def;
