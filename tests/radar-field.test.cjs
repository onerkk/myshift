'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const F=require('../radar/field.js');
const N=384;
// a few soft rain cells, shifted by (sx,sy) pixels
function field(sx,sy,amp=1){const d=new Uint8Array(N*N),C=[[90,110,20,46],[190,150,30,38],[140,250,24,50],[270,280,34,34],[300,90,18,44],[60,310,22,40]];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let z=-10;for(const[cx,cy,r,p]of C){const q=((x-sx-cx)**2)/(r*r)+((y-sy-cy)**2)/(r*r*.5);z=Math.max(z,p*amp-q*18+4*Math.sin((x-sx)*.21+cx)*Math.cos((y-sy)*.17))}d[y*N+x]=z>5?F.enc(z):0}return d}
const seq=(u,v,k=7)=>Array.from({length:k},(_,i)=>{const m=(i-k+1)*10;return{minutes:m,data:field(u*m,v*m)}});

test('Universal Blue tile colours turn back into the exact dBZ of the official table',()=>{
  const px=new Uint8ClampedArray([0x88,0xdd,0xee,255, 0x00,0x51,0x80,255, 0xff,0xd2,0x00,255, 0xcd,0x0d,0x00,255, 206,192,135,150, 200,190,140,20, 0,0,0,0, 0xff,0xaa,0xff,255]),out=new Uint8Array(8);
  F.decode(px,out,0,8,8,1);
  assert.deepEqual([...out].map(v=>v?Math.round(F.dec(v)):null),[15,31,37,49,10,null,null,55]);
});
test('a colour that is not in the table falls to its nearest neighbour instead of vanishing',()=>{
  const out=new Uint8Array(1);F.decode(new Uint8ClampedArray([0x00,0x52,0x81,255]),out,0,1,1,1);assert.equal(Math.round(F.dec(out[0])),31);
});
test('motion is recovered to a fraction of a pixel per ten minutes',()=>{
  for(const[u,v]of[[.31,-.12],[-.22,.18],[0,0],[.05,.42]]){const m=F.motion(seq(u,v),N);assert.ok(m);assert.ok(Math.abs(m.mean.u-u)<.03&&Math.abs(m.mean.v-v)<.03,`${u},${v} → ${m.mean.u.toFixed(3)},${m.mean.v.toFixed(3)}`)}
});
test('extrapolation beats leaving the rain where it is, and past frames are reproduced',()=>{
  const u=.4,v=-.2,fr=seq(u,v),m=F.motion(fr,N),truth=field(u*40,v*40);let a=0,b=0,k=0;
  for(let y=60;y<N-60;y+=5)for(let x=60;x<N-60;x+=5){const t=F.dec(truth[y*N+x])>=20;k+=1;if((F.dec(F.sample(fr,m,N,x,y,40))>=20)!==t)a++;if((F.dec(fr[6].data[y*N+x])>=20)!==t)b++}
  assert.ok(a<b*.35,`extrapolated errors ${a}, unmoved errors ${b}`);
  assert.equal(Math.round(F.sample(fr,m,N,140,250,-30)),fr[3].data[250*N+140]);
});
test('self-check scores a recent forecast against what the radar then showed',()=>{
  const good=F.verify(seq(.3,.1),N,192,192,1,150);assert.equal(good.lead,30);assert.ok(good.score>.8,String(good.score));
  assert.equal(F.verify(Array.from({length:7},(_,i)=>({minutes:(i-6)*10,data:new Uint8Array(N*N)})),N,192,192,1,150),null,'no rain, nothing to verify');
});
const line=(f,to=70)=>{const o=[];for(let t=-60;t<=to;t+=2){const d=f(t);o.push({t,dbz:d,peak:d,chance:d>=15?1:0,fore:t>0})}return o};
test('the answer sentence follows the curve: soon, raining, stopping, dry',()=>{
  let a=F.answer(line(t=>t>=26&&t<50?28:-10),6,null);assert.equal(a.state,'soon');assert.equal(a.start,20);assert.equal(a.length,24);assert.equal(F.grade(a.peak),2);
  a=F.answer(line(t=>t<30?42:-10),6,null);assert.equal(a.state,'raining');assert.equal(a.stop,24);assert.equal(F.grade(a.peak),4);
  a=F.answer(line(()=>33),6,null);assert.equal(a.state,'raining');assert.equal(a.stop,null);
  assert.equal(F.answer(line(()=>-10),6,null).state,'dry');
  assert.equal(F.answer([],0,null).state,'unknown');
});
test('a rain gauge that is wet right now wins over a dry radar pixel, a dry gauge never hides radar rain',()=>{
  assert.equal(F.answer(line(()=>-10),6,true).state,'gauge');
  assert.equal(F.answer(line(()=>30),6,false).state,'raining');
});
test('nearest rain gives distance and bearing, ignores single noisy pixels',()=>{
  const d=new Uint8Array(N*N);d[100*N+210]=F.enc(40);for(let y=250;y<262;y++)for(let x=194;x<206;x++)d[y*N+x]=F.enc(35);
  const n=F.nearest(d,N,200,200,1,200);assert.ok(Math.abs(n.km-51)<3,String(n.km));assert.ok(Math.abs(n.deg-180)<8,String(n.deg));
  assert.equal(F.nearest(new Uint8Array(N*N),N,200,200,1,200),null);
});
test('rain rate grades follow Marshall–Palmer and only grow',()=>{
  assert.ok(Math.abs(F.mmh(40)-11.5)<.3);let p=-1;for(let d=0;d<70;d++){assert.ok(F.mmh(d)>=p);p=F.mmh(d);}
  assert.deepEqual([10,15,22,35,45,55].map(F.grade),[0,1,2,3,4,5]);
});
test('map assets: every township has a closed outline and a county, and textures stay small',()=>{
  const dir=path.join(__dirname,'../images/radar3d'),G=JSON.parse(fs.readFileSync(path.join(dir,'taiwan.json'),'utf8'));
  assert.equal(G.counties.length,22);assert.equal(G.towns.length,368);assert.equal(G.arcs.length,G.kind.length);
  const end=i=>{const a=G.arcs[i>=0?i:~i];let x=a[0],y=a[1];for(let k=2;k<a.length;k+=2){x+=a[k];y+=a[k+1]}return i>=0?[[a[0],a[1]],[x,y]]:[[x,y],[a[0],a[1]]]};
  for(const T of G.towns){assert.ok(G.counties[T[2]],T[0]);for(const r of T[6]){const first=end(r[0])[0];let at=end(r[0])[1];for(const i of r.slice(1)){const e=end(i);assert.deepEqual(e[0],at,T[0]);at=e[1]}assert.deepEqual(at,first,T[0]+' outline is open')}}
  assert.ok(G.counties.every(c=>!c[0].includes('台')),'臺 is used consistently');
  let sum=0;for(const f of fs.readdirSync(dir))sum+=fs.statSync(path.join(dir,f)).size;assert.ok(sum<900*1024,'radar map assets '+Math.round(sum/1024)+' KB');
});

