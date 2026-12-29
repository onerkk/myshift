'use strict';
// 官方公開檔案讀取器：用同樣格式的假檔案與會回應 Range 的假伺服器，跑正式程式。
process.env.TZ='Asia/Taipei';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../wx-official.js'),H=3600000,iso=ms=>new Date(ms+8*H).toISOString().slice(0,19)+'+08:00',T0=Date.parse('2026-12-29T06:00:00+08:00');
const real=O.prepare(JSON.parse(fs.readFileSync(path.join(__dirname,'../wx-index.json'),'utf8')));
const NAMES=['新營區','鹽水區','白河區','柳營區','後壁區','東山區','麻豆區','下營區'];
function town(name,i,week,pad=''){
  const el=(ElementName,Time)=>({ElementName,Time}),pt=(h,v)=>({DataTime:iso(T0+h*H),ElementValue:v}),sp=(h,n,v)=>({StartTime:iso(T0+h*H),EndTime:iso(T0+(h+n)*H),ElementValue:v}),hours=[...Array(36).keys()],three=[...Array(32).keys()].map(k=>k*3);
  const W=week?[el('最高溫度',[0,1,2,3].map(k=>sp(k*12,12,{MaxTemperature:String(20+i+k)}))),el('最低溫度',[0,1,2,3].map(k=>sp(k*12,12,{MinTemperature:String(10+i)}))),el('12小時降雨機率',[sp(0,12,{ProbabilityOfPrecipitation:'30'}),sp(12,12,{ProbabilityOfPrecipitation:'-'})]),el('天氣現象',[0,1,2,3].map(k=>sp(k*12,12,{Weather:'多雲時陰短暫雨',WeatherCode:'09'}))),el('紫外線指數',[sp(0,12,{UVIndex:'3'})])]
    :[el('溫度',[...hours,36,39,42].map(h=>pt(h,{Temperature:String(10+i+h%5)}))),el('體感溫度',hours.map(h=>pt(h,{ApparentTemperature:String(8+i+h%5)}))),el('相對濕度',hours.map(h=>pt(h,{RelativeHumidity:'85'}))),
      el('風速',three.map(h=>pt(h,{WindSpeed:h===3?'>= 11':'4',BeaufortScale:'3'}))),el('風向',three.map(h=>pt(h,{WindDirection:'偏北風'}))),el('3小時降雨機率',three.map(h=>sp(h,3,{ProbabilityOfPrecipitation:h===6?'-':'20'}))),el('天氣現象',three.map(h=>sp(h,3,{Weather:'短暫雨',WeatherCode:'08'}))),el('天氣預報綜合描述',three.map(h=>sp(h,3,{WeatherDescription:'短暫雨{含括號}。'+pad})))];
  return {LocationName:name,Geocode:'670000'+(i+1)+'0',Latitude:String(23.3+i/100),Longitude:String(120.3-i/100),WeatherElement:W};
}
const county=(week,pad)=>Buffer.from(JSON.stringify({cwaopendata:{Dataid:'D0047-07'+(week?9:7),Dataset:{Locations:{LocationsName:'臺南市',Location:NAMES.map((n,i)=>town(n,i,week,pad))}}}},null,1));
const offs=(b,m)=>{const o=[],k=Buffer.from(m);for(let i=b.indexOf(k);i>=0;i=b.indexOf(k,i+k.length))o.push(b.lastIndexOf('{',i));return o};
function indexFor(files={}){
  const a=county(false,''),b=county(true,''),oa=offs(a,'"LocationName":'),ob=offs(b,'"LocationName":');
  return {...real,...files,towns:{...real.towns,'臺南市':{id:77,size:[a.length,b.length],list:NAMES.map((n,i)=>['670000'+(i+1)+'0',n,23300+i*10,120300-i*10,oa[i],ob[i]])}}};
}
/* 會回應 HEAD 與 Range 的假官方伺服器 */
function server(files,when='Tue, 29 Dec 2026 06:15:00 GMT'){
  const log=[],fetch=async(url,o={})=>{
    const key=url.slice(O.BASE.length),b=files[key];log.push([o.method||'GET',key,(o.headers||{}).Range||'']);assert.equal(o.credentials,'omit','不帶任何身分');
    if(!b)return {status:404,ok:false,headers:{get:()=>null}};const head=n=>({get:k=>({'last-modified':typeof when==='function'?when(key):when,'content-length':String(n)})[k]??null});
    if(o.method==='HEAD')return {status:200,ok:true,headers:head(b.length)};
    const m=/bytes=(\d+)-(\d+)/.exec(o.headers.Range),cut=b.subarray(+m[1],+m[2]+1);if(+m[1]>=b.length)return {status:416,ok:false,headers:head(0)};
    return {status:206,ok:true,headers:head(cut.length),arrayBuffer:async()=>cut.buffer.slice(cut.byteOffset,cut.byteOffset+cut.length)}};
  return {fetch,log};
}
const place={county:'臺南市',town:'鹽水區'},pos={lat:23.32,lon:120.26},K3='Forecast/F-D0047-077.json',K7='Forecast/F-D0047-079.json';

