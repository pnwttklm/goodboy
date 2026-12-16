"""AREA_hospital: Siriraj-style campus from layouts.json + street linking Wang Lang pier to the gate."""
import math
import random
import zlib
import common
import materials as M
import transforms as T
import rhx


def layout(layouts, coll):
    s = layouts['hospital']
    return common.place_zones('hospital', s['zones'], coll), common.place_props('hospital', s['props'], coll)


def W(xl, zl, z=0.0):
    v = T.to_world('hospital', (xl, 0, zl))
    return (v.x, v.y, z)


def street(coll):
    """Hospital street X[-138,-110] Y[-60,60] Z=0."""
    common.box(coll, 'HOS_street', (-124, 0, -0.15), (28, 120, 0.3), M.get('asphalt'))
    common.box(coll, 'HOS_street_centre', (-124, 0, 0.02), (0.18, 120, 0.02), M.get('road_line'))
    for s in (-1, 1):
        common.box(coll, 'HOS_street_path_%d' % s, (-124, s * 57, 0.075), (28, 6, 0.15), M.get('tiles'))


def street_detail(coll, rnd):
    dash = [(-124, y, 0.0, 0.15, 3.0, 0.02) for y in range(-56, 58, 8)]
    edge = [(-137.4, 0, 0.0, 0.14, 120, 0.02), (-110.6, 0, 0.0, 0.14, 120, 0.02)]
    common.add_obj(coll, 'HOS_st_lines', rhx.omesh('hos_st_lines', dash + edge), (0, 0, 0.012), 0, M.get('road_line'))
    kerb = [(-138.2, 0, 0.1, 0.4, 120, 0.2), (-109.8, 0, 0.1, 0.4, 120, 0.2)]
    common.add_obj(coll, 'HOS_st_kerb', rhx.omesh('hos_st_kerb', kerb), (0, 0, 0), 0, M.get('concrete'))
    for i, (x, y) in enumerate(((-130, -22), (-118, 30), (-126, 4))):  # manholes / drains
        common.cylinder(coll, 'HOS_manhole_%d' % i, (x, y, 0.012), 0.45, 0.03, M.get('dark_steel'), 12)
    for i in range(14):  # patches, cracks, oil
        x, y = rnd.uniform(-136, -112), rnd.uniform(-55, 55)
        common.box(coll, 'HOS_patch_%d' % i, (x, y, 0.008), (rnd.uniform(0.6, 3), rnd.uniform(0.6, 4), 0.004), M.get('wet_asphalt'), rnd.uniform(0, 3))
    for i in range(8):
        x, y = rnd.uniform(-136, -112), rnd.uniform(-55, 55)
        common.box(coll, 'HOS_crack_%d' % i, (x, y, 0.016), (0.04, rnd.uniform(2, 6), 0.004), M.get('paint_black'), rnd.uniform(0, 3))
    # abandoned cars (clear of the centre lane the player walks)
    for i, (x, y, yaw, col) in enumerate(((-134, -14, 1.7, '#6b3b36'), (-114, 18, 1.45, '#46586b'), (-133, 36, 1.2, '#8a8a82'), (-116, -34, 1.9, '#c0a030'))):
        common.car(coll, 'HOS_wreck_%d' % i, (x, y, 0), yaw, col)
    for i, y in enumerate((-45, 45)):  # bus shelter
        common.add_obj(coll, 'HOS_shelter_%d' % i, rhx.omesh('hos_shelter', [(0, 0, 2.3, 3.6, 1.4, 0.1), (-1.7, -0.6, 1.1, 0.08, 0.08, 2.2), (1.7, -0.6, 1.1, 0.08, 0.08, 2.2),
                                                                              (0, 0.65, 1.0, 3.4, 0.05, 2.0)]), (-108.5, y, 0), math.pi / 2, M.get('steel'))


# ---------------- gate, guard post, cars ----------------

