/* MyShift v4 — 更多頁（帳號、外觀、偏好、功能捷徑、工具列）
   動作與原版相同。沉浸光景控制、單位選擇、請假統計三塊有即時掛鉤與較多條件，沿用原輸出，包在 .v4-legacy 內重新上樣式。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
window.fbBarHtml=function(){
  const zh=lang==='zh';
  if(!fbUser)return `<div class="v4-root v4-slab v4-account out"><span class="v4-avatar">${uiIcon('user',24)}</span><span class="v4-account-copy"><strong>${zh?'讓班表隨你同步':'Sinkronkan jadwal Anda'}</strong><small>${zh?'登入以備份班表與請假資料':'Login untuk mencadangkan jadwal dan cuti'}</small></span><button class="v4-btn primary account-login" onclick="fbLogin()" id="loginBtn" ${fbLoginPending?'disabled':''}>${fbLoginPending?(zh?'登入中…':'Memuat…'):(zh?'Google 登入':'Login Google')}</button></div>`;
  const name=fbUser.displayName||fbUser.email||'',pic=fbUser.photoURL?`<img src="${esc(fbUser.photoURL)}" alt="" referrerpolicy="no-referrer">`:uiIcon('user',24),busy=fbLoginPending||fbLogoutPending;
  return `<div class="v4-root v4-slab v4-account" aria-busy="${busy}"><div class="v4-account-top"><span class="v4-avatar">${pic}</span><span class="v4-account-copy"><strong>${esc(name)}</strong>${fbUser.displayName&&fbUser.email?`<small class="account-email">${esc(fbUser.email)}</small>`:''}<small class="unit">${S.unit?esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit):(zh?'尚未選擇單位':'Unit belum dipilih')}</small></span><span class="v4-sync"><i></i>${zh?'已登入':'Masuk'}</span></div><div class="v4-account-actions"><button type="button" class="v4-btn account-switch" onclick="fbSwitchAccount()" ${busy?'disabled':''}>${fbLoginPending?(zh?'正在切換…':'Mengganti…'):(zh?'切換其他帳號':'Ganti akun')}</button><button type="button" class="v4-btn account-logout" onclick="fbLogout()" ${busy?'disabled':''}>${fbLogoutPending?(zh?'登出中…':'Keluar…'):(zh?'登出':'Keluar')}</button></div></div>`;
};
window.uiFeatureDirectoryHtml=function(){
  const zh=lang==='zh',tile=(attr,icon,b,s)=>`<button ${attr}><span>${icon}</span><b>${b}</b><small>${s}</small></button>`;
  return `<div class="v4-root v4-features"><div class="v4-kicker"><h2>${zh?'功能捷徑':'Pintasan fitur'}</h2></div><div class="v4-feature-grid">${tile('data-a="salOpen"',obj('pay',46,studioIcon('money',22)),zh?'計薪區間與規則':'Periode & aturan gaji',zh?'每月獨立設定':'Per bulan')}${tile('data-a="alEdit"',obj('annual',46,studioIcon('vacation',22)),zh?'特休額度':'Kuota cuti tahunan',zh?'查看與調整餘額':'Lihat & atur kuota')}${tile('onclick="openWxLocation()"',obj('pin',46,studioIcon('location',22)),zh?'天氣地點':'Lokasi cuaca',zh?'定位或手選地點':'GPS atau pilih lokasi')}${tile('data-a="prefs"',obj('bell',46,uiIcon('settings',22)),zh?'動畫與警報':'Animasi & peringatan',zh?'分類開關與通知':'Sakelar & notifikasi')}</div></div>`;
};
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
  const shell=content=>`<section class="v4-root v4-slab personal-leave" id="ds-more-leave" tabindex="-1"><header class="v4-sec-head"><span class="v4-sec-ic">${obj('leave',42,studioIcon('leave',20))}</span><h2>${tr('我的請假','Cuti saya')}</h2></header>${content}</section>`;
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
  return shell(nav+`<div class="pl-impact"><small>${loss<0?tr('預估實領增加','Estimasi kenaikan bersih'):tr('請假造成的預估實領損失','Estimasi kehilangan gaji bersih')}</small><strong>${loss===null?tr('尚無計薪資料','Data gaji belum tersedia'):money(Math.abs(loss))}</strong>${breakdown}</div><div class="pl-hours">${metrics(tr('請假時數','Jam cuti'),hour(regular))}${metrics(tr('未加班時數','Jam tidak lembur'),hour(missed))}</div><div class="pl-records">${rows.join('')||tr('本薪資期沒有個人請假紀錄','Tidak ada cuti pada periode ini')}</div><button class="v4-pill" data-a="alEdit">${tr('特休餘額','Sisa cuti tahunan')} · ${getAL().total>0?hour(alRem()):tr('設定','Atur')}</button>`);
};
window.uiMoreHtml=function(y,m){
  const zh=lang==='zh',lunarOn=!!S.showLunar,soundOn=!WxSfx.isMuted(),appearance=typeof MyShiftAppearance!=='undefined'?MyShiftAppearance.get():'auto';
  const row=(action,icon,title,sub,cls='')=>`<button class="v4-setrow ${cls}" data-a="${action}"><span class="v4-setrow-ic">${obj({featureGuide:'compass',stats:'chart',share:'plane',help:'book',prefs:'bell',leavesOv:'people',reset:'swap'}[action],36,uiIcon(icon,20))}</span><span class="v4-setrow-copy"><strong>${title}</strong><small>${sub}</small></span>${uiIcon('chevron',17)}</button>`;
  const sw=(action,icon,title,sub,on)=>`<button class="v4-setrow" data-a="${action}" role="switch" aria-checked="${on}"><span class="v4-setrow-ic">${obj({lunar:'lunar',sfx:'bell'}[action],36,uiIcon(icon,20))}</span><span class="v4-setrow-copy"><strong>${title}</strong><small>${sub}</small></span><span class="v4-switch-knob${on?' on':''}" aria-hidden="true"><i></i></span></button>`;
  const group=(title,body,id)=>`<div class="v4-root v4-slab v4-setgroup"${id?` id="ds-more-${id}" tabindex="-1"`:''}><h2>${title}</h2>${body}</div>`;
  const legacy=(html,id)=>html?`<div class="v4-root v4-slab v4-legacy"${id?` id="ds-more-${id}" tabindex="-1"`:''}>${html}</div>`:'';
  const scene=natureControlsHtml(),unit=uiUnitControlHtml();
  const unitPanel=unit&&fbUser&&!S.lockedUnit&&!isAdmin()&&!unitConfigAvailable()
    ?`<section class="unit-control"><span>${studioIcon('shield',19)}</span><div><strong>${zh?'查看單位':'Unit yang ditampilkan'}</strong><div id="unitConfigHint">${unitConfigStatusHtml()}</div></div></section>`
    :unit;
  const sections=[
    ['leave','leave',zh?'請假':'Cuti'],
    ['appearance','sun',zh?'外觀':'Tampilan'],
    ...(scene?[['scene','cloud',zh?'光景':'Suasana']]:[]),
    ['tools','calendar',zh?'工具':'Alat']
  ];
  const index=`<div class="v4-root ds-index" role="group" aria-label="${zh?'前往設定區塊':'Buka pengaturan'}">
    ${sections.map(([key,icon,name])=>`<button type="button" aria-controls="ds-more-${key}" data-studio-jump="ds-more-${key}"><span>${obj({leave:'leave',sun:'sun',cloud:'wpartn',calendar:'gear'}[icon],36,studioIcon(icon,21))}</span>${name}</button>`).join('')}
  </div>`;
  return index+uiFeatureDirectoryHtml()+uiLeaveSummaryHtml()+group(zh?'介面外觀':'Tampilan',`<p class="v4-hint first">${zh?'日間清晰、夜間柔和；自動模式依所在地日出日落切換（無定位時 05:00／19:00）。':'Mode otomatis mengikuti matahari terbit/terbenam (tanpa lokasi: 05.00 / 19.00).'}</p><div class="v4-seg" role="group" aria-label="${zh?'外觀模式':'Mode tampilan'}">${[['auto',zh?'自動':'Otomatis','clock'],['light',zh?'日間':'Terang','sun'],['dark',zh?'夜間':'Gelap','moon']].map(([value,label,icon])=>`<button type="button" onclick="MyShiftAppearance.set('${value}')" aria-pressed="${appearance===value}">${studioIcon(icon,18)}${label}</button>`).join('')}</div>`,'appearance')
   +group(zh?'偏好設定':'Preferensi',`<div class="v4-setrow static"><span class="v4-setrow-ic">${obj('user',36,uiIcon('user',20))}</span><span class="v4-setrow-copy"><strong>${zh?'顯示語言':'Bahasa'}</strong></span><div class="v4-seg small" role="group" aria-label="${zh?'顯示語言':'Bahasa'}"><button class="${lang==='zh'?'active':''}" data-a="lzh" aria-pressed="${lang==='zh'}">中文</button><button class="${lang==='id'?'active':''}" data-a="lid" aria-pressed="${lang==='id'}">Indonesia</button></div></div>${sw('lunar','moon',zh?'農曆與宜忌':'Kalender lunar',lunarOn?(zh?'在班表中顯示':'Tampil di kalender'):(zh?'目前隱藏':'Disembunyikan'),lunarOn)}${sw('sfx','sound',zh?'真實自然音與按鍵聲':'Suara alam & tombol',soundOn?(zh?'已開啟':'Aktif'):(zh?'已靜音':'Dimatikan'),soundOn)}`)
   +legacy(unitPanel)+legacy(scene,'scene')
   +group(zh?'班表工具':'Alat jadwal',row('featureGuide','help',zh?'功能導覽':'Panduan fitur',zh?'重看動畫教學，或選擇想了解的功能':'Ulangi tur atau pilih fitur yang ingin dipelajari')+row('stats','chart',zh?'年度統計':'Statistik tahunan',zh?'班別、工時、加班與請假':'Shift, jam, lembur dan cuti')+row('share','share',zh?'分享班表':'Bagikan jadwal',zh?'儲存目前月份的班表圖片':'Ekspor gambar kalender bulan ini')+row('help','help',zh?'使用說明':'Bantuan',zh?'功能、標記與資料來源':'Fitur, tanda dan sumber data'),'tools')
   +group(zh?'天氣與通知':'Cuaca & notifikasi',row('prefs','settings',zh?'天氣與警報設定':'Cuaca & peringatan',zh?'定位、通知、動畫與音效':'Lokasi, notifikasi, animasi dan suara'))
   +(isAdmin()?group(zh?'單位管理':'Administrasi unit',row('leavesOv','calendar',zh?'單位請假總覽':'Ringkasan cuti unit',zh?'請假名單、時數與人力':'Nama, jam cuti dan tenaga')):'')
   +`<div class="v4-root v4-slab v4-setgroup danger">${row('reset','refresh',zh?'重新設定輪班':'Atur ulang shift',zh?'重新選擇班制與輪班位置':'Pilih kembali pola dan posisi shift','danger')}</div>`;
};
if(typeof render==='function')render();
})();
