/* My Shift 440 — 班表頁：立體班表台＋當日艙。
   原則：月曆負責「一眼看懂整個月」（班別、出勤、有什麼事），當日艙負責「把選到的那一天用大字講完整」。
   點一下選日期、再點一次開明細；按住滑過日期可連續預覽；左右滑換月。長按彈出小卡的舊做法已移除。
   資料全部來自 calendarDayInfo / calendarHolidayRuns / experienceMonthDates 等既有函式，這裡只重寫畫面與操作。
   動作（data-a）與原版相同：prev / next / today / open / openDate / calendarView / calendarFilter / calendarReload / almToday。 */
(function(){
'use strict';
const SK={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>SK[s]||'none';
const TONES=['meeting','health','pay','annual','personal','holiday','adjusted'];
const tone=x=>TONES.includes(x)?x:'own';
const ui=typeof UI3D!=='undefined'?UI3D:null;
const ico=(name,size,cls)=>ui?ui.icon(name,size,cls):'';
const two=n=>String(n).padStart(2,'0');
const split=key=>key.split('-').map(Number);
const plus=(y,m,d,n)=>{const t=new Date(y,m-1,d+n);return [t.getFullYear(),t.getMonth()+1,t.getDate()]};
const weekday=(y,m,d)=>(lang==='zh'?'週':'')+t('wk')[new Date(y,m-1,d).getDay()];
const shortDate=(m,d)=>lang==='zh'?m+'/'+d:d+'/'+m;

/* Everything a date carries, in one order, each with its own object. Used by the cells, the day stage and both lists. */
function itemsOf(day){
  const zh=lang==='zh',out=[];
  const holiday=[day.publicOff?(zh?'國定假日':'Libur nasional'):'',day.holiday].filter(Boolean).join(' · ');
  for(const e of day.events)out.push({icon:ui?ui.event(e):'',tone:tone(e.tone),label:e.label,rank:e.own?0:({meeting:1,health:2,typhoon:3,annualL:0,custom:5,class:6,biztrip:7,pay:8,bonus:9})[e.id]??6});
  if(holiday)out.push({icon:ui?ui.holiday(day.holiday):'',tone:'holiday',label:holiday,rank:day.publicOff?4:10});
  if(day.adjusted)out.push({icon:'swap',tone:'adjusted',label:zh?'已調班':'Shift diubah',rank:7.5});
  if(day.breakLabel)out.push({icon:'',tone:'holiday',label:day.breakLabel,rank:11});
  return out.sort((a,b)=>a.rank-b.rank);
}
// The modelled object replaces the emoji that some holiday names start with.
const plain=s=>String(s).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu,'');
const chip=(x,size=20)=>`<span class="v4-chip tone-${x.tone}">${x.icon?ico(x.icon,size):''}<span>${esc(x.icon&&ui?plain(x.label):x.label)}</span></span>`;
const chipsHtml=day=>itemsOf(day).map(x=>chip(x)).join('');

window.MyShiftDay={items:itemsOf,objects:day=>cellObjects(day),chip:x=>chip(x),chips:day=>chipsHtml(day)};

/* Position inside an unbroken run of the same shift, e.g. third of four nights. */
function runOf(y,m,d){
  const s=gs(y,m,d);if(!s)return null;
  let before=0,after=0;
  while(before<14&&gs(...plus(y,m,d,-before-1))===s)before++;
  while(after<14&&gs(...plus(y,m,d,after+1))===s)after++;
  return {i:before+1,n:before+after+1};
}
/* Forecast for one date; rain is taken from the hours actually worked, across midnight. */
function forecastOf(day,rule){
  if(typeof wxData==='undefined'||!wxData||!Array.isArray(wxData.days)||_wxStale())return null;
  const f=wxData.days.find(x=>x.date===day.key);if(!f)return null;
  const from=new Date(day.y,day.m-1,day.d,0,rule&&rule.isWork?rule.startMinute:0).getTime(),to=from+(rule&&rule.isWork?rule.shiftHours:24)*36e5;
  let pop=null,min=null,max=null;(wxData.hTime||[]).forEach((stamp,i)=>{const ms=Date.parse(stamp),v=_normalPop(wxData.hPrec?.[i]),t=Number(wxData.hTemp?.[i]??NaN);if(ms<from||ms>=to)return;
    if(v!==null)pop=Math.max(pop??0,v);if(Number.isFinite(t)&&ms>Date.now()-36e5){min=Math.min(min??t,t);max=Math.max(max??t,t)}}); // cold and heat: only the hours still ahead
  return {code:f.code,hi:f.hi,lo:f.lo,pop,min,max};
}
/* The weather each block shows. Coming days take that day's forecast, today takes what is measured now, so the board answers
   "what is it like, and what is coming" without opening anything. Wind and rain amounts come from the hourly series. */
let hoursFor=null,hoursMap=null;
function hoursOf(key){
  if(hoursFor!==wxData){hoursFor=wxData;hoursMap=new Map();(wxData.hTime||[]).forEach((stamp,i)=>{
    const k=String(stamp).slice(0,10),h=hoursMap.get(k)||{wind:0,gust:0,dir:null,rain:0},w=Number(wxData.hWind?.[i])||0;
    if(w>=h.wind){h.wind=w;h.dir=wxData.hWindDir?.[i]??h.dir}h.gust=Math.max(h.gust,Number(wxData.hGust?.[i])||0);h.rain+=Number(wxData.hRain?.[i])||0;hoursMap.set(k,h)})}
  return hoursMap.get(key)||{};
}
function blockWeather(day){
  if(typeof wxData==='undefined'||!wxData||!Array.isArray(wxData.days)||_wxStale()||typeof NatureEffects==='undefined'||!NatureEffects.dayScene)return null;
  const zh=lang==='zh',names=zh?WXZ:WXD,f=wxData.days.find(x=>x.date===day.key);
  if(day.today){
    const v=_wxCurrentView(wxData);if(!v||v.code===null||v.code===undefined)return null;
    // The page behind counts 34° as hot right now; the block follows it (dayScene starts at a daily high of 36°).
    const night=!!ui?.nightAt?.(Date.now()),scene=NatureEffects.dayScene({code:v.code,lo:v.temp,hi:v.temp+2,wind:v.wind,gust:v.gust,dir:v.windDirection,night});
    return scene&&{...scene,code:v.code,night,label:(zh?'現在 ':'Sekarang ')+(names[v.code]||'')+(Number.isFinite(v.temp)?` ${Math.round(v.temp)}°`:'')};
  }
  if(!f)return null;
  const scene=NatureEffects.dayScene({code:f.code,lo:f.lo,hi:f.hi,...hoursOf(day.key)});
  return scene&&{...scene,code:f.code,night:false,label:(zh?'天氣 ':'Cuaca ')+(zh&&f.label||names[f.code]||'')+` ${f.lo}–${f.hi}°`+(scene.cold>1?(zh?'，寒冷':', dingin'):scene.heat?(zh?'，高溫':', panas'):scene.wind?(zh?'，風大':', angin kencang'):'')};
}

const head=(icon,title,sub,right)=>`<div class="v4-sec-head"><span class="sec-obj">${ico(icon,40)}</span><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${right||''}</div>`;

window.studioCalendarLegendHtml=function(){
  const zh=lang==='zh',items=[['today',zh?'今天':'Hari ini'],['early',zh?'早班':'Pagi'],['night',zh?'晚班':'Malam'],['mid',zh?'中班':'Siang'],['off',zh?'輪班休假':'Libur shift'],['weekend',zh?'週六／日':'Akhir pekan'],['holiday',zh?'國定假日':'Libur nasional'],['break',zh?'連假':'Libur panjang']];
  return `<div class="v4-legend" aria-label="${zh?'班別與日期圖例':'Legenda shift dan tanggal'}">${items.map(([k,l])=>`<span class="lg-${k}"><i></i>${l}</span>`).join('')}</div>`;
};

// Local view state survives weather refreshes, and never changes shift or payroll data.
let markedShift='',markedMonth='',chosen='',chosenPage='',chosenOn='',pastPage='';
const pageOf=(y,m)=>y+'-'+two(m);
function choose(gridDays,y,m){
  const page=pageOf(y,m),today=ek(TY,TM,TD);
  // An app left open overnight must greet the reader with the new day, not with yesterday's choice.
  if(chosenOn!==today){chosen='';chosenOn=today}
  if(chosen&&(chosen.startsWith(page+'-')||chosenPage===page&&gridDays.some(d=>d.key===chosen))){chosenPage=page;return chosen}
  chosenPage=page;chosen=y===TY&&m===TM?today:ek(y,m,1);return chosen;
}

window.uiMonthSummaryHtml=function(st,workDays){
  const zh=lang==='zh',canMark=UI_CAL_VIEW==='month';
  const defs=[['早',zh?'早班':'Pagi'],['晚',zh?'晚班':'Malam'],...(st['中']?[['中',zh?'中班':'Siang']]:[]),['休',zh?'輪休':'Libur']];
  const counts=defs.map(([key,label])=>{
    const count=st[key]||0,content=`<i></i><span>${label}</span><strong>${count}</strong>`;
    if(!canMark||!count)return `<div class="v4-s-${sk(key)}">${content}</div>`;
    return `<button type="button" class="v4-s-${sk(key)}" id="cal-mark-${sk(key)}" data-mark-shift="${sk(key)}" aria-pressed="${markedShift===sk(key)}" aria-label="${zh?`標出${label}，${count} 天`:`Tandai ${label}, ${count} hari`}">${content}</button>`;
  }).join('');
  return `<div class="v4-msum"><h2 class="sr">${zh?'出勤':'Kerja'} <strong>${workDays}</strong> ${zh?'天':'hari'}</h2><div class="v4-msum-grid" style="--n:${defs.length}">${counts}</div></div>`;
};

/* 休假雷達：下一段輪休＋本月連假，並直接算出連假和你的輪休重疊幾天。 */
window.uiCalendarRestPlanHtml=function(y,m){
  const zh=lang==='zh',past=y<TY||y===TY&&m<TM,startDay=y===TY&&m===TM?TD:1,run=experienceRestRun(y,m,startDay),rows=[];
  if(run){
    const wait=Math.round((new Date(run.y,run.m-1,run.d)-new Date(TY,TM-1,TD))/864e5);
    const sub=past||wait<0?(zh?'依你的實際輪班':'Mengikuti shift Anda'):wait===0?(zh?'今天就在休假中':'Sedang libur hari ini'):(zh?`再 ${wait} 天，依你的實際輪班`:`${wait} hari lagi, sesuai shift Anda`);
    rows.push(`<button type="button" class="rest-row v4-s-off" data-a="openDate" data-y="${run.y}" data-m="${run.m}" data-d="${run.d}">${ico('mug',44)}<span><small>${zh?(past?'當月輪班休假':'下一段輪班休假'):(past?'Libur shift bulan ini':'Libur shift berikutnya')}</small><strong>${experienceDateRange(run.start,run.end)}</strong><em>${sub}</em></span><b>${run.count}${run.capped?'+':''}<small>${zh?'天':'hari'}</small></b></button>`);
  }
  for(const br of calendarHolidayRuns(y,m)){
    const [yy,mm,dd]=split(br.start),[,em,ed]=split(br.end),mine=br.dates.filter(k=>gs(...split(k))==='休').length;
    const overlap=mine===br.length?(zh?'整段你都輪休':'Semua hari Anda libur'):mine?(zh?`其中 ${mine} 天你也輪休`:`${mine} hari Anda juga libur`):(zh?'你的班表照常出勤':'Shift Anda tetap bekerja');
    rows.push(`<button type="button" class="rest-row brk" data-a="openDate" data-y="${yy}" data-m="${mm}" data-d="${dd}" aria-label="${esc(`${mm}/${dd} – ${em}/${ed}, ${br.length} ${zh?'天連假':'hari libur'}, ${overlap}`)}">${ico(ui?ui.holiday(br.names[0]||''):'',44)}<span><small>${br.names.length?esc(plain(br.names.join('・'))):(zh?'週末連休':'Akhir pekan panjang')}</small><strong>${shortDate(mm,dd)} ${t('wk')[new Date(yy,mm-1,dd).getDay()]} → ${shortDate(em,ed)} ${t('wk')[new Date(...split(br.end).map((v,i)=>i===1?v-1:v)).getDay()]}</strong><em>${overlap}</em></span><b>${br.length}<small>${zh?'天連假':'hari'}</small></b></button>`);
  }
  return rows.length?`<div class="v4-root v4-slab v4-rests">${head('annual',zh?'休假與連假':'Libur Anda',zh?'輪班休假與國定連假分開計算':'Libur shift dan libur nasional dihitung terpisah')}<div class="rest-rows">${rows.join('')}</div></div>`:'';
};
window.calendarHighlightsHtml=function(days){
  const zh=lang==='zh',month=days[0].key.slice(0,7),known=adminEvState.months.includes(month);
  return `<div class="v4-root v4-hl">${['meeting','health'].map(type=>{
    const found=days.filter(day=>day.events.some(e=>e.id===type)),next=found.filter(day=>day.key>=ek(TY,TM,TD)),shown=(next.length?next:found).slice(0,2);
    const dates=shown.map(day=>shortDate(day.m,day.d)).join('、');
    const done=found.length&&!next.length&&month<=ek(TY,TM,TD).slice(0,7);
    return `<button class="v4-hl-tile tone-${type}" data-a="calendarFilter" data-filter="${type}">${ico(type,46)}<span>${type==='meeting'?(zh?'班股會議':'Rapat regu'):(zh?'健康檢查':'Pemeriksaan')}</span><strong${dates?'':' class="none"'}>${dates||(!known?(zh?'待同步':'Menunggu'):(zh?'未安排':'Belum ada'))}</strong><small>${found.length?(done?(zh?'本月已結束':'Sudah selesai'):(zh?`本月 ${found.length} 天`:`${found.length} hari bulan ini`)):(zh?'點此查看日期':'Lihat tanggal')}</small></button>`;
  }).join('')}</div>`;
};
window.calendarDataNoticeHtml=function(y,m){
  const zh=lang==='zh',status=calendarLeaveStatus(y,m),ym=ek(y,m,1).slice(0,7);
  const adminKnown=adminEvState.months.includes(ym),adminPending=adminEvState.loading||!adminKnown;
  if(status.state==='ready'&&!adminPending&&!adminEvState.error)return '';
  const messages=status.state==='ready'?[]:[calendarLeaveStatusText(status)];
  if(adminEvState.error)messages.push(zh?'會議／體檢更新失敗':'Gagal memperbarui rapat/medis');
  else if(adminPending)messages.push(zh?'單位事項同步中':'Memuat agenda unit');
  const retry=status.state==='error'||adminEvState.error,busy=!retry&&(adminPending||status.state==='loading'||status.state==='pending');
  return `<div class="v4-datanote${retry?' err':busy?' busy':''}" role="status"><i></i><span>${esc(messages.join(' · '))}</span>${retry?`<button data-a="calendarReload">${zh?'重試':'Coba lagi'}</button>`:''}</div>`;
};

/* 本月大事：節日、單位公告、個人事項、調班與請假動態合成一條時間軸；預設只看還沒過的。 */
function monthTimelineHtml(days){
  const zh=lang==='zh',page=days[0].key.slice(0,7),today=ek(TY,TM,TD),busy=days.filter(day=>itemsOf(day).some(x=>x.rank<11)||day.leaveCount>0);
  const current=page===today.slice(0,7),older=current?busy.filter(day=>day.key<today):[],open=pastPage===page,list=current&&!open?busy.filter(day=>day.key>=today):busy;
  const row=day=>`<button type="button" class="tl-row v4-s-${sk(day.shift)}${day.key<today?' past':''}${day.today?' today':''}" data-a="open" data-d="${day.d}"><span class="tl-date"><b>${day.d}</b><small>${day.today?(zh?'今天':'Kini'):weekday(day.y,day.m,day.d)}</small></span><span class="tl-body"><em>${esc(studioShiftLabel(day.shift))}</em>${itemsOf(day).filter(x=>x.rank<11).map(x=>chip(x)).join('')}${day.leaveCount>0?chip({icon:'people',tone:'own',label:calendarLeaveLabel(day)}):''}</span>${uiIcon('chevron',15)}</button>`;
  return `<div class="v4-root v4-slab v4-timeline">${head('cal',zh?'本月大事':'Agenda bulan ini',zh?'節日、會議、請假、備註':'Perayaan, rapat, cuti, catatan',older.length?`<button type="button" class="tl-toggle" data-past="${page}" aria-pressed="${open}">${open?(zh?'只看接下來':'Mendatang'):(zh?`含已過 ${older.length} 天`:`+${older.length} lewat`)}</button>`:'')}<div class="tl-rows">${list.map(row).join('')||`<p class="v4-empty">${zh?'接下來沒有登記的事項。':'Tidak ada agenda berikutnya.'}</p>`}</div><p class="v4-note">${zh?'節日不一定放假，當日出勤仍依你的班別。':'Perayaan belum tentu hari libur; tetap ikuti shift Anda.'}</p></div>`;
}

window.calendarAgendaHtml=function(days){
  const zh=lang==='zh',filter=UI_CAL_FILTER,filters=[['all',zh?'全部':'Semua','cal'],['meeting',zh?'會議':'Rapat','meeting'],['health',zh?'體檢':'Medis','health'],['leave',zh?'有請假':'Cuti','people'],['mine',zh?'本人請假':'Cuti saya','leave'],['holiday',zh?'節日':'Perayaan','lantern'],['rest',zh?'輪班休':'Libur shift','mug'],['adjusted',zh?'調班':'Shift diubah','swap'],['personal',zh?'個人事項':'Pribadi','note']];
  const matches=day=>filter==='all'||(filter==='leave'?day.leaveCount>0:filter==='mine'?day.events.some(e=>e.own||e.id==='annualL'):filter==='holiday'?!!day.holiday:filter==='rest'?day.shift==='休':filter==='adjusted'?day.adjusted:filter==='personal'?day.events.some(e=>!['meeting','health','pay','bonus'].includes(e.id)):day.events.some(e=>e.id===filter));
  const shown=days.filter(matches),unavailable=(filter==='leave'&&!days[0].status.known)||(['meeting','health'].includes(filter)&&!adminEvState.months.includes(days[0].key.slice(0,7)));
  return `<div class="v4-filters" role="group" aria-label="${zh?'篩選每日事項':'Filter agenda'}">${filters.map(([v,label,icon])=>`<button id="agenda-filter-${v}" data-a="calendarFilter" data-filter="${v}" aria-pressed="${filter===v}">${ico(icon,20)}${label}</button>`).join('')}</div><div class="v4-agenda-head"><h3>${zh?'每日事項':'Agenda harian'}</h3><span>${zh?`${shown.length} 天`:`${shown.length} hari`}</span></div><div class="v4-adays">${shown.map(day=>{
    const rule=getShiftWorkRule(day.y,day.m,day.d),fc=forecastOf(day,rule);
    return `<button class="v4-aday v4-s-${sk(day.shift)}${day.today?' today':''}" data-a="open" data-d="${day.d}" aria-current="${day.today?'date':'false'}"><span class="v4-aday-date"><strong>${day.d}</strong><small>${day.today?(zh?'今天':'Hari ini'):weekday(day.y,day.m,day.d)}</small></span><span class="v4-aday-body"><span class="v4-aday-head">${ico(ui?ui.shift(day.shift):'',26)}<b>${studioShiftLabel(day.shift)}</b>${rule.isWork?`<small>${esc(studioShiftTime(rule).range)}</small>`:''}${day.leaveCount===null?`<span>${zh?'請假 —':'Cuti —'}</span>`:day.leaveCount>0?`<span class="has">${ico('people',19)}${esc(calendarLeaveLabel(day))}</span>`:''}</span>${S.showLunar?lunarCellText(day.y,day.m,day.d):''}<span class="v4-chips">${fc?`<span class="v4-chip tone-wx">${ico(ui?ui.weather(fc.code):'',20)}<span>${fc.lo}–${fc.hi}°${fc.pop!==null?' · '+Math.round(fc.pop)+'%':''}</span></span>`:''}${chipsHtml(day)||(fc?'':`<span class="v4-none">${zh?'無其他事項':'Tidak ada agenda lain'}</span>`)}</span></span>${uiIcon('chevron',14)}</button>`;
  }).join('')||`<div class="v4-empty box"><strong>${unavailable?(zh?'資料尚未取得':'Data belum tersedia'):(zh?'目前沒有符合的日期':'Belum ada tanggal yang sesuai')}</strong><p>${filter==='leave'&&!days[0].status.known?esc(calendarLeaveStatusText(days[0].status)):(zh?'可切換「全部」查看完整班表。':'Pilih Semua untuk jadwal lengkap.')}</p></div>`}</div>`;
};

function monthDateAction(day){
  return day.inMonth?`data-a="open" data-d="${day.d}"`:`data-a="openDate" data-y="${day.y}" data-m="${day.m}" data-d="${day.d}"`;
}
/* At most two objects per block. More than two shows the first and a count; the day stage lists them all. */
function cellObjects(day){
  const seen=new Set(),list=itemsOf(day).filter(x=>x.icon&&!seen.has(x.icon)&&seen.add(x.icon));
  if(!list.length)return '';
  const room=lang==='zh'?2:1,show=list.length>room?list.slice(0,1):list; // Indonesian shift names need the second corner
  return `<span class="c-ico n${show.length}${list.length>room?' more':''}">${show.map(x=>ico(x.icon,19)).join('')}${list.length>room?`<b>+${list.length-1}</b>`:''}</span>`;
}
// Without the weather windows (no WebGL2) each block carries the small weather object instead.
const panes=()=>typeof MyShiftBoard!=='undefined'&&!!MyShiftBoard.state?.().windows;
function calendarWeekHtml(week,pick){
  const zh=lang==='zh',cells=[],people=UI_CAL_VIEW==='people';
  for(const [i,day] of week.entries()){
    const {y,m,d,shift,today,inMonth}=day;
    const dow=new Date(y,m-1,d).getDay(),weekend=dow===0||dow===6;
    const action=monthDateAction(day),hasNotes=day.events.length||day.adjusted||day.holiday||day.publicOff||day.breakLabel;
    const lunar=S.showLunar?lunarCellText(y,m,d):'',wx=people?null:blockWeather(day);
    const fullShift=shift==='休'?(zh?'輪班休假':'Libur shift'):studioShiftLabel(shift);
    const shortShift=!shift?'—':zh?shift:shift==='休'?'Libur':uiShiftShort(shift);
    const aria=[`${y}/${m}/${d}`,weekday(y,m,d),today?(zh?'今天':'Hari ini'):'',fullShift,
      day.publicOff?(zh?'國定假日':'Libur nasional'):'',day.holiday,...day.events.map(e=>e.label),
      day.adjusted?(zh?'已調班':'Shift diubah'):'',calendarLeaveLabel(day),day.breakLabel,wx?wx.label:''].filter(Boolean).join(', ');
    const classes=['v4-cell','v4-s-'+sk(shift),inMonth?'':'adj',inMonth&&markedShift===sk(shift)?'marked':'',today?'today':'',day.key===pick?'sel':'',weekend?'we':'',day.publicOff?'hol':'',day.breakLabel?'brk':'',hasNotes?'has-notes':''].filter(Boolean).join(' ');
    const ribbon=!people&&shift?' '+[week[i-1]?.shift===shift?'joins-prev':'',week[i+1]?.shift===shift?'joins-next':'','shift-run'].filter(Boolean).join(' '):'';
    const annotated=!inMonth&&(d===1||dow===0);
    const number=!annotated?d:zh?`<span class="c-tags">${m}/</span>${d}`:`${d}<span class="c-tags">/${m}</span>`;
    const countState=!people?'':day.leaveCount===null?' unknown':day.leaveCount>0?' with-leave':'';
    cells.push(`<button type="button" class="${classes}${ribbon}${countState}" ${action} aria-current="${today?'date':'false'}" aria-label="${esc(aria)}"${lunar?` aria-describedby="cal-lunar-${day.key}"`:''} id="cal-date-${day.key}" data-date="${day.key}" data-month-offset="${day.monthOffset}"${wx?` data-wx="${wx.kind}" data-wxp="${wx.v.join(',')}"`:''}>
      <b class="c-num${annotated?' dated':''}">${number}</b>${people?`<span class="c-leave${day.leaveCount>0?' has':''}"><b>${day.leaveCount??'—'}</b></span>`:`<span class="c-shift">${esc(shortShift)}</span>${cellObjects(day)}`}
      ${wx&&!panes()?`<span class="c-wx">${ico(wx.cold>1&&wx.kind==='cold'?'wcold':wx.kind==='heat'?'wheat':ui?ui.weather(wx.code,wx.night):'',17)}</span>`:''}${lunar?`<span class="c-lunar" id="cal-lunar-${day.key}">${lunar}</span>`:''}
    </button>`);
  }
  const first=week[0],last=week[week.length-1],range=`${first.m}/${first.d} – ${last.m}/${last.d}`;
  return `<div class="v4-cal-week" role="group" aria-label="${range}"><div class="v4-week-dates">${cells.join('')}</div></div>`;
}
function monthGridHtml(days,pick){
  const zh=lang==='zh',weeks=[];
  for(let i=0;i<days.length;i+=7)weeks.push(calendarWeekHtml(days.slice(i,i+7),pick));
  return `<div class="v4-grid"><div class="v4-wk" aria-label="${zh?'星期':'Hari'}">${t('wk').map((w,i)=>`<div class="${i===0||i===6?'we':''}">${w}</div>`).join('')}</div>
    <div class="cal-board"${typeof MyShiftBoard!=='undefined'&&MyShiftBoard.ready()?' data-gl="1"':''}><div class="v4-cells">${weeks.join('')}</div></div></div>`;
}

/* 當日艙：選到的那一天，全部用看得清楚的字寫出來。 */
function dayInfo(key){
  const [y,m,d]=split(key),day={...calendarDayInfo(y,m,d),publicOff:isTWOff(y,m,d)};
  const run=calendarHolidayRuns(y,m).find(r=>r.dates.includes(key)),zh=lang==='zh';
  day.breakLabel=run?(zh?`連假第 ${run.dates.indexOf(key)+1} 天，共 ${run.length} 天`:`Libur panjang hari ${run.dates.indexOf(key)+1} dari ${run.length}`):'';
  return day;
}
function relative(y,m,d){
  const zh=lang==='zh',n=Math.round((new Date(y,m-1,d)-new Date(TY,TM-1,TD))/864e5);
  if(!n)return zh?'今天':'Hari ini';if(n===1)return zh?'明天':'Besok';if(n===-1)return zh?'昨天':'Kemarin';
  return n>0?(zh?`${n} 天後`:`${n} hari lagi`):(zh?`${-n} 天前`:`${-n} hari lalu`);
}
function dayStageHtml(key){
  const zh=lang==='zh',day=dayInfo(key),{y,m,d,shift}=day,rule=getShiftWorkRule(y,m,d),run=runOf(y,m,d),fc=forecastOf(day,rule),items=itemsOf(day),data=`data-y="${y}" data-m="${m}" data-d="${d}"`;
  if(day.leaveCount>0)items.push({icon:'people',tone:'own',label:calendarLeaveLabel(day)});
  else if(day.leaveCount===null)items.push({icon:'',tone:'none',label:zh?'請假人數待確認':'Jumlah cuti belum tersedia'});
  if(fc&&rule.isWork&&fc.pop>=40)items.unshift({icon:'umbrella',tone:'wx',label:zh?`上班時段降雨 ${Math.round(fc.pop)}%，帶雨具`:`Hujan ${Math.round(fc.pop)}% saat kerja`});
  if(fc){ // why the block carries ice or heat, in words
    const own=rule.isWork||day.today,low=own?fc.min:fc.lo,high=own?fc.max:fc.hi,at=rule.isWork?(zh?'上班時段':' saat kerja'):'',cold=low!==null&&Math.round(low)<=12,hot=high!==null&&Math.round(high)>=36;
    if(cold)items.unshift({icon:'wcold',tone:'wx',label:zh?`${at}最低 ${Math.round(low)}°，${low<=10?'很冷，穿厚一點':'注意保暖'}`:`Terendah ${Math.round(low)}°${at}, pakai baju hangat`});
    if(hot)items.unshift({icon:'wheat',tone:'wx',label:zh?`${at}最高 ${Math.round(high)}°，多喝水、少曬太陽`:`Tertinggi ${Math.round(high)}°${at}, banyak minum`});
  }
  const title=shift==='休'?(zh?'輪班休假':'Libur shift'):studioShiftLabel(shift);
  const runText=run&&run.n>1?(zh?`第 ${run.i} 天，共 ${run.n} 天`:`Hari ${run.i} dari ${run.n}`):'';
  const sub=rule.isWork?esc(studioShiftTime(rule).range):shift==='休'?(zh?'不用出勤':'Tidak bekerja'):(zh?'尚未排班':'Belum ada shift');
  const act=(id,icon,label)=>`<button type="button" data-day-act="${id}">${ico(icon,24)}<span>${label}</span></button>`;
  return `<section class="day-stage v4-s-${sk(shift)}${day.today?' today':''}" id="day-stage" data-date="${key}" aria-label="${zh?'選取日期的內容':'Detail tanggal terpilih'}">
    <div class="ds-emblem">${ui?ui.spin(ui.shift(shift)):''}</div>
    <div class="ds-copy" role="status" aria-live="polite">
      <p class="ds-when"><b>${shortDate(m,d)}</b><span>${weekday(y,m,d)}</span><em>${relative(y,m,d)}</em></p>
      <h2>${esc(title)}${runText?`<span class="ds-run" role="img" aria-label="${runText}">${run.n<=7?Array.from({length:run.n},(_,i)=>`<i class="${i+1<run.i?'done':i+1===run.i?'on':''}"></i>`).join(''):`<small>${run.i}/${run.n}</small>`}</span>`:''}</h2>
      <p class="ds-time">${sub}</p>
    </div>
    <div class="ds-side">
      <div class="ds-step"><button type="button" class="prev" data-day-step="-1" aria-label="${zh?'前一天':'Hari sebelumnya'}">${uiIcon('chevron',17)}</button><button type="button" data-day-step="1" aria-label="${zh?'後一天':'Hari berikutnya'}">${uiIcon('chevron',17)}</button></div>
      ${fc?`<button type="button" class="ds-wx" data-a="tabWeather" aria-label="${esc((zh?WXZ:WXD)[fc.code]||'')} ${fc.lo}–${fc.hi}°">${ico(ui?ui.weather(fc.code):'',30)}<span><b>${fc.hi}°</b><small>${fc.lo}°</small></span></button>`:''}
    </div>
    <div class="ds-items">${items.map(x=>chip(x,22)).join('')||`<span class="v4-none">${zh?'這天沒有其他事項':'Tidak ada agenda lain'}</span>`}</div>
    <div class="ds-acts" role="group" aria-label="${zh?'這一天的操作':'Tindakan untuk tanggal ini'}">${act('leave','leave',zh?'請假':'Cuti')}${act('shift','swap',zh?'調班':'Shift')}${act('events','note',zh?'事項':'Catat')}<button type="button" class="full" data-a="openDate" ${data}><span>${zh?'明細':'Detail'}</span>${uiIcon('chevron',15)}</button></div>
  </section>`;
}

const indoMonths=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function monthPanel(ml,isNow,summary){
  const zh=lang==='zh',y=S.yr,m=S.mo;
  const views=[['month','cal',zh?'班別':'Shift'],['people','people',zh?'人力':'Cuti'],['agenda','note',zh?'清單':'Daftar']];
  return `<div class="v4-calhead">
    <h1 aria-live="polite"><button id="cal-month-trigger" type="button" aria-haspopup="dialog" aria-label="${ml}，${zh?'選擇年月':'Pilih bulan dan tahun'}"><b>${zh?`${m}<small>月</small>`:indoMonths[m-1]}</b><span>${y}</span>${uiIcon('chevron',17)}</button></h1>
    <div class="v4-calhead-nav">
      <button type="button" class="v4-round prev" id="cal-previous" data-a="prev" aria-label="${zh?'上個月':'Bulan sebelumnya'}">${uiIcon('chevron',19)}</button>
      <button type="button" class="v4-pill${isNow?' on':''}" id="cal-current" data-a="today">${zh?'本月':'Bulan ini'}</button>
      <button type="button" class="v4-round next" id="cal-next" data-a="next" aria-label="${zh?'下個月':'Bulan berikutnya'}">${uiIcon('chevron',19)}</button>
    </div>
  </div>
  <div class="cal-bar">${summary}<div class="v4-switch" role="group" aria-label="${zh?'班表顯示方式':'Tampilan jadwal'}">
    ${views.map(([id,icon,label])=>`<button type="button" id="calendar-view-${id}" data-a="calendarView" data-view="${id}" aria-pressed="${UI_CAL_VIEW===id}">${ico(icon,22)}<span>${label}</span></button>`).join('')}
  </div></div>`;
}
function calendarUtilities(context){
  const zh=lang==='zh',compact=typeof document!=='undefined'&&!!document.documentElement?.hasAttribute?.('data-compact');
  return `<div class="v4-root cal-tools"><div class="calendar-utils" role="group" aria-label="${zh?'班表工具':'Alat jadwal'}">
    <button type="button" data-find aria-haspopup="dialog">${ico('search',38)}<span>${zh?'查班':'Cari'}</span></button>
    <button type="button" id="cal-lunar-toggle" data-a="lunar" aria-pressed="${!!S.showLunar}">${ico('lunar',38)}<span>${zh?'農曆':'Lunar'}</span></button>
    <button type="button" data-a="share">${ico('plane',38)}<span>${zh?'分享':'Bagikan'}</span></button>
    <button type="button" data-a="stats">${ico('chart',38)}<span>${zh?'統計':'Statistik'}</span></button>
    <button type="button" data-density aria-pressed="${compact}">${ico('grid',38)}<span>${zh?'精簡':'Ringkas'}</span></button>
  </div>${context?`<p>${esc(context)}</p>`:''}</div>`;
}

/* Selecting a distant month should make a single data request, not load every month in between.
   Keep the chooser outside #app so background weather updates do not reset the selected year. */
function openMonthPicker(){
  if(document.querySelector('.cal-picker'))return;
  const zh=lang==='zh',dlg=document.createElement('dialog'),lower=Math.min(S.yr,1900),upper=Math.max(S.yr,2099);
  dlg.className='cal-picker';dlg.setAttribute('aria-labelledby','cal-picker-heading');
  dlg.innerHTML=`<header><h2 id="cal-picker-heading">${zh?'選擇年月':'Pilih bulan dan tahun'}</h2>
    <button type="button" data-dismiss aria-label="${zh?'關閉':'Tutup'}">×</button></header>
    <div class="cp-year">
      <button type="button" data-step="-1" aria-label="${zh?'上一年':'Tahun sebelumnya'}">${uiIcon('chevron',18)}</button>
      <select aria-label="${zh?'年份':'Tahun'}">${Array.from({length:upper-lower+1},(_,i)=>`<option${lower+i===S.yr?' selected':''} value="${lower+i}">${lower+i}${zh?' 年':''}</option>`).join('')}</select>
      <button type="button" data-step="1" aria-label="${zh?'下一年':'Tahun berikutnya'}">${uiIcon('chevron',18)}</button>
    </div>
    <div class="cp-month">${indoMonths.map((label,i)=>`<button type="button" data-month="${i+1}">${zh?`${i+1} 月`:label}</button>`).join('')}</div>
    <button type="button" class="cp-current">${zh?'回到本月':'Bulan ini'}</button>`;
  const year=dlg.querySelector('select');
  function update(){
    const y=Number(year.value);
    dlg.querySelector('[data-step="-1"]').disabled=y===lower;
    dlg.querySelector('[data-step="1"]').disabled=y===upper;
    for(const btn of dlg.querySelectorAll('[data-month]')){
      const m=Number(btn.dataset.month);
      btn.setAttribute('aria-pressed',String(y===S.yr&&m===S.mo));
      btn.setAttribute('aria-current',y===TY&&m===TM?'date':'false');
    }
  }
  year.onchange=update;
  dlg.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn){
      if(e.target===dlg){
        const b=dlg.getBoundingClientRect();
        if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close();
      }
      return;
    }
    if(btn.dataset.step){year.value=String(Number(year.value)+Number(btn.dataset.step));update();return}
    dlg.close();
    if(btn.hasAttribute('data-dismiss')||UI_TAB!=='calendar'||S.step!=='cal')return;
    if(btn.classList.contains('cp-current')){document.getElementById('cal-current')?.click();return}
    const y=Number(year.value),m=Number(btn.dataset.month);
    if(y<lower||y>upper||!(m>=1&&m<=12)||y===S.yr&&m===S.mo)return;
    if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.beforeChange();
    slide(y*12+m>S.yr*12+S.mo?'r':'l');
    S.yr=y;S.mo=m;loadLeaves();loadAdminEv();render();
  };
  function dismiss(){if(dlg.open)dlg.close()}
  window.addEventListener('popstate',dismiss);
  dlg.addEventListener('close',()=>{
    window.removeEventListener('popstate',dismiss);dlg.remove();
    document.getElementById('cal-month-trigger')?.focus({preventScroll:true});
    document.dispatchEvent(new Event('myshift:panorama-end'));
  },{once:true});
  update();document.body.append(dlg);dlg.showModal();
  dlg.querySelector('[aria-pressed=true]')?.focus();
}