def fences_and_sandbags(coll):
    posts, rails = [], []
    sack = rhx.flat('sack', (0.34, 0.3, 0.2), 0.95, noise=0.5)
    for o in list(coll.objects):
        if o.name.startswith('hos_fence_') and not o.name.endswith('_cab'):
            L, h = o.dimensions.x, o.dimensions.z
            o.data.materials[0] = rhx.chainlink()  # shared mesh -> slot swap is fine for all fences of that size
            x, y, yaw = o.location.x, o.location.y, o.rotation_euler.z
            c, s = math.cos(yaw), math.sin(yaw)
            n = max(2, int(L / 3.5) + 1)
            for k in range(n):
                t = -L / 2 + L * k / (n - 1)
                posts.append((x + t * c, y + t * s, h / 2, 0.1, 0.1, h + 0.1))
            rails.append((x, y, h + 0.03, L, 0.05, 0.05, yaw))
            rails.append((x, y, h + 0.22, L, 0.04, 0.04, yaw))  # barbed strand
        elif o.name.startswith('hos_sandbags_') and not o.name.endswith('_cab'):
            L = o.dimensions.x
            rnd = random.Random(zlib.crc32(o.name.encode()))
            parts = []
            for r in range(4):
                nb = max(1, int(L / 0.6))
                for k in range(nb):
                    t = -L / 2 + (k + 0.5 + (0.5 if r % 2 else 0)) * (L / nb)
                    if abs(t) > L / 2 - 0.1 and r % 2:
                        continue
                    parts.append((t, 0, 0.1 + r * 0.18, L / nb * 0.96, 0.84, 0.2, rnd.uniform(-0.06, 0.06)))
            o.hide_render = False
            common.add_obj(coll, o.name + '_bags', rhx.omesh('bags_' + o.name, parts), o.location, o.rotation_euler.z, sack)
    common.add_obj(coll, 'HOS_fence_posts', rhx.omesh('hos_fence_posts', posts), (0, 0, 0), 0, M.get('dark_steel'))
    common.add_obj(coll, 'HOS_fence_rails', rhx.omesh('hos_fence_rails', rails), (0, 0, 0), 0, M.get('steel'))


def car_details(coll):
    lamp = rhx.flat('headlamp', (1, 0.95, 0.8), 0.3, emit=(1, 0.9, 0.7), emit_s=3.0)
    tail = rhx.flat('taillamp', (0.8, 0.05, 0.03), 0.4, emit=(1, 0.05, 0.03), emit_s=2.5)
    for o in list(coll.objects):
        if o.name.endswith('_cab') or not (o.name.startswith('hos_car_') or o.name.startswith('hos_taxi_') or o.name.startswith('HOS_wreck_') or o.name.startswith('HOS_gate_wreck_')):
            continue
        loc, yaw = o.location, o.rotation_euler.z
        parts = [(0, 2.22, 0.35, 1.8, 0.12, 0.18), (0, -2.22, 0.35, 1.8, 0.12, 0.18), (0, 2.21, 0.55, 0.9, 0.05, 0.16)]
        key = 'cardet_%s' % ('taxi' if 'taxi' in o.name else 'c')
        if 'taxi' in o.name:
            parts.append((0, -0.2, 1.62, 0.5, 0.2, 0.18))
        me = rhx.omesh(key, parts)
        common.add_obj(coll, o.name + '_det', me, loc, yaw, M.get('dark_steel'))
        common.add_obj(coll, o.name + '_hl', rhx.omesh('car_hl', [(sx * 0.62, 2.23, 0.62, 0.3, 0.04, 0.12) for sx in (-1, 1)]), loc, yaw, lamp)
        common.add_obj(coll, o.name + '_tl', rhx.omesh('car_tl', [(sx * 0.65, -2.23, 0.65, 0.3, 0.04, 0.1) for sx in (-1, 1)]), loc, yaw, tail)
        for wi, (wx, wy) in enumerate(((-0.9, 1.4), (0.9, 1.4), (-0.9, -1.4), (0.9, -1.4))):
            c, s = math.cos(yaw), math.sin(yaw)
            common.add_obj(coll, '%s_w%d' % (o.name, wi), rhx.cyl_x('wheel', 0.33, 0.24, 10),
                           (loc.x + wx * c - wy * s, loc.y + wx * s + wy * c, 0.33), yaw, M.get('rubber'))


