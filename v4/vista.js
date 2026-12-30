/* 在地實景（v452）。整個 App 的背景就是使用者附近的真實景點；按「全景」時介面退場，直接站在那個地方。
   1. 依天氣地點，從 images/scene/index.json 挑附近的景點：有名、照片好、距離近的排前面，同類型不連續出現。
   2. 照片來自維基共享資源（畫面上標示作者與授權），看過的存在手機裡，之後不必再下載，離線也看得到。
   3. 景深與天空遮罩是事先做好的小圖；沒有收錄的地方，改用維基百科附近條目的照片，並在手機上簡單分出天空。
   4. 鏡頭在這裡算好，繪圖在 sky-gl.js，天氣與前景特效在 nature-effects.js。
   只使用使用者已選的天氣地點；不讀取、也不送出帳號、班表或薪資資料。 */
(function(root){
'use strict';
const BASE='images/scene/',V='469',ATLAS='476',THUMB='https://thumb.wikimedia.org/wikipedia/commons/thumb/',FULL='https://upload.wikimedia.org/wikipedia/commons/',CACHE='myshift-scenes-v1',KEEP=26,DEG=38;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,zh=()=>typeof lang==='undefined'||lang==='zh',esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const km=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371};
const LIC=['','CC0','Public domain','CC BY 1.0','CC BY 2.0','CC BY 2.5','CC BY 3.0','CC BY 4.0','CC BY-SA 1.0','CC BY-SA 2.0','CC BY-SA 2.5','CC BY-SA 3.0','CC BY-SA 4.0','Attribution','CC BY-SA 2.0 TW'];
const LICURL=l=>/^CC BY/.test(l)?'https://creativecommons.org/licenses/'+l.slice(3).toLowerCase().replace(/ tw$/,'/tw').replace(' ','/')+'/':l==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'';
/* 沒有網路、還不知道位置時的底圖：站內自帶的實景照片（台南北門） */
const HOME={id:'home',zh:'北門井仔腳瓦盤鹽田',en:'Jingzaijiao Tile-paved Salt Fields',local:BASE+'home.webp',file:'北門井仔腳瓦盤鹽田 4 2018-04-21.jpg',map:BASE+'m/Q10904046.webp',asp:1.501,hz:.52,fx:.523,sub:.571,own:[.71,.741,.753],gain:.718,top:1,water:1,ground:true,kind:'coast',by:'RJ Hsiao',lic:'CC BY-SA 4.0',generic:true};
let lent=null,stamp=0,index=null,indexJob=null,sites=[],at=0,siteKey='',where=null,shown=null,wanted=0,busy=false,failed=new Set(),ui=null,pinned='';
try{pinned=localStorage.getItem('myshift.vista.pin')||''}catch(e){}
const seen=[]; // 已解碼的場景，最近使用的在最後

/* ── 選景 ── */
const row=r=>({id:r[0],zh:r[1],en:r[2]||r[1],lat:r[3],lon:r[4],file:r[5],w:r[6],hash:r[7],by:r[8],lic:LIC[r[9]]||'',asp:r[10],hz:r[11],fx:r[12],sub:r[13],own:[r[14]/255,r[15]/255,r[16]/255],gain:r[17],top:r[18],water:r[19]===1?1:0,ground:r[19]>0,rank:r[20],kind:r[21],wiki:r[22]||'',cuts:r[23]||null,map:BASE+'m/'+r[0]+'.webp?d='+stamp});
function loadIndex(){return index?Promise.resolve(index):indexJob||(indexJob=fetch(BASE+'index.json?v='+ATLAS).then(r=>{if(!r.ok)throw Error('scene index '+r.status);return r.json()}).then(j=>{stamp=j.v;return index=j.items.map(row)}).catch(e=>{indexJob=null;throw e}))}
/* 有名又近的優先；同一類（例如廟）已經選過就往後排，相距不到 250 公尺只留一個 */
function choose(all,lat,lon,limit=9){
  const near=all.map(s=>({...s,distance:km(lat,lon,s.lat,s.lon)})),pool=r=>near.filter(s=>s.distance<=r);
  let set=pool(9);for(const r of[14,22,34,60])if(set.length<6)set=pool(r);
  const out=[],left=set.map(s=>({s,v:s.rank-s.distance*(set.length>14?.26:.16)}));
  while(out.length<limit&&left.length){
    let b=-1,bv=-1e9;left.forEach((q,i)=>{const same=out.filter(o=>o.kind===q.s.kind).length;if(out.some(o=>km(o.lat,o.lon,q.s.lat,q.s.lon)<.25))return;const v=q.v-same*1.25;if(v>bv){bv=v;b=i}});
    if(b<0)break;out.push(left.splice(b,1)[0].s);
  }
  return out;
}
/* 還不知道地點：先看全臺最有名的幾個，同類型不重複 */
function anywhere(all,limit=9){
  const out=[];for(const s of[...all].sort((a,b)=>b.rank-a.rank)){if(out.filter(o=>o.kind===s.kind).length>1||out.some(o=>km(o.lat,o.lon,s.lat,s.lon)<18))continue;out.push({...s,distance:null});if(out.length>=limit)break}
  return out;
}
/* 每天從最好的幾個裡輪一個當背景；使用者固定的景點優先 */
function first(list,day=Math.floor((Date.now()/864e5)+8/24)){const p=list.findIndex(s=>s.id===pinned);if(p>=0)return p;const n=Math.min(4,list.length);return n?day%n:0}
const RE=/古蹟|歷史|文化資產|老街|古道|風景|景點|國家公園|森林|自然保護|瀑布|海灘|溫泉|山|步道|橋|博物館|美術館|公園|城|遺址|教堂|神社|水庫|大佛|寺|廟|宮|祠|古厝|紀念|堡|樓|塔|港|湖|島|palace|shrine|temple|church|cathedral|castle|lighthouse|monument|tower|memorial|museum|heritage|landmark|waterfall|beach|park|mountain|lake|bridge|mosque|masjid|candi|gunung|pantai/i;
async function remote(lat,lon){
  const l=lat>20&&lat<27&&lon>118&&lon<123?'zh':'en',q=new URLSearchParams({action:'query',generator:'geosearch',ggscoord:lat+'|'+lon,ggsradius:'10000',ggslimit:'50',prop:'pageimages|coordinates',piprop:'thumbnail|name|original',pilicense:'free',pithumbsize:'1280',format:'json',formatversion:'2',origin:'*'}),out=[];
  for(const g of l==='zh'?['zh','en']:['en']){
    const r=await timed('https://'+g+'.wikipedia.org/w/api.php?'+q,9000).then(x=>x.json());
    for(const p of r.query&&r.query.pages||[]){
      const c=p.coordinates&&p.coordinates[0],t=p.thumbnail,o=p.original;
      if(!c||!t||!o||t.width<900||t.width/t.height<1.15||!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(t.source)||!/\.jpe?g$/i.test(p.pageimage||'')||/(?:旗|徽|標誌|位置|地圖|locator|logo|flag|map)/i.test(p.pageimage)||!RE.test(p.title))continue;
      if(out.some(s=>s.zh===p.title))continue;
      out.push({id:'w'+p.pageid,zh:p.title,en:p.title,lat:c.lat,lon:c.lon,src:t.source,page:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage),asp:t.width/t.height,hz:.34,fx:.5,sub:.4,own:[.6,.7,.8],gain:1.1,top:1,water:0,rank:5,kind:'w',wiki:g+':'+p.title,by:'',lic:'',distance:km(lat,lon,c.lat,c.lon),rough:true});
    }
    if(out.length>=4)break;
  }
  return out.sort((a,b)=>a.distance-b.distance).slice(0,9);
}

