/* 放進手機行事曆（v474）：把接下來的班、請假和會議做成 .ics，手機的日曆就會照上班時間提醒。
   全部在手機上算好、直接存成檔案，不經過任何伺服器。同一天永遠用同一個編號（UID），所以會認編號的日曆再匯入時是更新；
   有的日曆不認編號、會多一份，因此第二次起只放「和上次不同的日子」。 */
(function(root){
'use strict';
const KEY='myshift.ical',SENT='myshift.ical.sent',two=n=>String(n).padStart(2,'0'),zh=()=>typeof lang==='undefined'||lang==='zh',tr=(a,b)=>zh()?a:b,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const plain=s=>String(s==null?'':s).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
/* ── 檔案格式（RFC 5545）── */
const text=s=>plain(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){ // 一行最多 75 個位元組，不能切在中文字中間
  const out=[];let row='',size=0;for(const ch of line){const n=ch.codePointAt(0)<128?1:ch.codePointAt(0)<2048?2:ch.codePointAt(0)<65536?3:4;if(size+n>(out.length?74:75)){out.push(row);row='';size=0}row+=ch;size+=n}out.push(row);return out.join('\r\n ');
}
const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
/* 臺灣的牆上時間：日期加分鐘，超過 24 小時就是隔天 */
function local(y,m,d,min){const t=new Date(Date.UTC(y,m-1,d,0,min));return`${t.getUTCFullYear()}${two(t.getUTCMonth()+1)}${two(t.getUTCDate())}T${two(t.getUTCHours())}${two(t.getUTCMinutes())}00`}
const day=(y,m,d)=>local(y,m,d,0).slice(0,8);
/* list：[{y,m,d,kind,title,note,start,length}]；start、length 是分鐘，沒有就是整天。o：{alarm（分鐘，0＝不提醒）,now} */
function make(list,o={}){
  const now=o.now||Date.now(),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//onerkk//MyShift//ZH','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+tr('我的班表','Jadwal Saya'),'X-WR-TIMEZONE:Asia/Taipei','BEGIN:VTIMEZONE','TZID:Asia/Taipei','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:+0800','TZOFFSETTO:+0800','TZNAME:CST','END:STANDARD','END:VTIMEZONE'];
  for(const e of list){const timed=e.start!=null;
    L.push('BEGIN:VEVENT',`UID:${day(e.y,e.m,e.d)}-${e.kind}@myshift.onerkk.github.io`,'DTSTAMP:'+stamp(now),'SEQUENCE:'+Math.floor(now/6e4),timed?'DTSTART;TZID=Asia/Taipei:'+local(e.y,e.m,e.d,e.start):'DTSTART;VALUE=DATE:'+day(e.y,e.m,e.d),timed?'DTEND;TZID=Asia/Taipei:'+local(e.y,e.m,e.d,e.start+e.length):'DTEND;VALUE=DATE:'+day(e.y,e.m,e.d+1),'SUMMARY:'+text(e.title));
    if(e.note)L.push('DESCRIPTION:'+text(e.note));if(!timed)L.push('TRANSP:TRANSPARENT');
    if(timed&&o.alarm>0)L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+text(e.title),`TRIGGER:-PT${o.alarm}M`,'END:VALARM');L.push('END:VEVENT')}
  L.push('END:VCALENDAR');return L.map(fold).join('\r\n')+'\r\n';
}
/* ── 從班表取資料 ── */
/* 扣掉請假之後真正要上班的那一段（分鐘，從班別開始算）；整班請假就是 null。請假在中間時仍算整段，備註會寫 */
function left(full,cuts){
  let from=0,to=full;const list=cuts.map(c=>({a:Math.max(0,Number(c.startOffset)),b:Math.min(full,Number(c.endOffset)),ok:c.startOffset!=null&&c.endOffset!=null})).filter(c=>c.ok&&c.b>c.a).sort((x,y)=>x.a-y.a);
  for(const c of list)if(c.a<=from)from=Math.max(from,c.b);for(const c of list.slice().sort((x,y)=>y.b-x.b))if(c.b>=to)to=Math.min(to,c.a);
  return from>=to?null:[from,to];
}
function collect(months,o){
  const from=new Date(TY,TM-1,TD),to=new Date(TY,TM-1+Number(months),TD-1),out=[],unit=typeof S!=='undefined'&&S.unit&&S.unit!=='__all'?S.unit:'';let shifts=0;
  for(const q=new Date(from);q<=to;q.setDate(q.getDate()+1)){
    const y=q.getFullYear(),m=q.getMonth()+1,d=q.getDate(),rule=getShiftWorkRule(y,m,d),info=calendarDayInfo(y,m,d),mine=typeof fbUser!=='undefined'&&fbUser&&typeof myLeave==='function'?myLeave(ek(y,m,d))||[]:[];
    const own=(info.events||[]).filter(e=>e.own||e.id==='annualL'||e.id==='typhoon').map(e=>plain(e.short||e.label)),reg=rule.regularMinutes/60,ot=rule.overtimeMinutes/60,full=rule.regularMinutes+rule.overtimeMinutes;
    if(rule.isWork&&full>0){const w=left(full,mine);
      if(!w)out.push({y,m,d,kind:'shift',title:own.join('、')||tr('請假','Cuti'),note:unit});
      else{shifts++;out.push({y,m,d,kind:'shift',title:studioShiftLabel(rule.shift||info.shift),start:rule.startMinute+w[0],length:w[1]-w[0],note:[tr(`正常 ${reg} 小時${ot?`＋加班 ${ot} 小時`:''}`,`Normal ${reg} jam${ot?` + lembur ${ot} jam`:''}`),unit,...own].filter(Boolean).join(tr('　',' · '))})}}
    else if(info.shift)out.push({y,m,d,kind:'shift',off:true,title:tr('輪休','Libur shift')});
    if(o.more)for(const e of info.events||[])if(e.id==='meeting'||e.id==='health')out.push({y,m,d,kind:e.id,title:plain(e.label||e.short)});
  }
  return{list:out,shifts,from,to};
}
/* 和上次存的比：hash 一樣就是沒變。本來有班、現在變休假的那天也要放，才看得出來改了 */
const idOf=e=>day(e.y,e.m,e.d)+'-'+e.kind,hash=(e,o)=>{let h=5381;for(const c of[e.title,e.start,e.length,e.off?1:0,e.start!=null&&o?Number(o.alarm):0].join('|'))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
function choose(list,o,sent){
  const had=sent&&Object.keys(sent).length>0,keep=list.filter(e=>!e.off||o.rest||had&&sent[idOf(e)]&&sent[idOf(e)]!==hash(e,o)),changed=had?keep.filter(e=>sent[idOf(e)]!==hash(e,o)):keep;
  return{all:keep,changed,had};
}
/* ── 畫面 ── */
const DEF={months:'3',alarm:90,rest:false,more:true},read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d}catch(e){return d}},saved=()=>({...DEF,...read(KEY,{}),only:true});
let ui=null,o=null;
const inLine=()=>/\bLine\//i.test(navigator.userAgent);
function draw(){
  const r=collect(o.months,o),sent=read(SENT,{}),c=choose(r.list,o,sent),only=c.had&&o.only,n=only?c.changed.length:r.shifts,md=q=>{const y=q.getFullYear()===TY?'':q.getFullYear();return tr(`${y?y+'/':''}${q.getMonth()+1}/${q.getDate()}`,`${q.getDate()}/${q.getMonth()+1}${y?'/'+y:''}`)},pick=(k,list)=>`<div class="seg" role="group">${list.map(([v,a,b])=>`<button type="button" data-ic="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${tr(a,b)}</button>`).join('')}</div>`;
  const box=ui.querySelector('.body'),top=box.scrollTop;box.innerHTML=`<p class="sum"><b>${n}</b> ${only?tr('天和上次不同','hari berubah'):tr('個班','shift')}<small>${md(r.from)} – ${md(r.to)}</small></p>
   <h3>${tr('放多久','Rentang')}</h3>${pick('months',[['1','1 個月','1 bulan'],['3','3 個月','3 bulan'],['12','1 年','1 tahun']])}
   <h3>${tr('上班前提醒','Pengingat sebelum masuk')}</h3>${pick('alarm',[['0','不提醒','Tidak'],['60','1 小時','1 jam'],['90','1.5 小時','1,5 jam'],['120','2 小時','2 jam']])}
   <label class="row"><span>${tr('輪休也放進去','Sertakan hari libur shift')}</span><input type="checkbox" data-ic="rest"${o.rest?' checked':''}></label>
   <label class="row"><span>${tr('會議與體檢','Rapat dan medis')}</span><input type="checkbox" data-ic="more"${o.more?' checked':''}></label>
   ${c.had?`<label class="row"><span>${tr('只放和上次不同的日子','Hanya hari yang berubah')}</span><input type="checkbox" data-ic="only"${o.only?' checked':''}></label>`:''}
   ${inLine()?`<p class="tip">${tr('LINE 裡面不能存檔，先用瀏覽器打開這個 App。','LINE tidak bisa menyimpan berkas. Buka di browser dulu.')}</p><a class="go" href="./?openExternalBrowser=1#ical">${tr('用瀏覽器打開','Buka di browser')}</a>`:`<button type="button" class="go" data-ic="save"${n?'':' disabled'}>${n?tr('存成行事曆檔','Simpan berkas kalender'):tr('和上次一樣，不用再存','Tidak ada perubahan')}</button><ol><li>${tr('點下載通知裡的「我的班表.ics」','Ketuk berkas "Jadwal Saya.ics" yang diunduh')}</li><li>${tr('選「日曆」打開，按儲存','Buka dengan Kalender, lalu simpan')}</li><li>${tr('換班或請假後再存一次，只會放改過的日子','Setelah jadwal berubah, simpan lagi: hanya hari yang berubah')}</li></ol>`}`;box.scrollTop=top;
  return only?c.changed:c.all;
}
function save(){
  const list=draw();if(!list.length)return;const b=new Blob([make(list,{alarm:Number(o.alarm)})],{type:'text/calendar;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=tr('我的班表','Jadwal Saya')+'.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
  const sent=read(SENT,{}),old=day(TY,TM,TD);for(const k of Object.keys(sent))if(k.slice(0,8)<old)delete sent[k];for(const e of list)sent[idOf(e)]=hash(e,o);try{localStorage.setItem(SENT,JSON.stringify(sent))}catch(e){}
  const go=ui.querySelector('.go');go.textContent=tr('已下載，點通知打開','Terunduh, ketuk notifikasi');go.classList.add('ok');
}
function open(){
  if(ui||typeof getShiftWorkRule!=='function')return;const d=document.createElement('dialog');if(!d.showModal)return;ui=d;o=saved();d.className='x-ical';d.setAttribute('aria-label',tr('放進手機行事曆','Masukkan ke kalender'));
  d.innerHTML=`<header><h2>${tr('放進手機行事曆','Masukkan ke kalender')}</h2><button type="button" data-ic="close" aria-label="${tr('關閉','Tutup')}">×</button></header><div class="body"></div>`;document.body.append(d);draw();
  d.addEventListener('close',()=>{ui=null;d.remove()},{once:true});
  d.addEventListener('click',e=>{if(e.target===d){d.close();return}const b=e.target.closest('[data-ic]');if(!b)return;const k=b.dataset.ic;if(k==='close')d.close();else if(k==='save')save();else if(b.dataset.v!=null){o[k]=b.dataset.v;keep();draw()}});
  d.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.ic;if(k==='rest'||k==='more'||k==='only'){o[k]=e.target.checked;keep();draw()}});d.tabIndex=-1;d.showModal();d.focus({preventScroll:true});
}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
root.MyShiftCal={make,collect,open,left,choose,_fold:fold,_hash:hash,_id:idOf};
if(typeof document==='undefined'||!document.addEventListener)return;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ical-open]');if(b){e.preventDefault();open()}});
if(root.location&&/#ical$/.test(root.location.hash||''))root.addEventListener('load',()=>setTimeout(open,1800),{once:true});
})(typeof window!=='undefined'?window:globalThis);
