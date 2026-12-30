"""Weather icons put together from photographs: clouds cut out of real skies, NASA's sun and moon, a filmed lightning bolt, a typhoon seen from space."""
import numpy as np,sys,os
from PIL import Image,ImageFilter
O=__import__('os').environ.get('OBJ','./');S=512
def load(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255
def blank(): return np.zeros((S,S,4),np.float32)
def over(dst,src):
    a=src[...,3:];b=dst[...,3:];o=a+b*(1-a);c=np.where(o>1e-5,(src[...,:3]*a+dst[...,:3]*b*(1-a))/np.maximum(o,1e-5),0);return np.dstack([c,o])
def put(dst,im,cx,cy,w,alpha=1,rot=0,flip=False):
    """places a cut-out with its middle at cx,cy (0..1) and its width w (0..1)"""
    h=im.shape[0]/im.shape[1]*w;W,H=max(1,int(w*S)),max(1,int(h*S));p=im.copy();p[...,:3]*=p[...,3:];q=Image.fromarray((np.clip(p,0,1)*255).astype('uint8'));q=q.resize((W,H),Image.LANCZOS)
    if flip: q=q.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: q=q.rotate(rot,Image.BICUBIC,expand=True)
    W,H=q.size;L=np.zeros((S,S,4),np.float32);x,y=int(cx*S-W/2),int(cy*S-H/2);a=np.asarray(q).astype(np.float32)/255
    x0,y0=max(0,x),max(0,y);x1,y1=min(S,x+W),min(S,y+H)
    if x1<=x0 or y1<=y0: return dst
    L[y0:y1,x0:x1]=a[y0-y:y1-y,x0-x:x1-x];al=L[...,3:];L[...,:3]=np.where(al>1e-4,L[...,:3]/np.maximum(al,1e-4),0);L[...,3:]=al*alpha;return over(dst,L)
Y,X=np.mgrid[:S,:S].astype(np.float32);X=(X+.5)/S;Y=(Y+.5)/S
def lum(a): return a[...,:3]@np.array([.3,.59,.11],np.float32)
def cloud(name,top=(1,1,1),low=(.62,.70,.82),gamma=1.0,gain=1.0,solid=.0):
    """keeps the photographed light and shade, and maps it onto the weather's own range from shaded base to lit top"""
    a=load(O+f'cloud-{name}.png');L=lum(a);m=a[...,3]>.5;lo,hi=np.percentile(L[m],[3,97]);t=np.clip((L-lo)/(hi-lo),0,1)**gamma;y=np.linspace(0,1,a.shape[0])[:,None];t=np.clip(t*(1.08-.42*y)+.10*(1-y),0,1)
    c=np.array(low)[None,None]*(1-t[...,None])+np.array(top)[None,None]*t[...,None];al=a[...,3]
    if solid: al=np.clip(al*(1+solid),0,1)
    return np.dstack([np.clip(c*gain,0,1),al]).astype(np.float32)
def cumulus(kind,gamma=.9,full_=True):
    """a fair-weather cumulus: one photographed cloud stands on another, both graded to the same light"""
    W,H=1000,(520 if full_ else 430);d=np.zeros((H,W,4),np.float32)
    def lay(d,im,x,y,w,flip=False):
        h=int(im.shape[0]/im.shape[1]*w);p=im.copy();p[...,:3]*=p[...,3:];q=Image.fromarray((np.clip(p,0,1)*255).astype('uint8')).resize((w,h),Image.LANCZOS)
        if flip: q=q.transpose(Image.FLIP_LEFT_RIGHT)
        L=np.zeros_like(d);b=np.asarray(q).astype(np.float32)/255;hh=min(h,H-y);ww=min(w,W-x);L[y:y+hh,x:x+ww]=b[:hh,:ww];al=L[...,3:];L[...,:3]=np.where(al>1e-4,L[...,:3]/np.maximum(al,1e-4),0);return over(d,L)
    A=load(O+'cloud-A.png');B=load(O+'cloud-B.png');h,w=B.shape[:2];yy,xx=np.mgrid[:h,:w];wisp=(yy<h*.36)&(xx>w*.46)&(xx<w*.80)&(yy<h*.36-(np.abs(xx-w*.62)<w*.02)*0);k=np.clip((yy-h*.27)/(h*.10),0,1);B[...,3]=np.where((xx>w*.46)&(xx<w*.80),B[...,3]*k,B[...,3])
    if full_: d=lay(d,A,120,4,740)
    y0=H-int(B.shape[0]/B.shape[1]*985);d=lay(d,B,8,y0,985)
    L=lum(d);m=d[...,3]>.5;lo,hi=np.percentile(L[m],[4,97]);t=np.clip((L-lo)/(hi-lo),0,1)**gamma;y=np.linspace(0,1,H)[:,None];soft_=np.asarray(Image.fromarray((d[...,3]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255;rim=np.clip(1-soft_,0,1)*d[...,3];t=np.clip(t*(1.12-.52*y)+.22*(1-y)*.6+rim*.45*(1-.6*y),0,1);c=np.array(kind['low'])[None,None]*(1-t[...,None])+np.array(kind['top'])[None,None]*t[...,None];return np.dstack([np.clip(c,0,1),np.clip(d[...,3]*1.08,0,1)]).astype(np.float32)
# ── the sun ──
SUN=np.asarray(Image.open(O+'sun-map.png').convert('L')).astype(np.float32)/205
_y,_x=np.mgrid[:768,:768]/383.5-1;SUN=(1+(np.where(np.hypot(_x,_y)>.955,1,SUN)-1)*np.clip((.93-np.hypot(_x,_y))/.12,0,1)).astype(np.float32)
def disc_lookup(img,cx,cy,r,yaw=0):
    x,y=(X-cx)/r,(Y-cy)/r;q=x*x+y*y;z=np.sqrt(np.clip(1-q,0,1));c,s=np.cos(yaw),np.sin(yaw);u=x*c+z*s;w=-x*s+z*c;u=np.where(w<0,np.sign(u)*(2-np.abs(u)),u);n=img.shape[0];uu=np.clip((np.abs(u)%2-0)*np.sign(u),-1,1);xi=np.clip(((uu+1)/2*(n-1)),0,n-1.001);yi=np.clip((y+1)/2*(n-1),0,n-1.001);x0=xi.astype(int);y0=yi.astype(int);fx=xi-x0;fy=yi-y0
    v=(img[y0,x0]*(1-fx)+img[y0,x0+1]*fx)*(1-fy)+(img[y0+1,x0]*(1-fx)+img[y0+1,x0+1]*fx)*fy;return v,q,z
def ramp(t,stops):
    t=np.clip(t,0,1);out=np.zeros(t.shape+(3,),np.float32)
    for k in range(3): out[...,k]=np.interp(t,[s[0] for s in stops],[int(s[1][1+2*k:3+2*k],16)/255 for s in stops])
    return out
def sun(cx=.5,cy=.5,r=.335,yaw=0,glow=1.0,rays=True):
    v,q,z=disc_lookup(SUN,cx,cy,r,yaw);det=np.clip((v-1)*2.6+1,0,1.35);mu=.36+.64*np.sqrt(z);t=np.clip(mu*(.80+.20*det)*1.02,0,1);c=ramp(t,[(0,'#e8590c'),(.45,'#ff9d1c'),(.72,'#ffc63c'),(.9,'#ffe88c'),(1,'#fff8dc')]);d=np.sqrt(q);edge=np.clip((1-d)*r*S+.5,0,1)
    # the glow you see round it through air: strong next to the edge, gone at the border of the picture
    g=np.clip(d-1,0,9);ang=np.arctan2(Y-cy,X-cx);st=1
    if rays:
        rng=np.random.default_rng(7);n=720;w=np.convolve(np.tile(rng.random(n),3),np.hanning(21)/np.hanning(21).sum(),'same')[n:2*n];w2=np.convolve(np.tile(rng.random(n),3),np.hanning(61)/np.hanning(61).sum(),'same')[n:2*n];w=(w-w.min())/np.ptp(w);w2=(w2-w2.min())/np.ptp(w2);ix=(ang/(2*np.pi)%1)*n;i0=ix.astype(int)%n;f=ix-ix.astype(int);st=.55+.9*((w[i0]*(1-f)+w[(i0+1)%n]*f)*.5+(w2[i0]*(1-f)+w2[(i0+1)%n]*f)*.5)
    lim=(.5/r-1);fade=np.clip(1-g/lim,0,1)**1.35;ga=np.clip((.62*np.exp(-g*7)+.42*np.exp(-g*2.6)*st)*fade*glow,0,1);gc=ramp(np.clip(np.exp(-g*2.4),0,1),[(0,'#ffdc96'),(.5,'#ffc860'),(1,'#ffe9a8')]);a=edge+(1-edge)*ga;return np.dstack([c*edge[...,None]+gc*(1-edge[...,None]),a]).astype(np.float32)
# ── the moon ──
MOON=np.asarray(Image.open(O+'moon1k.jpg').convert('RGB')).astype(np.float32)/255
def moon(cx=.5,cy=.5,r=.42,yaw=0,sunaz=-62,sunel=22,dark=.16,glow=.5):
    x,y=(X-cx)/r,-(Y-cy)/r;q=x*x+y*y;z=np.sqrt(np.clip(1-q,0,1));lon=np.arctan2(x,z)+yaw;lat=np.arcsin(np.clip(y,-1,1));h,w=MOON.shape[:2];xi=((lon/(2*np.pi)+.5)%1)*w;yi=np.clip((.5-lat/np.pi)*h,0,h-1.001);x0=xi.astype(int)%w;y0=yi.astype(int);fx=(xi-xi.astype(int))[...,None];fy=(yi-y0)[...,None];x1=(x0+1)%w;t=(MOON[y0,x0]*(1-fx)+MOON[y0,x1]*fx)*(1-fy)+(MOON[y0+1,x0]*(1-fx)+MOON[y0+1,x1]*fx)*fy
    L=np.maximum(t.mean(2),.02);tx=np.clip((L/.42)**1.35,0,1.6)
    a,e=np.radians(sunaz),np.radians(sunel);s=(np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e));mu0=x*s[0]+y*s[1]+z*s[2];sh=np.clip(mu0*1.0+.02,0,1);lit=np.where(mu0>-.02,2*sh/(sh+np.maximum(z,.12)+1e-3),0)**.72;lit=np.clip(lit,0,1.25)
    c=np.clip(tx*lit*.96,0,1)[...,None]*np.array([1,.965,.88])+np.array([.10,.15,.27])*dark*tx[...,None]*(1-np.clip(lit,0,1))[...,None]*3;d=np.sqrt(q);edge=np.clip((1-d)*r*S+.5,0,1);al=edge*np.clip(.34+.66*np.clip(lit*2.2,0,1),0,1);g=np.clip(d-1,0,9);lim=(.5/r-1);side=np.clip(.35+.65*(x*s[0]+y*s[1])/np.maximum(d,1e-3),0,1);ga=.5*np.exp(-g*9)*np.clip(1-g/lim,0,1)*side*glow;return np.dstack([np.clip(c,0,1)*edge[...,None]+np.array([.80,.88,1.0])*(1-edge[...,None]),al+(1-edge)*ga]).astype(np.float32)
# ── things that fall ──
def grade(a,tint,gain=1,gamma=1):
    b=a.copy();b[...,:3]=np.clip(np.clip(b[...,:3],0,1)**gamma*np.array(tint)*gain,0,1);return b
def rain(dst,n,size,seed,y0=.56,y1=.93,slant=9,x0=.14,x1=.86,streak=True):
    r=np.random.default_rng(seed);D=load(O+'o3/rain_drop.png');D[...,:3]=ramp(np.clip((lum(D)-.25)/.75,0,1),[(0,'#0d57b8'),(.35,'#3b9bfb'),(.62,'#8fd0ff'),(.85,'#e0f3ff'),(1,'#ffffff')]);pts=[]
    for k in range(n):
        for _ in range(60):
            x,y=r.uniform(x0,x1),r.uniform(y0,y1)
            if all(abs(x-a)*1.25+abs(y-b)*.62>size*.46 for a,b in pts): break
        pts.append((x,y));s=size*r.uniform(.72,1.08);dst=put(dst,D,x,y,s,1,-slant)
    return dst
def drops(dst,P,slant=9):
    D=load(O+'o3/rain_drop.png');D[...,:3]=ramp(np.clip((lum(D)-.25)/.75,0,1),[(0,'#0d57b8'),(.35,'#3b9bfb'),(.62,'#8fd0ff'),(.85,'#e0f3ff'),(1,'#ffffff')])
    for x,y,s in P: dst=put(dst,D,x,y,s,1,-slant)
    return dst
def streaks(dst,n,seed,y0=.52,y1=1,slant=.16,a=.5):
    r=np.random.default_rng(seed);L=np.zeros((S,S),np.float32)
    for _ in range(n):
        x=r.uniform(.10,.94);y=r.uniform(y0,y1-.1);l=r.uniform(.09,.2);w=r.uniform(.0022,.004);t=np.clip((Y-y)/l,0,1);cx=x-slant*(Y-y);v=np.exp(-((X-cx)/w)**2)*((Y>=y)&(Y<=y+l))*np.clip(np.sin(t*np.pi),0,1)**.6;L=np.maximum(L,v*r.uniform(.5,1))
    L*=np.clip((1-Y)/.05,0,1);return over(dst,np.dstack([np.full((S,S),.78),np.full((S,S),.90),np.ones((S,S)),L*a]).astype(np.float32))
WHITE=dict(top=(1,1,1),low=(.60,.69,.82));GREY=dict(top=(.93,.95,.98),low=(.40,.48,.60));DARK=dict(top=(.74,.79,.87),low=(.20,.25,.35))
WHITE=dict(top=(1,1,1),low=(.64,.74,.87));GREY=dict(top=(.97,.98,1),low=(.45,.54,.68));DARK=dict(top=(.80,.85,.93),low=(.23,.29,.41));NIGHT=dict(top=(.94,.97,1),low=(.40,.49,.68))
def wpartd(): d=blank();d=put(d,sun(r=.335,glow=1.1),.655,.355,.80);return put(d,cumulus(WHITE),.44,.655,.86)
def wpartn(): d=blank();d=put(d,moon(r=.40,sunaz=48,sunel=24),.675,.33,.66);return put(d,cumulus(NIGHT),.44,.655,.86)
def wcloud(): d=blank();d=put(d,cumulus(dict(top=(.86,.90,.97),low=(.48,.57,.71))),.62,.40,.72,flip=True);return put(d,cumulus(WHITE),.465,.60,.93)
def base(kind,y=.345,w=.98): return put(blank(),cumulus(kind),.5,y,w)
def wdrizzle(): d=blank();d=drops(d,((.30,.765,.155),(.52,.86,.17),(.73,.765,.15)),6);return over(d,base(dict(top=(1,1,1),low=(.56,.66,.80))))
def wrain(): d=streaks(blank(),18,3,a=.5);d=drops(d,((.19,.73,.165),(.375,.86,.185),(.545,.735,.175),(.70,.875,.18),(.865,.74,.165)));return over(d,base(GREY))
def wheavy(): d=streaks(blank(),70,8,.50,1,.2,.9);d=drops(d,((.13,.70,.19),(.27,.86,.20),(.40,.70,.20),(.53,.875,.21),(.645,.70,.20),(.775,.86,.20),(.90,.70,.19)),12);return over(d,base(DARK,.32))
def bolt():
    a=np.asarray(Image.open(__import__('os').environ.get('REPO','../..')+'/images/scene/bolts.webp').convert('RGB')).astype(np.float32)/255;return a
def wstorm():
    d=streaks(blank(),26,4,.5,1,.16,.5);c=base(DARK,.33);b=BOLT;d=over(d,c);h=np.dstack([np.full((S,S),.72),np.full((S,S),.82),np.ones((S,S)),.55*np.exp(-(((X-.50)/.20)**2+((Y-.62)/.26)**2))]).astype(np.float32);d=over(d,h*np.array([1,1,1,1]));return put(d,b,.50,.70,BW)
def fogband(seed,cy,h,a,w=1.0):
    r=np.random.default_rng(seed);s=np.asarray(Image.open(O+'sky/cloud_layers.jpg').resize((2048,1024)).convert('L')).astype(np.float32)/255;x=r.integers(0,1400);y=r.integers(230,380);p=np.asarray(Image.fromarray((s[y:y+60,x:x+620]*255).astype('uint8')).resize((S,S),Image.BICUBIC)).astype(np.float32)/255;p=(p-p.min())/np.ptp(p);k=np.exp(-(((Y-cy)/h)**2)**1.0)*np.clip(1-(np.abs(X-.5)/(.5*w))**3.2,0,1);al=np.clip(k*(.55+.6*p),0,1)*a;return np.dstack([.90+.1*p,.94+.06*p,np.ones_like(p),al]).astype(np.float32)
def mist(cy,w,h,a,flip=False,x=.5,name='D'):
    """a real cloud pressed flat: a bank of mist"""
    p=cloud(name,top=(1,1,1),low=(.74,.80,.88),gamma=.8);im=Image.fromarray((np.clip(np.dstack([p[...,:3]*p[...,3:],p[...,3:]]),0,1)*255).astype('uint8')).resize((int(w*S),int(h*S)),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3));q=np.asarray(im).astype(np.float32)/255;q[...,:3]=np.where(q[...,3:]>1e-3,q[...,:3]/np.maximum(q[...,3:],1e-3),1);n=q.shape[1];q[...,3]*=np.clip(np.minimum(np.arange(n),np.arange(n)[::-1])/(n*.10),0,1)[None];return put(blank(),q,x,cy,w,a,0,flip)
def wfog():
    d=put(blank(),cumulus(dict(top=(.96,.98,1),low=(.52,.60,.73))),.52,.31,.86)
    for cy,w,h,a,f,x in((.60,1.0,.20,.92,False,.5),(.735,1.0,.17,.95,True,.48),(.86,.96,.15,.9,False,.54)): d=over(d,mist(cy,w,h,a,f,x))
    return d
def wsnow():
    f=grade(load(O+'o3/flake.png'),(1,1,1),1.12);d=base(dict(top=(1,1,1),low=(.55,.64,.77)))
    for x,y,s,r in((.23,.79,.30,10),(.52,.84,.27,30),(.80,.78,.31,-14)): d=put(d,f,x,y,s,1,r)
    return d
def whail():
    h=load(O+'o3/hail_ball.png');d=streaks(blank(),14,9,.5,1,.1,.4)
    d=over(d,base(DARK,.32))
    for x,y,s,r in((.22,.76,.21,0),(.49,.85,.25,40),(.77,.76,.22,90),(.34,.93,.12,10),(.68,.925,.13,200)): d=put(d,h,x,y,s,1,r)
    return d
def typhoon(f='GSFC_20171208_Archive_e000953',cx=548,cy=868,R=560,turn=0):
    a=np.asarray(Image.open(O+f'ty/{f}.jpg').convert('RGB')).astype(np.float32)/255;a=np.pad(a,((R,R),(R,R),(0,0)),'edge')[cy:cy+2*R,cx:cx+2*R];L=a.mean(2);n=2*R;y,x=np.mgrid[:n,:n];q=np.hypot(x-R,y-R)/R;th=np.arctan2(y-R,x-R)
    im=Image.fromarray((np.clip(L,0,1)*255).astype('uint8'));lo=np.asarray(im.filter(ImageFilter.GaussianBlur(30))).astype(np.float32)/255;fi=np.asarray(im.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255;D=np.clip(.70+(fi-lo)*2.6+(lo-.6)*.55,0,1)
    arm=.5+.5*np.cos(2*(th+3.4*np.log(np.maximum(q,.02))));edge=np.clip((.985-q)/.42,0,1)**.75;need=.30+.42*np.clip((q-.35)/.6,0,1)-.20*arm*np.clip((q-.3)/.4,0,1);al=np.clip((L-need)/.20,0,1)*edge;al=np.maximum(al,np.clip((.50-q)/.12,0,1))
    c=np.clip(D[...,None]*np.array([1,1,1])+(1-D[...,None])*np.array([.36,.48,.66])*.9,0,1);e=np.exp(-(q/.036)**2)[...,None];c=c*(1-.92*e)+np.array([.03,.11,.24])*.92*e;return put(blank(),np.dstack([c,al]).astype(np.float32),.5,.5,1.10)
def bolt_cut():
    """a filmed strike; thickened a little so it survives at the size of a thumbnail"""
    a=bolt()[522:1020,60:470].mean(2);im=Image.fromarray((a*255).astype('uint8'));core=np.asarray(im.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)/255;halo=np.asarray(im.filter(ImageFilter.GaussianBlur(16))).astype(np.float32)/255;c=np.clip((core-.42)/.4,0,1);h=np.clip(halo*1.35,0,1)**1.2*.75;y=np.linspace(0,1,a.shape[0])[:,None];f=np.clip(y/.05,0,1)*np.clip((1-y)/.10,0,1);al=np.clip(np.maximum(c,h),0,1)*f;col=c[...,None]*np.array([1,1,1])+(1-c[...,None])*np.array([.66,.72,1]);return np.dstack([col,al]).astype(np.float32)
def wstorm():
    d=streaks(blank(),22,4,.5,1,.16,.5);d=over(d,base(DARK,.32));hz=.62*np.exp(-(((X-.50)/.26)**2+((Y-.56)/.17)**2));d=over(d,np.dstack([np.full((S,S),.80),np.full((S,S),.85),np.ones((S,S)),hz*.72]).astype(np.float32));return put(d,bolt_cut(),.50,.715,.46)
def soft(a,r): return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def full(p):
    im=Image.open(p).convert('RGBA').resize((S,S),Image.LANCZOS);return np.asarray(im).astype(np.float32)/255
def drop():
    a=full(O+'o3/drop.png');L=lum(a);t=np.clip((L-.25)/.75,0,1);c=ramp(t,[(0,'#0b4fa8'),(.35,'#2b8cf0'),(.62,'#7cc6ff'),(.85,'#d6efff'),(1,'#ffffff')]);a[...,:3]=c*.86+a[...,:3]*.14;a[...,3]=np.clip(a[...,3]*(.80+.35*np.abs(t-.5)),0,1);return a
def sunset(p=O+'o3/sea.png',yaw=0):
    """the real sun going down behind real water optics: the sun is NASA's picture, the sea mirrors it"""
    a=full(p);cx,cy,r=[float(v) for v in open(O+'o3/sun.txt').read().split()];v,q,z=disc_lookup(SUN,cx,cy,r,yaw);d=np.sqrt(q);t=np.clip((Y-(cy-r))/(1.75*r),0,1);c=ramp(t,[(0,'#fff0a8'),(.30,'#ffc94a'),(.62,'#ff9526'),(1,'#f2521a')])*(.80+.26*np.sqrt(z))[...,None]*np.clip((v-1)*1.6+1,.2,1.15)[...,None];e=np.clip((1-d)*r*S+.5,0,1);g=np.clip(d-1,0,9);lim=(min(.5,1-cx,cx)/r-1)*.98;fade=np.clip(1-g/max(lim,.1),0,1)**1.3*np.clip(Y/.06,0,1)*np.clip((cy+.62*r-Y)/.16,0,1);ga=np.clip(.55*np.exp(-g*8)+.42*np.exp(-g*2.4),0,1)*fade;gc=ramp(np.clip(np.exp(-g*2.6),0,1),[(0,'#ff6a1a'),(.5,'#ff9432'),(1,'#ffcf73')]);s_=np.dstack([np.clip(c,0,1)*e[...,None]+gc*(1-e[...,None]),e+(1-e)*ga]).astype(np.float32);w=over(s_,a);h=.38*np.exp(-np.abs(d-1)*7)*(w[...,3]>.02);w[...,:3]=1-(1-w[...,:3])*(1-h[...,None]*np.array([1,.55,.16]));return w
def mug(p=O+'o3/mug.png',phase=0):
    a=full(p);a[...,:3]=np.clip(a[...,:3]**1.15*.97,0,1);d=put(blank(),a,.5,.615,.94);v=np.zeros((S,S),np.float32)
    for x0,w,h,ph,s in((.385,.020,.36,0,.9),(.475,.028,.41,1.9,1),(.565,.020,.35,3.7,.85)):
        t=np.clip((.43-Y)/h,0,1.2);cx=x0+.040*np.sin(t*5.2+ph+phase)*t**.7+.012*np.sin(t*11+ph*2+phase);ww=w*(.8+1.5*t);v=np.maximum(v,s*np.exp(-((X-cx)/ww)**2)*np.clip(t/.16,0,1)*np.clip((1-t)/.6,0,1)*(.78+.22*np.sin(t*15+ph)))
    v=soft(v,4);return over(d,np.dstack([np.ones((S,S,3),np.float32),np.clip(v*.95,0,1)]).astype(np.float32))
LIST='sun sunset moon mug typhoon wpartd wpartn wcloud wdrizzle wrain wheavy wstorm wfog wsnow whail drop'.split()
def save(a,p,n=256): b=a.copy();b[...,:3]*=b[...,3:];im=Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).resize((n,n),Image.LANCZOS);c=np.asarray(im).astype(np.float32);al=c[...,3:];c[...,:3]=np.where(al>0,np.clip(c[...,:3]*255/np.maximum(al,1),0,255),0);Image.fromarray(c.astype('uint8'),'RGBA').save(p)
if __name__=='__main__':
    out=O+'o4/';os.makedirs(out,exist_ok=True)
    for n in(sys.argv[1:] or LIST): save(globals()[n](),out+n+'.png')
