"""Naina 5x5 log cabin: part-by-part model and assembly timelapse.

Blender 5.1, headless:
  blender -b --factory-startup -P naina_timelapse.py -- --mode stills --frames 60,300,700
  blender -b --factory-startup -P naina_timelapse.py -- --mode anim --res 1920x1080

Axes: X = width (left/right), Y = depth (front is -Y), Z = up. Metres.
Sources: Borisov DOK catalogue 2025 pp. 73-74 (Naina 5x5). Wall 44 mm, wall height 2.0 m,
house height 2.6 m, floor 22.0 m2, rooms 19.1 / 2.9 m2, 2 doors, 2 double windows,
1 fixed window 500x500, kit in 2 packs 0.5 x 1.2 x 6.0 m. Framing, foundation, steps and
roofing are a plausible reconstruction, not the factory's assembly drawings.
"""
import argparse
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

HERE = Path(__file__).resolve().parent

# ---------------------------------------------------------------- arguments
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--mode', choices=['build', 'stills', 'anim', 'plate', 'web'], default='stills')
ap.add_argument('--frames', default='1,90,200,330,450,560,660,760')
ap.add_argument('--res', default='1280x720')
ap.add_argument('--samples', type=int, default=24)
ap.add_argument('--out', default=str(HERE / 'renders'))
ap.add_argument('--start', type=int, default=0)
ap.add_argument('--end', type=int, default=0)
ap.add_argument('--step', type=int, default=1)
ARGS = ap.parse_args(argv)

# ---------------------------------------------------------------- dimensions
A = 4.734          # wall axis square; interior 4.69 x 4.69 = 22.0 m2 (catalogue floor area)
T = 0.044          # wall board thickness
WALL_H = 2.0       # catalogue wall height
RIDGE = 2.6        # catalogue house height (walls + gable)
COURSES = 15
CH = WALL_H / COURSES  # board height on the wall, 133 mm
EXT = 0.13         # log ends past the corner: 4.734 + 2 x 0.13 = 4.994, the nominal 5 m
OVER_SIDE = 0.30   # roof overhang over the eave walls
OVER_GABLE = 0.35  # roof overhang over the gables
PURLIN_H = 0.15
SLOPE = (RIDGE - WALL_H) / (A / 2)
PITCH = math.atan(SLOPE)

PIER_H = 0.25      # concrete piers above ground
BEAM = 0.10        # base beams 100 x 100
JOIST_H = 0.10
Z0 = PIER_H + BEAM + JOIST_H   # top of the floor frame, bottom of the first wall board
FLOOR_T = 0.028

# Openings: (centre along the wall, width, bottom, top) relative to Z0, snapped to courses.
FRONT_DOOR = (-1.25, 0.84, 0.0, 14 * CH)
FRONT_WIN = (1.10, 1.30, 7 * CH, 14 * CH)
LEFT_WIN = (-0.90, 1.30, 6.5 * CH, 13.5 * CH)     # side walls are offset by half a board
BATH_WIN = (1.40, 0.50, 9.5 * CH, 13.5 * CH)
BATH_X = A / 2 - 1.60 - T      # bathroom partition along Y
BATH_Y = A / 2 - 1.85 - T      # bathroom partition along X
BATH_DOOR = (1.45, 0.70, 0.0, 13.5 * CH)

FPS = 30
random.seed(7)

# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
COLL = bpy.data.collections.new('Naina')
scene.collection.children.link(COLL)


def fcurves(obj):
    ad = obj.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, 'fcurves'):
        return list(act.fcurves)
    out = []
    for layer in act.layers:
        for strip in layer.strips:
            for cb in getattr(strip, 'channelbags', []):
                out.extend(cb.fcurves)
    return out


# ---------------------------------------------------------------- materials
def node_mat(name):
    mat = bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except Exception:
        pass
    return mat, mat.node_tree.nodes, mat.node_tree.links, mat.node_tree.nodes['Principled BSDF']


def wood_mat(name, light, dark, rough=0.62):
    mat, n, l, bsdf = node_mat(name)
    coord = n.new('ShaderNodeTexCoord')
    mapping = n.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (0.35, 5.0, 5.0)
    l.new(coord.outputs['Object'], mapping.inputs['Vector'])
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 4.0
    wave = n.new('ShaderNodeTexWave')
    wave.wave_type = 'RINGS'
    wave.rings_direction = 'X'
    wave.inputs['Scale'].default_value = 3.4
    wave.inputs['Distortion'].default_value = 6.0
    wave.inputs['Detail'].default_value = 3.0
    l.new(mapping.outputs['Vector'], wave.inputs['Vector'])
    l.new(mapping.outputs['Vector'], noise.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].position = 0.9
    ramp.color_ramp.elements[1].color = (*light, 1)
    mix = n.new('ShaderNodeMath')
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value = 0.7
    l.new(wave.outputs['Fac'], mix.inputs[0])
    l.new(noise.outputs['Fac'], mix.inputs[2])
    l.new(mix.outputs[0], ramp.inputs['Fac'])
    info = n.new('ShaderNodeObjectInfo')
    jitter = n.new('ShaderNodeMath')
    jitter.operation = 'MULTIPLY_ADD'
    jitter.inputs[1].default_value = 0.14
    jitter.inputs[2].default_value = -0.07
    l.new(info.outputs['Random'], jitter.inputs[0])
    bc = n.new('ShaderNodeBrightContrast')
    l.new(ramp.outputs['Color'], bc.inputs['Color'])
    l.new(jitter.outputs[0], bc.inputs['Bright'])
    l.new(bc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    return mat


def plain_mat(name, color, rough=0.6, metal=0.0, noise_scale=0.0, noise_amt=0.0):
    mat, n, l, bsdf = node_mat(name)
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if noise_scale:
        noise = n.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = noise_scale
        noise.inputs['Detail'].default_value = 6.0
        ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*[c * (1 - noise_amt) for c in color], 1)
        ramp.color_ramp.elements[1].color = (*[min(1, c * (1 + noise_amt)) for c in color], 1)
        l.new(noise.outputs['Fac'], ramp.inputs['Fac'])
        l.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


M = {
    'wood': wood_mat('Pine', (0.60, 0.29, 0.08), (0.47, 0.20, 0.05)),
    'wood_dark': wood_mat('Pine_treated', (0.36, 0.25, 0.13), (0.24, 0.15, 0.07), 0.75),
    'concrete': plain_mat('Concrete', (0.42, 0.42, 0.40), 0.9, noise_scale=40, noise_amt=0.18),
    'roof': plain_mat('Roof_sheet', (0.028, 0.03, 0.033), 0.45, 0.55),
    'glass': plain_mat('Glass', (0.015, 0.025, 0.03), 0.05, 0.0),
    'steel': plain_mat('Steel_black', (0.02, 0.02, 0.02), 0.4, 0.7),
    'grass': plain_mat('Grass', (0.11, 0.19, 0.055), 0.95, noise_scale=2.5, noise_amt=0.4),
    'gravel': plain_mat('Gravel', (0.20, 0.16, 0.12), 0.95, noise_scale=90, noise_amt=0.35),
    'strap': plain_mat('Strap', (0.75, 0.18, 0.08), 0.5),
    'cloth': plain_mat('Workwear', (0.08, 0.11, 0.17), 0.85),
    'vest': plain_mat('Hi_vis', (1.0, 0.32, 0.02), 0.6),
    'skin': plain_mat('Skin', (0.55, 0.36, 0.26), 0.6),
    'helmet': plain_mat('Helmet', (0.95, 0.75, 0.05), 0.35),
    'boots': plain_mat('Boots', (0.03, 0.025, 0.02), 0.7),
}


