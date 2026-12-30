/* My Shift 480 — 今天頁：一眼回答「還有多久、要不要帶傘、明天呢」。
   資料與判斷沿用原函式（experienceShiftTimeline、calendarDayInfo、experienceWeatherAt、_normalPop…），這裡只負責畫面。 */
(function(){
'use strict';
const obj=(name,size,fallback='')=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
const KEY={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>KEY[s]||'none',two=n=>String(n).padStart(2,'0');
const at=(y,m,d)=>`data-a="openDate" data-y="${y}" data-m="${m}" data-d="${d}"`;
// 舊文字前面帶 emoji，立體物件已經表達同一件事
const plain=s=>String(s).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,'');
const md=(m,d,zh)=>zh?`${m}/${d}`:`${d}/${m}`;
const shiftObj=(s,size)=>obj(typeof UI3D!=='undefined'?UI3D.shift(s):'',size,studioIcon(s==='晚'?'moon':s==='休'?'vacation':'sun',Math.round(size*.5)));

/* ── 主視覺（v480）：第一個畫面就是你附近的實景，字寫在天空裡，太陽的軌跡就是今天的時間軸 ── */
window.uiTodayHeroHtml=function(){
  const zh=lang==='zh',tl=experienceShiftTimeline(),row=tl.row,s=row?row.shift:gs(TY,TM,TD),rule=row?row.rule:getShiftWorkRule(TY,TM,TD),time=studioShiftTime(rule),progress=tl.progress||0;
  let lead=zh?'今天的節奏':'Ritme hari ini',value=zh?'尚未排班':'Belum ada shift',phase=zh?'設定輪班後顯示':'Atur jadwal Anda';
  if(tl.phase==='off'&&s==='休'){const run=experienceRestRun(TY,TM,TD);lead=zh?'輪班休假':'Libur shift';value=zh?'今天休息':'Hari libur';phase=run?(zh?`接下來連休 ${run.count} 天`:`Libur ${run.count} hari mulai hari ini`):(zh?'今日不需出勤':'Tidak perlu bekerja hari ini')}
  else if(tl.phase==='upcoming'){lead=zh?'距離上班':'Mulai dalam';value=uiFormatDuration(tl.remaining);phase=zh?'尚未開始':'Belum mulai'}
  else if(tl.phase==='running'){lead=zh?'距離排定下班':'Selesai terjadwal dalam';value=uiFormatDuration(tl.remaining);phase=tl.previous?(zh?'昨日夜班':'Shift kemarin'):tl.stage==='overtime'?(zh?'排定加班時段':'Waktu lembur terjadwal'):(zh?'班次進行中':'Shift berlangsung')}
  else if(tl.phase==='finished'){lead=zh?'今日出勤':'Jadwal hari ini';value=zh?'班次已完成':'Shift selesai';phase=zh?'今日排定班次完成':'Jadwal hari ini selesai'}
  const y=row?row.y:TY,m=row?row.m:TM,d=row?row.d:TD,day=calendarDayInfo(y,m,d),today=calendarDayInfo(TY,TM,TD),WK=t('wk'),own=day.events.filter(e=>e.own||e.id==='annualL'||e.id==='typhoon');
  const count=esc(value).replace(/(\d+)\s*(小時|分鐘|分|jam|mnt|menit|j|m)(?![a-z])/gi,'<i>$1</i><small>$2</small>');
  const reg=rule.regularMinutes!=null?rule.regularMinutes:Math.min(8,rule.shiftHours)*60,ot=rule.overtimeMinutes!=null?rule.overtimeMinutes:Math.max(0,rule.shiftHours-8)*60;
  const next=tl.next,same=next&&row&&next.key===row.key,work=!!rule.isWork,start=row&&row.start?row.start.getTime():work?new Date(y,m-1,d).getTime()+rule.startMinute*6e4:0,end=row&&row.end?row.end.getTime():work?start+rule.shiftHours*36e5:0;
  const chips=[today.holiday&&{i:typeof UI3D!=='undefined'?UI3D.holiday(today.holiday):'',t:plain(today.holiday),k:'holiday'},...own.map(e=>({i:typeof UI3D!=='undefined'?UI3D.event(e):'',t:e.label,k:'own'}))].filter(Boolean);
  const wd=new Date(TY,TM-1,TD).getDay(),MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],n=day.events.length;
  const leave=day.leaveCount===null?calendarLeaveStatusText(day.status):zh?`${day.leaveCount} 人請假`:`${day.leaveCount} orang cuti`;
  return `<section class="v4-root r-hero v4-s-${sk(s)}" data-hero data-phase="${tl.phase}" aria-label="${zh?'今日班次':'Shift hari ini'}">
   <div class="r-sky">
    <p class="r-date"><b>${zh?`${TM} 月 ${TD} 日`:`${TD} ${MON[TM-1]}`}</b><span>${zh?'週':''}${WK[wd]}</span>${chips.slice(0,2).map(c=>`<em class="is-${c.k}">${obj(c.i,20)}${esc(c.t)}</em>`).join('')}</p>
    <h1 class="v4-count r-title${/\d/.test(value)?'':' text'}">${count}</h1>
    <p class="r-lead">${work?`${lead}<b>${studioShiftLabel(s)} ${time.start}–${time.end}</b>`:phase}</p>
    ${work?`<p class="r-prog"${tl.phase==='running'?` role="progressbar" aria-label="${zh?'排定班次進度':'Progres jadwal'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}"`:''}><span>${phase}${tl.phase==='running'?` <b>${Math.round(progress)}%</b>`:''}</span><span><i></i>${zh?'正常':'Normal'} ${reg/60}h</span>${ot?`<span><i class="ot"></i>${zh?'加班':'Lembur'} ${ot/60}h</span>`:''}</p>`:''}
   </div>
   <div class="r-path"><div class="r-arc" data-arc data-shift="${esc(s||'')}" data-start="${work?start:0}" data-reg="${work?start+reg*6e4:0}" data-end="${work?end:0}" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="24" aria-valuenow="0" aria-label="${zh?'今天的太陽，拖動看那一刻的天色':'Matahari hari ini. Geser untuk melihat langit pada jam itu'}"></div><p class="r-read" role="status" aria-live="polite"></p></div>
   <div class="r-free" data-vista-swipe aria-hidden="true"></div>
   <div class="r-spot"><span data-vista-chip>${window.MyShiftVista?MyShiftVista.chip():''}</span><span data-wild-chip>${window.MyShiftWild&&MyShiftWild.chip?MyShiftWild.chip():''}</span>${typeof WxSfx!=='undefined'?`<button type="button" class="r-ear" data-a="sfx" aria-pressed="${!WxSfx.isMuted()}" aria-label="${zh?'自然音與按鍵聲':'Suara alam dan tombol'}">${uiIcon(WxSfx.isMuted()?'sound-off':'sound',20)}</button>`:''}</div>
   <div class="r-bar">${next&&!same?`<button class="r-next v4-s-${sk(next.shift)}" ${at(next.y,next.m,next.d)}>${shiftObj(next.shift,36)}<span><small>${zh?'下一班':'Shift berikut'}</small><b>${md(next.m,next.d,zh)} ${esc(studioShiftLabel(next.shift))} ${esc(studioShiftTime(next.rule).start)}</b></span></button>`:`<button class="r-next v4-s-${sk(s)}" ${at(y,m,d)}>${shiftObj(s,36)}<span><small>${work?`${md(m,d,zh)} ${zh?'班表':'jadwal'}`:(zh?'今天':'Hari ini')}</small><b>${s?studioShiftLabel(s):(zh?'尚未排班':'Belum ada')}${work?` ${time.start}`:''}</b></span></button>`}
    <button class="hero-leave-overview${day.leaveCount>0?' has-leave':''}${day.leaveCount===null?' unknown':''}" ${at(y,m,d)} aria-label="${esc(`${md(m,d,zh)} ${leave}`)}"><small>${zh?'請假':'Cuti'}</small><span class="hero-leave-number"><b>${day.leaveCount===null?'—':day.leaveCount}</b><small>${zh?'人':'org'}</small></span></button>
    <button class="r-task" ${at(y,m,d)} aria-label="${zh?`${n} 項行程`:`${n} agenda`}"><small>${zh?'行程':'Agenda'}</small><span><b>${n||'—'}</b>${n?`<small>${zh?'項':''}</small>`:''}</span></button></div>
  </section>`;
};

/* ── 此刻的地球：真的地表和夜間燈光，晝夜線照現在的太陽 ── */
window.uiTodayGlobeHtml=function(){
  const zh=lang==='zh',tl=experienceShiftTimeline(),row=tl.row,s=row?row.shift:gs(TY,TM,TD),rule=row?row.rule:getShiftWorkRule(TY,TM,TD),reg=rule.regularMinutes!=null?rule.regularMinutes:Math.min(8,rule.shiftHours)*60,ot=rule.overtimeMinutes!=null?rule.overtimeMinutes:Math.max(0,rule.shiftHours-8)*60;
  return `<section class="v4-root x-card r-globe v4-s-${sk(s)}" data-hero aria-label="${zh?'此刻的地球':'Bumi saat ini'}"><div class="x-head"><h2>${zh?'此刻的地球':'Bumi saat ini'}</h2><span>${zh?'外圈是 24 小時和你的班':'24 jam & shift Anda'}</span></div>
   <div class="x-orbit" id="v4OrbitSlot" data-shift="${esc(s||'')}" data-work="${rule.isWork?1:0}" data-start="${rule.startMinute||0}" data-reg="${reg}" data-ot="${ot}"><div class="x-hours" aria-hidden="true"><i>06</i><i>12</i><i>18</i><i>00</i></div></div>
   <div class="x-clock"><button type="button" data-step="-1" aria-label="${zh?'往前一小時':'Mundur satu jam'}">−1h</button><button type="button" data-step="0">${zh?'拖動地球預看':'Geser bumi'}</button><button type="button" data-step="1" aria-label="${zh?'往後一小時':'Maju satu jam'}">+1h</button></div>
   <div class="v4-orbit-readout x-readout" role="status" aria-live="polite"></div></section>`;
};

/* ── 這一班的天氣：雨具建議＋整班降雨機率＋出門與下班兩個時間點 ── */
window.uiShiftWeatherHtml=function(){
  const zh=lang==='zh',tl=experienceShiftTimeline(),row=tl.phase==='running'||tl.phase==='upcoming'?tl.row:tl.next;if(!row)return'';
  const stale=!wxData||_wxStale(),name=studioShiftLabel(row.shift),H=36e5,now=Date.now(),go=new Date(row.start.getTime()-H),pts=[];
  for(let q=go.getTime();q<=row.end.getTime()+1;q+=H){const w=experienceWeatherAt(new Date(q));pts.push({ms:q,w,pop:w&&w.pop!==null?Math.max(0,Math.min(100,Math.round(w.pop))):null,on:q>=row.start.getTime()&&q<row.end.getTime()})}
  // 雨具建議只看這一班的上班時段（和班表頁同一條規則）；出門與下班那兩個鐘頭各自標示
  const live=stale?[]:pts.filter(p=>p.on&&p.pop!==null&&p.ms+H>now),mx=live.length?live.reduce((a,b)=>b.pop>a.pop?b:a):null,wet=!!mx&&mx.pop>=40;
  const mm=w=>{if(!w||w.pop!==null||!wxData||!wxData.hRain)return null;const v=wxData.hRain[w.index];return v!==null&&v!==undefined&&v!==''&&isFinite(Number(v))?Number(v):null};
  // 較遠的時段預報是幾小時一筆：出門那一刻剛好沒有，就用前後兩筆估，不留「—」
  const fill=p=>{if(p.w&&p.w.temp!==null)return p.w;const find=s=>{for(let k=1;k<=6;k++){const q=experienceWeatherAt(new Date(p.ms+s*k*H));if(q&&q.temp!==null)return{q,k}}return null},a=find(-1),b=find(1);if(!a||!b)return[a,b].filter(Boolean).filter(x=>x.k<=2).map(x=>x.q)[0]||p.w;
    const f=a.k/(a.k+b.k),mid=k=>a.q[k]===null||b.q[k]===null?a.q[k]??b.q[k]:a.q[k]+(b.q[k]-a.q[k])*f;return{...(a.k<=b.k?a.q:b.q),temp:mid('temp'),wind:mid('wind'),pop:null}};
  const end=(p,label)=>{const w=fill(p),r=p.w?mm(p.w):null,past=p.ms<now;return`<span class="x-end${past?' past':''}${!stale&&!past&&p.pop!==null&&p.pop>=40?' wet':''}"><small>${label} · ${md(new Date(p.ms).getMonth()+1,new Date(p.ms).getDate(),zh)}</small><b>${two(new Date(p.ms).getHours())}:${two(new Date(p.ms).getMinutes())}</b><span><i>${w&&w.temp!==null?Math.round(w.temp)+'°':'—°'}</i><i>${p.pop!==null?(zh?'雨 ':'hujan ')+p.pop+'%':r!==null?(r>=10?Math.round(r):r.toFixed(1))+' mm':w&&w.temp!==null?'':zh?'雨 —':'hujan —'}</i>${w&&w.wind!==null?`<i>${zh?'風':'angin'} ${Math.round(w.wind)}</i>`:''}</span>${past?`<em>${zh?'此時段已過':'Waktu sudah berlalu'}</em>`:''}</span>`};
  const icon=p=>{const w=fill(p);return w&&typeof UI3D!=='undefined'?UI3D.weather(w.code,UI3D.nightAt(p.ms)):'wcloud'},a=pts[0],z=pts[pts.length-1];
  const title=!mx?(!stale&&pts.some(p=>p.on&&p.pop!==null)?(zh?'這一班剩下的時間沒有預報':'Sisa shift belum ada prakiraan'):stale?(zh?'等候最新天氣':'Menunggu data cuaca'):(zh?'這一班還沒有預報':'Prakiraan belum tersedia')):wet?(zh?(tl.phase==='running'?'下班留意降雨':'出門帶雨具'):(tl.phase==='running'?'Waspadai hujan':'Bawa payung')):(zh?'不太需要帶傘':'Payung tidak perlu');
  const src=mx?_popSourceLabel(mx.w.source,zh):'';
  return `<button class="v4-root x-trip${wet?' wet':''}${mx&&mx.pop>=70?' high':''} v4-s-${sk(row.shift)}" data-a="tabWeather">
   <span class="x-trip-head">${obj(wet?'umbrella':icon(a),50,studioIcon(wet?'rain':'clock',24))}<span><strong>${title}</strong><small>${zh?`${row.m}/${row.d} ${name}`:`${name} ${row.d}/${row.m}`}${wxData&&wxData.place&&wxData.place.display?' · '+esc(wxData.place.display):''}</small></span>${mx?`<b>${mx.pop}<small>%</small></b>`:uiIcon('chevron',16)}</span>
   <span class="x-pops" style="--n:${pts.length}" aria-hidden="true">${pts.map((p,i)=>`<i class="${p.on?'on':''}${p.ms+H<=now?' past':''}${mx&&p===mx&&wet?' is-max':''}" style="--v:${p.pop===null?0:p.pop};--i:${i}"><u></u>${i%3===1||p===mx&&wet?`<s>${two(new Date(p.ms).getHours())}</s>`:''}</i>`).join('')}</span>
   <span class="x-ends2">${end(a,zh?'出門':'Berangkat')}<span class="x-path" aria-hidden="true">${obj(icon(a),30)}<i></i>${obj(icon(z),30)}</span>${end(z,zh?'下班':'Pulang')}</span>
   <small class="x-src">${mx?`${zh?'逐時降雨機率':'Peluang hujan per jam'} · ${src}`:(zh?'點這裡查看天氣與地點':'Lihat cuaca dan lokasi')}</small></button>`;
};

/* ── 明天與下一段休假 ── */
window.uiDayFocusHtml=function(){
  const zh=lang==='zh',tm=new Date(TY,TM-1,TD+1),y=tm.getFullYear(),m=tm.getMonth()+1,d=tm.getDate(),day=calendarDayInfo(y,m,d),rule=getShiftWorkRule(y,m,d),rest=experienceRestRun(TY,TM,TD),own=day.events.filter(e=>e.own);
  const sub=own.length?esc(own.map(e=>e.short).join(' · ')):rule.isWork?studioShiftTime(rule).range:(day.holiday?esc(plain(day.holiday)):zh?'不用上班':'Tidak bekerja');
  const now=rest&&rest.offset===0;
  return `<div class="v4-root x-duo"><button class="v4-s-${sk(day.shift)}" ${at(y,m,d)}>${shiftObj(day.shift,48)}<small>${zh?'明天':'Besok'} · ${md(m,d,zh)}</small><strong>${day.shift==='休'?(zh?'休假':'Libur'):studioShiftLabel(day.shift)}</strong><span>${sub}</span></button>`
   +`<button class="v4-s-off" ${rest?at(rest.y,rest.m,rest.d):'data-a="tabCalendar"'}>${obj('annual',46,studioIcon('vacation',24))}<small>${rest?(now?(zh?'正在休假':'Sedang libur'):zh?`${rest.offset} 天後休假`:`Libur ${rest.offset} hari lagi`):(zh?'下一段休假':'Libur berikutnya')}</small><strong>${rest?`${zh?'連休':''}<em>${rest.count}${rest.capped?'+':''}</em>${zh?'天':' hari'}`:(zh?'尚未排定':'Belum ada')}</strong><span>${rest?experienceDateRange(rest.start,rest.end):(zh?'查看輪班設定':'Lihat pengaturan shift')}</span></button></div>`;
};

/* ── 常用操作 ── */
window.uiQuickToolsHtml=function(){
  const zh=lang==='zh',b=(attr,icon,label)=>`<button data-depth ${attr}>${icon}<b>${label}</b></button>`;
  return `<div class="v4-root x-tools" role="group" aria-label="${zh?'常用操作':'Tindakan cepat'}">`
   +b('onclick="experienceOpenDay(\'leave\')"',obj('leave',42,studioIcon('leave',22)),zh?'請假':'Cuti')
   +b('onclick="experienceOpenDay(\'shift\')"',obj('swap',42,uiIcon('refresh',22)),zh?'調班':'Tukar')
   +b('data-find aria-haspopup="dialog"',obj('search',42,uiIcon('search',22)),zh?'查班':'Cari')
   +b('data-a="share"',obj('plane',42,uiIcon('share',22)),zh?'分享':'Bagikan')
   +b('data-a="stats"',obj('chart',42,uiIcon('chart',22)),zh?'統計':'Statistik')+'</div>';
};

/* ── 接下來 7 天：每天一塊立體磚，班別＋天氣＋事項 ── */
window.uiWeekStripHtml=function(){
  const WK=t('wk'),zh=lang==='zh',fresh=wxData&&!_wxStale()&&Array.isArray(wxData.days);let items='';
  for(let i=0;i<7;i++){
    const dt=new Date(TY,TM-1,TD+i),y=dt.getFullYear(),m=dt.getMonth()+1,d=dt.getDate(),day=calendarDayInfo(y,m,d),s=day.shift,wk=dt.getDay()===0||dt.getDay()===6,rule=getShiftWorkRule(y,m,d);
    const prev=i?gs(...(q=>[q.getFullYear(),q.getMonth()+1,q.getDate()])(new Date(TY,TM-1,TD+i-1))):null,nx=i<6?gs(...(q=>[q.getFullYear(),q.getMonth()+1,q.getDate()])(new Date(TY,TM-1,TD+i+1))):null;
    const wx=fresh?wxData.days.find(q=>q&&String(q.date).slice(0,10)===`${y}-${two(m)}-${two(d)}`):null;
    const text=[`${y}/${m}/${d}`,studioShiftLabel(s),day.holiday,...day.events.map(e=>e.label),wx?`${(zh?WXZ:WXD)[wx.code]||''} ${Math.round(wx.hi)}°`:'',calendarLeaveLabel(day)].filter(Boolean).join(', ');
    items+=`<button class="v4-day x-block v4-s-${sk(s)}${i===0?' now':''}${wk?' wk':''}${isTWOff(y,m,d)?' hol':''}${prev===s?' run-l':''}${nx===s?' run-r':''}" ${at(y,m,d)} aria-current="${i===0?'date':'false'}" aria-label="${esc(text)}" style="--i:${i}"><span class="x-wd">${i===0?(zh?'今天':'Kini'):WK[dt.getDay()]}</span><span class="x-face"><strong>${d}</strong><b>${s==='休'?(zh?'休':'Libur'):uiShiftShort(s)}</b><small>${rule.isWork?studioShiftTime(rule).start:''}</small></span><span class="x-wx">${wx&&wx.code!==null&&wx.code!==undefined?obj(typeof UI3D!=='undefined'?UI3D.weather(wx.code,false):'',30)+`<small>${Number.isFinite(+wx.hi)?Math.round(wx.hi)+'°':''}</small>`:''}</span><span class="v4-day-tags">${window.MyShiftDay&&typeof UI3D!=='undefined'?MyShiftDay.objects({...day,publicOff:isTWOff(y,m,d),breakLabel:''}):day.events.length?day.events.length:''}</span><span class="v4-day-leave">${uiDayLeaveCountHtml(day,'week')}</span></button>`;
  }
  return `<section class="v4-root x-week"><div class="x-head"><h2>${zh?'接下來 7 天':'7 hari ke depan'}</h2><button data-a="tabCalendar">${zh?'完整班表':'Kalender'}${uiIcon('chevron',14)}</button></div><div class="x-blocks">${items}</div></section>`;
};

/* ── 薪資與本月提醒：同一張清單 ── */
const line=(attr,icon,title,sub,end)=>`<button class="x-row" ${attr}>${icon}<span><strong>${title}</strong><small>${sub}</small></span>${end||''}${uiIcon('chevron',16)}</button>`;
window.uiPayPreviewHtml=function(y,m){
  const zh=lang==='zh',pv=latestClosedSalaryMonth();y=pv.y;m=pv.m;const est=calcSalaryEst(y,m),pp=calcPayPeriod(y,m);if(!pp)return'';
  const actual=est&&est.hasSlip&&!est.liveForecast?est.official:null,value=actual?studioMoney(actual.net):est?(est.dataPending?'—':studioMoney(est.net)):pp.tH+'h';
  return line('data-a="tabPay"',obj('pay',46,studioIcon('money',23)),`${m}${zh?' 月':''} ${actual?(zh?'公司實領':'Gaji bersih'):est?salaryForecastTitle(est):(zh?'排定工時':'Jam terjadwal')}`,actual?(zh?'薪資條記錄':'Slip tersimpan'):est?(zh?'班表自動計算':'Hitungan jadwal'):(zh?'設定薪資後會自動試算':'Atur gaji untuk hitungan otomatis'),`<b>${value}</b>`);
};
window.uiUpcomingEventsHtml=function(y,m){
  const WK=t('wk'),zh=lang==='zh',items=[];
  for(let d=1;d<=dim(y,m);d++){if(y<TY||(y===TY&&m<TM)||(y===TY&&m===TM&&d<TD))continue;const key=ek(y,m,d);
    for(const id of EVS[key]||[]){const name=id==='custom'&&NOTES[key]?esc(NOTES[key]):id==='typhoon'&&TYD[key]?en(id)+' '+TYD[key]+'h':en(id),s=gs(y,m,d),left=Math.round((new Date(y,m-1,d)-new Date(TY,TM-1,TD))/864e5);
      items.push(line(at(y,m,d),obj(typeof UI3D!=='undefined'?UI3D.event({id}):'',46,studioIcon('event',23)),name,`${md(m,d,zh)} ${zh?'週':''}${WK[new Date(y,m-1,d).getDay()]} · ${studioShiftLabel(s)}`,`<b class="x-left">${left===0?(zh?'今天':'Hari ini'):zh?`${left} 天後`:`${left} hari`}</b>`))}}
  return items.length?`<section class="v4-root x-list"><div class="x-head"><h2>${plain(t('rem'))}</h2></div>${items.join('')}</section>`:'';
};
window.uiTodayPageHtml=()=>{
  const opt=f=>typeof f==='function'?f():'';
  return uiTodayHeroHtml()+opt(window.wxAlertHtml)+(window.MyShiftBolt?MyShiftBolt.card():'')+uiShiftWeatherHtml()+uiDayFocusHtml()+uiQuickToolsHtml()+uiWeekStripHtml()+uiTodayGlobeHtml()+(window.MyShiftWild?MyShiftWild.card():'')+`<section class="v4-root x-list">${uiPayPreviewHtml(TY,TM)}</section>`+uiUpcomingEventsHtml(TY,TM)+opt(window.notifyCtaHtml);
};
})();
