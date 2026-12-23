import concurrent.futures as cf
exec(open('dl.py').read().split("J=[]")[0]);J=[]
for L in ('BlueMarble_NextGeneration',):
  U='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'+L+'/default/2004-08-01/GoogleMapsCompatible_Level8/%d/%d/%d.jpeg'
  for x in range(212,216):
    for y in range(108,113): J.append((U%(8,y,x),f'src/m8/{x}_{y}.jpg'))
  for x in range(104,110):
    for y in range(52,58): J.append((U%(7,y,x),f'src/m7/{x}_{y}.jpg'))
with cf.ThreadPoolExecutor(12) as ex: r=list(ex.map(get,J))
print(len(J),'failed',sum(1 for k in r if k))
