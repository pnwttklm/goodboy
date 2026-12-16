"""Airport export (no numpy; Blender's bundled numpy is broken on this macOS).
Drop smallest objects to meet the tri budget, join all meshes per first-material in one op each,
recentre footprint to x=0,z=0 and floor to y=0 (three.js), export GLB (Y-up).
Usage: blender -b file.blend --python tools/blender/export_glb.py -- [out.glb]
"""
import bpy, sys, os, time

t0 = time.time()
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = argv[0] if argv else "public/models/airport_terminal.glb"
TRI_BUDGET = 230000
MAX_DROP_DIAG = 3.0
DOCS = "docs/map/airport-export.md"

for o in [o for o in bpy.data.objects if o.type != 'MESH']:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = list(bpy.data.objects)
for o in meshes:
    for m in list(o.modifiers):
        if m.type == 'SUBSURF': o.modifiers.remove(m)   # keep tri count predictable

def tris(o):
    me = o.data
    return len(me.loops) - 2 * len(me.polygons)

info = []
for o in meshes:
    d = o.dimensions
    info.append((d.length, o, tris(o)))
before = sum(t for _, _, t in info)
total = before
dropped = dropped_tris = 0
for diag, o, t in sorted(info, key=lambda x: x[0]):
    if total <= TRI_BUDGET or diag > MAX_DROP_DIAG: break
    bpy.data.objects.remove(o, do_unlink=True); total -= t; dropped += 1; dropped_tris += t
print("meshes", len(meshes), "tris before", before, "dropped", dropped, "(", dropped_tris, ") remaining", total, "t=%.1f" % (time.time() - t0))

# group by first material, join each group
groups = {}
for o in bpy.data.objects:
    mat = o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else "_none"
    groups.setdefault(mat, []).append(o)
view = bpy.context.view_layer
for name, objs in groups.items():
    for o in bpy.data.objects: o.select_set(False)
    for o in objs:
        if o.name not in view.objects: view.active_layer_collection.collection.objects.link(o)
        o.select_set(True)
    view.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
print("joined into", len(bpy.data.objects), "objects t=%.1f" % (time.time() - t0))

# bbox (blender space)
from mathutils import Vector
mn = [1e9] * 3; mx = [-1e9] * 3
for o in bpy.data.objects:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c)
        for i in range(3): mn[i] = min(mn[i], w[i]); mx[i] = max(mx[i], w[i])
cx, cy, zmin = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]
for o in bpy.data.objects:
    o.location.x -= cx; o.location.y -= cy; o.location.z -= zmin
# (locations shifted; joined objects keep rotation/scale unapplied, so apply transforms first)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# ---- pure-python GLB writer (Blender's glTF exporter needs numpy, broken here) --------
import struct, json
from array import array
def mat_json(m):
    d = {"name": m.name if m else "_none", "pbrMetallicRoughness": {"baseColorFactor": [0.6, 0.6, 0.6, 1], "metallicFactor": 0.0, "roughnessFactor": 0.8}}
    if m and m.use_nodes:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b:
            c = b.inputs['Base Color'].default_value
            a = b.inputs['Alpha'].default_value
            tr = b.inputs['Transmission Weight'].default_value if 'Transmission Weight' in b.inputs else 0
            if tr > 0.1: a = min(a, 1 - 0.7 * tr)
            d["pbrMetallicRoughness"] = {"baseColorFactor": [c[0], c[1], c[2], a], "metallicFactor": float(b.inputs['Metallic'].default_value), "roughnessFactor": float(b.inputs['Roughness'].default_value)}
            if a < 0.99: d["alphaMode"] = "BLEND"
    return d
gmats, gmat_idx = [], {}
def gm(m):
    k = m.name if m else "_none"
    if k not in gmat_idx:
        gmat_idx[k] = len(gmats); gmats.append(mat_json(m))
    return gmat_idx[k]
bin_ = bytearray(); views = []; accs = []; nodes = []; gmeshes = []
def add_view(data, target=None, stride=None):
    while len(bin_) % 4: bin_.append(0)
    v = {"buffer": 0, "byteOffset": len(bin_), "byteLength": len(data)}
    if target: v["target"] = target
    if stride: v["byteStride"] = stride
    bin_.extend(data); views.append(v); return len(views) - 1
def add_acc(view, ctype, count, typ, mn=None, mx=None, norm=False):
    a = {"bufferView": view, "componentType": ctype, "count": count, "type": typ}
    if mn: a["min"] = mn; a["max"] = mx
    if norm: a["normalized"] = True
    accs.append(a); return len(accs) - 1