# ---------------------------------------------------------------- mesh helpers
def add_box(bm, size, loc=(0, 0, 0), rot=(0, 0, 0), mat_index=0, bevel=0.0):
    mtx = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))
    geom = bmesh.ops.create_cube(bm, size=1.0, matrix=mtx)
    verts = geom['verts']
    faces = {f for v in verts for f in v.link_faces}
    for f in faces:
        f.material_index = mat_index
    if bevel:
        edges = list({e for v in verts for e in v.link_edges})
        res = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2 if bevel >= 0.006 else 1,
                              affect='EDGES', profile=0.5)
        for f in res.get('faces', []):
            f.material_index = mat_index
    return verts


def add_prism(bm, pts2d, y0, y1, mat_index=0):
    """Extrude a polygon in the XZ plane between y0 and y1."""
    a = [bm.verts.new((x, y0, z)) for x, z in pts2d]
    b = [bm.verts.new((x, y1, z)) for x, z in pts2d]
    n = len(pts2d)
    faces = [bm.faces.new(a[::-1]), bm.faces.new(b)]
    for i in range(n):
        faces.append(bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])))
    for f in faces:
        f.material_index = mat_index
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def make_obj(name, build, mats, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    build(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(M[m])
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.rotation_euler = rot
    COLL.objects.link(obj)
    return obj


def board(name, length, height, depth, loc, rot=(0, 0, 0), mat='wood', bevel=0.004):
    """A timber piece with its length on local X, so the grain follows it."""
    return make_obj(name, lambda bm: add_box(bm, (length, depth, height), bevel=bevel), [mat], loc, rot)


# ---------------------------------------------------------------- parts registry
PARTS = []   # dict(obj, stage, key, fly=Vector, spin=float)


def part(obj, stage, key, fly=None, spin=None):
    PARTS.append(dict(obj=obj, stage=stage, key=key,
                      fly=fly if fly is not None else Vector((0, 0, 1.4)),
                      spin=spin if spin is not None else random.uniform(-0.35, 0.35)))
    return obj


def outward(p, amount=0.9, up=1.5):
    v = Vector((p[0], p[1], 0))
    v = v.normalized() * amount if v.length > 1e-6 else Vector()
    return Vector((v.x, v.y, up))


# ---------------------------------------------------------------- foundation (not in the kit)
pier_x = [-A / 2, -A / 6, A / 6, A / 2]
pier_y = [-A / 2, 0.0, A / 2]
for j, y in enumerate(pier_y):
    for i, x in enumerate(pier_x):
        o = make_obj('Pier', lambda bm: add_box(bm, (0.3, 0.3, PIER_H + 0.2), (0, 0, (PIER_H - 0.2) / 2), bevel=0.01),
                     ['concrete'], (x, y, 0))
        part(o, 'foundation', (j, i), fly=Vector((0, 0, -0.6)), spin=0)

# ---------------------------------------------------------------- floor frame
for j, y in enumerate(pier_y):
    o = board('Base_beam', A + 0.3, BEAM, BEAM, (0, y, PIER_H + BEAM / 2), mat='wood_dark')
    part(o, 'frame', (0, j), fly=Vector((0, -0.8 if y <= 0 else 0.8, 1.2)))
n_joist = 9
for i in range(n_joist):
    x = -A / 2 + i * A / (n_joist - 1)
    o = board('Joist', A + 0.1, JOIST_H, 0.05, (x, 0, PIER_H + BEAM + JOIST_H / 2), (0, 0, math.pi / 2))
    part(o, 'frame', (1, i), fly=Vector((-0.6 if x < 0 else 0.6, 0, 1.2)))
inner = A - T
n_fb = round(inner / 0.12)
for i in range(n_fb):
    y = -inner / 2 + (i + 0.5) * inner / n_fb
    o = board('Floor_board', inner, FLOOR_T, inner / n_fb - 0.002, (0, y, Z0 + FLOOR_T / 2), bevel=0.002)
    part(o, 'floor', i, fly=Vector((0, -1.0, 1.0)))


# ---------------------------------------------------------------- log walls
def cut(span, openings, zlo, zhi):
    """Split a board span around openings that this course overlaps."""
    pieces = [span]
    for c, w, ob, ot in openings:
        if zhi <= ob + 1e-6 or zlo >= ot - 1e-6:
            continue
        a, b = c - w / 2, c + w / 2
        nxt = []
        for left, right in pieces:
            if b <= left or a >= right:
                nxt.append((left, right))
                continue
            if a > left:
                nxt.append((left, a))
            if b < right:
                nxt.append((b, right))
        pieces = nxt
    return pieces


def wall(name, axis, pos, span, openings, half_offset, course_shift=0):
    """axis 'X': board runs along X at y=pos; 'Y': along Y at x=pos."""
    bottoms = []
    if half_offset:
        bottoms.append((0.0, CH / 2))
        bottoms += [(CH / 2 + i * CH, CH / 2 + (i + 1) * CH) for i in range(COURSES - 1)]
        bottoms.append((WALL_H - CH / 2, WALL_H))
    else:
        bottoms = [(i * CH, (i + 1) * CH) for i in range(COURSES)]
    for ci, (zlo, zhi) in enumerate(bottoms):
        for left, right in cut(span, openings, zlo, zhi):
            length = right - left
            mid = (left + right) / 2
            z = Z0 + (zlo + zhi) / 2
            h = zhi - zlo - 0.004
            if axis == 'X':
                o = board(name, length, h, T, (mid, pos, z), bevel=0.011)
            else:
                o = board(name, length, h, T, (pos, mid, z), (0, 0, math.pi / 2), bevel=0.011)
            part(o, 'walls', (zlo + course_shift, name, mid), fly=outward(o.location, 1.2, 1.6))


full = (-A / 2 - EXT, A / 2 + EXT)
wall('Wall_front', 'X', -A / 2, full, [FRONT_DOOR, FRONT_WIN], False)
wall('Wall_back', 'X', A / 2, full, [], False)
wall('Wall_left', 'Y', -A / 2, full, [LEFT_WIN], True)
wall('Wall_right', 'Y', A / 2, full, [BATH_WIN], True)
# Bathroom partitions run through the outer walls, so their log ends show outside as in the catalogue.
wall('Partition_x', 'X', BATH_Y, (BATH_X - EXT, A / 2 + EXT), [], False, 0.001)
wall('Partition_y', 'Y', BATH_X, (BATH_Y - EXT, A / 2 + EXT), [BATH_DOOR], True, 0.001)

# ---------------------------------------------------------------- gables (front and back walls)
for gi, y in enumerate([-A / 2, A / 2]):
    z = WALL_H
    row = 0
    while z < RIDGE - 1e-4:
        zt = min(z + CH, RIDGE)
        hb = A / 2 - (z - WALL_H) / SLOPE
        ht = max(0.0, A / 2 - (zt - WALL_H) / SLOPE)
        pts = [(-hb, 0), (hb, 0), (ht, zt - z - 0.003), (-ht, zt - z - 0.003)] if ht > 0.002 else [(-hb, 0), (hb, 0), (0, zt - z)]
        o = make_obj('Gable', lambda bm, p=pts: add_prism(bm, p, -T / 2, T / 2), ['wood'], (0, y, Z0 + z))
        part(o, 'gables', (row, gi), fly=Vector((0, -1.2 if y < 0 else 1.2, 1.4)))
        z = zt
        row += 1


def roof_z(x):
    """Top plane of the purlins (roof plane), relative to world Z."""
    return Z0 + WALL_H + PURLIN_H + SLOPE * (A / 2 - abs(x))


L_ROOF = A + 2 * OVER_GABLE
for i, x in enumerate([-A / 2, -A / 4, 0.0, A / 4, A / 2]):
    o = board('Purlin', L_ROOF, PURLIN_H, 0.075, (x, 0, roof_z(x) - PURLIN_H / 2), (0, 0, math.pi / 2))
    part(o, 'purlins', abs(i - 2), fly=Vector((0, -2.2, 1.0)))

# ---------------------------------------------------------------- roof boards (obreshyotka)
X_EAVE = A / 2 + OVER_SIDE
SLOPE_LEN = X_EAVE / math.cos(PITCH)
n_sb = round(L_ROOF / 0.12)
for side in (-1, 1):
    for i in range(n_sb):
        y = -L_ROOF / 2 + (i + 0.5) * L_ROOF / n_sb
        xc = side * X_EAVE / 2
        th = 0.022
        zc = roof_z(xc) + th / 2 / math.cos(PITCH)
        o = board('Roof_board', SLOPE_LEN, th, L_ROOF / n_sb - 0.004, (xc, y, zc), (0, side * PITCH, 0), bevel=0.002)
        part(o, 'roof_boards', (i, side), fly=Vector((side * 0.6, 0, 1.2)), spin=0.1)

for side in (-1, 1):   # wind boards along the gable edges and eave boards
    for y in (-L_ROOF / 2 - 0.011, L_ROOF / 2 + 0.011):
        xc = side * X_EAVE / 2
        o = board('Wind_board', SLOPE_LEN + 0.02, 0.17, 0.022, (xc, y, roof_z(xc) - 0.04), (0, side * PITCH, 0))
        part(o, 'roof_boards', (999, side, y), fly=Vector((0, 1.2 if y > 0 else -1.2, 0.8)), spin=0)
    zf = roof_z(side * X_EAVE) - 0.05
    o = board('Eave_board', L_ROOF + 0.044, 0.15, 0.022, (side * (X_EAVE + 0.011), 0, zf), (0, 0, math.pi / 2))
    part(o, 'roof_boards', (1000, side), fly=Vector((side * 1.2, 0, 0.8)), spin=0)

# ---------------------------------------------------------------- roof covering (not in the kit)
SHEET_W = 1.1
n_sh = math.ceil(L_ROOF / SHEET_W)
for side in (-1, 1):
    for i in range(n_sh):
        y0 = -L_ROOF / 2 + i * L_ROOF / n_sh
        w = L_ROOF / n_sh
        length = SLOPE_LEN + 0.06
        xc = side * (X_EAVE + 0.06 * math.cos(PITCH)) / 2

        def sheet(bm, w=w, length=length):
            add_box(bm, (length, w, 0.006), (0, 0, 0.003), mat_index=0)
            for k in range(4):
                add_box(bm, (length, 0.018, 0.03), (0, -w / 2 + (k + 0.5) * w / 4, 0.015), mat_index=0, bevel=0.003)
        zc = roof_z(xc) + 0.022 / math.cos(PITCH)
        o = make_obj('Roof_sheet', sheet, ['roof'], (xc, y0 + w / 2, zc), (0, side * PITCH, 0))
        part(o, 'roofing', (i, side), fly=Vector((side * 0.8, 0, 1.6)), spin=0.15)
ridge_cap = make_obj('Ridge_cap', lambda bm: (add_box(bm, (0.2, L_ROOF + 0.05, 0.006), (-0.09, 0, 0), (0, -PITCH, 0)),
                                              add_box(bm, (0.2, L_ROOF + 0.05, 0.006), (0.09, 0, 0), (0, PITCH, 0))),
                     ['roof'], (0, 0, roof_z(0) + 0.022 / math.cos(PITCH) + 0.04))
part(ridge_cap, 'roofing', (999,), fly=Vector((0, 0, 1.5)), spin=0)


# ---------------------------------------------------------------- windows and doors
def window_mesh(width, height, sashes=2, cols=2, rows=2, fixed=False):
    def build(bm):
        f, d = 0.06, 0.08
        add_box(bm, (f, d, height), (-width / 2 + f / 2, 0, height / 2), bevel=0.003)
        add_box(bm, (f, d, height), (width / 2 - f / 2, 0, height / 2), bevel=0.003)
        add_box(bm, (width, d, f), (0, 0, height - f / 2), bevel=0.003)
        add_box(bm, (width, d, f), (0, 0, f / 2), bevel=0.003)
        add_box(bm, (width + 0.12, 0.09, 0.035), (0, -0.06, 0.0), bevel=0.003)   # outside sill
        iw, ih = width - 2 * f, height - 2 * f
        sw = iw / sashes
        for s in range(sashes):
            cx = -iw / 2 + (s + 0.5) * sw
            sf = 0.05
            add_box(bm, (sf, 0.05, ih), (cx - sw / 2 + sf / 2, -0.01, f + ih / 2), bevel=0.002)
            add_box(bm, (sf, 0.05, ih), (cx + sw / 2 - sf / 2, -0.01, f + ih / 2), bevel=0.002)
            add_box(bm, (sw, 0.05, sf), (cx, -0.01, f + ih - sf / 2), bevel=0.002)
            add_box(bm, (sw, 0.05, sf), (cx, -0.01, f + sf / 2), bevel=0.002)
            gw, gh = sw - 2 * sf, ih - 2 * sf
            add_box(bm, (gw, 0.008, gh), (cx, -0.01, f + ih / 2), mat_index=1)
            for c in range(1, cols):
                add_box(bm, (0.022, 0.03, gh), (cx - gw / 2 + c * gw / cols, -0.02, f + ih / 2))
            for r in range(1, rows):
                add_box(bm, (gw, 0.03, 0.022), (cx, -0.02, f + sf + r * gh / rows))
    return build


def door_mesh(width, height, glazed=True):
    def build(bm):
        f, d = 0.06, 0.09
        add_box(bm, (f, d, height), (-width / 2 + f / 2, 0, height / 2), bevel=0.003)
        add_box(bm, (f, d, height), (width / 2 - f / 2, 0, height / 2), bevel=0.003)
        add_box(bm, (width, d, f), (0, 0, height - f / 2), bevel=0.003)
        lw, lh = width - 2 * f - 0.01, height - f - 0.01
        st = 0.09
        add_box(bm, (st, 0.045, lh), (-lw / 2 + st / 2, -0.015, lh / 2), bevel=0.003)
        add_box(bm, (st, 0.045, lh), (lw / 2 - st / 2, -0.015, lh / 2), bevel=0.003)
        add_box(bm, (lw, 0.045, st), (0, -0.015, lh - st / 2), bevel=0.003)
        add_box(bm, (lw, 0.045, 0.12), (0, -0.015, 0.06), bevel=0.003)
        mid = 1.0 if glazed else lh / 2
        add_box(bm, (lw, 0.045, 0.1), (0, -0.015, mid), bevel=0.003)
        gw = lw - 2 * st
        n = 5
        top = lh - st if not glazed else mid - 0.05
        for i in range(n):   # vertical planks
            add_box(bm, (gw / n - 0.006, 0.03, top - 0.12), (-gw / 2 + (i + 0.5) * gw / n, -0.012, 0.12 + (top - 0.12) / 2), bevel=0.002)
        if glazed:
            gh = lh - st - (mid + 0.05)
            add_box(bm, (gw, 0.008, gh), (0, -0.015, mid + 0.05 + gh / 2), mat_index=1)
            for c in (1, 2):
                add_box(bm, (0.022, 0.03, gh), (-gw / 2 + c * gw / 3, -0.025, mid + 0.05 + gh / 2))
            for r in (1, 2):
                add_box(bm, (gw, 0.03, 0.022), (0, -0.025, mid + 0.05 + r * gh / 3))
        add_box(bm, (0.03, 0.05, 0.16), (lw / 2 - 0.08, -0.06, 1.0), mat_index=2)
        add_box(bm, (0.12, 0.03, 0.025), (lw / 2 - 0.12, -0.08, 1.05), mat_index=2)
    return build


def opening(name, build, mats, wall_axis, wall_pos, spec, outside_sign, key):
    c, w, ob, ot = spec
    if wall_axis == 'X':
        loc = (c, wall_pos, Z0 + ob)
        rot = (0, 0, 0 if outside_sign < 0 else math.pi)
        fly = Vector((0, outside_sign * 1.4, 0.6))
    else:
        loc = (wall_pos, c, Z0 + ob)
        rot = (0, 0, -math.pi / 2 if outside_sign < 0 else math.pi / 2)
        fly = Vector((outside_sign * 1.4, 0, 0.6))
    o = make_obj(name, build, mats, loc, rot)
    part(o, 'joinery', key, fly=fly, spin=0)


opening('Door_front', door_mesh(FRONT_DOOR[1], FRONT_DOOR[3] - FRONT_DOOR[2]), ['wood', 'glass', 'steel'], 'X', -A / 2, FRONT_DOOR, -1, 0)
opening('Window_front', window_mesh(FRONT_WIN[1], FRONT_WIN[3] - FRONT_WIN[2]), ['wood', 'glass'], 'X', -A / 2, FRONT_WIN, -1, 1)
opening('Window_left', window_mesh(LEFT_WIN[1], LEFT_WIN[3] - LEFT_WIN[2]), ['wood', 'glass'], 'Y', -A / 2, LEFT_WIN, -1, 2)
opening('Window_bath', window_mesh(BATH_WIN[1], BATH_WIN[3] - BATH_WIN[2], sashes=1, cols=1, rows=1), ['wood', 'glass'], 'Y', A / 2, BATH_WIN, 1, 3)
opening('Door_bath', door_mesh(BATH_DOOR[1], BATH_DOOR[3] - BATH_DOOR[2], glazed=False), ['wood', 'glass', 'steel'], 'Y', BATH_X, BATH_DOOR, -1, 4)

# ---------------------------------------------------------------- entrance steps (not in the kit)
step_y0 = -A / 2 - T / 2
for k, top in enumerate([0.15, 0.30, 0.45]):
    depth = 0.30 * (3 - k)
    o = board('Step', 1.1, 0.035, depth, (FRONT_DOOR[0], step_y0 - depth / 2, top - 0.0175), mat='wood_dark')
    part(o, 'steps', (1, k), fly=Vector((0, -1.0, 1.0)))
    for sx in (-0.5, 0.5):
        o = board('Step_post', 0.07, top - 0.035, 0.07, (FRONT_DOOR[0] + sx, step_y0 - depth + 0.05, (top - 0.035) / 2), mat='wood_dark')
        part(o, 'steps', (0, k, sx), fly=Vector((0, -1.0, 1.0)))

# ---------------------------------------------------------------- site: ground, pad, kit packs
ground = make_obj('Ground', lambda bm: add_box(bm, (80, 80, 0.02), (0, 0, -0.01)), ['grass'])
pad = make_obj('Gravel_pad', lambda bm: add_box(bm, (6.4, 7.0, 0.02), (0, -0.4, 0.0), bevel=0.008), ['gravel'])
packs = []
for i in range(2):
    def pack(bm):
        for layer in range(5):   # stacked boards with visible ends
            for k in range(8):
                add_box(bm, (6.0 - (k % 3) * 0.05, 0.145, 0.088), (((k % 3) - 1) * 0.02, -0.525 + k * 0.15, 0.15 + layer * 0.09),
                        mat_index=0, bevel=0.006)
        for x in (-2.4, 0, 2.4):
            add_box(bm, (0.12, 1.2, 0.1), (x, 0, 0.05), mat_index=1)    # skids
            add_box(bm, (0.035, 1.23, 0.48), (x, 0, 0.34), mat_index=2)  # straps
    o = make_obj(f'Kit_pack_{i + 1}', pack, ['wood', 'wood_dark', 'strap'], (-5.9 - i * 1.4, 2.2, 0), (0, 0, math.pi / 2))
    packs.append(o)

# Trees around the plot give the site depth; placed outside the camera path.
M['leaf'] = plain_mat('Leaves', (0.06, 0.13, 0.05), 0.9, noise_scale=8, noise_amt=0.3)
M['bark'] = plain_mat('Bark', (0.12, 0.08, 0.05), 0.9)
for k in range(34):
    ang = random.uniform(0, 2 * math.pi)
    if -0.35 * math.pi < ang - (-math.pi / 2) < 0.5 * math.pi and random.random() < 0.8:
        ang += math.pi   # keep most trees behind the house, away from the camera
    r = random.uniform(15, 30)
    hgt = random.uniform(4.5, 8.5)

    def tree(bm, hgt=hgt):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.16, radius2=0.1, depth=hgt * 0.4,
                              matrix=Matrix.Translation((0, 0, hgt * 0.2)))
        for f in bm.faces:
            f.material_index = 1
        g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=hgt * 0.32,
                                       matrix=Matrix.Translation((0, 0, hgt * 0.68)) @ Matrix.Diagonal((1, 1, 1.25, 1)))
        for f in {f for v in g['verts'] for f in v.link_faces}:
            f.material_index = 0
    make_obj('Tree', tree, ['leaf', 'bark'], (r * math.cos(ang), r * math.sin(ang), 0), (0, 0, random.uniform(0, 6)))

