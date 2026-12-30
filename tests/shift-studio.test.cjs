'use strict';
process.env.TZ='Asia/Taipei';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const adapter=require('../weather-data.js'),B=require('../wx-blend.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../v4/'+name+'.js'),'utf8');
const studio=read('weather'),today=read('today'),ribbon=read('ribbon');
function ui(at){
  const now=Date.parse('2026-12-'+at+'+08:00');
  class Clock extends Date {static now(){return now}constructor(...args){super(...(args.length?args:[now]))}}
  const ctx={Date:Clock,lang:'zh',S:{step:'cal'},window:null,WeatherData:adapter,UI_TAB:'today',
    esc:s=>String(s),gs:()=>'晚',compass:()=>'',_wxTimeLabel:()=>'',WXZ:{},WXD:{},NatureEffects:{solarPosition:()=>({elevation:20})},
    _wxStale:()=>false,_wxCurrentView:()=>({}),_normalPop:x=>x,_popSourceLabel:s=>s,_popSourceAt:()=> 'CWA',
    studioShiftLabel:()=> '晚班',studioShiftTime:()=>({range:'20:00–翌日 08:00'}),studioIcon:()=>'',uiIcon:()=>'',
    getShiftWorkRule:(y,m,d)=>({isWork:y===2026&&m===12&&d===21,shift:'晚',startMinute:1200,regularMinutes:480,shiftHours:12}),
    ek:(...parts)=>parts.join('-'),wxData:{hTime:['2026-12-21T03:00','2026-12-21T19:00','2026-12-21T20:00','2026-12-22T03:00','2026-12-22T07:00','2026-12-22T08:00'],hPrec:[99,98,20,74,18,92]}};
  ctx.window=ctx;vm.createContext(ctx);
  const experience=fs.readFileSync(path.join(__dirname,'../schedule-experience.js'),'utf8');
  vm.runInContext(experience.slice(experience.indexOf('function experienceShiftTimeline('),experience.indexOf('function experienceRestRun(')),ctx);
  vm.runInContext(experience.slice(experience.indexOf('function experienceWeatherAt('),experience.indexOf('\n}',experience.indexOf('function experienceWeatherAt('))+2),ctx);
  vm.runInContext(today,ctx);vm.runInContext(ribbon,ctx);
  vm.runInContext(studio.replace('function hourlyStripHtml(d){','window.hourlyStripHtml=hourlyStripHtml;function hourlyStripHtml(d){'),ctx);
  return ctx;
}
test('A night shift matches tomorrow at 03:00, not this morning or the hour after clock-out',()=>{
  const c=ui('21T18:25:00'),big=()=>(c.uiShiftWeatherHtml().match(/<b>(\d+)<small>%/)||[])[1];
  assert.match(c.uiShiftWeatherHtml(),/出門帶雨具/);assert.equal(big(),'74');
  c.wxData.hPrec[3]=0;assert.match(c.uiShiftWeatherHtml(),/不太需要帶傘/);assert.equal(big(),'20','98% before and 92% after the shift never become the headline');
  c.wxData.hPrec[2]=40;assert.equal(big(),'40');assert.match(c.uiShiftWeatherHtml(),/出門帶雨具/);
  c._wxStale=()=>true;assert.doesNotMatch(c.uiShiftWeatherHtml(),/出門帶雨具|不太需要帶傘/);
});
test('An hour that lies between two forecasts is estimated for leaving and coming home, never shown as a dash; rain odds are not invented',()=>{
  const c=ui('21T12:00:00');c.wxData={hTime:['2026-12-21T17:00','2026-12-21T20:00','2026-12-22T03:00','2026-12-22T07:00','2026-12-22T10:00'],hPrec:[10,20,30,18,40],hTemp:[20,17,12,11,14],hWind:[8,11,9,6,12],hCode:[2,3,3,2,1]};
  const ends=[...c.uiShiftWeatherHtml().matchAll(/<b>(\d\d:\d\d)<\/b><span>(.*?)<\/span>/g)].map(m=>[m[1],m[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()]);
  assert.equal(ends.length,2);assert.equal(ends[0][0],'19:00');assert.match(ends[0][1],/^18°/,'17:00 20° and 20:00 17°: '+ends[0][1]);assert.match(ends[1][1],/^12°/,'07:00 11° and 10:00 14°: '+ends[1][1]);
  for(const e of ends){assert.doesNotMatch(e[1],/—/);assert.doesNotMatch(e[1],/雨/)}
  c.wxData={hTime:['2026-12-22T03:00'],hPrec:[30],hTemp:[12],hCode:[3]};assert.match(c.uiShiftWeatherHtml(),/—°/,'nothing on either side: say so');
});
test('At 02:00 a previous night shift is active, after the risky hour it is no longer warned',()=>{
  assert.match(ui('22T02:00:00').uiShiftWeatherHtml(),/下班留意降雨/);
  assert.doesNotMatch(ui('22T04:00:00').uiShiftWeatherHtml(),/下班留意降雨/);
  assert.equal(ui('22T08:00:00').uiShiftWeatherHtml(),'','no scheduled shift left');
});
test('Open-Meteo precipitation and peak gust are aligned once to shift hours, leaving instantaneous temperatures in place',()=>{
  const times=['2026-12-21T23:00','2026-12-22T00:00','2026-12-22T01:00','2026-12-22T03:00'].map(t=>Date.parse(t));
  assert.deepEqual(adapter.fromStart(times,[11,78,0,90]),[78,0,null,null]);
  assert.deepEqual(adapter.fromStart(times,[24,35,0,36]),[35,0,null,null]);
  assert.deepEqual(adapter.codesFromStart(times,[2,63,1,3]),[63,1,1,3]);
  // 原始列放在 base，重算幾次結果都一樣，不會越移越多
  const start=Math.floor(Date.now()/3600000)*3600000,iso=i=>new Date(start+i*3600000).toISOString().slice(0,16),T=[0,1,2,3].map(iso);
  const wx=adapter.openMeteo({utc_offset_seconds:0,current:{time:T[0],temperature_2m:22,weather_code:2},daily:{time:[T[0].slice(0,10)],weather_code:[2],temperature_2m_max:[23],temperature_2m_min:[15]},
    hourly:{time:T,temperature_2m:[22,21,18,15],precipitation:[0,7,0,12],precipitation_probability:[11,78,0,90],wind_gusts_10m:[24,35,0,36],weather_code:[2,63,1,3]}},{lat:23,lon:120});
  const once=JSON.stringify([wx.hTemp,wx.hRain,wx.hGust,wx.hCode,wx.hPrec]);B.rebuild(wx);B.rebuild(wx);
  assert.equal(JSON.stringify([wx.hTemp,wx.hRain,wx.hGust,wx.hCode,wx.hPrec]),once);
  assert.deepEqual(wx.hTemp,[22,21,18,15]);assert.deepEqual(wx.hRain,[7,0,12,null]);assert.deepEqual(wx.hGust,[35,0,36,null]);
});
test('The 24-hour ribbon keeps missing values missing, drops past hours and marks the real shift',()=>{
  const c=ui('21T18:25:00');
  const wx={lat:23.3,lon:120.3,hTime:['2026-12-21T17:00','2026-12-21T18:00','2026-12-21T19:00','2026-12-21T20:00','2026-12-22T07:00','2026-12-22T08:00','2026-12-23T09:00'],hTemp:[39,21,null,0,'',5,9],hPrec:[98,40,null,0,10,20,30]};
  const p=JSON.parse(JSON.stringify(c.MyShiftRibbon.points(wx,Date.parse('2026-12-21T18:25:00+08:00'))));
  assert.deepEqual(p.map(q=>q.temp),[21,null,0,null,5],'no zero is invented and nothing beyond 24 hours is shown');
  assert.deepEqual(p.map(q=>q.pop),[40,null,0,10,20]);
  assert.deepEqual(p.map(q=>!!q.shift),[false,false,true,true,false],'20:00 to 08:00 is the shift');
  assert.equal(c.MyShiftRibbon.points(null).length,0);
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

test('The leave bar only edits the two real fields and keeps at least half an hour',()=>{
  const code=read('panels');
  // the draggable bar must not carry its own copy of the value: it writes the selects and fires their change handler
  assert.match(code,/A\.value=String\(S\);B\.value=String\(E\);A\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)/);
  assert.match(code,/S=Math\.min\(Math\.max\(0,v\),E-30\)/);assert.match(code,/E=Math\.max\(Math\.min\(full,v\),S\+30\)/);
  assert.match(read('sheet'),/class="x-span" data-span="\$\{rule\.regularMinutes\},\$\{full\},\$\{rule\.startMinute\}"/);
});
test('Yearly statistics count every day once and follow a changed shift',()=>{
  const c=ui('21T18:25:00');
  Object.assign(c,{S:{statsYr:2026},TY:2026,TM:12,AL:{2025:{total:80}},ALD:{'2026-03-02':8,'2025-12-20':4},rot:()=>({h:12}),fbUser:null,dim:(y,m)=>new Date(y,m,0).getDate(),
    gs:(y,m,d)=>d%4===0?'休':d%2?'早':'晚',getActualOTForDay:()=>4,t:()=>'完成'});
  vm.runInContext(read('panels'),c);const h=c.rStats(),txt=h.replace(/<[^>]+>/g,' ');
  let work=0,off=0;for(let m=1;m<=12;m++)for(let d=1;d<=c.dim(2026,m);d++)d%4===0?off++:work++;
  assert.match(txt,new RegExp(work+'\\s+天出勤'));assert.match(txt,new RegExp((work*12).toLocaleString('en-US')+' h 總工時'));assert.match(txt,new RegExp((work*4).toLocaleString('en-US')+' h 加班'));
  assert.equal((h.match(/data-stat="/g)||[]).length,12);assert.equal((h.match(/data-of="\d+"(?! hidden)/g)||[]).length,1,'one month is open');
  assert.match(txt,/剩 72 h/,'only leave inside 12\/26–12\/25 counts');assert.doesNotMatch(h,/NaN|undefined/);
});