final_tris = 0
def q(c): return max(-127, min(127, round(c * 127)))
for ob in bpy.data.objects:
    me = ob.data; me.calc_loop_triangles()
    nv = len(me.vertices); co = array('f', [0.0]) * (nv * 3); me.vertices.foreach_get('co', co)
    nl = len(me.loops)
    nrm = array('f', [0.0]) * (nl * 3); me.corner_normals.foreach_get('vector', nrm)
    uv = array('f', [0.0]) * (nl * 2)
    if me.uv_layers.active: me.uv_layers.active.data.foreach_get('uv', uv)
    lt = me.loop_triangles; nt = len(lt)
    tl = array('i', [0]) * (nt * 3); lt.foreach_get('loops', tl)
    tv = array('i', [0]) * (nt * 3); lt.foreach_get('vertices', tv)
    tm = array('i', [0]) * nt; lt.foreach_get('material_index', tm)
    slots = [s.material for s in ob.material_slots] or [None]
    prims_idx = {}; cache = {}; P = array('f'); N = bytearray(); U = array('f'); pmn = [1e9] * 3; pmx = [-1e9] * 3
    for t in range(nt):
        ids = prims_idx.setdefault(min(tm[t], len(slots) - 1), array('I'))
        for k in range(3):
            l = tl[t * 3 + k]; v = tv[t * 3 + k]
            nx, ny, nz = nrm[l * 3], nrm[l * 3 + 1], nrm[l * 3 + 2]
            u0, u1 = uv[l * 2], uv[l * 2 + 1]
            key = (v, round(nx * 40), round(ny * 40), round(nz * 40), round(u0 * 2048), round(u1 * 2048))
            ix = cache.get(key)
            if ix is None:
                ix = len(P) // 3; cache[key] = ix
                x, y, z = co[v * 3], co[v * 3 + 1], co[v * 3 + 2]
                g = (x, z, -y)  # Z-up -> Y-up
                P.extend(g)
                for i in range(3):
                    if g[i] < pmn[i]: pmn[i] = g[i]
                    if g[i] > pmx[i]: pmx[i] = g[i]
                N.extend(struct.pack('<bbbx', q(nx), q(nz), q(-ny)))
                U.extend((u0, 1.0 - u1))
            ids.append(ix)
    if not len(P): continue
    pa = add_acc(add_view(P.tobytes(), 34962), 5126, len(P) // 3, "VEC3", pmn, pmx)
    na = add_acc(add_view(bytes(N), 34962, 4), 5120, len(N) // 4, "VEC3", norm=True)
    ua = add_acc(add_view(U.tobytes(), 34962), 5126, len(U) // 2, "VEC2")
    prims = []
    for mi, ids in prims_idx.items():
        ia = add_acc(add_view(ids.tobytes(), 34963), 5125, len(ids), "SCALAR")
        prims.append({"attributes": {"POSITION": pa, "NORMAL": na, "TEXCOORD_0": ua}, "indices": ia, "material": gm(slots[mi])})
        final_tris += len(ids) // 3
    gmeshes.append({"name": ob.name, "primitives": prims}); nodes.append({"mesh": len(gmeshes) - 1, "name": ob.name})
js = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": gmeshes,
      "materials": gmats, "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
jb = json.dumps(js).encode()
while len(jb) % 4: jb += b' '
while len(bin_) % 4: bin_.append(0)
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(bin_)))
    f.write(struct.pack('<I4s', len(jb), b'JSON')); f.write(jb)
    f.write(struct.pack('<I4s', len(bin_), b'BIN\x00')); f.write(bin_)
print("GLB tris", final_tris, "materials", len(gmats), "prims", sum(len(m["primitives"]) for m in gmeshes))
size = os.path.getsize(out) / 1e6
sx, sy, sz = mx[0] - mn[0], mx[2] - mn[2], mx[1] - mn[1]
text = "\n".join([
    "# Airport export", "",
    f"- tris before: {before:,}  after (est): {total:,}",
    f"- meshes {len(meshes)} -> {len(bpy.data.objects)} joined objects (one per first material); dropped {dropped} smallest objects ({dropped_tris:,} tris), none larger than {MAX_DROP_DIAG} m",
    f"- shift (Blender): x -{cx:.2f}, y -{cy:.2f}, z -{zmin:.2f}",
    f"- final three.js bbox: x {-sx/2:.1f}..{sx/2:.1f}, y 0..{sy:.1f}, z {-sz/2:.1f}..{sz/2:.1f}",
    "- orientation: Blender +Y -> three.js -Z; Blender -Y -> three.js +Z",
    f"- file: {out} ({size:.1f} MB), no compression",
]) + "\n"
open(DOCS, "w").write(text)
print(text); print("DONE %.1fs" % (time.time() - t0))
