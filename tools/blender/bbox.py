import bpy
from mathutils import Vector

# Prints three.js-space bbox of the 25 largest mesh objects (by bbox volume).
# three = (x, z_b + 0.58, -(y_b - 32.5))... see docs/map/airport-export.md
def to3(w):
    return (w.x, w.z + 0.58, -(w.y - 32.5))

rows = []
for o in bpy.data.objects:
    if o.type != 'MESH':
        continue
    pts = [to3(o.matrix_world @ Vector(c)) for c in o.bound_box]
    mn = [min(p[i] for p in pts) for i in range(3)]
    mx = [max(p[i] for p in pts) for i in range(3)]
    vol = (mx[0] - mn[0]) * (mx[1] - mn[1]) * (mx[2] - mn[2])
    mat = o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else '-'
    rows.append((vol, o.name[:28], mat[:22], mn, mx))
rows.sort(reverse=True, key=lambda r: r[0])
for _, n, m, mn, mx in rows[:25]:
    print("BB %-28s %-22s x[%.0f,%.0f] y[%.1f,%.1f] z[%.0f,%.0f]" % (n, m, mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]))
