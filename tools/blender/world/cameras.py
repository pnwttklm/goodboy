"""CAMERAS: 1 overview + 5 hero + 5 dog-height cameras (docs/map/world-blend.md section 3)."""
import bpy
from mathutils import Vector

# name: (position, target, lens mm)
CAMS = {
    'CAM_overview': ((620, -720, 460), (180, 40, 0), 30),
    'CAM_hero_airport': ((540, 178, 14), (570, 110, 6), 28),
    'CAM_hero_highway': ((470, 118, 22), (340, 50, 4), 35),
    'CAM_hero_yaowarat': ((262, 0, 6), (160, 0, 5), 35),
    'CAM_hero_river': ((130, 40, 15), (-40, -60, 3), 28),
    'CAM_hero_hospital': ((-110, -40, 10), (-180, 0, 6), 30),
    'CAM_dog_airport': ((570, 124.5, 0.60), (516, 131, 0.8), 24),
    'CAM_dog_highway': ((312, 146, 9.1), (200, 190, 10.0), 24),  # in lane, facing down the curve
    'CAM_dog_yaowarat': ((240, 9, 0.60), (200, 9, 0.8), 24),
    'CAM_dog_river': ((70.5, -9, -0.3), (62, 6, 1.0), 24),
    'CAM_dog_hospital': ((-140, 6, 0.45), (-152, 0, 0.8), 24),
}


def build(layouts, colls):
    coll = colls['CAMERAS']
    for name, (pos, tgt, lens) in CAMS.items():
        cam = bpy.data.cameras.new(name)
        cam.lens = lens
        cam.clip_start = 0.1
        cam.clip_end = 8000
        o = bpy.data.objects.new(name, cam)
        o.location = pos
        d = Vector(tgt) - Vector(pos)
        o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        coll.objects.link(o)
    bpy.context.scene.camera = bpy.data.objects['CAM_overview']
    print('cameras', len(CAMS))
