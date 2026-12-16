"""Procedural PBR materials (no images). get(name) is cached; paint(hex) makes coloured paint."""
import bpy

# name: (rgb, roughness, metallic, noise_scale, variation, bump, extra)
SPECS = {
    'asphalt':        ((0.028, 0.028, 0.031), 0.8, 0, 1.5, 0.7, 0.15, {}),
    'wet_asphalt':    ((0.02, 0.021, 0.026), 0.2, 0, 0.8, 0.5, 0.05, {}),
    'ground':         ((0.075, 0.07, 0.06), 0.95, 0, 0.15, 0.5, 0.05, {}),
    'concrete':       ((0.3, 0.285, 0.26), 0.9, 0, 0.8, 0.55, 0.1, {}),
    'dark_concrete':  ((0.18, 0.18, 0.18), 0.9, 0, 0.8, 0.4, 0.12, {}),
    'limestone':      ((0.6, 0.55, 0.45), 0.85, 0, 1.0, 0.25, 0.08, {}),
    'dark_tiles':     ((0.07, 0.075, 0.08), 0.5, 0, 2.0, 0.3, 0.03, {}),
    'tiles':          ((0.5, 0.47, 0.42), 0.45, 0, 2.0, 0.3, 0.03, {}),
    'brick':          ((0.38, 0.14, 0.09), 0.85, 0, 3.0, 0.5, 0.25, {}),
    'plaster':        ((0.62, 0.55, 0.42), 0.9, 0, 1.2, 0.3, 0.05, {}),
    'plaster_pink':   ((0.7, 0.38, 0.38), 0.9, 0, 1.2, 0.3, 0.05, {}),
    'hospital_wall':  ((0.72, 0.7, 0.62), 0.85, 0, 1.0, 0.2, 0.04, {}),
    'wood':           ((0.28, 0.16, 0.08), 0.7, 0, 6.0, 0.5, 0.1, {}),
    'steel':          ((0.55, 0.56, 0.58), 0.35, 1.0, 3.0, 0.25, 0.02, {}),
    'dark_steel':     ((0.1, 0.1, 0.11), 0.45, 0.9, 3.0, 0.25, 0.02, {}),
    'rubber':         ((0.02, 0.02, 0.02), 0.9, 0, 2.0, 0.2, 0.05, {}),
    'hazard':         ((0.9, 0.7, 0.05), 0.6, 0, 1.0, 0.1, 0, {}),
    'paint_yellow':   ((0.8, 0.6, 0.05), 0.6, 0, 1.0, 0.2, 0, {}),
    'paint_white':    ((0.8, 0.8, 0.78), 0.6, 0, 1.0, 0.2, 0, {}),
    'road_line':      ((0.75, 0.75, 0.72), 0.7, 0, 1.0, 0.3, 0, {}),
    'road_yellow':    ((0.75, 0.55, 0.05), 0.7, 0, 1.0, 0.3, 0, {}),
    'paint_black':    ((0.02, 0.02, 0.02), 0.5, 0, 1.0, 0.1, 0, {}),
    'paint_red':      ((0.55, 0.05, 0.04), 0.5, 0, 1.0, 0.2, 0, {}),
    'foliage':        ((0.07, 0.2, 0.06), 0.8, 0, 2.0, 0.5, 0.1, {}),
    'tarp':           ((0.1, 0.25, 0.4), 0.8, 0, 1.0, 0.2, 0, {}),
    'fabric_red':     ((0.6, 0.08, 0.06), 0.9, 0, 2.0, 0.2, 0, {}),
    'fabric_stripe':  ((0.7, 0.55, 0.2), 0.9, 0, 2.0, 0.2, 0, {}),
    'glass':          ((0.35, 0.5, 0.55), 0.05, 0, 1.0, 0.1, 0, {'alpha': 0.35}),
    'lamp':           ((1.0, 0.6, 0.2), 0.5, 0, 1.0, 0, 0, {'emit': (1.0, 0.55, 0.15), 'emit_s': 8.0}),
    'sodium':         ((1.0, 0.6, 0.2), 0.5, 0, 1.0, 0, 0, {'emit': (1.0, 0.55, 0.15), 'emit_s': 25.0}),
    'water':          ((0.015, 0.06, 0.07), 0.06, 0, 0.08, 0.3, 0.02, {'water': True}),
    'glass_dark':     ((0.02, 0.03, 0.05), 0.1, 0.4, 1.0, 0, 0, {'windows': True}),
    'skyline':        ((0.16, 0.17, 0.21), 0.6, 0, 0.3, 0.3, 0, {'skyline': True}),
    'neon_red':       ((1, 0.05, 0.05), 0.5, 0, 1, 0, 0, {'emit': (1, 0.05, 0.05), 'emit_s': 12.0}),
    'neon_cyan':      ((0.1, 0.9, 1), 0.5, 0, 1, 0, 0, {'emit': (0.1, 0.8, 1), 'emit_s': 10.0}),
}
DEFAULT = ((0.3, 0.3, 0.3), 0.7, 0, 1.0, 0.2, 0, {})
_cache = {}


