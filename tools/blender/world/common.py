"""Shared geometry helpers: boxes, ribbons (road/deck strips), cars, zone + prop placement."""
import math
import bpy
from mathutils import Vector
import materials
import transforms as T

_meshes = {}


def ensure_coll(name, parent=None):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


def _box_verts(cx, cy, cz, sx, sy, sz, base):
    x, y, z = sx / 2, sy / 2, sz / 2
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    return [(a + cx, b + cy, c + cz) for a, b, c in v]


_BOX_F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def boxes_mesh(key, boxes):
    """boxes: [(cx,cy,cz,sx,sy,sz)] relative to the object origin. Cached by key."""
    if key in _meshes:
        return _meshes[key]
    verts, faces = [], []
    for b in boxes:
        n = len(verts)
        verts += _box_verts(*b, base=False)
        faces += [tuple(n + i for i in f) for f in _BOX_F]
    me = bpy.data.meshes.new(key)
    me.from_pydata(verts, [], faces)
    me.update()
    _meshes[key] = me
    return me


def add_obj(coll, name, mesh, loc=(0, 0, 0), yaw=0.0, mat=None, parent=None):
    o = bpy.data.objects.new(name, mesh)
    o.location = loc
    o.rotation_euler = (0, 0, yaw)
    coll.objects.link(o)
    if mat is not None:
        if not mesh.materials:
            mesh.materials.append(mat)
        elif mesh.materials[0] != mat:  # shared mesh, different material -> per-object slot
            o.material_slots[0].link = 'OBJECT'
            o.material_slots[0].material = mat
    if parent:
        o.parent = parent
    return o


def box(coll, name, center, dims, mat, yaw=0.0):
    """Box centred at `center` with dims (sx,sy,sz) in world axes before yaw."""
    key = 'box_%s_%.3f_%.3f_%.3f_%s' % (name.split('.')[0][:12], dims[0], dims[1], dims[2], mat.name)
    me = boxes_mesh(key, [(0, 0, 0, dims[0], dims[1], dims[2])])
    return add_obj(coll, name, me, center, yaw, mat)


def multi(coll, name, key, boxes, loc, yaw, mat):
    return add_obj(coll, name, boxes_mesh(key, boxes), loc, yaw, mat)


def cylinder(coll, name, center, r, h, mat, seg=12):
    key = 'cyl_%.2f_%.2f_%d_%s' % (r, h, seg, mat.name)
    if key not in _meshes:
        v, f = [], []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            v += [(r * math.cos(a), r * math.sin(a), -h / 2), (r * math.cos(a), r * math.sin(a), h / 2)]
        for i in range(seg):
            j = (i + 1) % seg
            f.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
        f.append(tuple(2 * i + 1 for i in range(seg)))
        f.append(tuple(2 * i for i in reversed(range(seg))))
        me = bpy.data.meshes.new(key)
        me.from_pydata(v, [], f)
        me.update()
        _meshes[key] = me
    return add_obj(coll, name, _meshes[key], center, 0, mat)


def ribbon(coll, name, pts, width, thick, mat, offset=0.0, lift=0.0):
    """Extruded strip along polyline pts [(x,y,z)] (z = top surface). Lateral `offset`, thickness downward."""
    P = [Vector(p) for p in pts]
    n = len(P)
    verts = []
    for i in range(n):
        a, b = P[max(i - 1, 0)], P[min(i + 1, n - 1)]
        t = Vector((b.x - a.x, b.y - a.y, 0))
        t.normalize()
        nx, ny = -t.y, t.x
        zt = P[i].z + lift
        for lat, z in ((offset + width / 2, zt), (offset - width / 2, zt), (offset - width / 2, zt - thick), (offset + width / 2, zt - thick)):
            verts.append((P[i].x + nx * lat, P[i].y + ny * lat, z))
    faces = [(0, 3, 2, 1), (4 * (n - 1), 4 * (n - 1) + 1, 4 * (n - 1) + 2, 4 * (n - 1) + 3)]
    for i in range(n - 1):
        a, b = 4 * i, 4 * (i + 1)
        for k in range(4):
            k2 = (k + 1) % 4
            faces.append((a + k, b + k, b + k2, a + k2))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    me.validate()
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat)
    coll.objects.link(o)
    return o


