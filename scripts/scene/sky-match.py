import crop as c,numpy as np,cv2
from PIL import Image
F={n:c.small(c.load(n)[0]) for n in ['rustig_koppie_puresky','kloofendal_48d_partly_cloudy_puresky','sunflowers_puresky','mud_road_puresky','overcast_soil_puresky','kloppenheim_06_puresky','citrus_orchard_road_puresky']}
sc=c.W/16/360;h=int(68*sc);w=int(120*sc);y0=int(round(3*sc))
for k in ['clear','fair','glow','gold','gray','storm','cloud']:
    old=np.asarray(Image.open(c.OLD+k+'.webp').convert('RGB')).astype(np.float32)/255;o=cv2.resize(old,(w,h),interpolation=cv2.INTER_AREA).mean(2);R=[]
    for n,s in F.items():
        L=np.log(s.mean(2)+1e-4)[y0:y0+h];best=(-9,)
        for flip in(0,1):
            O=o[:,::-1] if flip else o;O=O-cv2.GaussianBlur(O,(0,0),8);O=(O-O.mean())/O.std();LL=np.hstack([L,L[:,:w]]);B=LL-cv2.GaussianBlur(LL,(0,0),8)
            r=cv2.matchTemplate(B.astype(np.float32),O[:B.shape[0]].astype(np.float32),cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(r)
            if v>best[0]:best=(round(float(v),3),round(p[0]/sc,2),flip)
        R.append((best,n))
    R.sort(reverse=True);print(k,R[:2],flush=True)
