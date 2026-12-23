# Modelling + studio kit for the My Shift 3D object set (Blender / Cycles).
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, Euler
import addon_utils
addon_utils.enable('cycles',default_set=True)
C=bpy.context
def hexc(h,a=1.0):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(a,)
def reset():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for coll in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.lights,bpy.data.cameras):
        for b in list(coll): coll.remove(b)
def mat(color,rough=.28,metal=0,coat=.6,sss=0,emit=0,trans=0,ior=1.45,ecol=None,alpha=1):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');I=b.inputs
    I['Base Color'].default_value=hexc(color);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal
    I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.08
    if sss: I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(.35,.22,.15);I['Subsurface Scale'].default_value=.25
    if emit: I['Emission Color'].default_value=hexc(ecol or color);I['Emission Strength'].default_value=emit
    if trans: I['Transmission Weight'].default_value=trans;I['IOR'].default_value=ior
    return m
def fin(o,m=None,bevel=0,seg=5,sub=0,smooth=True):
    if m: o.data.materials.clear();o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(32)
    if sub:
        s=o.modifiers.new('s','SUBSURF');s.levels=sub;s.render_levels=sub
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
        if bevel: 
            w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True
    return o
def box(size,loc=(0,0,0),m=None,bevel=.08,rot=(0,0,0),seg=6):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=C.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return fin(o,m,bevel,seg)
def ball(r,loc=(0,0,0),m=None,scale=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=56,ring_count=36,radius=r,location=loc,rotation=rot);o=C.object;o.scale=scale;return fin(o,m)
def cyl(r,h,loc=(0,0,0),m=None,bevel=.05,rot=(0,0,0),v=72,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=rot);return fin(C.object,m,bevel)
def tor(R,r,loc=(0,0,0),m=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=80,minor_segments=24,location=loc,rotation=rot);return fin(C.object,m)
def tube(pts,r,m=None,cyclic=False,taper=None,kind='BEZIER',res=16):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=8;cu.resolution_u=res;cu.use_fill_caps=True
    if kind=='BEZIER':
        s=cu.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
        for i,(p,q) in enumerate(zip(s.bezier_points,pts)):
            p.co=q[:3];p.handle_left_type=p.handle_right_type='AUTO';p.radius=(taper[i] if taper else 1)
    else:
        s=cu.splines.new('POLY');s.points.add(len(pts)-1)
        for i,(p,q) in enumerate(zip(s.points,pts)):p.co=(*q[:3],1);p.radius=(taper[i] if taper else 1)
    s.use_cyclic_u=cyclic;o=bpy.data.objects.new('t',cu);C.collection.objects.link(o)
    if m:cu.materials.append(m)
    if taper or True:
        for z in (0,-1):
            if not cyclic and kind!='FLAT':
                k=(taper[z] if taper else 1)
                ball(r*k,pts[z][:3],m)
    return o