def arc(cx, cy, r, a0, a1, n=16):
    """XY points on an arc; angles in degrees."""
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def path_z(xy, keys):
    """Assign Z along an XY polyline. keys: [(distance_fraction 0..1, z)]."""
    d = [0.0]
    for i in range(1, len(xy)):
        d.append(d[-1] + math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]))
    tot = d[-1] or 1.0
    out = []
    for p, di in zip(xy, d):
        f = di / tot
        z = keys[-1][1]
        for (f0, z0), (f1, z1) in zip(keys, keys[1:]):
            if f0 <= f <= f1:
                z = z0 + (z1 - z0) * (f - f0) / ((f1 - f0) or 1)
                break
        out.append((p[0], p[1], z))
    return out


def resample(pts, step):
    """Points every `step` m along a 3D polyline, with local heading (radians)."""
    out, acc, nxt = [], 0.0, 0.0
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b)
        L = (b - a).length
        while nxt <= acc + L:
            f = (nxt - acc) / (L or 1)
            p = a.lerp(b, f)
            out.append((p, math.atan2(b.y - a.y, b.x - a.x)))
            nxt += step
        acc += L
    return out


# ---------- cars / props ----------

def car(coll, name, loc, yaw, hexcol, length=4.4, width=1.8, tall=False):
    me = boxes_mesh('car_body_%.1f_%.1f' % (length, width), [(0, 0, 0.55, width, length, 0.7)])
    cab = boxes_mesh('car_cab_%.1f_%.1f' % (length, width), [(0, -length * 0.05, 1.2, width * 0.9, length * 0.5, 0.6)])
    b = add_obj(coll, name, me, loc, yaw, materials.paint(hexcol))
    add_obj(coll, name + '_cab', cab, loc, yaw, materials.get('glass_dark'))
    return b


def _prop_parts(p):
    """-> list of (key, [(cx,cy,cz,sx,sy,sz)], material_name_or_obj) relative to base-centre of prop."""
    t, pr = p['type'], p.get('params', {})
    if t == 'yw_house':
        w, fl = pr.get('width', 4.5), pr.get('floors', 3)
        h = fl * 3.5
        return [('house_%.2f_%d' % (w, fl), [(0, 0, h / 2, w, 8, h), (0, 4.4, 3.2, w * 0.9, 1.6, 0.15)], 'plaster')]
    if t == 'yw_gold':
        return [('ywgold', [(0, 0, 2, 6, 6, 4)], 'paint_yellow')]
    if t == 'truck':
        return [('truck_cab', [(0, -3.2, 1.6, 2.5, 2.0, 3.2)], 'paint_white'), ('truck_box', [(0, 0.8, 1.9, 2.6, 6, 3.4)], pr.get('color', '#2d4f86'))]
    if t in ('taxi', 'car'):
        return [('__car', pr.get('color', '#e0508a' if t == 'taxi' else '#6d7580'))]
    if t == 'lamppost':
        return [('lamppost', [(0, 0, 3, 0.15, 0.15, 6), (0.7, 0, 6.05, 1.4, 0.3, 0.12)], 'dark_steel'), ('lamphead', [(1.3, 0, 5.95, 0.5, 0.25, 0.1)], 'sodium')]
    if t == 'bollard':
        return [('bollard', [(0, 0, 0.45, 0.25, 0.25, 0.9)], 'hazard')]
    if t == 'box':
        s = pr.get('size', [0.3, 0.3, 0.3])
        return [('box_%s' % s, [(0, 0, 0, s[0], s[2], s[1])], pr.get('mat', 'dark_steel'))]
    if t == 'desk':
        return [('desk', [(0, 0, 0, 2, 0.9, 1.2)], 'wood')]
    if t == 'suitcase':
        return [('suitcase', [(0, 0, 0.3, 0.5, 0.3, 0.6)], 'steel')]
    if t == 'cctv':
        return [('cctv', [(0, 0, 0, 0.3, 0.5, 0.3)], 'dark_steel')]
    if t == 'crate':
        s = pr.get('size', 0.8)
        return [('crate_%.2f' % s, [(0, 0, s / 2, s, s, s)], 'wood')]
    if t == 'yw_radio':
        return [('radio', [(0, 0, 0, 0.5, 0.2, 0.3)], 'dark_steel')]
    if t == 'bench':
        L = pr.get('len', 2)
        return [('bench_%.1f' % L, [(0, 0, 0.45, L, 0.5, 0.1), (0, -0.2, 0.9, L, 0.1, 0.5)], 'wood')]
    if t == 'fence':
        L, h = pr.get('len', 10), pr.get('h', 1.8)
        return [('fence_%.1f_%.1f' % (L, h), [(0, 0, h / 2, L, 0.06, h)], 'dark_steel')]
    if t == 'yw_lowsign':
        L = pr.get('len', 4)
        return [('lowsign_%.1f_%.1f' % (L, pr.get('y', 1.3)), [(0, 0, pr.get('y', 1.3), L, 0.1, 0.6)], 'neon_red')]
    if t in ('yw_cart', 'cart'):
        return [('cart', [(0, 0, 0.5, 2, 1, 1.0), (0, 0, 2.1, 2.4, 1.4, 0.08)], 'steel'), ('cartcan', [(0, 0, 2.0, 2.4, 1.4, 0.1)], pr.get('canopy', 'fabric_red'))]
    if t == 'motorbike':
        return [('moto', [(0, 0, 0.5, 0.5, 1.9, 0.6)], pr.get('color', '#c0392b'))]
    if t == 'cylinder':
        r, h = pr.get('r', 0.25), pr.get('h', 0.9)
        return [('cylbox_%.2f_%.2f' % (r, h), [(0, 0, h / 2, r * 2, r * 2, h)], pr.get('mat', 'tarp'))]
    if t == 'river_roof':
        w, d = pr.get('w', 20), pr.get('d', 14)
        return [('rroof_%d_%d' % (w, d), [(0, 0, 0, w, d, 0.3)], 'steel')]
    if t == 'river_boat':
        return [('ferry', [(0, 0, 1.0, 6, 26, 2.0), (0, -2, 3.2, 4.8, 15, 2.6), (0, -2, 5.0, 5.2, 16, 0.2)], 'paint_white')]
    if t == 'river_gangway':
        L, w = pr.get('len', 8), pr.get('width', 3)
        return [('gang_%d_%d' % (L, w), [(0, 0, 0, w, L, 0.2)], 'steel')]
    if t == 'river_rail':
        L = pr.get('len', 10)
        return [('rrail_%d' % L, [(0, 0, 0, L, 0.08, 1.0)], 'steel')]
    if t == 'river_booth':
        return [('rbooth', [(0, 0, 1.5, 3, 3, 3)], 'plaster')]
    if t == 'tree':
        return [('trunk', [(0, 0, 1.2, 0.35, 0.35, 2.4)], 'wood'), ('crown', [(0, 0, 4, 3.5, 3.5, 3.2)], 'foliage')]
    if t == 'river_ladder':
        return [('ladder', [(0, 0, 0, 0.5, 0.1, 1.5)], 'steel')]
    if t == 'stall':
        w = pr.get('width', 3)
        return [('stall_%d' % w, [(0, 0, 0.5, w, 1.5, 1.0)], 'wood'), ('stallcan', [(0, 0, 2.3, w + 0.4, 2.0, 0.1)], 'fabric_stripe')]
    if t == 'sandbags':
        L = pr.get('len', 4)
        return [('sandbags_%d' % L, [(0, 0, 0.35, L, 0.8, 0.7)], 'limestone')]
    if t == 'barrier':
        L = pr.get('len', 4)
        return [('barrier_%.1f' % L, [(0, 0, 0.5, L, 0.5, 1.0)], 'hazard')]
    if t == 'door':
        return [('door', [(0, 0, 0, pr.get('w', 2), 0.2, pr.get('h', 2.1))], 'dark_steel')]
    return []  # river_skyline etc: handled by backdrop


