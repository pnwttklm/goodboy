import type { SceneDef } from '../types';
import { anchor, prop, rectNav, scene, slab, spawn } from './helpers';

// STUB - overwritten by the yaowarat builder.
const def: SceneDef = scene('yaowarat', 'Yaowarat (stub)', 'yaowarat', {
  zones: [slab(-40, -40, 40, 40, 'wet_asphalt')],
  props: [prop('shophouse', [-14, 0, 0], { floors: 4 }, Math.PI / 2), prop('shophouse', [14, 0, 0], { floors: 3 }, -Math.PI / 2), prop('cart', [0, 0, 5])],
  navRegions: [rectNav('both', -10, -40, 10, 40)],
  anchors: [anchor('spawn', [0, 0, 30])],
  spawns: [spawn('start', [0, 0, 30], 0, 'dog')],
});
export default def;
