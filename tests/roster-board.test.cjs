'use strict';
process.env.TZ='Asia/Taipei';
// v440: modelled objects, the day stage and the facts it states. WebGL and touch are covered by scripts/preview/touch-calendar.py.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {env}=require('./helpers/ui-env.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

function page(lang='zh',setup=()=>{}){
  const c=env(lang);
  Object.assign(c,{window:c,addEventListener(){},requestAnimationFrame(){},document:{addEventListener(){}},uiQuickToolsHtml:()=>'',UI_TAB:'calendar',fbUser:{uid:'me'}});
  setup(c);
  for(const f of ['icons3d','calendar'])vm.runInContext(read('v4/'+f+'.js'),c);
  c.stage=()=>c.uiCalendarPageHtml().match(/<section class="day-stage[\s\S]*?<\/section>/)[0];
  return c;
}
test('every object a rule can ask for exists in the packed atlas',()=>{
  const c=page(),names=new Set(c.UI3D.names);
  assert.equal(names.size,c.UI3D.names.length);
  const b=fs.readFileSync(path.join(__dirname,'../images/ui3d/atlas.webp')),at=b.indexOf('VP8X');
  const w=1+b.readUIntLE(at+12,3),h=1+b.readUIntLE(at+15,3);
  assert.equal(w%10,0);assert.equal(h/(w/10),Math.ceil(names.size/10),'rows match the name list');
  for(let code=0;code<100;code++)for(const night of [false,true])assert.ok(names.has(c.UI3D.weather(code,night)),'weather '+code);
  for(const s of ['早','中','晚','休'])assert.ok(names.has(c.UI3D.shift(s)));
  for(const id of ['meeting','health','class','biztrip','pay','bonus','annualL','custom','typhoon','own-sick','own-overtime','own-unknown'])assert.ok(names.has(c.UI3D.event({id})),id);
  for(const h of ['元旦','除夕','🏮 元宵節','端午節','中秋節','🎄 平安夜','行憲紀念日／聖誕節','不認得的節日','Imlek','Hari Natal'])assert.ok(names.has(c.UI3D.holiday(h)),h);
  assert.equal(c.UI3D.holiday('Malam Tahun Baru Imlek'),'packet');assert.equal(c.UI3D.holiday('Malam Natal'),'tree');
  assert.equal(c.UI3D.leave('funeral','喪假'),'leave','a funeral never gets a cheerful object');
});
test('every style sheet and the offline list ask for the same version of the pictures, and each large sky picture exists',()=>{
  const c=page(),root=path.join(__dirname,'..'),V=c.UI3D.V;
  for(const f of ['v4/calendar-studio.css','v4/pages-studio.css','v4/studio.css','admin/admin.css','radar/radar.css','admin/index.html'])for(const m of fs.readFileSync(path.join(root,f),'utf8').matchAll(/images\/ui3d\/[\w-]+\.webp(\?v=\w+)?/g))assert.equal(m[1],'?v='+V,f+' '+m[0]);
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');for(const k of ['atlas','spin-sun','spin-moon','spin-mug','spin-sunset'])assert.ok(sw.includes('images/ui3d/'+k+'.webp?v='+V),k);
  let n=0;for(const name of c.UI3D.names){const big=c.UI3D.icon(name,124).match(/images\/ui3d\/big\/[\w-]+\.webp/);if(big){n++;assert.ok(fs.existsSync(path.join(root,big[0])),big[0])}assert.doesNotMatch(c.UI3D.icon(name,64),/big/)}assert.equal(n,13);
});
test('a clear night shows the moon, never the sun',()=>{
  const c=page();
  assert.equal(c.UI3D.weather(0,true),'moon');assert.equal(c.UI3D.weather(0,false),'sun');assert.equal(c.UI3D.weather(2,true),'wpartn');
  assert.match(c.studioWeatherIcon(0,20,true),/--c:2;--r:0/);
});
test('the day stage states shift, hours, position in the run and every item in full',()=>{
  const c=page('zh',c=>{
    c.gs=(y,m,d)=>['晚','晚','晚','晚','休','休'][(d+3)%6]; // 9/9–9/12 nights, 9/13–9/14 off
    c.getAdminEv=k=>k==='2026-09-10'?['meeting','health']:[];
    c.EVS['2026-09-10']=['custom','class'];c.NOTES['2026-09-10']='交接 <A> 線';
    c.gh=(y,m,d)=>m===9&&d===10?'🎄 測試節':'';
    c.getShiftWorkRule=(y,m,d)=>({isWork:c.gs(y,m,d)!=='休',startMinute:1200,shiftHours:12,regularMinutes:480,overtimeMinutes:240});
  });
  const h=c.stage();
  assert.match(h,/data-date="2026-09-10"/);assert.match(h,/>今天</);assert.match(h,/20:00/);
  assert.ok(h.includes('第 2 天，共 4 天'));
  for(const label of ['meeting','health','class','交接 &lt;A&gt; 線','測試節'])assert.ok(h.includes(label),label);
  assert.ok(!h.includes('🎄'),'the object replaces the emoji');
  for(const act of ['leave','shift','events'])assert.ok(h.includes(`data-day-act="${act}"`));
  const cell=c.uiCalendarPageHtml().match(/<button[^>]*data-date="2026-09-10"[\s\S]*?<\/button>/)[0];
  assert.equal((cell.match(/class="i3/g)||[]).length,1);assert.match(cell,/<b>\+4<\/b>/,'one object and a count, nothing hidden silently');
});
test('rain on the stage comes from the hours worked, across midnight',()=>{
  const hTime=[],hPrec=[];for(let i=0;i<72;i++){const d=new Date(2026,8,10,i);hTime.push(d.toISOString());hPrec.push(i<20?90:i===27?60:10)}
  const setup=shift=>c=>{c.shift=shift;c.getShiftWorkRule=()=>shift==='休'?{isWork:false,startMinute:0,shiftHours:0}:{isWork:true,startMinute:shift==='晚'?1200:480,shiftHours:12,regularMinutes:480,overtimeMinutes:240};
    c.wxData={days:[{date:'2026-09-10',code:61,hi:30,lo:25}],hTime,hPrec}};
  assert.match(page('zh',setup('晚')).stage(),/上班時段降雨 60%/);
  assert.match(page('zh',setup('早')).stage(),/上班時段降雨 90%/);
  assert.doesNotMatch(page('zh',setup('休')).stage(),/上班時段降雨/);
  const stale=page('zh',c=>{setup('晚')(c);c._wxStale=()=>true}).stage();assert.doesNotMatch(stale,/降雨|ds-wx/,'old forecasts are not presented');
});
test('unknown leave counts stay unknown and holiday runs say how many days you are off too',()=>{
  const c=page('zh',c=>{
    c.payrollLeaveState={uid:'me',unit:'測試單位',months:[],loading:false,error:false};
    c.isTWOff=(y,m,d)=>m===9&&d===11;c.gs=(y,m,d)=>d===12||d===13?'休':'早';
  });
  const h=c.uiCalendarPageHtml();
  assert.match(c.stage(),/請假人數待確認/);assert.match(h,/其中 2 天你也輪休/);
  c.gs=()=>'早';assert.match(c.uiCalendarPageHtml(),/你的班表照常出勤/);
});
test('the chosen date survives refreshes, and another month starts on its first day',()=>{
  const c=page();
  assert.equal((c.uiCalendarPageHtml().match(/class="v4-cell [^"]*\bsel\b/g)||[]).length,1);
  c.S.mo=10;assert.match(c.stage(),/data-date="2026-10-01"/);
  c.S.mo=9;assert.match(c.stage(),/data-date="2026-09-10"/);
});
test('after midnight an app left open shows the new day',()=>{
  const c=page();assert.match(c.stage(),/data-date="2026-09-10"/);
  c.TD=11;assert.match(c.stage(),/data-date="2026-09-11"/);
});
test('past items are folded behind a counted control instead of disappearing',()=>{
  const c=page('zh',c=>{c.EVS['2026-09-03']=['class'];c.EVS['2026-09-20']=['class']});
  const h=c.uiCalendarPageHtml();
  assert.match(h,/data-past="2026-09"[^>]*>含已過 \d+ 天</);
  assert.match(h,/class="tl-row[^"]*" data-a="open" data-d="20"/);assert.doesNotMatch(h,/class="tl-row[^"]*" data-a="open" data-d="3"/);
});

test('the globe reading stays a small label: the new style takes back every edge the old one set (v479)',()=>{
  const css=read('v4/pages-studio.css'),rule=/\.x-readout\{([^}]*)\}/.exec(css)[1];
  assert.match(rule,/(^|;)top:66px/);assert.match(rule,/(^|;)bottom:auto/);assert.match(rule,/(^|;)height:auto/);assert.match(rule,/(^|;)right:auto/);
  // skin.css still carries the older position; if it ever goes, this test can go with it
  assert.match(read('v4/skin.css'),/\.v4-orbit-readout\{[^}]*bottom:30px/);
});
