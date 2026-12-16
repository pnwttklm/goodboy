"""AREA_airport: layout zones/props from layouts.json + appended teammate terminal."""
import math
import os
import bpy
import common
import transforms as T

TERMINAL_BLEND = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'incoming', 'map', 'The_Great_Escape_Airport.blend')
# Terminal file coords: three-local = (x, z_b + 0.58, -(y_b - 32.5))  (docs/map/airport-export.md)
# => scene-local Blender = (x_b, y_b - 32.5, z_b + 0.58)
TERMINAL_LOCAL_SHIFT = (0.0, -32.5, 0.58)


def layout_zones_and_props(layouts, coll):
    s = layouts['airport']
    return common.place_zones('airport', s['zones'], coll), common.place_props('airport', s['props'], coll)


def append_terminal(coll):
    """Append (never link, never save over) the terminal objects under one root Empty."""
    path = os.path.normpath(TERMINAL_BLEND)
    with bpy.data.libraries.load(path, link=False) as (src, dst):
        dst.objects = list(src.objects)
    objs = [o for o in dst.objects if o is not None and o.type != 'CAMERA']
    # drop the teammate's cameras (appended refs) so only world cameras exist
    for o in dst.objects:
        if o is not None and o.type == 'CAMERA':
            bpy.data.objects.remove(o)
    root = bpy.data.objects.new('TERMINAL_ROOT', None)
    sh = T.Vector(T.local_blender_to_world('airport', TERMINAL_LOCAL_SHIFT))
    root.location = sh
    root.rotation_euler = (0, 0, math.radians(T.WORLD['airport'][1]))
    coll.objects.link(root)
    for o in objs:
        coll.objects.link(o)
        o.parent = root
    return len(objs)