/* ── 取圖 ── */
function timed(url,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(url,{signal:c.signal,mode:'cors',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('http '+r.status);return r}).finally(()=>clearTimeout(t))}
const enc=n=>encodeURIComponent(n.replace(/ /g,'_')).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
function photoUrl(s,w){if(s.local)return s.local;if(s.src)return s.src;const n=enc(s.file),h=s.hash;return s.w>w?`${THUMB}${h[0]}/${h}/${n}/${w}px-${n}`:`${FULL}${h[0]}/${h}/${n}`}
const small=s=>s.local||s.src?photoUrl(s,250).replace('/1280px-','/250px-'):photoUrl(s,250);
const big=()=>innerWidth>=1100?1920:1280;
async function photo(s){
  if(s.local)return decode(await timed(s.local,9000).then(r=>r.blob()));
  const url=photoUrl(s,big()),store=root.caches?await caches.open(CACHE).catch(()=>null):null,hit=store&&await store.match(url);
  if(hit)return decode(await hit.blob());
  const r=await timed(url,15000);if(store)try{await store.put(url,r.clone());const k=await store.keys();for(const q of k.slice(0,Math.max(0,k.length-KEEP)))await store.delete(q)}catch(e){}
  return decode(await r.blob());
}
async function decode(blob){
  if(root.createImageBitmap)try{return await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(b=>{b.flipped=true;return b})}catch(e){}
  return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(blob);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=no;i.src=u});
}
const picture=url=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('image '+url));i.src=url});
/* 沒有事先做好的遮罩時：從上緣往下找連續的天空，景深用高低位置估。不求完美，只求沒有破洞與方框。 */
function roughMap(bmp){
  const w=384,h=256,c=document.createElement('canvas');c.width=768;c.height=768;const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d',{willReadFrequently:true});
  if(bmp.flipped){x.translate(0,h);x.scale(1,-1)}x.drawImage(bmp,0,0,w,h);const p=x.getImageData(0,0,w,h).data,n=w*h,sky=new Uint8Array(n),q=[];let r=0,g=0,b=0;
  for(let i=0;i<w;i++){r+=p[i*4];g+=p[i*4+1];b+=p[i*4+2]}r/=w;g/=w;b/=w;const lum=.3*r+.6*g+.1*b,d2=(i,R,G,B)=>(p[i]-R)**2+(p[i+1]-G)**2+(p[i+2]-B)**2;
  for(let i=0;i<w;i++)if(d2(i*4,r,g,b)<5200){sky[i]=1;q.push(i)}
  for(let k=0;k<q.length;k++){const i=q[k],a=i%w,o=i*4;for(const j of[a?i-1:-1,a<w-1?i+1:-1,i+w<n?i+w:-1,i-w]){if(j<0||sky[j])continue;const e=j*4;if(d2(e,p[o],p[o+1],p[o+2])<330&&d2(e,r,g,b)<9000){sky[j]=1;q.push(j)}}}
  let ok=q.length/n;if(ok<.04||ok>.8||lum<70){sky.fill(0);ok=0}
  const im=new ImageData(w,h),de=new ImageData(w,h);let low=0;for(let i=0;i<n;i++){const y=1-(i/w|0)/h,v=sky[i]?255:0;if(v&&1-y>low)low=1-y;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255;const d=sky[i]?0:255*clamp(.30+.55*(1-y*1.5),.22,.95);de.data[i*4]=de.data[i*4+1]=de.data[i*4+2]=d;de.data[i*4+3]=255}
  const o=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.putImageData(im,0,0);o.filter='blur(1.4px)';o.drawImage(t,0,0,768,512);x.putImageData(de,0,0);o.filter='blur(3px)';o.drawImage(t,0,512,384,256);
  return{map:c,top:ok?1:0,own:[r/255,g/255,b/255],hz:ok?clamp(1-low,.22,.5):.34};
}
/* 照片上緣切斷的樹和山坡（位置記在 index.json 第 24 欄，單位 1/192 寬）：算出每一直行該往上長多高的樹冠，存進遮罩圖右下角的空位給 sky-gl.js 用 */
function crowned(map,cuts,asp){
  const N=192,h=new Float32Array(N),lean=new Float32Array(N),c=document.createElement('canvas');c.width=768;c.height=768;const t=document.createElement('canvas');t.width=N;t.height=2;
  for(let i=0;i+1<cuts.length;i+=2){const a=cuts[i],b=cuts[i+1];for(let x=a;x<=b;x++){const l=(x-a+.5)/N+(a<1?.25:0),r=(b-x+.5)/N+(b>N-2?.25:0);h[x]=Math.min(.26,.62*asp*Math.sqrt(l*r));lean[x]=b>N-2&&a>1?-1:1}}
  const im=new ImageData(N,2);for(let i=0;i<N*2;i++){im.data.set([Math.round(h[i%N]/.30*255),Math.round(127.5+lean[i%N]*127),0,255],i*4)}t.getContext('2d').putImageData(im,0,0);
  const o=c.getContext('2d');o.drawImage(map,0,0,768,768);o.drawImage(t,384,752,384,16);return c;
}
async function open_(s){
  const k=seen.findIndex(q=>q.id===s.id);if(k>=0){const q=seen.splice(k,1)[0];seen.push(q);return q}
  let q;if(s.rough){const p=await photo(s);q={...s,photo:p,...roughMap(p)}}else{const[p,m]=await Promise.all([photo(s),picture(s.map)]);q={...s,photo:p,map:s.cuts?crowned(m,s.cuts,p.width/p.height):m}}
  q.look=[q.hz,q.fx,q.sub,s.ground?1:0];q.lamp=/^(coast|lake|mount|fall)$/.test(q.kind||'')?0:1;q.aspect=q.photo.width/q.photo.height;seen.push(q);while(seen.length>4){const o=seen.shift();if(o.photo.close&&o!==shown&&o!==lent)o.photo.close()}return q;
}
/* 換到第 i 個景點；載不到就試下一個，都不行才用自帶的底圖 */
async function go(i,tries=0){
  const my=++wanted,s=sites[i]||HOME;at=sites[i]?i:0;busy=true;paint();
  try{
    const q=await open_(s);if(my!==wanted)return false;if(lent){lent=q;busy=false;paint();return true} // 潮汐面板開著：先記著，關掉時就是新的地方
    const instant=!shown||matchMedia('(prefers-reduced-motion: reduce)').matches;cam.pan=0;cam.v=0;cam.born=performance.now();cam.old=shown;shown=q;busy=false;
    if(root.SkyGL){SkyGL.setScene(q,instant)}root.WxFx&&WxFx.refresh&&WxFx.refresh();paint();ahead();return true;
  }catch(e){
    if(my!==wanted)return false;failed.add(s.id);
    if(tries<4&&sites.length>1){for(let k=1;k<sites.length;k++){const j=(i+k)%sites.length;if(!failed.has(sites[j].id))return go(j,tries+1)}}
    busy=false;if(!shown&&s!==HOME){sites=[];return go(-1)}paint();if(ui)say(zh()?'這張照片現在載不到，請稍後再試':'Foto belum bisa dimuat');return false;
  }
}
/* 全景開著時，先把下一張抓進手機 */
let aheadT=0;function ahead(){clearTimeout(aheadT);if(!ui||sites.length<2)return;aheadT=setTimeout(()=>{const s=sites[(at+1)%sites.length];if(s&&!s.local)photo(s).then(b=>b.close&&b.close()).catch(()=>{})},1800)}
/* 潮汐面板：借用離測站最近、真的在海邊的景點（名字和測站同一個地方的優先），關掉就還回來。不動使用者原本選的景點 */
let lease=0;
async function seaside(station){
  const my=++lease;if(lent)return true;const p=where||[23.38,120.15],root_=String(station||'').slice(0,2);let all=[];try{all=await loadIndex()}catch(e){return false}
  const list=all.filter(s=>s.kind==='coast'&&s.water).map(s=>({...s,distance:km(p[0],p[1],s.lat,s.lon)})).filter(s=>s.distance<80).sort((a,b)=>(root_&&b.zh.startsWith(root_)?1:0)-(root_&&a.zh.startsWith(root_)?1:0)||a.distance-b.distance).slice(0,3);
  for(const s of list){let q;try{q=await open_(s)}catch(e){continue}if(my!==lease||lent||!shown)return false;lent=shown;place_(q);return true}return false;
}
function back(){lease++;if(!lent)return;const q=lent;lent=null;if(q!==shown)place_(q,true)}
function place_(q,instant){cam.pan=0;cam.v=0;cam.old=instant?null:shown;cam.keep=!instant;shown=q;paint();if(root.SkyGL)SkyGL.setScene(q,instant||matchMedia('(prefers-reduced-motion: reduce)').matches);if(root.WxFx&&WxFx.refresh)WxFx.refresh()}
/* 分享用的靜態大圖（v476）：同一個地方，白天、夕陽或夜晚，照指定大小畫一張。照片盡量抓 1920 像素版。畫不出來回傳 null */
function roof(q){ // 主體的屋頂或山稜在照片高度的幾成（只看中間，不看兩邊的樹）
  if(q.roof)return q.roof;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(q.map,0,0,q.map.width,q.map.height*2/3,0,0,64,64);
  const p=x.getImageData(0,0,64,64).data;let y=0;for(;y<48;y++){let n=0;for(let i=12;i<52;i++)if(p[(y*64+i)*4]<120)n++;if(n>4)break}return q.roof=1-y/64;
}
function posed(q,W,H,f){ // f.roof：屋頂要落在畫面的哪個高度；f.floor：照片至少要畫到哪裡
  const A=q.asp,bare=q.top<=.5,top=bare?1:roof(q),least=W/A*1.02,s=bare?Math.max(least,f.floor*1.02):clamp((f.floor-f.roof)/top,least,least*1.8),w=s*A;
  return{s,w,x:clamp(W/2-q.fx*w,W-w,0),y:H-(bare?s*.99:f.roof+top*s)};
}
function fixed(q,W,H,frame,azimuth,key){
  const T=frame&&frame.roof!=null?posed(q,W,H,frame):fit(q,W,H,frame),s=T.s,w=s*q.asp,view=[-T.x/w,-T.y/s,W/w,H/s],flip=azimuth<180?-1:1,hy=T.y+q.hz*s,deg=Math.min(DEG/s,62/Math.max(60,H-hy)),wd=W*deg,low=['gold','glow','dusk'].includes(key)?.74:.98,sun=((SUN[key]||.8)-.5)*120,left=clamp(flip>0?sun-low*wd:-sun-(1-low)*wd,-60,60-wd>-60?60-wd:-60);
  return{view,viewB:view,gaze:[left,-hy*deg,wd,H*deg],center:left+wd/2,head:heading(q),shift:[0,0],zoom:1,flip};
}
async function still(W,H,k='gold',frame=null){
  const G=root.SkyGL,q=lent||shown;if(!G||!G.ok||!G.still||!q)return null;const L=SCENES.find(s=>s.k===k)||SCENES[1],cover=k==='night'?.1:k==='gold'?.36:.24,key=G.skyFor({mode:'clear',cover,elevation:L.el});let big_=null,img=null;
  try{[img,big_]=await Promise.all([picture(BASE+'sky/'+key+'-hd.webp?v='+V).catch(()=>picture(BASE+'sky/'+key+'.webp?v='+V)),q.local||q.src||!(q.w>1280)?null:timed(photoUrl(q,1920),12000).then(r=>r.blob()).then(decode).catch(()=>null)])}catch(e){return null}
  const camera=fixed(q,W,H,frame,L.az,key),state={elevation:L.el,azimuth:L.az,cover};
  if(k==='night'&&root.MyShiftHeaven&&where){const d=new Date();d.setHours(21,0,0,0);state.heaven=MyShiftHeaven.chart({ms:d.getTime(),lat:where[0],lon:where[1],head:camera.head,level:'rich'})}
  const canvas=G.still(W,H,{scene:big_?{...q,photo:big_}:q,key:key+'-still',sky:img,camera,state});if(big_&&big_.close)big_.close();return canvas?{canvas,name:name(q),by:q.by||'',lic:q.lic||''}:null;
}
const now=()=>shown?{name:name(shown),by:shown.by||'',lic:shown.lic||'',lent:!!lent}:null;
/* 天氣地點改變時呼叫；同一地點不重複 */
async function locate(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon))return;const key=lat.toFixed(2)+','+lon.toFixed(2);if(key===siteKey)return;siteKey=key;where=[lat,lon];clearTimeout(waiting);try{localStorage.setItem('myshift.vista.at',lat.toFixed(2)+','+lon.toFixed(2))}catch(e){}
  let list=[];try{list=choose(await loadIndex(),lat,lon)}catch(e){}
  if(siteKey!==key)return;
  if(list.length<2){try{const r=await remote(lat,lon);if(siteKey!==key)return;list=list.concat(r)}catch(e){}}
  failed.clear();sites=list;if(!list.length){if(!shown)go(-1);return}
  if(shown&&list.some(s=>s.id===shown.id)){at=list.findIndex(s=>s.id===shown.id);paint();return}
  go(first(list));
}
/* 開啟 App：上次的地點先用起來，不必等天氣回來；從沒選過地點就看全臺名景 */
let waiting=0;
async function start(){
  let last='';try{last=localStorage.getItem('myshift.vista.at')||''}catch(e){}const p=last.split(',').map(Number);
  if(last&&p.length===2&&p.every(Number.isFinite)){locate(p[0],p[1]);return}
  waiting=setTimeout(async()=>{if(siteKey)return;let all=[];try{all=await loadIndex()}catch(e){}if(siteKey||sites.length)return;sites=anywhere(all);go(sites.length?first(sites):-1)},1200);
}

