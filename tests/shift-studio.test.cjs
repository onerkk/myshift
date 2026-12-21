'use strict';
process.env.TZ='Asia/Taipei';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const adapter=require('../weather-data.js');
const studio=fs.readFileSync(path.join(__dirname,'../v4/weather.js'),'utf8');
function ui(at){
  const now=Date.parse('2026-12-'+at+'+08:00');
  class Clock extends Date {static now(){return now}constructor(...args){super(...(args.length?args:[now]))}}
  const ctx={Date:Clock,lang:'zh',S:{step:'cal'},window:null,WeatherData:adapter,UI_TAB:'today',
    _wxStale:()=>false,_normalPop:x=>x,_popSourceLabel:s=>s,_popSourceAt:()=> 'CWA',
    studioShiftLabel:()=> '晚班',studioShiftTime:()=>({range:'20:00–翌日 08:00'}),studioIcon:()=>'',uiIcon:()=>'',
    getShiftWorkRule:(y,m,d)=>({isWork:y===2026&&m===12&&d===21,shift:'晚',startMinute:1200,regularMinutes:480,shiftHours:12}),
    ek:(...parts)=>parts.join('-'),wxData:{hTime:['2026-12-21T03:00','2026-12-21T19:00','2026-12-21T20:00','2026-12-22T03:00','2026-12-22T07:00','2026-12-22T08:00'],hPrec:[99,98,20,74,18,92]}};
  ctx.window=ctx;vm.createContext(ctx);
  const experience=fs.readFileSync(path.join(__dirname,'../schedule-experience.js'),'utf8');
  vm.runInContext(experience.slice(experience.indexOf('function experienceShiftTimeline('),experience.indexOf('function experienceRestRun(')),ctx);
  vm.runInContext(studio.replace('function forecastProfile(points,zh){','window.hourlyStripHtml=hourlyStripHtml;window.forecastProfile=forecastProfile;function forecastProfile(points,zh){'),ctx);
  return ctx;
}
test('A night shift matches tomorrow at 03:00, not this morning or the hour after clock-out',()=>{
  const c=ui('21T18:25:00');
  assert.match(c.rainWarnHtml(),/晚班出門帶雨具/);
  assert.match(c.rainWarnHtml(),/74%/);
  c.wxData.hPrec[3]=0;assert.equal(c.rainWarnHtml(),'');
  c.wxData.hPrec[2]=40;assert.match(c.rainWarnHtml(),/40%/);
  c._wxStale=()=>true;assert.equal(c.rainWarnHtml(),'');
});
test('At 02:00 a previous night shift is active, after the risky hour it is no longer warned',()=>{
  assert.match(ui('22T02:00:00').rainWarnHtml(),/下班留意降雨/);
  assert.equal(ui('22T04:00:00').rainWarnHtml(),'');
  assert.equal(ui('22T08:00:00').rainWarnHtml(),'');
});
test('Open-Meteo precipitation and peak gust are aligned once to shift hours, leaving instantaneous temperatures in place',()=>{
  const wx={provider:'open-meteo',hTime:['2026-12-21T23:00','2026-12-22T00:00','2026-12-22T01:00','2026-12-22T03:00'],
    hRain:[0,7,0,12],hPrecModel:[11,78,0,90],hGust:[24,35,0,36],hCode:[2,63,1,3],hTemp:[22,21,18,15]};
  adapter.alignOpenHours(wx);adapter.alignOpenHours(wx);
  assert.deepEqual(wx.hPrecModel,[78,0,null,null]);
  assert.deepEqual(wx.hGust,[35,0,null,null]);assert.deepEqual(wx.hRain,[7,0,null,null]);
  assert.deepEqual(wx.hTemp,[22,21,18,15]);assert.deepEqual(wx.hCode,[63,1,1,3]);
  const other={provider:'met-no',hTime:wx.hTime,hPrecModel:[0,20,10,null]};
  adapter.alignOpenHours(other);assert.deepEqual(other.hPrecModel,[0,20,10,null]);
});
test('Forecast line breaks at missing data, handles constant temperatures and a cold night without guessing',()=>{
  const c=ui('21T18:25:00');
  c.points=[0,null,0,0].map((temp,i)=>({ms:Date.now()+i*36e5,dt:new Date(),temp,on:i===2}));
  const svg=vm.runInContext('forecastProfile(points,true)',c);
  assert.match(svg,/逐時氣溫 0–0°C/);
  assert.match(svg,/class="trace" d=" M[^"]+ M/);
  assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
  c.points[0].temp=null;assert.equal(vm.runInContext('forecastProfile(points,true)',c),'');
});

test('Gaps and stale hourly series never label another date or hour as now',()=>{
  const c=ui('21T18:25:00');
  const wx={hTime:['2026-12-21T17:00','2026-12-21T19:00','2026-12-21T20:00','2026-12-21T21:00'],
    hTemp:[39,21,20,19],hPrec:[98,40,30,20]};
  assert.doesNotMatch(c.hourlyStripHtml(wx),/現在|39°|98%/);
  assert.match(c.hourlyStripHtml(wx),/19:00/);
  assert.doesNotMatch(c.uiPrecipChartHtml(wx),/98%/);
  wx.hTime[0]='2026-12-21T18:00';
  assert.match(c.hourlyStripHtml(wx),/現在/);
  const tomorrow=ui('22T18:25:00');
  assert.equal(tomorrow.hourlyStripHtml(wx),'');
  assert.equal(tomorrow.uiPrecipChartHtml(wx),'');
});
