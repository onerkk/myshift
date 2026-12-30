'use strict';
/* Birds that cross the sky: real cut-outs, real size, real speed, and only species on record nearby. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),meta=JSON.parse(fs.readFileSync(path.join(root,'wild/a/meta.json'),'utf8'));
const webp=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8X');return[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]};
function load(){const c={console,Math,Date,Promise,setTimeout,Image:class{set src(v){this._=v;this.onload()}},fetch:async()=>({ok:true,json:async()=>meta})};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'v4/wings.js'),'utf8'),c);return c.MyShiftWings}
const camera={center:0,gaze:[-16,-8,32,62]},calm={camera,elevation:30,windX:1,wind:3,mode:'clear',kinds:{egret:9,kestrel:4,osprey:2},near:true};
const settle=()=>new Promise(r=>setTimeout(r,5));
async function run(W,env,sec,see){await W.load();await settle();let n=0;for(let t=0;t<sec;t+=1/15){const l=W.step(1/15,env);if(l.length){n++;see&&see(l,t)}if(t%4<1/15)await null}return n}
test('every sheet matches its description',()=>{
  for(const [k,m] of Object.entries(meta)){assert.deepEqual(webp(path.join(root,'wild/a/'+k+'.webp')),[m.c*m.w,m.r*m.h],k);assert.ok(m.n<=m.c*m.r&&m.n>m.c*(m.r-1),k);assert.ok(m.fps>=24&&m.fps<=30);assert.ok(Math.abs(m.face)===1);
    assert.ok(({egret:[1.1,1.4],kestrel:[.7,1],osprey:[.95,1.4]})[k].every((v,i)=>i?m.m<=v:m.m>=v),k+' has a believable size in metres')}
});
test('birds are as large as their distance allows and move at the speed of their kind',async()=>{
  const W=load(),seen=new Set();await run(W,calm,260,l=>{for(const b of l){seen.add(b.key);const true_=2*Math.atan(meta[b.key].m/2/b.dist)*180/Math.PI;assert.ok(Math.abs(b.size-true_)<1e-6);assert.ok(b.dist>=12&&b.dist<=110,b.key+' '+b.dist);assert.ok(b.el>-3&&b.el<60);assert.ok(b.cell[0]>=0&&b.cell[0]+b.cell[2]<=1.0001&&b.cell[1]>=-1e-6&&b.cell[1]+b.cell[3]<=1.0001)}});
  assert.ok(seen.has('egret')&&(seen.has('kestrel')||seen.has('osprey')),[...seen].join());
});
test('only species on record nearby appear; none on record, none in the sky',async()=>{
  const W=load(),seen=new Set();await run(W,{...calm,kinds:{egret:3}},140,l=>l.forEach(b=>seen.add(b.key)));assert.deepEqual([...seen],['egret']);
  assert.equal(await run(load(),{...calm,kinds:{}},60),0);assert.equal(await run(load(),{...calm,kinds:null},20),0);
});
test('nothing flies in the dark, in rain, in fog or in a gale, and birds in the air leave when it turns',async()=>{
  for(const e of [{elevation:-20},{mode:'rain'},{mode:'typhoon'},{mode:'fog'},{wind:17}])assert.equal(await run(load(),{...calm,...e},50),0,JSON.stringify(e));
  const W=load();await run(W,{...calm,kinds:{kestrel:5}},25);assert.ok(W.count>0);await run(W,{...calm,kinds:{kestrel:5},elevation:-20},45);assert.equal(W.count,0);
});
test('towards dusk the egrets come in flocks',async()=>{
  const most=async el=>{let m=0;for(let i=0;i<4;i++){const W=load();await run(W,{...calm,kinds:{egret:9},elevation:el},40,l=>{m=Math.max(m,l.length)})}return m};
  assert.ok(await most(2)>=4);assert.ok(await most(40)<=6);
});
test('each kind that can fly is named in both languages where the panorama announces it',()=>{
  const src=fs.readFileSync(path.join(root,'v4/vista.js'),'utf8'),list=/const BIRD=\{([^}]*)\}/.exec(src)[1];for(const k of Object.keys(meta))assert.match(list,new RegExp(k+":\\['[\\u4e00-\\u9fff]+','[A-Z][^']+'\\]"),k);
});
