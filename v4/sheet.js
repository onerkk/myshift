/* MyShift v4 — 日期彈窗（請假／調班／標記事項）與全站彈窗外框
   表單的 id、事件處理（doShiftAdj / submitLeave / removeLeave / setLeavePreset / adminSetLeave / tev / alh / tyh / tyw …）
   與原版完全相同；JS 依賴的類名（modal-bg、modal-sheet、leave-entry、day-brief、#day-shift-section、#day-event-section）保留。
   新增：班別橫幅顯示上下班時間與正常／加班時數。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
const SK={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>SK[s]||'none';
const TONES=['meeting','health','pay','annual','personal','holiday','adjusted'],tone=x=>TONES.includes(x)?x:'own';

// The legacy fixed 70px jump lands under both pinned bars. Measure the current language,
// zoom level and screen size, then focus the real field without a second browser scroll.
let jumpTimer;
window.experienceJumpDay=function(section){
  const sheet=document.querySelector('#mr .v4-sheet');
  if(!sheet)return;
  const node=sheet.querySelector(section==='leave'?'.leave-entry,.v4-restday,.v4-login-hint':section==='shift'?'#day-shift-section':'#day-event-section')||sheet.querySelector('.day-brief');
  if(!node)return;
  const pinned=['.sheet-returnbar','.v4-sheet-nav'].reduce((n,key)=>{
    const el=sheet.querySelector(key);return n+(el&&getComputedStyle(el).position==='sticky'?el.getBoundingClientRect().height:0);
  },0);
  const top=sheet.scrollTop+node.getBoundingClientRect().top-sheet.getBoundingClientRect().top-pinned-10;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  sheet.scrollTo({top,behavior:reduce?'instant':'smooth'});
  sheet.querySelectorAll('.v4-sheet-nav [data-dest]').forEach(el=>el.classList.toggle('selected',el.dataset.dest===section));
  clearTimeout(jumpTimer);
  const field=node.querySelector('select,input');
  if(field)jumpTimer=setTimeout(()=>{if(field.isConnected&&!sheet.querySelector('input:focus,select:focus,textarea:focus'))field.focus({preventScroll:true})},reduce?0:360);
};
window.uiDaySheetNavigationHtml=function(){
  const zh=lang==='zh';
  return `<nav class="day-sheet-nav v4-sheet-nav" aria-label="${zh?'日期操作捷徑':'Pintasan tanggal'}">${[['leave',zh?'請假':'Cuti'],['shift',zh?'調班':'Ubah shift'],['events',zh?'事項':'Agenda']].map(([id,label])=>`<button data-dest="${id}" onclick="experienceJumpDay('${id}')">${obj({leave:'leave',shift:'swap',events:'note'}[id],24,id==='shift'?uiIcon('refresh',15):studioIcon(id==='leave'?'leave':'event',15))}<span>${label}</span></button>`).join('')}<button class="day-nav-close" data-a="close" aria-label="${zh?'關閉日期視窗':'Tutup detail tanggal'}">×</button></nav>`;
};
/* 日期標題本身就是日期選擇器：左右換天，點日期開月曆 */
window.uiDaySheetDateControlHtml=function(y,m,d){
  const zh=lang==='zh',WK=t('wk'),dt=new Date(y,m-1,d),n=Math.round((dt-new Date(TY,TM-1,TD))/864e5);
  const near=n===0?(zh?'今天':'Hari ini'):n===1?(zh?'明天':'Besok'):n===-1?(zh?'昨天':'Kemarin'):zh?(n>0?`${n} 天後`:`${-n} 天前`):(n>0?`${n} hari lagi`:`${-n} hari lalu`);
  return `<header class="v4-stepper x-dayhead"><button class="prev" onclick="experienceMoveDay(-1)" aria-label="${zh?'前一天':'Hari sebelumnya'}">${uiIcon('chevron',18)}</button><label><small>${near} · ${y}</small><h2 class="modal-title" id="day-dialog-title">${zh?`${m}月${d}日 週${WK[dt.getDay()]}`:`${WK[dt.getDay()]}, ${d}/${m}`}</h2><input type="date" value="${ek(y,m,d)}" aria-label="${zh?'選擇請假與事項日期':'Pilih tanggal cuti dan agenda'}" onclick="try{this.showPicker()}catch(e){}" onchange="experienceChooseDay(this.value)"></label><button onclick="experienceMoveDay(1)" aria-label="${zh?'後一天':'Hari berikutnya'}">${uiIcon('chevron',18)}</button></header>`;
};
/* 當天主視覺：班別立體物件套在 24 小時環上，旁邊是時間與天氣 */
function dayHero(y,m,d,s,rule,time,hol){
  const zh=lang==='zh',key=ek(y,m,d),start=rule.startMinute/4,reg=rule.regularMinutes/4,total=reg+rule.overtimeMinutes/4;
  const wx=typeof wxData!=='undefined'&&wxData&&!_wxStale()&&Array.isArray(wxData.days)?wxData.days.find(f=>String(f.date).slice(0,10)===`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`):null;
  const spin=typeof UI3D!=='undefined'?UI3D.spin(UI3D.shift(s)):studioIcon('clock',40);
  return `<section class="modal-shift x-dayhero"><span class="x-ring${rule.isWork?'':' off'}" aria-hidden="true" style="--from:${start}deg;--normal:${reg}deg;--total:${total}deg">${spin}</span><div class="x-dayinfo"><div class="shift-band-title"><b class="modal-shift-name">${sf(s)}</b>${SHIFT_OV[key]?`<span class="v4-chip tone-adjusted">${zh?'已調班':'Shift diubah'}</span>`:''}</div>${rule.isWork?`<strong class="shift-band-time">${time.range}</strong><small class="shift-band-hours"><span>${zh?'正常':'Normal'} ${rule.regularMinutes/60}h</span>${rule.overtimeMinutes?`<span>${zh?'加班':'Lembur'} ${rule.overtimeMinutes/60}h</span>`:''}</small>`:`<small>${s==='休'?(zh?'不需出勤':'Tidak perlu bekerja'):(zh?'尚未排班':'Belum ada shift')}</small>`}${wx||hol?`<div class="x-dayextra">${wx&&typeof UI3D!=='undefined'?`<span>${UI3D.icon(UI3D.weather(wx.code,false),30)}${Math.round(wx.hi)}°<small>${Math.round(wx.lo)}°</small></span>`:''}${hol?(window.MyShiftDay?MyShiftDay.chip({icon:typeof UI3D!=='undefined'?UI3D.holiday(hol):'',tone:'holiday',label:hol}):`<span class="v4-chip tone-holiday">${esc(hol)}</span>`):''}</div>`:''}</div></section>`;
}
window.calendarDaySummaryHtml=function(y,m,d){
  const day=calendarDayInfo(y,m,d),zh=lang==='zh';
  const run=calendarHolidayRuns(y,m).find(r=>r.dates.includes(day.key));
  const holiday=[isTWOff(y,m,d)?(zh?'國定假日':'Libur nasional'):'',day.holiday].filter(Boolean).join(' · ');
  const breakLabel=run?(zh?`連假第 ${run.dates.indexOf(day.key)+1} 天，共 ${run.length} 天`:`Libur panjang hari ${run.dates.indexOf(day.key)+1} dari ${run.length}`):'';
  const full={...day,publicOff:isTWOff(y,m,d),breakLabel};
  const chips=window.MyShiftDay?MyShiftDay.chips(full):day.events.map(e=>`<span class="v4-chip tone-${tone(e.tone)}">${esc(e.label)}</span>`).join('')+(day.adjusted?`<span class="v4-chip tone-adjusted">${zh?'已調班':'Shift diubah'}</span>`:'')+[holiday,breakLabel].filter(Boolean).map(label=>`<span class="v4-chip tone-holiday">${esc(label)}</span>`).join('');
  return `<section class="day-brief v4-card" aria-label="${zh?'當日事項':'Agenda hari ini'}"><header><h3>${zh?'當日事項':'Agenda hari ini'}</h3><span class="v4-count-pill${day.leaveCount>0?' has':''}">${esc(calendarLeaveLabel(day))}</span></header><div class="v4-chips">${chips||`<span class="v4-none">${zh?'目前沒有其他事項':'Belum ada agenda lain'}</span>`}</div><small>${esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit||(zh?'目前範圍':'Lingkup saat ini'))} · ${esc(calendarLeaveStatusText(day.status))}</small></section>`;
};
window.shiftAdjHtml=function(y,m,d){
  const zh=lang==='zh',key=ek(y,m,d),orig=gsOrig(y,m,d),isOv=!!SHIFT_OV[key],cur=SHIFT_OV[key]||orig;
  if(orig===null)return'';
  const opts=[['早',zh?'早班':'Pagi'],['中',zh?'中班':'Siang'],['晚',zh?'晚班':'Malam'],['休',zh?'休假':'Libur']];
  const origLabel=(opts.find(o=>o[0]===orig)||[0,orig])[1];
  return `<section class="v4-card v4-adj" id="day-shift-section"><h3>${obj('swap',30,uiIcon('refresh',17))}${zh?'調班':'Ubah shift'}<small>${zh?'特殊狀況改這天班別':'Hanya untuk hari ini'}</small></h3><div class="v4-adj-opts">${opts.map(([v,label])=>`<button type="button" class="v4-s-${sk(v)}${cur===v?' on':''}${orig===v?' orig':''}" aria-pressed="${cur===v}" onclick="doShiftAdj('${key}','${v}')">${obj(typeof UI3D!=='undefined'?UI3D.shift(v):'',34,'<i></i>')}${label}</button>`).join('')}</div>${isOv?`<div class="v4-adj-foot"><span>${zh?'原班表為「'+origLabel+'」':'Asli: '+origLabel}</span><button onclick="doShiftAdj('${key}','')" class="v4-btn ghost">${zh?'↩ 還原原班':'↩ Reset'}</button></div>`:`<p class="v4-hint">${zh?'點上方按鈕即可把這天改成其他班別，只影響這一天。會自動重算工時與薪資。':'Klik untuk ubah shift hari ini saja.'}</p>`}</section>`;
};
window.modalLeaveHtml=function(y,m,d){
  const zh=lang==='zh',date=ek(y,m,d),leaves=calendarScopedLeaves(date),myLeaves=myLeave(date),rule=getShiftWorkRule(y,m,d);
  const uniqueCount=a=>new Set((a||[]).filter(isRegularLeave).map((l,i)=>String(l.uid||l.docId||'record_'+i)+(String(l.uid||'').startsWith('admin_')?'|'+(l.unit||''):''))).size;
  let html='';
  const realLeaves=leaves.filter(l=>isRegularLeave(l)&&!String(l.uid||'').startsWith('admin_'));
  if(leaves.length&&isAdmin()&&realLeaves.length){
    const realPeople=uniqueCount(realLeaves);
    html+=`<section class="v4-card v4-leave-list"><h3>${obj('leave',30,studioIcon('leave',17))}${zh?'今日 '+realPeople+' 人請假':realPeople+' orang cuti'}</h3>${realLeaves.map(l=>{
      const lt=getLT(l.leaveType);let timeStr='';
      if(l.ts&&l.ts.toDate){const dt=l.ts.toDate();timeStr=`${zh?`${dt.getMonth()+1}/${dt.getDate()}`:`${dt.getDate()}/${dt.getMonth()+1}`} ${String(dt.getHours()).padStart(2,'0')}:${String(dt.getMinutes()).padStart(2,'0')}`}
      return `<div class="v4-leave-row" style="--lt:${lt?lt.color:'#999'}"><b>${esc(l.name)} ${esc(leaveRecordLabel(l))}${l.unit&&l.unit!==S.unit?' ['+esc(l.unit)+']':''}</b><small class="tm">${obj('noot',18,'')}${esc(formatLeaveRange(l,date))}</small>${timeStr?`<small class="dim">${zh?'登記 ':'Dicatat '}${timeStr}</small>`:''}${l.reason?`<small class="reason">${obj('note',18,'')}${esc(l.reason)}</small>`:''}</div>`;
    }).join('')}</section>`;
  }
  if(fbUser&&myLeaves.length){
    const amounts=personalDayAmounts(date);
    html+=`<section class="v4-card v4-leave-list mine"><h3>${obj('leave',30,studioIcon('leave',17))}${zh?'我的請假':'Cuti saya'}</h3>${myLeaves.map(l=>{
      const lt=getLT(l.leaveType);
      return `<div class="v4-leave-row" style="--lt:${lt?lt.color:'#999'}"><div class="v4-leave-row-top"><span><b>${esc(leaveRecordLabel(l))}</b><small class="tm">${obj('noot',18,'')}${esc(formatLeaveRange(l,date))}</small></span><button class="v4-btn danger" onclick="removeLeave('${date}','${l.leaveType}','${l.docId||''}')">${zh?'取消':'Batal'}</button></div>${personalLossLabel(amounts.get(l))}${l.reason?`<small class="reason">${obj('note',18,'')}${esc(l.reason)}</small>`:''}${!hasPreciseLeaveTime(l)?`<small class="warn">${zh?'舊紀錄沒有起訖時間；薪資暫沿用舊推算。建議取消後重登。':'Data lama tanpa waktu; masukkan ulang untuk akurat.'}</small>`:''}</div>`;
    }).join('')}</section>`;
  }
  if(fbUser&&Object.prototype.hasOwnProperty.call(OTD,date)){
    html+=`<div class="leave-legacy-note v4-legacy">${zh?'舊紀錄：當日加班 ':'Data lama: lembur hari ini '}${Math.max(0,+OTD[date]||0)}h <button onclick="clearLegacyOT('${date}')">${zh?'取消舊紀錄':'Hapus data lama'}</button></div>`;
  }
  if(fbUser&&rule.isWork){
    const full=rule.regularMinutes+rule.overtimeMinutes;
    const oldOT=Object.prototype.hasOwnProperty.call(OTD,date)?`<div class="leave-legacy-note v4-legacy">${zh?`此日舊加班紀錄為 ${OTD[date]}h；新增後改依請假時段自動計算。`:`Lembur lama ${OTD[date]}h; setelah simpan dihitung dari waktu cuti.`}</div>`:'';
    html+=`<section class="leave-entry v4-card v4-leave-form">
      <h3 class="leave-entry-title">${obj('leave',30,studioIcon('leave',17))}${zh?'新增請假':'Tambah cuti'}<small>${date}</small></h3>
      <label class="v4-field"><span>${zh?'假別':'Jenis cuti'}</span><select id="leaveTypeSel" aria-label="${zh?'假別':'Jenis cuti'}" onchange="updateLeaveTimeOptions('${date}')">${getLeaveTypes().map(lt=>`<option value="${esc(lt.id)}">${esc(zh?lt.name:(lt.nameId||lt.name))}</option>`).join('')}</select></label>
      <div class="x-alq" data-alq="${alYear(y,m,d)}" aria-live="polite" hidden></div>
      <p class="leave-shift-hint v4-hint">${zh?`班別 ${formatShiftOffset(rule,0)}–${formatShiftOffset(rule,full)} · 正常 ${rule.regularMinutes/60}h${rule.overtimeMinutes?`＋加班 ${rule.overtimeMinutes/60}h`:''}`:`Shift ${formatShiftOffset(rule,0)}–${formatShiftOffset(rule,full)} · Normal ${rule.regularMinutes/60}h${rule.overtimeMinutes?` + lembur ${rule.overtimeMinutes/60}h`:''}`}</p>
      <div class="x-span" data-span="${rule.regularMinutes},${full},${rule.startMinute}"></div>
      <div class="v4-field-row"><label class="v4-field" for="leaveStartSel"><span>${zh?'開始':'Mulai'}</span><select id="leaveStartSel" onchange="updateLeaveTimePreview('${date}')"></select></label><label class="v4-field" for="leaveEndSel"><span>${zh?'結束':'Selesai'}</span><select id="leaveEndSel" onchange="updateLeaveTimePreview('${date}')"></select></label></div>
      <div class="v4-presets"><button onclick="setLeavePreset('${date}','full')">${zh?`全班 ${rule.shiftHours}h`:`Penuh ${rule.shiftHours}h`}</button><button onclick="setLeavePreset('${date}','regular')">${zh?`正常 ${rule.regularMinutes/60}h`:`Normal ${rule.regularMinutes/60}h`}</button>${rule.overtimeMinutes?`<button onclick="setLeavePreset('${date}','overtime')">${zh?'只不加班':'Tanpa lembur'}</button>`:''}</div>
      <div id="leaveDraftImpact" class="leave-draft-impact" role="status" aria-live="polite" aria-atomic="true" hidden><span id="leaveDraftLabel"></span><strong id="leaveDraftMoney"></strong></div>
      <div id="leaveTimePreview" class="leave-time-preview v4-preview" role="status" aria-live="polite"></div>
      ${oldOT}
      <label class="v4-field"><span>${zh?'原因（選填，僅管理員可見）':'Alasan (opsional, hanya admin)'}</span><input type="text" id="leaveReasonIn" maxlength="50" aria-label="${zh?'請假原因（選填）':'Alasan (opsional)'}" placeholder="${zh?'原因（選填，僅管理員可見）':'Alasan (opsional, hanya admin)'}"></label>
      <button id="leaveSubmitBtn" class="leave-submit v4-btn primary wide" onclick="submitLeave('${date}')">${zh?'確認新增':'Simpan'}</button>
    </section>`;
  }else if(fbUser&&!rule.isWork)html+=`<p class="v4-card v4-restday">${zh?'此日為休假日，沒有正常工時，不建立請假紀錄。':'Hari libur, tidak perlu cuti.'}</p>`;
  else if(!fbUser)html+=`<p class="v4-card v4-login-hint">${zh?'請先到「更多」登入，再回到此日期登記請假。':'Masuk melalui Lainnya untuk mencatat cuti.'}</p>`;
  if(isAdmin()){
    const people=uniqueCount(leaves);
    html+=`<section class="admin-leave-edit v4-card v4-admin"><h3>${obj('shield',30,studioIcon('shield',17))}${zh?'管理員：手動設定請假人數':'Admin: Set jumlah cuti'}</h3><div class="v4-inline"><input type="number" aria-label="${zh?'當日請假人數':'Jumlah cuti hari ini'}" id="adminLeaveN" min="0" value="${people}" placeholder="0"><button class="v4-btn primary" onclick="adminSetLeave('${date}')">${zh?'確認':'OK'}</button></div></section>`;
  }
  return html;
};
window.adminEvModalHtml=function(y,m,d){
  if(!isAdmin())return'';
  const zh=lang==='zh',date=ek(y,m,d),aevs=getAdminEv(date);
  return `<section class="v4-card v4-admin"><h3>${obj('shield',30,studioIcon('shield',17))}${zh?'管理員：單位事項':'Admin: Agenda unit'}</h3><div class="v4-admin-evs">${ADMIN_EV.map(type=>{const active=aevs.includes(type);return `<button class="v4-btn ${active?'danger':'ghost'}" onclick="${active?`removeAdminEvBtn('${date}','${type}')`:`addAdminEvBtn('${date}','${type}')`}">${EE[type]} ${active?(zh?'取消':'Batal'):(zh?'設定':'Set')} ${en(type)}</button>`}).join('')}</div></section>`;
};
window.rMod=function(){
  const zh=lang==='zh',{y,m,d}=S.modal,key=ek(y,m,d),s=gs(y,m,d),hol=gh(y,m,d),ev=EVS[key]||[];
  const rule=getShiftWorkRule(y,m,d),time=studioShiftTime(rule);
  const evR=EI.filter(id=>!ADMIN_EV.includes(id)).map(id=>{const a=ev.includes(id);return `<button class="ev-item v4-ev${a?' on':''}" data-a="tev" data-eid="${id}" aria-pressed="${a}"><span class="v4-ev-emoji">${typeof UI3D!=='undefined'?UI3D.icon(UI3D.event({id}),34):EE[id]}</span><span class="v4-ev-name">${en(id)}</span><i class="v4-ev-check">${a?'✓':''}</i></button>`}).join('');
  const hours=(sel,max=12)=>{let o='';for(let h=0.5;h<=max;h+=0.5)o+=`<option value="${h}"${h===sel?' selected':''}>${h} ${t('hr')}</option>`;return o};
  let alP='';if(ev.includes('annualL'))alP=`<section class="v4-card v4-pick"><label class="v4-field"><span>${obj('annual',22,'')}${t('alPick')}（${t('alRem')}: ${alRem(alYear(y,m,d))}${t('hr')}）</span><select id="alSel" data-a="alh">${hours(ALD[key]||0)}</select></label></section>`;
  let custP='';if(ev.includes('custom'))custP=`<section class="v4-card v4-pick"><label class="v4-field"><span>${obj('note',22,'')}${zh?'備註內容':'Isi catatan'}</span><input type="text" id="custIn" value="${esc(NOTES[key]||'')}" placeholder="${zh?'輸入備註...':'Tulis catatan...'}" maxlength="50" oninput="NOTES['${key}']=this.value;sNotes()"></label></section>`;
  let tyP='';if(ev.includes('typhoon')){
    const meta=TYM[key]||{},pol=(SAL&&SAL.disasterPolicy)||'normalOnly',polText=zh?(pol==='unpaid'?'依設定不給薪':pol==='normalOnly'?'只給正常 8h、不計排定加班':'本薪與排定加班照給、不列請假扣款'):(pol==='unpaid'?'tidak dibayar':pol==='normalOnly'?'hanya jam normal':'dibayar penuh');
    tyP=`<section class="v4-card v4-pick disaster-pick"><label class="v4-field"><span>${obj('typhoon',22,'')}${zh?'颱風假（停班）時數':'Jam Libur Topan'}</span><select id="tySel" data-a="tyh">${hours(TYD[key]||0)}</select></label>${meta.auto?`<p class="disaster-source v4-hint">${zh?'依人事總處停班公告自動建立':'Otomatis dari pengumuman DGPA'}${meta.text?`：${esc(meta.text)}`:''}</p>`:''}<button type="button" class="disaster-worked v4-toggle${meta.worked?' on':''}" data-a="tyw" aria-pressed="${!!meta.worked}"><i></i><span><b>${zh?'停班日仍出勤':'Tetap masuk kerja'}</b><small>${zh?(meta.worked?'已標記出勤：不列天災假，依設定倍率計出勤加給':'未出勤：依公司政策給薪'):(meta.worked?'Ditandai masuk':'Tidak masuk')}</small></span></button><p class="v4-hint">${zh?`薪資：${polText}（勞動部天然災害要點第 7 點：未出勤宜不扣薪，出勤宜加給）。可在薪資規則修改。`:`Gaji: ${polText}.`}</p></section>`;
  }
  let leaveHtml;try{leaveHtml=modalLeaveHtml(y,m,d)}catch(e){leaveHtml='<p class="v4-card v4-err">Leave error: '+esc(e.message)+'</p>'}
  return `<div class="modal-bg" data-a="close"><div class="modal-sheet v4-sheet v4-s-${sk(s)}" role="dialog" aria-modal="true" aria-labelledby="day-dialog-title" onclick="event.stopPropagation()"><div class="modal-handle"></div>`
   +uiDaySheetDateControlHtml(y,m,d)+dayHero(y,m,d,s,rule,time,hol)
   +uiDaySheetNavigationHtml()+calendarDaySummaryHtml(y,m,d)+shiftAdjHtml(y,m,d)+leaveHtml+adminEvModalHtml(y,m,d)
   +`<h3 class="modal-section v4-sheet-sec" id="day-event-section">${t('mark')}</h3><div class="ev-list v4-evs">${evR}</div>${alP}${tyP}${custP}${S.showLunar?`<div class="v4-lunar">${lunarModalBlock(y,m,d)}</div>`:''}`
   +`<button class="modal-done v4-btn primary wide" data-a="close">${t('done')}</button></div></div>`;
};
if(typeof render==='function')render();
})();
