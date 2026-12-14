'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {indexDays,filter}=require('../v4/finder');
function schedule(start,pattern,notes={}){
  let i=0;
  return indexDays(start,dt=>{
    const shift=pattern[i]||'早',event=notes[i]||'';
    i++;
    return {shift,event,text:shift+' '+event,dt};
  });
}
test('90 civil dates include leap day and advance through New Year',()=>{
  const days=schedule(new Date(2023,11,31),'');
  assert.equal(days.length,90);
  assert.equal(days[1].dt.getFullYear(),2024);
  assert.equal(days[60].dt.getMonth(),1);
  assert.equal(days[60].dt.getDate(),29);
});
test('consecutive rest dates form a single run across months, never including a work day',()=>{
  const days=schedule(new Date(2026,11,30),'晚休休休早休晚休休');
  assert.deepEqual(filter(days,'break','').map(d=>d.streak),[3,2]);
  assert.equal(filter(days,'休','').length,6);
  assert.equal(filter(days,'晚','').length,2);
});
test('filter on the second day of a break using normalized multiword text',()=>{
  const days=schedule(new Date(2026,11,31),'休休早',{1:'ＡＢＣ 會議',2:'abc'});
  assert.equal(filter(days,'break','abc 會議')[0],days[0]);
  assert.equal(filter(days,'event','ABC').length,2);
  assert.equal(filter(days,'中','').length,0);
});
test('clip at 90 days and never classify leave on a work day as rotation rest',()=>{
  const days=schedule(new Date(2026,8,1),'早'.repeat(89)+'休休',{1:'特休 8h'});
  assert.equal(filter(days,'break','').length,0);
  assert.equal(filter(days,'event','特休').length,1);
});
