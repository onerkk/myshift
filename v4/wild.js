/* 身邊的生命（v469）。畫面上的每一隻動物，都是使用者附近、這個季節、這個時段真的有人拍到並確認過名稱的。
   1. 資料：iNaturalist 公開觀察紀錄（api.inaturalist.org，開放跨站讀取）。送出的只有「約 1 公里精度的天氣地點、月份、時段」，沒有帳號、班表或薪資。
   2. 照片：附近的人拍的原照，只用創用 CC 或公眾領域授權的，畫面上標作者、授權、日期與距離。保育類的地點由 iNaturalist 模糊化，這裡寫「位置保密」。
   3. 影片與叫聲：wild/ 底下的實拍與實錄（同一種動物），來源逐支列在 wild/CREDITS.md。沒有影片的物種就用在地照片。
   4. 沒有紀錄就不顯示；不畫、不生成、不拿別的物種代替。 */
(function(root){
'use strict';
const API='https://api.inaturalist.org/v2/',BOX='myshift-wild-v1',BASE='wild/',V='470',HOUR=36e5,DAY=864e5,LANDS={zh:7887,id:6966}; // iNaturalist 的地區編號：臺灣、印尼（決定用哪裡的俗名）
const zh=()=>typeof lang==='undefined'||lang==='zh',tr=(a,b)=>zh()?a:b,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),two=n=>String(n).padStart(2,'0'),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const KINDS='Aves,Mammalia,Reptilia,Amphibia,Insecta,Arachnida',FREE='cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa';
const NAME={cc0:'CC0','cc-by':'CC BY','cc-by-sa':'CC BY-SA','cc-by-nc':'CC BY-NC','cc-by-nc-sa':'CC BY-NC-SA'};
const TF='(id:!t,name:!t,preferred_common_name:!t,english_common_name:!t,iconic_taxon_name:!t,default_photo:(url:!t,license_code:!t,attribution:!t))';
const PF='photos:(id:!t,url:!t,license_code:!t,original_dimensions:(width:!t,height:!t))';
const OF=`(id:!t,observed_on:!t,time_observed_at:!t,location:!t,obscured:!t,place_guess:!t,faves_count:!t,user:(login:!t,name:!t),taxon:(id:!t,name:!t,preferred_common_name:!t,english_common_name:!t,ancestor_ids:!t),${PF})`;
const SF=`(id:!t,observed_on:!t,time_observed_at:!t,observed_on_details:(hour:!t,month:!t),location:!t,obscured:!t,user:(login:!t,name:!t),${PF})`;

/* ── 時間與距離 ── */
const SEG=[['dawn','清晨','Subuh'],['day','白天','Siang'],['dusk','黃昏','Senja'],['night','夜晚','Malam']];
const span=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
/* 臺灣的日出日落：四到八月約 5–6 點、18–19 點，其餘約 6–7 點、17–18 點 */
function hoursOf(k,m){const s=m>=4&&m<=8;return k==='dawn'?(s?[5,6]:[6,7]):k==='dusk'?(s?[18,19]:[17,18]):k==='day'?(s?span(7,17):span(8,16)):s?[20,21,22,23,0,1,2,3,4]:[19,20,21,22,23,0,1,2,3,4,5]}
const segOf=(h,m)=>SEG.find(([k])=>hoursOf(k,m).includes(h))[0],segName=k=>{const s=SEG.find(q=>q[0]===k);return tr(s[1],s[2])};
const around=m=>[(m+10)%12+1,m,m%12+1];
const km=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371};
const WIND=[['北','U'],['東北','TL'],['東','T'],['東南','TG'],['南','S'],['西南','BD'],['西','B'],['西北','BL']];
const bearing=(a,b,c,d)=>(Math.atan2((d-b)*Math.cos(a*Math.PI/180),c-a)*180/Math.PI+360)%360,toward=g=>{const w=WIND[Math.round(g/45)%8];return tr(w[0],w[1])};
const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],monthName=m=>zh()?m+' 月':MON[m-1];
function dayText(o,now=new Date()){
  const [y,m,d]=String(o.observed_on||'').split('-').map(Number);if(!y)return'';
  const gap=Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-new Date(y,m-1,d))/DAY),t=/T(\d\d:\d\d)/.exec(o.time_observed_at||''),clock=t&&t[1]!=='00:00'?' '+t[1]:'';
  return(gap===0?tr('今天','Hari ini'):gap===1?tr('昨天','Kemarin'):y===now.getFullYear()?tr(`${m}/${d}`,`${d}/${m}`):tr(`${y}/${m}/${d}`,`${d}/${m}/${y}`))+clock;
}

/* ── 讀取與暫存：新鮮的直接用；沒有網路就用上次的，並照實說時間 ── */
const store=()=>typeof caches==='undefined'?Promise.resolve(null):caches.open(BOX).catch(()=>null);
const timed=(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal,mode:'cors',credentials:'omit'}).finally(()=>clearTimeout(t))};
async function ask(path,q,ttl,key){
  const u=API+path+'?'+new URLSearchParams(q),tag='https://wild.myshift.invalid/'+encodeURIComponent(key||u),box=await store(),old=box&&await box.match(tag).catch(()=>null),at=old?+old.headers.get('x-at'):0,was=old?old.headers.get('x-u'):'';
  if(old&&Date.now()-at<ttl&&(!key||was===encodeURIComponent(u)))return{...await old.json(),at};
  try{const r=await timed(u,14000);if(!r.ok)throw Error('inat '+r.status);const text=await r.text(),j=JSON.parse(text);
    if(box)box.put(tag,new Response(text,{headers:{'x-at':String(Date.now()),'x-u':encodeURIComponent(u),'content-type':'application/json'}})).catch(()=>{});return{...j,at:Date.now()}}
  catch(e){if(old)return{...await old.json(),at,stale:true};throw e}
}
/* 影片整支抓下來存著：看過的不再用流量，也不受跳播影響 */
/* 用行動網路時，自己輪播最多下載兩支影片（每支約 1 MB），其他先看照片；自己點的一律照放。存過的不算 */
let allow=2;const paid=()=>{const c=typeof navigator!=='undefined'&&navigator.connection;return!!c&&c.type==='cellular'},asked=()=>{allow=Math.min(4,allow+1)};
async function grab(url){const box=await store(),hit=box&&await box.match(url).catch(()=>null);if(hit)return hit.blob();if(paid()&&allow--<=0){allow=0;throw Error('save data')}const r=await fetch(url);if(!r.ok)throw Error('film '+r.status);if(box)box.put(url,r.clone()).catch(()=>{});return r.blob()}
async function tidy(){const box=await store();if(!box)return;try{const ks=await box.keys(),films=[];for(const k of ks){if(/\.mp4/.test(k.url)){films.push(k);continue}const r=await box.match(k);if(!r||Date.now()-(+r.headers.get('x-at')||0)>45*DAY)box.delete(k)}films.slice(0,Math.max(0,films.length-45)).forEach(k=>box.delete(k))}catch(e){}}

