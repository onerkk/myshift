import json,urllib.request,urllib.parse,time,os
UA={'User-Agent':'myshift/1.0 (https://github.com/onerkk/myshift)'}
def g(v,p,**k):
    u=f'https://api.inaturalist.org/{v}/{p}?'+urllib.parse.urlencode(k)
    for a in range(5):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e:time.sleep(6)
    return {}
C=json.load(open('clips.json'));D=json.load(open('snd_list.json'));tw=json.load(open('tw.json'));O=json.load(open('hist.json')) if os.path.exists('hist.json') else {}
S={v['sci']:v['id'] for v in D.values()}
for c in C.values():S.setdefault(c['sci'],(tw.get(c['sci']) or {}).get('id'))
for sci,i in S.items():
    if not i:
        r=g('v1','taxa',q=sci,rank='species',per_page=3).get('results',[]);i=next((x['id'] for x in r if x['name']==sci),r[0]['id'] if r else None);S[sci]=i
    if sci in O or not i:continue
    t=g('v1',f'taxa/{i}',locale='zh-TW',preferred_place_id=7887).get('results',[{}])[0];tid=g('v1',f'taxa/{i}',locale='id').get('results',[{}])[0]
    m=g('v1','observations/histogram',taxon_id=i,place_id=7887,interval='month_of_year',verifiable='true').get('results',{}).get('month_of_year',{})
    h=[0]*24;n=0
    for p in range(1,6):
        r=g('v2','observations',taxon_id=i,place_id=7887,verifiable='true',per_page=200,page=p,fields='(time_observed_at:!t,observed_on_details:(hour:!t))').get('results',[])
        for o in r:
            q=(o.get('observed_on_details') or {}).get('hour')
            if o.get('time_observed_at') and q is not None:h[q]+=1;n+=1
        time.sleep(.6)
        if len(r)<200:break
    st=[(x.get('status_name') or x.get('status'),x.get('authority'),(x.get('place') or {}).get('name')) for x in t.get('conservation_statuses',[]) if (x.get('place') or {}).get('id')==7887]
    O[sci]=dict(id=i,zh=t.get('preferred_common_name'),idn=tid.get('preferred_common_name'),en=t.get('english_common_name'),m=[m.get(str(q),0) for q in range(1,13)],h=h,n=n,st=st,obsc=t.get('taxon_geoprivacy'))
    json.dump(O,open('hist.json','w'),ensure_ascii=False);print(sci,O[sci]['zh'],O[sci]['idn'],sum(O[sci]['m']),n,st,flush=True);time.sleep(.6)
print('DONE')
