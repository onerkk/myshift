/* radar/page.js · 立體雷達頁：資料、主答案、時間軸、詳情
   資料來源：RainViewer（雷達實測）、JMA／NASA GIBS（Himawari 紅外線實測）、中央氣象署（雨量站、雷達外推、鄉鎮預報；直接讀公開檔，讀不到才走自己的雲端服務）、Open-Meteo（雲層路徑；衛星抓不到時的雲量模式）
   0–60 分的未來是本機推估，畫面上一律標「推估」。主答案由 RadarField.settle／say 決定，和天氣頁的雷達卡同一句話。 */
function returnToSchedule(){
  try{const from=new URL(document.referrer),root=new URL('./',location.href);if(from.origin===root.origin&&(from.pathname===root.pathname||from.pathname===root.pathname+'index.html')&&history.length>1){history.back();return false}}catch(e){}
  return true;
}
(function(){
'use strict';
const F=window.RadarField,R=window.RadarScene,N=R.N,$=id=>document.getElementById(id),B=document.body;
const store=k=>{try{return localStorage.getItem(k)}catch(e){return null}},keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},json=k=>{try{return JSON.parse(store(k)||'null')}catch(e){return null}};
const zh=store('sb_l')!=='id',t=(a,b)=>zh?a:b,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RV='https://api.rainviewer.com/public/weather-maps.json',CWA='https://cwa-forecast.onerkk.workers.dev',KEEP=7,O=window.WxOfficial,INDEX='./wx-index.json?v=466';
const ic=(n,s)=>window.UI3D?UI3D.icon(n,s):'',pad=n=>String(n).padStart(2,'0'),hm=ms=>{const d=new Date(ms);return pad(d.getHours())+':'+pad(d.getMinutes())},esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DIRS=zh?['北','東北','東','東南','南','西南','西','西北']:['utara','timur laut','timur','tenggara','selatan','barat daya','barat','barat laut'],dir=d=>DIRS[Math.round(d/45)%8];
const NAME=zh?['無雨','毛毛雨','小雨','中雨','大雨','豪雨級']:['tak hujan','gerimis','ringan','sedang','lebat','sangat lebat'];
let view,frames=[],motion=null,trust=null,live=0,minutes=0,future=60,playing=false,me=null,probe=null,place=null,gauge=null,pops=null,popScope='',town=null,sat=null,cloudWay=null,curve=[],verdict=null,counted=false,rev=0,busy=0,firstFix=true,geoMsg='',radarErr=false;

/* ── 靜態文字（印尼文） ── */
if(!zh){document.documentElement.lang='id';document.title='Radar 3D · My Shift';
  const s={back:'Kembali ke jadwal',cloudReload:'Muat ulang radar dan awan',prev:'Mundur 10 menit',next:'Maju 10 menit',legend:'Arti warna hujan',sheetClose:'Tutup',slider:'Waktu radar'};for(const k in s)$(k).setAttribute('aria-label',s[k]);
  const l={radarToggle:'Hujan',cloudToggle:'Awan',taiwanView:'Taiwan',tiltToggle:'Datar',mapMax:'Peta'};for(const k in l)$(k).lastElementChild.textContent=l[k];
  $('placeName').textContent='Radar langsung';$('radarStatus').textContent='menghubungkan';$('ansMain').textContent='Memeriksa langit di atas Anda…';$('ansSub').textContent='Membaca radar 60 menit terakhir';$('ftag').textContent='memuat';}
$('ansIcon').innerHTML=ic('compass',56);
$('legend').innerHTML=[[15,20],[20,30],[30,40],[40,50],[50,64]].map(d=>`<i style="background:linear-gradient(90deg,${[0,.25,.5,.75,1].map(k=>R.css(d[0]+(d[1]-d[0])*k,1)).join(',')})"></i>`).join('')+(zh?['毛毛雨','小雨','中雨','大雨','豪雨'].map(n=>`<span>${n}</span>`):[['ringan',2],['sedang',1],['lebat',2]].map(n=>`<span style="grid-column:span ${n[1]}">${n[0]}</span>`)).join('');

/* ── 場景 ── */
try{view=R.Scene.ok()?new R.Scene($('map'),$('gl'),$('over')):null}catch(e){console.warn(e);view=null}
if(!view){const g=$('gl').cloneNode();$('gl').replaceWith(g);view=new R.Flat($('map'),g,$('over'));$('tiltToggle').hidden=true}
view.zh=zh;window.radarView=view;window.lang=zh?'zh':'id'; // 共用模組（v4/bolt.js）看這個決定語言
const Z=window.MyShiftBolt;document.addEventListener('myshift:bolts',()=>{view.setBolts(Z.data?Z.data.list:[]);refreshAnswer();sheetRefresh()});
const layout=()=>{const max=B.classList.contains('is-max'),a=$('answer').getBoundingClientRect(),d=document.querySelector('.rx-dock').getBoundingClientRect(),land=innerHeight<=480&&innerWidth>innerHeight,wide=innerWidth>=820;
  document.documentElement.style.setProperty('--dock',(land||wide?0:Math.round(innerHeight-d.top))+'px');document.documentElement.style.setProperty('--ansb',Math.round(a.top+a.height)+'px');
  view.pads=land?{t:44,b:10,l:max?0:d.right}:wide?{t:60,b:140}:{t:max?60:a.top+a.height+4,b:innerHeight-d.top};
  view.avoid=[...document.querySelectorAll('.rx-rail button')].filter(b=>!max||b.id==='mapMax').map(b=>{const r=b.getBoundingClientRect();return[r.left-4,r.top-2,r.right+4,r.bottom+2]});if(land||wide)for(const r of[a,d])view.avoid.push([r.left,r.top,r.right,r.bottom]);
  view.resize();drawLine()};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));
const pin=(el,q)=>{if(!q){el.hidden=true;return}const p=view.project(q[0],0,q[1]);if(!p||p[0]<-40||p[0]>innerWidth+40||p[1]<-40||p[1]>innerHeight+40){el.hidden=true;return}el.hidden=false;el.style.transform=`translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0)`};
view.onoverlay=()=>{pin($('pinMe'),view.me);pin($('pinAt'),view.pin);syncRail()};
/* 玻璃底下現在多亮：把剛畫好的地圖縮成 9×18 的小樣，每塊玻璃照自己底下最亮的地方調暗。白雲飄過去字一樣清楚，夜裡也不會黑成一塊 */
const DE=document.documentElement,tiny=Object.assign(document.createElement('canvas'),{width:9,height:18}),tc=tiny.getContext('2d',{willReadFrequently:true});let toneAt=0,panes=null,barNow='';
function tone(){const now=performance.now();if(now-toneAt<(view.touching||view.fly_?320:1300)||DE.classList.contains('glass-lite'))return;toneAt=now;
  try{tc.drawImage($('gl'),0,0,9,18);const q=tc.getImageData(0,0,9,18).data;{let a=[0,0,0];for(let x=0;x<9;x++)for(let k=0;k<3;k++)a[k]+=q[x*4+k]/9;const bar='#'+a.map((v,k)=>Math.round(v*.36+[4,11,18][k]*.64).toString(16).padStart(2,'0')).join('');if(bar!==barNow){barNow=bar;const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=bar}} // 手機狀態列跟地圖上緣同色
    panes=panes||[document.querySelector('.rx-ans'),document.querySelector('.rx-dock'),document.querySelector('.rx-rail'),...document.querySelectorAll('.rx-top>.rx-round')];
    for(const e of panes){const r=e.getBoundingClientRect(),L=[];for(let y=Math.max(0,Math.floor(r.top/innerHeight*18));y<Math.min(18,Math.ceil(r.bottom/innerHeight*18));y++)for(let x=Math.max(0,Math.floor(r.left/innerWidth*9));x<Math.min(9,Math.ceil(r.right/innerWidth*9));x++){const k=(y*9+x)*4;L.push(q[k]*.3+q[k+1]*.59+q[k+2]*.11)}
      if(!L.length)continue;L.sort((a,b)=>b-a);const v=L[Math.floor(L.length*.08)],b=Math.max(.34,Math.min(.86,112/Math.max(1,v))).toFixed(2);if(e.dataset.b!==b){e.dataset.b=b;e.style.setProperty('--g-b',b)}}}catch(e){view.onframe=null}}
