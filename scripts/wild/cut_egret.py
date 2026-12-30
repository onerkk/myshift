import numpy as np,subprocess,sys,os
from PIL import Image
from scipy import ndimage as nd
from pymatting import estimate_alpha_cf,estimate_foreground_ml
def frames(f,t0,n,w=1920,h=1080,vf=None):
    c=['ffmpeg','-v','error','-ss',f'{t0:.3f}','-i',f,'-frames:v',str(n)]+(['-vf',vf] if vf else [])+['-f','rawvideo','-pix_fmt','rgb24','-']
    r=subprocess.run(c,capture_output=True).stdout;return np.frombuffer(r,np.uint8).reshape(-1,h,w,3)
def cut(a,box,bright=196,bgd=30):
    """a: crop uint8; returns premultiplied-free RGBA float"""
    x=a.astype(np.float32);bg=np.median(x.reshape(-1,3),0)
    # smooth local background: heavy median of the crop's rows and columns away from the bird
    white=x.min(2)>bright;d=np.abs(x-nd.median_filter(x,(1,1,1))).max(2)*0
    lum=x@np.array([.3,.59,.11],np.float32);row=np.median(lum,1,keepdims=True)
    dark=lum<row-58;yel=(x[...,0]-x[...,2]>55)&(lum>90)
    core=nd.binary_opening(white,iterations=1)
    l,c=nd.label(nd.binary_dilation(core,iterations=3));
    if not c:return None
    s=nd.sum(core,l,range(1,c+1));main=nd.binary_dilation((l==np.argmax(s)+1),iterations=2)
    near=nd.binary_dilation(main,iterations=46)
    fg=core&main
    ext=(dark|yel)&near
    l2,c2=nd.label(nd.binary_dilation(ext|fg,iterations=2));k=l2[fg][0] if fg.any() else 1
    vals=np.unique(l2[fg]);keep=np.isin(l2,vals[vals>0]);fg2=(ext&keep)|fg
    fgc=nd.binary_erosion(fg2,iterations=1)|(ext&keep&nd.binary_erosion(ext,iterations=1))
    unk=nd.binary_dilation(fg2,iterations=5)&~fgc
    tri=np.zeros(lum.shape);tri[unk]=.5;tri[fgc]=1
    im=x.astype(np.float64)/255;al=estimate_alpha_cf(im,tri);al=np.clip((al-.04)/.92,0,1);F=estimate_foreground_ml(im,al)
    return np.dstack([F,al]).astype(np.float32),tri
if __name__=='__main__':
    A=frames('alex/54798394326.mp4',3,1)[0];a=A[397:717,873:1193]
    r,t=cut(a,None);m=np.array([90,120,160])/255.
    v=r[...,:3]*r[...,3:]+m*(1-r[...,3:]);n=r[...,:3]*r[...,3:]+np.array([.05,.06,.12])*(1-r[...,3:])
    o=np.hstack([a/255.,np.dstack([t]*3),np.dstack([r[...,3]]*3),v,n]);Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save('/tmp/cut.png');print(o.shape)
