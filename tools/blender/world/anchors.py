"""ANCHORS: every anchor from layouts.json as a named Empty in world space."""
import bpy
import transforms as T

AREAS = ['airport', 'yaowarat', 'river', 'hospital']


def build(layouts, colls):
    coll = colls['ANCHORS']
    counts = {}
    for a in AREAS:
        for an in layouts[a]['anchors']:
            counts[an['name']] = counts.get(an['name'], 0) + 1
    n = 0
    for a in AREAS:
        for an in layouts[a]['anchors']:
            name = an['name'] if counts[an['name']] == 1 else '%s_%s' % (a, an['name'])
            e = bpy.data.objects.new(name, None)
            e.empty_display_type = 'PLAIN_AXES'
            e.empty_display_size = 0.5
            e.location = T.to_world(a, an['pos'])
            e['anchor_name'] = an['name']
            e['area'] = a
            if an.get('note'):
                e['note'] = an['note']
            coll.objects.link(e)
            n += 1
    expected = sum(len(layouts[a]['anchors']) for a in AREAS)
    assert n == expected == len(coll.objects), (n, expected, len(coll.objects))
    print('anchors', n, 'of', expected)
