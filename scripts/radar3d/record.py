# record one real moment of every upstream the radar page uses, for replay in previews and for backtests
import json,subprocess,os,concurrent.futures as cf,datetime as D
os.makedirs('net',exist_ok=True)
def c(u,p):
    r=subprocess.run(['curl','-sf','--retry','2','-m','40','-o','net/'+p,u]);return r.returncode
c('https://api.rainviewer.com/public/weather-maps.json','maps.json')
m=json.load(open('net/maps.json'));J=[]
for f in m['radar']['past']:
    for x in (52,53,54):
        for y in (26,27,28): J.append((f"{m['host']}{f['path']}/512/6/{x}/{y}/2/1_1.png",f"rv_{f['time']}_{x}_{y}.png"))
c('https://www.jma.go.jp/bosai/himawari/data/satimg/targetTimes_fd.json','jma.json')
now=m['generated'];iso=lambda t:D.datetime.fromtimestamp(t,D.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
L='Himawari_AHI_Band13_Clean_Infrared';G='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
c(f'{G}1.0.0/{L}/default/GoogleMapsCompatible_Level6/all/{iso(now-10800)}--{iso(now)}.xml','gibs.xml')
import re
x=open('net/gibs.xml').read();print(re.findall(r'<\w*:?Domain[^>]*>([^<]*)<',x))
j=[r['validtime'] for r in json.load(open('net/jma.json')) if r['basetime']==r['validtime']];s=sorted(j)[-1];print('jma',s,'rv',iso(m['radar']['past'][-1]['time']),'gen',iso(now))
for x in (26,27):
    for y in (13,14): J.append((f'https://www.jma.go.jp/bosai/himawari/data/satimg/{s}/fd/{s}/B13/TBB/5/{x}/{y}.jpg',f'jma_{x}_{y}.jpg'))
with cf.ThreadPoolExecutor(12) as ex: r=list(ex.map(lambda a:c(*a),J))
print(len(J),'failed',sum(1 for k in r if k))
