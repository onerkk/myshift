# collect loops, calls and statistics into /home/claude/myshift/wild
import json,os,shutil,re
R='/home/claude/myshift/wild';E='/home/claude/eco';os.makedirs(R+'/f',exist_ok=True);os.makedirs(R+'/c',exist_ok=True);os.makedirs(R+'/a',exist_ok=True)
for n in ('egret.webp','kestrel.webp','osprey.webp','meta.json'):
    if os.path.exists(f'{E}/out/a/{n}'):shutil.copyfile(f'{E}/out/a/{n}',f'{R}/a/{n}')
C=json.load(open(E+'/clips.json'));H=json.load(open(E+'/hist.json')) if os.path.exists(E+'/hist.json') else {};S={v['sci']:v['id'] for v in json.load(open(E+'/snd_list.json')).values()};tw=json.load(open(E+'/tw.json'));K=json.load(open(E+'/callpack.json')) if os.path.exists(E+'/callpack.json') else {}
F1=json.load(open(E+'/fl_37180297N08.json'));F2=json.load(open(E+'/fl_137390807N03.json'));OB={o['id']:o for o in json.load(open(E+'/ob.json'))}
FLY={'alba':'egret','tinnunculus':'kestrel','pandion':'osprey'}
out={};cred=[]
def tid(sci):return S.get(sci) or (H.get(sci) or {}).get('id') or (tw.get(sci) or {}).get('id')
for k,c in C.items():
    if not os.path.exists(f'{E}/out/f/{k}.mp4'):continue
    i=tid(c['sci']);
    if not i:print('no id',k);continue
    src=os.path.basename(c['src'])[:-4];d=os.path.basename(os.path.dirname(c['src']))
    if d=='fl':e=dict(by='LiCheng Shih',lic='CC BY 2.0',url=f'https://www.flickr.com/photos/papilioshih/{src}/',zhAt='臺灣拍攝',idAt='direkam di Taiwan');t=F1.get(src,{}).get('title','')
    elif d=='alex':e=dict(by='Alex M Shepherd',lic='CC0',url=f'https://www.flickr.com/photos/137390807@N03/{src}/',zhAt='英國拍攝',idAt='direkam di Inggris');t=F2.get(src,{}).get('title','')
    else:
        o=OB[src];cam=[x.replace(' (camera)','') for x in o['cam'] if 'camera' in x];cam=[' '.join(reversed([y.strip() for y in x.split(',')])) for x in cam]
        e=dict(by=(cam[0]+' / ' if cam else '')+'Stichting Natuurbeelden',lic='CC BY-SA 3.0 NL',url=f'https://www.openbeelden.nl/media/{src}/',zhAt='荷蘭拍攝',idAt='direkam di Belanda');t=o['t'][0]
    for x in ('.mp4','.webp','-s.webp'):shutil.copyfile(f'{E}/out/f/{k}{x}',f'{R}/f/{k}{x}')
    e['k']=k
    if k in FLY:e['fly']=FLY[k]
    out[str(i)]=e;cred.append((c['sci'],k,e['by'],e['lic'],e['url'],t,'裁成直式、縮小、首尾融接、去聲音'))
ccred=[]
for sci,c in K.items():
    i=tid(sci)
    if not i:continue
    shutil.copyfile(f'{E}/out/c/{c["k"]}.mp3',f'{R}/c/{c["k"]}.mp3');out.setdefault(str(i),{})['c']={x:c[x] for x in ('k','d','w','by','lic','url','zhAt','idAt')};ccred.append((sci,c['k'],c['by'],c['lic'],c['url'],c.get('note','')))
for sci,h in H.items():
    i=str(tid(sci))
    if i in out and h['n']>=40:out[i]['h']=h['h'];out[i]['m']=h['m']
live=json.load(open(E+'/live.json')) if os.path.exists(E+'/live.json') else []
json.dump({'v':469,'s':out,'live':live},open(R+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
Z={v['sci']:z for z,v in json.load(open(E+'/snd_list.json')).items()}
def zhn(sci):return Z.get(sci) or (H.get(sci) or {}).get('zh') or (tw.get(sci) or {}).get('zh') or ''
L=['# 影片與叫聲來源','','所有影片都是實拍、所有叫聲都是實地錄音；沒有繪圖、合成或 AI 生成。影片與畫面上的動物是同一個物種，拍攝地點寫在畫面上；附近的照片與紀錄來自 [iNaturalist](https://www.inaturalist.org/)，作者與授權逐張標在畫面上。','','修改：影片裁成手機直式並跟隨主角、縮小、首尾融接成循環、移除聲音；錄音剪出最清楚的幾秒、濾掉低頻風聲、調整音量與淡入淡出。CC BY-SA 的影片，修改後的版本同樣以原授權釋出。','','## 影片','','| 物種 | 檔案 | 作者 | 授權 | 原始標題 |','|---|---|---|---|---|']
for a in cred:L.append(f'| {zhn(a[0])} *{a[0]}* | f/{a[1]}.mp4 | {a[2]} | {a[3]} | [{a[5].replace("|","/")}]({a[4]}) |')
L+=['','## 叫聲','','鳥類錄音用 BirdNET v2.4 逐段比對過物種；其餘為 iNaturalist「研究等級」紀錄。','','| 物種 | 檔案 | 錄音者 | 授權 | 來源 | 錄音 |','|---|---|---|---|---|---|']
for a in ccred:L.append(f'| {zhn(a[0])} *{a[0]}* | c/{a[1]}.mp3 | {a[2]} | {a[3]} | [{a[4].split("/")[-1]}]({a[4]}) | {a[5]} |')
L+=['','授權全文：[CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [CC BY-SA 3.0 NL](https://creativecommons.org/licenses/by-sa/3.0/nl/)','']
open(R+'/CREDITS.md','w',encoding='utf8').write('\n'.join(L));print(len(out),'species',len(cred),'films',len(ccred),'calls',len(live),'cams')
