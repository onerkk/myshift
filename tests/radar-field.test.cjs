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
