"""Export the verified cabin meshes as self-contained glTF assets, preserving stages.
Only temporary in-memory copies change; the source .blend files stay untouched.
"""
import math
import json
from pathlib import Path
import bpy
from mathutils import Matrix

root=Path(__file__).resolve().parents[3]
stages=['Foundation','Floor','Wall_Back','Wall_Left','Wall_Right','Wall_Front','Joinery','Roof_Frame','Roof_Left','Roof_Right']
for model_id in ['diogu','elza','naina']:
    source=root/'models'/'cabins'/model_id/'renders'/'iter_04'/'model.blend'
    bpy.ops.wm.open_mainfile(filepath=str(source),use_scripts=False)
    output=root/'landing-variants'/'dist'/'assets'/'assembly-3d'/model_id
    output.mkdir(parents=True,exist_ok=True)
    # A small tileable pine grain texture replaces the Blender-only procedural nodes.
    image=bpy.data.images.new('Pine_grain_web',width=256,height=256)
    pixels=[]
    for y in range(256):
        v=y/256
        for x in range(256):
            u=x/256
            grain=math.sin(2*math.pi*(v*31+.6*math.sin(2*math.pi*u)+.22*math.sin(4*math.pi*u)))
            fine=math.sin(2*math.pi*(v*73+.3*math.sin(2*math.pi*u)))
            value=1+.055*grain+.018*fine
            pixels.extend([.72*value,.61*value,.45*value,1])
    image.pixels=pixels
    image.filepath_raw=str(output/'pine-grain.png');image.file_format='PNG';image.save()
    (output/'pine-grain.png.json').write_text(json.dumps({'type':'Procedural pine material texture','author':'GHGE model generator','source':'models/cabins/shared/export_web.py','method':'Tileable analytic wood grain for real-time glTF material; no catalogue photo sampled.'},indent=2),encoding='utf-8')
    for mat in bpy.data.materials:
        if not mat.use_nodes:continue
        nodes=mat.node_tree.nodes;nodes.clear()
        surface=nodes.new('ShaderNodeBsdfPrincipled');end=nodes.new('ShaderNodeOutputMaterial')
        mat.node_tree.links.new(surface.outputs['BSDF'],end.inputs['Surface'])
        surface.inputs['Roughness'].default_value=.65
        if mat.name.startswith('Pine_'):
            tex=nodes.new('ShaderNodeTexImage');tex.image=image
            mat.node_tree.links.new(tex.outputs['Color'],surface.inputs['Base Color'])
        else:
            colors={'Graphite':(.095,.12,.13),'Concrete':(.42,.44,.40),'Blackened':(.025,.033,.031),'Glazing':(.18,.30,.34),'Treated':(.18,.12,.065)}
            color=next((c for key,c in colors.items() if key in mat.name),(.5,.4,.3))
            surface.inputs['Base Color'].default_value=(*color,1)
            if 'Graphite' in mat.name:surface.inputs['Metallic'].default_value=.25;surface.inputs['Roughness'].default_value=.5
            if 'Glazing' in mat.name:surface.inputs['Metallic'].default_value=.25;surface.inputs['Roughness'].default_value=.22
    bpy.ops.object.select_all(action='DESELECT')
    report=[]
    for name in stages:
        obj=bpy.data.objects[name];obj.hide_render=False;obj.hide_set(False)
        obj.data.transform(obj.matrix_world);obj.matrix_world=Matrix.Identity(4)
        uv=obj.data.uv_layers.active or obj.data.uv_layers.new(name='WebUV')
        for poly in obj.data.polygons:
            mat=obj.material_slots[poly.material_index].material
            axis=mat.name[-1] if mat and mat.name.startswith('Pine_') else 'X'
            for li in poly.loop_indices:
                p=obj.data.vertices[obj.data.loops[li].vertex_index].co
                if axis=='Y':coords=(p.y*.45,p.z*4 if abs(poly.normal.z)<.7 else p.x*4)
                elif axis=='Z':coords=(p.z*.45,p.x*4 if abs(poly.normal.x)<.7 else p.y*4)
                else:coords=(p.x*.45,p.z*4 if abs(poly.normal.z)<.7 else p.y*4)
                uv.data[li].uv=coords
        obj.select_set(True);obj['assembly_stage']=stages.index(name)
        report.append({'name':name,'vertices':len(obj.data.vertices),'polygons':len(obj.data.polygons)})
    bpy.context.view_layer.objects.active=bpy.data.objects[stages[0]]
    bpy.ops.export_scene.gltf(filepath=str(output/'cabin.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True)
    (output/'cabin.glb.json').write_text(json.dumps({'model':model_id,'source':str(source),'format':'glTF2 GLB','units':'metres','up':'Y','front':'+Z','stages':report,'geometry':'Same numerically checked Blender meshes; world transforms baked; only web materials/UV adapted.'},indent=2),encoding='utf-8')
    print('WEB_MODEL_READY',model_id,(output/'cabin.glb').stat().st_size,flush=True)
