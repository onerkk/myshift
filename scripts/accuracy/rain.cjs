#!/usr/bin/env node
/* 接下來一小時會不會下雨：雨區推估、附近雨量站、氣象署外推，各準多少、合起來準多少。改算法之前後各跑一次，數字變差就不要改。

   node scripts/accuracy/rain.cjs history --dir /tmp/rain [--days 15]   氣象署公開桶子的 history/ 留著最近約 15 天、每 10 分鐘的雷達與雨量：
        每小時一次、1,335 個雨量站，算出 radar/field.js 的 ODDS 與 wx-blend.js 的 SEEN（邊抓邊算，不存雷達；15 天約 10 GB 流量、15 分鐘）
   node scripts/accuracy/rain.cjs record  --dir /tmp/rain --hours 4     外推與 RainViewer 沒有歷史檔，要當天收（約 90 MB／小時）
   node scripts/accuracy/rain.cjs table   --dir /tmp/rain               用收下來的資料算外推的加減分（NUDGE）、RainViewer 和官方回波差多少

   照使用者打開 App 那一刻算（2026-12-29 實測公開時間）：RainViewer 1～2 分鐘、官方回波 9～16 分、外推 ≤18 分、雨量 ≤8 分。
   「附近的站」用另一個最近的雨量站（10 公里內），等於使用者不在測站旁邊；答案是這一站接下來一小時的雨量（最小刻度 0.5 mm）。 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{execFile}=require('node:child_process');
const F=require('../../radar/field.js'),O=require('../../wx-official.js'),B=require('../../wx-blend.js');
const MIN=60,N=1536,arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]},DIR=arg('dir'),DO=process.argv[2];
const FILES={qpf:'Forecast/F-B0046-001.json',echo:'Observation/O-A0059-001.json',gauge:'Observation/O-A0002-001.json'},sec=t=>Math.round(Date.parse(t)/1000);
const curl=url=>new Promise((ok,no)=>execFile('curl',['-sf','-m','120','--retry','2','--compressed',url],{maxBuffer:64<<20,encoding:'buffer'},(e,b)=>e?no(e):ok(b)));
const km=(a,b)=>Math.hypot((a.la-b.la)*110.9,(a.lo-b.lo)*102),hm=t=>new Date(t*1000+288e5).toISOString().slice(5,16).replace('T',' '),PEAK=[20,25,30,35],cut=(e,v)=>e.filter(x=>v>=x).length;

/* ── 官方格點 → 雷達頁的像素（z6 圖磚 52～54 × 26～28，和 RainViewer 同一個投影、同一種編碼） ── */
const LON=i=>(52+(i+.5)/512)/64*360-180,LAT=j=>Math.atan(Math.sinh(Math.PI*(1-2*(26+(j+.5)/512)/64)))*180/Math.PI;
const COL=Array.from({length:N},(_,i)=>(LON(i)-.00823-115)/.0125),ROW=Array.from({length:N},(_,j)=>(LAT(j)+.00179-18)/.0125); // 格點用 TWD67
function pixels(text){
  const v=Float32Array.from(text.split(','),Number),o=new Uint8Array(N*N);if(v.length!==921*881)throw Error('格點數不對');for(let i=0;i<v.length;i++)if(v[i]<-90)v[i]=-10;
  for(let j=0;j<N;j++){const y=Math.floor(ROW[j]),b=ROW[j]-y;if(y<0||y>=880)continue;for(let i=0;i<N;i++){const x=Math.floor(COL[i]),a=COL[i]-x;if(x<0||x>=920)continue;const k=y*921+x,z=(v[k]*(1-a)+v[k+1]*a)*(1-b)+(v[k+921]*(1-a)+v[k+922]*a)*b;if(z>=-9)o[j*N+i]=F.enc(z)}}
  return o;
}
/* 從大圖切出使用者附近那一塊；和 RadarField.local() 相同 */
const crop=(big,b)=>{const m=new Uint8Array(b.n*b.n),x=(b.x0-52)*512,y=(b.y0-26)*512;for(let j=0;j<b.h*512;j++)m.set(big.subarray((y+j)*N+x,(y+j)*N+x+b.w*512),j*b.n);return m};
/* 一個時刻、所有雨量站：shots＝[30 分前, 10 分前, 最新] 三張大圖，lag＝最新那張是幾分鐘前 */
function answers(now,past,after,shots,lag){
  const made=new Map(),near=[...past.values()].filter(y=>y.r10!==null&&y.r1!==null),out=[];
  for(const x of after.values()){
    if(x.r1===null)continue;let y=null,d=10;for(const q of near){if(q.id===x.id||Math.abs(q.la-x.la)>.1||Math.abs(q.lo-x.lo)>.1)continue;const e=km(x,q);if(e<d){d=e;y=q}}if(!y)continue;
    const b=F.block(x.la,x.lo);if(b.x0<52||b.y0<26||b.x0+b.w>55||b.y0+b.h>29)continue;const r={id:x.id,la:x.la,lo:x.lo,now,ground:y.r10>0?'now':y.r1>0?'past':'dry',got:y.r1,real:x.r1,state:null,rank:0};
    if(shots){const k=[b.x0,b.y0,b.w,b.h].join();if(!made.has(k)){const fr=shots.map((s,i)=>({minutes:[-30,-10,0][i],data:crop(s,b)}));made.set(k,{fr,m:F.motion(fr,b.n)})}
      const {fr,m}=made.get(k),v=F.answer(F.series(fr,m,b.n,b.x,b.y,b.k,lag,lag+62,2),lag,r.ground==='now'?true:null),last=fr[2].data,p=(b.y|0)*b.n+(b.x|0);let z=0;for(const o of [0,1,-1,b.n,-b.n])z=Math.max(z,last[p+o]||0);
      Object.assign(r,{state:v.state,start:v.start,peak:v.peak||0,rank:cut(PEAK,v.peak||0),dbz:z?F.dec(z):-99})}
    out.push(r);
  }
  return out;
}

