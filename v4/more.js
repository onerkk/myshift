/* MyShift v4 — 更多頁（帳號、外觀、偏好、功能捷徑、工具列）
   動作與原版相同。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
/* 識別證：會隨手指傾斜的立體卡；帳號動作收在卡片下緣 */
window.fbBarHtml=function(){
  const zh=lang==='zh';
  if(!fbUser)return `<section class="v4-root x-badge out"><span class="x-clip" aria-hidden="true"></span><div class="x-id" data-tilt><span class="x-face3">${obj('user',76,uiIcon('user',40))}</span><span class="x-who"><small>${zh?'尚未登入':'Belum masuk'}</small><strong>${zh?'讓班表隨你同步':'Sinkronkan jadwal'}</strong><em>${zh?'登入以備份班表與請假資料':'Login untuk mencadangkan jadwal dan cuti'}</em></span></div><button class="v4-btn primary account-login" onclick="fbLogin()" id="loginBtn" ${fbLoginPending?'disabled':''}>${fbLoginPending?(zh?'登入中…':'Memuat…'):(zh?'Google 登入':'Login Google')}</button></section>`;
  const name=fbUser.displayName||fbUser.email||'',busy=fbLoginPending||fbLogoutPending,s=gs(TY,TM,TD),key={'早':'early','中':'mid','晚':'night','休':'off'}[s]||'none';
  const unit=S.unit?esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit):(zh?'尚未選擇單位':'Unit belum dipilih');
  return `<section class="v4-root x-badge v4-s-${key}" aria-busy="${busy}"><span class="x-clip" aria-hidden="true"></span><div class="x-id" data-tilt><span class="x-face3">${obj('user',76,uiIcon('user',40))}${fbUser.photoURL?`<img class="ph" src="${esc(fbUser.photoURL)}" alt="" referrerpolicy="no-referrer" onload="this.classList.add('on')" onerror="this.remove()">`:''}</span><span class="x-who"><small class="unit">${unit}</small><strong>${esc(name)}</strong>${fbUser.displayName&&fbUser.email?`<em class="account-email">${esc(fbUser.email)}</em>`:''}<b><i></i>${zh?'已登入':'Masuk'}</b></span><span class="x-today">${obj(typeof UI3D!=='undefined'?UI3D.shift(s):'',44)}<small>${s==='休'?(zh?'今天休假':'Libur'):(zh?'今天':'')+esc(studioShiftLabel(s))}</small></span></div>
    <div class="x-acct"><button type="button" class="account-switch" onclick="fbSwitchAccount()" ${busy?'disabled':''}>${fbLoginPending?(zh?'正在切換…':'Mengganti…'):(zh?'切換帳號':'Ganti akun')}</button><button type="button" class="account-logout" onclick="fbLogout()" ${busy?'disabled':''}>${fbLogoutPending?(zh?'登出中…':'Keluar…'):(zh?'登出':'Keluar')}</button></div></section>`;
};
/* 「今晚星空」用今天真的月相（NASA 月面）；還不知道地點就用台灣中部 */
const moonTile=()=>{const p=typeof wxData!=='undefined'&&wxData||{},H=window.MyShiftHeaven;return H&&H.icon?H.icon(Date.now(),p.lat||23.7,p.lon||120.5,46).replace('<real-moon','<real-moon class="x-kitmoon"'):obj('moon',46)};
/* 全部工具一次看完，每個只出現一次 */
window.uiFeatureDirectoryHtml=function(){
  const zh=lang==='zh',tile=(attr,icon,label,cls='',tag='button')=>`<${tag} class="${cls}" ${attr}>${obj(icon,46)}<b>${label}</b></${tag}>`,face=(attr,pic,label)=>`<button type="button" ${attr}><img class="x-kitpic" src="./${pic}" alt="" width="46" height="46" loading="lazy"><b>${label}</b></button>`;
  const cap=t=>`<h2 class="x-kitcap">${t}</h2>`,here=window.MyShiftVista&&MyShiftVista.thumb?MyShiftVista.thumb():null,fx=typeof isFxMasterEnabled!=='function'||isFxMasterEnabled();
  return `<div class="v4-root x-card x-kit" role="group" aria-label="${zh?'全部工具':'Semua alat'}">`
   +cap(zh?'班表與薪水':'Jadwal & gaji')
   +tile('data-a="salOpen"','pay',zh?'薪資設定':'Atur gaji')
   +tile('data-a="alEdit"','annual',zh?'特休額度':'Cuti tahunan')
   +tile('data-a="stats"','chart',zh?'年度統計':'Statistik')
   +tile('data-find aria-haspopup="dialog"','search',zh?'快速查班':'Cari shift')
   +(isAdmin()?tile('data-a="leavesOv"','people',zh?'單位請假':'Cuti unit'):'')
   +cap(zh?'天氣':'Cuaca')
   +tile('onclick="openWxLocation()"','pin',zh?'天氣地點':'Lokasi cuaca')
   +tile('data-a="prefs"','bell',zh?'天氣警報':'Peringatan')
   +tile('href="radar2.html"','umbrella',zh?'立體雷達':'Radar 3D','','a')
   +tile('href="index.html?w=1"','sunset',zh?'今日顯示':'Layar hari ini','','a')
   +cap(zh?'身邊的真實世界':'Dunia nyata di sekitar')
   +(fx&&here?`<button type="button" data-vista-open="" data-vista-thumb="${esc(here.url)}" style="--bg:url('${esc(here.url)}')"><span class="x-kitpic x-kithere"></span><b>${zh?'在地全景':'Panorama'}</b></button>`:'')
   +(isAdmin()?'':face('data-wild-open data-tab="now"','wild/f/himantopus-s.webp',zh?'附近動物':'Satwa sekitar'))
   +face('data-wild-open data-tab="live"','wild/f/platalea-s.webp',zh?'野外直播':'Kamera alam')
   +(fx?`<button type="button" data-vista-open="night">${moonTile()}<b>${zh?'今晚星空':'Langit malam'}</b></button>`:'')
   +cap(zh?'分享與說明':'Bagikan & bantuan')
   +tile('data-a="share"','plane',zh?'分享班表':'Bagikan')
   +tile('data-ical-open aria-haspopup="dialog"','cal',zh?'手機行事曆':'Kalender HP')
   +tile('data-a="featureGuide"','compass',zh?'功能導覽':'Panduan')
   +tile('data-a="help"','book',zh?'使用說明':'Bantuan')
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
/* ── 我的請假：這一期少領多少、少在哪、哪一天最多 ── */
const LV={cut:'#ff9a86',ot:'#58bdf0',night:'#4cd49a'},KEY={'早':'early','中':'mid','晚':'night','休':'off'};
window.uiLeaveSummaryHtml=function(){
  const zh=lang==='zh',tr=(a,b)=>zh?a:b,hour=n=>Number(n.toFixed(2)),money=n=>'$'+Math.abs(n).toLocaleString('en-US'),cur=curALY();
  const {y,m}=PAY_VIEW,range=getSalaryPeriodRange(y,m),md=key=>{const [,a,b]=key.split('-').map(Number);return zh?a+'/'+b:b+'/'+a};
  const annual=ay=>{const has=getAL(ay).total>0;return `<button type="button" class="tap" data-a="alEdit" data-ay="${ay}"><small>${ay>cur?tr('明年度特休','Cuti tahun depan'):tr('特休剩下','Sisa cuti tahunan')}</small><strong>${has?hour(alRem(ay))+'<i>h</i>':tr('還沒設定','Atur')}</strong></button>`};
  const left=()=>annual(cur)+(window.MyShiftV4Dialog&&MyShiftV4Dialog.annual.showNext()?annual(cur+1):'');
  const nav=`<div class="x-month"><button type="button" class="v4-round prev" data-a="payPrev" aria-label="${tr('上一期','Sebelumnya')}">${uiIcon('chevron',18)}</button><div aria-live="polite"><h3>${zh?m+' 月薪資期':'Periode gaji '+m+'/'+y}</h3><p>${md(range.start)} – ${md(range.end)}</p></div><button type="button" class="v4-round" data-a="payNext" aria-label="${tr('下一期','Berikutnya')}">${uiIcon('chevron',18)}</button></div>`;
  const shell=(body,own=true)=>`<section class="v4-root x-card x-ml personal-leave" id="ds-more-leave" tabindex="-1"><div class="x-head"><h2>${tr('我的請假','Cuti saya')}</h2></div>${own?nav:''}${body}</section>`;
  const note=(icon,title,body,btn='')=>`<div class="x-ml-none">${obj(icon,68)}<p role="status"><strong>${title}</strong>${body?`<span>${body}</span>`:''}</p>${btn}</div>`;
  if(!fbUser)return shell(note('user',tr('登入後才看得到自己的紀錄','Masuk untuk melihat catatan Anda'),'',`<button class="v4-btn primary" onclick="fbLogin()">${tr('使用 Google 登入','Masuk dengan Google')}</button>`),false);
  if(payrollLeaveState.error)return shell(note('leave',tr('請假紀錄沒有載入','Catatan cuti gagal dimuat'),tr('沒有網路時會這樣，紀錄都還在','Data tetap aman'),`<button class="v4-btn" onclick="loadLeaves()">${tr('再試一次','Coba lagi')}</button>`));
  if(payrollLeaveState.loading||payrollLeaveState.uid!==fbUser.uid||!payrollLeaveState.ownHistoryLoaded)return shell(note('leave',tr('正在讀取你的請假紀錄…','Memuat catatan Anda…'),''));
  const {current,baseline,amounts}=personalImpact(y,m),days=[],WK=t('wk');let regular=0,missed=0;
  for(let q=new Date(range.start+'T12:00'),end=new Date(range.end+'T12:00');q<=end;q.setDate(q.getDate()+1)){
    const a=q.getFullYear(),b=q.getMonth()+1,c=q.getDate(),key=ek(a,b,c),entries=myLeave(key),rule=getShiftWorkRule(a,b,c),day={key,a,b,c,dw:q.getDay(),s:KEY[rule.shift||gs(a,b,c)]||'none',rows:[],loss:0};days.push(day);if(!entries.length)continue;
    const ot=rule.overtimeMinutes/60,span=Math.max(1,rule.shiftHours*60);missed+=Math.max(0,ot-getActualOTForDay(key,ot,rule.shiftHours,fbUser.uid,entries));
    for(const l of orderedLeaves(key)){
      const h=leaveHoursDetail(l),lt=getLT(l.leaveType),only=h.regularHours===0&&h.overtimeHours>0,amount=amounts.get(l),at=Number(l.startOffset),to=Number(l.endOffset);regular+=h.regularHours;if(amount>0)day.loss+=amount;
      day.rows.push({name:only?tr('沒加班','Tidak lembur'):(lt?tr(lt.name,lt.nameId||lt.name):l.leaveType)||tr('沒加班','Tidak lembur'),c:only?'#ffb454':lt?lt.color:'#8fb8e8',time:formatLeaveRange(l,key),amount,part:Number.isFinite(at)&&to>at?[at/span*100,Math.min(100,to/span*100)]:null,reg:rule.regularMinutes!=null?rule.regularMinutes/span*100:null,
        hours:[h.regularHours?hour(h.regularHours)+'h':'',h.overtimeHours?(only?'':tr('加班 ','lembur '))+hour(h.overtimeHours)+'h':''].filter(Boolean).join(tr('＋',' + '))});
    }
  }
  const had=days.filter(d=>d.rows.length);
  if(!had.length)return shell(note('mug',tr('這一期沒有請假','Tidak ada cuti pada periode ini'),'')+`<div class="x-ml-hours">${left()}</div>`);
  const loss=baseline?baseline.net-current.net:null,parts=baseline?[['cut',tr('請假扣薪','Potongan'),current.leaveDed-baseline.leaveDed],['ot',tr('少領加班費','Lembur'),baseline.otPay+baseline.holidayPay-current.otPay-current.holidayPay],['night',tr('少領夜點費','Malam'),baseline.nightPay-current.nightPay]]:[],sum=parts.reduce((n,p)=>n+Math.max(0,p[2]),0);
  const top=loss===null?`<div class="x-ml-top"><p>${tr('填好薪資設定，就會算出少領多少','Isi data gaji untuk menghitung selisih')}</p><button type="button" class="v4-btn" data-a="salOpen">${tr('薪資設定','Atur gaji')}</button></div>`
    :`<div class="x-ml-top"><p>${loss<0?tr('請假後，預估實領反而多','Perkiraan gaji bersih bertambah'):tr('請假讓這期實領少了大約','Cuti mengurangi gaji bersih sekitar')}</p><strong class="x-ml-num">${money(loss)}</strong>
     ${sum>0?`<div class="x-ml-mix" aria-hidden="true">${parts.filter(p=>p[2]>0).map(p=>`<i style="--c:${LV[p[0]]};flex:${p[2]}"></i>`).join('')}</div>`:''}<ul class="x-ml-key">${parts.filter(p=>p[2]).map(p=>`<li style="--c:${LV[p[0]]}"><small>${p[1]}</small><b>${p[2]<0?'+':''}${money(p[2])}</b></li>`).join('')}</ul></div>`;
  // 每天少領多少：底座是那天的班別，往上的柱子是少領的錢。相連的日子共用一個日期標籤，放不下的不硬擠。
  const max=Math.max(1,...days.map(d=>d.loss)),labels=[];let last=-99;
  for(let q=0;q<days.length;q++){if(!days[q].rows.length)continue;let z=q;while(z+1<days.length&&days[z+1].rows.length&&days[z+1].b===days[q].b)z++;const text=md(days[q].key)+(z>q?(zh?'–'+days[z].c:''):''),mid=(q+z+1)/2/days.length*100,half=text.length*1.15+1;if(mid-half>last){labels.push(`<span style="--x:${Math.max(half,Math.min(100-half,mid)).toFixed(1)}%">${text}</span>`);last=mid+half}q=z}
  const chart=loss===null?'':`<div class="x-ml-eq" role="img" aria-label="${esc(tr('每天少領多少：','Selisih per hari: ')+had.map(d=>md(d.key)+' '+money(d.loss)).join(zh?'、':', '))}"><div style="--n:${days.length}">${days.map((d,q)=>`<i class="v4-s-${d.s}${d.rows.length?' has':''}" style="--q:${q}${d.loss?`;--h:${Math.max(7,d.loss/max*100).toFixed(0)}`:''}">${d.loss?'<u></u>':''}</i>`).join('')}</div>${labels.join('')}</div>`;
  const row=(d,r)=>`<button type="button" class="x-ml-row v4-s-${d.s}" data-a="openDate" data-y="${d.a}" data-m="${d.b}" data-d="${d.c}"><span class="d"><b>${md(d.key)}</b><small>${zh?'週':''}${WK[d.dw]}</small></span><span class="t" style="--c:${esc(r.c)}"><strong>${esc(r.name)}</strong><small>${r.hours}</small>${r.part?`<i aria-hidden="true"${r.reg?` style="--reg:${r.reg.toFixed(1)}%"`:''}><u style="left:${r.part[0].toFixed(1)}%;width:${(r.part[1]-r.part[0]).toFixed(1)}%"></u></i>`:''}<em>${esc(r.time)}</em></span><span class="v">${r.amount==null?'':r.amount?`<b class="${r.amount<0?'plus':''}">${r.amount<0?'+':'−'}${money(r.amount)}</b>`:`<b class="zero">$0</b>`}${uiIcon('chevron',15)}</span></button>`;
  const list=had.slice().reverse().flatMap(d=>d.rows.map(r=>row(d,r)));
  return shell(top+chart+`<div class="x-ml-hours"><div><small>${tr('請假時數','Jam cuti')}</small><strong>${hour(regular)}<i>h</i></strong></div><div><small>${tr('沒加班時數','Tidak lembur')}</small><strong>${hour(missed)}<i>h</i></strong></div>${left()}</div>
   <div class="x-ml-list">${list.slice(0,6).join('')}${list.length>6?`<details><summary>${zh?`還有 ${list.length-6} 筆`:`${list.length-6} catatan lain`}${uiIcon('chevron',16)}</summary>${list.slice(6).join('')}</details>`:''}</div>`);
};
/* ── 光景與劇場：上面是「給我看」（點了進全景播放），下面是「背景要顯示什麼」。情境清單和全景共用 MyShiftVista.scenes ── */
const rowSwitch=(attr,icon,title,sub,on)=>`<button class="x-row x-switch" ${attr} role="switch" aria-checked="${on}">${obj(icon,44)}<span><strong>${title}</strong><small>${sub}</small></span><i class="x-knob${on?' on':''}" aria-hidden="true"></i></button>`;
window.natureControlsHtml=function(){
  const zh=lang==='zh',admin=isFxAdminEnabled(),on=admin&&isFxMasterEnabled(),q=WxFx.getQuality(),V=window.MyShiftVista,wx=on&&isFxEnabled('weather'),here=V&&V.thumb?V.thumb():null,all=V&&V.scenes||[];
  // 每種天氣的小圖是全景裡的真實畫面（北門井仔腳瓦盤鹽田）
  const pic=k=>{const u='images/scene/t/'+k+'.webp';try{return new URL(u,location.href).href}catch(e){return u}};
  const tiles=(g,able)=>all.filter(s=>s.g===g||g==='w'&&s.g==='t'&&s.k!=='now').map(s=>`<button type="button" class="x-wt" style="--pic:url('${pic(s.k)}')" data-vista-open="${s.k}"${able?'':' disabled'}>${obj(s.icon,30)}<b>${zh?s.zh:s.en}</b></button>`).join('');
  const kinds=[['weather','wrain','天氣','Cuaca',''],['animals','','生態','Satwa','a'],['seasonal','','花草','Bunga','b']],wild=window.MyShiftWild,near=wild&&wild.hero?wild.hero():null,year=wild&&wild.seasons?wild.seasons():null,months=[['4','flower','春天','Semi'],['7','annual','夏天','Kemarau'],['10','mooncake','秋天','Gugur'],['1','tangyuan','冬天','Dingin']];
  const master=rowSwitch(`onclick="setUserPref('visualFx',!isFxMasterEnabled())"${admin?'':' disabled'}`,'sunset',zh?'沉浸光景':'Suasana imersif',!admin?(zh?'管理員已停用':'Dinonaktifkan admin'):on?(zh?'光影跟著天氣與季節流動':'Cahaya mengikuti cuaca dan musim'):(zh?'已關閉，輕觸恢復':'Dimatikan; ketuk untuk aktif'),on);
  return `<section class="v4-root x-card x-th" id="ds-more-scene" tabindex="-1"><div class="x-head"><h2>${zh?'光景與劇場':'Suasana & teater'}</h2></div>${master}${!on?'':`
   ${all.length?`<button type="button" class="x-th-hero" data-vista-open="play" data-vista-thumb=""${here?` style="--bg:url('${esc(here.url)}')"`:''}><i class="wet" aria-hidden="true"></i><span class="obj" aria-hidden="true">${obj('typhoon',62)}${obj('wstorm',54)}${obj('wsnow',48)}</span><span class="t"><small>${zh?'氣象劇場':'Teater cuaca'}</small><strong><u data-vista-name>${esc(here?here.name:zh?'你附近的風景':'Tempat sekitar')}</u>${zh?'遇上颱風、大雪和雷雨':' saat topan, salju, dan badai'}</strong></span><span class="go"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>${zh?'全螢幕輪播':'Putar layar penuh'}</span></button>
   <h3>${zh?'挑一種天氣':'Pilih cuaca'}</h3><div class="x-th-reel" role="group" aria-label="${zh?'挑一種天氣':'Pilih cuaca'}">${tiles('w',wx)}</div>
`:''}
   ${wild&&(isFxEnabled('animals')||isFxEnabled('seasonal'))?`<button type="button" class="x-th-hero x-th-wild" data-wild-open data-wild-hero${near?` style="--bg:url('${esc(near.url)}')"`:''}><span class="t"><small>${zh?'身邊的生命':'Satwa di sekitar'}</small><strong data-wild-names>${esc(near?near.names:zh?'你附近真的被拍到的動物':'Satwa yang difoto di sekitar')}</strong><em>${uiIcon('chevron',16)}${zh?'看牠們':'Lihat'}</em></span></button>
   <h3>${zh?'其他季節，你附近有誰':'Satwa sekitar di musim lain'}</h3><div class="x-th-four" role="group" aria-label="${zh?'其他季節，你附近有誰':'Satwa sekitar di musim lain'}">${months.map(([m,i,z,id])=>{const r=year&&year.find(q=>q&&q.m===+m);return`<button type="button" data-wild-open data-tab="now" data-month="${m}" data-season="${m}"${r?` class="x-wt" style="--pic:url('${esc(r.url)}')"`:''}>${obj(i,30)}<b>${zh?z:id}</b><small>${esc(r?r.name:'')}</small></button>`}).join('')}</div><p class="x-th-by" data-season-by>${esc(wild.seasonBy?wild.seasonBy():'')}</p>`:''}
   <h3>${zh?'平常要顯示':'Yang ditampilkan'}</h3><div class="x-th-kinds" role="group" aria-label="${zh?'平常要顯示':'Yang ditampilkan'}">${kinds.map(([k,i,z,id,set])=>{const own=isFxEnabled(k);return `<button type="button" onclick="setUserPref('fxDetail.${k}',!isFxEnabled('${k}'))" role="switch" aria-checked="${own}">${set?`<span class="wl-tile" data-wild-tile="${set}">${own&&wild?wild.tile(set):''}</span>`:obj(i,40)}<b>${zh?z:id}</b><i class="x-knob${own?' on':''}" aria-hidden="true"></i></button>`}).join('')}</div>
   <h3>${zh?'動畫多寡':'Banyaknya animasi'}</h3><div class="x-th-level" role="group" aria-label="${zh?'動畫多寡':'Banyaknya animasi'}">${[['subtle',3,'輕柔','Lembut'],['balanced',7,'自然','Alami'],['rich',13,'沉浸','Imersif']].map(([v,n,z,id])=>`<button type="button" onclick="WxFx.setQuality('${v}');render()" aria-pressed="${q===v}"><span aria-hidden="true">${Array.from({length:n},(_,j)=>`<i style="--x:${(j*61+17)%96}%;--y:${(j*37+9)%84}%"></i>`).join('')}</span><b>${zh?z:id}</b></button>`).join('')}</div>
   <p class="x-th-glass">${(!WxFx.glass||WxFx.glass()==='live')?(zh?'玻璃卡片：即時透出後面的實景':'Kartu kaca: pemandangan di belakang tampak langsung'):q==='subtle'?(zh?'玻璃卡片：「輕柔」用不透明的底，比較省電':'Kartu kaca: pilihan Lembut memakai latar pekat agar hemat daya'):(zh?'玻璃卡片：這支手機剛才跟不上，今天先改成不透明；點上面的「沉浸」可以再試一次':'Kartu kaca: ponsel sempat tersendat, hari ini dibuat pekat. Ketuk Imersif untuk mencoba lagi')}</p>
   <p class="x-th-now" data-nature-evidence role="status"></p>`}
   <p class="x-th-links"><button type="button" onclick="WxFx.refresh()">${zh?'重新整理光景':'Segarkan suasana'}</button><a href="./wild/CREDITS.md" target="_blank" rel="noopener">${zh?'影片與叫聲來源':'Sumber video & suara'}</a><a href="./audio/nature/ATTRIBUTION.md" target="_blank" rel="noopener">${zh?'錄音來源':'Sumber rekaman'}</a><a href="./images/ui3d/ATTRIBUTION.md" target="_blank" rel="noopener">${zh?'圖示來源':'Sumber ikon'}</a></p></section>`;
};
/* 音量只有開著聲音時才有用，所以跟在聲音開關下面 */
function volumesHtml(zh){
  const v=(name,get,set,icon)=>{const n=Math.round(get*100);return `<label class="x-vol">${icon}<span>${name}</span><input type="range" min="0" max="100" value="${n}" style="--v:${n}%" aria-label="${name}" oninput="${set}(this.value/100);this.style.setProperty('--v',this.value+'%');this.nextElementSibling.value=this.value+'%'"><output>${n}%</output></label>`};
  return `<div class="x-vols">${v(zh?'自然音':'Suara alam',WxSfx.getVolume(),'WxSfx.setVolume',obj('wave',30))}${v(zh?'按鍵聲':'Suara tombol',WxSfx.getButtonVolume(),'WxSfx.setButtonVolume',obj('bell',30))}<small class="nature-audio-status">${zh?'自然錄音與情境擬音依模式切換':'Rekaman mengikuti cuaca dan waktu'}</small></div>`;
}
/* 查看哪個單位：一個單位一顆按鈕，不用先打開下拉選單 */
window.uiUnitControlHtml=function(){
  if(!fbUser||typeof APP_CFG==='undefined')return'';
  const zh=lang==='zh',locked=!!S.lockedUnit,list=[...(isAdmin()?['__all']:[]),...(getUnits()||[])],name=u=>u==='__all'?(zh?'全部單位':'Semua unit'):u,ready=isAdmin()||unitConfigAvailable(),gone=!!S.unit&&!list.includes(S.unit);
  const sub=locked?(zh?'由管理員指定':'Diatur admin'):ready?(zh?'班表上的請假人數看這個單位':'Jumlah cuti di kalender mengikuti unit ini'):'';
  return `<section class="v4-root x-card x-unit"><div class="x-row x-static">${obj('people',44)}<span><strong>${locked?esc(S.unit):zh?'查看單位':'Unit yang ditampilkan'}</strong>${sub?`<small>${sub}</small>`:''}</span></div>${locked?'':`${ready?`<div class="x-unit-list" role="group" aria-label="${zh?'選擇查看單位':'Pilih unit'}">${list.map(u=>`<button type="button" data-unit="${esc(u)}" aria-pressed="${u===S.unit}" onclick="if(changeSelectedUnit(this.dataset.unit))render()">${esc(name(u))}</button>`).join('')}</div>`:''}${!ready||gone?`<div id="unitConfigHint">${unitConfigStatusHtml()}</div>`:''}`}</section>`;
};
window.uiMoreHtml=function(y,m){
  const zh=lang==='zh',lunarOn=!!S.showLunar,soundOn=!WxSfx.isMuted(),appearance=typeof MyShiftAppearance!=='undefined'?MyShiftAppearance.get():'auto',compact=!!(document.documentElement.hasAttribute&&document.documentElement.hasAttribute('data-compact'));
  const sw=rowSwitch;
  const looks=`<section class="v4-root x-card x-looks" id="ds-more-appearance" tabindex="-1"><div class="x-head"><h2>${zh?'畫面與聲音':'Tampilan & suara'}</h2></div>
    <div class="x-skies" role="group" aria-label="${zh?'外觀模式':'Mode tampilan'}">${[['auto',zh?'自動':'Otomatis','sunset'],['light',zh?'日間':'Terang','sun'],['dark',zh?'夜間':'Gelap','moon']].map(([value,label,icon])=>`<button type="button" class="is-${value}" onclick="MyShiftAppearance.set('${value}')" aria-pressed="${appearance===value}">${obj(icon,52,studioIcon(icon==='moon'?'moon':'sun',24))}<b>${label}</b></button>`).join('')}</div>
    <p class="x-tip">${zh?'自動：依所在地日出日落切換（沒有定位時 05:00／19:00）':'Otomatis mengikuti matahari terbit/terbenam (tanpa lokasi 05.00 / 19.00)'}</p>
    <div class="x-row x-static">${obj('user',44,uiIcon('user',22))}<span><strong>${zh?'顯示語言':'Bahasa'}</strong></span><div class="x-lang" role="group" aria-label="${zh?'顯示語言':'Bahasa'}"><button data-a="lzh" aria-pressed="${lang==='zh'}">中文</button><button data-a="lid" aria-pressed="${lang==='id'}">Indonesia</button></div></div>
    ${sw('data-a="lunar"','lunar',zh?'農曆與宜忌':'Kalender lunar',lunarOn?(zh?'在班表中顯示':'Tampil di kalender'):(zh?'目前隱藏':'Disembunyikan'),lunarOn)}${sw('data-a="sfx"','bell',zh?'自然音與按鍵聲':'Suara alam & tombol',soundOn?(zh?'已開啟':'Aktif'):(zh?'已靜音':'Dimatikan'),soundOn)}${soundOn?volumesHtml(zh):''}${sw('data-density','cal',zh?'精簡班表':'Kalender ringkas',zh?'月曆只留日期、班別與重點':'Hanya tanggal, shift dan tanda',compact)}</section>`;
  return uiFeatureDirectoryHtml()+uiUnitControlHtml()+uiLeaveSummaryHtml()+looks+natureControlsHtml();
};
if(typeof render==='function')render();
})();
