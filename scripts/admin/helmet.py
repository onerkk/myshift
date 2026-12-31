# two passes of the same scanned helmet: shell white (minus) shell black = what the colour of the plastic does; shell black = reflections, straps, shadows
import os,sys,re,math
os.environ['OBJ']='/home/claude/obj/';sys.path.insert(0,'/home/claude/myshift/scripts/ui3d')
from rk import *
R=math.radians;src=open('/home/claude/myshift/scripts/ui3d/objects.py').read()
exec(re.search(r'def turn\(.*?(?=\ndef )',src,re.S).group(0),globals())
def shell(objs,v):
    done=set()
    for o in objs:
        if o.type!='MESH': continue
        for s in o.material_slots:
            m=s.material
            if not m or m.name in done: continue
            done.add(m.name);b=m.node_tree.nodes.get('Principled BSDF');N=m.node_tree.nodes;L=m.node_tree.links;i=b.inputs['Base Color'];sk=i.links[0].from_socket
            sp=N.new('ShaderNodeSeparateColor');L.new(sk,sp.inputs[0]);su=N.new('ShaderNodeMath');su.operation='SUBTRACT';L.new(sp.outputs[0],su.inputs[0]);L.new(sp.outputs[1],su.inputs[1])
            mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.use_clamp=True;mu.inputs[1].default_value=2.6;L.new(su.outputs[0],mu.inputs[0])
            x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[7].default_value=(v,v,v,1);L.new(mu.outputs[0],x.inputs['Factor']);L.new(sk,x.inputs[6]);L.new(x.outputs[2],i)
            b.inputs['Roughness'].default_value=.26
            for q in list(b.inputs['Roughness'].links): L.remove(q)
            b.inputs['Coat Weight'].default_value=.35;b.inputs['Coat Roughness'].default_value=.07
px=int(sys.argv[1]);spp=int(sys.argv[2]);az=float(sys.argv[3]) if len(sys.argv)>3 else 60;tag=sys.argv[4] if len(sys.argv)>4 else ''
for nm,v in(('w',.86),('k',.0)):
    reset();studio(px=px,spp=spp,view='Standard',exposure=-.25);b=glb('safety_helmet1');turn(b,(0,0,az));shell(b,v)
    frame([o for o in b if o.type=='MESH'],elev=14,az=0,fill=.94);print(nm,shot(f'/home/claude/obj/adm/h{tag}-{nm}.png'))
