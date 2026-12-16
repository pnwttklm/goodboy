"""BACKDROP: ground, extended river water, low-detail skyline ring so no world edge is visible."""
import math
import random
import bpy
from mathutils import Vector
import common
import materials as M
import rhx

GROUND_TOP = -0.8
CENTRE = (230.0, 10.0)
CAM_OVERVIEW_XY = (620.0, -720.0)


def ground(coll):
    big = 12000
    g = rhx.ground()
    common.box(coll, 'BD_ground_west', (-75 - big / 2, 0, GROUND_TOP - 1.5), (big, 2 * big, 3), g)
    common.box(coll, 'BD_ground_east', (75 + big / 2, 0, GROUND_TOP - 1.5), (big, 2 * big, 3), g)


def water(coll):
    w = rhx.water()
    for s in (-1, 1):
        common.box(coll, 'BD_water_%d' % s, (0, s * (400 + 5800), -1.5 - 0.5), (150, 11600, 1.0), w)
        common.box(coll, 'BD_riverbed_%d' % s, (0, s * (400 + 5800), -4.0), (150, 11600, 1.0), M.get('dark_concrete'))


def _tower_parts(rnd, w, d, h):
    """Podium + shaft (+ setback crown / second wing) so skyline reads less like one cube per lot."""
    parts = []
    kind = rnd.random()
    ph = min(h * 0.18, rnd.uniform(6, 14))
    parts.append((0, 0, ph / 2, w * 1.25, d * 1.25, ph))
    if kind < 0.35:       # slab with setback crown
        parts.append((0, 0, ph + (h - ph) * 0.35, w, d, (h - ph) * 0.7))
        parts.append((0, 0, h * 0.82, w * 0.7, d * 0.7, h * 0.36))
        if rnd.random() < 0.4:
            parts.append((0, 0, h + 5, 0.8, 0.8, 10))
    elif kind < 0.65:     # L / twin wings of different height
        parts.append((-w * 0.25, 0, ph + (h - ph) / 2, w * 0.5, d, h - ph))
        hh = (h - ph) * rnd.uniform(0.5, 0.8)
        parts.append((w * 0.25, d * 0.1, ph + hh / 2, w * 0.5, d * 0.8, hh))
    elif kind < 0.85:     # slender tower with tapered top
        parts.append((0, 0, ph + (h - ph) / 2, w * 0.65, d * 0.65, h - ph))
        parts.append((0, 0, h + 3, w * 0.4, d * 0.4, 6))
    else:                 # wide mid-rise block
        parts.append((0, 0, ph + (h - ph) * 0.4, w * 1.1, d, (h - ph) * 0.8))
    return parts


CELL = 10.0


