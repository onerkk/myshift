# the admin site's icon: the app's own gear, with the real safety helmet where the clock face is.  OBJ = work folder of scripts/ui3d (helmet.py renders h-w.png and h-k.png there)
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');O=os.environ.get('OBJ','/home/claude/obj/');N=1024
base=Image.open(R+'/icons/icon-maskable-512.png').convert('RGB').resize((N,N),Image.LANCZOS).convert('RGBA')
# dial: found from the picture itself, the bright steel ring around the clock face
g=np.asarray(base.convert('L')).astype(float);yy,xx=np.mgrid[0:N,0:N];cx=cy=N/2;r=np.hypot(xx-cx,yy-cy);prof=[g[(r>=q)&(r<q+4)].mean() for q in range(200,400,4)];rim=200+4*int(np.argmax(np.diff(prof)));print('steel begins at',rim)
D=rim+10;t=np.clip(np.hypot(xx-cx+D*.28,yy-cy+D*.5)/(D*1.5),0,1)[...,None];face=np.array([64,78,94.])*(1-t)+np.array([14,19,26.])*t
S=4;m=Image.new('L',(N*S//2,N*S//2),0);k=S/2;ImageDraw.Draw(m).ellipse([(cx-D)*k,(cy-D)*k,(cx+D)*k,(cy+D)*k],fill=255);m=m.resize((N,N),Image.LANCZOS);base.paste(Image.fromarray(face.astype('uint8'),'RGB'),(0,0),m)
sh=np.clip((r-(D-34))/34,0,1)*(r<D);base=Image.alpha_composite(base,Image.fromarray(np.dstack([np.zeros((N,N,3)),sh**2*150]).astype('uint8'),'RGBA'))   # the ring throws its shade inwards
W,K=[np.asarray(Image.open(O+'adm/h-'+n+'.png').convert('RGBA')).astype(float)/255 for n in'wk'];A=W[...,3:]
c=np.array([246,164,44])/255.;h=np.clip(np.clip((W[...,:3]-K[...,:3])*.97,0,1)**1.3*c+np.clip(K[...,:3]-.01,0,1),0,1);hat=Image.fromarray((np.dstack([h,A])*255).round().astype('uint8'),'RGBA');hat=hat.crop(hat.getchannel('A').getbbox())
w=round(D*1.62);hat=hat.resize((w,round(w*hat.height/hat.width)),Image.LANCZOS);x=round(cx-hat.width/2);y=round(cy-hat.height/2-D*.02)
s=Image.new('RGBA',(N,N),(0,0,0,0));s.paste((0,0,0,190),(x,y+round(D*.09)),hat.getchannel('A'));base=Image.alpha_composite(base,s.filter(ImageFilter.GaussianBlur(D*.06)));q=Image.new('RGBA',(N,N),(0,0,0,0));q.paste(hat,(x,y),hat);base=Image.alpha_composite(base,q)
for n in(192,512): base.convert('RGB').resize((n,n),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.1,60,2)).save(f'{R}/admin/icon-{n}.png',optimize=True);print(n,os.path.getsize(f'{R}/admin/icon-{n}.png'))
