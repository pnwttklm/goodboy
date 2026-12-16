import type { AnchorDef, CameraDef, ColliderDef, PropDef, SceneDef, ZoneDef } from '../types';
import { anchor, box, cam, colBox, colOf, emitter, prop, rectNav, scene, slab, spawn } from './helpers';

const zones: ZoneDef[] = [];
const props: PropDef[] = [];
const colliders: ColliderDef[] = [];

// Terminal shell (GLB): x[-32,32] z[-2,66.5], floor top y~0.6. Apron to the north. No scene floor inside.
// ---- Kerb footpath, drop-off lane, ground ----
zones.push(slab(-85, 66.5, 85, 70, 'concrete', 0.15, 0.4));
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
for (let x = -80; x <= 80; x += 40) props.push(prop('lamppost', [x, 0.15, 68.8]));
for (let x = -75; x <= 75; x += 15) props.push(prop('bollard', [x, 0.15, 69.7]));

// ---- South curtain wall (GLB glass); colliders + keypad door ----
const FZ = 66.2, FY = 0.6;
for (const x of [-22, 22]) colliders.push(colBox([x, FY + 2.2, FZ], [6, 4.4, 0.4], 0, 'curtain_wall'));
zones.push(box([0, FY + 2.2, FZ], [4, 4.4, 0.2], 'glass_dark'));
colliders.push(colBox([0, FY + 2.2, FZ], [4, 4.4, 0.4], 0, 'keypad_door'));
props.push(prop('box', [1.5, FY + 1.3, FZ - 0.2], { size: [0.2, 0.3, 0.06], mat: 'dark_steel' }));
for (const [a, b] of [[-32, -25], [-19, -2], [2, 19], [25, 32]])
  colliders.push(colBox([(a + b) / 2, FY + 2.2, FZ], [b - a, 4.4, 0.4], 0, 'curtain_wall'));

// ---- Checkpoint / x-ray (central aisle x[-12,12]; GLB check-in islands at x +-[12,22]) ----
props.push(prop('desk', [0, FY, 14]));
colliders.push(colBox([0, FY + 0.45, 14], [2, 0.9, 1], 0, 'checkpoint'));
props.push(prop('suitcase', [0, FY + 0.9, 14], { name: 'silver_suitcase' }));
// x-ray belt raised so a dog fits under the gap x[-8,-4] z[11,17]
zones.push(box([-6, FY + 0.7, 14], [4, 0.2, 6], 'dark_steel'));
zones.push(box([-6, FY + 1.6, 14], [4, 1.6, 1.8], 'dark_steel'));
colliders.push(colBox([-6, FY + 1.4, 14], [4, 1.8, 6], 0, 'xray'));
// queue rails
for (let i = 0; i < 6; i++) {
  const z = 4 + (i % 2) * 5, x = -9 + Math.floor(i / 2) * 6;
  zones.push(box([x + 3, FY + 0.55, z], [6, 0.05, 0.05], 'steel'));
  for (const dx of [0, 6]) zones.push(box([x + dx, FY + 0.5, z], [0.06, 1, 0.06], 'steel'));
}

// ---- Glass marker (broken_glass_zone x[-6,6] z[40,52]) ----
zones.push(box([0, FY + 0.03, 46], [12, 0.02, 12], 'hazard', { tile: 2 }));
zones.push(box([0, FY + 0.05, 46], [12, 0.02, 12], 'glass'));

// ---- CCTV ----
const cctvDefs: [string, [number, number, number], [number, number, number]][] = [
  ['cctv_1', [-30, 12, 0], [0, 0.6, 14]],
  ['cctv_2', [10, 6, 1], [0, 1.6, 14]],
  ['cctv_3', [-30, 12, 64], [-10, 0.6, 30]],
  ['cctv_4', [30, 12, 64], [10, 0.6, 30]],
  ['cctv_5', [12, 6, 62], [0, 0.6, 46]],
];
const cameras: CameraDef[] = cctvDefs.map(([n, p, t]) => cam(n, p, t, 60));
const anchors: AnchorDef[] = [
  anchor('spawn', [-6, FY, 2]), anchor('spawn_ch2', [6, FY, 9]),
  anchor('contraband_checkpoint', [0, FY, 14]), anchor('silver_suitcase', [0, FY + 0.9, 14]), anchor('gas_origin', [0, FY + 1, 14]),
  anchor('stampede_lane_1', [-27, FY, 24]), anchor('stampede_lane_2', [0, FY, 24]), anchor('stampede_lane_3', [27, FY, 24]),
  anchor('infected_1', [-27, FY, 34]), anchor('infected_2', [27, FY, 44]), anchor('broken_glass_zone', [0, FY, 46]),
  anchor('exit_sealed_1', [-22, FY, FZ]), anchor('exit_sealed_2', [22, FY, FZ]),
  anchor('keypad_door', [0, FY, FZ]), anchor('keypad_panel', [1.5, FY + 1.3, FZ - 0.2]), anchor('goal_truck', [54, 0, 75]),
  ...cctvDefs.map(([n, p]) => anchor(n, p)),
];
for (const [n, p] of cctvDefs) props.push(prop('cctv', p, { name: n }));

const def: SceneDef = scene('airport', 'Airport', 'airport', {
  zones, props, colliders, anchors, cameras,
  navRegions: [
    rectNav('both', -31, -1, 31, 65),
    rectNav('dog', -8, 11, -4, 17),
    rectNav('both', -2, 64, 2, 68),
    rectNav('both', -85, 66, 85, 80),
  ],
  emitters: [emitter('gas_origin', 'gas', [0, FY + 1, 14], 12)],
  spawns: [
    spawn('spawn', [-6, FY, 2], 0, 'krit'), spawn('spawn_dog', [-8, FY, 3], 0, 'dog'),
    spawn('spawn_ch2', [6, FY, 9], 0, 'dog'),
    spawn('infected_1', [-27, FY, 34], 0, 'npc'), spawn('infected_2', [27, FY, 44], 0, 'npc'),
  ],
  glbModel: '/models/airport_terminal.glb',
});
export default def;
