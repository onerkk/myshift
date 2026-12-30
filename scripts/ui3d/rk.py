# render kit: real scanned / textured objects, one studio, Cycles
import bpy,math,os,sys,time
from mathutils import Vector,Matrix,Euler
import addon_utils
for a in('cycles','io_scene_gltf2'): addon_utils.enable(a,default_set=True)
D=__import__('os').environ.get('OBJ','./');C=bpy.context
def reset():
    bpy.ops.object.select_all(action='DESELECT') if C.object else None
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for coll in(bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.images,bpy.data.worlds):
        for b in list(coll):
            try: coll.remove(b)
            except Exception: pass
def studio(hdr='studio_small_08',strength=.9,rot=0,px=256,spp=64,rim=1.0,key=1.0,look='None',exposure=-.15,card=1.0,view='Khronos PBR Neutral'):
    s=C.scene;s.render.engine='CYCLES';s.cycles.samples=spp;s.cycles.use_denoising=True
    try: s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception: pass
    s.cycles.max_bounces=8;s.cycles.transparent_max_bounces=16;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
    s.render.film_transparent=True;s.cycles.film_transparent_glass=True;s.cycles.film_transparent_roughness=.1;s.render.resolution_x=s.render.resolution_y=px;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.render.threads_mode='AUTO';s.render.use_persistent_data=False
    s.view_settings.view_transform=view;s.view_settings.look=look;s.view_settings.exposure=exposure
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;bg=n.get('Background') or n.new('ShaderNodeBackground');e=n.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(D+'hdri/'+hdr+'.hdr');m=n.new('ShaderNodeMapping');t=n.new('ShaderNodeTexCoord');m.inputs['Rotation'].default_value=(0,0,math.radians(rot))
    l.new(t.outputs['Generated'],m.inputs['Vector']);l.new(m.outputs['Vector'],e.inputs['Vector']);l.new(e.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=strength
    def area(loc,size,power,col):
        d=bpy.data.lights.new('a','AREA');d.size=size;d.energy=power;d.color=col;o=bpy.data.objects.new('a',d);C.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
    area((-2.4,-3.0,3.4),2.0,150*key,(1,.95,.88));area((3.0,2.4,2.6),1.6,190*rim,(.72,.86,1));area((-3.2,2.2,.6),1.4,70*rim,(.85,.92,1))
    # a wide white card above the camera: flat metal that faces us mirrors it instead of an unlit room
    k=area((-.6,-6.4,3.0),4.6,150*card,(1,.98,.95));k.data.shape='RECTANGLE';k.data.size=7.5;k.data.size_y=3.2
    k=area((1.6,-6.2,-1.6),3.0,34*card,(.8,.9,1));k.data.shape='RECTANGLE';k.data.size=5;k.data.size_y=1.6
def load(id):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{D}ph/{id}/{id}.gltf');return [o for o in bpy.data.objects if o not in before]
def group(objs,rot=(0,0,0),scale=1,loc=(0,0,0)):
    e=bpy.data.objects.new('g',None);C.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent=e
    e.rotation_euler=[math.radians(v) for v in rot];e.scale=(scale,)*3;e.location=loc;C.view_layer.update();return e
def pts(objs):
    dg=C.evaluated_depsgraph_get();P=[]
    for o in objs:
        if o.type not in('MESH','CURVE','SURFACE','FONT'): continue
        ev=o.evaluated_get(dg)
        try: me=ev.to_mesh()
        except Exception: continue
        st=max(1,len(me.vertices)//4000)
        for i in range(0,len(me.vertices),st): P.append(ev.matrix_world@me.vertices[i].co)
        ev.to_mesh_clear()
    return P
def frame(objs,elev=14,az=0,fill=.92,lens=85,dx=0,dy=0):
    """camera that looks at the objects from -Y (az turns it), and fits their outline to the picture"""
    P=pts(objs);lo=Vector([min(p[i] for p in P) for i in range(3)]);hi=Vector([max(p[i] for p in P) for i in range(3)]);c=(lo+hi)/2;r=max((p-c).length for p in P)
    d=bpy.data.cameras.new('c');d.lens=lens;d.sensor_width=36;cam=bpy.data.objects.new('c',d);C.collection.objects.link(cam);C.scene.camera=cam
    e,a=math.radians(elev),math.radians(az);v=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)));q=(-v).to_track_quat('-Z','Y');tan=18/lens;dist=r/tan*1.4
    for _ in range(7):
        cam.location=c+v*dist;cam.rotation_euler=q.to_euler();C.view_layer.update();inv=cam.matrix_world.inverted();X=[];Y=[]
        for p in P: k=inv@p;X.append(k.x/-k.z/tan);Y.append(k.y/-k.z/tan)
        mx,my=(max(X)+min(X))/2,(max(Y)+min(Y))/2;h=max(max(X)-min(X),max(Y)-min(Y))/2
        R=cam.matrix_world.to_3x3();c=c+R@Vector((mx*tan*dist,my*tan*dist,0));dist*=h/fill
    d.clip_start=dist*.01;d.clip_end=dist*50;return r
