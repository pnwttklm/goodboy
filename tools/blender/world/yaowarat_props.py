"""Yaowarat detail builders: mesh builder (MB), shophouse, neon signs, carts, motorbikes, litter. Meshes are cached
by key so repeats are linked duplicates (shared mesh data)."""
import math
import random
import bpy
import bmesh
import common
import materials as M

_MEX = {
    'rust':        ((0.32, 0.13, 0.05), 0.75, 0.25, 4.0, 0.6, 0.3, {}),
    'grime':       ((0.04, 0.035, 0.03), 0.95, 0, 3.0, 0.5, 0.1, {}),
    'puddle':      ((0.006, 0.008, 0.012), 0.02, 0, 0.5, 0, 0, {}),
    'dark':        ((0.015, 0.015, 0.017), 0.6, 0, 1.0, 0.1, 0, {}),
    'ac':          ((0.75, 0.76, 0.74), 0.5, 0, 2.0, 0.3, 0.02, {}),
    'roller':      ((0.45, 0.47, 0.48), 0.4, 0.8, 6.0, 0.3, 0.15, {}),
    'neon_yellow': ((1, 0.8, 0.1), 0.5, 0, 1, 0, 0, {'emit': (1, 0.75, 0.1), 'emit_s': 10.0}),
    'neon_pink':   ((1, 0.1, 0.5), 0.5, 0, 1, 0, 0, {'emit': (1, 0.1, 0.45), 'emit_s': 11.0}),
    'neon_green':  ((0.2, 1, 0.3), 0.5, 0, 1, 0, 0, {'emit': (0.2, 1, 0.3), 'emit_s': 9.0}),
    'neon_orange': ((1, 0.4, 0.05), 0.5, 0, 1, 0, 0, {'emit': (1, 0.35, 0.05), 'emit_s': 10.0}),
    'frame':       ((0.05, 0.055, 0.06), 0.5, 0.6, 3.0, 0.3, 0.02, {}),
    'trim':        ((0.5, 0.48, 0.42), 0.9, 0, 1.0, 0.35, 0.1, {}),
    'dark_wood':   ((0.12, 0.07, 0.04), 0.75, 0, 6.0, 0.5, 0.1, {}),
}
NEONS = ['neon_red', 'neon_cyan', 'neon_yellow', 'neon_pink', 'neon_green', 'neon_orange']
_cache = {}


def mat(n):
    if n.startswith('#'):
        return M.paint(n)
    if n in _MEX:
        if n not in M._cache:
            M._cache[n] = M._build(n, _MEX[n])
        return M._cache[n]
    return M.get(n)


class MB:
    """Multi-material mesh builder. slots maps symbolic names to material names (variants)."""

    def __init__(s, slots=None):
        s.slots, s.order, s.v, s.f, s.fm = dict(slots or {}), [], [], [], []

    def _mi(s, name):
        name = s.slots.get(name, name)
        if name not in s.order:
            s.order.append(name)
        return s.order.index(name)

    def box(s, cx, cy, cz, sx, sy, sz, m):
        mi, n = s._mi(m), len(s.v)
        s.v += common._box_verts(cx, cy, cz, sx, sy, sz, False)
        s.f += [tuple(n + i for i in f) for f in common._BOX_F]
        s.fm += [mi] * 6

    def bbox(s, cx, cy, cz, sx, sy, sz, b, m):
        """Bevelled box (hero parts)."""
        mi = s._mi(m)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z *= sz
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, profile=0.5, affect='EDGES')
        bm.verts.index_update()
        n = len(s.v)
        s.v += [(v.co.x + cx, v.co.y + cy, v.co.z + cz) for v in bm.verts]
        for f in bm.faces:
            s.f.append(tuple(n + v.index for v in f.verts))
            s.fm.append(mi)
        bm.free()

    def prism(s, cx, cy, cz, r, L, seg, axis, m):
        mi, n = s._mi(m), len(s.v)
        for i in range(seg):
            a = 2 * math.pi * i / seg
            u, v = r * math.cos(a), r * math.sin(a)
            for w in (-L / 2, L / 2):
                p = {'z': (u, v, w), 'x': (w, u, v), 'y': (u, w, v)}[axis]
                s.v.append((p[0] + cx, p[1] + cy, p[2] + cz))
        for i in range(seg):
            j = (i + 1) % seg
            s.f.append((n + 2 * i, n + 2 * j, n + 2 * j + 1, n + 2 * i + 1))
            s.fm.append(mi)
        s.f.append(tuple(n + 2 * i + 1 for i in range(seg)))
        s.f.append(tuple(n + 2 * i for i in reversed(range(seg))))
        s.fm += [mi, mi]

    def slab(s, x0, x1, ya, za, yb, zb, th, m):
        """Slanted plate from edge (ya,za) to edge (yb,zb), thickness th upward."""
        mi, n = s._mi(m), len(s.v)
        s.v += [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb),
                (x0, ya, za + th), (x1, ya, za + th), (x1, yb, zb + th), (x0, yb, zb + th)]
        s.f += [tuple(n + i for i in f) for f in common._BOX_F]
        s.fm += [mi] * 6

    def build(s, key):
        me = bpy.data.meshes.new(key)
        me.from_pydata(s.v, [], s.f)
        me.update()
        for n in s.order:
            me.materials.append(mat(n))
        for p, mi in zip(me.polygons, s.fm):
            p.material_index = mi
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(me)
        bm.free()
        return me