test('reads only its own township out of the county file, even after the file has grown',async()=>{
  const s=server({[K3]:county(false,'。每秒四公尺。相對濕度百分之八十五'),[K7]:county(true,'')}),f=await O.forecast(place,pos,{index:indexFor(),fetch:s.fetch,now:T0});
  assert.equal(f.town,'鹽水區');assert.equal(f.near.point[0][1],11,'第二個鄉鎮的溫度');assert.equal(f.near.point[0][2],9);assert.equal(f.week.half[0].hi,21);
  assert.equal(s.log.filter(x=>x[0]==='GET').length,2,'一個檔案只讀一段');assert.ok(s.log.filter(x=>x[0]==='GET').every(x=>x[2]),'一定帶範圍');
});
test('special codes stay special: ">= 11" is eleven, "-" is missing, never zero',async()=>{
  const s=server({[K3]:county(false,''),[K7]:county(true,'')}),f=await O.forecast(place,pos,{index:indexFor(),fetch:s.fetch});
  assert.equal(f.near.wind[1][1],39.6,'11 m/s = 39.6 km/h');assert.equal(f.near.wind[0][2],0,'偏北風');
  assert.equal(f.near.pop.length,31);assert.ok(!f.near.pop.some(x=>x[0]===T0+6*H),'缺值的時段不出現');assert.equal(f.week.half[0].pop,30);assert.equal(f.week.half[1].pop,undefined);
  for(const v of ['-','X','',null,' '])assert.equal(O.num(v),null);assert.equal(O.num('>= 11'),11);assert.equal(O.num('-3.5'),-3.5);
});
test('an unchanged official file is not downloaded again; a new issue is',async()=>{
  let stamp='Tue, 29 Dec 2026 06:15:00 GMT';const s=server({[K3]:county(false,''),[K7]:county(true,'')},()=>stamp),index=indexFor(),a=await O.forecast(place,pos,{index,fetch:s.fetch});s.log.length=0;
  const b=await O.forecast(place,pos,{index,fetch:s.fetch,previous:a});assert.equal(b.near,a.near);assert.deepEqual(s.log.map(x=>x[0]),['HEAD','HEAD']);
  stamp='Tue, 29 Dec 2026 12:15:00 GMT';s.log.length=0;const c=await O.forecast(place,pos,{index,fetch:s.fetch,previous:b});assert.notEqual(c.near,a.near);assert.equal(s.log.filter(x=>x[0]==='GET').length,2);
});
test('a township is matched by county and name together; coordinates are only a backup',()=>{
  const t=(c,n,p)=>{const r=O.townOf(real,{county:c,town:n},p);return r&&r.county+r.town};
  assert.equal(t('台南市','鹽水區'),'臺南市鹽水區');assert.equal(t('基隆市','中正區'),'基隆市中正區');assert.equal(t('臺北市','中正區'),'臺北市中正區');
  assert.equal(t('嘉義縣','鹽水區',pos),null,'縣市對不上就不採用');assert.equal(t('東京都','',pos),null);
  assert.equal(t('','',{lat:23.3218,lon:120.2581}),'臺南市鹽水區','地名反查失敗時用座標');assert.equal(t('','',{lat:22,lon:118.5}),null,'15 公里內沒有鄉鎮');
  assert.equal(Object.values(real.towns).reduce((n,c)=>n+c.list.length,0),368);
});
test('if the page of the file has moved further than expected, a neighbour shows the way',async()=>{
  const index=indexFor();
  const b=county(false,''),shifted=Buffer.concat([Buffer.from(' '.repeat(90000)),b]);// 前面多出 90 KB
  const s=server({[K3]:shifted,[K7]:county(true,'')}),f=await O.forecast(place,pos,{index,fetch:s.fetch});assert.equal(f.near.point[0][1],11);
});

