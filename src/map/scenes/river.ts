import type { SceneDef } from '../types';
import '../props/river-props';
import { anchor, box, cam, colBox, emitter, prop, rectNav, scene, slab, spawn, wall } from './helpers';

// Chao Phraya, N-S, current +z. Tha Chang (east bank, x>0) -> Wang Lang (west). Golden-hour dusk.
const Q = 1.5;         // quay height
const BX = 62.7;       // docked boat centre x
const PI = Math.PI;

const zones = [
  // riverbed + water (visual extends past nav so the ends vanish into fog)
  slab(-75, -400, 75, 400, 'dark_concrete', -3, 1),
  box([0, -0.5, 0], [150, 1, 800], 'water', { tile: 8 }),
  // banks + quays (top y=1.5)
  slab(80, -400, 320, 400, 'concrete', Q - 0.04, 1.5),
  slab(-320, -400, -80, 400, 'concrete', Q - 0.04, 1.5),
  slab(80, -20, 110, 20, 'limestone', Q, 1.5),
  slab(-110, -20, -80, 20, 'limestone', Q, 1.5),
  // sea walls under the water line either side of the gangway slot
  box([77.5, -0.25, 0], [5, 3.5, 240], 'dark_concrete'),
  box([-77.5, -0.25, 0], [5, 3.5, 240], 'dark_concrete'),
  // pontoons (top y=0.5)
  slab(66, -8, 72, 8, 'wood', 0.5, 0.5),
  slab(-72, -8, -66, 8, 'wood', 0.5, 0.5),
  // Wang Lang: small terminal shelter at back of quay
  box([-106, 3.5, -20], [16, 4, 0.4], 'plaster_pink'),
  box([-102, 3.5, 20], [16, 4, 0.4], 'plaster_pink'),
];

const props = [
  // Wang Lang roofs (underside 5.5 = wall top, centre 5.7), unmerged roof_* so top view hides them
  prop('river_roof', [-102, 5.9, -14], { name: 'roof_wl_n', w: 20, d: 14 }),
  prop('river_roof', [-102, 5.9, 14], { name: 'roof_wl_s', w: 20, d: 14 }),
  prop('river_skyline', [0, 0, 0]),
  // boat: unmerged, docked at east pontoon; its handle.objects.boat is moved by gameplay
  prop('river_boat', [BX, 0, 0], { name: 'boat' }),
  // gangways
  prop('river_gangway', [76, 1.0, 0], { len: 8, rise: 1, width: 3 }),
  prop('river_gangway', [-76, 1.0, 0], { len: 8, rise: 1, width: 3 }, PI),
  // Tha Chang queue rails: outer edges + 2 dividers => 3 lanes (6 m wide each)
  ...[-9, -3, 3, 9].map((z) => prop('river_rail', [88, Q, z], { len: 16 })),
  prop('river_booth', [98, Q, -14]),
  prop('bench', [100, Q, 10], undefined, PI / 2),
  prop('bench', [100, Q, 14], undefined, PI / 2),
  prop('lamppost', [82, Q, -17], undefined, PI / 2),
  prop('lamppost', [82, Q, 17], undefined, -PI / 2),
  prop('lamppost', [-82, Q, -17], undefined, PI / 2),
  prop('lamppost', [-82, Q, 17], undefined, -PI / 2),
  prop('tree', [112, Q, -20]), prop('tree', [112, Q, 20]), prop('tree', [-112, Q, 24]),
  ...[-16, -10, 10, 16].flatMap((z) => [prop('bollard', [80.5, Q, z], { mat: 'paint_yellow' }), prop('bollard', [-80.5, Q, z], { mat: 'paint_yellow' })]),
  // pontoon mooring bollards + ladder
  prop('bollard', [65.8, 0.5, -6.5], { mat: 'paint_yellow' }), prop('bollard', [65.8, 0.5, 6.5], { mat: 'paint_yellow' }),
  prop('bollard', [-65.8, 0.5, -6.5], { mat: 'paint_yellow' }),
  prop('river_ladder', [-66, 0.5, 6]),
  // Wang Lang stalls
  prop('stall', [-100, Q, 12], { width: 3, canopy: 'fabric_stripe' }, PI),
  prop('stall', [-100, Q, -9], { width: 3, canopy: 'fabric_blue' }, PI),
  prop('crate', [-96, Q, 15], { size: 0.8 }),
];