/* ── 這裡、這時候有誰 ── */
let films=null,filmJob=null,P=null,W={m:0,s:''},feed=null,feedJob=null;
const data={a:null,b:null},job={a:'',b:''},fail={a:'',b:''}; // a＝動物，b＝這個月附近正在開花的植物（觀察者自己標註「開花」）
const want=k=>typeof root.isFxEnabled!=='function'||root.isFxEnabled(k==='a'?'animals':'seasonal'),any=()=>want('a')||want('b');
const loadFilms=()=>films?Promise.resolve(films):filmJob||(filmJob=fetch(BASE+'index.json?v='+V).then(r=>{if(!r.ok)throw Error('wild index '+r.status);return r.json()}).then(j=>films=j).catch(()=>{filmJob=null;return{s:{},live:[]}}));
/* 這種動物有沒有實拍影片、實地錄音、全臺時刻統計 */
const extra=id=>{const e=films&&films.s[id]||null;return{film:e&&e.k?e:null,c:e&&e.c||null,all:e&&e.h?e:null}};
const round=v=>Math.round(v*100)/100;
function here(){const d=typeof wxData!=='undefined'&&wxData;const a=d&&d.lat!=null&&d.lat!==''?+d.lat:NaN,b=d&&d.lon!=null&&d.lon!==''?+d.lon:NaN;return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=85?{lat:round(a),lon:round(b)}:null}
function when(d=new Date()){const m=W.m||d.getMonth()+1,h=d.getHours(),live=!W.m&&!W.s;return{m,s:W.s||(W.m?'day':segOf(h,m)),live}}
const base=()=>({lat:P.lat,lng:P.lon,locale:tr('zh-TW','id'),preferred_place_id:zh()?LANDS.zh:LANDS.id});
const big=(u,s)=>String(u||'').replace(/\/square\./,'/'+s+'.');
const label=t=>t.preferred_common_name||!zh()&&t.english_common_name||t.name;
/* 附近照片的分數：大家喜歡的、夠大的、直的、季節相近的優先 */
function worth(o,p,months){const d=p.original_dimensions||{},s=Math.min(d.width||0,d.height||0),m=+String(o.observed_on||'').slice(5,7);return(o.faves_count||0)*2.2+Math.min(3,s/500)+(d.height>d.width?.7:0)+(months.includes(m)?1:0)+Math.max(0,(+String(o.observed_on||'').slice(0,4)-2014)*.05)}
async function load(k='a'){
  const p=here();if(p)P=p;if(!P)return null;
  const w=when(),had=data[k],key=[k,P.lat,P.lon,w.m,k==='a'?w.s:'',zh()].join('|');if(had&&had.key===key&&Date.now()-had.at<2*HOUR)return had;if(job[k]===key)return null;job[k]=key;fail[k]='';
  try{
    await loadFilms();const months=around(w.m),month=months.join(),only=k==='a'?{iconic_taxa:KINDS,hour:hoursOf(w.s,w.m).join()}:{iconic_taxa:'Plantae',term_id:12,term_value_id:13};let a=null,radius=20;
    for(radius of[20,35,60]){a=await ask('observations/species_counts',{...base(),radius,month,...only,quality_grade:'research',per_page:36,fields:`(count:!t,taxon:${TF})`},3*HOUR,'now|'+key+'|'+radius);if((a.total_results||0)>=12&&a.results[0].count>=(k==='a'?4:2))break}
    const rows=(a.results||[]).map(x=>({set:k,id:x.taxon.id,name:label(x.taxon),sci:x.taxon.name,kind:x.taxon.iconic_taxon_name,n:x.count,def:x.taxon.default_photo,...extra(x.taxon.id),pics:[]}));
    if(rows.length){
      const o=await ask('observations',{...base(),radius:Math.max(30,radius),taxon_id:rows.map(r=>r.id).join(),...(k==='b'?{term_id:12,term_value_id:13}:{}),photo_license:FREE,quality_grade:'research',order_by:'votes',per_page:200,fields:OF},12*HOUR,'pic|'+key).catch(()=>({results:[]})),by=new Map(rows.map(r=>[r.id,r]));
      for(const x of o.results||[]){const r=by.get(x.taxon.id)||(x.taxon.ancestor_ids||[]).map(i=>by.get(i)).find(Boolean);if(!r)continue;for(const q of x.photos||[])if(NAME[q.license_code])r.pics.push({o:x,p:q,v:worth(x,q,months)})}
      for(const r of rows){r.pics.sort((x,y)=>y.v-x.v);r.pics=r.pics.slice(0,12)}
    }
    if(job[k]!==key)return null;
    const list=rows.filter(r=>r.film||r.pics.length||k==='a'&&r.def&&NAME[r.def.license_code]).sort((x,y)=>y.n*(y.film?1.6:1)-x.n*(x.film?1.6:1));
    data[k]={key,at:a.at||Date.now(),stale:!!a.stale,list,radius,total:a.total_results||0,w};
  }catch(e){if(job[k]===key){fail[k]=String(e&&e.message||e);if(had&&had.key!==key)data[k]=null}}
  finally{if(job[k]===key)job[k]='';paint()}
  return data[k];
}
const loadAll=()=>Promise.all([want('a')&&load('a').then(d=>{if(d&&!feed)recent().then(()=>paint())}),want('b')&&load('b')]);
const latest=r=>{const x=r.set!=='b'&&feed&&feed.list.find(q=>q.id===r.id);return x?x.o:null};
/* 卡片輪播：動物為主，中間插幾種正在開的花 */
function mix(){const a=want('a')&&data.a?data.a.list.slice(0,10):[],b=want('b')&&data.b?data.b.list.slice(0,4):[];if(!a.length)return b;const o=a.slice();b.forEach((r,n)=>o.splice(Math.min(o.length,3+n*4),0,r));return o}
/* 最近三週附近拍到的，新的在前；同一種只留最新一筆 */
async function recent(){
  if(!P)return null;const d=new Date(Date.now()-21*DAY),d1=`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`,key='new|'+[P.lat,P.lon,zh()].join('|');if(feed&&feed.key===key&&Date.now()-feed.at<20*6e4)return feed;if(feedJob)return feedJob;
  feedJob=(async()=>{await loadFilms();const a=await ask('observations',{...base(),radius:25,d1,photo_license:FREE,iconic_taxa:KINDS,hrank:'species',order_by:'observed_on',order:'desc',per_page:150,fields:OF},20*6e4,key),seen=new Set(),list=[];
    for(const x of a.results||[]){const q=(x.photos||[]).find(q=>NAME[q.license_code]);if(!q||seen.has(x.taxon.id))continue;seen.add(x.taxon.id);list.push({id:x.taxon.id,name:label(x.taxon),sci:x.taxon.name,n:0,o:x,...extra(x.taxon.id),pics:(x.photos||[]).filter(q=>NAME[q.license_code]).map(q=>({o:x,p:q}))})}
    feed={key,at:a.at,stale:!!a.stale,list,total:a.total_results||0};return feed})().catch(()=>null).finally(()=>{feedJob=null});return feedJob;
}
/* 一種動物在附近的所有紀錄：幾點、幾月、在哪 */
const spots=new Map();
async function spot(r){
  const key=[P.lat,P.lon,r.id].join('|');if(spots.has(key))return spots.get(key);
  const a=await ask('observations',{...base(),radius:40,taxon_id:r.id,order_by:'observed_on',order:'desc',per_page:200,fields:SF},12*HOUR,'spot|'+key),h=Array(24).fill(0),m=Array(12).fill(0),near=[];
  for(const o of a.results||[]){const q=o.observed_on_details||{};if(q.month)m[q.month-1]++;if(o.time_observed_at&&q.hour!=null)h[q.hour]++;const[c,d]=String(o.location||'').split(',').map(Number);if(Number.isFinite(c)&&Number.isFinite(d))near.push({o,km:km(P.lat,P.lon,c,d),g:bearing(P.lat,P.lon,c,d),lat:c,lon:d})}
  const s={h,m,near,total:a.total_results||0};spots.set(key,s);return s;
}
const where=o=>{const[c,d]=String(o.location||'').split(',').map(Number);if(o.obscured)return tr('位置保密','Lokasi disamarkan');if(!Number.isFinite(c)||!P)return'';const k=km(P.lat,P.lon,c,d);return k<1?tr('1 公里內','< 1 km'):tr(`${toward(bearing(P.lat,P.lon,c,d))}方 ${k<10?k.toFixed(1):Math.round(k)} 公里`,`${k<10?k.toFixed(1):Math.round(k)} km ${toward(bearing(P.lat,P.lon,c,d))}`)};

