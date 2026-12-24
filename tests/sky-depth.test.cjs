'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
function moduleAt(name,env={}){
  const ctx={window:{},...env};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ctx);
  return ctx.window;
}
const {windTransport,visualState}=moduleAt('nature-effects.js').NatureEffects;

test('Station bearings are from-directions and north is not a missing value',()=>{
  for(const [bearing,x,z] of [[0,0,-1],[90,-1,0],[180,0,1],[270,1,0],[360,0,-1]]){
    const flow=windTransport(bearing,8,.05);
    assert.equal(flow.x,x);assert.equal(flow.z,z);
    assert.ok(flow.step>0);
  }
  assert.equal(windTransport(null,0,.08).step,0);
  assert.equal(windTransport(180,NaN,.02).step,0);
});

test('Cloud travel follows elapsed time and speed, with bounded resume after sleep',()=>{
  const dist=(wind,fps)=>windTransport(73,wind,1/fps).step*fps;
  assert.ok(Math.abs(dist(12,24)-dist(12,60))<1e-9);
  assert.ok(Math.abs(dist(24,30)-2*dist(12,30))<1e-9);
  assert.equal(windTransport(73,12,35).step,windTransport(73,12,.1).step);
  assert.equal(windTransport(73,12,0).step,0);
});

test('Cloud amount and rainfall are independent. An amount alone cannot create rain',()=>{
  assert.equal(visualState(0,{cloud:0}).cloud,0);
  assert.equal(visualState(3,{cloud:100,rain:4}).intensity,0);
  const rain=mm=>visualState(61,{cloud:85,rain:mm}).intensity;
  assert.ok(rain(.2)<rain(2)&&rain(2)<rain(20));
  assert.equal(rain(20),1);
});

// Record the real renderer's texture and uniform calls. Shader compilation and
// pixel inspection require a separate browser run, not a mock compiler result.
function capture(){
  const fields={},handlers={},uploads=[];
  const gl=new Proxy({
    TEXTURE0:100,getUniformLocation:(_,name)=>name,
    texImage2D(...args){uploads.push(args.at(-1))},
    getProgramParameter:()=>true,getShaderParameter:()=>true
  },{get(t,k){
    if(k in t)return t[k];
    if(k.startsWith('uniform'))return(name,...v)=>{fields[name]=v};
    return ()=>1;
  }});
  const document={createElement:()=>({style:{},setAttribute(){},
    addEventListener(name,fn){handlers[this.id+name]=fn},getContext(){return gl}}),
    getElementById:()=>null,body:{appendChild(){}}};
  const {SkyGL:sky}=moduleAt('sky-gl.js',{document});
  assert.ok(sky.init());sky.resize(390,830,'rich');
  return {sky,fields,uploads,handlers};
}
const place=(id,n=0)=>({id,photo:{id:id+'-photo'},map:{id:id+'-map'},look:[.3,.5,.4,n],own:[.6,.7,.8],gain:1,top:1});
const view={view:[.1,0,.4,1.4],gaze:[0,-10,40,70],gazeMid:20,shift:[.01,0],zoom:1,flip:1};
const moment={time:5,elevation:35,azimuth:123,humidity:82,cover:.57,cloudX:.25,cloudZ:-.1,camera:view};
test('Nothing is drawn until a real place and a sky are both ready, then weather reaches the picture',()=>{
  const {sky,fields}=capture();
  assert.equal(sky.render(moment),false);
  sky.setScene(place('a'));assert.equal(sky.render(moment),false);
  sky.setSky('fair',{});assert.equal(sky.render(moment),true);
  assert.deepEqual(fields.uHumidity,[.82]);assert.deepEqual(fields.uCover,[.57]);assert.deepEqual(fields.uCloudOffset,[.25,-.1]);
  assert.deepEqual(fields.uSwap,[1]);assert.deepEqual(fields.uSkySwap,[1]);
});
test('The old place stays until the next one has faded in, and reduced motion changes at once',()=>{
  const {sky,fields}=capture();
  sky.setSky('fair',{});sky.setScene(place('a'));sky.render(moment);
  sky.setScene(place('b',1));sky.render(moment);
  assert.equal(fields.uSwap[0],0);assert.equal(fields.uLook[3],1);assert.equal(fields.uLookB[3],0);assert.equal(sky.busy(),true);
  sky.render({...moment,time:5.75});assert.ok(Math.abs(fields.uSwap[0]-.5)<.01);
  sky.render({...moment,time:7});assert.equal(fields.uSwap[0],1);
  sky.setScene(place('c'));sky.render({...moment,time:8,still:true});assert.equal(fields.uSwap[0],1);
  sky.setScene(place('d'),true);sky.render({...moment,time:9});assert.equal(fields.uSwap[0],1);
});
test('A lost graphics context stops drawing and restores both pictures without asking the network again',()=>{
  const {sky,uploads,handlers}=capture();const a=place('a'),image={id:'sky'};
  sky.setSky('fair',image);sky.setScene(a);assert.equal(sky.render(moment),true);
  handlers['nature-sky-glwebglcontextlost']({preventDefault(){}});assert.equal(sky.render(moment),false);
  const from=uploads.length;handlers['nature-sky-glwebglcontextrestored']();assert.equal(sky.render(moment),true);
  const again=uploads.slice(from);assert.ok(again.includes(a.photo)&&again.includes(a.map)&&again.includes(image));
});
test('Each kind of weather and sun height asks for a sky that exists',()=>{
  const {sky}=capture(),dir=path.join(__dirname,'../images/scene/sky'),have=new Set(fs.readdirSync(dir).map(f=>f.replace('.webp','')));
  const f=(mode,cover,elevation)=>sky.skyFor({mode,cover,elevation});
  assert.equal(f('clear',.05,50),'clear');assert.equal(f('clear',.3,50),'fair');assert.equal(f('clear',.7,50),'cloud');assert.equal(f('clear',.95,50),'gray');
  assert.equal(f('clear',.2,3),'gold');assert.equal(f('clear',.2,-4),'dusk');assert.equal(f('clear',.6,-4),'glow');
  assert.equal(f('storm',.2,50),'storm');assert.equal(f('rain',.2,50),'gray');
  for(const mode of ['clear','rain','drizzle','fog','snow','storm','typhoon','hail','heavy','wind','heat','cold'])for(let c=0;c<=1;c+=.1)for(let e=-60;e<=88;e+=2)assert.ok(have.has(f(mode,c,e)),mode+c+e);
});
test('Light on the ground changes smoothly from noon to midnight and rain never brightens it',()=>{
  const {sky}=capture(),sum=l=>[...l.key,...l.amb].reduce((a,b)=>a+b,0);
  for(const cover of [0,.5,1]){let last=null;for(let e=60;e>=-40;e-=.25){const l=sky.light({elevation:e,cover,mode:'clear',humidity:60}),v=[...l.key,...l.amb];
    if(last)v.forEach((x,i)=>assert.ok(Math.abs(x-last[i])<.05,'jump at '+e));last=v}}
  assert.ok(sum(sky.light({elevation:50,cover:.1}))>4*sum(sky.light({elevation:-30,cover:.1})));
  for(const e of [50,5,-30])assert.ok(sum(sky.light({elevation:e,cover:1,mode:'heavy',rain:1}))<sum(sky.light({elevation:e,cover:1,mode:'clear'})));
});
