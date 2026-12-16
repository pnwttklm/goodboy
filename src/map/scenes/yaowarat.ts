import type { AnchorDef, ColliderDef, EmitterDef, LightDef, NavRegionDef, PropDef, SceneDef, SpawnDef, ZoneDef } from '../types';
import { anchor, box, colBox, emitter, prop, rectNav, scene, slab, spawn } from './helpers';
import '../props/yaowarat-props';

// Ch 3 "Listen" - Yaowarat at dusk. Road along x, +z = south. Road top y=-0.4, footpaths/alleys y=0 (0.4 m kerb).
const zones: ZoneDef[] = [];
const props: PropDef[] = [];
const colliders: ColliderDef[] = [];
const navRegions: NavRegionDef[] = [];
const anchors: AnchorDef[] = [];
const emitters: EmitterDef[] = [];
const spawns: SpawnDef[] = [];
const lights: LightDef[] = [];
const H = 10.8;

// ---------- ground ----------
zones.push(slab(-66, -52, 66, 52, 'dark_tiles', -0.7, 0.3));
zones.push(slab(-60, -7, 60, 7, 'wet_asphalt', -0.4, 0.3));
for (const z of [-6.85, 6.85]) zones.push(box([0, -0.2, z], [120, 0.4, 0.3], 'paint_yellow')); // kerb edge stripe

// footpaths with real depressions (holes 1.2 x 1.2, floor 0.5 deep)
const HOLES: Record<string, [number, number]> = { hole_1: [-32, 9.5], hole_2: [5, 8.5], hole_3: [38, 9.5], hole_4: [-8, -9] };
function footpath(a: number, b: number, holes: [number, number][]) {
  const hs = [...holes].sort((p, q) => p[0] - q[0]); let px = -60;
  for (const [hx, hz] of hs) {
    const x0 = hx - 0.6, x1 = hx + 0.6, z0 = hz - 0.6, z1 = hz + 0.6;
    zones.push(slab(px, a, x0, b, 'tiles', 0, 0.6));
    zones.push(slab(x0, a, x1, z0, 'tiles', 0, 0.6), slab(x0, z1, x1, b, 'tiles', 0, 0.6));
    zones.push(slab(x0, z0, x1, z1, 'rubber', -0.5, 0.1));                         // dark pit floor
    px = x1;
  }
  zones.push(slab(px, a, 60, b, 'tiles', 0, 0.6));
}
footpath(-11, -7, [HOLES.hole_4]);
footpath(7, 11, [HOLES.hole_1, HOLES.hole_2, HOLES.hole_3]);
for (const [n, [x, z]] of Object.entries(HOLES)) {
  colliders.push(colBox([x, -0.75, z], [1.2, 0.5, 1.2], 0, n)); // top at -0.5 = pit floor, so holes stay enterable
  anchors.push(anchor(n, [x, 0, z], 'hole'));
  // dark rim patch + warning cone-ish marker
  zones.push(box([x, 0.005, z], [1.5, 0.01, 1.5], 'paint_black'));
}

// road markings
for (let x = -58; x < 58; x += 4) {
  zones.push(box([x, -0.385, 0], [2.4, 0.03, 0.2], 'road_yellow'));
  zones.push(box([x, -0.385, -3.5], [2, 0.03, 0.16], 'road_line'), box([x, -0.385, 3.5], [2, 0.03, 0.16], 'road_line'));
}
// kerb drop markers
for (const [n, x] of [['kerb_drop_1', -15], ['kerb_drop_2', 28]] as const) {
  zones.push(box([x, 0.01, 7.4], [2.4, 0.02, 0.6], 'paint_yellow'));
  anchors.push(anchor(n, [x, 0, 7], 'drop'));
}
// motorbike crossing lanes (3 m wide, z -11..11)
const LANES = [-15, 10, 28];
LANES.forEach((x, i) => {
  for (const s of [-1.5, 1.5]) zones.push(box([x + s, -0.39, 0], [0.12, 0.02, 14], 'paint_white'));
  anchors.push(anchor(`moto_lane_${i + 1}`, [x, 0, 0], 'crossing'));
  emitters.push(emitter(`moto_lane_${i + 1}`, 'traffic_lane', [x, -0.4, 0], 1.5, { axis: 'z', width: 3, z0: -11, z1: 11, vehicle: 'motorbike' }));
});

