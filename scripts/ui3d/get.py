# get.py id… : download a Poly Haven model (CC0) as glTF with its 1k (or 2k) textures
import json,os,sys,urllib.request,concurrent.futures as F
UA={'User-Agent':'Mozilla/5.0 (myshift asset build)'}
def fetch(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60) as r: open(p+'.t','wb').write(r.read())
    os.rename(p+'.t',p)
res='1k'
for q in sys.argv[1:]:
    if q in('1k','2k','4k'): res=q;continue
    try: J=json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{q}',headers=UA),timeout=60));g=J['gltf'][res]['gltf']
    except Exception as e: print('no gltf',q,e);continue
    d=__import__('os').environ.get('OBJ','./')+'/ph/'+q
    jobs=[(g['url'],f'{d}/{q}.gltf')]+[(v['url'],f'{d}/{k}') for k,v in g['include'].items()]
    with F.ThreadPoolExecutor(6) as ex: list(ex.map(lambda a:fetch(*a),jobs))
    print(q,round(sum(os.path.getsize(p) for _,p in jobs)/1e6,1),'MB',len(jobs))