/* ── 天空 ── */
let skyWant='',skyHave='';const SUN={clear:.93,fair:.83,cloud:.80,gold:.75,glow:.83,dusk:.70,gray:.5,storm:.5};
/* 全景時天空佔了大半個畫面，換成 3072 像素的版本；一般頁面用 2048 */
function sky(key,fine){const f=key+(fine||skyWant===key+'-hd'?'-hd':'');if(f===skyWant)return;skyWant=f;picture(BASE+'sky/'+f+'.webp?v='+V).then(i=>{if(skyWant!==f)return;skyHave=key;SkyGL.setSky(f,i)}).catch(()=>{if(skyWant===f)skyWant=''})}

/* ── 鏡頭 ── 位置以「照片在螢幕上的大小與左下角」表示，視窗與全景之間用彈簧過渡 */
const cam={pan:0,v:0,born:0,s:0,x:0,y:0,old:null,idle:0};
function fit(q,W,H,frame){ // 照片高度（像素）、左下角位置
  const A=q.asp,narrow=W/H<.8,fw=frame&&frame.w||W,l=(W-fw)/2;let s,x,y;
  // 照片裡沒有天空（瀑布、森林）：一路畫到螢幕頂端，不讓照片的上緣停在半空中
  if(frame&&q.top<=.5){s=Math.max(fw/A*1.02,(frame.y+frame.h)*1.16);y=H-s*.99}
  else if(frame){s=Math.max(fw/A*1.02,frame.h*.86);y=H-frame.y-frame.h-clamp((s-frame.h*1.04)*.45,0,s*.4)}
  else{s=Math.max(H*(q.top<=.5?1.02:narrow?.63:W/H<1.25?.74:.84),W/A*1.04);y=0;if(s>H*1.02)y=-clamp((q.hz+.16)*s-H*.46,0,s-H)}
  const w=s*A,mid=W/2-(q.fx+cam.pan)*w;x=clamp(mid,l+fw-w,l);return{s,x,y,w};
}
/* 正前方是哪個方位：從使用者的位置看向這個景點。就在附近或不知道位置時朝南 */
const heading=q=>where&&q.lat!=null&&!q.generic&&!(q.distance<.35)?(Math.atan2((q.lon-where[1])*Math.cos(where[0]*Math.PI/180),q.lat-where[0])*180/Math.PI+360)%360:180;
/* 回傳 sky-gl.js 需要的鏡頭；沒有場景時回傳 null */
function camera(st){
  const{w:W,h:H,dt,time,tilt,azimuth,still}=st;if(!shown||!skyHave)return null;
  const q=shown,frame=ui?null:windowFrame(W,H),T=fit(q,W,H,frame);framed=!!frame||openView(H);
  if(!cam.s||still||cam.for!==q.id&&!cam.keep){cam.s=T.s;cam.x=T.x;cam.y=T.y}
  cam.for=q.id;const k=still?1:1-Math.exp(-dt*(drag?26:ui?5.5:7));cam.s=Math.exp(mix(Math.log(cam.s),Math.log(T.s),k));cam.x+=(T.x-cam.x)*k;cam.y+=(T.y-cam.y)*k;
  const A=q.asp,s=cam.s,w=s*A,view=[-cam.x/w,-cam.y/s,W/w,H/s];
  let viewB=view;if(cam.old){const o=cam.old,F=fit(o,W,H,frame);viewB=[-F.x/F.w,-F.y/F.s,W/F.w,H/F.s]}
  // 天空：早上太陽在左、下午在右；左右看的時候天空跟著轉，但比地面慢一點
  const morning=azimuth!=null&&azimuth<180,flip=morning?-1:1,hy=cam.y+q.hz*s,deg=Math.min(DEG/s,62/Math.max(60,H-hy)),wd=W*deg,low=['gold','glow','dusk'].includes(skyHave)?.74:.98,sun=(SUN[skyHave]-.5)*120;
  let left=flip>0?sun-low*wd:-sun-(1-low)*wd;const slide=(view[0]-clamp(q.fx-view[2]/2,0,Math.max(0,1-view[2])))*A*DEG*.55,most=60-wd>-60?60-wd:-60,center=clamp(left,-60,most)+wd/2;left=clamp(left+slide,-60,most);
  const gaze=[left,-hy*deg,wd,H*deg],range=Math.max(.02,1-view[2]),side=((view[0]+view[2]/2)-.5)/range;
  const sway=still?0:1,z=(performance.now()-cam.born)/2600,rise=still||z>=1?1:mix(.93,1,1-Math.pow(1-clamp(z,0,1),3));
  const shift=[clamp(side,-1,1)*.030+sway*Math.sin(time*.19)*.010+tilt.x*.020,sway*Math.sin(time*.13+1.7)*.004+tilt.y*.010];
  if(cam.old&&root.SkyGL&&!SkyGL.busy())cam.old=null;
  return{view,viewB,gaze,center,head:heading(q),shift,zoom:rise*(1-sway*.006*(1+Math.sin(time*.11))),flip};
}
/* 夜空的名字（v469）：標出此刻真的在那個位置的亮星、行星和月亮；點一下名字，畫出星座連線。
   被雲遮住、被房子或樹擋住的不標。位置由 v4/heaven.js 計算。 */
