#!/usr/bin/env node
/* 接下來一小時會不會下雨：雨區推估、氣象署外推、附近雨量站，各準多少、合起來準多少。

   node scripts/accuracy/rain.cjs record --dir /tmp/rain --hours 4   每 5 分鐘看一次，有新的就存（雷達、外推、回波、雨量；約 90 MB／小時）
   node scripts/accuracy/rain.cjs table  --dir /tmp/rain             印出 radar/field.js 的 ODDS、wx-blend.js 的 SOON／SEEN 要填的數字

   照使用者打開 App 那一刻算：雷達 8 分鐘前、外推與回波約 20 分鐘前、雨量約 10 分鐘前（實測公開時間：外推 ≤18 分、回波 ≤16 分、雨量 ≤8 分）。
   「附近的站」用另一個最近的雨量站（10 公里內），等於使用者不在測站旁邊；答案用這一站接下來一小時的雨量。
   推估用的就是正式的 radar/field.js，和天氣頁、雷達頁同一份。改算法之後先跑一次，數字變差就不要改。 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
const F=require('../../radar/field.js'),O=require('../../wx-official.js');
const MIN=60,arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]},DIR=arg('dir'),DO=process.argv[2];
const FILES={qpf:'Forecast/F-B0046-001.json',echo:'Observation/O-A0059-001.json',gauge:'Observation/O-A0002-001.json'},sec=t=>Math.round(Date.parse(t)/1000);
const curl=url=>execFileSync('curl',['-sf','-m','120','--compressed',url],{maxBuffer:64<<20});

/* ── 收資料 ── */
async function record(hours){
  fs.mkdirSync(DIR,{recursive:true});const end=Date.now()+hours*36e5;
  for(;;){
    for(const [name,key] of Object.entries(FILES))try{const raw=curl(O.BASE+key),t=stampOf(name,raw.toString('latin1')),f=path.join(DIR,`${name}.${t}.json`);if(!fs.existsSync(f))fs.writeFileSync(f,raw)}catch(e){console.log(name,String(e.message).slice(0,80))}
    try{const m=JSON.parse(curl('https://api.rainviewer.com/public/weather-maps.json'));for(const f of m.radar.past)for(let y=0;y<3;y++)for(let x=0;x<3;x++){const p=path.join(DIR,`rv.${f.time}.${x}${y}.png`);if(!fs.existsSync(p))fs.writeFileSync(p,curl(`${m.host}${f.path}/512/6/${52+x}/${26+y}/2/1_1.png`))}}catch(e){console.log('rv',String(e.message).slice(0,80))}
    if(Date.now()+3e5>end)return;await new Promise(r=>setTimeout(r,3e5));
  }
}
/* 雨量檔裡會混著幾個停擺的站，用最多站的時刻當這份檔案的時刻 */
function stampOf(name,s){const all=[...s.matchAll(/"DateTime": "([^"]+)"/g)].map(m=>m[1]);if(name!=='gauge')return sec(all[0]);const n={};for(const t of all)n[t]=(n[t]||0)+1;return sec(Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0])}

/* ── 讀資料 ── */
const body=f=>{const r=JSON.parse(fs.readFileSync(f,'utf8')).cwaopendata;return r.dataset||r.Dataset};
function grid(f){const d=body(f),q=(d.datasetInfo||d.DatasetInfo).parameterSet,c=d.contents||d.Contents;return{lon:+q.StartPointLongitude,lat:+q.StartPointLatitude,res:+q.GridResolution,nx:+q.GridDimensionX,ny:+q.GridDimensionY,v:Float32Array.from(c.content.split(','),Number)}}
/* 格點用 TWD67，和 wx-official.js 的 cells() 同一個換算；wide＝連上下左右取最大 */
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

/* ── 配對 ── */
const km=(a,b)=>Math.hypot((a.la-b.la)*110.9,(a.lo-b.lo)*102),hm=t=>new Date(t*1000+288e5).toISOString().slice(5,16).replace('T',' ');
function pairs(){
  const have={};for(const f of fs.readdirSync(DIR)){const m=/^(qpf|echo|gauge|rv)\.(\d+)\./.exec(f);if(m)(have[m[1]]=have[m[1]]||new Set()).add(+m[2])}
  const memo=new Map(),once=(k,f)=>{if(!memo.has(k)){let v=null;try{v=f()}catch(e){console.log('讀不了',k,String(e.message).slice(0,60))}memo.set(k,v);if(memo.size>120)memo.delete(memo.keys().next().value)}return memo.get(k)};
  const G=t=>have.gauge&&have.gauge.has(t)?once('g'+t,()=>gauges(path.join(DIR,`gauge.${t}.json`),t)):null,D=(n,t)=>have[n]&&have[n].has(t)?once(n+t,()=>grid(path.join(DIR,`${n}.${t}.json`))):null;
  const tile=(t,x,y)=>once(`rv${t}.${x}${y}`,()=>{const d=new Uint8Array(512*512);F.decode(png(path.join(DIR,`rv.${t}.${x}${y}.png`)),d,0,512,512,512);return d}),rv=[...(have.rv||[])].sort((a,b)=>a-b),out=[];
  for(const now of [...have.gauge].sort((a,b)=>a-b)){
    const past=G(now-10*MIN),after=G(now+60*MIN);if(!past||!after)continue;
    const q=D('qpf',now-20*MIN)||D('qpf',now-30*MIN),z=D('echo',now-20*MIN)||D('echo',now-30*MIN),valid=q&&q.v.some(v=>v>=0),last=now-10*MIN,shots=[last-30*MIN,last-10*MIN,last].filter(t=>rv.includes(t)),made=new Map();
    const steps=[1,2,3,4,5,6].map(k=>G(now+k*10*MIN)),dry=[...past.values()].filter(y=>y.r10!==null&&y.r1!==null);
    for(const x of after.values()){
      if(x.r1===null)continue;let near=null,d=10;for(const y of dry){if(y.id===x.id||Math.abs(y.la-x.la)>.1||Math.abs(y.lo-x.lo)>.1)continue;const e=km(x,y);if(e<d){d=e;near=y}}if(!near)continue;
      const r={id:x.id,now,ground:near.r10>0?'now':near.r1>0?'past':'dry',real:x.r1,mm:valid?Math.max(0,cell(q,x.la,x.lo)||0):null,dbz:z?cell(z,x.la,x.lo,true):null,state:null};
      const b=F.block(x.la,x.lo);
      if(shots.length===3&&b.x0>=52&&b.y0>=26&&b.x0+b.w<=55&&b.y0+b.h<=29){
        const k=[b.x0,b.y0,b.w,b.h].join();if(!made.has(k)){const fr=shots.map(t=>{const m=new Uint8Array(b.n*b.n);for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){const s=tile(t,b.x0+i-52,b.y0+j-26);for(let y=0;y<512;y++)m.set(s.subarray(y*512,y*512+512),(j*512+y)*b.n+i*512)}return{minutes:(t-last)/60,data:m}});made.set(k,{fr,m:F.motion(fr,b.n)})}
        const {fr,m}=made.get(k),v=F.answer(F.series(fr,m,b.n,b.x,b.y,b.k,8,70,2),8,r.ground==='now'?true:null);Object.assign(r,{state:v.state,start:v.start,stop:v.stop,peak:v.peak});
        r.first=steps.every(g=>g&&g.get(x.id)&&g.get(x.id).r10!==null)?steps.findIndex(g=>g.get(x.id).r10>0):null;
      }
      out.push(r);
    }
  }
  return out;
}

