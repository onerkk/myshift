import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from objects2 import *
def hue(objs,h=.5,s=1,v=1,mat=None):
    for o in objs:
        if o.type!='MESH': continue
        for sl in o.material_slots:
            m=sl.material;b=m and m.node_tree and m.node_tree.nodes.get('Principled BSDF')
            if not b or (mat and mat not in m.name) or m.get('hue'): continue
            m['hue']=1;N=m.node_tree.nodes;L=m.node_tree.links;i=b.inputs['Base Color'];x=N.new('ShaderNodeHueSaturation');x.inputs['Hue'].default_value=h;x.inputs['Saturation'].default_value=s;x.inputs['Value'].default_value=v
            if i.links: L.new(i.links[0].from_socket,x.inputs['Color'])
            else: x.inputs['Color'].default_value=i.default_value
            L.new(x.outputs['Color'],i)
def water(deep='#0b6fa8',dens=1.1,foam=None,rough=.02):
    m=bpy.data.materials.new('water');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;B=N['Principled BSDF'];I=B.inputs;I['Base Color'].default_value=(1,1,1,1);I['Roughness'].default_value=rough;I['Transmission Weight'].default_value=1;I['IOR'].default_value=1.333
    v=N.new('ShaderNodeVolumeAbsorption');v.inputs['Color'].default_value=hexc(deep);v.inputs['Density'].default_value=dens;out=N['Material Output'];L.new(v.outputs[0],out.inputs['Volume'])
    if foam:
        at=N.new('ShaderNodeAttribute');at.attribute_name='foam';n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=foam;n.inputs['Detail'].default_value=8;n.inputs['Roughness'].default_value=.75;tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs['Object'],n.inputs['Vector']);a=N.new('ShaderNodeMath');a.operation='MULTIPLY';L.new(at.outputs['Fac'],a.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.40;r.color_ramp.elements[1].position=.62;L.new(n.outputs['Fac'],r.inputs[0]);L.new(r.outputs[0],a.inputs[1]);d=N.new('ShaderNodeBsdfDiffuse');d.inputs['Color'].default_value=(.95,.98,1,1);x=N.new('ShaderNodeMixShader');L.new(a.outputs[0],x.inputs['Fac']);L.new(B.outputs[0],x.inputs[1]);L.new(d.outputs[0],x.inputs[2]);L.new(x.outputs[0],out.inputs['Surface'])
    return m
def sea_height(x,y,amp=1,seed=3,k=1.0,trains=((.35,.85,.17,3.2),(.9,.5,.07,6.1),(-.3,.95,.05,8.7),(.7,-.6,.03,13),(.1,1,.018,21),(-.8,.6,.012,33))):
    h=0
    for i,(dx,dy,a,f) in enumerate(trains):
        l=math.hypot(dx,dy);p=(x*dx+y*dy)/l*f*k+seed*(i+1)*1.7;h+=a*((1-abs(math.sin(p/2)))**1.4*2-1)*.9
    return amp*(h+.035*noise.noise(Vector((x*5,y*5,seed)))+.015*noise.noise(Vector((x*14,y*14,seed))))
def block(shape='box',s=1.0,depth=1.1,n=150,amp=1.0,k=1.0,mat=None,peak=None):
    """a piece cut out of the sea: waves on top, straight sides"""
    me=bpy.data.meshes.new('sea');v=[];f=[];ft=[]
    H={}
    for i in range(n+1):
        for j in range(n+1):
            x,y=(i/n*2-1),(j/n*2-1)
            if shape=='disc': # squares to a circle, keeps an even mesh
                X,Y=x*math.sqrt(1-y*y/2),y*math.sqrt(1-x*x/2)
            else: X,Y=x,y
            X*=s;Y*=s;z=sea_height(X,Y,amp,k=k)
            if peak: z+=peak(X,Y)
            v.append((X,Y,z));H[i,j]=z
    for i in range(n):
        for j in range(n): a=i*(n+1)+j;f.append((a,a+n+1,a+n+2,a+1))
    ring=[(i,0) for i in range(n)]+[(n,j) for j in range(n)]+[(i,n) for i in range(n,0,-1)]+[(0,j) for j in range(n,0,-1)]
    base=len(v);R_=len(ring);lev=6
    for l in range(1,lev+1):
        for i,j in ring: X,Y,Z=v[i*(n+1)+j];v.append((X,Y,Z+(-depth-Z)*l/lev))
    idx=lambda l,q:(ring[q%R_][0]*(n+1)+ring[q%R_][1]) if l==0 else base+(l-1)*R_+q%R_
    for l in range(lev):
        for q in range(R_): f.append((idx(l,q),idx(l+1,q),idx(l+1,q+1),idx(l,q+1)))
    f.append(tuple(idx(lev,q) for q in range(R_))[::-1])
    me.from_pydata(v,[],f);at=me.attributes.new('foam','FLOAT','POINT');hm=max(H.values());hl=min(H.values())
    for q in range(len(v)): at.data[q].value=max(0,min(1,((v[q][2]-hl)/(hm-hl)-.58)/.3)) if q<base else 0
    o=bpy.data.objects.new('sea',me);C.collection.objects.link(o);fin(o,mat);return o
def opaque(): C.scene.cycles.film_transparent_glass=False
def seabody(top='#2fb4d8',deep='#06406f',z0=-.9,z1=.45,foam=15,trans=.0,rough=.06):
    """sea as you see it from outside: light scattered back from the body, a mirror-smooth skin and foam on the crests"""
    m=bpy.data.materials.new('sea');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;B=N['Principled BSDF'];I=B.inputs;g=N.new('ShaderNodeNewGeometry');sp=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],sp.inputs[0]);mr=N.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=z0;mr.inputs['From Max'].default_value=z1;L.new(sp.outputs['Z'],mr.inputs['Value']);r=N.new('ShaderNodeValToRGB');L.new(mr.outputs[0],r.inputs[0]);C_=r.color_ramp;C_.elements[0].color=hexc(deep);C_.elements[1].color=hexc(top);L.new(r.outputs[0],I['Base Color']);I['Roughness'].default_value=rough;I['IOR'].default_value=1.33;I['Specular IOR Level'].default_value=.9;I['Coat Weight'].default_value=.6;I['Coat Roughness'].default_value=.03;I['Transmission Weight'].default_value=trans;I['Subsurface Weight'].default_value=.35;I['Subsurface Radius'].default_value=(.12,.35,.5);I['Subsurface Scale'].default_value=.35
    tc=N.new('ShaderNodeTexCoord');n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=7;n2.inputs['Detail'].default_value=5;L.new(tc.outputs['Object'],n2.inputs['Vector']);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.35;bp.inputs['Distance'].default_value=.05;L.new(n2.outputs['Fac'],bp.inputs['Height']);L.new(bp.outputs['Normal'],I['Normal']);L.new(bp.outputs['Normal'],I['Coat Normal'])
    if foam:
        at=N.new('ShaderNodeAttribute');at.attribute_name='foam';n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=foam;n.inputs['Detail'].default_value=9;n.inputs['Roughness'].default_value=.72;L.new(tc.outputs['Object'],n.inputs['Vector']);a=N.new('ShaderNodeMath');a.operation='ADD';L.new(at.outputs['Fac'],a.inputs[0]);L.new(n.outputs['Fac'],a.inputs[1]);rr=N.new('ShaderNodeValToRGB');rr.color_ramp.elements[0].position=.72;rr.color_ramp.elements[1].position=1.0;L.new(a.outputs[0],rr.inputs[0]);d=N.new('ShaderNodeBsdfDiffuse');d.inputs['Color'].default_value=(.93,.97,1,1);x=N.new('ShaderNodeMixShader');L.new(rr.outputs[0],x.inputs['Fac']);L.new(B.outputs[0],x.inputs[1]);L.new(d.outputs[0],x.inputs[2]);L.new(x.outputs[0],N['Material Output'].inputs['Surface'])
    return m
