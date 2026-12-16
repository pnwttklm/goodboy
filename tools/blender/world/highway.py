"""AREA_highway: elevated main line, airport on-ramp, toll plaza, off-ramp to Yaowarat (world-authored).

The airport layout already contains the deck + parapets for X[420,720]; this module adds pillars,
sound walls, lamps and gantries there, and builds the whole deck from X=420 west.
"""
import math
import common
import materials as M

DECK_W, DECK_T, DECK_Z = 20.0, 1.2, 8.0
RAMP_W = 9.0
EAST_RUN = [(720, 150, DECK_Z), (420, 150, DECK_Z)]


def main_line_points():
    """Centreline west of the airport: M1 -> M2 -> arc -> M3 -> M4 (x, y, z)."""
    pts = [(420, 150), (330, 150), (260, 150)]
    pts += common.arc(260, 250, 100, -90, -180, 20)[1:]
    pts += [(160, 300)]
    return [(x, y, DECK_Z) for x, y in pts]


def offramp_points():
    xy = [(400, 132)] + common.arc(400, 82, 50, 90, 180, 12)[1:] + [(350, 40)]
    xy += common.arc(310, 40, 40, 0, -90, 12)[1:]
    # waypoints O0 (z8), O1 (4.6), O2 (3.7), O3 (0) by path fraction
    seg1, seg2, seg3 = 50 * math.pi / 2, 42, 40 * math.pi / 2
    tot = seg1 + seg2 + seg3
    keys = [(0, 8.0), (seg1 / tot, 4.6), ((seg1 + seg2) / tot, 3.7), (1, 0.0)]
    return common.path_z(xy, keys)


def deck(coll):
    pts = main_line_points()
    common.ribbon(coll, 'HWY_deck_main', pts, DECK_W, DECK_T, M.get('asphalt'))
    common.ribbon(coll, 'HWY_centreline', pts, 0.18, 0.02, M.get('road_yellow'), lift=0.03)
    for off in (-7.0, 7.0):  # shoulder lines
        common.ribbon(coll, 'HWY_edgeline', pts, 0.15, 0.02, M.get('road_line'), offset=off, lift=0.03)
    for off in (-9.75, 9.75):
        common.ribbon(coll, 'HWY_barrier', pts, 0.5, 1.1, M.get('concrete'), offset=off, lift=1.1)


def toll_plaza(coll):
    cx = 345
    common.box(coll, 'HWY_toll_apron', (cx, 150, DECK_Z - 0.6), (30, 28, DECK_T), M.get('asphalt'))
    for i, y in enumerate((141, 146, 154, 159)):
        common.box(coll, 'HWY_toll_island_%d' % i, (cx, y, DECK_Z + 0.15), (10, 1.2, 0.3), M.get('concrete'))
        common.box(coll, 'HWY_toll_booth_%d' % i, (cx, y, DECK_Z + 1.5), (3, 1.0, 2.6), M.get('paint_white'))
        common.box(coll, 'HWY_toll_window_%d' % i, (cx, y, DECK_Z + 1.8), (3.02, 1.02, 0.8), M.get('glass_dark'))
    common.box(coll, 'HWY_toll_canopy', (cx, 150, DECK_Z + 6.0), (14, 28, 0.6), M.get('dark_steel'))
    for i, y in enumerate((137, 163)):
        common.box(coll, 'HWY_toll_post_%d' % i, (cx, y, DECK_Z + 3), (1, 1, 6), M.get('dark_steel'))


def on_ramp(coll):
    xy = [(490, 132), (480, 132), (450, 133), (430, 136), (420, 140)]
    pts = common.path_z(xy, [(0, 0.0), (0.12, 0.0), (1, DECK_Z)])
    common.ribbon(coll, 'HWY_onramp', pts, RAMP_W, 0.8, M.get('asphalt'))
    for off in (-4.5, 4.5):
        common.ribbon(coll, 'HWY_onramp_barrier', pts, 0.4, 0.9, M.get('concrete'), offset=off, lift=0.9)