# ---------------------------------------------------------------- workers (timelapse figures)
# Each figure is a posed skeleton skinned by Blender's Skin modifier and subdivided, so bodies
# have natural volumes; faces are then dressed by nearest bone (jeans, vest, sleeves, gloves...).
BONES = [  # joint, parent, rest offset from parent (figure faces -Y)
    ('pelvis', None, (0, 0, 0)), ('spine', 'pelvis', (0, 0, 0.2)), ('chest', 'spine', (0, 0.01, 0.2)),
    ('neck', 'chest', (0, 0.01, 0.17)), ('head', 'neck', (0, 0, 0.09)),
    ('shoulder_L', 'chest', (0.19, 0.02, 0.06)), ('elbow_L', 'shoulder_L', (0.02, 0, -0.28)),
    ('wrist_L', 'elbow_L', (0.0, -0.01, -0.25)), ('hand_L', 'wrist_L', (0, -0.005, -0.08)),
    ('shoulder_R', 'chest', (-0.19, 0.02, 0.06)), ('elbow_R', 'shoulder_R', (-0.02, 0, -0.28)),
    ('wrist_R', 'elbow_R', (0.0, -0.01, -0.25)), ('hand_R', 'wrist_R', (0, -0.005, -0.08)),
    ('hip_L', 'pelvis', (0.095, 0, -0.04)), ('knee_L', 'hip_L', (0, -0.01, -0.43)),
    ('ankle_L', 'knee_L', (0, 0.02, -0.42)), ('toe_L', 'ankle_L', (0, -0.15, -0.05)),
    ('hip_R', 'pelvis', (-0.095, 0, -0.04)), ('knee_R', 'hip_R', (0, -0.01, -0.43)),
    ('ankle_R', 'knee_R', (0, 0.02, -0.42)), ('toe_R', 'ankle_R', (0, -0.15, -0.05)),
]
RADII = {'pelvis': (0.15, 0.11), 'spine': (0.14, 0.1), 'chest': (0.18, 0.115), 'neck': (0.055, 0.055),
         'head': (0.05, 0.05), 'shoulder': (0.06, 0.06), 'elbow': (0.048, 0.048), 'wrist': (0.038, 0.034),
         'hand': (0.045, 0.024), 'hip': (0.085, 0.085), 'knee': (0.062, 0.062), 'ankle': (0.05, 0.05),
         'toe': (0.052, 0.038)}
