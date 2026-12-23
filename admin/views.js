/* 管理後台的畫面。先回答「今天每一班有誰、缺誰」，再放設定。
   只負責把資料畫出來；讀寫都在 admin.js。操作一律用 data-do／data-on 委派，不寫行內事件。 */
(function(root){
'use strict';
const R=root.AdminRoster,G=root.AdminStage||{ok:false},S=()=>root.AdminScenes,VERSION='v451';
const obj=(n,s)=>root.UI3D?root.UI3D.icon(n,s):'',two=n=>String(n).padStart(2,'0'),WK='日一二三四五六';
const LINE={back:'M15 5l-7 7 7 7',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',minus:'M5 12h14',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12',down:'M6 9l6 6 6-6',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',out:'M10 5H5v14h5M14 8l4 4-4 4M18 12H9'};
const ico=(n,s=20)=>`<svg class="ln" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${LINE[n]}"/></svg>`;
const TONE={'早':['#3fd08f','sun'],'中':['#f5a83c','sunset'],'晚':['#8d7bff','moon'],'休':['#8ea6bd','mug']},SNAME={'早':'早班','中':'中班','晚':'晚班','休':'休息'};
const PAL=['#2f8fe0','#f0883a','#19b38a','#e05c96','#8a6bf0','#d9ab1f','#35b4c8','#c4564a','#6b9e3a','#b06ad0'];
const unitColor=n=>{const i=CFG.units.indexOf(n);return i<0?'#8293a6':PAL[i%PAL.length]};
const roleOf=u=>SUPER_ADMINS.includes(u.email)?'super':CFG.admins.some(a=>a.email===u.email)?'admin':'';
const hatOf=u=>roleOf(u)==='super'?'#ffb52e':roleOf(u)?'#3aa7ff':'#e6ebf1';
const nameOf=u=>u.displayName||(u.email||'').split('@')[0]||'未填姓名';
const face=(u,s=44)=>{const c=unitColor(R.unitOf(u)),src=G.ok&&G.portrait?G.portrait(c,hatOf(u)):'';return `<span class="face" style="--c:${c};--s:${s}px">${src?`<img src="${src}" alt="" width="${s}" height="${s}">`:esc([...nameOf(u)][0]||'?')}</span>`};
const pill=(s,t)=>`<em class="sp" style="--c:${(TONE[s]||['#8293a6'])[0]}">${t||SNAME[s]||'未設定'}</em>`;
const btn=(act,label,cls='',v='',more='')=>`<button type="button" class="btn ${cls}" data-do="${act}"${v!==''?` data-v="${esc(v)}"`:''}${more}>${label}</button>`;
const round=(act,icon,label,v='',more='')=>`<button type="button" class="round" data-do="${act}"${v!==''?` data-v="${esc(v)}"`:''} aria-label="${label}"${more}>${ico(icon)}</button>`;
const toggle=(on,act,v,label)=>`<button type="button" class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-do="${act}" data-v="${esc(v)}"><i></i></button>`;
const none=(icon,t,sub='')=>`<div class="none">${obj(icon,72)}<p>${t}</p>${sub?`<small>${sub}</small>`:''}</div>`;
const opts=(a,cur)=>a.map(([v,l])=>`<option value="${esc(v)}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('');
const dayLabel=(k,long)=>{const d=R.parse(k);return `${d.getMonth()+1}${long?' 月 ':'/'}${d.getDate()}${long?' 日':''}`},wkOf=k=>'週'+WK[R.parse(k).getDay()];
const diff=k=>R.dayIndex(k)-R.dayIndex(R.keyOf(new Date())),rel=k=>({'-1':'昨天','0':'今天','1':'明天','2':'後天'})[diff(k)]||(diff(k)>0?`${diff(k)} 天後`:`${-diff(k)} 天前`);

/* ── 導覽 ── */
const TABS={today:'今日人力',leaves:'請假',users:'同事',admins:'管理員',rotations:'輪班規則',units:'單位',leaveTypes:'假別',wxAlerts:'天氣警報',appearance:'動畫音效'};
const GROUPS=[['today','people',['today']],['leaves','leave',['leaves']],['users','user',['users','admins']],['rotations','cal',['rotations','units','leaveTypes']],['wxAlerts','gear',['wxAlerts','appearance']]],GNAME={today:'人力',leaves:'請假',users:'同事',rotations:'規則',wxAlerts:'系統'};
const groupOf=t=>GROUPS.find(g=>g[2].includes(t))||GROUPS[0],lastIn={};
function setTab(t){
  if(!TABS[t])t='today';const same=activeTab===t;if(!same)_wxFlush();activeTab=t;lastIn[groupOf(t)[0]]=t;userSearch='';if(!same)picked='';
  const n=new Date();if(t==='leaves'&&!leavesYM){leavesYM=R.keyOf(n).slice(0,7);loadLeavesData(leavesYM)}
  render();scrollTo(0,0);
}
/* ── 畫面狀態 ── */
let dayKey='',unitF='',picked='',userF='',rotSel='',rotNew=false,draft={cycle:[],id:'',name:'',nameId:'',hours:'12',own:{}},unitSel='',leaveDay=0,openAl=new Set(),ltDraft={name:'',nameId:'',step:'1',ot:'4',color:'#2f8fe0'},sheetId='';
const todayKey=()=>R.keyOf(new Date());

/* ── 外框 ── */
function render(){
  const app=$('app');if(!app)return;
  if(!authReady){app.innerHTML=`<div class="wait"><span class="ldr"></span><p>正在確認登入狀態</p></div>`;return}
  if(!user){closeSheet();app.innerHTML=loginHtml();loginScene();return}
  if(cfgState==='loading'&&!isAdmin()){app.innerHTML=`<div class="wait"><span class="ldr"></span><p>正在讀取雲端設定</p></div>`;return}
  if(cfgState==='error'){app.innerHTML=`<div class="gate">${obj('wstorm',112)}<h1>讀不到雲端設定</h1><p>可能是網路不穩。為了不蓋掉原本的資料，讀到之前不能修改任何設定。</p>${btn('reload','重新讀取','main wide')}<a class="btn wide" href="../">回到我的班表</a></div>`;return}
  if(!isAdmin()){app.innerHTML=`<div class="gate">${obj('user',112)}<h1>這個帳號不是管理員</h1><p>${esc(user.email||'')}<br>需要權限的話，請超級管理員把這個 Email 加進管理員名單。</p><a class="btn main wide" href="../">回到我的班表</a>${btn('logout','換帳號登入','wide')}</div>`;return}
  const keep=document.activeElement&&document.activeElement.id,strip=document.querySelector('.days'),sx=strip?strip.scrollLeft:null,g=groupOf(activeTab);
  const role=isSuper()?'超級管理員':'管理員';
  app.innerHTML=`<header class="top"><a class="round" href="../" data-do="back" aria-label="返回我的班表">${ico('back')}</a><div><h1>${TABS[activeTab]}</h1><p>${_writing?'<span class="saving">存檔中</span>':'班表管理後台'}</p></div><button type="button" class="me" data-do="account" aria-label="帳號：${esc(user.displayName||user.email||'')}，${role}">${face({email:user.email,displayName:user.displayName,unit:(USERS.find(u=>u.id===user.uid)||{}).unit},44)}</button></header>
  <nav class="dock" aria-label="管理功能">${GROUPS.map(q=>`<button type="button" data-do="tab" data-v="${lastIn[q[0]]||q[0]}"${q===g?' aria-current="page"':''}>${obj(q[1],34)}<span>${GNAME[q[0]]}</span></button><div class="sub">${q[2].length>1?q[2].map(t=>`<button type="button" data-do="tab" data-v="${t}"${t===activeTab?' aria-current="page"':''}>${TABS[t]}</button>`).join(''):''}</div>`).join('')}</nav>
  <main id="adminContent" data-tab="${activeTab}">${g[2].length>1?`<div class="seg" role="group" aria-label="切換">${g[2].map(t=>`<button type="button" data-do="tab" data-v="${t}" aria-pressed="${t===activeTab}">${TABS[t]}</button>`).join('')}</div>`:''}${tabBodyHtml()}<p class="ver">班表管理後台 · ${VERSION}</p></main>`;
  if(keep){const e=$(keep);if(e&&e!==document.activeElement)e.focus({preventScroll:true})}
  const s2=document.querySelector('.days');if(s2){if(sx!==null&&sx>0)s2.scrollLeft=sx;else centerDay(false)}
  const lb=$('leavesListBody');if(lb)_renderLeavesList(lb);scenes();if(sheetId)paintSheet();
}
function tabBodyHtml(){return({today:todayHtml,units:unitsTabHtml,rotations:rotationsTabHtml,leaveTypes:leaveTypesTabHtml,leaves:leavesTabHtml,admins:adminsTabHtml,users:usersTabHtml,appearance:appearanceTabHtml,wxAlerts:wxAlertsTabHtml}[activeTab]||todayHtml)()}
function scenes(){if(!G.ok||!S())return;const h=$('stage');if(!h){G.unmount&&G.unmount();return}({today:crewToday,units:crewUnits,leaves:boardLeaves,rotations:ringRule})[activeTab]?.(h)}

/* ── 登入 ── */
const inLine=()=>/\bLine\//i.test(navigator.userAgent);
function loginHtml(){return `<div class="gate login"><div id="stage" class="stage"></div><h1>班表管理後台</h1><p>${inLine()?'LINE 裡面不能用 Google 登入，要換到手機的瀏覽器。':'用管理員的 Google 帳號登入'}</p>${inLine()?`<a class="btn main wide" href="?openExternalBrowser=1">用瀏覽器開啟</a>`:btn('login','使用 Google 登入','main wide')}<a class="btn wide" href="../">回到我的班表</a></div>`}
function loginScene(){const h=$('stage');if(!h||!G.ok||!S())return;const P=(k,n,c)=>Array.from({length:n},(_,i)=>({id:k+i,color:PAL[(i*3+c)%PAL.length],hat:i?'#e6ebf1':'#ffb52e'}));S().crew(h,[{id:'休',tone:'休',rest:true,people:P('r',3,1)},{id:'早',tone:'早',people:P('d',4,0)},{id:'晚',tone:'晚',people:P('n',3,2)}],{rows:[[0],[1,2]],tap(){}})}

/* ── 今日人力 ── */
const rowsFor=k=>monthLeaves(k.slice(0,7)),dayInfo=(k,unit)=>R.dayOf(USERS,k,CFG.rotations,rowsFor(k),unit===undefined?unitF:unit);
const shiftsUsed=()=>{const s=new Set();CFG.rotations.forEach(r=>r.cycle.forEach(x=>s.add(x)));const a=['早','中','晚'].filter(x=>s.has(x));return a.length?a:['早','晚']};
const leaveState=k=>(LEAVES_BY_MONTH[k.slice(0,7)]||{}).state;
function leaveText(l){return l.rows.map(_adminLeaveLabel).join('、')}
const timeOf=(s,list,k)=>{const a=new Set(list.map(u=>{const h=R.hoursOf(u,k,CFG.rotations);return h?`${R.clock(h.start)}–${h.end>=1440?'隔天 ':''}${R.clock(h.end)}`:''}).filter(Boolean));return a.size===1?[...a][0]:''};
function headHtml(){
  const k=dayKey,isT=k===todayKey(),duty=isT?R.onDuty(unitF?USERS.filter(u=>R.unitOf(u)===unitF):USERS,new Date(),CFG.rotations,rowsFor):[],by={};duty.forEach(q=>by[q.shift]=(by[q.shift]||0)+1);
  const line=isT?(duty.length?`<i class="live"></i>現在 ${Object.keys(by).map(s=>`${SNAME[s]} ${by[s]} 人在班`).join('、')}`:'<i class="live off"></i>現在沒有人在班'):`<button type="button" class="link" data-do="day" data-v="${todayKey()}">回到今天</button>`;
  return `${round('dayStep','prev','前一天',-1)}<div><h2>${dayLabel(k,true)}<small>${wkOf(k)}</small><b class="${isT?'t':''}">${rel(k)}</b></h2><p>${line}</p></div>${round('dayStep','next','後一天',1)}`;
}
function labelsHtml(){
  const d=dayInfo(dayKey);return ['休',...shiftsUsed()].map(s=>{const g=d.groups[s],n=g.here.length,o=g.off.length;return `<button type="button" class="lab" data-g="${s}" data-do="toShift" data-v="${s}" style="--c:${TONE[s][0]}">${obj(TONE[s][1],24)}<span>${SNAME[s]}</span><b>${s==='休'?g.plan.length:n}</b>${o?`<em>${o===1?`缺${esc(shortName(g.off[0]))}`:`缺 ${o} 人`}</em>`:''}</button>`}).join('');
}
/* 標籤位置小：外文名字只取第一個字 */
const shortName=u=>{const n=nameOf(u);return /[\u3400-\u9fff]/.test(n)?n.slice(0,4):n.split(/\s+/)[0].slice(0,9)};
function daysHtml(){
  const t=todayKey(),list=Array.from({length:24},(_,i)=>R.shiftDays(t,i-3)),info=list.map(k=>dayInfo(k)),use=shiftsUsed(),max=Math.max(1,...info.flatMap(d=>use.map(s=>d.groups[s].plan.length)));
  return list.map((k,i)=>{const d=info[i],off=use.reduce((n,s)=>n+d.groups[s].off.length,0),w=R.parse(k).getDay();return `<button type="button" data-do="day" data-v="${k}" class="${k===t?'t ':''}${w===0||w===6?'we':''}"${k===dayKey?' aria-current="date"':''} aria-label="${dayLabel(k,true)}${wkOf(k)}，${use.map(s=>`${SNAME[s]} ${d.groups[s].here.length} 人`).join('、')}${off?`，請假 ${off} 人`:''}"><small>${k===t?'今天':WK[w]}</small><b>${+k.slice(8)}</b><span class="bars">${use.map(s=>`<i style="--c:${TONE[s][0]};--h:${d.groups[s].here.length/max}"></i>`).join('')}</span>${off?`<em>${off}</em>`:''}</button>`}).join('');
}
function whoRow(u,right,cls=''){return `<button type="button" class="who ${cls}" data-do="person" data-v="${esc(u.id)}">${face(u,46)}<span><strong>${esc(nameOf(u))}</strong><small>${esc(R.unitOf(u)||'未設定單位')}</small></span>${right||''}</button>`}
function offHtml(){
  const d=dayInfo(dayKey),use=shiftsUsed(),off=use.flatMap(s=>d.groups[s].off.map(u=>[u,s])),part=use.flatMap(s=>d.groups[s].here.filter(u=>d.leave.has(u.id)).map(u=>[u,s])),st=leaveState(dayKey);
  if(st==='error')return `<h3>請假</h3><div class="warn" role="alert"><p>讀不到這個月的請假紀錄，上面的人數還沒扣掉請假。</p>${btn('retryLeaves','重新讀取')}</div>`;
  if(st!=='ready')return `<h3>請假</h3><p class="mute">正在讀取請假紀錄…</p>`;
  const item=([u,s],k)=>{const l=d.leave.get(u.id),r=l.rows.map(x=>x.reason).filter(Boolean).join('；');return `<li>${whoRow(u,`<span class="r">${pill(s)}<b>${esc(leaveText(l))}</b></span>`,k)}${r?`<p class="why">${esc(r)}</p>`:''}</li>`};
  return `<h3>${off.length?`${rel(dayKey)}不在的人<b>${off.length}</b>`:`${rel(dayKey)}沒有人整天請假`}</h3>${off.length?`<ul class="list">${off.map(q=>item(q,'off')).join('')}</ul>`:''}${part.length?`<h4>會來，但時間不完整</h4><ul class="list">${part.map(q=>item(q,'')).join('')}</ul>`:''}`;
}
function rosterHtml(){
  const d=dayInfo(dayKey);
  return [...shiftsUsed(),'休'].map(s=>{const g=d.groups[s];return `<section class="squad" id="sq_${s}" style="--c:${TONE[s][0]}"><h3>${obj(TONE[s][1],34)}<span>${SNAME[s]}<small>${s==='休'?'':timeOf(s,g.plan,dayKey)}</small></span><b>${s==='休'?g.plan.length:g.here.length}<small>人</small></b></h3>${g.plan.length?`<div class="crew">${g.plan.map(u=>{const l=d.leave.get(u.id),o=g.off.includes(u);return `<button type="button" data-do="person" data-v="${esc(u.id)}" class="${o?'off':''}">${face(u,40)}<span>${esc(nameOf(u))}${s!=='休'&&l?`<small>${o?'請假':l.kind==='noot'?'不加班':'請一部分'}</small>`:''}</span></button>`}).join('')}</div>`:'<p class="mute">沒有人</p>'}</section>`}).join('');
}
const unset=()=>USERS.filter(u=>R.shiftOf({...u,changes:{}},todayKey(),CFG.rotations)===null),strayUnit=()=>USERS.filter(u=>R.unitOf(u)&&!CFG.units.includes(R.unitOf(u))),noUnit=()=>USERS.filter(u=>!R.unitOf(u));
function todoHtml(){
  const a=[];const n=unset().length,m=strayUnit().length,o=noUnit().length;
  if(n)a.push(['unset','cal',`${n} 位同事還沒有班表`,'沒設定班次位置，或輪班規則已被刪除，所以沒算進人力']);if(m)a.push(['stray','pin',`${m} 位的單位不在清單裡`,'單位可能改過名稱或被刪除']);if(o)a.push(['nounit','user',`${o} 位沒有選單位`,'他們不會出現在單位篩選裡']);
  return a.length?`<h3>要處理的事</h3><div class="todo">${a.map(q=>`<button type="button" data-do="fix" data-v="${q[0]}">${obj(q[1],44)}<span><strong>${q[2]}</strong><small>${q[3]}</small></span>${ico('next',18)}</button>`).join('')}</div>`:'';
}
function unitChips(cur,act,count){return `<div class="chips" role="group" aria-label="篩選單位"><button type="button" data-do="${act}" data-v="" aria-pressed="${!cur}">全部單位</button>${CFG.units.map(u=>{const n=count(u);return `<button type="button" data-do="${act}" data-v="${esc(u)}" aria-pressed="${cur===u}" style="--c:${unitColor(u)}"><i></i>${esc(u)}<em>${n}</em></button>`}).join('')}</div>`}
function todayHtml(){
  if(!dayKey)dayKey=todayKey();if(unitF&&!CFG.units.includes(unitF))unitF='';needMonths();
  if(usersState==='loading')return `<div class="wait in"><span class="ldr"></span><p>正在讀取同事的班表</p></div>`;
  if(usersState==='error')return `<div class="warn big" role="alert">${obj('wstorm',72)}<p>讀不到同事資料</p>${btn('reloadUsers','重新讀取','main')}</div>`;
  if(!USERS.length)return none('people','還沒有同事登入過','同事第一次登入班表後，就會出現在這裡');
  return `<div class="deck"><div class="dayhead" id="tdHead" aria-live="polite">${headHtml()}</div><div class="stage crewstage" id="stage"><div class="labs" id="tdLabs">${labelsHtml()}</div></div><div class="days" id="tdDays" role="group" aria-label="選擇日期">${daysHtml()}</div></div>
   ${CFG.units.length>1?unitChips(unitF,'unitF',u=>USERS.filter(x=>R.unitOf(x)===u).length):''}<div class="cols"><section class="card" id="tdOff">${offHtml()}</section><div id="tdRoster" class="squads">${rosterHtml()}</div><section class="card bare" id="tdTodo">${todoHtml()}</section></div>`;
}
function needMonths(){const t=todayKey(),s=new Set([R.shiftDays(t,-3),t,R.shiftDays(t,20),dayKey||t].map(k=>k.slice(0,7)));setTimeout(()=>s.forEach(m=>ensureLeaves(m)),0)}
function paintToday(){ // 換日期只換文字，人偶自己走過去
  if(activeTab!=='today'||!$('tdHead'))return render();needMonths();
  $('tdHead').innerHTML=headHtml();$('tdLabs').innerHTML=labelsHtml();$('tdOff').innerHTML=offHtml();$('tdRoster').innerHTML=rosterHtml();document.querySelectorAll('.days button').forEach(b=>b.dataset.v===dayKey?b.setAttribute('aria-current','date'):b.removeAttribute('aria-current'));scenes();
}
function centerDay(smooth){const s=document.querySelector('.days'),b=s&&s.querySelector('[aria-current]');if(!b)return;const x=b.offsetLeft-(s.clientWidth-b.offsetWidth)/2;smooth&&!G.calm?.()?s.scrollTo({left:x,behavior:'smooth'}):s.scrollLeft=x}
function setDay(k){dayKey=k;picked='';paintToday();if(!document.querySelector(`.days [data-v="${k}"]`)){return}centerDay(true)}
const placeLabels=P=>{P.forEach(q=>{const e=document.querySelector(`.lab[data-g="${CSS.escape(q.id)}"]`);if(e){const W=e.parentNode.clientWidth;e.style.maxWidth=Math.max(60,q.r[0]-q.l[0]+22)+'px';const w=e.offsetWidth/2+4,x=Math.max(w,Math.min(W-w,q.p[0]));e.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${q.p[1].toFixed(1)}px)`;e.classList.add('on')}})};
function crewToday(h){
  const d=dayInfo(dayKey),use=shiftsUsed(),mk=s=>({id:s,tone:s,rest:s==='休',people:d.groups[s].plan.map(u=>{const o=d.groups[s].off.includes(u),l=s==='休'?null:d.leave.get(u.id);return{id:u.id,color:unitColor(R.unitOf(u)),hat:hatOf(u),ghost:o,ring:o?'#ff6a5e':l?'#ffc14d':''}})});
  S().crew(h,['休',...use].map(mk),{rows:[[0],use.map((_,i)=>i+1)],tap:id=>{openPerson(id)},group:s=>toShift(s),picked:()=>picked,labels:placeLabels});
}
function toShift(s){const e=$('sq_'+s);if(e){e.scrollIntoView({behavior:G.calm?.()?'auto':'smooth',block:'center'});e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash')}}

/* ── 請假 ── */
function _adminLeaveClock(startMinute,offset){
  const total=(Number(startMinute)||0)+(Number(offset)||0),day=Math.floor(total/1440);
  return(day>0?'隔天 ':'')+R.clock(total);
}
function _adminLeaveRange(l){
  if(!l||l.startOffset==null||l.endOffset==null||!Number.isFinite(+l.startOffset)||!Number.isFinite(+l.endOffset)||(+l.endOffset)<= (+l.startOffset))return'沒有記錄時段';
  return _adminLeaveClock(l.shiftStartMinute,+l.startOffset)+'–'+_adminLeaveClock(l.shiftStartMinute,+l.endOffset);
}
function _adminLeaveLabel(l){
  const lt=CFG.leaveTypes.find(x=>x.id===l.leaveType),name=lt?lt.name:(l.leaveType||"未知假別"),hours=Math.max(0,+l.hours||0);
  if((+l.schemaVersion||1)<3)return name+" "+hours+"h";
  const regular=Math.min(8,+l.shiftHours||12)*60,limit=(+l.shiftHours||12)*60;
  const missed=Math.max(0,Math.min(limit,+l.endOffset||0)-Math.max(regular,+l.startOffset||0))/60;
  return[hours>0?name+" "+hours+"h":"",missed>0?"未加班 "+missed+"h":""].filter(Boolean).join(" · ")||name+" 0h";
}
const leaveRowsNow=()=>{let r=LEAVES_DATA;if(leavesUnitFilter)r=r.filter(l=>(l.unit||'')===leavesUnitFilter);if(leavesTypeFilter)r=r.filter(l=>(l.leaveType||'')===leavesTypeFilter);if(leavesNameSearch){const q=leavesNameSearch.toLowerCase();r=r.filter(l=>(l.name||'').toLowerCase().includes(q)||(l.reason||'').toLowerCase().includes(q))}return r};
const heads=rows=>new Set(rows.filter(l=>+l.hours>0).map(l=>l.uid||l.docId)).size,ltColor=id=>(CFG.leaveTypes.find(x=>x.id===id)||{}).color||'#8fb4e0';
function byDay(rows){const o={};for(const l of rows)if(l.date)(o[l.date]=o[l.date]||[]).push(l);return o}
function setLeavesNameSearch(v){leavesNameSearch=v;const b=$('leavesListBody');if(b)_renderLeavesList(b);if(G.ok&&$('stage'))boardLeaves($('stage'))}
function _renderLeavesList(box){
  if(leavesLoading||leavesError)return;const all=leaveRowsNow(),pk=leaveDay?`${leavesYM}-${two(leaveDay)}`:'',rows=pk?all.filter(l=>l.date===pk):all,D=byDay(rows),t=todayKey();
  const head=pk?`<div class="only"><b>只看 ${dayLabel(pk)}（${wkOf(pk)}）</b>${btn('leaveDay','看整個月','sm','0')}</div>`:'';
  if(!rows.length){box.innerHTML=head+none('mug',pk?'這一天沒有人請假':LEAVES_DATA.length?'沒有符合條件的紀錄':'這個月還沒有人請假');return}
  box.innerHTML=head+Object.keys(D).sort().map(k=>`<section class="lday${k===t?' t':k<t?' past':''}"><h3>${dayLabel(k)}<small>${wkOf(k)}</small>${k===t?'<em>今天</em>':''}<b>${heads(D[k])?`${heads(D[k])} 人請假`:'只有不加班'}</b></h3>${D[k].map(l=>{const c=ltColor(l.leaveType),total=(+l.shiftHours||12)*60,a=+l.startOffset,b=+l.endOffset,bar=l.startOffset!=null&&l.endOffset!=null&&b>a&&b<=total,ts=l.ts&&l.ts.seconds?new Date(l.ts.seconds*1000):null,u=USERS.find(x=>x.id===l.uid)||{displayName:l.name,unit:l.unit};
    return `<article style="--c:${esc(c)}">${face(u,46)}<div><p><strong>${esc(l.name||'未填姓名')}</strong><small>${esc(l.unit||'未設定單位')}</small></p><p class="k"><b>${esc(_adminLeaveLabel(l))}</b><span>${esc(_adminLeaveRange(l))}</span></p>${bar?`<div class="bar"><i style="left:${(a/total*100).toFixed(1)}%;width:${((b-a)/total*100).toFixed(1)}%"></i></div>`:''}${l.reason?`<p class="why">${esc(l.reason)}</p>`:''}${ts?`<small>${ts.getMonth()+1}/${ts.getDate()} ${two(ts.getHours())}:${two(ts.getMinutes())} 送出</small>`:''}</div></article>`}).join('')}</section>`).join('');
}
function leavesTabHtml(){
  if(!leavesYM){leavesYM=todayKey().slice(0,7);setTimeout(()=>loadLeavesData(leavesYM),0)}
  const[y,m]=leavesYM.split('-').map(Number),known=!leavesLoading&&!leavesError,rows=known?leaveRowsNow():[],D=byDay(rows),days=Object.keys(D).sort(),peak=days.reduce((a,k)=>heads(D[k])>(a?heads(D[a]):0)?k:a,''),hrs=rows.reduce((s,l)=>s+(+l.hours||0),0);
  if(leaveDay&&leaveDay>new Date(y,m,0).getDate())leaveDay=0;
  const cnt=(f)=>LEAVES_DATA.filter(f).length,types=CFG.leaveTypes.map(t=>[t.id,t.name,t.color,cnt(l=>l.leaveType===t.id)]).filter(t=>t[3]||t[0]===leavesTypeFilter);
  return `<div class="deck"><div class="dayhead">${round('ym','prev','上個月',-1)}<div aria-live="polite"><h2>${m} 月<small>${y}</small></h2><p>${known?(rows.length?`${heads(rows)} 人請假，共 ${+hrs.toFixed(1)} 小時`:'沒有請假紀錄'):leavesLoading?'正在讀取…':'讀取失敗'}</p></div>${round('ym','next','下個月',1)}</div>
   <div class="stage board" id="stage">${peak?`<button type="button" class="peak" data-do="leavePeak" data-v="${+peak.slice(8)}"><small>最多人請假</small>${dayLabel(peak)}　${heads(D[peak])} 人</button>`:''}${G.ok?'':flatBoard(D,y,m)}</div></div>
   ${leavesError?`<div class="warn big" role="alert">${obj('wstorm',72)}<p>請假資料載入失敗</p>${btn('ymReload','重新讀取','main')}</div>`:`
   ${CFG.units.length>1?unitChips(leavesUnitFilter,'lvUnit',u=>cnt(l=>l.unit===u)):''}${types.length?`<div class="chips" role="group" aria-label="篩選假別"><button type="button" data-do="lvType" data-v="" aria-pressed="${!leavesTypeFilter}">全部假別</button>${types.map(t=>`<button type="button" data-do="lvType" data-v="${esc(t[0])}" aria-pressed="${leavesTypeFilter===t[0]}" style="--c:${esc(t[2]||'#8fb4e0')}"><i></i>${esc(t[1])}<em>${t[3]}</em></button>`).join('')}</div>`:''}
   <label class="find">${ico('search')}<input id="lvFind" type="search" autocomplete="off" placeholder="搜尋姓名或原因" aria-label="搜尋姓名或原因" value="${esc(leavesNameSearch)}" data-on="lvFind"></label><div id="leavesListBody" class="lvlist" aria-busy="${leavesLoading}">${leavesLoading?'<p class="mute">正在讀取請假紀錄…</p>':''}</div>`}
   <p class="note">只有管理員看得到姓名和原因，同事只看得到每天的請假人數。${round('ymReload','refresh','重新讀取請假紀錄')}</p>`;
}
const flatBoard=(D,y,m)=>{const f=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate();return `<div class="flat">${[...WK].map(w=>`<small>${w}</small>`).join('')}${'<i></i>'.repeat(f)}${Array.from({length:n},(_,i)=>{const h=heads(D[`${y}-${two(m)}-${two(i+1)}`]||[]);return `<button type="button" data-do="leaveDay" data-v="${i+1}" aria-pressed="${leaveDay===i+1}">${i+1}${h?`<b>${h}</b>`:''}</button>`}).join('')}</div>`};
function boardLeaves(h){
  const[y,m]=leavesYM.split('-').map(Number),stack={},t=todayKey();if(!leavesLoading&&!leavesError)for(const l of leaveRowsNow()){if(!(+l.hours>0)||!l.date)continue;const d=+l.date.slice(8),k=l.uid||l.docId;(stack[d]=stack[d]||new Map());if(!stack[d].has(k))stack[d].set(k,ltColor(l.leaveType))}
  for(const d in stack)stack[d]=[...stack[d].values()];
  S().board(h,{ym:leavesYM,first:new Date(y,m-1,1).getDay(),days:new Date(y,m,0).getDate(),today:t.startsWith(leavesYM)?+t.slice(8):0,picked:leaveDay,stack},{tap:d=>pickDay(d)});
}
function pickDay(d){leaveDay=leaveDay===d?0:d;const b=$('leavesListBody');if(b)_renderLeavesList(b);if(G.ok)boardLeaves($('stage'));else render()}

/* ── 輪班規則 ── */
const strip=(c,k=0)=>`<div class="strip" style="--n:${c.length}">${c.map((s,i)=>`<i style="--c:${TONE[s]?TONE[s][0]:'#888'}">${c.length>16?'':s}</i>`).join('')}</div>`;
const cycleText=c=>{const o=[];c.forEach(s=>{const l=o[o.length-1];l&&l[0]===s?l[1]++:o.push([s,1])});return o.map(q=>`${q[0]}${q[1]}`).join('　')};
const using=id=>USERS.filter(u=>(u.lockedRt||u.rt)===id);
function rotationsTabHtml(){
  if(!rotNew&&!CFG.rotations.some(r=>r.id===rotSel))rotSel=CFG.rotations[0]?CFG.rotations[0].id:'';if(!CFG.rotations.length)rotNew=true;
  const r=CFG.rotations.find(x=>x.id===rotSel),c=rotNew?draft.cycle:r.cycle,work=c.filter(s=>s!=='休').length,h=rotNew?+draft.hours||12:r.hours||12;
  return `<div class="deck"><div class="stage ringstage" id="stage">${c.length?'':`<p class="hint">按下面的班別，一天一天排</p>`}</div><div class="ringcap" id="ringCap" aria-live="polite"></div>
    ${rotNew?`<div class="keys" role="group" aria-label="加一天">${['早','中','晚','休'].map(s=>`<button type="button" data-do="dfAdd" data-v="${s}" style="--c:${TONE[s][0]}">${obj(TONE[s][1],34)}<b>${s}</b></button>`).join('')}<button type="button" data-do="dfUndo" class="x"${c.length?'':' disabled'}>${ico('undo',22)}<b>退一天</b></button></div>
      <div class="chips"><button type="button" data-do="dfSet" data-v="早早早早休休晚晚晚晚休休">做4休2</button><button type="button" data-do="dfSet" data-v="早早休休晚晚休休">做2休2</button><button type="button" data-do="dfSet" data-v="早早早早早休休">做5休2</button><button type="button" data-do="dfSet" data-v="">清空</button></div>`
     :`<div class="facts"><p><b>${c.length}</b><small>天一輪</small></p><p><b>${work}</b><small>天上班</small></p><p><b>${h}</b><small>小時／班</small></p><p><b>${using(r.id).length}</b><small>人使用</small></p></div>`}</div>
   ${rotNew?`<section class="card form"><h3>${c.length?`一輪 ${c.length} 天，上班 ${work} 天`:'新的輪班規則'}</h3><input type="hidden" id="newRotCycle" value="${esc(c.join(','))}">
     <label>中文名稱<input id="newRotName" class="inp" autocomplete="off" placeholder="做4休2" value="${esc(draft.name)}" data-on="dfName"></label><label>印尼文名稱<input id="newRotNameId" class="inp" autocomplete="off" placeholder="4K 2L" value="${esc(draft.nameId)}" data-on="dfNameId"></label>
     <div class="two"><label>代號（英數，存檔後不能改）<input id="newRotId" class="inp" autocomplete="off" autocapitalize="none" placeholder="4on2off" value="${esc(draft.id)}" data-on="dfId"></label><label>每班幾小時<input id="newRotHours" class="inp" type="number" inputmode="numeric" min="1" max="24" value="${esc(draft.hours)}" data-on="dfHours"></label></div>
     <div class="acts">${CFG.rotations.length?btn('rotCancel','取消'):''}${btn('addRot','新增規則','main')}</div></section>`
    :`<div class="rules">${CFG.rotations.map(q=>`<article class="card rule${q.id===rotSel?' on':''}"><button type="button" class="hit" data-do="rotSel" data-v="${esc(q.id)}" aria-pressed="${q.id===rotSel}"><strong>${esc(q.name)}</strong><small>${esc(q.nameId||'')}　${q.hours||12} 小時　${using(q.id).length} 人使用</small>${strip(q.cycle)}</button>${round('delRot','trash',`刪除 ${esc(q.name)}`,q.id)}</article>`).join('')}${btn('rotNew',`${ico('plus')}排一個新規則`,'main wide')}</div>`}`;
}
function ringRule(h){
  const r=CFG.rotations.find(x=>x.id===rotSel),c=rotNew?draft.cycle:r?r.cycle:[];const cap=i=>{const e=$('ringCap');if(!e)return;if(i<0||!c[i]){e.innerHTML='';return}let n=1;for(let k=1;k<c.length&&c[(i-k+c.length*2)%c.length]===c[i];k++)n++;const w=(rotNew?+draft.hours:r.hours||12)>8?{早:'08:00',中:'16:00',晚:'20:00'}:{早:'08:00',中:'16:00',晚:'00:00'};e.innerHTML=`<b style="--c:${TONE[c[i]][0]}">第 ${i+1} 天　${SNAME[c[i]]}</b><span>${c[i]==='休'?`連休第 ${n} 天`:`${w[c[i]]} 上班，連上第 ${n} 天`}</span>`};
  S().ring(h,c,{key:rotNew?'new':rotSel,front:cap});cap(S().ring3.front());
}
function dfSync(){const n=R.nameCycle(draft.cycle);for(const k of['id','name','nameId'])if(!draft.own[k])draft[k]=n?n[k]:draft.cycle.length&&k==='id'?`cycle${draft.cycle.length}`:'';render();if(G.ok&&draft.cycle.length)S().ring3.turn(draft.cycle.length-1)}

/* ── 單位 ── */
const unitCols=()=>{const n=CFG.units.length;return innerWidth>=900?Math.min(n,6):n<=2?n:n<=4?2:3};
function unitsTabHtml(){
  if(!dayKey)dayKey=todayKey();needMonths();const t=todayKey(),use=shiftsUsed(),stray=[...new Set(strayUnit().map(R.unitOf))];
  return `${CFG.units.length&&USERS.length?`<div class="deck"><div class="stage unitstage" id="stage" style="--rows:${Math.ceil(CFG.units.length/unitCols())}"><div class="labs">${CFG.units.map(u=>`<button type="button" class="lab" data-g="${esc(u)}" data-do="unitSel" data-v="${esc(u)}" style="--c:${unitColor(u)}"><span>${esc(u)}</span><b>${USERS.filter(x=>R.unitOf(x)===u).length}</b></button>`).join('')}</div></div><p class="legend">腳下顏色是今天的班${[...use,'休'].map(s=>`<span><i style="--c:${TONE[s][0]}"></i>${SNAME[s]}</span>`).join('')}</p></div>`:''}
   <div class="rules">${CFG.units.length?CFG.units.map(u=>{const d=dayInfo(t,u),n=USERS.filter(x=>R.unitOf(x)===u).length;return `<article class="card rule${unitSel===u?' on':''}" id="un_${esc(u)}"><button type="button" class="hit" data-do="unitUsers" data-v="${esc(u)}"><strong><i class="dot" style="--c:${unitColor(u)}"></i>${esc(u)}</strong><small>${n?`${n} 人　${use.map(s=>`${SNAME[s]} ${d.groups[s].here.length}`).join('　')}　休息 ${d.groups['休'].plan.length}`:'還沒有人'}</small></button>${round('delUnit','trash',`刪除 ${esc(u)}`,u)}</article>`}).join(''):none('pin','還沒有單位')}</div>
   ${stray.length?`<div class="warn"><p>同事資料裡有不在清單的單位：<b>${stray.map(esc).join('、')}</b></p>${btn('fix','看是誰','','stray')}</div>`:''}
   <section class="card form"><h3>新增單位</h3><div class="inline"><input id="newUnit" class="inp" autocomplete="off" placeholder="例：冷抽二股A班" aria-label="單位名稱" data-enter="addUnit">${btn('addUnit','新增','main')}</div></section>`;
}
function crewUnits(h){
  const t=todayKey();S().crew(h,CFG.units.map(u=>({id:u,tone:'',sel:unitSel===u,people:USERS.filter(x=>R.unitOf(x)===u).map(x=>{const s=R.shiftOf(x,t,CFG.rotations),off=R.leavesOn(rowsFor(t),t).get(x.id);return{id:x.id,color:unitColor(u),hat:hatOf(x),ring:s?TONE[s][0]:'#5b6b7c',ghost:!!off&&off.kind==='off'&&s!=='休'}})})),{props:false,even:true,min:3,per:unitCols(),gz:1.22,pad:[.03,.02,.03,.02],tap:id=>openPerson(id),group:u=>selUnit(u),labels:placeLabels,picked:()=>picked});
}
function selUnit(u){unitSel=unitSel===u?'':u;render();const e=unitSel&&$('un_'+u);if(e)e.scrollIntoView({behavior:G.calm?.()?'auto':'smooth',block:'nearest'})}

/* ── 假別 ── */
const ticket=(l,del)=>`<article class="ticket" style="--c:${esc(l.color||'#8293a6')}"><div>${obj(root.UI3D?root.UI3D.leave(l.id,l.name):'leave',46)}</div><p><strong>${esc(l.name||'假別名稱')}</strong><small>${esc(l.nameId||'印尼文名稱')}</small></p><p class="st"><b>${+l.step===.5?'半':'1'}</b><small>小時起請</small></p>${del?round('delLT','trash',`刪除 ${esc(l.name)}`,l.id):''}</article>`;
function leaveTypesTabHtml(){
  const d=ltDraft,SW=['#4caf50','#f44336','#ff9800','#009688','#2f8fe0','#8a6bf0','#e05c96','#757575'];
  return `<div class="tickets">${CFG.leaveTypes.length?CFG.leaveTypes.map(l=>ticket(l,true)).join(''):none('leave','還沒有假別')}</div>
  <section class="card form"><h3>新增假別</h3><div id="ltPrev">${ticket(d,false)}</div><div class="two"><label>中文名稱<input id="newLTName" class="inp" autocomplete="off" placeholder="特休" value="${esc(d.name)}" data-on="ltName"></label><label>印尼文名稱<input id="newLTNameId" class="inp" autocomplete="off" placeholder="Cuti Tahunan" value="${esc(d.nameId)}" data-on="ltNameId"></label></div>
  <div class="field"><span>顏色</span><div class="sws">${SW.map(c=>`<button type="button" data-do="ltColor" data-v="${c}" style="--c:${c}" aria-label="顏色 ${c}" aria-pressed="${d.color===c}"></button>`).join('')}<input id="newLTColor" type="color" value="${esc(d.color)}" aria-label="自訂顏色" data-on="ltColorIn"></div></div>
  <div class="two"><label>最少請多久<select id="newLTStep" class="inp" data-on="ltStep">${opts([['0.5','半小時'],['1','1 小時']],d.step)}</select></label><label>舊紀錄推定少加班<input id="newLTOT" class="inp" type="number" inputmode="decimal" min="0" max="12" value="${esc(d.ot)}" data-on="ltOt"></label></div>
  <p class="note">「推定少加班」只用在沒有起訖時間的舊請假紀錄，一般填 4，公假和補休填 0。現在的請假會自動分開算正常工時和加班。</p><div class="acts">${btn('addLT','新增假別','main')}</div></section>`;
}
/* ── 管理員 ── */
function adminsTabHtml(){
  const card=(email,name,sup)=>{const u=USERS.find(x=>x.email===email)||{email,displayName:name||email.split('@')[0]};return `<article class="card admin">${face({...u,email},58)}<div><strong>${esc(name||nameOf(u))}</strong><small>${esc(email)}</small>${sup?'<em class="gold">超級管理員</em>':'<em>管理員</em>'}</div>${!sup&&isSuper()?round('delAdmin','trash',`移除 ${esc(email)}`,email):''}</article>`};
  return `<div class="rules">${SUPER_ADMINS.map(e=>card(e,'',true)).join('')}${CFG.admins.map(a=>card(a.email,a.name,false)).join('')}</div>${isSuper()?`<section class="card form"><h3>新增管理員</h3><label>Google 帳號 Email<input id="newAdEmail" class="inp" type="email" inputmode="email" autocomplete="off" autocapitalize="none" placeholder="name@gmail.com"></label><label>稱呼（可不填）<input id="newAdName" class="inp" autocomplete="off" placeholder="領班"></label><div class="acts">${btn('addAdmin','新增管理員','main')}</div></section>`:'<p class="note">只有超級管理員可以新增或移除管理員。</p>'}`;
}
/* ── 同事 ── */
const idle=u=>{const s=u.lastLogin&&u.lastLogin.seconds;return!s||Date.now()/1000-s>30*86400},locked=u=>!!(u.lockedUnit||u.lockedRt);
const FILTERS={'':['全部',()=>true],unset:['沒有班表',u=>unset().includes(u)],nounit:['沒選單位',u=>!R.unitOf(u)],stray:['單位不在清單',u=>strayUnit().includes(u)],locked:['已鎖定',locked],idle:['30 天沒開',idle]};
function userRowHtml(u){const s=R.shiftOf(u,todayKey(),CFG.rotations),r=R.ruleOf(u,CFG.rotations),l=R.leavesOn(rowsFor(todayKey()),todayKey()).get(u.id);return `<li>${whoRow(u,`<span class="r">${s?pill(s,(l&&l.kind==='off'&&s!=='休')?'請假':`今天${SNAME[s]}`):pill('','沒有班表')}<small>${locked(u)?ico('lock',13):''}${esc(r?r.name:'未選規則')}</small></span>`)}</li>`}
function usersNow(){const q=userSearch.trim().toLowerCase(),f=(FILTERS[userF]||FILTERS[''])[1];return USERS.filter(u=>f(u)&&(!unitSel||R.unitOf(u)===unitSel)&&(!q||[u.displayName,u.email,R.unitOf(u)].join(' ').toLowerCase().includes(q)))}
const usersListHtml=()=>{const a=usersNow();return a.length?a.map(userRowHtml).join(''):`<li>${none('search','找不到符合的同事')}</li>`};
function usersTabHtml(){
  if(usersState!=='ready')return usersState==='error'?`<div class="warn big" role="alert">${obj('wstorm',72)}<p>讀不到同事資料</p>${btn('reloadUsers','重新讀取','main')}</div>`:'<div class="wait in"><span class="ldr"></span><p>正在讀取同事資料</p></div>';
  if(!dayKey)dayKey=todayKey();needMonths();
  return `<label class="find">${ico('search')}<input id="usFind" type="search" autocomplete="off" placeholder="搜尋姓名、Email 或單位" aria-label="搜尋姓名、Email 或單位" value="${esc(userSearch)}" data-on="usFind"></label><div class="chips" role="group" aria-label="篩選同事">${Object.entries(FILTERS).map(([k,f])=>[k,f[0],USERS.filter(f[1]).length]).filter(q=>q[0]===''||q[2]||q[0]===userF).map(q=>`<button type="button" data-do="userF" data-v="${q[0]}" aria-pressed="${userF===q[0]}">${q[1]}<em>${q[2]}</em></button>`).join('')}</div>${CFG.units.length>1?unitChips(unitSel,'userUnit',u=>USERS.filter(x=>R.unitOf(x)===u).length):''}<ul class="list card" id="usersList" aria-live="polite">${usersListHtml()}</ul>`;
}
function setUserSearch(v){userSearch=v;const l=$('usersList');if(l)l.innerHTML=usersListHtml()}
/* ── 一位同事 ── */
function sheetHtml(u){
  const t=dayKey&&activeTab==='today'?dayKey:todayKey(),r=R.ruleOf(u,CFG.rotations),s=R.shiftOf(u,t,CFG.rotations),h=R.hoursOf(u,t,CFG.rotations),l=R.leavesOn(rowsFor(t),t).get(u.id),ll=u.lastLogin&&u.lastLogin.seconds?new Date(u.lastLogin.seconds*1000):null,role=roleOf(u),days=Array.from({length:14},(_,i)=>R.shiftDays(todayKey(),i));
  return `<header><div>${face(u,84)}</div><p><strong>${esc(nameOf(u))}</strong><small>${esc(u.email||'沒有 Email')}</small>${role?`<em class="${role==='super'?'gold':''}">${role==='super'?'超級管理員':'管理員'}</em>`:''}</p>${round('closeSheet','close','關閉')}</header>
  <div class="now" style="--c:${s?TONE[s][0]:'#8293a6'}">${obj(s?TONE[s][1]:'cal',54)}<p><small>${rel(t)}　${dayLabel(t)} ${wkOf(t)}</small><strong>${s?(l&&s!=='休'?esc(leaveText(l)):SNAME[s]):'沒有班表'}</strong><small>${s?(h?`${R.clock(h.start)}–${h.end>=1440?'隔天 ':''}${R.clock(h.end)}`:'休息日')+(u.changes&&u.changes[t]?'（他自己改過這天的班）':''):r?'還沒設定班次位置':u.rt||u.lockedRt?'原本的輪班規則已被刪除':'還沒選輪班規則'}</small></p></div>
  <div class="two7" role="img" aria-label="接下來 14 天的班">${days.map(k=>{const q=R.shiftOf(u,k,CFG.rotations),o=R.leavesOn(rowsFor(k),k).get(u.id),w=R.parse(k).getDay();return `<span class="${w===0||w===6?'we':''}${o&&q!=='休'?' lv':''}" style="--c:${q?TONE[q][0]:'#66788a'}"><small>${+k.slice(8)}</small><b>${q||'–'}</b></span>`}).join('')}</div>
  <h4>${ico('lock',16)}幫他固定設定</h4><p class="mute">固定之後，他自己不能改。</p>
  <div class="two"><label><span>單位<small>他選的：${esc(u.unit||'沒選')}</small></span><select class="inp" id="lockUnit_${esc(u.id)}">${opts([['','不固定'],...CFG.units.map(x=>[x,x]),...(u.lockedUnit&&!CFG.units.includes(u.lockedUnit)?[[u.lockedUnit,u.lockedUnit+'（已刪除）']]:[])],u.lockedUnit||'')}</select></label><label><span>輪班規則<small>他選的：${esc(((CFG.rotations.find(x=>x.id===u.rt)||{}).name)||u.rt||'沒選')}</small></span><select class="inp" id="lockRt_${esc(u.id)}">${opts([['','不固定'],...CFG.rotations.map(x=>[x.id,x.name]),...(u.lockedRt&&!CFG.rotations.some(x=>x.id===u.lockedRt)?[[u.lockedRt,u.lockedRt+'（已刪除）']]:[])],u.lockedRt||'')}</select></label></div>${btn('saveLock','儲存','main wide',u.id)}
  <details><summary>其他資料與危險操作${ico('down',18)}</summary><dl><dt>最後開啟</dt><dd>${ll?`${ll.getFullYear()}/${ll.getMonth()+1}/${ll.getDate()} ${two(ll.getHours())}:${two(ll.getMinutes())}`:'沒有紀錄'}</dd><dt>輪班規則</dt><dd>${esc(r?r.name:u.lockedRt||u.rt||'未選')}</dd><dt>班次位置</dt><dd>${u.pos==null?'未設定':u.pos}</dd><dt>UID</dt><dd class="uid">${esc(u.id)}</dd></dl><div class="acts">${btn('resetPos','重設班次位置','',u.id)}${btn('delUser','刪除使用者','red',u.id)}</div></details>`;
}
let sheetHold='';
function openPerson(id){if(!USERS.some(u=>u.id===id))return;sheetId=id;picked=id;sheetHold='';paintSheet(true)}
function paintSheet(fresh){const d=$('sheet'),u=USERS.find(x=>x.id===sheetId);if(!u){closeSheet();return}const h=sheetHtml(u);if(h!==sheetHold){const open=d.querySelector('details')?.open;sheetHold=h;d.innerHTML=`<div class="in">${h}</div>`;if(open&&!fresh)d.querySelector('details').open=true}if(!d.open){d.showModal();d.firstElementChild.scrollTop=0}}
function closeSheet(){const d=$('sheet');sheetId='';sheetHold='';picked='';if(d&&d.open)d.close();G.wake&&G.wake()}
function accountHtml(){const lt=document.documentElement.dataset.theme==='light';return `<header><div>${face({email:user.email,displayName:user.displayName,unit:(USERS.find(u=>u.id===user.uid)||{}).unit},84)}</div><p><strong>${esc(user.displayName||'管理員')}</strong><small>${esc(user.email||'')}</small><em class="${isSuper()?'gold':''}">${isSuper()?'超級管理員':'管理員'}</em></p>${round('closeSheet','close','關閉')}</header><div class="menu"><button type="button" data-do="theme">${obj(lt?'moon':'sun',42)}<span>換成${lt?'夜間':'日間'}外觀</span></button><a href="../update/">${obj('compass',42)}<span>網站更新工具</span></a><button type="button" data-do="reload">${obj('wcloud',42)}<span>重新讀取雲端資料</span></button><button type="button" data-do="logout">${obj('user',42)}<span>登出</span></button></div>`}

/* ── 動畫音效 ── */
function appearanceTabHtml(){
  const on=CFG.visualFx&&CFG.visualFx.enabled!==false;
  return `<section class="fx${on?' on':''}"><div class="sky" aria-hidden="true">${[['wcloud',92],['wstorm',74],['wsnow',60],['wind',58],['flower',50],['typhoon',66]].map(q=>obj(...q)).join('')}</div><h2>${on?'所有人都看得到動畫':'動畫與音效已全部關閉'}</h2><p>${on?`${USERS.length||''} 位使用者的天氣光景、季節點綴和環境音都開著。`:'同事只看得到靜態畫面，比較省電。'}</p>${btn('toggleFx',on?'替所有人關閉':'替所有人開啟',on?'red wide':'main wide')}</section><section class="card"><h3>會一起開關的東西</h3><ul class="plain"><li>全畫面的天氣光景、雨、雪、霧和閃電</li><li>落葉、花瓣、蝴蝶、螢火蟲</li><li>雨聲、風聲、蟲鳴、鳥叫</li></ul><p class="note">同事下次開啟班表時才會生效。每個人也可以在自己的手機上另外關閉。</p></section>`;
}
/* ── 天氣警報 ── */
const A=[
 {id:'earthquake',i:'quake',t:'地震',d:'中央氣象署地震報告',thr:[['earthquakeMinMagnitude','規模至少','',3,9,.1],['earthquakeMinIntensity','或震度至少','級',1,7,1],['earthquakeMaxDistanceKm','震央在幾公里內','km',0,1000,50,'不限距離'],['earthquakeMaxAgeMinutes','只報多久內的地震','分鐘',10,1440,10]],note:'規模或震度有一項達到就通知；同一個地震只通知一次。'},
 {id:'typhoon',i:'typhoon',t:'颱風',d:'中央氣象署颱風消息',thr:[['typhoonAlertDistanceKm','中心或路徑距離台灣','km',100,2000,50],['typhoonWind','沒有官方資料時，風速達','km/h',40,150,1]],ty:true},
 {id:'storm',i:'wstorm',t:'雷雨',d:'預報出現雷暴'},
 {id:'heavyRain',i:'wheavy',t:'豪雨',d:'未來 6 小時內',thr:[['heavyRainProb','降雨機率達','%',50,100,5]],win:true},
 {id:'rain',i:'umbrella',t:'下雨提醒',d:'未來 3 小時內，豪雨已通知就不再提醒',thr:[['rainProb','降雨機率達','%',10,100,5]],win:true},
 {id:'strongWind',i:'wind',t:'強風',d:'現在或未來 3 小時',thr:[['windThreshold','風速達','km/h',20,100,5]],win:true},
 {id:'heat',i:'wheat',t:'高溫',d:'現在的氣溫',thr:[['heatThreshold','達到','°C',28,45,1]],win:true},
 {id:'cold',i:'wcold',t:'低溫',d:'現在的氣溫',thr:[['coldThreshold','低於或等於','°C',-5,20,1]],win:true},
 {id:'fog',i:'wfog',t:'濃霧',d:'預報出現霧',win:true}];
const INT=[['td','熱帶性低氣壓以上'],['mild','輕度颱風以上'],['moderate','中度颱風以上'],['severe','只有強烈颱風']];
const val=k=>{const v=_wxA()[k];return v===undefined?WX_ALERTS_DEFAULTS[k]:v};
const withUnit=(v,u)=>/^[%°]/.test(u)?v+u:u?v+' '+u:String(v);
const dial=([k,label,unit,min,max,step,zero])=>{const v=val(k);return `<div class="dial"><p><label for="wx_${k}">${label}</label><output id="out_${k}">${zero&&+v===0?zero:`<b>${v}</b>${unit}`}</output></p><div>${round('thrStep','minus',`${label}減少`,k+'|-1')}<input type="range" id="wx_${k}" min="${min}" max="${max}" step="${step}" value="${v}" data-on="thr" data-k="${k}" data-u="${unit}" data-z="${zero||''}" style="--p:${Math.max(0,Math.min(100,(v-min)/(max-min)*100))}%">${round('thrStep','plus',`${label}增加`,k+'|1')}</div></div>`};
const HH=v=>{const a=Array.from({length:24},(_,i)=>two(i));return opts(a.map(x=>[x,x]),v)},MM=v=>{const a=Array.from({length:12},(_,i)=>two(i*5));if(!a.includes(v))a.push(v);return opts(a.sort().map(x=>[x,x]),v)};
const pct=t=>{const[h,m]=t.split(':').map(Number);return(h*60+m)/14.4},spans=(s,e)=>{const a=pct(s),b=pct(e);return a===b?[]:a<b?[[a,b-a]]:[[a,100-a],[0,b]]};
function winHtml(a){const w=(_wxA().timeWindows||{})[a.id]||[],all=!w.length;return `<div class="wins"><p><span>什麼時候偵測</span>${btn('winAdd',`${ico('plus',16)}加時段`,'sm',a.id)}</p><div class="line${all?' all':''}">${all?'<i style="left:0;width:100%"></i>':w.flatMap(x=>spans(x.start,x.end)).map(q=>`<i style="left:${q[0]}%;width:${q[1]}%"></i>`).join('')}<s>0</s><s>6</s><s>12</s><s>18</s><s>24</s></div>${all?'<p class="mute">沒有設定時段，全天都會偵測</p>':w.map((x,i)=>{const[sh,sm]=x.start.split(':'),[eh,em]=x.end.split(':'),q=(f,p,v,o,l)=>`<select data-on="win" data-v="${a.id}|${i}|${f}|${p}" aria-label="${l}">${o(v)}</select>`;return `<div class="win">${q('start','h',sh,HH,'開始的小時')}<b>:</b>${q('start','m',sm,MM,'開始的分鐘')}<span>到</span>${q('end','h',eh,HH,'結束的小時')}<b>:</b>${q('end','m',em,MM,'結束的分鐘')}${round('winDel','trash','刪除這個時段',a.id+'|'+i)}</div>`}).join('')}</div>`}
function wxSum(a){const w=((_wxA().timeWindows||{})[a.id]||[]).length,b=(a.thr||[]).slice(0,a.id==='earthquake'?2:1).map(q=>`${a.id==='earthquake'?(q[0].includes('Magnitude')?'規模 ':'震度 '):''}${withUnit(val(q[0]),q[2])}`);return[b.join('／'),val(_wxNotifyKey(a.id))!==false?'會通知':'只有橫幅',w&&a.win?`${w} 個時段`:''].filter(Boolean).join('　')}
function wxAlertsTabHtml(){
  const c=_wxA(),on=c.master!==false,nt=c.notifyEnabled!==false,qs=+val('quietStart'),qe=+val('quietEnd'),len=((qe-qs+24)%24),ang=h=>(h/24*360-90)*Math.PI/180,P=(h,r)=>`${(60+Math.cos(ang(h))*r).toFixed(2)} ${(60+Math.sin(ang(h))*r).toFixed(2)}`,hrs=Array.from({length:24},(_,h)=>[h,two(h)+':00']);
  return `<div class="masters"><div class="${on?'on':''}">${obj('shield',64)}<p><strong>警報</strong><small>${on?'開啟中':'全部關閉，不顯示也不通知'}</small></p>${toggle(on,'wxMaster','master','警報總開關')}</div><div class="${on&&nt?'on':''}">${obj('bell',64)}<p><strong>手機通知</strong><small>${nt?'開啟中':'只在班表裡顯示橫幅'}</small></p>${toggle(nt,'wxNotify','notifyEnabled','通知總開關')}</div></div><p class="note">這裡是全部人的上限；每個人還可以在自己的手機上再關掉。</p>
  <div class="alerts${on?'':' dim'}">${A.map(a=>{const y=c[a.id]!==false,o=openAl.has(a.id),nk=_wxNotifyKey(a.id),ny=c[nk]!==false;return `<article class="card al${y?' on':''}${o?' open':''}"><div class="h"><button type="button" data-do="alOpen" data-v="${a.id}" aria-expanded="${o}">${obj(a.i,48)}<span><strong>${a.t}</strong><small>${y?wxSum(a):'已關閉'}</small></span>${ico('down',18)}</button>${toggle(y,'wxFlip',a.id,a.t+'警報')}</div>${o?`<div class="b"><p class="mute">${a.d}</p>${(a.thr||[]).map(dial).join('')}${a.ty?`<label>強度<select class="inp" id="wx_typhoonMinIntensity" data-on="tyInt">${opts(INT,val('typhoonMinIntensity'))}</select></label><div class="opt"><span>氣象署發布警報時，不管距離和強度都通知</span>${toggle(c.typhoonAlertOnNotice!==false,'wxNotice','typhoonAlertOnNotice','發布警報時一律通知')}</div>`:''}${a.note?`<p class="mute">${a.note}</p>`:''}<div class="opt"><span>跳手機通知${nt?'':'（總開關關著）'}</span>${toggle(ny,'wxFlipN',a.id,a.t+'通知')}</div>${a.win?winHtml(a):''}</div>`:''}</article>`}).join('')}</div>
  <section class="card quiet"><h3>晚上不要吵</h3><div class="clock"><svg viewBox="0 0 120 120" role="img" aria-label="靜音 ${two(qs)}:00 到 ${two(qe)}:00"><circle cx="60" cy="60" r="46"/>${len?`<path d="M${P(qs,46)}A46 46 0 ${len>12?1:0} 1 ${P(qe,46)}"/>`:''}${[0,6,12,18].map(h=>`<text x="${(60+Math.cos(ang(h))*32).toFixed(1)}" y="${(60+Math.sin(ang(h))*32+3.4).toFixed(1)}">${h}</text>`).join('')}</svg><p><strong>${len?`靜音 ${len} 小時`:'沒有靜音'}</strong><span><select id="wx_qs" data-on="qs" aria-label="靜音開始">${opts(hrs,qs)}</select> 到 <select id="wx_qe" data-on="qe" aria-label="靜音結束">${opts(hrs,qe)}</select></span></p></div><div class="opt"><span>颱風、雷雨、豪雨、地震照樣通知</span>${toggle(c.quietIgnoreCritical!==false,'wxQuiet','quietIgnoreCritical','重大警報不受靜音影響')}</div>${dial(['cooldownHours','同一種警報隔多久再通知','小時',1,24,1])}</section>
  <p class="note">颱風、地震資料來自中央氣象署，經由固定的轉接服務取得，不用在這裡設定。iPhone 要先把班表「加入主畫面」並從主畫面開啟，才收得到通知。</p>${btn('wxReset','全部恢復預設','wide')}`;
}

/* ── 確認視窗：說清楚會影響誰 ── */
function ask(o){return new Promise(done=>{
  const d=$('ask');d.innerHTML=`<div class="in"><h2>${esc(o.title)}</h2><p>${o.body||''}</p>${o.check?`<label class="chk"><input type="checkbox" id="askCheck">${o.check}</label>`:''}<div class="acts"><button type="button" class="btn" value="0">取消</button><button type="button" class="btn ${o.danger?'red':'main'}" value="1"${o.check?' disabled':''}>${esc(o.ok||'確定')}</button></div></div>`;
  const end=v=>{d.onclick=d.onclose=d.oncancel=null;if(d.open)d.close();done(v)};
  d.onclick=e=>{if(e.target.id==='askCheck'){d.querySelector('[value="1"]').disabled=!e.target.checked;return}const b=e.target.closest('button');if(b)end(b.value==='1');else if(e.target===d)end(false)};d.onclose=()=>end(false);d.showModal();d.querySelector('[value="0"]').focus()})}

/* ── 操作 ── */
const goUsers=f=>{userF=f;unitSel='';setTab('users')};
const DO={
  tab:v=>{if(v!=='units'&&v!=='users')unitSel='';if(v==='users'&&activeTab!=='units')unitSel='';userF='';setTab(v)},login,logout(){closeSheet();logout()},reload(){closeSheet();for(const k in LEAVES_BY_MONTH)delete LEAVES_BY_MONTH[k];const ym=leavesYM;loadAll().then(()=>{if(activeTab==='leaves'&&ym)loadLeavesData(ym)})},reloadUsers(){loadUsers();render()},
  account(){sheetId='';$('sheet').innerHTML=`<div class="in">${accountHtml()}</div>`;$('sheet').showModal()},closeSheet,theme(){const v=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=v;try{localStorage.setItem('_appearance',v)}catch(e){}closeSheet();render()},
  day:setDay,dayStep:v=>setDay(R.shiftDays(dayKey,+v)),toShift,unitF:v=>{unitF=v;render()},person:openPerson,retryLeaves(){ensureLeaves(dayKey.slice(0,7),true);render()},fix:goUsers,
  ym:v=>{leaveDay=0;changeLeavesMonth(+v)},ymReload(){loadLeavesData(leavesYM)},lvUnit:v=>setLeavesUnitFilter(v),lvType:v=>setLeavesTypeFilter(v),leaveDay:v=>pickDay(+v||leaveDay),leavePeak:v=>{if(leaveDay!==+v)pickDay(+v)},
  rotSel:v=>{rotSel=v;render();if(scrollY>120)scrollTo({top:0,behavior:G.calm?.()?'auto':'smooth'})},rotNew(){rotNew=true;render();scrollTo(0,0)},rotCancel(){rotNew=false;render()},dfAdd:v=>{if(draft.cycle.length>=60)return toast('一輪最多 60 天','err');draft.cycle.push(v);dfSync()},dfUndo(){draft.cycle.pop();dfSync()},dfSet:v=>{draft.cycle=[...v];dfSync()},
  async addRot(){const id=draft.id.trim();if(await addRot()){draft={cycle:[],id:'',name:'',nameId:'',hours:'12',own:{}};rotNew=false;rotSel=id;render()}},delRot,addUnit,delUnit,unitSel:selUnit,unitUsers:v=>{userF='';userSearch='';unitSel=v;setTab('users')},userUnit:v=>{unitSel=v;render()},userF:v=>{userF=v;render()},
  async addLT(){if(await addLT()){ltDraft={name:'',nameId:'',step:'1',ot:'4',color:'#2f8fe0'};render()}},delLT,ltColor:v=>{ltDraft.color=v;render()},async addAdmin(){if(await addAdmin())for(const k of['newAdEmail','newAdName'])if($(k))$(k).value=''},delAdmin,
  async saveLock(v){if(await saveUserLock(v))closeSheet()},async resetPos(v){await resetUserPos(v)},async delUser(v){if(await deleteUser(v))closeSheet()},toggleFx:toggleVisualFx,
  wxMaster:wxToggleMaster,wxNotify:wxToggleNotifyMaster,wxFlip:wxToggle,wxFlipN:wxToggleNotify,wxNotice:wxToggleNoticeOverride,wxQuiet:wxToggleQuietCritical,alOpen:v=>{openAl.has(v)?openAl.delete(v):openAl.add(v);render()},winAdd:wxAddWindow,winDel:v=>{const[a,i]=v.split('|');wxDelWindow(a,+i)},wxReset:wxResetDefaults,
  thrStep:v=>{const[k,s]=v.split('|'),e=$('wx_'+k),st=+e.step;thr(e,+(+val(k)+s*st).toFixed(2))},
  back(_,e){try{const f=new URL(document.referrer),r=new URL('../',location.href);if(f.origin===r.origin&&(f.pathname===r.pathname||f.pathname===r.pathname+'index.html')&&history.length>1){e.preventDefault();history.back()}}catch(x){}}
};
function thr(e,v){const k=e.dataset.k,q=wxSetThr(k,v,+e.min,+e.max);e.value=q;thrShow(e,q);const al=e.closest('.al'),a=al&&A.find(x=>x.t===al.querySelector('strong').textContent);if(a)al.querySelector('.h small').textContent=wxSum(a)}
const thrShow=(e,v)=>{$('out_'+e.dataset.k).innerHTML=e.dataset.z&&+v===0?e.dataset.z:`<b>${v}</b>${e.dataset.u}`;e.style.setProperty('--p',Math.max(0,Math.min(100,(v-e.min)/(e.max-e.min)*100))+'%')};
const ON={
  lvFind:e=>setLeavesNameSearch(e.value),usFind:e=>setUserSearch(e.value),
  dfName:e=>{draft.name=e.value;draft.own.name=!!e.value},dfNameId:e=>{draft.nameId=e.value;draft.own.nameId=!!e.value},dfId:e=>{draft.id=e.value;draft.own.id=!!e.value},dfHours:e=>{draft.hours=e.value},
  ltName:e=>{ltDraft.name=e.value;ltP()},ltNameId:e=>{ltDraft.nameId=e.value;ltP()},ltStep:e=>{ltDraft.step=e.value;ltP()},ltOt:e=>{ltDraft.ot=e.value},ltColorIn:e=>{ltDraft.color=e.value;ltP()},
  thr:(e,t)=>t==='input'?thrShow(e,e.value):thr(e,e.value),tyInt:e=>wxSetStr('typhoonMinIntensity',e.value),qs:(e,t)=>{if(t==='change'){wxSetThr('quietStart',e.value,0,23);render()}},qe:(e,t)=>{if(t==='change'){wxSetThr('quietEnd',e.value,0,23);render()}},
  win:(e,t)=>{if(t!=='change')return;const[id,i,f,p]=e.dataset.v.split('|'),w=((_wxA().timeWindows||{})[id]||[])[+i];if(!w)return;const[h,m]=w[f].split(':');wxUpdWindow(id,+i,f,p==='h'?`${e.value}:${m}`:`${h}:${e.value}`);render()}
};
const ltP=()=>{const p=$('ltPrev');if(p)p.innerHTML=ticket(ltDraft,false)};
if(document.addEventListener){
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-do]');if(b&&!b.disabled){const f=DO[b.dataset.do];if(f)f(b.dataset.v,e);return}if(e.target===$('sheet'))closeSheet()});
  for(const t of['input','change'])document.addEventListener(t,e=>{const f=e.target.dataset&&ON[e.target.dataset.on];if(f)f(e.target,t)});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.dataset&&e.target.dataset.enter)DO[e.target.dataset.enter]()});
  $('sheet').addEventListener('close',()=>{sheetId='';picked='';G.wake&&G.wake()});
  // 過了半夜或切回來時，「今天」要跟著換
  let seen=todayKey();const roll=()=>{if(document.hidden||!user)return;const t=todayKey();if(t!==seen){if(dayKey===seen)dayKey=t;seen=t;render()}else if(activeTab==='today'&&$('tdHead')&&dayKey===t)$('tdHead').innerHTML=headHtml()};setInterval(roll,60000);document.addEventListener('visibilitychange',roll);
}
Object.assign(root,{render,setTab,ask,tabBodyHtml,_renderLeavesList,_adminLeaveLabel,_adminLeaveRange,setUserSearch,setLeavesNameSearch,openPerson});
startAdmin();
})(window);
