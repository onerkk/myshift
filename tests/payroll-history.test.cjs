'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const Payroll=require('../payroll.js');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const {october,september}=require('./helpers/payslips.cjs');
function context(){
  const writes=[],c={Payroll,AbortController,setTimeout,clearTimeout,console,Date,Promise,Set,Math,Array,Object,Number,String,
    fbUser:{uid:'owner-test',email:'onerkk@gmail.com',emailVerified:true},SAL:{monthly:{}},writes,
    getSalPeriod(y,m){return c.SAL.monthly[y+'-'+String(m).padStart(2,'0')]||{}},
    normalizeSal(){c.SAL=Payroll.migrate(c.SAL)},sSAL(){writes.push(JSON.stringify(c.SAL))},
    fetch:async url=>{throw Error('unexpected request '+url)}};
  vm.createContext(c);
  vm.runInContext(source.slice(source.indexOf("let payrollReferenceState="),source.indexOf('function automaticNightRule(')),c);
  return c;
}
test('signing in never downloads payroll: statements come only from the account itself',async()=>{
  // context() throws on any request, so finishing at all proves nothing was fetched.
  const c=context();c.SAL=Payroll.attachReference(c.SAL,september);c.SAL.referenceOwnerUid='owner-test';
  const before=JSON.parse(JSON.stringify(c.SAL));await c.loadPayrollReference();
  const {datedTerms,...rest}=JSON.parse(JSON.stringify(c.SAL));assert.deepEqual(rest,before);
  assert.equal(vm.runInContext('payrollReferenceState',c),'ready');
});
test('the dated rates move from the public code into the owner account once, and the account wins from then on',async()=>{
  const c=context();c.SAL=Payroll.attachReference(c.SAL,september);
  const plan=JSON.stringify(Payroll.forecastRevision(c.SAL,'2026-12',c.fbUser));
  await c.loadPayrollReference();
  assert.equal(c.writes.length,1);assert.equal(c.SAL.referenceOwnerUid,'owner-test');
  assert.equal(JSON.stringify(JSON.parse(c.writes[0]).datedTerms),plan);                    // what was saved is what was in use
  assert.equal(JSON.stringify(Payroll.forecastRevision(c.SAL,'2026-12',c.fbUser)),plan);    // so nothing on the pay page changes
  await c.loadPayrollReference();assert.equal(c.writes.length,1);
  c.SAL.datedTerms={sourceMonth:'2026-11',nightRate:111,shiftHours:12,previousHealthIns:222,healthIns:333};
  assert.equal(Payroll.forecastRevision(c.SAL,'2026-12',c.fbUser).nightRate,111);
  assert.equal(Payroll.forecastRevision(c.SAL,'2026-10',c.fbUser),null);
  c.SAL.datedTerms={sourceMonth:'2026-11',nightRate:0};                                     // damaged: fall back, then repair
  await c.loadPayrollReference();assert.equal(JSON.stringify(c.SAL.datedTerms),plan);
  const other=context();other.fbUser={uid:'someone',email:'someone@example.com',emailVerified:true};
  await other.loadPayrollReference();assert.equal(other.writes.length,0);assert.deepEqual(other.SAL,{monthly:{}});
  assert.equal(Payroll.moveTermsToAccount({referenceOwnerUid:'someone-else'},c.fbUser),null);
});
test('the published site holds no readable payroll: only encrypted statements may sit in private-import',()=>{
  const dir=path.join(__dirname,'../private-import');
  for(const name of fs.readdirSync(dir)){
    assert.match(name,/^\d{4}-\d{2}\.enc$/,name+' must not be published');
    const bytes=fs.readFileSync(path.join(dir,name));assert.doesNotMatch(bytes.toString('latin1'),/myshift-payroll|baseSum|slip/);
  }
  const loader=source.slice(source.indexOf('async function loadPayrollReference('),source.indexOf('function payrollHistoryEstimates('));
  assert.doesNotMatch(loader,/payroll\.json/);
});
test('a private link does nothing for another account, an unverified email or a logged-out session',async()=>{
  for(const user of [null,{uid:'other',email:'other@example.invalid',emailVerified:true},{uid:'other',email:'onerkk@gmail.com',emailVerified:false}]){
    const c=context();c.fbUser=user;c.alert=()=>{};c.lang='zh';c.location={hash:'#payroll=2030-02.'+'A'.repeat(43)};c.fetch=()=>{throw Error('must not fetch')};await c.loadPayrollReference();
    assert.equal(c.writes.length,0);assert.deepEqual(c.SAL,{monthly:{}});
  }
});
test('historical own leaves survive month and unit filters without duplicate entries',async()=>{
  const c=context();c.S={yr:2026,mo:9,unit:'current'};c.TY=2026;c.TM=9;c.PAY_VIEW={y:2026,m:8};
  c.latestClosedSalaryMonth=()=>({y:2026,m:8});c.fsEnqueue=fn=>fn();c.leaveNumber=Payroll.number;c.render=()=>{};c._syncAnnualToALD=()=>{};
  const doc=(id,date,uid,unit)=>({id,data:()=>({date,uid,unit,hours:8,leaveType:'sick'})});
  const current=doc('current','2026-08-03','owner-test','current'),old=doc('older','2026-06-30','owner-test','old-unit');
  const other=doc('other','2026-08-03','colleague','different-unit');
  const queried=[];
  c.fbDb={collection:()=>({where:(field,op,value)=>{
    if(field==='ym')queried.push(...value);
    return{get:async()=>({forEach:f=>(field==='uid'?[current,old]:[current,other]).forEach(f)})};
  }})};
  const dates=fs.readFileSync(path.join(__dirname,'../schedule-experience.js'),'utf8');vm.runInContext(dates.slice(dates.indexOf('function experienceMonthDates('),dates.indexOf('function experienceOwnLeaveEvents(')),c);
  vm.runInContext(source.slice(source.indexOf('let leavesCache={};'),source.indexOf('function _syncAnnualToALD(){')),c);
  await c.loadLeaves();
  assert.equal(vm.runInContext("leavesCache['2026-08-03'].length",c),1);
  assert.equal(vm.runInContext("leavesCache['2026-06-30'][0].docId",c),'older');
  assert.equal(vm.runInContext('payrollLeaveState.ownHistoryLoaded',c),true);
  assert.ok(queried.includes('2026-10'));assert.ok(queried.includes('2026-08'));assert.equal(new Set(queried).size,queried.length);
});
test('queued payroll saves retain their originating uid and snapshot',async()=>{
  const c=context(),jobs=[],saved=[];
  c.localStorage={setItem(){}};c.fsEnqueue=fn=>{jobs.push(fn);return Promise.resolve()};
  c.fbDb={collection:()=>({doc:uid=>({set:async data=>saved.push({uid,data})})})};
  vm.runInContext(source.slice(source.indexOf('function sSAL(){'),source.indexOf('// 登入後從雲端拉回薪資')),c);
  c.SAL={base:24000};c.sSAL();c.fbUser={uid:'other'};c.SAL={base:30000};await jobs[0]();
  assert.equal(saved[0].uid,'owner-test');assert.equal(JSON.parse(saved[0].data.sal).base,24000);
});
test('private statement requires the fragment key and preserves later user deductions',async()=>{
  const {webcrypto,randomBytes,createCipheriv}=require('node:crypto');
  const c=context();
  const base=october,paid=base.slip.fixedDed-100;
  c.SAL=Payroll.attachReference(c.SAL,base);
  const reference={...base,month:'2030-02',sourceDetails:{periodOnly:true,
    fixedDeduction:{...base.sourceDetails.fixedDeduction,healthIns:700},
    nightBaseline:{version:2,source:'app-screenshot',policy:'prorated',shiftHours:12,workedDays:10,
      workedHours:100,equivalentShifts:5,nightRate:350,nightPay:1750,baseSum:base.slip.baseSum,
      otPay:base.slip.otTaxFree+base.slip.otTaxable,otHours:72}},
    slip:{...base.slip,nightPay:2000,income:base.slip.income-2100,fixedDed:paid,deduction:base.slip.deduction-100,net:base.slip.net-2000}};
  assert.equal(Payroll.slip(reference.slip).valid,true);
  const iv=randomBytes(12),secret=randomBytes(32),cipher=createCipheriv('aes-256-gcm',secret,iv);
  const bytes=Buffer.concat([iv,cipher.update(JSON.stringify(reference)),cipher.final(),cipher.getAuthTag()]);
  c.crypto=webcrypto;c.TextDecoder=TextDecoder;c.atob=atob;c.alert=()=>{};c.lang='zh';c.PAY_VIEW=null;c.setUiTab=t=>{c.tab=t};
  c.history={replaceState:()=>{c.location.hash=''}};c.location={hash:'#payroll=2030-02.'+randomBytes(32).toString('base64url')};
  c.fetch=async()=>({ok:true,arrayBuffer:async()=>bytes});
  await c.loadPayrollReference();assert.equal(c.SAL.monthly['2030-02'],undefined);
  c.location.hash='#payroll=2030-02.'+secret.toString('base64url');
  await c.loadPayrollReference();assert.equal(c.tab,'pay');assert.equal(c.location.hash,'');
  assert.equal(c.SAL.monthly['2030-02'].slip.net,base.slip.net-2000);assert.equal(c.SAL.referenceOwnerUid,'owner-test');
  assert.equal(Payroll.automaticNightCalibration(c.SAL,'2030-02').rate,400);
  assert.equal(Payroll.monthSalary(c.SAL,'2030-01').healthIns,800);
  assert.equal(Payroll.monthSalary(c.SAL,'2030-03').healthIns,700);
  c.SAL.wageHistory.push({source:'user-change',effectiveFrom:'2030-03-01',healthIns:1222});
  assert.equal(Payroll.monthSalary(c.SAL,'2030-03').healthIns,1222);
});