def _hex(h):
    h = h.lstrip('#')
    lin = lambda c: ((c / 255 + 0.055) / 1.055) ** 2.4 if c / 255 > 0.04045 else c / 255 / 12.92
    return tuple(lin(int(h[i:i + 2], 16)) for i in (0, 2, 4))


def _build(name, spec):
    rgb, rough, metal, nscale, var, bump, extra = spec
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes['Principled BSDF']
    tc = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = nscale
    noise.inputs['Detail'].default_value = 6
    links.new(tc.outputs['Object'], noise.inputs['Vector'])
    mix = nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (*rgb, 1)
    mix.inputs[7].default_value = (rgb[0] * (1 - var), rgb[1] * (1 - var), rgb[2] * (1 - var), 1)
    links.new(noise.outputs['Fac'], mix.inputs[0])
    links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if bump > 0:
        b = nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = 0.05
        links.new(noise.outputs['Fac'], b.inputs['Height'])
        links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    if 'emit' in extra:
        bsdf.inputs['Emission Color'].default_value = (*extra['emit'], 1)
        bsdf.inputs['Emission Strength'].default_value = extra['emit_s']
    if 'alpha' in extra:
        bsdf.inputs['Alpha'].default_value = extra['alpha']
    if extra.get('windows'):  # random warm lit windows per object
        oi = nodes.new('ShaderNodeObjectInfo')
        gt = nodes.new('ShaderNodeMath')
        gt.operation = 'GREATER_THAN'
        gt.inputs[1].default_value = 0.55
        links.new(oi.outputs['Random'], gt.inputs[0])
        mul = nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        mul.inputs[1].default_value = 2.0
        links.new(gt.outputs[0], mul.inputs[0])
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.65, 0.3, 1)
        links.new(mul.outputs[0], bsdf.inputs['Emission Strength'])
    if extra.get('skyline'):  # grid of warm windows via 3D checker * noise mask
        chk = nodes.new('ShaderNodeTexChecker')
        chk.inputs['Scale'].default_value = 0.12
        links.new(tc.outputs['Object'], chk.inputs['Vector'])
        gt = nodes.new('ShaderNodeMath')
        gt.operation = 'GREATER_THAN'
        gt.inputs[1].default_value = 0.55
        links.new(noise.outputs['Fac'], gt.inputs[0])
        mul = nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        links.new(chk.outputs['Fac'], mul.inputs[0])
        links.new(gt.outputs[0], mul.inputs[1])
        mul2 = nodes.new('ShaderNodeMath')
        mul2.operation = 'MULTIPLY'
        mul2.inputs[1].default_value = 1.5
        links.new(mul.outputs[0], mul2.inputs[0])
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.7, 0.35, 1)
        links.new(mul2.outputs[0], bsdf.inputs['Emission Strength'])
    if extra.get('water'):
        bsdf.inputs['Specular IOR Level'].default_value = 0.8
    return m


def get(name):
    if name not in _cache:
        _cache[name] = _build(name, SPECS.get(name, DEFAULT))
    return _cache[name]


def paint(hexcol, rough=0.35):
    key = 'paint' + hexcol
    if key not in _cache:
        _cache[key] = _build(key, (_hex(hexcol), rough, 0.2, 1.0, 0.1, 0, {}))
    return _cache[key]
