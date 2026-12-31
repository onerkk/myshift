/* My Shift 480 — 今天頁的日行軌跡。
   一條線就是今天太陽（和夜裡地平線下）真正的高度，依你的位置計算；班次是線上發亮的一段，日出日落標在它穿過地平線的地方。
   拖著太陽走，後面的實景跟著變成那一刻的天色與預報天氣；放開幾秒後回到現在。只讀 wxData，不發任何請求。 */
(function(root){
'use strict';
const H=36e5,DAY=864e5,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,two=n=>String(n).padStart(2,'0');
const TONE={'早':[122,240,196],'中':[255,196,112],'晚':[196,178,255],'休':[186,220,255]};
/* 畫哪一段時間：整個日曆天放得下就畫整天；跨夜的班就把夜裡放中間，一定看得到現在和整個班 */
function plan(now,start,end){
  const day=new Date(now).setHours(0,0,0,0);if(!(end>start))return[day,day+DAY];
  const lo=Math.min(now-H/2,start-H),hi=Math.max(now+H/2,end+H);if(lo>=day&&hi<=day+DAY)return[day,day+DAY];
  const a=day+Math.floor((lo-day)/(3*H))*3*H,b=Math.max(a+DAY,day+Math.ceil((hi-day)/(3*H))*3*H);return[a,b];
}
/* 太陽穿過地平線（含大氣折射與半徑，−0.83 度）的時刻 */
function crossings(t0,t1,elev){
  const o=[];let p=elev(t0)+.83;for(let t=t0+6e5;t<=t1;t+=6e5){const q=elev(t)+.83;if(p<0!==q<0){let a=t-6e5,b=t;for(let i=0;i<14;i++){const m=(a+b)/2;(elev(m)+.83<0)===(p<0)?a=m:b=m}o.push({ms:Math.round((a+b)/2),rise:p<0})}p=q}return o;
}
root.MyShiftArc={plan,crossings};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;
const zh=()=>typeof lang==='undefined'||lang==='zh',calm=()=>root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still');
const place=()=>typeof wxData!=='undefined'&&wxData&&wxData.lat!=null&&Number.isFinite(+wxData.lat)?[+wxData.lat,+wxData.lon]:[23.7,121];
const elev=ms=>{const[la,lo]=place(),s=typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,la,lo):null;return s?s.elevation:Math.sin((new Date(ms).getHours()+new Date(ms).getMinutes()/60-6)/12*Math.PI)*50};
let el=null,cv=null,c=null,W=0,Ht=0,dpr=1,t0=0,t1=1,hi=40,lo=40,sel=null,target=null,home=false,raf=0,timer=0,bg=null,key='',told=0,marks=[],ends=[];
const PADX=22,TOP=36,sunPic=new Image();sunPic.decoding='async';let sunOk=false;sunPic.onload=()=>{sunOk=true;again()};
const horizon=()=>Math.round(Ht*.72),X=ms=>PADX+(ms-t0)/(t1-t0)*(W-2*PADX),MS=x=>t0+clamp((x-PADX)/(W-2*PADX),0,1)*(t1-t0);
/* 高度取正弦：太陽一天的起落就是一條平滑的弧（直接用角度，冬夜的最低點會變成尖角） */
const up=e=>Math.sin(e*Math.PI/180),Y=e=>{const B=horizon(),v=up(e);return v>=0?B-v/hi*(B-TOP):B-v/lo*(Ht-B-13)};
const again=()=>{if(el&&el.isConnected&&setup()){draw();kick()}};
function text(g,s,x,y,o={}){g.font=`${o.w||600} ${o.s||12}px "MS Num","Noto Sans TC",system-ui,sans-serif`;g.textAlign=o.a||'center';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='rgba(6,14,30,.45)';g.strokeText(s,x,y);g.fillStyle=o.c||'#fff';g.fillText(s,x,y)}
function trace(g,a,b,step=6e5){g.beginPath();for(let t=a;;t+=step){const q=Math.min(t,b);g[t===a?'moveTo':'lineTo'](X(q),Y(elev(q)));if(q>=b)break}}
function setup(){
  const r=el.getBoundingClientRect();W=r.width;Ht=r.height;if(W<80||Ht<60)return false;dpr=Math.min(3,root.devicePixelRatio||1);
  const w=Math.round(W*dpr),h=Math.round(Ht*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const d=el.dataset,start=+d.start||0,end=+d.end||0,reg=+d.reg||0,now=Date.now();[t0,t1]=plan(now,start,end);
  let a=0,b=0;for(let t=t0;t<=t1;t+=H/2){const e=up(elev(t));a=Math.max(a,e);b=Math.max(b,-e)}hi=Math.max(.45,a);lo=Math.max(.5,b);
  bg=document.createElement('canvas');bg.width=w;bg.height=h;const g=bg.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const B=horizon(),tone=TONE[d.shift]||TONE['休'],rgb=(k=1)=>`rgba(${tone.join()},${k})`;
  // 白天那一塊的光
  g.save();g.beginPath();g.rect(0,0,W,B);g.clip();trace(g,t0,t1);g.lineTo(X(t1),B);g.lineTo(X(t0),B);g.closePath();const f=g.createLinearGradient(0,TOP,0,B);f.addColorStop(0,'rgba(255,226,166,.20)');f.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=f;g.fill();g.restore();
  // 地平線：兩端淡掉
  const hl=g.createLinearGradient(0,0,W,0);[[0,0],[.10,.55],[.9,.55],[1,0]].forEach(([p,k])=>hl.addColorStop(p,`rgba(255,255,255,${k})`));g.fillStyle=hl;g.fillRect(0,B-.5,W,1);
  // 每小時一個小刻度，三小時一個長的
  for(let t=t0;t<=t1;t+=H){const n=new Date(t).getHours(),x=X(t),big=n%3===0;g.fillStyle=`rgba(255,255,255,${big?.7:.32})`;g.fillRect(x-.5,B,1,big?6:3.5)}
  // 太陽的高度：地平線上是實線，底下是虛線
  g.lineCap='round';g.lineJoin='round';g.save();g.beginPath();g.rect(0,0,W,B);g.clip();trace(g,t0,t1);g.lineWidth=1.6;g.strokeStyle='rgba(255,240,212,.86)';g.shadowColor='rgba(255,206,120,.75)';g.shadowBlur=7*dpr;g.stroke();g.restore();
  g.save();g.beginPath();g.rect(0,B,W,Ht-B);g.clip();trace(g,t0,t1);g.setLineDash([1.5,5]);g.lineWidth=1.6;g.strokeStyle='rgba(206,220,255,.62)';g.stroke();g.restore();
  // 班次
  const taken=[];if(end>start){
    const a1=Math.max(t0,start),b1=Math.min(t1,end),r1=Math.min(b1,reg||b1);g.save();trace(g,a1,b1);g.lineWidth=11;g.strokeStyle=rgb(.24);g.shadowColor=rgb(.9);g.shadowBlur=14*dpr;g.stroke();g.restore();
    trace(g,a1,r1);g.lineWidth=5;g.strokeStyle=rgb(1);g.stroke();if(r1<b1){g.save();trace(g,r1,b1);g.lineCap='butt';g.setLineDash([4,3.5]);g.lineWidth=5;g.strokeStyle=rgb(1);g.stroke();g.restore()}
    if(now>a1){g.save();trace(g,a1,Math.min(now,b1));g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.95)';g.stroke();g.restore()}
    for(const t of[a1,b1]){const x=X(t),y=Y(elev(t));g.beginPath();g.arc(x,y,4.6,0,7);g.fillStyle='#fff';g.fill();g.beginPath();g.arc(x,y,2.4,0,7);g.fillStyle=rgb(1);g.fill();
      const q=new Date(t),s=two(q.getHours())+':'+two(q.getMinutes()),up=y<B-4,x1=clamp(x,24,W-24),y1=up?y-11:Math.max(B-10,y-12);text(g,s,x1,y1,{w:750,s:13.5});taken.push([x1,y1])}
  }
  // 日出日落的小點先畫，字留到 draw()：太陽剛好在那裡時就讓開
  marks=crossings(t0,t1,elev).map(k=>{const x=X(k.ms),q=new Date(k.ms),w=zh()?64:80,s_=k.rise?1:-1,mid=x+s_*(w/2+2);g.beginPath();g.arc(x,B,2.6,0,7);g.fillStyle='#ffd9a0';g.fill();
    return mid-w/2<4||mid+w/2>W-4||taken.some(([a,b])=>Math.abs(a-mid)<w/2+20&&Math.abs(b-B-20)<15)?null:{x:x+s_*3,mid,w,y:B+20,a:k.rise?'left':'right',at:x,rise:k.rise,h:two(q.getHours())+':'+two(q.getMinutes()),s:(zh()?(k.rise?'日出 ':'日落 '):(k.rise?'Terbit ':'Terbenam '))+two(q.getHours())+':'+two(q.getMinutes())}}).filter(Boolean);
  // 冬天白天短、螢幕又窄時，兩個標示會疊在一起：改成只寫箭頭和時刻
  if(marks.some((a,i)=>marks.some((b,j)=>j>i&&Math.abs(a.mid-b.mid)<(a.w+b.w)/2+3)))marks.forEach(k=>{k.w=50;k.s=(k.rise?'↑ ':'↓ ')+k.h;k.mid=k.at+(k.rise?1:-1)*28});
  ends=taken;key=[start,end,d.shift,W,Ht,Math.floor(now/6e4),place().join()].join('|');return true;
}
function draw(){
  if(!bg)return;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.drawImage(bg,0,0);c.setTransform(dpr,0,0,dpr,0,0);
  const ms=clamp(sel??Date.now(),t0,t1),e=elev(ms),x=X(ms),y=Y(e),day=e>-3,B=horizon();
  for(const k of marks)if(Math.abs(k.mid-x)>k.w/2+20||y<B-24)text(c,k.s,k.x,k.y,{s:12,w:600,a:k.a,c:'rgba(255,226,182,.98)'}); // 字寫在白天那一側，夜裡的月亮不會壓到
  const l=c.createLinearGradient(0,Math.min(y,B),0,Math.max(y,B));l.addColorStop(0,'rgba(255,255,255,.75)');l.addColorStop(1,'rgba(255,255,255,.12)');c.fillStyle=l;c.fillRect(x-.5,Math.min(y,B),1,Math.abs(B-y));
  orb(c,x,y,ms,day);
}
/* 太陽或月亮本體：c 用 CSS 像素 */
function orb(c,x,y,ms,day){
  const R=day?36:28,g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,day?'rgba(255,226,150,.85)':'rgba(210,222,255,.60)');g.addColorStop(.35,day?'rgba(255,200,100,.34)':'rgba(180,198,255,.22)');g.addColorStop(1,'rgba(255,200,100,0)');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2);
  if(day){if(sunOk)c.drawImage(sunPic,x-23,y-23,46,46);else{c.fillStyle='#fff1c2';c.beginPath();c.arc(x,y,12,0,7);c.fill()}}
  else{const Q=root.MyShiftHeaven,[la,lo_]=place(),m=Q&&Q.face?Q.face(ms,la,lo_,Math.round(26*dpr)):null;c.fillStyle='rgba(12,22,44,.9)';c.beginPath();c.arc(x,y,13.5,0,7);c.fill();if(m&&m.canvas)c.drawImage(m.canvas,x-13,y-13,26,26);else{c.fillStyle='rgba(226,235,252,.92)';c.beginPath();c.arc(x,y,12.5,0,7);c.fill()}c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.beginPath();c.arc(x,y,13.5,0,7);c.stroke()}
}
/* 那一刻的讀數，和背後的天色 */
function tell(){
  const r=el.parentNode&&el.parentNode.querySelector('.r-read'),O=root.MyShiftOrrery;if(sel===null){if(!told)return;told=0;r&&r.classList.remove('on');O&&O.preview&&O.preview(null);el.setAttribute('aria-valuetext',zh()?'現在':'Sekarang');el.setAttribute('aria-valuenow',Math.round((Date.now()-t0)/H));return}
  const m=Math.round(sel/6e5);if(m===told)return;told=m;const d=new Date(m*6e5),s=root.MyShiftV4&&MyShiftV4.scrubText?MyShiftV4.scrubText(d):two(d.getHours())+':'+two(d.getMinutes());if(r){r.textContent=s;r.classList.add('on')}
  el.setAttribute('aria-valuetext',s);el.setAttribute('aria-valuenow',Math.round((d-t0)/H));O&&O.preview&&O.preview(d);
}
function loop(){
  raf=0;if(!el||!el.isConnected||target===null)return;const cur=sel??Date.now(),n=cur+(target-cur)*.22;if(Math.abs(target-n)<6e4){sel=home?null:target;target=null}else sel=n;tell();draw();if(target!==null)raf=requestAnimationFrame(loop);
}
const kick=()=>{if(!raf&&target!==null)raf=requestAnimationFrame(loop)};
function go(ms,back){clearTimeout(timer);home=!!back;target=clamp(ms,t0,t1);if(calm()){sel=home?null:target;target=null;tell();draw()}else kick();if(!back)timer=setTimeout(()=>go(Date.now(),true),7000)}
function attach(){
  const n=document.querySelector('[data-arc]');if(n===el&&(!n||n.contains(cv)))return;const was=sel;el=n;if(!n){clearTimeout(timer);if(was!==null||told){sel=null;told=0;root.MyShiftOrrery&&MyShiftOrrery.preview&&MyShiftOrrery.preview(null)}return}
  if(!cv){cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');c=cv.getContext('2d');sunPic.src=(root.UI3D&&UI3D.big?UI3D.big('sun'):'./images/ui3d/big/sun.webp');if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('600 12px "MS Num"'),document.fonts.load('750 14px "MS Num"')]).then(again).catch(()=>{})}
  el.prepend(cv);sel=was;told=0;if(!setup())return;tell();draw();
  const Q=root.MyShiftHeaven;if(Q&&Q.face)Q.face(Date.now(),...place(),Math.round(26*dpr)); // 先把月面載好，拖到夜裡才不會先出現一個空的圓
  let on=false;const mv=e=>{if(!on)return;clearTimeout(timer);sel=MS(e.clientX-el.getBoundingClientRect().left);target=null;tell();draw()},up=()=>{if(!on)return;on=false;el.classList.remove('held');timer=setTimeout(()=>go(Date.now(),true),5200)};
  el.onpointerdown=e=>{on=true;el.classList.add('held');try{el.setPointerCapture(e.pointerId)}catch(_){}mv(e)};el.onpointermove=mv;el.onpointerup=up;el.onpointercancel=()=>{if(on){on=false;el.classList.remove('held');go(Date.now(),true)}}; // 手指其實是要捲頁：回到現在
  el.onkeydown=e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(k){e.preventDefault();go((target??sel??Date.now())+k*H)}else if(e.key==='Home'||e.key==='Escape'){e.preventDefault();go(Date.now(),true)}};
}
/* 雨和落葉要避開的地方：太陽、時刻、日出日落（視窗座標） */
function boxes(){
  if(!el||!el.isConnected||!bg)return[];const r=el.getBoundingClientRect(),q=(x,y,w,h)=>({left:r.left+x,top:r.top+y,width:w,height:h}),ms=clamp(sel??Date.now(),t0,t1);
  return[q(X(ms)-16,Y(elev(ms))-16,32,32),...marks.map(k=>q(k.mid-k.w/2,k.y-13,k.w,17)),...ends.map(([x,y])=>q(x-20,y-13,40,17))];
}
/* 開場用（v4/opening.js）：從這一天太陽上一次穿過地平線（或圖的左端）走到現在的路，和到了之後要停的那顆太陽或月亮。圖還沒載好就回 null */
function film(){
  if(!el||!el.isConnected||!bg||!W)return null;const now=clamp(Date.now(),t0,t1),e=elev(now),day=e>-3;if(day&&!sunOk)return null;
  const from=crossings(t0,now,elev).reduce((a,k)=>Math.max(a,k.ms),t0),pts=[],n=30;for(let i=0;i<=n;i++){const t=mix(from,now,i/n);pts.push([X(t),Y(elev(t))])}
  const q=document.createElement('canvas');q.width=q.height=Math.round(92*dpr);const g=q.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);orb(g,46,46,now,day);
  return{rect:el.getBoundingClientRect(),bg,live:cv,pts,orb:q,W,H:Ht};
}
Object.assign(root.MyShiftArc,{attach,boxes,film,go:ms=>go(ms),home:()=>go(Date.now(),true),state:()=>({t0,t1,sel,W,H:Ht,key})});
const app=document.getElementById('app');if(app&&root.MutationObserver)new MutationObserver(attach).observe(app,{childList:true,subtree:true});
root.addEventListener('resize',again);document.addEventListener('myshift:moon',again);attach();
})(typeof window!=='undefined'?window:globalThis);
