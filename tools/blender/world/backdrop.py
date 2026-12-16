"""BACKDROP: ground, extended river water, low-detail skyline ring so no world edge is visible."""
import math
import random
import common
import materials as M

GROUND_TOP = -0.8
CENTRE = (230.0, 10.0)
CAM_OVERVIEW_XY = (620.0, -720.0)


def ground(coll):
    big = 6000
    common.box(coll, 'BD_ground_west', (-75 - big / 2, 0, GROUND_TOP - 1.5), (big, 2 * big, 3), M.get('ground'))
    common.box(coll, 'BD_ground_east', (75 + big / 2, 0, GROUND_TOP - 1.5), (big, 2 * big, 3), M.get('ground'))


def water(coll):
    for s in (-1, 1):
        common.box(coll, 'BD_water_%d' % s, (0, s * (400 + 2800), -1.5 - 0.5), (150, 5600, 1.0), M.get('water'))
        common.box(coll, 'BD_riverbed_%d' % s, (0, s * (400 + 2800), -4.0), (150, 5600, 1.0), M.get('dark_concrete'))


def skyline(coll, seed=7, count=1100):
    rnd = random.Random(seed)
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
        common.box(coll, 'BD_tower_%d' % n, (x, y, GROUND_TOP + h / 2 - 0.5), (w, d, h + 1), M.get('skyline'), rnd.uniform(0, math.pi))
        n += 1
    return n


def build(layouts, colls):
    c = colls['BACKDROP']
    ground(c)
    water(c)
    print('backdrop towers', skyline(c))