def cached(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]


# ---------- neon glyphs ----------

def _tpl(rng):
    t = 0.15
    H = lambda v, a=0.05, b=0.95: (a, v - t / 2, b, v + t / 2)
    V = lambda u, a=0.05, b=0.95: (u - t / 2, a, u + t / 2, b)
    k = rng.randrange(9)
    if k == 0:
        return [H(0.1), H(0.9), V(0.1), V(0.9)]
    if k == 1:
        return [H(0.5), V(0.5)]
    if k == 2:
        return [H(0.1), H(0.5), H(0.9), V(0.1), V(0.9)]
    if k == 3:
        return [H(0.1), H(0.5, 0.2, 0.8), H(0.9), V(0.5)]
    if k == 4:
        return [H(0.9), V(0.2, 0.1, 0.8), V(0.8, 0.1, 0.8), H(0.5)]
    if k == 5:
        return [H(0.1, 0.1, 0.9), H(0.5, 0.1, 0.9), H(0.9, 0.1, 0.9)]
    if k == 6:
        return [V(0.15), H(0.85, 0.15, 0.9), V(0.85, 0.3, 0.85), (0.35, 0.3, 0.65, 0.55)]
    if k == 7:
        return [H(0.75), V(0.35, 0.1, 0.75), V(0.65, 0.1, 0.75), (0.4, 0.0, 0.6, 0.14)]
    return [H(0.9), V(0.5, 0.1, 0.9), (0.1, 0.35, 0.35, 0.5), (0.65, 0.35, 0.9, 0.5)]


def glyph(mb, axis, face, uc, zc, cu, cv, tpl, depth, m):
    """Stroke glyph on a plane. axis 'x': face is x coord, u->y. axis 'y': face is y coord, u->x."""
    for u0, v0, u1, v1 in tpl:
        u = uc + ((u0 + u1) / 2 - 0.5) * cu
        z = zc + ((v0 + v1) / 2 - 0.5) * cv
        w, dz = (u1 - u0) * cu, (v1 - v0) * cv
        if axis == 'x':
            mb.box(face, u, z, depth, w, dz, m)
        else:
            mb.box(u, face, z, w, depth, dz, m)


def sign_mesh(H, neon, gseed):
    """Vertical blade sign, projects toward -Y from origin; board in the YZ plane, glyph column on both faces."""
    def mk():
        rng = random.Random('sign%s%s%s' % (H, neon, gseed))
        mb = MB({'neon': neon})
        mb.bbox(0, -0.5, H / 2, 0.14, 0.9, H, 0.015, 'dark')
        for z in (0.12, H - 0.12):
            mb.box(0, -0.12, z, 0.06, 0.24, 0.06, 'rust')
        rows = max(1, int((H - 0.25) / 0.72))
        z0 = H / 2 - (rows - 1) * 0.36
        for sgn in (-1, 1):
            fx = sgn * 0.085
            for (y, z, dy, dz) in ((-0.5, 0.08, 0.8, 0.03), (-0.5, H - 0.08, 0.8, 0.03)):
                mb.box(fx, y, z, 0.03, dy, dz, 'neon')
            for (y, dy) in ((-0.1, 0.03), (-0.9, 0.03)):
                mb.box(fx, y, H / 2, 0.03, dy, H - 0.12, 'neon')
        for r in range(rows):
            tpl = _tpl(rng)
            for sgn in (-1, 1):
                glyph(mb, 'x', sgn * 0.085, -0.5, z0 + r * 0.72, 0.5, 0.52, tpl, 0.03, 'neon')
        return mb.build('sign_%s_%s_%s' % (H, neon, gseed))
    return cached(('sign', H, neon, gseed), mk)


