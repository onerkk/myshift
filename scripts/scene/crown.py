# crown.py <folder with the 1280 px photographs> -> adds to images/scene/index.json which trees and hillsides the upper edge of a
# photograph cuts through (field 23: start,end,start,end… in 1/192 of the width). v4/vista.js lets those grow into a crown above the
# photograph; roofs, poles, lanterns and towers stay as they are. The colour rule below was checked by eye for all 360 cuts, and the
# wrong ones are listed by hand.
import json,os,sys
import numpy as np
from PIL import Image
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','images','scene','')
N=192
def cuts(items,folder):
    out=[]
    for r in items:
        p=os.path.join(folder,r[0]+'.jpg')
        if r[18]<=.5 or not os.path.exists(p): continue
        m=np.asarray(Image.open(ROOT+'m/'+r[0]+'.webp').convert('L').crop((0,0,768,512)).resize((N,128),Image.BOX),dtype=float)/255
        cut=(1-m[1:3].mean(0))>.5;A=None;x=0
        while x<N:
            if not cut[x]: x+=1;continue
            a=x
            while x<N and cut[x]: x+=1
            b=x-1
            if b-a+1<4: continue
            if A is None: A=np.asarray(Image.open(p).convert('RGB').resize((N,128),Image.BILINEAR),dtype=float)/255
            st=A[1:16,a:b+1];mk=m[1:16,a:b+1]<.35
            if mk.sum()<6: continue
            R,G,B=[st[...,i][mk] for i in range(3)];lum=.3*R+.6*G+.1*B;l2=st.mean(2)
            tx=(np.abs(np.diff(l2,axis=0)).mean()+np.abs(np.diff(l2,axis=1)).mean())/2
            q=dict(id=r[0],n=r[1],a=a,b=b,green=float((G-(R+B)/2).mean()),rg=float((R-G).mean()),lum=float(lum.mean()),rt=float(tx/(lum.mean()+.05)))
            q['leaf']=q['green']>.012 or (q['lum']<.30 and q['rg']<.05 and q['rt']>.10);out.append(q)
    return out
HAND=set(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'crown-hand.json')))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'crown-hand.json')) else set()
if __name__=='__main__':
    J=json.load(open(ROOT+'index.json'));S=cuts(J['items'],sys.argv[1]);by={};n=0
    for q in S:
        if q['leaf']!=(f"{q['id']}:{q['a']}" in HAND): by.setdefault(q['id'],[]).extend([q['a'],q['b']]);n+=1
    rows=[r[:23]+[by[r[0]]] if r[0] in by else r[:23] for r in J['items']]
    rows=[r if len(r)>22 else r+['']*(23-len(r))+([by[r[0]]] if r[0] in by else []) for r in rows]
    open(ROOT+'index.json','w').write('{"v":%d,"items":[\n'%J['v']+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]}\n')
    print(len(S),'cuts,',n,'of them trees or hillsides in',len(by),'places')