/* ── 找出照片裡的主角，裁切時不會切掉牠 ── */
function focus(img){
  try{const n=40,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,n,n);const d=g.getImageData(0,0,n,n).data,e=[0,0,0];let k=0;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(x<4||y<3||x>n-5||y>n-4){const j=(y*n+x)*4;e[0]+=d[j];e[1]+=d[j+1];e[2]+=d[j+2];k++}
    for(let j=0;j<3;j++)e[j]/=k;const v=new Float32Array(n*n);let mx=0;
    for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const j=(y*n+x)*4,q=Math.hypot(d[j]-e[0],d[j+1]-e[1],d[j+2]-e[2]),u=Math.abs(d[j]-d[j+4])+Math.abs(d[j+1]-d[j+n*4+1])+Math.abs(d[j+2]-d[j-4+2]),r=Math.hypot((x-n/2)/(n*.62),(y-n/2)/(n*.62)),t=(q+u*.6)*Math.max(.12,1-r*r);v[y*n+x]=t;if(t>mx)mx=t}
    let sx=0,sy=0,s=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const t=v[y*n+x]/mx;if(t<.45)continue;const q=t*t*t;sx+=x*q;sy+=y*q;s+=q}
    return s?[clamp((sx/s+.5)/n,.08,.92),clamp((sy/s+.5)/n,.08,.92)]:[.5,.5]}catch(e){return[.5,.5]}
}
/* 把主角放到畫面中間（只在有得裁的方向移動） */
function aim(el,w,h,f){const b=el.getBoundingClientRect();if(!b.width||!w)return;const k=Math.max(b.width/w,b.height/h),px=w*k-b.width,py=h*k-b.height;el.style.objectPosition=(px>1?clamp((f[0]*w*k-b.width/2)/px,0,1)*100:50)+'% '+(py>1?clamp((f[1]*h*k-b.height*.46)/py,0,1)*100:50)+'%';el.style.transformOrigin=f[0]*100+'% '+f[1]*100+'%'}

/* ── 畫面：兩層交替，新的準備好才慢慢浮上來 ── */
const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,light=()=>{const c=typeof navigator!=='undefined'&&navigator.connection;return!!c&&(c.saveData||/2g/.test(c.effectiveType||''))};
function stage(){
  const el=document.createElement('div');el.className='wl-stage';let top=null,want='',active=true;
  const drop=n=>{const v=n.querySelector('video');if(v){v.pause();if(v.src)URL.revokeObjectURL(v.src);v.removeAttribute('src')}n.remove()};
  // 有些 App 內建的瀏覽器要先碰過畫面才准播放：第一次碰到就開始
  function start(v){v.play().catch(()=>{const f=()=>{removeEventListener('pointerup',f,true);if(active&&v.isConnected&&v.paused)v.play().catch(()=>{})};addEventListener('pointerup',f,true)})}
  function rise(n){const old=top;top=n;requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.add('on')));if(old)setTimeout(()=>drop(old),900)}
  function picture(url,low,tag){const n=document.createElement('div'),g=new Image();n.className='wl-slot';g.crossOrigin='anonymous';g.alt='';g.decoding='async';g.src=low||url;
    const ready=()=>{if(want!==tag)return;if(!n.isConnected){n.append(g);el.append(n);rise(n)}aim(g,g.naturalWidth,g.naturalHeight,focus(g));if(low){const b=new Image();b.crossOrigin='anonymous';b.onload=()=>{if(want===tag&&n.isConnected){g.onload=null;g.src=url}};b.src=url;low=''}};
    g.onload=ready;g.onerror=()=>{if(want===tag&&!n.isConnected&&low){low='';g.src=url}}}
  function film(key,tag){const n=document.createElement('div'),v=document.createElement('video');n.className='wl-slot film';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.disablePictureInPicture=true;v.poster=BASE+'f/'+key+'.webp?v='+V;n.append(v);el.append(n);
    const p=new Image();p.onload=()=>{if(want===tag&&!n.classList.contains('on'))rise(n)};p.src=v.poster;
    if(still()||light())return;grab(BASE+'f/'+key+'.mp4?v='+V).then(b=>{if(want!==tag||!n.parentNode)return;v.src=URL.createObjectURL(b);if(active)start(v)}).catch(()=>{})}
  return{el,set(s){const tag=s?(s.film||s.url):'';if(tag===want)return;want=tag;el.querySelectorAll('.wl-slot:not(.on)').forEach(n=>{if(n!==top)drop(n)});if(!s){if(top){drop(top);top=null}return}s.film?film(s.film,tag):picture(s.url,s.low,tag)},
    run(on){active=on;const v=top&&top.querySelector('video');if(v&&v.src)on&&!still()?start(v):v.pause()},get key(){return want}};
}
const shot=(x,size='large')=>({url:big(x.p.url,size),low:big(x.p.url,'medium')});
const face=r=>r.film?BASE+'f/'+r.film.k+'-s.webp?v='+V:r.pics[0]?big(r.pics[0].p.url,'square'):r.def?r.def.url:'';
const cover=r=>r.film?{film:r.film.k}:r.pics[0]?shot(r.pics[0]):r.def?{url:big(r.def.url,'medium')}:null;
const who=u=>u?u.name||u.login:'';
/* 出處：影片寫明是同種、在哪裡拍；照片寫作者、授權、日期、距離 */
const creditFilm=f=>`${tr('同種實拍影片','Video asli spesies ini')} · ${tr(f.zhAt,f.idAt)} · <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.by)}</a> · ${esc(f.lic)}`;
const creditPic=x=>`${tr('在地照片','Foto lokal')} · <a href="https://www.inaturalist.org/observations/${x.o.id}" target="_blank" rel="noopener noreferrer">${esc(who(x.o.user))}</a> · ${NAME[x.p.license_code]}`;

