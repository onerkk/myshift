# film -> portrait loop that follows the animal. usage: clip.py key   (reads clips.json)
import json,sys,os,subprocess,numpy as np,cv2
from PIL import Image
OUT='/home/claude/eco/out';os.makedirs(OUT+'/f',exist_ok=True)
C=json.load(open('/home/claude/eco/clips.json',encoding='utf8'))
def meta(f):
    r=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip().split(',');a,b=r[2].split('/');return int(r[0]),int(r[1]),float(a)/float(b)
def read(f,t0,d,W,H,fps):
    p=subprocess.run(['ffmpeg','-v','error','-ss',f'{t0:.3f}','-t',f'{d:.3f}','-i',f,'-vf',f'scale={W}:{H}:flags=lanczos,fps={fps}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(p,np.uint8).reshape(-1,H,W,3)
def boxes(A,step):
    from seg import seg
    from scipy import ndimage as nd
    R=[];prev=None
    for i in range(0,len(A),step):
        k=seg(A[i]);m=k>.5
        if m.sum()<m.size*.0006:R.append((i,None));continue
        l,c=nd.label(m);s=nd.sum(m,l,range(1,c+1))
        if prev is not None:
            cm=np.array(nd.center_of_mass(m,l,range(1,c+1)));s=s/(1+(np.hypot(*(cm-np.array(prev)).T)/(m.shape[0]*.25))**2)
        j=int(np.argmax(s))+1;ys,xs=np.where(l==j);prev=(ys.mean(),xs.mean());R.append((i,(xs.min(),ys.min(),xs.max(),ys.max())))
    return R
def make(key):
    c=C[key];f=c['src'];sw,sh,fps=meta(f);W,H=(1024,576) if sw==720 and sh==576 else (sw,sh);fps=min(30,round(fps)) if fps>26 else 25
    X=.6;A=read(f,c['t'],c['d']+X,W,H,fps);n=len(A);AR=.8
    if c.get('box'): # fixed window: x,y,w in source fractions
        x,y,w=c['box'];w*=W;h=min(w/AR,H);w=h*AR;P=np.tile([x*W,y*H],(n,1)).astype(float)
    else:
        B=[(i,b) for i,b in boxes(A,max(1,int(fps*c.get('step',.7)))) if b];ii=np.array([i for i,_ in B]);bb=np.array([b for _,b in B],float)
        size=np.percentile(np.maximum(bb[:,2]-bb[:,0],(bb[:,3]-bb[:,1])*AR),85);w=min(max(size/c.get('fill',.56),W*c.get('min',.24)),H*AR);h=w/AR
        cx=np.interp(range(n),ii,(bb[:,0]+bb[:,2])/2);cy=np.interp(range(n),ii,(bb[:,1]+bb[:,3])/2+h*c.get('dy',.06))
        from scipy.ndimage import gaussian_filter1d as g
        s=fps*c.get('smooth',1.1);P=np.stack([g(cx,s,mode='nearest'),g(cy,s,mode='nearest')],1)
        if c.get('hold'):P[:]=P.mean(0)
        c['_box']=[[int(v) for v in b] for b in bb[:1]][0]
    P[:,0]=np.clip(P[:,0],w/2,W-w/2);P[:,1]=np.clip(P[:,1],h/2,H-h/2)
    ow=min(640,int(round(w/16))*16) if w<640 else 640;ow=max(ow,448);oh=int(round(ow/AR/2))*2
    F=np.empty((n,oh,ow,3),np.uint8);sc=ow/w
    for i in range(n):
        M=np.array([[sc,0,ow/2-P[i,0]*sc],[0,sc,oh/2-P[i,1]*sc]]);F[i]=cv2.warpAffine(A[i],M,(ow,oh),flags=cv2.INTER_AREA if sc<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    k=int(X*fps);m=n-k # the end melts into the beginning
    for i in range(k):
        a=(i+1)/(k+1);F[i]=(F[m+i].astype(np.float32)*(1-a)+F[i]*a).astype(np.uint8)
    F=F[:m];o=f'{OUT}/f/{key}.mp4';br=c.get('kbps',1050)
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{ow}x{oh}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','slow','-crf',str(c.get('crf',25)),'-maxrate',f'{br}k','-bufsize',f'{br*2}k','-pix_fmt','yuv420p','-profile:v','high','-movflags','+faststart',o],stdin=subprocess.PIPE);p.stdin.write(F.tobytes());p.stdin.close();p.wait()
    Image.fromarray(F[k]).save(f'{OUT}/f/{key}.webp',quality=74,method=6)
    # small round portrait: the animal itself
    if '_box' in c:
        x0,y0,x1,y1=c['_box'];s=max(x1-x0,y1-y0)*1.25;s=min(s,H);cx,cy=(x0+x1)/2,(y0+y1)/2;x0=int(min(max(cx-s/2,0),W-s));y0=int(min(max(cy-s/2,0),H-s));t=A[0][y0:y0+int(s),x0:x0+int(s)]
    else:t=F[k][(oh-ow)//2:(oh+ow)//2]
    Image.fromarray(t).resize((132,132),Image.LANCZOS).save(f'{OUT}/f/{key}-s.webp',quality=78,method=6)
    print(key,f'{ow}x{oh}@{fps}',f'{m/fps:.1f}s',f'src {w:.0f}px',round(os.path.getsize(o)/1e6,2),'MB',flush=True)
if __name__=='__main__':
    for k in sys.argv[1:] or C:
        if os.path.exists(f'{OUT}/f/{k}.mp4') and len(sys.argv)<2:continue
        try:make(k)
        except Exception as e:print(k,'ERR',repr(e)[:200],flush=True)
