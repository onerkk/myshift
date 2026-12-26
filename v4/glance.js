/* My Shift 458 — 今日顯示（index.html?w=1）
   使用瞬間：手機立在桌上、床頭或車上，人在一公尺外瞥一眼，就要知道現在幾點、什麼班、還有多久。
   班次與倒數沿用 experienceShiftTimeline()（跨日夜班、排定加班都算在內），這裡只負責畫面。
   一分鐘才變一次、不載入玻璃棋盤和地球，適合整晚開著。畫面上不放私人備註和薪資。 */
(function(root){
'use strict';
const KEY={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>KEY[s]||'none',two=n=>String(n).padStart(2,'0');
const obj=(name,size)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):'';
const on=()=>typeof location!=='undefined'&&/(?:^|[?&])w=1(?:&|$)/.test(location.search);
const plain=s=>String(s).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,'');
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

/* ── 24 小時錶盤：正午在上、午夜在下，順時針 ── */
const C=160,R=134,rad=min=>(min-720)/1440*2*Math.PI;
const at=(min,r=R)=>(C+r*Math.sin(rad(min))).toFixed(2)+' '+(C-r*Math.cos(rad(min))).toFixed(2);
const arc=(from,to,r=R)=>to-from<=0?'':`M${at(from,r)}A${r} ${r} 0 ${to-from>720?1:0} 1 ${at(to,r)}`;
const TICKS=[...Array(96)].map((_,i)=>{const m=i*15,hour=i%4===0;return `M${at(m,hour?113:117)}L${at(m,120)}`}).join('');
function dial(d){
  const a=d.arc,ghost=!a&&d.nextArc;
  const reg=a?arc(a.start,a.start+a.reg):'',ot=a&&a.ot?arc(a.start+a.reg,a.start+a.reg+a.ot):'',done=a&&a.done>0?arc(a.start,a.start+Math.min(a.done,a.reg+a.ot-.1)):'';
  return `<svg viewBox="0 0 320 320" aria-hidden="true"><path class="t" d="${TICKS}"/>
   ${[[0,'00'],[360,'06'],[720,'12'],[1080,'18']].map(([m,s])=>{const [x,y]=at(m,101).split(' ');return `<text x="${x}" y="${(+y+4.2).toFixed(1)}">${s}</text>`}).join('')}
   <circle class="g" cx="160" cy="160" r="${R}"/>
   ${ghost?`<path class="n" d="${arc(d.nextArc.start,d.nextArc.start+d.nextArc.len)}"/>`:''}
   ${reg?`<path class="b" d="${reg}"/>`:''}${ot?`<path class="b o" d="${ot}"/>`:''}${reg?`<path class="a" d="${reg}"/>`:''}${ot?`<path class="a o" d="${ot}"/>`:''}
   ${done?`<path class="d" d="${done}"/>`:''}${a?`<path class="h" d="${arc(a.start,a.start+a.reg+a.ot,R+4)}"/>`:''}</svg>`;
}

/* ── 現在的狀態 ── */
function restDay(){let back=0;for(;back<30;back++){const p=new Date(TY,TM-1,TD-back-1);if(gs(p.getFullYear(),p.getMonth()+1,p.getDate())!=='休')break}
  const run=experienceRestRun(TY,TM,TD);return run&&run.offset===0?{day:back+1,all:back+run.count}:null}
function when(row,zh){const gap=Math.round((new Date(row.y,row.m-1,row.d)-new Date(TY,TM-1,TD))/864e5),WK=t('wk');
  return gap===0?(zh?'今天':'hari ini'):gap===1?(zh?'明天':'besok'):zh?`${row.m}/${row.d} 週${WK[new Date(row.y,row.m-1,row.d).getDay()]}`:`${row.d}/${row.m}`}
function rain(row){ // 只看這一班還沒過去的時段，和班表頁同一條規則
  if(!row||typeof wxData==='undefined'||!wxData||_wxStale()||row.start-Date.now()>36*36e5)return null;let top=null;
  for(let q=row.start.getTime();q<row.end.getTime();q+=36e5){if(q+36e5<=Date.now())continue;const w=experienceWeatherAt(new Date(q));if(w&&w.pop!==null)top=Math.max(top??0,Math.min(100,Math.round(w.pop)))}
  return top;
}
function model(now){
  const zh=lang==='zh',tl=experienceShiftTimeline(now),row=tl.row,next=tl.next,s=row?row.shift:gs(TY,TM,TD),m={s,phase:tl.phase,chips:[]};
  const span=r=>({start:r.rule.startMinute||0,reg:r.rule.regularMinutes!=null?r.rule.regularMinutes:Math.min(8,r.rule.shiftHours)*60,ot:r.rule.overtimeMinutes!=null?r.rule.overtimeMinutes:Math.max(0,r.rule.shiftHours-8)*60});
  const nextLine=next?`${when(next,zh)} ${studioShiftLabel(next.shift)} ${studioShiftTime(next.rule).start}`:'';
  if(next)m.nextArc={start:next.rule.startMinute||0,len:next.rule.shiftHours*60};
  if(tl.phase==='running'||tl.phase==='upcoming'){
    const live=tl.phase==='running',edge=live?row.end:row.start,later=new Date(edge).setHours(0,0,0,0)>new Date(now).setHours(0,0,0,0);m.arc={...span(row),done:live?(now-row.start)/6e4:0};
    m.pill=studioShiftLabel(s);m.state=live?(tl.previous?(zh?'昨晚開始':'Semalam'):tl.stage==='overtime'?(zh?'加班時段':'Lembur'):(zh?'上班中':'Bekerja')):'';
    m.lead=live?(zh?'距離下班':'Selesai dalam'):(zh?'距離上班':'Mulai dalam');m.left=tl.remaining;m.foot=`${later?(zh?'明天 ':'besok '):''}${two(edge.getHours())}:${two(edge.getMinutes())} ${live?(zh?'下班':'selesai'):(zh?'上班':'mulai')}`;
  }else if(tl.phase==='finished'){
    m.arc={...span(row),done:row.rule.shiftHours*60};m.pill=studioShiftLabel(s);m.state=zh?'下班了':'Selesai';
    if(next){m.lead=zh?'距離下一班':'Shift berikut dalam';m.left=Math.max(0,Math.ceil((next.start-now)/6e4));m.foot=nextLine}else{m.word=zh?'下班了':'Selesai';m.foot=''}
  }else if(s==='休'){
    const run=restDay();m.word=zh?'休假':'Libur';m.big=true;m.foot=run&&run.all>1?(zh?`連休第 ${run.day} 天，共 ${run.all} 天`:`Hari ke-${run.day} dari ${run.all}`):(zh?'今天不用上班':'Tidak bekerja');
    if(run&&run.all>1)m.run=run;if(next)m.chips.push([root.UI3D?.shift(next.shift),'',nextLine]);
  }else return null;
  const wet=rain(tl.phase==='running'||tl.phase==='upcoming'?row:next);
  if(wet!==null&&wet>=40)m.chips.push(['umbrella','',zh?`降雨 ${wet}%`:`Hujan ${wet}%`]); // 機率算的是畫面上那一班
  const day=calendarDayInfo(TY,TM,TD);if(day.holiday)m.holiday=plain(day.holiday);
  const due=(d,icon,a,b)=>{let g=getPayDay(TY,TM,d)-TD;if(g<0){const n=new Date(TY,TM,1);g=getPayDay(n.getFullYear(),n.getMonth()+1,d)+dim(TY,TM)-TD}if(g<=7)m.chips.push([icon,g===0?(zh?'今天':'Hari ini'):zh?`${g} 天後`:`${g} hari lagi`,zh?a:b])};
  if(s!=='休'){const rest=experienceRestRun(TY,TM,TD);if(rest&&rest.offset>0)m.chips.push(['annual',zh?`再 ${rest.offset} 天`:'',zh?(rest.count>1?`連休 ${rest.count} 天`:'休假'):`Libur ${rest.offset} hari lagi`])}
  due(5,'pay','發薪','Gajian');due(20,'trophy','績效獎金','Bonus');m.chips=m.chips.slice(0,3);
  return m;
}
const span2=(mins,zh)=>{const h=Math.floor(mins/60),r=mins%60;if(h>=24)return `<b>${Math.floor(h/24)}</b><small>${zh?'天':'hr'}</small>${h%24?`<b>${h%24}</b><small>${zh?'小時':'j'}</small>`:''}`;return h?`<b>${h}</b><small>${zh?'小時':'j'}</small>${r?`<b>${r}</b><small>${zh?'分':'m'}</small>`:''}`:`<b>${r}</b><small>${zh?'分鐘':'mnt'}</small>`};
function days(zh){
  const WK=t('wk');let out='';
  for(let i=1;i<=5;i++){
    const p=new Date(TY,TM-1,TD+i),y=p.getFullYear(),m=p.getMonth()+1,d=p.getDate(),s=gs(y,m,d),near=k=>{const q=new Date(TY,TM-1,TD+i+k);return gs(q.getFullYear(),q.getMonth()+1,q.getDate())===s},red=p.getDay()%6===0||isTWOff(y,m,d);
    out+=`<li class="v4-s-${sk(s)}${i>1&&near(-1)?' l':''}${i<5&&near(1)?' r':''}${red?' red':''}"><small>${i===1?(zh?'明天':'Besok'):(zh?'週':'')+WK[p.getDay()]}</small><span><b>${d}</b><strong>${s?(zh?s:studioShiftLabel(s)):'—'}</strong></span></li>`;
  }
  return out;
}

/* ── 常亮：螢幕不熄、全螢幕、晚上 10 點到早上 6 點自動變暗（點一下亮 12 秒）、每分鐘把畫面挪一點避免烙印 ── */
let lock=null,want=false,miss='',bright=0;
const awake=()=>lang==='zh'?(lock?'常亮中':'常亮'):(lock?'Menyala':'Nyala');
const canHold=()=>typeof navigator!=='undefined'&&!!navigator.wakeLock;
async function hold(){
  if(!want||lock||document.hidden||!canHold())return;
  try{lock=await navigator.wakeLock.request('screen');miss='';lock.addEventListener('release',()=>{lock=null;paint()})}
  catch(e){lock=null;miss=lang==='zh'?'手機現在不允許螢幕常亮（可能是省電模式）':'Layar tidak bisa tetap menyala (mode hemat daya?)'}
  paint();
}
async function desk(){
  want=!want;store.set('_glanceDesk',want?'1':'0');miss='';
  if(want){try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'})}catch(e){}await hold()}
  else{try{await lock?.release()}catch(e){}lock=null;try{if(document.fullscreenElement)await document.exitFullscreen()}catch(e){}paint()}
}
// 直接寫進新的一分鐘畫面裡：先亮再暗的話，半夜每分鐘都會閃一下
function look(){const h=new Date().getHours(),n=Math.floor(Date.now()/6e4);return{dim:!!lock&&(h>=22||h<6)&&Date.now()>bright,bx:(lock?Math.sin(n*.7)*5:0).toFixed(1)+'px',by:(lock?Math.cos(n*.43)*6:0).toFixed(1)+'px'}}
function paint(){
  const el=document.querySelector('.x-gz');if(!el)return;const k=look(),b=el.querySelector('[data-gz-desk]');
  if(b){b.setAttribute('aria-pressed',String(!!lock));b.querySelector('span').textContent=awake()}
  const note=el.querySelector('.x-gz-note');if(note){note.textContent=miss;note.hidden=!miss}
  el.classList.toggle('dim',k.dim);el.style.setProperty('--bx',k.bx);el.style.setProperty('--by',k.by);
}

root.rWidget=function(){
  const zh=lang==='zh',now=new Date(),WK=t('wk'),m=model(now),full=`<a class="x-gz-full" href="./index.html">${zh?'完整版':'Lengkap'}${uiIcon('chevron',14)}</a>`;
  if(!m)return `<main class="v4-root x-gz is-empty"><header class="x-gz-top"><span></span>${full}</header><div class="x-gz-ask">${obj('cal',120)}<h1>${zh?'還沒有班表':'Belum ada jadwal'}</h1><p>${zh?'先在完整版回答三個問題，這裡就會顯示今天的班別。':'Jawab tiga pertanyaan di versi lengkap dulu.'}</p><a href="./index.html">${zh?'開始設定':'Mulai atur'}</a></div></main>`;
  const min=now.getHours()*60+now.getMinutes(),v=typeof wxData!=='undefined'&&wxData&&!_wxStale()?_wxCurrentView():null,night=typeof UI3D!=='undefined'&&UI3D.nightAt(+now),turn=((min-720)/4).toFixed(2);
  const lunar=S.showLunar&&typeof lunarCellText==='function'?lunarCellText(TY,TM,TD):'',date=zh?`${TM} 月 ${TD} 日 週${WK[new Date(TY,TM-1,TD).getDay()]}`:`${WK[new Date(TY,TM-1,TD).getDay()]}, ${TD}/${TM}/${TY}`;
  if(v&&root.MyShiftVista&&Number.isFinite(+wxData.lat)&&Number.isFinite(+wxData.lon))MyShiftVista.locate(+wxData.lat,+wxData.lon); // 背景跟著天氣的地點
  const digits=(span2(m.left??0,zh).match(/<b>\d+/g)||[]).join('').replace(/\D/g,'').length;
  const k=look();
  return `<main class="v4-root x-gz v4-s-${sk(m.s)}${k.dim?' dim':''}" style="--bx:${k.bx};--by:${k.by}" data-phase="${m.phase}">
   <header class="x-gz-top"><span class="x-gz-wx">${v&&v.temp!=null?`${obj(UI3D.weather(v.code,night),38)}<b>${Math.round(v.temp)}°</b><span>${(zh?WXZ:WXD)[v.code]||''}<small>${esc(wxData.place?.town||wxData.place?.display||'')}</small></span>`:''}</span>
    <span class="x-gz-act">${canHold()?`<button type="button" data-gz-desk aria-pressed="${!!lock}"><i></i><span>${awake()}</span></button>`:''}${full}</span></header>
   <section class="x-gz-time"><time datetime="${two(now.getHours())}:${two(now.getMinutes())}">${two(now.getHours())}<i>:</i>${two(now.getMinutes())}</time><p><b>${date}</b>${lunar?`<span>${esc(lunar)}</span>`:''}${m.holiday?`<em>${obj(root.UI3D?.holiday(m.holiday),20)}${esc(m.holiday)}</em>`:''}</p></section>
   <div class="x-gz-stage"><section class="x-gz-ring" aria-label="${esc(`${m.pill||m.word} ${m.lead||''} ${m.left!=null?uiFormatDuration(m.left):''} ${m.foot}`)}">${dial(m)}<span class="x-gz-now" style="--t:${turn}deg" aria-hidden="true"><i>${obj(night?'moon':'sun',46)}</i></span>
    <div class="x-gz-core${m.big?' big':''}">${m.big?obj('mug',m.run?92:104):`<span class="x-gz-pill">${obj(root.UI3D?.shift(m.s),30)}<b>${m.pill}</b>${m.state?`<small>${m.state}</small>`:''}</span>`}
     ${m.left!=null?`<small class="x-gz-lead">${m.lead}</small><h1 data-n="${digits}">${span2(m.left,zh)}</h1>`:`<h1 class="w">${m.word}</h1>${m.lead?`<small class="x-gz-lead">${m.lead}</small>`:''}`}
     <p>${m.foot}</p>${m.run?`<span class="x-gz-run" aria-hidden="true">${[...Array(Math.min(m.run.all,9))].map((_,i)=>`<i${i<m.run.day?' class="on"':''}></i>`).join('')}</span>`:''}</div></section></div>
   <ol class="x-gz-days">${days(zh)}</ol>
   <div class="x-gz-chips">${m.chips.map(([i,a,b])=>`<span>${obj(i,30)}${a?`<small>${a}</small>`:''}<b>${esc(b)}</b></span>`).join('')}</div>
   <p class="x-gz-note" role="status" hidden></p></main>`;
};

if(!on()||typeof document==='undefined'||!document.addEventListener)return;
document.documentElement.classList.add('is-glance');
want=store.get('_glanceDesk')==='1';let last=-1;
setInterval(()=>{const n=new Date().getMinutes();if(n!==last){last=n;if(typeof render==='function')render();requestAnimationFrame(()=>requestAnimationFrame(paint))}},1000);
document.addEventListener('click',e=>{if(e.target.closest('[data-gz-desk]'))desk();else if(!e.target.closest('a')){bright=Date.now()+12000;paint();setTimeout(paint,12100)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=-1;hold()}});
hold();
})(globalThis);
