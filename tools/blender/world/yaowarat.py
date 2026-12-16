"""AREA_yaowarat: shophouse street from layouts.json + entry street joined to the highway off-ramp.

P1 detail pass: detailed shophouses/signs/carts/bikes (yaowarat_props), wires + poles, broken footpaths,
puddles, litter. Dressing is authored in area-local Blender coords (W() -> world).
"""
import math
import random
import bpy
import common
import materials as M
import transforms as T
import yaowarat_props as P

AREA = 'yaowarat'
HANDLED = {'yw_house', 'motorbike', 'cart', 'yw_cart', 'yw_lowsign', 'cylinder'}


def W(x, y, z=0.0):
    """Area-local blender point -> world (offset 208, yaw 180)."""
    return (208 - x, -y, z)


def inst(coll, name, me, x, y, z=0.0, yaw=0.0, tilt=(0.0, 0.0), scale=None, world=False):
    loc = (x, y, z) if world else W(x, y, z)
    o = common.add_obj(coll, name, me, loc, yaw + (0.0 if world else math.pi))
    if tilt != (0.0, 0.0):
        o.rotation_euler = (tilt[0], tilt[1], o.rotation_euler.z)
    if scale:
        o.scale = scale
    return o


def layout(layouts, coll):
    s = layouts['yaowarat']
    zones = common.place_zones(AREA, s['zones'], coll)
    props = [p for p in s['props'] if p['type'] not in HANDLED]
    n = common.place_props(AREA, props, coll)
    for i, p in enumerate(s['props']):
        t, pr = p['type'], p.get('params', {})
        if t not in HANDLED:
            continue
        loc = T.to_world(AREA, p['pos'])
        yaw = T.world_yaw(AREA, p.get('rot', 0.0))
        nm = 'YAO_%s_%d' % (t, i)
        if t == 'yw_house':
            w, fl = round(pr.get('width', 4.5), 2), pr.get('floors', 3)
            seed = pr.get('seed', i)
            h = common.add_obj(coll, nm, P.house_mesh(w, fl, seed % 4), loc, yaw)
            rng = random.Random('hs%d' % seed)
            top = fl * 3.5
            xs = [x for x in (-1, 1) if rng.random() < (0.65 if x < 0 else 0.4)]
            for x in xs:
                H = min(rng.choice([2.4, 3.0, 3.6, 4.2]), top - 3.1 - 0.9)
                sm = P.sign_mesh(H, P.NEONS[(seed + x) % len(P.NEONS)], (seed // 2) % 3)
                common.add_obj(coll, nm + '_sign%d' % x, sm, (x * (w / 2 - 0.12), -7.0, 3.1), 0.0, parent=h)
                n += 1
        elif t == 'motorbike':
            me = P.moto_mesh(pr.get('color', '#c0392b'), i % 3 == 0)
            common.add_obj(coll, nm, me, loc, yaw)
        elif t in ('cart', 'yw_cart'):
            common.add_obj(coll, nm, P.cart_mesh(pr.get('canopy', 'fabric_red')), loc, yaw)
        elif t == 'yw_lowsign':
            L = pr.get('len', 4)
            common.add_obj(coll, nm, P.lowsign_mesh(L, pr.get('v', i)), (loc.x, loc.y, loc.z + pr.get('y', 1.3)), yaw)
        elif t == 'cylinder':
            common.add_obj(coll, nm, P.barrel_mesh(pr.get('r', 0.25), pr.get('h', 0.9), pr.get('mat', 'tarp')), loc, yaw)
        n += 1
    return zones, n


# ---------- dressing ----------

def footpaths(coll, rng):
    line_x = P.box_mesh('grout_x', 120, 0.025, 0.012, 'grime')
    cross = P.box_mesh('grout_c', 0.025, 4.0, 0.012, 'grime')
    slab = P.box_mesh('slab_broken', 0.9, 0.9, 0.1, 'concrete', 0.015)
    slab2 = P.box_mesh('slab_broken2', 0.9, 0.9, 0.1, 'dark_concrete', 0.015)
    dirt = P.box_mesh('slab_dirt', 1.0, 0.8, 0.014, 'ground')
    crack = P.box_mesh('crack', 1.2, 0.02, 0.012, 'paint_black')
    gaps = (-8, 5, -32, 38)
    for sgn in (-1, 1):
        for y in (8.0, 9.0, 10.0):
            inst(coll, 'YAO_grout_x', line_x, 0, sgn * y, 0.006)
        for x in range(-60, 61):
            if any(abs(x - g) < 1.3 for g in gaps):
                continue
            inst(coll, 'YAO_grout_c', cross, x + 0.5, sgn * 9.0, 0.006)
        for i in range(34):
            x, y = rng.uniform(-58, 58), sgn * rng.uniform(7.5, 10.5)
            if any(abs(x - g) < 1.5 for g in gaps):
                continue
            k = rng.random()
            if k < 0.4:  # lifted / tilted slab
                inst(coll, 'YAO_slab', rng.choice([slab, slab2]), x, y, 0.04, rng.uniform(-0.2, 0.2),
                     (rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12)))
            elif k < 0.75:  # missing tiles -> dirt
                inst(coll, 'YAO_dirt', dirt, x, y, 0.007, rng.uniform(0, 3))
            else:
                inst(coll, 'YAO_crack', crack, x, y, 0.006, rng.uniform(0, 3.1), scale=(rng.uniform(0.6, 2.2), 1, 1))


def road_wear(coll, rng):
    pud = P.disc_mesh('puddle', 'puddle')
    patch = P.box_mesh('road_patch', 2.2, 1.3, 0.012, 'asphalt')
    hole = P.disc_mesh('pothole', 'dark', 0.01, 12)
    mh = P.disc_mesh('manhole', 'dark_steel', 0.02, 16)
    for i in range(24):
        y = rng.uniform(-6.2, 6.2)
        inst(coll, 'YAO_puddle', pud, rng.uniform(-58, 58), y, -0.4, rng.uniform(0, 3),
             scale=(rng.uniform(0.6, 2.4), rng.uniform(0.4, 1.3), 1))
    for i in range(14):  # puddles in the broken footpath
        inst(coll, 'YAO_puddle_fp', pud, rng.uniform(-58, 58), rng.choice((-1, 1)) * rng.uniform(7.6, 10.4), 0.013,
             rng.uniform(0, 3), scale=(rng.uniform(0.3, 0.9), rng.uniform(0.25, 0.6), 1))
    for i in range(9):
        inst(coll, 'YAO_roadpatch', patch, rng.uniform(-58, 58), rng.uniform(-5.5, 5.5), -0.394, rng.uniform(-0.1, 0.1))
    for i in range(7):
        inst(coll, 'YAO_pothole', hole, rng.uniform(-58, 58), rng.uniform(-5.5, 5.5), -0.4, 0, scale=(rng.uniform(0.25, 0.5),) * 2 + (1,))
    for x, y in ((-20, 2.5), (14, -2.0), (45, 3.0)):
        inst(coll, 'YAO_manhole', mh, x, y, -0.4, 0, scale=(0.35, 0.35, 1))


def litter(coll, rng, local=True, rect=None, zt=0.0, count=240):
    ms = P.litter_meshes()
    cup, bag, card, bottle, paper, can, binm = ms
    pick = [cup, bag, card, bottle, paper, can, paper, bag, can]
    if rect is None:
        rect = [(-58, 58, 6.3, 10.8)]
    for i in range(count):
        x0, x1, y0, y1 = rng.choice(rect)
        x, y = rng.uniform(x0, x1), rng.choice((-1, 1)) * rng.uniform(y0, y1)
        tilt = (0, 0) if rng.random() < 0.7 else (rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6))
        z = (-0.4 if abs(y) < 6.85 else 0.0) + zt if local else zt
        inst(coll, 'YAO_litter', rng.choice(pick), x, y, z + (0.03 if tilt != (0, 0) else 0), rng.uniform(0, 6.28), tilt, world=not local)
    for i in range(14 if local else 4):  # bin-bag heaps against the walls
        x = rng.uniform(rect[0][0], rect[0][1])
        y = rng.choice((-1, 1)) * (10.65 if local else 10.5)
        for k in range(rng.randint(2, 4)):
            inst(coll, 'YAO_binbag', binm, x + rng.uniform(-0.5, 0.5), y + rng.uniform(-0.3, 0.3),
                 zt + (0.0 if k < 2 else 0.35), rng.uniform(0, 6.28), scale=(rng.uniform(0.8, 1.1), rng.uniform(0.8, 1.1), rng.uniform(0.8, 1.3)),
                 world=not local)


