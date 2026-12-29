/* radar/field.js · 雷達回波的數值層（純計算，瀏覽器與 Node 共用）
   · RainViewer Universal Blue（色階 2）是固定色表，每個顏色對應一個整數 dBZ → 直接還原成數值，不用亮度去猜
   · 移動向量：30 分與 10 分兩個時距的區塊比對（零均值相關），次像素內插，再做加權平滑
   · 推估只把最新回波沿移動方向往前推，不含新生成或消散
   數值以一個 byte 存放：0＝無回波，其餘 v＝(dBZ+10)×3 */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;root.RadarField=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SCALE=3,OFF=10,RAIN=15; // RAIN：15 dBZ ≈ 0.3 mm/h，低於此通常感覺不到
const enc=d=>Math.max(1,Math.min(255,Math.round((d+OFF)*SCALE))),dec=v=>v?v/SCALE-OFF:-OFF;
/* dBZ 15–75 的不透明色（官方色表 rainviewer_api_colors_table.csv，欄位 Universal Blue） */
const SOLID=[[15,'88ddee'],[16,'6cd1eb'],[17,'51c5e8'],[18,'36bae5'],[19,'1baee2'],[20,'00a3e0'],[21,'009ad5'],[22,'0091ca'],[23,'0088bf'],[24,'007fb4'],[25,'0077aa'],[26,'0070a3'],[27,'00699c'],[28,'006295'],[29,'005b8e'],[30,'005588'],[31,'005180'],[32,'004e78'],[33,'004a70'],[34,'004768'],[35,'ffee00'],[36,'ffe000'],[37,'ffd200'],[38,'ffc500'],[39,'ffb700'],[40,'ffaa00'],[41,'ff9f00'],[42,'ff9500'],[43,'ff8b00'],[44,'ff8100'],[45,'ff4400'],[46,'f23600'],[47,'e62800'],[48,'d91b00'],[49,'cd0d00'],[50,'c10000'],[51,'a80000'],[52,'8f0000'],[53,'760000'],[54,'5d0000'],[55,'ffaaff'],[56,'ff9fff'],[57,'ff95ff'],[58,'ff8bff'],[59,'ff81ff'],[60,'ff77ff'],[61,'ff6cff'],[62,'ff62ff'],[63,'ff58ff'],[64,'ff4eff'],[65,'ffffff'],[75,'00ff00']];
/* dBZ −10–14 是半透明色，每一級 alpha 不同 → 用 alpha 反查（畫布往返後 RGB 會有捨入誤差，alpha 不會） */
const ALPHA=[[-10,20],[-9,25],[-8,30],[-7,36],[-6,41],[-5,46],[-4,52],[-3,57],[-2,62],[-1,68],[0,73],[1,78],[2,84],[3,89],[4,94],[5,100],[6,110],[7,120],[8,130],[9,140],[10,150],[11,160],[12,170],[13,180],[14,190]];
const SNOW=[[10,'bfffff'],[11,'b8f8ff'],[12,'b2f2ff'],[13,'abebff'],[14,'a5e5ff'],[15,'9fdfff'],[16,'98d8ff'],[17,'92d2ff'],[18,'8bcbff'],[19,'85c5ff'],[20,'7fbfff'],[21,'78b8ff'],[22,'72b2ff'],[23,'6babff'],[24,'65a5ff'],[25,'5f9fff'],[26,'5b9bff'],[27,'5898ff'],[28,'5595ff'],[29,'5292ff'],[30,'4f8fff'],[31,'4b8bff'],[32,'4888ff'],[33,'4585ff'],[34,'4282ff'],[35,'3f7fff'],[36,'3b7bff'],[37,'3878ff'],[38,'3575ff'],[39,'3272ff'],[40,'2f6fff'],[41,'2b6bff'],[42,'2868ff'],[43,'2565ff'],[44,'2262ff'],[45,'1f5fff'],[46,'1b5bff'],[47,'1858ff'],[48,'1555ff'],[49,'1252ff'],[50,'0f4fff'],[51,'0c4bff'],[52,'0948ff'],[53,'0645ff'],[54,'0242ff'],[55,'003fff'],[56,'003bff'],[57,'0038ff'],[58,'0035ff'],[59,'0032ff'],[60,'002fff'],[61,'002bff'],[62,'0028ff'],[63,'0025ff'],[64,'0022ff'],[65,'001fff'],[66,'001bff'],[67,'0018ff'],[68,'0015ff'],[69,'0012ff'],[70,'000fff']];
const solid=new Map(),alpha=new Uint8Array(256);
SOLID.forEach(([d,h])=>solid.set(parseInt(h,16),enc(d)));SNOW.forEach(([d,h])=>{if(!solid.has(parseInt(h,16)))solid.set(parseInt(h,16),enc(d))});
ALPHA.forEach(([d,a])=>{alpha[a]=enc(d)});for(let a=1,l=0;a<255;a++){if(alpha[a])l=alpha[a];else alpha[a]=l}
function decode(px,out,at,stride,w,h){ // px：RGBA；寫入 out[at + y*stride + x]
  let lk=-1,lv=0,hit=0;
  for(let y=0,p=0;y<h;y++){let o=at+y*stride;for(let x=0;x<w;x++,p+=4,o++){
    const a=px[p+3];if(a<24){out[o]=0;continue}
    if(a<250){out[o]=alpha[a];hit++;continue}
    const k=px[p]<<16|px[p+1]<<8|px[p+2];
    if(k!==lk){lk=k;lv=solid.get(k);if(lv===undefined){let b=1e9;for(const[c,v]of solid){const r=(c>>16)-px[p],g=(c>>8&255)-px[p+1],u=(c&255)-px[p+2],e=r*r+g*g+u*u;if(e<b){b=e;lv=v}}solid.set(k,lv)}}
    out[o]=lv;hit++;
  }}
  return hit;
}
/* 縮圖：把有感回波（>5 dBZ）平均，用來比對移動 */
function shrink(src,n,f){const m=Math.floor(n/f),o=new Float32Array(m*m);for(let y=0;y<m;y++)for(let x=0;x<m;x++){let s=0;for(let j=0;j<f;j++){let i=(y*f+j)*n+x*f;for(let k=0;k<f;k++,i++){const v=src[i]-45;if(v>0)s+=v>90?90:v}}o[y*m+x]=s/(f*f)}return{d:o,n:m}}
function blur(g){const n=g.n,a=g.d,t=new Float32Array(a.length),o=new Float32Array(a.length);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;t[i]=(a[y*n+Math.max(0,x-1)]+2*a[i]+a[y*n+Math.min(n-1,x+1)])/4}for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;o[i]=(t[Math.max(0,y-1)*n+x]+2*t[i]+t[Math.min(n-1,y+1)*n+x])/4}return{d:o,n}}
/* A(較早)→B(較晚) 的位移場：每 STEP 格一個窗，窗寬 WIN，位移以格為單位 */
function match(A,B,win,step,R){
  const n=A.n,c=Math.floor((n-win)/step)+1,out=[];
  for(let j=0;j<c;j++)for(let i=0;i<c;i++){
    const x0=i*step,y0=j*step;let ma=0,ca=0,k=0;
    for(let y=0;y<win;y+=2)for(let x=0;x<win;x+=2){const v=A.d[(y0+y)*n+x0+x];ma+=v;if(v>2)ca++;k++}
    const cover=ca/k;ma/=k;if(cover<.05){out.push(null);continue}
    let va=0;for(let y=0;y<win;y+=2)for(let x=0;x<win;x+=2){const v=A.d[(y0+y)*n+x0+x]-ma;va+=v*v}
    const S=2*R+1,cc=new Float32Array(S*S).fill(-2);let best=-2,bi=0;
    for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){
      if(dx*dx+dy*dy>R*R+1)continue;let mb=0,q=0,ab=0,bb=0,aa=0,sa=0;
      for(let y=0;y<win;y+=2){const by=y0+y+dy;if(by<0||by>=n)continue;for(let x=0;x<win;x+=2){const bx=x0+x+dx;if(bx<0||bx>=n)continue;const u=A.d[(y0+y)*n+x0+x],v=B.d[by*n+bx];mb+=v;sa+=u;ab+=u*v;aa+=u*u;bb+=v*v;q++}}
      if(q<k*.7)continue;const na=aa-sa*sa/q,nb=bb-mb*mb/q;if(na<=0||nb<=0)continue;
      const r=(ab-sa*mb/q)/Math.sqrt(na*nb)-.0006*(dx*dx+dy*dy)/ (R/6),z=(dy+R)*S+dx+R;cc[z]=r;if(r>best){best=r;bi=z}
    }
    if(best<.35){out.push(null);continue}
    const by=Math.floor(bi/S),bx=bi%S;let fx=0,fy=0;
    const peak=(l,m,r)=>l>-2&&r>-2&&(l-2*m+r)<0?Math.max(-.5,Math.min(.5,.5*(l-r)/(l-2*m+r))):0;
    if(bx>0&&bx<S-1)fx=peak(cc[bi-1],best,cc[bi+1]);if(by>0&&by<S-1)fy=peak(cc[bi-S],best,cc[bi+S]);
    out.push({x:x0+win/2,y:y0+win/2,u:bx-R+fx,v:by-R+fy,w:best*best*Math.sqrt(cover)*(Math.abs(bx-R)===R||Math.abs(by-R)===R?.2:1)});
  }
  return out.filter(Boolean);
}
const GRID=24;
/* frames：[{minutes, data(Uint8Array n×n)}]，由舊到新；回傳每分鐘位移（以來源像素計）的 GRID×GRID 場 */
function motion(frames,n){
  const F=8,live=frames[frames.length-1],pairs=[];
  const pick=m=>frames.reduce((a,f)=>f===live?a:Math.abs(live.minutes-f.minutes-m)<Math.abs(live.minutes-a.minutes-m)?f:a,frames[0]);
  const cache=new Map(),S=(f,k)=>{const id=f.minutes+'/'+k;if(!cache.has(id))cache.set(id,blur(shrink(f.data,n,k)));return cache.get(id)};
  const a=pick(30),b=pick(10),vec=[];
  for(const[f,wt]of[[a,1],[b,.45]]){const dt=live.minutes-f.minutes;if(dt<=0||pairs.includes(f))continue;pairs.push(f);
    const R=Math.min(14,Math.max(4,Math.ceil(dt*150/60/(F*1.12))));
    for(const m of match(S(f,F),S(live,F),32,8,R))vec.push({x:m.x*F,y:m.y*F,u:m.u*F/dt,v:m.v*F/dt,w:m.w*wt});
  }
  if(!vec.length)return null;
  // 去離群：和加權中位數差太多的降權
  const med=k=>{const s=vec.map(q=>[q[k],q.w]).sort((p,q)=>p[0]-q[0]),t=s.reduce((c,q)=>c+q[1],0);let c=0;for(const q of s){c+=q[1];if(c>=t/2)return q[0]}return 0};
  const mu=med('u'),mv=med('v');let W=0,U=0,V=0;
  for(const q of vec){const e=Math.hypot(q.u-mu,q.v-mv);q.w*=1/(1+Math.pow(e/.45,4));W+=q.w;U+=q.u*q.w;V+=q.v*q.w}
  U/=W;V/=W;
  const uv=new Float32Array(GRID*GRID*2),cell=n/GRID,L=n*.085;let spread=0,sw=0;
  for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){const x=(i+.5)*cell,y=(j+.5)*cell;let w=.06,u=U*w,v=V*w;for(const q of vec){const r=((q.x-x)**2+(q.y-y)**2)/(L*L);if(r>9)continue;const g=q.w*Math.exp(-r);w+=g;u+=q.u*g;v+=q.v*g}uv[(j*GRID+i)*2]=u/w;uv[(j*GRID+i)*2+1]=v/w}
  for(const q of vec){spread+=q.w*((q.u-U)**2+(q.v-V)**2);sw+=q.w}
  return{uv,grid:GRID,n,mean:{u:U,v:V},spread:Math.sqrt(spread/sw),count:vec.length,weight:W/vec.length};
}
function flow(m,x,y,o){if(!m){o[0]=o[1]=0;return o}const G=m.grid,fx=Math.max(0,Math.min(G-1.001,x/m.n*G-.5)),fy=Math.max(0,Math.min(G-1.001,y/m.n*G-.5)),i=fx|0,j=fy|0,a=fx-i,b=fy-j,k=(j*G+i)*2,d=m.uv;
  for(let c=0;c<2;c++)o[c]=(d[k+c]*(1-a)+d[k+2+c]*a)*(1-b)+(d[k+G*2+c]*(1-a)+d[k+G*2+2+c]*a)*b;return o}
