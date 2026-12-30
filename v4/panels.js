/* My Shift 443 — 彈出面板：請假時段拖曳條、年度統計、天氣與警報設定。
   計算、儲存與權限判斷全部沿用原函式；這裡只改呈現與操作方式。 */
(function(){
'use strict';
const obj=(name,size,fallback='')=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback,two=n=>String(n).padStart(2,'0');

/* ── 請假時段：整班畫成一條，直接拖兩端 ──
   真正的值仍存在 #leaveStartSel／#leaveEndSel，拖曳只是替使用者選好再觸發原本的 change。 */
const clock=(start,off,zh)=>{const q=start+off,m=((q%1440)+1440)%1440;return(q>=1440?(zh?'翌日 ':'Besok '):'')+two(Math.floor(m/60))+':'+two(m%60)};
function span(){
  const el=document.querySelector('.x-span[data-span]'),a=document.getElementById('leaveStartSel'),b=document.getElementById('leaveEndSel');if(!el||!a||!b||!a.options.length)return;
  const[reg,full,start]=el.dataset.span.split(',').map(Number),zh=lang==='zh',s=+a.value,e=+b.value,bad=e<=s;
  if(!el.firstChild){
    const ticks=[];for(let q=0;q<=full;q+=60)ticks.push(`<i class="${q%180===0?'big':''}" style="left:${q/full*100}%">${q%180===0?`<s>${two(Math.floor(((start+q)%1440)/60))}</s>`:''}</i>`);
    el.innerHTML=`<p><b data-t="from"></b><em data-t="len"></em><b data-t="to"></b></p><div class="x-bar" style="--reg:${reg/full*100}%"><span class="x-fill"></span>${ticks.join('')}<button type="button" data-end="0" role="slider" aria-label="${zh?'請假開始':'Mulai cuti'}" aria-valuemin="0" aria-valuemax="${full}"></button><button type="button" data-end="1" role="slider" aria-label="${zh?'請假結束':'Selesai cuti'}" aria-valuemin="0" aria-valuemax="${full}"></button></div><div class="x-barlab"><span>${zh?'正常':'Normal'} ${reg/60}h</span>${full>reg?`<span style="flex:${(full-reg)/reg}">${zh?'加班':'Lembur'} ${(full-reg)/60}h</span>`:''}</div>`;
    const bar=el.querySelector('.x-bar');bar.querySelector('.x-fill').style.pointerEvents='none';el.querySelector('.x-barlab span').style.flex='1';
    let which=null;const at=x=>{const r=bar.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(x-r.left)/r.width))*full/30)*30};
    const put=(k,v)=>{const A=document.getElementById('leaveStartSel'),B=document.getElementById('leaveEndSel');let S=+A.value,E=+B.value;if(k===0)S=Math.min(Math.max(0,v),E-30);else E=Math.max(Math.min(full,v),S+30);if(S===+A.value&&E===+B.value)return;A.value=String(S);B.value=String(E);A.dispatchEvent(new Event('change',{bubbles:true}));span()};
    bar.addEventListener('pointerdown',ev=>{const v=at(ev.clientX),S=+a.value,E=+b.value,h=ev.target.dataset&&ev.target.dataset.end;which=h!==undefined?+h:Math.abs(v-S)<=Math.abs(v-E)?0:1;bar.classList.add('live');try{bar.setPointerCapture(ev.pointerId)}catch(_){}put(which,v);ev.preventDefault()});
    bar.addEventListener('pointermove',ev=>{if(which!==null)put(which,at(ev.clientX))});for(const k of['pointerup','pointercancel'])bar.addEventListener(k,()=>{which=null;bar.classList.remove('live')});
    bar.addEventListener('keydown',ev=>{const h=ev.target.dataset.end,d={ArrowRight:30,ArrowUp:30,ArrowLeft:-30,ArrowDown:-30}[ev.key];if(h===undefined||!d)return;ev.preventDefault();put(+h,(h==='0'?+document.getElementById('leaveStartSel').value:+document.getElementById('leaveEndSel').value)+d)});
  }
  const bar=el.querySelector('.x-bar'),t=k=>el.querySelector(`[data-t="${k}"]`);bar.style.setProperty('--a',s/full*100+'%');bar.style.setProperty('--b',Math.max(s,e)/full*100+'%');el.classList.toggle('bad',bad);
  t('from').textContent=clock(start,s,zh);t('to').textContent=clock(start,e,zh);t('len').textContent=bad?(zh?'時間不對':'Waktu salah'):`${(e-s)/60} ${zh?'小時':'jam'}`;
  const h=bar.querySelectorAll('button');h[0].setAttribute('aria-valuenow',s);h[0].setAttribute('aria-valuetext',clock(start,s,zh));h[1].setAttribute('aria-valuenow',e);h[1].setAttribute('aria-valuetext',clock(start,e,zh));
}
/* 選特休時，直接寫出「那一天所屬年度」還剩幾小時、請完剩幾小時；那個年度還沒設定就給按鈕 */
function quota(date){
  const el=document.querySelector('.x-alq[data-alq]'),sel=document.getElementById('leaveTypeSel');if(!el||!sel)return;
  if(!_isAnnualLT(sel.value)){el.hidden=true;return}
  const zh=lang==='zh',ay=+el.dataset.alq,total=getAL(ay).total||0,left=alRem(ay),pick=leaveSelection(date),h=pick&&pick.h?pick.h.regularHours||0:0,n=v=>Math.round(v*100)/100,who=ay===curALY()?'':window.MyShiftV4Dialog.annual.name(ay,zh);
  el.hidden=false;el.classList.toggle('need',!(total>0)||h>left);
  el.innerHTML=total>0?`<span><b>${zh?`${who}特休剩 ${n(left)} h`:`${who?who+': sisa':'Sisa'} cuti ${n(left)} jam`}</b><small>${h>left?(zh?`這次要 ${n(h)} h，還差 ${n(h-left)} h`:`Perlu ${n(h)} jam, kurang ${n(h-left)} jam`):(zh?`這次用 ${n(h)} h，請完剩 ${n(left-h)} h`:`Pakai ${n(h)} jam, tersisa ${n(left-h)} jam`)}</small></span><button type="button" data-a="alEdit" data-ay="${ay}">${zh?'改額度':'Ubah'}</button>`
    :`<span><b>${zh?`${who}特休還沒設定`:`${who?who+': k':'K'}uota cuti belum diatur`}</b><small>${zh?'填好總時數就能請，剛才選的時段會留著':'Isi total jam dulu; pilihan waktu tetap tersimpan'}</small></span><button type="button" data-a="alEdit" data-ay="${ay}">${zh?'現在設定':'Atur'}</button>`;
}
if(typeof window.updateLeaveTimePreview==='function'){const orig=window.updateLeaveTimePreview;window.updateLeaveTimePreview=function(date){const r=orig.apply(this,arguments);try{span()}catch(e){}try{quota(date)}catch(e){}return r}}

