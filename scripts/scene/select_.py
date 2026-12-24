import json,math,collections,sys
sys.path.insert(0,'/home/claude/pano')
C=json.load(open('c4.json'));R=json.load(open('rate.json'));P=json.load(open('p18.json'))
def lic(s):
    s=(s or '').strip();t=s.lower().replace('-',' ')
    if t in('cc0','cc0 1.0','cc zero'): return 'CC0'
    if 'public domain' in t or t.startswith('pd'): return 'Public domain'
    if 'nc' in t.split() or 'nd' in t.split(): return ''
    import re
    m=re.match(r'cc by( sa)? (\d\.\d)( tw)?',t)
    if m: return 'CC BY'+('-SA' if m[1] else '')+' '+m[2]+(' TW' if m[3] and m[2]=='2.0' and m[1] else '')
    if 'attribution' in t: return 'Attribution'
    return ''
if __name__!="__main__": C=[]
out=[];why=collections.Counter()
for x in C:
    r=R.get(x['q']);p=P.get(x['f'].replace('_',' '))
    if not r or 'good' not in r: why['norate']+=1;continue
    if not p: why['nometa']+=1;continue
    l=lic(p.get('li'))
    if not l: why['lic:'+str(p.get('li'))]+=1;continue
    if p['w']<1100: why['small']+=1;continue
    if not 1.18<=r['asp']<=4: why['shape']+=1;continue
    if r['good']<.5: why['bad']+=1;continue
    if r['night']>.72: why['night']+=1;continue
    if r['lum']<62: why['dark']+=1;continue
    q=2.2*(r['good']-.5)+(1.0 if r['top']>.6 else .2)+min(.9,r['sky']*2.2)-1.2*max(0,r['night']-.25)+(.35 if r['sat']>70 else 0)+(.3 if r['water']>.6 else 0)+(.5 if p.get('as_') else 0)+(.25 if p['w']>=2500 else 0)
    fame=min(6,x['s']*.95)
    out.append(dict(x,ph=round(q,2),fame=round(fame,2),lic=l,w=p['w'],by=p.get('by',''),rt=r))
if __name__=="__main__": json.dump(out,open('sel.json','w'),ensure_ascii=False)
if __name__=="__main__": print(len(out),why.most_common(14))
if __name__=="__main__": print(collections.Counter(x['county'] for x in out).most_common())