def gate(coll):
    # arch with hospital sign above the gate opening (gate line x=-152, y in [-6,6])
    gx = -152.0
    pil = rhx.omesh('hos_arch', [(0, -6.5, 2.6, 1.0, 1.0, 5.2), (0, 6.5, 2.6, 1.0, 1.0, 5.2), (0, 0, 5.4, 1.2, 14, 0.5)])
    common.add_obj(coll, 'HOS_arch', pil, (gx, 0, 0), 0, M.get('plaster'))
    sign = rhx.flat('hos_sign', (0.95, 0.95, 0.95), 0.4, emit=(0.9, 0.95, 1.0), emit_s=1.5)
    common.add_obj(coll, 'HOS_arch_sign', rhx.omesh('hos_arch_sign', [(0.65, 0, 5.4, 0.1, 9, 0.9)]), (gx, 0, 0), 0, sign)
    red = rhx.flat('redcross', (0.8, 0.03, 0.03), 0.5, emit=(1, 0.05, 0.05), emit_s=3.0)
    common.add_obj(coll, 'HOS_arch_cross', rhx.omesh('hos_arch_cross', [(0.72, 0, 5.4, 0.06, 0.9, 0.3), (0.72, 0, 5.4, 0.06, 0.3, 0.9)]), (gx, 0, 0), 0, red)
    # barricade clutter outside the gate: skewed wrecks, tipped barrier, cones, hazard tape
    for i, (x, y, yaw, col) in enumerate(((-146, -9, 0.5, '#2f3f4f'), (-147, 10, -0.7, '#9a8a40'), (-143, 22, 0.2, '#a0a0a0'))):
        common.car(coll, 'HOS_gate_wreck_%d' % i, (x, y, 0), yaw, col)
    for i in range(10):
        a = -7 + i * 1.4
        common.cylinder(coll, 'HOS_cone_%d' % i, (-149.5 + 0.6 * math.sin(i), a, 0.25), 0.16, 0.5, rhx.flat('cone', (0.9, 0.3, 0.05), 0.6), 6)
    common.add_obj(coll, 'HOS_tape', rhx.omesh('hos_tape', [(0, 0, 0.95, 0.02, 15, 0.07, 0, 0), (0, 0, 0.8, 0.02, 15, 0.07, 0, 0)]), (-149.0, 0, 0), 0.0, M.get('paint_red'))
    common.add_obj(coll, 'HOS_tape_posts', rhx.omesh('hos_tape_posts', [(0, y, 0.55, 0.06, 0.06, 1.1) for y in (-7.5, 0, 7.5)]), (-149.0, 0, 0), 0, M.get('dark_steel'))
    # guard post: hut + awning over the desk
    gx0, gy0 = -158.0, 9.0
    hut = rhx.omesh('hos_hut', [(0, 0, 1.3, 3.2, 3.2, 2.6), (0, 0, 2.75, 4.0, 4.0, 0.18)])
    common.add_obj(coll, 'HOS_hut', hut, (gx0, gy0, 0), 0, M.get('plaster'))
    common.add_obj(coll, 'HOS_hut_glass', rhx.omesh('hos_hut_g', [(1.62, 0, 1.55, 0.05, 2.2, 0.9), (0, -1.62, 1.55, 2.2, 0.05, 0.9)]), (gx0, gy0, 0), 0, M.get('glass_dark'))
    common.add_obj(coll, 'HOS_hut_door', rhx.omesh('hos_hut_d', [(0, 1.62, 1.05, 1.0, 0.05, 2.1)]), (gx0, gy0, 0), 0, M.get('dark_steel'))
    aw = rhx.omesh('hos_awn', [(0, 0, 2.9, 5.0, 3.6, 0.08, 0.0, 0.0)] + [(sx * 2.4, sy * 1.7, 1.45, 0.08, 0.08, 2.9) for sx in (-1, 1) for sy in (-1, 1)])
    common.add_obj(coll, 'HOS_desk_awning', aw, (-155.4, 0, 0), 0, M.get('tarp'))
    # floodlight masts
    flood = rhx.flat('flood', (1, 1, 1), 0.3, emit=(1.0, 0.97, 0.9), emit_s=14.0)
    for i, (x, y) in enumerate(((-146, -16), (-146, 16), (-168, -30), (-168, 30))):
        common.add_obj(coll, 'HOS_mast_%d' % i, rhx.omesh('hos_mast', [(0, 0, 4.5, 0.18, 0.18, 9.0), (0, 0, 9.1, 2.6, 0.5, 0.6)]), (x, y, 0), math.pi / 2 if i < 2 else 0, M.get('dark_steel'))
        common.add_obj(coll, 'HOS_flood_%d' % i, rhx.omesh('hos_flood', [(dx, 0.28, 9.1, 0.38, 0.06, 0.45) for dx in (-0.9, -0.3, 0.3, 0.9)]), (x, y, 0), math.pi / 2 if i < 2 else 0, flood)