// Rails/edges (1 m high). Gaps: quay edge at the gangway, pontoon edge at the step-gap, west ladder.
const rail = (x: number, z0: number, z1: number, tag = 'rail') => colBox([x, 0, (z0 + z1) / 2], [0.1, 0, z1 - z0], 0, tag);
const R = (x: number, y: number, z0: number, z1: number, tag = 'rail') => colBox([x, y + 0.5, (z0 + z1) / 2], [0.1, 1, z1 - z0], 0, tag);
const Rx = (z: number, y: number, x0: number, x1: number, tag = 'rail') => colBox([(x0 + x1) / 2, y + 0.5, z], [x1 - x0, 1, 0.1], 0, tag);
void rail;

const colliders = [
  // queue rails (x 80..96)
  ...[-9, -3, 3, 9].map((z) => Rx(z, Q, 80, 96, 'queue_rail')),
  // ticket booth
  colBox([98, Q + 1.3, -14], [3, 2.6, 2.4], 0, 'booth'),
  // quay river-edge rails, open at gangways
  R(79.9, Q, -20, -1.5), R(79.9, Q, 1.5, 20), R(-79.9, Q, -20, -1.5), R(-79.9, Q, 1.5, 20),
  // gangway side rails
  Rx(-1.55, 1.0, 72, 80), Rx(1.55, 1.0, 72, 80), Rx(-1.55, 1.0, -80, -72), Rx(1.55, 1.0, -80, -72),
  // east pontoon: sides, boat-side edge open at |z|<1.5 (the step across gangway_gap)
  Rx(-8, 0.5, 66, 72), Rx(8, 0.5, 66, 72), R(66, 0.5, -8, -1.5), R(66, 0.5, 1.5, 8),
  // west pontoon: sides, river-side edge open around the ladder (z 4.5..7.5)
  Rx(-8, 0.5, -72, -66), Rx(8, 0.5, -72, -66), R(-66, 0.5, -8, 4.5), R(-66, 0.5, 7.5, 8),
  // Wang Lang shelter walls
  colBox([-106, 3.5, -20], [16, 4, 0.4], 0, 'wall'), colBox([-102, 3.5, 20], [16, 4, 0.4], 0, 'wall'),
  // benches, stalls, bollards
  colBox([100, Q + 0.5, 10], [0.6, 1, 1.8], 0, 'bench'), colBox([100, Q + 0.5, 14], [0.6, 1, 1.8], 0, 'bench'),
  colBox([-100, Q + 1, 12], [3, 2, 1.6], 0, 'stall'), colBox([-100, Q + 1, -9], [3, 2, 1.6], 0, 'stall'),
  ...[-16, -10, 10, 16].flatMap((z) => [colBox([80.5, Q + 0.4, z], [0.3, 0.8, 0.3], 0, 'bollard'), colBox([-80.5, Q + 0.4, z], [0.3, 0.8, 0.3], 0, 'bollard')]),
  ...[-6.5, 6.5].map((z) => colBox([65.8, 0.9, z], [0.3, 0.8, 0.3], 0, 'bollard')), colBox([-65.8, 0.9, -6.5], [0.3, 0.8, 0.3], 0, 'bollard'),
  // quay boundaries at z=+-20 and outer x=+-110 (river edges already railed, gangway openings kept)
  ...[1, -1].flatMap((s) => [
    colBox([s * 95, Q + 1, -20], [30, 2, 0.2], 0, 'boundary'), colBox([s * 95, Q + 1, 20], [30, 2, 0.2], 0, 'boundary'),
    colBox([s * 110, Q + 1, 0], [0.2, 2, 40], 0, 'boundary'),
  ]),
  // boat deck rails, WORLD coords valid only while docked (boat-local copy: boat.userData.colliders / .nav)
  colBox([BX - 2.55, 1.5, 0], [0.1, 1, 24], 0, 'boat'),
  colBox([BX + 2.55, 1.5, -6.75], [0.1, 1, 10.5], 0, 'boat'), colBox([BX + 2.55, 1.5, 6.75], [0.1, 1, 10.5], 0, 'boat'),
  colBox([BX, 1.5, -12], [5.4, 1, 0.1], 0, 'boat'), colBox([BX, 1.5, 12], [5.4, 1, 0.1], 0, 'boat'),
  colBox([BX, 1.5, -11.4], [1.4, 1, 0.6], 0, 'boat'), // helm console
];
void wall;