/* ── 表 ── */
function table(){
  const P=pairs();if(!P.length)return console.log('配不成對：至少要連續收 1 小時 20 分');
  const pct=q=>q.length?`${String(Math.round(100*q.filter(r=>r.real>0).length/q.length)).padStart(3)}% (${q.length})`.padEnd(12):'  —         ',cut=(e,v)=>e.filter(x=>v>=x).length,times=[...new Set(P.map(r=>r.now))];
  console.log(`${P.length} 對，${hm(times[0])}～${hm(times[times.length-1])} 共 ${times.length} 個時刻；全部 ${pct(P)} 有雨`);
  const block=(title,key,edges)=>{console.log(`\n${title}（分界 ${edges.join('／')}）`);for(const g of ['now','past','dry','none']){const q=P.filter(r=>r[key]!==null&&(g==='none'||r.ground===g));console.log('  '+g.padEnd(6)+Array.from({length:edges.length+1},(_,k)=>pct(q.filter(r=>cut(edges,r[key])===k))).join(''))}};
  block('wx-blend SOON：氣象署外推 mm','mm',[.05,.2,.5,1]);block('wx-blend SEEN：回波 dBZ','dbz',[10,20]);
  const R=P.filter(r=>r.state&&r.mm!==null);console.log('\nradar/field ODDS：雨區推估 × 外推 <0.05、0.05～0.5、≥0.5 mm');
  for(const g of ['dry','past','now','none'])for(const s of ['dry','graze','soon','raining','gauge']){const q=R.filter(r=>r.state===s&&(g==='none'||r.ground===g));if(q.length)console.log('  '+(g+' '+s).padEnd(14)+[0,1,2].map(k=>pct(q.filter(r=>cut([.05,.5],r.mm)===k))).join('')+'｜合計 '+pct(q))}
  const S=R.filter(r=>r.state==='soon'&&r.first>=0&&r.first!==null&&r.ground!=='now').map(r=>[r.start,r.first*10+5]);
  if(S.length)console.log(`\n到達時間：${S.length} 站真的下了；和推估相差 15 分內 ${Math.round(100*S.filter(s=>Math.abs(s[0]-s[1])<=15).length/S.length)}%、20 分內 ${Math.round(100*S.filter(s=>Math.abs(s[0]-s[1])<=20).length/S.length)}%，平均偏差 ${(S.reduce((a,s)=>a+s[1]-s[0],0)/S.length).toFixed(0)} 分`);
  // 一半的站訂比例、另一半驗證。Brier 越低越準
  const half=new Set([...new Set(R.map(r=>r.id))].sort().filter((_,i)=>i%2)),brier=f=>{let a=0,n=0;for(const side of [true,false]){const t={};for(const r of R)if(half.has(r.id)===side){const e=t[f(r)]=t[f(r)]||[1,4];e[0]+=r.real>0;e[1]++}for(const r of R)if(half.has(r.id)!==side){const e=t[f(r)]||[1,4];a+=(e[0]/e[1]-(r.real>0))**2;n++}}return(a/n).toFixed(4)};
  if(R.length){const m=r=>cut([.05,.5],r.mm);console.log('\nBrier：什麼都不看 '+brier(()=>0)+'、只看外推 '+brier(m)+'、只看雨區推估 '+brier(r=>r.state)+'、只看附近的站 '+brier(r=>r.ground)+'、外推＋站 '+brier(r=>r.ground+m(r))+'、推估＋站 '+brier(r=>r.ground+r.state)+'、三個一起 '+brier(r=>r.ground+r.state+m(r)));
    let a=0;for(const r of R){const c=F.settle({state:r.state,peak:0},{ground:r.ground,mm:r.mm}).chance/100;a+=(c-(r.real>0))**2}const old={soon:1,raining:1,gauge:1,graze:.5,dry:0};console.log('正式版目前的數字：'+(a/R.length).toFixed(4)+'；v465 以前的雷達頁（說會下＝一定下、可能＝一半）：'+(R.reduce((b,r)=>b+(old[r.state]-(r.real>0))**2,0)/R.length).toFixed(4))}
}
if(!DIR||!['record','table'].includes(DO)){console.log('用法：rain.cjs record|table --dir 資料夾 [--hours 4]');process.exit(1)}
DO==='record'?record(Number(arg('hours'))||4):table();