def lowsign_mesh(L, seed):
    def mk():
        rng = random.Random('low%s%s' % (L, seed))
        neon = NEONS[seed % len(NEONS)]
        mb = MB({'neon': neon})
        mb.bbox(0, 0, 0, L, 0.1, 0.6, 0.012, 'dark')
        n = max(1, int((L - 0.2) / 0.55))
        for i in range(n):
            tpl = _tpl(rng)
            for sgn in (-1, 1):
                glyph(mb, 'y', sgn * 0.065, -L / 2 + L / n * (i + 0.5), 0, 0.42, 0.42, tpl, 0.03, 'neon')
        for sgn in (-1, 1):
            mb.box(0, sgn * 0.065, 0.27, L - 0.1, 0.03, 0.02, 'neon')
            mb.box(0, sgn * 0.065, -0.27, L - 0.1, 0.03, 0.02, 'neon')
        for x in (-L / 2 + 0.2, L / 2 - 0.2):  # hanging chains up
            mb.box(x, 0, 0.55, 0.02, 0.02, 0.5, 'dark')
        return mb.build('lowsign_%s_%s' % (L, seed))
    return cached(('low', L, seed), mk)


# ---------- shophouse ----------
WALLS = ['plaster', 'plaster_pink', 'brick', '#4f7d78', '#b9963c', '#5b7b98', '#8a8f72', '#c9b99a']
AWNS = ['fabric_red', 'fabric_stripe', 'tarp', '#2f6b45', '#d9a21b']
CLOTHS = ['#d9d9d0', '#c0392b', '#2d4f86', '#e0b52a', '#d9578f']


