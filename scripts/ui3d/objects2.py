import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from objects import *
from mathutils import noise
import random
SERIF='/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc';SANS='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
def ngon(n,r,ph=0): return [(r*math.cos(ph+2*math.pi*i/n),r*math.sin(ph+2*math.pi*i/n)) for i in range(n)]
def deform(o,f):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);C.view_layer.objects.active=o
    for v in o.data.vertices: v.co=Vector(f(*v.co))
    o.data.update();return o
def grid_(nx,ny,sx=1,sy=1,m=None):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=nx,y_subdivisions=ny,size=1);o=C.object
    for v in o.data.vertices: v.co.x*=sx;v.co.y*=sy
    return fin(o,m)
def solid(o,t,off=0):
    s=o.modifiers.new('so','SOLIDIFY');s.thickness=t;s.offset=off;return o
# ── gold coins ──
def coin(loc=(0,0,0),rot=(0,0,0),m=None,sign='$',size=.78,relief=.022):
    m=m or GOLD();o=lathe([(0,.066),(.40,.066),(.415,.07),(.43,.092),(.47,.092),(.492,.078),(.5,.062),(.5,-.062),(.492,-.078),(.47,-.092),(.43,-.092),(.415,-.07),(.40,-.066),(0,-.066)],m,seg=240,sub=0)
    for v in o.data.vertices:
        r=math.hypot(v.co.x,v.co.y)
        if r>.4985:
            a=math.atan2(v.co.y,v.co.x);k=1+.011*(1 if math.sin(a*80)>0 else -1);v.co.x*=k;v.co.y*=k
    P=[o]
    if sign:
        t=text(sign,size,relief,m,(0,-.0,.066),(0,0,0),SANS,relief*.73);P.append(t)
        d=[]
        for i in range(48):
            a=2*math.pi*i/48;d.append(ball(.010,(.375*math.cos(a),.375*math.sin(a),.068),m,seg=10))
        P+=d
    e=group(P,(0,0,0),1);e.rotation_euler=[R(v) for v in rot];e.location=loc;return e
def pay():
    m=GOLD();random.seed(4)
    for i in range(5): coin((random.uniform(-.035,.035)+.16,random.uniform(-.03,.03)+.12,.184*i),(0,0,i*47),m,None if i<4 else '$')
    for i in range(2): coin((-.56+random.uniform(-.02,.02),.22,.184*i),(0,0,i*61),m,None if i<1 else '$')
    coin((-.20,-.56,.40),(74,0,-8),m);return 24,-6,.95
# ── exchange arrows ──
def arrow(a0,a1,Rm,w,h,m,z=0):
    n=40;o=[];i_=[]
    for k in range(n+1):
        a=a0+(a1-a0)*k/n;o.append(((Rm+w)*math.cos(a),(Rm+w)*math.sin(a)));i_.append(((Rm-w)*math.cos(a),(Rm-w)*math.sin(a)))
    s=1 if a1>a0 else -1;t=a1+s*h/Rm;hd=[((Rm+2.15*w)*math.cos(a1),(Rm+2.15*w)*math.sin(a1)),(Rm*math.cos(t)*1.0,Rm*math.sin(t)*1.0),((Rm-2.15*w)*math.cos(a1),(Rm-2.15*w)*math.sin(a1))]
    return ext(o+hd+i_[::-1],.16,m,(0,z,0),(90,0,0),.055)
def swap():
    a=tex('Metal048A','#4a9cf5',3,metal=.85,rough=1.5,bump=.25);b=tex('Metal048A','#ffb040',3,metal=.85,rough=1.5,bump=.25)
    arrow(R(168),R(52),.72,.155,.52,a);arrow(R(-12),R(-128),.72,.155,.52,b);return 10,18,.95