def wires(coll, rng):
    pole = P.pole_mesh()
    px = (-48, -20, 6, 30, 52)
    lines = []
    for x in px:
        for sgn in (-1, 1):
            inst(coll, 'YAO_pole', pole, x, sgn * 10.85, 0.0, math.pi / 2)
    for sgn in (-1, 1):
        for a, b in zip(px, px[1:]):
            for dy in (-0.8, -0.3, 0.3, 0.8):
                lines.append(P.sag((a, sgn * (10.85 + dy), 8.7), (b, sgn * (10.85 + dy), 8.7), rng.uniform(0.35, 0.6)))
    for x in px:
        for k, z in enumerate((8.4, 7.8)):
            lines.append(P.sag((x, 10.85, z), (x, -10.85, z), rng.uniform(0.7, 1.1)))
    for i in range(9):  # drops / service wires across to the facades
        x = rng.uniform(-56, 56)
        z = rng.uniform(6.5, 9.0)
        lines.append(P.sag((x, 10.9, z), (x + rng.uniform(-3, 3), -10.9, z + rng.uniform(-0.5, 0.5)), rng.uniform(0.6, 1.2)))
    for i in range(10):  # tangled drops from pole to a facade
        sgn = rng.choice((-1, 1))
        x = rng.choice(px)
        lines.append(P.sag((x, sgn * 10.85, 8.3), (x + rng.uniform(-8, 8), sgn * 10.95, rng.uniform(5, 8)), rng.uniform(0.3, 0.8)))
    wl = [[W(*p) for p in ln] for ln in lines]
    common.add_obj(coll, 'YAO_wires', P.wires_mesh('yao_wires', wl))