const navRegions = [
  rectNav('both', 80, -20, 110, 20, Q),               // tha_chang_quay
  rectNav('both', 80, -9, 96, 9, Q),                  // queue_lanes
  rectNav('both', 72, -1.5, 80, 1.5, 1.0),            // gangway_e
  rectNav('both', 66, -8, 72, 8, 0.5),                // pontoon_e
  rectNav('both', BX - 2.2, -11, BX + 2.2, 11, 1.0),  // boat_deck (boat-local x[-2.2,2.2] z[-11,11]; docked offset (62.7,0,0))
  rectNav('swim', -75, -120, 75, 120, 0),             // water
  rectNav('both', -72, -8, -66, 8, 0.5),              // pontoon_w
  rectNav('both', -80, -1.5, -72, 1.5, 1.0),          // gangway_w
  rectNav('both', -110, -20, -80, 20, Q),             // wang_lang_quay
];

const BOAT = 'boat-local; offset from boat at (62.7,0,0); world coords are for docked position';
const anchors = [
  anchor('spawn', [105, Q, 0]),
  anchor('queue_lane_1', [88, Q, -6]), anchor('queue_lane_2', [88, Q, 0]), anchor('queue_lane_3', [88, Q, 6]),
  anchor('ticket_booth', [98, Q, -14]),
  anchor('gangway_gap', [65.7, 0.5, 0], '0.6 m gap'),
  anchor('boat_dock_e', [BX, 0, 0]), anchor('boat_dock_w', [-BX, 0, 0]),
  anchor('boatman', [BX + 0, 1, -10], `${BOAT}; local (0,1,-10) helm`),
  anchor('infected_passenger', [BX + 1.5, 1, 6], `${BOAT}; local (1.5,1,6)`),
  anchor('overboard_point', [0, 0, 10], 'midstream'),
  anchor('recall_whistle', [3, 0.3, 18], 'emitter'),
  anchor('swim_exit', [-66, 0, 6], 'ladder'),
  anchor('goal_wang_lang', [-90, Q, 0], 'goal'),
  anchor('landmark_wat_arun', [-150, 0, 140], 'silhouette'),
];

export default scene('river', 'River - Tha Chang to Wang Lang', 'river', {
  zones, props, colliders, navRegions, anchors,
  emitters: [emitter('recall_whistle', 'whistle', [3, 0.3, 18], 40)],
  spawns: [spawn('start', [105, Q, 0], PI / 2 * 3, 'dog'), spawn('krit_start', [106, Q, 2], PI / 2 * 3, 'krit')],
  cameras: [cam('cctv_1', [100, 5, 18], [88, Q, 0], 60), cam('cctv_2', [-95, 5, 18], [-90, Q, 0], 60)],
  lights: [
    { type: 'point', pos: [82, 4, -17], color: '#ffd9a0', intensity: 30, distance: 30 },
    { type: 'point', pos: [-82, 4, 17], color: '#ffd9a0', intensity: 30, distance: 30 },
  ],
}) satisfies SceneDef;