def lights_scale(r):
    pass
def norm(objs,size=2.0):
    """centre on the origin and scale to a known size, so the lamps always fit"""
    P=pts(objs);lo=Vector([min(p[i] for p in P) for i in range(3)]);hi=Vector([max(p[i] for p in P) for i in range(3)]);c=(lo+hi)/2;k=size/max(hi-lo)
    e=bpy.data.objects.new('n',None);C.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent=e
    e.scale=(k,)*3;e.location=-c*k;C.view_layer.update();return e
def shot(path):
    C.scene.render.filepath=path;t=time.time();bpy.ops.render.render(write_still=True);return time.time()-t
import json as _json
NAMES=_json.load(open(D+'ov/names.json')) if os.path.exists(D+'ov/names.json') else {}
def glb(name):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{D}ov/glb/{NAMES[name]}.glb');bpy.ops.object.select_all(action='DESELECT')
    new=[o for o in bpy.data.objects if o not in before]
    # an animated model stands in its first pose
    return new
def hexc(h,a=1.0):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple((c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4) for c in v)+(a,)
def tex(name=None,tint=None,scale=1.0,metal=None,rough=None,bump=.5,mix=1.0,coat=0,sss=0,sheen=0,uv=False,emit=0,spec=None):
    """a scanned surface from ambientCG, laid on without seams (box projection); tint multiplies its colour, mix fades to the plain tint"""
    m=bpy.data.materials.new('m');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N.get('Principled BSDF');I=b.inputs
    if name:
        c=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;L.new(c.outputs['UV' if uv else 'Object'],mp.inputs['Vector'])
        def im(f,data):
            p=f'{D}tex/{name}/{f}.jpg'
            if not os.path.exists(p): return None
            t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(p,check_existing=True)
            if data: t.image.colorspace_settings.name='Non-Color'
            if not uv: t.projection='BOX';t.projection_blend=.25
            L.new(mp.outputs['Vector'],t.inputs['Vector']);return t
        col=im('Color',False)
        if tint:
            x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs['Factor'].default_value=mix;x.inputs[6].default_value=hexc(tint);
            # multiply the scan (its light and dark only) with the tint
            bw=N.new('ShaderNodeRGBToBW');L.new(col.outputs['Color'],bw.inputs['Color']);mr=N.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=.0;mr.inputs['From Max'].default_value=.6;mr.inputs['To Min'].default_value=.45;mr.inputs['To Max'].default_value=1.15;L.new(bw.outputs['Val'],mr.inputs['Value']);L.new(mr.outputs['Result'],x.inputs[7]);L.new(x.outputs[2],I['Base Color'])
        else: L.new(col.outputs['Color'],I['Base Color'])
        r=im('Roughness',True)
        if r:
            if rough is None: L.new(r.outputs['Color'],I['Roughness'])
            else:
                q=N.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=rough;L.new(r.outputs['Color'],q.inputs[0]);L.new(q.outputs['Value'],I['Roughness'])
        n=im('NormalGL',True)
        if n and bump:
            k=N.new('ShaderNodeNormalMap');k.inputs['Strength'].default_value=bump
            if uv: L.new(n.outputs['Color'],k.inputs['Color']);L.new(k.outputs['Normal'],I['Normal'])
            else:
                d=im('Displacement',True);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.04/scale if scale else .04;L.new(d.outputs['Color'],bp.inputs['Height']);L.new(bp.outputs['Normal'],I['Normal'])
        if metal is None and os.path.exists(f'{D}tex/{name}/Metalness.jpg'): L.new(im('Metalness',True).outputs['Color'],I['Metallic'])
        elif metal is not None: I['Metallic'].default_value=metal
    else:
        I['Base Color'].default_value=hexc(tint or '#cccccc');I['Roughness'].default_value=.4 if rough is None else rough;I['Metallic'].default_value=metal or 0
    I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.06
    if sss: I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(.4,.25,.18);I['Subsurface Scale'].default_value=.12
    if sheen: I['Sheen Weight'].default_value=sheen;I['Sheen Roughness'].default_value=.4
    if emit: I['Emission Color'].default_value=hexc(tint);I['Emission Strength'].default_value=emit
    return m