# ---------------- buildings ----------------

def _wing(coll, name, x, y, w, d, h, mat, yaw=0.0, z=0.0, floors=None):
    """Multi-storey ward block with facade windows, floor slabs, roof plant."""
    fh = 3.5
    parts = [(0, 0, h / 2, w, d, h)]
    me = rhx.omesh('wing_' + name, parts)
    common.add_obj(coll, name, me, (x, y, z), yaw, mat)
    slabs = [(0, 0, fh * k, w + 0.5, d + 0.5, 0.2) for k in range(1, int(h / fh))]
    roof = [(0, 0, h + 0.2, w + 0.8, d + 0.8, 0.4)]
    rnd = random.Random(zlib.crc32(name.encode()))
    for _ in range(3):
        roof.append((rnd.uniform(-w / 3, w / 3), rnd.uniform(-d / 3, d / 3), h + 0.9, rnd.uniform(1.5, 3), rnd.uniform(1.5, 3), 1.0))
    roof.append((w * 0.2, d * 0.15, h + 2.0, 3.0, 3.0, 3.0))
    common.add_obj(coll, name + '_slabs', rhx.omesh('wslab_' + name, slabs), (x, y, z), yaw, rhx.flat('slab', (0.55, 0.53, 0.48), 0.8, noise=0.3))
    common.add_obj(coll, name + '_roof', rhx.omesh('wroof_' + name, roof), (x, y, z), yaw, M.get('dark_concrete'))
    tank = rhx.cyl_x('tank', 1.1, 2.2, 10)
    common.add_obj(coll, name + '_tank', tank, (x + w * 0.05, y - d * 0.2, z + h + 1.5), yaw, M.get('steel'))
    # apron
    return me


