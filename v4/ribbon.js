/* My Shift 442 — 天氣頁的「24 小時天色帶」。
   一條橫軸＝接下來 24 小時：天色依當地太陽高度、雲依雲量、雨絲與水位依降雨機率、曲線是氣溫、底部亮帶是你的上班時段。
   手指拖到哪一小時，上方的大數字、立體圖示和整頁背景就跟著變成那一小時；放開後回到現在。只讀 wxData，不發任何請求。 */
(function(root){
'use strict';
const H=36e5,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,two=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
const calm=()=>root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still');
function onShift(ms){const d=new Date(ms);for(let k=-1;k<=0;k++){const b=new Date(d.getFullYear(),d.getMonth(),d.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());if(r.isWork){const s=b.getTime()+r.startMinute*6e4;if(ms>=s&&ms<s+r.shiftHours*H)return r.shift||gs(b.getFullYear(),b.getMonth()+1,b.getDate())}}return ''}
/* 供測試與繪圖共用：把逐時預報整理成點，缺值保持 null，不補零 */
function points(d,now=Date.now()){
  if(!d||!Array.isArray(d.hTime))return[];const from=new Date(now).setMinutes(0,0,0),o=[];
  d.hTime.forEach((t,i)=>{const ms=Date.parse(t);if(!Number.isFinite(ms)||ms<from||ms>from+24*H)return;const sun=typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,num(d.lat),num(d.lon)):null;
    o.push({ms,i,temp:num(d.hTemp&&d.hTemp[i]),code:num(d.hCode&&d.hCode[i]),pop:d.hPrec?_normalPop(d.hPrec[i]):null,wind:num(d.hWind&&d.hWind[i]),hum:num(d.hHum&&d.hHum[i]),feel:num(d.hFeel&&d.hFeel[i]),word:d.hText&&d.hText[i]||'',cloud:num(d.hCloud&&d.hCloud[i]),sun:sun?sun.elevation:(h=>h>=6&&h<18?30:-30)(new Date(ms).getHours()),shift:onShift(ms+H/2)})});
  return o.sort((a,b)=>a.ms-b.ms);
}
const SKY=[[-18,[8,13,38],[20,28,66]],[-6,[22,30,78],[74,62,112]],[0,[52,74,138],[242,142,92]],[8,[66,124,194],[248,206,150]],[30,[52,128,212],[164,212,246]],[70,[40,116,206],[146,204,246]]];
function sky(e){if(e<=SKY[0][0])return[SKY[0][1],SKY[0][2]];for(let i=1;i<SKY.length;i++)if(e<=SKY[i][0]){const a=SKY[i-1],b=SKY[i],t=(e-a[0])/(b[0]-a[0]);return[1,2].map(k=>a[k].map((v,q)=>mix(v,b[k][q],t)))}return[SKY[5][1],SKY[5][2]]}
const TONE={'早':'#61ebad','中':'#ffc36b','晚':'#c2adff'};
let el=null,cv=null,c=null,P=[],W=0,Ht=0,dpr=1,t0=0,span=1,sel=null,target=null,raf=0,last=0,visible=true,back=0,base=null,bg=null,shownHour=null,drops=[];
const io=root.IntersectionObserver?new IntersectionObserver(e=>e.forEach(q=>{if(q.target===el){visible=q.isIntersecting;kick()}})):null;
const X=ms=>10+(ms-t0)/span*(W-20),MS=x=>t0+clamp((x-10)/(W-20),0,1)*span,near=ms=>P.reduce((a,b)=>Math.abs(b.ms-ms)<Math.abs(a.ms-ms)?b:a);
const lerpAt=(ms,k)=>{let i=0;while(i<P.length-2&&P[i+1].ms<=ms)i++;const a=P[i],b=P[i+1]||a;if(a[k]===null||b[k]===null)return a[k]??b[k];return mix(a[k],b[k],clamp((ms-a.ms)/Math.max(1,b.ms-a.ms),0,1))};
function setup(){
  const r=el.getBoundingClientRect();W=r.width;Ht=r.height;if(W<40)return false;dpr=Math.min(2.5,root.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(Ht*dpr);
  bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;paintStatic(bg.getContext('2d'));
  drops=[];for(const p of P)if(p.pop!==null&&p.pop>=30){const n=Math.round((p.pop-15)/8);for(let i=0;i<n;i++)drops.push({x:p.ms+(((i*.618+p.i*.37)%1)-.5)*H,y:(i*.381+p.i*.73)%1,v:.55+((i*7+p.i)%5)*.09,a:.25+p.pop/220})}
  return true;
}
const TOP=30,temps=()=>{const v=P.map(p=>p.temp).filter(x=>x!==null);return v.length?[Math.min(...v),Math.max(...v)]:[0,1]};
const base0=()=>Ht-38,Y=(v,lo,hi)=>hi===lo?TOP+34:base0()-34-(v-lo)/(hi-lo)*(base0()-34-TOP-20);
function curve(g,lo,hi){let on=false;const q=P.filter(p=>p.temp!==null);g.beginPath();q.forEach((p,i)=>{const x=X(p.ms),y=Y(p.temp,lo,hi);if(!on){g.moveTo(x,y);on=true}else{const a=q[i-1],ax=X(a.ms),ay=Y(a.temp,lo,hi);if(p.ms-a.ms>H*1.5)g.moveTo(x,y);else g.bezierCurveTo(ax+(x-ax)/2,ay,x-(x-ax)/2,y,x,y)}})}
/* 夜：每顆星畫在它今晚經過正南方的那一刻，高度就是當時的仰角；雲多就看不到 */
const place=()=>typeof wxData!=='undefined'&&wxData&&Number.isFinite(+wxData.lat)&&wxData.lat!=null?[+wxData.lat,+wxData.lon]:[23.7,121],high=(el,B)=>B-(el-6)/84*(B-7);
function realNight(g,B){
  const Q=root.MyShiftHeaven;if(!Q||!Q.transits)return;const[la,lo]=place(),list=Q.transits(t0,t0+span,la,lo);if(!list){if(!asked){asked=true;Q.ready().then(again)}return}
  for(const s of list){const e=lerpAt(s.ms,'sun'),dark=clamp((-e-6)/7,0,1),k=dark*(1-(lerpAt(s.ms,'cloud')??20)/100*.92)*clamp((4.9-s.mag)/3.4,0,1);if(k<.05)continue;const x=X(s.ms),y=high(s.el,B),r=.42+.30*Math.max(0,3.3-s.mag);g.fillStyle=`rgba(${Q.tint(s.ci).join()},${k.toFixed(2)})`;g.beginPath();g.arc(x,y,Math.min(1.9,r),0,7);g.fill()}
}
/* 日：把那一小時的天氣和太陽高度對到實拍天空，從同一段天空依序接過去。圖檔和背景共用，不會另外下載 */
const pics={};let asked=false;const again=()=>{if(el&&el.isConnected&&setup())kick()};
function pic(k){const U=root.MyShiftVista&&MyShiftVista.skyUrl;if(!U)return null;const o=pics[k]||(pics[k]={im:new Image(),ok:false});if(!o.im.src){o.im.onload=()=>{o.ok=true;again()};o.im.onerror=()=>{delete pics[k]};o.im.src=U(k)}return o.ok?o.im:null}
function keyOf(p){const G=root.SkyGL,N=typeof NatureEffects!=='undefined'?NatureEffects:null;return G&&G.skyFor?G.skyFor({mode:N&&p.code!==null?N.classify(p.code,p.temp,p.wind):'clear',cover:(p.cloud??30)/100,elevation:p.sun}):null}
function realDay(g,B){
  const K=P.map(p=>p.sun>-15?keyOf(p.sun<-7?{...p,sun:-7}:p):null),keys=[...new Set(K.filter(Boolean))].filter(pic);if(!keys.length)return;
  const cv2=()=>{const t=document.createElement('canvas');t.width=g.canvas.width;t.height=Math.max(1,Math.round(B*dpr));return t},N=64,all=cv2(),A=all.getContext('2d'),sum=new Float32Array(N+1);
  // 相鄰的天空用前後一個半小時慢慢融接，看不出接縫
  const share=k=>Array.from({length:N+1},(_,n)=>{const ms=MS(n/N*W);let a=0,b=0;P.forEach((p,i)=>{if(!K[i])return;const q=Math.max(0,1-Math.abs(p.ms-ms)/(1.7*H)),w=q*q*(3-2*q);b+=w;if(K[i]===k)a+=w});return b?a/b:0});
  const cut=(m,f)=>{m.globalCompositeOperation='destination-in';const a=m.createLinearGradient(0,0,all.width,0);for(let n=0;n<=N;n++)a.addColorStop(n/N,`rgba(0,0,0,${f(n).toFixed(3)})`);m.fillStyle=a;m.fillRect(0,0,all.width,all.height)};
  for(const k of keys){const im=pic(k),t=cv2(),m=t.getContext('2d'),w=im.naturalWidth,h=im.naturalHeight,sh=w*B/W,q=share(k);m.drawImage(im,0,Math.max(0,h*.90-sh),w,Math.min(sh,h*.90),0,0,t.width,t.height);
    cut(m,n=>{sum[n]+=q[n];return sum[n]>0?q[n]/sum[n]:0});A.drawImage(t,0,0)}
  cut(A,n=>{const e=lerpAt(MS(n/N*W),'sun');if(e===null)return 0;const q=clamp((e+15)/21,0,1);return q*q*(3-2*q)});g.drawImage(all,0,0,W,B);
  const v=g.createLinearGradient(0,B*.2,0,B);v.addColorStop(0,'rgba(8,22,50,0)');v.addColorStop(1,'rgba(8,22,50,.44)');g.fillStyle=v;g.fillRect(0,0,W,B);
}
function paintStatic(g){
  g.setTransform(dpr,0,0,dpr,0,0);const B=base0();
  // 天色：橫向是時間，直向是天頂到地平線
  const top=g.createLinearGradient(0,0,W,0),low=g.createLinearGradient(0,0,W,0);P.forEach((p,i)=>{const s=clamp(X(p.ms)/W,0,1),k=(p.cloud??30)/100,[a,b]=sky(p.sun),dim=v=>v.map(q=>Math.round(mix(q,q*.62+34,k*.55)));top.addColorStop(s,`rgb(${dim(a)})`);low.addColorStop(s,`rgb(${dim(b)})`)});
  g.fillStyle=low;g.fillRect(0,0,W,B);const tmp=document.createElement('canvas');tmp.width=g.canvas.width;tmp.height=g.canvas.height;const m=tmp.getContext('2d');m.setTransform(dpr,0,0,dpr,0,0);m.fillStyle=top;m.fillRect(0,0,W,B);m.globalCompositeOperation='destination-in';const v=m.createLinearGradient(0,0,0,B);v.addColorStop(0,'#000');v.addColorStop(.35,'#000c');v.addColorStop(1,'#0000');m.fillStyle=v;m.fillRect(0,0,W,B);g.drawImage(tmp,0,0,W,Ht);
  realNight(g,B);realDay(g,B);
  // 地面
  const gr=g.createLinearGradient(0,B,0,Ht);gr.addColorStop(0,'#0c1c3c');gr.addColorStop(1,'#081226');g.fillStyle=gr;g.fillRect(0,B,W,Ht-B);
  // 降雨機率水位
  const bw=(W-20)/24;P.forEach(p=>{if(p.pop===null||p.ms>=t0+span)return;const h=2+p.pop/100*46,x=X(p.ms),q=g.createLinearGradient(0,B-h,0,B);q.addColorStop(0,'rgba(190,232,255,.92)');q.addColorStop(.25,'rgba(96,176,255,.80)');q.addColorStop(1,'rgba(34,96,214,.80)');g.fillStyle=q;g.beginPath();g.roundRect(x+.8,B-h,bw-1.6,h,[3,3,0,0]);g.fill()});
  // 上班時段
  let s=null;const flush=e=>{if(!s)return;const x0=X(s.ms),x1=X(e);g.fillStyle=TONE[s.shift]||'#61ebad';g.beginPath();g.roundRect(x0,B+3,x1-x0,6,3);g.fill();g.save();g.globalAlpha=.10;g.fillRect(x0,0,x1-x0,B);g.restore();s=null};
  for(const p of P){if(p.ms>=t0+span)break;if(p.shift){if(!s||s.shift!==p.shift){flush(p.ms);s=p}}else flush(p.ms)}flush(t0+span);
  // 氣溫曲線
  const[lo,hi]=temps();curve(g,lo,hi);g.lineCap='round';g.lineWidth=6;g.strokeStyle='rgba(8,16,40,.34)';g.stroke();g.lineWidth=3;const tg=g.createLinearGradient(0,Y(hi,lo,hi),0,Y(lo,lo,hi)+1);tg.addColorStop(0,'#ffc65c');tg.addColorStop(1,'#a8e6ff');g.strokeStyle=tg;g.stroke();
  g.textAlign='center';g.font='800 13px system-ui,"Noto Sans TC",sans-serif';const mark=(v,dy)=>{const p=P.find(q=>q.temp===v);if(!p)return;const x=clamp(X(p.ms),18,W-18),y=Y(v,lo,hi);g.lineWidth=3;g.strokeStyle='rgba(6,14,36,.62)';g.strokeText(Math.round(v)+'°',x,y+dy);g.fillStyle='#fff';g.fillText(Math.round(v)+'°',x,y+dy)};mark(hi,-9);if(hi!==lo)mark(lo,19);
  g.font='700 11px system-ui,sans-serif';g.fillStyle='rgba(214,228,250,.88)';for(const p of P){const h=new Date(p.ms).getHours();if(h%3)continue;const x=X(p.ms);if(x<14||x>W-14)continue;g.fillText(two(h),x,Ht-8)}
}
function draw(now){
  if(!bg)return;c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);c.setTransform(dpr,0,0,dpr,0,0);const B=base0(),t=calm()?0:now/1000,ms=sel??Date.now(),x=X(clamp(ms,t0,t0+span)),[lo,hi]=temps();
  c.lineWidth=1;for(const d of drops){const y=((d.y+t*d.v)%1)*(B-26)+22,dx=X(d.x);c.strokeStyle=`rgba(206,232,255,${d.a})`;c.beginPath();c.moveTo(dx,y);c.lineTo(dx-1.6,y+8);c.stroke()}
  // 太陽或月亮在那一刻的位置
  const e=lerpAt(clamp(ms,t0,t0+span),'sun'),day=e>-2,sy=clamp(46-e*.55,12,60),r=day?9:7,q=c.createRadialGradient(x,sy,0,x,sy,r*3.4);q.addColorStop(0,day?'rgba(255,232,160,.95)':'rgba(214,224,255,.75)');q.addColorStop(.34,day?'rgba(255,200,92,.50)':'rgba(180,196,255,.26)');q.addColorStop(1,'rgba(255,200,92,0)');c.fillStyle=q;c.fillRect(x-34,0,68,sy+34);if(day){c.fillStyle='#fff3c4';c.beginPath();c.arc(x,sy,r,0,7);c.fill()}else{ // 月亮照那一刻真正的圓缺；還沒出來就只留一個小圈
    const Q=root.MyShiftHeaven,[la,lo]=place(),f=Q&&Q.face?Q.face(clamp(ms,t0,t0+span),la,lo,Math.round(20*dpr)):null;if(f&&f.canvas)c.drawImage(f.canvas,x-10,sy-10,20,20);else{c.strokeStyle='#eef2ff';c.lineWidth=2;c.beginPath();c.arc(x,sy,4.5,0,7);c.stroke()}}
  // 玻璃游標
  c.fillStyle='rgba(255,255,255,.92)';c.fillRect(x-1,sy+r+3,2,B-sy-r-3);const tv=lerpAt(clamp(ms,t0,t0+span),'temp');if(tv!==null){const y=Y(tv,lo,hi);c.shadowColor='rgba(0,8,30,.6)';c.shadowBlur=6;c.fillStyle='#fff';c.beginPath();c.arc(x,y,6.5,0,7);c.fill();c.shadowBlur=0;c.fillStyle='#ff9f3d';c.beginPath();c.arc(x,y,3.4,0,7);c.fill()}
  c.fillStyle='#fff';c.beginPath();c.roundRect(x-15,B+1,30,12,6);c.fill();c.fillStyle='#5c7299';for(const k of[-4,0,4])c.fillRect(x+k-.5,B+4,1,6);
}
/* 大數字跟著游標走 */
function tell(){
  const host=el.closest('[data-sky]');if(!host)return;const zh=document.documentElement.lang!=='id',f=k=>host.querySelector(`[data-k="${k}"]`);
  if(!base){base={};host.querySelectorAll('[data-k]').forEach(n=>{base[n.dataset.k]=n.innerHTML})}
  if(sel===null){if(shownHour===null)return;shownHour=null;host.classList.remove('is-ahead');for(const k in base){const n=f(k);if(n)n.innerHTML=base[k]}root.MyShiftOrrery&&MyShiftOrrery.preview&&MyShiftOrrery.preview(null);el.setAttribute('aria-valuetext',zh?'現在':'Sekarang');return}
  const p=near(sel);if(shownHour===p.ms)return;shownHour=p.ms;host.classList.add('is-ahead');const d=new Date(p.ms),today=new Date(),tm=d.getDate()!==today.getDate(),W2=zh?WXZ:WXD,night=p.sun<-1;
  const when=(zh?(tm?'明天 ':'今天 '):(tm?'Besok ':'Hari ini '))+two(d.getHours())+':00',set=(k,v)=>{const n=f(k);if(n)n.innerHTML=v};
  set('when',when+(p.shift?` · ${zh?p.shift+'班時段':'jam kerja'}`:''));set('temp',p.temp===null?'—':Math.round(p.temp));set('desc',p.code===null?'':esc(zh&&p.word||W2[p.code]||''));set('feel',p.feel===null?'—':Math.round(p.feel)+'°');if(p.code!==null&&typeof UI3D!=='undefined'){const k=UI3D.weather(p.code,night),[la,lo]=place();set('icon',k==='moon'&&root.MyShiftHeaven?MyShiftHeaven.icon(p.ms,la,lo,108):UI3D.icon(k,124))};
  set('pop',p.pop===null?'—':Math.round(p.pop)+'%');set('wind',p.wind===null?'—':Math.round(p.wind)+'<u>km/h</u>');set('hum',p.hum===null?'—':Math.round(p.hum)+'%');
  el.setAttribute('aria-valuetext',`${when} ${p.temp===null?'':Math.round(p.temp)+'°'} ${p.code===null?'':W2[p.code]||''} ${p.pop===null?'':(zh?'降雨 ':'hujan ')+p.pop+'%'}`);el.setAttribute('aria-valuenow',Math.round((p.ms-t0)/H));
  root.MyShiftOrrery&&MyShiftOrrery.preview&&MyShiftOrrery.preview(d);
}
function loop(now){raf=0;if(!el||!el.isConnected||document.hidden||!visible||root.MyShiftCovered&&root.MyShiftCovered())return;const moving=target!==null;if(moving){const cur=sel??Date.now(),n=cur+(target-cur)*.26;if(Math.abs(target-n)<3e4){if(back===2){sel=null;target=null;back=0}else sel=target,target=null}else sel=n;tell()}
  if(moving||now-last>=40){last=now;draw(now)}if(calm()&&!moving){return}raf=requestAnimationFrame(loop)}
function kick(){if(el&&!raf&&!document.hidden)raf=requestAnimationFrame(loop)}
let timer=0;
const go=(ms,home)=>{clearTimeout(timer);back=home?2:1;target=clamp(ms,home?Date.now():t0,t0+span);if(calm()||!visible){sel=home?null:target;target=null;back=0;tell()}kick();if(!home)timer=setTimeout(()=>go(Date.now(),true),6500)};
function attach(){
  const n=document.querySelector('[data-ribbon]');if(n===el&&(!n||n.contains(cv)))return;if(el&&io)io.unobserve(el);const keep=sel;el=n;base=null;shownHour=null;if(!n){sel=target=null;return}
  P=points(typeof wxData!=='undefined'?wxData:null);if(P.length<3){el.hidden=true;el=null;return}t0=P[0].ms;span=Math.max(H*3,Math.min(24*H,P[P.length-1].ms-t0));
  if(!cv){cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');c=cv.getContext('2d')}el.prepend(cv);sel=keep;target=null;if(!setup())return;visible=true;if(io)io.observe(el);tell();draw(performance.now());kick();
  let on=false;const mv=e=>{if(!on)return;clearTimeout(timer);const r=el.getBoundingClientRect();sel=MS(e.clientX-r.left);target=null;tell();draw(performance.now());kick()},up=()=>{if(!on)return;on=false;go(near(sel).ms)};
  el.onpointerdown=e=>{on=true;try{el.setPointerCapture(e.pointerId)}catch(_){}mv(e)};el.onpointermove=mv;el.onpointerup=up;el.onpointercancel=()=>{if(on){on=false;go(Date.now(),true)}}; // 手指其實是要捲頁：回到現在
  
  el.onkeydown=e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(k){e.preventDefault();go(near((target??sel??Date.now())+k*H).ms)}else if(e.key==='Home'||e.key==='Escape'){e.preventDefault();go(Date.now(),true)}};
}
root.MyShiftRibbon={points,attach,to:ms=>go(ms),home:()=>go(Date.now(),true)};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hour]');if(b&&el){const ms=Number(b.dataset.hour);if(!Number.isFinite(ms))return;const h=el.closest('[data-sky]')||el;if(h.getBoundingClientRect().top<-60)h.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'});go(ms)}});
const app=document.getElementById('app');if(app&&root.MutationObserver)new MutationObserver(attach).observe(app,{childList:true,subtree:true});
root.addEventListener('resize',()=>{if(el&&setup()){draw(performance.now());kick()}});document.addEventListener('visibilitychange',kick);document.addEventListener('myshift:panorama-end',kick);document.addEventListener('myshift:moon',kick);attach();
})(typeof window!=='undefined'?window:globalThis);