POSES = {
    'stand': dict(shoulder_L=(0, -0.12, 0), shoulder_R=(0, 0.12, 0), elbow_L=(-0.2, 0, 0), elbow_R=(-0.2, 0, 0)),
    'walk': dict(hip_L=(-0.38, 0, 0), knee_L=(0.12, 0, 0), hip_R=(0.32, 0, 0), knee_R=(0.5, 0, 0),
                 shoulder_L=(0.35, -0.1, 0), shoulder_R=(-0.35, 0.1, 0), elbow_L=(-0.25, 0, 0), elbow_R=(-0.45, 0, 0)),
    'carry': dict(hip_L=(-0.3, 0, 0), knee_L=(0.1, 0, 0), hip_R=(0.28, 0, 0), knee_R=(0.45, 0, 0),
                  shoulder_R=(-2.55, 0.15, 0), elbow_R=(2.3, 0, 0), shoulder_L=(0.25, -0.12, 0), elbow_L=(-0.3, 0, 0)),
    'bend': dict(spine=(-0.75, 0, 0), chest=(-0.35, 0, 0), neck=(0.45, 0, 0), hip_L=(-0.3, 0, 0), hip_R=(-0.3, 0, 0),
                 knee_L=(0.45, 0, 0), knee_R=(0.45, 0, 0), ankle_L=(-0.15, 0, 0), ankle_R=(-0.15, 0, 0),
                 shoulder_L=(1.0, -0.1, 0), shoulder_R=(1.0, 0.1, 0), elbow_L=(-0.3, 0, 0), elbow_R=(-0.3, 0, 0)),
    'crouch': dict(hip_L=(-1.75, -0.15, 0), hip_R=(-1.75, 0.15, 0), knee_L=(2.3, 0, 0), knee_R=(2.3, 0, 0),
                   ankle_L=(-0.55, 0, 0), ankle_R=(-0.55, 0, 0), spine=(-0.35, 0, 0), chest=(-0.15, 0, 0), neck=(0.2, 0, 0),
                   shoulder_L=(-0.95, -0.1, 0), shoulder_R=(-1.1, 0.1, 0), elbow_L=(-0.7, 0, 0), elbow_R=(-0.5, 0, 0)),
    'hammer': dict(shoulder_R=(-2.5, 0.25, 0), elbow_R=(-0.7, 0, 0), shoulder_L=(-0.7, -0.1, 0), elbow_L=(-0.9, 0, 0),
                   hip_L=(-0.15, 0, 0), knee_L=(0.15, 0, 0)),
}
DRESS = {'pelvis': 'pants', 'spine': 'vest', 'chest': 'vest', 'neck': 'skin', 'head': 'skin',
         'shoulder': 'vest', 'elbow': 'sleeve', 'wrist': 'sleeve', 'hand': 'glove',
         'hip': 'pants', 'knee': 'pants', 'ankle': 'pants', 'toe': 'boots'}