def entry_street(coll):
    """X[270,310] Y[-7,7] Z=0, kerbs 0.15, footpaths Y+-[7,11] (joins off-ramp touchdown at (310,0))."""
    common.box(coll, 'YAO_entry_road', (290, 0, -0.15), (40, 14, 0.3), M.get('asphalt'))
    common.box(coll, 'YAO_entry_centre', (290, 0, 0.02), (40, 0.18, 0.02), M.get('road_yellow'))
    for s in (-1, 1):
        common.box(coll, 'YAO_entry_kerb_%d' % s, (290, s * 7.075, 0.075), (40, 0.15, 0.15), M.get('concrete'))
        common.box(coll, 'YAO_entry_path_%d' % s, (290, s * 9.1, 0.075), (40, 4, 0.15), M.get('tiles'))
    # ramp from the street (z=-0.4) up to the entry road (z=0)
    mb = P.MB()
    mb.slab(-7, 7, 0, -0.7, 2.0, -0.3, 0.3, 'asphalt')
    common.add_obj(coll, 'YAO_entry_ramp', mb.build('entry_ramp'), (268, 0, 0), -math.pi / 2)


def entry_dressing(coll, rng):
    cross = P.box_mesh('grout_c', 0.025, 4.0, 0.012, 'grime')
    for sgn in (-1, 1):
        for x in range(271, 310):
            inst(coll, 'YAO_grout_c', cross, x + 0.5, sgn * 9.1, 0.156, world=True)
    pud = P.disc_mesh('puddle', 'puddle')
    for i in range(8):
        inst(coll, 'YAO_puddle', pud, rng.uniform(272, 308), rng.uniform(-6.3, 6.3), 0.0, rng.uniform(0, 3),
             scale=(rng.uniform(0.6, 2.2), rng.uniform(0.4, 1.2), 1), world=True)
    dirt = P.box_mesh('slab_dirt', 1.0, 0.8, 0.014, 'ground')
    slab = P.box_mesh('slab_broken', 0.9, 0.9, 0.1, 'concrete', 0.015)
    for i in range(10):
        s = rng.choice((-1, 1))
        x, y = rng.uniform(272, 308), s * rng.uniform(7.5, 10.5)
        if rng.random() < 0.5:
            inst(coll, 'YAO_slab', slab, x, y, 0.19, rng.uniform(0, 3), (rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1)), world=True)
        else:
            inst(coll, 'YAO_dirt', dirt, x, y, 0.157, rng.uniform(0, 3), world=True)
    litter(coll, rng, local=False, rect=[(272, 308, 6.3, 10.8)], zt=0.15, count=70)
    for i, x in enumerate((276, 281, 283, 299, 303)):  # parked bikes along the wall side
        col = ('#c0392b', '#2d4f86', '#e0b52a', '#222426', '#2f6b45')[i]
        s = -1 if i % 2 else 1
        inst(coll, 'YAO_bike', P.moto_mesh(col, i % 2 == 0), x, s * 10.4, 0.15, 1.57, world=True)
    pole = P.pole_mesh()
    lines = []
    xs = (280, 300)
    for x in xs:
        for s in (-1, 1):
            inst(coll, 'YAO_pole', pole, x, s * 10.85, 0.15, math.pi / 2, world=True)
        lines.append(P.sag((x, 10.85, 8.4), (x, -10.85, 8.4), 0.9))
    for s in (-1, 1):
        for dy in (-0.8, -0.3, 0.3, 0.8):
            lines.append(P.sag((xs[0], s * (10.85 + dy), 8.85), (xs[1], s * (10.85 + dy), 8.85), 0.5))
            lines.append(P.sag((268, s * (10.85 + dy), 8.7), (xs[0], s * (10.85 + dy), 8.85), 0.4))
    common.add_obj(coll, 'YAO_entry_wires', P.wires_mesh('yao_entry_wires', lines))


def tris(coll):
    t = 0
    for o in coll.objects:
        if o.type == 'MESH':
            t += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return t


def build(layouts, colls):
    c = colls['AREA_yaowarat']
    rng = random.Random(1216)
    z, p = layout(layouts, c)
    entry_street(c)
    footpaths(c, rng)
    road_wear(c, rng)
    litter(c, rng)
    wires(c, rng)
    entry_dressing(c, rng)
    print('yaowarat zones', z, 'props', p, 'objects', len(c.objects), 'tris', tris(c))
