
import numpy as np,os
from PIL import Image
from cut_egret import frames
from cutseq import matte,tta
A=frames('alex/54798394326.mp4',2.6,30);os.makedirs('act/eg3',exist_ok=True);R=165
for i in range(14,26):
    a0=np.asarray(Image.open(f'act/eg2/{i:04d}.png'))[...,3]>110;oy,ox=np.load(f'act/eg2/{i:04d}.npy');ys,xs=np.where(a0);cy=int(oy+(ys.min()+ys.max())/2);cx=int(ox+(np.percentile(xs,1)+np.percentile(xs,99))/2)
    y0=min(max(cy-R,0),1080-2*R);x0=min(max(cx-R,0),1920-2*R);a=A[i][y0:y0+2*R,x0:x0+2*R].copy();r=matte(a,'white',tta(a));Image.fromarray((np.clip(r,0,1)*255+.5).astype(np.uint8),'RGBA').save(f'act/eg3/{i:04d}.png');print(i,flush=True)
print('DONE',flush=True)