view.onframe=tone;
/* 手機跟不上時，先退掉玻璃的即時模糊（地圖每動一格就要重算一次），還不夠才降地圖畫質；記一天 */
let glassKeep=false;const glassOff=()=>{if(glassKeep||DE.classList.contains('glass-lite'))return false;DE.classList.add('glass-lite');return true};
try{const g=JSON.parse(localStorage.getItem('myshift.glass')||'null'),day=t=>Date.now()-t<864e5;glassKeep=!!(g&&g.keep);if(localStorage.getItem('nature_quality')==='subtle'||g&&!g.keep&&day(g.t)||day(+(store('_radar3d_lite')||0)))glassOff()}catch(e){}
view.onslow=()=>{const off=glassOff();if(off)keep('_radar3d_lite',String(Date.now()));return off};
const HOME={x:-.115,z:.125,d:2.02,tilt:.52,az:0},near=()=>view.me&&Math.hypot(view.cam.x-view.me[0],view.cam.z-view.me[1])<view.cam.d*.18&&view.cam.d<1.1;
const goMe=ms=>{const q=view.me;if(q)view.fly({x:q[0],z:q[1],d:.86,tilt:view.flatMode?0:.74,az:0},ms===undefined?1500:ms)},goHome=ms=>view.fly(Object.assign({},view.taiwan?HOME:{x:0,z:0,d:2.2,az:0},{tilt:view.flatMode?0:HOME.tilt}),ms===undefined?1400:ms);
let railState='';
function syncRail(){const n=near()?'tw':view.me?'me':'tw',f=view.cam.tilt<.14?'3d':'top',k=n+f;if(k===railState)return;railState=k;const a=$('taiwanView'),b=$('tiltToggle');a.dataset.go=n;a.innerHTML=ic(n==='me'?'pin':'flag',30)+`<span>${n==='me'?t('我這裡','Lokasi'):view.taiwan?t('全臺','Taiwan'):t('全區','Wilayah')}</span>`;b.innerHTML=ic(f==='3d'?'drop':'compass',30)+`<span>${f==='3d'?t('立體','3D'):t('俯視','Datar')}</span>`}
syncRail();