def swell(x,y):
    return .10*math.sin(x*3.1+y*1.2+.4)+.05*math.sin(-x*2.2+y*5.1+1.1)+.03*math.sin(x*8.5+y*4.2)+.02*noise.noise(Vector((x*4,y*4,1)))
def wave():
    # a crest that leans over: steeper on its lee side
    def pk(x,y):
        t=x*.92+y*.30+.10+.10*math.sin(y*2.6);return .62*(math.exp(-(t/.46)**2) if t<0 else math.exp(-(t/.20)**2))-.16+swell(x,y)
    o=block('box',1.0,1.0,190,0,1.0,seabody(foam=13,z0=-1.0,z1=.52),pk)
    for v in o.data.vertices:
        if v.co.z>.12 and abs(v.co.x)<.999: v.co.x+=.55*max(0,v.co.z-.12)**1.25*(1-abs(v.co.x)**8)
    o.data.update();return 18,-24,.95
def drop():
    opaque();P=[]
    for i in range(61):
        t=i/60*math.pi;r=math.sin(t)*math.sin(t/2)**1.35;P.append((max(0,r*.80),math.cos(t)))
    lathe(P,water('#2f9fff',.62),seg=128,sub=1);C.scene.view_settings.exposure=.25;return 4,0,.93
def rain_drop():
    opaque();P=[]
    for i in range(61):
        t=i/60*math.pi;r=math.sin(t)*math.sin(t/2)**1.7;P.append((max(0,r*.52),math.cos(t)*1.15))
    lathe(P,water('#3aa6ff',.8),seg=96,sub=1);C.scene.view_settings.exposure=.35;return 2,0,.95