/* ── 年度統計：十二座輪班塔 ── */
window.rStats=function(){
  const zh=lang==='zh',y=S.statsYr,r=rot(),sh=r?r.h:12,uid=fbUser&&fbUser.uid,daily=Math.max(0,sh-8),M=[];
  for(let mo=1;mo<=12;mo++){const c={mo,早:0,中:0,晚:0,休:0,wd:0,ot:0,lv:0};for(let d=1;d<=dim(y,mo);d++){const s=gs(y,mo,d),k=ek(y,mo,d);if(c[s]!==undefined&&s)c[s]++;if(s&&s!=='休'){c.wd++;if(daily>0)c.ot+=getActualOTForDay(k,daily,sh,uid)}}
    c.h=c.wd*sh;c.ot=sh===12?Math.round(c.ot*10)/10:0;M.push(c)}
  const sum=k=>M.reduce((n,c)=>n+c[k],0),T={wd:sum('wd'),h:sum('h'),ot:Math.round(sum('ot')*10)/10,早:sum('早'),中:sum('中'),晚:sum('晚'),休:sum('休')},cur=y===TY?TM:1;
  const W=340,base=172,slot=W/12,w=17,dx=7,dy=5,u=128/Math.max(1,...M.map(c=>c.wd)),TN={早:['#d3fcec','#52c6a5','#1f6f59','e'],中:['#ffeccb','#f1b765','#9a6421','m'],晚:['#ebe4ff','#9f8eec','#4d3f98','n']};
  // 每一段是一塊有顏色的玻璃：正面往下變透，側面暗、頂面最亮，邊緣一條光
  const defs=`<defs>${Object.values(TN).map(c=>`<linearGradient id="tw-${c[3]}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[1]}" stop-opacity=".95"/><stop offset="1" stop-color="${c[1]}" stop-opacity=".5"/></linearGradient><linearGradient id="tw-${c[3]}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[2]}" stop-opacity=".95"/><stop offset="1" stop-color="${c[2]}" stop-opacity=".6"/></linearGradient>`).join('')}</defs>`;
  const box=(x,yy,h,c,k)=>`<g class="b" style="--i:${k}"><path d="M${x} ${yy-h}h${w}v${h}h-${w}z" fill="url(#tw-${c[3]})"/><path d="M${x+w} ${yy-h}l${dx} -${dy}v${h}l-${dx} ${dy}z" fill="url(#tw-${c[3]}s)"/><path d="M${x} ${yy-h}l${dx} -${dy}h${w}l-${dx} ${dy}z" fill="${c[0]}"/><path d="M${x+.6} ${yy-.6}V${yy-h}H${x+w}" class="hl"/></g>`;
  const towers=M.map((c,i)=>{const x=i*slot+3;let q=base,o='';for(const s of['早','中','晚'])if(c[s]){const h=c[s]*u;o+=box(x,q,h,TN[s],i);q-=h}return`<g class="tw${c.mo===cur?' on':''}" data-mo="${c.mo}">${c.mo===cur?`<rect class="spot" x="${x-3}" y="22" width="${slot}" height="${base-14}" rx="9"/>`:`<rect class="spot" x="${x-3}" y="22" width="${slot}" height="${base-14}" rx="9"/>`}${o}<text x="${x+w/2+2}" y="${base+19}" text-anchor="middle">${c.mo}</text></g>`}).join('');
  const aly=y-1,al=AL[aly]||{total:0},a0=`${aly}-12-26`,a1=`${aly+1}-12-25`;let used=0;for(const k in ALD)if(k>=a0&&k<=a1)used+=ALD[k];const tot=al.total||0,left=Math.max(0,tot-used);
  const cell=c=>`<div data-of="${c.mo}"${c.mo===cur?'':' hidden'}><h3>${zh?c.mo+' 月':'Bulan '+c.mo}</h3><dl>${[[zh?'出勤':'Kerja',c.wd+(zh?' 天':' hari')],[zh?'工時':'Jam',c.h+' h'],[zh?'加班':'Lembur',c.ot+' h'],[zh?'休假':'Libur',c.休+(zh?' 天':' hari')]].map(q=>`<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('')}</dl><p>${['早','中','晚'].filter(s=>c[s]).map(s=>`<span style="--c:${TN[s][1]}">${studioShiftLabel(s)} ${c[s]}</span>`).join('')}</p></div>`;
  return `<div class="modal-bg" data-a="closeStats"><div class="modal-sheet help-sheet stats-sheet x-stats" role="dialog" aria-modal="true" aria-label="${zh?'年度統計':'Statistik tahunan'}" onclick="event.stopPropagation()"><div class="modal-handle"></div>
   <div class="x-month period-nav stats-year-nav" role="group" aria-label="${zh?'切換統計年度':'Pilih tahun statistik'}"><button type="button" class="v4-round prev" onclick="S.statsYr=${y-1};render()" aria-label="${zh?'上一年':'Tahun sebelumnya'}">${uiIcon('chevron',18)}</button><div aria-live="polite"><h1>${y}${zh?' 年度統計':' · Statistik'}</h1></div><button type="button" class="v4-round" onclick="S.statsYr=${y+1};render()" aria-label="${zh?'下一年':'Tahun berikutnya'}">${uiIcon('chevron',18)}</button></div>
   <div class="x-total"><strong>${T.wd}<small>${zh?'天出勤':'hari kerja'}</small></strong><span>${T.h.toLocaleString('en-US')} h ${zh?'總工時':'total'}</span><span>${T.ot.toLocaleString('en-US')} h ${zh?'加班':'lembur'}</span></div>
   <div class="x-mix">${[['早','sun'],['中','sunset'],['晚','moon'],['休','mug']].filter(q=>T[q[0]]).map(q=>`<div>${obj(q[1],40)}<b>${T[q[0]]}</b><small>${q[0]==='休'?(zh?'休假':'Libur'):studioShiftLabel(q[0])}</small></div>`).join('')}</div>
   <div class="x-towers"><svg viewBox="0 0 ${W} 198" role="img" aria-label="${zh?'每月出勤天數':'Hari kerja per bulan'}：${M.map(c=>`${c.mo}${zh?'月':''} ${c.wd}`).join('、')}">${defs}<path class="floor" d="M-4 ${base+3}L10 ${base-12}H350L336 ${base+3}Z"/>${towers}</svg><div class="x-hit">${M.map(c=>`<button type="button" data-stat="${c.mo}" aria-label="${zh?c.mo+' 月':'Bulan '+c.mo}" aria-pressed="${c.mo===cur}"></button>`).join('')}</div></div>
   <div class="x-read" aria-live="polite">${M.map(cell).join('')}</div>
   ${tot>0?`<div class="x-al">${obj('annual',46)}<span><strong>${zh?'特休':'Cuti tahunan'} · ${zh?'剩':'sisa'} ${left} h</strong><i><u style="width:${Math.min(100,used/tot*100).toFixed(1)}%"></u></i><small>${zh?'已用':'Terpakai'} ${used} / ${tot} h · ${aly}/12/26 – ${aly+1}/12/25</small></span></div>`:''}
   <button class="modal-done" data-a="closeStats">${t('done')}</button></div></div>`;
};
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-stat]');if(!b)return;const root=b.closest('.x-stats'),mo=b.dataset.stat;root.querySelectorAll('[data-stat]').forEach(q=>q.setAttribute('aria-pressed',String(q===b)));root.querySelectorAll('.tw').forEach(q=>q.classList.toggle('on',q.dataset.mo===mo));root.querySelectorAll('[data-of]').forEach(q=>{q.hidden=q.dataset.of!==mo})});

/* ── 天氣與警報設定：一項一列，橫幅與通知兩個開關並排 ── */
const ALERT={earthquake:'quake',typhoon:'typhoon',storm:'wstorm',heavyRain:'wheavy',rain:'umbrella',strongWind:'wind',heat:'wheat',cold:'wcold',fog:'wfog'},NOTIFY={typhoon:'notifyTyphoon',storm:'notifyStorm',heavyRain:'notifyHeavyRain',rain:'notifyRain',strongWind:'notifyStrongWind',heat:'notifyHeat',cold:'notifyCold',fog:'notifyFog',earthquake:'notifyEarthquake'};
window.userPrefsModalHtml=function(){
  if(!showUserPrefs)return'';
  const zh=lang==='zh',up=USER_PREFS,cfg=APP_CFG.wxAlerts||{},fxOn=APP_CFG.visualFx&&APP_CFG.visualFx.enabled!==false,wxOn=cfg.master!==false,ntOn=cfg.notifyEnabled!==false,perm=getNotifyPermission(),off=`<small class="x-off">${zh?'管理員已停用':'Dimatikan admin'}</small>`;
  let status='';
  if(wxData){
    const cur=_wxCurrentView(wxData).temp??wxData.temp,hot=cfg.heatThreshold||36,cold=cfg.coldThreshold||10,n=new Date(),nh=`${n.getFullYear()}-${two(n.getMonth()+1)}-${two(n.getDate())}T${two(n.getHours())}`,hi=wxData.hTime&&wxData.hPrec?wxData.hTime.findIndex(s=>s.startsWith(nh)):-1,pop=hi>=0?_normalPop(wxData.hPrec[hi]):null;
    const obs=_rainObsMeta(_stationHere()?.rainObservation),act=typeof evaluateWxAlerts==='function'?evaluateWxAlerts().filter(a=>!a.elsewhere).length:0,st=geoState.status,place=_gpsPlaceText();
    const where=wxData.locationSource==='manual'?(zh?'手選地點':'Pilihan manual'):wxData.locationSource==='last-known'?(zh?'最後定位':'Lokasi terakhir'):st==='denied'?(zh?'定位權限被拒：到手機設定允許位置後，按「重新抓天氣」':'Lokasi ditolak; aktifkan di pengaturan'):st==='fallback'?(geoState.msg||''):st==='locating'?(zh?'定位中…':'Mencari lokasi…'):st==='ok'&&geoState.accuracy?`GPS ±${geoState.accuracy} m`:'';
    status=`<section class="x-pcard x-pstat ${act?'alert':''}">${obj(act?'typhoon':'shield',58)}<div><strong>${act?(zh?`${act} 個警報進行中`:`${act} peringatan aktif`):(zh?'目前沒有警報':'Tidak ada peringatan')}</strong><p>${cur}° · ${zh?'降雨':'hujan'} ${pop===null?'—':pop+'%'} · ${obs?.rainNowKnown?(obs.raining?(zh?`雨量站測得 ${_rainMm(obs.r10)} mm`:'hujan tercatat'):(zh?'雨量站沒測到雨':'stasiun kering')):(zh?'附近沒有可用雨量站':'tanpa stasiun hujan')}</p><p>${zh?`高溫 ${hot}° 以上、低溫 ${cold}° 以下會提醒`:`Peringatan di atas ${hot}° / di bawah ${cold}°`}</p><small>${place?esc(place)+' · ':''}${esc(where)}</small></div></section>`;
  }
  const permBox=perm==='granted'?'':`<section class="x-pcard x-perm ${perm}">${obj('bell',46)}<div><strong>${perm==='denied'?(zh?'手機通知被封鎖':'Notifikasi diblokir'):perm==='unsupported'?(zh?'這台裝置不支援通知':'Perangkat tidak mendukung'):(zh?'還沒允許手機通知':'Notifikasi belum diizinkan')}</strong><p>${perm==='denied'?(zh?'到手機設定 → 應用程式 → 瀏覽器 → 通知，改成允許':'Aktifkan lewat pengaturan perangkat'):perm==='unsupported'?(zh?'畫面上的橫幅仍會顯示':'Spanduk tetap tampil'):(zh?'允許後，警報會直接跳出通知':'Izinkan agar peringatan muncul')}</p></div>${perm!=='denied'&&perm!=='unsupported'?`<button type="button" onclick="requestNotifyPermission()">${zh?'允許':'Izinkan'}</button>`:''}</section>`;
  const both=(icon,title,sub,a,b,cls='')=>`<div class="x-prow ${cls}">${obj(icon,42)}<span><strong>${title}</strong>${sub||''}</span>${a}${b}</div>`;
  const rows=_USR_ALERTS.map(a=>{const okA=cfg[a.id]!==false,okN=cfg[NOTIFY[a.id]]!==false,title=zh?a.titleZh:a.titleId;
    return both(ALERT[a.id]||'bell',title,okA&&okN?'':okA?`<small class="x-off">${zh?'通知由管理員停用':'Notifikasi dimatikan admin'}</small>`:okN?`<small class="x-off">${zh?'橫幅由管理員停用':'Spanduk dimatikan admin'}</small>`:off,_miniSwitch(!!(up.wxItems&&up.wxItems[a.id]!==false)&&okA,`setUserPref('wxItems.${a.id}',!USER_PREFS.wxItems.${a.id})`,!okA,a.color,title+(zh?'橫幅':' banner')),_miniSwitch(!!(up.wxNotifyItems&&up.wxNotifyItems[a.id]!==false)&&okN,`setUserPref('wxNotifyItems.${a.id}',!USER_PREFS.wxNotifyItems.${a.id})`,!okN,a.color,title+(zh?'通知':' notifikasi')))}).join('');
  const fx=Object.assign({weather:true,animals:true,seasonal:true,sound:true},up.fxDetail||{}),one=(icon,title,sub,sw)=>`<div class="x-prow one">${obj(icon,42)}<span><strong>${title}</strong><small>${sub}</small></span>${sw}</div>`;
  const fxRows=[['weather','wrain','天氣動畫','Animasi cuaca','雨、雪、雷電、霧、強風、冷熱','Hujan, salju, petir, kabut, angin'],['animals','flower','身邊的動物','Satwa di sekitar','附近真的被拍到的動物、叫聲和飛過的鳥','Satwa yang difoto di sekitar, suara, dan burung terbang'],['seasonal','annual','附近開的花','Bunga di sekitar','這個月附近正在開花的植物','Tumbuhan yang sedang berbunga di sekitar'],['sound','bell','環境音效','Suara ambience','實地錄製的雨、風，和附近動物的叫聲','Hujan, angin, dan suara satwa sekitar']].map(q=>one(q[1],zh?q[2]:q[3],zh?q[4]:q[5],_miniSwitch(fx[q[0]]!==false,`setUserPref('fxDetail.${q[0]}',!USER_PREFS.fxDetail.${q[0]})`,!fxOn,'',zh?q[2]:q[3]))).join('');
  return `<div class="modal-bg" onclick="closeUserPrefs()"><div class="modal-sheet help-sheet user-prefs-sheet x-prefs" role="dialog" aria-modal="true" aria-label="${zh?'天氣與警報設定':'Pengaturan cuaca'}" onclick="event.stopPropagation()"><div class="modal-handle"></div>
   <h2 class="modal-title">${zh?'天氣與警報設定':'Cuaca & peringatan'}</h2>${status}${permBox}
   <div class="x-pbtns"><button type="button" onclick="forceReloadWx()">${uiIcon('refresh',17)}${zh?'重新抓天氣':'Muat ulang cuaca'}</button>${perm==='granted'?`<button type="button" onclick="testNotification()">${uiIcon('bell',17)}${zh?'測試通知':'Uji notifikasi'}</button>`:''}</div>
   <section class="x-pcard x-plist"><div class="x-phead"><h3>${zh?'要提醒哪些':'Peringatan'}</h3><span>${zh?'畫面橫幅':'Spanduk'}</span><span>${zh?'手機通知':'Notifikasi'}</span></div>
    ${both('shield',zh?'全部':'Semua',wxOn&&ntOn?`<small>${zh?'關掉後下面全部不提醒':'Mematikan semua di bawah'}</small>`:off,_miniSwitch(up.wxMaster!==false&&wxOn,"setUserPref('wxMaster',!USER_PREFS.wxMaster)",!wxOn,'#fff',zh?'警報橫幅':'Banner peringatan'),_miniSwitch(up.wxNotify!==false&&ntOn,"setUserPref('wxNotify',!USER_PREFS.wxNotify)",!ntOn,'#fff',zh?'手機通知':'Notifikasi perangkat'),'all')}
    <div class="${up.wxMaster===false&&up.wxNotify===false?'x-dim':''}">${rows}</div></section>
   <section class="x-pcard x-plist"><div class="x-phead"><h3>${zh?'動畫與音效':'Animasi & suara'}</h3></div>${one('firework',zh?'全部效果':'Semua efek',fxOn?(zh?'關掉後下面全部停止':'Mematikan semua di bawah'):(zh?'管理員已停用':'Dimatikan admin'),_miniSwitch(up.visualFx!==false&&fxOn,"setUserPref('visualFx',!USER_PREFS.visualFx)",!fxOn,'',zh?'動畫與音效':'Animasi dan suara'))}<div class="${up.visualFx===false||!fxOn?'x-dim':''}">${fxRows}</div></section>
   <button class="modal-done" onclick="closeUserPrefs()">${t('done')}</button></div></div>`;
};
})();
