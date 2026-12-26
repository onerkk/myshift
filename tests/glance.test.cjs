'use strict';
// 今日顯示（index.html?w=1）：每個時刻只回答一件事，而且答案要對。
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// 12/1 起：早四天、休兩天、晚四天、休兩天
const roster=(y,m,d)=>['早','早','早','早','休','休','晚','晚','晚','晚','休','休'][((Math.round((new Date(y,m-1,d,12)-new Date(2026,11,1,12))/864e5)%12)+12)%12];
function glance(when,{lang='zh',extra={}}={}){
  const now=new Date(...when);class Clock extends Date{constructor(...a){super(...(a.length?a:[+now]))}static now(){return +now}}
  const WK={zh:['日','一','二','三','四','五','六'],id:['Min','Sen','Sel','Rab','Kam','Jum','Sab']}[lang],names={早:['早班','Pagi'],中:['中班','Siang'],晚:['晚班','Malam'],休:['休','Libur']};
  const c={Date:Clock,Math,Number,String,Array,Object,Set,Map,Promise,console:{log(){}},lang,TY:now.getFullYear(),TM:now.getMonth()+1,TD:now.getDate(),S:{},location:{search:'?w=0'},localStorage:{getItem:()=>null,setItem(){}},
    gs:roster,getShiftWorkRule:(y,m,d)=>{const s=roster(y,m,d);return{isWork:s!=='休',shift:s,shiftHours:12,startMinute:s==='晚'?1200:480,regularMinutes:480,overtimeMinutes:240}},
    ek:(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,dim:(y,m)=>new Date(y,m,0).getDate(),t:k=>k==='wk'?WK:k,esc:String,isTWOff:()=>false,getPayDay:(y,m,d)=>d,
    studioShiftLabel:s=>names[s][lang==='zh'?0:1],studioShiftTime:r=>({start:r.startMinute===480?'08:00':'20:00',end:r.startMinute===480?'20:00':'翌日 08:00'}),uiFormatDuration:m=>m+'m',uiIcon:()=>'',
    calendarDayInfo:()=>({holiday:'',events:[{id:'custom',own:true,label:'看牙醫'}]}),addEventListener(){},setInterval(){},setTimeout(){},NOTES:{'2026-12-02':'看牙醫'},SAL:{base:12345},wxData:null,_wxStale:()=>true,...extra};
  c.window=c.globalThis=c;vm.createContext(c);vm.runInContext(read('schedule-experience.js'),c);vm.runInContext(read('v4/glance.js'),c,{filename:'v4/glance.js'});
  const html=c.rWidget(),text=html.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  return {html,text,core:(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>\s*(?:<small[^>]*>[^<]*<\/small>)?\s*<p>([^<]*)<\/p>/)||[]).slice(1).map(s=>s.replace(/<[^>]+>/g,''))};
}
test('each moment of a day shift gets one plain answer',()=>{
  assert.deepEqual(glance([2026,11,2,6,12]).core,['1小時48分','08:00 上班']);
  let g=glance([2026,11,2,10,0]);assert.deepEqual(g.core,['10小時','20:00 下班']);assert.match(g.text,/早班 上班中/);
  g=glance([2026,11,2,16,48]);assert.deepEqual(g.core,['3小時12分','20:00 下班']);assert.match(g.text,/加班時段/);
  g=glance([2026,11,2,21,20]);assert.deepEqual(g.core,['10小時40分','明天 早班 08:00']);assert.match(g.text,/下班了 .*距離下一班/);
});
test('a night shift keeps counting after midnight, and "tomorrow" is only said when it is tomorrow',()=>{
  let g=glance([2026,11,7,21,40]);assert.deepEqual(g.core,['10小時20分','明天 08:00 下班']);
  g=glance([2026,11,8,3,40]);assert.deepEqual(g.core,['4小時20分','08:00 下班']);assert.match(g.text,/晚班 昨晚開始/);assert.doesNotMatch(g.text,/翌日/);
  // the arc runs from 20:00 through midnight; the marker stands at 03:40
  assert.match(g.html,/--t:-125\.00deg/);
});
test('days off say which day of how many, and the wait for the next shift is counted in days when it is long',()=>{
  assert.deepEqual(glance([2026,11,5,10,30]).core,['休假','連休第 1 天，共 2 天']);
  const g=glance([2026,11,6,10,30]);assert.deepEqual(g.core,['休假','連休第 2 天，共 2 天']);assert.match(g.text,/明天 晚班 20:00/);
  assert.deepEqual(glance([2026,11,4,20,30]).core,['2天23小時','12/7 週一 晚班 20:00']);
});
test('five days ahead, nothing private on a screen anyone can walk past, and Indonesian has no Chinese left',()=>{
  const g=glance([2026,11,2,10,0]);assert.equal((g.html.match(/<li /g)||[]).length,5);assert.match(g.text,/明天 3 早 週五 4 早 週六 5 休 週日 6 休 週一 7 晚/);
  assert.doesNotMatch(g.html,/看牙醫|12345|undefined|NaN/);
  for(const when of [[2026,11,2,6,12],[2026,11,2,21,20],[2026,11,6,10,30],[2026,11,8,3,40]]){const id=glance(when,{lang:'id'});assert.doesNotMatch(id.text,/[\u4e00-\u9fff]/,id.text);assert.doesNotMatch(id.html,/undefined|NaN/)}
});
test('without a roster it points to the setup instead of guessing',()=>{
  const g=glance([2026,11,2,10,0],{extra:{gs:()=>null,getShiftWorkRule:()=>({isWork:false}),experienceRestRun:()=>null}});
  assert.match(g.text,/還沒有班表/);assert.match(g.html,/href="\.\/index\.html"/);
});
test('the launcher shortcuts open pages and icons that exist',()=>{
  const m=JSON.parse(read('manifest.json'));assert.equal(m.shortcuts.length,2);
  for(const s of m.shortcuts){const u=new URL(s.url,'https://x.test');assert.ok(fs.existsSync(path.join(__dirname,'..',u.pathname.replace('/myshift/',''))),s.url);for(const i of s.icons){const b=fs.readFileSync(path.join(__dirname,'..',i.src));assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`,i.sizes)}}
  assert.ok(m.shortcuts.some(s=>s.url.endsWith('index.html?w=1')));
});
