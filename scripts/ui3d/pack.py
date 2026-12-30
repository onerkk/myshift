"""Packs the rendered and photographed objects into one sheet (10 across, 256 px each)."""
import numpy as np,os,sys
from PIL import Image,ImageFilter
import weather as w
O=__import__('os').environ.get('OBJ','./');C=256
NAMES=['sun','sunset','moon','mug','meeting','health','pay','trophy','annual','sick','personal','noot','leave','book','trip','typhoon','note','lantern','swap','people','tree','gift','firework','packet','tangyuan','zongzi','mooncake','pumpkin','flower','love','flag','plane','chart','search','lunar','cal','bell','gear','compass','wallet','grid','pin','umbrella','shield','user','wpartd','wpartn','wcloud','wdrizzle','wrain','wheavy','wstorm','wfog','wsnow','wcold','whail','wind','wheat','quake','wave','drop']
PHOTO=set('sun sunset moon mug typhoon drop wpartd wpartn wcloud wdrizzle wrain wheavy wstorm wfog wsnow whail firework'.split())
# optical size: slim or round things may fill more of the cell than square ones
SCALE=dict(trip=.90,chart=.90,packet=.93,lunar=.92,cal=.95,leave=.95,note=.95,wallet=.92,gift=.93,wheat=.97,wcold=.97,swap=.90,pumpkin=.93,health=.96,grid=.96,user=.94,zongzi=.95,bell=.95,wave=.95)
def fw():
    """three shells of a real display: burning stars with drag and gravity, exposed for as long as a photograph"""
    S=w.S;L=np.zeros((S,S,3),np.float32);r=np.random.default_rng(12)
    def shell(cx,cy,v,n,col,col2,T=1.0,g=.10,life=1.0):
        nonlocal L
        i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;d=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)+r.normal(0,.05,(n,3));k=2.6;ts=np.linspace(.06,T,110)
        for q in d:
            tl=T*r.uniform(.82,1.0)*life;t=ts[ts<=tl];e=(1-np.exp(-k*t))/k;x=(cx+v*q[0]*e*k*.42)*S;y=(cy-v*q[1]*e*k*.42+g*t*t)*S;b=np.clip(t/tl,0,1);a=(.16+.84*b**1.6);tw=1+.3*r.standard_normal(len(t));c=np.array(col)[None]*(1-b[:,None])+np.array(col2)[None]*b[:,None]
            for X,Y,A,cc in zip(x,y,a*tw,c):
                xi,yi=int(X),int(Y)
                if 1<=xi<S-2 and 1<=yi<S-2:
                    fx,fy=X-xi,Y-yi
                    for dx,dy,ww in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)): L[yi+dy,xi+dx]+=A*ww*cc
            X,Y=int(x[-1]),int(y[-1])
            if 3<X<S-4 and 3<Y<S-4: L[Y-1:Y+2,X-1:X+2]+=2.6*np.array(col2)
    shell(.50,.43,.92,170,(1,.42,.10),(1,.86,.42),1.0);shell(.235,.72,.47,90,(.95,.10,.20),(1,.45,.55),1.0,.07);shell(.775,.745,.47,90,(.10,.35,1),(.55,.90,1),1.0,.07)
    import cv2
    def bl(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
    G=bl(L,1.0)*3.1+bl(L,5)*4.0+bl(L,18)*5.0;G=1-np.exp(-G*1.35);a=G.max(2);fade=np.clip(np.minimum(np.minimum(w.X,1-w.X),np.minimum(w.Y,1-w.Y))/.05,0,1);c=G/np.maximum(a,1e-3)[...,None];return np.dstack([np.clip(c+.25*np.clip(a-.75,0,1)[...,None]*4*.6,0,1),np.clip(a*1.12,0,1)*fade]).astype(np.float32)
w.firework=fw
def cell(n,size=C):
    if n in PHOTO: w.save(getattr(w,n)(),'/tmp/_c.png',size);return Image.open('/tmp/_c.png').convert('RGBA')
    im=Image.open(O+f'final/{n}.png').convert('RGBA');a=np.asarray(im)[...,3];ys,xs=np.where(a>12);b=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));k=size*.955*SCALE.get(n,1)/max(b.size);b=pre(b,(max(1,round(b.width*k)),max(1,round(b.height*k))));o=Image.new('RGBA',(size,size));o.paste(b,((size-b.width)//2,(size-b.height)//2));return o
def pre(im,sz):
    a=np.asarray(im).astype(np.float32)/255;p=np.dstack([a[...,:3]*a[...,3:],a[...,3]]);ch=[Image.fromarray(p[...,k]).resize(sz,Image.LANCZOS) for k in range(4)];p=np.clip(np.stack([np.asarray(c) for c in ch],-1),0,1);al=p[...,3:];c=np.where(al>1e-3,p[...,:3]/np.maximum(al,1e-3),0);return Image.fromarray((np.clip(np.dstack([c,al[...,0]]),0,1)*255+.5).astype('uint8'),'RGBA')
def main():
    os.makedirs(O+'cells',exist_ok=True)
    for n in(sys.argv[1:] or NAMES): cell(n).save(O+f'cells/{n}.png')
    R=-(-len(NAMES)//10);s=Image.new('RGBA',(10*C,R*C))
    for i,n in enumerate(NAMES): s.paste(Image.open(O+f'cells/{n}.png'),((i%10)*C,(i//10)*C))
    s.save(O+'atlas.png');s.save(O+'atlas.webp',quality=84,method=6,alpha_quality=90);print(s.size,os.path.getsize(O+'atlas.webp')//1024,'KB')
    # how it reads at the size people see it
    for bg,nm in(((14,24,44),'dark'),((232,240,248),'light')):
        z=Image.new('RGB',(61//2*66+80,2*(66+48+34)),bg)
        for i,n in enumerate(NAMES):
            c=Image.open(O+f'cells/{n}.png');x=(i%31)*66;y=(i//31)*150
            for k,(q,dy) in enumerate(((60,2),(40,64),(26,108))): t=pre(c,(q,q));z.paste(t,(x+(64-q)//2,y+dy),t)
        z.save(f'/tmp/read-{nm}.png')
if __name__=='__main__': main()
