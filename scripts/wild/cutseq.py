# film -> sequence of cut-out birds (RGBA), following the bird; usage: cutseq.py film t0 n crop out [sd]
import numpy as np,sys,os
from PIL import Image
from scipy import ndimage as nd
from cut_egret import frames
from cut2 import cut,bgmodel
from pymatting import estimate_alpha_cf,estimate_foreground_ml
from seg import seg
def find(f,prev,bright,vel=(0,0)):
    if prev is None:
        m=nd.binary_opening(f.min(2)>bright,iterations=1);l,c=nd.label(nd.binary_dilation(m,iterations=5));s=nd.sum(m,l,range(1,c+1));return nd.center_of_mass(m,l,int(np.argmax(s))+1)
    H,W=f.shape[:2];g=(prev[0]+vel[0],prev[1]+vel[1]);R=190;y0=int(min(max(g[0]-R,0),H-2*R));x0=int(min(max(g[1]-R,0),W-2*R));x=f[y0:y0+2*R,x0:x0+2*R].astype(np.float32)
    D=np.abs(x-np.median(x,1,keepdims=True)).max(2);m=nd.binary_opening(nd.gaussian_filter(D,.8)>30,iterations=2);l,c=nd.label(nd.binary_dilation(m,iterations=4))
    if not c:return g
    s=nd.sum(m,l,range(1,c+1));cm=np.array(nd.center_of_mass(m,l,range(1,c+1)))+[y0,x0];q=s/(1+(np.hypot(*(cm-np.array(g)).T)/55)**2);return tuple(cm[int(np.argmax(q))])
def tta(a):
    n=a.shape[0];k=seg(a);k=np.maximum(k,seg(a[:,::-1].copy())[:,::-1])
    for q in (.17,.27):
        m=int(n*q);z=np.zeros_like(k);z[m:n-m,m:n-m]=seg(a[m:n-m,m:n-m].copy());k=np.maximum(k,z)
    g=np.clip((a.astype(np.float32)-128)*1.8+128,0,255).astype(np.uint8);return np.maximum(k,seg(g))
def matte(a,mode,k=None):
    x=a.astype(np.float32);k=seg(a) if k is None else k
    if mode=='white':
        core=nd.binary_opening(x.min(2)>192,iterations=1);hole=nd.binary_dilation((k>.35)|core,iterations=14);B=bgmodel(x,hole);D=np.abs(x-B).max(2)
        strong=((D>34)&nd.binary_dilation(k>.22,iterations=10))|(k>.45)
    else: # plain sky
        b=np.median(np.concatenate([x[:8].reshape(-1,3),x[-8:].reshape(-1,3),x[:,:8].reshape(-1,3),x[:,-8:].reshape(-1,3)]),0);D=np.abs(x-b).max(2);strong=(D>42)|(k>.7)
    # keep every piece that the model also believes in, near the largest one; the shadow on the water is not part of the bird
    sure=(k>.30)&strong;l,c=nd.label(nd.binary_dilation(strong,iterations=3));s=nd.sum(k*sure,l,range(1,c+1)) if c else np.array([0.]);j=int(np.argmax(s))+1
    cy,cx=nd.center_of_mass(sure&(l==j)) if s.max()>0 else (k.shape[0]/2,k.shape[1]/2);cm=np.array(nd.center_of_mass(sure+1e-6,l,range(1,c+1))) if c else np.zeros((1,2))
    keep=[i+1 for i in range(c) if s[i]>12 and np.hypot(cm[i][0]-cy,cm[i][1]-cx)<k.shape[0]*.40];strong&=np.isin(l,keep);strong=nd.binary_fill_holes(nd.binary_closing(strong,iterations=2)|strong)
    fg=nd.binary_erosion(strong,iterations=2)&((k>.55)|(D>60));unk=nd.binary_dilation(strong,iterations=5 if mode=='white' else 7)
    tri=np.zeros(k.shape);tri[unk]=.5;tri[fg]=1;im=x.astype(np.float64)/255
    al=estimate_alpha_cf(im,tri,laplacian_kwargs={'epsilon':1e-5});al=np.clip((al-.05)/.90,0,1);l3,_=nd.label(al>.08);v=np.unique(l3[strong&(al>.08)]);al*=nd.binary_dilation(np.isin(l3,v[v>0]),iterations=1)
    return np.dstack([estimate_foreground_ml(im,al),al]).astype(np.float32)
if __name__=='__main__':
    f,t0,n,R,out,mode=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6];os.makedirs(out,exist_ok=True)
    W,H,vf=(1024,576,'scale=1024:576:flags=lanczos') if mode=='sky' and '/ob/' in os.path.abspath(f) else (1920,1080,None)
    A=frames(f,t0,n,W,H,vf);P=[];p=None
    for a in A:
        if mode=='sky':
            x=a.astype(np.float32);b=np.median(np.concatenate([x[:20].reshape(-1,3),x[-20:].reshape(-1,3)]),0);m=nd.binary_opening(np.abs(x-b).max(2)>(26 if W<1100 else 34),iterations=2);l,c=nd.label(nd.binary_dilation(m,iterations=6));z=nd.sum(m,l,range(1,c+1)) if c else [0];p=nd.center_of_mass(m,l,int(np.argmax(z))+1) if c else p
        else:v=(np.array(P[-1])-np.array(P[-2])) if len(P)>1 else (0,0);p=find(a,p,200,v)
        P.append(p)
    P=np.array(P);S=np.stack([nd.gaussian_filter1d(P[:,i],7,mode='nearest') for i in (0,1)],1);np.save(out+'/track.npy',np.stack([P,S]))
    for i,a in enumerate(A):
        o=f'{out}/{i:04d}.png'
        if os.path.exists(o):continue
        cy,cx=[int(round(v)) for v in S[i]];y0=min(max(cy-R,0),H-2*R);x0=min(max(cx-R,0),W-2*R);r=matte(a[y0:y0+2*R,x0:x0+2*R].copy(),mode)
        # keep the bird on the smoothed track even when the crop met the frame edge
        q=np.zeros_like(r);dy,dx=y0-(cy-R),x0-(cx-R);q[max(dy,0):2*R+min(dy,0),max(dx,0):2*R+min(dx,0)]=r[max(-dy,0):2*R-max(dy,0),max(-dx,0):2*R-max(dx,0)]
        Image.fromarray((np.clip(q,0,1)*255+.5).astype(np.uint8),'RGBA').save(o)
        if i%20==0:print(i,flush=True)
    print('DONE',flush=True)