/* 測站 */
const station=(id,o={})=>({StationName:o.name||id,StationId:id,ObsTime:{DateTime:o.time||'2026-12-29T09:00:00+08:00'},GeoInfo:{Coordinates:[{CoordinateName:'TWD67'},{CoordinateName:'WGS84',StationLatitude:String(o.lat),StationLongitude:String(o.lon)}],StationAltitude:String(o.alt??10),CountyName:'臺南市',TownName:'鹽水區'},
  WeatherElement:{Weather:o.w??'陰',WindDirection:String(o.d??30),WindSpeed:String(o.v??4),AirTemperature:String(o.t??18),RelativeHumidity:String(o.h??90),GustInfo:{PeakGustSpeed:String(o.g??8),Occurred_at:{DateTime:'2026-12-29T08:46:00+08:00'}},
    DailyExtreme:{DailyHigh:{TemperatureInfo:{AirTemperature:String(o.hi??18.5),Occurred_at:{DateTime:o.hiAt||'2026-12-29T00:20:00+08:00'}}},DailyLow:{TemperatureInfo:{AirTemperature:String(o.lo??16),Occurred_at:{DateTime:'2026-12-29T06:50:00+08:00'}}}}}});
function stationFile(list){const b=Buffer.from(JSON.stringify({cwaopendata:{dataset:{Station:list}}},null,1)),o=offs(b,'"StationName":'),marks=[];for(let i=0;i<o.length;i+=40)marks.push(o[i]);marks.push(o[o.length-1]);
  return {b,raw:{size:b.length,step:40,marks,list:list.map(s=>[s.StationId,Math.round(s.GeoInfo.Coordinates[1].StationLatitude*1000),Math.round(s.GeoInfo.Coordinates[1].StationLongitude*1000),Math.round(+s.GeoInfo.StationAltitude)].join(',')).join(';')}}}
