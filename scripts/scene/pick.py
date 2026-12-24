import json,re,collections,urllib.parse,os
S=json.load(open('sel.json'));M=json.load(open('marks.json'));seen=set(M['_seen'])
B=json.load(open('better.json')) if os.path.exists('better.json') else {}
G=[('light',r'燈塔'),('church',r'教堂|教會|天主堂|清真寺|禮拜堂|救主會'),('shinto',r'神社|武德殿'),('fall',r'瀑布'),('coast',r'海灘|海水浴場|漁港|岬|鼻$|鼻頭|灣$|灣海|斷崖|港$|潟湖|溼地|濕地|鹽田|嶼$|島$|礁|海岸|洲$'),('lake',r'湖|潭|埤|水庫|池$|水壩|壩$|溪$|川$|河$'),('mount',r'山$|峰$|山脈|縱谷|火山|國家公園|森林|自然保留|步道|山 \('),('fort',r'城門|古堡|砲[臺台]|[東西南北]門$|門樓|城堡|舊城|碉堡|樓$|要塞|堡$'),('museum',r'博物|美術|文物|文化館|文化中心|文學館|文化園|紀念館|故事館|藝術|文創'),('house',r'故居|古厝|宅|官邸|洋樓|圓樓|大夫第|宗祠|家廟|公廳|祖堂|家祠|故宅|第$|祖厝|氏祠|花園$|園邸|敦德堂'),('confu',r'孔子廟|孔廟|書院|忠烈祠|文廟|文昌'),('bridge',r'橋|渡槽'),('modern',r'大樓|101|廣場|歌劇院|體育|巨蛋|車站|大學|遊樂|樂園|動物園|植物園|公園|糖廠|酒廠|酒莊|觀光工廠|醫院|銀行|郵局|法院|辦公|會堂|戲院|戲館|總統府'),('temple',r'廟|宮|寺|殿|巖|岩|堂|庵|壇|亭|閣|觀$|祠|府$')]
def kind(x):
    n=x['zh'].replace('澎湖','');t=' '.join(x.get('types') or [])
    end=re.search(r'(廟|宮|寺|殿|巖|祠|府|巖|堂)$',n)
    for k,r in G:
        if end and k in('fall','coast','lake','mount','fort','museum','bridge','modern'): continue
        if re.search(r,n): return k
    for k,r in G:
        if re.search(r,t): return k
    return 'other'
C={x['q']:x for x in json.load(open('c4.json'))};have={x['q'] for x in S}
for q in B:
    if q not in have: x=C[q];S.append(dict(x,fame=min(6,x['s']*.95),ph=2.5,rt=B[q]['rt'],lic='',w=0,by=''))
LOVE={'鹽水八角樓':2.2,'北門井仔腳瓦盤鹽田':1.2,'高跟鞋教堂':1.4,'七股鹽山':1,'烏山頭水庫':1,'菁寮天主堂':.6,'日月潭':1,'台北101':1.5,'玉山主峰':1,'高美濕地':1.2,'臺中國家歌劇院':1,'太魯閣國家公園':1}
out=[]
BAD={'紅毛港','嘉南大圳曾文溪渡槽橋','嘉南大圳曾文溪渡槽','集集大山','松蘿湖','嘉南大圳','峨崙廟','西村石爺廟'}
for x in S:
    if re.sub(r' ?[（(][^）)]*[）)]$','',x['zh']) in BAD: continue
    m=M.get(x['q'],0)
    b=B.get(x['q'])
    if not b and (m<0 or x['q'] not in seen): continue
    if b: x={**x,'f':b['n'],'w':b['w'],'by':b['by'],'lic':b['lic'],'ph':b['ph'],'rt':b['rt']};m=1
    rank=max(.5,min(10,x['fame']+min(3.6,x['ph'])*.95+.8*m+LOVE.get(x['zh'],0)))
    w=x.get('wiki') or '';t='zh:'+urllib.parse.unquote(w.rsplit('/',1)[1]).replace('_',' ') if '/wiki/' in w else ''
    out.append(dict(id=x['q'],zh=re.sub(r' ?[（(][^）)]*[）)]$','',x['zh']),en=x.get('en') or '',lat=x['lat'],lon=x['lon'],file=x['f'].replace('_',' '),w=x['w'],by=x['by'],lic=x['lic'],rank=round(rank,2),kind=kind(x),wiki='' if t=='zh:'+x['zh'] and False else t,water=1 if x['rt']['water']>.55 else 0,town=x['town'],county=x['county']))
FIX=json.load(open('byfix.json'))
for s in out:
    if not s['by'].strip() and s['file'] in FIX: s['by']=next(v for v in FIX[s['file']] if v)
out.sort(key=lambda s:-s['rank']);json.dump(out,open('chosen.json','w'),ensure_ascii=False)
print(len(out),collections.Counter(s['kind'] for s in out).most_common());print(' '.join(s['zh'] for s in out[:60]));print([s['zh'] for s in out if s['kind']=='other'][:40])
