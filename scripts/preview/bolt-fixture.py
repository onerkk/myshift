"""做一份氣象署閃電檔（O-A0039-001.kmz）的測試檔：格式照公開檔案（2026-12-30 實際下載到的 0 筆檔）加上三個現有公開程式讀到的落雷欄位。
用法：python3 bolt-fixture.py 輸出.kmz [緯度 經度 [幾公里外 [筆數]]]"""
import sys,zipfile,random,math,datetime as dt
HEAD='''<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document>
<Schema name="中央氣象署閃電資料" id="中央氣象署閃電資料">
<SimpleField name="中央氣象署閃電資料" type="string" /> </Schema>
<name>中央氣象署閃電資料: {a} ~ {b}</name>
<Style id="s_valid_pos-pushpin0"><IconStyle><scale>0.8</scale></IconStyle></Style>
<Folder>
<name>閃電資料 ({n}筆)</name>
<open>0</open>
{rows}</Folder>
</Document>
</kml>
'''
ROW='''<Placemark>
<name>{k}閃電</name>
<description>閃電種類: {k}
發生時間: {t}
經度: {lon} 緯度: {lat}</description>
<TimeStamp><when>{u}Z</when ></TimeStamp>
<styleUrl>#m_valid_{s}-pushpin0</styleUrl>
<Point><coordinates>{lon},{lat},0</coordinates></Point>
</Placemark>
'''
def build(path,lat=23.3218,lon=120.2581,km=3,n=60,now=None,seed=4):
    rnd=random.Random(seed);now=now or dt.datetime.now(dt.timezone(dt.timedelta(hours=8)));end=now-dt.timedelta(seconds=80);end=end.replace(minute=end.minute//5*5,second=0,microsecond=0);rows=''
    for i in range(n):
        age=59*(1-(i/n))**1.3;t=end-dt.timedelta(minutes=age);far=km+age*.45;a=rnd.gauss(35,16);r=max(.8,rnd.gauss(far,3.2));la=lat+r*math.cos(math.radians(a))/111.2;lo=lon+r*math.sin(math.radians(a))/(111.2*math.cos(math.radians(lat)));k=rnd.random()<.45
        rows+=ROW.format(k='對地' if k else '雲間',s='pos' if k else 'cloud',t=t.strftime('%Y-%m-%d %H:%M'),u=(t-dt.timedelta(hours=8)).strftime('%Y-%m-%dT%H:%M'),lon=round(lo,3),lat=round(la,3))
    f=lambda x:x.strftime('%Y-%m-%d %H:%M')
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z: z.writestr('doc.kml',HEAD.format(a=f(end-dt.timedelta(hours=1)),b=f(end),n=n,rows=rows))
if __name__=='__main__':
    a=sys.argv[2:];build(sys.argv[1],*( [float(a[0]),float(a[1])] if len(a)>1 else [] ),**({'km':float(a[2])} if len(a)>2 else {}),**({'n':int(a[3])} if len(a)>3 else {}))
