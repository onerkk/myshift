/* MyShift v4 — 更多頁（帳號、外觀、偏好、功能捷徑、工具列）
   動作與原版相同。沉浸光景控制、單位選擇、請假統計三塊有即時掛鉤與較多條件，沿用原輸出，包在 .v4-legacy 內重新上樣式。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
/* 識別證：會隨手指傾斜的立體卡；帳號動作收在卡片下緣 */
window.fbBarHtml=function(){
  const zh=lang==='zh';
  if(!fbUser)return `<section class="v4-root x-badge out"><span class="x-clip" aria-hidden="true"></span><div class="x-id" data-tilt><span class="x-face3">${obj('user',76,uiIcon('user',40))}</span><span class="x-who"><small>${zh?'尚未登入':'Belum masuk'}</small><strong>${zh?'讓班表隨你同步':'Sinkronkan jadwal'}</strong><em>${zh?'登入以備份班表與請假資料':'Login untuk mencadangkan jadwal dan cuti'}</em></span></div><button class="v4-btn primary account-login" onclick="fbLogin()" id="loginBtn" ${fbLoginPending?'disabled':''}>${fbLoginPending?(zh?'登入中…':'Memuat…'):(zh?'Google 登入':'Login Google')}</button></section>`;
  const name=fbUser.displayName||fbUser.email||'',busy=fbLoginPending||fbLogoutPending,s=gs(TY,TM,TD),key={'早':'early','中':'mid','晚':'night','休':'off'}[s]||'none';
  const unit=S.unit?esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit):(zh?'尚未選擇單位':'Unit belum dipilih');
  return `<section class="v4-root x-badge v4-s-${key}" aria-busy="${busy}"><span class="x-clip" aria-hidden="true"></span><div class="x-id" data-tilt><span class="x-face3">${fbUser.photoURL?`<img src="${esc(fbUser.photoURL)}" alt="" referrerpolicy="no-referrer">`:obj('user',76,uiIcon('user',40))}</span><span class="x-who"><small class="unit">${unit}</small><strong>${esc(name)}</strong>${fbUser.displayName&&fbUser.email?`<em class="account-email">${esc(fbUser.email)}</em>`:''}<b><i></i>${zh?'已登入':'Masuk'}</b></span><span class="x-today">${obj(typeof UI3D!=='undefined'?UI3D.shift(s):'',44)}<small>${s==='休'?(zh?'今天休假':'Libur'):(zh?'今天':'')+esc(studioShiftLabel(s))}</small></span></div>
    <div class="x-acct"><button type="button" class="account-switch" onclick="fbSwitchAccount()" ${busy?'disabled':''}>${fbLoginPending?(zh?'正在切換…':'Mengganti…'):(zh?'切換帳號':'Ganti akun')}</button><button type="button" class="account-logout" onclick="fbLogout()" ${busy?'disabled':''}>${fbLogoutPending?(zh?'登出中…':'Keluar…'):(zh?'登出':'Keluar')}</button></div></section>`;
};
/* 全部工具一次看完，每個只出現一次 */
window.uiFeatureDirectoryHtml=function(){
  const zh=lang==='zh',tile=(attr,icon,label,cls='',tag='button')=>`<${tag} class="${cls}" ${attr}>${obj(icon,46)}<b>${label}</b></${tag}>`;
  return `<div class="v4-root x-kit" role="group" aria-label="${zh?'全部工具':'Semua alat'}">`
   +tile('data-a="salOpen"','pay',zh?'薪資設定':'Atur gaji')
   +tile('data-a="alEdit"','annual',zh?'特休額度':'Cuti tahunan')
   +tile('data-a="stats"','chart',zh?'年度統計':'Statistik')
   +tile('data-find aria-haspopup="dialog"','search',zh?'快速查班':'Cari shift')
   +tile('data-a="share"','plane',zh?'分享班表':'Bagikan')
   +tile('onclick="openWxLocation()"','pin',zh?'天氣地點':'Lokasi cuaca')
   +tile('data-a="prefs"','bell',zh?'天氣警報':'Peringatan')
   +tile('href="radar2.html"','umbrella',zh?'立體雷達':'Radar 3D','','a')
   +tile('href="index.html?w=1"','sunset',zh?'今日顯示':'Layar hari ini','','a')
   +tile('data-a="featureGuide"','compass',zh?'功能導覽':'Panduan')
   +tile('data-a="help"','book',zh?'使用說明':'Bantuan')
   +(isAdmin()?tile('data-a="leavesOv"','people',zh?'單位請假':'Cuti unit'):'')
   +tile('data-a="reset"','swap',zh?'重設輪班':'Atur ulang','danger')+'</div>';
};
/* 識別證跟著手指傾斜；放開回正 */
if(document.addEventListener&&typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const lean=e=>{const el=e.target.closest&&e.target.closest('[data-tilt]');if(!el)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.setProperty('--rx',(-y*16).toFixed(1)+'deg');el.style.setProperty('--ry',(x*20).toFixed(1)+'deg');el.style.setProperty('--gx',(x*100+50).toFixed(0)+'%')},flat=()=>document.querySelectorAll('[data-tilt]').forEach(el=>{for(const k of['--rx','--ry','--gx'])el.style.removeProperty(k)});
  document.addEventListener('pointermove',lean,{passive:true});document.addEventListener('pointerdown',lean,{passive:true});for(const k of['pointerup','pointercancel','pointerleave'])document.addEventListener(k,flat,{passive:true});
}
/* Personal leave uses the same period, rates and rounding as the salary page. */
function orderedLeaves(date){
  return myLeave(date).slice().sort((a,b)=>a.startOffset-b.startOffset||String(a.docId||'').localeCompare(String(b.docId||'')));
}
function personalImpact(y,m){
  const amounts=new Map(),range=getSalaryPeriodRange(y,m),overrides={};
  const days=Object.keys(leavesCache).sort().filter(key=>key>=range.start&&key<=range.end&&myLeave(key).length);
  const current=days.length?calcSalaryEst(y,m):null;
  if(!current)return {current,baseline:null,amounts};
  for(const key of days)overrides[key]=getPayrollLeaves(key).filter(l=>l._legacy);
  const options={leaveOverrides:overrides,nightFit:current.nightFit,nightCalibration:current.nightCalibration};
  const baseline=calcSalaryEst(y,m,options);
  let previous=baseline;
  for(const key of days){
    for(const entry of orderedLeaves(key)){
      overrides[key].push(entry);
      const next=calcSalaryEst(y,m,options);
      amounts.set(entry,previous.net-next.net);
      previous=next;
    }
  }
  return {current,baseline,amounts};
}
window.personalLossLabel=function(amount){
  const zh=lang==='zh';
  const label=amount<0?(zh?'本次預估增加':'Estimasi kenaikan'):(zh?'本次預估損失':'Estimasi kehilangan');
  const value=amount==null?(zh?'待試算':'Belum tersedia'):'NT$ '+Math.abs(amount).toLocaleString('en-US');
  return `<span class="pl-cost"><small>${label}</small><b>${value}</b></span>`;
};
window.personalDayAmounts=function(date){
  if(!fbUser||payrollLeaveState.uid!==fbUser.uid||!payrollLeaveState.ownHistoryLoaded||payrollLeaveState.loading||payrollLeaveState.error)return new Map();
  const [y,m,d]=date.split('-').map(Number),defaultMonth=new Date(y,m-1+(d>25?1:0),1);
  const months=[salPeriodKey(PAY_VIEW.y,PAY_VIEW.m),salPeriodKey(defaultMonth.getFullYear(),defaultMonth.getMonth()+1),...Object.keys(SAL.monthly||{})];
  for(const key of new Set(months)){
    const [yy,mm]=key.split('-').map(Number),range=getSalaryPeriodRange(yy,mm);
    if(range.start<=date&&date<=range.end)return personalImpact(yy,mm).amounts;
  }
  return new Map();
};
window.uiLeaveSummaryHtml=function(){
  const tr=(zh,id)=>lang==='zh'?zh:id;
  const shell=content=>`<section class="v4-root x-card personal-leave" id="ds-more-leave" tabindex="-1"><header class="v4-sec-head"><span class="v4-sec-ic">${obj('leave',42,studioIcon('leave',20))}</span><h2>${tr('我的請假','Cuti saya')}</h2></header>${content}</section>`;
  if(!fbUser)return shell(`<button class="v4-btn" onclick="fbLogin()">${tr('使用 Google 登入查看','Masuk dengan Google')}</button>`);
  const {y,m}=PAY_VIEW, range=getSalaryPeriodRange(y,m);
  const nav=`<div class="pl-period"><button class="v4-round prev" data-a="payPrev" aria-label="${tr('上一期','Sebelumnya')}">${uiIcon('chevron',16)}</button><div><b>${salPeriodKey(y,m)}</b><small>${range.start} – ${range.end}</small></div><button class="v4-round" data-a="payNext" aria-label="${tr('下一期','Berikutnya')}">${uiIcon('chevron',16)}</button></div>`;
  if(payrollLeaveState.error)return shell(nav+`<button class="v4-btn" onclick="loadLeaves()">${tr('資料載入失敗，重新載入','Gagal memuat. Coba lagi')}</button>`);
  if(payrollLeaveState.loading||payrollLeaveState.uid!==fbUser.uid||!payrollLeaveState.ownHistoryLoaded)return shell(nav+`<p role="status">${tr('正在讀取個人紀錄…','Memuat catatan Anda…')}</p>`);
  const rows=[];
  const {current,baseline,amounts}=personalImpact(y,m);
  let regular=0,missed=0;
  const hour=n=>Number(n.toFixed(2))+' h';
  for(const key of Object.keys(leavesCache).sort().reverse()){
    if(key<range.start||key>range.end)continue;
    const entries=myLeave(key);
    if(!entries.length)continue;
    const [yy,mm,dd]=key.split('-').map(Number),rule=getShiftWorkRule(yy,mm,dd);
    const scheduled=rule.overtimeMinutes/60;
    const missedDay=Math.max(0,scheduled-getActualOTForDay(key,scheduled,rule.shiftHours,fbUser.uid,entries));
    missed+=missedDay;
    const records=orderedLeaves(key).map(l=>{
      const h=leaveHoursDetail(l),lt=getLT(l.leaveType);
      regular+=h.regularHours;
      const onlyOT=h.regularHours===0&&h.overtimeHours>0;
      const label=onlyOT?tr('未加班','Tidak lembur'):lt?tr(lt.name,lt.nameId||lt.name):l.leaveType;
      return `<div class="pl-entry"><strong>${esc(label||tr('未加班','Tidak lembur'))}</strong><span>${esc(formatLeaveRange(l,key))}</span><small>${onlyOT?'':tr('請假','Cuti')+' '+hour(h.regularHours)}${onlyOT?tr('未加班','Tidak lembur')+' '+hour(h.overtimeHours):h.overtimeHours?' · '+tr('未加班','Tidak lembur')+' '+hour(h.overtimeHours):''}</small>${personalLossLabel(amounts.get(l))}</div>`;
    }).join('');
    rows.push(`<article><header><b>${key}</b><span>${tr('當日未加班','Tidak lembur')} ${hour(missedDay)}</span></header>${records}</article>`);
  }
  const loss=baseline?baseline.net-current.net:rows.length?null:0;
  const money=n=>'NT$ '+n.toLocaleString('en-US');
  const metrics=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`;
  const breakdown=baseline?`<dl class="ds-impact-lines">${[
    [tr('請假扣薪','Potongan cuti'),current.leaveDed-baseline.leaveDed],
    [tr('少領加班費','Selisih lembur'),baseline.otPay+baseline.holidayPay-current.otPay-current.holidayPay],
    [tr('夜點費差額','Selisih tunjangan malam'),baseline.nightPay-current.nightPay]
  ].map(([label,amount])=>`<div><dt>${label}</dt><dd>${money(amount)}</dd></div>`).join('')}</dl>`:'';
  return shell(nav+`<div class="pl-impact"><small>${loss<0?tr('預估實領增加','Estimasi kenaikan bersih'):tr('請假造成的預估實領損失','Estimasi kehilangan gaji bersih')}</small><strong>${loss===null?tr('尚無計薪資料','Data gaji belum tersedia'):money(Math.abs(loss))}</strong>${breakdown}</div><div class="pl-hours">${metrics(tr('請假時數','Jam cuti'),hour(regular))}${metrics(tr('未加班時數','Jam tidak lembur'),hour(missed))}</div><div class="pl-records">${rows.join('')||tr('本薪資期沒有個人請假紀錄','Tidak ada cuti pada periode ini')}</div><div class="x-alpills"><button class="v4-pill" data-a="alEdit" data-ay="${curALY()}">${tr('特休餘額','Sisa cuti tahunan')} · ${getAL().total>0?hour(alRem()):tr('設定','Atur')}</button>${window.MyShiftV4Dialog&&MyShiftV4Dialog.annual.showNext()?`<button class="v4-pill" data-a="alEdit" data-ay="${curALY()+1}">${tr('明年度特休','Cuti tahun depan')} · ${getAL(curALY()+1).total>0?hour(alRem(curALY()+1)):tr('設定','Atur')}</button>`:''}</div>`);
};
window.uiMoreHtml=function(y,m){
  const zh=lang==='zh',lunarOn=!!S.showLunar,soundOn=!WxSfx.isMuted(),appearance=typeof MyShiftAppearance!=='undefined'?MyShiftAppearance.get():'auto',compact=!!(document.documentElement.hasAttribute&&document.documentElement.hasAttribute('data-compact'));
  const sw=(attr,icon,title,sub,on)=>`<button class="x-row x-switch" ${attr} role="switch" aria-checked="${on}">${obj(icon,44)}<span><strong>${title}</strong><small>${sub}</small></span><i class="x-knob${on?' on':''}" aria-hidden="true"></i></button>`;
  const legacy=(html,id)=>html?`<div class="v4-root v4-slab v4-legacy"${id?` id="ds-more-${id}" tabindex="-1"`:''}>${html}</div>`:'';
  const scene=natureControlsHtml(),unit=uiUnitControlHtml();
  const unitPanel=unit&&fbUser&&!S.lockedUnit&&!isAdmin()&&!unitConfigAvailable()
    ?`<section class="unit-control"><span>${studioIcon('shield',19)}</span><div><strong>${zh?'查看單位':'Unit yang ditampilkan'}</strong><div id="unitConfigHint">${unitConfigStatusHtml()}</div></div></section>`
    :unit;
  const looks=`<section class="v4-root x-card x-looks" id="ds-more-appearance" tabindex="-1"><div class="x-head"><h2>${zh?'畫面與聲音':'Tampilan & suara'}</h2></div>
    <div class="x-skies" role="group" aria-label="${zh?'外觀模式':'Mode tampilan'}">${[['auto',zh?'自動':'Otomatis','sunset'],['light',zh?'日間':'Terang','sun'],['dark',zh?'夜間':'Gelap','moon']].map(([value,label,icon])=>`<button type="button" class="is-${value}" onclick="MyShiftAppearance.set('${value}')" aria-pressed="${appearance===value}">${obj(icon,52,studioIcon(icon==='moon'?'moon':'sun',24))}<b>${label}</b></button>`).join('')}</div>
    <p class="x-tip">${zh?'自動：依所在地日出日落切換（沒有定位時 05:00／19:00）':'Otomatis mengikuti matahari terbit/terbenam (tanpa lokasi 05.00 / 19.00)'}</p>
    <div class="x-row x-static">${obj('user',44,uiIcon('user',22))}<span><strong>${zh?'顯示語言':'Bahasa'}</strong></span><div class="x-lang" role="group" aria-label="${zh?'顯示語言':'Bahasa'}"><button data-a="lzh" aria-pressed="${lang==='zh'}">中文</button><button data-a="lid" aria-pressed="${lang==='id'}">Indonesia</button></div></div>
    ${sw('data-a="lunar"','lunar',zh?'農曆與宜忌':'Kalender lunar',lunarOn?(zh?'在班表中顯示':'Tampil di kalender'):(zh?'目前隱藏':'Disembunyikan'),lunarOn)}${sw('data-a="sfx"','bell',zh?'自然音與按鍵聲':'Suara alam & tombol',soundOn?(zh?'已開啟':'Aktif'):(zh?'已靜音':'Dimatikan'),soundOn)}${sw('data-density','cal',zh?'精簡班表':'Kalender ringkas',zh?'月曆只留日期、班別與重點':'Hanya tanggal, shift dan tanda',compact)}</section>`;
  return uiFeatureDirectoryHtml()+legacy(unitPanel)+uiLeaveSummaryHtml()+looks+legacy(scene,'scene');
};
if(typeof render==='function')render();
})();