def house_mesh(w, floors, var):
    def mk():
        rng = random.Random('house%s%s%s' % (w, floors, var))
        wall = rng.choice(WALLS)
        mb = MB({'wall': wall, 'awn': rng.choice(AWNS), 'neon': rng.choice(NEONS),
                 'patch': 'plaster' if wall == 'brick' else 'brick'})
        h, yf = floors * 3.5, -7.0
        mb.bbox(0, 0, h / 2, w, 14, h, 0.03, 'wall')
        for f in range(1, floors):
            mb.bbox(0, yf - 0.06, 3.5 * f, w + 0.1, 0.16, 0.2, 0.02, 'trim')
        # parapet + cap
        mb.box(0, yf - 0.05, h + 0.35, w + 0.1, 0.2, 0.7, 'wall')
        mb.box(0, 7 - 0.1, h + 0.35, w, 0.2, 0.7, 'wall')
        for sx in (-1, 1):
            mb.box(sx * (w / 2 - 0.07), 0, h + 0.35, 0.14, 14, 0.7, 'wall')
        mb.bbox(0, yf - 0.08, h + 0.72, w + 0.2, 0.3, 0.1, 0.02, 'trim')
        # ground-floor shop
        sw = w * 0.8
        for sx in (-1, 1):
            mb.box(sx * (w / 2 - 0.1), yf - 0.05, 1.5, 0.2, 0.1, 3.0, 'trim')
        mb.box(0, yf, 1.2, sw, 0.06, 2.4, 'dark')
        zb = rng.choice([0.1, 1.2, 1.5, 1.9, 2.25])
        mb.box(0, yf - 0.05, (2.45 + zb) / 2, sw, 0.08, 2.45 - zb, 'roller')
        for k in range(int((2.45 - zb) / 0.25)):
            mb.box(0, yf - 0.1, zb + 0.12 + k * 0.25, sw, 0.02, 0.03, 'rust')
        mb.box(0, yf - 0.06, 3.15, w * 0.92, 0.12, 0.5, 'dark')
        n = max(2, int(w * 0.92 / 0.55))
        grng = random.Random('band%s' % var)
        for i in range(n):
            glyph(mb, 'y', yf - 0.12, -w * 0.46 + w * 0.92 / n * (i + 0.5), 3.15, 0.38, 0.38, _tpl(grng), 0.025, 'neon')
        mb.slab(-sw / 2 - 0.1, sw / 2 + 0.1, yf - 0.02, 2.85, yf - 1.25, 2.4, 0.05, 'awn')
        mb.box(0, yf - 1.25, 2.3, sw + 0.2, 0.03, 0.18, 'awn')
        for sx in (-1, 1):
            mb.box(sx * sw / 2, yf - 1.2, 2.2, 0.03, 0.03, 0.4, 'rust')
        # upper floors
        for f in range(1, floors):
            z0 = 3.5 * f
            wx = [-w * 0.22, w * 0.22]
            for x in wx:
                zc = z0 + 1.55
                mb.box(x, yf - 0.0, zc, 1.1, 0.1, 1.6, 'frame')
                mb.box(x, yf - 0.045, zc, 0.92, 0.04, 1.42, 'glass_dark')
                mb.box(x, yf - 0.07, zc, 0.04, 0.03, 1.42, 'frame')
                mb.box(x, yf - 0.1, zc - 0.82, 1.25, 0.26, 0.07, 'trim')
                if rng.random() < 0.45:
                    for sx in (-1, 1):
                        mb.box(x + sx * 0.78, yf - 0.06, zc, 0.5, 0.04, 1.5, 'dark_wood')
                if rng.random() < 0.5:
                    mb.box(x + rng.uniform(-0.3, 0.3), yf - 0.01, zc - 1.6, 0.14, 0.012, rng.uniform(0.9, 1.7), 'grime')
            if rng.random() < 0.75:  # balcony
                bw = w * 0.9
                mb.bbox(0, yf - 0.5, z0 + 0.07, bw, 1.0, 0.14, 0.02, 'trim')
                mb.box(0, yf - 0.97, z0 + 1.08, bw, 0.05, 0.06, 'dark')
                for i in range(int(bw / 0.22) + 1):
                    mb.box(-bw / 2 + i * 0.22 + 0.02, yf - 0.97, z0 + 0.6, 0.03, 0.03, 1.0, 'dark')
                for sx in (-1, 1):
                    mb.box(sx * (bw / 2 - 0.02), yf - 0.5, z0 + 1.08, 0.05, 0.95, 0.06, 'dark')
                if rng.random() < 0.5:  # laundry
                    mb.box(rng.uniform(-bw / 3, bw / 3), yf - 0.97, z0 + 0.7, 0.45, 0.015, 0.7, rng.choice(CLOTHS))
                if rng.random() < 0.35:  # potted plant
                    mb.prism(rng.uniform(-bw / 3, bw / 3), yf - 0.8, z0 + 0.3, 0.17, 0.3, 8, 'z', 'brick')
            for _ in range(rng.choice([0, 1, 1, 2])):  # AC units
                ax = rng.uniform(-w / 2 + 0.55, w / 2 - 0.55)
                az = z0 + rng.choice([2.75, 2.75, 0.55])
                mb.box(ax, yf - 0.17, az, 0.8, 0.32, 0.5, 'ac')
                mb.box(ax - 0.1, yf - 0.34, az, 0.4, 0.03, 0.4, 'dark')
                for sx in (-0.3, 0.3):
                    mb.box(ax + sx, yf - 0.1, az - 0.3, 0.05, 0.2, 0.08, 'rust')
                mb.box(ax + 0.45, yf - 0.03, az - 0.5, 0.04, 0.04, 1.0, 'ac')
                mb.box(ax, yf - 0.01, az - 0.9, 0.5, 0.012, 0.9, 'grime')
            if rng.random() < 0.4:
                px, pz = rng.uniform(-w / 2 + 0.3, w / 2 - 0.3), z0 + rng.uniform(0.3, 1.5)
                mb.box(px, yf - 0.012, pz, rng.uniform(0.5, 0.9), 0.012, rng.uniform(0.6, 1.1), 'patch')
        mb.box(w / 2 - 0.12, yf - 0.04, h / 2, 0.05, 0.05, h, 'dark')  # conduit
        mb.box(w / 2 - 0.3, yf - 0.04, h / 2, 0.04, 0.04, h, 'dark')
        if rng.random() < 0.6:  # roof tank
            tx, ty = rng.uniform(-0.8, 0.8), rng.uniform(-1, 3)
            mb.prism(tx, ty, h + 1.4, 0.65, 1.2, 10, 'z', 'tarp')
            for sx in (-0.45, 0.45):
                for sy in (-0.45, 0.45):
                    mb.box(tx + sx, ty + sy, h + 0.55, 0.06, 0.06, 0.9, 'rust')
        mb.box(rng.uniform(-1, 1), 3, h + 1.5, 0.03, 0.03, 2.4, 'dark')  # antenna
        return mb.build('house_%s_%s_%s' % (w, floors, var))
    return cached(('house', w, floors, var), mk)