// ---------- buildings ----------
const ALLEYS = { a1: [-26.5, -23.5], a2: [8.5, 11.5], a3: [33.5, 36.5] };
let seed = 1;
function row(side: 'n' | 's', x0: number, x1: number, special?: string) {
  const zc = side === 'n' ? -18 : 18, rot = side === 'n' ? 0 : Math.PI;
  if (special === 'gold') props.push(prop('yw_gold', [(x0 + x1) / 2, 0, zc], {}, rot));
  else {
    const n = Math.max(1, Math.round((x1 - x0) / 4.5)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) props.push(prop('yw_house', [x0 + w * (i + 0.5), 0, zc], { width: w - 0.02, floors: 3 + (seed % 3 === 0 ? 1 : 0) + (seed % 5 === 0 ? 1 : 0), seed: seed++ }, rot));
  }
  const zf = side === 'n' ? -11 : 11, zb = side === 'n' ? -25 : 25;
  colliders.push(colBox([(x0 + x1) / 2, H / 2, (zf + zb) / 2], [x1 - x0, H, 14], 0, 'shophouse'));
}
row('n', -60, ALLEYS.a1[0]); row('n', ALLEYS.a1[1], -5); row('n', -5, 5, 'gold'); row('n', 5, ALLEYS.a3[0]); row('n', ALLEYS.a3[1], 60);
row('s', -60, ALLEYS.a2[0]); row('s', ALLEYS.a2[1], 60);