SLOTS = ['pants', 'vest', 'sleeve', 'skin', 'helmet', 'glove', 'boots', 'wood', 'steel']
OUTFITS = [  # pants, vest, sleeve, skin, helmet, glove
    ((0.06, 0.09, 0.16), (1.0, 0.33, 0.02), (0.12, 0.13, 0.15), (0.56, 0.37, 0.27), (0.95, 0.95, 0.92), (0.55, 0.47, 0.25)),
    ((0.10, 0.10, 0.09), (0.85, 0.95, 0.05), (0.20, 0.24, 0.30), (0.40, 0.25, 0.17), (0.95, 0.72, 0.05), (0.15, 0.15, 0.15)),
    ((0.14, 0.15, 0.11), (1.0, 0.45, 0.05), (0.42, 0.10, 0.08), (0.62, 0.45, 0.35), (0.95, 0.42, 0.05), (0.55, 0.47, 0.25)),
]
SEG_KIND = lambda name: name.split('_')[0]


def fk(rots):
    pos, acc = {}, {}
    for name, parent, off in BONES:
        local = Euler(rots.get(name, (0, 0, 0))).to_matrix()
        if parent is None:
            pos[name], acc[name] = Vector((0, 0, 0.95)), local
        else:
            pos[name] = pos[parent] + acc[parent] @ Vector(off)
            acc[name] = acc[parent] @ local
    low = min(min(pos['toe_L'].z, pos['toe_R'].z) - 0.038, min(pos['ankle_L'].z, pos['ankle_R'].z) - 0.05)
    for k in pos:
        pos[k] = pos[k] - Vector((0, 0, low))
    return pos, acc


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
    return (a + ab * t - p).length