def hail_ball():
    opaque();m=bpy.data.materials.new('ice');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;B=N['Principled BSDF'];I=B.inputs;tc=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.4;n.inputs['Detail'].default_value=9;n.inputs['Roughness'].default_value=.68;L.new(tc.outputs['Object'],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.34;r.color_ramp.elements[1].position=.62;r.color_ramp.elements[0].color=hexc('#8fb9dd');r.color_ramp.elements[1].color=hexc('#fbfeff');L.new(n.outputs['Fac'],r.inputs[0]);L.new(r.outputs[0],I['Base Color']);I['Roughness'].default_value=.10;I['Transmission Weight'].default_value=.38;I['IOR'].default_value=1.31;I['Subsurface Weight'].default_value=.5;I['Subsurface Radius'].default_value=(.4,.5,.6);I['Subsurface Scale'].default_value=.4;I['Coat Weight'].default_value=1;bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.3;bp.inputs['Distance'].default_value=.05;L.new(n.outputs['Fac'],bp.inputs['Height']);L.new(bp.outputs['Normal'],I['Normal'])
    o=ball(1,(0,0,0),m,seg=96);deform(o,lambda x,y,z:Vector((x,y,z))*(1+.13*noise.noise(Vector((x*1.7+3,y*1.7,z*1.7)))+.035*noise.noise(Vector((x*5,y*5,z*5)))));return 12,0,.93
def flake():
    o=glb('snowflake7');h=turn(o,(0,0,0));m=glass('#dff1ff',.12,1.31);I=m.node_tree.nodes['Principled BSDF'].inputs;I['Coat Weight'].default_value=1;I['Emission Color'].default_value=hexc('#cfe8ff');I['Emission Strength'].default_value=.22
    for q in o:
        if q.type=='MESH': q.data.materials.clear();q.data.materials.append(m)
    return 8,14,.96
def sunset():
    opaque();s=ball(.86,(0,.42,.10),None,seg=96);m=bpy.data.materials.new('sun');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();o=N.new('ShaderNodeOutputMaterial');e=N.new('ShaderNodeEmission');g=N.new('ShaderNodeNewGeometry');sp=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],sp.inputs[0]);r=N.new('ShaderNodeValToRGB');mr=N.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=-.15;mr.inputs['From Max'].default_value=.96;L.new(sp.outputs['Z'],mr.inputs['Value']);L.new(mr.outputs[0],r.inputs[0]);C_=r.color_ramp;C_.elements[0].color=hexc('#f0431c');C_.elements[1].color=hexc('#ffd86a');k=C_.elements.new(.45);k.color=hexc('#ff8a26')
    t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(D+'sun-map.png');tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.5/.86,0,.5/.86);cb=N.new('ShaderNodeCombineXYZ');s2=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],s2.inputs[0]);ax=N.new('ShaderNodeMath');ax.operation='MULTIPLY_ADD';ax.inputs[1].default_value=.5/.86;ax.inputs[2].default_value=.5;az=N.new('ShaderNodeMath');az.operation='MULTIPLY_ADD';az.inputs[1].default_value=.5/.86;az.inputs[2].default_value=.5;L.new(s2.outputs['X'],ax.inputs[0]);L.new(s2.outputs['Z'],az.inputs[0]);L.new(ax.outputs[0],cb.inputs[0]);L.new(az.outputs[0],cb.inputs[1]);L.new(cb.outputs[0],t.inputs['Vector']);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs['Factor'].default_value=1;L.new(r.outputs[0],x.inputs[6]);L.new(t.outputs[0],x.inputs[7]);L.new(x.outputs[2],e.inputs['Color']);e.inputs['Strength'].default_value=1.5;L.new(e.outputs[0],o.inputs['Surface']);s.data.materials.append(m)
    w=seabody('#12507f','#052440',-.5,.1,0,rough=.05);block('disc',1.10,.30,180,0,1,w,lambda x,y:.030*math.sin(y*19+3*math.sin(x*3)+.6*math.sin(x*11))+.022*math.sin(x*7+y*27)+.018*math.sin(-x*13+y*15)).location=(0,0,-.02);return 15,0,.95
