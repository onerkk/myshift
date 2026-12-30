'use strict';
process.env.TZ='Asia/Taipei';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../share-calendar.js'),'utf8');
function env(language='zh'){
  const c={Date,Math,Object,Array,String,Number,Map,Set,Promise,setTimeout,clearTimeout,lang:language,S:{rt:'four',unit:'測試單位'},fbUser:{uid:'self'},
    RN:{zh:{four:'四休二'},id:{four:'4 kerja 2 libur'}},dim:(y,m)=>new Date(y,m,0).getDate(),fdw:(y,m)=>new Date(y,m-1,1).getDay(),
    t:()=>language==='zh'?['日','一','二','三','四','五','六']:['Min','Sen','Sel','Rab','Kam','Jum','Sab'],
    calendarDayInfo:(y,m,d)=>({d,key:[y,m,d].join('-'),shift:['早','中','晚','休'][d%4],today:d===30,leaveCount:d===1?null:d===2?2:0,holiday:d===5?'完整節日名稱':'',events:[],adjusted:d===10}),
    document:{},window:{addEventListener(){}},getComputedStyle:()=>({fontFamily:'sans-serif'})};
  vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../schedule-experience.js'),'utf8'),c);vm.runInContext(source+'\nthis.share=MyShiftShare;',c);return c;
}
test('poster dates and weekday alignment cover leap years and four, five and six week calendars',()=>{
  const c=env();
  for(const [y,m,days,rows] of [[2026,2,28,4],[2026,9,30,5],[2026,8,31,6],[2028,2,29,5]]){
    const model=c.share.buildModel(y,m);assert.equal(model.days.length,days);assert.equal(model.first,new Date(y,m-1,1).getDay());assert.equal(model.rows,rows);
    assert.equal(Object.values(model.counts).reduce((a,b)=>a+b,0),days);
  }
  assert.throws(()=>c.share.buildModel(2026,13));assert.throws(()=>c.share.buildModel(2026,0));
});
test('poster fills adjacent dates across year boundaries while month totals exclude those dates',()=>{
  const c=env();c.calendarDayInfo=(y,m,d)=>({key:`${y}-${m}-${d}`,shift:m===1?'早':'晚',leaveCount:m===1?0:null,events:[{id:'own-sick',own:true,hours:m===1?1:100,short:'病假',tone:'own-leave'}]});
  const model=c.share.buildModel(2027,1);
  assert.equal(model.cells.length,42);assert.equal(model.days.length,31);assert.equal(model.counts.早,31);assert.equal(model.counts.晚,0);assert.equal(model.ownHours,31);
  assert.equal(model.cells[0].key,'2026-12-27');assert.equal(model.cells[41].key,'2027-2-6');
  assert.equal(model.cells[0].monthOffset,-1);assert.equal(model.cells[41].monthOffset,1);assert.equal(model.cells[0].leaveCount,null);
  assert.ok(model.days.every(day=>day.inMonth&&day.y===2027&&day.m===1));
});
test('calendar model preserves exact holidays, own leave hours and notes without colleague private data',()=>{
  const c=env();c.calendarDayInfo=(y,m,d)=>({key:`${y}-${m}-${d}`,shift:'晚',today:d===30,leaveCount:2,holiday:d===5?'教師節（補假）':'',adjusted:d===6,uid:'COLLEAGUE_UID',reason:'PRIVATE_REASON',events:d===6?[{id:'own-sick',tone:'own-leave',own:true,label:'本人 病假 8h',short:'病假 8h',hours:8},{id:'own-overtime',tone:'own-leave',own:true,label:'本人 未加班 4h',short:'未加班 4h',hours:4},{id:'custom',label:'完整個人備註不可省略',short:'備註',tone:'personal'}]:[]});
  const m=c.share.buildModel(2026,9);assert.equal(m.ownHours,8);assert.equal(m.days[5].parts.length,4);
  assert.equal(m.days[4].parts[0].label,'教師節（補假）');assert.equal(m.days[5].parts[2].label,'完整個人備註不可省略');assert.equal(m.days[5].parts[3].label,'已調班');
  assert.doesNotMatch(JSON.stringify(m),/PRIVATE_REASON|COLLEAGUE_UID/);
});
test('unknown counts never become zero; unknown shifts do not become scheduled work',()=>{
  const c=env();c.calendarDayInfo=()=>({shift:null,leaveCount:null,events:[]});const m=c.share.buildModel(2026,9);
  assert.equal(m.counts.unknown,30);assert.equal(m.counts.早,0);assert.equal(m.days[0].leaveCount,null);
});
test('Indonesian export uses its own unit scope, labels and weekdays',()=>{
  const c=env('id');c.S.unit='__all';const m=c.share.buildModel(2026,9);assert.equal(m.zh,false);assert.equal(m.language,'id');assert.equal(m.unit,'Semua unit');assert.equal(m.weekdays[0],'Min');assert.equal(m.days[9].parts[0].label,'Shift diubah');
});
test('word wrapping preserves whole words when possible and safely breaks overlong strings',()=>{
  const c=env(),context={measureText:s=>({width:Array.from(s).length*10})};
  assert.deepEqual(Array.from(c.share.textLines(context,'Cuti tahunan lengkap',100)),['Cuti','tahunan','lengkap']);
  const original='這是一段完整的長備註ABCDEFGHIJKLMN';assert.equal(c.share.textLines(context,original,50).join(''),original);
  assert.ok(c.share.textLines(context,original,50).every(s=>context.measureText(s).width<=50));
});
test('the lock-screen wallpaper shows shifts and public holidays only, never leave, notes, counts or a fixed "today"',async()=>{
  const text=[],grad={addColorStop(){}},ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:String(s).length*20}):k==='fillText'?s=>text.push(String(s)):/^create/.test(String(k))?()=>grad:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
  const c=env();c.document={body:{},createElement:()=>({getContext:()=>ctx,setAttribute(){}})};
  c.calendarDayInfo=(y,m,d)=>({shift:d%2?'晚':'休',today:d===30,leaveCount:7,holiday:d===25?'教師節':'',adjusted:d===6,events:d===6?[{id:'own-sick',own:true,hours:8,label:'本人 病假 8h',short:'病假 8h',tone:'own-leave'},{id:'custom',label:'私人備註',short:'私人備註',tone:'personal'}]:[]});
  const cv=await c.share.renderWall(c.share.buildModel(2026,9),'orbit');assert.equal(cv.width,1440);assert.equal(cv.height,3120);
  const all=text.join('|');assert.match(all,/9月/);assert.match(all,/晚班/);assert.match(all,/教師節/);for(let d=1;d<=30;d++)assert.ok(text.includes(String(d)),'day '+d);
  assert.doesNotMatch(all,/病假|私人備註|調班|請假|今天|\b7\b.*人/);
});
/* v476：背景是附近真的地方 */
function drawn(c,photo){
  const text=[],pictures=[],grad={addColorStop(){}},ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:String(s).length*12}):k==='fillText'?s=>text.push(String(s)):k==='drawImage'?i=>pictures.push(i):/^create/.test(String(k))?()=>grad:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
  const asked=[],V={still:async(w,h,light,pose)=>{asked.push([w,h,light,pose]);if(photo instanceof Error)throw photo;return photo},now:()=>({name:'義竹翁清江宅'}),places:4};
  c.document={body:{classList:{contains:()=>true}},createElement:()=>({getContext:()=>ctx,attributes:{},setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]}})};
  c.MyShiftVista=V;c.SkyGL={ok:true};c.window.MyShiftVista=V;c.window.SkyGL=c.SkyGL;return{text,pictures,asked};
}
const place={canvas:{real:true},name:'義竹翁清江宅',by:'LLTT',lic:'CC BY-SA 4.0'};
test('the real-place poster and wallpaper show the photograph and always name the place, the photographer and the licence',async()=>{
  const c=env(),d=drawn(c,place),m=c.share.buildModel(2026,9);
  for(const draw of[c.share.renderCanvas,c.share.renderWall]){
    d.text.length=d.pictures.length=0;const cv=await draw(m,'real');assert.ok(d.pictures.includes(place.canvas));assert.equal(cv.getAttribute('data-share-photo'),'1','saved as a photograph');
    assert.ok(d.text.includes('實景 義竹翁清江宅 · 照片 LLTT · CC BY-SA 4.0'),d.text.join('|'));for(let k=1;k<=30;k++)assert.ok(d.text.includes(String(k)),'day '+k);
  }
  assert.ok(d.asked.every(q=>q[2]==='gold'&&q[3].roof>0&&q[3].floor<q[1]),'evening light unless another is chosen');
  c.S.shareLight='night';await c.share.renderWall(m,'real');assert.equal(d.asked.at(-1)[2],'night');c.S.shareLight='x';await c.share.renderWall(m,'real');assert.equal(d.asked.at(-1)[2],'gold');
});
test('without a picture of the place the calendar is still drawn, and nothing claims to be a photograph',async()=>{
  for(const nothing of[null,Error('offline')]){const c=env(),d=drawn(c,nothing),m=c.share.buildModel(2026,9);
    for(const draw of[c.share.renderCanvas,c.share.renderWall]){d.text.length=0;const cv=await draw(m,'real');assert.equal(cv.getAttribute('data-share-photo'),undefined);assert.doesNotMatch(d.text.join('|'),/實景|照片/);assert.ok(d.text.includes('30'))}}
});
test('the real-place wallpaper keeps private matters off the lock screen too',async()=>{
  const c=env(),d=drawn(c,place);c.calendarDayInfo=(y,m,d)=>({shift:'晚',leaveCount:7,adjusted:d===6,events:d===6?[{id:'own-sick',own:true,hours:8,label:'本人 病假 8h',short:'病假 8h',tone:'own-leave'}]:[]});
  await c.share.renderWall(c.share.buildModel(2026,9),'real');assert.doesNotMatch(d.text.join('|'),/病假|調班|請假|今天/);
});
