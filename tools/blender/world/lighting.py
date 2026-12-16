"""LIGHTS: Nishita golden-hour sky + sun, plus point/spot lights from layouts.json; render settings."""
import math
import bpy
from mathutils import Vector
import transforms as T
import materials

HAZE = False
SUN_ELEV_DEG = 4.5
SUN_AZ_DEG = 250.0  # west-south-west, behind the airport looking east


def sky():
    w = bpy.data.worlds.new('World')
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    sk = nt.nodes.new('ShaderNodeTexSky')
    sk.sky_type = 'NISHITA'
    sk.sun_elevation = math.radians(SUN_ELEV_DEG)
    sk.sun_rotation = math.radians(SUN_AZ_DEG)
    sk.air_density = 1.0
    sk.dust_density = 1.0
    sk.sun_size = math.radians(0.7)
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.3
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(sk.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
    bpy.context.scene.world = w


def sun(coll):
    ld = bpy.data.lights.new('SUN', 'SUN')
    ld.energy = 2.5
    ld.color = (1.0, 0.55, 0.3)
    ld.angle = math.radians(0.5)
    o = bpy.data.objects.new('SUN', ld)
    # direction the light travels: away from sun position (azimuth measured from +Y toward +X)
    az, el = math.radians(SUN_AZ_DEG), math.radians(SUN_ELEV_DEG)
    to_sun = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    o.rotation_euler = (-to_sun).to_track_quat('-Z', 'Y').to_euler()
    o.location = (0, 0, 500)
    coll.objects.link(o)


def layout_lights(layouts, coll):
    n = 0
    for area in ('yaowarat', 'river', 'hospital', 'airport'):
        for i, L in enumerate(layouts[area]['lights']):
            kind = 'SPOT' if L['type'] == 'spot' else 'POINT'
            ld = bpy.data.lights.new('%s_light_%d' % (area, i), kind)
            ld.color = tuple(materials._hex(L.get('color', '#ffffff')))
            ld.energy = L.get('intensity', 30) * (4 if kind == 'POINT' else 3)
            ld.shadow_soft_size = 0.3
            o = bpy.data.objects.new(ld.name, ld)
            o.location = T.to_world(area, L['pos'])
            if kind == 'SPOT':
                ld.spot_size = math.radians(70)
                ld.spot_blend = 0.4
                d = T.to_world(area, L['target']) - o.location
                o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
            coll.objects.link(o)
            n += 1
    return n


def render_settings():
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.eevee.taa_render_samples = 32
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Punchy'
    sc.view_settings.exposure = -0.3
    ev = sc.eevee
    for attr, val in (('use_raytracing', True), ('use_shadows', True), ('use_volumetric_shadows', True)):
        try:
            setattr(ev, attr, val)
        except (AttributeError, TypeError):
            pass
    try:
        ev.ray_tracing_options.resolution_scale = '2'
    except (AttributeError, TypeError):
        pass
    sc.use_nodes = True  # compositor: fog glow so neon/sodium bloom
    nt = sc.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    gl = nt.nodes.new('CompositorNodeGlare')
    gl.glare_type = 'FOG_GLOW'
    gl.quality = 'HIGH'
    gl.threshold = 1.0
    gl.size = 7
    gl.mix = -0.3
    cm = nt.nodes.new('CompositorNodeComposite')
    nt.links.new(rl.outputs['Image'], gl.inputs['Image'])
    nt.links.new(gl.outputs['Image'], cm.inputs['Image'])
    # distance haze: faint warm volume scatter on the world
    wt = sc.world.node_tree
    vs = wt.nodes.new('ShaderNodeVolumeScatter')
    vs.inputs['Color'].default_value = (1.0, 0.75, 0.55, 1)
    vs.inputs['Density'].default_value = 0.0004
    vs.inputs['Anisotropy'].default_value = 0.4
    wout = [n for n in wt.nodes if n.type == 'OUTPUT_WORLD'][0]
    if HAZE:
        wt.links.new(vs.outputs['Volume'], wout.inputs['Volume'])


def build(layouts, colls):
    sky()
    sun(colls['LIGHTS'])
    n = layout_lights(layouts, colls['LIGHTS'])
    render_settings()
    print('lights', n + 1)
