# cuts the white frame off the app's own icon picture and makes the sizes Android, iOS and desktop ask for
import os
from PIL import Image,ImageFilter,ImageDraw,ImageChops
import numpy as np
H=os.path.dirname(os.path.abspath(__file__));R=os.path.join(H,'../..')
src=Image.open(os.path.join(H,'source-512.png')).convert('RGB');a=np.asarray(src).astype(float)
lum=a.mean(-1)
# outside = white reached from the corners
m=Image.fromarray((lum>120).astype('uint8')*255).convert('L');
for c in((0,0),(511,0),(0,511),(511,511)): ImageDraw.floodfill(m,c,128)
out=np.asarray(m)==128
near=np.asarray(Image.fromarray(out.astype('uint8')*255).filter(ImageFilter.MaxFilter(7)))>0
edge=near&~out
al=np.where(out,0.,1.);col=a.copy()
# edge pixels: dark plate mixed with white -> un-mix
plate=np.array([22.,25.,31.])
mixv=np.clip((254-lum)/(254-plate.mean()),0,1)
soft=np.asarray(Image.fromarray(out.astype('uint8')*255).filter(ImageFilter.MaxFilter(5)))>0
al=np.where(soft,np.minimum(1.,mixv),al);al[out&(lum>250)]=0
col[soft]=plate
rgba=np.dstack([col,al*255]).round().clip(0,255).astype('uint8');im=Image.fromarray(rgba,'RGBA')
ys,xs=np.where(al>.5);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;print('plate',x0,x1,y0,y1)
cut=im.crop((x0-1,y0-1,x1+1,y1+1));print(cut.size)
def sharp(i,k=60): return i.filter(ImageFilter.UnsharpMask(radius=1.1,percent=k,threshold=2))
def premul(i,size):
    q=np.asarray(i).astype(float);A=q[...,3:]/255;p=np.dstack([q[...,:3]*A,q[...,3]]).clip(0,255)
    ch=[Image.fromarray(p[...,k].astype('float32'),'F').resize(size,Image.LANCZOS) for k in range(4)];z=np.dstack([np.asarray(c) for c in ch]);A=np.clip(z[...,3:]/255,1e-4,1)
    return Image.fromarray(np.dstack([z[...,:3]/A,z[...,3]]).clip(0,255).round().astype('uint8'),'RGBA')
def anyicon(n):
    pad=max(1,round(n*.02));k=n-2*pad;w=round(k*cut.width/max(cut.size));h=round(k*cut.height/max(cut.size));q=premul(cut,(w,h))
    r=sharp(q.convert('RGB'),70 if n>=192 else 90);r.putalpha(q.getchannel('A'));o=Image.new('RGBA',(n,n),(0,0,0,0));o.paste(r,((n-w)//2,(n-h)//2));return o
def full(n,scale):
    N=1024;w=round(N*scale);q=premul(cut,(w,round(w*cut.height/cut.width)));C=Image.new('RGBA',(N,N),(0,0,0,0));C.paste(q,((N-q.width)//2,(N-q.height)//2));z=np.asarray(C).astype(float);A=z[...,3]/255
    # the plate continues to the edge: average colour of what is near, wider and wider
    acc=np.zeros((N,N,3));wt=np.zeros((N,N,1))
    ring=A.copy();inner=np.asarray(Image.fromarray((A*255).astype('uint8')).filter(ImageFilter.GaussianBlur(26)))/255.;use=A*(inner<.93) # only the outer rim of the plate, no gear
    from scipy.ndimage import gaussian_filter as G
    fill=None
    for s in(150,60,24):
        W=G(use,s);v=np.dstack([G(z[...,k]*use,s) for k in range(3)])/np.maximum(W,1e-6)[...,None];k=np.clip(W/ .02,0,1)[...,None];fill=v if fill is None else fill*(1-k)+v*k
    yy,xx=np.mgrid[0:N,0:N];d=np.hypot(xx-N/2,yy-N/2)/(N/2);shade=(1.06-.20*np.clip(d-.5,0,1))[...,None]
    base=fill*shade;o=z[...,:3]*A[...,None]+base*(1-A[...,None]);# melt the old border into the plate
    rim=np.clip((G(A,9)-.55)/.45,0,1)[...,None];o=z[...,:3]*A[...,None]*rim+base*(1-A[...,None]*rim)
    r=Image.fromarray(o.clip(0,255).astype('uint8'),'RGB').resize((n,n),Image.LANCZOS);return sharp(r,60)

D=os.path.join(R,'icons')
for n in(48,72,96,128,144,192,256,384,512): anyicon(n).save(f'{D}/icon-{n}x{n}.png',optimize=True)
for n in(192,512): full(n,.88).save(f'{D}/icon-maskable-{n}.png',optimize=True)
full(180,.98).save(f'{D}/icon-apple.png',optimize=True)
# the two long-press shortcuts: the same dark plate, with the rendered objects the app itself uses
B=os.path.join(R,'images/ui3d/big/')
def plate(N):
    yy,xx=np.mgrid[0:N,0:N];d=np.hypot(xx-N/2,yy-N*.42)/(N*.72);t=np.clip(d,0,1)[...,None];c=np.array([47.,54.,68.])*(1-t)+np.array([17.,20.,26.])*t
    return Image.fromarray(c.clip(0,255).astype('uint8'),'RGB').convert('RGBA')
def shortcut(name,obj,k,dy=0):
    N=768;P=plate(N);o=Image.open(B+obj).convert('RGBA');w=round(N*k);o=o.resize((w,round(w*o.height/o.width)),Image.LANCZOS);x=(N-o.width)//2;y=(N-o.height)//2+round(N*dy)
    sh=Image.new('RGBA',(N,N),(0,0,0,0));sh.paste((0,0,0,150),(x,y+round(N*.035)),o.getchannel('A'));P=Image.alpha_composite(P,sh.filter(ImageFilter.GaussianBlur(N*.022)));q=Image.new('RGBA',(N,N),(0,0,0,0));q.paste(o,(x,y),o);P=Image.alpha_composite(P,q)
    P.convert('RGB').resize((192,192),Image.LANCZOS).save(f'{D}/{name}-maskable.png',optimize=True)
    m=Image.new('L',(N,N),0);ImageDraw.Draw(m).ellipse((6,6,N-7,N-7),fill=255);P.putalpha(m);P.resize((192,192),Image.LANCZOS).save(f'{D}/{name}.png',optimize=True)
shortcut('shortcut-today','sun.webp',.66);shortcut('shortcut-radar','wrain.webp',.68,.01)
