"""Helpers + procedural materials for the river / hospital / backdrop detail pass (no images)."""
import math
import random
import bpy
import bmesh
import common
import materials as M

_mesh_cache = {}
_mat_cache = {}


# ---------------- geometry ----------------

def _finish(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    return me


def omesh(key, parts):
    """Oriented boxes. part = (cx,cy,cz, sx,sy,sz[, yaw, pitch, anchor]); pitch tilts about X (raises +y);
    anchor 'c' centred (default) or 'y0' = box extends from the pivot along +y."""
    if key in _mesh_cache:
        return _mesh_cache[key]
    verts, faces = [], []
    for p in parts:
        cx, cy, cz, sx, sy, sz = p[:6]
        yaw = p[6] if len(p) > 6 else 0.0
        pitch = p[7] if len(p) > 7 else 0.0
        anc = p[8] if len(p) > 8 else 'c'
        oy = sy / 2 if anc == 'y0' else 0.0
        cp, sp, cy_, sy_ = math.cos(pitch), math.sin(pitch), math.cos(yaw), math.sin(yaw)
        n = len(verts)
        for dx in (-1, 1):
            for dy in (-1, 1):
                for dz in (-1, 1):
                    x, y, z = dx * sx / 2, dy * sy / 2 + oy, dz * sz / 2
                    y, z = y * cp - z * sp, y * sp + z * cp
                    x, y = x * cy_ - y * sy_, x * sy_ + y * cy_
                    verts.append((x + cx, y + cy, z + cz))
        # corner index = (dx>0)*4 + (dy>0)*2 + (dz>0)
        faces += [tuple(n + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    me = bpy.data.meshes.new(key)
    me.from_pydata(verts, [], faces)
    _mesh_cache[key] = _finish(me)
    return me


def hull(key, L, W, H, bow=0.28, keel=0.55):
    """Tapered boat hull, origin at deck-centre waterline: bottom z=-H, deck z=0, bow toward +y."""
    if key in _mesh_cache:
        return _mesh_cache[key]
    n = 10
    verts, faces = [], []
    for i in range(n + 1):
        t = i / n
        y = -L / 2 + L * t
        f = 1.0 if t < 1 - bow else max(0.04, 1 - ((t - (1 - bow)) / bow) ** 1.6)
        hw = W / 2 * f
        top = 0.0 + 0.35 * max(0, t - 0.7) / 0.3  # bow sheer
        bot = -H * (0.55 + 0.45 * f)
        verts += [(hw, y, top), (-hw, y, top), (-hw * keel, y, bot), (hw * keel, y, bot)]
    faces += [(0, 3, 2, 1), (4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3)]
    for i in range(n):
        a, b = 4 * i, 4 * (i + 1)
        for k in range(4):
            k2 = (k + 1) % 4
            faces.append((a + k, b + k, b + k2, a + k2))
    me = bpy.data.meshes.new(key)
    me.from_pydata(verts, [], faces)
    _mesh_cache[key] = _finish(me)
    return me


def blob(key, seed, subdiv=1):
    """Lumpy icosphere (foliage / bushes)."""
    if key in _mesh_cache:
        return _mesh_cache[key]
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        s = 1 + rnd.uniform(-0.22, 0.22)
        v.co *= s
        v.co.z *= 0.8
    me = bpy.data.meshes.new(key)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    _mesh_cache[key] = me
    return me


def cyl_x(key, r, length, seg=10):
    """Cylinder along the X axis (wheels, pipes)."""
    if key in _mesh_cache:
        return _mesh_cache[key]
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(-length / 2, r * math.cos(a), r * math.sin(a)), (length / 2, r * math.cos(a), r * math.sin(a))]
    for i in range(seg):
        j = (i + 1) % seg
        f.append((2 * i, 2 * i + 1, 2 * j + 1, 2 * j))
    f.append(tuple(2 * i for i in reversed(range(seg))))
    f.append(tuple(2 * i + 1 for i in range(seg)))
    me = bpy.data.meshes.new(key)
    me.from_pydata(v, [], f)
    _mesh_cache[key] = _finish(me)
    return me


def put(coll, name, mesh, loc, yaw, mat, scale=1.0):
    o = common.add_obj(coll, name, mesh, loc, yaw, mat)
    if scale != 1.0:
        o.scale = (scale,) * 3 if not isinstance(scale, tuple) else scale
    return o


def bx(coll, name, key, c, d, mat, yaw=0.0, pitch=0.0, loc_only=False):
    """Oriented single box at world centre c, dims d (sx,sy,sz) with yaw/pitch. Meshes shared per (dims,pitch)."""
    me = omesh('bx_%s_%.3f_%.3f_%.3f_%.3f' % (key, d[0], d[1], d[2], pitch), [(0, 0, 0, d[0], d[1], d[2], 0.0, pitch)])
    return common.add_obj(coll, name, me, c, yaw, mat)


# ---------------- materials ----------------

def flat(name, rgb, rough=0.6, metal=0.0, emit=None, emit_s=0.0, noise=0.0):
    key = 'rh_' + name
    if key in _mat_cache:
        return _mat_cache[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_s
    if noise:
        nt = m.node_tree
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 3.0
        n.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.inputs[6].default_value = (*rgb, 1)
        mx.inputs[7].default_value = (*(c * (1 - noise) for c in rgb), 1)
        nt.links.new(n.outputs['Fac'], mx.inputs[0])
        nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    _mat_cache[key] = m
    return m


def _n(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def _math(nt, op, a=None, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def water():
    if 'water' in _mat_cache:
        return _mat_cache['water']
    m = bpy.data.materials.new('rh_water')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = _n(nt, 'ShaderNodeTexCoord')
    sep = _n(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    # large soft colour variation + stretched current streaks
    n1 = _n(nt, 'ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 0.05
    n1.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    mp = _n(nt, 'ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.9, 0.12, 0.9)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n2 = _n(nt, 'ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 1.0
    n2.inputs['Detail'].default_value = 8
    n2.inputs['Roughness'].default_value = 0.65
    nt.links.new(mp.outputs[0], n2.inputs['Vector'])
    n3 = _n(nt, 'ShaderNodeTexNoise')
    n3.inputs['Scale'].default_value = 3.5
    n3.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], n3.inputs['Vector'])
    col = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs[6].default_value = (0.03, 0.04, 0.022, 1)   # murky brown-green
    col.inputs[7].default_value = (0.075, 0.06, 0.03, 1)
    nt.links.new(n1.outputs['Fac'], col.inputs[0])
    # foam band hugging both banks (box local x = +-75) broken up by noise
    ax = _math(nt, 'ABSOLUTE', sep.outputs[0])
    edge = _n(nt, 'ShaderNodeMapRange')
    edge.inputs['From Min'].default_value = 66.0
    edge.inputs['From Max'].default_value = 75.0
    nt.links.new(ax, edge.inputs['Value'])
    fm = _math(nt, 'MULTIPLY', edge.outputs[0], n3.outputs['Fac'])
    fm = _math(nt, 'MULTIPLY', fm, 2.4)
    foam = _n(nt, 'ShaderNodeMapRange')
    foam.inputs['From Min'].default_value = 0.55
    foam.inputs['From Max'].default_value = 0.8
    nt.links.new(fm, foam.inputs['Value'])
    fmix = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    fmix.inputs[7].default_value = (0.72, 0.76, 0.74, 1)
    nt.links.new(foam.outputs[0], fmix.inputs[0])
    nt.links.new(col.outputs[2], fmix.inputs[6])
    nt.links.new(fmix.outputs[2], b.inputs['Base Color'])
    rough = _n(nt, 'ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = 0.17
    rough.inputs['To Max'].default_value = 0.75
    nt.links.new(foam.outputs[0], rough.inputs['Value'])
    nt.links.new(rough.outputs[0], b.inputs['Roughness'])
    bumph = _math(nt, 'ADD', n2.outputs['Fac'], _math(nt, 'MULTIPLY', n3.outputs['Fac'], 0.5))
    bp = _n(nt, 'ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.6
    bp.inputs['Distance'].default_value = 0.25
    nt.links.new(bumph, bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value = 0.5
    b.inputs['IOR'].default_value = 1.33  # fresnel via Principled
    b.inputs['Metallic'].default_value = 0.0
    _mat_cache['water'] = m
    return m


def _mortar(nt, col1, col2, scale, bias_vec_yz=True):
    tc = _n(nt, 'ShaderNodeTexCoord')
    sep = _n(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    cmb = _n(nt, 'ShaderNodeCombineXYZ')
    # wall facing +-X -> (y,z); good enough on Y-facing too via x+y sum
    nt.links.new(_math(nt, 'ADD', sep.outputs[0], sep.outputs[1]), cmb.inputs[0])
    nt.links.new(sep.outputs[2], cmb.inputs[1])
    br = _n(nt, 'ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = (*col1, 1)
    br.inputs['Color2'].default_value = (*col2, 1)
    br.inputs['Mortar'].default_value = (0.04, 0.04, 0.04, 1)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.03
    br.inputs['Brick Width'].default_value = 0.5
    br.inputs['Row Height'].default_value = 0.25
    nt.links.new(cmb.outputs[0], br.inputs['Vector'])
    return br


def stone(name='stone', col1=(0.2, 0.19, 0.17), col2=(0.12, 0.12, 0.11), scale=1.2, rough=0.9):
    key = 'stone_' + name
    if key in _mat_cache:
        return _mat_cache[key]
    m = bpy.data.materials.new('rh_' + key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    br = _mortar(nt, col1, col2, scale)
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    bp = _n(nt, 'ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.6
    bp.inputs['Distance'].default_value = 0.03
    nt.links.new(br.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mat_cache[key] = m
    return m


def ground():
    if 'ground' in _mat_cache:
        return _mat_cache['ground']
    m = bpy.data.materials.new('rh_ground')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = _n(nt, 'ShaderNodeTexCoord')
    big = _n(nt, 'ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = 0.012
    big.inputs['Detail'].default_value = 5
    nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
    fine = _n(nt, 'ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 0.9
    fine.inputs['Detail'].default_value = 8
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    grit = _n(nt, 'ShaderNodeTexNoise')
    grit.inputs['Scale'].default_value = 25
    grit.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], grit.inputs['Vector'])
    patch = _n(nt, 'ShaderNodeMapRange')
    patch.inputs['From Min'].default_value = 0.42
    patch.inputs['From Max'].default_value = 0.6
    nt.links.new(big.outputs['Fac'], patch.inputs['Value'])
    c = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    c.inputs[6].default_value = (0.115, 0.12, 0.115, 1)   # urban grey (packed earth / asphalt dust)
    c.inputs[7].default_value = (0.095, 0.125, 0.085, 1)  # muted grey-green (scrub grass)
    nt.links.new(patch.outputs[0], c.inputs[0])
    c2 = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    c2.inputs[7].default_value = (0.07, 0.075, 0.072, 1)
    nt.links.new(_math(nt, 'MULTIPLY', fine.outputs['Fac'], 0.5), c2.inputs[0])
    nt.links.new(c.outputs[2], c2.inputs[6])
    nt.links.new(c2.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.93
    bp = _n(nt, 'ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.3
    bp.inputs['Distance'].default_value = 0.1
    nt.links.new(grit.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mat_cache['ground'] = m
    return m


def facade(name, wall, floor_h=3.5, spacing=3.0, win_w=0.7, lit=0.3, band=False, warm_only=True, emit=3.0, glass=(0.02, 0.03, 0.04)):
    """Windows by Object coords (mesh z must start at 0). Wall = rgb. Per-object random brightness.
    band=True gives continuous ribbon windows (clean at distance)."""
    key = 'fac_' + name
    if key in _mat_cache:
        return _mat_cache[key]
    m = bpy.data.materials.new('rh_' + key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = _n(nt, 'ShaderNodeTexCoord')
    sep = _n(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    oi = _n(nt, 'ShaderNodeObjectInfo')
    geo = _n(nt, 'ShaderNodeNewGeometry')
    gsep = _n(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Normal'], gsep.inputs[0])
    wallmask = _math(nt, 'LESS_THAN', _math(nt, 'ABSOLUTE', gsep.outputs[2]), 0.5)
    u = _math(nt, 'DIVIDE', _math(nt, 'ADD', sep.outputs[0], sep.outputs[1]), spacing)
    fu = _math(nt, 'FRACT', u)
    cz = _math(nt, 'DIVIDE', sep.outputs[2], floor_h)
    fz = _math(nt, 'FRACT', cz)
    wz = _math(nt, 'LESS_THAN', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', fz, 0.58)), 0.2)
    wz = _math(nt, 'MULTIPLY', wz, _math(nt, 'GREATER_THAN', sep.outputs[2], floor_h * 0.7))  # no windows on ground band? keep above 0.7 floor
    wu = _math(nt, 'LESS_THAN', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', fu, 0.5)), (0.485 if band else win_w / 2))
    mask = _math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', wz, wu), wallmask)
    # per-cell random lit
    cmb = _n(nt, 'ShaderNodeCombineXYZ')
    nt.links.new(_math(nt, 'FLOOR', _math(nt, 'DIVIDE', u, 4.0 if band else 1.0)), cmb.inputs[0])
    nt.links.new(_math(nt, 'FLOOR', cz), cmb.inputs[1])
    nt.links.new(_math(nt, 'MULTIPLY', oi.outputs['Random'], 97.0), cmb.inputs[2])
    wn = _n(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='3D')
    nt.links.new(cmb.outputs[0], wn.inputs['Vector'])
    litm = _math(nt, 'GREATER_THAN', wn.outputs['Value'], 1.0 - lit)
    # wall colour with per-object brightness + grime
    wc = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    wc.inputs[6].default_value = (*wall, 1)
    wc.inputs[7].default_value = (wall[0] * 0.55, wall[1] * 0.55, wall[2] * 0.55, 1)
    n = _n(nt, 'ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 0.5
    n.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    nt.links.new(_math(nt, 'ADD', _math(nt, 'MULTIPLY', oi.outputs['Random'], 0.6), _math(nt, 'MULTIPLY', n.outputs['Fac'], 0.5)), wc.inputs[0])
    gl = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    gl.inputs[7].default_value = (*glass, 1)
    nt.links.new(mask, gl.inputs[0])
    nt.links.new(wc.outputs[2], gl.inputs[6])
    nt.links.new(gl.outputs[2], b.inputs['Base Color'])
    rr = _n(nt, 'ShaderNodeMapRange')
    rr.inputs['To Min'].default_value = 0.85
    rr.inputs['To Max'].default_value = 0.12
    nt.links.new(mask, rr.inputs['Value'])
    nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    # emission: warm lit windows only
    em = _math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', mask, litm), emit)
    b.inputs['Emission Color'].default_value = (1.0, 0.72, 0.38, 1)
    nt.links.new(em, b.inputs['Emission Strength'])
    bp = _n(nt, 'ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.2
    bp.inputs['Distance'].default_value = 0.05
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mat_cache[key] = m
    return m


def chainlink():
    if 'chain' in _mat_cache:
        return _mat_cache['chain']
    m = bpy.data.materials.new('rh_chainlink')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = _n(nt, 'ShaderNodeTexCoord')
    sep = _n(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    x, z = sep.outputs[0], sep.outputs[2]
    d1 = _math(nt, 'LESS_THAN', _math(nt, 'FRACT', _math(nt, 'MULTIPLY', _math(nt, 'ADD', x, z), 2.2)), 0.14)
    d2 = _math(nt, 'LESS_THAN', _math(nt, 'FRACT', _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', x, z), 2.2)), 0.14)
    rail = _math(nt, 'GREATER_THAN', z, 2.08)
    bot = _math(nt, 'LESS_THAN', z, 0.06)
    a = _math(nt, 'MAXIMUM', _math(nt, 'MAXIMUM', d1, d2), _math(nt, 'MAXIMUM', rail, bot))
    b.inputs['Base Color'].default_value = (0.35, 0.36, 0.37, 1)
    b.inputs['Metallic'].default_value = 0.9
    b.inputs['Roughness'].default_value = 0.4
    nt.links.new(a, b.inputs['Alpha'])
    _mat_cache['chain'] = m
    return m


def scatter_ok(rnd, x, y, avoid):
    for (ax, ay, ar) in avoid:
        if (x - ax) ** 2 + (y - ay) ** 2 < ar * ar:
            return False
    return True