let namesAt=0,figuresOn=false,matteOf=null;
function openSky(q,C,x,y){ // 這個畫面位置（0–1，y 向下）是不是天空
  const u=C.view[0]+x*C.view[2],v=C.view[1]+(1-y)*C.view[3];if(v>=1)return true;if(v<=0||!q.map)return false;
  if(!matteOf||matteOf.q!==q){try{const c=document.createElement('canvas');c.width=72;c.height=108;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(q.map,0,0,72,108);matteOf={q,d:g.getImageData(0,0,72,108).data}}catch(e){matteOf={q,d:null}}}
  if(!matteOf.d)return true;const X=Math.round(clamp(u,0,1)*71),Y=Math.round((1-(.3346+v*.664))*107);return matteOf.d[(Y*72+X)*4]>150;
}
const COMPASS=[['北','utara'],['東北','timur laut'],['東','timur'],['東南','tenggara'],['南','selatan'],['西南','barat daya'],['西','barat'],['西北','barat laut']],toward=az=>COMPASS[Math.round(az/45)%8][zh()?0:1];
/* 越低，空氣越厚、星越暗：看不出來的就不標名字 */
const haze=el=>.24/(Math.sin(el*Math.PI/180)+.15*Math.pow(el+3.885,-1.253))-.24;
function stars(h,C,cover){
  if(!ui)return;const box=ui.querySelector('.stars'),t=performance.now();if(!h||!h.sky||cover>.62){if(box.firstChild)box.textContent='';return}
  if(t-namesAt<420)return;namesAt=t;const W=innerWidth,H=innerHeight,q=shown,sx=az=>(C.center+((az-h.head+540)%360-180)-C.gaze[0])/C.gaze[2],sy=el=>1-(el-C.gaze[1])/C.gaze[3];
  const list=[{k:'moon',zh:'月亮',id:'Bulan',az:h.moon.az,el:h.moon.el,mag:-9},...[...h.sky.planets,...h.sky.names].filter(p=>p.el>4&&p.mag+haze(p.el)<2.7)].sort((a,b)=>a.mag-b.mag),put=[];
  for(const p of list){const x=sx(p.az),y=sy(p.el);if(p.el<4||x<.03||x>.97||y<.10||y>.92||!openSky(q,C,x,y))continue;const px=x*W,py=y*H;if(put.some(o=>Math.abs(o.px-px)<62&&Math.abs(o.py-py)<30))continue;put.push({...p,px,py});if(put.length>8)break}
  let lines='';if(figuresOn&&root.MyShiftHeaven){let d='',names='';for(const f of MyShiftHeaven.figures(h.sky.ms,h.sky.lat,h.sky.lon)){let n=0,cx=0,cy=0;for(const l of f.lines){let pen=false;for(const[az,el]of l){const x=sx(az),y=sy(el),ok=el>2&&x>-.25&&x<1.25&&y>-.2&&y<1.1&&openSky(q,C,clamp(x,0,1),clamp(y,0,1));if(!ok){pen=false;continue}d+=(pen?'L':'M')+(x*W).toFixed(1)+' '+(y*H).toFixed(1);pen=true;n++;cx+=x;cy+=y}}
    if(n>3){cx/=n;cy/=n;if(cx>.08&&cx<.92&&cy>.12&&cy<.88)names+=`<text x="${(cx*W).toFixed(0)}" y="${(cy*H).toFixed(0)}">${esc(zh()?f.zh:f.id)}</text>`}}lines=`<svg width="${W}" height="${H}" aria-hidden="true"><path d="${d}"/>${names}</svg>`}
  box.innerHTML=lines+put.map(p=>`<button type="button" data-star="${esc((zh()?p.zh:p.id)+'|'+Math.round(p.az)+'|'+Math.round(p.el))}" style="transform:translate(${p.px.toFixed(1)}px,${p.py.toFixed(1)}px)"><span>${esc(zh()?p.zh:p.id)}</span></button>`).join('');
}
/* 飛過的鳥：每次進全景，每種第一次出現時說一聲是誰、附近有幾筆紀錄 */
const BIRD={egret:['大白鷺','Kuntul Besar'],kestrel:['紅隼','Alap-alap Erasia'],osprey:['魚鷹','Elang Tiram']},told=new Set();
function birds(list,kinds,C){
  if(!ui||!list||!list.length||!C||ui.querySelector('.say').classList.contains('on'))return;
  const b=list.find(b=>BIRD[b.key]&&!told.has(b.key)&&b.az>C.gaze[0]+C.gaze[2]*.06&&b.az<C.gaze[0]+C.gaze[2]*.94&&b.el>0&&b.el<C.gaze[1]+C.gaze[3]*.95);if(!b)return;told.add(b.key);const n=kinds&&kinds[b.key]||0;
  say(zh()?`${BIRD[b.key][0]}：附近這個月前後有 ${n} 筆紀錄`:`${BIRD[b.key][1]}: ${n} catatan di sekitar pada musim ini`);
}
/* 真的雷：在全景裡說一聲是多遠、哪個方向、幾點打的；20 秒最多說一次 */
let lastBolt=null,boltSaid=-2e4;function bolt(f){
  if(!ui||!f||f===lastBolt)return;lastBolt=f;const t=performance.now();if(t-boltSaid<2e4||ui.querySelector('.say').classList.contains('on'))return;boltSaid=t;
  const d=new Date(f.t),at=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),k=f.km<10?f.km.toFixed(1):Math.round(f.km);say(zh()?`${toward(f.dir)}方 ${k} 公里，${at} 真的打了這一次`:`Petir nyata ${at}, ${k} km arah ${toward(f.dir)}`);
}
function starInfo(v){const[n,az,el]=v.split('|');figuresOn=!figuresOn;namesAt=0;say(zh()?`${n}：${toward(+az)}方，仰角 ${el}°${figuresOn?'　已畫出星座':''}`:`${n}: ${toward(+az)}, tinggi ${el}°`)}
/* 今天頁與天氣頁的第一個畫面，後面就是實景：那一段還看得到，鳥就照樣飛過去 */
let gapEl=null,gapAt=0;function openView(H){
  if(!gapEl||!gapEl.isConnected){const t=performance.now();if(t<gapAt)return false;gapAt=t+400;gapEl=document.querySelector('[data-vista-swipe]');if(!gapEl)return false}
  const r=gapEl.getBoundingClientRect();return r.height>0&&Math.min(H,r.bottom)-Math.max(0,r.top)>r.height*.4;
}
/* 有開口的卡片在畫面裡時，讓景點正好落在窗框內 */
let framed=false,winEl=null;function windowFrame(W,H){
  const D=root.MyShiftDiorama;if(D&&D.live&&D.frame)return D.frame();
  if(!winEl||!winEl.isConnected)winEl=document.querySelector('[data-vista-window]');if(!winEl)return null;const r=winEl.getBoundingClientRect();if(!r.height)return null;
  const seenH=Math.min(H,r.bottom)-Math.max(0,r.top);return seenH>r.height*.34?{y:r.top,h:r.height}:null;
}

