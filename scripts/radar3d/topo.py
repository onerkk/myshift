import json,math
def load(p,obj):
    t=json.load(open(p));s=t.get('transform');A=[]
    for a in t['arcs']:
        x=y=0;o=[]
        for q in a:
            if s: x+=q[0];y+=q[1];o.append((x*s['scale'][0]+s['translate'][0],y*s['scale'][1]+s['translate'][1]))
            else: o.append((q[0],q[1]))
        A.append(o)
    def ring(r):
        o=[]
        for i in r:
            a=A[i] if i>=0 else A[~i][::-1]
            o+=a if not o else a[1:]
        return o
    F=[]
    for g in t['objects'][obj]['geometries']:
        P=[g['arcs']] if g['type']=='Polygon' else g['arcs'] if g['type']=='MultiPolygon' else []
        F.append((g.get('properties',{}),[[ring(r) for r in p] for p in P]))
    return t,A,F
def merc(lon,lat): # z6 tile units, origin at centre of tile 53,27
    n=64;la=math.radians(lat);return ((lon+180)/360*n-53.5,(1-math.asinh(math.tan(la))/math.pi)/2*n-27.5)
