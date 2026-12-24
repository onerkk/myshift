# composite every scene with a replacement sky the way the app does, and rank them by how suspicious the matte is
import json,glob,os,cv2,numpy as np,sys
from PIL import Image,ImageDraw,ImageFont
O='/home/claude/myshift/images/scene/';B={}
for f in glob.glob('bake[0-9].json'): B.update(json.load(open(f)))
L=[s for s in json.load(open('chosen.json')) if s['id']+'|'+s['file'] in B];SK=cv2.imread(O+'sky/fair.webp');os.makedirs('qa',exist_ok=True)
Q=json.load(open('qa.json')) if os.path.exists('qa.json') else {}
for s in L:
    k=s['id']+'|'+s['file']
    if k in Q and os.path.exists(f"qa/{s['id']}.jpg"): continue
    b=cv2.imread(f"p12/{s['id']}.jpg");m=cv2.imread(O+f"m/{s['id']}.webp",0)
    if b is None or m is None: continue
    m=m[:512];w=480;h=round(b.shape[0]*w/b.shape[1]);b=cv2.resize(b,(w,h),interpolation=cv2.INTER_AREA);a=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    solid=(a<.5).astype(np.uint8);n,lab,st,ce=cv2.connectedComponentsWithStats(solid,8);fl=0
    for i in range(1,n):
        x,y,ww,hh,ar=st[i]
        if y+hh<h-2 and ar>30 and not(x<=1 or x+ww>=w-1): fl+=ar
    n2,lab2,st2,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8),8);ho=sum(int(st2[i,4]) for i in range(1,n2) if st2[i,1]>2 and st2[i,4]>40)
    semi=float(((a>.2)&(a<.8)).mean());low=float((a[int(h*.72):]>.5).mean())
    sk=cv2.resize(SK[80:760],(w,h));c=np.clip(b*(1-a[...,None])+sk*a[...,None],0,255).astype(np.uint8);cv2.imwrite(f"qa/{s['id']}.jpg",c)
    Q[k]=dict(float=round(fl/w/h,4),holes=round(ho/w/h,4),semi=round(semi,4),low=round(low,3),sky=round(float(a.mean()),3))
json.dump(Q,open('qa.json','w'))
V=[dict(q=s['id'],zh=s['zh'],jpg=f"qa/{s['id']}.jpg",z=Q[k]['float']*3+Q[k]['holes']*1.5+Q[k]['semi']*2+Q[k]['low']*2,file=s['file']) for s in L for k in [s['id']+'|'+s['file']] if k in Q]
V.sort(key=lambda x:-x['z']);json.dump(V,open('qav.json','w'),ensure_ascii=False);print(len(V),[round(V[i]['z'],3) for i in range(0,len(V),max(1,len(V)//10))])