def ext(poly,depth,m=None,loc=(0,0,0),rot=(math.pi/2,0,0),bevel=.05,holes=(),smoothpts=False):
    """Extrude a 2D outline; local XY faces the camera (-Y) after rot."""
    cu=bpy.data.curves.new('e','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=max(.001,depth/2-bevel);cu.bevel_depth=bevel;cu.bevel_resolution=6;cu.offset=-bevel
    for ring in (poly,*holes):
        if smoothpts:
            s=cu.splines.new('BEZIER');s.bezier_points.add(len(ring)-1)
            for p,q in zip(s.bezier_points,ring):p.co=(q[0],q[1],0);p.handle_left_type=p.handle_right_type='AUTO'
            s.resolution_u=14
        else:
            s=cu.splines.new('POLY');s.points.add(len(ring)-1)
            for p,q in zip(s.points,ring):p.co=(q[0],q[1],0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new('e',cu);o.location=loc;o.rotation_euler=rot;C.collection.objects.link(o)
    if m:cu.materials.append(m)
    return o
def arc(cx,cy,r,a0,a1,n=40):
    return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def rrect(w,h,r,n=8,cx=0,cy=0):
    p=[]
    for sx,sy,a in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        p+=arc(cx+sx*(w/2-r),cy+sy*(h/2-r),r,a,a+90,n)
    return p
def star(n,R,r,a0=90):
    return [((R if i%2==0 else r)*math.cos(math.radians(a0+180/n*i)),(R if i%2==0 else r)*math.sin(math.radians(a0+180/n*i))) for i in range(2*n)]
def text(s,size,depth,m,loc=(0,0,0),rot=(math.pi/2,0,0),bevel=.02):
    cu=bpy.data.curves.new('x','FONT');cu.body=s;cu.size=size;cu.extrude=depth/2;cu.bevel_depth=bevel;cu.bevel_resolution=4;cu.align_x='CENTER';cu.align_y='CENTER'
    cu.offset=.012*size
    o=bpy.data.objects.new('x',cu);o.location=loc;o.rotation_euler=rot;C.collection.objects.link(o);cu.materials.append(m);return o
def group(objs,rot=(0,0,0),loc=(0,0,0),scale=1):
    e=bpy.data.objects.new('g',None);C.collection.objects.link(e)
    for o in objs:
        if o.parent is None:o.parent=e
    e.rotation_euler=rot;e.location=loc;e.scale=(scale,)*3;return e
def area(loc,size,power,color,target=(0,0,0),shape='DISK'):
    l=bpy.data.lights.new('l','AREA');l.energy=power;l.color=hexc(color)[:3];l.size=size;l.shape=shape
    o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();C.collection.objects.link(o);return o
def studio(size=192,samples=72,ortho=2.5,shadow=False,elev=14,rim='#8fd0ff',key='#fff3df',denoise=True):
    s=C.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.03
    s.cycles.use_denoising=denoise;s.cycles.max_bounces=7;s.cycles.transparent_max_bounces=8;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
    s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=size;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
    s.render.use_persistent_data=True;s.render.threads_mode='AUTO'
    w=bpy.data.worlds.get('W') or bpy.data.worlds.new('W');s.world=w;w.use_nodes=True
    nt=w.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputWorld');bgn=nt.nodes.new('ShaderNodeBackground');ramp=nt.nodes.new('ShaderNodeValToRGB');sep=nt.nodes.new('ShaderNodeSeparateXYZ');tc=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value=-1;nt.links.new(tc.outputs['Generated'],sep.inputs[0]);nt.links.new(sep.outputs['Z'],mp.inputs['Value']);nt.links.new(mp.outputs[0],ramp.inputs[0])
    e=ramp.color_ramp.elements;e[0].color=hexc('#24344f');e[1].color=hexc('#dcebff');m=ramp.color_ramp.elements.new(.52);m.color=hexc('#7f9cc4')
    nt.links.new(ramp.outputs[0],bgn.inputs[0]);bgn.inputs[1].default_value=.86;nt.links.new(bgn.outputs[0],out.inputs[0])
    area((-2.6,-3.6,4.2),2.0,315,key);area((3.4,-1.2,1.4),1.6,120,rim);area((.4,3.2,2.6),2.4,200,rim);area((.6,-4.6,-.6),3.0,70,'#ffe9dc')
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=ortho;co=bpy.data.objects.new('c',cam);C.collection.objects.link(co)
    a=math.radians(elev);co.location=(0,-8*math.cos(a),8*math.sin(a));co.rotation_euler=(math.pi/2-a,0,0);s.camera=co
def shot(path): C.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
def tomesh(o):
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True);C.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return C.object
def join(objs):
    for x in bpy.data.objects: x.select_set(False)
    for o in objs:o.select_set(True)
    C.view_layer.objects.active=objs[0]
    bpy.ops.object.convert(target='MESH')
    if len(objs)>1:bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return C.object
def clay(o,m=None,vox=.03,it=6):
    """Fuse and soften any closed mesh: voxel remesh, then smooth. Handles sharp tips cleanly."""
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=it
    if m:o.data.materials.clear();o.data.materials.append(m)
    return o
def puff(poly,depth,m,loc=(0,0,0),vox=.028,it=7,rot=(math.pi/2,0,0),holes=()):
    o=tomesh(ext(poly,depth,None,(0,0,0),(0,0,0),bevel=0.0,holes=holes));o.rotation_euler=rot;o.location=loc;return clay(o,m,vox,it)
def blob(spheres,m,vox=.045,it=8):
    o=join([ball(r,p) for p,r in spheres]);return clay(o,m,vox,it)
