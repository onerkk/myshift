"""One struck coin in six metals, seen from the same angle; v4/pay.js piles them up (one coin = NT$1,000)."""
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from objects2 import *
OUT=D+'coins/';os.makedirs(OUT,exist_ok=True)
METAL=dict(gold=('Metal034',None,1,1.3),silver=('Metal048A','#e6ebf1',1,1.7),copper=('Metal048A','#ea9a6a',1,1.6),green=('Metal048A','#6cc3a0',.95,1.7),red=('Metal048A','#e4685a',.95,1.6))
reset();studio(px=256,spp=int(os.environ.get('SPP','96')),card=.9);C.scene.render.resolution_x=384;C.scene.render.resolution_y=192
m=GOLD();h=coin((0,0,0),(0,0,0),m,'$',1.25,.007);h.scale=(1,1,.42);P=[o for o in bpy.data.objects if o.type in('MESH','FONT','CURVE')]
d=bpy.data.cameras.new('c');d.type='ORTHO';d.ortho_scale=1.10;cam=bpy.data.objects.new('c',d);C.collection.objects.link(cam);C.scene.camera=cam;e=R(21);v=Vector((0,-math.cos(e),math.sin(e)));cam.location=v*6;cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler();d.clip_end=30
# the faces look up: give them something bright behind to mirror
l=bpy.data.lights.new('b','AREA');l.shape='RECTANGLE';l.size=7;l.size_y=3.4;l.energy=290;l.color=(1,.985,.96);bo=bpy.data.objects.new('b',l);C.collection.objects.link(bo);bo.location=(-.8,6.2,3.1);bo.rotation_euler=(-Vector(bo.location)).to_track_quat('-Z','Y').to_euler()
# how far apart two stacked coins are, in pixels of this picture
print('step px',.184*.42*math.cos(e)/1.10*384,'width px',1.0*1.011/1.10*384)
for n,(t,c,me,ro) in METAL.items():
    q=tex(t,c,2.2,metal=me,rough=ro,bump=.10)
    for o in P:
        o.data.materials.clear();o.data.materials.append(q)
    for k,a in enumerate((0,71,163)): h.rotation_euler=(0,0,R(a));C.view_layer.update();shot(f'{OUT}{n}-{k}.png')
