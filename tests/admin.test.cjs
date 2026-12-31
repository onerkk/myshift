const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const c0={};vm.createContext(c0);vm.runInContext(read('admin/roster.js'),c0);const R=c0.AdminRoster;
const RULES=[{id:'4on2off',hours:12,cycle:[...'早早早早休休晚晚晚晚休休']},{id:'3s',hours:8,cycle:[...'早早中中晚晚休']},{id:'none',hours:12,cycle:[]}];
/* 直接取主程式的原始函式來對照，不是另寫一份答案 */
function mainApp(){
  const app=read('app.js'),grab=n=>{const i=app.indexOf('function '+n+'(');assert.ok(i>=0,n);let d=0,j=app.indexOf('{',i);for(;;j++){if(app[j]==='{')d++;else if(app[j]==='}'&&--d===0)break}return app.slice(i,j+1)};
  const epoch=app.match(/EPOCH_UTC\s*=\s*Date\.UTC\([^)]*\)/)[0],ctx={S:{},SHIFT_OV:{},rule:null};vm.createContext(ctx);
  vm.runInContext(`var ${epoch};const p2=n=>String(n).padStart(2,'0');function ek(y,m,d){return y+'-'+p2(m)+'-'+p2(d)}function rot(){return{h:rule.hours}}function cyc(){return rule.cycle}\n${['dayOff','gs','getShiftWorkRule'].map(grab).join('\n')}`,ctx);return ctx;
}
test('admin roster equals the roster each colleague sees, day by day, including swapped days',()=>{
  const m=mainApp();let n=0;
  for(const rule of RULES.slice(0,2))for(let pos=0;pos<rule.cycle.length;pos++){
    m.rule=rule;m.S={pos};m.SHIFT_OV={'2026-12-25':'休','2023-12-30':'晚'};const u=R.slim('u',{rt:rule.id,pos,shiftov:JSON.stringify(m.SHIFT_OV)});
    for(const start of ['2023-12-20','2026-02-25','2026-12-20','2028-02-25'])for(let i=0;i<20;i++){
      const k=R.shiftDays(start,i),[y,mo,d]=k.split('-').map(Number);assert.equal(R.shiftOf(u,k,RULES),m.gs(y,mo,d),`${rule.id} ${pos} ${k}`);
      const a=R.hoursOf(u,k,RULES),b=m.getShiftWorkRule(y,mo,d);assert.equal(!!a,b.isWork);if(a){assert.equal(a.start,b.startMinute);assert.equal(a.h,b.shiftHours)}n++;
    }}
  assert.ok(n>1500);
});
test('a locked rule wins; missing position, missing rule and deleted rule are reported as unknown instead of guessed',()=>{
  assert.equal(R.shiftOf(R.slim('u',{rt:'3s',lockedRt:'4on2off',pos:0}),'2024-01-05',RULES),'休');
  for(const d of [{rt:'4on2off'},{pos:3},{rt:'deleted',pos:3},{rt:'none',pos:1},{}])assert.equal(R.shiftOf(R.slim('u',d),'2026-12-24',RULES),null);
});
test('salary, notes and other private fields never stay in the admin page',()=>{
  const o=R.slim('u',{displayName:'甲',sal:'{"base":1}',notes:'{}',al:'{}',otd:'{}',ev:'{}',shiftov:'not json',photoURL:'x'});
  assert.deepEqual(Object.keys(o).sort(),['changes','displayName','id']);assert.deepEqual(Object.keys(o.changes),[]);
});
test('leave removes people from the head count only when they are really away',()=>{
  const L=(uid,x)=>({uid,date:'2026-12-24',shiftHours:12,...x});
  assert.equal(R.leaveKind(L('a',{hours:8,startOffset:0,endOffset:720})),'off');assert.equal(R.leaveKind(L('a',{hours:4,startOffset:0,endOffset:240})),'part');
  assert.equal(R.leaveKind(L('a',{hours:0,startOffset:480,endOffset:720})),'noot');assert.equal(R.leaveKind(L('a',{hours:8})),'off');assert.equal(R.leaveKind(L('a',{hours:4})),'part');
  const day=R.shiftDays('2024-01-01',0),users=['a','b','c','d'].map((id,i)=>R.slim(id,{rt:'4on2off',pos:i===3?4:0,unit:i?'乙':'甲'}));
  const rows=[{uid:'a',date:day,hours:8},{uid:'b',date:day,hours:4},{uid:'b',date:day,hours:4},{uid:'c',date:day,hours:0,startOffset:480,endOffset:720},{uid:'d',date:day,hours:8}],d=R.dayOf(users,day,RULES,rows,'');
  assert.deepEqual(d.groups['早'].here.map(u=>u.id).join(),'c');assert.equal(d.groups['早'].off.map(u=>u.id).join(),'a,b','two half-day leaves make a whole day');assert.equal(d.groups['休'].off.length,0,'leave on a day off does not count as missing');
  assert.equal(R.dayOf(users,day,RULES,rows,'甲').groups['早'].plan.length,1);
});
test('"on duty now" follows last night\'s shift after midnight',()=>{
  const night=R.slim('n',{rt:'4on2off',pos:6}),key='2024-01-01',at=(d,h,m=0)=>R.onDuty([night],new Date(2024,0,d,h,m),RULES,()=>[]).length;assert.equal(R.shiftOf(night,key,RULES),'晚');
  assert.equal(at(1,19,59),0);assert.equal(at(1,20),1);assert.equal(at(2,3),1);assert.equal(at(2,7,59),1);assert.equal(at(2,8),0);
  assert.equal(R.onDuty([night],new Date(2024,0,2,3),RULES,()=>[{uid:'n',date:key,hours:8}]).length,0);
});
test('a cycle is only given a name when the pattern really is N on M off',()=>{
  const n=s=>{const r=R.nameCycle([...s]);return r&&r.name};
  assert.equal(n('早早早早休休晚晚晚晚休休'),'做4休2');assert.equal(n('休早早早早休'),'做4休2');assert.equal(n('早早早早早休早早早早早休休'),null);assert.equal(n('早早早'),null);assert.equal(n('休休'),null);assert.equal(n(''),null);
  assert.equal(R.parseCycle('早,早 休、晚').join(''),'早早休晚');assert.equal(R.parseCycle('早早休').length,3);assert.ok(R.parseCycle('早,X').includes('X'));
});
/* 寫入層：用假雲端驗證三條規則 */
function writer(over={}){
  const src=read('admin/admin.js'),cloud={units:['A'],rotations:[{id:'r'}],leaveTypes:[{id:'l'}],admins:[]},sent=[];
  const c={toasts:[],render(){},toast:(m,t)=>c.toasts.push([t,m]),errText:e=>e.message,fullAlerts:v=>v||{},firebase:{firestore:{FieldValue:{serverTimestamp:()=>'ts'}}},cfgState:'ready',CFG:JSON.parse(JSON.stringify(cloud)),
    fbDb:{collection:()=>({doc:()=>({})}),runTransaction:async f=>{if(c.offline)throw Error('offline');return f({get:async()=>({exists:true,data:()=>JSON.parse(JSON.stringify(cloud))}),set:(r,v,o)=>{assert.equal(o.merge,true);sent.push(v);Object.assign(cloud,v)}})}},...over};
  vm.createContext(c);vm.runInContext(src.slice(src.indexOf('let _writing=0;'),src.indexOf('// ═══ 單位 ═══')),c);return{c,cloud,sent};
}
test('settings that were never read are never written',async()=>{
  for(const s of ['loading','error']){const{c,sent}=writer({cfgState:s});assert.equal(await c.mutate('units',()=>[]),false);assert.equal(sent.length,0);assert.equal(c.toasts[0][0],'err')}
});
test('each save sends one field, built on what the cloud holds now',async()=>{
  const{c,cloud,sent}=writer();cloud.units.push('B by someone else');assert.equal(await c.mutate('units',a=>a.concat('C')),true);
  assert.deepEqual(Object.keys(sent[0]).sort(),['ts','units']);assert.equal(cloud.units.join(),'A,B by someone else,C');assert.equal(c.CFG.units.join(),cloud.units.join());assert.equal(cloud.rotations.length,1);
});
test('a failed save puts the screen back and says so',async()=>{
  const{c,sent}=writer({offline:true});assert.equal(await c.mutate('units',a=>a.concat('C')),false);assert.equal(c.CFG.units.join(),'A');assert.equal(sent.length,0);assert.equal(c.toasts.at(-1)[0],'err');
});
test('no admin action writes settings outside the guarded path, and screens carry no inline handlers',()=>{
  const a=read('admin/admin.js'),v=read('admin/views.js');assert.equal((a.match(/collection\("config"\)/g)||[]).length,2,'one read, one guarded write');assert.doesNotMatch(v,/fbDb|\son(click|change|input)=/);
  assert.doesNotMatch(v,/\bconfirm\(|\balert\(/);
});
test('admin page, script, cache and icons agree',()=>{
  const h=read('admin/index.html'),v=read('admin/views.js').match(/VERSION='v(\d+)'/)[1],used=new Set([...h.matchAll(/([\w.-]+)\?v=(\d+)/g)].filter(m=>m[1]!=='type.css').map(m=>m[2]));assert.deepEqual([...used],[v]);
  assert.equal(/type\.css\?v=(\d+)/.exec(h)[1],/serif-core\.woff2\?v=(\d+)/.exec(read('v4/type.css'))[1],'the type sheet keeps the version of its fonts');assert.match(read('admin/sw.js'),new RegExp(`myshift-admin-v${v}'`));
  for(const m of h.matchAll(/(?:src|href)="(\.\.?\/[^"?]+\.(?:js|css|webp|json|png))(?=["?])/g))assert.ok(fs.existsSync(path.join(__dirname,'../admin',m[1])),m[1]);
  const names=new Set(read('v4/icons3d.js').match(/const NAMES=\[([^\]]+)/)[1].match(/[a-z0-9]+/g)),src=read('admin/views.js');
  for(const m of src.matchAll(/obj\('(\w+)'/g))assert.ok(names.has(m[1]),m[1]);for(const m of src.matchAll(/\bi:'(\w+)'/g))assert.ok(names.has(m[1]),m[1]);
});
