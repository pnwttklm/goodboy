"""AREA_highway: elevated main line, airport on-ramp, toll plaza, off-ramp to Yaowarat (world-authored).

The airport layout already contains the deck + parapets for X[420,720]; this module adds pillars,
sound walls, lamps and gantries there, and builds the whole deck from X=420 west.
Detail pass: lane dashes, wear/dirt, barrier plinths, signs with text, toll booths, wrecked cars.
"""
import math
import common
import materials as M
import highway_props as HP

DECK_W, DECK_T, DECK_Z = 20.0, 1.2, 8.0
RAMP_W = 9.0
EAST_RUN = [(720, 150, DECK_Z), (500, 150, DECK_Z), (420, 150, DECK_Z)]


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
        common.box(coll, 'HWY_toll_roof_%d' % i, (cx, y, DECK_Z + 2.9), (3.6, 1.5, 0.15), M.get('dark_steel'))
        common.box(coll, 'HWY_toll_stripe_%d' % i, (cx, y, DECK_Z + 0.9), (3.02, 1.02, 0.3), M.get('hazard'))
        common.box(coll, 'HWY_toll_bumper_%d' % i, (cx - 5.6, y, DECK_Z + 0.5), (1.2, 1.0, 1.0), M.get('hazard'))
        common.box(coll, 'HWY_toll_bumper_b_%d' % i, (cx + 5.6, y, DECK_Z + 0.5), (1.2, 1.0, 1.0), M.get('hazard'))
        for sgn in (-1, 1):  # barrier gate arm (some snapped = raised)
            common.box(coll, 'HWY_toll_arm_%d_%d' % (i, sgn), (cx + sgn * 5.0, y + 0.0, DECK_Z + (1.1 if i % 2 else 2.4)),
                       (0.1, 3.0, 0.12), M.get('paint_red'), 0.0 if i % 2 else 0.5)
    # lane signs under the canopy + emissive numbers
    for i, y in enumerate((143.5, 150, 156.5)):
        HP.text_obj(coll, 'HWY_toll_lane_%d' % i, str(i + 1), (cx - 7.05, y, DECK_Z + 5.3), (math.pi / 2, 0, math.pi / 2), 1.1, M.get('sign_text'))
        HP.text_obj(coll, 'HWY_toll_lane_b_%d' % i, str(i + 1), (cx + 7.05, y, DECK_Z + 5.3), (math.pi / 2, 0, -math.pi / 2), 1.1, M.get('sign_text'))
    common.box(coll, 'HWY_toll_canopy', (cx, 150, DECK_Z + 6.0), (14, 28, 0.6), M.get('dark_steel'))
    common.box(coll, 'HWY_toll_fascia_w', (cx - 7.05, 150, DECK_Z + 5.7), (0.15, 28, 1.2), M.get('paint_white'))
    common.box(coll, 'HWY_toll_fascia_e', (cx + 7.05, 150, DECK_Z + 5.7), (0.15, 28, 1.2), M.get('paint_white'))
    common.box(coll, 'HWY_toll_light_strip', (cx, 150, DECK_Z + 5.65), (13, 22, 0.08), M.get('sodium'))
    HP.text_obj(coll, 'HWY_toll_title_w', 'TOLL PLAZA', (cx - 7.15, 150, DECK_Z + 5.7), (math.pi / 2, 0, -math.pi / 2), 1.0, M.paint('#101010'))
    HP.text_obj(coll, 'HWY_toll_title_e', 'TOLL PLAZA', (cx + 7.15, 150, DECK_Z + 5.7), (math.pi / 2, 0, math.pi / 2), 1.0, M.paint('#101010'))
    for i, y in enumerate((137, 163)):
        common.box(coll, 'HWY_toll_post_%d' % i, (cx, y, DECK_Z + 3), (1, 1, 6), M.get('dark_steel'))
    # painted chevrons / lane gore on approach
    for j, x in enumerate((372, 376, 380, 384)):
        common.box(coll, 'HWY_toll_chev_%d' % j, (x, 150, DECK_Z + 0.04), (0.5, 8, 0.02), M.get('road_line'), 0.0)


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
            if thick == DECK_T:  # hammerhead pier cap
                common.box(coll, 'HWY_pcap_%d' % n, (p.x, p.y, top - 0.5), (3.0, 12.0, 1.0), M.get('dark_concrete'), hd)
            n += 1
    return n


def sound_walls(coll):
    """3 m sound walls on the north edge of the deck, X[420,720]."""
    common.box(coll, 'HWY_soundwall', (570, 159.4, DECK_Z + 1.5), (300, 0.3, 3.0), M.get('steel'))
    common.box(coll, 'HWY_soundwall_cap', (570, 159.4, DECK_Z + 3.05), (300, 0.5, 0.15), M.get('dark_steel'))
    common.box(coll, 'HWY_soundwall_base', (570, 159.4, DECK_Z + 0.25), (300, 0.5, 0.5), M.get('concrete'))
    for i in range(0, 61):
        common.box(coll, 'HWY_soundwall_rib_%d' % i, (422.5 + 5 * i, 159.2, DECK_Z + 1.6), (0.12, 0.2, 2.8), M.get('dark_steel'))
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


TEXTS = [('AIRPORT  <  2 km', 'AIRPORT'), ('TOLL  500 m', 'TOLL'), ('YAOWARAT  EXIT >', 'YAOWARAT')]


