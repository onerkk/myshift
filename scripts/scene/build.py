# chosen.json (ordered list of scenes) -> images/scene/index.json + images/scene/m/<id>.webp ; photographs are fetched once at 1280 px
import sys;sys.path.insert(0,'/home/claude/pano')
import json,os,hashlib,cv2,numpy as np,re
OUT='/home/claude/myshift/images/scene/'
LIC=['','CC0','Public domain','CC BY 1.0','CC BY 2.0','CC BY 2.5','CC BY 3.0','CC BY 4.0','CC BY-SA 1.0','CC BY-SA 2.0','CC BY-SA 2.5','CC BY-SA 3.0','CC BY-SA 4.0','Attribution','CC BY-SA 2.0 tw']
os.makedirs(OUT+'m',exist_ok=True);BAKE='/home/claude/pano/bake.json';B=json.load(open(BAKE)) if os.path.exists(BAKE) else {}
def h2(n): return hashlib.md5(n.replace(' ','_').encode()).hexdigest()[:2]
OLD={x['q']:x['f'].replace('_',' ') for x in json.load(open('/home/claude/pano/c4.json'))}
def get(s):
    p=f"/home/claude/pano/p12/{s['id']}.jpg";t=p[:-3]+'txt'
    if not os.path.exists(p) or (open(t).read() if os.path.exists(t) else OLD.get(s['id']))!=s['file']:
        import wm;r=wm.get(wm.thumb(s['file'],1280).replace('upload.','thumb.'),gap=.6,tries=9)
        if r.status_code!=200: return None
        open(p,'wb').write(r.content);open(t,'w').write(s['file'])
    return cv2.imread(p)
def bake_one(s):
    k=s['id']+'|'+s['file']
    if k in B and os.path.exists(OUT+f"m/{s['id']}.webp"): return B[k]
    b=get(s)
    if b is None: return None
    import bake;o,i,m=bake.bake(b);i['asp']=round(b.shape[1]/b.shape[0],3);cv2.imwrite(OUT+f"m/{s['id']}.webp",o,[cv2.IMWRITE_WEBP_QUALITY,60]);B[k]=i;return i
def rowof(s,i):
    by=re.sub(r'\s+',' ',s.get('by','')).strip()[:44];l=LIC.index(s['lic']) if s['lic'] in LIC else 13
    return [s['id'],s['zh'],'' if s.get('en','')==s['zh'] else s.get('en','')[:60],round(s['lat'],4),round(s['lon'],4),s['file'].replace('_',' '),s['w'],h2(s['file']),by,l,i['asp'],i['hz'],i['fx'],i['sub'],*[round(c*255) for c in i['own']],i['gain'],1 if i['top']>.55 else 0,round(s.get('water',0),1),round(s['rank'],1),s['kind'],s.get('wiki','')]
def credit(rows):
    import urllib.parse as u
    head='''# 在地實景的來源與授權

- **景點照片**：全部來自維基共享資源（Wikimedia Commons），不存放在這個專案裡，由使用者的手機直接讀取。App 的全景畫面會顯示每張照片的作者與授權。畫面中的天空、光線、雨霧是模擬，不是拍攝當時的樣子。
- **`m/*.webp`**：由對應照片計算出的天空遮罩與景深圖，屬於衍生作品，沿用下表中該照片的授權。景深使用 Depth Anything V2 Small（Apache-2.0），天空分割使用 skyseg（MIT）。
- **`sky/*.webp`**：Poly Haven 的天空全景，CC0：rustig_koppie、kloofendal_48d_partly_cloudy、sunflowers、mud_road、overcast_soil、kloppenheim_06、citrus_orchard_road、qwantani_dusk_2（puresky 版本；已裁切、調整色調並壓縮）。
- **景點名稱與座標**：Wikidata（CC0）。介紹文字開啟時才從維基百科讀取（CC BY-SA）。
- 授權條款全文：CC BY 與 CC BY-SA 見 https://creativecommons.org/licenses/ ；CC0 見 https://creativecommons.org/publicdomain/zero/1.0/ 。

| 景點 | 照片 | 作者 | 授權 |
|---|---|---|---|
'''
    esc=lambda t:str(t).replace('|','／').replace('\n',' ')
    open(OUT+'ATTRIBUTION.md','w').write(head+'\n'.join(f"| {esc(r[1])} | [{esc(r[5])}](https://commons.wikimedia.org/wiki/File:{u.quote(r[5].replace(' ','_'))}) | {esc(r[8]) or '—'} | {LIC[r[9]]} |" for r in rows)+'\n')
def main(src):
    L=json.load(open(src));rows=[]
    for n,s in enumerate(L):
        i=bake_one(s)
        if i: rows.append(rowof(s,i))
        if n%20==19: json.dump(B,open(BAKE,'w'));print(n+1,len(rows),flush=True)
    json.dump(B,open(BAKE,"w"))
    keep={r[0]+'.webp' for r in rows}|{'lagoon.webp'}
    for f in os.listdir(OUT+'m'):
        if f not in keep: os.remove(OUT+'m/'+f)
    stamp=int(hashlib.md5(b''.join(open(OUT+'m/'+f,'rb').read() for f in sorted(os.listdir(OUT+'m')))).hexdigest()[:7],16)
    open(OUT+'index.json','w').write('{"v":%d,"items":[\n'%stamp+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]}\n');print('scenes',len(rows),os.path.getsize(OUT+'index.json'));credit(rows)
def work(src,k,of):
    global B,BAKE
    import glob
    BAKE=f'/home/claude/pano/bake{k}.json';B=json.load(open(BAKE)) if os.path.exists(BAKE) else {};done={}
    for f in glob.glob('/home/claude/pano/bake[0-9].json'): done.update(json.load(open(f)))
    for n,s in enumerate(json.load(open(src))):
        if n%of!=k or s['id']+'|'+s['file'] in done: continue
        bake_one(s)
        if len(B)%10==0: json.dump(B,open(BAKE,'w'));print(n+1,len(B),flush=True)
    json.dump(B,open(BAKE,'w'));print('worker done',len(B),flush=True)
if __name__=='__main__' and len(sys.argv)>2:
    import cv2 as c;c.setNumThreads(1);import net;net.o.intra_op_num_threads=1;work(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
elif __name__=='__main__':
    import glob
    for f in glob.glob('/home/claude/pano/bake[0-9].json'): B.update(json.load(open(f)))
    if not os.path.exists(OUT+'m/lagoon.webp'):
        import bake;b=cv2.imread('/home/claude/myshift/images/atmosphere/lagoon-day.webp');o,i,m=bake.bake(b);print('lagoon',i,b.shape);cv2.imwrite(OUT+'m/lagoon.webp',o,[cv2.IMWRITE_WEBP_QUALITY,60])
    main(sys.argv[1])
