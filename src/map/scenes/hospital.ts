import type { ColliderDef, PropDef, SceneDef, ZoneDef } from '../types';
import { anchor, cam, colBox, colOf, prop, rectNav, scene, slab, spawn, wall } from './helpers';

// Ch 5 hospital (map-design.md §4). Gate south (+z), main building north. Night, floodlit.
const zones: ZoneDef[] = [];
const colliders: ColliderDef[] = [];
const props: PropDef[] = [];

/** Wall that is drawn and collides. */
function W(x0: number, z0: number, x1: number, z1: number, h: number, mat = 'hospital_wall', t = 0.3) {
  const z = wall(x0, z0, x1, z1, h, mat, t); zones.push(z); colliders.push(colOf(z, 'wall'));
}
/** Chain-link fence along x at z (gaps are simply omitted pieces). */
function fx(z: number, x0: number, x1: number, h = 2.2) {
  const l = x1 - x0, cx = (x0 + x1) / 2;
  props.push(prop('fence', [cx, 0, z], { len: l, h }));
  colliders.push(colBox([cx, h / 2, z], [l, h, 0.3], 0, 'fence'));
}
/** Fence along z at x. */
function fz(x: number, z0: number, z1: number, h = 2.2) {
  const l = z1 - z0, cz = (z0 + z1) / 2;
  props.push(prop('fence', [x, 0, cz], { len: l, h }, Math.PI / 2));
  colliders.push(colBox([x, h / 2, cz], [0.3, h, l], 0, 'fence'));
}
/** Sandbag line along x, 0.8 m high, 2 m deep (barricade). */
function sbx(z: number, x0: number, x1: number) {
  const l = x1 - x0, cx = (x0 + x1) / 2;
  props.push(prop('sandbags', [cx, 0, z], { len: Math.max(1, Math.round((l - 0.3) / 0.62)) }, 0, [1, 1.33, 5.5]));
  colliders.push(colBox([cx, 0.4, z], [l, 0.8, 2], 0, 'sandbags'));
}
/** Jersey barrier along z at x. */
function bz(x: number, z0: number, z1: number) {
  const l = z1 - z0, cz = (z0 + z1) / 2;
  props.push(prop('barrier', [x, 0, cz], { len: l }, Math.PI / 2));
  colliders.push(colBox([x, 0.45, cz], [0.6, 0.9, l], 0, 'barrier'));
}

// ---- ground ----
zones.push(slab(-60, -80, 60, 75, 'asphalt'));
zones.push(slab(-52, -74, 52, 48, 'concrete', 0.01, 0.3, { tile: 4 }));
zones.push(slab(-40, -62, 40, -10, 'tiles', 0.02, 0.3, { tile: 2 }));

// ---- courtyard walls (2.5 m) ----
W(-52, -74, 52, -74, 2.5, 'concrete', 0.5);
W(-52, -74, -52, 48, 2.5, 'concrete', 0.5);
W(52, -74, 52, 48, 2.5, 'concrete', 0.5);
W(-52, 48, -40, 48, 2.5, 'concrete', 0.5);
W(40, 48, 52, 48, 2.5, 'concrete', 0.5);

// ---- gate barricade z[47,49] x[-40,40] ----
fx(48, -40, -24); sbx(48, -24, -14); fx(48, -14, -6);
sbx(48, -6, -5.15); sbx(48, -4.15, -3.15);          // 1.0 m dog crawl gap at x -5.15..-4.15 (next to the car)
fx(48, 3.6, 10); sbx(48, 10, 16); fx(48, 16, 28); sbx(48, 28, 40);
// two cars block the gate gap x[-3,3] (long axis along x)
// named => unmerged in handle.objects; gameplay removes cars + their 'gate_block' colliders to open the gate
props.push(prop('car', [-0.9, 0, 48], { name: 'gate_car_1', color: '#6b7a86' }, Math.PI / 2));
props.push(prop('car', [1.9, 0, 48], { name: 'gate_car_2', color: '#8a3b36' }, Math.PI / 2));
colliders.push(colBox([-0.9, 0.8, 48], [4.5, 1.6, 1.9], 0, 'gate_block'), colBox([1.9, 0.8, 48], [4.5, 1.6, 1.9], 0, 'gate_block'));
// guard post
props.push(prop('desk', [0, 0, 44.6], { w: 2.2, d: 0.8 }));
props.push(prop('sandbags', [0, 0, 45.6], { len: 5 }));
colliders.push(colBox([0, 0.5, 44.6], [2.2, 1, 0.8], 0, 'desk'), colBox([0, 0.4, 45.6], [3.2, 0.8, 0.8], 0, 'sandbags'));
props.push(prop('lamppost', [-7, 0, 44], { h: 5 }, Math.PI));
props.push(prop('lamppost', [7, 0, 44], { h: 5 }, Math.PI));
/** Lamppost collider (slim pole). */
const lp = (x: number, z: number, h: number) => colliders.push(colBox([x, h / 2, z], [0.3, h, 0.3], 0, 'lamppost'));
lp(-7, 44, 5); lp(7, 44, 5); lp(-8, -4, 5); lp(8, -4, 5); lp(-36, 52, 6); lp(36, 52, 6); lp(-27, 30, 6); lp(27, 30, 6);