def glass(color='#ffffff',rough=0.0,ior=1.45,thin=False):
    m=bpy.data.materials.new('g');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');I=b.inputs;I['Base Color'].default_value=hexc(color);I['Roughness'].default_value=rough;I['Transmission Weight'].default_value=1;I['IOR'].default_value=1.02 if thin else ior;return m
def fin(o,m=None,bevel=0,seg=5,sub=0,smooth=True,angle=32):
    if m: o.data.materials.clear();o.data.materials.append(m)
    if bevel: b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(angle)
    if sub: s=o.modifiers.new('s','SUBSURF');s.levels=sub;s.render_levels=sub
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
        if bevel: w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True
    return o
def box(size,loc=(0,0,0),m=None,bevel=.04,rot=(0,0,0),seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=[math.radians(v) for v in rot]);o=C.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,m,bevel,seg)
def ball(r,loc=(0,0,0),m=None,scale=(1,1,1),seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc);o=C.object;o.scale=scale;return fin(o,m)
def cyl(r,h,loc=(0,0,0),m=None,bevel=.03,rot=(0,0,0),v=96,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=[math.radians(x) for x in rot]);return fin(C.object,m,bevel)
def tor(R,r,loc=(0,0,0),m=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=24,location=loc,rotation=[math.radians(x) for x in rot]);return fin(C.object,m)
def lathe(profile,m=None,loc=(0,0,0),seg=96,sub=1):
    me=bpy.data.meshes.new('l');v=[];f=[];n=len(profile)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in profile: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for k in range(n-1): a=i*n+k;b=((i+1)%seg)*n+k;f.append((a,b,b+1,a+1))
    me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new('l',me);C.collection.objects.link(o);o.location=loc
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return fin(o,m,0,sub=sub)
def tube(P,r,m=None,cyclic=False,taper=None):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=8;cu.resolution_u=16;cu.use_fill_caps=True;s=cu.splines.new('BEZIER');s.bezier_points.add(len(P)-1)
    for i,(p,q) in enumerate(zip(s.bezier_points,P)): p.co=q[:3];p.handle_left_type=p.handle_right_type='AUTO';p.radius=taper[i] if taper else 1
    s.use_cyclic_u=cyclic;o=bpy.data.objects.new('t',cu);C.collection.objects.link(o)
    if m: cu.materials.append(m)
    return o
def ext(poly,depth,m=None,loc=(0,0,0),rot=(90,0,0),bevel=.03,holes=()):
    cu=bpy.data.curves.new('e','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=depth/2;cu.bevel_depth=bevel;cu.bevel_resolution=5
    for q in(poly,*holes):
        s=cu.splines.new('POLY');s.points.add(len(q)-1)
        for p,c in zip(s.points,q): p.co=(c[0],c[1],0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new('e',cu);C.collection.objects.link(o);o.location=loc;o.rotation_euler=[math.radians(v) for v in rot]
    if m: cu.materials.append(m)
    return o
FONT=None
def text(s,size,depth,m=None,loc=(0,0,0),rot=(90,0,0),font=None,bevel=.004):
    cu=bpy.data.curves.new('x','FONT');cu.body=s;cu.size=size;cu.extrude=depth;cu.bevel_depth=bevel;cu.align_x='CENTER';cu.align_y='CENTER'
    if font: cu.font=bpy.data.fonts.load(font,check_existing=True)
    o=bpy.data.objects.new('x',cu);C.collection.objects.link(o);o.location=loc;o.rotation_euler=[math.radians(v) for v in rot]
    if m: cu.materials.append(m)
    return o
def meshes(): return [o for o in bpy.data.objects if o.type in('MESH','CURVE','FONT') and not o.hide_render]
def pane(tint='#ffffff',gloss=.5):
    """window glass: you look straight through it, with a faint reflection on top"""
    m=bpy.data.materials.new('p');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();o=N.new('ShaderNodeOutputMaterial');t=N.new('ShaderNodeBsdfTransparent');t.inputs['Color'].default_value=hexc(tint);g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.02;f=N.new('ShaderNodeFresnel');f.inputs['IOR'].default_value=1.45;k=N.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=gloss;x=N.new('ShaderNodeMixShader')
    L.new(f.outputs['Fac'],k.inputs[0]);L.new(k.outputs['Value'],x.inputs['Fac']);L.new(t.outputs[0],x.inputs[1]);L.new(g.outputs[0],x.inputs[2]);L.new(x.outputs[0],o.inputs['Surface']);return m
def clear_glass(objs,words=('glass','lens','verre','vidro'),tint='#ffffff',gloss=.6):
    for o in objs:
        if o.type!='MESH': continue
        for s in o.material_slots:
            if s.material and any(w in s.material.name.lower() for w in words): s.material=pane(tint,gloss)