def buildings(coll):
    main = rhx.facade('hosp_main', (0.76, 0.68, 0.5), floor_h=3.5, spacing=3.0, win_w=0.55, lit=0.2, emit=2.5)
    pale = rhx.facade('hosp_pale', (0.66, 0.68, 0.66), floor_h=3.5, spacing=3.2, win_w=0.6, lit=0.25, emit=2.5)
    # tower stacked on the main block (roof z=3.5): stepped wings
    base_z = 3.5
    _wing(coll, 'HOS_tower_a', -240, 0, 44, 50, 17.5, main, z=base_z)
    _wing(coll, 'HOS_tower_b', -244, 0, 30, 70, 10.5, pale, z=base_z)
    # balcony slabs on the entrance-facing elevation + red cross + lobby portico
    bal = [(0, 0, 3.5 * k, 1.2, 46, 0.16) for k in range(1, 5)]
    common.add_obj(coll, 'HOS_balcony', rhx.omesh('hos_balcony', bal), (-217.8, 0, base_z), 0, rhx.flat('balc', (0.8, 0.78, 0.7), 0.7))
    red = rhx.flat('redcross2', (0.8, 0.03, 0.03), 0.5, emit=(1, 0.05, 0.05), emit_s=3.0)
    common.add_obj(coll, 'HOS_tower_cross', rhx.omesh('hos_tcross', [(0, 0, 0, 0.2, 5.0, 1.4), (0, 0, 0, 0.2, 1.4, 5.0)]), (-217.5, 0, 17.0), 0, red)
    pil = [(x, y, 2.1, 0.5, 0.5, 4.2) for x in (-205.5,) for y in (-5.5, -1.8, 1.8, 5.5)] + [(-207.5, 0, 4.4, 5.5, 14, 0.4)]
    common.add_obj(coll, 'HOS_portico', rhx.omesh('hos_portico', pil), (0, 0, 0), 0, M.get('plaster'))
    # outlying wards beyond the compound wall, back block
    specs = (('w1', -240, 82, 46, 34, 24.5, main, 0.0), ('w2', -190, 80, 30, 24, 17.5, pale, 0.0), ('w3', -240, -82, 46, 34, 31.5, pale, 0.0),
             ('w4', -185, -78, 26, 22, 14.0, main, 0.0), ('w5', -296, 0, 28, 84, 28.0, main, 0.0), ('w6', -290, -70, 24, 30, 17.5, pale, 0.0))
    for nm, x, y, w, d, h, mat, yaw in specs:
        common.box(coll, 'HOS_pad_' + nm, (x, y, -0.35), (w + 8, d + 8, 0.6), M.get('concrete'))
        _wing(coll, 'HOS_' + nm, x, y, w, d, h, mat, yaw)
    for i, (x, y) in enumerate(((-215, -64), (-215, 64), (-160, 66), (-160, -66))):  # side-road trees
        _blobtree(coll, 'HOS_sidetree_%d' % i, x, y, 1.2)


def _blobtree(coll, name, x, y, s):
    common.add_obj(coll, name + '_t', rhx.omesh('hos_trunk', [(0, 0, 1.6, 0.35, 0.35, 3.2)]), (x, y, 0), 0, M.get('wood'))
    for i, (dx, dy, dz, r) in enumerate(((0, 0, 4.2, 2.4), (1.0, 0.6, 5.2, 1.7), (-0.9, -0.7, 5.0, 1.8))):
        rhx.put(coll, '%s_c%d' % (name, i), rhx.blob('blob_%d' % i, 11 + i), (x + dx * s, y + dy * s, dz * s), i, [M.get('foliage'), rhx.flat('leaf2', (0.05, 0.17, 0.045), 0.8, noise=0.5)][i % 2], r * s)


# ---------------- courtyard + interior ----------------

