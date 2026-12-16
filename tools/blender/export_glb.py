import bpy, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = argv[0] if argv else "public/models/airport_terminal.glb"
TRI_BUDGET = 300000
SMALL = 2.0  # props with bbox diagonal below this (m) get decimated

# 1. drop non-mesh (lights, cameras, text), hidden, empty meshes
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.hide_viewport or o.hide_render or o.hide_get() or len(o.data.polygons) == 0:
        bpy.data.objects.remove(o, do_unlink=True)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
vl = bpy.context.view_layer
for o in meshes:
    if o.data.users > 1: o.data = o.data.copy()
bpy.ops.object.select_all(action='DESELECT')

# 2. apply modifiers, unparent keep transform
for o in meshes:
    vl.objects.active = o
    o.select_set(True)
for o in meshes:
    vl.objects.active = o
    for m in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=m.name)
        except Exception as e: o.modifiers.remove(m)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# make single-user data (transform_apply needs it); fine if errors already handled

def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def total(): return sum(tris(o) for o in bpy.data.objects if o.type == 'MESH')

# 3. decimate small props until under budget
print("TRIS_BEFORE", total())
small = [o for o in bpy.data.objects if o.type == 'MESH' and o.dimensions.length < SMALL and tris(o) > 12]
for ratio in (0.6, 0.4, 0.25, 0.15):
    if total() <= TRI_BUDGET: break
    for o in small:
        vl.objects.active = o
        md = o.modifiers.new("d", 'DECIMATE'); md.ratio = ratio
        try: bpy.ops.object.modifier_apply(modifier="d")
        except Exception: o.modifiers.clear()
    print("DECIMATED", ratio, total())
# last resort: drop smallest high-poly props
dropped = 0
if total() > TRI_BUDGET:
    for o in sorted(small, key=lambda o: o.dimensions.length):
        if total() <= TRI_BUDGET: break
        bpy.data.objects.remove(o, do_unlink=True); dropped += 1
print("DROPPED_PROPS", dropped)

# 4. recenter footprint x/y at 0, floor z=0 (floor is at z=0 in source)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
for o in meshes:
    for v in o.data.vertices:
        w = o.matrix_world @ v.co
        mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
c = (mn + mx) / 2
for o in meshes:
    o.location -= Vector((c.x, c.y, 0))
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.ops.object.transform_apply(location=True)

# 5. join by first material
groups = {}
for o in meshes:
    mat = o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else "_none"
    groups.setdefault(mat, []).append(o)
for mat, lst in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in lst: o.select_set(True)
    vl.objects.active = lst[0]
    if len(lst) > 1: bpy.ops.object.join()
    vl.objects.active.name = "m_" + mat

# purge orphans
bpy.ops.outliner.orphans_purge(do_recursive=True)

final = [o for o in bpy.data.objects if o.type == 'MESH']
print("FINAL objects", len(final), "tris", total(), "mats", len(bpy.data.materials))
print("FINAL_BBOX_SIZE", (mx - mn)[:], "center_removed", tuple(c))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True,
                          export_apply=True, export_cameras=False, export_lights=False,
                          export_image_format='JPEG', export_jpeg_quality=80)
print("EXPORTED", out)
