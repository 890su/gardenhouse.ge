"""Parametric, measured catalogue cabin geometry. Blender 5.1, Z up/front -Y."""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
import modelkit as mk

CONFIGS = {
    'diogu': dict(w=5.0, d=4.0, eave=2.0, ridge=2.6, wall=.044, terrace=0, window=1.38, door=.85, door_x=1.25, window_x=-.95),
    'elza': dict(w=3.8, d=4.8, eave=2.1, ridge=2.6, wall=.044, terrace=1.2, window=.70, door=.85, door_x=.85, window_x=-.65),
    'naina': dict(w=5.0, d=5.0, eave=2.0, ridge=2.6, wall=.044, terrace=0, window=1.38, door=.85, door_x=-1.25, window_x=.75),
}
STAGES = ['Foundation', 'Floor', 'Wall_Back', 'Wall_Left', 'Wall_Right', 'Wall_Front', 'Joinery', 'Roof_Frame', 'Roof_Left', 'Roof_Right']

def build_cabin(model_id):
    c=CONFIGS[model_id]
    w,d,h,r,t=c['w'],c['d'],c['eave'],c['ridge'],c['wall']
    terrace=c['terrace']; base=.24; floor=.02; z0=base+floor
    outer_w=3.688 if model_id=='elza' else w-.2
    outer_d=4.506 if model_id=='elza' else d-.2
    wall_x=(outer_w-t)/2; back_y=(outer_d-t)/2
    front_y=-(outer_d-t)/2+terrace; front_outer=front_y-t/2
    body_depth=back_y-front_y
    coll=mk.collection('Cabin'); stage_objs={name:[] for name in STAGES}
    woods={axis:mk.wood('Pine_'+axis,light=(.57,.37,.19),dark=(.46,.27,.12),roughness=.57,grain_axis=axis,bump=.025) for axis in 'XYZ'}
    roof_mat=mk.material('Graphite_standing_seam',(.075,.095,.105),roughness=.38,metallic=.5,variation=.12,bump=.08)
    concrete=mk.material('Concrete',(.38,.40,.37),roughness=.86,variation=.24,bump=.22)
    black=mk.material('Blackened_steel',(.025,.033,.031),roughness=.4,metallic=.6,variation=.08,bump=.04)
    glass=mk.material('Glazing',(.16,.27,.29),roughness=.16,metallic=.3,variation=.05,bump=0,coat=.5)
    base_wood=mk.material('Treated_timber',(.13,.095,.052),roughness=.8,variation=.2,bump=.12)

    def material_for(axis='X'): return woods[axis]
    def box(name, size, loc, stage, mat=None, bevel=.0015, rotation=(0,0,0)):
        obj=mk.box(name,size,loc,rotation=rotation,coll=coll)
        if mat: obj.data.materials.append(mat)
        else: obj.data.materials.append(material_for('XYZ'[max(range(3),key=lambda i:size[i])]))
        if bevel: mk.finish(obj,bevel=bevel,segments=2,weighted_normals=False)
        stage_objs[stage].append(obj);return obj
    def beam(name,a,b,width,depth,stage,mat=None):
        av,bv=Vector(a),Vector(b);delta=bv-av
        obj=box(name,(width,depth,delta.length),(av+bv)/2,stage,mat=mat,bevel=.002)
        obj.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return obj
    # One low slab plus timber bearers make the load path explicit in the section.
    box('Slab',(outer_w+.08,outer_d+.08,.14),(0,0,.07),'Foundation',concrete,.008)
    for y in [-outer_d/2+.1,0,outer_d/2-.1]:
        box('Bearer',(outer_w,.10,.10),(0,y,.19),'Foundation',base_wood,.002)
    for x in [-outer_w/2+.09,outer_w/2-.09]:
        box('Rim',(.12,outer_d,.1),(x,0,.19),'Foundation',base_wood,.002)
    count=round(outer_w/.12); board_w=outer_w/count
    for index in range(count):
        box('Floor_board',(board_w-.001,outer_d,.022),(-outer_w/2+(index+.5)*board_w,0,z0-.01),'Floor',bevel=.0006)
    # True openings: split each horizontal timber course around aperture intervals.
    front_open=[(c['window_x']-c['window']/2,c['window_x']+c['window']/2,.73,1.78),
                (c['door_x']-c['door']/2,c['door_x']+c['door']/2,0,1.92)]
    side_open=[] if model_id=='elza' else [(-.55,.83,.73,1.78)]
    if model_id=='naina': side_open=[(1.05,1.55,1.20,1.70)]
    pitch=.135; rows=math.ceil(h/pitch); pitch=h/rows
    def segments(length,openings,zlo,zhi):
        intervals=[(-length/2,length/2)]
        for a,b,lo,hi in openings:
            if zhi<=lo or zlo>=hi: continue
            cuts=[]
            for left,right in intervals:
                if b<=left or a>=right: cuts.append((left,right))
                else:
                    if a>left: cuts.append((left,a))
                    if b<right: cuts.append((b,right))
            intervals=cuts
        return intervals
    # Timbers are cut precisely at sill/head heights as well as course boundaries.
    zcuts=sorted(set([round(i*pitch,6) for i in range(rows+1)]+[.73,1.78,1.92]))
    zcuts=[z for z in zcuts if z<=h]
    for stage,y,opens in [('Wall_Front',front_y,front_open),('Wall_Back',back_y,[])]:
        for lo,hi in zip(zcuts,zcuts[1:]):
            for left,right in segments(w,opens,lo,hi):
                if right-left>.002: box(stage+'_course',(right-left,t,hi-lo),((right+left)/2,y,z0+(hi+lo)/2),stage,bevel=.0025)
        # A horizontal-board gable with genuinely sloped upper edges, not a floating triangle.
        z=h
        while z<r-.001:
            zh=min(z+pitch,r);xl=(w/2-.1)*(1-(z-h)/(r-h));xt=(w/2-.1)*(1-(zh-h)/(r-h))
            if xt<.001: xt=.001
            pts=[(-xl,y-t/2,z0+z),(xl,y-t/2,z0+z),(xt,y-t/2,z0+zh),(-xt,y-t/2,z0+zh),
                 (-xl,y+t/2,z0+z),(xl,y+t/2,z0+z),(xt,y+t/2,z0+zh),(-xt,y+t/2,z0+zh)]
            obj=mk.mesh_from_data(stage+'_gable',pts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],coll=coll)
            obj.data.materials.append(woods['X']);mk.finish(obj,bevel=.0007,segments=2,weighted_normals=False);stage_objs[stage].append(obj);z=zh
    left_open=[(.1,1.48,.73,1.78)] if model_id=='naina' else []
    for stage,x,opens in [('Wall_Left',-wall_x,left_open),('Wall_Right',wall_x,side_open)]:
        for lo,hi in zip(zcuts,zcuts[1:]):
            shifted=[(a,b,l,u) for a,b,l,u in opens]
            for left,right in segments(d-terrace,shifted,lo,hi):
                centre_y=terrace/2+(left+right)/2
                box(stage+'_course',(t,right-left,hi-lo),(x,centre_y,z0+(hi+lo)/2),stage,bevel=.0025)
    # Window/door frames and mullions are dimensional joinery, not decals.
    def aperture(cx,cy,z,width,height,side=False,door=False):
        label='Door' if door else 'Window';s='Joinery';v=.055;depth=.09
        def part(n,ww,hh,u,vv,mat=None):
            part_depth=.012 if n=='_glass' else depth
            if side: return box(label+n,(part_depth,ww,hh),(cx,cy+u,z+vv),s,mat=mat)
            return box(label+n,(ww,part_depth,hh),(cx+u,cy,z+vv),s,mat=mat)
        for sign in [-1,1]:part('_jamb',v,height+.07,sign*(width/2-.018),height/2)
        for zz in [-.005,height+.005]:part('_rail',width+.07,v,0,zz)
        if door:
            for i in range(7):part('_panel',width/7-.003,.77,-width/2+(i+.5)*width/7,.405)
            part('_lockrail',width,.08,0,.83)
            part('_glass',width-.10,height-.94,0,(height+.9)/2,glass)
            part('_mullion',.027,height-.91,0,(height+.9)/2)
            part('_cross',width-.1,.027,0,1.35)
            part('_handle',.025,.16,-width*.30,1.0,black)
        else:
            part('_glass',width-.07,height-.05,0,height/2,glass)
            part('_mullion',.037,height,0,height/2)
            part('_cross',width,.028,0,height/2)
            part('_sill',width+.14,.04,0,-.045)
        # Side placement can overhang the wall by a few mm, normal frame rebate.
    aperture(c['window_x'],front_y-.014,z0+.73,c['window'],1.05)
    aperture(c['door_x'],front_y-.014,z0,c['door'],1.92,door=True)
    if model_id=='diogu': aperture(wall_x+.014,.14,z0+.73,1.38,1.05,side=True)
    if model_id=='naina':
        aperture(wall_x+.014,1.30,z0+1.2,.5,.5,side=True)
        aperture(-wall_x-.014,.79,z0+.73,1.38,1.05,side=True)
        # Bathroom partition, joining the back and right walls.
        box('Bathroom_partition',(.044,1.82,h),(wall_x-1.6,back_y-.9,z0+h/2),'Wall_Back')
        py=back_y-1.8
        for width,cx in [(.42,wall_x-1.39),(.42,wall_x-.21)]: box('Bathroom_front',(width,.044,h),(cx,py,z0+h/2),'Wall_Back')
        box('Bathroom_lintel',(.8,.044,.18),(wall_x-.8,py,z0+h-.09),'Wall_Back')
        aperture(wall_x-.8,py,z0,.7,1.82,door=True)
    if terrace:
        # Integrated front rail, bench and side returns seen in the manufacturer drawing.
        py=-outer_d/2+.08
        for x in [-wall_x,wall_x,c['door_x']-.65]:box('Porch_post',(.09,.09,.92),(x,py,z0+.46),'Wall_Front')
        for z in [.12,.42,.80]:
            box('Porch_front_rail',(outer_w-1.0,.055,.12),(-.42,py,z0+z),'Wall_Front')
            for x in [-wall_x,wall_x]:box('Porch_side_rail',(.055,terrace,.12),(x,-outer_d/2+terrace/2,z0+z),'Wall_Front')
        box('Bench',(1.9,.37,.045),(-.6,py+.24,z0+.44),'Wall_Front')
        for x in [-1.4,.15]:box('Bench_leg',(.065,.25,.44),(x,py+.24,z0+.22),'Wall_Front')
    # Gable roof: one ridge along Y, equal pitches, exact meeting point x=0.
    slope=(r-h)/(outer_w/2);angle=math.atan(slope);over=.25
    roof_half=w/2+over;edge_z=z0+r-slope*roof_half
    roof_y0=-d/2-over;roof_y1=d/2+over
    beam('Ridge',(0,roof_y0,z0+r-.07),(0,roof_y1,z0+r-.07),.09,.12,'Roof_Frame')
    for y in [front_y,back_y,0]+([-outer_d/2] if terrace else []):
        for sign in [-1,1]:beam('Rafter',(0,y,z0+r-.055),(sign*roof_half,y,edge_z-.055),.07,.10,'Roof_Frame')
    for sign,stage in [(-1,'Roof_Left'),(1,'Roof_Right')]:
        length=roof_half/math.cos(angle)
        panel=box(stage+'_deck',(length,roof_y1-roof_y0,.035),(sign*roof_half/2,0,(z0+r+edge_z)/2+.02),stage,roof_mat,.002,rotation=(0,sign*math.degrees(angle),0))
        # Separate standing seams follow each slope downhill; Y spacing is uniform.
        for i in range(round((roof_y1-roof_y0)/.32)+1):
            y=roof_y0+i*(roof_y1-roof_y0)/round((roof_y1-roof_y0)/.32)
            beam('Standing_seam',(0,y,z0+r+.045),(sign*roof_half,y,edge_z+.045),.015,.015,stage,roof_mat)
        for y in [roof_y0,roof_y1]:beam('Fascia',(0,y,z0+r),(sign*roof_half,y,edge_z),.055,.15,stage)
        beam('Eave_fascia',(sign*roof_half,roof_y0,edge_z-.025),(sign*roof_half,roof_y1,edge_z-.025),.045,.13,stage)
    # Merge each assembly stage into one named object; preserve material slots and real geometry.
    for name,objects in stage_objs.items():
        if not objects: continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects: obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        # Apply small bevels before joining to retain their scale in exports.
        for obj in objects:
            bpy.context.view_layer.objects.active=obj
            for modifier in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=modifier.name)
        bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();obj=objects[0];obj.name=name
        obj['assembly_stage']=STAGES.index(name);obj['model']=model_id
    scene=bpy.context.scene
    scene['model_id']=model_id;scene['catalogue_width']=w;scene['catalogue_depth']=d
    scene['wall_height']=h;scene['ridge_height']=r;scene['wall_thickness']=t
    scene.unit_settings.system='METRIC'
    # Neutral product lighting; a fixed view used for every construction state.
    cam_data=bpy.data.cameras.new('_AssemblyCamera');cam=bpy.data.objects.new('_AssemblyCamera',cam_data);scene.collection.objects.link(cam)
    target=Vector((0,0,1.0));cam.location=(9.5,-13.5,9.3);cam.rotation_euler=(target-Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
    cam_data.type='ORTHO';cam_data.ortho_scale=8.5 if w>=5 else 7.5;scene.camera=cam
    world=bpy.data.worlds.new('_StudioWorld');world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.65,.71,.76,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35;scene.world=world
    for name,loc,power,size in [('Key',(-5,-6,9),1700,7),('Fill',(5,-1,6),900,6),('Rim',(0,6,8),1300,5)]:
        light=bpy.data.lights.new('_'+name,'AREA');light.energy=power;light.shape='DISK';light.size=size
        obj=bpy.data.objects.new('_'+name,light);scene.collection.objects.link(obj);obj.location=loc;obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
    scene.render.resolution_x=1000;scene.render.resolution_y=750;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
    return c