# ---------- street props ----------

def moto_mesh(color, rear):
    def mk():
        mb = MB({'body': color})
        for y in (-0.62, 0.62):
            mb.prism(0, y, 0.3, 0.3, 0.1, 10, 'x', 'rubber')
            mb.prism(0, y, 0.3, 0.12, 0.12, 6, 'x', 'steel')
        mb.bbox(0, 0.0, 0.55, 0.22, 0.85, 0.28, 0.03, 'body')
        mb.bbox(0, 0.1, 0.8, 0.28, 0.6, 0.1, 0.03, 'rubber')
        mb.box(0, 0.63, 0.45, 0.07, 0.07, 0.65, 'steel')
        mb.box(0, 0.58, 1.02, 0.62, 0.05, 0.05, 'dark')
        mb.box(0, 0.7, 0.88, 0.16, 0.12, 0.16, 'lamp')
        mb.box(0, 0.62, 0.6, 0.16, 0.45, 0.04, 'body')
        mb.box(0, -0.65, 0.62, 0.16, 0.5, 0.05, 'body')
        mb.box(0.2, -0.3, 0.3, 0.06, 0.55, 0.07, 'steel')
        for sx in (-0.28, 0.28):
            mb.box(sx, 0.56, 1.12, 0.07, 0.04, 0.1, 'steel')
        if rear:
            mb.bbox(0, -0.52, 1.0, 0.42, 0.38, 0.38, 0.03, 'paint_white')
        return mb.build('moto_%s_%d' % (color, rear))
    return cached(('moto', color, rear), mk)


def cart_mesh(canopy):
    def mk():
        mb = MB({'canopy': canopy})
        mb.bbox(0, 0, 0.5, 1.9, 0.9, 0.55, 0.02, 'paint_white')
        mb.box(0, 0, 0.8, 1.98, 0.98, 0.04, 'steel')
        for sx in (-1, 1):
            mb.prism(sx * 0.75, 0, 0.22, 0.22, 0.06, 10, 'y', 'rubber')
            mb.box(sx * 0.9, 0.35, 0.12, 0.05, 0.05, 0.24, 'dark')
        mb.box(0.3, 0.0, 1.07, 1.0, 0.7, 0.5, 'glass')
        mb.box(0.3, 0.0, 1.33, 1.06, 0.76, 0.04, 'steel')
        mb.prism(-0.55, 0, 0.9, 0.3, 0.12, 12, 'z', 'dark')
        mb.prism(-0.55, 0, 0.98, 0.22, 0.04, 12, 'z', 'steel')
        mb.prism(-0.88, 0.5, 0.3, 0.15, 0.5, 8, 'z', 'paint_red')
        for sx in (-1.1, 1.1):
            mb.box(sx, 0.45, 1.1, 0.05, 0.05, 2.2, 'steel')
        mb.slab(-1.25, 1.25, 0.75, 2.3, -0.75, 2.05, 0.04, 'canopy')
        mb.box(0, 0.75, 2.2, 2.5, 0.03, 0.2, 'canopy')
        mb.box(0, -0.75, 1.95, 2.5, 0.03, 0.2, 'canopy')
        mb.box(0, 0.0, 1.9, 0.02, 0.02, 0.35, 'dark')
        mb.box(0, 0.0, 1.68, 0.14, 0.14, 0.14, 'lamp')
        for sx in (-0.55, 0.45):
            mb.bbox(sx, -0.95, 0.2, 0.32, 0.32, 0.4, 0.02, 'tarp')
        mb.bbox(1.35, 0.0, 0.2, 0.42, 0.42, 0.4, 0.02, 'wood')
        return mb.build('cart_%s' % canopy)
    return cached(('cart', canopy), mk)


