# Pictures of the manpower rack (admin site).  OBJ = the work folder of scripts/ui3d; first run helmet.py there (Blender) for h-w.png and h-k.png.
#   hat-d.webp  what the colour of the plastic does (multiply with the colour of the unit)
#   hat-k.webp  reflections, straps and shadows (add)
#   shelf.webp  one row of a steel shelf, repeats both ways: 64 px of air, the top of the board, the front lip
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d as G
O=os.environ.get('OBJ','/home/claude/obj/');R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../images/admin/')
W,K=[np.asarray(Image.open(O+'adm/h-'+n+'.png').convert('RGBA')).astype(float)/255 for n in'wk']
A=W[...,3:];D=np.clip((W[...,:3]-K[...,:3])*.97,0,1)**1.3;k=np.clip(K[...,:3]-.01,0,1)
yy=np.linspace(0,1,A.shape[0])[:,None,None];D*=1.03-.16*np.clip((yy-.55)/.4,0,1) # the lower rim sits in its own shade
ys,xs=np.where(A[...,0]>.02);box=(xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3);print('helmet',box)
for n,c in(('hat-d',D),('hat-k',k)):
    q=np.dstack([c*A,A]) # shrink with the edges weighted, then undo
    im=[Image.fromarray(q[...,i].astype('float32'),'F').crop(box) for i in range(4)];w=264;h=round(w*im[0].height/im[0].width);z=np.dstack([np.asarray(i.resize((w,h),Image.LANCZOS)) for i in im]);a=np.clip(z[...,3:],0,1)
    Image.fromarray((np.dstack([np.clip(z[...,:3]/np.maximum(a,1e-3),0,1),a])*255).round().astype('uint8'),'RGBA').save(R+n+'.webp',quality=88,method=6);print(n,w,h,os.path.getsize(R+n+'.webp'))
# steel: the scan gives the grain, drawn out sideways like brushed sheet
g=np.asarray(Image.open(O+'tex/Metal034/Color.jpg').convert('L').resize((1024,1024))).astype(float);g=g/g.mean();T=512
grain=G(g[300:500,:T],14,axis=1,mode='wrap')*.6+G(g[500:700,:T],60,axis=1,mode='wrap')*.4;grain=(grain-grain.mean())/grain.std()
H=200;im=np.zeros((H,T,4));c=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
def band(y0,y1,stops,al=1.,amp=6):
    for y in range(y0,y1):
        t=(y-y0)/max(1,y1-y0-1);i=max(j for j,(p,_) in enumerate(stops) if p<=t+1e-9);p,a=stops[i];q,b=stops[min(i+1,len(stops)-1)];f=0 if q==p else(t-p)/(q-p);col=c(a)*(1-f)+c(b)*f
        im[y,:,:3]=np.clip(col+grain[y%200][:,None]*amp,0,255);im[y,:,3]=255*al
band(116,140,[(0,'#2b323a'),(.35,'#59636d'),(1,'#aab4be')],amp=5)      # top of the board, darker towards the wall
band(140,143,[(0,'#f4f8fc'),(1,'#c9d2da')],amp=2)                     # front edge catches the lamp
band(143,190,[(0,'#9ba6b1'),(.12,'#808b97'),(.7,'#5d6771'),(1,'#454d56')],amp=5)
band(190,193,[(0,'#aeb8c2'),(1,'#59626b')],amp=2)                     # folded lower edge
for y in range(193,200): im[y,:,3]=150*(1-(y-193)/9);im[y,:,:3]=6
for y in range(0,46): im[y,:,3]=np.maximum(im[y,:,3],118*(1-y/46)**1.6);im[y,:,:3]=5   # shade under the board above
for y in range(84,116): im[y,:,3]=np.maximum(im[y,:,3],96*((y-84)/32)**2);im[y,:,:3]=5 # where the board meets the wall
Image.fromarray(im.round().astype('uint8'),'RGBA').save(R+'shelf.webp',quality=86,method=6,alpha_quality=90);print('shelf',os.path.getsize(R+'shelf.webp'))