const many=n=>Array.from({length:n},(_,i)=>station('S'+String(100+i),{lat:22+i*.02,lon:121,t:15+i/10}));
test('stations keep being found after others are added to the file',async()=>{
  const near=[station('AAA1',{lat:23.33,lon:120.27,t:18,name:'甲'}),station('AAA2',{lat:23.30,lon:120.29,t:18.4,name:'乙'})],base=[...many(60),...near],{raw}=stationFile(base),index={...real,wx:O.prepare({towns:{},wx:raw,rain:raw}).wx};
  const grown=stationFile([...many(60).slice(0,30),station('NEW1',{lat:25,lon:121.5}),station('NEW2',{lat:25,lon:121.6}),station('NEW3',{lat:25,lon:121.7}),...many(60).slice(30),...near]).b;
  const s=server({'Observation/O-A0003-001.json':grown}),r=await O.stations(pos,{index,fetch:s.fetch,elev:10});
  assert.equal(r.count,2);assert.equal(r.stationName,'甲');assert.ok(r.temperature>18&&r.temperature<18.4);assert.equal(r.sourceDataset,'O-A0003-001');
  assert.equal((await O.stations({lat:'23.32000',lon:'120.26000'},{index,fetch:s.fetch,elev:10})).temperature,r.temperature,'定位有時是文字');
});
test('nearby stations are combined by distance and height; a broken one is left out',()=>{
  const p=(id,o,km,alt)=>O.parseStation(station(id,o),{km,alt}),a=[p('a',{t:18},3,10),p('b',{t:18.4},5,10),p('c',{t:17.8},8,10)];
  const r=O.combine(a,10);assert.ok(Math.abs(r.temperature-18.1)<.15);assert.equal(r.hi,18.5);assert.equal(r.lo,16);assert.equal(r.count,3);
  assert.equal(O.combine([...a,p('x',{t:31},4,10)],10).count,3,'差超過 2.5 度的站不算');
  assert.equal(O.combine([p('m',{t:12},3,1010)],10).temperature,17.5,'高處的測站換算回平地');
  const n=O.combine([p('a',{d:350,v:4},3,10),p('b',{d:10,v:4},3,10)],10).windDirection;assert.ok(n<=5||n>=355,'350° 和 10° 的平均是北風，不是南風');
  assert.equal(O.combine([p('a',{t:'-99',h:'-99',v:'X',g:'-99'},3,10)],10).temperature,null);
  const y=O.combine([p('a',{t:18,hi:25,hiAt:'2026-12-28T13:00:00+08:00'},3,10)],10);assert.equal(y.hi,null,'昨天的最高溫不算今天的');
  assert.equal(O.combine([p('a',{t:19},3,10)],10).hi,19,'最高不會低於現在');
});
test('rain gauges: trace, dry-for-six-hours and broken are three different things',()=>{
  const g=v=>O.parseGauge({StationName:'甲',StationId:'A',ObsTime:{DateTime:'2026-12-29T09:00:00+08:00'},GeoInfo:{CountyName:'台南市',TownName:'鹽水區'},RainfallElement:{Past10Min:{Precipitation:v},Past1hr:{Precipitation:'1.5'}}},{km:3.66,lat:23,lon:120});
  assert.equal(g('T').rain10Min,.01);assert.equal(g('-98').rain10Min,0);assert.equal(g('X').rain10Min,null);assert.equal(g('-99').rain10Min,null);assert.equal(g('0.5').rain10Min,.5);assert.equal(g('0').distanceKm,3.7);assert.equal(g('0').countyName,'臺南市');
});

/* 格點 */
function gridFile(first,values){// 21×21，左下角 119.99/22.99，每格 0.0125 度
  const nx=60,ny=40,v=Array.from({length:nx*ny},(_,i)=>values(i%nx,Math.floor(i/nx))),f=x=>{const s=x.toExponential(3).toUpperCase().replace(/E([+-])(\d)$/,'E$10$2');return s.padStart(10)};if(first!==undefined)v[0]=first;
  const text=v.map(f).join(',').trimStart();return Buffer.from(JSON.stringify({cwaopendata:{dataset:{datasetInfo:{parameterSet:{StartPointLongitude:'120',StartPointLatitude:'23',GridResolution:'0.0125',DateTime:'2026-12-29T08:50:00+08:00',GridDimensionX:String(nx),GridDimensionY:String(ny)}},contents:{contentDescription:'說明'.repeat(60),content:text}}}},null,1));
}
test('a single grid cell is located exactly, with the datum shift between phone and map',async()=>{
  const at={lat:23+.0125*20-.00179,lon:120+.0125*30+.00823},cell=(x,y)=>x===30&&y===20?7.25:x===31&&y===20?9.5:x===30&&y===19?-99:0;
  for(const first of [0,-99]){// 第一格是正數時，檔案開頭會少一個空白
    const s=server({'Forecast/F-B0046-001.json':gridFile(first,cell)}),r=await O.cells('next',at,{fetch:s.fetch});
    assert.equal(r.value,7.25);assert.equal(r.near,9.5);assert.equal(r.at,Date.parse('2026-12-29T08:50:00+08:00'));assert.equal(s.log.length,2);
  }
  const none=server({'Forecast/F-B0046-001.json':gridFile(-99,()=>-99)}),r=await O.cells('next',at,{fetch:none.fetch});assert.equal(r.value,null);assert.equal(r.known,false,'整片無效值不等於 0 mm');
});
test('a grid that is replaced between the two reads is thrown away, not mixed',async()=>{
  let n=0;const s=server({'Forecast/F-B0046-001.json':gridFile(0,()=>1)},()=>++n>1?'Tue, 29 Dec 2026 00:45:00 GMT':'Tue, 29 Dec 2026 00:35:00 GMT');
  assert.equal(await O.cells('next',{lat:23.2,lon:120.3},{fetch:s.fetch}),null);assert.equal(await O.cells('next',{lat:35,lon:139},{fetch:s.fetch}),null,'範圍外');
});
test('official wording is kept, only shortened for lists',()=>{
  const c=[['晴',0],['晴時多雲',1],['多雲時晴',2],['多雲',2],['陰',3],['多雲時陰短暫雨',61],['短暫陣雨',80],['陰短暫陣雨或雷雨',95],['晴午後短暫雷陣雨',95]];for(const [t,k] of c)assert.equal(O.skyCode(t),k,t);
  assert.equal(O.shortSky('多雲時陰短暫陣雨或雷雨'),'陣雨或雷雨');assert.equal(O.shortSky('多雲午後短暫雷陣雨'),'午後雷陣雨');assert.equal(O.shortSky('晴時多雲'),'晴時多雲');assert.equal(O.shortSky('陰天'),'陰');assert.equal(O.skyCode(''),null);
});

