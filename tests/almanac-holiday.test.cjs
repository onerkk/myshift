'use strict';
// 農曆、節氣、台灣放假日、印尼假日、月相的回歸測試（參考值取自 sxtwl 天文演算、人事總處與 SKB 3 Menteri 公告）
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const src=fs.readFileSync(path.join(root,'app.js'),'utf8');
const engineEnd=src.indexOf('/* ===== MyShift 農民曆 UI helpers');
const em={exports:{}};new Function('module','window','globalThis',src.slice(0,engineEnd))(em,{},{});
const A=em.exports;
const a=src.indexOf('const HOL_BASE='),b=src.indexOf('function getPayDay(');
const hm={exports:{}};
new Function('module','Almanac','function hk(m,d){return String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0")}\nlet lang="id";\n'+src.slice(a,b)+'\nmodule.exports={twHolidayPlan,TW_OFF_OFFICIAL,isTWOff,getHOL,buildFest,holYear,idHolidays};')(hm,A);
const H=hm.exports;

test('農曆換算：閏月與遠年邊界', ()=>{
  const L=A.s2l(2033,12,22);assert.deepEqual([L.year,L.month,L.day,L.isLeap,L.mCn],[2033,11,1,true,'閏冬月']);
  assert.deepEqual(['1985-2-20','2057-9-28','2097-8-7'].map(s=>{const[y,m,d]=s.split('-').map(Number);const x=A.s2l(y,m,d);return [x.month,x.day];}),[[1,1],[9,1],[7,1]]);
});

test('節氣表涵蓋 1900–2100，範圍外年份的干支與生肖不再錯', ()=>{
  assert.equal(A.jieqiOn(2060,3,20),'春分');
  assert.equal(A.jieqiOn(1901,2,4),'立春');
  assert.equal(A.yearGZ(1901,1,1).gz,'庚子');
  assert.equal(A.monthGZ(1901,1,1).gz,'戊子');
  assert.ok(A.nextJieqi(2099,12,30));
});

test('台灣放假推算與 2026、2027 官方辦公日曆表完全一致', ()=>{
  for(const y of [2026,2027])assert.deepEqual([...H.twHolidayPlan(y).off].sort(),[...H.TW_OFF_OFFICIAL[y]].sort());
  assert.ok(H.isTWOff(2027,2,10)&&H.isTWOff(2027,4,6)&&H.isTWOff(2027,12,31));
  assert.ok(!H.isTWOff(2027,4,2));
});

test('推算年份：兒童節與清明同日、春節逢週末補假', ()=>{
  assert.ok(H.isTWOff(2028,4,3)&&H.isTWOff(2029,4,3));
  assert.ok(H.isTWOff(2029,2,16));
  assert.ok(H.isTWOff(2030,2,6)&&H.isTWOff(2030,2,7)&&H.isTWOff(2030,4,5));
  assert.ok(!H.isTWOff(2031,9,25));
  assert.equal(H.holYear(2030)['02-07'].zh,'春節(補假)');
});

test('印尼假日依年份（SKB 公告＋推算）', ()=>{
  const y27=H.idHolidays(2027);
  assert.equal(y27['03-10'].id,'Idul Fitri');assert.equal(y27['05-20'].id,'Waisak');assert.equal(y27['03-26'].id,'Wafat Yesus Kristus');assert.equal(y27['02-06'].id,'Imlek');
  assert.equal(H.idHolidays(2026)['03-31'],undefined);
  assert.equal(H.idHolidays(2028)['04-14'].id,'Wafat Yesus Kristus');
});

test('農曆節慶：元宵、尾牙、除夕由引擎推算', ()=>{
  const f=H.buildFest(2027);
  assert.equal(f['02-20'].zh,'🏮 元宵節');assert.equal(f['01-23'].zh,'尾牙');assert.equal(f['02-05'].zh,'除夕');
});

test('月相以真實朔望時刻計算', ()=>{
  const ne=fs.readFileSync(path.join(root,'nature-effects.js'),'utf8');
  const root2={};new Function('window','self','globalThis','document',ne)(root2,root2,root2,undefined);
  const mp=root2.NatureEffects.moonPhase;
  const nm=Date.UTC(2027,0,7,20,24,19),fm=Date.UTC(2027,0,22,12,17,18);
  assert.ok(mp(nm+120e3)<.001||mp(nm+120e3)>.999);
  assert.ok(Math.abs(mp(fm)-.5)<.03);
});