function markDates(button){
  markedShift=markedShift===button.dataset.markShift?'':button.dataset.markShift;
  markedMonth=S.yr+'-'+S.mo;
  render();
}

/* Shown once per device after the gestures changed. Reading it is never required to use the page. */
const COACH='myshift.board.hint.v1';
function coachHtml(){
  try{if(localStorage.getItem(COACH))return ''}catch{return ''}
  const zh=lang==='zh';
  return `<aside class="cal-coach" role="note">${ico('cal',46)}<p><b>${zh?'班表換新操作':'Cara baru melihat jadwal'}</b>${zh?'點日期看當天內容，再點一次開明細。按住滑過可連續預覽，左右滑換月。':'Ketuk tanggal untuk melihat isinya, ketuk lagi untuk detail. Tahan lalu geser untuk menelusuri, geser ke samping untuk ganti bulan.'}</p><button type="button" data-coach>${zh?'知道了':'Mengerti'}</button></aside>`;
}

window.uiCalendarPageHtml=function(){
  const zh=lang==='zh',y=S.yr,m=S.mo;
  const breaks=new Map();
  for(const run of calendarHolidayRuns(y,m)){
    run.dates.forEach((key,i)=>breaks.set(key,zh?`連假第 ${i+1} 天，共 ${run.length} 天`:`Libur panjang hari ${i+1} dari ${run.length}`));
  }
  const dates=experienceMonthDates(y,m),end=dates[dates.length-1];
  // In the last days of this month the coming days would fall off the board, just when they are wanted. Add the week they are in.
  if(y===TY&&m===TM&&dates.length<42&&dates.length-1-dates.findIndex(x=>x.inMonth&&x.d===TD)<5)
    for(let i=1;i<=7;i++){const [yy,mm,d]=plus(end.y,end.m,end.d,i);dates.push({y:yy,m:mm,d,inMonth:false,monthOffset:(yy-y)*12+mm-m})}
  const gridDays=dates.map(date=>{
    const day=calendarDayInfo(date.y,date.m,date.d);
    return {...day,...date,publicOff:isTWOff(day.y,day.m,day.d),breakLabel:breaks.get(day.key)||''};
  });
  const days=gridDays.filter(day=>day.inMonth),st={};days.forEach(day=>{if(day.shift)st[day.shift]=(st[day.shift]||0)+1});
  if(UI_CAL_VIEW!=='month'||markedMonth!==y+'-'+m||!Object.keys(st).some(key=>sk(key)===markedShift))markedShift='';
  const workDays=Object.entries(st).filter(([s])=>s!=='休').reduce((n,[,v])=>n+v,0);
  const ml=zh?`${y} 年 ${m} 月`:`${two(m)} / ${y}`;
  const context=[(RN[lang]&&RN[lang][S.rt])||S.rt||'',S.unit&&S.unit!=='__all'?S.unit:S.unit==='__all'?(zh?'全部單位':'Semua unit'):'',zh?`本月出勤 ${workDays} 天`:`${workDays} hari kerja`].filter(Boolean).join(' · ');
  const isNow=y===TY&&m===TM,pick=choose(gridDays,y,m),agenda=UI_CAL_VIEW==='agenda';
  return `<section class="v4-root v4-month" data-cal-mode="${UI_CAL_VIEW}" data-page="${pageOf(y,m)}" data-weeks="${gridDays.length/7}" style="--weeks:${gridDays.length/7}" aria-label="${ml}">
    ${monthPanel(ml,isNow,uiMonthSummaryHtml(st,workDays))}
    <div class="cal-content">
      ${S.showLunar?lunarTodayStrip():''}
      ${agenda?calendarAgendaHtml(days):monthGridHtml(gridDays,pick)}
      ${calendarDataNoticeHtml(y,m)}
    </div>
    ${agenda?'':dayStageHtml(pick)+coachHtml()}
  </section>`
   +calendarUtilities(context)+uiCalendarRestPlanHtml(y,m)+calendarHighlightsHtml(days)+(agenda?'':monthTimelineHtml(days));
};