/* ── 接下來一小時的答案 ── */
const spot={yanshui:[23.3218,120.2581],kaohsiung:[22.62,120.31],keelung:[25.128,121.739]},plain=s=>s.replace(/<[^>]+>/g,'');
test('only the tiles that can matter within an hour are loaded, and the place lands on the right pixel',()=>{
  let b=F.block(...spot.yanshui);assert.deepEqual([b.x0,b.y0,b.w,b.h,b.n],[53,27,1,1,512]);
  b=F.block(...spot.kaohsiung);assert.deepEqual([b.y0,b.h,b.n],[27,2,1024],'南部要看南邊那一塊');
  for(const [lat,lon] of Object.values(spot).concat([[-6.2,106.82],[0,179.99]])){const q=F.block(lat,lon);assert.ok(q.x>=0&&q.x<q.w*512&&q.y>=0&&q.y<q.h*512,JSON.stringify(q));const back=(q.x0+q.x/512)/64*360-180;assert.ok(Math.abs(back-lon)<1e-6)}
});
test('the same radar answer is worth less over a dry gauge than over a wet one, and more when the rain is stronger',()=>{
  const v=(s,peak=17)=>({state:s,start:20,peak}),c=(s,ground,mm=null,peak=17)=>F.settle(v(s,peak),{ground,mm}).chance;
  for(const s of ['dry','graze','soon','raining'])for(const mm of [null,0,.2,1])assert.ok(c(s,'past',mm)>c(s,'dry',mm),`${s} ${mm}`);
  for(const g of ['dry','past','none','now'])for(const s of ['soon','raining']){if(g==='now'&&s==='soon')continue;let last=0;for(const p of [15,22,27,32,37]){const q=c(s,g,null,p);assert.ok(q>=last,`${g} ${s} ${p}`);last=q}}
  for(const g of ['dry','past','now'])assert.ok(c('raining',g,0)<c('raining',g)&&c('raining',g)<c('raining',g,1),'外推沒雨減分、有雨加分');
  assert.equal(F.settle(v('dry'),{ground:'dry',mm:0}).level,'dry');assert.equal(F.settle(v('raining'),{ground:'dry',mm:0}).level,'dry','上空有弱回波、地面一小時都沒雨、外推也沒有：18%');
  assert.equal(F.settle(v('soon',46),{ground:'dry',mm:0}).level,'wet','強回波不等雨量站');assert.equal(F.settle(v('raining',18),{ground:'now',mm:0}).level,'wet','正在下雨時，下一個小時多半還有');
  assert.equal(F.settle({state:'unknown'},{}),null);assert.equal(F.settle(null),null);
  for(const g in F.ODDS)for(const s in F.ODDS[g])for(const p of F.ODDS[g][s])assert.ok(p>0&&p<100);
});
test('after rain, how much has fallen decides how likely it is to go on',()=>{
  const O=require('../wx-official.js'),c=(ground,mm,v={state:'dry'})=>F.settle(v,{ground,mm:null,sofar:O.sofar(ground,mm)}).chance;
  for(const g of ['now','past'])for(const s of [{state:'raining',peak:22},{state:g==='now'?'gauge':'dry'}]){let last=0;for(const mm of [.5,1,2,4,20]){const q=c(g,mm,s);assert.ok(q>=last,`${g} ${s.state} ${mm}`);last=q}assert.ok(c(g,4,s)-c(g,.5,s)>=8)}
  assert.equal(O.sofar('dry',5),0,'一小時內沒量到雨就沒有這一項');assert.equal(O.sofar('none',5),0);for(const v of [null,undefined,'','x',-1])assert.equal(O.sofar('now',v),0,'讀不到就不加不減');
  const line=(v,g)=>plain(F.say(F.settle(v,g)).main);
  assert.equal(line({state:'dry'},{ground:'past',mm:0,sofar:O.sofar('past',.5)}),'雨剛停，多半不會再下');assert.equal(line({state:'gauge'},{ground:'now',mm:null,sofar:O.sofar('now',.5)}),'現在有雨，可能快停了');assert.equal(line({state:'gauge'},{ground:'now',mm:null,sofar:O.sofar('now',4)}),'現在有雨，還會下一陣子');
});
test('every situation has a sentence in both languages, and only strong rain is stated as certain',()=>{
  const seen=new Set();
  for(const ground of ['now','past','dry','none'])for(const state of ['dry','graze','soon','raining','gauge'])for(const mm of [0,.2,1,null])for(const peak of [16,22,27,33,37,46])for(const [start,stop] of [[0,null],[12,24],[33,50],[58,null]]){
    if(state==='gauge'&&ground!=='now'||ground==='now'&&state!=='raining'&&state!=='gauge')continue;
    const r=F.settle({state,start,stop:state==='raining'?stop:null,peak},{ground,mm});
    for(const zh of [true,false]){const q=F.say(r,zh),t=plain(q.main)+'|'+q.sub;assert.ok(q.main&&!/undefined|NaN|null/.test(t),t);assert.ok(['dry','graze','soon','raining'].includes(q.st));seen.add(t);
      if(!r.strong&&zh)assert.ok(!/分(後|內)會下/.test(t),t);if(r.level==='dry'&&ground!=='now')assert.equal(q.st,'dry',t);if(!zh){assert.ok(/^[A-Z0-9]/.test(plain(q.main)),t);assert.ok(!/[\u4e00-\u9fff]/.test(t),t)}
      assert.equal((q.main.match(/<span>/g)||[]).length,(q.main.match(/<\/span>/g)||[]).length)}
  }
  assert.ok(seen.size>40);assert.deepEqual([4,19,20,39,40,60].map(F.when),[[0,30],[0,30],[10,45],[10,45],[20,60],[20,60]]);
  const line=(v,g)=>plain(F.say(F.settle(v,g)).main);
  assert.equal(line({state:'soon',start:33,peak:22},{ground:'dry',mm:1}),'10～45 分後可能下雨');assert.equal(line({state:'dry'},{ground:'dry',mm:0}),'1 小時內應該不會下雨');
  assert.equal(line({state:'soon',start:8,peak:17},{ground:'dry',mm:0}),'1 小時內應該不會下雨','弱雨區經過、實際只有 17% 下到地面');assert.equal(line({state:'raining',stop:null,peak:33},{ground:'now',mm:1}),'現在有雨，1 小時內不太會停');
});
/* 天氣頁自己抓三張圖磚、雷達頁從整張大圖切：同一批雷達必須得到一模一樣的答案 */
test('the weather page and the radar page reach the same answer from the same radar',async()=>{
  const vm=require('node:vm'),BIG=1536,T0=1798510200,times=[...Array(7).keys()].map(i=>T0-3600+i*600);
  const big=t=>{const k=(t-T0)/60,d=new Uint8Array(BIG*BIG);for(const [cx,cy,r] of [[640,900,60],[760,820,46],[900,1010,70],[560,700,52],[1010,640,64],[430,1040,58]]){const X=cx+k*1.1,Y=cy+k*-.35;for(let y=Math.max(0,Y-r|0);y<Math.min(BIG,Y+r);y++)for(let x=Math.max(0,X-r|0);x<Math.min(BIG,X+r);x++){const q=((x-X)**2+(y-Y)**2)/(r*r);if(q<1)d[y*BIG+x]=F.enc(Math.round(15+22*(1-q)))}}return d};
  const all=new Map(times.map(t=>[t,big(t)])),hex={},css=v=>v?hex[v]:null;
  // 官方色表反查：dBZ → 顏色，做成假的圖磚
  for(let z=15;z<=40;z++)for(const c of ['88ddee','6cd1eb','51c5e8','36bae5','1baee2','00a3e0','009ad5','0091ca','0088bf','007fb4','0077aa','0070a3','00699c','006295','005b8e','005588','005180','004e78','004a70','004768','ffee00','ffe000','ffd200','ffc500','ffb700','ffaa00']){const p=[...c.match(/../g).map(h=>parseInt(h,16)),255],o=new Uint8Array(1);F.decode(new Uint8ClampedArray(p),o,0,1,1,1);hex[o[0]]=p}
  let drawn=null,asked=[];
  class Img{set src(u){this.u=u;if(u){asked.push(u);setImmediate(()=>this.onload())}}}
  const ctx={RadarField:F,console,Date,Promise,Math,Map,Set,Uint8Array,isFinite,setTimeout,clearTimeout,Image:Img,document:{createElement:()=>({getContext:()=>({clearRect(){},drawImage(i){drawn=i.u},getImageData(){const [,t,x,y]=/radar\/(\d+)\/512\/6\/(\d+)\/(\d+)\//.exec(drawn),d=all.get(+t),px=new Uint8ClampedArray(512*512*4);for(let j=0;j<512;j++)for(let i=0;i<512;i++){const v=d[(j+(y-26)*512)*BIG+i+(x-52)*512];if(v)px.set(css(v),(j*512+i)*4)}return{data:px}}})})},
    fetch:async()=>({ok:true,json:async()=>({host:'https://x',radar:{past:times.map(t=>({time:t,path:'/v2/radar/'+t}))}})})};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../radar/nowcast.js'),'utf8'),ctx);const C=ctx.MyShiftNowcast,frames=times.map(t=>({time:t,minutes:(t-T0)/60,data:all.get(t)}));
  assert.equal(C.read(...spot.yanshui,false),null,'還沒抓到之前不回答');const states=new Set();let last='';
  for(const at of [spot.yanshui,spot.kaohsiung,spot.keelung,[23.9,120.6],[24.6,121.2],[23.0,121.1]]){
    const b=F.block(...at),key=[b.x0,b.y0,b.w,b.h].join(),again=key===last;last=key;asked=[];assert.equal(await C.refresh(...at),!again);assert.equal(asked.length,again?0:3*b.w*b.h,'只抓三張、只抓碰得到的圖磚；同一塊不重抓');
    const now=(T0+8*60)*1000,mine=C.read(...at,false,now),L=F.local(frames,BIG,52,26,b),theirs=F.answer(F.series(L.frames,L.motion,b.n,b.x,b.y,b.k,-60,70,2),8,null);
    assert.deepEqual(JSON.parse(JSON.stringify(mine)),JSON.parse(JSON.stringify(theirs)),at.join());states.add(mine.state);
    assert.equal(C.read(...at,false,(T0+50*60)*1000),null,'雷達超過 45 分鐘就不拿來回答');assert.equal(await C.refresh(...at),false,'四分鐘內不重抓')
  }
  assert.ok(states.size>=2,'測試的雨區要有掃到也要有沒掃到：'+[...states]);
});
test('both pages load the same version of the shared files, so they can never disagree after an update',()=>{
  const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),page=read('radar2.html'),card=read('v4/weather.js'),v=(s,f)=>(new RegExp(f.replace(/[./]/g,'\\$&')+'\\?v=(\\w+)').exec(s)||[])[1];
  assert.ok(v(page,'radar/field.js'));assert.equal(v(card,'radar/field.js'),v(page,'radar/field.js'));assert.ok(v(card,'radar/nowcast.js'));
  assert.equal(v(read('index.html'),'wx-official.js'),v(page,'wx-official.js'));assert.ok(page.indexOf('wx-official.js')<page.indexOf('radar/page.js'));
  assert.equal((/importScripts\('\.\/wx-official\.js\?v=(\w+)'\)/.exec(read('sw.js'))||[])[1],v(page,'wx-official.js'),'背景通知也要用同一版');
});
