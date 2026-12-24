/* MyShift v4 — 薪資頁
   計算全部來自 calcSalaryEst / calcPayPeriod / Payroll.*；每個顯示條件與原 uiSalaryDashboardHtml 相同。
   明細列、對帳表、逐日依據、夜點校準、歷月核對沿用原函式輸出（條件分支很多，不重寫以免漏項），由 .v4-pay 範圍重新上樣式。
   新增：應領組成比例條、特休使用進度條。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
/* Internal shortcuts never change the URL, selected pay month or navigation history. */
document.addEventListener('click',e=>{
  const button=e.target.closest?.('[data-studio-jump]');
  if(!button)return;
  const target=document.getElementById(button.dataset.studioJump);
  if(!target)return;
  const fold=target.matches('details')?target:target.querySelector(':scope > details');
  if(fold)fold.open=true;
  const focus=fold?.querySelector('summary')||target;
  focus.focus({preventScroll:true});
  target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
});
/* 金幣台：每一疊是一種收入，一枚＝1,000 元（不足一枚的尾數疊薄一點），右邊紅色是應扣。數字全部來自同一份試算結果 */
const PAL=[['#ffe9a8','#f2b53a','#a9680f'],['#c9f4ff','#58bdf0','#1a679e'],['#c8ffe4','#4cd49a','#157a55'],['#e4d9ff','#a48bf4','#583fb0'],['#ffd8c4','#ff9c6b','#b04e22'],['#c6fff6','#4fd0c2','#157d74'],['#ffe0f1','#f58ac0','#a33d74']],RED=['#ffd3cb','#f3806e','#9c2d23'];
const coins=(amount,cap)=>{const full=Math.floor(amount/1000),rest=amount-full*1000;return{n:Math.max(1,Math.min(cap,full+(rest>=50?1:0))),tail:full<1||rest>=50?Math.max(.3,Math.min(1,(full<1?amount:rest)/1000)):1}};
function coinStage(src,isSlip,partial){
  const zh=lang==='zh',labels=salaryFieldLabels(),keys=isSlip?Payroll.incomeKeys:['baseSum','proposal','otherIncome','otPay','holidayPay','nightPay','disasterPay'];
  const items=keys.map(k=>({k,v:Number(src[k])||0,name:String(labels[k]||k).replace(/合計$/,'')})).filter(x=>x.v>0),income=items.reduce((n,x)=>n+x.v,0);if(!items.length)return'';
  if(items.length>5){const keep=items.slice().sort((a,b)=>b.v-a.v).slice(0,4),rest=items.filter(x=>!keep.includes(x));items.splice(0,items.length,...items.filter(x=>keep.includes(x)),{k:'rest',v:rest.reduce((n,x)=>n+x.v,0),name:zh?`其他 ${rest.length} 項`:`Lainnya (${rest.length})`})}
  const cut=Number(src.deduction)||0,all=cut>0?[...items,{k:'cut',v:cut,name:zh?'應扣':'Potongan',cut:true}]:items,W=336,base=156,slot=W/all.length,rx=Math.min(29,slot*.37),ry=rx*.36,cap=Math.max(...all.map(x=>coins(x.v,60).n)),step=Math.min(5.2,(base-ry-34)/cap);
  const stack=(x,i)=>{const c=coins(x.v,60),cx=slot*(i+.5),col=x.cut?'cut':i%PAL.length;let s=`<ellipse cx="${cx}" cy="${base+5}" rx="${rx*1.25}" ry="${ry*1.3}" fill="#000" opacity=".42" filter="url(#x-sh)"/>`;for(let q=0;q<c.n;q++){const last=q===c.n-1,h=last?Math.max(1.4,step*c.tail):step,y=base-q*step;s+=`<g class="c" style="--i:${Math.min(q,40)+i*3}"><path d="M${cx-rx} ${y-h}V${y}A${rx} ${ry} 0 0 0 ${cx+rx} ${y}V${y-h}Z" fill="url(#x-s${col})"/><path d="M${cx-rx} ${y-.6}A${rx} ${ry} 0 0 0 ${cx+rx} ${y-.6}" class="r" fill="none"/>${last?`<ellipse cx="${cx}" cy="${y-h}" rx="${rx}" ry="${ry}" fill="url(#x-t${col})"/><ellipse cx="${cx}" cy="${y-h}" rx="${rx*.74}" ry="${ry*.74}" class="w" fill="none"/><text x="${cx}" y="${y-h+ry*.42}" text-anchor="middle" font-size="${(ry*1.34).toFixed(1)}" font-weight="800" fill="#0006" transform="translate(0 .7)">$</text><text x="${cx}" y="${y-h+ry*.42}" text-anchor="middle" font-size="${(ry*1.34).toFixed(1)}" font-weight="800" fill="#fffd">$</text>`:''}</g>`}return s};
  const grad=(c,k)=>`<linearGradient id="x-s${k}"><stop offset="0" stop-color="${c[2]}"/><stop offset=".2" stop-color="${c[1]}"/><stop offset=".38" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><radialGradient id="x-t${k}" cx=".36" cy=".24" r=".95"><stop offset="0" stop-color="${c[0]}"/><stop offset=".72" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`;
  return `<figure class="x-coins" style="--n:${all.length}"><svg viewBox="0 0 ${W} 176" role="img" aria-label="${zh?'應領組成':'Komposisi pendapatan'}：${all.map(x=>`${x.name} ${studioMoney(x.v)}`).join('、')}"><defs><filter id="x-sh" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="4"/></filter><linearGradient id="x-pl" x2="0" y2="1"><stop stop-color="#40639c"/><stop offset="1" stop-color="#132447"/></linearGradient>${PAL.map(grad).join('')}${grad(RED,'cut')}</defs><path d="M6 153A162 17 0 0 0 330 153V160A162 17 0 0 1 6 160Z" fill="#081329"/><ellipse cx="168" cy="153" rx="162" ry="17" fill="url(#x-pl)"/>${all.map(stack).join('')}</svg><figcaption>${all.map((x,i)=>`<span class="${x.cut?'cut':''}" style="--c:${x.cut?RED[1]:PAL[i%PAL.length][1]}"><small>${x.name}</small><b>${x.cut?'−':''}${studioMoney(x.v)}</b><em>${x.cut?(zh?'占應領 ':'')+Math.round(x.v/income*100)+'%':Math.round(x.v/income*100)+'%'}</em></span>`).join('')}</figcaption><p>${zh?`一枚＝1,000 元${partial?'；缺少的項目沒有畫出來':''}`:`1 koin = 1.000${partial?'; komponen yang kurang tidak digambar':''}`}</p></figure>`;
}
/* 金額第一次出現時從 0 數上去；減少動態時直接顯示 */
function countUp(){
  const el=document.querySelector('.v4-paynet-num:not([data-done])');if(!el)return;el.dataset.done='1';const text=el.textContent,to=Number(text.replace(/[^\d.-]/g,''));
  if(!(to>0)||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still')||countUp.seen===text)return;countUp.seen=text;
  const t0=performance.now(),run=now=>{const k=Math.min(1,(now-t0)/850),v=Math.round(to*(1-Math.pow(1-k,4)));if(!el.isConnected)return;el.textContent=k<1?studioMoney(v):text;if(k<1)requestAnimationFrame(run)};requestAnimationFrame(run);
}
{const app=document.getElementById&&document.getElementById('app');if(app&&typeof MutationObserver==='function')new MutationObserver(countUp).observe(app,{childList:true,subtree:true})}
window.uiSalaryDashboardHtml=function(y,m){
  const zh=lang==='zh',pp=calcPayPeriod(y,m);if(!pp||!rot())return'';
  const payMY=m===12?{y:y+1,m:1}:{y,m:m+1};
  const pay5=getPayDay(payMY.y,payMY.m,5),pay20=getPayDay(payMY.y,payMY.m,20);
  // getPayDay returns a day-of-month, so an advance across New Year belongs to December.
  const payDate=(day,due,recorded)=>{
    const saved=/^(\d{4})-(\d{2})-(\d{2})$/.exec(recorded||'');
    const month=saved?+saved[2]:day>due?(payMY.m===1?12:payMY.m-1):payMY.m;
    const date=saved?+saved[3]:day;
    const year=saved?+saved[1]:month>payMY.m?payMY.y-1:payMY.y,left=Math.round((new Date(year,month-1,date)-new Date(TY,TM-1,TD))/864e5);
    return `<strong>${zh?month+' / '+date:date+' / '+month}</strong><em>${left>0?(zh?`${left} 天後`:`${left} hari lagi`):left===0?(zh?'就是今天':'Hari ini'):(zh?'已過':'Sudah lewat')}</em>`;
  };
  const label=zh?`${y} 年 ${m} 月`:`${String(m).padStart(2,'0')} / ${y}`;
  const period=`${salaryDateLabel(pp.sd)} – ${salaryDateLabel(pp.ed)}`;
  const latest=latestClosedSalaryMonth(),now=new Date(TY,TM-1,TD);
  const selected=y===latest.y&&m===latest.m;
  const head=`<section class="v4-root x-card x-payhead" aria-label="${zh?'計薪區間':'Periode gaji'}"><div class="x-month"><button class="v4-round prev" data-a="payPrev" aria-label="${zh?'上個薪資月':'Bulan gaji sebelumnya'}">${uiIcon('chevron',18)}</button><div aria-live="polite"><h1>${label}</h1><p>${period}</p></div><button class="v4-round" data-a="payNext" aria-label="${zh?'下個薪資月':'Bulan gaji berikutnya'}">${uiIcon('chevron',18)}</button></div>
    <div class="x-seg"><button data-a="payLatest" aria-pressed="${selected}">${zh?'最近已結算':'Gaji lalu'}</button><button data-a="payCurrent" aria-pressed="${pp.sd<=now&&pp.ed>=now}">${zh?'本期試算':'Periode aktif'}</button><button class="x-set" data-a="salOpen" aria-label="${zh?'薪資設定':'Pengaturan gaji'}">${obj('gear',30,uiIcon('settings',20))}</button></div></section>`;
  const est=calcSalaryEst(y,m);
  if(!est)return `<div class="v4-pay">${head}<div class="v4-root x-card v4-payempty"><span class="v4-payempty-ic">${obj('wallet',92,studioIcon('money',34))}</span><h3>${zh?'先設定，再掌握薪資':'Atur data gaji Anda'}</h3><p>${zh?'填入固定應領、扣款與加班規則，即可查看預估實領。':'Masukkan data tetap untuk estimasi.'}</p><button class="v4-btn primary" data-a="salOpen">${zh?'設定薪資資料':'Atur data gaji'}${uiIcon('arrow',17)}</button></div></div>`;
  const actual=est.hasSlip&&!est.liveForecast?est.official:null,display=actual||est;
    if(est.dataPending&&!actual)return `<div class="v4-pay">${head}<div class="v4-root x-card v4-paynet pending"><p class="t">${salaryForecastTitle(est)}</p><p class="m">${salaryNoteText('leaveNotReady')}</p><button class="v4-btn" data-a="salRefresh">${zh?'重新同步':'Sinkronkan lagi'}</button></div></div>`;
  const notes=(est.notes||[]).map(k=>`<li>${salaryNoteText(k)}</li>`).join('');
  const moneyTitle=actual?(zh?'公司實領 · 既有薪資條':'Gaji bersih · slip tersimpan'):salaryForecastTitle(est);
  const meta=actual?(zh?'自動讀取你已提供的薪資條；下方另外顯示班表計算與差額。':'Slip tersimpan dimuat otomatis; estimasi jadwal ditampilkan terpisah.'):est.missingComponents?(zh?'缺少項目未當作 0 元結清，這不是完整實領。':'Komponen yang belum diketahui tidak dianggap nol.'):(zh?'依班表與公司規則試算，請假或調班後自動更新':'Jadwal × aturan · diperbarui otomatis');
  const metrics=est.dataPending?'':`<div class="v4-paymetrics"><div><strong>${est.workedDays===undefined?pp.wd:est.workedDays}<small>${zh?'天':'hri'}</small></strong><span>${zh?'扣假後出勤':'Kerja setelah cuti'}</span></div><div><strong>${Math.round((est.workedHours===undefined?pp.tH:est.workedHours)*100)/100}<small>h</small></strong><span>${zh?'扣假後工時':'Jam setelah cuti'}</span></div><div><strong>${est.otH}<small>h</small></strong><span>${zh?'估算加班':'Estimasi lembur'}</span></div></div>`;
  const disasterMeta=!actual&&(est.disasterH>0||est.disasterWorkedH>0)?`<div class="v4-paytags"><b>🌀 ${zh?'天災假':'Bencana'}</b>${est.disasterH>0?`<span>${zh?'停班未出勤':'Libur'} ${est.disasterAbsentH||est.disasterH}h${est.disasterAutoCount?(zh?' · 自動公告':' · otomatis'):''}</span>`:''}${est.disasterWorkedH>0?`<span>${zh?'停班日出勤':'Tetap masuk'} ${est.disasterWorkedH}h</span>`:''}${est.disasterOtCut>0?`<span>${zh?'不計加班':'Lembur dipotong'} ${est.disasterOtCut}h</span>`:''}</div>`:'';
  const companyHours=actual?`<div class="v4-paytags"><b>${zh?'公司時數':'Jam slip'}</b>${[['weekdayH','平日','Biasa'],['holidayH','假日','Libur'],['sickH','病假','Sakit'],['personalH','事假','Izin'],['disasterH','天災假','Bencana']].filter(([k])=>Payroll.number(actual[k])!==null).map(([k,z,id])=>`<span>${zh?z:id} ${actual[k]}h</span>`).join('')}</div>`:'';
  const salaryRows=actual?studioSalaryRows(Object.assign({isSlip:true},actual)):studioSalaryRows(est);
  const recon=salaryReconciliationHtml(est),fold=(cls,open,sum,body)=>`<details class="v4-root x-card v4-fold ${cls}" id="ds-pay-${cls}"${open?' open':''}><summary><span>${sum}</span>${uiIcon('chevron',18)}</summary>${body}</details>`;
  const daily=salaryDailyAuditHtml(est),history=salaryHistoryHtml(),night=salaryNightCalibrationHtml(est);
  const links=[
    ['rows',zh?'明細':'Rincian','trend'],
    ...(daily?[['daily',zh?'逐日':'Harian','calendar']]:[]),
    ...(recon?[['recon',zh?'對帳':'Cek','pay']]:[]),
    ['formula',zh?'公式':'Rumus','info'],
    ...(history?[['history',zh?'歷月':'Riwayat','clock']]:[])
  ];
  const shortcuts=`<div class="ds-pay-tools" role="group" aria-label="${zh?'跳至薪資明細':'Rincian gaji'}">${links.map(([key,label,icon])=>`<button type="button" data-studio-jump="ds-pay-${key}" aria-controls="ds-pay-${key}">${obj({trend:'chart',calendar:'cal',pay:'shield',info:'book',clock:'lunar'}[icon],32,['calendar','pay'].includes(icon)?uiIcon(icon,18):studioIcon(icon,18))}${label}</button>`).join('')}</div>`;
  return `<div class="v4-pay">${head}`
   +`<section class="v4-root x-card x-vault v4-paynet${est.incomplete?' incomplete':''}${actual?' slip':''}">
      <p class="t">${moneyTitle}</p><strong class="v4-paynet-num">${studioMoney(display.net)}</strong>
      <p class="x-sum"><span>${zh?'應領':'Pendapatan'} <b>${studioMoney(display.income)}</b></span><i>−</i><span class="out">${zh?'應扣':'Potongan'} <b>${studioMoney(display.deduction)}</b></span></p>
      ${coinStage(display,!!actual,!actual&&est.missingComponents)}
      <p class="m">${meta}</p>`+metrics+disasterMeta+companyHours+shortcuts+`</section>`
   +`<div class="v4-root x-duo x-paydays"><div>${obj('pay',50,studioIcon('money',20))}<small>${zh?'發薪日':'Tanggal gaji'}</small>${payDate(pay5,5,actual?.payDate)}</div><div>${obj('trophy',50,studioIcon('award',20))}<small>${zh?'績效獎金':'Bonus kinerja'}</small>${payDate(pay20,20)}</div></div>`
   +fold('rows',true,obj('chart',34,studioIcon('trend',18))+(actual?(zh?'公司薪資明細':'Rincian slip'):(zh?'估算明細':'Rincian estimasi')),`<div class="salary-detail-list">${salaryRows}</div>`)
   +(notes?`<aside class="v4-root x-card v4-paycall"><strong>${zh?'估算仍有待確認項目':'Estimasi perlu diperiksa'}</strong><ul>${notes}</ul><button class="v4-btn" data-a="salOpen">${zh?'查看計算依據':'Lihat dasar perhitungan'}</button></aside>`:'')
   +(night?`<div class="v4-root x-card v4-paylegacy">${night}</div>`:'')
   +(recon?fold('recon',true,obj('shield',34,'')+(zh?'班表自動計算與公司差額':'Estimasi otomatis vs slip'),recon):'')
   +fold('formula',false,obj('book',34,'')+(zh?'估算公式與時數':'Rumus estimasi'),`<div class="salary-detail-meta"><span>${zh?'固定時薪':'Per jam'} $${est.hourly.toFixed(2)}</span><span>${zh?'加班基數時薪':'Basis lembur'} $${est.otHourly.toFixed(2)}</span><span>${zh?'請假基數時薪':'Basis cuti'} $${est.leaveHourly.toFixed(2)}</span></div><p class="payroll-help">${zh?`病假 ${est.sickPayH||0}h、事假 ${est.personalPayH||0}h，依每日適用的月薪基數 ÷ 240 與扣薪倍率計算，兩項整月合計後取整為 ${studioMoney(est.leaveDed)}。平日加班前段 ${est.totalFront||0}h、後段 ${est.totalBack||0}h。夜點依逐日${est.nightMode==='hour'?'夜間出勤時段':'出勤班次'}與當日單價加總＝${studioMoney(est.nightPay)}；逐日明細顯示時數、單價及取整前金額。免稅與應稅不按比例推算。`:`Sakit ${est.sickPayH||0} jam dan izin pribadi ${est.personalPayH||0} jam. Dasar gaji bulanan ÷ 240, dengan tarif tiap hari. Total potongan dibulatkan sekali menjadi ${studioMoney(est.leaveDed)}. Lembur tingkat 1: ${est.totalFront||0}h; tingkat 2: ${est.totalBack||0}h.`}</p>`)
   +(daily?`<div class="v4-root x-card v4-paylegacy" id="ds-pay-daily">${daily}</div>`:'')+(history?`<div class="v4-root x-card v4-paylegacy" id="ds-pay-history">${history}</div>`:'')
   +`<p class="v4-root v4-paydisc">${studioIcon('info',16)}<span>${zh?'依班表與已記錄的獎金自動試算；未登記的浮動獎金不在此金額內。':'Dihitung dari jadwal dan bonus tercatat; bonus yang belum tercatat tidak termasuk.'}</span></p></div>`;
};
/* 特休列（薪資頁底部）：今年度一列；快換年度或已經先排了明年的假，再多一列明年度 */
window.MyShiftV4=window.MyShiftV4||{};
window.MyShiftV4.annualBar=function(){
  const zh=lang==='zh',A=window.MyShiftV4Dialog&&MyShiftV4Dialog.annual,cur=curALY();
  const row=ay=>{
    const next=ay>cur,al=getAL(ay),has=al.total>0,used=alUsed(ay),rem=has?alRem(ay):0,pct=has?Math.max(0,Math.min(100,used/al.total*100)):0;
    const title=next?(has?(zh?'明年度特休餘額':'Sisa cuti tahun depan'):(zh?'設定明年度特休':'Atur cuti tahun depan')):has?t('alRem'):(zh?'設定年度特休':'Atur cuti tahunan');
    const note=has?(zh?`${next?'已排':'已用'} ${used} / ${al.total} ${t('hr')}`:`${next?'Terjadwal':'Terpakai'} ${used} / ${al.total} ${t('hr')}`):next?(zh?'先填好，12/26 起的特休現在就能排':'Isi dulu agar cuti mulai 26/12 bisa dijadwalkan'):'';
    return `<button class="v4-root v4-slab v4-al${next?' is-next':''}" data-a="alEdit" data-ay="${ay}"><span class="v4-sec-ic">${obj('annual',48,studioIcon('leave',22))}</span><span class="v4-al-copy"><strong>${title}</strong><small>${alYRange(ay)}</small>${has?`<i class="v4-al-bar"><u style="width:${pct.toFixed(1)}%"></u></i>`:''}${note?`<small>${note}</small>`:''}</span><b>${has?rem+'<small>'+t('hr')+'</small>':uiIcon('chevron',18)}</b></button>`;
  };
  return row(cur)+(A&&A.showNext()?row(cur+1):'');
};
if(typeof render==='function')render();
})();