def human(name, pose, outfit, height_scale):
    pos, acc = fk(POSES[pose])
    names = [b[0] for b in BONES]
    me = bpy.data.meshes.new(name + '_skel')
    me.from_pydata([tuple(pos[n]) for n in names],
                   [(names.index(p), names.index(n)) for n, p, _ in BONES if p], [])
    tmp = bpy.data.objects.new(name + '_skel', me)
    COLL.objects.link(tmp)
    tmp.modifiers.new('Skin', 'SKIN')
    for i, n in enumerate(names):
        sv = me.skin_vertices[0].data[i]
        sv.radius = RADII[SEG_KIND(n)]
        sv.use_root = n == 'pelvis'
    sub = tmp.modifiers.new('Sub', 'SUBSURF')
    sub.levels = sub.render_levels = 2
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    body = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    bpy.data.meshes.remove(me)

    bm = bmesh.new()
    bm.from_mesh(body)
    segs = [(n, pos[p], pos[n]) for n, p, _ in BONES if p]
    ankle_z = min(pos['ankle_L'].z, pos['ankle_R'].z) + 0.07
    for f in bm.faces:
        c = f.calc_center_median()
        n = min(segs, key=lambda s: seg_dist(c, s[1], s[2]))[0]
        kind = DRESS[SEG_KIND(n)]
        if kind == 'pants' and c.z < ankle_z:
            kind = 'boots'
        if SEG_KIND(n) == 'neck' and c.z < pos['neck'].z - 0.06:
            kind = 'vest'
        f.material_index = SLOTS.index(kind)
        f.smooth = True
    # Head, nose, helmet with brim follow the head joint.
    hm = Matrix.Translation(pos['head'] + acc['head'] @ Vector((0, -0.005, 0.07))) @ acc['head'].to_4x4()
    g = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=0.1, matrix=hm @ Matrix.Diagonal((0.88, 0.98, 1.12, 1)))
    gn = bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=0.022, matrix=hm @ Matrix.Translation((0, -0.098, -0.01)))
    for geom, kind in ((g, 'skin'), (gn, 'skin')):
        for f in {f for v in geom['verts'] for f in v.link_faces}:
            f.material_index = SLOTS.index(kind)
            f.smooth = True
    gh = bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=10, radius=0.118, matrix=hm @ Matrix.Translation((0, 0.005, 0.035)))
    bmesh.ops.delete(bm, geom=[v for v in gh['verts'] if (hm.inverted() @ v.co).z < 0.03], context='VERTS')
    gb = bmesh.ops.create_cone(bm, cap_ends=True, segments=18, radius1=0.155, radius2=0.15, depth=0.012,
                               matrix=hm @ Matrix.Translation((0, -0.02, 0.035)))
    helmet_faces = {f for v in gb['verts'] for f in v.link_faces}
    helmet_faces |= {f for f in bm.faces if f.material_index == 0 and (hm.inverted() @ f.calc_center_median()).z > 0.03
                     and (hm.inverted() @ f.calc_center_median()).length < 0.125}
    for f in helmet_faces:
        f.material_index = SLOTS.index('helmet')
        f.smooth = True
    # Props.
    if pose == 'carry':
        add_box(bm, (0.14, 3.2, 0.045), tuple(pos['hand_R'] + Vector((0.02, 0.4, 0.04))), (0.05, 0, 0), mat_index=7, bevel=0.004)
    if pose == 'hammer':
        h = pos['hand_R']
        add_box(bm, (0.03, 0.03, 0.34), tuple(h + acc['hand_R'] @ Vector((0, 0, 0.12))), tuple(acc['hand_R'].to_euler()), mat_index=7)
        add_box(bm, (0.04, 0.13, 0.04), tuple(h + acc['hand_R'] @ Vector((0, 0, 0.28))), tuple(acc['hand_R'].to_euler()), mat_index=8)
    if pose == 'crouch':
        add_box(bm, (0.14, 1.2, 0.045), tuple((pos['hand_L'] + pos['hand_R']) / 2 + Vector((0, -0.1, -0.02))), mat_index=7, bevel=0.004)
    bm.to_mesh(body)
    bm.free()
    body.name = name
    for s in SLOTS:
        body.materials.append(outfit[s])
    obj = bpy.data.objects.new(name, body)
    obj.scale = (height_scale,) * 3
    COLL.objects.link(obj)
    return obj


WORKER_POSES = list(POSES)
WORKERS = []
for w in range(3):
    pal = OUTFITS[w]
    outfit = {
        'pants': plain_mat(f'Pants_{w}', pal[0], 0.85, noise_scale=60, noise_amt=0.15),
        'vest': plain_mat(f'Vest_{w}', pal[1], 0.55),
        'sleeve': plain_mat(f'Sleeve_{w}', pal[2], 0.8),
        'skin': plain_mat(f'Skin_{w}', pal[3], 0.5),
        'helmet': plain_mat(f'Helmet_{w}', pal[4], 0.3),
        'glove': plain_mat(f'Glove_{w}', pal[5], 0.8),
        'boots': M['boots'], 'wood': M['wood'], 'steel': M['steel'],
    }
    poses = {p: human(f'Worker_{w}_{p}', p, outfit, (0.96, 1.03, 0.99)[w]) for p in WORKER_POSES}
    for o in poses.values():
        o.location = (0, 0, -10)
    WORKERS.append(poses)

# ---------------------------------------------------------------- timeline
STAGES = [  # stage, frames, day
    ('foundation', 45, 0), ('frame', 55, 0), ('floor', 55, 0),
    ('walls', 260, 1),
    ('gables', 45, 2), ('purlins', 30, 2), ('roof_boards', 75, 2),
    ('joinery', 50, 3), ('roofing', 70, 3), ('steps', 30, 3),
]
INTRO = 20
HOLD = 100   # camera flies to the photo viewpoint, then holds
FLIGHT = 12
schedule = {}
f = INTRO
for name, dur, day in STAGES:
    schedule[name] = (f, f + dur, day)
    f += dur
BUILD_END = f
FRAME_END = BUILD_END + HOLD
scene.frame_start = 1
scene.frame_end = FRAME_END
scene.render.fps = FPS

for name, (s0, s1, _) in schedule.items():
    group = sorted([p for p in PARTS if p['stage'] == name], key=lambda p: p['key'])
    n = len(group)
    span = max(1, (s1 - s0) - FLIGHT)
    for i, p in enumerate(group):
        start = s0 + round(i * span / max(1, n - 1)) if n > 1 else s0
        p['start'], p['end'] = start, start + FLIGHT
        o = p['obj']
        final_loc = o.location.copy()
        final_rot = o.rotation_euler.copy()
        o.hide_render = True
        o.hide_viewport = True
        o.keyframe_insert('hide_render', frame=max(0, start - 1))
        o.keyframe_insert('hide_viewport', frame=max(0, start - 1))
        o.hide_render = False
        o.hide_viewport = False
        o.keyframe_insert('hide_render', frame=start)
        o.keyframe_insert('hide_viewport', frame=start)
        o.location = final_loc + p['fly']
        o.rotation_euler = (final_rot.x, final_rot.y, final_rot.z + p['spin'])
        o.keyframe_insert('location', frame=start)
        o.keyframe_insert('rotation_euler', frame=start)
        o.location = final_loc
        o.rotation_euler = final_rot
        o.keyframe_insert('location', frame=start + FLIGHT)
        o.keyframe_insert('rotation_euler', frame=start + FLIGHT)
        for fc in fcurves(o):
            for kp in fc.keyframe_points:
                if fc.data_path in ('location', 'rotation_euler') and abs(kp.co.x - start) < 0.5:
                    kp.interpolation = 'CUBIC'
                    kp.easing = 'EASE_OUT'

# Kit packs shrink while the timber goes up, then disappear.
use_from, use_to = schedule['frame'][0], schedule['roof_boards'][1]
for o in packs:
    o.scale = (1, 1, 1)
    o.keyframe_insert('scale', frame=use_from)
    o.scale = (1, 1, 0.04)
    o.keyframe_insert('scale', frame=use_to)
    o.hide_render = False
    o.keyframe_insert('hide_render', frame=use_to)
    o.hide_render = True
    o.keyframe_insert('hide_render', frame=use_to + 1)
    for fc in fcurves(o):
        for kp in fc.keyframe_points:
            kp.interpolation = 'LINEAR'