def gantries(coll):
    for i, x in enumerate((600, 440, 370)):
        for y in (139.5, 160.5):
            common.box(coll, 'HWY_gantry_post_%d_%d' % (i, int(y)), (x, y, DECK_Z + 3.5), (0.6, 0.6, 7), M.get('dark_steel'))
        common.box(coll, 'HWY_gantry_beam_%d' % i, (x, 150, DECK_Z + 7.0), (0.7, 22, 0.7), M.get('dark_steel'))
        common.box(coll, 'HWY_gantry_frame_%d' % i, (x, 150, DECK_Z + 5.8), (0.2, 8.4, 2.8), M.get('dark_steel'))
        common.box(coll, 'HWY_gantry_sign_%d' % i, (x, 150, DECK_Z + 5.8), (0.35, 8, 2.4), M.get('sign_green'))
        for side, rz in ((0.2, math.pi / 2), (-0.2, -math.pi / 2)):
            HP.text_obj(coll, 'HWY_gantry_txt_%d_%d' % (i, side > 0), TEXTS[i][0], (x + side, 150, DECK_Z + 5.8),
                        (math.pi / 2, 0, rz), 0.85, M.get('sign_text'))


def abandoned_cars(coll):
    """Detailed instanced cars: main line (heading along X), off-ramp straight (along Y), plus a pile-up."""
    h = math.pi / 2
    spots = [(500, 147, DECK_Z, h + 0.1), (560, 153.5, DECK_Z, h - 0.2), (640, 144.5, DECK_Z, h + 0.05),
             (350.5, 55, 4.02, 0.08), (349.5, 47, 3.85, -0.12),
             (455, 156, DECK_Z, h + 0.9), (457.5, 153.8, DECK_Z, h + 0.3), (610, 140.5, DECK_Z, -h + 0.2),
             (300, 155, DECK_Z, h - 0.08), (225, 146, DECK_Z, h + 0.15)]
    cols = ['#6d7580', '#8a2b2b', '#c9c9c4', '#2f4f6f', '#8a7a2b', '#2b6a4a', '#c9c9c4', '#3a3a40', '#a05a1a', '#6d7580']
    for i, (x, y, z, yaw) in enumerate(spots):
        HP.car2(coll, 'HWY_abandoned_%d' % i, (x, y, z), yaw, cols[i], rusty=(i in (3, 7)))
    HP.skid(coll, 'HWY_skid_a', (415, 152, DECK_Z), 0.0, 42, curve=-0.25)
    HP.skid(coll, 'HWY_skid_b', (585, 141, DECK_Z), 0.0, 30, curve=0.12)
    HP.skid(coll, 'HWY_skid_c', (350, 85, 4.6), -h, 30, curve=0.08)
    for i, (x, y) in enumerate([(462, 150), (466, 152), (470, 154.5), (468, 147)]):
        HP.cone(coll, 'HWY_cone_%d' % i, (x, y, DECK_Z), tipped=(i % 2 == 1), yaw=i)


def detail(coll):
    pts = main_line_points()
    for off in (-3.5, 3.5):  # dashed lane dividers (4 x 3.5 m lanes)
        HP.dashes(coll, 'HWY_lanedash_e%d' % int(off), EAST_RUN, off, M.get('road_line'))
        HP.dashes(coll, 'HWY_lanedash_w%d' % int(off), pts, off, M.get('road_line'))
    op = offramp_points()
    for off in (-4.0, 4.0):
        common.ribbon(coll, 'HWY_ramp_edge', op, 0.14, 0.02, M.get('road_line'), offset=off, lift=0.03)
    for off in (-9.75, 9.75):  # barrier plinth + roadside grime (east run barrier is the layout's; add ours on plinth)
        for nm, run in (('w', pts), ('e', EAST_RUN)):
            common.ribbon(coll, 'HWY_barrier_base_' + nm, run, 1.0, 0.4, M.get('dark_concrete'), offset=off, lift=0.4)
            common.ribbon(coll, 'HWY_dirt_edge_' + nm, run, 1.6, 0.01, M.get('dirt'), offset=off * 0.93, lift=0.045)
    for off in (-5.25, -1.75, 1.75, 5.25):  # wheel-path polish
        common.ribbon(coll, 'HWY_wear_e', EAST_RUN, 0.9, 0.01, M.get('wet_asphalt'), offset=off, lift=0.035)
    HP.dirt_patches(coll, 'HWY_dirtp', (430, 141, 715, 159), 18, 11, DECK_Z)
    HP.dirt_patches(coll, 'HWY_oil', (430, 141, 715, 159), 8, 5, DECK_Z, mat='oil', smin=0.6, smax=1.6)
    HP.dirt_patches(coll, 'HWY_dirtp_w', (170, 141, 330, 159), 8, 21, DECK_Z)
    HP.dirt_patches(coll, 'HWY_dirtp_r', (346, 20, 354, 85), 6, 9, 4.0)
    HP.litter(coll, 'HWY_litter', (430, 141, 715, 159), 40, 3, DECK_Z)
    HP.litter(coll, 'HWY_litter_r', (346, 20, 354, 85), 14, 4, 4.0)
    common.box(coll, 'HWY_crashbar', (452, 158.4, DECK_Z + 0.5), (6, 0.6, 1.0), M.get('hazard'), 0.35)


def build(layouts, colls):
    c = colls['AREA_highway']
    deck(c)
    toll_plaza(c)
    on_ramp(c)
    off_ramp(c)
    sound_walls(c)
    gantries(c)
    abandoned_cars(c)
    detail(c)
    print('highway pillars', pillars(c), 'lamps', lamps(c))