// ---- lure loop: lanes with 0.7 m dog-only gaps ----
fz(48, -70, 14.65); fz(48, 15.35, 20);            // east lane inner fence, gap z 14.65..15.35
fz(-48, -70, 14.65); fz(-48, 15.35, 20);          // west lane inner fence
fx(-70, -48, -30.35); fx(-70, -29.65, 48);        // rear lane fence, gap at x=-30 (service link)
fx(20, 48, 52); fx(20, -52, -48);                 // lane south caps
bz(40, 4, 14.65); bz(40, 15.35, 26);              // jersey barriers across loop_link_e
bz(-40, 4, 14.65); bz(-40, 15.35, 26);            // ... and loop_link_w
// rear-lane clutter (leaves 0.7+ gaps, dog sized)
props.push(prop('crate', [49.5, 0, -40], { size: 0.8 }), prop('crate', [-49.5, 0, -20], { size: 0.8 }));

// ---- main building x[-40,40] z[-62,-10] ----
W(-40, -10, -1.5, -10, 3.5, 'hospital_wall', 0.5); W(1.5, -10, 40, -10, 3.5, 'hospital_wall', 0.5);   // south, entrance gap
W(-40, -62, -30.6, -62, 3.5, 'hospital_wall', 0.5); W(-29.4, -62, 40, -62, 3.5, 'hospital_wall', 0.5); // north, service door gap
W(-40, -62, -40, -10, 3.5, 'hospital_wall', 0.5); W(40, -62, 40, -10, 3.5, 'hospital_wall', 0.5);
props.push(prop('box', [0, 3.4, -36], { name: 'roof_main', size: [82, 0.3, 54], mat: 'dark_concrete' })); // roof (top 3.7); named => unmerged, hidden in top/orbit
for (let x = -36; x <= 36; x += 6) if (Math.abs(x) > 3) zones.push({ pos: [x, 1.6, -9.7], size: [1.8, 1.1, 0.06], mat: 'glass_dark' });
for (let z = -58; z <= -14; z += 8) for (const sx of [-40.28, 40.28]) zones.push({ pos: [sx, 1.6, z], size: [0.06, 1.1, 1.8], mat: 'glass_dark' });
props.push(prop('door', [0, 0, -10.1], { name: 'entrance_door', w: 2.8, h: 2.8 }));
colliders.push(colBox([0, 1.4, -10], [3, 2.8, 0.3], 0, 'entrance_seal')); // toggled by gameplay after entry
props.push(prop('door', [-30, 0, -62.1], { w: 1.0, h: 2.1, mat: 'dark_steel' }));
props.push(prop('lamppost', [-8, 0, -4], { h: 5 }, Math.PI), prop('lamppost', [8, 0, -4], { h: 5 }, Math.PI));

