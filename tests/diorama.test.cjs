'use strict';
process.env.TZ='Asia/Taipei';
/* The hourly and tide sheets show a real place; the numbers are a line that moves with the hours. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=f=>path.join(__dirname,'..',f),read=f=>fs.readFileSync(at(f),'utf8'),src=read('v4/diorama.js');
function page(){
  const c={console,Date,Math,JSON,Number,String,Array,lang:'zh',_normalPop:x=>x==null?null:x,_popSourceAt:()=>'cwa',gs:()=>'晚',getShiftWorkRule:(y,m,d)=>({isWork:d%2===0,shift:'晚',startMinute:1200,regularMinutes:480,shiftHours:12})};
  c.window=c;vm.createContext(c);vm.runInContext(src,c,{filename:'v4/diorama.js'});return c.MyShiftDiorama;
}
const D=page(),two=n=>String(n).padStart(2,'0');
function wx(o={}){const d={hTime:[],hTemp:[],hCode:[],hPrec:[],hRain:[],hCloud:[]};for(const day of['2026-12-30','2026-12-31','2027-01-01'])for(let h=0;h<24;h+=o.step||1){d.hTime.push(`${day}T${two(h)}:00`);d.hTemp.push(o.temp?o.temp(day,h):15+8*Math.sin((h-8)/24*2*Math.PI));d.hCode.push(1);d.hPrec.push(o.pop?o.pop(day,h):h===14?60:0);d.hRain.push(0);d.hCloud.push(20)}return d}
const nums=s=>[...s.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);
test('each dot sits on its hour and at the height the HTML label uses',()=>{
  const d=wx(),svg=D.lineWx(d,'2026-12-31'),dots=[...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(m=>[+m[1],+m[2]]),list=D.hoursOf(d,'2026-12-31'),sc=D.scaleOf(list);
  assert.equal(dots.length,24+4+5);for(const p of list){const x=(p.h+4)*D.S,q=dots.find(v=>v[0]===x);assert.ok(q,'hour '+p.h);assert.ok(Math.abs(D.TALL-q[1]-D.yOf(sc,p.temp)*D.S)<.11)}
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
});
test('the marker rides on the drawn curve, also between hours and across missing ones',()=>{
  const d=wx({step:6}),all=D.span(d,'2026-12-31'),pts=D._points(all,D.scaleOf(all.filter(p=>p.x>=0&&p.x<24)));assert.ok(pts.length>=5);
  for(const [x,y] of pts)assert.ok(Math.abs(D.curveAt(pts,x)-y)<.01);const mid=D.curveAt(pts,(pts[1][0]+pts[2][0])/2),lo=Math.min(pts[1][1],pts[2][1]),hi=Math.max(pts[1][1],pts[2][1]);assert.ok(mid>lo-14&&mid<hi+14);
  assert.equal(D.curveAt([],10),null);assert.equal(D.curveAt(pts,-99),pts[0][1]);assert.equal(D.curveAt(pts,99999),pts[pts.length-1][1]);
});
test('hours without a forecast stay empty; one lonely hour draws no line',()=>{
  const d=wx({temp:(day,h)=>day==='2026-12-31'&&h===5?12:null}),svg=D.lineWx(d,'2026-12-31');assert.equal((svg.match(/<circle/g)||[]).length,1);assert.doesNotMatch(svg,/class="l1"/);assert.doesNotMatch(svg,/NaN/);
  const none=D.lineWx({hTime:[],hTemp:[]},'2026-12-31');assert.doesNotMatch(none,/<circle|class="l1"|NaN/);
});
test('rain bars only where rain is possible, taller when likelier; amounts below 0.05 mm are not rain',()=>{
  const bars=s=>[...s.matchAll(/class="rn( est)?" x="([\d.]+)" y="[\d.]+" width="42" height="([\d.]+)"/g)].map(m=>[!!m[1],(+m[2]+21)/60-4,+m[3]]),a=bars(D.lineWx(wx({pop:(d,h)=>h===14?60:h===15?30:0}),'2026-12-31'));
  assert.deepEqual(a.map(b=>b[1]),[14,15]);assert.ok(a[0][2]>a[1][2]);const d=wx({pop:()=>null});d.hRain=d.hRain.map((v,i)=>i===30?.02:i===31?2:0);const m=bars(D.lineWx(d,'2026-12-31'));assert.equal(m.length,1);assert.equal(m[0][0],true);
});
test('a night shift is one band across midnight',()=>{
  const g=[...D.lineWx(wx(),'2026-12-30').matchAll(/<g class="v4-s-(\w+)"><rect class="sh" x="([\d.-]+)" y="18" width="([\d.]+)"/g)].map(m=>[m[1],(+m[2]+30)/60-4,+m[3]/60]);
  assert.deepEqual(g,[['night',20,8]],'20:00 to the end of the part that is drawn (04:00)');
});
test('the tide line passes through every official high and low water',()=>{
  const h=(d,t,type,height)=>({date:d,time:`${d}T${t}:00+08:00`,type,height}),ev=D.tideEvents({tides:[h('2026-12-30','21:21','乾潮',-34),h('2026-12-31','03:46','滿潮',91),h('2026-12-31','09:42','乾潮',-46),h('2026-12-31','16:23','滿潮',100),h('2026-12-31','22:35','乾潮',-20),h('2027-01-01','04:30','滿潮',88)]}),h0=Date.parse('2026-12-31T00:00:00+08:00'),svg=D.lineTide(ev,h0,-46,100);
  const p=nums(/class="l1" d="([^"]+)"/.exec(svg)[1]),k=.92/146;assert.doesNotMatch(svg,/NaN/);
  for(const e of ev.filter(e=>e.date==='2026-12-31')){const x=((e.ms-h0)/36e5+4)*60,y=240-(.92+(e.h+46)*k)*60;let best=1e9;for(let i=0;i<p.length;i+=2)if(Math.abs(p[i]-x)<=5.1)best=Math.min(best,Math.abs(p[i+1]-y));assert.ok(best<.6,e.time+' '+best)}
});
test('nothing drawn or modelled is left: the picture comes from the photographed scene',()=>{
  assert.doesNotMatch(src,/getContext\('webgl|drawArrays|createShader|#version/);assert.match(src,/SkyGL/);const sheets=read('v4/wxsheets.js');assert.equal((sheets.match(/data-dio-by/g)||[]).length,2,'both sheets name the place and the photographer');assert.doesNotMatch(sheets,/示意|x-dio-icon/);
  const fx=read('nature-effects.js');assert.match(fx,/MyShiftDiorama\.paint\(canvas\)/);assert.match(read('v4/vista.js'),/o!==shown&&o!==lent/,'a borrowed place never closes the photo it has to go back to');
});
