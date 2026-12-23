# Render the object set. Needs Python 3.13 with: pip install bpy numpy pillow
#   python render.py icons [names…]   → work/<name>.png
#   python render.py spin sun moon mug sunset
#   python pack.py [sun moon mug sunset] → images/ui3d/*.webp
import sys,os,math
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from models import *
import models
WORK=os.path.join(HERE,'work');os.makedirs(WORK,exist_ok=True)
mode,names=sys.argv[1],sys.argv[2:]
if mode=='icons':
    for n in names or ALL:
        # weather objects are wider, so the camera steps back
        reset();studio(168,80,2.8 if n[0]=='w' and n not in('wallet','wave') else 2.42);getattr(models,n)();shot(os.path.join(WORK,n+'.png'))
else:
    for n in names:
        reset();studio(208,48,2.42,elev=12);g=getattr(models,n)();b=g.rotation_euler.copy()
        for i in range(32):  # yaw −40° … +40°
            g.rotation_euler=(b.x,b.y,math.radians(-40+80*i/31));shot(os.path.join(WORK,f'spin-{n}-{i:02d}.png'))