def occupancy():
    """Set of 10m cells covered by area/anchor objects (dilated 3 cells) + near cameras, so backdrop never overlaps them."""
    occ = set()
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.type == 'CAMERA':
            cx, cy = o.location.x, o.location.y
            for i in range(-3, 4):
                for j in range(-3, 4):
                    occ.add((int((cx + i * CELL) // CELL), int((cy + j * CELL) // CELL)))
            continue
        if o.type not in ('MESH', 'CURVE', 'FONT') or not any(c.name.startswith('AREA_') for c in o.users_collection):
            continue
        ws = [o.matrix_world @ Vector(c) for c in o.bound_box]
        x0, x1 = min(v.x for v in ws), max(v.x for v in ws)
        y0, y1 = min(v.y for v in ws), max(v.y for v in ws)
        z0, z1 = min(v.z for v in ws), max(v.z for v in ws)
        if (x1 - x0 > 60 and y1 - y0 > 60 and z1 - z0 < 1.5) or x1 - x0 > 700 or y1 - y0 > 700:
            continue  # flat ground slabs / giant spans
        for i in range(int(x0 // CELL) - 3, int(x1 // CELL) + 4):
            for j in range(int(y0 // CELL) - 3, int(y1 // CELL) + 4):
                occ.add((i, j))
    return occ


def _free(occ, x, y, r=0):
    k = int(r // CELL)
    cx, cy = int(x // CELL), int(y // CELL)
    return not any((cx + i, cy + j) in occ for i in range(-k, k + 1) for j in range(-k, k + 1))


def fillers(coll, occ, seed=11, count=900):
    """Low-rise blocks (linked duplicates of a few meshes) along the highway corridor and around Yaowarat."""
    rnd = random.Random(seed)
    mats = [rhx.facade('fill_a', (0.5, 0.42, 0.32), floor_h=3.2, spacing=3.5, win_w=1.2, lit=0.2, emit=0.7),
            rhx.facade('fill_b', (0.42, 0.38, 0.33), floor_h=3.4, spacing=3.0, win_w=1.0, lit=0.15, emit=0.7),
            rhx.facade('fill_c', (0.55, 0.36, 0.28), floor_h=3.0, spacing=4.0, win_w=1.4, lit=0.2, emit=0.7),
            M.get('concrete')]
    meshes = []
    for k in range(8):
        w, d, h = rnd.uniform(8, 22), rnd.uniform(8, 26), rnd.uniform(6, 20)
        meshes.append(common.boxes_mesh('fill_%d' % k, [(0, 0, h / 2, w, d, h)] + ([(w * 0.2, d * 0.1, h + 1.0, w * 0.5, d * 0.5, 2.0)] if k % 2 else [])))
    # regions (x0, x1, y0, y1): highway corridor, Yaowarat surround, airport approaches
    regions = [(75, 760, -320, 420), (80, 330, -160, 160), (-420, -75, -260, 260)]
    n = tries = 0
    while n < count and tries < count * 40:
        tries += 1
        x0, x1, y0, y1 = rnd.choice(regions)
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if not _free(occ, x, y, 10):
            continue
        common.add_obj(coll, 'BD_fill_%d' % n, meshes[n % 8], (x, y, GROUND_TOP), rnd.choice((0, 0, math.pi / 2)) + rnd.uniform(-0.1, 0.1), mats[rnd.randrange(4)])
        n += 1
    return n


def ground_patches(coll, occ, seed=5, count=260):
    """Dirt / grass / concrete lots at several scales sitting just above the base ground."""
    rnd = random.Random(seed)
    mats = [rhx.flat('lot_dirt', (0.13, 0.095, 0.06), rough=0.95, noise=0.5),
            rhx.flat('lot_grass', (0.055, 0.1, 0.035), rough=0.95, noise=0.5),
            rhx.flat('lot_conc', (0.22, 0.21, 0.2), rough=0.9, noise=0.3)]
    n = 0
    for i in range(count * 4):
        if n >= count:
            break
        x, y = rnd.uniform(-420, 800), rnd.uniform(-450, 450)
        if abs(x) < 80:
            continue
        s = rnd.choice((15, 30, 60, 120)) * rnd.uniform(0.6, 1.4)
        if not _free(occ, x, y, 0) and s > 30:
            continue
        common.box(coll, 'BD_lot_%d' % n, (x, y, GROUND_TOP + 0.02 + (n % 5) * 0.004), (s, s * rnd.uniform(0.5, 1.2), 0.04), mats[n % 3], rnd.uniform(0, 3.14))
        n += 1
    return n


def skyline(coll, occ, seed=7, count=1100):
    rnd = random.Random(seed)
    mats = [rhx.facade('sky_a', (0.34, 0.28, 0.23), floor_h=4.0, spacing=5.0, lit=0.2, emit=0.7),
            rhx.facade('sky_b', (0.4, 0.32, 0.25), floor_h=3.6, spacing=5.0, lit=0.15, emit=0.7),
            rhx.facade('sky_c', (0.32, 0.29, 0.26), floor_h=4.0, spacing=6.0, lit=0.25, emit=0.6)]
    n = 0
    for _ in range(count * 6):
        if n >= count:
            break
        a = rnd.uniform(0, 2 * math.pi)
        r = rnd.uniform(380, 1800)
        x, y = CENTRE[0] + r * math.cos(a) * 1.5, CENTRE[1] + r * math.sin(a)
        if abs(x) < 120:  # keep the river corridor clear
            continue
        if not _free(occ, x, y, 30):
            continue
        if math.hypot(x - CAM_OVERVIEW_XY[0], y - CAM_OVERVIEW_XY[1]) < 220:
            continue
        w, d = rnd.uniform(18, 60), rnd.uniform(18, 60)
        h = rnd.uniform(15, 70) * (1 + 1.2 * max(0, 1 - abs(r - 700) / 900))
        if rnd.random() < 0.08:
            h *= 2.2  # a few towers
        me = rhx.omesh('bdtower_%d' % n, _tower_parts(rnd, w, d, h))
        common.add_obj(coll, 'BD_tower_%d' % n, me, (x, y, GROUND_TOP - 0.5), rnd.uniform(0, math.pi), mats[n % 3])
        n += 1
    return n


def build(layouts, colls):
    c = colls['BACKDROP']
    ground(c)
    water(c)
    occ = occupancy()
    print('backdrop lots', ground_patches(c, occ))
    print('backdrop fillers', fillers(c, occ))
    print('backdrop towers', skyline(c, occ))
