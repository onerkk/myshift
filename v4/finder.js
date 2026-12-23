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
if(typeof module!=='undefined'&&module.exports){module.exports={indexDays,filter};return}
const pref='myshift.compact';
function setView(value){
  document.documentElement.toggleAttribute('data-compact',value);
  document.querySelectorAll('[data-density]').forEach(btn=>{
    if(btn.getAttribute('role')==='switch'){btn.setAttribute('aria-checked',String(value));btn.querySelector('.x-knob')?.classList.toggle('on',value)}
    else btn.setAttribute('aria-pressed',String(value));
  });
}
try{setView(localStorage.getItem(pref)==='1')}catch{}
function open(){
  if(document.querySelector('.shift-finder'))return;
  const zh=lang==='zh',wk=t('wk'),fromCalendar=UI_TAB==='calendar';
  const anchor=fromCalendar&&(S.yr!==TY||S.mo!==TM)?new Date(S.yr,S.mo-1,1,12):new Date(TY,TM-1,TD,12);
  const owner=typeof fbUser!=='undefined'?fbUser?.uid:null;
  const dlg=document.createElement('dialog');
  dlg.className='shift-finder';dlg.setAttribute('aria-labelledby','finder-name');
  const labels=zh?['全部','早班','中班','晚班','輪休','連休','事項']:['Semua','Pagi','Siang','Malam','Libur','Libur 2+','Agenda'];
  const modes=['all','早','中','晚','休','break','event'];
  dlg.innerHTML=`<header><div><small>${zh?'查詢區間 · 90 天':'Periode 90 hari'}</small><h2 id="finder-name">${zh?'快速查班':'Cari jadwal'}</h2></div><button type="button" aria-label="${zh?'關閉':'Tutup'}" data-close>×</button></header>
    <div class="find-fields"><input type="search" maxlength="100" autocomplete="off" placeholder="${zh?'搜尋備註、事項或班別':'Memo, agenda, shift'}" aria-label="${zh?'搜尋班表':'Cari jadwal'}"><input type="date" required aria-label="${zh?'選擇起始日期':'Mulai dari'}" min="1900-01-01" max="2099-12-31"></div>
    <div class="find-modes">${modes.map((x,i)=>`<button type="button" data-filter="${x}">${labels[i]}</button>`).join('')}</div>
    <div class="find-status"><span role="status"></span><button type="button" data-reset>${zh?'回今天':'Hari ini'}</button></div>
    <div class="find-list"></div>`;
  const list=dlg.querySelector('.find-list'),count=dlg.querySelector('[role=status]');
  const input=dlg.querySelector('[type=search]'),date=dlg.querySelector('[type=date]');
  let rows=[],mode='all';
  function collect(dt){
    const y=dt.getFullYear(),m=dt.getMonth()+1,d=dt.getDate(),day=calendarDayInfo(y,m,d);
    const rule=getShiftWorkRule(y,m,d),shift=day.shift,week=(zh?'週':'')+wk[dt.getDay()];
    const label=shift==='休'?(zh?'輪休':'Libur'):shift?studioShiftLabel(shift):(zh?'未排班':'Belum diatur');
    const hours=rule.isWork?studioShiftTime(rule).range:'';
    const event=[day.holiday,...day.events.map(e=>e.label),day.adjusted?(zh?'已調班':'Diubah'):''].filter(Boolean).join(' · ');
    const short=zh?m+'/'+d:d+'/'+m;
    return {y,m,d,week,shift,label,hours,short,event,text:[day.key,short,week,event,label,hours].join(' ')};
  }
  function display(){
    const results=filter(rows,mode,input.value);
    dlg.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===mode)));
    count.textContent=rows[0].short+' – '+rows[89].short+'  ·  '+results.length+(zh?(mode==='break'?' 段':' 天'):(mode==='break'?' periode':' hari'));
    const hint=mode==='break'?(zh?'只計區間內連續輪休日，跨夜班以實際下班時間為準。':'Hanya libur dalam periode ini. Periksa jam selesai shift malam.'):'';
    list.innerHTML=(hint?'<p>'+hint+'</p>':'')+(results.map(row=>{
      const event=mode==='break'?rows.slice(row.index,row.index+row.streak).filter(day=>day.event).map(day=>day.short+' '+day.event).join(' · '):row.event;
      const title=mode==='break'?row.streak+(zh?' 天連休':' hari libur')+' · '+row.short+' – '+rows[row.index+row.streak-1].short:row.label;
      const tone=({'早':'early','中':'mid','晚':'night','休':'off'})[row.shift]||'none';
      return `<button type="button" class="find-row v4-s-${tone}" data-index="${row.index}"><span><b>${row.short}</b><small>${row.week}</small></span><span><b>${esc(title)}</b> ${esc(row.hours)}${event?`<small>${esc(event)}</small>`:''}</span>${uiIcon('chevron',16)}</button>`;
    }).join('')||`<p>${zh?'查無符合的日期，請調整日期或篩選條件。':'Tidak ada hasil. Ubah tanggal atau filter.'}</p>`);
    list.scrollTop=0;
  }
  function load(dt){
    date.value=ek(dt.getFullYear(),dt.getMonth()+1,dt.getDate());
    rows=indexDays(dt,collect);display();
  }
  date.onchange=()=>{
    if(!date.value||!date.validity.valid){date.reportValidity();return}
    const [y,m,d]=date.value.split('-').map(Number);load(new Date(y,m-1,d,12));
  };
  input.oninput=display;
  dlg.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-close'))dlg.close();
    if(b.hasAttribute('data-reset')){mode='all';input.value='';load(new Date(TY,TM-1,TD,12))}
    if(b.dataset.filter){mode=b.dataset.filter;display()}
    if(b.hasAttribute('data-index')){
      const {y,m,d}=rows[+b.dataset.index];
      dlg.close();handle({currentTarget:{dataset:{a:'openDate',y,m,d}}});
    }
  };
  const guard=new MutationObserver(()=>{
    if((typeof fbUser!=='undefined'?fbUser?.uid:null)!==owner||S.step!=='cal')dlg.close();
  });
  guard.observe(document.getElementById('app'),{childList:true});
  dlg.addEventListener('close',()=>{guard.disconnect();dlg.remove();rows=[];document.dispatchEvent(new Event('myshift:panorama-end'))},{once:true});
  load(anchor);document.body.append(dlg);dlg.showModal();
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
