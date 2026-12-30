# water.py <folder with the 1280 px photographs> <folder with the label maps> [id…]
# Writes what the ground is into the free lower right corner of images/scene/m/<id>.webp (384x232): 255 water, 85 paving, 0 anything
# else. sky-gl.js lets only real water take the colour of the sky and only paving shine in the rain. The label maps come from EoMT-L
# trained on ADE20K (tue-mps/ade20k_semantic_eomt_large_512, MIT), one <id>.npz per photograph with `lab` (class per pixel) and
# `water` (summed score of the water classes, 0-255); see segment.py. All 212 places that were flagged as water were checked by eye.
import sys,os,json,hashlib
import cv2,numpy as np
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','images','scene','')
WATER=[21,26,60,109,128];GROUND=[3,6,11,52,54]
EARTH=13;WILD={'coast','lake','mount','fall','bridge'} # "earth, ground" is a square in front of a temple, but gravel or soil out in the open
CLOUD={'Q717495','Q49752178','Q10902726','Q710647','Q48816559'} # a sea of clouds or haze, not a sea
YARD={'Q38242329'} # a wet looking courtyard
LEFT={'Q10892431':.72} # the road on the right is not the creek
PANS={'Q10904046'} # salt pans: a film of water on tiles, read as paving; it mirrors only half of the sky
def guided(I,p,r,e):
    b=lambda a:cv2.boxFilter(a,-1,(2*r+1,2*r+1),borderType=cv2.BORDER_REFLECT)
    m=b(I);q=b(p);c=b(I*p)-m*q;v=b(I*I)-m*m;a=c/(v+e);k=q-a*m;return b(a)*I+b(k)
def big(a,share):
    n,L,S,_=cv2.connectedComponentsWithStats(a.astype(np.uint8),8);keep=np.zeros(n,bool)
    for i in range(1,n): keep[i]=S[i,4]>share*a.size
    return keep[L].astype(np.float32)
def mask(photo,z,id,kind=''):
    lab=z['lab'];w=z['water'].astype(np.float32)/255;h,W=lab.shape;im=cv2.resize(photo,(W,h),interpolation=cv2.INTER_AREA);g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    ground=np.isin(lab,GROUND)|((lab==EARTH)&(kind not in WILD));wet=np.isin(lab,WATER)
    if id in YARD: ground|=wet
    if id in YARD or id in CLOUD: wet=wet&False;w=w*0
    if id in LEFT: wet[:,int(W*LEFT[id]):]=False;w[:,int(W*LEFT[id]):]=0
    hard=big(wet|(ground if id in PANS else False),.0025)
    soft=np.clip(hard*.6+w*hard*.4+w*(1-hard)*.5*cv2.dilate(hard,np.ones((9,9))),0,1) if id not in PANS else hard
    s=np.clip((guided(g,soft,6,4e-4)-.32)/.36,0,1)*cv2.dilate(hard,np.ones((7,7)))
    f=cv2.GaussianBlur(big(ground&(id not in PANS),.004),(0,0),2.5)
    return s,f
if __name__=='__main__':
    P,D=sys.argv[1:3];J=json.load(open(ROOT+'index.json'));done=0;wet=0
    for r in J['items']:
        id=r[0]
        if len(sys.argv)>3 and id not in sys.argv[3:]: continue
        n=os.path.join(D,id+'.npz');p=os.path.join(P,id+'.jpg')
        if not os.path.exists(n) or not os.path.exists(p): print('missing',id,r[1]);continue
        s,f=mask(cv2.imread(p),np.load(n),id,r[21]);m=cv2.imread(ROOT+'m/'+id+'.webp',0);assert m.shape==(768,768)
        v=np.maximum(s*(174 if id in PANS else 255),f*85);v[v<6]=0;c=np.zeros((256,384),np.uint8);c[:232]=cv2.resize(v,(384,232),interpolation=cv2.INTER_AREA).clip(0,255);m[512:,384:]=c
        cv2.imwrite(ROOT+'m/'+id+'.webp',m,[cv2.IMWRITE_WEBP_QUALITY,80]);r[19]=1 if float((s>.5).mean())>.025 else 2;wet+=r[19]==1;done+=1
    J['v']=int(hashlib.md5(b''.join(open(ROOT+'m/'+f,'rb').read() for f in sorted(os.listdir(ROOT+'m')))).hexdigest()[:7],16)
    open(ROOT+'index.json','w').write('{"v":%d,"items":[\n'%J['v']+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in J['items'])+'\n]}\n');print(done,'maps,',wet,'with water')
