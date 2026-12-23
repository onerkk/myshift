import json,re
from topo import *
from shapely.geometry import LineString,Polygon,MultiPolygon
from shapely.ops import polylabel
K=16384
t,A,F=load('ta/package/towns-10t.json','towns')
use={}
G=t['objects']['towns']['geometries']
for gi,g in enumerate(G):
    P=[g['arcs']] if g['type']=='Polygon' else g['arcs']
    for p in P:
        for r in p:
            for i in r: use.setdefault(i if i>=0 else ~i,set()).add(gi)
C=sorted({g['properties']['COUNTYNAME'].replace('台','臺') for g in G})
cid={g['properties']['COUNTYNAME'].replace('台','臺'):0 for g in G}
ceng={g['properties']['COUNTYNAME'].replace('台','臺'):re.sub(r' (County|City)$','',g['properties']['COUNTYENG']) for g in G}
arcs=[];kind=[];tot=0
for i,a in enumerate(A):
    m=[merc(*q) for q in a];closed=a[0]==a[-1]
    s=list(LineString(m).simplify(.00022).coords)
    if closed and len(s)<4: s=m if len(m)<=8 else [m[0],m[len(m)//3],m[2*len(m)//3],m[0]]
    q=[(round(x*K),round(y*K)) for x,y in s];o=[q[0][0],q[0][1]]
    for b,c in zip(q,q[1:]):
        if c!=b: o+=[c[0]-b[0],c[1]-b[1]]
    arcs.append(o);tot+=len(o)//2
    u=use.get(i,set());cs={G[k]['properties']['COUNTYNAME'] for k in u};kind.append(0 if len(u)<2 else 1 if len(cs)>1 else 2)
T=[]
from shapely.geometry import shape
CP={}
for g,(p,P) in zip(G,F):
    cn=p['COUNTYNAME'].replace('台','臺')
    big=max((Polygon([merc(*q) for q in r[0]]) for r in P),key=lambda k:k.area)
    if not big.is_valid: big=big.buffer(0)
    if big.geom_type!='Polygon': big=max(big.geoms,key=lambda k:k.area)
    l=polylabel(big,.0008);CP.setdefault(cn,[]).append(big)
    rings=[r[0] for r in ([g['arcs']] if g['type']=='Polygon' else g['arcs'])]
    T.append([p['TOWNNAME'],re.sub(r' (Township|District|City|Mountain Indigenous Township)$','',p['TOWNENG']),C.index(cn),round(l.x*K),round(l.y*K),round(big.area*1e7),rings])
from shapely.ops import unary_union
cl=[]
for c in C:
    u=unary_union([k.buffer(1e-5) for k in CP[c]]);u=max(u.geoms,key=lambda k:k.area) if u.geom_type!='Polygon' else u
    l=polylabel(u,.001);cl.append([c,ceng[c],round(l.x*K),round(l.y*K),round(u.area*1e6)])
o={'k':K,'src':'taiwan-atlas 2021.9.20 (MIT) / 內政部國土測繪中心','counties':cl,'towns':T,'arcs':arcs,'kind':kind}
import os,gzip
p='../../images/radar3d/taiwan.json';s=json.dumps(o,ensure_ascii=False,separators=(',',':'));open(p,'w').write(s)
print(tot,len(s)//1024,'KB gz',len(gzip.compress(s.encode()))//1024,len(T),[ (c[0],c[1]) for c in cl][:22],[kind.count(i) for i in range(3)])
