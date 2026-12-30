import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from rk import *
R=math.radians
def only(objs,pred):
    for o in list(objs):
        if o.type=='MESH' and not pred(o): bpy.data.objects.remove(o,do_unlink=True)
def part(objs,pred): return [o for o in objs if o.type=='MESH' and pred(o)]
def turn(objs,rot,size=2.0,loc=(0,0,0)):
    """centre, scale and turn a loaded model; returns its handle"""
    n=norm(objs,size);h=bpy.data.objects.new('h',None);C.collection.objects.link(h);n.parent=h;h.rotation_euler=[R(v) for v in rot];h.location=loc;C.view_layer.update();return h
def recolour(objs,tint,name=None,strength=1.0,hue=None):
    for o in objs:
        if o.type!='MESH': continue
        for s in o.material_slots:
            m=s.material
            if not m or (name and name not in m.name.lower()): continue
            b=m.node_tree.nodes.get('Principled BSDF')
            if not b: continue
            N=m.node_tree.nodes;L=m.node_tree.links;i=b.inputs['Base Color'];x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs['Factor'].default_value=strength;x.inputs[7].default_value=hexc(tint)
            if i.links: L.new(i.links[0].from_socket,x.inputs[6])
            else: x.inputs[6].default_value=i.default_value
            L.new(x.outputs[2],i)
def bright(objs,k=1.0,rough=None,metal=None,coat=None,emit=None):
    for o in objs:
        if o.type!='MESH': continue
        for s in o.material_slots:
            b=s.material and s.material.node_tree and s.material.node_tree.nodes.get('Principled BSDF')
            if not b: continue
            I=b.inputs;N=s.material.node_tree.nodes;L=s.material.node_tree.links
            if k!=1.0:
                i=I['Base Color'];g=N.new('ShaderNodeGamma');g.inputs['Gamma'].default_value=1/k
                if i.links: L.new(i.links[0].from_socket,g.inputs['Color'])
                else: g.inputs['Color'].default_value=i.default_value
                L.new(g.outputs['Color'],i)
            for key,v in(('Roughness',rough),('Metallic',metal),('Coat Weight',coat)):
                if v is not None:
                    for l in list(I[key].links): L.remove(l)
                    I[key].default_value=v
GOLD=lambda:tex('Metal034',None,2.2,rough=.55,bump=.10)
BRASS=lambda:tex('Metal034','#e9c27a',2.2,metal=1,rough=.6,bump=.12)
STEEL=lambda t='#c9d2dc':tex('Metal048A',t,2.5,metal=1,rough=.8,bump=.15)
# ── from the libraries ──
def meeting(): o=load('Megaphone_01');turn(o,(0,0,-52));return 10,0,.94
def health(): o=load('medical_box');turn(o,(0,0,180));return 38,-22,.94
def trophy(): o=glb('award2');turn(o,(0,0,24));return 8,0,.95
def annual(): o=glb('deck_chair0');turn(o,(0,0,0));return 14,34,.95
def sick(): o=glb('medicine0');turn(o,(0,0,0));return 12,20,.95
def personal(): o=glb('key0');turn(o,(0,0,0));bright(o,1.15);return 6,18,.96
def noot(): o=load('alarm_clock_01');clear_glass(o);turn(o,(0,0,0));return 6,20,.95
def leave():
    o=load('clipboard');h=turn(o,(0,0,0));p=box((1.12,1.52,.012),(0,-.1,.062),tex('Paper006','#fbfaf6',1.5,bump=.15,rough=1),.004);p.parent=h
    ink=tex(None,'#4a5a74',rough=.7);red=tex(None,'#d8553f',rough=.6)
    for i,(w,c) in enumerate(((.42,red),(.84,ink),(.84,ink),(.84,ink),(.56,ink))): q=box((w,.045,.004),(-.42+w/2,.30-.2*i,.072),c,.002);q.parent=h
    h.rotation_euler=(R(78),R(-9),0);return 6,10,.95
def book(): o=glb('notepad5');turn(o,(0,0,0));bright(o,1.2);return 10,16,.93
def trip(): o=load('vintage_suitcase');only(o,lambda q:'_01' in q.name);turn([q for q in bpy.data.objects if q.type=='MESH'],(0,0,0));return 14,-30,.95
def note():
    o=load('office_notepads');only(o,lambda q:'yellow_pad' in q.name);h=turn([q for q in bpy.data.objects if q.type=='MESH'],(0,0,0));h.rotation_euler=(R(70),R(8),0)
    b=tex(None,'#f0a92e',rough=.35,coat=.6);k=cyl(.055,1.5,(0,0,0),b,.012,v=6);t=cyl(.055,.2,(0,0,-.85),tex('Wood066','#f3d6a8',3,bump=.1),.0,rot=(180,0,0),r2=.012,v=24);g=cyl(.056,.12,(0,0,.8),STEEL(),.008);e=cyl(.055,.13,(0,0,.92),tex(None,'#e58b86',rough=.7),.02)
    q=group([k,t,g,e],(0,0,0),1);q.rotation_euler=(R(62),R(38),R(10));q.location=(.52,-.62,-.05);return 8,8,.95
def lantern():
    o=glb('chinese_lantern0');turn(o,(0,0,0));bright(o,1.25)
    for q in o:
        if q.type=='MESH' and q.dimensions.z>.0: pass
    return 4,18,.96