// back blocks (low mass ~4 m behind the rows; alleys run between them), muted plaster + shophouse windows
const BH = 4;
function alleyWindows(fx: number, dir: 1 | -1, za: number, zb: number) { // dir: +1 = window faces +x
  for (let z = za + 1.5; z <= zb - 1; z += 2.6) for (const y of [1.5, 2.9])
    zones.push(box([fx + dir * 0.03, y, z], [0.06, 1.0, 0.9], 'glass_dark'));
}
function block(x0: number, z0: number, z1: number, x1: number, mat?: string) {
  mat ??= ['plaster', 'brick', 'dark_concrete'][Math.abs(Math.round(x0 + z0)) % 3];
  const b = box([(x0 + x1) / 2, BH / 2, (z0 + z1) / 2], [x1 - x0, BH, Math.abs(z1 - z0)], mat);
  zones.push(b); colliders.push(colBox(b.pos, b.size, 0, 'block'));
}
block(-60, -48, -25, -26.5); block(-23.5, -48, -25, 22); block(22, -40, -25, 33.5); block(36.5, -48, -25, 60);
block(-60, 25, 48, 8.5); block(11.5, 25, 48, 60);
alleyWindows(-26.5, 1, -48, -25); alleyWindows(-23.5, -1, -48, -25);
alleyWindows(33.5, 1, -38, -25); alleyWindows(36.5, -1, -48, -25);
alleyWindows(8.5, 1, 25, 48); alleyWindows(11.5, -1, 25, 48);
// block between hideout north wall and (nothing) - alley_3 west wall alongside hideout is the hideout east wall
// alley floors + end caps
for (const [n, [x0, x1]] of Object.entries(ALLEYS)) {
  const north = n !== 'a2';
  zones.push(slab(x0, north ? -48 : 11, x1, north ? -11 : 48, 'dark_tiles', 0, 0.4));
  const cz = north ? -48.25 : 48.25;
  zones.push(box([(x0 + x1) / 2, H / 2, cz], [x1 - x0, H, 0.5], 'dark_concrete'));
  colliders.push(colBox([(x0 + x1) / 2, H / 2, cz], [x1 - x0, H, 0.5], 0, 'alley_end'));
}
// alley_3 west wall strip beside hideout door + hideout room
const HW = 3.2;
const hz = (x0: number, z0: number, x1: number, z1: number) => { // hideout wall piece (visual + collider)
  const b = box([(x0 + x1) / 2, HW / 2, (z0 + z1) / 2], [x1 - x0, HW, z1 - z0], 'brick'); zones.push(b); colliders.push(colBox(b.pos, b.size, 0, 'hideout_wall'));
};
hz(21.85, -50.15, 22.15, -39.85); hz(21.85, -50.15, 32.15, -49.85); hz(21.85, -40.15, 32.15, -39.85);   // west, north, south
hz(31.85, -50.15, 32.15, -46.5); hz(31.85, -43.5, 32.15, -39.85);                                         // east wall w/ door gap
hz(32.15, -48, 33.5, -46.5); hz(32.15, -43.5, 33.5, -40);                                                  // door-link jambs
zones.push(slab(22, -50, 32, -40, 'wood', 0, 0.3), slab(32, -46.5, 33.5, -43.5, 'wood', 0, 0.3));
zones.push(box([27, HW + 0.1, -45], [10.6, 0.2, 10.6], 'dark_concrete'));
colliders.push(colBox([27, HW + 0.1, -45], [10.6, 0.2, 10.6], 0, 'hideout_roof'));
zones.push(box([31.9, 2.9, -45], [0.2, 0.3, 3], 'paint_red'));                                              // lintel
// hideout interior
props.push(prop('crate', [25, 0, -48], { size: 0.8 }), prop('yw_radio', [25, 0.8, -48], { name: 'ton_radio' }));
props.push(prop('crate', [23.2, 0, -41.2], { size: 0.7 }), prop('crate', [23.9, 0, -41.2], { size: 0.5, mat: 'dark_wood' }), prop('bench', [29.5, 0, -48.8], { len: 2 }));
props.push(prop('crate', [29.5, 0, -42], { size: 0.6, mat: 'dark_wood' }));
colliders.push(colBox([25, 0.4, -48], [0.8, 0.8, 0.8], 0, 'radio_crate'), colBox([23.2, 0.35, -41.2], [0.7, 0.7, 0.7]), colBox([23.9, 0.25, -41.2], [0.5, 0.5, 0.5]), colBox([29.5, 0.3, -42], [0.6, 0.6, 0.6]));
// map boundary fences + backstops at road ends
for (const sx of [-1, 1]) {
  props.push(prop('fence', [sx * 60.5, 0, 0], { len: 22, h: 1.8 }, Math.PI / 2));
  colliders.push(colBox([sx * 61, 1, 0], [0.5, 2, 22], 0, 'boundary'));
}

// ---------- low signs (colliders only at their height) ----------
const LOW: [string, number, number, number][] = [
  ['low_sign_1', -45, 1.3, 9], ['low_sign_2', -20, 1.5, 9], ['low_sign_3', 22, 1.2, 9], ['low_sign_4', 45, 1.4, 9], ['low_sign_5', -38, 1.4, -9], ['low_sign_6', 15, 1.6, -9],
];
LOW.forEach(([n, x, y, z], i) => {
  props.push(prop('yw_lowsign', [x, 0, z], { y, v: i, len: 4 }, Math.PI / 2)); // spans the 4 m footpath
  colliders.push(colBox([x, y + 0.15, z], [0.4, 0.3, 4], 0, n));
  anchors.push(anchor(n, [x, y, z], z > 0 ? 'S' : 'N'));
});

