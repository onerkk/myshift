/* Local schedule finder. Dates are civil dates, not elapsed 24-hour periods.
   A rest streak is a run of scheduled 休 dates, independent of leave balances. */
(function(root){
'use strict';
const plus=(start,n)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+n,12);
function indexDays(start,read){
  const rows=Array.from({length:90},(_,i)=>read(plus(start,i)));
  let run=0;
  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i];
    run=row.shift==='休'?run+1:0;
    row.index=i;row.streak=run;
    row.begin=run>1&&(!i||rows[i-1].shift!=='休');
  }
  return rows;
}
function filter(rows,mode,term){
  const words=term.normalize('NFKC').toLowerCase().trim().split(/\s+/);
  return rows.filter((r,i)=>{
    if(mode==='break'&&!r.begin)return false;
    if(mode==='event'&&!r.event)return false;
    if(!['all','event','break'].includes(mode)&&r.shift!==mode)return false;
    const text=mode==='break'?rows.slice(i,i+r.streak).map(day=>day.text).join(' '):r.text;
    const searchable=text.normalize('NFKC').toLowerCase();
    return words.every(w=>searchable.includes(w));
  });
}
/* 最常問的幾題，只從這 90 天的班表推得 */
function answers(rows){
  const today=rows[0],find=f=>rows.find(f),o=[],off=find(r=>r.index>0&&r.shift==='休');
  if(off)o.push({k:'rest',row:off,n:1});
  let run=null;for(const r of rows)if(r.begin&&r.streak>=2&&r.index>0&&(!run||r.streak>run.streak))run=r;if(run)o.push({k:'long',row:run,n:run.streak});
  const wk=find(r=>r.index>0&&r.dow===6&&r.shift==='休'&&rows[r.index+1]&&rows[r.index+1].shift==='休');if(wk)o.push({k:'weekend',row:wk,n:2});
  const hol=find(r=>r.index>0&&r.holiday&&r.shift&&r.shift!=='休');if(hol)o.push({k:'holwork',row:hol,n:1});
  const free=find(r=>r.index>0&&r.holiday&&r.shift==='休');if(free)o.push({k:'holrest',row:free,n:1});
  return today?o:[];
}
if(typeof module!=='undefined'&&module.exports){module.exports={indexDays,filter,answers};return}
const pref='myshift.compact';
function setView(value){
  document.documentElement.toggleAttribute('data-compact',value);
  document.querySelectorAll('[data-density]').forEach(btn=>{
    if(btn.getAttribute('role')==='switch'){btn.setAttribute('aria-checked',String(value));btn.querySelector('.x-knob')?.classList.toggle('on',value)}
    else btn.setAttribute('aria-pressed',String(value));
  });
}
try{setView(localStorage.getItem(pref)==='1')}catch{}
/* 快速查班：90 天做成一面立體牆。上方先回答最常問的幾題，選條件時符合的日子會浮起來，底部那一格可以一天一天往下看。 */
function open(){
  if(document.querySelector('.shift-finder'))return;
  const zh=lang==='zh',wk=t('wk'),fromCalendar=UI_TAB==='calendar',obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'';
  const anchor=fromCalendar&&(S.yr!==TY||S.mo!==TM)?new Date(S.yr,S.mo-1,1,12):new Date(TY,TM-1,TD,12);
  const owner=typeof fbUser!=='undefined'?fbUser?.uid:null,TONE={'早':'early','中':'mid','晚':'night','休':'off'};
  const dlg=document.createElement('dialog');
  dlg.className='shift-finder x-find';dlg.setAttribute('aria-labelledby','finder-name');
  const labels=zh?['全部','早班','中班','晚班','輪休','連休','事項']:['Semua','Pagi','Siang','Malam','Libur','Libur 2+','Agenda'];
  const modes=['all','早','中','晚','休','break','event'],icons=['cal','sun','sunset','moon','mug','annual','note'];
  dlg.innerHTML=`<header><h2 id="finder-name">${zh?'快速查班':'Cari jadwal'}</h2><button type="button" data-search aria-expanded="false" aria-label="${zh?'搜尋備註與事項':'Cari memo'}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5"/></svg></button><label class="x-fdate"><span>${zh?'查某一天':'Tanggal'}</span><input type="date" required aria-label="${zh?'選擇日期，看那天上什麼班':'Pilih tanggal'}" min="1900-01-01" max="2099-12-31"></label><button type="button" aria-label="${zh?'關閉':'Tutup'}" data-close>×</button></header>
    <div class="x-fscroll">
    <div class="x-fans" role="group" aria-label="${zh?'常問的日子':'Hari penting'}"></div>
    <div class="x-fsearch" hidden><input type="search" maxlength="100" autocomplete="off" placeholder="${zh?'搜尋備註、事項或班別':'Memo, agenda, shift'}" aria-label="${zh?'搜尋班表':'Cari jadwal'}"></div>
    <div class="x-fmodes">${modes.map((x,i)=>`<button type="button" data-filter="${x}">${obj(icons[i],26)}${labels[i]}</button>`).join('')}</div>
    <div class="x-fnav"><button type="button" data-page="-1" aria-label="${zh?'往前 90 天':'90 hari sebelumnya'}">${uiIcon('chevron',18)}</button><span role="status"></span><button type="button" data-page="1" aria-label="${zh?'往後 90 天':'90 hari berikutnya'}">${uiIcon('chevron',18)}</button></div>
    <div class="x-wall"><div class="x-wdow" aria-hidden="true">${wk.map(w=>`<i>${w}</i>`).join('')}</div><div class="x-wgrid" role="group" aria-label="${zh?'90 天班表牆':'Dinding jadwal 90 hari'}"></div></div>
    <div class="find-list"></div></div>
    <div class="x-fbar"><button type="button" data-step="-1" aria-label="${zh?'上一個符合的日子':'Sebelumnya'}">${uiIcon('chevron',20)}</button><button type="button" class="x-fcur" data-open></button><button type="button" data-step="1" aria-label="${zh?'下一個符合的日子':'Berikutnya'}">${uiIcon('chevron',20)}</button></div>`;
  const $=q=>dlg.querySelector(q),list=$('.find-list'),count=$('[role=status]'),grid=$('.x-wgrid'),bar=$('.x-fcur'),ans=$('.x-fans');
  const input=$('[type=search]'),date=$('[type=date]');
  let rows=[],mode='all',results=[],cur=0,start=anchor;
  function collect(dt){
    const y=dt.getFullYear(),m=dt.getMonth()+1,d=dt.getDate(),day=calendarDayInfo(y,m,d);
    const rule=getShiftWorkRule(y,m,d),shift=day.shift,week=(zh?'週':'')+wk[dt.getDay()];
    const label=shift==='休'?(zh?'輪休':'Libur'):shift?studioShiftLabel(shift):(zh?'未排班':'Belum diatur');
    const hours=rule.isWork?studioShiftTime(rule).range:'';
    const event=[String(day.holiday||'').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,''),...day.events.map(e=>e.label),day.adjusted?(zh?'已調班':'Diubah'):''].filter(Boolean).join(' · ');
    const short=zh?m+'/'+d:d+'/'+m;
    return {y,m,d,week,shift,label,hours,short,event,dow:dt.getDay(),holiday:typeof isTWOff==='function'&&isTWOff(y,m,d)?day.holiday||'':'',ms:dt.getTime(),text:[day.key,short,week,event,label,hours].join(' ')};
  }
  const away=r=>{const n=Math.round((r.ms-new Date(TY,TM-1,TD,12).getTime())/864e5);return n===0?(zh?'今天':'hari ini'):n===1?(zh?'明天':'besok'):n===-1?(zh?'昨天':'kemarin'):n>0?(zh?`${n} 天後`:`${n} hari lagi`):(zh?`${-n} 天前`:`${-n} hari lalu`)};
  const rangeOf=r=>r.short+(r.streak>1?' – '+rows[r.index+r.streak-1].short:'');
  function ask(){
    const T=zh?{rest:'下次休假',long:'最長連休',weekend:'六日都休',holwork:'國定假日要上班',holrest:'國定假日剛好休'}:{rest:'Libur berikut',long:'Libur terpanjang',weekend:'Sabtu-Minggu libur',holwork:'Kerja saat libur nasional',holrest:'Libur nasional bebas'},I={rest:'mug',long:'annual',weekend:'cal',holwork:'lantern',holrest:'gift'};
    ans.innerHTML=answers(rows).map(a=>`<button type="button" data-ans="${a.row.index}">${obj(a.k.startsWith('hol')&&typeof UI3D!=='undefined'?UI3D.holiday(a.row.holiday):I[a.k],42)}<span><small>${T[a.k]}</small><b>${a.k==='long'?a.n+(zh?' 天':' hari'):a.k==='weekend'?a.row.short+'–'+rows[a.row.index+1].d:a.row.short}</b><em>${a.k==='long'?a.row.short+' '+(zh?'起':'mulai'):a.k.startsWith('hol')?esc(a.row.holiday.replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').trim())+(a.k==='holwork'?' · '+esc(a.row.label):''):away(a.row)}</em></span></button>`).join('');
    ans.hidden=!ans.innerHTML;
  }
  function wall(){
    const lead=rows[0].dow;let last=0;
    grid.innerHTML=Array.from({length:lead},()=>'<i></i>').join('')+rows.map(r=>{const m1=r.m!==last;last=r.m;return `<button type="button" class="v4-s-${TONE[r.shift]||'none'}${r.dow===0||r.dow===6||r.holiday?' red':''}${r.event?' ev':''}${m1?' first':''}" data-day="${r.index}" style="--i:${r.index}" aria-label="${esc([r.short,r.week,r.label,r.event].filter(Boolean).join(' '))}"${m1?` data-m="${zh?r.m+'月':r.d+'/'+r.m}"`:''}><b>${r.d}</b></button>`}).join('');
  }
  function mark(){
    const hit=new Set();for(const r of results){hit.add(r.index);if(mode==='break')for(let i=1;i<r.streak;i++)hit.add(r.index+i)}
    const some=mode!=='all'||!!input.value.trim();dlg.classList.toggle('is-filter',some);
    grid.querySelectorAll('[data-day]').forEach(b=>{const i=+b.dataset.day;b.classList.toggle('hit',some&&hit.has(i));b.classList.toggle('cur',i===cur||mode==='break'&&i>cur&&i<cur+(rows[cur]?.streak||0)&&results.some(r=>r.index===cur))});
  }
  const status=at=>{const some=mode!=='all'||!!input.value.trim(),u=zh?(mode==='break'?' 段':' 天'):(mode==='break'?' periode':' hari');count.textContent=rows[0].short+' – '+rows[89].short+(some?' · '+(at>=0&&results.length>1?(at+1)+' / ':'')+results.length+u:'')};
  function show(){
    const r=rows[cur];if(!r){bar.innerHTML='';status(-1);return}
    const at=results.findIndex(q=>q.index===cur),br=mode==='break'&&at>=0;
    bar.className='x-fcur v4-s-'+(TONE[r.shift]||'none');
    bar.innerHTML=`${obj(typeof UI3D!=='undefined'?UI3D.shift(r.shift):'cal',46)}<span><strong>${br?rangeOf(r).replace(' – ','–'):r.short+' '+r.week+' <em>'+esc(r.label)+'</em>'}</strong><small>${[br?r.streak+(zh?' 天連休':' hari libur'):esc(r.hours),away(r),esc(r.event)].filter(Boolean).join(' · ')}</small></span>${uiIcon('chevron',15)}`;status(at);
    dlg.querySelectorAll('[data-step]').forEach(b=>{const n=+b.dataset.step;b.disabled=!(n>0?results.some(q=>q.index>cur):results.some(q=>q.index<cur))});
  }
  function select(i,scroll){cur=i;mark();show();if(scroll){const b=grid.querySelector(`[data-day="${i}"]`);if(b)b.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}
  function display(keep){
    results=filter(rows,mode,input.value);
    dlg.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===mode)));
    const some=mode!=='all'||!!input.value.trim();
    const hint=mode==='break'?(zh?'只算這 90 天內連續的輪休日；晚班隔天早上才下班，實際休息時間會短一點。':'Hanya libur dalam periode ini. Periksa jam selesai shift malam.'):'';
    list.innerHTML=!some?'':(hint?'<p>'+hint+'</p>':'')+(results.map(row=>{
      const event=mode==='break'?rows.slice(row.index,row.index+row.streak).filter(day=>day.event).map(day=>day.short+' '+day.event).join(' · '):row.event;
      const title=mode==='break'?row.streak+(zh?' 天連休':' hari libur')+' · '+rangeOf(row):row.label;
      return `<button type="button" class="find-row v4-s-${TONE[row.shift]||'none'}" data-index="${row.index}"><span><b>${row.short}</b><small>${row.week}</small></span><span><b>${esc(title)}</b> ${mode==='break'?'':esc(row.hours)}${event?`<small>${esc(event)}</small>`:''}</span>${uiIcon('chevron',16)}</button>`;
    }).join('')||`<p class="x-none">${zh?'這 90 天沒有符合的日子。換個條件，或按左右箭頭看前後 90 天。':'Tidak ada hasil. Ubah filter atau periode.'}</p>`);
    if(!keep&&results.length&&!results.some(r=>r.index===cur))cur=results[0].index;
    mark();show();
  }
  function load(dt,pick){
    start=dt;date.value=ek(dt.getFullYear(),dt.getMonth()+1,dt.getDate());
    rows=indexDays(dt,collect);cur=pick||0;wall();ask();display(true);
  }
  date.onchange=()=>{
    if(!date.value||!date.validity.valid){date.reportValidity();return}
    const [y,m,d]=date.value.split('-').map(Number),dt=new Date(y,m-1,d,12),i=rows.findIndex(r=>r.ms===dt.getTime());mode='all';input.value='';
    if(i>=0){display(true);select(i,true)}else load(dt);date.value=ek(y,m,d);
  };
  input.oninput=()=>display();
  dlg.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const D=b.dataset;
    if('close' in D)dlg.close();
    else if('search' in D){const w=$('.x-fsearch');w.hidden=!w.hidden;b.setAttribute('aria-expanded',String(!w.hidden));if(w.hidden){input.value='';display()}else{$('.x-fscroll').scrollTop=0;input.focus()}}
    else if(D.page)load(plus(start,90*+D.page));
    else if(D.ans!==undefined){mode='all';input.value='';display(true);select(+D.ans,true)}
    else if(D.day!==undefined)select(+D.day);
    else if(D.step){const n=+D.step,q=n>0?results.find(r=>r.index>cur):results.slice().reverse().find(r=>r.index<cur);if(q)select(q.index,true)}
    else if(D.filter){mode=D.filter;display()}
    else if('open' in D||D.index!==undefined){
      const {y,m,d}=rows['open' in D?cur:+D.index];
      dlg.close();handle({currentTarget:{dataset:{a:'openDate',y,m,d}}});
    }
  };
  const guard=new MutationObserver(()=>{
    if((typeof fbUser!=='undefined'?fbUser?.uid:null)!==owner||S.step!=='cal')dlg.close();
  });
  guard.observe(document.getElementById('app'),{childList:true});
  dlg.addEventListener('close',()=>{guard.disconnect();dlg.remove();rows=[];document.dispatchEvent(new Event('myshift:panorama-end'))},{once:true});
  load(anchor);document.body.append(dlg);dlg.showModal();requestAnimationFrame(()=>dlg.classList.add('in'));
}
document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-find]'))open();
  if(e.target.closest?.('[data-density]')){
    const value=!document.documentElement.hasAttribute('data-compact');
    setView(value);try{localStorage.setItem(pref,value?'1':'0')}catch{}
  }
});
root.shiftToolbar=function(){
  const zh=lang==='zh',compact=document.documentElement.hasAttribute('data-compact');
  return `<div class="shift-tools"><button type="button" data-find aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>${zh?'快速查班':'Cari jadwal'}</button><button type="button" data-density aria-pressed="${compact}"><i></i>${zh?'精簡模式':'Ringkas'}</button></div>`;
};
})(globalThis);
