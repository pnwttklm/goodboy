"""AREA_river: Chao Phraya, both quays/piers (layouts.json), riverfront plaza, boats, prang landmark."""
import math
import random
import bpy
import common
import materials as M
import rhx

WATER_Z = -1.5


def _clip(z):
    """Layout quay slabs are 240 m wide; keep only the 30 m quay strip (areas on either side own their ground)."""
    if z['mat'] == 'concrete' and z['size'][0] == 240:
        side = 1 if z['pos'][0] > 0 else -1
        return {**z, 'pos': [side * 95, z['pos'][1], z['pos'][2]], 'size': [30, z['size'][1], 240]}
    return z


def layout(layouts, coll):
    s = layouts['river']
    r = common.place_zones('river', s['zones'], coll, clip=_clip), common.place_props('river', s['props'], coll)
    for o in coll.objects:  # procedural wave/foam water on the layout water slab
        if o.name.endswith('_water'):
            o.data.materials[0] = rhx.water()
    return r


# ---------------- small shared bits ----------------

def _foam_mat():
    if 'foamalpha' in rhx._mat_cache:
        return rhx._mat_cache['foamalpha']
    m = bpy.data.materials.new('rh_foam')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = rhx._n(nt, 'ShaderNodeTexCoord')
    n = rhx._n(nt, 'ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.6
    n.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    mr = rhx._n(nt, 'ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.4
    mr.inputs['From Max'].default_value = 0.65
    nt.links.new(n.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs[0], b.inputs['Alpha'])
    b.inputs['Base Color'].default_value = (0.8, 0.84, 0.82, 1)
    b.inputs['Roughness'].default_value = 0.8
    rhx._mat_cache['foamalpha'] = m
    return m


def _tree(coll, name, x, y, z, s, rnd, trunk_h=2.6):
    tm = rhx.omesh('tree_trunk_%.1f' % trunk_h, [(0, 0, trunk_h / 2, 0.3, 0.3, trunk_h)])
    rhx.put(coll, name + '_t', tm, (x, y, z), rnd.uniform(0, 3), M.get('wood'), s)
    for i in range(3):
        bm = rhx.blob('blob_%d' % rnd.randrange(4), rnd.randrange(4) + 11)
        r = rnd.uniform(1.4, 2.3) * s
        ox, oy = rnd.uniform(-1, 1) * s, rnd.uniform(-1, 1) * s
        rhx.put(coll, '%s_c%d' % (name, i), bm, (x + ox, y + oy, z + trunk_h * s + rnd.uniform(0.3, 1.6) * s), rnd.uniform(0, 3),
                [M.get('foliage'), rhx.flat('leaf2', (0.05, 0.17, 0.045), 0.8, noise=0.5)][i % 2], r)


def _palm(coll, name, x, y, z, s, rnd):
    seed = rnd.randrange(3)
    parts_t, parts_f = [], []
    h, lean = 7.5, rnd.uniform(-0.8, 0.8)
    n = 6
    for i in range(n):
        t = i / n
        parts_t.append((lean * t * t, 0, h * (t + 0.5 / n), 0.34 - 0.12 * t, 0.34 - 0.12 * t, h / n * 1.05))
    top = (lean, 0, h)
    for k in range(9):
        parts_f.append((top[0], top[1], top[2], 0.7, 3.8, 0.04, k * 2 * math.pi / 9 + rnd.uniform(-0.2, 0.2), -0.35 - rnd.uniform(0, 0.3), 'y0'))
    mt = rhx.omesh('palm_t_%d' % seed, parts_t) if False else rhx.omesh('palm_t_%d_%.2f' % (seed, lean), parts_t)
    mf = rhx.omesh('palm_f_%d_%.2f_%d' % (seed, lean, int(rnd.random() * 1000)), parts_f)
    rhx.put(coll, name + '_t', mt, (x, y, z), rnd.uniform(0, 6), rhx.flat('palmtrunk', (0.2, 0.15, 0.1), 0.9, noise=0.4), s)
    rhx.put(coll, name + '_f', mf, (x, y, z), rnd.uniform(0, 6), rhx.flat('palmleaf', (0.06, 0.2, 0.05), 0.7, noise=0.4), s)


# ---------------- water / revetment / banks ----------------

def revetment(coll):
    stone = rhx.stone('revet', (0.22, 0.2, 0.17), (0.12, 0.115, 0.1), 1.0)
    algae = rhx.flat('algae', (0.03, 0.07, 0.03), 0.9, noise=0.5)
    rubber = M.get('rubber')
    for s in (-1, 1):
        n = 'RIV_rev_%s' % ('E' if s > 0 else 'W')
        common.box(coll, n + '_face', (s * 74.95, 0, -1.75), (0.1, 240, 3.5), stone)
        common.box(coll, n + '_algae', (s * 74.9, 0, WATER_Z), (0.14, 240, 0.55), algae)
        common.box(coll, n + '_kerb', (s * 75.4, 0, 0.12), (0.8, 240, 0.24), M.get('concrete'))
        joints = [(0, 0.0, 0, 0.14, 0.26, 3.5)]
        jp = [(-0.0, y, -1.75, 0.14, 0.3, 3.5) for y in range(-110, 120, 11)]
        common.add_obj(coll, n + '_joints', rhx.omesh('rev_joints', jp), (s * 74.9, 0, 0), 0, M.get('dark_concrete'))
        for y in range(-105, 110, 15):  # tyre fenders + mooring bollards
            common.add_obj(coll, '%s_tyre_%d' % (n, y), rhx.cyl_x('tyre', 0.32, 0.4, 12), (s * 74.7, y + 3, -1.05), 0, rubber)
            common.cylinder(coll, '%s_bol_%d' % (n, y), (s * 75.6, y, 0.45), 0.17, 0.5, M.get('dark_steel'), 8)
        for y in (-80, -35, 45, 90):  # ladders down to the water
            rails = [(0, -0.22, -1.6, 0.05, 0.05, 3.4), (0, 0.22, -1.6, 0.05, 0.05, 3.4)]
            rails += [(0, 0, -3.0 + 0.4 * k, 0.05, 0.44, 0.04) for k in range(8)]
            common.add_obj(coll, '%s_ladder_%d' % (n, y), rhx.omesh('rev_ladder', rails), (s * 74.8, y, 0.1), 0, M.get('steel'))


def banks(coll):
    """Beyond the 240 m revetment the banks are sloped mud with reeds, palms and trees."""
    rnd = random.Random(21)
    mud = rhx.flat('mud', (0.07, 0.058, 0.042), 0.55, noise=0.45)
    for s in (-1, 1):
        for y0, y1 in ((120, 460), (-460, -120)):
            L = y1 - y0
            me = rhx.omesh('bank_slope', [(0, 0, 0, L, 7.0, 0.5, 0.0, 0.12)])
            o = common.add_obj(coll, 'RIV_bank_%d_%d' % (s, y0), rhx.omesh('bank_slope_%d' % L, [(0, 0, 0, L, 7.0, 0.5, 0.0, 0.12)]),
                               (s * 78.0, (y0 + y1) / 2, -1.25), -s * math.pi / 2, mud)
            wm = rhx.omesh('bank_foam_%d' % L, [(0, 0, 0, L, 1.2, 0.04)])
            common.add_obj(coll, 'RIV_bank_foam_%d_%d' % (s, y0), wm, (s * 75.2, (y0 + y1) / 2, WATER_Z + 0.02), -s * math.pi / 2, _foam_mat())
        for k in range(150):  # vegetation, denser away from the quay
            y = rnd.uniform(122, 460) * rnd.choice((-1, 1))
            x = s * rnd.uniform(80, 150)
            z = -0.8
            if rnd.random() < 0.35:
                _palm(coll, 'RIV_palm_%d_%d' % (s, k), x, y, z, rnd.uniform(0.8, 1.3), rnd)
            else:
                _tree(coll, 'RIV_tree_%d_%d' % (s, k), x, y, z, rnd.uniform(0.9, 1.7), rnd)
        for k in range(120):  # reeds / shrubs on the waterline
            y = rnd.uniform(122, 460) * rnd.choice((-1, 1))
            x = s * rnd.uniform(75.5, 80)
            bm = rhx.blob('blob_%d' % rnd.randrange(4), rnd.randrange(4) + 11)
            rhx.put(coll, 'RIV_shrub_%d_%d' % (s, k), bm, (x, y, -1.2), rnd.uniform(0, 3), rhx.flat('reed', (0.1, 0.17, 0.05), 0.8, noise=0.5),
                    (rnd.uniform(0.8, 1.6), rnd.uniform(0.8, 1.6), rnd.uniform(0.5, 1.0)))


# ---------------- boats ----------------

_PAINTS = ['#2f6f8f', '#c0392b', '#d9a21a', '#2f7d4f', '#7a3b8f', '#e07a2a']


def long_tails(coll):
    # (x, y, yaw, paint idx, moored)
    spec = ((-30, 60, 0.4, 0, 0), (35, -70, -0.3, 1, 0), (-10, -100, 1.2, 2, 0), (59.5, -14, 0.04, 3, 1), (-58, 12, -0.05, 4, 1),
            (45, 38, -1.2, 5, 0), (-45, -45, 1.9, 1, 0))
    for i, (x, y, yaw, pi, moored) in enumerate(spec):
        col = M.paint(_PAINTS[pi])
        z = WATER_Z + 0.2
        hm = rhx.hull('lt_hull', 7.2, 1.1, 0.5, bow=0.3, keel=0.5)
        rhx.put(coll, 'RIV_lt_%d_hull' % i, hm, (x, y, z), yaw, col)
        parts = []
        for px in (-0.45, 0.45):  # canopy posts + roof, bench seats
            for py in (-1.5, 1.2):
                parts.append((px, py, 0.8, 0.05, 0.05, 1.6))
        parts += [(0, -0.2, 1.65, 1.4, 3.8, 0.06), (0, -0.2, 1.72, 1.1, 3.4, 0.05), (0, -0.2, 0.35, 0.9, 2.6, 0.06),
                  (0, 3.5, 0.55, 0.06, 0.6, 0.5, 0.0, 0.5),  # bow prow
                  (0, -3.5, 0.55, 0.3, 0.5, 0.5)]  # engine block
        rhx.put(coll, 'RIV_lt_%d_up' % i, rhx.omesh('lt_up', parts), (x, y, z), yaw, rhx.flat('lt_wood', (0.3, 0.2, 0.1), 0.7, noise=0.4))
        shaft = [(0, -3.5, 0.9, 0.06, 3.2, 0.06, math.pi, -0.28, 'y0'), (0, -6.5, 0.0, 0.3, 0.05, 0.2)]
        rhx.put(coll, 'RIV_lt_%d_shaft' % i, rhx.omesh('lt_shaft', shaft), (x, y, z), yaw, M.get('dark_steel'))
        rhx.put(coll, 'RIV_lt_%d_flag' % i, rhx.omesh('lt_flag', [(0, 3.6, 0.9, 0.02, 0.5, 0.3, 0.2, 0.0), (0, 3.6, 0.9, 0.04, 0.04, 0.8)]), (x, y, z), yaw,
                M.paint('#e0b52a'))
        if not moored:
            wk = rhx.omesh('lt_wake', [(0.0, -7.0, 0.0, 1.4, 6.0, 0.02), (-1.3, -9.0, 0.0, 0.5, 8.0, 0.02, 0.18), (1.3, -9.0, 0.0, 0.5, 8.0, 0.02, -0.18)])
            rhx.put(coll, 'RIV_lt_%d_wake' % i, wk, (x, y, WATER_Z + 0.03), yaw, _foam_mat())


def _ferry_meshes(L, W):
    k = 'ferry_%d_%d' % (L, W)
    hw = W / 2
    white = [(0, -L * 0.08, 1.3, W * 0.8, L * 0.6, 2.4), (0, -L * 0.08, 2.6, W * 0.86, L * 0.64, 0.18),
             (0, L * 0.12, 3.5, W * 0.5, L * 0.18, 1.8), (0, L * 0.12, 4.5, W * 0.56, L * 0.2, 0.15)]
    glass = [(sx * (W * 0.4 + 0.02), -L * 0.08, 1.45, 0.05, L * 0.52, 0.85) for sx in (-1, 1)]
    glass += [(0, L * 0.22 + 0.03, 3.6, W * 0.42, 0.05, 0.8), (-W * 0.25 - 0.02, L * 0.12, 3.6, 0.05, L * 0.12, 0.8), (W * 0.25 + 0.02, L * 0.12, 3.6, 0.05, L * 0.12, 0.8)]
    glass += [(0, -L * 0.08 + L * 0.3 + 0.03, 1.4, W * 0.6, 0.05, 0.8)]
    rails = []
    for sx in (-1, 1):
        rails.append((sx * (hw - 0.15), 0, 0.95, 0.04, L * 0.8, 0.04))
        rails += [(sx * (hw - 0.15), y, 0.5, 0.04, 0.04, 1.0) for y in [(-0.4 + i / 8 * 0.8) * L for i in range(9)]]
    rails += [(0, L * 0.12, 5.3, 0.06, 0.06, 1.4), (0, L * 0.12, 5.8, 0.8, 0.05, 0.05)]  # mast
    trim = [(sx * (hw + 0.02), 0, -0.2, 0.05, L * 0.9, 0.45) for sx in (-1, 1)]  # blue band along hull
    return k, white, glass, rails, trim


def ferry(coll, name, loc, yaw, L=24, W=6.2, deck_z=0.5):
    k, white, glass, rails, trim = _ferry_meshes(L, W)
    hm = rhx.hull('ferry_hull_%d' % L, L, W, 1.6, bow=0.22, keel=0.7)
    z = loc[2]
    rhx.put(coll, name + '_hull', hm, (loc[0], loc[1], z), yaw, M.paint('#1d3f5f', 0.5))
    rhx.put(coll, name + '_white', rhx.omesh(k + 'w', white), (loc[0], loc[1], z), yaw, M.get('paint_white'))
    rhx.put(coll, name + '_glass', rhx.omesh(k + 'g', glass), (loc[0], loc[1], z), yaw, M.get('glass_dark'))
    rhx.put(coll, name + '_rail', rhx.omesh(k + 'r', rails), (loc[0], loc[1], z), yaw, M.get('steel'))
    rhx.put(coll, name + '_band', rhx.omesh(k + 't', trim), (loc[0], loc[1], z), yaw, M.paint('#2a6fb0'))
    lights = [(-W / 2 + 0.1, L * 0.42, 1.1, 0.18, 0.18, 0.18), (W / 2 - 0.1, L * 0.42, 1.1, 0.18, 0.18, 0.18), (0, L * 0.12, 4.75, 0.3, 0.3, 0.12)]
    rhx.put(coll, name + '_lamp', rhx.omesh(k + 'l', lights), (loc[0], loc[1], z), yaw, M.get('sodium'))
    # life rings + fenders
    rhx.put(coll, name + '_ring', rhx.omesh(k + 'ring', [(sx * (W * 0.43), -L * 0.08 + 3, 1.7, 0.08, 0.6, 0.6) for sx in (-1, 1)]), (loc[0], loc[1], z), yaw, M.get('paint_red'))


def boats(coll):
    # docked ferry detail is layered onto the layout hull (62.7,0): windows, band, rails, lights
    ferry_detail_dock(coll)
    # mid-crossing ferry with wake
    x, y = 22, -20
    yaw = 1.75
    ferry(coll, 'RIV_ferry_cross', (x, y, WATER_Z + 0.55), yaw)
    wk = rhx.omesh('ferry_wake', [(0, -16, 0, 5.5, 8, 0.02), (-4.2, -22, 0, 1.2, 22, 0.02, 0.16), (4.2, -22, 0, 1.2, 22, 0.02, -0.16),
                                  (0, -30, 0, 10, 14, 0.02)])
    rhx.put(coll, 'RIV_ferry_wake', wk, (x, y, WATER_Z + 0.03), yaw, _foam_mat())
    ferry(coll, 'RIV_ferry_far', (-18, 95, WATER_Z + 0.55), -0.15, L=20, W=5.4)


def ferry_detail_dock(coll):
    bx0, by0 = 62.7, 0.0
    z0 = WATER_Z + 0.5   # layout hull top
    k, white, glass, rails, trim = _ferry_meshes(26, 6.0)
    # layout hull is 6x26 box with deck at +0.5; add glass/rails/band onto it (cabin box already exists in layout)
    rhx.put(coll, 'RIV_dock_glass', rhx.omesh('dock_glass', [(sx * 2.43, -2, 1.7, 0.05, 13, 0.9) for sx in (-1, 1)] + [(0, 5.55, 1.7, 4.2, 0.05, 0.9)]),
            (bx0, by0, WATER_Z), 0, M.get('glass_dark'))
    rhx.put(coll, 'RIV_dock_band', rhx.omesh('dock_band', [(sx * 3.03, 0, 0.25, 0.05, 25.6, 0.4) for sx in (-1, 1)]), (bx0, by0, WATER_Z), 0, M.paint('#2a6fb0'))
    rl = []
    for sx in (-1, 1):
        rl.append((sx * 2.8, 0, 1.45, 0.04, 22, 0.04))
        rl += [(sx * 2.8, y, 1.0, 0.04, 0.04, 0.95) for y in range(-11, 12, 2)]
    rl += [(0, -2, 5.3, 0.06, 0.06, 1.4)]
    rhx.put(coll, 'RIV_dock_rail', rhx.omesh('dock_rail', rl), (bx0, by0, WATER_Z), 0, M.get('steel'))
    rhx.put(coll, 'RIV_dock_lamps', rhx.omesh('dock_lamps', [(-2.9, 12.5, 1.3, 0.18, 0.18, 0.18), (2.9, 12.5, 1.3, 0.18, 0.18, 0.18), (0, -2, 6.0, 0.3, 0.3, 0.12)]),
            (bx0, by0, WATER_Z), 0, M.get('sodium'))
    for i in range(7):  # hanging fenders
        common.add_obj(coll, 'RIV_dock_fender_%d' % i, rhx.cyl_x('tyre', 0.32, 0.4, 12), (bx0 - 3.2, -9 + i * 3, WATER_Z + 0.35), 0, M.get('rubber'))


# ---------------- piers ----------------

def tha_chang(coll):
    """East (Tha Chang) pier: canopy, queue shelter, booth detail, turnstiles, signs, sloped gangway, pontoon trim."""
    steel = rhx.flat('roofblue', (0.1, 0.28, 0.42), 0.5, 0.5)
    white = M.get('paint_white')
    sign = rhx.flat('sign_blue', (0.9, 0.95, 1.0), 0.5, emit=(0.8, 0.9, 1.0), emit_s=1.2)
    posts = []
    for x in (84, 91, 98, 105):
        for y in (-12, 12):
            posts.append((x, y, 2.3, 0.22, 0.22, 4.6))
    rhx.put(coll, 'RIV_th_posts', rhx.omesh('th_posts', [(p[0], p[1], p[2], p[3], p[4], p[5]) for p in posts]), (0, 0, 0), 0, M.get('dark_steel'))
    roof = [(94.5, 0, 4.85, 25, 27, 0.14, 0.0, 0.0), (94.5, 0, 5.3, 25.5, 0.3, 0.1)] + [(x, 0, 4.7, 0.12, 27, 0.18) for x in range(83, 107, 3)]
    rhx.put(coll, 'RIV_th_roof', rhx.omesh('th_roof', roof), (0, 0, 0), 0, steel)
    rhx.put(coll, 'RIV_th_fascia', rhx.omesh('th_fascia', [(82, 0, 4.7, 0.2, 27.4, 0.5), (107, 0, 4.7, 0.2, 27.4, 0.5)]), (0, 0, 0), 0, white)
    rhx.put(coll, 'RIV_th_sign', rhx.omesh('th_sign', [(81.6, 0, 5.9, 0.15, 9, 1.2)]), (0, 0, 0), 0, sign)
    # tube lights under the roof
    rhx.put(coll, 'RIV_th_tubes', rhx.omesh('th_tubes', [(x, y, 4.55, 0.1, 2.0, 0.06) for x in (86, 94, 102) for y in (-8, 0, 8)]), (0, 0, 0), 0,
            rhx.flat('tube', (1, 1, 1), 0.4, emit=(0.9, 0.95, 1.0), emit_s=6.0))
    # ticket booth (layout box sits at 98, +14, 3 m cube): window, awning, counter, roof overhang, sign
    rhx.put(coll, 'RIV_th_booth', rhx.omesh('th_booth', [(0, -1.52, 1.7, 1.8, 0.06, 1.0), (0, -1.0, 1.1, 2.2, 0.8, 0.12), (0, 0, 3.1, 3.6, 3.6, 0.16),
                                                          (0, -1.75, 2.5, 3.0, 1.3, 0.08, 0.0, -0.35)]), (98, 14, 0), 0, M.get('dark_steel'))
    rhx.put(coll, 'RIV_th_booth_glass', rhx.omesh('th_booth_g', [(0, -1.53, 1.7, 1.6, 0.04, 0.8)]), (98, 14, 0), 0, M.get('glass_dark'))
    rhx.put(coll, 'RIV_th_booth_sign', rhx.omesh('th_booth_s', [(0, -1.55, 2.75, 2.0, 0.05, 0.3)]), (98, 14, 0), 0, M.get('neon_red'))
    # turnstiles at the queue mouth
    for i, y in enumerate((-9, -3, 3, 9)):
        common.box(coll, 'RIV_th_turn_%d' % i, (96.5, y, 0.55), (0.2, 0.15, 1.1), M.get('steel'))
        common.box(coll, 'RIV_th_turnbar_%d' % i, (96.5, y, 0.95), (0.7, 0.05, 0.05), M.get('hazard'))
    for i, y in enumerate((-16, 16)):  # bins
        common.cylinder(coll, 'RIV_th_bin_%d' % i, (104, y, 0.45), 0.3, 0.9, rhx.flat('bin', (0.1, 0.35, 0.15), 0.6), 10)
    # sloped gangway quay -> pontoon (high end at the quay edge x=75)
    gm = rhx.omesh('gang_slope', [(0, 0, 0, 3.0, 3.3, 0.12, 0.0, 0.3), (-1.5, 0, 0.55, 0.05, 3.3, 0.9, 0.0, 0.3), (1.5, 0, 0.55, 0.05, 3.3, 0.9, 0.0, 0.3)])
    common.add_obj(coll, 'RIV_th_gang', gm, (73.5, 0, -0.5), -math.pi / 2, M.get('steel'))
    # pontoon: hazard edge, cleats, tyres
    common.box(coll, 'RIV_th_pont_edge', (66.1, 0, -0.95), (0.25, 16, 0.1), M.get('hazard'))
    for i, y in enumerate(range(-7, 8, 3)):
        common.add_obj(coll, 'RIV_th_pont_tyre_%d' % i, rhx.cyl_x('tyre', 0.28, 0.35, 10), (65.8, y, -1.4), 0, M.get('rubber'))
        common.cylinder(coll, 'RIV_th_cleat_%d' % i, (66.6, y, -0.85), 0.07, 0.2, M.get('steel'), 6)


def wang_lang(coll):
    """West (Wang Lang) pier: roof posts, shop fronts on the pink walls, hanging lamps, sloped gangway, signs."""
    post = M.get('dark_steel')
    pm = []
    for (cx, cy) in ((-102, 14), (-102, -14)):
        for dx in (-9.5, 9.5):
            for dy in (-6.5, 6.5):
                pm.append((cx + dx, cy + dy, 2.2, 0.2, 0.2, 4.4))
    rhx.put(coll, 'RIV_wl_posts', rhx.omesh('wl_posts', pm), (0, 0, 0), 0, post)
    sign = rhx.flat('sign_green', (0.85, 1.0, 0.9), 0.5, emit=(0.7, 1.0, 0.8), emit_s=1.2)
    rhx.put(coll, 'RIV_wl_sign', rhx.omesh('wl_sign', [(-91.7, 0, 5.4, 0.15, 8, 1.1)]), (0, 0, 0), 0, sign)
    lamp = rhx.flat('hang', (1, 0.8, 0.5), 0.5, emit=(1.0, 0.7, 0.35), emit_s=8.0)
    rhx.put(coll, 'RIV_wl_lamps', rhx.omesh('wl_lamps', [(x, y, 4.0, 0.25, 0.25, 0.25) for x in (-108, -102, -96) for y in (-14, 14)]), (0, 0, 0), 0, lamp)
    for s, yw in ((1, 19.8), (-1, -19.8)):  # shop fronts on the pink walls (facing the pier)
        fm = [(dx, 0, 1.1, 2.2, 0.06, 2.0) for dx in (-5.5, -1.8, 1.8, 5.5)]
        shut = rhx.omesh('wl_shop_%d' % s, [(p[0], s * (-0.0) , p[2], p[3], p[4], p[5]) for p in fm])
        rhx.put(coll, 'RIV_wl_shop_%d' % s, shut, (-106 if s > 0 else -102, yw - s * 0.25, 0), 0, M.paint(['#8a2a2a', '#2a5a7a'][s > 0]))
        aw = rhx.omesh('wl_awn_%d' % s, [(dx, -s * 0.6, 2.4, 2.8, 1.4, 0.06, 0.0, 0.0) for dx in (-5.5, -1.8, 1.8, 5.5)])
        rhx.put(coll, 'RIV_wl_awn_%d' % s, aw, (-106 if s > 0 else -102, yw - s * 0.25, 0), 0, rhx.flat('awn%d' % s, (0.7, 0.25, 0.15) if s > 0 else (0.2, 0.5, 0.6), 0.9))
        rhx.put(coll, 'RIV_wl_shopsign_%d' % s, rhx.omesh('wl_ss_%d' % s, [(dx, -s * 0.05, 3.3, 2.4, 0.06, 0.4) for dx in (-5.5, 1.8)]),
                (-106 if s > 0 else -102, yw - s * 0.25, 0), 0, M.get('neon_cyan' if s > 0 else 'neon_red'))
    gm = rhx.omesh('gang_slope', [(0, 0, 0, 3.0, 3.3, 0.12, 0.0, 0.3), (-1.5, 0, 0.55, 0.05, 3.3, 0.9, 0.0, 0.3), (1.5, 0, 0.55, 0.05, 3.3, 0.9, 0.0, 0.3)])
    common.add_obj(coll, 'RIV_wl_gang', gm, (-73.5, 0, -0.5), math.pi / 2, M.get('steel'))
    common.box(coll, 'RIV_wl_pont_edge', (-66.1, 0, -0.95), (0.25, 16, 0.1), M.get('hazard'))
    for i, y in enumerate(range(-7, 8, 3)):
        common.add_obj(coll, 'RIV_wl_pont_tyre_%d' % i, rhx.cyl_x('tyre', 0.28, 0.35, 10), (-65.8, y, -1.4), 0, M.get('rubber'))
    # stall goods + crates, benches already from layout
    for i, (x, y) in enumerate(((-100, -12), (-100, 9))):
        parts = [(dx, 0, 1.15, 0.5, 0.4, 0.3) for dx in (-1.0, -0.3, 0.4, 1.0)]
        rhx.put(coll, 'RIV_wl_goods_%d' % i, rhx.omesh('wl_goods', parts), (x, y, 0), 0, rhx.flat('goods%d' % (i % 2), (0.8, 0.45, 0.1), 0.6))


def plaza(coll):
    """Riverfront plaza X[110,146] Y[-20,20] between the east quay and Yaowarat."""
    rnd = random.Random(5)
    common.box(coll, 'RIV_plaza', (128, 0, -0.15), (36, 40, 0.3), M.get('tiles'))
    common.box(coll, 'RIV_plaza_kerb_n', (128, 20, 0.075), (36, 0.3, 0.15), M.get('concrete'))
    common.box(coll, 'RIV_plaza_kerb_s', (128, -20, 0.075), (36, 0.3, 0.15), M.get('concrete'))
    grid = [(128, y, 0.0, 36, 0.06, 0.02) for y in range(-18, 20, 6)] + [(x, 0, 0.0, 0.06, 40, 0.02) for x in range(113, 146, 6)]
    common.add_obj(coll, 'RIV_plaza_grid', rhx.omesh('plaza_grid', grid), (0, 0, 0.0), 0, M.get('dark_concrete'))
    for i, (x, y) in enumerate(((116, -14), (116, 14), (140, -14), (140, 14))):  # planters with shrubs
        common.box(coll, 'RIV_planter_%d' % i, (x, y, 0.3), (4, 2.4, 0.6), M.get('concrete'))
        bm = rhx.blob('blob_%d' % (i % 4), 11 + i % 4)
        rhx.put(coll, 'RIV_planter_bush_%d' % i, bm, (x, y, 0.9), i, M.get('foliage'), 1.3)
    for i in range(6):  # bollards along the river edge
        common.cylinder(coll, 'RIV_plaza_bol_%d' % i, (111.5, -15 + i * 6, 0.45), 0.13, 0.9, M.get('hazard'), 8)
    for i in range(25):  # litter / wear
        rhx.put(coll, 'RIV_lit_%d' % i, rhx.omesh('lit_%d' % (i % 5), [(0, 0, 0.03, rnd.uniform(0.1, 0.4), rnd.uniform(0.1, 0.3), 0.02)]),
                (rnd.uniform(112, 145), rnd.uniform(-19, 19), 0.0), rnd.uniform(0, 3), rhx.flat('lit%d' % (i % 4), [(0.8, 0.8, 0.75), (0.3, 0.2, 0.1), (0.1, 0.3, 0.6), (0.6, 0.1, 0.1)][i % 4], 0.8))
    for i in range(10):  # stains
        common.box(coll, 'RIV_stain_%d' % i, (rnd.uniform(112, 145), rnd.uniform(-19, 19), 0.002), (rnd.uniform(0.8, 2.5), rnd.uniform(0.6, 1.8), 0.005), M.get('wet_asphalt'), rnd.uniform(0, 3))


# ---------------- Wat Arun style prang ----------------

def _tower(P, x, y, z0, h, base, tiers, detail=True):
    """Tapering tiered prang: accumulates oriented-box parts into P[mat]."""
    th = h / tiers
    for i in range(tiers):
        f = i / tiers
        w = base * (1 - 0.82 * (f ** 0.9))
        z = z0 + th * (i + 0.5)
        P['body'].append((x, y, z, w, w, th * 0.92))
        P['trim'].append((x, y, z0 + th * (i + 1) - 0.12, w + 0.7, w + 0.7, 0.28))
        if detail and i < tiers * 0.65:
            nw = w * 0.28
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                P['dark'].append((x + dx * w / 2, y + dy * w / 2, z, nw if dy else 0.3, nw if dx else 0.3, th * 0.45))
            for cx, cy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                P['garuda'].append((x + cx * (w / 2 + 0.05), y + cy * (w / 2 + 0.05), z, 0.9, 0.9, th * 0.7))
    top = z0 + h
    P['gold'] += [(x, y, top + 1.5, base * 0.07, base * 0.07, 3.0), (x, y, top + 3.6, base * 0.035, base * 0.035, 1.8)]
    P['gold'] += [(x, y, top + 2.4 + 0.5 * k, base * 0.16 - 0.02 * base * k, base * 0.16 - 0.02 * base * k, 0.08) for k in range(4)]
    for k in range(3):  # trident prongs
        P['gold'].append((x + (k - 1) * base * 0.045, y, top + 5.2, 0.05, 0.05, 1.4, 0.0, 0.0))


def prang(coll):
    """Temple prang group downriver (west bank, anchor landmark_wat_arun ~(-150,-140)): 3 terraces, main ~76 m, 4 satellites."""
    cx, cy = -150, -140
    P = {k: [] for k in ('body', 'trim', 'dark', 'garuda', 'gold', 'base', 'step', 'wall')}
    zg = -0.8
    # three stepped terraces + stairs
    for i, (w, hh) in enumerate(((52, 3.0), (40, 3.2), (30, 3.4))):
        z0 = zg + sum(t[1] for t in ((52, 3.0), (40, 3.2), (30, 3.4))[:i])
        P['base'].append((cx, cy, z0 + hh / 2, w, w, hh))
        P['trim'].append((cx, cy, z0 + hh, w + 0.5, w + 0.5, 0.3))
        for sx in (-1, 1):
            for k in range(8):
                P['step'].append((cx + sx * (w / 2 + 0.2 + (7 - k) * 0.0), cy, z0 + hh - (k + 0.5) * hh / 8, 0.35 + (7 - k) * 0.12, 6.0, hh / 8))
        for sy in (-1, 1):
            for k in range(8):
                P['step'].append((cx, cy + sy * (w / 2 + 0.2), z0 + hh - (k + 0.5) * hh / 8, 6.0, 0.35 + (7 - k) * 0.12, hh / 8))
    ztop = zg + 3.0 + 3.2 + 3.4
    _tower(P, cx, cy, ztop, 64, 18, 16)
    for dx, dy in ((12.5, 12.5), (-12.5, 12.5), (12.5, -12.5), (-12.5, -12.5)):
        _tower(P, cx + dx, cy + dy, zg + 6.2, 24, 8, 9)
    # cloister wall around the compound with gate gaps
    for sx, sy, ln in ((0, 38, 76), (0, -38, 76), (38, 0, 76), (-38, 0, 76)):
        P['wall'].append((cx + sx, cy + sy, zg + 1.6, ln if sy else 0.8, 0.8 if sy else ln, 3.2))
    mats = {'body': rhx.flat('arun', (0.72, 0.7, 0.62), 0.8, noise=0.25), 'trim': M.paint('#3f8f8a', 0.6), 'dark': M.get('dark_concrete'),
            'garuda': M.paint('#b25b3a', 0.7), 'gold': rhx.flat('gold', (0.85, 0.62, 0.2), 0.3, 1.0), 'base': M.get('limestone'),
            'step': M.get('concrete'), 'wall': M.get('plaster')}
    for k, parts in P.items():
        if parts:
            common.add_obj(coll, 'RIV_prang_' + k, rhx.omesh('prang_' + k, parts), (0, 0, 0), 0, mats[k])


def build(layouts, colls):
    c = colls['AREA_river']
    z, p = layout(layouts, c)
    plaza(c)
    revetment(c)
    banks(c)
    long_tails(c)
    boats(c)
    tha_chang(c)
    wang_lang(c)
    prang(c)
    print('river zones', z, 'props', p)
