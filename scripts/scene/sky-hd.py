import crop as c,numpy as np,cv2,os,sys
from PIL import Image
T=dict(clear=('rustig_koppie_puresky',98.0),fair=('kloofendal_48d_partly_cloudy_puresky',106.17),glow=('citrus_orchard_road_puresky',112.15),gold=('kloppenheim_06_puresky',127.97),gray=('mud_road_puresky',130.08),storm=('overcast_soil_puresky',188.09),cloud=('sunflowers_puresky',95.98),dusk=('qwantani_dusk_2_puresky',127.97))
OW,OH=3072,1740
def region(n,az0):
    a,r0=c.load(n);x0=int(az0/360*c.W);nx=int(120/360*c.W);y0=int(c.rows(65))-r0;ny=int(68/180*c.H);out=np.zeros((ny,nx,3),np.float32)
    for y in range(0,ny,64):
        q=np.asarray(a[y0+y:y0+min(y+64,ny)]);idx=(np.arange(nx)+x0)%c.W;out[y:y+q.shape[0]]=c.lin(q[:,idx])
    return out
def lut(x,y,bins=220):
    lx=np.log(x+1e-4);e=np.quantile(lx,np.linspace(0,1,bins+1));e=np.unique(e);m=np.clip(np.digitize(lx,e)-1,0,len(e)-2);cx=[];cy=[]
    for i in range(len(e)-1):
        s=m==i
        if s.sum()>30:cx.append(np.median(lx[s]));cy.append(np.median(y[s]))
    cy=np.maximum.accumulate(np.array(cy));return np.array(cx),cy
os.makedirs('/home/claude/eco/out/sky',exist_ok=True)
for k in (sys.argv[1:] or T):
    n,az=T[k];old=np.asarray(Image.open(c.OLD+k+'.webp').convert('RGB')).astype(np.float32)/255
    H=region(n,az);hd=cv2.resize(H,(OW,OH),interpolation=cv2.INTER_AREA);del H
    # fine alignment against the old picture
    lo=cv2.resize(hd,(1024,580),interpolation=cv2.INTER_AREA);ol=cv2.resize(old,(1024,580),interpolation=cv2.INTER_AREA)
    hp=lambda z:z-cv2.GaussianBlur(z,(0,0),10)
    A=hp(np.log(lo.mean(2)+1e-4)).astype(np.float32);B=hp(ol.mean(2)).astype(np.float32);A/=A.std();B/=B.std();(dx,dy),resp=cv2.phaseCorrelate(A,B)
    print(k,'shift',round(dx,2),round(dy,2),'resp',round(resp,2),end=' ')
    if abs(dx)<12 and abs(dy)<12 and resp>.05:
        S=np.float32([[1,0,dx*3],[0,1,dy*3]]);hd=cv2.warpAffine(hd,S,(OW,OH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);lo=cv2.resize(hd,(1024,580),interpolation=cv2.INTER_AREA)
    out=np.zeros_like(hd)
    for ch in range(3):
        cx,cy=lut(lo[...,ch].ravel(),ol[...,ch].ravel());out[...,ch]=np.interp(np.log(hd[...,ch]+1e-4),cx,cy)
    ls=cv2.resize(out,(1024,580),interpolation=cv2.INTER_AREA);d=ol-ls;print('resid before',round(float(np.abs(d).mean()*255),2),end=' ')
    cor=cv2.GaussianBlur(d,(0,0),14);out+=cv2.resize(cor,(OW,OH),interpolation=cv2.INTER_CUBIC);ls=cv2.resize(out,(1024,580),interpolation=cv2.INTER_AREA);print('after',round(float(np.abs(ol-ls).mean()*255),2),end=' ')
    out=np.clip(out,0,1);im=Image.fromarray((out*255+.5).astype(np.uint8));im.save(f'/home/claude/eco/out/sky/{k}-hd.webp',quality=91,method=6);Image.fromarray((cv2.resize(out,(2048,1160),interpolation=cv2.INTER_AREA)*255+.5).astype(np.uint8)).save(f'/home/claude/eco/out/sky/{k}.webp',quality=91,method=6);im.crop((900,400,1700,900)).save(f'/home/claude/eco/out/sky/{k}-crop.png')
    Image.fromarray((cv2.resize(old,(OW,OH),interpolation=cv2.INTER_CUBIC).clip(0,1)*255).astype(np.uint8)).crop((900,400,1700,900)).save(f'/home/claude/eco/out/sky/{k}-old.png');print(os.path.getsize(f'/home/claude/eco/out/sky/{k}-hd.webp')//1024,'KB',flush=True)