# ── red envelope ──
def packet():
    red=tex('Paper006','#c8141d',1.6,rough=.85,bump=.25,coat=.15);g=GOLD();dk=tex('Paper006','#a90d16',1.6,rough=.85,bump=.25)
    def env(y,rot,loc,front=True):
        P=[box((1.06,.05,1.62),(0,0,0),red,.022)]
        P.append(ext([(-.53,.81),(.53,.81),(.53,.60),(.12,.36),(-.12,.36),(-.53,.60)],.012,dk,(0,-.036,0),(90,0,0),.006))
        if front:
            P.append(cyl(.43,.012,(0,-.040,-.19),g,.004,rot=(90,0,0)));P.append(cyl(.395,.014,(0,-.043,-.19),red,.003,rot=(90,0,0)));P.append(text('福',1.42,.006,g,(0,-.052,-.20),(90,0,0),SERIF,.004))
            for s in(-1,1):
                for zz in(-.72,.0): pass
            fr=[(-.47,-.75),(.47,-.75),(.47,.75),(-.47,.75)]
            for a,b_ in((( -.47,-.745),(.47,-.745)),((-.47,-.745),(-.47,.52)),((.47,-.745),(.47,.52))): P.append(tube([(a[0],-.030,a[1]),((a[0]+b_[0])/2,-.030,(a[1]+b_[1])/2),(b_[0],-.030,b_[1])],.007,g))
        e=group(P,(0,0,0),1);e.rotation_euler=[R(v) for v in rot];e.location=loc;return e
    env(0,(4,16,-8),(.24,.24,.06),False);env(0,(-3,-7,-10),(-.10,0,0));return 6,0,.95
# ── festival food ──
def porcelain(t='#f4f7f6'): return tex(None,t,rough=.12,coat=.9)
def tangyuan():
    lathe([(0,-.50),(.30,-.50),(.34,-.56),(.40,-.56),(.40,-.46),(.62,-.30),(.86,.02),(.97,.36),(1.0,.40),(.965,.42),(.93,.36),(.82,.04),(.58,-.24),(.30,-.36),(0,-.38)],porcelain(),sub=2)
    blue=tex(None,'#2b5fb4',rough=.15,coat=.8);tor(.985,.018,(0,0,.405),blue)
    for z,r in((-.17,.755),(-.42,.445)): tor(r,.012,(0,0,z),blue)
    s=bpy.data.materials.new('soup');s.use_nodes=True;I=s.node_tree.nodes['Principled BSDF'].inputs;I['Base Color'].default_value=hexc('#d9a35a');I['Roughness'].default_value=.03;I['Transmission Weight'].default_value=.35;I['Coat Weight'].default_value=1
    cyl(.915,.02,(0,0,.24),s,0)
    w=tex(None,'#fbf7ee',rough=.32,coat=.55,sss=.6);p=tex(None,'#f3a9b4',rough=.32,coat=.55,sss=.6)
    for i,(x,y,z,r,c) in enumerate(((0,-.02,.36,.25,w),(-.46,-.12,.31,.24,p),(.46,-.10,.31,.24,w),(-.24,.42,.31,.24,w),(.26,.42,.31,.24,p),(-.22,-.52,.30,.235,w),(.24,-.52,.30,.235,p),(.66,.30,.28,.2,w),(-.66,.32,.28,.2,w))): ball(r,(x,y,z),c,(1,1,.93))
    o=tex(None,'#f6b52e',rough=.5);random.seed(2)
    for i in range(34):
        a=random.random()*6.28;q=random.uniform(.1,.84);ball(.016,(q*math.cos(a),q*math.sin(a),.255),o,(1.4,1,.5),12)
    return 36,0,.96
