/* 逐時天氣與潮汐的大圖（v475）：你附近真的地方，換成你選的那一刻的光、雲、雨和星星。
   以前這裡是程式做的立體模型（丘陵、小屋、風車、漁船），使用者要的是真的東西，全部拿掉。
   ・畫面＝背景引擎（sky-gl.js）正在畫的那一張：實拍景點＋實拍天空，照預報重新打光；面板開著時引擎不暫停，每畫完一格就把要的那一塊複製過來。
     潮汐換成離測站最近的海邊或漁港（v4/vista.js 的 seaside()），關掉就換回來。沒有 WebGL 或關掉特效時用站內的實景底圖。
   ・資料＝SVG 曲線，放在跟著手指捲動的那一層，和每一格的數字永遠對齊：氣溫線、降雨機率柱、上班時段；潮汐是水位線。
   橫軸：1 小時＝60 CSS px。缺的小時就缺，不補值。只讀資料，不發任何請求。 */
(function(root){
'use strict';
const S=60,BASE=92,TALL=240,H=36e5,clamp=(v,a,b)=>v<a?a:v>b?b:v,two=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
/* ── 純資料：供 HTML、場景與測試共用 ── */
function shiftAt(ms){const d=new Date(ms);for(let k=-1;k<=0;k++){const b=new Date(d.getFullYear(),d.getMonth(),d.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());if(r.isWork){const s=b.getTime()+r.startMinute*6e4;if(ms>=s&&ms<s+r.shiftHours*H)return r.shift||gs(b.getFullYear(),b.getMonth()+1,b.getDate())||'早'}}return ''}
/* 某一天的逐時資料；缺的小時就缺，不補值 */
function hoursOf(d,date){
  if(!d||!Array.isArray(d.hTime))return[];const o=[];
  for(let h=0;h<24;h++){const k=date+'T'+two(h)+':00',i=d.hTime.indexOf(k);if(i<0)continue;const g=a=>num(a&&a[i]),ms=new Date(k).getTime();
    o.push({h,i,ms,temp:g(d.hTemp),code:g(d.hCode),pop:_normalPop(d.hPrec&&d.hPrec[i]),mm:g(d.hRain),gust:g(d.hGust),wind:g(d.hWind),dir:g(d.hWindDir),hum:g(d.hHum),feel:g(d.hFeel),word:d.hText&&d.hText[i]||'',cloud:g(d.hCloud),src:_popSourceAt(d,i),shift:shiftAt(ms)})}
  return o;
}
/* 氣溫 → 稜線高度（單位），前面與 HTML 共用 */
function scaleOf(list){const v=list.map(p=>p.temp).filter(x=>x!==null);if(!v.length)return{lo:0,hi:1,y0:.95,k:.2};const lo=Math.min(...v),hi=Math.max(...v),k=Math.min(.24,1.16/Math.max(1,hi-lo));return{lo,hi,y0:.66+(1.16-(hi-lo)*k)/2,k}}
const yOf=(s,t)=>s.y0+(t-s.lo)*s.k;
/* 潮位：相鄰滿乾潮之間用餘弦（潮汐常用的十二分法即其近似），只在兩個官方值之間成立 */
let tideSrc=null,tideSeen=[];
function tideEvents(d){
  if(!d||!Array.isArray(d.tides))return[];if(d.tides===tideSrc)return tideSeen;
  const list=tideList(d),first=earlier(d,list);tideSrc=d.tides;return tideSeen=first?[first,...list]:list;
}
/* 氣象署的檔案從「今天」開始：過了午夜到今天第一次滿乾潮之間，前一次潮在昨天，檔案裡沒有，畫面就只剩「沒有資料」。
   先用這支手機昨天存下的官方預報；沒有的話，用同一個潮在之後兩天的時間和高度往回推（滿乾潮有規律輪流的測站才推；結果標「約」）。
   2026-12-31 拿 14 個測站的 81 個午夜和官方對照：71 個推得出來，畫面上的水位平均差 1.3 公分，九成在 3.3 公分內，最大 10.7 公分 */
function earlier(d,list){
  const a=list[0];if(!a)return null;const LOG='myshift.tide.log',name=d.station+(d.msl?'|m':''),day0=Date.parse(a.date+'T00:00:00+08:00');let past=null;
  try{const g=JSON.parse(localStorage.getItem(LOG)||'{}'),q=(Array.isArray(g[name])?g[name]:[]).filter(e=>e[0]<a.ms-2*H).pop();if(q&&a.ms-q[0]<10*H&&q[2]!==a.hi)past={ms:q[0],h:q[1],hi:q[2]};
    delete g[name];const keep=Object.entries(g).slice(-3);keep.push([name,[...(past?[[past.ms,past.h,past.hi]]:[]),...list.filter(e=>e.ms<day0+60*H).map(e=>[e.ms,e.h,e.hi])]]);localStorage.setItem(LOG,JSON.stringify(Object.fromEntries(keep)))}catch(e){}
  if(!past&&list.length>7&&list.slice(0,7).every((e,i)=>{const n=list[i+1];return n.hi!==e.hi&&n.ms-e.ms>2.5*H&&n.ms-e.ms<10.5*H})){
    const p=list[3],q=list[7],ms=Math.min(2*p.ms-q.ms,day0-6e4);if(a.ms-ms>2.5*H&&a.ms-ms<10.5*H)past={ms,h:Math.round(2*p.h-q.h),hi:p.hi,est:true};
  }
  if(!past)return null;const iso=new Date(past.ms+8*H).toISOString();return{...past,time:iso.slice(11,16),date:iso.slice(0,10)};
}
function tideList(d){return d.tides.map(x=>({ms:typeof _tideEventTs==='function'?_tideEventTs(x):Date.parse(x.time),h:num(x.height),hi:x.type==='滿潮',time:String(x.time).slice(11,16),date:x.date})).filter(x=>Number.isFinite(x.ms)&&x.h!==null).sort((a,b)=>a.ms-b.ms)}
function tideAt(ev,ms){for(let i=1;i<ev.length;i++){const a=ev[i-1],b=ev[i];if(ms>=a.ms&&ms<=b.ms){if(b.ms-a.ms>10*H)return null;return(a.h+b.h)/2+(a.h-b.h)/2*Math.cos(Math.PI*(ms-a.ms)/(b.ms-a.ms))}}return null}
/* ── 資料曲線（SVG）── 0 點那一格的中央是 x=240，左右各多畫 4 小時 */
const X=h=>(h+4)*S,f1=v=>v.toFixed(1),SK={'早':'early','中':'mid','晚':'night'};
const ctrl=(p,i)=>{const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],e=p[Math.min(p.length-1,i+2)];return[b,[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6],c]};
function path(p){if(!p.length)return'';let d=`M${f1(p[0][0])} ${f1(p[0][1])}`;for(let i=0;i<p.length-1;i++){const q=ctrl(p,i);d+=`C${f1(q[1][0])} ${f1(q[1][1])} ${f1(q[2][0])} ${f1(q[2][1])} ${f1(q[3][0])} ${f1(q[3][1])}`}return d}
/* 曲線在 x 的高度：和畫出來的是同一條，標記才會剛好在線上 */
function curveAt(p,x){
  if(!p.length)return null;if(x<=p[0][0])return p[0][1];if(x>=p[p.length-1][0])return p[p.length-1][1];let i=0;while(i<p.length-2&&x>p[i+1][0])i++;
  const q=ctrl(p,i),at=(t,k)=>{const u=1-t;return u*u*u*q[0][k]+3*u*u*t*q[1][k]+3*u*t*t*q[2][k]+t*t*t*q[3][k]};let a=0,b=1;for(let n=0;n<22;n++){const m=(a+b)/2;if(at(m,0)<x)a=m;else b=m}return at((a+b)/2,1);
}
/* 前一天 20 點到隔天 4 點：看得出夜裡怎麼接過來 */
function span(d,date){
  const day=(n,f,o)=>{const t=new Date(date+'T12:00:00');t.setDate(t.getDate()+n);return hoursOf(d,`${t.getFullYear()}-${two(t.getMonth()+1)}-${two(t.getDate())}`).filter(f).map(p=>({...p,x:p.h+o}))};
  return[...day(-1,p=>p.h>=20,-24),...day(0,()=>true,0),...day(1,p=>p.h<=4,24)];
}
const points=(all,sc)=>all.filter(p=>p.temp!==null).map(p=>[X(p.x),TALL-clamp(yOf(sc,p.temp),.25,3.4)*S]);
function bands(at){let o='',a=null;for(let h=-4;h<=28;h++){const s=h<28?at(h):'';if(a&&a.s!==s){const x=X(a.h)-S/2,w=(h-a.h)*S;o+=`<g class="v4-s-${SK[a.s]}"><rect class="sh" x="${x}" y="18" width="${w}" height="${TALL-18}" rx="16"/><rect class="sb" x="${x+2}" y="${TALL-5}" width="${w-4}" height="5" rx="2.5"/></g>`;a=null}if(!a&&s)a={h,s}}return o}
const HEAT=[[5,'#6ea8ff'],[12,'#69cdff'],[18,'#7fe9d2'],[23,'#ffe58a'],[28,'#ffb84d'],[33,'#ff7a45'],[37,'#ff4b3e']];
const heat=sc=>HEAT.map(q=>[TALL-yOf(sc,q[0])*S,q[1]]).sort((a,b)=>a[0]-b[0]);
function lineWx(d,date){
  const all=span(d,date),sc=scaleOf(all.filter(p=>p.x>=0&&p.x<24)),p=points(all,sc),h0=new Date(date+'T00:00').getTime(),g=heat(sc),y0=g[0][0],y1=g[g.length-1][0];
  const rain=all.map(q=>{const v=q.pop!==null?q.pop/100:q.mm>=.05?clamp(.2+q.mm/12,0,.95):0;if(v<.02)return'';const h=Math.max(5,v*84);return`<rect class="rn${q.pop===null?' est':''}" x="${X(q.x)-21}" y="${f1(TALL-5-h)}" width="42" height="${f1(h)}" rx="8"/>`}).join('');
  return`<svg class="x-dio-line" width="${X(28)}" height="${TALL}" viewBox="0 0 ${X(28)} ${TALL}" aria-hidden="true"><defs><linearGradient id="dioT" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f1(y0)}" y2="${f1(y1)}">${g.map(q=>`<stop offset="${((q[0]-y0)/(y1-y0)).toFixed(3)}" stop-color="${q[1]}"/>`).join('')}</linearGradient><linearGradient id="dioF" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="dioR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#2f7fe8"/></linearGradient></defs>${bands(h=>shiftAt(h0+h*H))}${rain}${p.length>1?`<path class="ar" d="${path(p)}L${f1(p[p.length-1][0])} ${TALL}L${f1(p[0][0])} ${TALL}Z"/><path class="l0" d="${path(p)}"/><path class="l1" d="${path(p)}"/>`:''}${p.map(q=>`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="3"/>`).join('')}</svg>`;
}
/* 潮位：cm → 高度（單位 60 px），和 HTML 的刻度、旗標同一條式子 */
const tideY=(lo,hi)=>{const k=.92/Math.max(40,hi-lo);return cm=>.92+(cm-lo)*k};
function pointsTide(ev,h0,lo,hi){const y=tideY(lo,hi),o=[];for(let m=-4*6;m<=28*6;m++){const v=tideAt(ev,h0+m*6e5);if(v!==null)o.push([X(m/6),TALL-y(v)*S])}return o}
function lineTide(ev,h0,lo,hi){
  const p=pointsTide(ev,h0,lo,hi),d=p.length>1?'M'+p.map(q=>f1(q[0])+' '+f1(q[1])).join('L'):'';
  return`<svg class="x-dio-line tide" width="${X(28)}" height="${TALL}" viewBox="0 0 ${X(28)} ${TALL}" aria-hidden="true"><defs><linearGradient id="dioS" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7fdcff" stop-opacity=".62"/><stop offset=".45" stop-color="#1d7fc4" stop-opacity=".66"/><stop offset="1" stop-color="#062a55" stop-opacity=".9"/></linearGradient></defs>${bands(h=>shiftAt(h0+h*H))}${d?`<path class="sea" d="${d}L${f1(p[p.length-1][0])} ${TALL}L${f1(p[0][0])} ${TALL}Z"/><path class="l0" d="${d}"/><path class="l1" d="${d}"/>`:''}</svg>`;
}
root.MyShiftDiorama={S,BASE,TALL,shiftAt,hoursOf,scaleOf,yOf,tideEvents,tideAt,span,lineWx,lineTide,curveAt,_points:points,_path:path};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;

/* ── 接到畫面 ── */
let el=null,track=null,cv=null,cx=null,raf=0,seen=true,list=[],kind='',from=0,dirty=true,mapDrag=false,aim=0,lit='',curve=[],boxW=0,boxH=0,plateKey='',credit='';const keep={},plates={};
const calm=()=>root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still');
const io=root.IntersectionObserver?new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen){dirty=true;kick()}}):null;
const hourNow=()=>track?track.scrollLeft/S:0;
/* 背景引擎在不在：有 WebGL、有景、特效沒有整個關掉 */
const real=()=>{const G=root.SkyGL,on=k=>typeof root.isFxEnabled!=='function'||root.isFxEnabled(k);return!!(G&&G.ok&&G.scene&&G.scene()&&root.WxFx&&['weather','animals','seasonal'].some(on))};
/* 引擎畫的是整個螢幕，這裡只要中間這一塊（CSS px） */
function area(){const k=Math.min(1,innerWidth/Math.max(1,boxW),innerHeight/Math.max(1,boxH)),w=boxW*k,h=boxH*k;return{x:(innerWidth-w)/2,y:(innerHeight-h)/2,w,h}}
/* 引擎每畫完一格就叫這個：同一個工作裡複製，玻璃層的雨滴才還在 */
function paint(front){
  if(!el||!cx||!seen||!cv.width||!real())return;const G=root.SkyGL,A=G.canvas(),a=area();if(!A||A.width<4)return;const put=c=>{const k=c.width/innerWidth;cx.drawImage(c,a.x*k,a.y*k,a.w*k,a.h*k,0,0,cv.width,cv.height)};
  put(A);if(G.glassActive&&G.glassActive()&&G.glassCanvas())put(G.glassCanvas());if(front&&front.width>4)put(front);plateKey='';if(!el.classList.contains('ready'))el.classList.add('ready');by();
}
/* 沒有引擎時：站內的實景底圖，依那一刻的光與雲換 */
function plate(){
  if(!el||!cx)return;const ms=from+hourNow()*H,p=near(ms),sun=root.NatureEffects&&NatureEffects.solarPosition(ms,num(wxData&&wxData.lat)??23.4,num(wxData&&wxData.lon)??120.2),e=sun?sun.elevation:30,c=p?p.code:1,k=e<-6?'night':c>=63&&c!==71?'storm':c>=45||p&&p.cloud>75?'overcast':'day';if(k===plateKey)return;plateKey=k;
  const show=i=>{if(plateKey!==k||!cx)return;const s=Math.max(cv.width/i.width,cv.height/i.height),w=i.width*s,h=i.height*s;cx.drawImage(i,(cv.width-w)/2,(cv.height-h)*.62,w,h);if(el)el.classList.add('ready');by()};
  if(plates[k])show(plates[k]);else{const i=new Image();i.onload=()=>{plates[k]=i;show(i)};i.src='images/scene/plate-'+k+'.webp'}
}
function by(){
  const V=root.MyShiftVista,q=real()&&V&&V.now?V.now():null,zh=lang==='zh',n=q?q.name:(zh?'北門井仔腳瓦盤鹽田':'Jingzaijiao, Beimen'),a=q?[q.by,q.lic].filter(Boolean).join(' '):'RJ Hsiao CC BY-SA 4.0',t=zh?`背景是${n}的實景，光線和天氣照你選的那一刻${a?`。照片：${a}`:''}`:`Latar: foto asli ${n} dengan cahaya dan cuaca pada jam itu${a?`. Foto: ${a}`:''}`;
  const e=el&&el.querySelector('[data-dio-by]');if(e&&t!==credit){credit=t;e.textContent=t}
}
/* 那一刻的天氣：最近的一筆，差 4 小時以上就不算 */
function near(ms){let b=null;for(const p of list)if(p.code!==null&&(!b||Math.abs(p.ms-ms)<Math.abs(b.ms-ms)))b=p;return b&&Math.abs(b.ms-ms)<=4*H?b:null}
/* 請背景引擎換成那一刻；選到現在就用現在的實況 */
function light(){
  const F=root.WxFx;if(!F||!F.stage)return;const ms=from+clamp(hourNow(),0,23.98)*H,k=Math.abs(ms-Date.now())<18e5?'now':String(Math.round(ms/3e5));if(k===lit)return;lit=k;if(k==='now'){F.stage(null);return}
  const p=near(ms);F.stage({at:ms,code:p?p.code:1,wind:p?p.gust??p.wind:8,cover:p?p.cloud:25,hum:p?p.hum:60});
}
let shown=null;
function tell(force){
  const c=hourNow(),h=clamp(Math.round(c),0,23),key=kind==='tide'?Math.round(clamp(c,0,23.98)*6):h;if(!force&&shown===key)return;shown=key;const zh=lang==='zh',set=(k,v)=>{const n=el.querySelector(`[data-r="${k}"]`);if(n&&n.innerHTML!==v)n.innerHTML=v},tag=s=>s?`<em class="v4-s-${{'早':'early','中':'mid','晚':'night'}[s]}">${zh?s+'班時段':'jam kerja'}</em>`:'';
  track.querySelectorAll('.x-slot.sel').forEach(n=>n.classList.remove('sel'));const sl=track.querySelector(`.x-slot[data-h="${h}"]`);if(sl)sl.classList.add('sel');
  if(kind==='wx'){
    const p=list.find(q=>q.h===h),desc=zh?WXZ:WXD;if(!p){set('when',two(h)+':00');set('temp','—');set('desc',zh?'這一小時沒有預報':'Tidak ada data');for(const k of['pop','wind','hum'])set(k,'—');return}
    const dirs=zh?['北','東北','東','東南','南','西南','西','西北']:['U','TL','T','TG','S','BD','B','BL'];
    set('when',two(h)+':00'+tag(p.shift));set('temp',p.temp===null?'—':Math.round(p.temp)+'<small>°</small>');set('desc',p.code===null?'':esc(zh&&p.word||desc[p.code]||'')+(p.feel===null?'':`<small>${zh?'體感':'terasa'} ${Math.round(p.feel)}°</small>`));
    set('pop',p.pop!==null?Math.round(p.pop)+'<small>%</small>':p.mm!==null?(p.mm>=10?Math.round(p.mm):p.mm.toFixed(1))+'<small>mm</small>':'—');set('popt',p.pop===null&&p.mm!==null?(zh?'預估雨量':'Hujan'):(zh?'降雨機率':'Hujan'));const g=p.gust??p.wind;
    set('wind',g===null?'—':Math.round(g)+'<small>km/h</small>');set('windt',(p.gust!==null?(zh?'陣風':'Angin'):(zh?'風速':'Angin'))+(p.dir!==null?` · ${dirs[Math.round(p.dir/45)%8]}${zh?'風':''}`:''));set('hum',p.hum===null?'—':Math.round(p.hum)+'<small>%</small>');
    track.setAttribute('aria-valuetext',`${two(h)}:00 ${p.temp===null?'':Math.round(p.temp)+'°'} ${p.code===null?'':desc[p.code]||''} ${p.pop===null?'':(zh?'降雨 ':'hujan ')+p.pop+'%'}`);
  }else{
    const ms=from+clamp(c,0,23.98)*H,ev=tideEvents(tideData),v=tideAt(ev,ms),nx=ev.find(e=>e.ms>ms),pv=ev.filter(e=>e.ms<=ms).pop(),d=new Date(Math.round(ms/6e5)*6e5),mins=nx?Math.round((nx.ms-ms)/6e4):0;
    set('when',two(d.getHours())+':'+two(d.getMinutes())+tag(shiftAt(ms)));set('temp',v===null?'—':(pv&&pv.est?`<small>${zh?'約':'±'} </small>`:'')+Math.round(v)+'<small>cm</small>');set('desc',!nx||v===null?(zh?'這個時刻沒有資料':'Tidak ada data'):`<i class="${nx.hi?'up':'dn'}"></i>${nx.hi?(zh?'漲潮':'Naik'):(zh?'退潮':'Surut')} · ${zh?(nx.hi?'滿潮':'乾潮'):(nx.hi?'pasang':'surut')} ${nx.time}${mins>0?`<small>${zh?'還有 ':''}${mins>=60?Math.floor(mins/60)+(zh?' 小時 ':'j '):''}${mins%60}${zh?' 分':'m'}</small>`:''}`);
    track.setAttribute('aria-valuetext',`${two(d.getHours())}:${two(d.getMinutes())} ${v===null?'':Math.round(v)+' cm'}`);
  }
  track.setAttribute('aria-valuenow',String(h));
}
function place(){const m=el&&el.querySelector('.x-dio-map u'),c=hourNow();if(m){m.style.left=(clamp(c,0,23)+.5)/24*100+'%';m.style.width=Math.min(46,boxW/S/24*100)+'%'}const pin=el&&el.querySelector('.x-dio-pin'),x=X(c),y=curve.length&&x>curve[0][0]-31&&x<curve[curve.length-1][0]+31?curveAt(curve,x):null;if(pin){pin.hidden=y===null;if(y!==null)pin.style.setProperty('--y',(BASE+TALL-y).toFixed(1)+'px')}}
function frame(now){raf=0;if(!el||!el.isConnected||document.hidden)return;step(now);if(dirty){dirty=false;tell();place();light();if(!real())plate()}if(fly)kick()}
function kick(){if(el&&!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
/* 自己做補間：整點貼齊（scroll-snap）遇到版面更新會打斷瀏覽器的平滑捲動 */
let fly=null;const top=()=>kind==='tide'?24:23,land=()=>{fly=null;if(track&&!mapDrag)track.style.scrollSnapType=''};
function go(h,smooth=true){if(!track)return;const to=clamp(h,0,top())*S,a=track.scrollLeft;track.style.scrollSnapType='none';if(!smooth||calm()||Math.abs(to-a)<2){track.scrollLeft=to;land()}else fly={a,to,t:performance.now(),ms:Math.min(900,320+Math.abs(to-a)*.5)};dirty=true;kick()}
function step(now){if(!fly)return;const k=clamp((now-fly.t)/fly.ms,0,1),e=1-Math.pow(1-k,3);track.scrollLeft=fly.a+(fly.to-fly.a)*e;dirty=true;if(k>=1)land()}
function size(){const r=el.querySelector('.x-dio-stage').getBoundingClientRect();if(r.width<40)return false;boxW=r.width;boxH=r.height-BASE;el.style.setProperty('--sw',r.width+'px');const k=Math.min(2.4,root.devicePixelRatio||1),w=Math.round(boxW*k),h=Math.round(boxH*k);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;plateKey=''}if(real()&&SkyGL.crop)SkyGL.crop(area());return true}
/* 面板收起來：引擎、景點、光線都還給原來的畫面 */
function release(){const was=!!el;if(el&&io)io.unobserve(el);el=null;track=null;fly=null;lit='';credit='';if(!was)return;if(root.SkyGL&&SkyGL.crop){SkyGL.crop(null);SkyGL.theatre(false)}if(root.MyShiftVista&&MyShiftVista.back)MyShiftVista.back();if(root.WxFx&&WxFx.stage){WxFx.stage(null);WxFx.refresh()}}
function attach(){
  const n=document.querySelector('.x-dio[data-dio]');if(n===el&&(!n||n.contains(cv)))return;if(!n){release();return}if(el&&io)io.unobserve(el);const first=!el,was=kind;el=n;
  if(!cv){cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.className='x-dio-cv';cx=cv.getContext('2d',{alpha:false})}
  const stage=n.querySelector('.x-dio-stage');track=n.querySelector('.x-dio-track');stage.prepend(cv);kind=n.dataset.dio;from=new Date(n.dataset.date+'T00:00').getTime();lit='';credit='';if(!size()){setTimeout(()=>{if(el===n){el=null;attach()}},120);return}
  list=typeof wxData!=='undefined'&&wxData?hoursOf(wxData,n.dataset.date):[];curve=kind==='tide'?pointsTide(tideEvents(tideData),from,Number(n.dataset.lo),Number(n.dataset.hi)):points(span(wxData,n.dataset.date),scaleOf(list));
  const V=root.MyShiftVista;if(V){if(kind==='tide'&&V.seaside)V.seaside(tideData&&tideData.station);else if(was==='tide'&&!first&&V.back)V.back()}
  if(real()&&SkyGL.theatre){SkyGL.theatre(true);if(SkyGL.crop)SkyGL.crop(area())}
  const start=keep[kind]!==undefined&&keep[kind+'d']!==undefined?keep[kind]:Number(n.dataset.start||0);track.scrollLeft=start*S;keep[kind+'d']=n.dataset.date;shown=null;tell(true);place();if(!first)n.classList.add('ready');light();if(root.WxFx&&WxFx.refresh)WxFx.refresh();
  track.addEventListener('scroll',()=>{keep[kind]=track.scrollLeft/S;dirty=true;kick()},{passive:true});
  // 滑鼠沒有橫向慣性捲動，補上拖曳
  let mx=null;track.addEventListener('pointerdown',e=>{if(fly)land();if(e.pointerType==='mouse'){mx=[e.clientX,track.scrollLeft,false];track.style.scrollSnapType='none'}});track.addEventListener('pointermove',e=>{if(mx){if(Math.abs(e.clientX-mx[0])>4)mx[2]=true;track.scrollLeft=mx[1]-(e.clientX-mx[0])}});for(const k of['pointerup','pointerleave','pointercancel'])track.addEventListener(k,()=>{if(mx){const m=mx[2];mx=null;if(m&&kind==='wx')go(Math.round(hourNow()));else track.style.scrollSnapType=''}});
  track.addEventListener('click',e=>{const s=e.target.closest('.x-slot');if(s)go(+s.dataset.h)});
  track.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:6,PageDown:-6}[e.key];if(k){e.preventDefault();go(Math.round(hourNow())+k)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:23)}});
  const map=n.querySelector('.x-dio-map');if(map){const at=e=>{const q=map.getBoundingClientRect();return(e.clientX-q.left)/q.width*24-.5};map.addEventListener('pointerdown',e=>{mapDrag=true;try{map.setPointerCapture(e.pointerId)}catch(_){}fly=null;track.style.scrollSnapType='none';go(aim=at(e))});map.addEventListener('pointermove',e=>{if(mapDrag&&Math.abs(at(e)-aim)>.4){aim=at(e);fly=null;track.scrollLeft=clamp(at(e),0,top())*S;dirty=true;kick()}});for(const k of['pointerup','pointercancel'])map.addEventListener(k,()=>{if(mapDrag){mapDrag=false;go(kind==='wx'?Math.round(aim):aim)}})}
  seen=true;if(io)io.observe(n);dirty=true;kick();
}
Object.assign(root.MyShiftDiorama,{go,attach,paint,frame(){const a=area();return{y:a.y,h:a.h,w:a.w}},forget(k){delete keep[k];delete keep[k+'d']}});Object.defineProperty(root.MyShiftDiorama,'live',{get:()=>!!el&&el.isConnected&&real()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dio-go]');if(!b||!el)return;const box=el.closest('.wx-detail-sheet'),d=el.getBoundingClientRect().top-(box?box.getBoundingClientRect().top:0)-68;if(box&&d<-90)box.scrollTo({top:box.scrollTop+d,behavior:calm()?'instant':'smooth'});seen=true;go(Number(b.dataset.dioGo))},true); // 面板會停止冒泡，所以在攔截階段接
const mr=document.getElementById('mr');if(mr&&root.MutationObserver)new MutationObserver(attach).observe(mr,{childList:true,subtree:true});
root.addEventListener('resize',()=>{if(el&&size()){const h=keep[kind];if(h!==undefined)track.scrollLeft=h*S;dirty=true;kick()}});
document.addEventListener('visibilitychange',kick);
})(typeof window!=='undefined'?window:globalThis);
