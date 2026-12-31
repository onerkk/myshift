#!/usr/bin/env python3
"""Atlas for the weather window on each calendar block → images/scene/cells.webp (1024×512)
     0,0      four real sky photographs, 256 each: fair · cloud · overcast · storm (crops of images/scene/sky)
     0,256    frost on a window pane, 512×256: crystal map from a real photograph (Tsyganov Sergey, CC0, Wikimedia Commons
              "Window frost 2015 02"), evened out so light and dark ribs stay and the sky behind it goes
     512,256  two real lightning bolts, 128×256 each (from images/scene/bolts.webp)
     768,256  the real moon, 128×128 (from images/scene/moon.webp)
   usage: python3 scripts/scene/cells.py <frost photo>"""
import sys,os
import numpy as np
from PIL import Image
try:
    from scipy.ndimage import gaussian_filter as blur
except ImportError:
    import cv2
    blur=lambda a,s:cv2.GaussianBlur(a.astype('float32'),(0,0),s)
ROOT=os.path.join(os.path.dirname(__file__),'..','..','images','scene')
out=Image.new('RGB',(1024,512))
def sky(name,x,y,s,gain=(1.0,1.0,1.0),gamma=1.0,sat=1):
    im=Image.open(os.path.join(ROOT,'sky',name+'-hd.webp')).convert('RGB');k=im.size[0]/2048
    im=im.crop([round(v*k) for v in(x,y,x+s,y+s)]).resize((256,256),Image.LANCZOS)
    a=np.clip(np.asarray(im,float)/255*np.array(gain),0,1)**gamma
    if sat!=1:
        y=(a*[.299,.587,.114]).sum(2,keepdims=True);a=np.clip(y+(a-y)*sat,0,1)
    return Image.fromarray((a*255).astype('uint8'))
out.paste(sky('fair',250,360,680,(1.0,1.02,1.04),1.12,1.45),(0,0))
out.paste(sky('cloud',60,0,700,(.95,1.02,1.17),1.15,1.35),(256,0))        # evening light taken out: white clouds on blue
out.paste(sky('gray',900,250,800,(.95,.97,.98),1.7),(512,0))
out.paste(sky('storm',1000,300,760,(.99,1.02,1.06),1.25),(768,0))
f=np.asarray(Image.open(sys.argv[1]).convert('L').crop((330,60,1230,510)),float)      # the sharpest ferns
def even(a,s):
    d=a-blur(a,s);return d/(np.sqrt(blur(d*d,s*1.6))+2)
n=even(blur(f,1.1),14)*.62+even(blur(f,3.2),42)*.62
n=np.clip(.5+n*.24,0,1)
out.paste(Image.fromarray((n*255).astype('uint8')).resize((512,256),Image.LANCZOS).convert('RGB'),(0,256))
b=Image.open(os.path.join(ROOT,'bolts.webp')).convert('L')
for i,(x,y) in enumerate([(90,0),(40,512)]):
    c=np.asarray(b.crop((x,y+(0 if i==0 else 12),x+380,y+506)),float)
    e=np.clip(np.minimum(np.arange(380),np.arange(380)[::-1])/60,0,1)[None,:]                 # no hard edge at the sides
    out.paste(Image.fromarray((c*e).astype('uint8')).resize((128,256),Image.LANCZOS).convert('RGB'),(512+128*i,256))
m=Image.open(os.path.join(ROOT,'moon.webp')).convert('RGBA');bb=m.getchannel('A').getbbox();m=m.crop(bb).resize((120,120),Image.LANCZOS)
disc=Image.new('RGB',(128,128));disc.paste(m.convert('RGB'),(4,4),m.getchannel('A'));out.paste(disc,(768,256))
p=os.path.join(ROOT,'cells.webp');out.save(p,quality=82,method=6);print(os.path.getsize(p))