def mug():
    o=glb('teacup1');bright(o,1,rough=.10,coat=1)
    for q in o:
        if q.type=='MESH':
            for s in q.material_slots: s.material=porcelain('#f1ece4')
    h=turn(o,(0,0,-16));P=pts([q for q in o if q.type=='MESH']);z1=max(p.z for p in P);cup=[p for p in P if p.z>z1-.03];cx=(min(p.x for p in cup)+max(p.x for p in cup))/2;cy=(min(p.y for p in cup)+max(p.y for p in cup))/2;r=(max(p.y for p in cup)-min(p.y for p in cup))/2
    m=bpy.data.materials.new('cof');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;B=N['Principled BSDF'];n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3.2;n.inputs['Detail'].default_value=6;n.inputs['Distortion'].default_value=1.6;rr=N.new('ShaderNodeValToRGB');rr.color_ramp.elements[0].position=.36;rr.color_ramp.elements[1].position=.66;rr.color_ramp.elements[0].color=hexc('#4a230d');rr.color_ramp.elements[1].color=hexc('#b9783c');L.new(n.outputs['Fac'],rr.inputs[0]);L.new(rr.outputs[0],B.inputs['Base Color']);B.inputs['Roughness'].default_value=.12;B.inputs['Coat Weight'].default_value=.6
    cyl(r*.90,.02,(cx,cy,z1-.17),m,0);return 32,0,.95
def search():
    g=GOLD();w=tex('Wood066','#8b4a24',2.2,rough=.45,bump=.25,coat=.7);P=[tor(.80,.075,(0,0,0),g,(90,0,0)),tor(.80,.05,(0,-.05,0),g,(90,0,0))]
    l=lathe([(0,.10),(.3,.09),(.55,.05),(.77,.0),(.55,-.05),(.3,-.09),(0,-.10)],pane('#e4f2ff',2.2),seg=96,sub=1);l.rotation_euler=(R(90),0,0);P.append(l)
    P+=[cyl(.085,.22,(0,0,-.98),g,.02),lathe([(0,-1.05),(.10,-1.05),(.12,-1.12),(.105,-1.22),(.13,-1.55),(.155,-1.85),(.15,-2.02),(.10,-2.12),(0,-2.14)],w)]
    e=group(P,(0,0,0),1);e.rotation_euler=(R(4),R(-42),R(16));return 6,0,.95
