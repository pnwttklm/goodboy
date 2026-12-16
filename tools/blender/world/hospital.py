"""AREA_hospital: Siriraj-style campus from layouts.json + street linking Wang Lang pier to the gate."""
import common
import materials as M


def layout(layouts, coll):
    s = layouts['hospital']
    return common.place_zones('hospital', s['zones'], coll), common.place_props('hospital', s['props'], coll)


def street(coll):
    """Hospital street X[-138,-110] Y[-60,60] Z=0."""
    common.box(coll, 'HOS_street', (-124, 0, -0.15), (28, 120, 0.3), M.get('asphalt'))
    common.box(coll, 'HOS_street_centre', (-124, 0, 0.02), (0.18, 120, 0.02), M.get('road_line'))
    for s in (-1, 1):
        common.box(coll, 'HOS_street_path_%d' % s, (-124, s * 57, 0.075), (28, 6, 0.15), M.get('tiles'))


def build(layouts, colls):
    c = colls['AREA_hospital']
    z, p = layout(layouts, c)
    street(c)
    print('hospital zones', z, 'props', p)
