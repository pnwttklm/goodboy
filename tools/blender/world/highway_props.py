"""Detail helpers shared by highway.py + airport.py: better cars, decals, dashed lines, text, debris."""
import math
import random
import bpy
from mathutils import Vector
import common
import materials as M

# extra procedural materials (registered at runtime; materials.py untouched)
M.SPECS.setdefault('skid', ((0.012, 0.012, 0.013), 0.55, 0, 3.0, 0.4, 0.1, {}))
M.SPECS.setdefault('dirt', ((0.11, 0.085, 0.055), 0.97, 0, 0.6, 0.6, 0.2, {}))
M.SPECS.setdefault('oil', ((0.01, 0.01, 0.012), 0.12, 0, 2.0, 0.3, 0, {}))
M.SPECS.setdefault('shard', ((0.7, 0.8, 0.85), 0.04, 0, 6.0, 0.2, 0, {'emit': (0.4, 0.55, 0.65), 'emit_s': 0.15}))
M.SPECS.setdefault('sign_green', ((0.02, 0.28, 0.14), 0.5, 0, 1.0, 0.1, 0, {}))
M.SPECS.setdefault('sign_text', ((0.9, 0.92, 0.9), 0.4, 0, 1.0, 0, 0, {'emit': (0.9, 0.92, 0.88), 'emit_s': 1.2}))
M.SPECS.setdefault('litter', ((0.55, 0.52, 0.45), 0.8, 0, 8.0, 0.8, 0, {}))
M.SPECS.setdefault('taillight', ((0.6, 0.02, 0.02), 0.3, 0, 1, 0, 0, {'emit': (1, 0.05, 0.03), 'emit_s': 2.0}))
M.SPECS.setdefault('headlight', ((0.9, 0.9, 0.8), 0.2, 0, 1, 0, 0, {'emit': (1, 0.95, 0.8), 'emit_s': 3.0}))
M.SPECS.setdefault('rust', ((0.3, 0.12, 0.05), 0.85, 0.3, 4.0, 0.7, 0.2, {}))
M.SPECS.setdefault('bag_fabric', ((0.1, 0.1, 0.13), 0.85, 0, 8.0, 0.3, 0.1, {}))


def _flat_mesh(key, quads):
    """quads: list of 4 (x,y,z) tuples. One mesh, cached via boxes_mesh dict."""
    if key in common._meshes:
        return common._meshes[key]
    verts, faces = [], []
    for q in quads:
        n = len(verts)
        verts += q
        faces.append((n, n + 1, n + 2, n + 3))
    me = bpy.data.meshes.new(key)
    me.from_pydata(verts, [], faces)
    me.update()
    common._meshes[key] = me
    return me


def dashes(coll, name, pts, offset, mat, dash=3.0, gap=6.0, w=0.15, lift=0.04):
    """Dashed line along 3D polyline as ONE mesh of flat quads."""
    samples = common.resample(pts, dash + gap)
    quads = []
    for p, hd in samples:
        tx, ty = math.cos(hd), math.sin(hd)
        nx, ny = -ty, tx
        for a, b in ((0, dash),):
            q = []
            for s, l in ((a, offset - w / 2), (b, offset - w / 2), (b, offset + w / 2), (a, offset + w / 2)):
                q.append((p.x + tx * s + nx * l, p.y + ty * s + ny * l, p.z + lift))
            quads.append(q)
    me = _flat_mesh(name + '_mesh', quads)
    return common.add_obj(coll, name, me, (0, 0, 0), 0, mat)


def decal(coll, name, center, size, mat, yaw=0.0, z=0.05):
    """Thin flat patch (size = (sx, sy)); z is height above `center` z."""
    return common.box(coll, name, (center[0], center[1], center[2] + z), (size[0], size[1], 0.02), mat, yaw)


def skid(coll, name, start, yaw, length, curve=0.0, gap=1.5, z=0.05):
    """Pair of curved skid ribbons from start (x,y,z) along yaw."""
    for k, off in enumerate((-gap / 2, gap / 2)):
        pts = []
        for i in range(9):
            s = length * i / 8
            a = yaw + curve * (i / 8) ** 2
            pts.append((start[0] + math.cos(a) * s - math.sin(yaw) * off,
                        start[1] + math.sin(a) * s + math.cos(yaw) * off, start[2]))
        common.ribbon(coll, '%s_%d' % (name, k), pts, 0.28, 0.01, M.get('skid'), lift=z)