def courtyard(coll, rnd):
    paint = M.get('road_yellow')
    bays = [(x, y, 0.0, 0.12, 5.0, 0.02) for y in range(-48, -20, 4) for x in (-178.0,)] + [(-181, -48 + 4 * k, 0.0, 6, 0.12, 0.02) for k in range(8)]
    common.add_obj(coll, 'HOS_bays', rhx.omesh('hos_bays', [(b[0] + 2.5, b[1], 0, b[3], b[4], b[5]) for b in bays[:8]] + [(-179 - 0.0, -48 + 4 * k, 0, 5.5, 0.12, 0.02) for k in range(8)]), (0, 0, 0.012), 0, paint)
    for i, (x, y, yaw) in enumerate(((-170, -32, 0.2), (-196, 40, -0.5))):  # wrecked ambulances
        amb = rhx.omesh('hos_amb', [(0, 0, 1.2, 2.3, 5.8, 2.1), (0, 1.9, 1.5, 2.1, 1.9, 1.1)])
        common.add_obj(coll, 'HOS_amb_%d' % i, amb, (x, y, 0.0), yaw, M.get('paint_white'))
        common.add_obj(coll, 'HOS_amb_stripe_%d' % i, rhx.omesh('hos_amb_s', [(sx * 1.16, 0, 1.1, 0.04, 5.8, 0.35) for sx in (-1, 1)]), (x, y, 0), yaw, M.get('paint_red'))
        common.add_obj(coll, 'HOS_amb_glass_%d' % i, rhx.omesh('hos_amb_g', [(0, 2.88, 1.75, 1.9, 0.04, 0.7)]), (x, y, 0), yaw, M.get('glass_dark'))
        common.add_obj(coll, 'HOS_amb_bar_%d' % i, rhx.omesh('hos_amb_b', [(0, 1.5, 2.35, 1.6, 0.25, 0.15)]), (x, y, 0), yaw, rhx.flat('amblight', (1, 0.1, 0.05), 0.4, emit=(1, 0.1, 0.05), emit_s=3.0))
        for wi, (wx, wy) in enumerate(((-1.05, 2.0), (1.05, 2.0), (-1.05, -1.8), (1.05, -1.8))):
            c, s = math.cos(yaw), math.sin(yaw)
            common.add_obj(coll, '%s_w%d' % ('HOS_amb_%d' % i, wi), rhx.cyl_x('wheel', 0.4, 0.28, 10), (x + wx * c - wy * s, y + wx * s + wy * c, 0.4), yaw, M.get('rubber'))
    # flower beds + trees in courtyard corners
    for i, (x, y) in enumerate(((-160, -46), (-160, 46), (-205, -46), (-205, 46))):
        common.box(coll, 'HOS_bed_%d' % i, (x, y, 0.2), (6, 4, 0.4), M.get('concrete'))
        _blobtree(coll, 'HOS_cyd_tree_%d' % i, x, y, 1.1)
    for i, (x, y) in enumerate(((-200, -36), (-200, 36))):  # extra foliage on layout trees
        for k in range(2):
            rhx.put(coll, 'HOS_treeblob_%d_%d' % (i, k), rhx.blob('blob_%d' % k, 11 + k), (x + k - 0.5, y, 4.8 + k * 0.4), k, M.get('foliage'), 2.6)


