import numpy as np,cv2,subprocess,sys
from topo import *
def shade(e,cell,ex,az,el,tag):
    e.astype(np.float32).tofile(f'{tag}.f32');n=e.shape[0]
    subprocess.check_call(['./shade',f'{tag}.f32',str(n),str(cell),str(ex),str(az),str(el),f'{tag}.out'])
    o=np.fromfile(f'{tag}.out',np.float32).reshape(2,n,n);return o[0],o[1]
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def ramp(x,stops):
    xs=[s[0] for s in stops];cs=lin(np.array([[int(s[1][i:i+2],16)/255 for i in (0,2,4)] for s in stops]))
    return np.stack([np.interp(x,xs,cs[:,k]) for k in range(3)],-1).astype(np.float32)
def mask(n,span,ox,oy):
    _,_,F=load('ta/package/nation-10t.json','nation');m=np.zeros((n,n),np.uint8)
    for _,P in F:
        for p in P:
            cv2.fillPoly(m,[np.round(np.array([[(merc(*q)[0]-ox)/span*n,(merc(*q)[1]-oy)/span*n] for q in p[0]])*256).astype(np.int32)],255,cv2.LINE_AA,8)
    return m.astype(np.float32)/255
def bake(e,mb,cell,n,span,ox,oy,tag):
    tw=mask(n,span,ox,oy)
    sm=cv2.GaussianBlur(e,(0,0),1.0)
    other=ss(-1,3,sm)
    # inside the Taiwan data window the official outline decides what is land; elsewhere elevation does
    near=cv2.GaussianBlur(cv2.dilate(tw,np.ones((3,3),np.uint8),iterations=max(2,int(9000/cell))),(0,0),2)
    land=np.where(near>.02,np.maximum(tw,0),other)
    land=np.clip(cv2.GaussianBlur(land.astype(np.float32),(0,0),.7),0,1)
    hl=np.where(land>.02,np.maximum(e,1.5),np.minimum(e,0))
    d=np.maximum(0,-cv2.GaussianBlur(np.where(land>.5,0,np.minimum(e,0)).astype(np.float32),(0,0),2200/cell))
    LS,LA=shade(np.where(land>.5,np.maximum(e,0),0).astype(np.float32),cell,3.0,318,40,tag+'L')
    # sea floor gets its own softer relief
    OS,OA=shade(-d,cell,4.5,318,46,tag+'O')
    a=lin(mb.astype(np.float32)/255)
    lum=(a@np.array([.2126,.7152,.0722],np.float32))[...,None]
    hyp=ramp(np.maximum(e,0),[(0,'8d9a72'),(120,'7f936a'),(500,'54784f'),(1400,'436a4e'),(2400,'5c7564'),(3100,'8a958c'),(3900,'d6dcd8')])
    alb=(a*2.6)*.72+lum*2.2*.28
    alb=alb*.55+hyp*.62*.45*1.35
    # the photo mosaic has open water over tidal flats: take the coastal strip from the height tint instead
    inner0=cv2.distanceTransform((land>=.5).astype(np.uint8),cv2.DIST_L2,5)*cell/1000
    k=((1-ss(1.5,5,inner0))*(1-ss(.035,.075,lum[...,0])))[...,None];alb=alb*(1-k)+hyp*.86*k
    sun=np.array([1.0,.93,.80],np.float32)*2.15;sky=np.array([.42,.56,.72],np.float32)*.72
    L=alb*(LS[...,None]*sun+(LA[...,None]**1.35)*sky*1.12)
    W=ramp(d,[(0,'3f98a3'),(18,'2b7f92'),(60,'1b6480'),(150,'144f6d'),(700,'0f3d5b'),(2000,'0b2f4b'),(4500,'08243d'),(7000,'061a2e')])
    W=W*(OS[...,None]*1.05+OA[...,None]*.42)
    m=land[...,None];C=W*(1-m)+L*m
    # shoreline: a thin bright wash just off the coast
    dist=cv2.distanceTransform((land<.5).astype(np.uint8),cv2.DIST_L2,5)*cell/1000
    C+=(np.exp(-dist/2.2)*(1-land)*.055)[...,None]*np.array([.55,1,1],np.float32)
    inner=cv2.distanceTransform((land>=.5).astype(np.uint8),cv2.DIST_L2,5)*cell/1000
    sdf=np.where(land>=.5,inner,-dist)
    return srgb(C),land,sdf,e
if __name__=='__main__':
    e9=np.load('e9.npy');c,land,sdf,_=bake(e9,cv2.resize(cv2.imread('m8.png')[...,::-1],(2048,2048),interpolation=cv2.INTER_CUBIC),280.,2048,1.,-.5,-.375,'d')
    np.save('detail.npy',(c*255+.5).astype(np.uint8));np.save('sdf.npy',sdf.astype(np.float32));np.save('land.npy',land)
    e7=np.load('e7.npy');c2,land2,sdf2,_=bake(e7,cv2.imread('m7.png')[...,::-1],1119.,1536,3.,-1.5,-1.5,'o')
    np.save('outer.npy',(c2*255+.5).astype(np.uint8));np.save('land2.npy',land2);np.save('sdf2.npy',sdf2.astype(np.float32))
    cv2.imwrite('ov.jpg',(np.hstack([cv2.resize(c,(1000,1000),interpolation=cv2.INTER_AREA),cv2.resize(c2,(1000,1000),interpolation=cv2.INTER_AREA)])*255)[...,::-1]);cv2.imwrite('ov2.jpg',(c[950:1650,700:1500]*255)[...,::-1])