_CENTERED = {'box', 'desk', 'cctv', 'yw_radio', 'door', 'river_roof'}


def place_props(area, props, coll):
    n = 0
    for i, p in enumerate(props):
        parts = _prop_parts(p)
        if not parts:
            continue
        loc = T.to_world(area, p['pos'])
        yaw = T.world_yaw(area, p.get('rot', 0.0))
        if p['type'] in ('desk',):
            loc.z -= 0.6
        for pi, part in enumerate(parts):
            nm = '%s_%s_%d_%d' % (area[:3], p['type'], i, pi)
            if part[0] == '__car':
                car(coll, nm, loc, yaw, part[1])
            else:
                key, boxes, mat = part
                m = materials.paint(mat) if mat.startswith('#') else materials.get(mat)
                multi(coll, nm, key, boxes, loc, yaw, m)
            n += 1
    return n


def place_zones(area, zones, coll, skip=None, clip=None):
    """Zones are boxes: pos = centre, size = (sx,sy,sz) in three axes. clip(z)->z' can modify a zone."""
    n = 0
    for i, z in enumerate(zones):
        if clip:
            z = clip(z)
            if z is None:
                continue
        c = T.to_world(area, z['pos'])
        s = z['size']
        dims = (s[0], s[2], s[1])
        mat = materials.get(z['mat'])
        yaw = T.world_yaw(area, z.get('rot', 0.0))
        box(coll, '%s_zone_%d_%s' % (area[:3], i, z['mat']), c, dims, mat, yaw)
        n += 1
    return n