/* ── 位置 ── */
const w2p=q=>[(q[0]+1.5)/3*N,(q[1]+1.5)/3*N],pxkm=q=>{const la=R.toLL(q[0],q[1])[0];return N/(3*5.625*111.32*Math.cos(la*Math.PI/180))};
function inside(ring,x,y){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const abs=new Map();
function arc(i){if(!abs.has(i)){const a=view.geo.arcs[i],o=[[a[0],a[1]]];for(let k=2;k<a.length;k+=2)o.push([o[o.length-1][0]+a[k],o[o.length-1][1]+a[k+1]]);abs.set(i,o)}return abs.get(i)}
function townAt(q){const G=view.geo;if(!G||!view.taiwan)return null;const x=q[0]*G.k,y=q[1]*G.k,near=G.towns.map(T=>[T,(T[3]-x)**2+(T[4]-y)**2]).sort((a,b)=>a[1]-b[1]).slice(0,60);
  for(const[T]of near)for(const r of T[6]){let ring=[];for(const i of r){const a=i>=0?arc(i):arc(~i).slice().reverse();ring=ring.concat(ring.length?a.slice(1):a)}if(inside(ring,x,y))return T}return null}
const label=T=>T?(zh?T[0]+' · '+view.geo.counties[T[2]][0]:T[1]+' · '+view.geo.counties[T[2]][1]):'';
function setMe(lat,lon,src){
  const w=R.toW(lat,lon);if(view.taiwan&&(Math.abs(w[0])>1.25||Math.abs(w[1])>1.25))return elsewhere(lat,lon,src);
  me={lat,lon,src};view.setMe(lat,lon);placeMe();early();if(Z)Z.near({lat,lon});loadRain();loadPops();loadWay();if(firstFix){firstFix=false;goMe(calm?0:1900)}else if(!probe)refreshAnswer();refreshAnswer();
}
/* 不等大地圖，先把附近那一小塊抓來回答 */
function early(){since=Date.now();setTimeout(refreshAnswer,3600);if(!counted&&me&&window.MyShiftNowcast)MyShiftNowcast.refresh(+me.lat,+me.lon).then(()=>{if(!counted)refreshAnswer()}).catch(()=>{})}
function placeMe(){if(!me)return;const T=townAt(view.me);place=T?{town:T[0],county:view.geo.counties[T[2]][0]}:null;view.setTown(T);head();if(T&&!pops)loadPops()}
async function elsewhere(lat,lon,src){ // 不在臺灣：把 3×3 圖磚的中心移到使用者那裡，地形即時計算
  const n=64,p=lat*Math.PI/180,x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(p))/Math.PI)/2*n);R.ORG.x=x+.5;R.ORG.y=y+.5;view.taiwan=false;view.setTown(null);frames=[];motion=null;view.setFrames([]);view.setMotion(null);view.setCloud(null);sat=null;counted=false;
  me={lat,lon,src};view.setMe(lat,lon);view.cam.x=view.me[0];view.cam.z=view.me[1];head();early();loadRadar();loadSat(true);loadWay();firstFix=false;goMe();try{view.setWide(await R.remoteGround(x,y))}catch(e){}
}
function locate(){
  const saved=()=>{const m=json('_wxManual'),g=json('_wxPos');return m&&isFinite(m.lat)&&isFinite(m.lon)?{lat:+m.lat,lon:+m.lon,src:'manual'}:g&&isFinite(g.lat)&&isFinite(g.lon)?{lat:+g.lat,lon:+g.lon,src:'last'}:null};
  const fail=code=>{if(me&&me.src==='gps')return;const s=saved();geoMsg=code===1?t('定位未開啟','GPS tidak diizinkan'):t('抓不到定位','GPS tidak tersedia');if(s)setMe(s.lat,s.lon,s.src);else{head();refreshAnswer()}};
  if(!navigator.geolocation)return fail(0);
  // 先用上次的位置，不讓使用者盯著空畫面等 GPS
  const s=saved();if(s&&!me&&s.src==='last')setMe(s.lat,s.lon,'last');
  navigator.geolocation.getCurrentPosition(p=>{geoMsg='';setMe(p.coords.latitude,p.coords.longitude,'gps')},e=>fail(e&&e.code),{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
}
function head(){
  const T=probe?probe.town:me&&view.me?townAt(view.me):null,name=probe?(T?(zh?T[0]:T[1]):t('海上這一點','Titik di laut')):T?(zh?T[0]:T[1]):me?t('你的位置','Lokasi Anda'):t('即時雷達','Radar langsung');$('placeName').textContent=name;
  const s=$('radarStatus'),L=frames[frames.length-1],age=L?Math.max(0,Math.round((Date.now()/1000-L.time)/60)):0;
  s.dataset.k=radarErr?'bad':L?(age>25?'wait':'ok'):'wait';s.textContent=radarErr?t('雷達連不上','Radar gagal'):L?t(`雷達 ${hm(L.time*1000)} · ${age} 分前`,`Radar ${hm(L.time*1000)} · ${age} mnt lalu`):t('讀取雷達中','Memuat radar');
  const c=$('probeClose');c.hidden=!probe;if(probe)c.textContent=me?t('回到我的位置','Kembali ke lokasi saya'):t('取消選取','Batalkan');
}

/* ── 雷達 ── */
const work=n=>{busy+=n;B.classList.toggle('is-busy',busy>0)};
const tileCv=document.createElement('canvas');tileCv.width=tileCv.height=512;const tx=tileCv.getContext('2d',{willReadFrequently:true});
async function fill(host,f,my){ // 一張雷達＝9 塊圖磚，逐塊還原成 dBZ
  const x0=R.ORG.x-1.5,y0=R.ORG.y-1.5,data=new Uint8Array(N*N);let ok=0,hit=0;
  const jobs=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++)jobs.push(R.img(`${host}${f.path}/512/6/${(x0+i+64)%64}/${y0+j}/2/1_1.png`).then(im=>{if(my!==rev)return;tx.clearRect(0,0,512,512);tx.drawImage(im,0,0);hit+=F.decode(tx.getImageData(0,0,512,512).data,data,j*512*N+i*512,N,512,512);ok++}).catch(()=>{}));
  await Promise.all(jobs);return ok?{time:f.time,data,ok,hit}:null;
}
async function loadRadar(){
  const my=++rev;work(1);
  try{
    const r=await fetch(RV,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();
    const list=((d.radar&&d.radar.past)||[]).filter(f=>f&&isFinite(f.time)&&String(f.path).startsWith('/v2/radar/')).sort((a,b)=>a.time-b.time).slice(-KEEP);if(!list.length)throw new Error('no frames');
    const have=new Map(frames.filter(f=>f.ok===9).map(f=>[f.time,f])),got=[],first=!frames.length,last=list[list.length-1].time;radarErr=false;list.forEach(f=>{f.minutes=Math.round((f.time-last)/60)});
    // 主答案只需要最新、10 分前、30 分前三張：先抓這三張就先回答，其餘在背景補齊給時間軸用
    const need=F.three(list).reverse(),order=[...need,...list.slice().reverse().filter(f=>!need.includes(f))];let said=false;
    for(const f of order){const q=have.get(f.time)||await fill(d.host,f,my);if(my!==rev)return;if(q){got.push(q);got.sort((a,b)=>a.time-b.time)}
      if(first&&q&&got.length===1)publish(got.slice());else if(first&&!said&&need.every(n=>got.some(g=>g.time===n.time))){said=true;publish(got.slice(),true)}}
    if(!got.length)throw new Error('no tiles');publish(got,true);
  }catch(e){if(my===rev){radarErr=true;if(!frames.length){$('ftag').dataset.k='past';$('ftag').textContent=t('沒有資料','Tidak ada data')}head();refreshAnswer()}}
  finally{work(-1)}
}
function publish(list,done){
  const was=live,atNow=!frames.length||Math.abs(minutes)<1;list.forEach(f=>{f.minutes=Math.round((f.time-list[list.length-1].time)/60)});frames=list;live=list[list.length-1].time;
  view.setFrames(list);if(!B.classList.contains('is-ready'))B.classList.add('is-ready');
  setTimeout(()=>{if(frames!==list)return;motion=list.length>1?F.motion(list,N):null;counted=!!done&&list.length>1;view.setMotion(motion); // 先上畫面的第一張還不能下結論；全部讀完仍算不出方向，代表整張圖沒什麼雨
    
    if(list.length>=5){const q=view.me||[-.155,.115],p=w2p(q);trust=F.verify(list,N,p[0],p[1],pxkm(q),260)}else trust=null;ranges();showMotion();refreshAnswer()},30);
  if(!atNow&&was)minutes=Math.max(frames[0].minutes,minutes-(live-was)/60);ranges();show(atNow?0:minutes);head();refreshAnswer();
}
const nowMin=()=>frames.length?Math.max(0,Math.min(45,(Date.now()/1000-live)/60)):0;
function ranges(){future=Math.min(90,Math.ceil((60+nowMin())/5)*5);if(!motion&&!counted)future=0;const s=$('slider');s.min=frames.length>1?frames[0].minutes:-60;s.max=future||0}
function showMotion(){const el=$('ncMotion');if(!motion||!frames.length){el.innerHTML='';return}const q=view.pin||view.me||[-.155,.115],p=w2p(q),o=F.flow(motion,p[0],p[1],[0,0]),k=60/pxkm(q),v=Math.hypot(o[0],o[1])*k,deg=(Math.atan2(o[0],-o[1])*180/Math.PI+360)%360;motion.at={v,deg};
  el.innerHTML=v<4?t('雨區幾乎不動','Hujan hampir diam'):`<svg width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${deg.toFixed(0)}deg)"><path d="M12 3 19 20l-7-4-7 4Z" fill="#fff" stroke="#0a1524" stroke-width="1"/></svg>${t(`往${dir(deg)} ${Math.round(v)} 公里／時`,`ke ${dir(deg)} ${Math.round(v)} km/j`)}`}

/* ── 時間 ── */
function show(m){minutes=Math.max(+$('slider').min,Math.min(+$('slider').max,m));view.setMinutes(minutes);view.boltAt=Math.abs(minutes)<1?0:(live+minutes*60)*1000;if(view.bolts&&view.bolts.length)view.ovDirty=view.dirty=true;const s=$('slider'),ms=(live+minutes*60)*1000;if(document.activeElement!==s||playing)s.value=String(Math.round(minutes));
  if(!frames.length)return;const k=minutes>.5?'fore':minutes>-.5?'live':'past',tag=$('ftag'),dn=Math.round((ms-Date.now())/60000);$('ftime').textContent=hm(ms);
  if(tag.dataset.k!==k||k!=='live'){tag.dataset.k=k}tag.textContent=k==='live'?t('最新實測','Terbaru'):k==='past'?t('實測・','Tercatat · ')+t(`${-dn} 分前`,`${-dn} mnt lalu`):t('推估・','Perkiraan · ')+(dn>1?t(`${dn} 分後`,`${dn} mnt lagi`):t('現在','sekarang'));
  s.setAttribute('aria-valuetext',hm(ms)+' '+tag.textContent);drawLine()}
let hold=0;
function setPlay(v){playing=v&&frames.length>1;$('play').setAttribute('aria-pressed',String(playing));$('play').setAttribute('aria-label',playing?t('暫停','Jeda'):t('播放','Putar'));hold=0;if(playing&&minutes>=+$('slider').max-1)show(+$('slider').min)}
let lt=0;(function run(now){requestAnimationFrame(run);const dt=Math.min(100,now-(lt||now));lt=now;if(!playing||document.hidden)return;if(hold>0){hold-=dt;if(hold<=0)show(+$('slider').min);return}const m=minutes+dt*(calm?.008:.0135);if(m>=+$('slider').max){show(+$('slider').max);hold=1100}else show(m)})(0);
function step(d){setPlay(false);const g=frames.map(f=>f.minutes);for(let q=10;q<=future;q+=10)g.push(q);const n=d>0?g.find(x=>x>minutes+.5):g.slice().reverse().find(x=>x<minutes-.5);if(n!==undefined)show(n)}

/* ── 這個位置的雨勢曲線與主答案 ── */
/* 和天氣頁用同一塊圖、同一套算法（F.local）；同一批雷達、同一塊只算一次 */
let near3={key:''},since=0; // since：開始看這個位置的時間
function around(b){const key=[live,frames.length,frames[0].time,b.x0,b.y0,b.w,b.h].join();if(near3.key!==key)near3=Object.assign({key},F.local(frames,N,R.ORG.x-1.5,R.ORG.y-1.5,b));return near3}
function refreshAnswer(){
  const q=probe?probe.w:view.me,ll=probe?probe.ll:me?[+me.lat,+me.lon]:null,g=ll?groundAt(ll):null,ready=!ll||!view.taiwan||land.has(keyOf(ll))||Date.now()-since>3500;verdict=null;curve=[]; // 雨量站還沒回來時最多等 3.5 秒，免得答案先說一種又改口
  if(frames.length&&q){const p=w2p(q),b=F.block(ll[0],ll[1]),L=around(b);curve=F.series(L.frames,L.motion,b.n,b.x,b.y,b.k,frames[0].minutes,future,2);
    const v=F.answer(curve,nowMin(),g.ground==='now'?true:null);if(ready&&counted)verdict=F.settle(v,g);
    if(verdict)verdict.near=F.nearest(frames[frames.length-1].data,N,p[0],p[1],pxkm(q),300)}
  // 大地圖還在下載：先用天氣頁那三張小圖（多半已經在手機裡）回答，算法一樣，大圖讀完再換成自己的
  if(!verdict&&ready&&!probe&&me&&window.MyShiftNowcast){verdict=F.settle(MyShiftNowcast.read(ll[0],ll[1],g.ground==='now'),g);if(verdict)verdict.early=true}
  paintAnswer();drawLine();
}
let shown='';
function paintAnswer(){
  let st='wait',icon='compass',main='',sub='';const v=verdict,day=()=>(view.env?view.env().day:1)>.4;
  const nearTxt=()=>v.early?'':!v.near?t('方圓 300 公里沒有雨區','Tak ada hujan dalam 300 km'):t(`最近的雨區在${dir(v.near.deg)}方 ${Math.round(v.near.km)} 公里`,`Hujan terdekat ${Math.round(v.near.km)} km di ${dir(v.near.deg)}`);
  if(radarErr&&!frames.length){st='bad';icon='wfog';main=t('雷達暫時連不上','Radar tidak bisa dimuat');sub=t('點右上角重新讀取，或稍後自動再試','Ketuk muat ulang di kanan atas')}
  else if(!v&&(probe||me)){const wet=!probe&&groundAt([+me.lat,+me.lon]).ground==='now';if(wet){st='raining';icon='wrain'}main=wet?t('現在有雨','Sedang hujan'):probe?t('正在看那裡的上空…','Memeriksa langit di sana…'):t('正在看你的上空…','Memeriksa langit…');sub=t('正在推估接下來 1 小時','Menghitung 1 jam ke depan')}
  else if(!v&&!frames.length){main=t('正在讀取雷達…','Memuat radar…');sub=t('讀取最近 60 分鐘的雷達','Membaca radar 60 menit terakhir')}
  else if(!v){st='ask';icon='pin';main=t('點一下地圖上的地方','Ketuk tempat di peta');sub=(geoMsg?geoMsg+t('。','. '):'')+t('看那裡接下來會不會下雨','untuk melihat apakah akan hujan')}
  else{
    const q=F.say(v,zh),block=!probe&&pops&&pops[0];st=q.st;main=q.main;sub=q.sub;
    icon=q.icon==='u'?'umbrella':q.icon?['sun','wdrizzle','wrain','wrain','wheavy','wstorm'][q.icon]:v.near&&v.near.km<60?(day()?'wpartd':'wpartn'):day()?'sun':'moon';
    // 官方降雨機率是「這 3 小時」的，不是「1 小時內」的，照原本的時段寫
    if(st==='dry')sub=block&&block.pop>=50?t(`氣象署預報 ${pad(block.h)}～${pad(block.to)} 時降雨機率 ${block.pop}%`,`Peluang CWA ${pad(block.h)}–${pad(block.to)}: ${block.pop}%`):nearTxt();
  }
  // 雷在 10 公里內比會不會下雨更要緊
  const near=Z&&!probe&&view.taiwan?Z.now():null;if(near&&near.level===2)sub=t(`${Z.num(near.close.km)} 公里外打雷，先進室內或車裡`,`Petir ${Z.num(near.close.km)} km dari sini, masuk ruangan`);
  const key=st+icon+main+sub;if(key===shown)return;shown=key;const a=$('answer');a.dataset.state=st;$('ansMain').innerHTML=main;$('ansSub').textContent=sub;const i=$('ansIcon');i.innerHTML=ic(icon,56);i.classList.remove('pop');void i.offsetWidth;i.classList.add('pop');requestAnimationFrame(layout);
}
/* 時間軸：每一格是這個位置那一刻的雨勢，顏色和地圖一致 */
const tl=$('tl'),cx=tl.getContext('2d');
function drawLine(){
  const r=tl.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),w=r.width,h=r.height;if(w<10)return;if(tl.width!==Math.round(w*d)||tl.height!==Math.round(h*d)){tl.width=Math.round(w*d);tl.height=Math.round(h*d)}
  const c=cx,s=$('slider'),a=+s.min,b=Math.max(a+1,+s.max),P=11,X=m=>P+(m-a)/(b-a)*(w-P*2),base=h-19,top=7;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const xl=X(0),nw=nowMin(),xn=X(Math.min(b,nw));
  // 實測／推估兩個底色區
  const zone=(x0,x1,f,rl,rr)=>{c.beginPath();c.roundRect(x0,top-5,Math.max(0,x1-x0),base-top+9,[rl,rr,rr,rl]);c.fillStyle=f;c.fill()};zone(P-7,xl,'rgba(255,255,255,.10)',14,b>0?0:14);if(b>0){zone(xl,w-P+7,'rgba(255,210,122,.12)',0,14);c.save();c.beginPath();c.roundRect(xl,top-5,w-P+7-xl,base-top+9,[0,14,14,0]);c.clip();c.strokeStyle='rgba(255,210,122,.13)';c.lineWidth=1;for(let x=xl-60;x<w;x+=7){c.beginPath();c.moveTo(x,base+4);c.lineTo(x+60,top-5);c.stroke()}c.restore()}
  c.font='700 11px "MS Num","Noto Sans TC",system-ui,sans-serif';c.textBaseline='alphabetic';
  const wet=curve.some(p=>p.dbz>=12||p.chance>.1);
  if(curve.length){const bw=Math.max(2,(w-P*2)/curve.length-1.4);for(const p of curve){const x=X(p.t),v=p.fore?Math.max(p.dbz,p.chance>.35?15:0):p.dbz,q=Math.max(0,Math.min(1,(v-6)/46));if(v<11){c.fillStyle='rgba(255,255,255,.20)';c.fillRect(x-1,base-2,2,2);continue}const hh=5+q*(base-top-9);c.fillStyle=R.css(Math.max(16,v),p.fore?.40+.55*Math.min(1,p.chance+.15):1);c.beginPath();c.roundRect(x-bw/2,base-hh,bw,hh,[2.4,2.4,0,0]);c.fill();c.fillStyle=`rgba(255,255,255,${p.fore?.28:.5})`;c.fillRect(x-bw/2,base-hh,bw,1.3)}}
  if(!wet&&curve.length){c.fillStyle='rgba(230,240,252,.72)';c.font='600 12px "MS Num","Noto Sans TC",system-ui,sans-serif';c.textAlign='center';const y=(top+base)/2+3;c.fillText(t('過去 1 小時沒雨','Tadi tidak hujan'),(P+xl)/2,y);if(b>0)c.fillText(t('接下來沒雨','Nanti tidak hujan'),(Math.max(xl,xn)+w-P)/2+2,y)}
  // 刻度
  if(live){c.font='600 11px "MS Num",system-ui,sans-serif';const st=w<300?30:20,t0=Math.ceil((live/60+a)/st)*st;c.textAlign='center';for(let q=t0;q<=live/60+b;q+=st/ (st===20?2:3)){const m=q-live/60,x=X(m),big=Math.round(q)%st===0;c.fillStyle=big?'rgba(230,240,252,.5)':'rgba(230,240,252,.24)';c.fillRect(x-.5,base+4,1,big?4:2.5);if(big&&x>18&&x<w-18&&Math.abs(x-xn)>32){c.fillStyle='rgba(222,234,248,.72)';c.fillText(hm(q*60000),x,h-2)}}
    c.fillStyle='#8df5c8';c.fillRect(xn-1,top-5,2,base-top+11);c.font='800 11px "MS Num","Noto Sans TC",system-ui,sans-serif';c.fillText(t('現在','Kini'),Math.max(14,Math.min(w-14,xn)),h-2)}
  // 游標
  const x=X(minutes);c.shadowColor='rgba(0,8,20,.7)';c.shadowBlur=6;c.shadowOffsetY=2;c.fillStyle='#fff';c.fillRect(x-1.25,top-4,2.5,base-top+8);c.beginPath();c.arc(x,top+1,7,0,7);c.fill();c.shadowColor='transparent';c.fillStyle=minutes>.5?'#f5b84a':'#2fbd81';c.beginPath();c.arc(x,top+1,3.6,0,7);c.fill();
}

/* ── 點地圖看別的地方 ── */
/* 從班表點進來時手快點了兩下，第二下會落在剛打開的地圖上，變成「海上這一點」。畫面出現後 1.1 秒內的點擊不算 */
let shownAt=performance.now();addEventListener('pageshow',()=>{shownAt=performance.now()});
view.ontap=(x,z)=>{if(performance.now()-shownAt<1100||Math.max(Math.abs(x),Math.abs(z))>1.35)return;const w=[x,z];if(view.me&&!probe&&Math.hypot(x-view.me[0],z-view.me[1])<view.cam.d*.03)return openSheet();probe={w,town:townAt(w),ll:R.toLL(x,z)};since=Date.now();setTimeout(refreshAnswer,3600);view.setPin(w);loadGround(probe.ll);const p=$('pinAt');p.classList.remove('drop');void p.offsetWidth;p.classList.add('drop');hint();head();showMotion();refreshAnswer();
  // 選到的點若被面板遮住，移到看得見的範圍中央
  const s=view.project(x,0,z);if(s&&(s[1]<view.pads.t+40||s[1]>innerHeight-view.pads.b-20))view.fly({x,z},500)};
$('probeClose').onclick=()=>{probe=null;view.setPin(null);head();showMotion();refreshAnswer();if(view.me)goMe(900)};
function hint(m){const h=$('hint');clearTimeout(hint.t);if(!m){h.hidden=true;return}h.textContent=m;h.hidden=false;hint.t=setTimeout(()=>{h.hidden=true},4200)}

/* ── 雲：衛星實測優先；抓不到才用模式雲量 ── */
let satRev=0,satAt=0;
async function loadSat(force){
  if(!force&&Date.now()-satAt<9*60000)return;satAt=Date.now();const my=++satRev;work(1);
  try{for(const src of['jma','gibs']){let list=[];try{list=await SatelliteCloud.publishedFrames(src,Date.now())}catch(e){continue}
      for(const f of list){const q=await satellite(f,my);if(my!==satRev)return;if(q){sat={src,name:t(f.name,src==='jma'?'JMA Himawari':'NASA GIBS / Himawari'),time:f.time,part:q.part};view.setCloud(q.data,q.n);sheetRefresh();return}}}
    await modelCloud(my)}
  finally{work(-1)}
}
async function satellite(f,my){
  const k=Math.pow(2,f.maxNativeZoom-6),X0=(R.ORG.x-1.5)*k,Y0=(R.ORG.y-1.5)*k,W=3*k,n=Math.round(W*256),c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true}),jobs=[];let ok=0,all=0;
  for(let j=Math.floor(Y0);j<Y0+W;j++)for(let i=Math.floor(X0);i<X0+W;i++){all++;jobs.push(R.img(SatelliteCloud.tileUrl(f,{z:f.maxNativeZoom,x:i,y:j})).then(im=>{SatelliteCloud.inspectImage(im);x.drawImage(im,(i-X0)*256,(j-Y0)*256);ok++}).catch(()=>{}))}
  await Promise.race([Promise.all(jobs),new Promise(r=>setTimeout(r,15000))]);if(my!==satRev||ok<all*.6)return null;
  // 紅外線亮度 → 雲量：越白越冷越高。NASA 圖把最冷的雲頂上色，有顏色的一律視為最高
  const p=x.getImageData(0,0,n,n).data,o=new Uint8Array(n*n),lo=f.source==='jma'?44:122,hi=f.source==='jma'?168:182;for(let i=0,q=0;q<o.length;i+=4,q++){if(p[i+3]<16)continue;const a=Math.max(p[i],p[i+1],p[i+2]),b=Math.min(p[i],p[i+1],p[i+2]),v=a-b>36?1:Math.max(0,Math.min(1,(a-lo)/(hi-lo)));o[q]=Math.round(Math.pow(v,.92)*255)}
  return{data:o,n,part:ok<all};
}
async function modelCloud(my){
  try{const C=window.CloudForecast,nw=R.toLL(-1.45,-1.45),se=R.toLL(1.45,1.45),g=C.createCloudMapGrid({north:nw[0],south:se[0],east:se[1],west:nw[1]}),r=await fetch(C.createCloudMapUrl(g),{cache:'no-store'});if(!r.ok)throw 0;const q=C.parseCloudMapData(await r.json(),g,me||{lat:23.6,lon:120.9});if(my!==satRev)return;if(!q.ok)throw 0;
    const n=192,o=new Uint8Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const ll=R.toLL((x+.5)/n*3-1.5,(y+.5)/n*3-1.5),G=q.grid,gx=(ll[1]-G.west)/(G.east-G.west)*(G.columns-1),mr=l=>Math.asinh(Math.tan(l*Math.PI/180)),gy=(mr(G.north)-mr(ll[0]))/(mr(G.north)-mr(G.south))*(G.rows-1);if(gx<0||gy<0||gx>G.columns-1||gy>G.rows-1)continue;const v=C.interpolateGrid(q.values,G.columns,G.rows,gx,gy);o[y*n+x]=v===null?0:Math.round(Math.max(0,v-20)/80*205)}
    sat={src:'model',name:t('衛星未取得・目前為模式雲量','Satelit gagal · awan dari model'),time:q.time};view.setCloud(o,n)}
  catch(e){if(my===satRev){sat={src:'none',name:t('雲圖暫時讀不到','Citra awan tidak tersedia')};view.setCloud(null);satAt=0}}
  sheetRefresh();
}

