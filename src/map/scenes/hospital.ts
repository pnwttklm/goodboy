import type { SceneDef } from '../types';
import { anchor, prop, rectNav, scene, slab, spawn, wall } from './helpers';

// STUB - overwritten by the hospital builder.
const def: SceneDef = scene('hospital', 'Hospital (stub)', 'hospital', {
  zones: [slab(-20, -15, 20, 15, 'tiles'), wall(-20, -15, 20, -15, 3.2, 'hospital_wall'), wall(-20, 15, 20, 15, 3.2, 'hospital_wall')],
  props: [prop('desk', [0, 0, 0]), prop('door', [10, 0, -14.8], { keypad: true })],
  lights: [{ type: 'point', pos: [0, 3, 0], color: '#cfe8ff', intensity: 40, distance: 25 }],
  navRegions: [rectNav('both', -20, -15, 20, 15)],
  anchors: [anchor('spawn', [-15, 0, 0])],
  spawns: [spawn('start', [-15, 0, 0], 0, 'dog')],
});
export default def;