/* 警特報：欄位與縮排照氣象署 2026-12-19～29 的正式檔案 */
const zlib=require('node:zlib'),NOW=Date.parse('2026-12-29T14:00:00+08:00');
const block=(o={})=>`
    <info>
        <language>zh-TW</language>
        <event>${o.event||'強風'}</event>
        <effective>${o.from||'2026-12-29T10:31:00+08:00'}</effective>
        <onset>${o.from||'2026-12-29T10:31:00+08:00'}</onset>
        <expires>${o.to??'2026-12-30T22:00:00+08:00'}</expires>
        <headline>${o.title||'陸上強風特報'}(${o.color||'黃色'}燈號)</headline>
        <description>${o.body||'局部地區有平均風6級以上或陣風8級以上發生的機率(黃色燈號)，請注意。'}</description>
        <instruction>行車減速慢行 &amp; 留意路樹。</instruction>
        <parameter> <!--NCDR要求的介接參數-->
            <valueName>alert_title</valueName>
            <value>${o.title||'陸上強風特報'}</value>
        </parameter>
        <parameter>
            <valueName>alert_criteria</valueName>
            <value>平均風6級以上或陣風8級以上</value>
        </parameter>
        <parameter>
            <valueName>alert_color</valueName>
            <value>${o.color||'黃色'}</value>
        </parameter>${(o.areas||[]).map(a=>`
        <area>
            <areaDesc>${a}</areaDesc>${o.shape?`
            <polygon>${o.shape}</polygon>`:''}
        </area>`).join('')}
    </info>`;