function bil(d,n,x,y){if(x<0||y<0||x>=n-1||y>=n-1)return 0;const i=x|0,j=y|0,a=x-i,b=y-j,k=j*n+i;return(d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+n]*(1-a)+d[k+n+1]*a)*b}
const T=[0,0];
/* 某像素位置在 minutes 時刻的 byte 值；過去用兩張實測往中間推、未來用最新一張往後推 */
function locate(frames,minutes){const L=frames.length-1;if(minutes>=frames[L].minutes)return{a:L,b:L,da:minutes-frames[L].minutes,db:0,f:0};if(minutes<=frames[0].minutes)return{a:0,b:0,da:0,db:0,f:0};let i=0;while(frames[i+1].minutes<minutes)i++;const s=frames[i+1].minutes-frames[i].minutes,q=minutes-frames[i].minutes;return{a:i,b:i+1,da:q,db:q-s,f:q/s}}
function sample(frames,m,n,x,y,minutes){const s=locate(frames,minutes);flow(m,x,y,T);const u=T[0],v=T[1],A=bil(frames[s.a].data,n,x-u*s.da,y-v*s.da);return s.f?A*(1-s.f)+bil(frames[s.b].data,n,x-u*s.db,y-v*s.db)*s.f:A}
/* 某點的雨勢曲線。未來的取樣半徑隨時間放大（位置誤差），value 取半徑內的平均，chance 是半徑內有感回波的比例 */
function series(frames,m,n,x,y,pxPerKm,from,to,step){
  const L=frames[frames.length-1].minutes,o=[];
  for(let t=from;t<=to+1e-6;t+=step){const lead=Math.max(0,t-L),r=(1.2+lead*.09)*pxPerKm;let s=0,h=0,k=0,mx=0;
    for(let a=0;a<17;a++){const rr=a?r*(a<9?.5:1):0,th=a*Math.PI/4+(a>8?.39:0),v=sample(frames,m,n,x+Math.cos(th)*rr,y+Math.sin(th)*rr,t),w=a?(a<9?1:.6):1.4;s+=v*w;k+=w;if(dec(v)>=RAIN)h+=w;if(v>mx)mx=v}
    const mean=dec(s/k);o.push({t,dbz:mean,peak:dec(mx),chance:h/k,fore:t>L})}
  return o;
}
/* 離某點最近、面積夠大的雨區（≥20 dBZ）：公里與方位 */
function nearest(data,n,x,y,pxPerKm,maxKm){const th=enc(20),R=Math.min(maxKm*pxPerKm,n);let best=1e9,bx=0,by=0;const x0=Math.max(1,Math.floor(x-R)),x1=Math.min(n-2,Math.ceil(x+R)),y0=Math.max(1,Math.floor(y-R)),y1=Math.min(n-2,Math.ceil(y+R));
  for(let j=y0;j<=y1;j+=2)for(let i=x0;i<=x1;i+=2){const k=j*n+i;if(data[k]<th)continue;const d=(i-x)**2+(j-y)**2;if(d>=best)continue;if(data[k-1]>=th&&data[k+1]>=th&&data[k-n]>=th&&data[k+n]>=th){best=d;bx=i;by=j}}
  if(best>R*R)return null;return{km:Math.sqrt(best)/pxPerKm,deg:(Math.atan2(bx-x,y-by)*180/Math.PI+360)%360}}
