"""AREA_yaowarat: shophouse street from layouts.json + entry street joined to the highway off-ramp."""
import common
import materials as M


def layout(layouts, coll):
    s = layouts['yaowarat']
    return common.place_zones('yaowarat', s['zones'], coll), common.place_props('yaowarat', s['props'], coll)


def entry_street(coll):
    """X[270,310] Y[-7,7] Z=0, kerbs 0.15, footpaths Y+-[7,11] (joins off-ramp touchdown at (310,0))."""
    common.box(coll, 'YAO_entry_road', (290, 0, -0.15), (40, 14, 0.3), M.get('asphalt'))
    common.box(coll, 'YAO_entry_centre', (290, 0, 0.02), (40, 0.18, 0.02), M.get('road_yellow'))
    for s in (-1, 1):
        common.box(coll, 'YAO_entry_kerb_%d' % s, (290, s * 7.075, 0.075), (40, 0.15, 0.15), M.get('concrete'))
        common.box(coll, 'YAO_entry_path_%d' % s, (290, s * 9.1, 0.075), (40, 4, 0.15), M.get('tiles'))


def build(layouts, colls):
    c = colls['AREA_yaowarat']
    z, p = layout(layouts, c)
    entry_street(c)
    print('yaowarat zones', z, 'props', p)