/* ── 圖示（線寬一致） ── */
const PATH={x:'M6 6l12 12M18 6 6 18',play:'M8 5.5v13l10.5-6.5z',stop:'M7.5 6v12M16.5 6v12',pin:'M12 21s6.5-6.1 6.5-11.2A6.5 6.5 0 0 0 5.5 9.8C5.5 14.9 12 21 12 21zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.2V12l3.2 2',wide:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',ext:'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',down:'M6 9.5l6 6 6-6'};
const ico=(k,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATH[k]}"/></svg>`;
const bars=(a,on,cls)=>{const mx=Math.max(...a,1);return`<span class="wl-bars ${cls}" aria-hidden="true">${a.map((v,q)=>`<i class="${on(q)?'on':''}" style="--v:${(v/mx).toFixed(3)}"></i>`).join('')}</span>`};

/* ── 今天頁的卡片 ── */
let i=0,card=null,seen=false,turn=0;
const current=()=>{const l=mix();if(i>=l.length)i=0;return l[i]||null};
function build(){
  const s=stage(),d=document.createElement('div');d.className='wl-live';d.innerHTML='<div class="wl-shade" aria-hidden="true"></div><div class="wl-head"></div><div class="wl-foot"></div>';d.prepend(s.el);
  let x0=0,y0=0;d.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY},{passive:true});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b){e.stopPropagation();const k=b.dataset.w;if(k==='go'){asked();i=+b.dataset.i;hold();paint()}else if(k==='call')call(current());else if(k==='retry')loadAll();else if(k==='open')open();return}if(e.target.closest('a'))return;const r=current();if(Math.abs(e.clientX-x0)<10&&Math.abs(e.clientY-y0)<10&&r)open({tab:r.set==='b'?'bloom':'now',id:r.id})});
  d.addEventListener('pointerup',e=>{const dx=e.clientX-x0,dy=e.clientY-y0,l=mix();if(l.length>1&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5&&!e.target.closest('.wl-reel')){asked();i=(i+(dx<0?1:-1)+l.length)%l.length;hold();paint()}},{passive:true});
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(q=>{seen=q[0].isIntersecting;s.run(seen&&!document.hidden&&!ui);seen?cycle():clearTimeout(turn)},{threshold:.35}):null;
  card={d,s,io,head:'',foot:''};return card;
}
/* 自動輪播：看得到才走；手指碰過就停一段時間 */
const cycle=(ms=9000)=>{clearTimeout(turn);if(!seen||ui||still())return;turn=setTimeout(()=>{const l=mix();if(seen&&!ui&&!document.hidden&&l.length>1){i=(i+1)%l.length;paint()}cycle()},ms)},hold=()=>cycle(24000);
const evidence=(r,w)=>r.set==='b'?tr(`${w.m} 月前後，附近有 <b>${r.n}</b> 筆開花紀錄`,`<b>${r.n}</b> catatan berbunga di dekat sini, sekitar ${monthName(w.m)}`):r.n?tr(`${w.live?'這個季節、這個時段':`${w.m} 月的${segName(w.s)}`}，附近有 <b>${r.n}</b> 筆真實紀錄`,`<b>${r.n}</b> catatan nyata di sekitar pada ${w.live?'musim dan jam ini':monthName(w.m)+' '+segName(w.s).toLowerCase()}`):'';
function paintCard(){
  if(!card||!card.d.isConnected)return;const r=current(),l=mix(),D=r&&data[r.set];let head,foot;
  if(!r){card.s.set(null);const busy=!!(job.a||job.b)||!data.a&&!data.b&&!fail.a&&!fail.b;
    head=`<span class="wl-pill"><i></i>${tr('身邊的生命','Satwa di sekitar')}</span>`;
    foot=`<div class="wl-wait"><h3>${!P?tr('選好天氣地點，就看得到附近的動物','Pilih lokasi cuaca untuk melihat satwa'):busy?tr('正在找你附近真的被拍到的動物…','Mencari satwa yang benar-benar difoto di sekitar…'):fail.a||fail.b?tr('現在讀不到觀察紀錄','Catatan belum bisa dimuat'):tr('這個時段附近還沒有紀錄','Belum ada catatan pada jam ini')}</h3>${!busy&&P?`<button type="button" data-w="retry">${tr('再試一次','Coba lagi')}</button>`:''}</div>`;
  }else{
    card.s.set(cover(r));const x=r.pics[0],z=latest(r),near=z?tr('最新目擊：','Terakhir terlihat: ')+dayText(z)+' · '+where(z):x?tr('在地照片：','Foto lokal: ')+dayText(x.o)+' · '+where(x.o):'';
    head=`<span class="wl-pill"><i></i>${r.set==='b'?tr('現在開花','Sedang berbunga'):tr('現在','Sekarang')+' '+segName(D.w.s)} · ${tr(`附近 ${D.radius} 公里`,`${D.radius} km`)}</span>${r.c?`<button type="button" class="wl-ear" data-w="call" aria-label="${esc(tr('聽牠的叫聲：','Dengar suara: ')+r.name)}">${ico(playing===r.id?'stop':'play',18)}<b>${tr('叫聲','Suara')}</b></button>`:''}`;
    foot=`<div class="wl-cap"><h3>${esc(r.name)}</h3><p>${evidence(r,D.w)}</p>${near?`<small>${esc(near)}</small>`:''}</div>
     <div class="wl-reel" role="group" aria-label="${tr('附近的動物','Satwa sekitar')}">${l.map((q,j)=>`<button type="button" data-w="go" data-i="${j}" aria-pressed="${j===i}" aria-label="${esc(q.name)}"><img src="${esc(face(q))}" alt="" loading="lazy" width="46" height="46"></button>`).join('')}<button type="button" class="all" data-w="open" aria-label="${tr('看全部','Lihat semua')}">${ico('wide',19)}<b>${(want('a')&&data.a?data.a.total:0)+(want('b')&&data.b?data.b.total:0)}</b></button></div>
     <p class="wl-by">${r.film?creditFilm(r.film):x?creditPic(x):''}</p>`;
  }
  if(card.head!==head)card.d.querySelector('.wl-head').innerHTML=card.head=head;if(card.foot!==foot){const e=card.d.querySelector('.wl-foot'),q=e.querySelector('.wl-reel'),x=q?q.scrollLeft:0;e.innerHTML=card.foot=foot;const z=e.querySelector('.wl-reel');if(z){z.scrollLeft=x;const b=z.querySelector('[aria-pressed=true]');if(b&&(b.offsetLeft<x||b.offsetLeft+46>x+z.clientWidth))z.scrollTo({left:b.offsetLeft-60,behavior:'smooth'})}}
}
function cardHtml(){return any()?`<wild-window class="v4-root x-wild" role="region" aria-label="${tr('身邊的生命','Satwa di sekitar')}"></wild-window>`:''}
/* 頁首的小膠囊：每一頁都看得到現在附近有誰 */
function chip(){const r=any()&&current();return r?`<button type="button" class="x-site x-wchip" data-wild-open aria-label="${esc(tr('附近的動物：','Satwa sekitar: ')+r.name)}"><i style="background-image:url('${esc(face(r))}')"></i><b>${esc(r.name)}</b></button>`:''}
function paint(){
  if(typeof document==='undefined'||!document.querySelectorAll)return;
  document.querySelectorAll('[data-wild-chip]').forEach(e=>{const h=chip();if(e.innerHTML!==h)e.innerHTML=h});
  document.querySelectorAll('[data-wild-tile]').forEach(e=>{const h=tileInner(e.dataset.wildTile);if(e.innerHTML!==h)e.innerHTML=h});document.querySelectorAll('[data-wild-hero]').forEach(heroPaint);
  paintCard();if(ui)paintView();
}
/* 更多頁：開關旁邊就是現在真的有的（照片），不是圖示 */
function tileInner(k){const D=want(k)&&data[k],r=D?D.list.slice(0,3):[];return r.length?`<span class="wl-faces">${r.map(q=>`<img src="${esc(face(q))}" alt="" width="36" height="36" loading="lazy">`).join('')}</span><small>${r.slice(0,2).map(q=>esc(q.name)).join(tr('、',', '))}</small>`:''}
/* 四季各一位代表：比較四個季節附近的真實紀錄，挑那一季特別多的那種。一個月問一次就夠 */
const QUARTER=[4,7,10,1];let year=null,yearKey='',yearJob=null;
function representative(lists){
  const all=new Map(),used=new Set();lists.forEach(l=>l.forEach(x=>all.set(x.taxon.id,(all.get(x.taxon.id)||0)+x.count)));
  return lists.map((l,i)=>{let best=null;for(const x of l){const t=x.taxon,f=extra(t.id).film,d=t.default_photo;if(used.has(t.id)||!f&&!(d&&NAME[d.license_code]))continue;const s=x.count*Math.pow(x.count/all.get(t.id),1.6)*(f?1.25:1);if(!best||s>best.s)best={s,t,f,d,n:x.count}}
    if(!best)return null;used.add(best.t.id);return{m:QUARTER[i],id:best.t.id,name:label(best.t),n:best.n,by:best.f?best.f.by:(/^\(c\) (.+?),/.exec(best.d.attribution||'')||[])[1]||'',lic:best.f?best.f.lic:NAME[best.d.license_code],url:new URL(best.f?BASE+'f/'+best.f.k+'.webp?v='+V:big(best.d.url,'medium'),root.location.href).href}});
}
function seasons(){
  const p=P||here();if(!p||!want('a'))return null;const key=[p.lat,p.lon,zh()].join('|');if(yearKey===key)return year;if(yearJob)return null;P=P||p;
  yearJob=(async()=>{await loadFilms();const L=[];for(const m of QUARTER)L.push((await ask('observations/species_counts',{...base(),radius:20,month:around(m).join(),iconic_taxa:KINDS,quality_grade:'research',per_page:40,fields:`(count:!t,taxon:${TF})`},30*DAY,'season|'+key+'|'+m)).results||[]);year=representative(L);yearKey=key})().catch(()=>{}).finally(()=>{yearJob=null;document.querySelectorAll('[data-season]').forEach(seasonPaint);document.querySelectorAll('[data-season-by]').forEach(e=>{e.textContent=seasonBy()})});return null;
}
const seasonBy=()=>year?tr('照片：','Foto: ')+[...new Set(year.filter(Boolean).map(r=>[r.by,r.lic].filter(Boolean).join(' ')))].join(tr('、',', '))+' · iNaturalist':'';
function seasonPaint(e){const r=yearKey&&year&&year.find(q=>q&&q.m===+e.dataset.season);if(!r)return;e.classList.add('x-wt');e.style.setProperty('--pic',`url("${r.url}")`);const s=e.querySelector('small');if(s&&s.textContent!==r.name)s.textContent=r.name}
/* 更多頁的橫幅：第一名的影片畫面＋前三名的名字（樣式變數裡的網址要寫完整，不然會從 v4/ 找起） */
function hero(){const D=data.a||data.b,r=D&&D.list[0];return r?{url:new URL(r.film?BASE+'f/'+r.film.k+'.webp?v='+V:r.pics[0]?big(r.pics[0].p.url,'medium'):face(r),root.location.href).href,names:D.list.slice(0,3).map(q=>q.name).join(tr('、',', '))}:null}
function heroPaint(e){const h=hero();if(!h)return;if(e.dataset.u!==h.url){e.dataset.u=h.url;e.style.setProperty('--bg',`url("${h.url}")`)}const t=e.querySelector('[data-wild-names]');if(t&&t.textContent!==h.names)t.textContent=h.names}