def cal():
    o=glb('calendar0');h=turn(o,(0,0,0));cells=[]
    for q in o:
        if q.type=='MESH' and any('Tanggalan' in (s.material.name if s.material else '') for s in q.material_slots):
            bpy.ops.object.select_all(action='DESELECT');q.select_set(True);C.view_layer.objects.active=q;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='LOOSE');bpy.ops.object.mode_set(mode='OBJECT');cells+=list(C.selected_objects)
    C.view_layer.update();pos=[]
    for q in cells: p=pts([q]);c=sum(p,Vector())/len(p);pos.append((c.z,c.x*math.cos(R(24))+c.y*math.sin(R(24)),q))
    z0=min(p[0] for p in pos);z1=max(p[0] for p in pos);x0=min(p[1] for p in pos);x1=max(p[1] for p in pos);col=['#3b86f0','#f7992f','#7a5cf0','#27b586'];M=[tex(None,c,rough=.45,coat=.3) for c in col]
    for z,x,q in pos:
        r_=min(2,int((z1-z)/(z1-z0+1e-6)*3));c=min(3,int((x-x0)/(x1-x0+1e-6)*4));q.data.materials.clear();q.data.materials.append(M[3 if c==(3 if r_==0 else 2 if r_==1 else 0) else r_])
    return 14,24,.95
def personal():
    o=glb('key0');h=turn(o,(0,0,0));bright(o,1.2)
    M={};
    for q in o:
        if q.type=='MESH': M[q.material_slots[0].material.name.split('.')[0]]=q
    P=pts([M['ring']]);top=max(p.z for p in P);low=min(p.z for p in P);piv=Vector((sum(p.x for p in P)/len(P),0,low+.03))
    for n,a in(('key_001',34),('key_002',-2),('key_003',-34)):
        q=M.get(n)
        if q: mw=q.matrix_world.copy();q.parent=None;q.matrix_world=Matrix.Translation(piv)@Matrix.Rotation(R(a),4,'Y')@Matrix.Translation(-piv)@mw
    return 6,10,.96
def lantern():
    g=GOLD();n=24;P=[];me=bpy.data.meshes.new('l');v=[];f=[];K=48;M=n*8
    for i in range(K+1):
        t=i/K;z=.62*(1-2*t);r=.80*(max(0,1-(z/.74)**2))**.5
        for j in range(M): a=2*math.pi*j/M;k=1-.030*(abs(math.sin(a*n/2))**.55*-1+1);v.append((r*k*math.cos(a),r*k*math.sin(a),z))
    for i in range(K):
        for j in range(M): f.append((i*M+j,(i+1)*M+j,(i+1)*M+(j+1)%M,i*M+(j+1)%M))
    me.from_pydata(v,[],f);o=bpy.data.objects.new('l',me);C.collection.objects.link(o);silk=tex('Fabric036','#c80f14',3,rough=.6,bump=.15,sheen=.3);I=silk.node_tree.nodes['Principled BSDF'].inputs;I['Emission Color'].default_value=hexc('#ff2d10');N=silk.node_tree.nodes;L=silk.node_tree.links;ge=N.new('ShaderNodeNewGeometry');sp=N.new('ShaderNodeSeparateXYZ');L.new(ge.outputs['Position'],sp.inputs[0]);ab=N.new('ShaderNodeMath');ab.operation='ABSOLUTE';L.new(sp.outputs['Z'],ab.inputs[0]);mr=N.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=.62;mr.inputs['From Max'].default_value=.0;mr.inputs['To Max'].default_value=.95;L.new(ab.outputs[0],mr.inputs['Value']);L.new(mr.outputs[0],I['Emission Strength']);fin(o,silk)
    for i in range(n):
        a=2*math.pi*i/n;tube([(.80*(max(0,1-(z/.74)**2))**.5*math.cos(a)*1.004,.80*(max(0,1-(z/.74)**2))**.5*math.sin(a)*1.004,z) for z in [.62*(1-2*q/14) for q in range(15)]],.0065,g)
    for s in(1,-1): cyl(.44,.10,(0,0,.66*s),g,.02);cyl(.36,.09,(0,0,.745*s),g,.02)
    tor(.10,.018,(0,0,.88),g,(90,0,0));ball(.075,(0,0,-.84),g);t=text('春',1.55,.004,g,(0,-.80,-.03),(90,0,0),SERIF,.003);red=tex('Fabric036','#d81a1e',4,rough=.8,bump=.3)
    random.seed(3)
    for i in range(46):
        a=random.random()*6.28;r=.085*random.random()**.5;x,y=r*math.cos(a),r*math.sin(a);tube([(x*.4,y*.4,-.88),(x,y,-1.10),(x*1.25,y*1.25,-1.44+random.uniform(-.03,.02))],.0075,red)
    return 4,0,.96