/* ── 15 天歷史 ── */
async function history(days){
  fs.mkdirSync(DIR,{recursive:true});const file=path.join(DIR,'history.jsonl'),done=new Set(fs.existsSync(file)?fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).now):[]),H=O.BASE+'history/Observation/',stamp=(t,tw)=>new Date((t+(tw?28800:0))*1000).toISOString().replace(/\D/g,'').slice(0,12);
  const radar=async t=>{const s=(await curl(H+stamp(t,true)+'compref_mosaic.xml')).toString('latin1'),a=s.indexOf('<content>')+9;return pixels(s.slice(a,s.indexOf('</content>',a)))};
  const gauge=async t=>{const s=(await curl(H+stamp(t)+'.QPESUMS_GAUGE.10M.xml')).toString('utf8'),o=new Map(),mm=(x,k)=>{const m=new RegExp(`<${k}>\\s*<Precipitation>([^<]*)`).exec(x),v=m?m[1]:'';return v==='T'?.01:v==='-98'?0:v!==''&&Number(v)>=0?Number(v):null};
    for(const x of s.split('<Station>').slice(1)){const q=k=>(new RegExp(`<${k}>([^<]*)`).exec(x)||[])[1],w=x.slice(x.indexOf('WGS84'));if(sec(q('DateTime'))!==t)continue;o.set(q('StationId'),{id:q('StationId'),la:+/<StationLatitude>([^<]*)/.exec(w)[1],lo:+/<StationLongitude>([^<]*)/.exec(w)[1],r10:mm(x,'Past10Min'),r1:mm(x,'Past1hr')})}return o};
  const end=Math.floor((Date.now()/1000-4500)/3600)*3600,todo=[];for(let t=end-days*86400;t<=end;t+=3600)if(!done.has(t))todo.push(t);
  console.log('要算',todo.length,'個時刻，已有',done.size);let miss=0,k=0;
  const work=async()=>{while(todo.length){const now=todo.shift(),last=now-20*MIN;try{const [p,a,...s]=await Promise.all([gauge(now-10*MIN),gauge(now+60*MIN),radar(last-30*MIN),radar(last-10*MIN),radar(last)]);const R=answers(now,p,a,s,20);if(R.length)fs.appendFileSync(file,R.map(r=>JSON.stringify({now:r.now,id:r.id,g:r.ground,s:r.state,k:r.rank,z:Math.round(r.dbz),y:r.got,o:r.real})).join('\n')+'\n')}catch(e){miss++}if(++k%24===0)console.log(hm(now),k)}};
  await Promise.all([work(),work(),work()]);if(miss)console.log('缺檔',miss,'個時刻');
  const R=fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)),pct=q=>q.length?`${Math.round(100*q.filter(r=>r.o>0).length/q.length)}% (${q.length})`:'—';
  console.log(`\n${R.length} 次對照，${new Set(R.map(r=>r.now)).size} 個時刻，${pct(R)} 有雨\n\nradar/field ODDS（官方回波；RainViewer 的差別用 table 量了再加）`);
  for(const g of ['dry','past','now','none'])for(const s of ['dry','graze','soon','raining','gauge']){const q=R.filter(r=>r.s===s&&(g==='none'||r.g===g));if(q.length>20)console.log('  '+(g+' '+s).padEnd(14)+(s==='soon'||s==='raining'?[0,1,2,3,4].map(k=>pct(q.filter(r=>r.k===k)).padEnd(13)).join(''):pct(q)))}
  console.log('\nwx-blend SEEN：上空回波 <10、10、20、≥30 dBZ');for(const g of ['dry','past','now','none'])console.log('  '+g.padEnd(6)+[0,1,2,3].map(k=>pct(R.filter(r=>(g==='none'||r.g===g)&&cut([10,20,30],r.z)===k)).padEnd(14)).join(''));
  // 附近的站過去一小時量到多少：扣掉「乾濕×推估」之後還差多少（對數勝率）→ wx-official.js 的 SOFAR
  if(R.some(r=>r.y!==undefined)){
    const E=[.75,1.25,2.75,5.25],cell=r=>r.g+r.s+(r.s==='soon'||r.s==='raining'?r.k:0),T={};for(const r of R){const e=T[cell(r)]=T[cell(r)]||[1,8];e[0]+=r.o>0;e[1]++}console.log('\n附近過去一小時 <0.75、～1.25、～2.75、～5.25、更多 mm：實際再下的比例與加減分');
    for(const g of ['now','past']){const Q=R.filter(r=>r.g===g&&r.y!==undefined),c=[0,0,0,0,0];for(let n=0;n<30;n++)for(let k=0;k<5;k++){let u=-2*c[k],w=2;for(const r of Q){if(cut(E,r.y)!==k)continue;const e=T[cell(r)],p=1/(1+Math.exp(-Math.log(e[0]/(e[1]-e[0]))-c[k]));u+=(r.o>0)-p;w+=p*(1-p)}c[k]+=u/w}console.log('  '+g.padEnd(5)+[0,1,2,3,4].map(k=>(pct(Q.filter(r=>cut(E,r.y)===k))+' '+c[k].toFixed(2)).padEnd(20)).join(''))}
  }
  // 留一天不看，用其他天訂的比例來猜那一天
  const day=r=>Math.floor((r.now+28800)/86400),D=[...new Set(R.map(day))],brier=f=>{const T={},C={};for(const r of R){const k=f(r),d=day(r);for(const [o,q] of [[T,k],[C,d+'|'+k]]){const e=o[q]=o[q]||[0,0];e[0]+=r.o>0;e[1]++}}const base=R.filter(r=>r.o>0).length/R.length;let s=0;for(const r of R){const a=T[f(r)],b=C[day(r)+'|'+f(r)],p=(a[0]-b[0]+25*base)/(a[1]-b[1]+25);s+=(p-(r.o>0))**2}return(s/R.length).toFixed(4)},say={soon:1,raining:1,gauge:1,graze:.5,dry:0};
  console.log(`\n誤差分數（Brier，越低越準；${D.length} 天，每次留一天驗證）：一律猜平均 ${brier(()=>0)}、只看站 ${brier(r=>r.g)}、只看推估 ${brier(r=>r.s)}、站＋推估 ${brier(r=>r.g+r.s)}、再加強度 ${brier(r=>r.g+r.s+(r.s==='soon'||r.s==='raining'?r.k:0))}；v465 以前（說會下＝一定下）${(R.reduce((a,r)=>a+(say[r.s]-(r.o>0))**2,0)/R.length).toFixed(4)}`);
  const L={wet:'很可能',maybe:'可能',slight:'頂多飄幾滴',dry:'應該不會'},Q={};for(const r of R){const v=F.settle({state:r.s,peak:[15,22,27,32,37][r.k]},{ground:r.g,sofar:O.sofar(r.g,r.y),mm:null}),e=Q[(r.g==='now'?'正在下：':'')+L[v.level]]=Q[(r.g==='now'?'正在下：':'')+L[v.level]]||[0,0];e[0]+=r.o>0;e[1]++}
  console.log('正式版每一級用語，實際下雨的比例：'+Object.entries(Q).map(([k,e])=>`${k} ${Math.round(100*e[0]/e[1])}%`).join('、'));
}

