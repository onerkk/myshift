'use strict';
// 班表每一天那格的天氣：現在看實況、未來看預報，寒冷分級，月底看得到下一週
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {env}=require('./helpers/ui-env.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function effects(){const c={console,Math,Number,Object,Date,Set,Map,Array,String,JSON};c.window=c;vm.createContext(c);vm.runInContext(read('nature-effects.js'),c);return c.NatureEffects}
const FX=effects();
const DAY=(date,o={})=>({date,code:0,hi:26,lo:18,label:'',...o});
function calendar(lang='zh',days=[],now={code:0,temp:24},at={}){
  const c=env(lang);c.window=c;c.addEventListener=()=>{};c.document={addEventListener(){}};c.requestAnimationFrame=()=>{};c.uiQuickToolsHtml=()=>'';c.UI_TAB='calendar';c.fbUser={uid:'me'};Object.assign(c,at);
  c.NatureEffects=FX;c._normalPop=v=>v===null||v===undefined?null:Number(v);
  c.wxData={lat:23.3,lon:120.2,days,hTime:[],hTemp:[],hPrec:[],hRain:[],hWind:[],hGust:[],hWindDir:[]};c._wxCurrentView=()=>now;
  vm.runInContext(read('v4/calendar.js'),c);return c;
}
const cell=(h,date)=>h.match(new RegExp(`<button[^>]*data-date="${date}"[^>]*>`))[0];
const wx=tag=>(/data-wx="([^"]*)"/.exec(tag)||[])[1],v=tag=>/data-wxp="([^"]*)"/.exec(tag)[1].split(',').map(Number);

test('each kind of weather gives its own scene, and rain grows with the forecast',()=>{
  const s=o=>FX.dayScene({lo:20,hi:27,wind:10,gust:15,dir:45,...o});
  assert.equal(FX.dayScene({}),null);assert.equal(FX.dayScene(null),null);assert.equal(FX.dayScene({code:null}),null);
  assert.deepEqual([0,1,2,3].map(code=>s({code}).v[0]),[0,1,2,3]);
  assert.deepEqual([0,2,45,51,61,63,65,71,95,96].map(code=>s({code}).kind),['clear','cloud','fog','drizzle','rain','rain','heavy','snow','storm','hail']);
  const amounts=[51,61,63,65].map(code=>s({code}).rain);
  assert.deepEqual([...amounts].sort((a,b)=>a-b),amounts);assert.equal(new Set(amounts).size,4);
  assert.equal(s({code:61,rain:85}).rain,1,'80 mm in a day is heavy rain whatever the code says');
  assert.equal(s({code:3}).rain,0);
  for(const code of [0,3,45,63,71,95])assert.equal(s({code}).v.length,9);
});
test('cold follows the 14 / 12 / 10 degree steps and shows together with sun or rain',()=>{
  const s=o=>FX.dayScene({hi:20,wind:10,gust:15,...o});
  assert.deepEqual([15,14,13,12,11,10,8].map(lo=>s({code:0,lo}).cold),[0,1,1,2,2,3,3]);
  assert.equal(s({code:0,lo:9}).kind,'cold');assert.equal(s({code:0,lo:9}).v[0],0,'the sun stays in the sky');
  const wet=s({code:63,lo:9});assert.equal(wet.kind,'rain');assert.equal(wet.v[4],1,'ice on a rainy day too');
  assert.equal(s({code:0,lo:null}).cold,0,'no reading is not cold');
  assert.deepEqual([35,36,38].map(hi=>FX.dayScene({code:0,lo:27,hi}).heat),[0,1,2]);
});
test('wind leans the rain the way it blows and counts from the official gale step',()=>{
  const s=o=>FX.dayScene({code:63,lo:20,hi:24,...o}).v[2];
  assert.ok(s({dir:45,wind:30})<0,'from the north-east it falls to the west');assert.ok(s({dir:270,wind:30})>0);
  assert.ok(Math.abs(s({dir:90,wind:200}))<=.62);
  assert.equal(FX.dayScene({code:1,lo:20,hi:24,wind:20,gust:62}).wind,true);assert.equal(FX.dayScene({code:1,lo:20,hi:24,wind:20,gust:40}).wind,false);
});
test('coming days take their forecast, today takes what is measured now',()=>{
  const c=calendar('zh',[DAY('2026-09-10',{code:63}),DAY('2026-09-11',{code:95,label:'雷陣雨'}),DAY('2026-09-12',{lo:9,label:'晴天'})],{code:0,temp:26});
  const h=c.uiCalendarPageHtml();
  assert.equal(wx(cell(h,'2026-09-10')),'clear','dry right now, although rain is forecast for later');
  assert.match(cell(h,'2026-09-10'),/aria-label="[^"]*現在 晴天 26°/);
  assert.equal(wx(cell(h,'2026-09-11')),'storm');assert.match(cell(h,'2026-09-11'),/aria-label="[^"]*天氣 雷陣雨 18–26°/);
  assert.equal(wx(cell(h,'2026-09-12')),'cold');assert.match(cell(h,'2026-09-12'),/9–26°，寒冷/);
  assert.equal(wx(cell(h,'2026-09-09')),undefined);assert.equal(wx(cell(h,'2026-09-13')),undefined);
  c.UI_CAL_VIEW='people';assert.doesNotMatch(c.uiCalendarPageHtml(),/data-wx=/,'the staffing view keeps to its numbers');
});
test('old or missing data shows no weather at all',()=>{
  const c=calendar('zh',[DAY('2026-09-11',{code:95})]);c._wxStale=()=>true;assert.doesNotMatch(c.uiCalendarPageHtml(),/data-wx=/);
  c._wxStale=()=>false;c.wxData=null;assert.doesNotMatch(c.uiCalendarPageHtml(),/data-wx=/);
});
test('rain that is falling now is on today, at night with the night sky',()=>{
  const c=calendar('zh',[DAY('2026-09-10')],{code:61,temp:12,wind:30,windDirection:0});c.UI3D={...(c.UI3D||{}),icon:()=>'',weather:()=>'wrain',nightAt:()=>true,shift:()=>'moon',event:()=>'note',holiday:()=>'lantern',spin:()=>''};
  vm.runInContext(read('v4/calendar.js'),c);const tag=cell(c.uiCalendarPageHtml(),'2026-09-10');
  assert.equal(wx(tag),'rain');assert.equal(v(tag)[8],1);assert.ok(v(tag)[4]>.5,'12 degrees and raining: ice as well');
});
test('at the end of the month the coming week is added, once, and only to this month',()=>{
  const at={TY:2026,TM:12,TD:31},days=[DAY('2027-01-03',{lo:11})],c=calendar('zh',days,{code:0,temp:26},at);c.S.yr=2026;c.S.mo=12;
  const h=c.uiCalendarPageHtml(),dates=[...h.matchAll(/class="v4-cell [^>]*data-date="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(dates.length,42);assert.equal(new Set(dates).size,42);assert.equal(dates[41],'2027-01-09');assert.match(h,/data-weeks="6"/);
  assert.match(cell(h,'2027-01-03'),/data-a="openDate" data-y="2027" data-m="1" data-d="3"/);assert.equal(wx(cell(h,'2027-01-03')),'cold');
  const n=d=>{const x=calendar('zh',[],{code:0,temp:26},{...at,TD:d});x.S.yr=2026;x.S.mo=12;return (x.uiCalendarPageHtml().match(/class="v4-cell /g)||[]).length};
  assert.equal(n(28),35,'five days ahead are still on the board');assert.equal(n(29),42);assert.equal(n(10),35);
  c.S.mo=11;assert.equal((c.uiCalendarPageHtml().match(/class="v4-cell /g)||[]).length,35,'another month is left alone');
  const six=calendar('zh',[],{code:0,temp:26},{TY:2026,TM:8,TD:31});six.S.yr=2026;six.S.mo=8;assert.equal((six.uiCalendarPageHtml().match(/class="v4-cell /g)||[]).length,42,'never more rows than the board can draw');
});
test('without the weather windows every block with a forecast carries the small object',()=>{
  const c=calendar('id',[DAY('2026-09-11',{code:63})]);const h=c.uiCalendarPageHtml();
  assert.equal((h.match(/class="c-wx"/g)||[]).length,2);assert.match(cell(h,'2026-09-11'),/Cuaca Hujan 18–26°/);
  c.MyShiftBoard={ready:()=>true,state:()=>({windows:true})};assert.doesNotMatch(c.uiCalendarPageHtml(),/class="c-wx"/);
});
test('the window program: nine values in, every edge runs upward, its picture is part of the offline release',()=>{
  const src=read('v4/board-wx.js'),c={document:{currentScript:null}};c.window=c;vm.createContext(c);vm.runInContext(src,c);
  assert.equal(c.MyShiftBoardWx.parse(''),null);assert.equal(c.MyShiftBoardWx.parse('1,2'),null);assert.equal(c.MyShiftBoardWx.parse('0,x,0,0,0,0,0,0,0'),null);
  const p=c.MyShiftBoardWx.parse('3,.5,-.2,0,1,0,0,1,1');assert.equal(p.night,true);assert.equal(p.a.length+p.b.length,8);
  for(const m of src.matchAll(/smoothstep\((-?[\d.]+),(-?[\d.]+),/g))assert.ok(Number(m[1])<Number(m[2]),'reversed smoothstep is undefined in GLSL: '+m[0]);
  assert.match(src,/float h21\(vec2 p\)\{p=mod\(p,289\.\);/,'cells counted with time stay inside what a phone can tell apart, however long the app has been open');
  const v1=/v4\/board-wx\.js\?v=(\d+)/.exec(read('index.html'))[1];assert.ok(read('sw.js').includes('images/scene/cells.webp?v='+v1));
  assert.ok(read('index.html').indexOf('v4/board-wx.js')<read('index.html').indexOf('v4/board.js'));
});
