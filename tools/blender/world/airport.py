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


def build(layouts, colls):
    coll = colls['AREA_airport']
    z, p = layout_zones_and_props(layouts, coll)
    n = append_terminal(coll)
    print('airport zones', z, 'props', p, 'terminal objs', n)