def leafmat(a='#5f7a34',b='#33491c'):
    m=bpy.data.materials.new('leaf');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;B=N['Principled BSDF'];c=N.new('ShaderNodeUVMap');sp=N.new('ShaderNodeSeparateXYZ');L.new(c.outputs[0],sp.inputs[0]);cb=N.new('ShaderNodeCombineXYZ');k=N.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=60;k2=N.new('ShaderNodeMath');k2.operation='MULTIPLY';k2.inputs[1].default_value=1.6
    L.new(sp.outputs[1],k.inputs[0]);L.new(sp.outputs[0],k2.inputs[0]);L.new(k2.outputs[0],cb.inputs[0]);L.new(k.outputs[0],cb.inputs[1]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1;n.inputs['Detail'].default_value=4;L.new(cb.outputs[0],n.inputs['Vector']);rmp=N.new('ShaderNodeValToRGB');rmp.color_ramp.elements[0].position=.34;rmp.color_ramp.elements[1].position=.68;rmp.color_ramp.elements[0].color=hexc(b);rmp.color_ramp.elements[1].color=hexc(a);L.new(n.outputs['Fac'],rmp.inputs[0]);L.new(rmp.outputs[0],B.inputs['Base Color']);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.02;L.new(n.outputs['Fac'],bp.inputs['Height']);L.new(bp.outputs['Normal'],B.inputs['Normal']);B.inputs['Roughness'].default_value=.42;B.inputs['Coat Weight'].default_value=.25;return m
def strip(P,Q,w,m,lift=.0,n=24,k=8,body=None):
    """a leaf that lies on the parcel: runs from P to Q round the body and bends with it"""
    me=bpy.data.meshes.new('s');v=[];f=[];uv=[]
    for i in range(n+1):
        t=i/n;c=P.lerp(Q,t)
        T=(Q-P).normalized();S=T.cross(c.normalized() if c.length>.01 else Vector((0,-1,0))).normalized()
        for j in range(k+1):
            u=j/k-.5;p=c+S*(u*w*(1-.55*abs(2*t-1)**3));d=body(p)+lift+.012*math.cos(u*9);v.append(p.normalized()*d);uv.append((t,u+.5))
    for i in range(n):
        for j in range(k): a=i*(k+1)+j;f.append((a,a+1,a+k+2,a+k+1))
    me.from_pydata(v,[],f);l=me.uv_layers.new()
    for p in me.polygons:
        for li in p.loop_indices: l.data[li].uv=uv[me.loops[li].vertex_index]
    o=bpy.data.objects.new('s',me);C.collection.objects.link(o);fin(o,m);solid(o,.018,1);return o
def zongzi():
    V=[Vector(p) for p in((-1.0,-.30,-.52),(1.0,-.30,-.52),(0,.95,-.50),(0,.10,1.05))]
    c0=sum(V,Vector())/4;V=[v-c0 for v in V]
    F=[(0,1,3),(1,2,3),(2,0,3),(0,2,1)];pl=[]
    for a,b,c in F:
        n=(V[b]-V[a]).cross(V[c]-V[a]).normalized();
        if n.dot(V[a])<0: n=-n
        pl.append((n,n.dot(V[a])))
    def body(p):
        u=p.normalized();s=0
        for n,d in pl: s+=math.exp(8*u.dot(n)/d)
        return 8/math.log(s)*.98
    me=ball(1,(0,0,0),leafmat(),seg=96)
    deform(me,lambda x,y,z:(lambda u:u*body(u))(Vector((x,y,z)).normalized()))
    mm=[leafmat('#6d8a3c','#3a5220'),leafmat('#5c7a33','#2f4619'),leafmat('#7a8d45','#475e27')]
    pairs=[(0,3,.62,-.0),(1,3,.62,0),(0,1,.60,0),(2,3,.6,0),(3,0,.42,.03),(1,0,.5,.03),(3,1,.46,.035)]
    for i,(a,b,w,l) in enumerate(pairs): strip(V[a]*.98,V[b]*.98,w,mm[i%3],.012+l,body=body)
    cot=tex('Fabric036','#e9dcc0',6,rough=1,bump=.6)
    def ring(n,d,r=.026):
        n=Vector(n).normalized();a=n.orthogonal().normalized();b=n.cross(a);P=[]
        for i in range(36):
            t=2*math.pi*i/36;p=n*d+(a*math.cos(t)+b*math.sin(t))*.5
            for _ in range(6):
                q=p-n*d;k=body(p)/p.length if p.length else 1;q=q*k;p=n*d+q-n*(q.dot(n))
            P.append(p*1.055)
        return tube([tuple(p) for p in P],r,cot,True)
    ring((.95,.1,.2),.18);ring((.95,.1,.2),.06);ring((-.9,.12,.25),.10);ring((.05,.1,1),.02);ring((.05,.1,1),.13)
    fr=Vector((.10,-1,.12)).normalized();q=fr*(body(fr)+.05)
    for s in(-1,1): tube([tuple(q),tuple(q+Vector((s*.16,-.05,.15))),tuple(q+Vector((s*.30,-.03,.02))),tuple(q+Vector((s*.13,-.05,-.03))),tuple(q)],.024,cot);tube([tuple(q),tuple(q+Vector((s*.10,-.05,-.18))),tuple(q+Vector((s*.17,-.02,-.42)))],.022,cot)
    ball(.045,tuple(q),cot);return 8,0,.94
def lunar():
    pap=tex('Paper006','#fbf8ef',1.5,rough=1,bump=.12);red=tex('Paper006','#c9161c',1.5,rough=.9,bump=.15);ink=tex(None,'#c4161c',rough=.6);blk=tex(None,'#23262b',rough=.6)
    P=[box((1.40,.10,1.9),(0,.10,0),red,.02),box((1.26,.22,1.60),(0,-.05,-.08),pap,.008)]
    for i in range(9): P.append(box((1.262,.004,1.602),(0,-.155+.022*i,-.08),tex(None,'#d8d2c2',rough=.9),0))
    P.append(box((1.26,.03,.20),(0,-.165,.70),BRASS(),.012))
    for x in(-.45,.45): P.append(ball(.035,(x,-.185,.70),STEEL(),(1,.5,1),24))
    s=grid_(30,30,1.26,1.60,pap);deform(s,lambda x,y,z:(x,y,(lambda k:-.0+.34*k*k)(max(0,(x/1.26+.5)*.75+(.5-y/1.6)*.9-1.02))*1.0));s.rotation_euler=(R(90),0,0);s.location=(0,-.172,-.08);solid(s,.006);P.append(s)
    P.append(text('初一',1.72,.002,ink,(-.02,-.178,-.07),(90,0,0),SERIF,.0))
    P.append(box((.62,.002,.035),(-.10,-.177,.47),blk,0));P.append(box((.40,.002,.035),(-.10,-.177,-.56),blk,0))
    return 8,16,.95
def gear_(n,ro,ri,d,m,ph=0):
    P=[]
    for i in range(n):
        a=2*math.pi*i/n+ph;p=2*math.pi/n
        for k,r in((-.27,ri),(-.17,ro),(.17,ro),(.27,ri)): P.append((r*math.cos(a+k*p),r*math.sin(a+k*p)))
    holes=[ngon(64,.22)]+[[(.50*math.cos(b)+x,.50*math.sin(b)+y) for x,y in ngon(40,.135)] for b in [2*math.pi*i/6 for i in range(6)]]
    return ext(P,d,m,(0,0,0),(90,0,0),.035,holes)
def gear():
    s=tex('Metal048A','#e6ecf3',2.6,metal=.95,rough=1.7,bump=.25);b=tex('Metal034','#ffcf6b',2.2,metal=1,rough=1.2,bump=.1)
    a=gear_(14,1.0,.80,.24,s);h=ext(ngon(64,.34),.40,b,(0,0,0),(90,0,0),.03,[ngon(64,.17)]);group([a,h],(0,0,0),1).rotation_euler=(0,R(8),0)
    g=gear_(10,.62,.46,.22,b,.12);g.scale=(.72,.72,1);g.location=(.98,.12,-.72);return 12,26,.95
def flag():
    cloth=tex('Fabric036','#e0242b',2.2,rough=.7,bump=.18,sheen=.4);f=grid_(90,60,1.55,1.0,cloth)
    deform(f,lambda x,y,z:(lambda t:(x-.03*t,y-.10*t*t+.02*math.sin(7*t+2*y),.17*t**.6*math.sin(8.2*t+1.5*y+.5)+.05*math.sin(15*t-3*y)*t))(x/1.55+.5))
    f.rotation_euler=(R(90),0,0);f.location=(.80,0,.52);solid(f,.014)
    cyl(.040,2.0,(0,0,.08),STEEL(),.0);ball(.085,(0,0,1.10),GOLD());return 6,-14,.95
def chart():
    w=tex('Wood066','#8a5a34',1.6,rough=.8,bump=.3,coat=.3);box((1.9,.72,.13),(0,0,-.065),w,.035)
    for i,(h,c) in enumerate(((.55,'#4b9bf0'),(.90,'#35c0b0'),(1.25,'#f0a640'),(1.62,'#ee6b52'))):
        m=tex('Metal048A',c,2.4,metal=.8,rough=1.5,bump=.2);box((.34,.34,h),(-.66+.44*i,0,h/2),m,.035)
    return 16,22,.95
# ── weather instruments ──
def wind():
    om=tex('Fabric036','#f2641d',2.5,rough=.8,bump=.2);wh=tex('Fabric036','#f4f2ec',2.5,rough=.8,bump=.2)
    n=5
    def bend(x,y,z):
        t=x/2.0;s=1-.42*t;return(x,y*s+.10*math.sin(4.2*t+.4)*t,z*s-.34*t*t+.10*math.sin(6*t)*t+.02*math.sin(13*t+4*math.atan2(z,y))*t)
    for i in range(n):
        me=bpy.data.meshes.new('w');v=[];f=[];a,b=2.0*i/n,2.0*(i+1)/n
        for k in range(13):
            for j in range(64): q=2*math.pi*j/64;v.append((a+(b-a)*k/12,.36*math.cos(q),.36*math.sin(q)))
        for k in range(12):
            for j in range(64): f.append((k*64+j,k*64+(j+1)%64,(k+1)*64+(j+1)%64,(k+1)*64+j))
        me.from_pydata(v,[],f);o=bpy.data.objects.new('w',me);C.collection.objects.link(o);fin(o,om if i%2==0 else wh);deform(o,bend);solid(o,.015)
    s=STEEL();tor(.365,.022,(0,0,0),s,(0,90,0));cyl(.040,1.5,(-.16,0,-.42),s,.0);tube([(-.16,0,.30),(-.02,0,.36),(0,0,.36)],.018,s);tube([(-.16,0,-.30),(-.02,0,-.36),(0,0,-.36)],.018,s);ball(.06,(-.16,0,.35),GOLD());return 4,-20,.95
def thermo(hot):
    fluid=tex(None,'#e2231c' if hot else '#1f7de0',rough=.25,emit=.9);plate=tex('Paper006','#fff6e6' if hot else '#eaf4ff',1.4,rough=.35,bump=.05,coat=.6);fr=BRASS() if hot else STEEL()
    box((1.16,.07,2.24),(0,.13,-.02),fr,.09);box((1.06,.05,2.14),(0,.09,-.02),plate,.08)
    top=.62 if hot else -.42
    cyl(.075,top+.76,(0,-.03,(top-.76)/2),fluid,.0);ball(.215,(0,-.03,-.76),fluid)
    g=pane('#ffffff',.9);o=lathe([(0,-1.03),(.15,-1.00),(.25,-.90),(.28,-.76),(.24,-.62),(.155,-.52),(.135,-.42),(.135,.82),(.10,.92),(0,.95)],g,(0,-.03,0));ink=tex(None,'#2a2f38',rough=.6);rd=tex(None,'#d32a20' if hot else '#1f6fd0',rough=.6)
    for i in range(15):
        z=-.44+.094*i;L_=.24 if i%5==0 else .14;box((L_,.006,.026),(.20+L_/2,.062,z),rd if (i>9 if hot else i<4) else ink,0);box((L_,.006,.026),(-.20-L_/2,.062,z),ink,0)
    return 6,18,.95
def wheat(): return thermo(True)
def wcold(): return thermo(False)
def quake():
    pap=tex('Paper006','#fdfaf0',1.4,rough=1,bump=.1);s=STEEL('#aeb8c4');d=tex('Metal046B',None,2.0,rough=.8,bump=.2)
    c=cyl(.62,1.55,(0,0,0),pap,.0,rot=(0,90,0),v=160);cyl(.64,.10,(-.82,0,0),d,.02,rot=(0,90,0));cyl(.64,.10,(.82,0,0),d,.02,rot=(0,90,0));cyl(.07,2.0,(0,0,0),s,.01,rot=(0,90,0))
    red=tex(None,'#d8231b',rough=.5);ln=tex(None,'#b9c6d4',rough=.7)
    for i in range(11):
        x=-.65+.13*i;P=[(x,-.622*math.cos(a),.622*math.sin(a)) for a in [R(v) for v in range(-40,121,8)]];tube(P,.0035,ln)
    random.seed(9);P=[]
    for i in range(300):
        t=i/299;x=-.74+1.48*t;e=math.exp(-((t-.42)/.085)**2)*1.0+.45*math.exp(-((t-.62)/.12)**2)+.05;a=R(34)+e*.74*math.sin(i*1.32)*random.uniform(.65,1);P.append((x,-.628*math.cos(a),.628*math.sin(a)))
    cu=bpy.data.curves.new('p','CURVE');cu.dimensions='3D';cu.bevel_depth=.015;q=cu.splines.new('POLY');q.points.add(len(P)-1)
    for a,p in zip(q.points,P): a.co=(*p,1)
    o=bpy.data.objects.new('p',cu);C.collection.objects.link(o);cu.materials.append(red)
    y,z=-.63*math.cos(R(34)),.63*math.sin(R(34));tube([(.74,y-.01,z),(.92,y-.34,z+.26),(1.10,y-.40,z+.30)],.022,s);ball(.05,(.74,y-.015,z),red,seg=24);box((.16,.2,.62),(1.12,y-.34,z+.02),d,.03);return 14,-10,.95
BATCH2='pay swap packet tangyuan zongzi lunar gear flag chart wind wheat wcold quake'.split()
if __name__=='__main__':
    px=int(os.environ.get('PX','256'));spp=int(os.environ.get('SPP','32'));out=os.environ.get('OUT',D+'o2/');os.makedirs(out,exist_ok=True)
    for n in(sys.argv[1:] or BATCH2):
        try:
            reset();studio(px=px,spp=spp);e,a,f=globals()[n]();frame(meshes(),elev=e,az=a,fill=f);print(n,round(shot(out+n+'.png'),1),flush=True)
        except Exception as x:
            import traceback;print('ERR',n,repr(x)[:300],traceback.format_exc()[-400:],flush=True)