# Workers jump between spots every few frames, like people in a real timelapse.
JUMP = 3
house_r = A / 2 + OVER_SIDE + 0.5


def active_centre(frame):
    act = [p for p in PARTS if p.get('start', 1e9) <= frame <= p.get('end', -1) + 6]
    if not act:
        return None, None
    c = sum((Vector(p['final']) for p in act), Vector()) / len(act)
    return c, act[0]['stage']


for p in PARTS:
    o = p['obj']
    # final transform = value at the end key
    p['final'] = tuple(o.location)

for fr in range(1, FRAME_END + 1, JUMP):
    centre, stage = active_centre(fr)
    for wi, poses in enumerate(WORKERS):
        chosen = None
        if centre is not None and fr < BUILD_END:
            chosen = random.choice(['stand', 'walk', 'carry', 'carry', 'bend', 'crouch', 'hammer'])
            inside = stage in ('floor', 'walls', 'joinery') and random.random() < 0.45
            if inside:
                lim = A / 2 - 0.45
                pos = Vector((random.uniform(-lim, lim), random.uniform(-lim, BATH_Y - 0.4), Z0 + FLOOR_T))
                if chosen in ('carry', 'walk'):
                    chosen = random.choice(['hammer', 'crouch', 'stand'])
            else:
                ang = math.atan2(centre.y, centre.x) if centre.xy.length > 0.3 else random.uniform(-math.pi, math.pi)
                ang += random.uniform(-0.9, 0.9)
                r = random.uniform(house_r + 0.3, house_r + 2.0)
                pos = Vector((r * math.cos(ang), r * math.sin(ang), 0.0))
                if abs(pos.x - FRONT_DOOR[0]) < 0.8 and pos.y < -A / 2 and pos.y > -A / 2 - 1.3:
                    pos.y -= 1.2
            yaw = math.atan2(centre.y - pos.y, centre.x - pos.x) - math.pi / 2 + random.uniform(-0.5, 0.5)
        for pose, o in poses.items():
            show = pose == chosen
            o.hide_render = not show
            o.keyframe_insert('hide_render', frame=fr)
            if show:
                o.location = pos
                o.rotation_euler = (0, 0, yaw)
                o.keyframe_insert('location', frame=fr)
                o.keyframe_insert('rotation_euler', frame=fr)
for poses in WORKERS:
    for o in poses.values():
        for fc in fcurves(o):
            for kp in fc.keyframe_points:
                kp.interpolation = 'CONSTANT'

# ---------------------------------------------------------------- light: four short days
world = bpy.data.worlds.new('Sky')
try:
    world.use_nodes = True
except Exception:
    pass