/* ── 當天收資料 ── */
async function record(hours){
  fs.mkdirSync(DIR,{recursive:true});const end=Date.now()+hours*36e5;
  for(;;){
    for(const [name,key] of Object.entries(FILES))try{const raw=await curl(O.BASE+key),t=stampOf(name,raw.toString('latin1')),f=path.join(DIR,`${name}.${t}.json`);if(!fs.existsSync(f))fs.writeFileSync(f,raw)}catch(e){console.log(name,String(e.message).slice(0,80))}
    try{const m=JSON.parse(await curl('https://api.rainviewer.com/public/weather-maps.json'));for(const f of m.radar.past)for(let y=0;y<3;y++)for(let x=0;x<3;x++){const p=path.join(DIR,`rv.${f.time}.${x}${y}.png`);if(!fs.existsSync(p))fs.writeFileSync(p,await curl(`${m.host}${f.path}/512/6/${52+x}/${26+y}/2/1_1.png`))}}catch(e){console.log('rv',String(e.message).slice(0,80))}
    if(Date.now()+3e5>end)return;await new Promise(r=>setTimeout(r,3e5));
  }
}
/* 雨量檔裡會混著幾個停擺的站，用最多站的時刻當這份檔案的時刻 */
function stampOf(name,s){const all=[...s.matchAll(/"DateTime": "([^"]+)"/g)].map(m=>m[1]);if(name!=='gauge')return sec(all[0]);const n={};for(const t of all)n[t]=(n[t]||0)+1;return sec(Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0])}
const body=f=>{const r=JSON.parse(fs.readFileSync(f,'utf8')).cwaopendata;return r.dataset||r.Dataset};
function grid(f){const d=body(f),q=(d.datasetInfo||d.DatasetInfo).parameterSet,c=d.contents||d.Contents;return{lon:+q.StartPointLongitude,lat:+q.StartPointLatitude,res:+q.GridResolution,nx:+q.GridDimensionX,ny:+q.GridDimensionY,v:Float32Array.from(c.content.split(','),Number)}}
/* 和 wx-official.js 的 cells() 同一個換算；wide＝連上下左右取最大 */
function cell(g,la,lo,wide){const x=Math.round((lo-.00823-g.lon)/g.res),y=Math.round((la+.00179-g.lat)/g.res);let m=null;for(const [i,j] of wide?[[0,0],[-1,0],[1,0],[0,-1],[0,1]]:[[0,0]]){const X=x+i,Y=y+j;if(X<0||Y<0||X>=g.nx||Y>=g.ny)continue;const v=g.v[Y*g.nx+X];if(m===null||v>m)m=v}return m}
function gauges(f,t){const out=new Map();for(const s of body(f).Station){const w=s.GeoInfo.Coordinates.find(c=>c.CoordinateName==='WGS84');if(!w||sec(s.ObsTime.DateTime)!==t)continue;const g=O.parseGauge(s,{km:0,lat:+w.StationLatitude,lon:+w.StationLongitude});out.set(s.StationId,{id:s.StationId,la:g.lat,lo:g.lon,r10:g.rain10Min,r1:g.rain1h})}return out}
/* RainViewer 圖磚：8 位元 RGBA 或色盤 PNG，不隔行 */
function png(f){
  const b=fs.readFileSync(f);let p=8,w=0,h=0,type=6,depth=8,plte=null,trns=null;const id=[];
  while(p<b.length){const n=b.readUInt32BE(p),k=b.toString('latin1',p+4,p+8),d=b.subarray(p+8,p+8+n);if(k==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);depth=d[8];type=d[9]}else if(k==='PLTE')plte=d;else if(k==='tRNS')trns=d;else if(k==='IDAT')id.push(d);p+=n+12}
  const ch={6:4,2:3,3:1,4:2,0:1}[type],bpp=Math.max(1,ch*depth>>3),row=Math.ceil(w*ch*depth/8),raw=zlib.inflateSync(Buffer.concat(id)),o=Buffer.alloc(row*h),px=new Uint8Array(w*h*4);
  for(let y=0,q=0;y<h;y++){const t=raw[q++];for(let x=0;x<row;x++){const a=x>=bpp?o[y*row+x-bpp]:0,u=y?o[(y-1)*row+x]:0,c=x>=bpp&&y?o[(y-1)*row+x-bpp]:0;let v=raw[q++];if(t===1)v+=a;else if(t===2)v+=u;else if(t===3)v+=a+u>>1;else if(t===4){const e=a+u-c,A=Math.abs(e-a),U=Math.abs(e-u),C=Math.abs(e-c);v+=A<=U&&A<=C?a:U<=C?u:c}o[y*row+x]=v&255}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(type===3){const k=depth===8?o[y*row+x]:o[y*row+(x*depth>>3)]>>8-depth-(x*depth&7)&(1<<depth)-1;px[i]=plte[k*3];px[i+1]=plte[k*3+1];px[i+2]=plte[k*3+2];px[i+3]=trns&&k<trns.length?trns[k]:255}else{const k=y*row+x*ch;px[i]=o[k];px[i+1]=o[k+(ch>2?1:0)];px[i+2]=o[k+(ch>2?2:0)];px[i+3]=type===6?o[k+3]:type===4?o[k+1]:255}}
  return px;
}
function table(){
  const have={};for(const f of fs.readdirSync(DIR)){const m=/^(qpf|echo|gauge|rv)\.(\d+)\./.exec(f);if(m)(have[m[1]]=have[m[1]]||new Set()).add(+m[2])}
  const memo=new Map(),once=(k,f)=>{if(!memo.has(k)){let v=null;try{v=f()}catch(e){console.log('讀不了',k,String(e.message).slice(0,60))}memo.set(k,v);if(memo.size>40)memo.delete(memo.keys().next().value)}return memo.get(k)};
  const G=t=>have.gauge&&have.gauge.has(t)?once('g'+t,()=>gauges(path.join(DIR,`gauge.${t}.json`),t)):null,D=(n,t)=>have[n]&&have[n].has(t)?once(n+t,()=>grid(path.join(DIR,`${n}.${t}.json`))):null;
  const rv=t=>have.rv&&have.rv.has(t)?once('rv'+t,()=>{const m=new Uint8Array(N*N);for(let y=0;y<3;y++)for(let x=0;x<3;x++)F.decode(png(path.join(DIR,`rv.${t}.${x}${y}.png`)),m,y*512*N+x*512,N,512,512);return m}):null,P=[];
  for(const now of [...have.gauge].sort((a,b)=>a-b)){
    const p=G(now-10*MIN),a=G(now+60*MIN);if(!p||!a)continue;const last=now-10*MIN,s=[last-30*MIN,last-10*MIN,last].map(rv),q=D('qpf',now-20*MIN)||D('qpf',now-30*MIN),z=D('echo',now-20*MIN)||D('echo',now-30*MIN),ok=q&&q.v.some(v=>v>=0);if(s.some(x=>!x))continue;
    for(const r of answers(now,p,a,s,10)){r.mm=ok?Math.max(0,cell(q,r.la,r.lo)||0):null;r.dbz=z?cell(z,r.la,r.lo,true):null;P.push(r)}
  }
  if(!P.length)return console.log('配不成對：至少要連續收 1 小時 50 分');const pct=q=>q.length>19?`${Math.round(100*q.filter(r=>r.real>0).length/q.length)}% (${q.length})`:'—',M=[.05,.5];
  console.log(`${P.length} 對，${hm(P[0].now)}～${hm(P[P.length-1].now)} 共 ${new Set(P.map(r=>r.now)).size} 個時刻，${pct(P)} 有雨\n\nRainViewer 當天的比例（全部／外推 <0.05、0.05～0.5、≥0.5 mm）；和 history 同一格的差別就是要加的對數勝率`);
  for(const g of ['dry','past','now'])for(const s of ['dry','graze','soon','raining','gauge']){const q=P.filter(r=>r.ground===g&&r.state===s);if(q.length>19)console.log('  '+(g+' '+s).padEnd(14)+pct(q).padEnd(13)+[0,1,2].map(k=>pct(q.filter(r=>r.mm!==null&&cut(M,r.mm)===k)).padEnd(13)).join(''))}
  const R=P.filter(r=>r.mm!==null),nudge=(key,name)=>{// 先讓每一格（含附近雨量的加減分）符合當天，剩下的差別才算是外推帶來的
    const T={};for(const r of R)(T[key(r)]=T[key(r)]||[]).push(r);for(const k in T){let a=0;for(let n=0;n<40;n++){let u=-.01*a,w=.01;for(const r of T[k]){const p=1/(1+Math.exp(-a-O.sofar(r.ground,r.got)));u+=(r.real>0)-p;w+=p*(1-p)}a+=u/w}T[k]=a}console.log('\n外推加減分（'+name+'，已扣掉附近雨量多寡的影響）');for(const g of ['dry','past','now']){const q=R.filter(r=>r.ground===g),c=[0,0,0];for(let n=0;n<60;n++)for(let k=0;k<3;k++){let a=0,b=1e-6;for(const r of q){if(cut(M,r.mm)!==k)continue;const p=1/(1+Math.exp(-T[key(r)]-O.sofar(r.ground,r.got)-c[k]));a+=(r.real>0)-p;b+=p*(1-p)}c[k]+=a/b}console.log('  '+g.padEnd(6)+c.map(x=>x.toFixed(2)).join('  '))}};
  nudge(r=>r.ground+r.state+(r.state==='soon'||r.state==='raining'?r.rank:0),'radar/field NUDGE');if(R.some(r=>r.dbz!==null))nudge(r=>r.ground+cut([10,20,30],r.dbz??-99),'wx-blend NUDGE');
  let a=0;for(const r of P){a+=(F.settle({state:r.state,peak:r.peak},{ground:r.ground,sofar:O.sofar(r.ground,r.got),mm:r.mm}).chance/100-(r.real>0))**2}const old={soon:1,raining:1,gauge:1,graze:.5,dry:0};console.log(`\n誤差分數（Brier）：正式版 ${(a/P.length).toFixed(4)}；v465 以前（說會下＝一定下）${(P.reduce((b,r)=>b+(old[r.state]-(r.real>0))**2,0)/P.length).toFixed(4)}`);
}
if(!DIR||!['history','record','table'].includes(DO)){console.log('用法：rain.cjs history|record|table --dir 資料夾 [--days 15] [--hours 4]');process.exit(1)}
DO==='history'?history(Number(arg('days'))||15):DO==='record'?record(Number(arg('hours'))||4):table();