/* ── 操作 ── 選日期只換當日艙，不重畫整頁；背景天氣與立體台都不中斷。 */
const board=()=>window.MyShiftBoard;
function showDay(key,dir=0){
  const stage=document.getElementById('day-stage');if(!stage||!key)return;
  const [y,m]=split(key),grid=document.getElementById('cal-date-'+key);
  if(!grid){ // stepped past the visible weeks: open that month with the date already chosen
    chosen=key;chosenPage=pageOf(y,m);
    const forward=y*12+m>S.yr*12+S.mo;slide(forward?'r':'l');
    if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.beforeChange();
    S.yr=y;S.mo=m;loadLeaves();loadAdminEv();render();return;
  }
  const before=chosen;chosen=key;chosenPage=pageOf(S.yr,S.mo);
  document.querySelectorAll('.v4-cell.sel').forEach(el=>el.classList.remove('sel'));grid.classList.add('sel');
  stage.outerHTML=dayStageHtml(key);
  const fresh=document.getElementById('day-stage');_bindActions(fresh);
  fresh.classList.add((dir||(key>before?1:-1))>0?'from-r':'from-l');
  window.UI3D?.kick(fresh.querySelector('.spin3'));
  board()?.refresh();board()?.touch(key);
}
function openDay(section){
  const key=document.getElementById('day-stage')?.dataset.date;if(!key)return;
  const [y,m,d]=split(key);
  handle({currentTarget:{dataset:{a:y===S.yr&&m===S.mo?'open':'openDate',y,m,d}}});
  requestAnimationFrame(()=>requestAnimationFrame(()=>experienceJumpDay(section)));
}
const stepDay=n=>{const key=document.getElementById('day-stage')?.dataset.date;if(key)showDay(ek(...plus(...split(key),n)),n)};

