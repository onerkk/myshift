
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from objects3 import *
import objects3
out=D+'spin/';os.makedirs(out,exist_ok=True);which=sys.argv[1];a,b=int(sys.argv[2]),int(sys.argv[3])
reset();studio(px=320,spp=40);e,az,f=getattr(objects3,which)();frame(meshes(),elev=e,az=az,fill=f)
cam=C.scene.camera;base=cam.matrix_world.copy();ctr=Vector((0,0,0));piv=bpy.data.objects.new('p',None);C.collection.objects.link(piv)
# the object turns, the lamps and the camera stay
tops=[o for o in bpy.data.objects if o.parent is None and o.type not in('CAMERA','LIGHT') and o is not piv]
for o in tops: o.parent=piv
for i in range(a,b):
    piv.rotation_euler=(0,0,R(-40+80*i/31));C.view_layer.update();shot(f'{out}{which}-{i:02d}.png')
    if which=='sea' and i==0: note_sun(320)
