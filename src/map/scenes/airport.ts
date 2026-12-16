import type { AnchorDef, CameraDef, ColliderDef, PropDef, SceneDef, ZoneDef } from '../types';
import { anchor, box, cam, colBox, colOf, emitter, prop, rectNav, scene, slab, spawn } from './helpers';

const zones: ZoneDef[] = [];
const props: PropDef[] = [];
const colliders: ColliderDef[] = [];

// ---- Hall floor fallback (GLB provides the real one) ----
zones.push(slab(-85, -66, 85, 66, 'tiles', -0.02, 0.3, { tile: 4 }));

// ---- Kerb footpath, drop-off lane, ground ----
zones.push(slab(-85, 66, 85, 70, 'concrete', 0.15, 0.4));
zones.push(slab(-150, 70, 150, 110, 'asphalt', 0, 0.4, { tile: 6 }));
zones.push(slab(-150, 70, 90, 80, 'wet_asphalt', 0.01, 0.1, { tile: 6 }));
zones.push(box([-30, 0.02, 80.2], [240, 0.02, 0.2], 'road_yellow'));

// ---- Elevated highway: deck y=8 (top), 4 lanes + shoulders, barriers, pillars ----
zones.push(slab(-150, 84, 150, 104, 'asphalt', 8, 1.2, { tile: 6 }));
for (const z of [88, 92, 96, 100]) zones.push(box([0, 8.02, z], [300, 0.02, 0.15], 'road_line'));
for (const z of [84.6, 103.4]) {
  const b = box([0, 8 + 0.55, z], [300, 1.1, 0.5], 'concrete');
  zones.push(b); colliders.push(colOf(b));
}
for (let x = -150; x <= 150; x += 20) for (const z of [86, 102]) {
  const p = box([x, 3.4, z], [1.5, 6.8, 1.5], 'dark_concrete');
  zones.push(p); colliders.push(colOf(p));
}
// on-ramp x[90,150] z[72,80], stepped slab: y=0 at x=90 up to y=8 at x=150
const STEPS = 15;
for (let i = 0; i < STEPS; i++) {
  const x0 = 90 + i * (60 / STEPS), y = ((i + 1) / STEPS) * 8;
  zones.push(slab(x0, 72, x0 + 60 / STEPS, 80, 'asphalt', y, y));
}
for (const z of [71.75, 80.25]) zones.push(box([120, 4.5, z], [60, 0.4, 0.5], 'concrete'));
zones.push(slab(144, 80, 150, 84, 'asphalt', 8, 1.2)); // ramp-top to deck link

// ---- Vehicles ----
props.push(prop('truck', [60, 0, 75], { color: '#2d4f86' }, Math.PI / 2));
colliders.push(colBox([60, 1.7, 75], [8, 3.4, 2.5]));
props.push(prop('taxi', [-30, 0, 74], undefined, Math.PI / 2));
props.push(prop('taxi', [-12, 0, 76], undefined, Math.PI / 2));
props.push(prop('taxi', [15, 0, 74], undefined, Math.PI / 2));
props.push(prop('car', [35, 0, 76], { color: '#6d7580' }, Math.PI / 2));
for (const [x, z] of [[-30, 74], [-12, 76], [15, 74], [35, 76]]) colliders.push(colBox([x, 0.8, z], [4.5, 1.6, 1.8]));
for (let x = -80; x <= 80; x += 40) props.push(prop('lamppost', [x, 0.15, 68.5]));
for (let x = -75; x <= 75; x += 15) props.push(prop('bollard', [x, 0.15, 69.6]));

// ---- South curtain wall with sealed doors + keypad door ----
const sealed = (x: number) => {
  zones.push(box([x, 2.2, 66], [6, 4.4, 0.2], 'glass'));
  zones.push(box([x, 4.5, 66], [6.4, 0.3, 0.4], 'dark_steel'));
  zones.push(box([x, 2.2, 66], [0.12, 4.4, 0.3], 'dark_steel'));
  colliders.push(colBox([x, 2.2, 66], [6, 4.4, 0.4], 0, 'curtain_wall'));
};
sealed(-50); sealed(-10);
zones.push(box([30, 2.2, 66], [4, 4.4, 0.2], 'glass_dark'));
colliders.push(colBox([30, 2.2, 66], [4, 4.4, 0.4], 0, 'keypad_door'));
props.push(prop('box', [31.5, 1.3, 65.8], { size: [0.2, 0.3, 0.06], mat: 'dark_steel' }));
// wall stretches between doors keep the sealed line closed
for (const [a, b] of [[-85, -53], [-47, -13], [-7, 28], [32, 85]]) {
  colliders.push(colBox([(a + b) / 2, 2.2, 66], [b - a, 4.4, 0.4], 0, 'curtain_wall'));
  zones.push(box([(a + b) / 2, 2.2, 66], [b - a, 4.4, 0.2], 'glass'));
}