test('an account switch while the private file is downloading cannot attach it to the wrong user',async()=>{
  const {webcrypto,randomBytes,createCipheriv}=require('node:crypto');const c=context();
  const iv=randomBytes(12),secret=randomBytes(32),cipher=createCipheriv('aes-256-gcm',secret,iv);
  const bytes=Buffer.concat([iv,cipher.update(JSON.stringify({...september,month:'2030-02',sourceDetails:{periodOnly:true}})),cipher.final(),cipher.getAuthTag()]);
  Object.assign(c,{crypto:webcrypto,TextDecoder,atob,alert:()=>{},lang:'zh',location:{hash:'#payroll=2030-02.'+secret.toString('base64url')},
    fetch:async()=>({ok:true,arrayBuffer:async()=>{c.fbUser={uid:'other'};return bytes}})});
  await c.loadPayrollReference();assert.equal(c.writes.length,0);assert.deepEqual(c.SAL,{monthly:{}});
});
test('returning phone retrieves the private receipt without changing local attendance or saving stale settings',async()=>{
  const c=context(),month='2026-11';
  const saved={slip:october.slip,fixedSalary:{healthIns:700},days:{old:true}};
  c.SAL.monthly[month]={days:{mine:true},proposal:500};
  Object.assign(c,{_cloudLoading:false,_authInitRequest:3,render(){},localStorage:{setItem(){}}});
  let reads=0;
  c.fbDb={collection:()=>({doc:uid=>({get:async options=>{
    reads++;assert.equal(uid,'owner-test');assert.equal(options.source,'server');
    return {exists:true,data:()=>({sal:JSON.stringify({referenceOwnerUid:uid,monthly:{[month]:saved}})})};
  }})})};
  await Promise.all([c.refreshPrivatePayroll(),c.refreshPrivatePayroll()]);
  await c.refreshPrivatePayroll();
  assert.equal(reads,1);assert.equal(c.writes.length,0);
  const row=c.SAL.monthly[month];
  assert.equal(row.slip.net,october.slip.net);assert.equal(row.fixedSalary.healthIns,700);
  assert.equal(row.days.mine,true);assert.equal(row.days.old,undefined);assert.equal(row.proposal,500);
});
test('a late private receipt read cannot cross an account switch',async()=>{
  const c=context();let finish;
  Object.assign(c,{_cloudLoading:false,_authInitRequest:2,render(){}});
  c.fbDb={collection:()=>({doc:()=>({get:()=>new Promise(resolve=>{finish=resolve})})})};
  const wait=c.refreshPrivatePayroll();c._authInitRequest++;c.fbUser={uid:'other'};
  finish({exists:true,data:()=>({sal:{referenceOwnerUid:'owner-test',monthly:{'2026-11':{slip:october.slip}}}})});
  await wait;assert.equal(c.SAL.monthly['2026-11'],undefined);
});