wn, wl = world.node_tree.nodes, world.node_tree.links
bg = wn['Background']
tc = wn.new('ShaderNodeTexCoord')
sep = wn.new('ShaderNodeSeparateXYZ')
wl.new(tc.outputs['Generated'], sep.inputs[0])
sky = wn.new('ShaderNodeValToRGB')
sky.color_ramp.elements[0].position = 0.0
sky.color_ramp.elements[0].color = (0.86, 0.88, 0.86, 1)
sky.color_ramp.elements[1].position = 0.25
sky.color_ramp.elements[1].color = (0.30, 0.48, 0.80, 1)
wl.new(sep.outputs['Z'], sky.inputs['Fac'])
wl.new(sky.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.9
scene.world = world

sun_data = bpy.data.lights.new('Sun', 'SUN')
sun_data.energy = 4.2
sun_data.angle = math.radians(2.5)
sun_data.color = (1.0, 0.95, 0.87)
sun = bpy.data.objects.new('Sun', sun_data)
scene.collection.objects.link(sun)


def aim_sun(az_deg, el_deg):
    az, el = math.radians(az_deg), math.radians(el_deg)
    pos = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    sun.rotation_euler = (-pos).to_track_quat('-Z', 'Y').to_euler()


days = {}
for name, (s0, s1, d) in schedule.items():
    a, b = days.get(d, (s0, s1))
    days[d] = (min(a, s0), max(b, s1))
days[0] = (1, days[0][1])
for d, (d0, d1) in sorted(days.items()):
    for k in range(9):
        u = k / 8
        fr = round(d0 + u * (d1 - d0 - 1))
        aim_sun(110 + 140 * u, 14 + 42 * math.sin(math.pi * u))
        sun.keyframe_insert('rotation_euler', frame=fr)
aim_sun(232, 32)
sun.keyframe_insert('rotation_euler', frame=BUILD_END)
aim_sun(236, 16)
sun.keyframe_insert('rotation_euler', frame=BUILD_END + 80)
sun_data.keyframe_insert('energy', frame=BUILD_END)
sun_data.keyframe_insert('color', frame=BUILD_END)
sun_data.energy = 4.6
sun_data.color = (1.0, 0.80, 0.60)
sun_data.keyframe_insert('energy', frame=BUILD_END + 80)
sun_data.keyframe_insert('color', frame=BUILD_END + 80)
bg.inputs['Strength'].keyframe_insert('default_value', frame=BUILD_END)
bg.inputs['Strength'].default_value = 0.55
bg.inputs['Strength'].keyframe_insert('default_value', frame=BUILD_END + 80)
for fc in fcurves(sun):
    for kp in fc.keyframe_points:
        kp.interpolation = 'LINEAR'

# ---------------------------------------------------------------- camera
# Orbit during the build, then fly to the viewpoint recovered from naina-scene.webp
# (fit_camera.py -> camera_match.json): level 45 mm camera with vertical lens shift.
MATCH = json.loads((HERE / 'camera_match.json').read_text(encoding='utf-8'))
PHOTO_W, PHOTO_H = MATCH['image']
CROP_Y0 = 110                                  # 16:9 crop of the 3:2 photo: rows 110..954
CROP_H = round(PHOTO_W * 9 / 16)
MATCH_SHIFT_Y = (MATCH['principal_y_px'] - CROP_Y0 - CROP_H / 2) / PHOTO_W
ARRIVE = BUILD_END + 80

cam_data = bpy.data.cameras.new('Camera')
cam_data.sensor_fit = 'HORIZONTAL'
cam_data.sensor_width = 36
cam = bpy.data.objects.new('Camera', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
target = Vector((-0.9, 0.0, 1.25))
R, H = 12.2, 5.2
prev = None


def key_cam(fr, loc, rot, lens, shift):
    cam.location = loc
    cam.rotation_euler = rot
    cam_data.lens = lens
    cam_data.shift_y = shift
    cam.keyframe_insert('location', frame=fr)
    cam.keyframe_insert('rotation_euler', frame=fr)
    cam_data.keyframe_insert('lens', frame=fr)
    cam_data.keyframe_insert('shift_y', frame=fr)


def look(loc, at):
    global prev
    q = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y')
    e = q.to_euler('XYZ', prev) if prev else q.to_euler('XYZ')
    prev = e
    return e


for k in range(0, 37):
    u = k / 36
    fr = round(1 + u * (BUILD_END - 1))
    ang = math.radians(-38 + 46 * u)
    loc = Vector((target.x + R * math.sin(ang), -R * math.cos(ang), H - 0.6 * u))
    key_cam(fr, loc, look(loc, target), 30, 0.0)
end_loc = Vector(MATCH['location'])
end_rot = Euler(MATCH['rotation_euler'])
mid_loc = (Vector(cam.location) + end_loc) / 2 + Vector((1.5, -1.0, 0.4))
mid_rot = look(mid_loc, target.lerp(Vector((0.4, 0, 1.4)), 0.5))
key_cam((BUILD_END + ARRIVE) // 2, mid_loc, mid_rot, 38, MATCH_SHIFT_Y * 0.5)
e = end_rot.copy()
e.make_compatible(prev)
key_cam(ARRIVE, end_loc, e, MATCH['lens_mm_36'], MATCH_SHIFT_Y)
for obj in (cam, cam_data):
    for fc in fcurves(obj):
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'
            kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'

# ---------------------------------------------------------------- render settings
w, h = (int(v) for v in ARGS.res.split('x'))
scene.render.resolution_x, scene.render.resolution_y = w, h
scene.render.resolution_percentage = 100
scene.render.engine = 'BLENDER_EEVEE'
scene.eevee.taa_render_samples = ARGS.samples
for attr, val in (('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8)):
    if hasattr(scene.eevee, attr):
        setattr(scene.eevee, attr, val)
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'

out = Path(ARGS.out)
if not out.is_absolute():
    out = HERE / out
out.mkdir(parents=True, exist_ok=True)

manifest = {
    'model': 'Naina 5x5', 'fps': FPS, 'frames': FRAME_END, 'build_end': BUILD_END,
    'stages': [{'stage': n, 'start': schedule[n][0], 'end': schedule[n][1], 'day': schedule[n][2] + 1,
                'parts': sum(1 for p in PARTS if p['stage'] == n),
                'in_kit': n not in ('foundation', 'roofing', 'steps')} for n, *_ in STAGES],
    'parts_total': len(PARTS),
}
(HERE / 'timeline.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding='utf-8')
print('PARTS', len(PARTS), 'FRAMES', FRAME_END, flush=True)

if ARGS.mode == 'plate':
    # Final frame without the 3D site: house, its shadow on a holdout ground, transparent film.
    scene.frame_set(FRAME_END)
    for o in list(COLL.objects):
        if o.name.startswith(('Ground', 'Gravel_pad', 'Tree', 'Kit_pack', 'Worker')):
            o.hide_render = True
            if o.animation_data:
                o.animation_data_clear()
            o.hide_render = True
    catcher_mat, n, l, bsdf = node_mat('Shadow_catcher')
    n.remove(bsdf)
    outp = n['Material Output']
    diff = n.new('ShaderNodeBsdfDiffuse')
    s2r = n.new('ShaderNodeShaderToRGB')
    bw = n.new('ShaderNodeRGBToBW')
    rng = n.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value = 0.45
    rng.inputs['From Max'].default_value = 1.3
    rng.inputs['To Min'].default_value = 0.72
    rng.inputs['To Max'].default_value = 0.0
    hold = n.new('ShaderNodeHoldout')
    dark = n.new('ShaderNodeEmission')
    dark.inputs['Color'].default_value = (0.03, 0.025, 0.02, 1)
    dark.inputs['Strength'].default_value = 1.0
    mix = n.new('ShaderNodeMixShader')
    l.new(diff.outputs[0], s2r.inputs[0])
    l.new(s2r.outputs['Color'], bw.inputs[0])
    l.new(bw.outputs[0], rng.inputs['Value'])
    l.new(rng.outputs[0], mix.inputs[0])
    l.new(hold.outputs[0], mix.inputs[1])
    l.new(dark.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], outp.inputs['Surface'])
    catcher = make_obj('Photo_ground', lambda bm: add_box(bm, (40, 40, 0.01), (0, 0, -0.005)), [], (0, 0, Z0 - 0.012))
    catcher.data.materials.append(catcher_mat)
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(out / 'plate_house.png')
    bpy.ops.render.render(write_still=True)
    print('PLATE', scene.render.filepath, flush=True)
elif ARGS.mode == 'web':
    # Web export: every part at its final place with its flight as extras, plus camera and sun per frame.
    scene.frame_set(FRAME_END)
    for p in PARTS:
        o = p['obj']
        o['start'], o['end'], o['spin'] = int(p['start']), int(p['end']), float(p['spin'])
        o['fly'] = [float(c) for c in p['fly']]
        o['stage'] = p['stage']
    for o in packs:
        o['shrink'] = [int(use_from), int(use_to)]
    for o in [p['obj'] for p in PARTS] + packs:
        mw = o.matrix_world.copy()
        o.animation_data_clear()
        o.matrix_world = mw
        o.scale = (1, 1, 1)
        o.hide_render = o.hide_viewport = False
    bpy.context.view_layer.update()
    keep = {p['obj'] for p in PARTS} | set(packs)
    keep |= {o for o in COLL.objects if o.name.startswith(('Ground', 'Gravel_pad', 'Tree'))}
    bpy.ops.object.select_all(action='DESELECT')
    for o in COLL.objects:
        o.hide_viewport = False
        o.hide_set(False)
        o.select_set(o in keep)
    print('SELECTED', len(bpy.context.selected_objects), flush=True)
    web = HERE / 'page'
    bpy.ops.export_scene.gltf(filepath=str(web / 'naina.glb'), export_format='GLB', use_selection=True,
                              export_extras=True, export_animations=False, export_yup=True,
                              export_cameras=False, export_lights=False, export_materials='EXPORT')
    frames = []
    for fr in range(1, FRAME_END + 1):
        scene.frame_set(fr)
        cm, sm = cam.matrix_world, sun.matrix_world
        fwd = cm.to_3x3() @ Vector((0, 0, -1))
        up = cm.to_3x3() @ Vector((0, 1, 0))
        sd = sm.to_3x3() @ Vector((0, 0, -1))
        frames.append([round(v, 4) for v in (*cm.translation, *fwd, *up)] +
                      [round(cam_data.lens, 3), round(cam_data.shift_y, 5)] +
                      [round(v, 4) for v in sd] + [round(sun_data.energy, 3)] +
                      [round(c, 3) for c in sun_data.color] + [round(bg.inputs['Strength'].default_value, 3)])
    meta = {'fps': FPS, 'build_end': BUILD_END, 'frame_end': FRAME_END, 'flight': FLIGHT,
            'fields': 'cam xyz, fwd xyz, up xyz, lens, shift_y, sun dir xyz, sun energy, sun rgb, sky strength (Blender Z-up)',
            'frames': frames}
    (web / 'naina-frames.json').write_text(json.dumps(meta, separators=(',', ':')), encoding='utf-8')
    print('WEB', len(frames), flush=True)
elif ARGS.mode == 'build':
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'naina_timelapse.blend'))
elif ARGS.mode == 'stills':
    for fr in [int(x) for x in ARGS.frames.split(',')]:
        scene.frame_set(min(fr, FRAME_END))
        scene.render.filepath = str(out / f'still_{fr:04d}.png')
        bpy.ops.render.render(write_still=True)
        print('STILL', fr, flush=True)
else:
    scene.frame_start = ARGS.start or 1
    scene.frame_end = ARGS.end or FRAME_END
    scene.frame_step = ARGS.step
    scene.render.filepath = str(out / 'frame_')
    scene.render.use_overwrite = False
    scene.render.use_placeholder = True
    bpy.ops.render.render(animation=True)
    print('ANIM_DONE', flush=True)