def people():
    a=glb('safety_helmet1');b=glb('safety_helmet3');ha=turn(a,(0,0,30),1.5,(-.46,.42,.42));hb=turn(b,(0,0,-22),1.55,(.42,-.34,-.30));recolour(b,'#ffc21a',strength=.9);return 14,0,.96
def user(): b=glb('safety_helmet3');turn(b,(0,0,-24));recolour(b,'#ffc21a',strength=.9);return 14,0,.95
def tree(): o=glb('Christmas_tree0');turn(o,(0,0,0));bright(o,1.2);return 6,10,.97
def gift(): o=glb('gift_wrap8');turn(o,(0,0,0));return 18,30,.95
def flower(): o=glb('bouquet3');turn(o,(0,0,0));return 14,0,.96
def love():
    a=glb('wedding_ring0');h=turn(a,(0,0,0),1.7,(.38,0,.12));P=pts(a);top=max(p.z for p in P);low=min(p.z for p in P);gm=glass('#eaf4ff',0,1.9);gd=GOLD()
    for o in a:
        if o.type!='MESH': continue
        q=pts([o]);mid=sum(p.z for p in q)/max(1,len(q))
        o.data.materials.clear();o.data.materials.append(gm if mid>low+(top-low)*.80 else gd)
    r=cyl(.62,.26,(0,0,0),GOLD(),.05);bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.53,depth=1);k=C.object;m=r.modifiers.new('o','BOOLEAN');m.object=k;m.solver='EXACT';k.hide_render=True;r.modifiers.move(len(r.modifiers)-1,0);g=group([r,k],(84,0,-24),1.0,(-.45,.16,-.22));return 10,0,.95
def flag():
    o=glb('flag1');turn(o,(0,0,0));recolour(o,'#e2382f');bright(o,1.0);return 6,-60,.96
def plane(): o=glb('paper_plane0');turn(o,(0,0,0));return 28,-36,.96
def search(): o=load('magnifying_glass_01');clear_glass(o,('lense',));h=turn(o,(0,0,0));h.rotation_euler=(R(0),R(-42),R(18));return 6,0,.95
def cal(): o=glb('calendar0');turn(o,(0,0,0));return 14,24,.95
def bell(): o=glb('bell1');h=turn(o,(0,0,0));h.rotation_euler=(R(4),R(12),R(20));return 4,0,.95
def compass(): o=glb('compass6');h=turn(o,(0,0,0));clear_glass(o);return 52,14,.95
def compass_b(): o=glb('compass10');h=turn(o,(0,0,0));clear_glass(o);return 56,10,.95
def wallet(): o=glb('wallet11');turn(o,(0,0,0));bright(o,1.15);return 12,-28,.95
def wallet_b(): o=glb('wallet3');turn(o,(0,0,0));bright(o,1.3);return 16,26,.95
def grid(): o=glb('toolbox1');turn(o,(0,0,0));bright(o,1.15);return 20,28,.95
def grid_b(): o=glb('toolbox9');turn(o,(0,0,0));return 18,26,.95
def pin(): o=glb('thumbtack0');h=turn(o,(0,0,0));h.rotation_euler=(R(0),R(24),0);return 8,0,.95
def umbrella():
    o=glb('umbrella0');h=turn(o,(0,0,0));nyl=tex('Fabric036','#1d6fe0',3,rough=.55,bump=.12,coat=.25);c=bpy.context.evaluated_depsgraph_get()
    m=[q for q in o if q.type=='MESH'][0];m.data.materials.append(nyl);mw=m.matrix_world;Z=[(mw@v.co).z for v in m.data.vertices];z0=min(Z);z1=max(Z);X=[(mw@v.co) for v in m.data.vertices]
    for p in m.data.polygons:
        c=mw@p.center
        if math.hypot(c.x,c.y)>.055 and c.z>z0+(z1-z0)*.42: p.material_index=len(m.data.materials)-1
    h.rotation_euler=(R(14),R(-20),0);return -4,0,.96
def umbrella_b(): o=glb('umbrella0');h=turn(o,(0,0,0));h.rotation_euler=(R(10),R(-24),0);bright(o,1.4);return -4,0,.96
def shield(): o=load('lifebuoy');turn(o,(0,0,0));return 6,18,.95
def mooncake(): o=glb('mooncake1');turn(o,(0,0,0));return 24,20,.95
def pumpkin(): o=glb('pumpkin1');[bpy.data.objects.remove(q,do_unlink=True) for q in list(o) if q.type=='MESH' and 'plane' in q.data.name.lower()];turn([q for q in bpy.data.objects if q.type=='MESH'],(0,0,0));return 14,0,.95
def mug():
    o=glb('teacup1');turn(o,(0,0,-14));return 24,0,.95
BATCH1='meeting health trophy annual sick personal noot leave book trip note lantern people user tree gift flower love flag plane search cal bell compass compass_b wallet wallet_b grid grid_b pin umbrella umbrella_b shield mooncake pumpkin mug'.split()
if __name__=='__main__':
    px=int(os.environ.get('PX','256'));spp=int(os.environ.get('SPP','32'));out=os.environ.get('OUT',D+'o1/');os.makedirs(out,exist_ok=True)
    for n in(sys.argv[1:] or BATCH1):
        try:
            reset();studio(px=px,spp=spp);e,a,f=globals()[n]();frame(meshes(),elev=e,az=a,fill=f);print(n,round(shot(out+n+'.png'),1),flush=True)
        except Exception as x:
            import traceback;print('ERR',n,repr(x)[:200],traceback.format_exc()[-300:],flush=True)