/* ── 畫面上的字與按鈕 ── */
const name=s=>zh()?s.zh:s.en,dir=s=>{if(!where||s.lat==null)return'';const y=s.lat-where[0],x=(s.lon-where[1])*Math.cos(where[0]*Math.PI/180),i=Math.round(((Math.atan2(x,y)*180/Math.PI)+360)%360/45)%8;return zh()?['北方','東北方','東方','東南方','南方','西南方','西方','西北方'][i]:['utara','timur laut','timur','tenggara','selatan','barat daya','barat','barat laut'][i]};
const dist=s=>s.distance==null||s.generic?'':s.distance<.35?(zh()?'就在附近':'Di dekat sini'):`${s.distance<10?s.distance.toFixed(1):Math.round(s.distance)} km`;
const far=s=>{const d=dist(s);if(s&&s.distance===null&&!s.generic)return zh()?'選好地點，就會換成你附近的風景':'Pilih lokasi untuk melihat tempat di sekitar Anda';return d&&s.distance>=.35?(zh()?`${dir(s)} ${d}`:`${d} ${dir(s)}`):d};
const I={play:'M8 5.5v13l11-6.5z',pause:'M8.5 5.5v13M15.5 5.5v13',x:'M6 6l12 12M18 6L6 18',info:'M12 11v6M12 7.2v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',nav:'M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21zM12 7.6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4',pin:'M9 3h6l-1 6 4 4H6l4-4zM12 13v8',wide:'M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4',sound:'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',mute:'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5'};
const ico=(n,s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const obj=(n,s)=>root.UI3D?UI3D.icon(n,s):'';
/* 頁首的小圓窗：目前背景是哪裡，點了就進去 */
function chip(){const h=lent||shown,s=h&&!h.generic?h:sites[at];return s?`<button type="button" class="x-site" data-vista-open aria-label="${esc((zh()?'進入全景：':'Buka panorama: ')+name(s))}"><i style="background-image:url('${esc(small(s))}')"></i><b>${esc(name(s))}</b><small>${esc(dist(s))}</small>${ico('wide',15)}</button>`:`<button type="button" class="x-site" data-vista-open><b>${zh()?'全景':'Panorama'}</b>${ico('wide',15)}</button>`}
/* 給別的頁面用的小圖：目前背景的地方，或離你最近的一個 */
function thumb(){const h=lent||shown,s=h&&!h.generic?h:sites[at]||sites[0];return s?{url:small(s),name:name(s)}:null}
function caption(){const s=shown;if(!s)return`<p class="wait">${zh()?'正在找你附近的風景':'Mencari pemandangan di sekitar'}</p>`;return`<h3>${esc(name(s))}</h3><p>${esc(far(s)||(zh()?'還不知道你的位置，先看台南北門':'Lokasi belum diketahui: Beimen, Tainan'))}${sites.length>1?`　${at+1}／${sites.length}`:''}</p>`}
/* 今天頁：沒有任何東西擋住中央的窗 */
function windowHtml(extra=''){return`<section class="v4-root x-window" data-vista-window aria-label="${zh()?'在地風景':'Pemandangan lokal'}"><div class="t">${extra}</div><div class="b"><div data-vista-cap>${caption()}</div><button type="button" class="enter" data-vista-open>${ico('wide',19)}${zh()?'進入全景':'Panorama'}</button></div></section>`}
function paint(){
  document.querySelectorAll('[data-vista-chip]').forEach(e=>{const h=chip();if(e.innerHTML!==h)e.innerHTML=h});document.querySelectorAll('[data-vista-cap]').forEach(e=>{const h=caption();if(e.innerHTML!==h)e.innerHTML=h});
  document.querySelectorAll('[data-vista-thumb]').forEach(e=>{const q=thumb();if(q&&e.dataset.vistaThumb!==q.url){e.dataset.vistaThumb=q.url;e.style.setProperty('--bg',`url("${q.url}")`);const n=e.querySelector('[data-vista-name]');if(n)n.textContent=q.name}});
  if(!ui)return;const s=shown||HOME,h=ui.querySelector('.name');h.innerHTML=`<h2>${esc(name(s))}</h2><p>${esc(far(s)||(zh()?'還不知道你的位置，先看台南北門':'Lokasi belum diketahui: Beimen, Tainan'))}</p>`;
  ui.querySelectorAll('.strip button').forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===at));b.classList.toggle('load',busy&&i===at)});ui.querySelector('.strip [aria-pressed=true]')?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
  const p=ui.querySelector('[data-v=pin]');p.setAttribute('aria-pressed',String(!!pinned&&pinned===s.id));p.disabled=!!s.generic;ui.querySelector('[data-v=nav]').disabled=s.lat==null;ui.querySelector('[data-v=info]').disabled=!!s.generic;
  ui.querySelector('.by').innerHTML=credit(s);const c=ui.querySelector('.about');if(!c.hidden&&c.dataset.id!==s.id)about(s);
}
function credit(s){const url=s.page||'https://commons.wikimedia.org/wiki/File:'+enc(s.file),l=LICURL(s.lic);return`${zh()?'攝影':'Foto'} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.by||'Wikimedia Commons')}</a>${s.lic?` · ${l?`<a href="${l}" target="_blank" rel="noopener noreferrer">${esc(s.lic)}</a>`:esc(s.lic)}`:''}${zh()?'　天空實拍，光線模擬':' · langit foto asli, cahaya simulasi'}`}