/* ── 雨量站、逐時機率、雲層路徑 ── */
const obsMs=v=>{let s=String(v||'').trim();if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(s))s=s.replace(' ','T')+'+08:00';const n=Date.parse(s);return isFinite(n)?n:NaN};
const mm=v=>!v?null:v.note==='trace'?{v:0,s:t('微量','jejak'),trace:true}:v.note==='dry6h'?{v:0,s:'0'}:v.note!=='ok'||v.mm===null||v.mm===undefined?null:{v:+v.mm,s:v.mm>=10?String(Math.round(v.mm)):String(Math.round(v.mm*10)/10)};
/* 一個位置的地面資料：附近雨量站、氣象署用雷達外推的 1 小時雨量。每分鐘最多查一次 */
const land=new Map(),keyOf=q=>Number(q[0]).toFixed(3)+','+Number(q[1]).toFixed(3);
function groundAt(q){const L=land.get(keyOf(q)),next=L&&L.next&&Date.now()-L.next.at<45*60000?L.next:null,s=json('_rainNow'),told=s&&s.wet&&Date.now()-s.ts<10*60000&&Math.abs(s.lat-q[0])<.02&&Math.abs(s.lon-q[1])<.02;const near=O&&L?O.ground(L.gauge):'none',ground=told?'now':near;return{ground,sofar:near==='none'?0:O.sofar(ground,L.gauge.rain1h),mm:next?next.value||0:null,gauge:L?L.gauge:null,next}}
async function loadGround(q,force){
  if(!O||!view.taiwan)return null;const k=keyOf(q),old=land.get(k);if(old&&!force&&Date.now()-old.at<55000)return old;
  const pos={lat:+q[0],lon:+q[1]},ix=await O.loadIndex(INDEX).catch(()=>null),fresh=old&&old.next&&Date.now()-old.next.at<24*60000,[g,next]=await Promise.all([ix?O.gauge(pos,{index:ix}).catch(()=>null):null,fresh?old.next:O.cells('next',pos).catch(()=>null)]);
  const o={at:Date.now(),gauge:g||old&&old.gauge||null,next:next||old&&old.next||null};land.set(k,o);if(land.size>40)land.delete(land.keys().next().value);
  refreshAnswer();sheetRefresh();return o;
}
const amount=v=>v===null||v===undefined?null:v>0&&v<.1?{v:0,s:t('微量','jejak'),trace:true}:{v:+v,s:v>=10?String(Math.round(v)):String(Math.round(v*10)/10)};
async function loadRain(){
  if(!me||!view.taiwan)return;const q=[me.lat,me.lon],L=await loadGround(q),g=L&&L.gauge,age=ms=>isFinite(ms)?Math.max(0,Math.round((Date.now()-ms)/60000)):9999;
  if(g&&age(obsMs(g.obsTime))<=60){const ms=obsMs(g.obsTime);gauge={station:g.stationName,ms,age:age(ms),km:g.distanceKm,cells:[g.rain10Min,g.rain1h,g.rain3h,g.rain24h].map(amount),local:age(ms)<=30&&g.distanceKm<=10}}
  else try{const r=await fetch(`${CWA}?rain=1&lat=${me.lat}&lon=${me.lon}`,{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();if(!d.ok||!d.rain)throw 0;
    const ms=obsMs(d.obsTime),km=Number(d.distanceKm),q=['min10','hr1','hr3','hr24'].map(k=>mm(d.rain[k])),v=i=>q[i]?q[i].trace?.01:q[i].v:null;
    gauge={station:d.station||t('最近的雨量站','Stasiun terdekat'),ms,age:age(ms),km,cells:q,local:age(ms)<=30&&km<=10};
    // 官方檔案讀不到時，主答案也用這一站
    const k=keyOf([me.lat,me.lon]);land.set(k,{at:Date.now(),next:L&&L.next||null,gauge:{obsTime:new Date(ms).toISOString(),distanceKm:km,rain10Min:v(0),rain1h:v(1)}})}
  catch(e){gauge=gauge&&Date.now()-gauge.ms<30*60000?gauge:{bad:true}}
  if(!probe)refreshAnswer();sheetRefresh();
}
const hourKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}`,clean=s=>String(s||'').replace(/台/g,'臺').replace(/\s/g,'');
/* 官方鄉鎮預報的降雨機率，一格 3 小時；從現在這一格開始列 4 格 */
async function loadPops(){
  if(!me||!view.taiwan)return;const blocks=list=>list.filter(b=>b.e>Date.now()).slice(0,4).map(b=>({h:new Date(b.s).getHours(),to:new Date(b.e).getHours()||24,ms:b.s,pop:b.pop,wmo:b.code}));
  try{
    const ix=O?await O.loadIndex(INDEX).catch(()=>null):null,f=ix?await O.forecast(place,{lat:me.lat,lon:me.lon},{index:ix,previous:town}).catch(()=>null):null;
    if(f&&f.near&&f.near.pop.length){town=f;popScope=clean(f.town);pops=blocks(f.near.pop.map(p=>({s:p[0],e:p[1],pop:p[2],code:(f.near.sky.find(x=>x[0]<=p[0]&&p[0]<x[1])||[])[2]??2})))}
    else{
      const get=async(a,b)=>{const r=await fetch(`${CWA}?lat=${a}&lon=${b}`,{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();if(!d.ok||!d.hourly)throw 0;return d};let d=await get(me.lat,me.lon);
      // 這個服務用最近距離挑縣市，縣界附近會挑錯（例：鹽水區被配到嘉義縣）→ 用內建行政區界核對，不符就改用該縣市中心重查
      if(place&&clean(d.county)&&clean(d.county)!==clean(place.county)){const c=view.geo.counties.find(q=>q[0]===place.county),ll=c&&R.toLL(c[2]/view.geo.k,c[3]/view.geo.k),e=ll&&await get(ll[0].toFixed(4),ll[1].toFixed(4));d=e&&clean(e.county)===clean(place.county)?e:null}
      if(!d)throw 0;popScope=d.scope==='county'?clean(d.county):clean(d.town)||clean(d.county);
      const s0=Math.floor((Date.now()+288e5)/108e5)*108e5-288e5;pops=blocks([0,1,2,3].map(i=>{const s=s0+i*108e5,c=[0,1,2].map(k=>d.hourly[hourKey(new Date(s+k*36e5))]).find(x=>x&&typeof x.pop==='number');return{s,e:s+108e5,pop:c?c.pop:null,code:c?c.wmo:2}}).filter(b=>b.pop!==null))}
    if(!pops.length)pops=null;
  }catch(e){pops=null}if(!probe)refreshAnswer();sheetRefresh();
}
async function loadWay(){
  if(!me||!window.CloudForecast)return;try{const r=await fetch(CloudForecast.createUrl(me.lat,me.lon),{cache:'no-store'});if(!r.ok)throw 0;const q=CloudForecast.build(await r.json(),{lat:me.lat,lon:me.lon,now:Date.now()});cloudWay=q.ok?q:null}catch(e){cloudWay=null}
  view.path=cloudWay&&cloudWay.bearing!==null?cloudWay.points.map(p=>{const w=R.toW(p.lat,p.lon);return{x:w[0],z:w[1]}}):null;if(!view.path)view.show.path=false;view.touch();sheetRefresh();
}

/* ── 詳情面板 ── */
const LV=[[17,'0.3–1','kira 0,3–1'],[25,'1–3','1–3'],[35,'3–12','3–12'],[45,'12–50','12–50'],[54,'50＋','50+']];
function dial(deg,v){const k=[];for(let i=0;i<24;i++){const a=i*15*Math.PI/180,r=i%6?44:41;k.push(`<line x1="${52+Math.sin(a)*r}" y1="${52-Math.cos(a)*r}" x2="${52+Math.sin(a)*48}" y2="${52-Math.cos(a)*48}" stroke="${i%6?'#fff5':'#fffc'}" stroke-width="${i%6?1:2}"/>`)}
  return`<svg class="rx-dial" viewBox="0 0 104 104" aria-hidden="true"><defs><radialGradient id="dg" cx=".35" cy=".25"><stop offset="0" stop-color="#3b5a80"/><stop offset="1" stop-color="#0c1a2c"/></radialGradient><linearGradient id="dn" x2="0" y2="1"><stop offset="0" stop-color="#b9ffe0"/><stop offset="1" stop-color="#2fbd81"/></linearGradient></defs><circle cx="52" cy="52" r="51" fill="url(#dg)" stroke="#fff4"/>${k.join('')}<text x="52" y="25" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${t('北','U')}</text>${v<4?'<circle cx="52" cy="52" r="7" fill="url(#dn)"/>':`<g transform="rotate(${deg.toFixed(0)} 52 52)"><path d="M52 18 66 74 52 65 38 74Z" fill="#0006" transform="translate(2 4)"/><path d="M52 18 66 74 52 65Z" fill="#2fbd81"/><path d="M52 18 38 74 52 65Z" fill="url(#dn)"/></g>`}</svg>`}
/* 三樣依據各是什麼，以及這種組合實際下了幾成 */
function whyHtml(){
  const v=verdict;if(!v||!v.level)return'';const g=groundAt(probe?probe.ll:[me.lat,me.lon]),G=g.gauge,near=G&&g.ground!=='none',km=near?(G.distanceKm<10?Number(G.distanceKm).toFixed(1):Math.round(G.distanceKm)):'',so=near?amount(G.rain1h):null,sum=so&&so.v>0?so.s:'';
  const radar={raining:t('雨區現在就在上空','awan hujan tepat di atas'),gauge:t('上空的回波很弱','pantulan lemah'),soon:t('雨區正往這裡移動','hujan bergerak ke sini'),graze:t('雨區會從附近擦過','hujan lewat di dekat sini'),dry:t('1 小時內沒有雨區會到','tidak ada hujan yang tiba')}[v.state];
  const rows=[[t('雨區推估','Gerak hujan'),radar],[t('附近雨量站','Stasiun hujan'),near?esc(G.stationName||t('最近一站','terdekat'))+` ${km} km・`+{now:t('正量到雨','sedang hujan')+(sum?t(`，1 小時 ${sum} mm`,`, ${sum} mm/jam`):''),past:sum?t(`1 小時內量到 ${sum} mm`,`${sum} mm dalam 1 jam`):t('1 小時內有微量雨','jejak hujan dalam 1 jam'),dry:t('1 小時沒量到雨','kering 1 jam')}[g.ground]:t('10 公里內沒有讀數','tidak ada dalam 10 km')]];
  if(g.next)rows.push([t('氣象署雷達外推','Ekstrapolasi CWA'),g.mm>=.05?t(`1 小時約 ${g.mm>=10?Math.round(g.mm):Math.round(g.mm*10)/10} mm`,`±${Math.round(g.mm*10)/10} mm/jam`):t('1 小時沒有雨','kering 1 jam')]);
  return`<dl class="rx-why">${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl><p>${!view.taiwan?t('臺灣以外沒有雨量站可以對照，只依雷達回波判斷。','Di luar Taiwan hanya berdasarkan pantulan radar, tanpa stasiun hujan.'):t(`這種情況，雨量站 1 小時內真的量到雨的大約 ${v.chance}%${v.state==='soon'?'；寫的時間範圍，10 次約 7 次對':''}。用 2026/12/14～29 共 15 天、1,335 個雨量站對照。臺灣夏天的雷雨還沒有資料，只在國外的夏天確認過兩頭一樣準：強回波會下、沒有雨區就不會下。`,`Dalam keadaan seperti ini, sekitar ${v.chance}% stasiun benar-benar mengukur hujan dalam 1 jam (1.335 stasiun, 14–29/12/2026).${v.state==='soon'?' Rentang waktunya benar sekitar 7 dari 10 kali.':''}`)}</p>`;
}
function sheetHtml(){
  const S=[],now=Date.now(),ago=ms=>{const m=Math.max(0,Math.round((now-ms)/60000));return m<90?t(m+' 分前',m+' mnt lalu'):t(Math.round(m/60)+' 小時前',Math.round(m/60)+' jam lalu')};
  const wet=curve.length?`<section><h3>${ic('umbrella',30)}${probe?(probe.town?esc(zh?probe.town[0]:probe.town[1]):t('選取的位置','Titik pilihan')):t('接下來 1 小時','1 jam ke depan')}<small>${t('雷達推估','Perkiraan radar')}</small></h3><p style="margin:0;font-size:15px;font-weight:700;color:var(--tx)">${$('ansMain').innerHTML.replace(/<\/?em>/g,' ')}</p><p style="margin-top:2px">${esc($('ansSub').textContent)}</p>${whyHtml()}</section>`:'';S.push(wet);
  if(view.taiwan&&me&&!probe){const g=gauge;S.push(`<section><h3>${ic('drop',30)}${t('最近雨量站','Stasiun hujan terdekat')}<small>${g&&!g.bad?esc(g.station)+(isFinite(g.km)?' · '+(g.km<10?g.km.toFixed(1):Math.round(g.km))+t(' 公里',' km'):''):''}</small></h3>${!g?`<p>${t('讀取中…','Memuat…')}</p>`:g.bad?`<p>${t('雨量站暫時讀不到，每分鐘會自動再試。','Data stasiun belum tersedia, dicoba lagi tiap menit.')}</p>`:`<div class="rx-tubes">${[[t('10 分','10 mnt'),5],[t('1 小時','1 jam'),20],[t('3 小時','3 jam'),50],[t('24 小時','24 jam'),120]].map((k,i)=>{const c=g.cells[i],l=c?Math.min(1,Math.sqrt(c.v/k[1]))*.92+(c.trace?.05:0):0;return`<div class="rx-tube" style="--l:${l.toFixed(3)};--i:${i}"><i>${l>0?'<em></em>':''}</i><b>${c?c.s:'—'}${c&&!c.trace?'<small>mm</small>':''}</b><span>${k[0]}</span></div>`}).join('')}</div><p>${g.local?t(`${hm(g.ms)} 實測。`,`Diukur ${hm(g.ms)}.`):t(`${isFinite(g.ms)?hm(g.ms)+' 觀測，':''}${g.age>20?'資料偏舊':'測站離你較遠'}，不拿來判斷你這裡有沒有下雨。`,'Stasiun jauh atau data lama, hanya sebagai rujukan.')}</p>`}</section>`);
    S.push(`<section><h3>${ic('wrain',30)}${t('接下來 12 小時降雨機率','Peluang hujan 12 jam')}<small>${pops?t(`氣象署 · ${esc(popScope)}`,'CWA · '+esc(popScope)):''}</small></h3>${pops?`<div class="rx-hours">${pops.map((p,i)=>`<div class="rx-hour" style="--p:${p.pop};--i:${i}"><span>${pad(p.h)}–${pad(p.to)}</span>${ic(p.pop>=60?'wheavy':p.pop>=30?'wrain':window.UI3D?UI3D.weather(p.wmo,p.h<6||p.h>=18):'wcloud',44)}<b>${p.pop}<small>%</small></b></div>`).join('')}</div><p>${t('一格是 3 小時，這段時間內任何時候下雨都算；不是雷達實況。','Tiap kotak 3 jam: hujan kapan saja di rentang itu. Bukan data radar.')}</p>`:`<p>${t('鄉鎮預報暫時讀不到。','Prakiraan belum tersedia.')}</p>`}</section>`)}
  const m=motion&&motion.at;S.push(`<section><h3>${ic('wind',30)}${t('雨區往哪走','Arah gerak hujan')}</h3>${m?`<div class="rx-way">${dial(m.deg,m.v)}<dl><div><dt>${t('方向與速度','Arah dan kecepatan')}</dt><dd>${m.v<4?t('幾乎不動','Hampir diam'):t(`往${dir(m.deg)}，每小時 ${Math.round(m.v)} 公里`,`${dir(m.deg)}, ${Math.round(m.v)} km/jam`)}</dd></div><div><dt>${t(`剛剛 ${trust?trust.lead:30} 分的推估`,'Perkiraan 30 menit tadi')}</dt><dd>${trust?t(`和實際雨區重疊 ${Math.round(trust.score*100)}%`,`cocok ${Math.round(trust.score*100)}% dengan kenyataan`):t('附近雨太少，無法驗證','Hujan terlalu sedikit untuk diuji')}</dd></div></dl></div><p>${t('推估是把現在的雨區照目前方向往前推。新長出來或突然消散的雨算不出來，越後面越不準。','Perkiraan menggeser hujan yang ada searah geraknya. Hujan baru atau yang tiba-tiba hilang tidak terhitung.')}</p>`:`<p>${t('附近沒有足夠的雨區可以計算移動。','Hujan di sekitar terlalu sedikit untuk dihitung.')}</p>`}</section>`);
  if(cloudWay&&me&&!probe){const q=cloudWay,e=q.points[q.points.length-1];S.push(`<section><h3>${ic('wcloud',30)}${t('雲往哪飄','Arah gerak awan')}<small>${t('Open-Meteo 模式','Model Open-Meteo')}</small></h3><p style="margin:0">${q.bearing===null?t('高空風向不一致，判斷不出方向。','Arah angin atas tidak seragam.'):t(`你上空的雲正往${dir(q.bearing)}飄，4 小時約移動 ${Math.round(q.distanceKm)} 公里。`,`Awan di atas Anda bergerak ke ${dir(q.bearing)}, ±${Math.round(q.distanceKm)} km dalam 4 jam.`)}</p>${q.bearing!==null?`<div class="rx-path"><button class="rx-btn" type="button" id="wayBtn" aria-pressed="${!!view.show.path}">${view.show.path?t('從地圖上移除路線','Hapus dari peta'):t('在地圖上畫出路線','Tampilkan di peta')}</button></div>`:''}</section>`)}
  if(Z&&Z.data&&view.taiwan&&now-Z.data.end<20*6e4){const s=probe?Z.summary(Z.data,{lat:probe.ll[0],lon:probe.ll[1]},now):Z.now(),n=Z.data.list.length;S.push(`<section><h3>${ic('wstorm',30)}${t('附近的雷','Petir di sekitar')}<small>${t('氣象署','CWA')} ${hm(Z.data.end)}</small></h3><p style="margin:0">${s?t(`最近一次在${Z.toward(s.close.dir)}方 ${Z.num(s.close.km)} 公里，${ago(s.close.t)}。30 分鐘內 40 公里內共 ${s.count} 次${s.trend<0?'，正在靠近':s.trend>0?'，正在遠離':''}。`,`Terdekat ${Z.num(s.close.km)} km arah ${Z.toward(s.close.dir)}, ${ago(s.close.t)}. ${s.count} kali dalam 40 km selama 30 menit${s.trend<0?', mendekat':s.trend>0?', menjauh':''}.`):n?t(`你 40 公里內 30 分鐘沒有雷。過去 1 小時全臺共 ${n} 次。`,`Tidak ada petir dalam 40 km selama 30 menit. Seluruh Taiwan: ${n} kali dalam 1 jam.`):t('過去 1 小時全臺都沒有打雷。','Tidak ada petir di seluruh Taiwan dalam 1 jam.')}</p>${n?`<p>${t('地圖上：十字是打到地面，空心圓是在雲裡，越亮越新。','Di peta: tanda + mengenai tanah, lingkaran di dalam awan; makin terang makin baru.')}</p>`:''}</section>`)}
  const L=frames[frames.length-1];S.push(`<section><h3>${ic('gear',30)}${t('資料時間','Waktu data')}</h3><div class="rx-src">${[['drop',t('雨區','Hujan'),t('RainViewer 雷達實測，每 10 分一張','Radar RainViewer, tiap 10 menit'),L&&L.time*1000],['wpartn',t('雲層','Awan'),sat?sat.name+(sat.src==='jma'||sat.src==='gibs'?t('，紅外線實拍轉成立體雲',', citra inframerah'):'')+(sat.part?t('（部分載入）',' (sebagian)'):''):t('讀取中…','Memuat…'),sat&&sat.time],['umbrella',t('雨量站','Stasiun hujan'),t('中央氣象署，每分鐘檢查','CWA, dicek tiap menit'),gauge&&gauge.ms]].map(q=>`<div>${ic(q[0],32)}<span><b>${q[1]}</b><small>${esc(q[2])}</small></span><time>${q[3]?hm(q[3])+`<small style="display:block">${ago(q[3])}</small>`:'—'}</time></div>`).join('')}</div><button class="rx-btn" type="button" id="reloadBtn" style="margin-top:10px">${t('全部重新讀取','Muat ulang semua')}</button></section>`);
  S.push(`<section id="levels"><h3>${ic('chart',30)}${t('顏色代表多大的雨','Arti warna')}</h3><div class="rx-levels">${LV.map((l,i)=>`<div><i style="background:${R.css(l[0],1)}"></i><b>${NAME[i+1]}</b><span>${t(`每小時約 ${l[1]} 毫米`,`±${l[2]} mm/jam`)}</span></div>`).join('')}</div><p>${t('毫米數由雷達回波換算，和地面實際雨量會有出入。雨柱越高代表回波越強，不是實際雲高。','Angka mm dihitung dari pantulan radar dan bisa berbeda dari hujan sebenarnya.')}</p></section>`);
  S.push(`<section class="rx-credit">${t('雷達','Radar')} <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a> · ${t('衛星','Satelit')} <a href="https://www.data.jma.go.jp/mscweb/data/himawari/" target="_blank" rel="noopener">JMA Himawari</a>／<a href="https://earthdata.nasa.gov/" target="_blank" rel="noopener">NASA GIBS</a> · ${t('雨量與預報','Hujan & prakiraan')} ${t('中央氣象署','CWA')} · ${t('雲量模式','Model awan')} <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · ${t('地形','Relief')} <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Tilezen Joerd（SRTM、GMTED2010、ETOPO1）</a> · ${t('地表與夜間燈光','Permukaan & lampu malam')} NASA Blue Marble／Black Marble · ${t('行政區界','Batas wilayah')} <a href="https://github.com/dkaoster/taiwan-atlas" target="_blank" rel="noopener">taiwan-atlas</a>（${t('內政部','MOI')}）</section>`);
  return S.join('');
}
let sheetSig='';
function sheetRefresh(){if($('sheet').hidden)return;const h=sheetHtml();if(h===sheetSig)return;sheetSig=h;const b=$('sheetBody'),y=b.scrollTop,first=!b.firstChild;b.innerHTML=h;b.scrollTop=y;if(!first)b.querySelectorAll('section>*').forEach(e=>e.style.animation='none');wire()}
function wire(){const w=$('wayBtn');if(w)w.onclick=()=>{view.show.path=!view.show.path;view.touch();closeSheet();if(view.show.path&&view.path){const e=view.path[view.path.length-1],s=view.path[0];view.fly({x:(s.x+e.x)/2,z:(s.z+e.z)/2,d:Math.max(.86,Math.hypot(e.x-s.x,e.z-s.z)*3.2)},1100)}};$('reloadBtn').onclick=reload}
let lastFocus=null;
function openSheet(to){const s=$('sheet');lastFocus=document.activeElement;$('sheetTitle').textContent=t('這裡的雨','Hujan di sini');s.hidden=false;view.quiet=true;s.classList.remove('closing');s.style.transform='';$('scrim').hidden=false;$('answer').setAttribute('aria-expanded','true');sheetSig='';$('sheetBody').innerHTML='';sheetRefresh();$('sheetBody').scrollTop=0;$('sheetTitle').focus({preventScroll:true});if(to)requestAnimationFrame(()=>{const e=$(to);if(e)$('sheetBody').scrollTop=e.offsetTop-$('sheetBody').offsetTop-4});try{history.pushState({sheet:1},'')}catch(e){}}
function closeSheet(pop){const s=$('sheet');if(s.hidden||s.classList.contains('closing'))return;s.classList.add('closing');view.quiet=false;$('scrim').hidden=true;$('answer').setAttribute('aria-expanded','false');setTimeout(()=>{s.hidden=true;s.classList.remove('closing');s.style.transform=''},calm?0:230);if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});if(!pop&&history.state&&history.state.sheet)history.back()}
addEventListener('popstate',()=>closeSheet(true));
$('answer').onclick=()=>{if(!me&&!probe){geoMsg='';locate();return}openSheet()};$('legend').onclick=()=>openSheet('levels');$('sheetClose').onclick=()=>closeSheet();$('scrim').onclick=()=>closeSheet();
addEventListener('keydown',e=>{const s=$('sheet');if(e.key==='Escape'&&!s.hidden)closeSheet();else if(e.key==='Tab'&&!s.hidden){const f=[...s.querySelectorAll('button,a[href]')].filter(x=>x.offsetParent),a=f[0],z=f[f.length-1];if(e.shiftKey&&(document.activeElement===a||document.activeElement===$('sheetTitle'))){z.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===z){a.focus();e.preventDefault()}}});
{let y0=null,dy=0;const s=$('sheet');for(const h of[$('grip'),s.querySelector('header')]){h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;dy=0;s.style.transition='none';s.style.animation='none';h.setPointerCapture(e.pointerId)});h.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);s.style.transform=`translateY(${dy}px)`});const up=()=>{if(y0===null)return;y0=null;s.style.transition='';if(dy>90)closeSheet();else{s.style.transition='transform .25s';s.style.transform=''}};h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)}}

/* ── 控制 ── */
const tog=(id,k)=>{$(id).onclick=()=>{view.show[k]=!view.show[k];$(id).setAttribute('aria-pressed',String(view.show[k]));keep('_radar3d_'+k,view.show[k]?'1':'0');view.touch()};if(store('_radar3d_'+k)==='0'){view.show[k]=false;$(id).setAttribute('aria-pressed','false')}};tog('radarToggle','rain');tog('cloudToggle','cloud');
$('taiwanView').onclick=()=>{if($('taiwanView').dataset.go==='me')goMe();else goHome()};
$('tiltToggle').onclick=()=>{const up=view.cam.tilt<.14;view.flatMode=!up;view.fly({tilt:up?.80:0,az:up?view.cam.az:0},700)};
$('mapMax').onclick=()=>{const m=B.classList.toggle('is-max');$('mapMax').setAttribute('aria-pressed',String(m));$('mapMax').lastElementChild.textContent=m?t('面板','Panel'):t('大地圖','Peta');layout();setTimeout(layout,340)};
$('play').onclick=()=>setPlay(!playing);$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('slider').addEventListener('input',e=>{setPlay(false);show(+e.target.value)});
function reload(){radarErr=false;loadRadar();loadSat(true);loadRain();loadPops();loadWay()}
$('cloudReload').onclick=reload;
view.onmove=()=>hint();view.onlost=()=>location.reload();
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlay(false);else if(frames.length&&Date.now()/1000-live>660)loadRadar()});
setInterval(()=>{if(document.hidden)return;loadRain();if(probe)loadGround(probe.ll)},60000);
setInterval(()=>{if(document.hidden)return;head();ranges();if(frames.length&&Date.now()/1000-live>840)loadRadar();refreshAnswer()},60000);
setInterval(()=>{if(document.hidden)return;loadRadar();loadSat();loadPops();loadWay()},300000);

/* ── 開始 ── */
layout();goHome(0);view.cam.d=2.75;view.cam.tilt=.30;view.fly(Object.assign({},HOME),calm?0:1500);
(async()=>{const g=fetch('images/radar3d/taiwan.json?v='+(window.RADAR_VERSION||'')).then(r=>r.json()).then(G=>{if(view.taiwan){view.setGeo(G);placeMe();if(probe){probe.town=townAt(probe.w);head()}}}).catch(()=>{});view.loadGround().then(()=>B.classList.add('is-ready'));loadRadar();loadSat(true);locate();await g;
  if(!store('_radar3d_hint')){setTimeout(()=>{if(!probe&&$('sheet').hidden){hint(t('點地圖任一處，看那裡會不會下雨','Ketuk peta untuk melihat hujan di tempat lain'));keep('_radar3d_hint','1')}},5200)}})();
})();
