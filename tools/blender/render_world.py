"""Render cameras from the world .blend.

Run: Blender -b --disable-autoexec <ignored> --python tools/blender/render_world.py -- <blend> <cam1,cam2|all> <outdir> [WxH] [samples]
Example: ... -- art/blender/good_boy_world.blend CAM_overview docs/map/renders 960x540 8
Output: <outdir>/<cam name minus CAM_>.png
"""
import os
import sys
import time
import bpy

a = sys.argv[sys.argv.index('--') + 1:]
blend, cams, outdir = a[0], a[1], a[2]
res = a[3] if len(a) > 3 else '1920x1080'
samples = int(a[4]) if len(a) > 4 else 32
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = (int(v) for v in res.split('x'))
sc.render.resolution_percentage = 100
sc.eevee.taa_render_samples = samples
sc.render.image_settings.file_format = 'PNG'
names = [o.name for o in bpy.data.objects if o.type == 'CAMERA'] if cams == 'all' else cams.split(',')
os.makedirs(outdir, exist_ok=True)
for n in names:
    sc.camera = bpy.data.objects[n]
    sc.render.filepath = os.path.abspath(os.path.join(outdir, n.replace('CAM_', '', 1) + '.png'))
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDER', n, res, 'samples', samples, 'secs', round(time.time() - t, 1))