/* 自我驗證：用 30 分鐘前的資料推估「現在」，和現在的實測比對（CSI：命中 ÷ (命中＋漏報＋誤報)）。沒有足夠回波可驗證時回傳 null */
function verify(frames,n,x,y,pxPerKm,km){const L=frames[frames.length-1],k=frames.findIndex(f=>L.minutes-f.minutes<=30);if(k<1||L.minutes-frames[k].minutes<10)return null;
  const past=frames.slice(0,k+1),m=motion(past,n),lead=L.minutes-frames[k].minutes;if(!m)return null;const R=km*pxPerKm;let a=0,b=0;
  for(let j=Math.max(2,Math.floor(y-R));j<Math.min(n-2,y+R);j+=4)for(let i=Math.max(2,Math.floor(x-R));i<Math.min(n-2,x+R);i+=4){if((i-x)**2+(j-y)**2>R*R)continue;const o=dec(L.data[j*n+i])>=RAIN,q=dec(sample(past,m,n,i,j,frames[k].minutes+lead))>=RAIN;if(o&&q)a++;if(o||q)b++}
  return b<60?null:{score:a/b,lead}}
/* Marshall–Palmer：Z=200R^1.6 */
const mmh=d=>d<5?0:Math.pow(Math.pow(10,d/10)/200,1/1.6);
/* 0 無 1 毛毛雨 2 小雨 3 中雨 4 大雨 5 豪雨級 */
const grade=d=>d<RAIN?0:d<20?1:d<30?2:d<40?3:d<50?4:5;
/* 把曲線變成一句話需要的事實。now：曲線時間軸上的「現在」；wet：雨量站是否剛測到雨（true/false/null） */
function answer(list,now,wet){
  const on=p=>p.dbz>=RAIN||(p.fore&&p.chance>=.45),f=list.filter(p=>p.t>=now-1e-6);if(!f.length)return{state:'unknown'};
  let raining=on(f[0]);if(wet===true)raining=true;
  const until=f[f.length-1].t-now;
  if(raining){let i=f.findIndex((p,k)=>k>0&&!on(p)&&(k+2>=f.length||!on(f[k+1])&&!on(f[k+2])));if(wet===true&&!on(f[0])){const s=f.findIndex(on);if(s>0&&s<4)i=f.findIndex((p,k)=>k>s&&!on(p));else return{state:'gauge',until}}
    const span=i<0?f:f.slice(0,i),pk=Math.max(...span.map(p=>p.dbz));return{state:'raining',stop:i<0?null:f[i].t-now,peak:Math.max(pk,RAIN),until}}
  const s=f.findIndex(on);
  if(s<0){const near=Math.max(...f.map(p=>p.chance));return{state:near>.12?'graze':'dry',chance:near,until}}
  let e=f.findIndex((p,k)=>k>s&&!on(p)&&(k+1>=f.length||!on(f[k+1])));const span=f.slice(s,e<0?undefined:e);
  return{state:'soon',start:f[s].t-now,length:e<0?null:f[e].t-f[s].t,peak:Math.max(RAIN,...span.map(p=>p.dbz)),chance:Math.max(...span.map(p=>p.chance)),until};
}
/* 使用者附近 reach 公里內的回波，一小時內可能飄過來 → 算出要抓哪幾塊圖磚（z6、512px），以及這個位置在裡面的第幾個像素 */
function block(lat,lon,reach=110){
  const n=64,x=(lon+180)/360*n,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n,k=512/(5.625*111.32*Math.cos(lat*Math.PI/180)),m=reach*k/512,x0=Math.floor(x-m),y0=Math.floor(y-m),w=Math.floor(x+m)-x0+1,h=Math.floor(y+m)-y0+1;
  return{x0,y0,w,h,n:512*Math.max(w,h),x:(x-x0)*512,y:(y-y0)*512,k};
}
/* 推估只需要最新、10 分前、30 分前三張 */
const three=list=>{const L=list[list.length-1];return[...new Set([30,10,0].map(m=>list.reduce((a,f)=>Math.abs(L.minutes-f.minutes-m)<Math.abs(L.minutes-a.minutes-m)?f:a)))]};
/* 雷達頁手上有整張大圖（N×N，左上角是第 tx、ty 塊圖磚），切出和天氣頁一樣的那一塊來算，兩頁的答案才會一模一樣 */
function local(frames,N,tx,ty,b){
  const n=b.n,ox=(b.x0-tx)*512,oy=(b.y0-ty)*512,W=b.w*512,H=b.h*512,cut=frames.map(f=>{const d=new Uint8Array(n*n);for(let y=0;y<H;y++){const Y=y+oy;if(Y<0||Y>=N)continue;const a=Math.max(0,-ox),z=Math.min(W,N-ox);if(z>a)d.set(f.data.subarray(Y*N+ox+a,Y*N+ox+z),y*n+a)}return{minutes:f.minutes,data:d}});
  return{frames:cut,motion:cut.length>1?motion(three(cut),n):null};
}
/* 接下來一小時會不會下雨，由三樣東西合起來決定：雨區推估（answer()）、附近雨量站現在是乾是濕、氣象署的雷達外推。
   ODDS 是「一小時內雨量站真的量到雨」的百分比：2026-12-14～29 共 15 天、1,335 個雨量站、47 萬次對照（scripts/accuracy/rain.cjs history）。
   soon／raining 依推估的最強回波分五級（<20、20、25、30、≥35 dBZ）。這 15 天有鋒面大雨、東北季風小雨，也有整天沒雨；沒有夏天的午後雷雨。
   none＝附近沒有雨量站（或在國外），用全部站的平均。雨量站最小刻度 0.5 mm，飄幾滴量不到。 */