// ---------- carts, bikes, street dressing ----------
props.push(prop('yw_cart', [-4.5, 0, 9], { name: 'cart_under_1' }));
colliders.push(colBox([-4.5, 0.9, 9], [2.8, 0.55, 1.8], 0, 'cart_top'));
for (const x of [-24, 18, 50]) { // regular food carts against south shopfronts
  props.push(prop('cart', [x, 0, 10.2], { canopy: 'fabric_red' }, 0));
  colliders.push(colBox([x, 0.9, 10.2], [1.8, 1.8, 1.0], 0, 'cart'));
}
props.push(prop('cart', [-52, 0, -9.6], { canopy: 'fabric_stripe' }, 0)); colliders.push(colBox([-52, 0.9, -9.6], [1.8, 1.8, 1.0], 0, 'cart'));
// parked motorbike row along the north kerb; dog slips through the 0.6 m gap z[-7.6,-7]
const GAPS: [number, number][] = [[-16.8, -13.2], [-12, -4], [8.2, 11.8], [26.2, 29.8]];
const colors = ['#c0392b', '#2d4f86', '#e0b52a', '#2f6b45', '#d9578f', '#222426'];
let run = -50, bi = 0;
const bikeRun = (a: number, b: number) => {
  if (b - a < 1) return;
  for (let x = a + 0.8; x <= b - 0.7; x += 1.65) props.push(prop('motorbike', [x, 0, -8], { color: colors[bi++ % colors.length] }, Math.PI / 2));
  colliders.push(colBox([(a + b) / 2, 0.55, -8], [b - a, 1.1, 0.7], 0, 'parked_bikes'));
};
for (const [g0, g1] of GAPS) { bikeRun(run, g0); run = g1; }
bikeRun(run, 50);
// alley clutter (kept to the walls; lanes stay >= 2.5 m)
for (const [x, z] of [[-26.25, -20], [-23.75, -35], [33.75, -20], [36.25, -30], [8.75, 20], [11.25, 33]]) {
  props.push(prop('cylinder', [x, 0, z], { r: 0.25, h: 0.9, mat: 'tarp' }));
  colliders.push(colBox([x, 0.45, z], [0.5, 0.9, 0.5], 0, 'bin'));
}
// alley blade signs / lamps high on walls
for (const [x, z, r] of [[-26.3, -20, Math.PI / 2], [-23.7, -30, -Math.PI / 2], [33.7, -28, Math.PI / 2], [11.3, 22, -Math.PI / 2]] as const)
  props.push(prop('yw_lowsign', [x, 3.4, z], { y: 0.5, v: 2 }, r));
for (const x of [-52, -28, -6, 18, 40, 55]) {
  props.push(prop('lamppost', [x, 0, -10.6], { h: 4.5 }, Math.PI));
  colliders.push(colBox([x, 2.25, -10.6], [0.25, 4.5, 0.25], 0, 'lamppost'));
}

// ---------- nav ----------
// footpath rects are split so the only dog-only passages are the kerb strip beside the parked bikes (moto_gap_n) and under the cart (cart_under_1)
const spans = (a: number, b: number, cuts: [number, number][]) => { // complement of cuts within [a,b]
  const out: [number, number][] = []; let p = a;
  for (const [c0, c1] of [...cuts].sort((m, n) => m[0] - n[0])) { if (c0 > p) out.push([p, c0]); p = c1; }
  if (p < b) out.push([p, b]); return out;
};
const BIKE_RUNS: [number, number][] = [];
{ let r = -50; for (const [g0, g1] of GAPS) { BIKE_RUNS.push([r, g0]); r = g1; } BIKE_RUNS.push([r, 50]); }
const BIKES = BIKE_RUNS.filter(([a, b]) => b - a >= 1);
navRegions.push(
  rectNav('both', -60, -7, 60, 7, -0.4), rectNav('both', -60, -11, 60, -8.4),
  ...spans(-60, 60, BIKES).map(([a, b]) => rectNav('both', a, -8.4, b, -7)),
  ...BIKES.map(([a, b]) => rectNav('dog', a, -7.65, b, -7)),
  ...spans(-60, 60, [[-6, -3]]).map(([a, b]) => rectNav('both', a, 7, b, 11)),
  rectNav('both', -6, 7, -3, 8), rectNav('both', -6, 10, -3, 11), rectNav('dog', -6, 8, -3, 10),
  rectNav('both', -26.5, -48, -23.5, -11), rectNav('both', 8.5, 11, 11.5, 48), rectNav('both', 33.5, -48, 36.5, -11),
  rectNav('both', 22, -50, 32, -40), rectNav('both', 32, -46.5, 33.5, -43.5),
);