def litter(coll, rnd):
    mats = [rhx.flat('lit_paper', (0.78, 0.78, 0.72), 0.9), rhx.flat('lit_card', (0.35, 0.24, 0.12), 0.9), rhx.flat('lit_blue', (0.1, 0.25, 0.5), 0.5), rhx.flat('lit_red', (0.55, 0.07, 0.06), 0.5),
            rhx.flat('lit_bag', (0.08, 0.08, 0.08), 0.4)]
    stain = rhx.flat('bloodstain', (0.12, 0.01, 0.01), 0.15)
    grime = rhx.flat('grime', (0.02, 0.02, 0.02), 0.5)
    byk = {k: [] for k in range(5)}
    for i in range(260):
        x, y = rnd.uniform(-208, -152), rnd.uniform(-50, 50)
        if abs(y) < 3 and x > -156:
            continue
        sz = (rnd.uniform(0.08, 0.5), rnd.uniform(0.08, 0.4), rnd.uniform(0.02, 0.12))
        byk[i % 5].append((x, y, sz[2] / 2, sz[0], sz[1], sz[2], rnd.uniform(0, 3)))
    for k, parts in byk.items():
        common.add_obj(coll, 'HOS_litter_%d' % k, rhx.omesh('hos_lit_%d' % k, parts), (0, 0, 0), 0, mats[k])
    st = [(rnd.uniform(-208, -152), rnd.uniform(-50, 50), 0.003, rnd.uniform(0.3, 1.6), rnd.uniform(0.3, 1.2), 0.006, rnd.uniform(0, 3)) for _ in range(40)]
    common.add_obj(coll, 'HOS_stains', rhx.omesh('hos_stains', st), (0, 0, 0.012), 0, stain)
    gr = [(rnd.uniform(-208, -152), rnd.uniform(-50, 50), 0.003, rnd.uniform(1, 4), rnd.uniform(0.8, 3), 0.006, rnd.uniform(0, 3)) for _ in range(40)]
    gr += [(rnd.uniform(-208, -152), rnd.uniform(-50, 50), 0.003, 0.04, rnd.uniform(2, 7), 0.006, rnd.uniform(0, 3)) for _ in range(30)]  # cracks
    common.add_obj(coll, 'HOS_grime', rhx.omesh('hos_grime', gr), (0, 0, 0.011), 0, grime)
    # medical debris: stretchers, wheelchairs, IV stands, overturned bins
    deb = rnd
    for i in range(7):
        x, y = rnd.uniform(-206, -160), rnd.uniform(-45, 45)
        yaw = rnd.uniform(0, 6)
        common.add_obj(coll, 'HOS_stretch_%d' % i, rhx.omesh('hos_stretch', [(0, 0, 0.8, 0.7, 2.0, 0.08), (-0.3, -0.9, 0.4, 0.04, 0.04, 0.8), (0.3, -0.9, 0.4, 0.04, 0.04, 0.8),
                                                                              (-0.3, 0.9, 0.4, 0.04, 0.04, 0.8), (0.3, 0.9, 0.4, 0.04, 0.04, 0.8)]), (x, y, 0), yaw, M.get('steel'))
        if i % 2:
            common.add_obj(coll, 'HOS_wchair_%d' % i, rhx.omesh('hos_wchair', [(0, 0, 0.5, 0.55, 0.5, 0.08), (0, -0.25, 0.85, 0.55, 0.06, 0.6), (-0.3, 0.0, 0.3, 0.04, 0.5, 0.5), (0.3, 0.0, 0.3, 0.04, 0.5, 0.5)]),
                           (x + 1.5, y + 1, 0), yaw + 1, M.get('dark_steel'))
    for i in range(5):
        x, y = rnd.uniform(-206, -160), rnd.uniform(-45, 45)
        common.add_obj(coll, 'HOS_iv_%d' % i, rhx.omesh('hos_iv', [(0, 0, 0.9, 0.04, 0.04, 1.8), (0, 0, 1.8, 0.5, 0.04, 0.04), (0, 0, 0.02, 0.4, 0.4, 0.04)]), (x, y, 0), rnd.uniform(0, 6), M.get('steel'))
        common.add_obj(coll, 'HOS_bin_%d' % i, rhx.cyl_x('bin', 0.3, 0.8, 8), (x + 3, y, 0.3), rnd.uniform(0, 6), rhx.flat('hosbin', (0.1, 0.35, 0.15), 0.6))


