import bpy, sys
from mathutils import Vector

objs = list(bpy.data.objects)
types = {}
for o in objs:
    types[o.type] = types.get(o.type, 0) + 1
print("TYPES", types)
meshes = [o for o in objs if o.type == 'MESH']
dg = bpy.context.evaluated_depsgraph_get()
mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
tris = 0
mats = set()
hidden = 0
mods = 0
for o in meshes:
    if o.hide_viewport or o.hide_render or o.hide_get():
        hidden += 1
    mods += len(o.modifiers)
    e = o.evaluated_get(dg)
    m = e.to_mesh()
    m.calc_loop_triangles()
    tris += len(m.loop_triangles)
    e.to_mesh_clear()
    for s in o.material_slots:
        if s.material: mats.add(s.material.name)
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c)
        mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
print("MESHES", len(meshes), "hidden", hidden, "modifiers", mods)
print("TRIS", tris, "MATS", len(mats))
print("BBOX min", tuple(round(v, 2) for v in mn), "max", tuple(round(v, 2) for v in mx))
print("SIZE", tuple(round(mx[i] - mn[i], 2) for i in range(3)))
print("UNITS", bpy.context.scene.unit_settings.scale_length, bpy.context.scene.unit_settings.system)
# top-level name summary
import collections
c = collections.Counter(o.name.split('.')[0].rstrip('0123456789_ ')[:20] for o in meshes)
print("TOPNAMES", c.most_common(25))
# top-by-tris
big = []
for o in meshes:
    big.append((len(o.data.polygons), o.name, tuple(round(x, 1) for x in o.dimensions)))
big.sort(reverse=True)
print("BIGGEST", big[:10])
# entrance candidates
for o in objs:
    n = o.name.lower()
    if any(k in n for k in ("entr", "front", "door_main", "gate")) and o.type == 'MESH':
        print("CAND", o.name, tuple(round(v, 1) for v in o.matrix_world.translation))
        break