// ---------- anchors ----------
const A = (n: string, x: number, y: number, z: number, note?: string) => anchors.push(anchor(n, [x, y, z], note));
A('spawn', -58, 0, 9, 'west end'); A('goal_river_end', 58, 0, 0, 'east end');
A('alley_1_infected', -25, 0, -42, 'spawn'); A('alley_2_infected', 10, 0, 42, 'spawn');
A('gold_shop', 0, 0, -11, 'frontage x -5..5'); A('ton_meet', -2, 0, -9, 'Ton');
A('scent_trail_1', 10, 0, -9, 'node'); A('scent_trail_2', 30, 0, -10, 'node'); A('scent_trail_3', 35, 0, -25, 'node'); A('scent_trail_4', 35, 0, -43, 'node');
A('ton_hideout_door', 32.5, 0, -45, 'doorway'); A('ton_hideout_radio', 25, 0.8, -48, 'radio on crate');

// ---------- emitters / spawns ----------
emitters.push(emitter('alley_1_infected', 'infected_spawn', [-25, 0, -42], 2), emitter('alley_2_infected', 'infected_spawn', [10, 0, 42], 2));
emitters.push(emitter('ton_radio', 'radio', [25, 0.8, -48], 12, { loop: true }));
['scent_trail_1', 'scent_trail_2', 'scent_trail_3', 'scent_trail_4'].forEach((n, i) => emitters.push(emitter(n, 'scent', [[10, 0, -9], [30, 0, -10], [35, 0, -25], [35, 0, -43]][i] as [number, number, number], 1.5)));
emitters.push(emitter('cart_smoke', 'steam', [-5, 1.4, 9], 1), emitter('gold_shop_glow', 'ambient_sound', [0, 1, -10], 8));
spawns.push(spawn('start', [-58, 0, 9], 0, 'dog'), spawn('krit_start', [-57, 0, 8], 0, 'krit'), spawn('ton', [-2, 0, -9], Math.PI, 'npc'),
  spawn('alley_1_infected', [-25, 0, -42], 0, 'npc'), spawn('alley_2_infected', [10, 0, 42], Math.PI, 'npc'));

// ---------- lights (few) ----------
lights.push(
  { type: 'point', pos: [0, 3.2, -9], color: '#ffc34d', intensity: 60, distance: 16 },
  { type: 'point', pos: [-35, 4.5, 0], color: '#ff3d9a', intensity: 90, distance: 28 },
  { type: 'point', pos: [30, 4.5, 0], color: '#38e8ff', intensity: 90, distance: 28 },
  { type: 'point', pos: [-12, 3.5, -9], color: '#ff2a2a', intensity: 70, distance: 20 },
);
// remaining glow via emissive 'lamp' panels (<= 4 point lights total)
for (const [x, y, z, w, d] of [[14, 3.5, 10.9, 1.6, 0.1], [48, 4, -10.9, 1.6, 0.1], [-50, 4, 10.9, 1.6, 0.1], [27, 2.6, -45, 0.3, 0.3]] as const)
  zones.push(box([x, y, z], [w, 0.5, d], 'lamp'));

const def: SceneDef = scene('yaowarat', 'Yaowarat', 'yaowarat', { zones, props, colliders, navRegions, anchors, emitters, spawns, lights });
export default def;
