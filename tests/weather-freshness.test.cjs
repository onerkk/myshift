'use strict';
// Exercise the production loader + scene adapters with deterministic GPS and station timestamps.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const WeatherData=require('../weather-data.js'),NatureContext=require('../nature-context.js');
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
  const c={Date:Clock,console,lang:'zh',URL,WeatherData:{...WeatherData},NatureContext,window:{WxFx:{update:(...args)=>events.push(args)}},render(){},checkAndNotifyAlerts(){},navigator:{onLine:true},wxData:model(),wxPlace:null,typhoonData:null,earthquakeData:null,wxErr:false,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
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
test('newer model conditions and zero wind take precedence over an hourly or county rain forecast in both views',()=>{
  const {c,scene}=env(),d=c.wxData;
  c._mergeCwaForecast(d,{_scope:'county',hourly:{'2026-11-14T10':{wmo:95,pop:90}}});
  const v=c._wxCurrentView(),s=scene();
  assert.equal(v.code,0);assert.equal(s.code,0);
  assert.equal(v.wind,0);assert.equal(s.wind,0);assert.equal(v.windDirection,0);assert.equal(s.windDirection,0);
  assert.equal(v.cloud,7);assert.equal(s.cloud,7);assert.equal(s.humidity,61);
  assert.equal(d.hPrec[0],90);assert.equal(d.hCode[0],95);assert.doesNotMatch(v.sourceLabel,/鄉鎮/);
});
test('station observations and weather scene share one resolution with no edits to forecast data',()=>{
  const {c,scene}=env();
  c.typhoonData={_clientLat:gps.lat,_clientLon:gps.lon,weatherObservation:{kind:'observation',distanceKm:2,time:now-60000,code:45,temperature:19.7,windKmh:12,windDirection:270,humidity:97,stationName:'測試站'}};
  const v=c._wxCurrentView(),s=scene();
  assert.equal(v.temp,20);assert.equal(s.temp,19.7);assert.equal(v.code,45);assert.equal(v.sourceTime,now-60000);
  assert.equal(v.wind,12);assert.equal(v.windDirection,270);assert.equal(v.humidity,97);assert.equal(v.cloud,7);
  assert.equal(s.wind,v.wind);assert.equal(s.humidity,v.humidity);assert.equal(s.code,v.code);assert.match(v.sourceLabel,/測試站/);
  assert.equal(c.wxData.temp,25);assert.equal(c.wxData.hTemp[0],27);assert.equal(c.wxData.hPrec[0],88);
  c.typhoonData.weatherObservation.time=now-1200001;assert.equal(c._wxCurrentView().temp,25);
});
test('missing distances, remote, expired, malformed and future gauge observations are never local',()=>{
  const {c}=env();
  for(const invalid of [{distanceKm:null},{distanceKm:-1},{distanceKm:''},{distanceKm:10.1},{obsTime:new Date(now+121000).toISOString()},{obsTime:new Date(now-1200001).toISOString()},{obsTime:'invalid'}]){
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
  c.wxData.code=73;assert.equal(scene().mode,'snow');assert.equal(c._wxCurrentView().code,73);
});
test('a dry station suppresses inferred rain until expiry; offline model cannot extend station lifetime',()=>{
  const {c,scene}=env();c.wxData.currentPrecip=4;
  c.typhoonData={rainObservation:gauge};
  const ctx=scene();assert.equal(ctx.code,0);assert.equal(ctx.rain,0);assert.equal(ctx.expiresAt,now+3*60000);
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
  c.setTimeout=setTimeout;c.clearTimeout=clearTimeout;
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
  class Later extends Clock {static now(){return now+3*60000+1000}}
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
  assert.equal(s.rain,3);assert.equal(s.expiresAt,now+3*60000);assert.equal(s.sourceTime,now-17*60000);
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
