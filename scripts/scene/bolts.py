#!/usr/bin/env python3
"""真的閃電照片 → images/scene/bolts.webp（v475）

用法：python3 bolts.py <放原檔的資料夾> <輸出資料夾>
原檔從 NASA 影像庫下載（公有領域），放在同一個資料夾，檔名不改：
  https://images-assets.nasa.gov/image/<編號>/<編號>~orig.jpg

照片是甘迺迪太空中心 39B 發射台的監測攝影機拍到的落雷。做的事只有三件：扣掉背景的天空、裁到地平線、排成一張圖。
閃電的形狀、粗細、分岔和旁邊的光暈都是照片原本的，沒有重畫。"""
import sys,os,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC,OUT=sys.argv[1],sys.argv[2]
# 編號、裁切範圍（原圖像素：左、上、右、地平線）、主通道落地的 x
CUT=[('KSC-20220610-PH-NAS01_0005',(470,0,960,622),773),('KSC-20220610-PH-NAS01_0007',(215,0,800,622),283),('KSC-20220610-PH-NAS01_0009',(300,0,680,616),441),('KSC-20220912-PH-NAS01_0004',(50,268,330,618),205)]
H=506;PAD=6;SHEET=(2048,1024)   # 2 的次方，縮小時才能用 mipmap，遠處的細枝不會閃爍
def one(n,box,foot):
    im=np.asarray(Image.open(os.path.join(SRC,n+'.jpg')).convert('RGB')).astype(np.float32)/255.
    x0,y0,x1,y1=box;M=90;X0,X1=max(0,x0-M),min(im.shape[1],x1+M);a=im[y0:y1,X0:X1]
    L=(a.max(2)*.6+a.mean(2)*.4)**2.2
    hot=L>.42;hot=nd.binary_opening(nd.binary_dilation(hot),iterations=1)|(L>.7)
    lab,k=nd.label(nd.binary_dilation(hot,iterations=3));sizes=nd.sum(hot,lab,range(1,k+1));keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>60])&hot
    dist=nd.distance_transform_edt(~keep)
    # 背景：離閃電夠遠的地方，用平滑曲面估
    yy,xx=np.mgrid[0:L.shape[0],0:L.shape[1]];u=xx/L.shape[1]-.5;v=yy/L.shape[0]-.5;far=(dist>70)
    if far.sum()<4000: far=dist>45
    T=np.stack([np.ones_like(u),u,v,u*v,u*u,v*v],-1);w=np.linalg.lstsq(T[far],L[far],rcond=None)[0];bg=np.clip(T@w,0,np.percentile(L[far],80))
    s=np.clip(L-bg,0,None);noise=np.std(s[far]) if far.any() else .004
    soft=nd.gaussian_filter(s,2.);t=np.clip((s-noise*3)/(noise*9),0,1);t=nd.gaussian_filter(np.maximum(t,(dist<2.5)*1.),.6);fine=soft*(1-t)+s*t   # 訊號弱的地方用平滑值，細枝保留原樣
    fine=np.clip(fine-noise*2.2,0,None)*np.exp(-(np.maximum(dist-3,0)/9.)**2)                                                                # 通道和分枝
    halo=nd.gaussian_filter(np.minimum(s,.5),16)*np.exp(-(dist/44.)**2);halo=nd.gaussian_filter(np.clip(halo-noise*.8,0,None),9)                                     # 旁邊被照亮的空氣：平滑、往外淡到零
    s=np.maximum(fine,halo*.9)
    h,wd=s.shape;fx=np.minimum(np.arange(wd),np.arange(wd)[::-1])/34.;s*=np.clip(fx,0,1)[None,:]**1.5
    if y0>0: s*=np.clip(np.arange(h)/16.,0,1)[:,None]
    r=H/h;W=int(round(wd*r));g=np.clip(s,0,1)**(1/2.2);im2=Image.fromarray((g*255).astype(np.uint8)).resize((W,H),Image.LANCZOS)
    top=g[int(h*.06):int(h*.14)]**4;return im2,(foot-X0)*r/W,float((top.sum(0)*np.arange(wd)).sum()/top.sum()/wd)
cells=[one(*c) for c in CUT];sheet=Image.new('L',SHEET);x,y=PAD,PAD;meta=[]
for im,foot,top in cells:
    if x+im.width+PAD>SHEET[0]: x,y=PAD,y+H+PAD
    assert x+im.width+PAD<=SHEET[0] and y+H<=SHEET[1];sheet.paste(im,(x,y))
    # 格子：左、下（從圖的底部算）、寬、高（0–1）、寬高比、落地點和上端在格子裡的位置
    meta.append([round(x/SHEET[0],5),round(1-(y+H)/SHEET[1],5),round(im.width/SHEET[0],5),round(H/SHEET[1],5),round(im.width/H,4),round(foot,4),round(top,4)]);x+=im.width+PAD*2
os.makedirs(OUT,exist_ok=True);p=os.path.join(OUT,'bolts.webp');sheet.save(p,quality=82,method=6);print(sheet.size,os.path.getsize(p),'bytes');print('CELL =',json.dumps(meta))
