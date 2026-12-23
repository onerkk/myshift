import numpy as np,cv2,os
from PIL import Image
from bake import ss
O='../../images/radar3d';os.makedirs(O,exist_ok=True)
def sv(a,n,**k): Image.fromarray(a).save(f'{O}/{n}.webp',method=6,**k);print(n,a.shape,os.path.getsize(f'{O}/{n}.webp')//1024,'KB')
d=np.load('detail.npy');sv(np.load('hi.npy'),'relief',quality=84);sv(cv2.resize(d,(1024,1024),interpolation=cv2.INTER_AREA),'relief-mid',quality=80)
o=np.load('outer.npy');sv(cv2.resize(o,(1152,1152),interpolation=cv2.INTER_AREA),'relief-wide',quality=76)
e=np.load('e9.npy');land=np.load('land.npy');sdf=np.load('sdf.npy')
h=cv2.resize(np.where(land>.5,np.maximum(e,0),0).astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)
g=cv2.resize(sdf,(512,512),interpolation=cv2.INTER_AREA)
R=np.clip(np.sqrt(h/4000)*255,0,255);G=np.clip(128+g*8,0,255)
sv(np.stack([R,G,R*0],-1).round().astype(np.uint8),'height',lossless=True)
def lights(f,n,s):
    b=cv2.imread(f)[...,::-1].astype(np.float32)/255;l=np.clip((b@np.array([.4,.4,.2])-.09)/.91,0,1)**1.25
    l=cv2.resize(l.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA);a=(l*255).round().astype(np.uint8);sv(a,s,quality=72)
lights('b8.png',1024,'lights');lights('b7.png',768,'lights-wide')
