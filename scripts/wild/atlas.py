import numpy as np,glob,json,os
from PIL import Image
from scipy import ndimage as nd
os.makedirs('out/a',exist_ok=True)
def load(f):return np.asarray(Image.open(f)).astype(np.float32)/255
def warp(a,dy,dx,h,w,sc=1.0):
    # premultiplied resample onto an h x w canvas whose centre is (dy,dx) of the source
    p=a.copy();p[...,:3]*=p[...,3:];yy,xx=np.mgrid[0:h,0:w].astype(np.float32);Y=(yy-(h-1)/2)/sc+dy;X=(xx-(w-1)/2)/sc+dx;q=p if sc>=1 else nd.gaussian_filter(p,(.42/sc-.2,.42/sc-.2,0))
    return np.dstack([nd.map_coordinates(q[...,c],[Y,X],order=1,mode='constant') for c in range(4)])
def solid(a,t=.96):
    # the outermost pixels still carry the colour of the sky behind them: give them the colour of the nearest solid part
    m=a[...,3]>t
    if m.sum()<50:return a
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);b=a.copy();b[...,:3]=a[...,:3][i[0],i[1]];k=np.clip((a[...,3:]-.80)/.16,0,1);b[...,:3]=b[...,:3]*(1-k)+a[...,:3]*k;return b
def save(F,cols,name,q=86):
    h,w=F[0].shape[:2];rows=-(-len(F)//cols);A=np.zeros((rows*h,cols*w,4),np.float32)
    for i,f in enumerate(F):A[(i//cols)*h:(i//cols+1)*h,(i%cols)*w:(i%cols+1)*w]=f
    al=np.clip(A[...,3:],0,1);C=np.where(al>.003,A[...,:3]/np.maximum(al,.003),0)
    # bleed colour outwards so that scaled edges do not turn dark
    m=al[...,0]>.05
    idx=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);C=C[idx[0],idx[1]]
    al=np.where(al<.035,0,al);im=Image.fromarray((np.clip(np.dstack([C,al]),0,1)*255+.5).astype(np.uint8),'RGBA');im.save(f'out/a/{name}.webp',quality=q,method=6,exact=True);print(name,im.size,os.path.getsize(f'out/a/{name}.webp')//1024,'KB',len(F),'frames',w,h)
    return dict(n=len(F),c=cols,r=rows,w=w,h=h)
M={}
# --- great egret: one wing beat (12 frames at 30/s), locked on bill tip and feet
F=[load(f'act/eg3/{i:04d}.png') for i in range(14,26)];P=[]
for a in F:
    al=a[...,3]>.45;l,c=nd.label(al);s=nd.sum(al,l,range(1,c+1));al=l==int(np.argmax(s))+1;ys,xs=np.where(al);x0,x1=np.percentile(xs,.15),np.percentile(xs,99.9);yb=np.median(ys[xs<=x0+6]);yf=np.median(ys[xs>=x1-6]);P.append((x0,yb,x1,yf))
P=np.array(P);L=P[:,2]-P[:,0];print('length',L.round(0));cx=P[:,0]+np.median(L)*.52;cy=P[:,1]*.6+P[:,3]*.4
from scipy.ndimage import gaussian_filter1d
E=[warp(a,cy[i]-4,cx[i],196,232) for i,a in enumerate(F)]
M['egret']=dict(save(E,4,'egret'),fps=30,m=round(float(232/np.median(L)*1.0),3),face=-1)
# --- kestrel hanging in the wind: 96 frames at 25/s, the cut chosen where the last pose meets the first
G=sorted(glob.glob('act/ks/0*.png'))[:160];S=[solid(load(f)) for f in G];sm=[nd.zoom(a[...,3],.08,order=1) for a in S];best=None
for i in range(0,60):
    for j in range(i+74,min(i+101,len(S))):
        d=float(np.abs(sm[i]-sm[j]).mean()+.6*np.abs(sm[i+1]-sm[min(j+1,len(S)-1)]).mean())
        if best is None or d<best[0]:best=(d,i,j)
print('kestrel loop',best);S=S[best[1]:best[2]];U=np.max([a[...,3] for a in S],0);ys,xs=np.where(U>.3);by=(ys.min()+ys.max())/2;bx=(xs.min()+xs.max())/2;bw=max(xs.max()-xs.min(),(ys.max()-ys.min())*1.25)+16;sc=208/bw
E=[warp(a,by,bx,int(208/1.25),208,sc) for a in S];M['kestrel']=dict(save(E,10,'kestrel',80),fps=25,m=round(float(bw/(450/0.72)),3),face=1)
# --- osprey circling
G=sorted(glob.glob('act/os/0*.png'))
if len(G)>120:
    S=[solid(load(f)) for f in G];S=[a for a in S if a[...,3].max()>.6];sm=[nd.zoom(a[...,3],.1,order=1) for a in S];best=None
    for i in range(0,len(S)-70):
        for j in range(i+60,min(i+101,len(S)-1)):
            d=float(np.abs(sm[i]-sm[j]).mean())
            if best is None or d<best[0]:best=(d,i,j)
    print('osprey loop',best);S=S[best[1]:best[2]];U=np.max([a[...,3] for a in S],0);ys,xs=np.where(U>.3);by=(ys.min()+ys.max())/2;bx=(xs.min()+xs.max())/2;bw=max(xs.max()-xs.min(),(ys.max()-ys.min())*1.1)+14;sc=min(1,190/bw)
    E=[warp(a,by,bx,int(190/1.1),190,sc) for a in S];M['osprey']=dict(save(E,10,'osprey',80),fps=30,m=1.1,face=-1)
json.dump(M,open('out/a/meta.json','w'));print(M)
