'use strict';
// Exercise the production loader + scene adapters with deterministic GPS and station timestamps.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const WeatherData=require('../weather-data.js'),NatureContext=require('../nature-context.js'),B=require('../wx-blend.js');
const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const region=(first,next)=>app.slice(app.indexOf(first),app.indexOf(next,app.indexOf(first)+1));
const now=Date.parse('2026-11-14T10:47:00+08:00');
class Clock extends Date {constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
const gps={lat:23.31,lon:120.28,ts:now},other={lat:24.03,lon:120.51,ts:now};
function raw(){return {utc_offset_seconds:28800,current:{time:'2026-11-14T10:45',interval:900,temperature_2m:25,wind_speed_10m:0,wind_direction_10m:0,wind_gusts_10m:8,relative_humidity_2m:61,cloud_cover:7,weather_code:0,precipitation:0},hourly:{time:['2026-11-14T10:00','2026-11-14T11:00'],weather_code:[61,61],cloud_cover:[85,86],temperature_2m:[27,26],wind_speed_10m:[25,21],wind_direction_10m:[180,155],relative_humidity_2m:[86,85],precipitation_probability:[9,88]},daily:{time:['2026-11-14'],temperature_2m_max:[28],temperature_2m_min:[17]}}}
const model=(p=gps)=>WeatherData.openMeteo(raw(),p,now);
const gauge={distanceKm:1,rain10Min:0,obsTime:'2026-11-14 10:30:00'};
function env(){
  const events=[],store=new Map([['_wxPos',JSON.stringify(gps)]]);
  const WxBlend={...B,rebuild:(wx,t=now)=>B.rebuild(wx,t),live:(wx,t=now)=>B.live(wx,t)};
  const c={Date:Clock,console,lang:'zh',URL,WeatherData:{...WeatherData},WxBlend,WxOfficial:{loadIndex:async()=>({}),forecast:async()=>null,stations:async()=>null,gauge:async()=>null},NatureContext,window:{WxFx:{update:(...args)=>events.push(args)}},render(){},checkAndNotifyAlerts(){},navigator:{onLine:true},wxData:model(),wxPlace:null,typhoonData:null,earthquakeData:null,wxErr:false,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../nature-effects.js'),'utf8'),c);
  c.NatureEffects=c.window.NatureEffects;
  const run=code=>vm.runInContext(code,c);
  run(region('const WXI=','// ═══════════════════════════════════════════════════════════════\n// CWA 資料載入'));
  run(region('function _numRain(','function _rainObservationAlert'));
  run(region('function _changeWxLocation(','function useWxGps('));
  c._refreshWxExtras=()=>{};
  return {c,run,store,scene(){c._syncWeatherFx();return events.at(-1)[4].context}};
}
test('a county forecast fills the hours but never declares a storm right now; both views agree on the current wind',()=>{
  const {c,scene}=env(),d=c.wxData;
  c._mergeCwaForecast(d,{_scope:'county',hourly:{'2026-11-14T10':{wmo:95,pop:90}}});
  const v=c._wxCurrentView(),s=scene();
  assert.equal(v.code,0);assert.equal(s.code,0);
  // 沒有測站時，現在值由逐時預報內插到這一分鐘（10 點 25、11 點 21 → 10:47 約 21.9）
  assert.ok(v.wind>21&&v.wind<25);assert.equal(s.wind,v.wind);assert.equal(s.windDirection,v.windDirection);assert.equal(s.humidity,v.humidity);
  assert.equal(v.cloud,7);assert.equal(s.cloud,7);
  assert.equal(d.hPrec[0],90);assert.equal(d.hCode[0],95);assert.doesNotMatch(v.sourceLabel,/鄉鎮/);
});
test('station observations and weather scene share one resolution with no edits to forecast data',()=>{
  const {c,scene}=env();
  c.typhoonData={_clientLat:gps.lat,_clientLon:gps.lon,weatherObservation:{kind:'observation',distanceKm:2,time:now-60000,code:45,temperature:19.7,windKmh:12,windDirection:270,humidity:97,stationName:'測試站'}};
  const v=c._wxCurrentView(),s=scene();
  assert.equal(v.temp,20);assert.equal(s.temp,19.7);assert.equal(v.code,45);assert.equal(v.sourceTime,now-60000);
  assert.equal(v.wind,12);assert.equal(v.windDirection,270);assert.equal(v.humidity,97);assert.equal(v.cloud,7);
  assert.equal(s.wind,v.wind);assert.equal(s.humidity,v.humidity);assert.equal(s.code,v.code);assert.match(v.sourceLabel,/測試站/);
  assert.equal(c.wxData.temp,25);assert.equal(c.wxData.hTemp[0],27);assert.equal(c.wxData.hPrec[0],45,'模式的 88% 換算後是 45%');
  c.typhoonData.weatherObservation.time=now-2399999;assert.equal(c._wxCurrentView().temp,20,'官方 13～20 分鐘後才公開，40 分鐘內仍算數');
  c.typhoonData.weatherObservation.time=now-2400001;assert.equal(c._wxCurrentView().temp,26,'過期後改用逐時預報內插');
});
test('missing distances, remote, expired, malformed and future gauge observations are never local',()=>{
  const {c}=env();
  for(const invalid of [{distanceKm:null},{distanceKm:-1},{distanceKm:''},{distanceKm:10.1},{obsTime:new Date(now+121000).toISOString()},{obsTime:new Date(now-1800001).toISOString()},{obsTime:'invalid'}]){
    assert.equal(c._rainObsMeta({...gauge,...invalid}).local,false,JSON.stringify(invalid));
  }
  const m=c._rainObsMeta({...gauge,distanceKm:0});assert.equal(m.local,true);assert.equal(m.rainDryNow,true);
});
test('rain station cannot contaminate a different location or manual weather',()=>{
  const {c,scene}=env();
  c.typhoonData={_clientLat:other.lat,_clientLon:other.lon,rainObservation:{...gauge,rain10Min:6}};
  assert.equal(c._wxCurrentView().stationWet,false);assert.equal(scene().code,0);
  c.typhoonData._clientLat=gps.lat;c.typhoonData._clientLon=gps.lon;
  assert.equal(c._wxCurrentView().code,65);assert.equal(scene().rain,36);
  c.wxData.locationSource='manual';assert.equal(c._wxCurrentView().stationWet,false);assert.equal(scene().code,0);
});
test('rainfall interval converted to rate only in the visualization, never turns snowfall into rain',()=>{
  const {c,scene}=env();
  c.wxData.currentPrecip=1;assert.equal(scene().rain,4);assert.equal(c.wxData.currentPrecip,1);
  c.wxData.codeModel=73;assert.equal(scene().mode,'snow');assert.equal(c._wxCurrentView().code,73);
});
test('a dry station suppresses inferred rain until expiry; offline model cannot extend station lifetime',()=>{
  const {c,scene}=env();c.wxData.currentPrecip=4;
  c.typhoonData={rainObservation:gauge};
  const ctx=scene();assert.equal(ctx.code,0);assert.equal(ctx.rain,0);assert.equal(ctx.expiresAt,now+13*60000);
  c.typhoonData=null;c.wxData.updatedAt=now-19*60000;assert.equal(scene().expiresAt,now+60000);
});
test('same county, different township is not a county forecast; no county cannot match by empty text',async()=>{
  const {c}=env();
  c.WeatherData.json=async()=>({data:{ok:true,scope:'town',county:'臺南市',town:'新營區',hourly:{}}});
  assert.equal(await c._fetchCwaForecast(gps.lat,gps.lon,{county:'臺南市',town:'鹽水區'},false),null);
  c.WeatherData.json=async()=>({data:{ok:true,town:'中正區',hourly:{}}});
  assert.equal(await c._fetchCwaForecast(gps.lat,gps.lon,{county:'',town:'大安區'},false),null);
});
test('switching places starts a new request immediately, shares duplicates, and drops late results',async()=>{
  const {c,store,run,scene}=env(),pending=[];
  c.get=pos=>new Promise(done=>pending.push({pos,done}));
  run('_wxClient.get=get');
  const first=c.loadWx();store.set('_wxManual',JSON.stringify(other));c._changeWxLocation();
  assert.equal(scene().mode,'none');
  const second=c.loadWx({force:true});assert.equal(second,c.loadWx());assert.equal(pending.length,2);
  pending[1].done(model(other));assert.equal(await second,true);assert.equal(c.wxData.lat,other.lat);
  pending[0].done(model(gps));assert.equal(await first,false);assert.equal(c.wxData.lat,other.lat);
  assert.equal(JSON.parse(store.get('_wxCache')).d.lat,other.lat);
});
test('a GPS sample retains its capture time and cannot be renewed by a cached browser fix',async()=>{
  const {c,store,run}=env();store.clear();
  const ts=now-29*60000;
  // 讀數到期的計時器在二十分鐘後，不要讓測試等它
  c.setTimeout=(run,ms)=>{const t=setTimeout(run,ms);if(ms>60000)t.unref();return t};c.clearTimeout=clearTimeout;
  c.navigator.geolocation={getCurrentPosition:cb=>cb({coords:{latitude:gps.lat,longitude:gps.lon,accuracy:50},timestamp:ts})};
  c.model=model;
  run('_wxClient.get=async p=>model(p)');
  assert.equal(await c.loadWx(),true);
  assert.equal(c.wxData.positionAt,ts);
  assert.equal(JSON.parse(store.get('_wxPos')).ts,ts);
  c.navigator.geolocation.getCurrentPosition=cb=>cb({coords:{latitude:gps.lat,longitude:gps.lon,accuracy:50},timestamp:now-31*60000});
  assert.equal(await c.getGeoPosition(),null);
});
test('GPS and gauge references are checked even during a forecast outage',()=>{
  const {c,run,store}=env();
  run(region('function _alertCoords(','async function loadCwaData('));
  c.wxData=null;
  c.typhoonData={_clientLat:gps.lat,_clientLon:gps.lon,rainObservation:{...gauge,rain10Min:1}};
  assert.equal(c._alertCoords().lat,gps.lat);
  assert.equal(c._rainObsMeta().raining,true);
  for(const ts of [now-31*60000,now+60000]){
    store.set('_wxPos',JSON.stringify({...gps,ts}));
    assert.equal(c._alertCoords(),null);assert.equal(c._rainObsMeta(),null);
  }
});
test('a delayed GPS reverse lookup may not replace a newer place in the local cache',async()=>{
  const {c,store}=env();let finish;
  c.WeatherData.json=()=>new Promise(resolve=>{finish=resolve});
  const first=c.reverseGeocodeGps(gps.lat,gps.lon,false);
  c._changeWxLocation();
  store.set('_wxPlace',JSON.stringify({...other,county:'彰化縣'}));
  finish({data:{address:{city:'臺南市',city_district:'鹽水區'}}});
  await first;
  assert.equal(JSON.parse(store.get('_wxPlace')).county,'彰化縣');
});
test('when station freshness expires, the model resumes without an extra network request',()=>{
  const {c,run,scene}=env();c.document={hidden:false};
  run(region('function _refreshExpiredScene(', 'setInterval('));
  c.typhoonData={rainObservation:{...gauge,rain10Min:6}};
  assert.equal(scene().mode,'heavy');
  class Later extends Clock {static now(){return now+13*60000+1000}}
  c.Date=Later;
  c.WeatherData.json=()=>{throw Error('must not refetch')};
  const modes=[];c.window.WxFx.update=(...args)=>modes.push(args[4].context.mode);
  c._refreshExpiredScene();assert.deepEqual(modes,['clear']);c._refreshExpiredScene();assert.equal(modes.length,1);
});
test('MET backup does not apply next-hour precipitation early after the half hour',()=>{
  const samples=['clearsky_day','heavyrain'].map((symbol_code,i)=>({
    time:new Date(now+(i*60-47)*60000).toISOString(),
    data:{instant:{details:{air_temperature:22+i,wind_speed:5}},next_1_hours:{summary:{symbol_code},details:{precipitation_amount:i*6}}}
  }));
  const d=WeatherData.metNorway({properties:{meta:{updated_at:new Date(now-3600000).toISOString()},timeseries:samples}},gps,now);
  assert.equal(d.code,0);assert.equal(d.hCode[1],65);assert.equal(d.currentWind,18);
  assert.equal(d.sourceTime,now-47*60000);
});
test('a temperature-only station may not overrule a valid rain measurement from another minute',()=>{
  const {c,scene}=env();
  c.typhoonData={_clientLat:gps.lat,_clientLon:gps.lon,
    rainObservation:{...gauge,rain10Min:.5},
    weatherObservation:{kind:'observation',distanceKm:2,time:now-60000,temperature:26,windKmh:22}};
  const v=c._wxCurrentView(),s=scene();
  assert.equal(v.temp,26);assert.equal(v.code,61);assert.equal(s.mode,'rain');
  assert.equal(s.rain,3);assert.equal(s.expiresAt,now+13*60000);assert.equal(s.sourceTime,now-17*60000);
});
test('a late completion of the old location cannot clear the in-flight state for a newer location',async()=>{
  const {c,store,run}=env(),requests=[];
  c.get=()=>new Promise(done=>requests.push(done));run('_wxClient.get=get');
  const first=c.loadWx();store.set('_wxManual',JSON.stringify(other));c._changeWxLocation();
  const second=c.loadWx({force:true});requests[0](model(gps));assert.equal(await first,false);
  assert.equal(run('_wxLoading'),true);assert.equal(c.loadWx(),second);assert.equal(requests.length,2);
  requests[1](model(other));assert.equal(await second,true);
  assert.equal(run('_wxLoading'),false);assert.equal(c.wxData.lat,other.lat);
});

// ── 現在有沒有下雨（v454）──
const at=(hm,o)=>({kind:'observation',time:`2026-12-26T${hm}:00+08:00`,distanceKm:2.6,...o}),noon=Date.parse('2026-12-26T16:38:00+08:00');
const says=(hm,weather,o)=>at(hm,{sourceDataset:'O-A0003-001',weather,temperature:13,humidity:97,...o}),rain=(hm,rain10,rain1h=rain10)=>at(hm,{rain10,rain1h});
const sees=input=>{const v=NatureContext.resolve(input,noon);return [v.mode,v.code,v.reason]};
test('a zero from a 0.5 mm gauge does not cancel rain the station has just reported',()=>{
  // 2026-12-26 16:28 阿里山實際讀數：測站「陰有雨」，旁邊的雨量站 0 mm。舊版顯示多雲。
  assert.deepEqual(sees({observation:says('16:20','陰有雨'),rainObservation:rain('16:30',0)}),['drizzle',51,'measured-light']);
  assert.deepEqual(sees({observation:says('16:30','陰有雨'),rainObservation:rain('16:30',0)}),['drizzle',51,'measured-light']);
  assert.deepEqual(sees({observation:says('16:20','大雨'),rainObservation:rain('16:30',0)}),['rain',61,'measured-light']);
  assert.ok(NatureContext.resolve({observation:says('16:20','陰有雨'),rainObservation:rain('16:30',0)},noon).rain>0,'畫面上要有雨，不是 0');
});
test('light rain ends after two dry readings in a row; a heavy shower ends with the first one',()=>{
  const dry=says('16:30','陰'),g=rain('16:30',0,.5),last=(hm,rain10)=>({time:`2026-12-26T${hm}:00+08:00`,rain10});
  assert.equal(sees({observation:dry,rainObservation:g,lastWet:last('16:20',.5)})[0],'drizzle');
  assert.deepEqual(sees({observation:dry,rainObservation:g,lastWet:last('16:10',.5)}),['cloud',3,'measured-dry']);
  assert.deepEqual(sees({observation:dry,rainObservation:rain('16:30',0,6),lastWet:last('16:20',6)}),['cloud',3,'measured-dry']);
  assert.equal(sees({rainObservation:g,lastWet:last('16:20',.5)})[0],'drizzle','附近沒有氣象站、只有雨量站時也一樣');
});
test('within the hour, light rain needs the gauge, damp air and the model to agree',()=>{
  const o=says('16:20','陰'),g=rain('16:30',0,.5);
  assert.equal(sees({observation:o,rainObservation:g,modelWet:true})[2],'measured-light-hour');
  assert.equal(sees({observation:o,rainObservation:g,modelWet:false})[2],'measured-dry');
  assert.equal(sees({observation:says('16:20','陰',{humidity:80}),rainObservation:g,modelWet:true})[2],'measured-dry');
  assert.equal(sees({observation:o,rainObservation:rain('16:30',0,6),modelWet:true})[2],'measured-dry','剛下完一陣大雨不算');
  assert.equal(sees({observation:o,rainObservation:rain('16:30',0,0),modelWet:true})[2],'measured-dry','只有模式說有雨不算');
});
test('fog, storms and measured rain keep their own picture',()=>{
  assert.equal(sees({observation:says('16:20','陰有霧'),rainObservation:rain('16:30',0,.5),lastWet:{time:'2026-12-26T16:20:00+08:00',rain10:.5}})[0],'fog');
  assert.equal(sees({observation:says('16:20','雷雨'),rainObservation:rain('16:30',0)})[0],'storm');
  assert.deepEqual(sees({observation:says('16:20','陰'),rainObservation:rain('16:30',.5)}),['rain',61,'measured-rain']);
  assert.deepEqual(sees({observation:says('16:20','陰'),rainObservation:rain('16:30',6)}),['heavy',65,'measured-rain']);
});
test('the page remembers the last wet reading of each gauge and says why it still shows rain',()=>{
  const {c,scene,store}=env(),g=(hm,rain10Min,id='A')=>({rainObservation:{stationId:id,distanceKm:1,rain10Min,rain1h:.5,obsTime:`2026-11-14 ${hm}:00`}});
  c._rememberWet(g('10:30',.5),gps);c._rememberWet(g('10:20',3),gps);
  assert.equal(JSON.parse(store.get('_rainWet'))['g:A'].rain10,.5,'較舊的讀數不可以蓋掉較新的');
  c.typhoonData=g('10:40',0);
  const v=c._wxCurrentView();assert.equal(v.code,51);assert.equal(v.stationWet,true);assert.equal(v.stationDry,false);assert.match(v.note,/不到 0\.5 mm/);assert.equal(scene().mode,'drizzle');
  c.typhoonData=g('10:40',0,'B');assert.equal(c._wxCurrentView().stationDry,true,'別的雨量站不算');
});
test('rain does not blink off while the next station report is late',()=>{
  // 2026-12-26 17:00 阿里山：16:40 的回報剛過期、16:50 的還沒到，中間有一分鐘沒有天氣文字。
  const {c}=env(),dry=hm=>({stationId:'A',distanceKm:1,rain10Min:0,rain1h:0,obsTime:`2026-11-14 ${hm}:00`});
  const text=(hm,weather)=>({kind:'observation',sourceDataset:'O-A0003-001',distanceKm:1.4,weather,temperature:9,humidity:99,obsTime:`2026-11-14 ${hm}:00`});
  c._rememberWet({rainObservation:dry('10:30'),weatherObservation:text('10:30','陰有雨')},gps);
  c.typhoonData={rainObservation:dry('10:40'),weatherObservation:null};assert.equal(c._wxCurrentView().code,51);
  c._rememberWet({rainObservation:dry('10:40'),weatherObservation:text('10:40','雷雨')},gps);assert.equal(JSON.parse(JSON.stringify(c._lastWetReading(dry('10:40'),gps))).time,Date.parse('2026-11-14T10:30:00+08:00'),'雷雨不記成小雨');
  assert.equal(c._lastWetReading(dry('10:40'),other),null,'換到別的地方就不算');
});
test('a hand-picked place reads its own station, while alerts keep to the phone position',async()=>{
  const {c,scene,store}=env(),asked=[];c._getCwaWorkerUrl=()=>'https://worker.example';
  store.set('_wxManual',JSON.stringify(other));c.wxData={...model(other),locationSource:'manual'};
  c.WeatherData.json=async url=>{asked.push(new URL(url).searchParams);return {data:{ok:true,rainObservation:{...gauge,stationId:'P',rain10Min:1,obsTime:'2026-11-14 10:40:00'},weatherObservation:null}}};
  assert.equal(c._wxCurrentView().stationWet,false);
  await c.loadPlaceStation();
  assert.equal(Number(asked[0].get('lat')),other.lat);assert.equal(asked[0].get('gps'),null);
  assert.equal(c._wxCurrentView().stationWet,true);assert.equal(scene().mode,'rain');assert.ok(scene().expiresAt>now);
  assert.equal(c._wxStationPayload(),null,'警報用的那一份不受影響');assert.equal(c._rainObsMeta(),null);
  await c.loadPlaceStation();assert.equal(asked.length,1,'一分鐘內不重複問');
  store.set('_wxManual',JSON.stringify(gps));c.wxData={...model(gps),locationSource:'manual'};
  assert.equal(c._wxCurrentView().stationWet,false,'換地點就不能再用上一個地點的測站');
});
test('a place outside Taiwan never asks for a station',()=>{
  const {c,store}=env(),tokyo={lat:35.68,lon:139.76,ts:now};let asked=0;
  c._getCwaWorkerUrl=()=>'https://worker.example';c.WeatherData.json=async()=>{asked++;return {data:{ok:true}}};
  store.set('_wxManual',JSON.stringify(tokyo));c.wxData={...model(tokyo),locationSource:'manual'};
  assert.equal(c.loadPlaceStation(),null);assert.equal(asked,0);
});

// ── 官方公開檔案（v465）──
const HOUR=3600000,cwaTown=(town='鹽水區',t=22)=>{const s=Date.parse('2026-11-14T06:00:00+08:00');return {kind:'cwa-town',id:town,county:'臺南市',town,checkedAt:now,
  near:{modified:s,point:Array.from({length:36},(_,i)=>[s+i*HOUR,t,t-1,80]),wind:[],pop:Array.from({length:24},(_,i)=>[s+i*3*HOUR,s+(i*3+3)*HOUR,30]),sky:Array.from({length:24},(_,i)=>[s+i*3*HOUR,s+(i*3+3)*HOUR,2,'多雲'])},
  week:{modified:s,half:Array.from({length:14},(_,i)=>({s:s+i*12*HOUR,e:s+(i+1)*12*HOUR,hi:t+3,lo:t-4,code:1,text:'晴時多雲'}))}}};
const reading=(min,o={})=>({kind:'observation',sourceDataset:'O-A0003-001',time:now-min*60000,obsTime:new Date(now-min*60000).toISOString(),stationName:'甲',distanceKm:3.7,count:4,stations:[{name:'甲',km:3.7}],temperature:19,humidity:88,windKmh:9,windDirection:20,gustKmh:null,gustAt:null,weatherText:'陰',weather:'陰',hi:20,lo:16,...o});
test('measured values stay on screen while the cloud service has nothing to say',()=>{
  // 2026-12-29 08:42 實際發生：08:20 的讀數超過 20 分鐘被服務丟掉，08:30 的還沒公開，畫面整個退回模式值。
  const {c}=env();c.wxData.obs=reading(25);c.wxData.gauge={...gauge,stationId:'A',rain10Min:0,obsTime:'2026-11-14T10:30:00+08:00'};c.WxBlend.rebuild(c.wxData);
  c.typhoonData={_clientLat:gps.lat,_clientLon:gps.lon,weatherObservation:null,rainObservation:null};
  const v=c._wxCurrentView();assert.equal(v.weatherObserved,true);assert.ok(Math.abs(v.exact-19)<.6);assert.match(v.statusLabel,/附近 4 站實測/);const t=new Date(now-25*60000);assert.ok(v.sourceLabel.includes(`甲 等 4 站 · 3.7 km · ${String(t.getHours()).padStart(2,'0')}:22`),v.sourceLabel);assert.equal(v.stationDry,true);
  // 服務的讀數比較新時，天氣現象用新的那一筆
  c.typhoonData.weatherObservation={kind:'observation',sourceDataset:'O-A0003-001',distanceKm:3.7,obsTime:'2026-11-14T10:40:00+08:00',weather:'陰有霧',temperature:19.2,humidity:97};assert.equal(c._wxCurrentView().code,45);
});
test('stations are asked again only when the next official report can exist, and never abroad',async()=>{
  const {c}=env();let asked=0;c.WxOfficial={loadIndex:async()=>({}),stations:async()=>{asked++;return reading(13)},gauge:async()=>null};
  assert.equal(await c._applyStations(c.wxData,gps),true);assert.equal(c.wxData.obs.temperature,19);await c._applyStations(c.wxData,gps);assert.equal(asked,1,'13 分鐘前的讀數，下一筆還沒公開');
  c.wxData.obs=reading(23);await c._applyStations(c.wxData,gps);assert.equal(asked,2);
  c.wxData.obs={...reading(5),stations:undefined};await c._applyStations(c.wxData,gps);assert.equal(asked,3,'只有單站頂著時仍要換成多站');
  assert.equal(await c._applyStations(c.wxData,{lat:35.6,lon:139.7}),false);assert.equal(asked,3);
});
test('the official forecast is used for its own township only and survives a failed check',async()=>{
  const {c}=env();let answer=cwaTown();c.WxOfficial={loadIndex:async()=>({}),forecast:async()=>answer};c._fetchCwaForecast=async()=>null;
  assert.equal(await c._applyOfficial(c.wxData,gps,{county:'臺南市',town:'鹽水區'}),true);assert.equal(c.wxData.hPrec[0],30);assert.equal(c.wxData.hPopSource[0],'cwa');assert.equal(c.wxData.hTemp[0],22,'只有兩個小時的模式資料，不夠對齊時仍以官方為主');
  assert.equal(await c._applyOfficial(c.wxData,gps,{county:'臺南市',town:'鹽水區'}),false,'10 分鐘內不重複檢查');
  answer=null;c.wxData.official.checkedAt=now-20*60000;assert.equal(await c._applyOfficial(c.wxData,gps,{county:'臺南市',town:'鹽水區'}),false);assert.equal(c.wxData.official.town,'鹽水區','這次讀不到，保留上一份');
  assert.equal(await c._applyOfficial(c.wxData,gps,{county:'臺南市',town:'新營區'}),true);assert.equal(c.wxData.official,null,'換了鄉鎮就不能沿用');assert.equal(c.wxData.hPopSource[0],'open-meteo');
  assert.equal(await c._applyOfficial(c.wxData,{lat:35.6,lon:139.7},{county:'東京都',town:''}),false);
});
test('with both model services down, the official forecast alone still fills the page',async()=>{
  const {c,run}=env();run('_wxClient.get=async()=>{throw Object.assign(new Error("down"),{code:"network"})}');c.wxData=null;
  c.WxOfficial={loadIndex:async()=>({}),forecast:async()=>cwaTown(),stations:async()=>null,gauge:async()=>null};
  assert.equal(await c.loadWx({force:true}),true);const d=c.wxData;assert.equal(d.provider,'cwa');assert.equal(d.days.length,7);const i=d.hTime.findIndex(t=>Date.parse(t)<=now&&now<Date.parse(t)+HOUR);assert.equal(d.hTemp[i],22);assert.equal(d.hTemp[160],null,'官方沒有逐時的日子留空');assert.equal(d.hPrec[i],30);
  assert.equal(c._wxCurrentView().temp,22);
  c.wxData=null;c.WxOfficial.forecast=async()=>null;assert.equal(await c.loadWx({force:true}),false,'官方也讀不到才算失敗');
});
