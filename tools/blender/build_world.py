"""Builds the combined world .blend from scratch.

Run: Blender -b --disable-autoexec --python tools/blender/build_world.py -- art/blender/good_boy_world.blend
Layout: docs/map/world-blend.md. Source data: tools/blender/world/layouts.json (node tools/blender/world/export_layouts.mjs).
"""
import os
import sys
import time
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'world'))

import common, layouts as L  # noqa: E402
import airport, highway, yaowarat, river, hospital, backdrop, anchors, cameras, lighting  # noqa: E402

COLLS = ['AREA_airport', 'AREA_highway', 'AREA_yaowarat', 'AREA_river', 'AREA_hospital', 'BACKDROP', 'ANCHORS', 'CAMERAS', 'LIGHTS']


def tri_counts(colls):
    dg = bpy.context.evaluated_depsgraph_get()
    out = {}
    for name, c in colls.items():
        t = 0
        for o in c.all_objects:
            if o.type == 'MESH':
                m = o.evaluated_get(dg).to_mesh()
                m.calc_loop_triangles()
                t += len(m.loop_triangles)
                o.evaluated_get(dg).to_mesh_clear()
        out[name] = t
    return out


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = os.path.abspath(argv[0] if argv else os.path.join(HERE, '..', '..', 'art', 'blender', 'good_boy_world.blend'))
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    colls = {n: common.ensure_coll(n) for n in COLLS}
    lay = L.load()
    for mod in (airport, highway, yaowarat, river, hospital, backdrop, anchors, cameras, lighting):
        mod.build(lay, colls)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print('TRIS', tri_counts(colls))
    print('saved', out, 'MB', round(os.path.getsize(out) / 1e6, 1), 'secs', round(time.time() - t0, 1))


main()