def off_ramp(coll):
    pts = offramp_points()
    diverge = [(425, 148, DECK_Z), (412, 140, DECK_Z), (400, 132, DECK_Z)]
    common.ribbon(coll, 'HWY_offramp_diverge', diverge, RAMP_W, DECK_T, M.get('asphalt'))
    common.ribbon(coll, 'HWY_offramp', pts, RAMP_W, 0.8, M.get('asphalt'))
    common.ribbon(coll, 'HWY_offramp_centre', pts, 0.15, 0.02, M.get('road_yellow'), lift=0.03)
    for off in (-4.5, 4.5):
        common.ribbon(coll, 'HWY_offramp_barrier', pts, 0.4, 1.0, M.get('concrete'), offset=off, lift=1.0)
    low = [p for p in pts if p[2] < 2.0]  # embankment under the touchdown
    if len(low) > 1:
        common.ribbon(coll, 'HWY_embankment', [(x, y, z - 0.01) for x, y, z in low], 12, 2.5, M.get('dark_concrete'))


def pillars(coll):
    runs = [(EAST_RUN, DECK_T), (main_line_points(), DECK_T), (offramp_points(), 0.8)]
    n = 0
    for pts, thick in runs:
        for p, hd in common.resample(pts, 20.0):
            top = p.z - thick
            if top < 1.2:
                continue
            common.box(coll, 'HWY_pillar_%d' % n, (p.x, p.y, (top - 1.0) / 2), (1.5, 1.5, top + 1.0), M.get('concrete'), hd)
            n += 1
    return n


def sound_walls(coll):
    """3 m sound walls on the north edge of the deck, X[420,720]."""
    common.box(coll, 'HWY_soundwall', (570, 159.4, DECK_Z + 1.5), (300, 0.3, 3.0), M.get('steel'))
    for i in range(0, 11):
        common.box(coll, 'HWY_soundwall_post_%d' % i, (420 + 30 * i, 159.4, DECK_Z + 1.7), (0.3, 0.5, 3.4), M.get('dark_steel'))


def lamps(coll):
    """Sodium lamps every 30 m on the left edge, arms over the deck."""
    pole = [(0, 0, 4.5, 0.2, 0.2, 9), (-1.2, 0, 9.1, 2.6, 0.2, 0.15)]
    head = [(-2.4, 0, 8.95, 0.9, 0.35, 0.12)]
    n = 0
    for pts, skip in ((EAST_RUN, 0), (main_line_points(), 1)):
        for p, hd in common.resample(pts, 30.0)[skip:]:
            x, y = p.x - 9.4 * math.sin(hd), p.y + 9.4 * math.cos(hd)
            for key, boxes, mat in (('hwy_lamp_pole', pole, 'dark_steel'), ('hwy_lamp_head', head, 'sodium')):
                common.multi(coll, 'HWY_lamp_%d_%s' % (n, key[-4:]), key, boxes, (x, y, DECK_Z), hd + math.pi / 2, M.get(mat))
            n += 1
    return n


def gantries(coll):
    for i, x in enumerate((600, 440, 370)):
        for y in (139.5, 160.5):
            common.box(coll, 'HWY_gantry_post_%d_%d' % (i, int(y)), (x, y, DECK_Z + 3.5), (0.6, 0.6, 7), M.get('dark_steel'))
        common.box(coll, 'HWY_gantry_beam_%d' % i, (x, 150, DECK_Z + 7.0), (0.7, 22, 0.7), M.get('dark_steel'))
        common.box(coll, 'HWY_gantry_sign_%d' % i, (x, 150, DECK_Z + 5.8), (0.3, 8, 2.4), M.paint('#0a6b3a'))


def abandoned_cars(coll):
    """3 on the main line (heading along X), 2 on the off-ramp straight (heading along Y)."""
    spots = [(500, 147, DECK_Z, math.pi / 2 + 0.1), (560, 153.5, DECK_Z, math.pi / 2 - 0.2), (640, 144.5, DECK_Z, math.pi / 2 + 0.05),
             (350.5, 55, 4.02, 0.08), (349.5, 47, 3.85, -0.12)]
    cols = ['#6d7580', '#8a2b2b', '#c9c9c4', '#2f4f6f', '#8a7a2b']
    for i, (x, y, z, yaw) in enumerate(spots):
        common.car(coll, 'HWY_abandoned_%d' % i, (x, y, z), yaw, cols[i])


def build(layouts, colls):
    c = colls['AREA_highway']
    deck(c)
    toll_plaza(c)
    on_ramp(c)
    off_ramp(c)
    sound_walls(c)
    gantries(c)
    abandoned_cars(c)
    print('highway pillars', pillars(c), 'lamps', lamps(c))