def interior(coll):
    tube = rhx.flat('tube', (1, 1, 1), 0.4, emit=(0.9, 0.95, 1.0), emit_s=6.0)
    pts = [W(-30, -56), W(10, -56), W(10, -40), W(27, -40), W(27, -30)]
    parts = []
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(L / 4))
        for k in range(n):
            t = (k + 0.5) / n
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            along_x = abs(b[0] - a[0]) > abs(b[1] - a[1])
            parts.append((x, y, 2.78, 1.2 if along_x else 0.12, 0.12 if along_x else 1.2, 0.05))
    common.add_obj(coll, 'HOS_corr_tubes', rhx.omesh('hos_corr_tubes', parts), (0, 0, 0), 0, tube)
    exitm = rhx.flat('exit', (0.1, 0.8, 0.3), 0.5, emit=(0.1, 1.0, 0.3), emit_s=4.0)
    ex = [W(-30, -56.2), W(10, -49), W(27, -33)]
    common.add_obj(coll, 'HOS_exit_signs', rhx.omesh('hos_exit_signs', [(p[0], p[1], 2.5, 0.5, 0.5, 0.25) for p in ex]), (0, 0, 0), 0, exitm)
    # corridor floor guide stripe
    st = [(a[0] + b[0], a[1] + b[1]) for a, b in zip(pts, pts[1:])]
    sparts = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0, abs(b[0] - a[0]) + 0.1 if abs(b[0] - a[0]) > abs(b[1] - a[1]) else 0.14,
               abs(b[1] - a[1]) + 0.1 if abs(b[1] - a[1]) >= abs(b[0] - a[0]) else 0.14, 0.012) for a, b in zip(pts, pts[1:])]
    common.add_obj(coll, 'HOS_corr_stripe', rhx.omesh('hos_corr_stripe', sparts), (0, 0, 0.01), 0, M.get('hazard'))
    # lab (local x 20..34, z -30..-16): benches, cabinets, monitors, bed
    c = W(27, -23)
    bench = [(0, 0, 0.9, 0.9, 6.0, 0.06), (0, 0, 0.45, 0.8, 5.6, 0.9)]
    common.add_obj(coll, 'HOS_lab_bench', rhx.omesh('hos_lab_bench', bench), (c[0] - 0.5, c[1], 0), 0, M.get('steel'))
    cab = [(0, y, 0.9, 0.7, 1.4, 1.8) for y in (-5.0, -3.4)] + [(0, y, 0.45, 0.7, 1.4, 0.9) for y in (0.5, 2.0, 3.5)]
    common.add_obj(coll, 'HOS_lab_cab', rhx.omesh('hos_lab_cab', cab), (W(20.9, -23)[0], c[1], 0), 0, rhx.flat('cabinet', (0.6, 0.62, 0.62), 0.5, 0.4))
    scr = rhx.flat('labscreen', (0.05, 0.3, 0.2), 0.2, emit=(0.2, 1.0, 0.6), emit_s=4.0)
    common.add_obj(coll, 'HOS_lab_screens', rhx.omesh('hos_lab_scr', [(0, y, 1.35, 0.05, 0.5, 0.35) for y in (-2.0, 0.0, 2.0)]), (c[0] - 0.9, c[1], 0), 0, scr)
    common.add_obj(coll, 'HOS_lab_bed', rhx.omesh('hos_lab_bed', [(0, 0, 0.55, 1.0, 2.0, 0.12), (0, 0.8, 0.9, 1.0, 0.4, 0.5, 0.0, 0.0)]), (W(32, -22)[0], W(32, -22)[1] + 2.0, 0), 0, M.get('paint_white'))
    common.add_obj(coll, 'HOS_lab_biohaz', rhx.omesh('hos_lab_bio', [(0, 0, 0, 0.05, 0.6, 0.6)]), (W(33.85, -23)[0], c[1], 1.7), 0, M.get('hazard'))
    lt = rhx.flat('tube', (1, 1, 1), 0.4, emit=(0.8, 1.0, 0.9), emit_s=6.0)
    common.add_obj(coll, 'HOS_lab_tubes', rhx.omesh('hos_lab_tubes', [(0, y, 0, 0.12, 1.3, 0.05) for y in (-3, 0, 3)]), (c[0], c[1], 3.05), 0, lt)


def build(layouts, colls):
    c = colls['AREA_hospital']
    rnd = random.Random(33)
    z, p = layout(layouts, c)
    street(c)
    street_detail(c, rnd)
    fences_and_sandbags(c)
    gate(c)
    car_details(c)
    buildings(c)
    courtyard(c, rnd)
    litter(c, rnd)
    interior(c)
    print('hospital zones', z, 'props', p)