const cap=(infos,o={})=>`<?xml version="1.0" encoding="utf-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
    <identifier>${o.id||'CWA-Weather_strong-wind_202612291033001'}</identifier>
    <sent>${o.sent||'2026-12-29T10:33:15+08:00'}</sent>
    <status>${o.status||'Actual'}</status>
    <msgType>${o.type||'Update'}</msgType>
    <references>${o.refs??'weather@cwa.gov.tw,CWA-Weather_strong-wind_202612290431001,2026-12-29T04:31:53+08:00 weather@cwa.gov.tw,CWA-Weather_strong-wind_202612231033001,2026-12-23T10:33:31+08:00'}</references>${infos.join('')}
</alert>`;
const judge=(xml,town,county='臺南市',p=pos,now=NOW,kind='strongWind')=>O.judge(kind,O.parseCap(xml),{county,town},p,now);
test('a county warning that names only another township does not claim yours',()=>{
  const x=cap([block({areas:['南投縣信義鄉','臺南市北門區','屏東縣恆春鎮']})]);
  const out=judge(x,'鹽水區'),here=judge(x,'北門區','台南市');
  assert.equal(out.at,'other');assert.deepEqual(out.names,['北門區']);assert.equal(here.at,'here');assert.equal(judge(x,'新營區','嘉義縣'),null,'別的縣市沒有就是沒有');
  const a=O.notice(out),b=O.notice(here,true,71.6);
  assert.equal(a.title,'強風特報不含鹽水區');assert.match(a.detail,/範圍是臺南市北門區｜黃色燈號｜12\/29 10:31～12\/30 22:00/);assert.equal(a.level,'info');assert.equal(a.local,false);
  assert.equal(b.title,'強風特報・黃色燈號');assert.match(b.detail,/包含你所在的北門區.*標準：平均風6級以上或陣風8級以上｜你這裡預報陣風最大 8 級（72 km\/h）/);assert.equal(b.level,'warn');assert.equal(b.local,true);assert.equal(b.critical,false);
  assert.match(O.notice(out,false).title,/tidak termasuk 鹽水區/);assert.match(O.notice(here,false).detail,/29\/12 10:31～30\/12 22:00/,'印尼文用日／月');
});
test('a warning for the whole county covers every township; vague areas never exclude anyone',()=>{
  assert.equal(judge(cap([block({areas:['臺中市','臺南市']})]),'鹽水區').at,'here');assert.equal(judge(cap([block({areas:['臺南市山區']})]),'鹽水區').at,'county','「山區」看不出包不包含，不可以說不在範圍');
  assert.equal(judge(cap([block({areas:['臺南市東山區','臺南市白河區']})]),'鹽水區').at,'other','東山區是行政區');
  const unsure=judge(cap([block({areas:['臺南市北門區']})]),'');assert.equal(unsure.at,'county','不知道鄉鎮時不下結論');assert.equal(O.notice(unsure).local,false);
  assert.equal(judge(cap([block({areas:['新竹市東區']})]),'東區','新竹縣'),null);assert.equal(judge(cap([block({areas:['新竹市東區']})]),'東區','嘉義市'),null,'同名的區要連縣市一起對');
});
test('with two colours in one warning, the one that contains you wins, then the higher colour',()=>{
  const x=cap([block({areas:['臺南市北門區'],color:'橙色'}),block({areas:['臺南市鹽水區','臺南市新營區']})]),m=judge(x,'鹽水區'),n=judge(x,'北門區'),o=judge(x,'安平區');
  assert.equal(m.at,'here');assert.equal(m.rank,1);assert.equal(n.rank,2);assert.equal(O.notice(n).level,'danger');assert.equal(o.at,'other');assert.deepEqual(o.names,['北門區','鹽水區','新營區']);
});
test('cancelled, expired, test and not-yet-started warnings are silent',()=>{
  const a=['臺南市'];
  assert.equal(judge(cap([block({areas:a})],{type:'Cancel'}),'鹽水區'),null);assert.equal(judge(cap([block({areas:a})],{status:'Test'}),'鹽水區'),null);
  assert.equal(judge(cap([block({areas:a,to:'2026-12-29T13:59:59+08:00'})]),'鹽水區'),null);assert.equal(judge(cap([block({areas:a,from:'2026-12-29T18:00:00+08:00'})]),'鹽水區'),null);
  assert.equal(judge(cap([block({areas:a,to:''})]),'鹽水區'),null,'沒有結束時間就不採用');assert.equal(O.parseCap('<html>403</html>'),null);
});
test('six-hourly updates keep one identity, so nobody is notified again for the same event',()=>{
  const x=judge(cap([block({areas:['臺南市']})]),'鹽水區');assert.equal(x.origin,'CWA-Weather_strong-wind_202612231033001');
  assert.equal(judge(cap([block({areas:['臺南市']})],{refs:'',id:'CWA-Weather_strong-wind_202612291033001'}),'鹽水區').origin,'CWA-Weather_strong-wind_202612291033001');
});
/* 和官方一樣的 zip：前面是各檔案，最後才是目錄 */
function zip(files){
  const parts=[],dir=[];let at=0;
  for(const [name,text,how=8] of files){const n=Buffer.from(name),raw=Buffer.from(text),z=how===8?zlib.deflateRawSync(raw):raw,h=Buffer.alloc(30),c=Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(how,8);h.writeUInt32LE(z.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(how,10);c.writeUInt32LE(z.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(at,42);
    parts.push(h,n,z);dir.push(c,n);at+=30+n.length+z.length}
  const d=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...parts,d,e]);
}
const small=files=>async url=>{const b=files[url.slice(O.BASE.length)];if(!b)return {status:403,ok:false,headers:{get:()=>null}};const u=Buffer.isBuffer(b)?b:Buffer.from(b);return {status:200,ok:true,headers:{get:()=>null},arrayBuffer:async()=>u.buffer.slice(u.byteOffset,u.byteOffset+u.length)}};
const storm=(shape,from,to)=>cap([block({event:'雷雨',title:'雷雨即時訊息',color:'橙色',areas:['臺南市及其沿海(共7個鄉鎮)'],shape,from,to})],{type:'Alert',refs:'',id:'cwa.gov.tw_thunderstorm_'+from.replace(/\D/g,'').slice(0,14)+'_000',sent:from});
const box='23.50,120.10 23.50,120.40 23.20,120.40 23.20,120.10 23.50,120.10',far='25.02,121.92 25.00,121.92 24.99,121.96 25.01,121.97 25.02,121.92';
test('an instant thunderstorm message reaches exactly the people inside its polygon',async()=>{
  const old=storm(box,'2026-12-29T11:00:00+08:00','2026-12-29T12:00:00+08:00'),live=storm(box,'2026-12-29T13:50:00+08:00','2026-12-29T14:50:00+08:00'),other=storm(far,'2026-12-29T13:55:00+08:00','2026-12-29T14:55:00+08:00');
  const get=small({'Warning/W-C0033-007.zip':zip([['a.cap',old],['b.cap',live],['c.cap',other,0]])}),r=await O.warnings(place,pos,{fetch:get,now:NOW});
  assert.deepEqual(r.known,['storm']);assert.equal(r.list.length,1);assert.equal(r.list[0].at,'here');const n=O.notice(r.list[0]);assert.equal(n.title,'大雷雨即時訊息');assert.equal(n.level,'danger');assert.equal(n.critical,true);assert.match(n.detail,/鹽水區｜12\/29 13:50～14:50/);
  assert.equal((await O.warnings(place,{lat:24.8,lon:121},{fetch:get,now:NOW})).list.length,0);
  assert.equal((await O.warnings(null,pos,{fetch:get,now:NOW})).list.length,1,'地名查不到，雷雨仍然用座標判斷');
});
test('files that cannot be read are left out of "known"; nothing readable means no answer, not "no warning"',async()=>{
  const some=await O.warnings(place,pos,{fetch:small({'Warning/W-C0033-006.cap':cap([block({areas:['臺南市']})])}),now:NOW});
  assert.deepEqual(some.known,['strongWind']);assert.equal(some.list[0].at,'here');assert.equal(some.town,'鹽水區');
  assert.equal(await O.warnings(place,pos,{fetch:small({}),now:NOW}),null);
  const broken=await O.warnings(place,pos,{fetch:small({'Warning/W-C0033-007.zip':Buffer.from('not a zip'),'Warning/W-C0033-006.cap':'<html>'}),now:NOW});assert.deepEqual(broken.known,['strongWind']);assert.deepEqual(broken.list,[]);
});
test('rain, cold and fog use their own scale of danger',()=>{
  const n=(kind,color,title)=>O.notice(judge(cap([block({areas:['臺南市'],color,title})]),'鹽水區','臺南市',pos,NOW,kind));
  assert.deepEqual([n('heavyRain','黃色','大雨特報').level,n('heavyRain','橙色','豪雨特報').level,n('heavyRain','橙色','豪雨特報').critical],['warn','danger',true]);assert.equal(n('heavyRain','橙色','豪雨特報').title,'豪雨特報・橙色燈號');
  assert.deepEqual([n('cold','橙色','低溫特報').level,n('cold','紅色','低溫特報').level,n('fog','黃色','濃霧特報').level],['warn','danger','info']);
});
test('the official sample of a rain warning (2024-11-18) is read by township, and the two red levels are told apart',()=>{
  // 照 https://www.cwa.gov.tw/Data/data_catalog/6-3-5.pdf 的範例：同一行接著下一個 <area>，沒有 alert_criteria
  const info=(grade,color,title,areas)=>`    <info>
        <language>zh-TW</language><category>Met</category><event>降雨</event><responseType>Monitor</responseType><urgency>Expected</urgency><severity>Severe</severity><certainty>Likely</certainty>
        <eventCode><valueName>profile:CAP-TWP:Event:1.0</valueName><value>rainfall</value></eventCode>
        <effective>2024-11-18T11:05:00+08:00</effective><onset>2024-11-18T11:05:00+08:00</onset><expires>2024-11-18T23:00:00+08:00</expires>
        <senderName>中央氣象署</senderName><headline>${title}</headline>
        <description>
東北季風影響，今（１８）日臺北市山區有局部大雨或豪雨，基隆北海岸、新北（汐止）、宜蘭地區及新北山區有局部大雨發生的機率，請注意瞬間大雨。
        </description>
        <parameter><valueName>alert_title</valueName><value>${title}</value></parameter><parameter><valueName>severity_level</valueName><value>${grade}</value></parameter><parameter><valueName>alert_color</valueName><value>${color}</value></parameter>
   ${areas.map(a=>`<area>
            <areaDesc>${a}</areaDesc><geocode><valueName>Taiwan_Geocode_103</valueName><value>6301100</value></geocode>
        </area>`).join('')}</info>`;
  const x=cap([info('豪雨','橙色','豪雨特報',['臺北市士林區','臺北市北投區']),info('大雨','黃色','大雨特報',['新北市汐止區','基隆市中正區'])],{id:'CWA-Weather_extremely-rain_202411181105001',sent:'2024-11-18T11:11:26+08:00',refs:'x,CWA-Weather_extremely-rain_202411170405001,2024-11-17T04:12:16+08:00'}),then=Date.parse('2024-11-18T12:00:00+08:00'),at=(c,t,y=x)=>judge(y,t,c,pos,then,'heavyRain');
  const a=O.notice(at('臺北市','士林區')),b=O.notice(at('基隆市','中正區')),c=O.notice(at('臺北市','中正區'));
  assert.equal(a.title,'豪雨特報・橙色燈號');assert.equal(a.level,'danger');assert.equal(a.critical,true);assert.match(a.detail,/標準：24 小時 200 毫米以上/);assert.match(a.body,/^東北季風影響/);
  assert.equal(b.title,'大雨特報・黃色燈號');assert.equal(b.level,'warn');assert.equal(b.critical,false);assert.equal(c.title,'豪雨特報不含中正區');assert.equal(at('臺北市','士林區').origin,'CWA-Weather_extremely-rain_202411170405001');
  const red=g=>at('臺北市','士林區',cap([info(g,'紅色','豪雨特報',['臺北市士林區'])]));
  assert.equal(O.notice(red('大豪雨')).title,'大豪雨特報・紅色燈號');assert.equal(O.notice(red('超大豪雨')).title,'超大豪雨特報・紅色燈號');assert.ok(red('超大豪雨').rank>red('大豪雨').rank,'升級時要再通知一次');assert.equal(O.notice(red('超大豪雨'),false).title,'Hujan ekstrem (merah)');
});
test('on a mountain without a station of similar height, the closest heights are used and fully converted',()=>{
  const row=(id,lat,alt)=>({id,lat,lon:120.8,alt}),T={rows:[row('low1',23.50,100),row('low2',23.51,150),row('mid1',23.60,900),row('mid2',23.62,1000),row('high',23.68,1400)]};
  assert.deepEqual(O.near(T,{lat:23.505,lon:120.8},3,25,2300).map(r=>r.id),['high','mid2','mid1'],'挑高度最接近的，不是最近的');
  assert.deepEqual(O.near(T,{lat:23.505,lon:120.8},4,25,1200).map(r=>r.id),['mid1','mid2','high'],'有高度相近的站就只用它們');
  const p=(id,t,km,alt)=>O.parseStation(station(id,{t}),{km,alt});
  assert.ok(Math.abs(O.combine([p('m',18,20,400)],2400).temperature-7)<.05,'高差 2000 公尺要換算 11 度，不再只給 3 度');
});
