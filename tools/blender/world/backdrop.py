"""BACKDROP: ground, extended river water, low-detail skyline ring so no world edge is visible."""
import math
import random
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


def skyline(coll, seed=7, count=1100):
    rnd = random.Random(seed)
    mats = [rhx.facade('sky_a', (0.2, 0.21, 0.25), floor_h=4.0, spacing=5.0, lit=0.4, band=True, emit=3.5),
            rhx.facade('sky_b', (0.3, 0.28, 0.24), floor_h=3.6, spacing=5.0, lit=0.3, band=True, emit=3.5),
            rhx.facade('sky_c', (0.24, 0.26, 0.26), floor_h=4.0, spacing=6.0, lit=0.45, band=True, emit=3.0)]
    n = 0
    for _ in range(count * 3):
        if n >= count:
            break
        a = rnd.uniform(0, 2 * math.pi)
        r = rnd.uniform(620, 2200)
        x, y = CENTRE[0] + r * math.cos(a) * 1.5, CENTRE[1] + r * math.sin(a)
        if abs(x) < 120:  # keep the river corridor clear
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
    print('backdrop towers', skyline(c))
