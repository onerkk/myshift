'use strict';
process.env.TZ='Asia/Taipei';
// Redesigned view layer (v4/*.js) on top of the real presenters and the real action dispatcher.
// These tests pin what the redesign promised: every screen renders in both languages, every button
// points at an action the dispatcher really handles, and the information the old screens showed is still there.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {env,source,fixed}=require('./helpers/ui-env.cjs');

const V4=['icons3d','view','today','calendar','sheet','pay','more','setup','help','dialog','diorama','wxsheets','finder','salary','weather','ribbon','panels','update']; // orrery.js and board.js are WebGL only
const v4Source=name=>fs.readFileSync(path.join(__dirname,'../v4',name+'.js'),'utf8');
const dispatcher=source.slice(source.indexOf('function handle('),source.indexOf('let wxData=null',source.indexOf('function handle(')));
const ACTIONS=new Set([...dispatcher.matchAll(/case\s*["']([A-Za-z]+)["']\s*:/g)].map(m=>m[1]));

function v4env(lang='zh',setup=()=>{}){
  const c=env(lang);
  const listeners=[];
  Object.assign(c,{
    getSalaryPeriodRange:()=>({start:"2026-08-26",end:"2026-09-25"}),
    window:c,addEventListener(){},requestAnimationFrame(){},matchMedia:()=>({matches:false}),
    document:{documentElement:{hasAttribute:()=>false,toggleAttribute(){}},addEventListener:(type,fn)=>listeners.push({type,fn}),getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],body:{classList:{contains:()=>true},appendChild(){}},activeElement:null,createElement:()=>({addEventListener(){},querySelector:()=>null,remove(){}})},
    MyShiftNavigation:{pageBar:()=>'',beforeChange(){},back(){}},MyShiftAppearance:{get:()=>'auto',cycle(){},set(){}},
    experienceShiftTimeline:c.experienceShiftTimeline,
    R:{'4on2off':{c:['早','早','早','早','休','休'],h:12},'2on2off':{c:['晚','晚','休','休'],h:12}},
    EI:['class','custom','annualL','typhoon','meeting'],ADMIN_EV:['meeting'],EE:{class:'📚',custom:'📝',annualL:'🌴',typhoon:'🌀',meeting:'👥'},TYM:{},OTD:{},AL_RESET_TS:{},SAL:{},
    gsOrig:()=>c.shift,doShiftAdj(){},lunarModalBlock:()=>'<div class="alm-box">農民曆</div>',
    getLeaveTypes:()=>[{id:'sick',name:'病假',nameId:'Sakit',color:'#f66'},{id:'annual',name:'特休',nameId:'Tahunan',color:'#6cf'}],
    leaveRecordLabel:l=>l.leaveType,formatLeaveRange:()=>'08:00–12:00',hasPreciseLeaveTime:()=>true,
    getUnits:()=>['測試單位','另一單位'],unitConfigAvailable:()=>true,unitConfigStatusHtml:()=>'',fbAuthReady:true,
    uiUnitControlHtml:()=>'<section class="unit-control">unit</section>',fbBarHtml:()=>'',
    uiAtmosphereSceneHtml:()=>'<div class="atmosphere-view" data-scene-root></div>',
    studioAlertVisual:()=>'<svg></svg>',evaluateWxAlerts:()=>[],_limitText:(s,n)=>String(s).slice(0,n),
    _rainObsMeta:()=>null,_rainMm:v=>v==null?'—':String(v),_fmtTimeShort:s=>String(s).slice(11,16),_gpsPlaceText:()=>'GPS',
    tidePhaseInfo:()=>null,WeatherData:{num:v=>v===null||v===undefined||v===''?null:(Number.isFinite(Number(v))?Number(v):null)},
    SHIFT_HR:{早:[8,9,10,11,12,13,14,15,16,17,18,19],晚:[20,21,22,23,0,1,2,3,4,5,6,7]},
    WxBlend:require('../wx-blend.js'),wxWord:(code,label)=>lang==='zh'&&label?label:(lang==='zh'?c.WXZ:c.WXD)[code]||'',
    wxDetailShow:false,wxDetailDay:0,tideDetailShow:false,tideDetailDay:null,USER_PREFS:{},APP_CFG:{wxAlerts:{}},
  });
  vm.runInContext(source.slice(source.indexOf("function _geoDistKm("),source.indexOf("\n}",source.indexOf("function _geoDistKm("))+2),c);
  c._nNum=c.WeatherData.num;
  setup(c);
  // `wxData=` inside the presenters must hit the same binding the tests set.
  for(const name of V4)vm.runInContext(v4Source(name),c,{filename:'v4/'+name+'.js'});
  c.listeners=listeners;
  c.screen=tab=>{c.UI_TAB=tab;return c.rCal()};
  return c;
}
const actionsIn=html=>[...html.matchAll(/data-a="([^"]+)"/g)].map(m=>m[1]);
const weather=()=>{const hTime=[],n=48;for(let i=0;i<n;i++){const d=new Date(fixed+i*3600000);d.setMinutes(0,0,0);const p=x=>String(x).padStart(2,'0');hTime.push(`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:00`)}
  return {temp:28,code:63,source:'Open-Meteo',provider:'open-meteo',updatedAt:fixed,sourceTime:fixed,lat:23.32,lon:120.27,locationSource:'manual',place:{display:'臺南市 鹽水區'},
    hTime,hTemp:hTime.map(()=>27),hCode:hTime.map(()=>63),hPrec:hTime.map((_,i)=>i<24?70:20),hRain:hTime.map(()=>1.2),hWind:hTime.map(()=>12),hGust:hTime.map(()=>30),hHum:hTime.map(()=>80),hCloud:hTime.map(()=>90),
    hPopSource:hTime.map(()=>'cwa'),_cwaScope:'town',days:Array.from({length:7},(_,i)=>({date:'2026-09-'+(10+i),code:i?3:63,hi:31,lo:24}))}};

test('every screen renders in both languages and every button maps to a real dispatcher action',()=>{
  assert.ok(ACTIONS.size>40,'dispatcher actions were found');
  for(const lang of ['zh','id']){
    const c=v4env(lang,c=>{c.wxData=weather();c.fbUser={uid:'me',displayName:'測試',email:'t@example.invalid'}});
    for(const tab of ['today','calendar','pay','weather','more']){
      const h=c.screen(tab);
      assert.ok(h.includes('class="v4-top')&&h.includes('class="v4-nav'),lang+'/'+tab+' has the v4 header and navigation');
      assert.ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<svg[\s\S]*?<\/svg>/g,'')),lang+'/'+tab+' has no leaked placeholder: '+(h.match(/.{30}(?:undefined|NaN|\[object Object\]).{30}/)||[''])[0]);
      for(const a of actionsIn(h))assert.ok(ACTIONS.has(a),lang+'/'+tab+' uses unknown action "'+a+'"');
      assert.equal((h.match(/class="v4-nav-item[^"]*"/g)||[]).length,5);assert.equal((h.match(/aria-current="page"/g)||[]).length,1);
    }
  }
});

test('today keeps every fact the original hero showed, and the orrery gets the real shift window',()=>{
  const c=v4env('zh'),h=c.screen('today');
  const slot=h.match(/id="v4OrbitSlot"([^>]*)>/)[1];
  assert.match(slot,/data-shift="早"/);assert.match(slot,/data-work="1"/);assert.match(slot,/data-start="480"/);assert.match(slot,/data-reg="480"/);assert.match(slot,/data-ot="240"/);
  for(const text of ['早班','班次進度','08:00','20:00','正常</i> 8h','加班</i> 4h','請假','行程'])assert.ok(h.replace(/<i(?: class="ot")?><\/i>(正常|加班)/g,'$1</i>').includes(text),text);
  assert.match(h,/role="progressbar"[^>]*aria-valuenow="\d+"/);
  // the four original quick actions plus the shift finder
  const dock=h.match(/class="v4-root x-tools"[\s\S]*?<\/div>/)[0];assert.match(dock,/data-find/);
  assert.match(dock,/experienceOpenDay\('leave'\)/);assert.match(dock,/experienceOpenDay\('shift'\)/);assert.match(dock,/data-a="share"/);assert.match(dock,/data-a="stats"/);
  // seven days, first is today
  const days=[...h.matchAll(/class="v4-day [^"]*"[^>]*data-y="(\d+)" data-m="(\d+)" data-d="(\d+)"/g)];
  assert.equal(days.length,7);assert.deepEqual(days[0].slice(1).map(Number),[2026,9,10]);assert.deepEqual(days[6].slice(1).map(Number),[2026,9,16]);
  // rest day: no progress bar, says so
  c.shift='休';const rest=c.screen('today');assert.ok(rest.includes('今天休息'));assert.ok(!rest.includes('role="progressbar"'));assert.match(rest,/data-work="0"/);
  // text states use the small headline, numeric countdowns the large one
  assert.match(rest,/class="v4-count r-title text"/);assert.doesNotMatch(h,/r-title text/);
});

test('calendar grid has one button per real day, opens the right date and offers both views',()=>{
  const c=v4env('zh',c=>{c.EVS['2026-09-12']=['custom'];c.NOTES['2026-09-12']='牙醫回診';c.S.showLunar=true});
  const h=c.screen('calendar');
  const cells=[...h.matchAll(/<button type="button" class="v4-cell([^"]*)" (data-a="open" data-d="(\d+)"|data-a="openDate" data-y="(\d+)" data-m="(\d+)" data-d="(\d+)")[^>]*data-date="([^"]+)"/g)];
  const inMonth=cells.filter(m=>m[3]);
  assert.deepEqual(inMonth.map(m=>Number(m[3])),Array.from({length:30},(_,i)=>i+1));
  assert.equal(cells.length%7,0);assert.ok(cells.length>=35);
  assert.equal(cells.filter(m=>/\btoday\b/.test(m[1])).length,1);assert.equal(cells.find(m=>/\btoday\b/.test(m[1]))[7],'2026-09-10');
  for(const m of cells.filter(m=>!m[3]))assert.equal(m[7],[m[4],String(m[5]).padStart(2,'0'),String(m[6]).padStart(2,'0')].join('-'));
  assert.ok(h.includes('lun-mini'),'lunar text stays in the cells when enabled');assert.ok(h.includes('alm-strip'));
  assert.match(h,/id="calendar-view-month"[^>]*aria-pressed="true"/);assert.match(h,/id="calendar-view-agenda"[^>]*aria-pressed="false"/);
  for(const a of ['prev','next','today'])assert.ok(h.includes('data-a="'+a+'"'),a);
  assert.ok(h.includes('牙醫回診'),'own note appears in upcoming events');
  c.UI_CAL_VIEW='agenda';const agenda=c.screen('calendar');
  assert.equal((agenda.match(/class="v4-aday /g)||[]).length,30);assert.equal((agenda.match(/data-a="calendarFilter"/g)||[]).filter(Boolean).length>=9,true);
  assert.ok(!agenda.includes('class="v4-cells"'));
});

test('month and agenda show every item on a busy day, including leave hours and long notes',()=>{
  const key='2026-09-12',note='需要確認 <交接> & 班別 '.repeat(4).trim();
  const c=v4env('zh',c=>{
    c.fbUser={uid:'me'};
    c.EVS[key]=['custom','class'];c.NOTES[key]=note;c.SHIFT_OV[key]='晚';
    c.getAdminEv=k=>k===key?['meeting','health']:[];
    c.myLeave=k=>k===key?[{uid:'me',leaveType:'sick',hours:6}]:[];
    c.getLeaves=c.myLeave;c.leaveHoursDetail=l=>({regularHours:l.hours,overtimeHours:4});
    c.gh=(y,m,d)=>m===9&&d===12?'節日名稱':'';
    c.isTWOff=(y,m,d)=>m===9&&d===11;
  });
  const h=c.screen('calendar');
  const week=h.split('class="v4-cal-week"').find(part=>part.includes('aria-label="9/6 – 9/12"'));
  const button=week.match(/<button[^>]*data-date="2026-09-12"[^>]*>[\s\S]*?<\/button>/)[0];
  const expected=[c.esc(note),'本人 病假 6h','本人 未加班 4h','meeting','health','class','已調班','節日名稱','連假第 2 天，共 3 天'];
  for(const label of expected)assert.ok(button.includes(label),label);
  assert.ok(!button.includes('c-leave')&&!week.includes('v4-week-note'));
  c.UI_CAL_VIEW='agenda';
  const agenda=c.screen('calendar').match(/class="v4-aday [^"]*" data-a="open" data-d="12"[^>]*>([\s\S]*?)<\/button>/)[1];
  for(const label of expected)assert.ok(agenda.includes('>'+label+'<'),label);
});

test('adjacent-month notes open the actual date and distinguish unknown from zero people on leave',()=>{
  const c=v4env('id',c=>{
    c.fbUser={uid:'me'};c.EVS['2026-10-01']=['custom'];c.NOTES['2026-10-01']='Serah terima';
  });
  c.UI_CAL_VIEW='people';
  const h=c.screen('calendar');
  const week=h.split('class="v4-cal-week"').find(part=>part.includes('aria-label="9/27 – 10/3"'));
  assert.match(week,/data-a="openDate" data-y="2026" data-m="10" data-d="1"[^>]*Serah terima/);
  assert.ok(!week.includes('c-shift'));
  for(const [date,count] of [['2026-09-30','0'],['2026-10-01','—']]){
    const cell=week.split('data-date="'+date+'"')[1].split('</button>')[0];
    assert.ok(cell.includes('<b>'+count+'</b>'),date);
  }
});

test('date sheet keeps the form fields and anchors the leave, shift and event code depends on',()=>{
  const c=v4env('zh',c=>{c.fbUser={uid:'me'};c.S.modal={y:2026,m:9,d:10};c.S.showLunar=true;c.EVS['2026-09-10']=['custom','annualL','typhoon'];c.NOTES['2026-09-10']='備忘';c.TYD['2026-09-10']=4;c.ALD['2026-09-10']=4});
  const h=c.rMod();
  assert.match(h,/^<div class="modal-bg" data-a="close"><div class="modal-sheet /,'navigation module injects the return bar after this exact prefix');
  for(const id of ['leaveTypeSel','leaveStartSel','leaveEndSel','leaveTimePreview','leaveReasonIn','leaveSubmitBtn','day-shift-section','day-event-section','day-dialog-title','alSel','tySel','custIn'])assert.ok(h.includes('id="'+id+'"'),id);
  for(const hook of ['class="leave-entry ','class="day-brief ',"submitLeave('2026-09-10')","setLeavePreset('2026-09-10','full')","updateLeaveTimeOptions('2026-09-10')","doShiftAdj('2026-09-10','晚')",'data-a="tyw"','data-a="alh"','data-a="tyh"','experienceMoveDay(-1)','experienceChooseDay(this.value)','alm-box'])assert.ok(h.includes(hook),hook);
  for(const a of actionsIn(h))assert.ok(ACTIONS.has(a),'sheet uses unknown action "'+a+'"');
  assert.equal((h.match(/data-a="tev"/g)||[]).length,4,'personal markers only; admin markers are not offered to everyone');
  assert.equal((h.match(/data-a="tev"[^>]*aria-pressed="true"/g)||[]).length,3);
  // rest day: no leave form, a clear note instead
  c.shift='休';const rest=c.rMod();assert.ok(!rest.includes('id="leaveSubmitBtn"'));assert.ok(rest.includes('不建立請假紀錄'));
  // signed-out: no leave form at all
  c.fbUser=null;c.shift='早';assert.ok(!c.rMod().includes('id="leaveSubmitBtn"'));
});

test('weather shows the official township source, and falls back to estimated rainfall instead of a blank',()=>{
  const c=v4env('zh',c=>{c.wxData=weather();c._popSourceLabel=(s,zh)=>s==='cwa'?(c.wxData._cwaScope==='county'?'中央氣象署縣市預報':'中央氣象署鄉鎮預報'):'Open-Meteo 模式預報';c._popSourceAt=(d,i)=>d.hPopSource[i]});
  let h=c.screen('weather');
  assert.equal((h.match(/class="v4-hr[ "]/g)||[]).length,24);assert.ok(h.includes('中央氣象署鄉鎮預報'));assert.ok(h.includes('70%'));assert.ok(!h.includes('class="mm"'));
  assert.ok(h.includes('你的上班時段'),'shift hours are marked on the hourly strip');
  assert.ok(h.includes('href="radar2.html"'));assert.ok(h.includes('data-a="wxR"'));assert.ok(h.includes('openWxLocation()'));
  assert.equal((h.match(/class="v4-fday[ "]/g)||[]).length,7);
  c.wxData._cwaScope='county';assert.ok(c.screen('weather').includes('中央氣象署縣市預報'));
  // no probability anywhere: show millimetres and say so, never "0%"
  c.wxData.hPrec=c.wxData.hPrec.map(()=>null);h=c.screen('weather');
  assert.ok(h.includes('預估雨量'));assert.ok(h.includes('1.2mm'));assert.ok(!/>0%</.test(h));
  // hourly sheet for the same data
  c.wxDetailShow=true;const sheet=c.wxDetailHtml();assert.ok(sheet.startsWith('<div class="wx-detail"'));assert.ok(sheet.includes('預估 1.2 mm'));assert.equal((sheet.match(/class="v4-hrow[ "]/g)||[]).length-1,6,'18:00–23:00, the hours of that day present in the data');
  assert.equal((sheet.match(/class="x-slot[ "]/g)||[]).length,24,'one scroll stop per hour, missing hours included');assert.equal((sheet.match(/x-slot[^>]*>(?:<b[^>]*>[^<]*<\/b>)?<span><\/span><em>—<\/em>/g)||[]).length,18,'hours without a forecast stay blank instead of showing 0%');assert.ok(sheet.includes('data-dio="wx"'));
  // no data at all: an explicit empty state with a retry, not an empty page
  c.wxData=null;const empty=c.screen('weather');assert.ok(empty.includes('v4-wxempty'));assert.ok(empty.includes('data-a="wxR"'));
});

test('pay page states: not set up, estimate, and annual leave bar',()=>{
  const c=v4env('zh');let h=c.screen('pay');
  assert.ok(h.includes('$27,700'));assert.ok(h.includes('$29,000'));assert.ok(h.includes('$1,300'));
  for(const a of ['payPrev','payNext','payLatest','payCurrent','salOpen','alEdit'])assert.ok(h.includes('data-a="'+a+'"'),a);
  assert.ok(h.includes('已用 24 / 80'),'annual leave used = total − remaining');
  // 換年度前 60 天內多一列明年度；平常只有今年度
  assert.equal((h.match(/class="[^"]*v4-al[ "]/g)||[]).length,1);assert.ok(h.includes('data-ay="2025"')&&!h.includes('data-ay="2026"'));
  Object.assign(c,{TY:2026,TM:12,TD:24});h=c.MyShiftV4.annualBar();
  assert.ok(h.includes('data-ay="2026"')&&h.includes('設定明年度特休'));Object.assign(c,{TY:2026,TM:9,TD:10});
  c.estimate=null;h=c.screen('pay');assert.ok(h.includes('先設定，再掌握薪資'));assert.ok(h.includes('data-a="salOpen"'));assert.ok(!h.includes('v4-paynet'));
});

test('first-run setup and wizard keep the fields and actions the dispatcher reads',()=>{
  const c=v4env('zh',c=>{c.S.step='type'});
  let h=c.rType();
  assert.ok(h.includes('id="unitSel"'));assert.ok(h.includes('id="alTI"'),'pick reads #alTI');assert.equal((h.match(/data-a="pick" data-k="/g)||[]).length,2);
  assert.ok(h.includes('data-a="lzh"')&&h.includes('data-a="lid"'));
  c.S.step='wiz';c.S.wT=null;c.S.wS=null;c.S.wN=null;c.S.wD=null;h=c.rWiz();
  assert.ok(h.includes('data-a="wizShift" data-v="早"'));assert.ok(h.includes('data-a="wizOff"'));assert.ok(h.includes('data-a="wb"'));
  c.S.wT='w';c.S.wS='早';h=c.rWiz();assert.equal((h.match(/data-a="wwd"/g)||[]).length,2,'the harness cycle has two consecutive early days');
  for(const a of actionsIn(h))assert.ok(ACTIONS.has(a),a);
});

test('more page: role restrictions hold and the destructive reset goes through a confirmation',()=>{
  const c=v4env('zh',c=>{c.fbUser={uid:'me',displayName:'測試'}});let h=c.screen('more');
  assert.ok(!h.includes('data-a="leavesOv"'),'unit leave overview is admin only');
  for(const a of ['stats','share','help','prefs','reset','lunar','sfx','lzh','lid'])assert.ok(h.includes('data-a="'+a+'"'),a);
  assert.match(h,/data-update="check"><b>[^<]+ · v\d{3}<\/b>/,'the version can be read and touched to look for a new one');
  c.admin=true;assert.ok(c.screen('more').includes('data-a="leavesOv"'));
  // dialog.js intercepts alEdit and reset in the capture phase, before the dispatcher sees them
  const click=c.listeners.filter(l=>l.type==='click');assert.ok(click.length>=1);
  let stopped=0;const target=a=>({closest:sel=>sel.includes('"'+a+'"')?{dataset:{a},closest:()=>null}:null});
  const fire=a=>{for(const l of click)try{l.fn({target:target(a),isTrusted:false,preventDefault(){},stopImmediatePropagation(){stopped++}})}catch(_){/* the dialog itself needs a DOM */}};
  fire('reset');assert.equal(stopped,1,'reset is intercepted');fire('alEdit');assert.equal(stopped,2,'annual-leave edit is intercepted');fire('stats');assert.equal(stopped,2,'other actions pass through');
});

test('live payroll shows the roster net with or without a separate statement',()=>{
  const c=v4env();c.PAY_VIEW={y:2026,m:11};
  c.estimate.liveForecast=true;
  for(const hasSlip of [false,true]){
    Object.assign(c.estimate,{hasSlip,official:hasSlip?{net:9999}:null});
    const html=c.salaryEstHtml(2026,11);
    assert.match(html,/v4-paynet-num[^>]*>\$27,700</);
    assert.doesNotMatch(html,/privatePayImport|11 月公司薪資單尚未載入/);
  }
});

test('every page hands the chosen weather place to the scene, once per place, and shows where the background is',()=>{
  const asked=[],c=v4env('zh',c=>{c.wxData=weather();c.MyShiftVista={locate:(a,b)=>asked.push([a,b]),chip:()=>'<button data-vista-open>鹽水八角樓</button>',windowHtml:x=>'<section data-vista-window>'+x+'</section>'}});
  c.screen('calendar');assert.match(c.screen('today'),/data-vista-chip>[^/]*鹽水八角樓/);
  Object.assign(c.wxData,{lat:24.08,lon:120.54,place:{town:'彰化市'}});c.screen('pay');
  assert.deepEqual(asked.at(-1),[24.08,120.54]);assert.ok(asked.some(a=>a[0]===23.32));
});

test('a cycle that repeats the same shift lists every possible position, and the chosen one is what gets saved',()=>{
  // 早早休 早早休休: "早 day 1" exists twice. Taking the first would shift the whole roster by three days.
  const cycle=['早','早','休','早','早','休','休'],c=v4env('zh',c=>{c.S.step='wiz';c.R={mix:{c:cycle,h:8}};c.S.rt='mix';c.cyc=()=>cycle;c.rW=(sh,day)=>'first:'+day;c.rO=()=>'first'});
  Object.assign(c.S,{wT:'w',wS:'早',wN:null,wD:null});const h=c.rWiz(),pos=[...h.matchAll(/data-a="wwd" data-v="(\d)" data-pos="(\d)"/g)].map(m=>m[1]+'@'+m[2]);
  assert.deepEqual(pos,['1@0','1@3','2@1','2@4']);assert.equal(c.rW('早',1),'first:1','nothing chosen: the original resolver answers');
  const capture=c.listeners.filter(l=>l.type==='click');const btn={dataset:{pos:'3'}};capture.forEach(l=>{try{l.fn({target:{closest:q=>q==='.x-seq[data-pos]'?btn:null}})}catch(e){}});
  assert.equal(c.rW('早',1),3,'the dispatcher receives the position that was tapped');
  Object.assign(c.S,{wT:'o',wS:null,wN:'早',wD:null});assert.deepEqual([...c.rWiz().matchAll(/data-a="wod" data-v="(\d)" data-pos="(\d)"/g)].map(m=>m[1]+'@'+m[2]),['1@2','1@5','2@6']);
});

test('pay page with a slip: one verdict, effects that add up to it, and a ledger whose rows open the day',()=>{
  const slip={baseSum:24000,proposal:400,otherIncome:0,otTaxFree:1800,otTaxable:600,holidayPay:1000,nightPay:1200,fixedDed:1000,leaveDed:400,laborPensionSelf:0,income:29000,deduction:1400,net:27600,weekdayH:16,holidayH:8,sickH:8,disasterH:0,payDate:'2026-09-05'};
  const day=(d,shift,x={})=>({key:'2026-08-'+d,shift,kind:'work',worked:12,shiftHours:12,dayOtHourly:180,normalOT:4,holidayH:0,ordinaryPay:1080.2,nightUnits:shift==='晚'?1:0,nightAmount:shift==='晚'?500:0,nightRate:500,nightBasis:'shift',nightUnknown:false,daySickH:0,dayPersonalH:0,sickOrLeaveH:0,disasterHours:0,...x});
  const build=(lang,over={},record=slip)=>{const c=v4env(lang);Object.assign(c.estimate,{baseSum:24000,otPay:3000,holidayPay:0,nightPay:2000,proposal:0,otherIncome:0,fixedDed:1000,leaveDed:300,laborPensionSelf:0,hasSlip:true,official:record,notes:['sickHoursMismatch','nightEstimate'],weekdayH:24,holidayH:0,sickPayH:0,personalPayH:0,disasterH:0,workedDays:4,workedHours:40,otH:12,nightAutoCount:1,
    days:[day('01','早'),day('02','晚'),day('03','休',{worked:0,normalOT:0,ordinaryPay:0}),day('04','早',{dayOtHourly:200,sickOrLeaveH:8,daySickH:8,worked:4,normalOT:0,ordinaryPay:0}),day('05','晚',{nightUnknown:true})],...over});c.estimate.reconciliation=c.Payroll.reconcile(c.estimate,record);return c};
  const c=build('zh'),h=c.screen('pay'),money=t=>Number(t.replace(/[^\d]/g,''))*(t.includes('−')?-1:1);
  assert.ok(h.includes('公司比班表少 <b>$100</b>'));
  {const cols=h.split('<div class="v4-pay x-paycol">');assert.equal(cols.length,3);assert.ok(cols[1].includes('x-vault')&&!cols[1].includes('ds-pay-recon"')||cols[1].includes('aria-controls="ds-pay-recon"'));assert.ok(cols[2].includes('id="ds-pay-recon"')&&cols[2].includes('id="ds-pay-daily"'),'wide screens: money on the left, the comparison on the right')}
  const effects=[...h.matchAll(/<li class="(less|more)"><span><strong>([^<]+)<\/strong><b>([^<]+)<\/b>/g)].map(m=>[m[2],money(m[3]),m[1]]);
  assert.deepEqual(effects.map(e=>e.slice(0,2)),[['假日加班費',1000],['夜點費',-800],['平日加班費',-600],['提案獎金',400],['請假扣款',-100]]);
  assert.equal(effects.reduce((n,e)=>n+e[1],0),-100,'the parts add up to the verdict');assert.ok(effects.every(e=>e[2]===(e[1]<0?'less':'more')));
  // the coins: at most five columns, and the income columns add up to the income
  const coins=[...h.matchAll(/<span class="(cut)?" style="--c:[^"]+"><small>[^<]+<\/small><b>([^<]+)<\/b>/g)];assert.equal(coins.length,5);assert.equal(coins.filter(m=>!m[1]).reduce((n,m)=>n+money(m[2]),0),slip.income);
  // what the card already draws is not repeated as a sentence; what it does not draw still is
  assert.ok(!h.includes('病假紀錄與既有核對資料不同')&&h.includes('夜點暫依既有單價'));
  const rows=[...h.matchAll(/<button type="button" class="x-dy v4-s-(\w+)" data-a="openDate" data-y="2026" data-m="8" data-d="(\d)">/g)].map(m=>m[1]+m[2]);assert.deepEqual(rows,['early1','night2','early4','night5']);
  assert.match(h,/時薪 <b>\$180\.00<\/b>/);assert.match(h,/8\/4 起 時薪 <b>\$200\.00<\/b>/);assert.match(h,/病假 8h/);assert.match(h,/待核對/);assert.match(h,/另外 2 項是 0 元：其他加項、勞退自提/);
  for(const lang of ['zh','id']){const x=build(lang).screen('pay');assert.doesNotMatch(x,/undefined|NaN/);for(const a of actionsIn(x))assert.ok(ACTIONS.has(a),a)}
  const same={...slip,proposal:0,otTaxFree:3000,otTaxable:0,holidayPay:0,nightPay:2000,leaveDed:300,income:29000,deduction:1300,net:27700,weekdayH:24,holidayH:0,sickH:0};
  const ok=build('zh',{notes:[]},same).screen('pay');assert.ok(ok.includes('和薪資條完全一致'));assert.doesNotMatch(ok,/差在這|x-rc-step/);
  // a slip that is not filled in yet keeps the old field-by-field table instead of a verdict
  const half=build('zh',{},{...slip,net:null}).screen('pay');assert.doesNotMatch(half,/公司比班表|完全一致/);assert.match(half,/薪資條欄位尚未填齊|payroll-callout/);
});
test('unit card: one button per unit, only admins may pick all units, and a unit fixed by the admin cannot be changed',()=>{
  const card=(set={})=>{const c=v4env('zh');c.fbUser={uid:'me',displayName:'我'};Object.assign(c.S,{unit:'測試單位',lockedUnit:''},set.S||{});Object.assign(c,{isAdmin:()=>false,getUnits:()=>['測試單位','A<b>'],unitConfigAvailable:()=>true,unitConfigStatusHtml:()=>'STATUS'},set.c||{});const h=c.screen('more'),i=h.indexOf('x-unit');return i<0?'':h.slice(i,h.indexOf('</section>',i))},units=h=>[...h.matchAll(/data-unit="([^"]+)" aria-pressed="(true|false)"/g)].map(m=>[m[1],m[2]]);
  const h=card();assert.deepEqual(units(h),[['測試單位','true'],['A&lt;b&gt;','false']]);assert.ok(!h.includes('STATUS')&&!h.includes('A<b>'));
  assert.deepEqual(units(card({c:{isAdmin:()=>true}})).map(u=>u[0]),['__all','測試單位','A&lt;b&gt;']);
  const locked=card({S:{lockedUnit:'測試單位'}});assert.deepEqual(units(locked),[]);assert.match(locked,/測試單位<\/strong><small>由管理員指定/);
  const none=card({c:{unitConfigAvailable:()=>false,getUnits:()=>[]}});assert.deepEqual(units(none),[]);assert.ok(none.includes('STATUS'));
  assert.ok(card({S:{unit:'撤掉的單位'}}).includes('STATUS'),'a unit that no longer exists is explained');
});
test('scenes and theatre: the tiles open the panorama, follow the switches, and volumes appear only with sound on',()=>{
  const scenes=[{g:'t',k:'now',icon:'compass',zh:'現在',en:'Kini'},{g:'t',k:'day',icon:'sun',zh:'晴天',en:'Cerah'},...['cloud','fog','rain'].map(k=>({g:'w',k,icon:'wrain',zh:k,en:k}))];
  const build=(lang,set={})=>{const c=v4env(lang);c.MyShiftVista={scenes,chip:()=>'',windowHtml:()=>'',locate(){},thumb:()=>({url:"https://x/y'z.jpg",name:'<廟>'})};Object.assign(c,set);return c.screen('more')},open=h=>[...h.matchAll(/data-vista-open="([^"]+)"[^>]*?( disabled)?>/g)].map(m=>m[1]+(m[2]?'!':''));
  const h=build('zh');assert.deepEqual(open(h),['night','play','day','cloud','fog','rain'],'tonight in the tools, the rest in the theatre');assert.ok(h.includes('&lt;廟&gt;')&&!h.includes('<廟>'),'names from outside are text');assert.doesNotMatch(h,/url\('https:\/\/x\/y'z/);
  assert.deepEqual(open(build('zh',{isFxEnabled:k=>k!=='weather'})),['night','play','day!','cloud!','fog!','rain!'],'weather switched off: weather tiles rest');
  const wild={chip:()=>'',card:()=>'',paint(){},tile:k=>'<i>'+k+'</i>',hero:()=>({url:"https://x/a'b.webp",names:'<鷺>'})},w=build('zh',{MyShiftWild:wild,isFxEnabled:k=>k!=='weather'});
  assert.deepEqual([...w.matchAll(/data-wild-open data-tab="now" data-month="(\d+)"/g)].map(m=>m[1]),['4','7','10','1'],'seasons open the real records of that month');assert.ok(w.includes('&lt;鷺&gt;')&&!w.includes('<鷺>'));assert.doesNotMatch(w,/a'b\.webp/);
  const off=build('zh',{isFxMasterEnabled:()=>false,isFxEnabled:()=>false});assert.deepEqual(open(off),[]);assert.match(off,/沉浸光景<\/strong><small>已關閉，輕觸恢復/);
  const admin=build('id',{isFxAdminEnabled:()=>false});assert.match(admin,/disabled role="switch" aria-checked="false"/);assert.match(admin,/Dinonaktifkan admin/);
  assert.doesNotMatch(h,/type="range"/);const loud=build('zh',{WxSfx:{isMuted:()=>false,getVolume:()=>.3,getButtonVolume:()=>.45}});assert.equal((loud.match(/type="range"/g)||[]).length,2);assert.match(loud,/<output>30%<\/output>/);
  for(const x of [h,off,admin,loud])for(const a of actionsIn(x))assert.ok(ACTIONS.has(a),a);
});
test('Indonesian screens write the day before the month everywhere a bare date is shown',()=>{
  const wx=c=>{c.wxData=weather();c._popSourceLabel=()=>'x';c._popSourceAt=(d,i)=>d.hPopSource[i]},zh=v4env('zh',wx),id=v4env('id',wx);
  assert.equal(zh.experienceDateRange('2026-12-26','2026-12-27'),'12/26 – 12/27');assert.equal(id.experienceDateRange('2026-12-26','2026-12-27'),'26/12 – 27/12');
  assert.equal(zh.experienceDateRange('2026-12-31','2027-01-02'),'12/31 – 2027/1/2');assert.equal(id.experienceDateRange('2026-12-31','2027-01-02'),'31/12 – 2/1/2027');assert.equal(id.experienceDateRange('2026-12-26','2026-12-26'),'26/12');
  const list=c=>[...c.screen('weather').matchAll(/<span class="d"><b>[^<]*<\/b><small>(\d+)\/(\d+)<\/small>/g)].map(m=>[+m[1],+m[2]]),a=list(zh),b=list(id);
  assert.ok(a.length&&a.length===b.length);a.forEach(([m,d],i)=>assert.deepEqual(b[i],[d,m]));
  // The month is a word in the Indonesian header, so the year is written once.
  assert.match(id.screen('today'),/<b>\d{1,2} (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)<\/b><span>[A-Z][a-z]{2}<\/span>/);
});
test('pay history: newest month first, and a bigger deduction counts as less pay',()=>{
  const c=v4env('zh');c.salaryHistoryAudit=()=>({total:3,valid:2,matched:1,rows:[{month:'2026-07',valid:false,pending:false,matched:false,differences:[],hourMismatches:[]},{month:'2026-08',valid:true,pending:false,matched:false,actual:27600,estimate:27700,differences:[{key:'leaveDed',delta:-100}],hourMismatches:['sickH']},{month:'2026-09',valid:true,pending:false,matched:true,actual:28000,estimate:28000,differences:[],hourMismatches:[]}]});
  const h=c.screen('pay');assert.deepEqual([...h.matchAll(/data-pay-month="([^"]+)"/g)].map(m=>m[1]),['2026-9','2026-8','2026-7']);
  assert.match(h,/分項一致/);assert.match(h,/公司少 \$100/);assert.match(h,/請假扣款 −\$100/);assert.match(h,/時數：病假/);assert.match(h,/薪資條沒填齊/);assert.doesNotMatch(h,/undefined|NaN/);
});

test('help: every answer opens something that exists, in both languages, and search covers both',()=>{
  const c=v4env('zh'),H=c.MyShiftHelp;let n=0;
  for(const [zh,id,list] of H.items)for(const q of list){n++;assert.ok(zh&&id&&q[1]&&q[2]&&q[3]&&q[4],q[1]);const go=q[5];if(!go)continue;assert.ok(q[6]&&q[7],q[1]+' has button text');
    const [k,v]=go.split(':');if(k==='a')assert.ok(ACTIONS.has(v),go);else assert.ok(['tab','date','wx','loc','radar','glance','find','vista','theatre','night','wild','ical'].includes(k),go)}
  assert.ok(n>=20);const hit=w=>H.items.flatMap(g=>g[2]).filter(q=>H.match(q,w)).map(q=>q[1]);
  assert.ok(hit('桌布').length&&hit('夜點').length&&hit('cuti').length>1);assert.equal(hit('沒有這個詞xyz').length,0);
  for(const lang of ['zh','id']){c.lang=lang;const h=c.rHelp();for(const a of actionsIn(h))assert.ok(ACTIONS.has(a),a);assert.ok(h.includes('id="unitHelpChg"')&&h.includes('data-a="reset"')&&!/undefined/.test(h))}
});

test('leave overview: one person counts once a day, "no overtime" is not leave, and it stays admin only',()=>{
  const rows=[{uid:'a',date:'2026-09-10',hours:4,leaveType:'sick',name:'甲',unit:'A'},{uid:'a',date:'2026-09-10',hours:4,leaveType:'annual',name:'甲',unit:'A'},{uid:'b',date:'2026-09-10',hours:0,leaveType:'no_overtime',name:'乙',unit:'B'},{uid:'c',date:'2026-09-11',hours:8,leaveType:'sick',name:'丙',unit:'A'}];
  const c=v4env('zh',c=>{Object.assign(c,{admin:true,LEAVES_OV_DATA:rows,leavesOvYM:'2026-09',leavesOvLoading:false,leavesOvError:false,leavesOvUnitF:'',leavesOvTypeF:'',leavesOvSearch:'',loadLeavesOvData(){},isRegularLeave:l=>l.leaveType!=='no_overtime'})});
  vm.runInContext(v4Source('leaves'),c,{filename:'v4/leaves.js'});
  assert.equal(c.MyShiftLeaves.people(rows),2);let h=c.rLeavesOv();
  for(const text of ['9 月請假','最多人請假','全部假別','id="leavesOvListBody"','id="leavesOvSearch"','data-a="closeLeavesOv"'])assert.ok(h.includes(text),text);
  assert.equal((h.match(/class="c[ "]/g)||[]).length,30,'one column per day of September');
  const box={};c._renderLeavesOvList(box);assert.equal((box.innerHTML.match(/class="x-lvrow"/g)||[]).length,4);assert.ok(box.innerHTML.includes('1 人請假'));
  c.leavesOvUnitF='B';c._renderLeavesOvList(box);assert.equal((box.innerHTML.match(/class="x-lvrow"/g)||[]).length,1);assert.ok(box.innerHTML.includes('1 人不加班'));
  c.leavesOvLoading=true;h=c.rLeavesOv();assert.ok(h.includes('載入中'));assert.ok(!/>0<s>/.test(h),'no zero is shown before the data arrives');
  c.admin=false;assert.equal(c.rLeavesOv(),'');
});
