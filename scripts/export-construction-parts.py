"""Preserve catalogue meshes, expose their existing disconnected boards as parts.

Run with Blender -b --factory-startup -P scripts/export-construction-parts.py.
No source .blend or quiz assets are modified. Runtime assets are self-contained.
"""
import json
from collections import Counter
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]


def bounds(objects):
    bpy.context.view_layer.update()
    points = [o.matrix_world @ v.co for o in objects for v in o.data.vertices]
    return [[min(p[i] for p in points) for i in range(3)],
            [max(p[i] for p in points) for i in range(3)]]


def export_selection(path, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.hide_set(False)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                              export_extras=True, export_animations=False,
                              export_cameras=False, export_lights=False, export_yup=True)


for model in ['diogu', 'elza']:
    directory = ROOT / 'dist' / 'assets' / 'assembly-3d' / model
    # Use the verified editable Blender source. glTF vertex seams can disconnect
    # individual faces, and welding them can instead connect touching boards.
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'source-models/cabins' / model / 'source.blend'), use_scripts=False)
    source = [o for o in bpy.data.collections['Cabin'].objects if o.type == 'MESH']
    before = bounds(source)
    original_vertices = sum(len(o.data.vertices) for o in source)
    original_area = sum(p.area for o in source for p in o.data.polygons)
    pieces = []
    for obj in source:
        group = obj.name.split('.')[0]
        if group not in ['Foundation', 'Floor', 'Wall_Back', 'Wall_Left', 'Wall_Right',
                         'Wall_Front', 'Joinery', 'Roof_Frame', 'Roof_Left', 'Roof_Right']:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        # Bake the imported transform before splitting; retain exactly the same shape.
        obj.data.transform(obj.matrix_world)
        obj.matrix_world = Matrix.Identity(4)
        obj.parent = None
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.separate(type='LOOSE')
        bpy.ops.object.mode_set(mode='OBJECT')
        separated = list(bpy.context.selected_objects)
        bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
        for item in separated:
            item['source_group'] = group
            names = [m.name for m in item.data.materials if m]
            used = {item.data.materials[p.material_index].name for p in item.data.polygons}
            bb = bounds([item])
            min_z, centre_z = bb[0][2], (bb[0][2] + bb[1][2]) / 2
            eave = 2.1 if model == 'elza' else 2.0
            if group == 'Foundation':
                stage = 'foundation' if any('Concrete' in name for name in used) else 'frame'
            elif group == 'Floor': stage = 'floor'
            elif group.startswith('Wall_'): stage = 'gables' if min_z >= eave + .255 else 'walls'
            elif group == 'Joinery': stage = 'joinery'
            elif group == 'Roof_Frame': stage = 'purlins'
            else: stage = 'roofing' if any('Graphite' in name for name in used) else 'roof_boards'
            item['stage'] = stage
            item['model'] = model
            # Remove former group-level timing; each existing board gets its own slot.
            if 'assembly_stage' in item: del item['assembly_stage']
            pieces.append(item)
    schedule = {'foundation': (20, 65), 'frame': (65, 120), 'floor': (120, 175),
                'walls': (175, 435), 'gables': (435, 480), 'purlins': (480, 510),
                'roof_boards': (510, 585), 'joinery': (585, 635), 'roofing': (635, 705)}
    for stage, (start, end) in schedule.items():
        ordered = sorted((o for o in pieces if o['stage'] == stage),
                         key=lambda o: (round(o.location.z, 3), o['source_group'], o.location.x, o.location.y))
        for index, obj in enumerate(ordered):
            span = min(15, (end - start) * .45)
            obj['start'] = start + (end - start - span) * index / max(1, len(ordered) - 1)
            obj['end'] = obj['start'] + span
            obj['fly'] = [float((index % 3 - 1) * .35), -.5, 1.5 if stage != 'roofing' else 2.2]
            obj['spin'] = float((index % 3 - 1) * .12)
            obj.name = f'{stage}_{index:03d}'
    after = bounds(pieces)
    vertices = sum(len(o.data.vertices) for o in pieces)
    drift = max(abs(before[b][axis] - after[b][axis]) for b in range(2) for axis in range(3))
    assert drift < 1e-5, f'{model}: geometry bounds changed: {drift}'
    area = sum(p.area for o in pieces for p in o.data.polygons)
    assert abs(area - original_area) < .001, f'{model}: surfaces changed'
    assert len(pieces) > 150, f'{model}: boards were not separated'
    output = directory / 'construction.glb'
    export_selection(output, pieces)
    report = dict(model=model, source=f'source-models/cabins/{model}/source.blend', method='Loose existing mesh islands; original surfaces and dimensions preserved',
                  parts=len(pieces), stages=dict(Counter(o['stage'] for o in pieces)),
                  before=before, after=after, boundsDrift=drift, originalVertices=original_vertices,
                  vertices=vertices, originalArea=original_area, area=area,
                  people=0, generator='scripts/export-construction-parts.py')
    output.with_suffix('.glb.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print('CONSTRUCTION_PARTS', json.dumps(report), flush=True)

# The plot is the original quiz geometry, isolated without copying its house or packs.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / 'dist/assets/naina-race/naina.glb'))
site = [o for o in bpy.context.scene.objects if o.name.startswith(('Ground', 'Gravel_pad', 'Tree'))]
assert len(site) >= 36
export_selection(ROOT / 'dist/assets/assembly-3d/site.glb', site)
print('SITE_EXPORTED', len(site), flush=True)