def forecourt_detail(coll):
    """World-authored dressing on the forecourt (world X[485,655], sidewalk top z=0.15 at Y~122.5-126, road Y[126,136])."""
    import random
    import materials as M
    import highway_props as HP
    h = math.pi / 2
    r = random.Random(7)
    # kerb: painted segments + drain grates along the road edge
    for i in range(34):
        x = 487 + i * 5
        common.box(coll, 'APT_kerb_%d' % i, (x, 126.12, 0.12), (4.9, 0.3, 0.24), M.get('paint_yellow' if i % 4 == 0 else 'concrete'))
    for i in range(12):
        common.box(coll, 'APT_grate_%d' % i, (495 + i * 14, 125.7, 0.01), (0.9, 0.5, 0.02), M.get('paint_black'))
    # taxi-rank bay lines and pick-up markings
    for i in range(10):
        common.box(coll, 'APT_bay_%d' % i, (540 + i * 12, 129.6, 0.025), (0.15, 6.0, 0.02), M.get('road_line'))
    common.box(coll, 'APT_bay_edge', (594, 126.9, 0.025), (108, 0.15, 0.02), M.get('road_line'))
    HP.text_obj(coll, 'APT_taxi_text', 'TAXI', (580, 128.6, 0.03), (0, 0, 0), 1.6, M.get('road_line'), extrude=0.01)
    HP.text_obj(coll, 'APT_taxi_text2', 'DEPARTURES', (520, 127.6, 0.03), (0, 0, h), 1.2, M.get('road_line'), extrude=0.01)
    # extra abandoned taxis / cars (instanced)
    for i, (x, y, yaw, col) in enumerate([(630, 128.6, -h + 0.04, '#e0508a'), (640, 132.5, -h - 0.1, '#e0b020'), (528, 128.4, h + 0.03, '#e0508a'),
                                           (470, 133.0, -h + 0.2, '#6d7580'), (612, 133.5, h, '#2b6a4a')]):
        HP.car2(coll, 'APT_taxi_x%d' % i, (x, y, 0.0), yaw, col, rusty=(i == 3))
        if col in ('#e0508a', '#e0b020'):
            common.box(coll, 'APT_taxi_sign_%d' % i, (x, y, 1.82), (0.9, 0.3, 0.22), M.get('lamp'), yaw)
    # delivery truck details over the layout box truck (x=510,y=131, yaw 3pi/2)
    ty = 3 * h
    tloc = (510, 131, 0)
    wh = common.boxes_mesh('apt_truck_whl', [(sx * 1.2, sy, 0.5, 0.3, 1.0, 1.0) for sx in (-1, 1) for sy in (-3.2, 1.0, 3.0)])
    common.add_obj(coll, 'APT_truck_wheels', wh, tloc, ty, M.get('rubber'))
    common.add_obj(coll, 'APT_truck_windscreen', common.boxes_mesh('apt_truck_ws', [(0, -4.22, 2.3, 2.2, 0.06, 1.1), (1.26, -3.2, 2.3, 0.06, 1.2, 1.0), (-1.26, -3.2, 2.3, 0.06, 1.2, 1.0)]),
                   tloc, ty, M.get('glass_dark'))
    common.add_obj(coll, 'APT_truck_rear', common.boxes_mesh('apt_truck_rear', [(0, 3.82, 2.0, 2.4, 0.06, 3.0), (-0.9, 3.84, 0.45, 0.4, 0.06, 0.3), (0.9, 3.84, 0.45, 0.4, 0.06, 0.3)]),
                   tloc, ty, M.get('dark_steel'))
    common.add_obj(coll, 'APT_truck_bumper', common.boxes_mesh('apt_truck_bump', [(0, -4.2, 0.55, 2.6, 0.3, 0.3), (0, 3.9, 0.55, 2.6, 0.3, 0.3)]),
                   tloc, ty, M.get('steel'))
    # scattered luggage: exit door (570,122.2), kerb, taxis
    cols = ['#8a2b2b', '#2f4f6f', '#1c1c20', '#8a7a2b', '#2b6a4a', '#6d3a8a', '#c06a20']
    spots = [(566, 124.0), (572, 124.6), (574.5, 123.5), (558, 125.0), (581, 125.2), (545, 124.3), (532, 125.1), (601, 124.6),
             (619, 125.0), (505, 124.8), (590, 124.2), (508, 127.5), (627, 126.8), (580.2, 129.0), (584.0, 127.5)]
    for i, (x, y) in enumerate(spots):
        z = 0.15 if y < 125.8 else 0.0
        HP.suitcase(coll, 'APT_luggage_%d' % i, (x, y, z), r.uniform(0, 6.28), cols[i % len(cols)], fallen=(i % 3 == 1), size=r.uniform(0.8, 1.15))
    common.box(coll, 'APT_trolley', (563.5, 123.2, 0.65), (0.6, 1.0, 0.1), M.get('steel'), 0.4)
    common.box(coll, 'APT_trolley_h', (563.5, 122.8, 0.95), (0.6, 0.05, 0.4), M.get('steel'), 0.4)
    # litter, dirt, oil, broken glass near the exit
    HP.litter(coll, 'APT_litter', (490, 122.6, 650, 125.9), 60, 2, 0.15)
    HP.litter(coll, 'APT_litter_r', (490, 126.5, 650, 135), 30, 8, 0.0)
    HP.dirt_patches(coll, 'APT_dirt', (490, 126.5, 650, 135.5), 14, 13, 0.0, smin=1.0, smax=4.0)
    HP.dirt_patches(coll, 'APT_oil', (500, 127, 640, 135), 6, 3, 0.0, mat='oil', smin=0.6, smax=1.4)
    HP.dirt_patches(coll, 'APT_glass', (563, 122.4, 577, 125.6), 70, 17, 0.15, mat='shard', smin=0.02, smax=0.08)
    HP.dirt_patches(coll, 'APT_glassw', (566, 123.0, 574, 125.4), 40, 19, 0.16, mat='shard', smin=0.02, smax=0.08)
    HP.skid(coll, 'APT_skid', (620, 134.5, 0.0), math.pi, 38, curve=0.06, gap=1.6, z=0.03)
    # taller light posts with sodium heads along the road
    pole = [(0, 0, 4.5, 0.25, 0.25, 9), (0.9, 0, 9.0, 1.8, 0.2, 0.15), (-0.9, 0, 9.0, 1.8, 0.2, 0.15)]
    head = [(1.7, 0, 8.9, 0.8, 0.35, 0.12), (-1.7, 0, 8.9, 0.8, 0.35, 0.12)]
    for i in range(6):
        x = 500 + i * 30
        common.multi(coll, 'APT_lightpost_%d' % i, 'apt_lp_pole', pole, (x, 136.6, 0), 0, M.get('dark_steel'))
        common.multi(coll, 'APT_lighthead_%d' % i, 'apt_lp_head', head, (x, 136.6, 0), 0, M.get('sodium'))
        common.box(coll, 'APT_lightbase_%d' % i, (x, 136.6, 0.3), (0.6, 0.6, 0.6), M.get('concrete'))


def build(layouts, colls):
    coll = colls['AREA_airport']
    z, p = layout_zones_and_props(layouts, coll)
    forecourt_detail(coll)
    n = append_terminal(coll)
    print('airport zones', z, 'props', p, 'terminal objs', n)
