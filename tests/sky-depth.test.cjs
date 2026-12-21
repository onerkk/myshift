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
    TEXTURE0:100,TEXTURE1:101,TEXTURE2:102,
    getUniformLocation:(_,name)=>name,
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
test('Volume lattice is seamless, reused across frames and initialized again after context loss',()=>{
  const {sky,fields,uploads,handlers}=capture();
  const field=uploads.find(x=>x.length===256*256*4);
  assert.ok(field);
  for(const [x,y] of [[0,0],[45,93],[251,255],[254,14]]){
    assert.equal(field[(256*y+x)*4+1],field[((y+17)%256*256+(x+37)%256)*4]);
  }
  const state={time:5,elevation:35,azimuth:123,humidity:82,cover:.57,cloudX:.25,cloudZ:-.1};
  sky.render(state);sky.render({...state,time:6});
  assert.deepEqual(fields.uHumidity,[.82]);assert.deepEqual(fields.uCover,[.57]);
  assert.deepEqual(fields.uCloudOffset,[.25,-.1]);
  assert.equal(uploads.filter(x=>x.length===field.length).length,1);
  handlers['nature-sky-glwebglcontextlost']({preventDefault(){}});
  assert.equal(sky.render(state),false);
  handlers['nature-sky-glwebglcontextrestored']();
  assert.equal(sky.render(state),true);
  assert.equal(uploads.filter(x=>x.length===field.length).length,2);
});
test('The old shoreline remains until the next is ready, with instant hand-off for reduced motion',()=>{
  const {sky,fields}=capture();
  const state={time:5,elevation:13,photoKey:'day',photo:{}};
  sky.render(state);assert.equal(fields.uPlate[2],1);
  sky.render({...state,photo:null,photoKey:'storm'});assert.equal(fields.uPlate[0],.27);
  const next={...state,photo:{},photoKey:'storm'};
  sky.render(next);assert.equal(fields.uTransition[0],0);
  sky.render({...next,time:5.4});assert.ok(Math.abs(fields.uTransition[0]-.5)<.001);
  sky.render({...next,time:6});assert.equal(fields.uTransition[0],1);
  sky.render({...state,still:true,photo:{}});assert.equal(fields.uTransition[0],1);
});
