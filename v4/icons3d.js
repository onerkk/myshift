/* My Shift 478 · set of real objects.
   The sun and the moon are NASA's photographs, clouds are cut out of photographed skies, the typhoon was
   taken from space, and the things around them are scanned or measured objects under one studio light
   (scripts/ui3d, sources in images/ui3d/ATTRIBUTION.md). They are packed into images/ui3d/atlas.webp; the four
   shift emblems also have a 32-step turntable so they can follow a finger, the phone's tilt or an idle sway,
   and the sky has large pictures of its own. Decorative only: the text next to an icon carries the meaning. */
(function(root){
'use strict';
const NAMES=['sun','sunset','moon','mug','meeting','health','pay','trophy','annual','sick','personal','noot','leave','book','trip','typhoon','note','lantern','swap','people','tree','gift','firework','packet','tangyuan','zongzi','mooncake','pumpkin','flower','love','flag','plane','chart','search','lunar','cal','bell','gear','compass','wallet','grid','pin','umbrella','shield','user','wpartd','wpartn','wcloud','wdrizzle','wrain','wheavy','wstorm','wfog','wsnow','wcold','whail','wind','wheat','quake','wave','drop'];
const V='478'; // the style sheets ask for the same version of the pictures
const COLS=10,at=new Map(NAMES.map((n,i)=>[n,[i%COLS,Math.floor(i/COLS)]]));
// Drawn larger than a cell of the sheet can carry, the sky comes from a picture of its own.
const LARGE=new Set(['sun','moon','typhoon','wpartd','wpartn','wcloud','wdrizzle','wrain','wheavy','wstorm','wfog','wsnow','whail']);
const here=typeof document!=='undefined'&&document.currentScript&&document.currentScript.src||'',ROOT=here.replace(/v4\/icons3d\.js.*$/,'');
const big=name=>LARGE.has(name)?`${ROOT}images/ui3d/big/${name}.webp?v=${V}`:'';
function icon(name,size=24,cls=''){
  const p=at.get(name)||at.get('note');
  if(size>=84&&LARGE.has(name))return `<i class="i3 large${cls?' '+cls:''}" style="--is:${size}px;--big:url(${big(name)})" aria-hidden="true"></i>`;
  return `<i class="i3${cls?' '+cls:''}" style="--is:${size}px;--c:${p[0]};--r:${p[1]}" aria-hidden="true"></i>`;
}
const SHIFT={'早':'sun','中':'sunset','晚':'moon','休':'mug'};
const EVENT={meeting:'meeting',health:'health',class:'book',biztrip:'trip',pay:'pay',bonus:'trophy',annualL:'annual',custom:'note',typhoon:'typhoon','own-overtime':'noot'};
function leaveIcon(type,name=''){
  if(type==='annual'||/特休|Tahunan/i.test(name))return 'annual';
  if(type==='sick'||/病|Sakit/i.test(name))return 'sick';
  if(type==='personal'||/事假|Pribadi/i.test(name))return 'personal';
  if(type==='official'||/公假|Dinas/i.test(name))return 'trip';
  if(type==='marriage'||/婚|Nikah/i.test(name))return 'love';
  if(type==='comp'||/補休|Kompensasi/i.test(name))return 'mug';
  return 'leave';
}
const eventIcon=e=>EVENT[e.id]||(String(e.id).startsWith('own-')?leaveIcon(String(e.id).slice(4),e.name||e.label||''):'note');
const FEST=[[/平安夜|Malam Natal/,'tree'],[/聖誕|行憲|Hari Natal/,'gift'],[/元旦|開國|跨年|Tahun Baru(?! Imlek)/,'firework'],[/除夕|小年夜|春節|Imlek/,'packet'],[/元宵|Cap Go|冬至|Dongzhi/,'tangyuan'],[/端午|Peh Cun/,'zongzi'],[/中秋|Kue Bulan/,'mooncake'],[/萬聖|Halloween/,'pumpkin'],[/母親|婦女|清明|地球|Ibu|Perempuan|Qingming|Bumi/,'flower'],[/情人|父親|Valentine|White Day|Ayah|Qixi/,'love'],[/教師|Guru/,'book'],[/兒童|愚人|Anak|Mop/,'gift'],[/勞動|國慶|光復|和平|紀念|Buruh|Nasional|Retrosesi|Perdamaian|Kemerdekaan|Pancasila/,'flag']];
const holidayIcon=name=>(FEST.find(([re])=>re.test(name||''))||[0,'lantern'])[1];
function weatherIcon(code,night=false){
  const c=code===null||code===undefined||code===''?NaN:Number(code);
  if(!Number.isFinite(c))return 'wcloud';
  if(c===0)return night?'moon':'sun';
  if(c<=2)return night?'wpartn':'wpartd';
  if(c===3)return 'wcloud';
  if(c===45||c===48)return 'wfog';
  if(c>=51&&c<=55)return 'wdrizzle';
  if(c===65||c===67||c===82)return 'wheavy';
  if((c>=71&&c<=77)||c===85||c===86||c===68)return 'wsnow';
  if(c===96||c===99)return 'whail';
  if(c>=95)return 'wstorm';
  return 'wrain';
}
/* Night is decided from the sun's height at the chosen place. Without a place, fall back to the clock. */
function nightAt(ms,data){
  const d=data===undefined?(typeof wxData!=='undefined'?wxData:null):data;
  const sun=d&&typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,d.lat,d.lon):null;
  if(sun)return sun.elevation<-1;
  const h=new Date(ms).getHours();return h<6||h>=18;
}
const spin=(name,cls='')=>`<span class="spin3${cls?' '+cls:''}" data-spin="${at.has(name)?name:'mug'}" aria-hidden="true"><i></i></span>`;
root.UI3D={V,big,names:NAMES,icon,spin,shift:s=>SHIFT[s]||'cal',event:eventIcon,leave:leaveIcon,holiday:holidayIcon,weather:weatherIcon,nightAt};

// Existing callers of the two weather drawings receive the modelled objects instead.
root.studioWeatherIcon=(code,size=34,night)=>icon(weatherIcon(code,night===true),Math.round(size*1.3));
root.studioWeatherSculpture=code=>`<span class="sky-sculpture i3-stage">${icon(weatherIcon(code,nightAt(Date.now())),58)}</span>`;

const ALERT={typhoon:'typhoon',storm:'wstorm',thunder:'wstorm',heavyrain:'wheavy',rain:'wrain',strongwind:'wind',gust:'wind',wind:'wind',heat:'wheat',cold:'wcold',fog:'wfog',earthquake:'quake',quake:'quake',tide:'wave',surge:'wave',hail:'whail'};
root.studioAlertVisual=id=>{const k=String(id||'').toLowerCase(),hit=Object.keys(ALERT).find(n=>k.includes(n));return icon(hit?ALERT[hit]:'shield',50)};

if(typeof document==='undefined'||!document.body||typeof requestAnimationFrame!=='function'||!document.querySelectorAll||typeof matchMedia!=='function')return;
/* Turntable driver. One loop for all emblems; it stops when none is on screen. */
const calm=matchMedia('(prefers-reduced-motion: reduce)'),state=new WeakMap();
const tilt={x:0,tx:0};let raf=0,last=0;
const still=()=>calm.matches||document.documentElement.classList.contains('ui-still');
function face(el,deg){
  const n=Math.max(0,Math.min(31,Math.round((deg+40)/80*31))),s=state.get(el)||{};
  if(s.n===n)return;s.n=n;state.set(el,s);
  const i=el.firstElementChild;if(i)i.style.backgroundPosition=`${n%8/7*100}% ${Math.floor(n/8)/3*100}%`;
}
function loop(ts){
  raf=0;
  if(document.hidden)return;
  const els=[...document.querySelectorAll('.spin3')].filter(el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width});
  if(!els.length)return;
  if(still()||ts-last>=32){ // 靜止模式只畫一次，不能被節流跳過
    last=ts;tilt.x+=(tilt.tx-tilt.x)*.12;
    for(const el of els){
      const s=state.get(el)||{};state.set(el,s);
      if(s.drag!==undefined){face(el,s.drag);continue}
      if(s.kick){s.kick*=.93;if(Math.abs(s.kick)<.4)s.kick=0}
      face(el,still()?-14:(s.kick||0)*Math.cos(ts/90)+tilt.x*22+Math.sin(ts/1750)*17-7);
    }
  }
  if(!still())raf=requestAnimationFrame(loop);
}
const wake=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(loop)};
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest?.('.spin3');if(!el)return;
  const s=state.get(el)||{};state.set(el,s);const x0=e.clientX,base=((s.n??15)/31*80)-40;s.drag=base;
  const move=ev=>{s.drag=Math.max(-40,Math.min(40,base+(ev.clientX-x0)*.75));wake()};
  const up=()=>{s.kick=Math.max(-26,Math.min(26,(s.drag-base)*.7));s.drag=undefined;removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);wake()};
  addEventListener('pointermove',move,{passive:true});addEventListener('pointerup',up);addEventListener('pointercancel',up);
},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma!=null)tilt.tx=Math.max(-1,Math.min(1,e.gamma/32))},{passive:true});
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')tilt.tx=e.clientX/innerWidth*2-1},{passive:true});
document.addEventListener('visibilitychange',wake);addEventListener('scroll',wake,{passive:true,capture:true});
const app=document.getElementById('app');
if(app&&root.MutationObserver)new MutationObserver(wake).observe(app,{childList:true,subtree:true});
root.UI3D.kick=el=>{if(!el)return;const s=state.get(el)||{};s.kick=30;state.set(el,s);wake()};
wake();
})(typeof window!=='undefined'?window:globalThis);