// ---- Check-in islands (raised counters: dog crawls under at z[-1,1]) ----
for (const [a, b] of [[-60, -30], [-5, 5], [30, 60]]) {
  const cx = (a + b) / 2, w = b - a;
  zones.push(box([cx, 0.95, 0], [w, 0.15, 3], 'dark_steel'));
  for (const x of [a + 1, b - 1]) zones.push(box([x, 0.45, 0], [0.5, 0.9, 3], 'limestone'));
  colliders.push(colBox([cx, a === -5 ? 1.0 : 1.2, 0], [w, a === -5 ? 2.0 : 1.0, 3], 0, 'checkin'));
  props.push(prop('desk', [cx - w / 4, 0, -2.2]));
  props.push(prop('desk', [cx + w / 4, 0, 2.2], undefined, Math.PI));
}

// ---- Checkpoint / x-ray ----
props.push(prop('desk', [0, 0, -35]));
colliders.push(colBox([0, 0.45, -35], [2, 0.9, 1], 0, 'checkpoint'));
props.push(prop('suitcase', [0, 0.9, -35], { name: 'silver_suitcase' }));
// x-ray belt raised so a dog fits under the gap x[-12,-8] z[-38,-32]
zones.push(box([-10, 0.7, -35], [4, 0.2, 6], 'dark_steel'));
zones.push(box([-10, 1.6, -35], [4, 1.6, 1.8], 'dark_steel'));
colliders.push(colBox([-10, 1.4, -35], [4, 1.8, 6], 0, 'xray'));
// queue rails
for (let i = 0; i < 6; i++) {
  const z = -46 + (i % 2) * 6, x = -30 + Math.floor(i / 2) * 8;
  zones.push(box([x + 4, 0.55, z], [8, 0.05, 0.05], 'steel'));
  for (const dx of [0, 8]) zones.push(box([x + dx, 0.5, z], [0.06, 1, 0.06], 'steel'));
}

// ---- Glass marker (broken_glass_zone x[18,32] z[40,52]) ----
zones.push(box([25, 0.03, 46], [14, 0.02, 12], 'hazard', { tile: 2 }));
zones.push(box([25, 0.05, 46], [14, 0.02, 12], 'glass'));

// ---- Columns for hall scale ----
for (const x of [-60, -20, 20, 60]) for (const z of [-20, 20]) props.push(prop('column', [x, 0, z], { h: 8, r: 0.5 }));

// ---- CCTV ----
const cctvDefs: [string, [number, number, number], [number, number, number]][] = [
  ['cctv_1', [-80, 9, -62], [0, 0, -35]],
  ['cctv_2', [20, 6, -48], [0, 1, -35]],
  ['cctv_3', [-80, 9, 62], [-20, 0, 10]],
  ['cctv_4', [80, 9, 62], [20, 0, 10]],
  ['cctv_5', [45, 6, 63], [25, 0, 40]],
];
const cameras: CameraDef[] = cctvDefs.map(([n, p, t]) => cam(n, p, t, 60));
const anchors: AnchorDef[] = [
  anchor('spawn', [-30, 0, -52]), anchor('spawn_ch2', [6, 0, -24]),
  anchor('contraband_checkpoint', [0, 0, -35]), anchor('silver_suitcase', [0, 0.9, -35]), anchor('gas_origin', [0, 1, -35]),
  anchor('stampede_lane_1', [-40, 0, -30]), anchor('stampede_lane_2', [0, 0, -30]), anchor('stampede_lane_3', [40, 0, -30]),
  anchor('infected_1', [-15, 0, 10]), anchor('infected_2', [25, 0, 22]), anchor('broken_glass_zone', [25, 0, 46]),
  anchor('exit_sealed_1', [-50, 0, 66]), anchor('exit_sealed_2', [-10, 0, 66]),
  anchor('keypad_door', [30, 0, 66]), anchor('keypad_panel', [31.5, 1.3, 65.8]), anchor('goal_truck', [54, 0, 75]),
  ...cctvDefs.map(([n, p]) => anchor(n, p)),
];
for (const [n, p] of cctvDefs) props.push(prop('cctv', p, { name: n }));

const def: SceneDef = scene('airport', 'Airport', 'airport', {
  zones, props, colliders, anchors, cameras,
  navRegions: [
    rectNav('both', -82, -62, 82, 64),
    rectNav('dog', -12, -38, -8, -32),
    rectNav('dog', -60, -1, -30, 1),
    rectNav('dog', 30, -1, 60, 1),
    rectNav('both', 28, 64, 32, 68),
    rectNav('both', -85, 66, 85, 80),
  ],
  emitters: [emitter('gas_origin', 'gas', [0, 1, -35], 12)],
  spawns: [
    spawn('spawn', [-30, 0, -52], 0, 'krit'), spawn('spawn_dog', [-32, 0, -50], 0, 'dog'),
    spawn('spawn_ch2', [6, 0, -24], 0, 'dog'),
    spawn('infected_1', [-15, 0, 10], 0, 'npc'), spawn('infected_2', [25, 0, 22], 0, 'npc'),
  ],
  glbModel: '/models/airport_terminal.glb',
});
export default def;
