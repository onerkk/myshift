/* MyShift v4 — 薪資頁
   計算全部來自 calcSalaryEst / calcPayPeriod / Payroll.*；每個顯示條件與原 uiSalaryDashboardHtml 相同。
   夜點校準、薪資條沒填齊時的逐欄表沿用原函式輸出，由 .v4-pay 範圍重新上樣式。
   對帳、逐日、歷月在這裡重做（v459）：先回答「差多少」，再回答「差在哪」，最後才是「下一步做什麼」。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
/* Internal shortcuts never change the URL, selected pay month or navigation history. */
document.addEventListener('click',e=>{
  const month=e.target.closest?.('[data-pay-month]');
  if(month){[PAY_VIEW.y,PAY_VIEW.m]=month.dataset.payMonth.split('-').map(Number);loadLeaves();render();scrollTo(0,0);return}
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
  // 一種收入一疊，最多四疊加應扣：六疊時 360 寬的手機放不下金額，會疊在一起。加班的免稅、應稅、假日在下面的明細分開列。
  const zh=lang==='zh',labels=salaryFieldLabels(),sum=(...k)=>k.reduce((n,x)=>n+(Number(src[x])||0),0),extra=['proposal','otherIncome','disasterPay'].filter(k=>Number(src[k])>0);
  const items=[{k:'baseSum',v:sum('baseSum'),name:zh?'固定應領':'Gaji tetap'},{k:'ot',v:isSlip?sum('otTaxFree','otTaxable','holidayPay'):sum('otPay','holidayPay'),name:zh?'加班費':'Lembur'},{k:'nightPay',v:sum('nightPay'),name:zh?'夜點費':'Malam'},{k:'extra',v:sum(...extra),name:extra.length===1?labels[extra[0]]:(zh?'獎金加項':'Tambahan')}].filter(x=>x.v>0),income=items.reduce((n,x)=>n+x.v,0);if(!items.length)return'';
  const cut=Number(src.deduction)||0,all=cut>0?[...items,{k:'cut',v:cut,name:zh?'應扣':'Potongan',cut:true}]:items,W=336,base=156,slot=W/all.length,rx=Math.min(29,slot*.37),ry=rx*.36,cap=Math.max(...all.map(x=>coins(x.v,60).n)),step=Math.min(5.2,(base-ry-34)/cap);
  const stack=(x,i)=>{const c=coins(x.v,60),cx=slot*(i+.5),col=x.cut?'cut':i%PAL.length;let s=`<ellipse cx="${cx}" cy="${base+5}" rx="${rx*1.25}" ry="${ry*1.3}" fill="#000" opacity=".42" filter="url(#x-sh)"/>`;for(let q=0;q<c.n;q++){const last=q===c.n-1,h=last?Math.max(1.4,step*c.tail):step,y=base-q*step;s+=`<g class="c" style="--i:${Math.min(q,40)+i*3}"><path d="M${cx-rx} ${y-h}V${y}A${rx} ${ry} 0 0 0 ${cx+rx} ${y}V${y-h}Z" fill="url(#x-s${col})"/><path d="M${cx-rx} ${y-.6}A${rx} ${ry} 0 0 0 ${cx+rx} ${y-.6}" class="r" fill="none"/>${last?`<ellipse cx="${cx}" cy="${y-h}" rx="${rx}" ry="${ry}" fill="url(#x-t${col})"/><ellipse cx="${cx}" cy="${y-h}" rx="${rx*.74}" ry="${ry*.74}" class="w" fill="none"/><text x="${cx}" y="${y-h+ry*.42}" text-anchor="middle" font-size="${(ry*1.34).toFixed(1)}" font-weight="800" fill="#0006" transform="translate(0 .7)">$</text><text x="${cx}" y="${y-h+ry*.42}" text-anchor="middle" font-size="${(ry*1.34).toFixed(1)}" font-weight="800" fill="#fffd">$</text>`:''}</g>`}return s};
  const grad=(c,k)=>`<linearGradient id="x-s${k}"><stop offset="0" stop-color="${c[2]}"/><stop offset=".2" stop-color="${c[1]}"/><stop offset=".38" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><radialGradient id="x-t${k}" cx=".36" cy=".24" r=".95"><stop offset="0" stop-color="${c[0]}"/><stop offset=".72" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`;
  return `<figure class="x-coins" style="--n:${all.length}${all.length>4?';--fs:.86rem':''}"><svg viewBox="0 0 ${W} 176" role="img" aria-label="${zh?'應領組成':'Komposisi pendapatan'}：${all.map(x=>`${x.name} ${studioMoney(x.v)}`).join('、')}"><defs><filter id="x-sh" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="4"/></filter><linearGradient id="x-pl" x2="0" y2="1"><stop stop-color="#40639c"/><stop offset="1" stop-color="#132447"/></linearGradient>${PAL.map(grad).join('')}${grad(RED,'cut')}</defs><path d="M6 153A162 17 0 0 0 330 153V160A162 17 0 0 1 6 160Z" fill="#081329"/><ellipse cx="168" cy="153" rx="162" ry="17" fill="url(#x-pl)"/>${all.map(stack).join('')}</svg><figcaption>${all.map((x,i)=>`<span class="${x.cut?'cut':''}" style="--c:${x.cut?RED[1]:PAL[i%PAL.length][1]}"><small>${x.name}</small><b>${x.cut?'−':''}${studioMoney(x.v)}</b><em>${x.cut?'−':''}${Math.round(x.v/income*100)}%</em></span>`).join('')}</figcaption><p>${zh?`一枚＝1,000 元${partial?'；缺少的項目沒有畫出來':''}`:`1 koin = 1.000${partial?'; komponen yang kurang tidak digambar':''}`}</p></figure>`;
}
/* 明細：0 元的項目收成一行 */
function rowsHtml(src){
  const zh=lang==='zh',all=studioSalaryRows(src).match(/<div class="salary-detail-row[\s\S]*?<\/div>/g)||[],nil=all.filter(r=>/<strong>−?\$0<\/strong>/.test(r));
  return all.filter(r=>!nil.includes(r)).join('')+(nil.length?`<p class="x-nil">${zh?`另外 ${nil.length} 項是 0 元：`:`${nil.length} komponen lain 0: `}${nil.map(r=>(/<span>([^<]*)/.exec(r)||[])[1]).join(zh?'、':', ')}</p>`:'');
}
/* ── 對帳：站在領薪水的人這邊看，「公司比班表多還是少」。每一項對實領的影響加起來，剛好等於差額 ── */
const COVERED=['sickHoursMismatch','holidayHoursMismatch','weekdayHoursMismatch','nightAmountMismatch']; // 對帳卡已經直接畫出來的提醒，不再列一次文字
const signed=n=>n?(n>0?'+':'−')+studioMoney(Math.abs(n)):studioMoney(0);
function balance(tilt,L,R){ // 天平：重的那邊往下
  const a=tilt*Math.PI/180,dx=94*Math.cos(a),dy=94*Math.sin(a),pan=(x,y,n)=>{let o=`<path d="M${x} ${y}L${x-31} ${y+42}M${x} ${y}L${x+31} ${y+42}" class="w"/><path d="M${x-37} ${y+42}A37 15 0 0 0 ${x+37} ${y+42}Z" fill="url(#x-bp)"/><ellipse cx="${x}" cy="${y+42}" rx="37" ry="6" fill="#0b1b3a"/>`;
    for(let i=0;i<n;i++)o+=`<path d="M${x-17} ${y+38-i*5.5}v-5.5h34v5.5a17 5 0 0 1-34 0Z" fill="url(#x-s0)"/><ellipse cx="${x}" cy="${y+32.5-i*5.5}" rx="17" ry="5" fill="url(#x-t0)"/>`;return o};
  return `<svg class="x-bal" viewBox="0 0 300 126" aria-hidden="true"><defs><linearGradient id="x-bp" x2="0" y2="1"><stop stop-color="#d9e8ff"/><stop offset="1" stop-color="#4a6796"/></linearGradient></defs><path d="M147 24h6l4 84h-14Z" fill="url(#x-bp)"/><path d="M112 118a38 12 0 0 1 76 0Z" fill="url(#x-bp)"/>
   <path d="M${150-dx} ${26+dy}L150 22L${150+dx} ${26-dy}L150 30Z" fill="url(#x-bp)"/><circle cx="150" cy="25" r="7" fill="url(#x-t0)"/>${pan(150-dx,26+dy,L)}${pan(150+dx,26-dy,R)}</svg>`;
}
function reconHtml(est){
  const check=est.reconciliation;if(!check)return'';
  if(est.dataPending||!check.valid)return salaryReconciliationHtml(est); // 同步中、或薪資條還沒填齊：用原本的逐欄表
  const zh=lang==='zh',labels=salaryFieldLabels(),s=check.data,gap=-check.deltas.net,name=k=>String(labels[k]).replace(/合計$|時數$|^Jam /,'');
  const rows=check.rows.filter(r=>r.delta!==null).map(r=>({...r,net:r.deduction?r.delta:-r.delta})),diff=rows.filter(r=>r.delta).sort((a,b)=>Math.abs(b.net)-Math.abs(a.net)),same=rows.filter(r=>!r.delta&&(r.actual||r.estimate)),max=Math.max(1,...diff.map(r=>Math.abs(r.net)));
  const hours=Object.entries({weekdayH:est.weekdayH,holidayH:est.holidayH,sickH:est.sickPayH,personalH:est.personalPayH,annualH:est.annualH,disasterH:est.disasterH}).filter(([k,v])=>s[k]!==null&&Payroll.number(v)!==null&&(s[k]||v)).map(([k,v])=>({k,v,c:s[k],off:check.hourMismatches.includes(k)})),off=hours.filter(h=>h.off);
  const title=!diff.length?(check.matched?(zh?'和薪資條完全一致':'Cocok dengan slip'):off.length?(zh?'金額一樣，時數不同':'Jumlah sama, jam berbeda'):(zh?'金額都一樣':'Semua jumlah sama')):!gap?(zh?'實領一樣，分項不同':'Bersih sama, komponen berbeda'):zh?`公司比班表${gap<0?'少':'多'} <b>${studioMoney(Math.abs(gap))}</b>`:`Slip ${gap<0?'kurang':'lebih'} <b>${studioMoney(Math.abs(gap))}</b>`;
  const g=Payroll.number(s.generalH),skipped=g>0&&s.weekdayH!==null&&est.weekdayH-s.weekdayH>=g-1e-3;
  const step=!diff.length&&!off.length?'':skipped?(zh?`公司列「一般加班 ${g}h」，就是排定加班沒做、不給加班費；班表仍算 ${est.weekdayH}h（公司 ${s.weekdayH}h）。到沒加班的那天，把加班改成實際時數，差額會自動消失。`:`Slip mencatat lembur umum ${g} jam tidak dikerjakan; ubah jam lembur pada hari itu.`)
    :off.length?(zh?`先對時數：${off.map(h=>name(h.k)).join('、')}和公司不同。從「逐日」找出那幾天，改成實際的出勤或請假，金額會跟著重算。`:`Cocokkan jam dulu: ${off.map(h=>name(h.k)).join(', ')}. Perbaiki hari itu di "Harian".`)
    :(zh?'時數都對得上，差在單價。到「薪資設定」核對夜點單價和加班基數，或問公司這一項怎麼算。':'Jam cocok; bedanya di tarif. Periksa tarif malam dan dasar lembur.');
  const hr=est.hrAttendance,hrRows=Array.isArray(hr?.overtimeHourRows)?hr.overtimeHourRows.map(Payroll.number):[],hrText=hrRows.length&&!hrRows.includes(null)&&Payroll.number(hr.expiredCompPaidH)!==null?(zh?`HR 加班時數為 ${hrRows.join(' ＋ ')} 小時，屆期未休補折發工資 ${Number(hr.expiredCompPaidH)} 小時列作核對。加班費依逐日班表計入一次。`:`Rincian jam lembur HR: ${hrRows.join(' + ')} jam. Pencairan sisa cuti pengganti: ${Number(hr.expiredCompPaidH)} jam untuk dicocokkan. Lembur dihitung sekali dari jadwal harian.`):'';
  const tilt=gap?Math.max(4,Math.min(11,Math.abs(gap)/Math.max(1,check.data.net)*110))*(gap<0?1:-1):0;
  return `<section class="x-rc${diff.length||off.length?'':' ok'}"><div class="x-rc-top">${balance(tilt,gap<=0?4:3,gap>=0?4:3)}<div class="x-rc-two"><span>${zh?'班表算':'Jadwal'}<b>${studioMoney(est.net)}</b></span><span>${zh?'公司發':'Slip'}<b>${studioMoney(s.net)}</b></span></div><h3>${title}</h3>${est.nightCalibration?`<small>${zh?'夜點單價依薪資條校準':'Tarif malam dikalibrasi dari slip'}</small>`:''}</div>
   ${diff.length?`<h4>${zh?`差在這 ${diff.length} 項`:`${diff.length} komponen berbeda`}</h4><ul class="x-rc-bars">${diff.map(r=>`<li class="${r.net<0?'less':'more'}"><span><strong>${name(r.key)}</strong><b>${signed(r.net)}</b></span><i style="--w:${(Math.abs(r.net)/max*50).toFixed(1)}%"></i><small>${zh?'班表':'Jadwal'} ${studioMoney(r.estimate)}<u></u>${zh?'公司':'Slip'} ${studioMoney(r.actual)}</small></li>`).join('')}${diff.length>1?`<li class="sum"><span><strong>${zh?'加起來':'Jumlah'}</strong><b>${signed(gap)}</b></span></li>`:''}</ul>`:''}
   ${hours.length?`<h4>${zh?'時數':'Jam'}<small>${zh?'班表 / 公司':'jadwal / slip'}</small></h4><div class="x-rc-hours${hours.length%3===1?' even':''}">${hours.map(h=>`<span class="${h.off?'off':''}"><small>${name(h.k)}</small><b>${+Number(h.v).toFixed(2)}<i>/</i>${+Number(h.c).toFixed(2)}<em>h</em></b></span>`).join('')}</div>`:''}
   ${hrText?`<p class="x-rc-note">${hrText}</p>`:''}${step?`<div class="x-rc-step">${obj('note',38,'')}<p>${step}</p><span><button type="button" data-studio-jump="ds-pay-daily">${zh?'看逐日':'Harian'}</button><button type="button" data-a="salOpen">${zh?'薪資設定':'Atur gaji'}</button></span></div>`:''}
   ${same.length?`<p class="x-nil">${zh?`一致的 ${same.length} 項：`:`${same.length} cocok: `}${same.map(r=>`${name(r.key)} ${studioMoney(r.actual)}`).join(zh?'、':', ')}</p>`:''}${est.liveForecast?`<details class="salary-breakdown"><summary>${zh?'公司薪資單明細':'Rincian slip perusahaan'}</summary>${rowsHtml({...s,isSlip:true})}</details>`:''}</section>`;
}
/* ── 逐日：一天一行，點了可以改那一天 ── */
const cash=n=>{const v=Math.round((Number(n)||0)*100)/100;return v?'$'+v.toLocaleString('en-US',Number.isInteger(v)?{}:{minimumFractionDigits:2}):'—'};
function dailyHtml(est){
  if(!est.days)return'';const zh=lang==='zh',WK=t('wk'),rows=est.days.filter(d=>d.worked||d.sickOrLeaveH||d.shift==='晚'||d.disasterHours);if(!rows.length)return'';
  const KEY={'早':'early','中':'mid','晚':'night','休':'off'},hourly=rows.some(d=>d.nightBasis==='hour');let rate=null,out='';
  for(const d of rows){
    const [y,m,q]=d.key.split('-').map(Number),r=Number(d.dayOtHourly)||0,tags=[];
    if(rate===null||Math.abs(r-rate)>.004){out+=`<p class="x-dy-rate">${rate===null?'':(zh?`${m}/${q} 起`:`Mulai ${q}/${m}`)+' '}${zh?'時薪':'Tarif/jam'} <b>$${r.toFixed(2)}</b></p>`;rate=r}
    if(d.kind==='rest')tags.push(zh?'休息日':'Hari istirahat');if(d.kind==='holiday')tags.push(zh?'國定休假日':'Libur nasional');
    if(d.daySickH)tags.push((zh?'病假 ':'Sakit ')+d.daySickH+'h');if(d.dayPersonalH)tags.push((zh?'事假 ':'Izin ')+d.dayPersonalH+'h');if(d.sickOrLeaveH&&!d.daySickH&&!d.dayPersonalH)tags.push((zh?'請假 ':'Cuti ')+d.sickOrLeaveH+'h');
    if(d.disasterHours)tags.push((zh?'天災假 ':'Bencana ')+d.disasterHours+'h'+(d.disasterAuto?(zh?'（公告）':' (otomatis)'):''));if(d.disasterWorked)tags.push(zh?'停班日出勤':'Kerja saat bencana');if(d.legacyWageH)tags.push(zh?'依舊紀錄時數':'Jam catatan lama');
    const ot=d.normalOT+d.holidayH;
    out+=`<button type="button" class="x-dy v4-s-${KEY[d.shift]||'none'}" data-a="openDate" data-y="${y}" data-m="${m}" data-d="${q}"><span class="d"><b>${zh?`${m}/${q}`:`${q}/${m}`}</b><small>${WK[new Date(y,m-1,q).getDay()]}</small></span><em>${esc(zh?d.shift||'—':studioShiftLabel(d.shift))}</em><span>${d.worked}h</span><span>${ot?`${+ot.toFixed(2)}h`:'—'}${d.normalOT>0&&Number.isFinite(d.ordinaryPay)?`<small>${cash(d.ordinaryPay)}</small>`:''}</span><span class="${d.nightUnknown?'ask':''}">${d.nightUnknown?(zh?'待核對':'Periksa'):d.nightAmount?cash(d.nightAmount):'—'}${!d.nightUnknown&&d.nightAmount&&(d.nightBasis==='hour'||Math.abs(d.nightUnits-1)>.001)?`<small>${+d.nightUnits.toFixed(2)}${d.nightBasis==='hour'?'h':zh?' 班':' shift'}</small>`:''}</span>${tags.length?`<i>${tags.join(' · ')}</i>`:''}</button>`;
  }
  return `<details class="x-daily"><summary><span>${zh?'逐日計算依據':'Dasar per hari'}<small>${zh?`${est.workedDays??rows.length} 天出勤 · 點一天可以修改`:`${est.workedDays??rows.length} hari kerja · ketuk untuk mengubah`}</small></span>${uiIcon('chevron',18)}</summary><div class="x-dy head" aria-hidden="true"><span class="d">${zh?'日期':'Tanggal'}</span><em></em><span>${zh?'工時':'Jam'}</span><span>${zh?'加班':'Lembur'}</span><span>${zh?'夜點':'Malam'}</span></div>${out}<div class="x-dy sum"><span class="d">${zh?'合計':'Jumlah'}</span><em></em><span>${+Number(est.workedHours||0).toFixed(2)}h</span><span>${+Number(est.otH||0).toFixed(2)}h<small>${cash((est.otPay||0)+(est.holidayPay||0))}</small></span><span>${cash(est.nightPay)}<small>${hourly?+Number(est.nightHours||0).toFixed(2)+'h':+Number(est.nightAutoCount||0).toFixed(2)+(zh?' 班':' shift')}</small></span></div><p class="x-nil">${zh?'出勤＝班表工時減請假和沒做的加班；每日金額不取整，整月加總後才取整。還沒登入或缺少紀錄的日子是推算。':'Jam kerja = jadwal dikurangi cuti dan lembur yang tidak dikerjakan. Pembulatan dilakukan pada total bulanan.'}</p></details>`;
}
/* ── 歷月：每個月公司比班表多還是少，點了直接看那個月 ── */
function historyHtml(){
  const zh=lang==='zh',audit=salaryHistoryAudit();if(!audit.total)return'';
  const labels=salaryFieldLabels(),name=k=>String(labels[k]).replace(/合計$|時數$|^Jam /,''),cut=k=>Payroll.deductionKeys.includes(k),max=Math.max(1,...audit.rows.map(r=>r.valid&&!r.pending?Math.abs(r.actual-r.estimate):0));
  return `<details class="x-hist"><summary><span>${zh?'歷月計算核對':'Audit riwayat gaji'}<small>${audit.valid} ${zh?'份完整薪資條':'slip lengkap'} · ${audit.matched} ${zh?'期分項一致':'periode cocok'}</small></span>${uiIcon('chevron',18)}</summary>${audit.rows.slice().reverse().map(r=>{
    const [y,m]=r.month.split('-').map(Number),gap=r.valid&&!r.pending?r.actual-r.estimate:0,state=!r.valid?(zh?'薪資條沒填齊':'Slip belum lengkap'):r.pending?(zh?'請假資料同步中':'Cuti dimuat'):r.matched?(zh?'分項一致':'Komponen cocok'):gap?(zh?`公司${gap<0?'少':'多'} `:gap<0?'Kurang ':'Lebih ')+studioMoney(Math.abs(gap)):r.differences.length||r.hourMismatches.length?(zh?'實領一樣，分項不同':'Bersih sama, komponen berbeda'):(zh?'規則待核對':'Aturan perlu diperiksa');
    return `<button type="button" class="x-hm${r.matched?' ok':''}${gap<0?' less':gap>0?' more':''}" data-pay-month="${y}-${m}"><span class="m"><b>${zh?m+' 月':String(m).padStart(2,'0')}</b><small>${y}</small></span><span class="v"><strong>${state}</strong>${r.valid&&!r.pending?`<i style="--w:${(Math.abs(gap)/max*50).toFixed(1)}%"></i><small>${zh?'班表':'Jadwal'} ${studioMoney(r.estimate)}<u></u>${zh?'公司':'Slip'} ${studioMoney(r.actual)}</small>`:''}</span>${r.valid&&!r.pending&&(r.differences.length||r.hourMismatches.length)?`<span class="w">${r.differences.map(d=>`<em>${name(d.key)} ${signed(cut(d.key)?d.delta:-d.delta)}</em>`).join('')}${r.hourMismatches.length?`<em class="h">${zh?'時數：':'Jam: '}${r.hourMismatches.map(name).join(zh?'、':', ')}</em>`:''}</span>`:''}</button>`}).join('')}<p class="x-nil">${zh?'每期都用當時的薪資和現在存著的逐日紀錄重算；實領相同，分項也要相同，才算一致。夜點自動推算至少要 3 期出勤完整、時數吻合的資料，並用最後一期驗證，不會拿公司的實領回填。':'Dihitung ulang dari upah bertanggal dan catatan harian; semua komponen harus cocok. Tarif malam memerlukan 3 periode lengkap; periode terakhir untuk validasi.'}</p></details>`;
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
  const moneyTitle=actual?(zh?'公司實領 · 既有薪資條':'Gaji bersih · slip tersimpan'):salaryForecastTitle(est);
  const meta=actual?(zh?'自動讀取你已提供的薪資條；下方另外顯示班表計算與差額。':'Slip tersimpan dimuat otomatis; estimasi jadwal ditampilkan terpisah.'):est.missingComponents?(zh?'缺少項目未當作 0 元結清，這不是完整實領。':'Komponen yang belum diketahui tidak dianggap nol.'):(zh?'依班表與公司規則試算，請假或調班後自動更新':'Jadwal × aturan · diperbarui otomatis');
  const metrics=est.dataPending?'':`<div class="v4-paymetrics"><div><strong>${est.workedDays===undefined?pp.wd:est.workedDays}<small>${zh?'天':'hri'}</small></strong><span>${zh?'扣假後出勤':'Kerja setelah cuti'}</span></div><div><strong>${Math.round((est.workedHours===undefined?pp.tH:est.workedHours)*100)/100}<small>h</small></strong><span>${zh?'扣假後工時':'Jam setelah cuti'}</span></div><div><strong>${est.otH}<small>h</small></strong><span>${zh?'估算加班':'Estimasi lembur'}</span></div></div>`;
  const disasterMeta=!actual&&(est.disasterH>0||est.disasterWorkedH>0)?`<div class="v4-paytags"><b>🌀 ${zh?'天災假':'Bencana'}</b>${est.disasterH>0?`<span>${zh?'停班未出勤':'Libur'} ${est.disasterAbsentH||est.disasterH}h${est.disasterAutoCount?(zh?' · 自動公告':' · otomatis'):''}</span>`:''}${est.disasterWorkedH>0?`<span>${zh?'停班日出勤':'Tetap masuk'} ${est.disasterWorkedH}h</span>`:''}${est.disasterOtCut>0?`<span>${zh?'不計加班':'Lembur dipotong'} ${est.disasterOtCut}h</span>`:''}</div>`:'';
  const companyHours=actual?`<div class="v4-paytags"><b>${zh?'公司時數':'Jam slip'}</b>${[['weekdayH','平日','Biasa'],['holidayH','假日','Libur'],['sickH','病假','Sakit'],['personalH','事假','Izin'],['disasterH','天災假','Bencana']].filter(([k])=>Payroll.number(actual[k])!==null).map(([k,z,id])=>`<span>${zh?z:id} ${actual[k]}h</span>`).join('')}</div>`:'';
  const salaryRows=rowsHtml(actual?Object.assign({isSlip:true},actual):est);
  const recon=reconHtml(est),notes=(est.notes||[]).filter(k=>!recon||!COVERED.includes(k)).map(k=>`<li>${salaryNoteText(k)}</li>`).join(''),fold=(cls,open,sum,body)=>`<details class="v4-root x-card v4-fold ${cls}" id="ds-pay-${cls}"${open?' open':''}><summary><span>${sum}</span>${uiIcon('chevron',18)}</summary>${body}</details>`;
  const daily=dailyHtml(est),history=historyHtml(),night=salaryNightCalibrationHtml(est);
  const links=[
    ['rows',zh?'明細':'Rincian','trend'],
    ...(daily?[['daily',zh?'逐日':'Harian','calendar']]:[]),
    ...(recon?[['recon',zh?'對帳':'Cek','pay']]:[]),
    ['formula',zh?'公式':'Rumus','info'],
    ...(history?[['history',zh?'歷月':'Riwayat','clock']]:[])
  ];
  const shortcuts=`<div class="ds-pay-tools" role="group" aria-label="${zh?'跳至薪資明細':'Rincian gaji'}">${links.map(([key,label,icon])=>`<button type="button" data-studio-jump="ds-pay-${key}" aria-controls="ds-pay-${key}">${obj({trend:'chart',calendar:'cal',pay:'shield',info:'book',clock:'lunar'}[icon],32,['calendar','pay'].includes(icon)?uiIcon(icon,18):studioIcon(icon,18))}${label}</button>`).join('')}</div>`;
  // 手機是一條直的；寬螢幕分左右兩欄（各自往下排，展開哪一張都不會在另一欄留洞）：有薪資條時，左邊看錢、右邊對帳。
  const split=`</div><div class="v4-pay x-paycol">`;
  return `<div class="v4-pay">${head}<div class="v4-pay x-paycol">`
   +`<section class="v4-root x-card x-vault v4-paynet${est.incomplete?' incomplete':''}${actual?' slip':''}">
      <p class="t">${moneyTitle}</p><strong class="v4-paynet-num">${studioMoney(display.net)}</strong>
      <p class="x-sum"><span>${zh?'應領':'Pendapatan'} <b>${studioMoney(display.income)}</b></span><i>−</i><span class="out">${zh?'應扣':'Potongan'} <b>${studioMoney(display.deduction)}</b></span></p>
      ${coinStage(display,!!actual,!actual&&est.missingComponents)}
      <p class="m">${meta}</p>`+metrics+disasterMeta+companyHours+shortcuts+`</section>`+(recon?'':split)
   +`<div class="v4-root x-duo x-paydays"><div>${obj('pay',50,studioIcon('money',20))}<small>${zh?'發薪日':'Tanggal gaji'}</small>${payDate(pay5,5,actual?.payDate)}</div><div>${obj('trophy',50,studioIcon('award',20))}<small>${zh?'績效獎金':'Bonus kinerja'}</small>${payDate(pay20,20)}</div></div>`
   +fold('rows',true,obj('chart',34,studioIcon('trend',18))+(actual?(zh?'公司薪資明細':'Rincian slip'):(zh?'估算明細':'Rincian estimasi')),`<div class="salary-detail-list">${salaryRows}</div>`)+(recon?split:'')
   +(recon?fold('recon',true,obj('shield',34,'')+(zh?'和公司薪資條對帳':'Cocokkan dengan slip'),recon):'')
   +(notes?`<aside class="v4-root x-card v4-paycall"><strong>${zh?'估算仍有待確認項目':'Estimasi perlu diperiksa'}</strong><ul>${notes}</ul><button class="v4-btn" data-a="salOpen">${zh?'查看計算依據':'Lihat dasar perhitungan'}</button></aside>`:'')
   +(night?`<div class="v4-root x-card v4-paylegacy">${night}</div>`:'')
   +fold('formula',false,obj('book',34,'')+(zh?'估算公式與時數':'Rumus estimasi'),`<div class="salary-detail-meta"><span>${zh?'固定時薪':'Per jam'} $${est.hourly.toFixed(2)}</span><span>${zh?'加班基數時薪':'Basis lembur'} $${est.otHourly.toFixed(2)}</span><span>${zh?'請假基數時薪':'Basis cuti'} $${est.leaveHourly.toFixed(2)}</span></div><p class="payroll-help">${zh?`病假 ${est.sickPayH||0}h、事假 ${est.personalPayH||0}h，依每日適用的月薪基數 ÷ 240 與扣薪倍率計算，兩項整月合計後取整為 ${studioMoney(est.leaveDed)}。平日加班前段 ${est.totalFront||0}h、後段 ${est.totalBack||0}h。夜點依逐日${est.nightMode==='hour'?'夜間出勤時段':'出勤班次'}與當日單價加總＝${studioMoney(est.nightPay)}；逐日明細顯示時數、單價及取整前金額。免稅與應稅不按比例推算。`:`Sakit ${est.sickPayH||0} jam dan izin pribadi ${est.personalPayH||0} jam. Dasar gaji bulanan ÷ 240, dengan tarif tiap hari. Total potongan dibulatkan sekali menjadi ${studioMoney(est.leaveDed)}. Lembur tingkat 1: ${est.totalFront||0}h; tingkat 2: ${est.totalBack||0}h.`}</p>`)
   +(daily?`<div class="v4-root x-card v4-paylegacy" id="ds-pay-daily">${daily}</div>`:'')+(history?`<div class="v4-root x-card v4-paylegacy" id="ds-pay-history">${history}</div>`:'')
   +`<p class="v4-root v4-paydisc">${studioIcon('info',16)}<span>${zh?'依班表與已記錄的獎金自動試算；未登記的浮動獎金不在此金額內。':'Dihitung dari jadwal dan bonus tercatat; bonus yang belum tercatat tidak termasuk.'}</span></p></div></div>`;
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
