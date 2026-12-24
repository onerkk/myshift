# polite single-connection client for Wikimedia: identifies itself, gzip, honours Retry-After
import time,json,urllib.parse,hashlib,requests
UA="myshift-pano/1.0 (https://github.com/onerkk/myshift; https://github.com/onerkk/myshift/issues) python-requests"
S=requests.Session();S.headers.update({'User-Agent':UA,'Accept-Encoding':'gzip, deflate'});last=[0]
def get(u,params=None,gap=1.0,tries=6,**k):
    for i in range(tries):
        d=last[0]+gap-time.time()
        if d>0: time.sleep(d)
        last[0]=time.time();r=S.get(u,params=params,timeout=60,**k)
        if r.status_code not in(429,503): return r
        w=min(int(r.headers.get('retry-after') or 20)+2,120);get.waits.append(w);time.sleep(w)
    return r
get.waits=[]
def thumb(n,w):
    n=n.replace(' ','_');h=hashlib.md5(n.encode()).hexdigest();q=urllib.parse.quote(n)
    return f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}'
