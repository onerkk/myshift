import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from objects3 import *
import objects3,json
from bpy_extras.object_utils import world_to_camera_view as W
reset();studio(px=320,spp=1);e,az,f=objects3.sea();frame(meshes(),elev=e,az=az,fill=f);c=C.scene.camera;C.view_layer.update();rt=c.matrix_world.to_3x3()@Vector((1,0,0));P=[]
for i in range(32):
    p=Matrix.Rotation(R(-40+80*i/31),3,'Z')@Vector((0,.42,.10));q=W(C.scene,c,p);d=(p-c.location).length;e=W(C.scene,c,p+rt*(.86*d/math.sqrt(d*d-.86**2)));P.append((q.x,1-q.y,e.x-q.x))
json.dump(P,open(D+'spin/sun.json','w'));print(P[0],P[16],P[31])
