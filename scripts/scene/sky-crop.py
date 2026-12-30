import numpy as np,subprocess,sys,cv2,os,json
from PIL import Image
M=dict(clear='rustig_koppie_puresky',fair='kloofendal_48d_partly_cloudy_puresky',glow='sunflowers_puresky',gold='mud_road_puresky',gray='overcast_soil_puresky',storm='kloppenheim_06_puresky',cloud='citrus_orchard_road_puresky',dusk='qwantani_dusk_2_puresky')
W,H=16384,8192;OLD='/home/claude/myshift/images/scene/sky/'
def rows(el):return (90-el)/180*H
def load(n):
    raw=f'{n}.raw'
    if not os.path.exists(raw):subprocess.run(['./hdrcrop',f'{n}.hdr',raw,str(int(rows(68))),str(int(rows(-3))+2)],check=True)
    r0=int(rows(68));a=np.memmap(raw,np.uint8,'r').reshape(-1,W,4);return a,r0
def lin(q):
    e=q[...,3].astype(np.int32);return np.where(e[...,None]>0,np.ldexp(q[...,:3].astype(np.float32)+.5,(e-136)[...,None]),0).astype(np.float32)
def small(a,f=16):
    h=a.shape[0]//f;o=np.zeros((h,W//f,3),np.float32)
    for y in range(h):o[y]=lin(np.asarray(a[y*f:y*f+f])).reshape(f,W//f,f,3).mean((0,2))
    return o
def find(key):
    a,r0=load(M[key]);s=small(a);old=np.asarray(Image.open(OLD+key+'.webp').convert('RGB')).astype(np.float32)/255
    # old picture: elevation 65 at the top to -3 at the bottom, 120 degrees wide
    sc=W/16/360;h=int(68*sc);w=int(120*sc);o=cv2.resize(old,(w,h),interpolation=cv2.INTER_AREA).mean(2);y0=int(round(3*sc));L=np.log(s.mean(2)+1e-4)[y0:y0+h]
    best=(-9,)
    for flip in(0,1):
        O=o[:,::-1] if flip else o;O=O-cv2.GaussianBlur(O,(0,0),12);O=(O-O.mean())/O.std();LL=np.hstack([L,L[:,:w]])
        B=LL-cv2.GaussianBlur(LL,(0,0),12)
        for x in range(0,W//16):
            p=B[:O.shape[0],x:x+w];p=(p-p.mean())/(p.std()+1e-6);c=float((p*O[:p.shape[0]]).mean())
            if c>best[0]:best=(c,x,flip)
    return best,s
if __name__=='__main__':
    R={}
    for k in (sys.argv[1:] or M):
        if not os.path.exists(M[k]+'.hdr'):print('wait',k);continue
        b,_=find(k);R[k]=b;print(k,'corr %.3f az0 %.2f flip %d'%(b[0],b[1]*16/W*360,b[2]),flush=True)