// lobby x[-10,10] z[-22,-10]
W(-10, -22, -10, -10, 3.2); W(-10, -22, 10, -22, 3.2);
W(10, -22, 10, -21.6, 3.2); W(10, -18.4, 10, -10, 3.2);
props.push(prop('desk', [-5, 0, -20], { w: 4, d: 0.9 }), prop('bench', [-8.5, 0, -12.5], undefined, Math.PI / 2), prop('bench', [6, 0, -13]));
colliders.push(colBox([-5, 0.5, -20], [4, 1, 0.9], 0, 'desk'), colBox([-8.5, 0.25, -12.5], [0.5, 0.5, 1.6], 0, 'bench'), colBox([6, 0.25, -13], [1.6, 0.5, 0.5], 0, 'bench'));
// east hall x[10,20] z[-21.6,-18.4] (wall centres; clear width 2.9 m)
W(10, -21.6, 20, -21.6, 3.2); W(10, -18.4, 20, -18.4, 3.2);
// lab x[20,34] z[-30,-16]
W(20, -30, 20, -21.6, 3.2); W(20, -18.4, 20, -16, 3.2);
W(20, -16, 34, -16, 3.2); W(34, -30, 34, -16, 3.2);
W(20, -30, 25.5, -30, 3.2); W(28.5, -30, 34, -30, 3.2);
props.push(prop('desk', [31.5, 0, -27.5], { w: 2.4, d: 0.9 }), prop('desk', [22.5, 0, -17.5], { w: 2, d: 0.8 }), prop('crate', [33, 0, -17], { size: 0.8 }));
props.push(prop('cctv', [27, 2.7, -16.3], undefined, Math.PI));

// corridor (3 m wide, 2.8 m high, ~83 m, 3 turns): (-30,-56)->(10,-56)->(10,-40)->(27,-40)->(27,-30)
const CH = 2.8;
W(-28.5, -57.5, 11.5, -57.5, CH);                     // A north
W(-31.5, -54.5, 8.5, -54.5, CH);                      // A south
W(-31.5, -57.5, -31.5, -54.5, CH);                    // A west cap
W(-31.5, -62, -31.5, -57.5, CH); W(-28.5, -62, -28.5, -57.5, CH); // service stub
W(11.5, -57.5, 11.5, -41.5, CH); W(8.5, -54.5, 8.5, -38.5, CH);  // B
W(11.5, -41.5, 25.5, -41.5, CH); W(8.5, -38.5, 25.5, -38.5, CH); // C
W(25.5, -38.5, 25.5, -30, CH); W(28.5, -41.5, 28.5, -30, CH);    // D
for (const [x0, z0, x1, z1] of [[-31.5, -57.5, 11.5, -54.5], [8.5, -57.5, 11.5, -38.5], [8.5, -41.5, 28.5, -38.5], [25.5, -41.5, 28.5, -30]])
  zones.push(slab(x0, z0, x1, z1, 'dark_concrete', 3.0, 0.2));
props.push(prop('crate', [-18, 0, -55.3], { size: 0.6 }), prop('bench', [9.9, 0, -48], undefined, Math.PI / 2));
colliders.push(colBox([9.9, 0.25, -48], [0.5, 0.5, 1.6], 0, 'bench'));
// corridor ceilings: named => unmerged, hidden by viewer in top view
for (const [n, x0, z0, x1, z1] of [['a', -31.5, -57.5, 11.5, -54.5], ['b', 8.5, -57.5, 11.5, -38.5], ['c', 8.5, -41.5, 28.5, -38.5], ['d', 25.5, -41.5, 28.5, -30]] as const)
  props.push(prop('box', [(x0 + x1) / 2, CH + 0.1, (z0 + z1) / 2], { name: `roof_corr_${n}`, size: [x1 - x0 + 0.3, 0.2, z1 - z0 + 0.3], mat: 'dark_concrete' }));

// ---- street ----
props.push(prop('taxi', [-20, 0, 58], undefined, 0.3), prop('lamppost', [-36, 0, 52], { h: 6 }, Math.PI), prop('lamppost', [36, 0, 52], { h: 6 }, Math.PI));
// courtyard dressing (outside krit lanes' centre line)
props.push(prop('lamppost', [-27, 0, 30], { h: 6 }, Math.PI / 2), prop('lamppost', [27, 0, 30], { h: 6 }, -Math.PI / 2), prop('bench', [-20, 0, 8]), prop('tree', [-36, 0, 0], { h: 5 }), prop('tree', [36, 0, 0], { h: 5 }));
colliders.push(colBox([-20, 0.25, 8], [1.6, 0.5, 0.5], 0, 'bench'), colBox([-36, 1.25, 0], [0.5, 2.5, 0.5], 0, 'tree'), colBox([36, 1.25, 0], [0.5, 2.5, 0.5], 0, 'tree'));