def wallet():
    o=glb('wallet11');h=turn(o,(0,0,0));hue(o,.53,1.05,1.05);P=pts(o);z1=max(p.z for p in P);x0=min(p.x for p in P);x1=max(p.x for p in P);y0=min(p.y for p in P);y1=max(p.y for p in P);w=x1-x0;ym=(y0+y1)/2
    for i,(c,dz,dx,rr) in enumerate((('#5f9e7c',.20,.02,-4),('#c79a5a',.13,-.03,3))):
        b=box((w*.80,.012,1.0),(dx,ym+.03*i-.01,z1-.5+dz),tex('Paper006',c,1.4,rough=.9,bump=.2),.004,(0,rr,0));q=box((w*.72,.014,.90),(dx,ym+.03*i-.011,z1-.5+dz),tex('Paper006','#e9efe0' if i==0 else '#f4e6cc',1.4,rough=.9,bump=.2),.003,(0,rr,0))
    return 14,-26,.95
def trip():
    o=load('vintage_suitcase');only(o,lambda q:'_01' in q.name);M=[q for q in bpy.data.objects if q.type=='MESH'];turn(M,(0,0,0));hue(M,.43,1.5,1.75);return 14,-30,.95
def trophy(): o=glb('award2');turn(o,(0,0,24));recolour(o,'#ffe2b0',strength=1);bright(o,1.15);return 8,0,.95
def flag():
    for q in bpy.data.objects:
        if q.type=='LIGHT' and q.location.y<-6: q.data.energy*=.35
    cloth=tex('Fabric036','#e0242b',2.2,rough=.7,bump=.18,sheen=.4);f=grid_(110,70,1.62,1.06,cloth)
    deform(f,lambda x,y,z:(lambda t:(x-.05*t,y-.10*t*t+.03*math.sin(7*t+2*y),.36*t**.55*math.sin(9.6*t+1.6*y+.5)+.06*math.sin(16*t-3*y)*t))(max(0,x/1.62+.5)))
    f.rotation_euler=(R(90),0,0);f.location=(.83,0,.50);solid(f,.014)
    cyl(.045,1.9,(0,0,.12),STEEL(),.0);ball(.095,(0,0,1.12),GOLD());return 8,-24,.95
def compass(): return compass_b()
def grid(): return grid_b()
def sea():
    r=sunset();s=[q for q in bpy.data.objects if q.type=='MESH' and len(q.data.vertices)<20000][0];s.is_holdout=True;return r
def note_sun(px):
    """where the sun ball lands in the picture, so NASA's photograph can take its place"""
    from bpy_extras.object_utils import world_to_camera_view as W
    s=[q for q in bpy.data.objects if q.type=='MESH' and q.is_holdout]
    if not s: return
    s=s[0];c=C.scene.camera;C.view_layer.update();p=W(C.scene,c,s.location);rt=c.matrix_world.to_3x3()@Vector((1,0,0));d=(s.location-c.location).length;rr=.86*d/math.sqrt(d*d-.86**2);e=W(C.scene,c,s.location+rt*rr);open(D+'o3/sun.txt','w').write(f'{p.x} {1-p.y} {e.x-p.x}')
BATCH3='wave drop rain_drop hail_ball flake sunset mug search cal personal lantern wallet trip trophy flag'.split()
if __name__=='__main__':
    px=int(os.environ.get('PX','256'));spp=int(os.environ.get('SPP','32'));out=os.environ.get('OUT',D+'o3/');os.makedirs(out,exist_ok=True)
    for n in(sys.argv[1:] or BATCH3):
        try:
            reset();studio(px=px,spp=spp);e,a,f=globals()[n]();frame(meshes(),elev=e,az=a,fill=f);note_sun(px);print(n,round(shot(out+n+'.png'),1),flush=True)
        except Exception as x:
            import traceback;print('ERR',n,repr(x)[:300],traceback.format_exc()[-400:],flush=True)