def barrel_mesh(r, h, m):
    def mk():
        mb = MB({'body': m})
        mb.prism(0, 0, h / 2, r, h, 12, 'z', 'body')
        for z in (0.12 * h, 0.5 * h, 0.88 * h):
            mb.prism(0, 0, z, r + 0.012, 0.04, 12, 'z', 'dark')
        mb.prism(0, 0, h + 0.015, r * 0.85, 0.03, 12, 'z', 'steel')
        return mb.build('barrel_%s_%s_%s' % (r, h, m))
    return cached(('barrel', r, h, m), mk)


def pole_mesh():
    def mk():
        mb = MB()
        mb.prism(0, 0, 4.5, 0.12, 9.0, 8, 'z', 'concrete')
        mb.box(0, 0, 8.6, 1.8, 0.1, 0.1, 'dark_wood')
        mb.box(0, 0, 7.8, 1.2, 0.1, 0.1, 'dark_wood')
        mb.prism(0.3, 0.2, 7.2, 0.22, 0.6, 8, 'z', 'steel')
        for x in (-0.8, -0.3, 0.3, 0.8):
            mb.prism(x, 0, 8.72, 0.04, 0.12, 6, 'z', 'dark')
        return mb.build('pole')
    return cached(('pole',), mk)


# small litter meshes
def litter_meshes():
    def mk():
        out = []
        for name, fn in (
            ('cup', lambda mb: mb.prism(0, 0, 0.05, 0.04, 0.1, 6, 'z', 'paint_white')),
            ('bag', lambda mb: mb.box(0, 0, 0.006, 0.28, 0.2, 0.012, 'paint_white')),
            ('card', lambda mb: mb.box(0, 0, 0.07, 0.34, 0.22, 0.14, 'wood')),
            ('bottle', lambda mb: mb.prism(0, 0, 0.035, 0.035, 0.22, 6, 'x', 'glass')),
            ('paper', lambda mb: mb.box(0, 0, 0.003, 0.2, 0.15, 0.006, 'paint_white')),
            ('can', lambda mb: mb.prism(0, 0, 0.0325, 0.033, 0.12, 6, 'x', 'steel')),
            ('bin', lambda mb: mb.prism(0, 0, 0.22, 0.3, 0.44, 8, 'z', 'rubber')),
        ):
            mb = MB()
            fn(mb)
            out.append(mb.build('litter_' + name))
        return out
    return cached(('litter',), mk)


def disc_mesh(name, m, h=0.006, seg=20):
    def mk():
        mb = MB()
        mb.prism(0, 0, h / 2, 1.0, h, seg, 'z', m)
        return mb.build(name)
    return cached(('disc', name), mk)


def box_mesh(name, sx, sy, sz, m, bevel=0):
    def mk():
        mb = MB()
        (mb.bbox(0, 0, 0, sx, sy, sz, bevel, m) if bevel else mb.box(0, 0, 0, sx, sy, sz, m))
        return mb.build(name)
    return cached(('box', name, sx, sy, sz, m), mk)


def wires_mesh(name, polylines, r=0.014):
    """One mesh holding 4-sided tubes along each polyline [(x,y,z)] (world coords)."""
    verts, faces = [], []
    for pts in polylines:
        n0 = len(verts)
        for i, p in enumerate(pts):
            a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L, dx / L
            for (lat, dz) in ((r, 0), (0, r), (-r, 0), (0, -r)):
                verts.append((p[0] + nx * lat, p[1] + ny * lat, p[2] + dz))
        for i in range(len(pts) - 1):
            for k in range(4):
                k2 = (k + 1) % 4
                a, b = n0 + 4 * i, n0 + 4 * (i + 1)
                faces.append((a + k, b + k, b + k2, a + k2))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(mat('rubber'))
    return me


def sag(a, b, drop, step=1.6):
    """Catenary-ish points between a and b (x,y,z), mid sag `drop`."""
    n = max(3, int(math.dist(a, b) / step))
    return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - drop * 4 * t * (1 - t))
            for t in (i / n for i in range(n + 1))]
