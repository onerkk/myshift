/* MyShift v4 — 班表頁（月曆／每日清單）
   資料全部來自原本的 calendarDayInfo / calendarHolidayRuns / experienceMonthDates 等函式；這裡只重寫畫面。
   動作（data-a）與原版相同：prev / next / today / open / openDate / calendarView / calendarFilter / calendarReload / almToday。
   月份面板支援直接跳年選月、鍵盤在週間切換、標記同班別。原始班表不受標記影響。 */
(function(){
'use strict';
const SK={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>SK[s]||'none';
const TONES=['meeting','health','pay','annual','personal','holiday','adjusted'];
const tone=x=>TONES.includes(x)?x:'own';
function chipsHtml(day){
  const zh=lang==='zh';
  const holiday=[day.publicOff?(zh?'國定假日':'Libur nasional'):'',day.holiday].filter(Boolean).join(' · ');
  return day.events.map(e=>`<span class="v4-chip tone-${tone(e.tone)}">${esc(e.label)}</span>`).join('')
    +(day.adjusted?`<span class="v4-chip tone-adjusted">${zh?'已調班':'Shift diubah'}</span>`:'')
    +(holiday?`<span class="v4-chip tone-holiday">${esc(holiday)}</span>`:'')
    +(day.breakLabel?`<span class="v4-chip tone-holiday">${esc(day.breakLabel)}</span>`:'');
}
const head=(icon,title,sub,right)=>`<div class="v4-sec-head"><span class="v4-sec-ic">${icon}</span><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${right||''}</div>`;

window.studioCalendarLegendHtml=function(){
  const zh=lang==='zh',items=[['today',zh?'今天':'Hari ini'],['early',zh?'早班':'Pagi'],['night',zh?'晚班':'Malam'],['mid',zh?'中班':'Siang'],['off',zh?'輪班休假':'Libur shift'],['weekend',zh?'週六／日':'Akhir pekan'],['holiday',zh?'國定假日':'Libur nasional'],['break',zh?'連假':'Libur panjang']];
  return `<div class="v4-legend" aria-label="${zh?'班別與日期圖例':'Legenda shift dan tanggal'}">${items.map(([k,l])=>`<span class="lg-${k}"><i></i>${l}</span>`).join('')}</div>`;
};
window.uiCalendarTodayAnchorHtml=function(){
  const zh=lang==='zh',s=gs(TY,TM,TD),rule=getShiftWorkRule(TY,TM,TD),time=studioShiftTime(rule),day=calendarDayInfo(TY,TM,TD);
  const icon=s==='晚'?'moon':s==='休'?'vacation':s?'sun':'calendar';
  return `<button type="button" class="cal-duty v4-s-${sk(s)}" data-a="openDate" data-y="${TY}" data-m="${TM}" data-d="${TD}">
    <span class="duty-orb" aria-hidden="true">${studioIcon(icon,26)}</span>
    <span class="duty-copy"><small>${zh?'今日班別':'Shift hari ini'} · ${zh?TM+'/'+TD:TD+'/'+TM}</small><strong>${esc(studioShiftLabel(s))}</strong></span>
    <span class="duty-detail">${rule.isWork?`<b>${esc(time.range)}</b>`:''}<small>${esc(calendarLeaveLabel(day))}</small></span>${uiIcon('chevron',15)}
  </button>`;

};
// Local view state survives weather refreshes, and never changes shift or payroll data.
let markedShift='',markedMonth='';
window.uiMonthSummaryHtml=function(st,workDays){
  const zh=lang==='zh',canMark=UI_CAL_VIEW==='month';
  const defs=[['早',zh?'早班':'Pagi'],['晚',zh?'晚班':'Malam'],...(st['中']?[['中',zh?'中班':'Siang']]:[]),['休',zh?'輪休':'Libur']];
  const total=workDays+(st['休']||0);
  let n=0;
  const arcs=defs.map(([key])=>{
    if(!st[key])return '';
    const offset=100*n/total,length=100*st[key]/total;
    n+=st[key];
    return `<circle class="v4-s-${sk(key)}" cx="32" cy="32" r="27" stroke="var(--s)" stroke-width="5" pathLength="100" stroke-dasharray="${length===100?100:length-.9} 100" stroke-dashoffset="${-offset}"/>`;
  }).join('');
  const current=defs.find(([key])=>sk(key)===markedShift);
  const hint=current
    ?(zh?`已標出 ${st[current[0]]} 天${current[1]}，再點一次取消`:`${st[current[0]]} hari ${current[1]} ditandai · ketuk lagi untuk batal`)
    :(zh?'點班別標出日期，再點一次取消':'Ketuk shift untuk menandai atau membatalkan');
  const counts=defs.map(([key,label])=>{
    const count=st[key]||0,content=`<span><i></i>${label}</span><strong>${count}</strong>`;
    if(!canMark||!count)return `<div class="v4-s-${sk(key)}">${content}</div>`;
    return `<button type="button" class="v4-s-${sk(key)}" id="cal-mark-${sk(key)}" data-mark-shift="${sk(key)}" aria-pressed="${markedShift===sk(key)}" aria-label="${zh?`標出${label}，${count} 天`:`Tandai ${label}, ${count} hari`}">${content}</button>`;
  }).join('');
  return `<div class="v4-msum">
    <div class="v4-msum-head"><svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="27" stroke="#b8ddff22" stroke-width="5"/>${arcs}</svg>
      <h2>${zh?'出勤':'Kerja'}</h2><span><strong>${workDays}</strong> ${zh?'天':'hari'}</span></div>
    <div class="v4-msum-grid">${counts}</div>
    ${canMark&&total?`<p class="c-mark-hint" role="status">${hint}</p>`:''}
  </div>`;
};
window.uiCalendarBreakStripHtml=function(y,m){
  const runs=calendarHolidayRuns(y,m);if(!runs.length)return'';const wk=t('wk'),zh=lang==='zh';
  const dateLabel=key=>{const [yy,mm,dd]=key.split('-').map(Number);return `${mm}/${dd}（${wk[new Date(yy,mm-1,dd).getDay()]}）`};
  return `<div class="v4-root v4-slab v4-breaks" aria-label="${zh?'本月連續假期':'Libur panjang bulan ini'}">${head(studioIcon('calendar',19),zh?'本月連假':'Libur panjang',runs.length+(zh?' 段連續假期':' periode berturut-turut'),`<span class="v4-sec-count">${runs.reduce((n,r)=>n+r.length,0)}<small>${zh?'假日':'hari'}</small></span>`)}<div class="v4-rows">${runs.map(run=>{const [yy,mm,dd]=run.start.split('-').map(Number);return `<button type="button" class="v4-row brk" data-a="openDate" data-y="${yy}" data-m="${mm}" data-d="${dd}" aria-label="${esc(dateLabel(run.start))} 至 ${esc(dateLabel(run.end))}，${run.length}${zh?'天連假':' hari libur'}"><span class="v4-row-main"><strong>${esc(dateLabel(run.start))}<i>→</i>${esc(dateLabel(run.end))}</strong><small>${run.names.length?esc(run.names.join('・')):(zh?'週末連休':'Akhir pekan panjang')}</small></span><span class="v4-row-badge">${run.length}${zh?'天':' hari'}</span></button>`}).join('')}</div></div>`;
};
window.uiCalendarHolidaysHtml=function(days){
  const zh=lang==='zh',wk=t('wk'),holidays=days.filter(day=>day.holiday);
  return `<div class="v4-root v4-slab v4-holidays" aria-label="${zh?'本月假日與節日':'Hari libur dan perayaan bulan ini'}">${head(studioIcon('calendar',20),zh?'本月假日與節日':'Hari libur & perayaan',zh?'完整月份・含補假與節慶':'Sebulan penuh · termasuk libur pengganti',`<span class="v4-sec-count">${holidays.length}<small>${zh?'個日期':'tanggal'}</small></span>`)}<div class="v4-rows">${holidays.map(day=>`<button type="button" class="v4-row hol" data-a="open" data-d="${day.d}"><span class="v4-row-date"><b>${day.m}/${String(day.d).padStart(2,'0')}</b><small>${zh?'週':''}${wk[new Date(day.y,day.m-1,day.d).getDay()]}</small></span><span class="v4-row-main"><strong>${esc(day.holiday)}</strong></span>${uiIcon('chevron',15)}</button>`).join('')||`<p class="v4-empty">${zh?'本月沒有已收錄的假日或節日。':'Tidak ada hari libur atau perayaan yang tercatat bulan ini.'}</p>`}</div><p class="v4-note">${zh?'節日不一定放假，當日出勤仍依你的班別。':'Perayaan belum tentu hari libur; tetap ikuti shift Anda.'}</p></div>`;
};
window.uiCalendarNoticesHtml=function(days){
  const zh=lang==='zh',upcoming=days.filter(day=>day.key>=ek(TY,TM,TD));
  const announcements=upcoming.flatMap(day=>day.events.filter(e=>['meeting','health'].includes(e.id)).map(e=>({day,label:e.label,tone:e.tone})));
  const leaves=upcoming.filter(day=>day.leaveCount>0).map(day=>({day,label:calendarLeaveLabel(day),tone:'pay'}));
  const section=(kind,icon,title,items)=>items.length?`<div class="v4-root v4-slab v4-notices ${kind}">${head(studioIcon(icon,18),title,'',`<span class="v4-sec-count">${items.length}</span>`)}<div class="v4-notice-items">${items.map(({day,label,tone:tn})=>`<button type="button" class="v4-ndate tone-${tone(tn)}" data-a="open" data-d="${day.d}"><b>${day.m}/${day.d}</b><span>${esc(label)}</span></button>`).join('')}</div></div>`:'';
  return section('event','event',zh?'單位公告':'Pengumuman unit',announcements)+section('leave','leave',zh?'請假動態':'Status cuti',leaves);
};
window.calendarHighlightsHtml=function(days){
  const zh=lang==='zh',month=days[0].key.slice(0,7),known=adminEvState.months.includes(month);
  return `<div class="v4-root v4-hl">${['meeting','health'].map(type=>{
    const found=days.filter(day=>day.events.some(e=>e.id===type)),next=found.filter(day=>day.key>=ek(TY,TM,TD)),shown=(next.length?next:found).slice(0,2);
    const dates=shown.map(day=>`${day.m}/${day.d}`).join('、');
    return `<button class="v4-hl-tile tone-${type}" data-a="calendarFilter" data-filter="${type}"><span>${type==='meeting'?(zh?'班股會議':'Rapat regu'):(zh?'健康檢查':'Pemeriksaan medis')} ${uiIcon('chevron',13)}</span><strong>${dates||(!known?(zh?'待同步':'Menunggu'):(zh?'未安排':'Belum ada'))}</strong><small>${found.length?(zh?`本月 ${found.length} 天${next.length?' · 接下來':''}`:`${found.length} hari bulan ini${next.length?' · mendatang':''}`):(zh?'點此查看日期':'Lihat tanggal')}</small></button>`;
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
window.uiCalendarRestPlanHtml=function(y,m){
  const zh=lang==='zh',past=y<TY||y===TY&&m<TM,startDay=y===TY&&m===TM?TD:1,run=experienceRestRun(y,m,startDay);
  if(!run)return'';
  return `<div class="v4-root v4-slab v4-restplan v4-s-off"><span class="v4-sec-ic">${studioIcon('vacation',20)}</span><span class="v4-restplan-copy"><small>${zh?(past?'當月輪班休假':'下一段輪班休假'):(past?'Libur shift bulan ini':'Libur shift berikutnya')}</small><strong>${experienceDateRange(run.start,run.end)} <em>${run.count}${run.capped?'+':''} ${zh?'天':'hari'}</em></strong><span>${zh?'依你的實際輪班；不以國定連假代替。':'Mengikuti shift Anda, terpisah dari libur nasional.'}</span></span><button class="v4-go" data-a="openDate" data-y="${run.y}" data-m="${run.m}" data-d="${run.d}" aria-label="${zh?'查看休假日期':'Lihat tanggal libur'}">${uiIcon('chevron',18)}</button></div>`;
};
window.calendarAgendaHtml=function(days){
  const zh=lang==='zh',filter=UI_CAL_FILTER,filters=[['all',zh?'全部':'Semua'],['meeting',zh?'會議':'Rapat'],['health',zh?'體檢':'Medis'],['leave',zh?'有請假':'Cuti'],['mine',zh?'本人請假':'Cuti saya'],['holiday',zh?'節日':'Perayaan'],['rest',zh?'輪班休':'Libur shift'],['adjusted',zh?'調班':'Shift diubah'],['personal',zh?'個人事項':'Pribadi']];
  const matches=day=>filter==='all'||(filter==='leave'?day.leaveCount>0:filter==='mine'?day.events.some(e=>e.own||e.id==='annualL'):filter==='holiday'?!!day.holiday:filter==='rest'?day.shift==='休':filter==='adjusted'?day.adjusted:filter==='personal'?day.events.some(e=>!['meeting','health','pay','bonus'].includes(e.id)):day.events.some(e=>e.id===filter));
  const shown=days.filter(matches),wk=t('wk'),unavailable=(filter==='leave'&&!days[0].status.known)||(['meeting','health'].includes(filter)&&!adminEvState.months.includes(days[0].key.slice(0,7)));
  return `<div class="v4-filters" role="group" aria-label="${zh?'篩選每日事項':'Filter agenda'}">${filters.map(([v,label])=>`<button id="agenda-filter-${v}" data-a="calendarFilter" data-filter="${v}" aria-pressed="${filter===v}">${label}</button>`).join('')}</div><div class="v4-agenda-head"><h3>${zh?'每日事項':'Agenda harian'}</h3><span>${zh?`${shown.length} 天`:`${shown.length} hari`}</span></div><div class="v4-adays">${shown.map(day=>{
    const chips=chipsHtml(day),weekday=wk[new Date(day.y,day.m-1,day.d).getDay()];
    return `<button class="v4-aday v4-s-${sk(day.shift)}${day.today?' today':''}" data-a="open" data-d="${day.d}" aria-current="${day.today?'date':'false'}"><span class="v4-aday-date"><strong>${day.d}</strong><small>${day.today?(zh?'今天':'Hari ini'):(zh?'週':'')+weekday}</small></span><span class="v4-aday-body"><span class="v4-aday-head"><b>${studioShiftLabel(day.shift)}</b><span class="${day.leaveCount>0?'has':''}">${day.leaveCount===null?(zh?'請假 —':'Cuti —'):esc(calendarLeaveLabel(day))}</span></span>${S.showLunar?lunarCellText(day.y,day.m,day.d):''}<span class="v4-chips">${chips||`<span class="v4-none">${zh?'無其他事項':'Tidak ada agenda lain'}</span>`}</span></span>${uiIcon('chevron',14)}</button>`;
  }).join('')||`<div class="v4-empty box"><strong>${unavailable?(zh?'資料尚未取得':'Data belum tersedia'):(zh?'目前沒有符合的日期':'Belum ada tanggal yang sesuai')}</strong><p>${filter==='leave'&&!days[0].status.known?esc(calendarLeaveStatusText(days[0].status)):(zh?'可切換「全部」查看完整班表。':'Pilih Semua untuk jadwal lengkap.')}</p></div>`}</div>`;
};

function monthDateAction(day){
  return day.inMonth?`data-a="open" data-d="${day.d}"`:`data-a="openDate" data-y="${day.y}" data-m="${day.m}" data-d="${day.d}"`;
}

function calendarWeekHtml(week){
  const zh=lang==='zh',wk=t('wk'),cells=[],people=UI_CAL_VIEW==='people';
  for(const [i,day] of week.entries()){
    const {y,m,d,shift,today,inMonth}=day;
    const weekday=new Date(y,m-1,d).getDay(),weekend=weekday===0||weekday===6;
    const weekdayLabel=(zh?'週':'')+wk[weekday];
    const action=monthDateAction(day),hasNotes=day.events.length||day.adjusted||day.holiday||day.publicOff||day.breakLabel;
    const lunar=S.showLunar?lunarCellText(y,m,d):'';
    const fullShift=shift==='休'?(zh?'輪班休假':'Libur shift'):studioShiftLabel(shift);
    const shortShift=shift==='休'?(zh?'輪休':'Libur'):shift?uiShiftShort(shift):(zh?'未排':'—');
    const aria=[`${y}/${m}/${d}`,weekdayLabel,today?(zh?'今天':'Hari ini'):'',fullShift,
      day.publicOff?(zh?'國定假日':'Libur nasional'):'',day.holiday,...day.events.map(e=>e.label),
      day.adjusted?(zh?'已調班':'Shift diubah'):'',calendarLeaveLabel(day),day.breakLabel].filter(Boolean).join(', ');
    const classes=['v4-cell','v4-s-'+sk(shift),inMonth?'':'adj',inMonth&&markedShift===sk(shift)?'marked':'',today?'today':'',weekend?'we':'',day.publicOff?'hol':'',day.breakLabel?'brk':'',hasNotes?'has-notes':''].filter(Boolean).join(' ');
    const ribbon=!people&&shift?' '+[week[i-1]?.shift===shift?'joins-prev':'',week[i+1]?.shift===shift?'joins-next':'','shift-run'].filter(Boolean).join(' '):'';
    const annotated=!inMonth&&(d===1||weekday===0);
    const number=!annotated?d:zh?`<span class="c-tags">${m}/</span>${d}`:`${d}<span class="c-tags">/${m}</span>`;
    const countState=!people?'':day.leaveCount===null?' unknown':day.leaveCount>0?' with-leave':'';
    cells.push(`<button type="button" class="${classes}${ribbon}${countState}" ${action} aria-current="${today?'date':'false'}" aria-label="${esc(aria)}"${lunar?` aria-describedby="cal-lunar-${day.key}"`:''} id="cal-date-${day.key}" data-date="${day.key}" data-month-offset="${day.monthOffset}">
      <b class="c-num${annotated?' dated':''}">${number}</b>${people?`<span class="c-leave${day.leaveCount>0?' has':''}"><b>${day.leaveCount??'—'}</b></span>`:`<span class="c-shift">${esc(shortShift)}</span>`}
      ${lunar?`<span class="c-lunar" id="cal-lunar-${day.key}">${lunar}</span>`:''}
      <template class="v4-day-preview"><strong>${m}/${d} ${esc(weekdayLabel)} · ${esc(fullShift)}</strong><div class="peek-items">${chipsHtml(day)||`<span>${zh?'當天沒有標記事項':'Tidak ada agenda hari ini'}</span>`}</div>${day.leaveCount>0?`<small>${esc(calendarLeaveLabel(day))}</small>`:''}</template>
    </button>`);
  }
  const first=week[0],last=week[week.length-1],range=`${first.m}/${first.d} – ${last.m}/${last.d}`;
  return `<div class="v4-cal-week" role="group" aria-label="${range}"><div class="v4-week-dates">${cells.join('')}</div></div>`;
}

function monthGridHtml(days){
  const zh=lang==='zh',weeks=[];
  for(let i=0;i<days.length;i+=7)weeks.push(calendarWeekHtml(days.slice(i,i+7)));
  return `<div class="v4-grid"><div class="v4-wk" aria-label="${zh?'星期':'Hari'}">${t('wk').map((w,i)=>`<div class="${i===0||i===6?'we':''}">${w}</div>`).join('')}</div>
    <div class="v4-cells">${weeks.join('')}</div></div>
    <div class="v4-cal-key"><span><i></i>${zh?'有事項 · 長按預覽，放開收起':'Ada agenda · tahan tanggal untuk pratinjau'}</span>${UI_CAL_VIEW==='people'?`<span>${zh?'— 人數待確認':'— Data belum tersedia'}</span>`:''}</div>`;
}

const indoMonths=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function monthPanel(ml,context,isNow){
  const zh=lang==='zh',y=S.yr,m=S.mo;
  const views=[['month','calendar',zh?'班別':'Shift'],['people','user',zh?'請假人數':'Jumlah cuti'],['agenda','event',zh?'每日清單':'Agenda']];
  return `<div class="v4-calhead">
    <h1 aria-live="polite"><button id="cal-month-trigger" type="button" aria-haspopup="dialog" aria-label="${ml}，${zh?'選擇年月':'Pilih bulan dan tahun'}"><b>${zh?`${m}<small>月</small>`:indoMonths[m-1]}</b><span>${y}</span>${uiIcon('chevron',17)}</button></h1>
    <div class="v4-calhead-nav">
      <button type="button" class="v4-round prev" id="cal-previous" data-a="prev" aria-label="${zh?'上個月':'Bulan sebelumnya'}">${uiIcon('chevron',19)}</button>
      <button type="button" class="v4-pill${isNow?' on':''}" id="cal-current" data-a="today">${zh?'本月':'Bulan ini'}</button>
      <button type="button" class="v4-round next" id="cal-next" data-a="next" aria-label="${zh?'下個月':'Bulan berikutnya'}">${uiIcon('chevron',19)}</button>
    </div>
    ${context?`<p>${esc(context)}</p>`:''}
  </div>
  <div class="v4-switch" role="group" aria-label="${zh?'班表顯示方式':'Tampilan jadwal'}">
    ${views.map(([id,icon,label])=>`<button type="button" id="calendar-view-${id}" data-a="calendarView" data-view="${id}" aria-pressed="${UI_CAL_VIEW===id}">${studioIcon(icon,16)}${label}</button>`).join('')}
  </div>`;
}
function calendarUtilities(){
  const zh=lang==='zh';
  return `<div class="calendar-utils">
    <button type="button" id="cal-lunar-toggle" data-a="lunar" aria-pressed="${!!S.showLunar}">${uiIcon('moon',16)}${zh?'農曆':'Lunar'}</button>
    <button type="button" data-a="share">${uiIcon('share',16)}${zh?'分享班表':'Bagikan jadwal'}</button>
  </div>`;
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
  if(markedShift)requestAnimationFrame(()=>{
    const grid=document.querySelector('.v4-month .v4-grid');
    if(grid&&grid.getBoundingClientRect().top<0)grid.scrollIntoView({block:'start'});
  });
}

document.addEventListener('click',e=>{
  if(e.target.closest?.('#cal-month-trigger'))openMonthPicker();
  const mark=e.target.closest?.('.v4-month [data-mark-shift]');if(mark)markDates(mark);
  const filter=e.target.closest?.('.screen-calendar [data-a=calendarFilter]');
  if(filter)requestAnimationFrame(()=>{
    const active=document.querySelector('.v4-month .v4-filters [aria-pressed=true]');
    if(!active)return;
    active.scrollIntoView({block:'nearest',inline:'center'});
    if(filter.classList.contains('v4-hl-tile'))active.focus({preventScroll:true});
  });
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

window.uiCalendarPageHtml=function(){
  const zh=lang==='zh',y=S.yr,m=S.mo;
  const breaks=new Map();
  for(const run of calendarHolidayRuns(y,m)){
    run.dates.forEach((key,i)=>breaks.set(key,zh?`連假第 ${i+1} 天，共 ${run.length} 天`:`Libur panjang hari ${i+1} dari ${run.length}`));
  }
  const gridDays=experienceMonthDates(y,m).map(date=>{
    const day=calendarDayInfo(date.y,date.m,date.d);
    return {...day,...date,publicOff:isTWOff(day.y,day.m,day.d),breakLabel:breaks.get(day.key)||''};
  });
  const days=gridDays.filter(day=>day.inMonth),st={};days.forEach(day=>{if(day.shift)st[day.shift]=(st[day.shift]||0)+1});
  if(UI_CAL_VIEW!=='month'||markedMonth!==y+'-'+m||!Object.keys(st).some(key=>sk(key)===markedShift))markedShift='';
  const workDays=Object.entries(st).filter(([s])=>s!=='休').reduce((n,[,v])=>n+v,0);
  const ml=zh?`${y} 年 ${m} 月`:`${String(m).padStart(2,'0')} / ${y}`;
  const context=[(RN[lang]&&RN[lang][S.rt])||S.rt||'',S.unit&&S.unit!=='__all'?S.unit:S.unit==='__all'?(zh?'全部單位':'Semua unit'):''].filter(Boolean).join(' · ');
  const isNow=y===TY&&m===TM;
  return `<section class="v4-root v4-slab v4-month" data-depth data-cal-mode="${UI_CAL_VIEW}" aria-label="${ml}">
    ${monthPanel(ml,context,isNow)}
    <div class="cal-content">
      ${S.showLunar?lunarTodayStrip():''}
      ${UI_CAL_VIEW==='agenda'?calendarAgendaHtml(days):monthGridHtml(gridDays)}
      ${calendarDataNoticeHtml(y,m)}
    </div>
    <div class="cal-detail">${uiCalendarTodayAnchorHtml()}${uiMonthSummaryHtml(st,workDays)}${calendarUtilities()}</div>
  </section>`
   +uiCalendarRestPlanHtml(y,m)+uiCalendarBreakStripHtml(y,m)+calendarHighlightsHtml(days)+uiQuickToolsHtml()+uiCalendarHolidaysHtml(days)+uiCalendarNoticesHtml(days)+uiUpcomingEventsHtml(y,m);
};

/* 左右滑動月曆換月（新增）。垂直捲動不受影響；換月後月曆從滑動方向滑入。 */
let sx=0,sy=0,tracking=false;
// Keep the preview outside the grid so it can float above the finger and the bottom navigation.
let press=null, consumed=false;
function endPreview(){
  if(!press)return;
  clearTimeout(press.timer);
  press.card?.remove();
  press=null;
}
function showPreview(){
  if(!press)return;
  // Background sync may replace the button while the finger is still down.
  if(!press.cell.isConnected){
    const current=document.elementFromPoint(press.x,press.y)?.closest('.v4-cell');
    if(!current||current.dataset.date!==press.cell.dataset.date){endPreview();return}
    press.cell=current;
  }
  const card=document.createElement('aside');
  card.className='v4-date-peek';
  card.setAttribute('role','status');
  card.append(press.cell.querySelector('template').content.cloneNode(true));
  document.body.append(card);
  press.card=card;
  tracking=false;
  consumed=true;
  const rect=press.cell.getBoundingClientRect(),margin=8;
  const above=rect.top-2*margin,below=window.innerHeight-rect.bottom-2*margin;
  const onTop=card.offsetHeight<=above||above>=below;
  card.style.maxHeight=Math.max(48,onTop?above:below)+'px';
  card.style.left=Math.max(margin,Math.min(rect.left+(rect.width-card.offsetWidth)/2,window.innerWidth-card.offsetWidth-margin))+'px';
  card.style.top=(onTop?rect.top-margin-card.offsetHeight:rect.bottom+margin)+'px';
}
document.addEventListener('pointerdown',e=>{
  endPreview();
  consumed=false;
  const cell=e.target.closest?.('.v4-cell[data-date]');
  if(!cell||!e.isPrimary||e.button!==0)return;
  press={cell,id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(showPreview,420)};
});
document.addEventListener('pointermove',e=>{
  if(!press||press.id!==e.pointerId)return;
  if(!press.card){
    if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)endPreview();
  }else{
    press.card.scrollTop+=press.y-e.clientY;
    press.y=e.clientY;
  }
},{passive:true});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(type,e=>{if(press?.id===e.pointerId)endPreview()},true);
}
// Only claim touch movement after a hold has succeeded. A normal drag still scrolls or changes month.
document.addEventListener('touchmove',e=>{if(press?.card&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.v4-cell[data-date]')&&(press||consumed))e.preventDefault()});
window.addEventListener('click',e=>{
  if(consumed&&e.detail!==0){consumed=false;e.preventDefault();e.stopImmediatePropagation()}
},true);
window.addEventListener('blur',endPreview);
window.addEventListener('resize',endPreview);
document.addEventListener('visibilitychange',()=>{if(document.hidden)endPreview()});
document.addEventListener('touchstart',e=>{const g=e.target.closest&&e.target.closest('.v4-grid');tracking=!!g&&e.touches.length===1;if(tracking){sx=e.touches[0].clientX;sy=e.touches[0].clientY}},{passive:true});
document.addEventListener('touchcancel',()=>{tracking=false},{passive:true});
document.addEventListener('touchend',e=>{
  if(!tracking)return;tracking=false;const c=e.changedTouches[0],dx=c.clientX-sx,dy=c.clientY-sy;
  if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.6)return;
  const btn=document.querySelector('.v4-calhead-nav .'+(dx<0?'next':'prev'));if(!btn)return;
  slide(dx<0?'r':'l');btn.click();
},{passive:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.v4-calhead-nav [data-a=prev],.v4-calhead-nav [data-a=next]');if(b&&e.isTrusted)slide(b.dataset.a==='next'?'r':'l')},true);
function slide(dir){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const old=document.querySelector('.v4-cells');if(!old)return;let tries=0;
  (function wait(){requestAnimationFrame(()=>{const g=document.querySelector('.v4-cells');if(g&&g!==old)g.classList.add('in-'+dir);else if(++tries<8)wait()})})();
}
if(typeof render==='function')render();
})();
