'use strict';
// 年度特休：每個年度（12/26～隔年 12/25）各自一份額度。用正式程式碼跑，日期由測試指定。
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const between=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return source.slice(a,b)};
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
function env(today,data={}){
  const store=new Map(),c={Date,Math,Number,String,Array,Object,Set,Promise,JSON,console,lang:'zh',TY:today[0],TM:today[1],TD:today[2],
    AL:{},ALD:{},AL_RESET_TS:{},leavesCache:{},fbUser:{uid:'me'},alerts:[],opened:[],saves:0,docs:[],
    getLeaveTypes:()=>[{id:'annual',name:'特休',nameId:'Cuti Tahunan'},{id:'sick',name:'病假'}],
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))},store,
    sCk(){},render(){},_scheduleCloudSave(){c.saves++},alert:t=>c.alerts.push(t),...data};
  c.getLT=id=>c.getLeaveTypes().find(x=>x.id===id);
  c.MyShiftV4Dialog={openAL:o=>c.opened.push(o.ay)};
  c.fbDb={collection:()=>({where:()=>({get:async()=>({forEach:fn=>c.docs.forEach(d=>fn({data:()=>d}))})})})};
  vm.createContext(c);
  vm.runInContext([between('function alYear(','function alRem('),/function alRem\(.*/.exec(source)[0],between('function annualQuotaError(','function _newLeaveSegmentId('),
    between('function _isAnnualLT(','function _isSickLT('),between('function _syncAnnualToALD(','function annualQuotaError('),between('function syncALYearLeaves(','// Keep the existing offline cache')].join('\n'),c);
  return c;
}
const leave=(date,hours,sec)=>({uid:'me',leaveType:'annual',hours,date,ts:{seconds:sec}});

test('next year can be set before 12/26 without touching this year',()=>{
  const c=env([2026,12,24],{AL:{2025:{total:70,used:0}},ALD:{'2026-03-02':70}});
  assert.match(c.annualQuotaError('2026-12-27','annual',8),/2026\/12\/26 ~ 2027\/12\/25 還沒設定/);
  c.saveAnnual(2026,80);
  assert.equal(c.annualQuotaError('2026-12-27','annual',8),'');
  assert.equal(c.alRem(),0);assert.equal(c.alRem(2026),80);assert.equal(c.AL[2025].total,70);
  same(c.ALD,{'2026-03-02':70});
  assert.match(c.annualQuotaError('2026-12-25','annual',8),/特休餘額 0 h/,'12/25 還是扣今年度');
});
test('the year change on 12/26 keeps the old year and never copies its hours forward',()=>{
  const old={AL:{2025:{total:70,used:0}},ALD:{'2026-03-02':70}};
  let c=env([2026,12,26],structuredClone(old));
  assert.equal(c.curALY(),2026);assert.equal(c.getAL().total,0);assert.equal(c.alRem(),0);
  same(c.AL,old.AL);assert.equal(c.saves,0,'只是看餘額不可以改資料');
  c=env([2026,12,26],{AL:{2025:{total:70},2026:{total:80}},ALD:{'2026-03-02':70,'2026-12-27':8}});
  assert.equal(c.alRem(),72,'先排好的假在換年度後照樣算');assert.equal(c.alRem(2025),0);
});
test('a quota filled in for next year is not taken as this year',()=>{
  const c=env([2026,12,24],{AL:{2026:{total:80}}});
  assert.equal(c.getAL().total,0);assert.equal(c.getAL(2026).total,80);same(c.AL,{2026:{total:80}});
});
test('changing the total keeps booked hours; only an explicit restart clears them, and only for that year',()=>{
  const c=env([2026,12,24],{AL:{2025:{total:70}},ALD:{'2026-03-02':16,'2026-12-27':8}});
  c.saveAnnual(2025,80);assert.equal(c.alUsed(),16);assert.equal(c.alRem(),64);
  c.saveAnnual(2025,80,true);assert.equal(c.alRem(),80);same(c.ALD,{'2026-12-27':8});
  assert.ok(c.AL[2025].resetAt>0,'重新起算的時間要跟著帳號同步');assert.equal(c.AL[2026],undefined);
});
test('hours cleared by a restart stay cleared on another phone that only has the synced quota',async()=>{
  const reset=Date.UTC(2026,5,1),before=reset/1000-86400,after=reset/1000+86400;
  const c=env([2026,12,24],{AL:{2025:{total:80,resetAt:reset}},docs:[leave('2026-03-02',8,before),leave('2026-07-02',8,after),leave('2026-12-28',4,after)]});
  await c.syncALYearLeaves();
  same(c.ALD,{'2026-07-02':8,'2026-12-28':4});
  c.leavesCache={'2026-03-02':[leave('2026-03-02',8,before)],'2026-07-02':[leave('2026-07-02',8,after)]};
  c._syncAnnualToALD();same(c.ALD,{'2026-07-02':8,'2026-12-28':4});
  c.leavesCache['2026-03-02'].push(leave('2026-03-02',4,after));c._syncAnnualDateToALD('2026-03-02');
  assert.equal(c.ALD['2026-03-02'],4,'同一天只算重新起算以後登記的');
});
test('a restart time kept only on this phone is copied into the synced quota on the next save',()=>{
  const c=env([2026,12,24],{AL:{2025:{total:70}},AL_RESET_TS:{2025:1700000000000}});
  c.saveAnnual(2026,80);assert.equal(c.AL[2025].resetAt,1700000000000);assert.equal(c.AL[2026].resetAt,undefined);
});
test('booking in a year without a quota opens that year in the dialog; a real shortage still explains itself',()=>{
  const c=env([2026,12,24],{AL:{2025:{total:8}},ALD:{}});
  c.alertQuota('2026-12-28','annual','x');same(c.opened,[2026]);same(c.alerts,[]);
  c.alertQuota('2026-12-24','annual','不足');same(c.opened,[2026]);same(c.alerts,['不足']);
});
test('leap day and both edges belong to the right year',()=>{
  const c=env([2027,12,31]);
  assert.equal(c.alYearOf('2028-02-29'),2027);assert.equal(c.alYearOf('2027-12-25'),2026);assert.equal(c.alYearOf('2027-12-26'),2027);
});