/* ── 叫聲：實地錄音 ── */
let audio=null,playing=0,tickId=0;
function call(r){
  const c=r&&r.c;if(!c)return;if(playing===r.id){hush();return}hush();audio=new Audio(BASE+'c/'+c.k+'.mp3?v='+V);audio.volume=clamp(root.WxSfx&&WxSfx.getVolume?.35+WxSfx.getVolume()*.65:.8,0,1);playing=r.id;
  audio.onended=audio.onerror=()=>hush();audio.play().then(()=>{const f=()=>{if(!audio)return;const w=document.querySelector('.wl-wave');if(w){const n=Math.ceil(audio.currentTime/(audio.duration||c.d||1)*w.children.length);for(let q=0;q<w.children.length;q++)w.children[q].classList.toggle('on',q<n)}tickId=requestAnimationFrame(f)};f()}).catch(()=>hush());paint();
}
function hush(){cancelAnimationFrame(tickId);if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null}if(playing){playing=0;paint()}}

/* ── 全螢幕：整支影片就是畫面，資料往上滑才蓋過來 ── */
let ui=null,view=null,tab='now',pic=-1,info=null,infoFor='';
const idx={now:0,bloom:0,new:0};
/* o：{tab,id,month}；month 是「換一個季節」用的，先看那個月白天附近有什麼 */
function open(o={}){
  if(ui||!P&&!here())return;const d=document.createElement('dialog');if(!d.showModal)return;
  asked();if(o.month)W={m:+o.month,s:'day'};tab=o.tab||(want('a')||!want('b')?'now':'bloom');idx.now=idx.bloom=0;const D=data[tab==='bloom'?'b':'a'];if(o.id&&D){const j=D.list.findIndex(r=>r.id===o.id);if(j>=0)idx[tab]=j}
  ui=d;d.className='wl-view';d.setAttribute('aria-label',tr('身邊的生命','Satwa di sekitar'));view=stage();pic=-1;infoFor='';
  d.innerHTML=`<div class="wl-back" aria-hidden="true"></div><div class="wl-shade" aria-hidden="true"></div><div class="wl-scroll" tabindex="-1"><div class="wl-gap"></div><div class="wl-body"></div></div>
   <header><button type="button" class="wl-r" data-w="close" aria-label="${tr('關閉','Tutup')}">${ico('x')}</button><div class="wl-tabs" role="tablist">${[['now','動物','Satwa'],['bloom','開花','Bunga'],['new','新拍到','Terbaru'],['live','直播','Live']].map(([k,z,e])=>`<button type="button" role="tab" data-tab="${k}">${tr(z,e)}</button>`).join('')}</div></header>
   <div class="wl-when" hidden></div><nav class="wl-dock"></nav>`;
  d.insertBefore(view.el,d.querySelector('.wl-shade'));document.body.append(d);document.body.classList.add('wild-open');d.showModal();
  const app=document.getElementById('app');if(app)app.inert=true;if(card)card.s.run(false);clearTimeout(turn);
  d.addEventListener('close',()=>{hush();ui=null;view.set(null);view=null;d.remove();document.body.classList.remove('wild-open');if(app)app.inert=false;if(W.m||W.s){W={m:0,s:''};loadAll()}if(card)card.s.run(seen);cycle();paint()},{once:true});
  d.addEventListener('click',tap);
  const sc=d.querySelector('.wl-scroll');sc.addEventListener('scroll',()=>{const p=clamp(sc.scrollTop/260,0,1);d.style.setProperty('--up',p.toFixed(3));if(view)view.run(p<.96)},{passive:true});
  let x0=0,y0=0,t0=null;d.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;t0=e.target},{passive:true});
  d.addEventListener('pointerup',e=>{const dx=e.clientX-x0,dy=e.clientY-y0;if(tab==='live'||t0&&t0.closest('.wl-dock,.wl-pics,.wl-when,.wl-map,button,a'))return;if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx<0?1:-1)},{passive:true});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
  need();paintView();
}
const set=()=>tab==='bloom'?'b':'a',listNow=()=>tab==='new'?feed&&feed.list||[]:data[set()]&&data[set()].list||[];
/* 切到哪一頁才讀哪一頁的資料 */
function need(){if(tab==='new'){if(!feed||Date.now()-feed.at>20*6e4)recent().then(()=>paint())}else if(tab==='live')loadFilms().then(()=>paint());else load(set())}
const at=()=>Math.min(idx[tab]||0,Math.max(0,listNow().length-1)),pick=n=>{asked();idx[tab]=n;pic=-1;hush();const s=ui&&ui.querySelector('.wl-scroll');if(s)s.scrollTo({top:0,behavior:'smooth'});paint()};
function step(n){const l=listNow();if(l.length>1)pick((at()+n+l.length)%l.length)}
function tap(e){
  const b=e.target.closest('button');if(!b){return}const k=b.dataset.w;
  if(b.dataset.tab){tab=b.dataset.tab;pic=-1;hush();ui.querySelector('.wl-when').hidden=true;ui.querySelector('.wl-scroll').scrollTop=0;need();paintView();return}
  if(k==='close')ui.close();else if(k==='go')pick(+b.dataset.i);else if(k==='call')call(listNow()[at()]);else if(k==='pic'){pic=+b.dataset.i;ui.querySelector('.wl-scroll').scrollTo({top:0,behavior:'smooth'});paintView()}
  else if(k==='when'){const q=ui.querySelector('.wl-when');q.hidden=!q.hidden;if(!q.hidden)q.innerHTML=whenHtml()}
  else if(k==='month'||k==='seg'){const w=when();if(k==='month')W={m:+b.dataset.v,s:w.s};else W={m:w.m,s:b.dataset.v};ui.querySelector('.wl-when').innerHTML=whenHtml();idx[tab]=0;pic=-1;load(set());paintView()}
  else if(k==='live-now'){W={m:0,s:''};ui.querySelector('.wl-when').hidden=true;idx[tab]=0;pic=-1;load(set());paintView()}
  else if(k==='cam')camera(b);else if(k==='retry')need();
}
function whenHtml(){const w=when();return`<div class="wl-months" role="group" aria-label="${tr('月份','Bulan')}">${span(1,12).map(m=>`<button type="button" data-w="month" data-v="${m}" aria-pressed="${m===w.m}">${zh()?m+'<small>月</small>':MON[m-1]}</button>`).join('')}</div>${tab==='bloom'?'':`<div class="wl-segs" role="group" aria-label="${tr('時段','Waktu')}">${SEG.map(s=>`<button type="button" data-w="seg" data-v="${s[0]}" aria-pressed="${s[0]===w.s}">${tr(s[1],s[2])}</button>`).join('')}</div>`}${w.live?'':`<button type="button" class="wl-reset" data-w="live-now">${tr('回到現在','Kembali ke sekarang')}</button>`}`}
function paintView(){
  if(!ui)return;ui.dataset.tab=tab;ui.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  const body=ui.querySelector('.wl-body'),dock=ui.querySelector('.wl-dock'),l=listNow(),r=l[at()];
  if(tab==='live'){view.set(null);dock.innerHTML='';dock.dataset.h='';put(body,liveHtml());return}
  if(!r){view.set(null);put(body,`<div class="wl-none"><h2>${job.a||job.b||feedJob?tr('正在讀取真實紀錄…','Memuat catatan…'):!P?tr('先選好天氣地點','Pilih lokasi cuaca dulu'):fail[set()]?tr('現在讀不到，檢查網路後再試一次','Belum bisa dimuat. Periksa jaringan'):tr('這個時段附近沒有紀錄','Tidak ada catatan')}</h2><button type="button" class="wl-pillb" data-w="when">${ico('clock',18)}${tr('換個月份或時段','Ganti bulan atau waktu')}</button></div>`);dock.innerHTML='';dock.dataset.h='';return}
  const D=tab==='new'?feed:data[set()],w=tab==='new'?null:D.w,x=tab==='new'?r.pics[Math.max(pic,0)]:pic>=0?r.pics[pic]:r.film?null:r.pics[0];
  view.set(x?shot(x):cover(r));ui.querySelector('.wl-back').style.backgroundImage=`url("${face(r)}")`;
  const c=r.c,key=tab+r.id;if(infoFor!==key){infoFor=key;info=null;spot(r).then(s=>{if(infoFor===key){info=s;paintView()}}).catch(()=>{})}
  const h=new Date().getHours(),mo=(w?w.m:new Date().getMonth()+1)-1,hh=r.all&&r.all.h||info&&info.total>=12&&info.h,mm=r.all&&r.all.m||info&&info.total>=12&&info.m,hrs=tab==='now'?hoursOf(w.s,w.m):[h];
  const near=info?info.near.slice(0,60):[],first=near[0];
  put(body,`<div class="wl-title">
    ${w?`<button type="button" class="wl-pillb" data-w="when" aria-expanded="${!ui.querySelector('.wl-when').hidden}"><i></i>${w.live?tr('現在','Sekarang')+' · ':''}${monthName(w.m)}${tab==='bloom'?'':' · '+segName(w.s)}${ico('down',15)}</button>`:`<span class="wl-pillb"><i></i>${esc(dayText(r.o))}</span>`}
    <h2>${esc(r.name)}</h2><p class="sci">${esc(r.sci)}</p><p class="ev">${w?evidence(r,w):`${esc(who(r.o.user))} ${tr('拍攝','memotret')} · ${esc(where(r.o))}`}</p></div>
   ${c?`<button type="button" class="wl-call" data-w="call" aria-label="${esc(tr('播放叫聲','Putar suara'))}"><span class="b">${ico(playing===r.id?'stop':'play',22)}</span><span class="wl-wave">${c.w.map(v=>`<i style="--v:${v/99}"></i>`).join('')}</span><small>${tr('叫聲','Suara')} · ${esc(tr(c.zhAt,c.idAt))}</small></button>`:''}
   <section class="wl-map">${P?mapHtml(near):''}<div class="t"><h3>${tr('在哪裡','Di mana')}</h3>${info?`<p>${tr(`40 公里內 <b>${info.total}</b> 筆`,`<b>${info.total}</b> catatan dalam 40 km`)}</p>${first?`<p>${tr('最新：','Terbaru: ')}${esc(dayText(first.o))}<br>${esc(where(first.o))}</p>`:''}${near.some(q=>q.o.obscured)?`<small>${tr('黃點：保育需要，只標大略位置','Kuning: lokasi disamarkan')}</small>`:''}`:`<p>${tr('讀取中…','Memuat…')}</p>`}</div></section>
   ${hh||mm?`<section class="wl-stat">${hh&&tab!=='bloom'?`<div><h3>${tr('幾點看得到','Jam terlihat')}</h3>${bars(hh,q=>hrs.includes(q),'h')}<span class="ax"><i>0</i><i>6</i><i>12</i><i>18</i><i>24</i></span></div>`:''}${mm?`<div><h3>${tr('幾月最多','Bulan terbanyak')}</h3>${bars(mm,q=>q===mo,'m')}<span class="ax"><i>1</i><i>4</i><i>7</i><i>10</i><i>12</i></span></div>`:''}<small>${r.all?tr('全臺真實紀錄統計','Statistik catatan se-Taiwan'):tr('附近真實紀錄統計','Statistik catatan sekitar')}</small></section>`:''}
   ${r.pics.length?`<section><h3>${tr('附近的人拍到的','Difoto warga sekitar')}</h3><div class="wl-pics">${r.film&&w?`<button type="button" data-w="pic" data-i="-1" aria-pressed="${pic<0}"><img src="${BASE}f/${r.film.k}.webp?v=${V}" alt="" loading="lazy"><b>${ico('play',16)}${tr('影片','Video')}</b></button>`:''}${r.pics.map((q,n)=>`<button type="button" data-w="pic" data-i="${n}" aria-pressed="${x===q}"><img src="${esc(big(q.p.url,'small'))}" alt="" loading="lazy"><b>${esc(dayText(q.o))}</b><small>${esc(where(q.o))}</small></button>`).join('')}</div></section>`:''}
   <p class="wl-by">${x?creditPic(x):r.film?creditFilm(r.film):''}${c?`<br>${tr('錄音','Audio')} <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.by)}</a> · ${esc(c.lic)}`:''}<br>${tr('觀察紀錄','Data')} <a href="https://www.inaturalist.org/observations?lat=${P.lat}&lng=${P.lon}&radius=40&taxon_id=${r.id}" target="_blank" rel="noopener noreferrer">iNaturalist</a>${D.stale?' · '+tr('離線，資料時間 ','luring, data ')+new Date(D.at).toLocaleString(tr('zh-TW','id-ID'),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''}</p>`);
  const html=l.slice(0,40).map((q,n)=>`<button type="button" data-w="go" data-i="${n}" aria-pressed="${n===at()}"><img src="${esc(face(q))}" alt="" width="54" height="54" loading="lazy"><b>${esc(q.name)}</b></button>`).join('');
  if(dock.dataset.h!==html.length+key){dock.dataset.h=html.length+key;const s=dock.scrollLeft;dock.innerHTML=html;dock.scrollLeft=s;const b=dock.querySelector('[aria-pressed=true]');if(b)dock.scrollTo({left:b.offsetLeft-dock.clientWidth/2+32,behavior:'smooth'});ui.style.setProperty('--dock',dock.offsetHeight-2+'px')}
}
function put(e,h){if(e.dataset.h===String(h.length)&&e._h===h)return;const p=e.querySelector('.wl-pics'),x=p?p.scrollLeft:0;e._h=h;e.dataset.h=h.length;e.innerHTML=h;const q=e.querySelector('.wl-pics');if(q)q.scrollLeft=x}
/* 你在中間，每一點都是一筆真實紀錄；新的亮、舊的淡 */
function mapHtml(near){
  const R=40,f=k=>Math.sqrt(k/R)*58,now=Date.now();
  return`<svg class="wl-radar" viewBox="-66 -66 132 132" role="img" aria-label="${esc(tr(`附近 ${near.length} 筆紀錄的位置`,`Lokasi ${near.length} catatan`))}"><defs><radialGradient id="wl-g"><stop stop-color="#2b7f6d" stop-opacity=".55"/><stop offset="1" stop-color="#0a2430" stop-opacity=".2"/></radialGradient></defs><circle r="62" fill="url(#wl-g)"/>${[5,15,40].map(k=>`<circle r="${f(k).toFixed(1)}" class="ring"/>`).join('')}<path d="M0-62V62M-62 0H62" class="ring"/><g class="sweep"><path d="M0 0V-60A60 60 0 0 1 42-42Z"/></g>
   ${near.slice().reverse().map(s=>{const a=(s.g-90)*Math.PI/180,k=f(Math.min(s.km,R)),age=(now-Date.parse(s.o.observed_on))/DAY,o=age<30?1:age<365?.72:.42;return`<circle cx="${(Math.cos(a)*k).toFixed(1)}" cy="${(Math.sin(a)*k).toFixed(1)}" r="${age<30?3.1:2.3}" class="dot${s.o.obscured?' hid':''}" opacity="${o}"/>`}).join('')}
   <circle r="3.4" class="me"/><text y="-52">N</text><text x="${(f(5)*.71+3).toFixed(1)}" y="${(f(5)*.71+6).toFixed(1)}">5</text><text x="${(f(15)*.71+3).toFixed(1)}" y="${(f(15)*.71+6).toFixed(1)}">15 km</text></svg>`;
}

