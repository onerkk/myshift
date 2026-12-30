import numpy as np,cv2,sys
O=__import__('os').environ.get('OBJ','./');S=O+'sky/'
def cut(name,x0,y0,x1,y1,gain=1.0,seed=None,keep=1,soft=1.0,lo=.06,hi=.92):
    """cut one cloud out of a real sky: how blue a pixel still is tells how much sky shines through"""
    im=cv2.imread(S+name+'.jpg')[y0:y1,x0:x1].astype(np.float32)/255;h,w=im.shape[:2];b,g,r=[im[...,i] for i in range(3)]
    # the sky behind: a smooth fit through the bluest pixels
    d=b-r;yy,xx=np.mgrid[0:h,0:w];m=d>np.percentile(d,62);A=np.stack([np.ones(m.sum()),xx[m]/w,yy[m]/h,(xx[m]/w)**2,(yy[m]/h)**2],1);F=np.stack([np.ones(h*w),xx.ravel()/w,yy.ravel()/h,(xx.ravel()/w)**2,(yy.ravel()/h)**2],1)
    sky=np.stack([(F@np.linalg.lstsq(A,im[...,i][m],rcond=None)[0]).reshape(h,w) for i in range(3)],-1)
    ds=np.maximum(.05,sky[...,0]-sky[...,2]);t=1-d/ds;a=np.clip((t-lo)/(hi-lo),0,1);a=a**soft
    # only the cloud in the middle
    n,L,st,ce=cv2.connectedComponentsWithStats((a>.22).astype(np.uint8),8)
    order=sorted(range(1,n),key=lambda i:-st[i,4])[:keep] if seed is None else [L[seed[1]-y0,seed[0]-x0]]
    keepm=np.isin(L,order).astype(np.float32);keepm=cv2.GaussianBlur(cv2.dilate(keepm,np.ones((25,25))),(0,0),7);a=a*np.clip(keepm*1.3-.1,0,1)
    c=(im-(1-a[...,None])*sky)/np.maximum(a[...,None],.12);c=np.clip(c,0,1.15)
    grey=c.mean(-1,keepdims=True);c=grey+(c-grey)*.45;c=np.clip(c*gain,0,1)
    return np.dstack([c,a])
def trim(q,pad=6):
    ys,xs=np.where(q[...,3]>.04);return q[max(0,ys.min()-pad):ys.max()+pad,max(0,xs.min()-pad):xs.max()+pad]
C={'A':('kloofendal_48d_partly_cloudy_puresky',2800,1100,3760,1660),'B':('kloofendal_48d_partly_cloudy_puresky',1300,1120,2380,1600),'C':('kloofendal_48d_partly_cloudy_puresky',4780,1200,5600,1720),'D':('kloofendal_48d_partly_cloudy_puresky',6150,1330,7420,1800),'E':('kloofendal_48d_partly_cloudy_puresky',5500,300,7850,1180),'F':('golden_gate_hills',1700+0,980,3000,1560),'G':('clarens_midday',5700-2048-3400+5800,1000,7000,1800),'H':('sunflowers_puresky',2100,350,3700,1080),'I':('sunflowers_puresky',5400,850,7000,1450),'J':('fouriesburg_mountain_midday',4500,1100,5300,1700)}
if __name__=='__main__':
    n=5;w,h=370,250;s=np.zeros((2*h*2,n*w,3),np.float32)
    for k,(i,v) in enumerate(C.items()):
        q=trim(cut(*v));cv2.imwrite(f'{O}cloud-{i}.png',(q*255).astype(np.uint8));f=min((w-20)/q.shape[1],(h-20)/q.shape[0]);q=cv2.resize(q,None,fx=f,fy=f,interpolation=cv2.INTER_AREA);x,y=(k%n)*w,(k//n)*h
        for j,bg in enumerate(((54,30,17),(150,96,40))):
            Y=y+j*2*h;s[Y:Y+h,x:x+w]=np.array(bg)/255;p=s[Y+10:Y+10+q.shape[0],x+10:x+10+q.shape[1]];p[:]=p*(1-q[...,3:])+q[...,:3]*q[...,3:]
    cv2.imwrite('/tmp/clouds.jpg',(s*255).clip(0,255).astype(np.uint8),[1,90])
