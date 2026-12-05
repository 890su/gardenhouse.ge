"""Render exact 3D assembly states from a fixed camera, not cropped photographs."""
import argparse
import json
import math
from pathlib import Path
import bpy
from mathutils import Vector

ap=argparse.ArgumentParser();ap.add_argument('--out',required=True);ap.add_argument('--frames',type=int,default=6);ap.add_argument('--size',type=int,default=800);ap.add_argument('--preview',action='store_true');ap.add_argument('--engine',default='CYCLES')
a=ap.parse_args();out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.render.engine=a.engine
if a.engine=='CYCLES':
    scene.cycles.samples=12;scene.cycles.use_denoising=True
    # This workstation's installed driver cannot load Blender 5.1 CUDA kernels.
    # CPU rendering is deterministic and does not change the user's GPU setup.
    scene.cycles.device='CPU';scene.render.use_persistent_data=True
if hasattr(scene,'eevee'):
    scene.eevee.taa_render_samples=12
scene.render.resolution_x=a.size;scene.render.resolution_y=round(a.size*.75);scene.render.resolution_percentage=100
scene.render.film_transparent=False;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=15
# One static studio ground receives the real shadows of every construction state.
import modelkit as mk
ground=mk.box('_AssemblyGround',(200,200,.02),(0,0,-.015))
ground.data.materials.append(mk.material('_Ground',(.80,.83,.77),roughness=.85,variation=0,bump=0))
stages=['Foundation','Floor','Wall_Back','Wall_Left','Wall_Right','Wall_Front','Joinery','Roof_Frame','Roof_Left','Roof_Right']
objs=[bpy.data.objects.get(name) for name in stages];objs=[obj for obj in objs if obj]
originals={obj.name:obj.matrix_world.copy() for obj in objs}
records=[]
def render(name):
    scene.render.filepath=str(out/name);bpy.ops.render.render(write_still=True)
if a.preview:
    render('complete.png')
else:
    for obj in objs:obj.hide_render=True
    render('frame-000.png');records.append({'file':'frame-000.png','stage':0,'part':'empty'})
    index=1
    # Each step includes real intermediate translations in 3D space. Correct occlusion,
    # parallax, contact shadows and interior visibility are computed by the renderer.
    for stage,obj in enumerate(objs):
        obj.hide_render=False
        for step in range(a.frames):
            u=(step+1)/a.frames
            offset=(1-u)**2
            obj.matrix_world=originals[obj.name].copy()
            shift=Vector((0,0,1.2*offset))
            if obj.name=='Wall_Left':shift.x=-1.1*offset
            if obj.name=='Wall_Right':shift.x=1.1*offset
            if obj.name=='Wall_Front':shift.y=-.8*offset
            if obj.name=='Wall_Back':shift.y=.8*offset
            if obj.name.startswith('Roof_'):shift.z=1.65*offset
            obj.location+=shift
            render(f'frame-{index:03d}.png')
            records.append({'file':f'frame-{index:03d}.png','stage':stage,'part':obj.name,'progress':u});index+=1
        obj.matrix_world=originals[obj.name].copy()
    render('complete.png')
    # Actual cutaway: same scene/camera, both roof halves and structure removed.
    for obj in objs:
        if obj.name.startswith('Roof_'):obj.hide_render=True
    render('cutaway.png')
    for obj in objs:obj.hide_render=False;obj.matrix_world=originals[obj.name]
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'assembly.blend'))
    manifest={'model':scene.get('model_id'),'width':scene.render.resolution_x,'height':scene.render.resolution_y,'frames':records,'complete':'complete.png','cutaway':'cutaway.png','renderer':'Blender 5.1 '+a.engine,'camera':'fixed orthographic','fps':12}
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print('ASSEMBLY_RENDERED',scene.get('model_id'),str(out),flush=True)
