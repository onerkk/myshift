'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {env}=require('./helpers/ui-env.cjs');
const js=fs.readFileSync(path.join(__dirname,'../v4/calendar.js'),'utf8');

function calendar(lang='zh'){
  const c=env(lang);
  c.window=c;
  c.addEventListener=()=>{};
  const clicks=[];
  c.document={addEventListener(type,fn){if(type==='click')clicks.push(fn)}};
  c.requestAnimationFrame=()=>{};
  c.mark=key=>clicks.forEach(fn=>fn({target:{closest:selector=>selector==='.v4-month [data-mark-shift]'?{dataset:{markShift:key}}:null}}));
  c.uiQuickToolsHtml=()=>'';
  c.UI_TAB='calendar';
  c.fbUser={uid:'me'};
  vm.runInContext(js,c);
  return c;
}
test('work ring excludes adjacent days, accounts for all four shifts and avoids zero division',()=>{
  const c=calendar();
  c.S.yr=2028;c.S.mo=2;
  c.gs=(y,m,d)=>['休','早','晚','中'][d%4];
  const h=c.uiCalendarPageHtml();
  const summary=h.match(/class="v4-msum">[\s\S]+?<div class="calendar-utils"/)[0];
  assert.match(summary,/<strong>22<\/strong> 天/);
  assert.equal((summary.match(/data-mark-shift=/g)||[]).length,4);
  assert.match(summary,/aria-label="標出早班，8 天"/);
  for(const shift of ['晚班','中班','輪休'])assert.ok(summary.includes('標出'+shift+'，7 天'));
  c.gs=()=>null;
  const empty=c.uiCalendarPageHtml();
  assert.doesNotMatch(empty,/NaN|undefined|data-mark-shift/);
});
test('switching views retains shortcuts and distinguishes pending and confirmed leave counts',()=>{
  const c=calendar('id');
  c.getLeaves=key=>key==='2026-09-12'?[{uid:'foo',hours:8},{uid:'foo',hours:3}]:[];
  c.UI_CAL_VIEW='people';
  const people=c.uiCalendarPageHtml();
  assert.match(people,/id="cal-month-trigger".*Pilih bulan dan tahun/);
  assert.match(people,/id="cal-lunar-toggle" data-a="lunar" aria-pressed="false"/);
  assert.match(people,/data-a="share"/);
  assert.match(people,/class="v4-cell [^"]*with-leave"[^>]+data-date="2026-09-12"[^>]*>[\s\S]*?class="c-leave has"><b>1<\/b>/);
  assert.match(people,/class="v4-cell [^"]*unknown"[^>]+data-date="2026-10-01"[^>]*>[\s\S]*?class="c-leave"><b>—<\/b>/);
  assert.doesNotMatch(people,/data-mark-shift/);
  c.UI_CAL_VIEW='agenda';c.UI_CAL_FILTER='leave';
  const agenda=c.uiCalendarPageHtml();
  assert.equal((agenda.match(/class="v4-aday /g)||[]).length,1);
  assert.match(agenda,/data-d="12"/);
});
test('adjacent dates use local month order but always open the correct year',()=>{
  for(const lang of ['zh','id']){
    const c=calendar(lang);
    c.S.yr=2026;c.S.mo=12;
    const h=c.uiCalendarPageHtml();
    const adjacent=h.match(/<button[^>]*data-date="2027-01-01"[^>]*>[\s\S]*?<\/button>/)[0];
    assert.match(adjacent,/data-a="openDate" data-y="2027" data-m="1" data-d="1"/);
    const prev=h.match(/<button[^>]*data-date="2026-11-29"[^>]*>[\s\S]*?<\/button>/)[0];
    assert.ok(prev.includes(lang==='zh'?'<span class="c-tags">11/</span>29':'29<span class="c-tags">/11</span>'));
    assert.equal((h.match(/class="v4-cell /g)||[]).length,35);
  }
});

test('shift marking survives a data refresh, excludes spillover dates, clears on navigation',()=>{
  const c=calendar();
  c.gs=(_,m,d)=>d%3===0?'晚':'休';
  c.mark('night');
  for(let pass=0;pass<2;pass++){
    if(pass)c.EVS['2026-09-10']=['meeting'];
    const h=c.uiCalendarPageHtml();
    assert.equal((h.match(/class="v4-cell [^"]*marked/g)||[]).length,10);
    assert.doesNotMatch(h,/class="v4-cell [^"]*adj marked/);
    assert.match(h,/data-mark-shift="night" aria-pressed="true"/);
  }
  c.S.mo=10;
  assert.doesNotMatch(c.uiCalendarPageHtml(),/class="v4-cell [^"]*marked/);
});
