import type { SceneDef } from '../types';
import { anchor, cam, colOf, prop, rectNav, scene, slab, spawn, box } from './helpers';

// STUB - overwritten by the airport builder.
const floor = slab(-40, -30, 40, 30, 'tiles');
const ground = slab(-60, 30, 60, 70, 'asphalt');
const terminal = box([0, 4, -34], [80, 8, 8], 'limestone');

const def: SceneDef = scene('airport', 'Airport (stub)', 'airport', {
  zones: [floor, ground, terminal],
  props: [prop('truck', [10, 0, 45], { color: '#2d4f86' }, Math.PI / 2), prop('taxi', [-10, 0, 45]), prop('lamppost', [0, 0, 32])],
  colliders: [colOf(terminal)],
  navRegions: [rectNav('both', -40, -30, 40, 30), rectNav('both', -60, 30, 60, 70)],
  anchors: [anchor('spawn', [0, 0, 0]), anchor('cctv_1', [-30, 4, -20]), anchor('truck', [10, 0, 45])],
  spawns: [spawn('start', [0, 0, 0], 0, 'dog')],
  cameras: [cam('cctv_1', [-30, 4, -20], [0, 0, 0], 60), cam('cctv_2', [30, 4, -20], [0, 0, 0], 60)],
});
export default def;
