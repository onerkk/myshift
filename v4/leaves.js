/* My Shift 447 — 管理員的請假總覽：先回答「今天、明天、哪天最缺人」，再看是誰。
   整個月畫成一排立體柱（高度＝請假人數，顏色＝假別），手指滑過去看每一天，點一下只看那天。
   讀取、篩選與權限沿用原函式（loadLeavesOvData／setLeavesOv*F／setLeavesOvSearch）；人數只算請正常工時的人，同一人不重複。 */
(function(){
'use strict';
const root=typeof window!=='undefined'?window:globalThis,two=n=>String(n).padStart(2,'0'),obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'';
let picked='';
const regular=l=>typeof isRegularLeave==='function'?isRegularLeave(l):(l.hours||0)>0;
const people=rows=>new Set(rows.filter(regular).map(l=>l.uid||l.docId)).size;
function rowsNow(){
  let r=LEAVES_OV_DATA.slice();if(leavesOvUnitF)r=r.filter(l=>(l.unit||'')===leavesOvUnitF);if(leavesOvTypeF)r=r.filter(l=>(l.leaveType||'')===leavesOvTypeF);
  if(leavesOvSearch){const q=leavesOvSearch.toLowerCase();r=r.filter(l=>(l.name||'').toLowerCase().includes(q)||(l.reason||'').toLowerCase().includes(q))}return r;
}
const typeOf=id=>getLeaveTypes().find(x=>x.id===id),nameOf=lt=>lang==='zh'?lt.name:(lt.nameId||lt.name),shade=(hex,k)=>{const n=/^#?([0-9a-f]{6})$/i.exec(hex||'')?parseInt(hex.replace('#',''),16):0x8fb4e0;return'#'+[16,8,0].map(b=>{const v=n>>b&255;return two(Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16)).slice(-2)}).join('')};
/* 一天一根柱：同一人只算一次，未加班另外不計入高度 */
function byDay(rows){const o={};for(const l of rows){if(!l.date)continue;(o[l.date]=o[l.date]||[]).push(l)}return o}
function chart(rows,y,m){
  const n=dim(y,m),D=byDay(rows),max=Math.max(3,...Object.values(D).map(people)),W=341,base=112,slot=W/n,w=Math.min(8.2,slot-2.6),dx=2.6,dy=2.2,u=78/max,today=ek(TY,TM,TD);let s='';
  for(let d=1;d<=n;d++){const k=ek(y,m,d),x=(d-1)*slot+1.2,list=(D[k]||[]).filter(regular),seen=new Set(),dow=new Date(y,m-1,d).getDay();let q=base,b='';
    for(const l of list){const id=l.uid||l.docId;if(seen.has(id))continue;seen.add(id);const c=(typeOf(l.leaveType)||{}).color||'#8fb4e0',h=Math.max(3,u-1);b+=`<g><path d="M${x} ${q-h}h${w}v${h}h-${w}z" fill="${c}"/><path d="M${x+w} ${q-h}l${dx}-${dy}v${h}l-${dx} ${dy}z" fill="${shade(c,-.42)}"/><path d="M${x} ${q-h}l${dx}-${dy}h${w}l-${dx} ${dy}z" fill="${shade(c,.5)}"/></g>`;q-=u}
    s+=`<g class="c${k===today?' today':''}${k===picked?' on':''}" data-k="${k}"><rect class="bg" x="${x-1.3}" y="12" width="${slot-.6}" height="${base-8}" rx="3.5"/>${b||`<path d="M${x} ${base-2}h${w}" class="z"/>`}${d===1||d%5===0?`<text x="${x+w/2}" y="${base+16}" text-anchor="middle"${dow===0||dow===6?' class="red"':''}>${d}</text>`:''}</g>`}
  return`<div class="x-lvchart" data-lv-chart data-n="${n}" data-ym="${y}-${two(m)}"><svg viewBox="0 0 ${W+4} 134" aria-hidden="true"><path class="floor" d="M-2 ${base+2}H${W+4}l3-4"/>${s}</svg></div>`;
}
function readout(rows,key,zh){
  const list=byDay(rows)[key]||[],p=people(list),d=new Date(key+'T12:00'),noOT=list.filter(l=>!regular(l)).length;
  return `<strong>${zh?`${d.getMonth()+1}/${d.getDate()} 週${t('wk')[d.getDay()]}`:`${t('wk')[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`}</strong><span>${p?(zh?`${p} 人請假`:`${p} orang cuti`):(zh?'沒有人請假':'Tidak ada cuti')}${noOT?` · ${zh?`${noOT} 人不加班`:`${noOT} tanpa lembur`}`:''}</span>`;
}
root.MyShiftLeaves={people,byDay};
root._renderLeavesOvList=function(box){
  if(leavesOvLoading||leavesOvError)return;const zh=lang==='zh',all=rowsNow(),rows=picked?all.filter(l=>l.date===picked):all,D=byDay(rows),today=ek(TY,TM,TD);
  const head=picked?`<div class="x-lvpick"><p>${readout(all,picked,zh)}</p><button type="button" data-lv-all>${zh?'看整個月':'Sebulan penuh'}</button></div>`:'';
  if(!rows.length){box.innerHTML=head+`<div class="x-lvnone">${obj('mug',64)}<p role="status">${picked?(zh?'這一天沒有請假紀錄':'Tidak ada cuti hari ini'):LEAVES_OV_DATA.length?(zh?'沒有符合條件的請假紀錄':'Tidak ada cuti yang sesuai'):(zh?'這個月還沒有人請假':'Belum ada cuti bulan ini')}</p></div>`;return}
  box.innerHTML=head+Object.keys(D).sort().map(k=>{const d=new Date(k+'T12:00'),list=D[k];
    return `<section class="x-lvday${k===today?' today':k<today?' past':''}">${picked?'':`<h3><b>${zh?`${d.getMonth()+1}/${d.getDate()}`:`${d.getDate()}/${d.getMonth()+1}`}</b> ${zh?'週':''}${t('wk')[d.getDay()]}${k===today?`<em>${zh?'今天':'Hari ini'}</em>`:''}<small>${people(list)?`${people(list)} ${zh?'人請假':'org'}`:(zh?`${new Set(list.map(l=>l.uid||l.docId)).size} 人不加班`:'Tanpa lembur')}</small></h3>`}${list.map(l=>{
      const lt=typeOf(l.leaveType),c=(lt&&lt.color)||'#8fb4e0',total=(l.shiftHours||12)*60,a=Number(l.startOffset),b=Number(l.endOffset),bar=Number.isFinite(a)&&Number.isFinite(b)&&b>a&&b<=total,ts=l.ts&&l.ts.seconds?new Date(l.ts.seconds*1000):null;
      return `<article class="x-lvrow" style="--c:${esc(c)}"><i>${esc(Array.from(String(l.name||'?').trim())[0]||'?')}</i><div><p><strong>${esc(l.name||(zh?'未填姓名':'Tanpa nama'))}</strong><span>${esc(l.unit||(zh?'未設定單位':'-'))}</span></p><p class="k"><b>${esc(leaveRecordLabel(l))}</b><span>${esc(formatLeaveRange(l,k))}</span></p>${bar?`<div class="x-lvbar"><u style="left:${(a/total*100).toFixed(1)}%;width:${((b-a)/total*100).toFixed(1)}%"></u></div>`:''}${l.reason?`<p class="r">${esc(l.reason)}</p>`:''}${ts?`<small>${zh?'送出 ':'Dikirim '}${zh?`${ts.getMonth()+1}/${ts.getDate()}`:`${ts.getDate()}/${ts.getMonth()+1}`} ${two(ts.getHours())}:${two(ts.getMinutes())}</small>`:''}</div></article>`}).join('')}</section>`}).join('');
};
root.rLeavesOv=function(){
  if(!isAdmin())return'';const zh=lang==='zh';
  if(!leavesOvYM){leavesOvYM=TY+'-'+two(TM);setTimeout(()=>loadLeavesOvData(leavesOvYM),0)}
  const[y,m]=leavesOvYM.split('-').map(Number),known=!leavesOvLoading&&!leavesOvError,rows=known?rowsNow():[],D=byDay(rows),today=ek(TY,TM,TD),tm=new Date(TY,TM-1,TD+1),tk=ek(tm.getFullYear(),tm.getMonth()+1,tm.getDate()),peak=Object.keys(D).sort().reduce((a,k)=>people(D[k])>(a?people(D[a]):0)?k:a,'');
  if(picked&&!picked.startsWith(leavesOvYM))picked='';
  const inMonth=k=>k.startsWith(leavesOvYM),big=(label,val,key,icon,cls='')=>`<button type="button" class="${cls}"${key&&known?` data-lv-day="${key}"`:' disabled'}>${obj(icon,38)}<small>${label}</small><b>${val}</b></button>`,cnt=(f,list)=>list.filter(f).length;
  const chips=(cur,fn,all,list)=>`<div class="x-lvchips" role="group"><button type="button" aria-pressed="${!cur}" onclick="${fn}('')">${all}</button>${list.map(q=>`<button type="button" aria-pressed="${cur===q[0]}" onclick="${fn}(this.dataset.v)" data-v="${esc(q[0])}"${q[3]?` style="--c:${esc(q[3])}"`:''}>${q[3]?'<i></i>':''}${esc(q[1])}<em>${q[2]}</em></button>`).join('')}</div>`;
  const units=getUnits().map(u=>[u,u,cnt(l=>l.unit===u,LEAVES_OV_DATA)]).filter(q=>q[2]||q[0]===leavesOvUnitF),types=getLeaveTypes().map(q=>[q.id,nameOf(q),cnt(l=>l.leaveType===q.id,LEAVES_OV_DATA),q.color]).filter(q=>q[2]||q[0]===leavesOvTypeF);
  const step=(d,cls,l)=>`<button type="button" class="v4-round ${cls}" onclick="changeLeavesOvMonth(${d})" aria-label="${l}">${uiIcon('chevron',18)}</button>`;
  return `<div class="modal-bg" data-a="closeLeavesOv"><div class="modal-sheet help-sheet leaves-overview-sheet x-lvsheet" role="dialog" aria-modal="true" aria-labelledby="leaves-overview-title" onclick="event.stopPropagation()"><div class="modal-handle"></div>
   <div class="x-lvhead">${step(-1,'prev',zh?'上個月':'Bulan sebelumnya')}<div><h2 id="leaves-overview-title">${zh?`${m} 月請假`:`Cuti ${m}/${y}`}</h2><p aria-live="polite">${known?(zh?`${y} · ${people(rows)} 人 · ${rows.length} 筆`:`${y} · ${people(rows)} orang, ${rows.length} catatan`):leavesOvLoading?(zh?'載入中…':'Memuat…'):''}</p></div>${step(1,'',zh?'下個月':'Bulan berikutnya')}<button type="button" class="v4-round" onclick="loadLeavesOvData(leavesOvYM)"${leavesOvLoading?' disabled':''} aria-label="${zh?'重新載入請假紀錄':'Muat ulang cuti'}">${uiIcon('refresh',17)}</button></div>
   ${leavesOvError?`<div class="x-lvnone" role="alert">${obj('wstorm',64)}<p>${zh?'請假資料載入失敗':'Cuti gagal dimuat'}</p><button type="button" class="v4-btn primary" onclick="loadLeavesOvData(leavesOvYM)">${zh?'重新載入':'Muat ulang'}</button></div>`:`
   <div class="x-lvbig">${inMonth(today)?big(zh?'今天':'Hari ini',known?`${people(D[today]||[])}<s>${zh?'人':'org'}</s>`:'—',today,'people'):''}${inMonth(tk)?big(zh?'明天':'Besok',known?`${people(D[tk]||[])}<s>${zh?'人':'org'}</s>`:'—',tk,'cal'):''}${big(zh?'最多人請假':'Terbanyak',peak?`${zh?+peak.slice(5,7)+'/'+ +peak.slice(8):+peak.slice(8)+'/'+ +peak.slice(5,7)}<s>${people(D[peak])} ${zh?'人':'org'}</s>`:'—',peak,'chart','two')}</div>
   ${known?chart(rows,y,m):'<div class="x-lvchart loading"></div>'}<p class="x-lvread" data-lv-read role="status">${zh?'手指滑過柱子看每一天，點一下只看那天':'Geser di atas grafik, ketuk untuk satu hari'}</p>
   ${units.length>1||leavesOvUnitF?chips(leavesOvUnitF,'setLeavesOvUnitF',zh?'全部單位':'Semua unit',units):''}${types.length?chips(leavesOvTypeF,'setLeavesOvTypeF',zh?'全部假別':'Semua jenis',types):''}
   <input id="leavesOvSearch" class="x-lvsearch" type="search" autocomplete="off" placeholder="${zh?'搜尋姓名或原因':'Cari nama atau alasan'}" aria-label="${zh?'搜尋姓名或原因':'Cari nama atau alasan'}" value="${esc(leavesOvSearch)}" oninput="setLeavesOvSearch(this.value)">
   <div id="leavesOvListBody" aria-busy="${leavesOvLoading}">${leavesOvLoading?`<p class="x-lvnone">${zh?'正在載入這個月的請假紀錄…':'Memuat cuti bulan ini…'}</p>`:''}</div>`}
   <p class="x-lvnote">${zh?'只有管理員看得到姓名和原因；同事只看得到每天的人數。':'Hanya admin melihat nama dan alasan.'}</p>
   <button class="modal-done" data-a="closeLeavesOv">${t('done')}</button></div></div>`;
};
if(typeof document==='undefined'||!document.addEventListener)return;
function pick(k){picked=picked===k?'':k;const b=document.getElementById('leavesOvListBody');if(b)root._renderLeavesOvList(b);document.querySelectorAll('.x-lvchart .c').forEach(c=>c.classList.toggle('on',c.dataset.k===picked));const r=document.querySelector('[data-lv-read]');if(r&&picked)r.innerHTML=readout(rowsNow(),picked,lang==='zh')}
document.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('[data-lv-day],[data-lv-all]');if(!q)return;if('lvAll' in q.dataset){pick(picked)}else{picked='';pick(q.dataset.lvDay)}},true);
let on=false,moved=false;const at=(c,e)=>{const r=c.getBoundingClientRect(),n=+c.dataset.n,d=Math.max(1,Math.min(n,Math.floor((e.clientX-r.left)/r.width*345/341*n)+1));return c.dataset.ym+'-'+two(d)},hover=(c,k)=>{c.querySelectorAll('.c').forEach(g=>g.classList.toggle('hov',g.dataset.k===k));const r=document.querySelector('[data-lv-read]');if(r)r.innerHTML=readout(rowsNow(),k,lang==='zh')};
document.addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('[data-lv-chart]');if(!c)return;on=c;moved=false;c._x=e.clientX;hover(c,at(c,e))},true);
document.addEventListener('pointermove',e=>{if(!on)return;if(Math.abs(e.clientX-on._x)>8)moved=true;hover(on,at(on,e))},true);
document.addEventListener('pointerup',e=>{if(!on)return;const c=on;on=false;if(!moved)pick(at(c,e))},true);document.addEventListener('pointercancel',()=>{on=false},true);
})();
