import subprocess,os,sys,concurrent.futures as cf
def get(j):
    u,p=j
    if os.path.exists(p) and os.path.getsize(p)>0: return 0
    os.makedirs(os.path.dirname(p),exist_ok=True)
    r=subprocess.run(['curl','-sf','--retry','3','-m','40','-o',p,u]);return r.returncode
J=[]
E='https://elevation-tiles-prod.s3.amazonaws.com/terrarium/%d/%d/%d.png'
B='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/%d/%d/%d.png'
for x in range(53*8,54*8):
  for y in range(27*8+1,28*8+1): J.append((E%(9,x,y),f'src/e9/{x}_{y}.png'))
for x in range(52*2,55*2):
  for y in range(26*2,29*2): J.append((E%(7,x,y),f'src/e7/{x}_{y}.png')); J.append((B%(7,y,x),f'src/b7/{x}_{y}.png'))
for x in range(53*4,54*4):
  for y in range(27*4,28*4+1): J.append((B%(8,y,x),f'src/b8/{x}_{y}.png'))
with cf.ThreadPoolExecutor(12) as ex: r=list(ex.map(get,J))
print(len(J),'failed',sum(1 for k in r if k))
