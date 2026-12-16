"""AREA_river: Chao Phraya, both quays/piers (layouts.json), riverfront plaza, boats, prang landmark."""
import math
import common
import materials as M


def _clip(z):
    """Layout quay slabs are 240 m wide; keep only the 30 m quay strip (areas on either side own their ground)."""
    if z['mat'] == 'concrete' and z['size'][0] == 240:
        side = 1 if z['pos'][0] > 0 else -1
        return {**z, 'pos': [side * 95, z['pos'][1], z['pos'][2]], 'size': [30, z['size'][1], 240]}
    return z


def layout(layouts, coll):
    s = layouts['river']
    return common.place_zones('river', s['zones'], coll, clip=_clip), common.place_props('river', s['props'], coll)


def plaza(coll):
    """Riverfront plaza X[110,146] Y[-20,20] between the east quay and Yaowarat."""
    common.box(coll, 'RIV_plaza', (128, 0, -0.15), (36, 40, 0.3), M.get('tiles'))
    common.box(coll, 'RIV_plaza_kerb_n', (128, 20, 0.075), (36, 0.3, 0.15), M.get('concrete'))
    common.box(coll, 'RIV_plaza_kerb_s', (128, -20, 0.075), (36, 0.3, 0.15), M.get('concrete'))


def long_tails(coll):
    for i, (x, y, yaw) in enumerate(((-30, 60, 0.4), (35, -70, -0.3), (-10, -100, 1.2))):
        common.multi(coll, 'RIV_longtail_%d' % i, 'longtail', [(0, 0, 0.35, 1.2, 7, 0.7), (0, -1.5, 1.2, 1.4, 2.5, 0.2), (0, -3.8, 0.8, 0.3, 1.8, 0.3)], (x, y, -1.5), yaw, M.paint('#2f6f8f'))


def prang(coll):
    """Temple prang group downriver: main 75 m + 4 satellites 30 m, stepped tapered silhouette."""
    cx, cy = -140, -260

    def tower(name, x, y, h, base):
        tiers = 9
        for i in range(tiers):
            f = i / tiers
            w = base * (1 - 0.8 * f)
            th = h / tiers
            common.box(coll, '%s_%d' % (name, i), (x, y, 1.5 + th * (i + 0.5)), (w, w, th), M.get('limestone'))
        common.box(coll, name + '_spire', (x, y, 1.5 + h + 3), (0.8, 0.8, 6), M.get('steel'))
    common.box(coll, 'RIV_prang_plinth', (cx, cy, 0.35), (70, 70, 2.3), M.get('limestone'))
    tower('RIV_prang_main', cx, cy, 75, 22)
    for i, (dx, dy) in enumerate(((22, 22), (-22, 22), (22, -22), (-22, -22))):
        tower('RIV_prang_sat_%d' % i, cx + dx, cy + dy, 30, 10)


def build(layouts, colls):
    c = colls['AREA_river']
    z, p = layout(layouts, c)
    plaza(c)
    long_tails(c)
    prang(c)
    print('river zones', z, 'props', p)