document.addEventListener('click',e=>{
  if(e.target.closest?.('#cal-month-trigger'))openMonthPicker();
  // Already on this month: the page source has not changed, so move the choice itself instead of waiting for a redraw.
  if(e.target.closest?.('#cal-current')){if(S.yr===TY&&S.mo===TM&&document.getElementById('day-stage'))showDay(ek(TY,TM,TD));else chosen=''}
  const mark=e.target.closest?.('.v4-month [data-mark-shift]');if(mark)markDates(mark);
  const step=e.target.closest?.('[data-day-step]');if(step)stepDay(Number(step.dataset.dayStep));
  const act=e.target.closest?.('[data-day-act]');if(act)openDay(act.dataset.dayAct);
  const coach=e.target.closest?.('[data-coach]');if(coach){try{localStorage.setItem(COACH,'1')}catch{}coach.closest('.cal-coach').remove()}
  const past=e.target.closest?.('[data-past]');if(past){pastPage=pastPage===past.dataset.past?'':past.dataset.past;render()}
  const filter=e.target.closest?.('.screen-calendar [data-a=calendarFilter]');
  if(filter)requestAnimationFrame(()=>{
    const active=document.querySelector('.v4-month .v4-filters [aria-pressed=true]');
    if(!active)return;
    active.scrollIntoView({block:'nearest',inline:'center'});
    if(filter.classList.contains('v4-hl-tile')){active.closest('.v4-month')?.scrollIntoView({block:'start'});active.focus({preventScroll:true})}
  });
  const list=e.target.closest?.('#calendar-view-agenda');
  if(list)requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector('.v4-aday.today')?.scrollIntoView({block:'center'})));
});
document.addEventListener('keydown',e=>{
  const cell=e.target.closest?.('.v4-month .v4-cell');
  if(!cell||e.metaKey||e.ctrlKey||e.altKey)return;
  const cells=Array.from(cell.closest('.v4-grid').querySelectorAll('.v4-cell')),i=cells.indexOf(cell);
  const offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-(i%7),End:6-i%7};
  if(!Object.prototype.hasOwnProperty.call(offsets,e.key))return;
  const dest=cells[i+offsets[e.key]];
  if(dest){e.preventDefault();dest.focus()}
});