def dirt_patches(coll, name, region, n, seed, zbase, mat='dirt', smin=0.8, smax=3.5):
    """Scatter n dirt/oil quads in region (x0,y0,x1,y1)."""
    r = random.Random(seed)
    for i in range(n):
        x, y = r.uniform(region[0], region[2]), r.uniform(region[1], region[3])
        common.box(coll, '%s_%d' % (name, i), (x, y, zbase + 0.045 + (i % 3) * 0.004),
                   (r.uniform(smin, smax), r.uniform(smin, smax) * 0.7, 0.02), M.get(mat), r.uniform(0, 3.14))


def text_obj(coll, name, body, loc, rot, size, mat, extrude=0.02, align='CENTER'):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.align_x = align
    cu.align_y = 'CENTER'
    o = bpy.data.objects.new(name, cu)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(mat)
    coll.objects.link(o)
    return o


def car2(coll, name, loc, yaw, hexcol, scale=1.0, lights=False, rusty=False, lean=0.0):
    """Instanced boxy car: body, cabin, hood step, 4 wheels, light bars. Forward = local +Y."""
    s = scale
    body = common.boxes_mesh('c2_body', [(0, 0, 0.62, 1.8, 4.4, 0.6), (0, 1.5, 0.98, 1.7, 1.3, 0.12), (0, -1.9, 0.98, 1.7, 0.7, 0.12)])
    cab = common.boxes_mesh('c2_cab', [(0, -0.2, 1.3, 1.55, 2.2, 0.55), (0, -0.2, 1.62, 1.4, 1.6, 0.1)])
    wheels = common.boxes_mesh('c2_wheels', [(sx * 0.86, sy, 0.33, 0.24, 0.66, 0.66) for sx in (-1, 1) for sy in (-1.4, 1.4)])
    tail = common.boxes_mesh('c2_tail', [(sx * 0.65, -2.21, 0.8, 0.4, 0.04, 0.14) for sx in (-1, 1)])
    head = common.boxes_mesh('c2_head', [(sx * 0.65, 2.21, 0.75, 0.4, 0.04, 0.14) for sx in (-1, 1)])
    mat = M.get('rust') if rusty else M.paint(hexcol)
    out = []
    for suffix, me, m in (('', body, mat), ('_cab', cab, M.get('glass_dark')), ('_whl', wheels, M.get('rubber')),
                          ('_tl', tail, M.get('taillight')), ('_hl', head, M.get('headlight'))):
        o = common.add_obj(coll, name + suffix, me, loc, yaw, m)
        o.scale = (s, s, s)
        if lean:
            o.rotation_euler = (0, lean, yaw)
        out.append(o)
    return out


def cone(coll, name, loc, tipped=False, yaw=0.0):
    me = common.boxes_mesh('cone_k', [(0, 0, 0.35, 0.3, 0.3, 0.7), (0, 0, 0.02, 0.45, 0.45, 0.04)])
    o = common.add_obj(coll, name, me, loc, yaw, M.get('hazard'))
    if tipped:
        o.rotation_euler = (math.pi / 2 * 0.9, 0, yaw)
    return o


def suitcase(coll, name, loc, yaw, hexcol, fallen=False, size=1.0):
    me = common.boxes_mesh('suit_k', [(0, 0, 0.3, 0.45, 0.28, 0.6), (0, 0, 0.62, 0.15, 0.1, 0.05), (0.18, 0, 0.02, 0.05, 0.3, 0.04)])
    o = common.add_obj(coll, name, me, loc, yaw, M.paint(hexcol, 0.6))
    o.scale = (size, size, size)
    if fallen:
        o.rotation_euler = (0, math.pi / 2 * 0.95, yaw)
        o.location.z += 0.14 * size
    return o


def litter(coll, prefix, region, n, seed, zbase):
    r = random.Random(seed)
    me = common.boxes_mesh('litter_k', [(0, 0, 0.01, 0.3, 0.2, 0.02)])
    cols = ['#c8a030', '#b83228', '#2a6fb0', '#d8d4c4', '#3a8a4a', '#1a1a20', '#e0e0e0']
    for i in range(n):
        o = common.add_obj(coll, '%s_%d' % (prefix, i), me, (r.uniform(region[0], region[2]), r.uniform(region[1], region[3]), zbase + 0.02),
                           r.uniform(0, 6.28), M.paint(cols[i % len(cols)], 0.7))
        o.scale = (r.uniform(0.5, 1.0), r.uniform(0.5, 1.0), 1)