const PEAK=[20,25,30,35],ODDS={
  dry:{dry:[3],graze:[23],soon:[24,36,51,59,84],raining:[25,28,45,56,75]},
  past:{dry:[43],graze:[48],soon:[61,74,79,93,93],raining:[62,68,73,87,94]},
  now:{raining:[73,77,82,92,97],gauge:[64]},
  none:{dry:[5],graze:[27],soon:[32,46,58,73,83],raining:[46,51,65,83,94],gauge:[64]}
};
/* 氣象署外推的 1 小時雨量（<0.05、0.05～0.5、≥0.5 mm）再加減分，單位是勝率的對數。外推沒有歷史檔，用 12-29 上午 1.8 萬次量的 */
const NUDGE={dry:[-.41,.12,.41],past:[-.55,.24,.48],now:[-.45,.05,.48],none:[-.45,.15,.45]};
const STRONG=35; // 35 dBZ 以上：附近的站還是乾的，一小時內也有 75～84% 真的下
const level=c=>c>=60?'wet':c>=35?'maybe':c>=20?'slight':'dry',rank=p=>PEAK.filter(e=>(p||0)>=e).length;
/* v：answer() 的結果；g：{ground:'now'|'past'|'dry'|'none', mm:氣象署外推（沒有資料給 null）, sofar:附近過去一小時下多少的加減分（WxOfficial.sofar）} */
function settle(v,g={}){
  if(!v||v.state==='unknown'||!v.state)return null;
  const ground=ODDS[g.ground]?g.ground:'none',row=ODDS[ground][v.state]||ODDS.none[v.state],p=row[Math.min(row.length-1,rank(v.peak))],mm=g.mm,add=(g.sofar||0)+(mm===null||mm===undefined?0:NUDGE[ground][mm>=.5?2:mm>=.05?1:0]),o=p/(100-p)*Math.exp(add);
  const chance=Math.round(100*o/(1+o));return Object.assign({},v,{ground,chance,strong:(v.peak||0)>=STRONG&&(v.state==='raining'||v.state==='soon'),level:level(chance)});
}
/* 什麼時候會到。推估的分鐘數只分得出早晚：說 10 分和說 30 分，實際第一次量到雨的時間差不多。
   所以只寫三段，7,262 次裡 72% 落在寫的範圍內（回波 30 dBZ 以上是 85%）；寫死「N 分後」差 15 分以內的只有 60%。 */