/* One gesture recogniser for the board and the stage.
   tap → choose (tap again → details) · hold, then slide → scan dates · sideways swipe → month / day. */
let g=null,swallow=false;
function endGesture(){if(!g)return;clearTimeout(g.timer);if(g.kind==='swipe'&&g.on==='board')board()?.release();document.documentElement.classList.remove('cal-scan');g=null}
document.addEventListener('pointerdown',e=>{
  endGesture();swallow=false;
  if(!e.isPrimary||e.button!==0)return;
  const cell=e.target.closest?.('.v4-cell[data-date]'),stage=!cell&&e.target.closest?.('.day-stage');
  const onBoard=cell||e.target.closest?.('.cal-board');
  if(!onBoard&&!stage||e.target.closest?.('.spin3,.ds-items'))return;
  g={on:onBoard?'board':'stage',id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),kind:'',timer:0};
  const mine=g;
  // Moves are delivered just before a frame. On a busy phone the timer can fire first, so wait for that frame
  // before calling it a hold; otherwise a quick swipe would be taken for one.
  if(cell)g.timer=setTimeout(()=>requestAnimationFrame(()=>{
    if(g!==mine||g.kind)return;g.kind='scan';swallow=cell.dataset.date!==chosen;document.documentElement.classList.add('cal-scan');
    try{navigator.vibrate?.(9)}catch{}
    if(cell.isConnected&&cell.dataset.date!==chosen)showDay(cell.dataset.date);
  }),240);
});
document.addEventListener('pointermove',e=>{
  if(!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(g.kind==='scan'){
    const key=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.v4-cell')?.dataset.date;
    if(key&&key!==chosen){swallow=true;showDay(key);try{navigator.vibrate?.(4)}catch{}}
    return;
  }
  if(!g.kind&&Math.hypot(dx,dy)>9){clearTimeout(g.timer);if(Math.abs(dx)>Math.abs(dy)*1.25){g.kind='swipe';swallow=true}else{endGesture();return}}
  if(g.kind==='swipe'&&g.on==='board')board()?.drag(dx);
},{passive:true});
window.addEventListener('pointerup',e=>{
  if(!g||g.id!==e.pointerId)return;
  const {kind,on,x,at}=g,dx=e.clientX-x,fast=Math.abs(dx)/Math.max(1,performance.now()-at)>.45;endGesture();
  if(kind!=='swipe'||Math.abs(dx)<(fast?26:58))return;
  if(on==='stage'){stepDay(dx<0?1:-1);return}
  const btn=document.querySelector('.v4-calhead-nav .'+(dx<0?'next':'prev'));if(btn){slide(dx<0?'r':'l');btn.click()}
},true);
window.addEventListener('pointercancel',()=>endGesture(),true);
document.addEventListener('touchmove',e=>{if(g&&g.kind&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.v4-cell[data-date]'))e.preventDefault()});
window.addEventListener('click',e=>{
  const synthetic=e.detail===0;
  if(swallow&&!synthetic&&!e.target.closest?.('.v4-calhead-nav')){swallow=false;e.preventDefault();e.stopImmediatePropagation();return}
  const cell=e.target.closest?.('.v4-month .v4-cell[data-date]');
  if(cell&&cell.dataset.date!==chosen){e.preventDefault();e.stopImmediatePropagation();showDay(cell.dataset.date)}
},true);
window.addEventListener('blur',endGesture);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.v4-calhead-nav [data-a=prev],.v4-calhead-nav [data-a=next]');if(b&&e.isTrusted)slide(b.dataset.a==='next'?'r':'l')},true);
function slide(dir){
  board()?.turn(dir==='r'?1:-1);
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||board()?.state().gl)return;
  const old=document.querySelector('.v4-cells');if(!old)return;let tries=0;
  (function wait(){requestAnimationFrame(()=>{const n=document.querySelector('.v4-cells');if(n&&n!==old)n.classList.add('in-'+dir);else if(++tries<8)wait()})})();
}
if(typeof render==='function')render();
})();