/* ── 全景 ── */
/* 氣象劇場：全景裡可以換的光線（t）、天氣（w）、季節（s）。el／az 是太陽的高度與方位，天氣的雨勢風勢由 WxFx 的情境決定。
   更多頁的入口也讀這一份，兩邊不會不一樣。 */
const SCENES=[
 ['t','now','compass','現在','Kini'],['t','day','sun','晴天','Cerah','日輪與光暈','Cahaya siang',46,205],['t','gold','sunset','夕陽','Senja','太陽貼著地平線','Matahari terbenam',3.5,258],['t','night','moon','夜晚','Malam','今晚真的在天上的星星和月亮','Bintang dan bulan malam ini',-32,330],
 ['w','cloud','wcloud','雲層','Awan','雲影一層層移動','Bayangan awan',34,200],['w','fog','wfog','濃霧','Kabut','遠景慢慢消失','Jarak pandang hilang',16,120],['w','drizzle','wdrizzle','細雨','Gerimis','細雨和玻璃水珠','Rintik di kaca',26,150],['w','rain','wrain','下雨','Hujan','雨線斜斜落下','Hujan miring',24,200],['w','heavy','wheavy','豪雨','Hujan lebat','水痕往下流','Air mengalir di kaca',18,200],['w','wind','wind','強風','Angin','雲走得快，樹葉搖動','Awan cepat, daun bergoyang',34,230],['w','storm','wstorm','雷雨','Badai petir','閃電，隔一下才打雷','Kilat lalu guntur',26,230],['w','typhoon','typhoon','颱風','Topan','雨一陣一陣打過來','Dinding hujan',14,140],['w','hail','whail','冰雹','Hujan es','冰粒打在玻璃上','Es menghantam kaca',26,210],['w','snow','wsnow','下雪','Salju','雪花慢慢飄落','Salju turun pelan',16,150],['w','cold','wcold','寒流','Dingin','玻璃起霧','Kaca berembun',9,120],['w','heat','wheat','熱浪','Panas','熱氣讓景物晃動','Udara bergetar',62,190],['w','earthquake','quake','地震','Gempa','畫面搖晃，不是警報','Getaran, bukan peringatan',40,200],
].map(q=>({g:q[0],k:q[1],icon:q[2],zh:q[3],en:q[4],noteZh:q[5]||'',noteEn:q[6]||'',el:q[7],az:q[8],cover:q[9]}));
const titleOf=q=>zh()?q.zh:q.en,noteOf=q=>zh()?q.noteZh:q.noteEn;
let quiet=0,drag=null,scene='now',show=0;
function say(t){const e=ui&&ui.querySelector('.say');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),2600)}
function calm(){clearTimeout(quiet);if(!ui)return;ui.classList.remove('quiet');quiet=setTimeout(()=>{if(ui&&ui.querySelector('.about').hidden&&!drag)ui.classList.add('quiet')},5200)}
function enter(k){
  if(ui){if(k)k==='play'?play(true):light(k);return}const d=document.createElement('dialog');if(!d.showModal)return;ui=d;d.className='x-vista';d.setAttribute('aria-label',zh()?'在地全景':'Panorama lokal');
  told.clear();figuresOn=false;namesAt=0;d.innerHTML=`<div class="touch" aria-hidden="true"></div><div class="stars"></div><header><div class="name" role="status"></div><div class="hr"><button type="button" class="r" data-v="close" aria-label="${zh()?'關閉全景':'Tutup'}">${ico('x')}</button><button type="button" class="r" data-v="sound" aria-label="${zh()?'自然音':'Suara alam'}"></button><button type="button" class="r" data-v="info" aria-label="${zh()?'介紹':'Info'}">${ico('info')}</button><button type="button" class="r" data-v="nav" aria-label="${zh()?'地圖與導航':'Peta'}">${ico('nav')}</button><button type="button" class="r" data-v="pin" aria-label="${zh()?'固定當背景':'Jadikan latar tetap'}">${ico('pin')}</button></div></header><p class="say" role="status"></p>
   <article class="about" hidden></article>
   <footer><div class="lights" role="group" aria-label="${zh()?'光線、天氣與季節':'Cahaya, cuaca, dan musim'}"><button type="button" class="play" data-v="play" aria-pressed="false"><span>${ico('play',24)}</span>${zh()?'輪播':'Putar'}</button>${SCENES.map((q,i)=>`<button type="button" class="${i&&q.g!==SCENES[i-1].g?'gap':''}" data-light="${q.k}" aria-pressed="${!i}"><span>${obj(q.icon,30)}</span>${titleOf(q)}</button>`).join('')}</div>
   <div class="strip" role="group" aria-label="${zh()?'附近景點':'Tempat sekitar'}">${sites.map((s,i)=>`<button type="button" data-site="${i}" aria-label="${esc(name(s)+' '+dist(s))}"><i style="background-image:url('${esc(small(s))}')"></i><span>${esc(name(s))}</span></button>`).join('')}</div><p class="by"></p></footer>`;
  document.body.append(d);document.body.classList.add('vista-open');d.showModal();d.querySelector('[data-v=close]').blur();
  const app=document.getElementById('app');if(app)app.inert=true;root.SkyGL&&SkyGL.theatre(true);
  d.addEventListener('close',()=>{clearTimeout(quiet);ui=null;play(false);d.remove();document.body.classList.remove('vista-open');if(app)app.inert=false;light('now');cam.pan=0;root.SkyGL&&SkyGL.theatre(false);root.WxFx&&WxFx.refresh();document.dispatchEvent(new Event('myshift:panorama-end'));paint()},{once:true});
  d.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;calm();if(b.dataset.star){starInfo(b.dataset.star);return}if(b.dataset.site!=null){const i=+b.dataset.site;if(i!==at||!shown)go(i);return}if(b.dataset.light){play(false);light(b.dataset.light);return}const v=b.dataset.v;if(v==='close')d.close();else if(v==='play')play();else if(v==='info'){const c=d.querySelector('.about');if(c.hidden)about(shown);else c.hidden=true}else if(v==='nav'&&shown)open('https://www.google.com/maps/search/?api=1&query='+shown.lat+','+shown.lon,'_blank','noopener');else if(v==='pin')pin();else if(v==='sound'&&root.WxSfx){WxSfx.toggle();ear();say(WxSfx.isMuted()?(zh()?'已關閉自然音':'Suara dimatikan'):(zh()?'自然音跟著這裡的天氣':'Suara mengikuti cuaca'))}});ear();
  gestures(d.querySelector('.touch'));d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
  root.WxFx&&WxFx.refresh();document.dispatchEvent(new Event('myshift:panorama-start'));paint();calm();ahead();
  if(!shown)go(sites.length?at:-1);if(k)setTimeout(()=>{if(ui)k==='play'?play(true):light(k)},420);else setTimeout(()=>say(zh()?(sites.length>1?'左右滑看四周，滑到底換下一個地方':'左右滑看四周'):'Geser untuk melihat sekeliling'),900);
}
function ear(){const b=ui&&ui.querySelector('[data-v=sound]');if(!b)return;const on=!!root.WxSfx&&!WxSfx.isMuted();b.hidden=!root.WxSfx;b.innerHTML=ico(on?'sound':'mute');b.setAttribute('aria-pressed',String(on))}
function light(k){
  const q=SCENES.find(x=>x.k===k)||SCENES[0],F=root.WxFx;scene=q.k;
  if(F&&F.stage){
    // 先放開上一個情境，再換光線，最後才下雨：中間不會閃一格現在的天氣
    F.stage(q.k==='now'?null:{mode:'clear',cover:q.cover||(q.k==='gold'?.36:.24),elevation:q.el,azimuth:q.az});
    if(q.g==='w')F.preview(q.k,{hold:true});else if(q.g==='s')F.previewSeason(q.k,{hold:true});else F.stopPreview();
  }
  if(!ui)return;ui.querySelectorAll('[data-light]').forEach(b=>{const on=b.dataset.light===q.k;b.setAttribute('aria-pressed',String(on));if(on)b.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})});
  say(q.k==='now'?(zh()?'跟著現在的天氣':'Mengikuti cuaca saat ini'):q.g==='w'&&F&&!allowed(F,q)?(zh()?'天氣特效關著，到「更多」打開':'Efek cuaca mati; aktifkan di "Lainnya"'):titleOf(q)+(zh()?'（模擬）':' (simulasi)')+(noteOf(q)?'　'+noteOf(q):''));
}
const allowed=(F,q)=>!F._debug||F._debug().active===q.k;
/* 輪播：每個情境看 9 秒；離開畫面時停在原地，回來再接著 */
function play(on=!show){
  clearInterval(show);show=0;const b=ui&&ui.querySelector('[data-v=play]');if(b){b.setAttribute('aria-pressed',String(!!on));b.innerHTML=`<span>${ico(on?'pause':'play',24)}</span>${on?(zh()?'停止':'Henti'):(zh()?'輪播':'Putar')}`}
  if(!on||!ui)return;const list=SCENES.filter(q=>q.k!=='now');let i=list.findIndex(q=>q.k===scene);
  const next=()=>{if(document.hidden)return;i=(i+1)%list.length;light(list[i].k)};next();show=setInterval(next,9000);
}
function pin(){const s=shown;if(!s||s.generic)return;pinned=pinned===s.id?'':s.id;try{pinned?localStorage.setItem('myshift.vista.pin',pinned):localStorage.removeItem('myshift.vista.pin')}catch(e){}paint();say(pinned?(zh()?'已固定當 App 背景':'Dijadikan latar tetap'):(zh()?'已取消固定，每天換一個景點':'Latar berganti setiap hari'))}
function step(n){if(sites.length<2)return Promise.resolve(false);return go((at+n+sites.length)%sites.length)}
function gestures(t){
  t.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;drag={x:e.clientX,x0:e.clientX,y0:e.clientY,t:e.timeStamp,t0:e.timeStamp,v:0,over:0,moved:false};try{t.setPointerCapture(e.pointerId)}catch(q){}cam.v=0});
  t.addEventListener('pointermove',e=>{if(!drag||!e.isPrimary||!shown)return;const dx=e.clientX-drag.x,dt=Math.max(1,e.timeStamp-drag.t);if(Math.abs(e.clientX-drag.x0)>7&&!drag.moved){drag.moved=true;ui.classList.add('looking')}drag.x=e.clientX;drag.t=e.timeStamp;drag.v=drag.v*.7+dx/dt*.3;look(-dx)});
  const end=e=>{if(!drag)return;const g=drag;drag=null;ui&&ui.classList.remove('looking');if(!ui)return;if(!g.moved){if(e.type==='pointerup'){const c=ui.querySelector('.about');if(!c.hidden){c.hidden=true;calm()}else if(ui.classList.contains('quiet'))calm();else{clearTimeout(quiet);ui.classList.add('quiet')}}return}
    if(Math.abs(g.over)>64&&sites.length>1){step(g.over>0?1:-1);return}cam.v=clamp(-g.v,-2.4,2.4);glide()};
  t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
}
/* 往旁邊看 px 像素；到照片邊緣時記錄超出的量，用來換景點 */
function look(px){
  const W=innerWidth,H=innerHeight,F=fit(shown,W,H,null),view=W/F.w,lo=view/2-shown.fx,hi=1-view/2-shown.fx,n=cam.pan+px/F.w,c=clamp(n,Math.min(lo,hi),Math.max(lo,hi));cam.pan=c;if(drag){const o=(n-c)*F.w;drag.over=o?drag.over+o:drag.over*.8}return n!==c;
}
function glide(){let last=performance.now();const f=t=>{if(!ui||drag||Math.abs(cam.v)<.02)return;const dt=Math.min(40,t-last);last=t;if(look(cam.v*dt))cam.v=0;cam.v*=Math.exp(-dt*.0042);requestAnimationFrame(f)};requestAnimationFrame(f)}
/* 介紹：維基百科條目的第一段 */
async function about(s){
  const c=ui.querySelector('.about');c.hidden=false;c.dataset.id=s.id;clearTimeout(quiet);ui.classList.remove('quiet');
  const [g,t]=s.wiki?[s.wiki.slice(0,s.wiki.indexOf(':')),s.wiki.slice(s.wiki.indexOf(':')+1)]:['',''];const link=t?`https://${g}.wikipedia.org/${g==='zh'?'zh-tw':'wiki'}/${encodeURIComponent(t.replace(/ /g,'_'))}`:'';
  c.innerHTML=`<h3>${esc(name(s))}</h3><p>${t?(zh()?'正在讀取介紹…':'Memuat…'):(zh()?'這個地方還沒有百科條目。':'Belum ada artikel.')}</p>`;if(!t)return;
  try{const q=new URLSearchParams({action:'query',prop:'extracts',exintro:'1',explaintext:'1',exchars:'260',titles:t,redirects:'1',format:'json',formatversion:'2',origin:'*',...(g==='zh'?{variant:'zh-tw'}:{})}),r=await timed(`https://${g}.wikipedia.org/w/api.php?${q}`,9000).then(x=>x.json()),x=r.query&&r.query.pages&&r.query.pages[0]&&r.query.pages[0].extract;if(!ui||c.dataset.id!==s.id)return;
    c.innerHTML=`<h3>${esc(name(s))}</h3><p>${esc((x||'').trim()||(zh()?'條目沒有簡介。':'Tidak ada ringkasan.'))}</p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${zh()?'維基百科':'Wikipedia'}（CC BY-SA）</a>`}
  catch(e){if(ui&&c.dataset.id===s.id)c.innerHTML=`<h3>${esc(name(s))}</h3><p>${zh()?'現在讀不到介紹。':'Tidak dapat dimuat.'}</p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${zh()?'開啟維基百科':'Buka Wikipedia'}</a>`}
}
if(typeof document!=='undefined'&&document.body!==undefined&&root.addEventListener&&typeof fetch==='function')root.addEventListener('load',()=>setTimeout(start,60),{once:true});
/* 今天頁的窗：左右滑換景點 */
if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vista-open]');if(b&&!b.disabled){e.preventDefault();e.stopPropagation();enter(b.dataset.vistaOpen||'')}},true);
  let sw=null;document.addEventListener('pointerdown',e=>{const w=e.target.closest&&e.target.closest('[data-vista-window],[data-vista-swipe]');sw=w&&!e.target.closest('button,a')?{x:e.clientX,y:e.clientY}:null},{passive:true});
  document.addEventListener('pointerup',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx<0?1:-1);else if(Math.abs(dx)<8&&Math.abs(dy)<8)enter()},{passive:true});
}
root.MyShiftVista={skyUrl:k=>BASE+'sky/'+k+'.webp?v='+V,locate,camera,sky,stars,birds,bolt,seaside,back,now,still,choose,anywhere,start,row,first,photoUrl,enter,step,go:i=>go(i),chip,thumb,scenes:SCENES,posed,get places(){return sites.length},get scene(){return scene},get playing(){return!!show},windowHtml,paint,fit:(q,W,H,f)=>fit(q,W,H,f),LIC,licenseUrl:LICURL,home:HOME,get isOpen(){return!!ui},get shown(){return shown},get sites(){return sites},get index(){return at},get framed(){return framed},get ready(){return!!(shown&&skyHave)},_cam:cam};
})(typeof window!=='undefined'?window:globalThis);