const when=start=>start<20?[0,30]:start<40?[10,45]:[20,60];
/* 一句話。兩個頁面都用這一份，才不會天氣頁說會下、雷達頁說不會。<em> 是數字，<span> 是不要從中間斷開的詞 */
const GRADE=[['無雨','tak hujan'],['毛毛雨','gerimis'],['小雨','hujan ringan'],['中雨','hujan sedang'],['大雨','hujan lebat'],['豪雨','sangat lebat']];
function say(r,zh=true){
  if(!r)return null;const o=phrase(r,zh),up=s=>s.replace(/^((?:<[^>]+>)*)([a-z])/,(m,a,b)=>a+b.toUpperCase());return zh?o:Object.assign(o,{main:up(o.main),sub:up(o.sub)});
}
function phrase(r,zh){
  const T=(a,b)=>zh?a:b,g=grade(Math.max(r.peak||RAIN,RAIN)),heavy=g>=4,by=T(`雨勢：${GRADE[g][0]}`,GRADE[g][1]),one=(z,i)=>T(`<span>1 小時內</span><span>${z}</span>`,i);
  const over=T('雨區還在你上空','awan hujan masih di atas'),dryGauge=T('附近雨量站沒量到雨','stasiun terdekat belum mengukur hujan');
  // 現在就在下
  if(r.ground==='now'){
    if(r.state==='gauge')return{icon:1,st:'raining',main:r.chance>=65?T('<span>現在有雨，</span><span>還會下一陣子</span>','Sedang hujan, masih berlanjut'):T('<span>現在有雨，</span><span>可能快停了</span>','Sedang hujan, mungkin segera reda'),sub:T('雨量站量到雨，雷達上回波很弱','Terukur di stasiun, radar lemah')};
    const ends=r.stop!==null&&r.stop!==undefined;
    return{icon:g,st:'raining',main:ends?T('<span>現在有雨，</span><span>還會下一陣子</span>','Sedang hujan, masih berlanjut'):T('<span>現在有雨，</span><span>1 小時內不太會停</span>','Sedang hujan, belum reda dalam 1 jam'),sub:by+(ends?T('・雨區可能在 1 小時內移走',' · mungkin bergeser dalam 1 jam'):'')};
  }
  const again=r.ground==='past',pre=again?'<span>雨剛停，</span>':'';
  if(r.level==='dry')return{icon:0,st:'dry',main:again?T(pre+'<span>應該不會再下</span>','Baru reda, sepertinya tidak lagi'):one('應該不會下雨','1 jam ke depan sepertinya kering'),
    sub:r.state==='raining'?T('上空有弱回波，','Pantulan lemah di atas, ')+dryGauge:r.state==='soon'||r.state==='graze'?T('有弱雨區經過，多半下不到地面','Hujan lemah lewat, jarang sampai ke tanah'):''};
  // 雨區就在上空
  if(r.state==='raining'){
    if(r.strong)return{icon:g,st:'raining',main:T(`現在應該正在下${heavy?'大雨':'雨'}`,heavy?'Kemungkinan sedang hujan lebat':'Kemungkinan sedang hujan'),sub:again?over:r.ground==='none'?by+T('・依雷達回波判斷',' · dari pantulan radar'):T('上空回波很強，雨量站還沒更新','Pantulan kuat di atas Anda')};
    if(r.ground==='none')return{icon:g,st:'raining',main:(r.peak||0)>=25?T('現在應該在下雨','Kemungkinan sedang hujan'):T('現在可能在飄雨','Mungkin sedang gerimis'),sub:by+T('・依雷達回波判斷',' · dari pantulan radar')};
    if(again)return r.level==='wet'?{icon:g,st:'raining',main:T('<span>現在可能還在飄，</span><span>會再下</span>','Mungkin masih gerimis, akan hujan lagi'),sub:T('雨量站剛量到雨，'+over,'Baru terukur hujan, '+over)}
      :{icon:1,st:'graze',main:T(pre+'<span>可能再飄一點</span>','Baru reda, mungkin gerimis lagi'),sub:over};
    return r.level==='slight'?{icon:1,st:'graze',main:T('<span>上空有薄雨雲，</span><span>頂多飄幾滴</span>','Awan hujan tipis, paling gerimis'),sub:dryGauge}
      :{icon:g,st:'soon',main:T(`<span>雨雲在你上空，</span><span>${r.level==='wet'?'很':''}可能下下來</span>`,r.level==='wet'?'Kemungkinan besar segera hujan':'Awan hujan di atas, mungkin turun'),sub:dryGauge};
  }
  // 雨區正往這裡來
  if(r.state==='soon'){
    const w=when(r.start),span=w[0]?T(`<span><em>${w[0]}～${w[1]}</em> 分後</span>`,`<span><em>${w[0]}–${w[1]}</em> mnt lagi</span>`):T(`<span><em>${w[1]}</em> 分內</span>`,`dalam <span><em>${w[1]}</em> mnt</span>`);
    if(r.strong)return{icon:g,st:'soon',main:T(`${span}<span>會下${heavy?'大':''}雨</span>`,(heavy?'Hujan lebat ':'Hujan ')+span),sub:heavy?T('強雨區正往你這裡移動','Hujan lebat bergerak ke arah Anda'):by};
    const word=again?r.level==='wet'?'很可能再下':'可能再下':r.level==='wet'?T('很可能下雨','Kemungkinan besar hujan'):r.level==='maybe'?T('可能下雨','Mungkin hujan'):T('也許飄雨','Mungkin gerimis');
    return{icon:g,st:'soon',main:zh?pre+span+`<span>${word}</span>`:again?`Bisa hujan lagi dalam <span><em>${w[0]?w[0]+'–'+w[1]:w[1]}</em> mnt</span>`:word+' '+span,sub:by};
  }
  // 雨區不會直接經過；官方外推或剛下過的雨說還有可能
  const near=r.state==='graze'?T('雨區會從附近擦過','Hujan lewat di dekat sini'):T('雷達上沒有雨區會到，但氣象署外推還有一點','Tidak ada hujan yang tiba di radar, CWA masih memperkirakan sedikit');
  if(r.level==='slight')return{icon:'u',st:'graze',main:again?T(pre+'<span>多半不會再下</span>','Baru reda, mungkin tidak hujan lagi'):one('頂多飄幾滴雨','1 jam ke depan paling gerimis'),sub:again&&r.state==='dry'?'':near};
  return{icon:'u',st:'graze',main:again?T(pre+(r.level==='wet'?'<span>很可能再下</span>':'<span>可能再飄一點</span>'),'Baru reda, mungkin gerimis lagi'):one('可能下雨','Mungkin hujan dalam 1 jam'),sub:near};
}
return{SCALE,OFF,RAIN,GRID,ODDS,NUDGE,STRONG,enc,dec,decode,motion,flow,locate,sample,series,nearest,verify,mmh,grade,answer,block,three,local,settle,when,say};
});