/* ── 現場直播：官方頻道，此刻的畫面 ── */
function liveHtml(){
  const all=(films&&films.live||[]).map(c=>({...c,km:P?km(P.lat,P.lon,c.lat,c.lon):null})).sort((a,b)=>(b.w||0)-(a.w||0)||(a.km??1e9)-(b.km??1e9)),t=Math.floor(Date.now()/3e5);
  return`<div class="wl-cams"><h2>${tr('此刻的現場','Saat ini, langsung')}</h2><p class="lead">${tr('國家公園與觀光單位的官方直播。天黑後多半是紅外線或漆黑，白天看最清楚。','Siaran resmi taman nasional. Paling jelas pada siang hari.')}</p>${all.map(c=>`<article data-cam="${esc(c.id)}"><div class="v"><button type="button" data-w="cam" data-id="${esc(c.id)}" aria-label="${esc(tr('播放直播：','Putar: ')+tr(c.zh,c.en))}"><img src="https://i.ytimg.com/vi/${esc(c.id)}/hqdefault_live.jpg?t=${t}" alt="" loading="lazy" onerror="this.closest('article').classList.add('off')"><span>${ico('play',30)}</span><em>LIVE</em></button></div><h3>${esc(tr(c.zh,c.en))}</h3><p>${esc(tr(c.what,c.whatId))}${c.km!=null?` · ${tr('距離','jarak')} ${Math.round(c.km)} ${tr('公里','km')}`:''}<br><a href="${esc(c.ch)}" target="_blank" rel="noopener noreferrer">${esc(c.by)}</a></p></article>`).join('')}</div>`;
}
function camera(b){const v=b.closest('.v'),id=b.dataset.id;ui.querySelectorAll('.wl-cams iframe').forEach(f=>{const a=f.closest('.v');a.innerHTML=a._was||''});v._was=v.innerHTML;v.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0" title="${esc(tr('現場直播','Siaran langsung'))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}

/* ── 給背景與聲音用 ── */
/* 天上可能飛過的：這個月前後、附近 20 公里真的有紀錄的（不限時段，飛不飛由 wings.js 看天色決定） */
let fly={},flyKey='';
function kinds(){
  const p=P||here();if(!want('a')||!p)return null;const m=new Date().getMonth()+1,key=[p.lat,p.lon,m].join('|');if(key===flyKey)return fly;flyKey=key;fly={};
  loadFilms().then(async f=>{const ids=Object.keys(f.s).filter(i=>f.s[i].fly);if(!ids.length)return;const a=await ask('observations/species_counts',{lat:p.lat,lng:p.lon,radius:20,month:around(m).join(),taxon_id:ids.join(),verifiable:'true',fields:'(count:!t,taxon:(id:!t))'},DAY,'fly|'+key);if(flyKey===key)for(const x of a.results||[]){const e=f.s[x.taxon.id];if(e)fly[e.fly.split(' ')[0]]=x.count}}).catch(()=>{if(flyKey===key)setTimeout(()=>{if(flyKey===key)flyKey=''},6e4)});
  return fly;
}
function voices(){const L=data.a;return want('a')&&L&&L.w.live?L.list.filter(r=>r.c).map(r=>({url:BASE+'c/'+r.c.k+'.mp3?v='+V,n:r.n,id:r.id})):[]}

if(typeof document!=='undefined'&&document.addEventListener&&typeof fetch==='function'){
  if(typeof customElements!=='undefined'&&!customElements.get('wild-window'))customElements.define('wild-window',class extends HTMLElement{
    connectedCallback(){const c=card||build();this.append(c.d);if(c.io){c.io.disconnect();c.io.observe(c.d)}c.s.run(seen&&!ui);paintCard();loadAll()}
    disconnectedCallback(){if(card&&card.io&&!card.d.isConnected){card.io.disconnect();seen=false;clearTimeout(turn);card.s.run(false)}}
  });
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wild-open]');if(b&&!b.disabled){e.preventDefault();e.stopPropagation();const r=b.classList.contains('x-wchip')&&current();open({month:b.dataset.month,tab:b.dataset.tab||(r?r.set==='b'?'bloom':'now':''),id:r&&r.id})}},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(card)card.s.run(false);if(view)view.run(false)}else{if(any()&&P)loadAll();if(card)card.s.run(seen&&!ui);if(view)view.run(true);cycle()}});
  root.addEventListener&&root.addEventListener('load',()=>{setTimeout(()=>{if(any())loadAll()},2600);setTimeout(tidy,20000);setInterval(()=>{if(any()&&!document.hidden&&P&&!ui)loadAll()},10*6e4)},{once:true});
}
root.MyShiftWild={card:cardHtml,chip,paint,open,load,recent,tile:tileInner,hero,seasons,seasonBy,representative,kinds,voices,hush,focus,hoursOf,segOf,around,dayText,worth,km,bearing,mix,grab,get data(){return data},get isOpen(){return!!ui},_set(p,a,b){P=p;data.a=a;data.b=b||null;paint()}};
})(typeof window!=='undefined'?window:globalThis);
