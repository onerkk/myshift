# photograph -> matte + disparity map (one stacked grey image) + numbers the shader needs
import sys;sys.path.insert(0,'/home/claude/pano')
import cv2,numpy as np,net
W,H=768,512
def blur(a,s): return cv2.GaussianBlur(a,(0,0),s)
def bake(b):
    h,w=b.shape[:2];k=960/w;b=cv2.resize(b,(960,max(200,round(h*k))),interpolation=cv2.INTER_AREA) if w>960 else b
    h,w=b.shape[:2];f=b.astype(np.float32)/255
    d=cv2.resize(net.depth(b).astype(np.float32),(w,h),interpolation=cv2.INTER_LINEAR);s=cv2.resize(net.sky(b).astype(np.float32),(w,h),interpolation=cv2.INTER_LINEAR)
    hi=np.percentile(d,99.3);lo=np.percentile(d[s<.3],1) if (s<.3).sum()>99 else d.min();n=np.clip((d-lo*.6)/max(1e-3,hi-lo*.6),0,1)
    zero=d<max(.02*hi,.03)
    sky=((s>.5)&(d<.12*hi))|(zero&(s>.12))
    # keep only sky connected to the top edge or large
    c,lab,st,_=cv2.connectedComponentsWithStats(sky.astype(np.uint8),8)
    keep=np.zeros(c,bool)
    for i in range(1,c): keep[i]=st[i,1]<=3 or st[i,4]>.012*w*h
    sky=keep[lab]
    # colour matting in a thin band: how far is each pixel between the nearby sky colour and the nearby object colour
    m=sky.astype(np.float32);r=max(3,round(w*.006));K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    inner=cv2.erode(sky.astype(np.uint8),K).astype(np.float32);outer=cv2.erode((~sky).astype(np.uint8),K).astype(np.float32)
    def near(mask,sg):
        z=blur(mask,sg)+1e-5;return blur(f*mask[...,None],sg)/z[...,None],z
    S,zs=near(inner,w*.022);F,zf=near(outer,w*.008)
    v=S-F;den=(v*v).sum(2)+1e-3;a=((f-F)*v).sum(2)/den;close=np.exp(-((f-S)**2).sum(2)/.010)
    a=np.clip(np.maximum(a*1.25-.18,close*1.15-.12),0,1)
    band=(inner<.5)&(outer<.5)&(zs>.004);m[band]=a[band];m[(inner>.5)]=1
    m=np.clip(cv2.bilateralFilter(m,5,.2,2),0,1) if sky.any() else m*0
    n=cv2.dilate(np.where(m>.5,0,n),np.ones((5,5),np.uint8))
    # the sky beside an outline takes that outline's disparity: roof and matte then slide together without tearing
    solidpx=cv2.erode((m<.35).astype(np.uint8),np.ones((5,5),np.uint8))
    if solidpx.any() and (m>.5).any():
        _,lab=cv2.distanceTransformWithLabels(1-solidpx,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);val=np.zeros(lab.max()+1,np.float32);val[lab[solidpx>0]]=n[solidpx>0];fill=val[lab]
        t=blur((solidpx==0).astype(np.float32),1.2);n=n*(1-t)+blur(fill,2.2)*t
    n=blur(n,1.0)
    solid=1-m;own=(f*m[...,None]).sum((0,1))/max(1,m.sum()) if m.sum()>50 else np.array([.75,.7,.66],np.float32)
    lin=f*f*(.35+.65*f);L=(lin*np.array([.10,.66,.24],np.float32)).sum(2);mean=float((L*solid).sum()/max(1,solid.sum()))
    g=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32);e=np.abs(cv2.Sobel(g,cv2.CV_32F,1,0))+np.abs(cv2.Sobel(g,cv2.CV_32F,0,1));e=blur(np.minimum(e,160),w*.02)*solid
    yy,xx=np.mgrid[0:h,0:w];ty=1-yy/h;wt=e*(.25+n)*np.exp(-((xx/w-.5)/.34)**2)*np.exp(-((ty-.42)/.30)**2)
    fx=float((wt*xx/w).sum()/max(1e-6,wt.sum()));sub=float((wt*n).sum()/max(1e-6,wt.sum()))
    rows=np.where((m>.7).mean(1)>.03)[0];hz=float(np.clip(1-(rows.max()/h) if len(rows) else .34,.20,.52))
    top=float((m[:max(2,h//60)]>.6).mean())
    out=np.zeros((H*3//2,W),np.uint8);out[:H]=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)*255;out[H:,:W//2]=cv2.resize(n,(W//2,H//2),interpolation=cv2.INTER_AREA)*255
    return out,dict(hz=round(hz,3),fx=round(fx,3),sub=round(sub,3),own=[round(float(x),3) for x in own[::-1]],mean=round(mean,4),gain=round(float(np.clip(.19/max(mean,.02),.62,1.9)),3),top=round(top,3),sky=round(float(m.mean()),3)),m
