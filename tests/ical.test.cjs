'use strict';
/* The phone calendar file: right hours (night shifts end the next day), valid format, one number per day for ever. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'..','v4','ical.js'),'utf8');
function page(o={}){
  const c={console,Date,Math,JSON,Number,String,Object,lang:o.lang||'zh',TY:2026,TM:12,TD:30,S:{unit:'研磨一課'},ek:(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,fbUser:{uid:'u'},
    myLeave:k=>(o.leave||{})[k]||[],getShiftWorkRule:(y,m,d)=>{const s=(o.shifts||(()=>'晚'))(y,m,d);return s==='休'?{isWork:false,shift:s,startMinute:0,regularMinutes:0,overtimeMinutes:0,shiftHours:0}:{isWork:true,shift:s,startMinute:s==='晚'?1200:480,regularMinutes:480,overtimeMinutes:240,shiftHours:12}},
    calendarDayInfo:(y,m,d)=>({shift:(o.shifts||(()=>'晚'))(y,m,d),events:((o.events||{})[c.ek(y,m,d)]||[])}),studioShiftLabel:s=>s+'班'};
  c.window=c;vm.createContext(c);vm.runInContext(src,c,{filename:'v4/ical.js'});return c;
}
const {MyShiftCal:C}=page(),plain=v=>JSON.parse(JSON.stringify(v));
const unfold=t=>t.replace(/\r\n[ \t]/g,''),events=t=>unfold(t).split('BEGIN:VEVENT').slice(1).map(b=>Object.fromEntries(b.split('END:VEVENT')[0].trim().split('\r\n').map(l=>{const i=l.indexOf(':');return[l.slice(0,i),l.slice(i+1)]})));
test('a night shift ends the next morning, also across a year and a leap day',()=>{
  const t=C.make([{y:2026,m:12,d:31,kind:'shift',title:'晚班',start:1200,length:720},{y:2028,m:2,d:28,kind:'shift',title:'晚班',start:1200,length:720},{y:2027,m:1,d:2,kind:'shift',title:'早班',start:480,length:480}],{now:0,alarm:90}),e=events(t);
  assert.equal(e[0]['DTSTART;TZID=Asia/Taipei'],'20261231T200000');assert.equal(e[0]['DTEND;TZID=Asia/Taipei'],'20270101T080000');
  assert.equal(e[1]['DTEND;TZID=Asia/Taipei'],'20280229T080000');assert.equal(e[2]['DTEND;TZID=Asia/Taipei'],'20270102T160000');
  assert.match(t,/TRIGGER:-PT90M/);assert.doesNotMatch(C.make([{y:2026,m:12,d:31,kind:'shift',title:'晚班',start:1200,length:720}],{alarm:0}),/VALARM/);
});
test('an all-day entry covers one day and never rings',()=>{
  const t=C.make([{y:2026,m:12,d:31,kind:'meeting',title:'會議'}],{alarm:60}),e=events(t)[0];assert.equal(e['DTSTART;VALUE=DATE'],'20261231');assert.equal(e['DTEND;VALUE=DATE'],'20270101');assert.doesNotMatch(t,/VALARM/);
});
test('the file keeps the format: line endings, line length in bytes, escapes, unique and lasting numbers',()=>{
  const long='會議，'.repeat(40)+'🌙;a,b\\c\nnext <b>x</b>',t=C.make([{y:2026,m:12,d:30,kind:'shift',title:long,note:long,start:480,length:720},{y:2026,m:12,d:30,kind:'meeting',title:'會議'}],{now:1e12});
  assert.ok(t.endsWith('END:VCALENDAR\r\n'));for(const l of t.split('\r\n')){assert.ok(Buffer.byteLength(l)<=75,l);assert.doesNotMatch(l,/\n|\uFFFD/);assert.equal(Buffer.from(l).toString(),l)}
  const e=events(t);assert.match(e[0].SUMMARY,/🌙\\;a\\,b\\\\c next x$/);assert.equal(new Set(e.map(x=>x.UID)).size,2);
  const again=events(C.make([{y:2026,m:12,d:30,kind:'shift',title:'早班',start:480,length:720}],{now:1e12+9e5}))[0];assert.equal(again.UID,e[0].UID);assert.ok(Number(again.SEQUENCE)>Number(e[0].SEQUENCE));
});
test('leave shortens the entry; leave for the whole shift replaces it',()=>{
  const L=(a,b)=>({startOffset:a,endOffset:b});assert.deepEqual(plain(C.left(720,[])),[0,720]);assert.equal(C.left(720,[L(0,720)]),null);assert.equal(C.left(720,[L(0,480),L(480,720)]),null);
  assert.deepEqual(plain(C.left(720,[L(480,720)])),[0,480]);assert.deepEqual(plain(C.left(720,[L(0,120),L(120,240)])),[240,720]);assert.deepEqual(plain(C.left(720,[L(240,300)])),[0,720]);assert.deepEqual(plain(C.left(720,[{leaveType:'annual'},L(null,null)])),[0,720]);
  const c=page({leave:{'2026-12-30':[L(0,720)],'2026-12-31':[L(480,720)]},events:{'2026-12-30':[{own:true,short:'特休 8h',label:'本人 特休 8h'}],'2026-12-31':[{own:true,short:'未加班 4h',label:'x'}]}}),r=plain(c.MyShiftCal.collect('1',{rest:false,more:true}));
  assert.deepEqual(r.list[0],{y:2026,m:12,d:30,kind:'shift',title:'特休 8h',note:'研磨一課'});assert.equal(r.list[1].length,480);assert.match(r.list[1].note,/未加班 4h/);assert.equal(r.shifts,r.list.length-1);
});
test('the second save holds only the days that changed, a shift turned into a day off included',()=>{
  const o={rest:false,more:true,alarm:90},a=page({shifts:(y,m,d)=>d%2?'早':'休'}),b=page({shifts:(y,m,d)=>d===31?'休':d===2?'晚':d%2?'早':'休'});
  const one=a.MyShiftCal.choose(a.MyShiftCal.collect('1',o).list,o,{});assert.equal(one.had,false);assert.ok(one.all.every(e=>!e.off));
  const sent={};for(const e of one.all)sent[a.MyShiftCal._id(e)]=a.MyShiftCal._hash(e,o);
  const same=a.MyShiftCal.choose(a.MyShiftCal.collect('1',o).list,o,sent);assert.equal(same.changed.length,0);
  const two=b.MyShiftCal.choose(b.MyShiftCal.collect('1',o).list,o,sent);assert.deepEqual(plain(two.changed.map(e=>[e.m,e.d,e.title])),[[12,31,'輪休'],[1,2,'晚班']]);
  assert.equal(a.MyShiftCal.choose(a.MyShiftCal.collect('1',o).list,{...o,alarm:60},sent).changed.length,one.all.length,'a new reminder time reaches every shift');
});
test('both languages, and rest days only when asked',()=>{
  const c=page({lang:'id',shifts:(y,m,d)=>d%2?'早':'休'}),o={rest:true,more:true},r=c.MyShiftCal.collect('1',o);assert.ok(r.list.some(e=>e.title==='Libur shift'));assert.match(c.MyShiftCal.make(plain(r.list),{}),/X-WR-CALNAME:Jadwal Saya/);
});
