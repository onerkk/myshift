/* 真的雷（v474）
   中央氣象署閃電觀測 O-A0039-001（每 5 分鐘更新，內容是過去 1 小時全臺每一次對地與雲間閃電的時間和位置）。
   ・平常看到的閃光只來自真的打在附近的雷：方向照方位、大小照距離、雷聲照音速晚到（每公里約 2.9 秒）。
     觀測要一兩分鐘後才公布，所以是把「剛剛那 5 分鐘」照原本的間隔重播，不是憑空亂閃。
   ・只有使用者自己選「雷雨」預覽，或把時間軸拉到未來的雷雨時，才用模擬的位置。
   ・閃電的樣子是 NASA 甘迺迪太空中心拍到的落雷照片（公有領域），不是畫的。來源見 images/scene/ATTRIBUTION.md。
   ・閃光一次只亮一下、慢慢暗掉，不連續快閃（光敏感安全）；閃爍只出現在細細的閃電本體。 */
(function(root){
'use strict';
const SRC='https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0039-001.kmz',V='474',MIN=6e4,NEAR=40;
const zh=()=>typeof lang==='undefined'||lang==='zh',tr=(a,b)=>zh()?a:b,R=Math.PI/180;
const km=(a,b,c,d)=>{const x=(d-b)*R*Math.cos((a+c)/2*R),y=(c-a)*R;return Math.hypot(x,y)*6371},bearing=(a,b,c,d)=>(Math.atan2((d-b)*Math.cos(a*R),c-a)/R+360)%360;
const WIND=[['北','utara'],['東北','timur laut'],['東','timur'],['東南','tenggara'],['南','selatan'],['西南','barat daya'],['西','barat'],['西北','barat laut']],toward=g=>tr(...WIND[Math.round(g/45)%8]);
/* ── 讀檔：KMZ 就是 zip，裡面一個 doc.kml ── */
async function unzip(buf){
  const d=new DataView(buf),n=buf.byteLength;let e=-1;for(let i=n-22;i>=0&&i>n-66000;i--)if(d.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw Error('zip');
  const c=d.getUint32(e+16,true);if(d.getUint32(c,true)!==0x02014b50)throw Error('zip');const how=d.getUint16(c+10,true),size=d.getUint32(c+20,true),at=d.getUint32(c+42,true),from=at+30+d.getUint16(at+26,true)+d.getUint16(at+28,true),body=new Uint8Array(buf,from,size);
  if(how===0)return new TextDecoder().decode(body);if(how!==8||typeof DecompressionStream==='undefined')throw Error('zip method');
  return new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
/* 一筆：<name> 或 <description> 寫「對地」或「雲間」、<when>2026-08-06T09:05Z、<coordinates>經度,緯度。讀不懂的那筆就不用 */
function parse(text){
  const span=/(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec((/<name>[^<]*?~\s*([^<]*)<\/name>/.exec(text)||[])[1]||''),end=span?Date.UTC(+span[1],span[2]-1,+span[3],+span[4]-8,+span[5]):0,list=[];
  for(const m of String(text).matchAll(/<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/g)){
    const b=m[1],p=/<coordinates>\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)/.exec(b),w=/<when>\s*([^<]+?)\s*<\/when\s*>/.exec(b);if(!p||!w)continue;
    const lon=+p[1],lat=+p[2],iso=w[1].trim(),t=Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(iso)?iso:iso+'Z');if(!(t>0)||!(lat>15&&lat<32)||!(lon>112&&lon<130))continue;
    const kind=(/閃電種類\s*[:：]\s*([^\s<]+)/.exec(b)||/<name>([^<]*)/.exec(b)||[])[1]||'';list.push({t,lat,lon,ground:/對地/.test(kind)})}
  return{list:list.sort((a,b)=>a.t-b.t),end:end||(list.length?list[list.length-1].t:0)};
}
/* ── 離人多遠、往哪個方向 ── */
const around=(list,p,limit=NEAR)=>list.map(s=>({...s,km:km(p.lat,p.lon,s.lat,s.lon),dir:bearing(p.lat,p.lon,s.lat,s.lon)})).filter(s=>s.km<=limit);
const mid=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN};
/* 靠近還是遠離：最近 12 分鐘和再之前 18 分鐘的中位距離比；筆數太少不說 */
function trend(near,now){const a=near.filter(s=>now-s.t<=12*MIN).map(s=>s.km),b=near.filter(s=>now-s.t>12*MIN&&now-s.t<=30*MIN).map(s=>s.km);if(a.length<5||b.length<5)return 0;const d=mid(a)-mid(b);return d<-2.5?-1:d>2.5?1:0}
function summary(data,p,now){
  if(!data||!p||now-data.end>20*MIN)return null;const near=around(data.list,p).filter(s=>now-s.t<=30*MIN);if(!near.length)return null;
  const close=near.reduce((a,b)=>b.km<a.km?b:a),last=near[near.length-1],in10=near.filter(s=>s.km<=10);
  return{near,close,last,count:near.length,in10:in10.length,trend:trend(near,now),level:in10.length?2:close.km<=20?1:0,end:data.end};
}
/* ── 狀態與下載 ── */
let data=null,at=0,tried=0,job=null,fails=0,same=0,size=0,played=0,queue=[],flash=null,simAt=0,live=null;
let pos=null;const here=()=>{if(pos)return pos;const w=typeof wxData!=='undefined'&&wxData;return w&&w.lat!=null&&w.lon!=null&&Number.isFinite(+w.lat)?{lat:+w.lat,lon:+w.lon}:null};
const inTaiwan=p=>p&&p.lat>21&&p.lat<27&&p.lon>117.5&&p.lon<123.5;
/* 檔案在每個 5 分鐘結束後約 75 秒公布；沒有雷時只有 0.7 KB。雷很多但都離很遠，就改成 15 分鐘一次，省流量 */
function due(now){if(fails)return tried+Math.min(10*MIN,MIN*Math.pow(2,fails-1));const far=size>15e4&&data&&here()&&!around(data.list,here(),80).length;return Math.max(tried+Math.min(10,1+same)*MIN,(data?data.end:0)+(far?15:5)*MIN+80e3)}
function load(force){
  const now=Date.now(),p=here();if(job)return job;if(!inTaiwan(p)||!force&&now<due(now))return Promise.resolve(data);
  const c=navigator.connection;if(c&&c.saveData&&!force)return Promise.resolve(data);tried=now;
  job=(async()=>{const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);try{const r=await fetch(SRC,{signal:stop.signal,cache:'no-cache'});if(!r.ok)throw Error('cwa '+r.status);const buf=await r.arrayBuffer(),d=parse(await unzip(buf));size=buf.byteLength;same=data&&d.end<=data.end?same+1:0;data=d;at=Date.now();fails=0;plan(d,p,at);paint();if(typeof document!=='undefined'&&document.dispatchEvent)document.dispatchEvent(new Event('myshift:bolts'))}catch(e){fails=Math.min(5,fails+1)}finally{clearTimeout(t);job=null}return data})();return job;
}
/* 剛公布的那 5 分鐘，照原來的間隔排進接下來 5 分鐘。觀測只記到「分」，秒數隨機；太密時只留近的（光敏感安全：至少隔 2.4 秒） */
function plan(d,p,now,rnd=Math.random){
  const from=Math.max(played,d.end-5*MIN),list=around(d.list,p,60).filter(s=>s.t>from&&s.t<=d.end).map(s=>({...s,go:now+s.t-from-MIN+rnd()*MIN})).sort((a,b)=>a.km-b.km),kept=[];
  for(const s of list)if(!kept.some(k=>Math.abs(k.go-s.go)<2400))kept.push(s);queue=queue.filter(s=>s.go>now&&!kept.some(k=>Math.abs(k.go-s.go)<2400)).concat(kept).sort((a,b)=>a.go-b.go);played=Math.max(played,d.end);return queue;
}
/* ── 一次閃電 ── 照片裡的四道雷（scripts/scene/bolts.py 印出來的格子）：左、下、寬、高、寬高比、落地點、上端 */
const CELL=[[.00293,.5,.26611,.49414,1.0771,.5866,.6046],[.2749,.5,.30371,.49414,1.2292,.2066,.5769],[.58447,.5,.22461,.49414,.9091,.4125,.581],[.00293,.0,.29639,.49414,1.1996,.4883,.4841]];
function strokes(rnd){const n=1+Math.min(5,Math.floor(-Math.log(1-rnd()*.97)*1.9)),o=[{t:0,i:1}];let t=0;for(let k=1;k<n;k++){t+=.055*Math.exp((rnd()+rnd()+rnd()-1.5)*.9);o.push({t,i:.45+.5*rnd()})}return{list:o,tail:rnd()<.4?.17:.06}} // 一次落雷平均 3～4 個回擊，相隔約 55 毫秒
function begin(s,o,rnd=Math.random){
  const D=Math.max(.7,s.km),air=o.rain>.05?.20:.085;
  return{...s,at:o.time,stroke:strokes(rnd),cell:CELL[Math.floor(rnd()*CELL.length)],flip:rnd()<.5?-1:1,
    top:Math.atan(1.25/D)/R,                                                        // 雲底約 1.25 公里高：2 公里外佔 32 度，10 公里外只剩 7 度
    body:s.ground?Math.min(1.25,1.9*Math.exp(-D*air)):0,                             // 雨越大、越遠，閃電本體越看不清楚
    glow:Math.min(1,1.15*Math.exp(-D/9))*(s.ground?1:.85),delay:D/.343}
}
/* 雷聲照距離晚到、變小、變悶；18 公里外聽不到。預覽中途離開就不響 */
function thunder(f,o){
  if(f.km>18||typeof document==='undefined')return;const pan=Math.max(-.8,Math.min(.8,((f.az-o.gaze[0])/o.gaze[2]-.5)*1.4));
  setTimeout(()=>{if(document.hidden||!live||!live.on||!!f.sim!==!!live.sim)return;const S=root.WxSfx;if(S&&S.triggerThunder)S.triggerThunder({km:f.km,pan})},f.delay*1000);
}
const envelope=(f,time)=>{const t=time-f.at;return t<0?0:t<.04?t/.04:Math.exp(-(t-.04)/.34)};
const channel=(f,time)=>{const t=time-f.at;let v=0;f.stroke.list.forEach((k,i)=>{const q=t-k.t;if(q>=0)v=Math.max(v,k.i*Math.exp(-q/(i===f.stroke.list.length-1?f.stroke.tail:.05)))});return v};
/* 每一格都問一次。o：{time,now,sim,on,rain,day,head,gaze:[左方位,下仰角,寬,高],center} → {glow,x,y,bolt} */
function step(o,rnd=Math.random){
  live=o;if(!o.on){flash=null;return null}
  if(!flash||o.time-flash.at>1.6){let s=null;
    if(o.sim){if(!simAt||simAt-o.time>20)simAt=o.time+1.6;if(o.time>=simAt){const d=.9+rnd()*rnd()*7;s={km:d,ground:rnd()<.7,az:o.gaze[0]+o.gaze[2]*(.12+.76*rnd()),sim:true};simAt=o.time+5+rnd()*9}}
    else{simAt=0;while(queue.length&&queue[0].go<o.now-4000)queue.shift();if(queue.length&&queue[0].go<=o.now){s=queue.shift();s.az=o.center+((s.dir-o.head+540)%360-180)}}
    if(s){flash=begin(s,o,rnd);thunder(flash,o)}}
  if(!flash)return null;
  const g=envelope(flash,o.time)*flash.glow*(1-.45*(o.day||0)),b=channel(flash,o.time)*flash.body;
  if(g<.004&&b<.004)return null;
  // 雲被照亮的中心在閃電鑽出雲底的地方，不是落地點
  const c=flash.cell,lean=flash.ground?(c[6]-c[5])*flash.flip*flash.top*c[4]:0;
  return{glow:g,x:Math.max(-1.6,Math.min(2.6,(flash.az+lean-o.gaze[0])/o.gaze[2])),y:Math.max(.05,Math.min(1.1,(flash.top*(flash.ground?.94:1.1)-o.gaze[1])/o.gaze[3])),bolt:b>.01?{az:flash.az,top:flash.top,cell:flash.cell,flip:flash.flip,on:b,km:flash.km}:null,km:flash.km,real:flash.sim?null:flash};
}
/* 照片貼圖：第一次需要時才下載（44 KB） */
let sheet=null;const image=()=>{if(!sheet){sheet=new Image();sheet.src='images/scene/bolts.webp?v='+V}return sheet.complete&&sheet.naturalWidth?sheet:null};
/* ── 卡片：今天頁與天氣頁，只有真的有雷才出現 ── */
const num=v=>v<10?v.toFixed(1):String(Math.round(v)),ago=ms=>{const m=Math.max(0,Math.round(ms/MIN));return m<1?tr('剛剛','baru saja'):tr(m+' 分鐘前',m+' menit lalu')},clock=ms=>{const d=new Date(ms);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function inner(){
  const s=summary(data,here(),Date.now());if(!s)return'';const t=s.trend<0?tr('正在靠近','mendekat'):s.trend>0?tr('正在遠離','menjauh'):'';
  return`<bolt-map aria-hidden="true"><canvas width="1" height="1"></canvas></bolt-map><div class="say"><small>${tr('最近的雷','Petir terdekat')}${t?` · <b>${t}</b>`:''}</small><strong>${num(s.close.km)}<i>${tr('公里','km')}</i></strong><span>${tr(toward(s.close.dir)+'方','Arah '+toward(s.close.dir))} · ${ago(Date.now()-s.close.t)}</span></div>
   <p>${s.level===2?tr('雷在 10 公里內，先進室內或車裡。最後一聲雷後再等 30 分鐘。','Petir dalam 10 km: masuk ke gedung atau mobil. Tunggu 30 menit setelah guntur terakhir.'):s.level===1?tr('雷雨離你不遠，出門前先看雷達。','Badai petir tidak jauh. Cek radar sebelum keluar.'):tr('雷雨還遠，聽到雷聲就先進室內。','Badai masih jauh. Masuk ruangan jika terdengar guntur.')}</p>
   <small class="src"><span>${tr(`30 分鐘內 ${NEAR} 公里內 ${s.count} 次`,`${s.count} kali dalam ${NEAR} km, 30 menit`)}</span> <span>${tr('中央氣象署','CWA')} ${clock(s.end)}</span></small>`;
}
/* 小雷達：你在中間，圈是 10、20、40 公里，點是每一次真的雷（越新越亮；圓點＝對地，空心＝雲間） */
function plot(cv){
  const s=summary(data,here(),Date.now()),w=cv.clientWidth;if(!s||!w)return;const k=Math.min(3,root.devicePixelRatio||1),n=Math.round(w*k),g=cv.getContext('2d');cv.width=cv.height=n;g.scale(k,k);const c=w/2,r=c-9,at=d=>r*Math.sqrt(d/NEAR),now=Date.now();
  const bg=g.createRadialGradient(c,c,2,c,c,r);bg.addColorStop(0,'#1d4270');bg.addColorStop(1,'#071630');g.fillStyle=bg;g.beginPath();g.arc(c,c,r+4,0,7);g.fill();
  for(const d of[10,20,40]){g.strokeStyle=d===10?'#ff9c8a':'#9cc7f35c';g.lineWidth=d===10?1.6:1;g.setLineDash(d===10?[]:[3,4]);g.beginPath();g.arc(c,c,at(d),0,7);g.stroke()}g.setLineDash([]);
  g.fillStyle='#d9e9fb';g.font='700 11px system-ui,sans-serif';g.textAlign='center';g.fillText(tr('北','U'),c,14);
  for(const q of s.near.slice(-400)){const age=(now-q.t)/(30*MIN),x=c+Math.sin(q.dir*R)*at(q.km),y=c-Math.cos(q.dir*R)*at(q.km),a=Math.max(.25,1-age*.8),col=`hsla(${52-age*30},100%,${74-age*18}%,${a})`;g.beginPath();g.arc(x,y,q.ground?3.1:2.6,0,7);if(q.ground){g.fillStyle=col;g.shadowColor='#ffe27a';g.shadowBlur=age<.2?8:0;g.fill();g.shadowBlur=0}else{g.strokeStyle=col;g.lineWidth=1.2;g.stroke()}}
  g.fillStyle='#ffc0b2';g.font='700 10px system-ui,sans-serif';g.fillText('10',c,c+at(10)+11);g.fillStyle='#fff';g.beginPath();g.arc(c,c,3.4,0,7);g.fill();g.strokeStyle='#4fb3ff';g.lineWidth=2;g.stroke();
}
const card=()=>{const h=inner(),s=h&&summary(data,here(),Date.now());return`<a class="v4-root x-bolt" href="radar2.html" data-bolt-card data-level="${s?s.level:0}"${h?'':' hidden'}>${h}</a>`};
function paint(){if(typeof document==='undefined'||!document.querySelectorAll)return;document.querySelectorAll('[data-bolt-card]').forEach(e=>{const h=inner(),s=h&&summary(data,here(),Date.now());if(h&&e.innerHTML!==h)e.innerHTML=h;e.hidden=!h;if(s)e.dataset.level=s.level;const cv=e.querySelector('canvas');if(h&&cv)plot(cv)})}
if(typeof customElements!=='undefined'&&typeof HTMLElement!=='undefined'&&!customElements.get('bolt-map'))customElements.define('bolt-map',class extends HTMLElement{connectedCallback(){requestAnimationFrame(()=>{const c=this.isConnected&&this.querySelector('canvas');if(c)plot(c)})}});
root.MyShiftBolt={near(p){pos=p?{lat:+p.lat,lon:+p.lon}:null;return load()},now:()=>summary(data,here(),Date.now()),toward,num,load,parse,unzip,around,summary,trend,plan,step,image,card,paint,due,CELL,get data(){return data},get queue(){return queue},_set(d,p){data=d;at=Date.now();fails=0;if(p)plan(d,p,at);paint()},_reset(){data=null;queue=[];flash=null;played=0;simAt=0;fails=0;same=0;tried=0;size=0}};
if(typeof document==='undefined'||!document.addEventListener)return;
const tick=()=>{if(!document.hidden)load()};
document.addEventListener('visibilitychange',tick);setInterval(()=>{tick();if(data&&!document.hidden)paint()},3e4);
if(document.readyState==='complete')setTimeout(tick,2500);else root.addEventListener('load',()=>setTimeout(tick,2500),{once:true});
})(typeof window!=='undefined'?window:globalThis);
