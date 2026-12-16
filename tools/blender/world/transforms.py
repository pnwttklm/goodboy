"""Single table that places every area in world space (see docs/map/world-blend.md).

three.js (x, y, z) -> Blender (x, -z, y); three rot.y == Blender rot_z.
World = Rz(yaw) * local_blender + offset.
"""
import math
from mathutils import Vector

# area -> (offset xyz, yaw degrees)
WORLD = {
    'river':    ((0, 0, -1.5), 0),
    'yaowarat': ((208, 0, 0), 180),
    'airport':  ((570, 56, 0), 180),
    'hospital': ((-200, 0, 0), 90),
    'highway':  ((0, 0, 0), 0),
}


def to_blender(p):
    return Vector((p[0], -p[2], p[1]))


def to_world(area, p3):
    """three.js scene-local point -> world Blender point."""
    off, yaw = WORLD[area]
    v = to_blender(p3)
    a = math.radians(yaw)
    c, s = math.cos(a), math.sin(a)
    return Vector((c * v.x - s * v.y + off[0], s * v.x + c * v.y + off[1], v.z + off[2]))


def world_yaw(area, rot3=0.0):
    return rot3 + math.radians(WORLD[area][1])


def local_blender_to_world(area, v):
    """Scene-local Blender-axis point (already x,-z,y) -> world."""
    return to_world(area, (v[0], v[2], -v[1]))
