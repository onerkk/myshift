/* My Shift 484 — 開場的後半段（前半段寫在 index.html 裡，第一格就畫得出來）。
   實景一準備好，底片就淡掉，露出活的天空和地面；太陽（夜裡是月亮）沿著今天的軌跡走到現在；最後字換成今天的班，卡片從畫面外滑進來。
   #splash 由主程式在第一次畫面出現後 2.6 秒移除，這裡不改那個時間；任何一步沒趕上就略過，不會擋住畫面。 */
(function(root){
'use strict';
const KEY='myshift.open',LAST=2600,OUT=500;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}};
const keep=o=>{try{localStorage.setItem(KEY,JSON.stringify(Object.assign(read(),o)))}catch(e){}};
/* 太陽走多久、哪一刻該收場（毫秒，從第一次出現畫面算起） */
const walk=now=>Math.max(420,Math.min(1300,LAST-OUT-300-now)),leaving=now=>now>=LAST-OUT;
root.MyShiftOpening={walk,leaving,LAST,OUT};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;
const D=document.documentElement,sp=document.getElementById('splash'),app=document.getElementById('app');
const calm=()=>root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||D.classList.contains('ui-still');
const paint=()=>{const p=performance.getEntriesByType&&performance.getEntriesByType('paint').find(q=>q.name==='first-paint');return p?p.startTime:root.myshiftShellStartedAt||0};
const glance=/[?&]w=/.test(location.search); // 「今日顯示」捷徑：整頁蓋著，不先露出實景
let frames=0,lit=false,filmed=false,left=0,over=!sp;

/* 露出實景：等它真的畫過幾格 */
function light(){const G=root.SkyGL;if(lit||glance||!G||!G.ok||!G.scene||!G.scene())return;if(++frames<4)return;lit=true;sp.classList.add('lit')}

/* 字的位置對齊底下已經排好的今天頁，換字的時候才不會跳 */
const pairs=()=>[['img','.sky-caption'],['time','.r-hero .r-date>b'],['h1','.r-hero .r-title'],['p','.r-hero .r-lead']].map(([a,b])=>[a,document.querySelector(b)]);
function align(){
  if(root.scrollY)return;for(const[a,e]of pairs()){const s=sp.querySelector(a);if(!e||!s)continue;const r=e.getBoundingClientRect(),q=s.getBoundingClientRect();if(!r.width)continue;const x=a==='h1'?r.left+2:r.left;if(Math.abs(x-q.left)<2&&Math.abs(r.top-q.top)<2)continue;s.style.transition='left .3s,top .3s';s.style.left=x+'px';s.style.top=r.top+'px'}
}
function film(now){
  const A=root.MyShiftArc,f=A&&A.film&&A.film();if(!f)return;filmed=true;if(root.scrollY||f.rect.bottom>innerHeight||calm())return;
  const ms=walk(now),P=f.pts,x0=P[0][0],x1=P[P.length-1][0],box=document.createElement('i'),copy=(src,k)=>{const q=document.createElement('canvas');q.width=src.width;q.height=src.height;q.getContext('2d').drawImage(src,0,0);if(k)q.className=k;return q},cv=copy(f.bg),orb=f.orb;box.className='o-arc';orb.className='o-orb';
  box.style.cssText=`left:${f.rect.left}px;top:${f.rect.top}px;width:${f.W}px;height:${f.H}px`;box.append(cv,orb);sp.append(box);
  const ease='cubic-bezier(.42,0,.16,1)',cut=x=>`inset(-50px ${Math.max(0,f.W-x)}px -50px 0)`;
  orb.animate(P.map(([x,y],i)=>({transform:`translate3d(${x-46}px,${y-46}px,0) scale(${i?1:.5})`,opacity:i>2?1:i/3})),{duration:ms,easing:ease,fill:'both'});
  cv.animate([{clipPath:cut(x0)},{clipPath:cut(x1)}],{duration:ms,easing:ease,fill:'both'}).onfinish=()=>{if(!cv.isConnected)return; // 到了：後半天的路亮出來，日出日落的時刻跟著浮現
    cv.animate([{clipPath:cut(x1)},{clipPath:cut(f.W)}],{duration:280,easing:'ease-out',fill:'both'}).onfinish=()=>{if(!cv.isConnected)return;const now_=copy(f.live,'o-live');box.prepend(now_);now_.animate([{opacity:0},{opacity:1}],{duration:200,fill:'both'});cv.animate([{opacity:1,clipPath:'none'},{opacity:0,clipPath:'none'}],{duration:260,fill:'both'});orb.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'})}};
}
/* 收場：開場的字散開，今天的班接上；卡片從畫面外進來。這段時間主程式若重畫整頁，就從進行到的地方接著播 */
function enter(){const s=document.querySelector('.app-shell[data-screen]');if(!s||s.dataset.enter==='open')return;s.style.setProperty('--el',String(Math.round(performance.now()-left)));s.dataset.enter='open'}
function leave(){
  if(left)return;left=performance.now();if(sp)sp.classList.add('out');if(calm())return;enter();
  const w=app&&new MutationObserver(enter);if(w)w.observe(app,{childList:true});setTimeout(()=>{if(w)w.disconnect();const s=document.querySelector('.app-shell[data-enter=open]');if(s){delete s.dataset.enter;s.style.removeProperty('--el')}},1500);
}
function step(){
  if(over)return;if(!sp.isConnected){over=true;leave();return}
  const now=performance.now()-paint(),shell=document.querySelector('.app-shell[data-screen]');light();
  if(shell&&!left){if(now>380&&!sp.dataset.set){sp.dataset.set='1';align()}if(!filmed&&now>420&&now<LAST-OUT-500&&!glance)film(now)}
  if(!left&&app&&app.firstElementChild&&leaving(now))leave(); // 第一次使用的設定頁沒有 .app-shell，一樣照時間收場
  requestAnimationFrame(step);
}
if(sp){root.addEventListener('myshift:styles-ready',()=>setTimeout(align,60));requestAnimationFrame(step)}

/* 給下一次開場用的底片：把現在這一幕縮成小張（nature-effects.js 剛畫完那一格時呼叫），約 10 KB，最多五分鐘換一次 */
let snapAt=0,cv=null;
function snap(src,el){
  const now=Date.now();if(now-snapAt<3e5||!src||!src.width||!Number.isFinite(el)||document.hidden||over===false)return;snapAt=now;
  try{const w=src.width>src.height?320:180,h=Math.round(w*src.height/src.width);cv=cv||document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);const img=cv.toDataURL('image/jpeg',.62);if(img.length>6e4||img.length<800)return;
    const W=typeof wxData!=='undefined'&&wxData&&Number.isFinite(+wxData.lat)?{la:+wxData.lat,lo:+wxData.lon}:{};keep(Object.assign({img,el:Math.round(el*10)/10,at:now},W))}catch(e){}
}
function measure(){
  if(root.scrollY||document.hidden)return;const geo={w:innerWidth};for(const[a,e]of pairs()){if(!e)return;const r=e.getBoundingClientRect(),f=parseFloat(getComputedStyle(e).fontSize);if(!r.width)return;geo[a]=[Math.round(a==='h1'?r.left+2:r.left),Math.round(r.top),/^(h1|img)$/.test(a)?null:f].filter(v=>v!==null)}keep({geo});
}
setTimeout(measure,6500);root.addEventListener('resize',()=>{clearTimeout(measure.t);measure.t=setTimeout(measure,1200)});
Object.assign(root.MyShiftOpening,{snap});
})(typeof window!=='undefined'?window:globalThis);