const def: SceneDef = scene('hospital', 'Hospital', 'hospital', {
  zones, props, colliders,
  lights: [
    { type: 'spot', pos: [-10, 7, 54], target: [0, 0, 46], color: '#fff2d6', intensity: 700, distance: 60 },   // gate floodlight
    { type: 'spot', pos: [0, 9, 30], target: [0, 0, 15], color: '#e6f0ff', intensity: 1000, distance: 70 },     // courtyard
    { type: 'spot', pos: [0, 5, -3], target: [0, 0, -10], color: '#fff2d6', intensity: 80, distance: 25 },     // entrance
    { type: 'point', pos: [0, 2.9, -16], color: '#cfe8ff', intensity: 25, distance: 18 },                       // lobby
    { type: 'point', pos: [27, 2.8, -23], color: '#dfffe8', intensity: 30, distance: 16 },                      // lab
    { type: 'point', pos: [10, 2.5, -48], color: '#6a7a90', intensity: 6, distance: 22 },                       // corridor, dim
  ],
  navRegions: [
    rectNav('both', -40, 49, 40, 70),            // street
    rectNav('both', -3, 46, 3, 50),              // gate_gap
    rectNav('dog', -6, 46, -3, 49),             // car_crawl
    rectNav('both', -30, -10, 30, 46),           // courtyard
    rectNav('dog', 48, -74, 52, 20),             // lane_east
    rectNav('dog', -52, -74, 52, -70),           // lane_rear
    rectNav('dog', -52, -74, -48, 20),           // lane_west
    rectNav('dog', 30, 13, 48, 17),              // loop_link_e
    rectNav('dog', -48, 13, -30, 17),            // loop_link_w
    rectNav('both', -10, -22, 10, -10),          // lobby
    rectNav('both', 10, -21.45, 20, -18.55),    // east_hall
    rectNav('both', 20, -30, 34, -16),           // lab
    rectNav('both', -31.5, -57.5, 11.5, -54.5),  // corridor_a
    rectNav('both', 8.5, -57.5, 11.5, -38.5),    // corridor_b
    rectNav('both', 8.5, -41.5, 28.5, -38.5),    // corridor_c
    rectNav('both', 25.5, -41.5, 28.5, -30),     // corridor_d
    rectNav('dog', -31.5, -70, -28.5, -57.5),    // service_door_link
  ],
  anchors: [
    anchor('spawn', [0, 0, 62]), anchor('gate_opening', [0, 0, 48]), anchor('guard_post', [0, 0, 44]),
    anchor('guard_1', [4, 0, 43]), anchor('guard_2', [-4, 0, 43]),
    anchor('horde_spawn_1', [-25, 0, 68]), anchor('horde_spawn_2', [25, 0, 68]),
    anchor('courtyard_centre', [0, 0, 15]),
    anchor('lure_loop_start', [30, 0, 15]), anchor('lure_loop_ne', [50, 0, 15]), anchor('lure_loop_n', [50, 0, -72]),
    anchor('lure_loop_nw', [-50, 0, -72]), anchor('lure_loop_end', [-30, 0, 15]),
    anchor('main_entrance', [0, 0, -10]), anchor('service_door', [-30, 0, -58]),
    anchor('corridor_1', [-30, 0, -56]), anchor('corridor_2', [10, 0, -56]), anchor('corridor_3', [10, 0, -40]), anchor('corridor_4', [27, 0, -40]),
    anchor('lab_door', [27, 0, -30]), anchor('dr_fah', [30, 0, -22], 'goal'), anchor('krit_collapse', [25, 0, -22]),
  ],
  spawns: [
    spawn('krit_start', [0, 0, 62], Math.PI, 'krit'), spawn('dog_start', [1.5, 0, 62], Math.PI, 'dog'),
    spawn('guard_1', [4, 0, 43], 0, 'npc'), spawn('guard_2', [-4, 0, 43], 0, 'npc'),
    spawn('horde_1', [-25, 0, 68], Math.PI, 'npc'), spawn('horde_2', [25, 0, 68], Math.PI, 'npc'),
  ],
  cameras: [cam('cctv_1', [-9, 3, 52], [0, 0, 44], 60), cam('cctv_2', [9.5, 3, -21.5], [0, 0, -12], 60)],
});
export default def;
