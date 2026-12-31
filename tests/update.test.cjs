'use strict';
/* A new version arrives by itself, says so, and never costs the user what they were typing. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function page({worker=true,online=true,installing=null,open=false,typing=false,first=false}={}){
  const on={},win={},timers=[],store=new Map(),session=new Map(),calls={update:0,reload:0};
  const reg={installing,waiting:null,active:{},addEventListener(){},update:async()=>{calls.update++}};
  const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){},contains:()=>false},setAttribute(){},append(){},remove(){},querySelector:()=>({textContent:'',hidden:false}),querySelectorAll:()=>[],addEventListener(){},showModal(){},isConnected:true,innerHTML:''});
  const c={console,Date,Math,Promise,JSON,Number,String,Error,Set,Map,lang:'zh',setTimeout:(f,ms)=>timers.push({f,ms}),clearTimeout(){},setInterval:(f,ms)=>timers.push({f,ms,every:true}),clearInterval(){timers.forEach(t=>{if(t.every)t.f=()=>{}})},requestAnimationFrame(){},
    document:{hidden:false,readyState:'loading',body:{append(){}},activeElement:typing?{tagName:'INPUT',type:'number'}:null,querySelector:()=>open?{}:null,querySelectorAll:()=>[],createElement:el,addEventListener:(k,f)=>(on[k]=on[k]||[]).push(f)},
    addEventListener:(k,f)=>(win[k]=win[k]||[]).push(f),localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},sessionStorage:{getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},
    navigator:{onLine:online},location:{reload:()=>calls.reload++},fetch:async()=>({ok:true,text:async()=>"const CACHE_NAME = 'myshift-v9999';"})};
  if(worker)c.navigator.serviceWorker={controller:first?null:{},getRegistration:async()=>reg,addEventListener(){}};
  c.window=c;vm.createContext(c);vm.runInContext(read('v4/update.js'),c,{filename:'v4/update.js'});return{c,U:c.MyShiftUpdate,on,win,timers,reg,calls,store,session};
}
const flush=()=>new Promise(r=>setImmediate(r));
test('the version in the page, the worker and the release list agree',()=>{
  const v=/VERSION='(\d+)'/.exec(read('v4/update.js'))[1];assert.match(read('sw.js'),new RegExp("^const CACHE_NAME = 'myshift-v"+v+"';"));assert.ok(read('index.html').includes('./v4/update.js?v='+v+'"'));
  const {U}=page();for(const n of U.NEWS){assert.ok(+n[0]<=+v,'nothing is announced before it is out');assert.ok(fs.existsSync(path.join(root,n[1])),n[1]);assert.ok(n[2]&&n[3]&&n[4]&&n[5]);assert.doesNotMatch(n[4]+n[5],/[\u4e00-\u9fff]/);assert.ok(['','wild','day','night','storm','ical','hour','share','tide','cal'].includes(n[6]))}
});
test('coming back to the app looks for a new version, but not more than once a minute',async()=>{
  const p=page();for(const f of p.on.visibilitychange)f();await flush();await flush();assert.equal(p.calls.update,1);
  for(const f of p.on.visibilitychange)f();await flush();assert.equal(p.calls.update,1);p.c.document.hidden=true;for(const f of p.on.visibilitychange)f();await flush();assert.equal(p.calls.update,1);
  p.c.document.hidden=false;for(const f of p.win.online)f();await flush();await flush();assert.equal(p.calls.update,2,'and as soon as the network is back');
});
test('without a network nothing is asked for, and a touch on the version says why',async()=>{
  const p=page({online:false});await p.U.check();assert.equal(p.calls.update,0);await p.U.check(true);assert.equal(p.U.state.phase,'offline');assert.match(p.U.footer(),/現在沒有網路/);
});
test('the new version waits while a window is open or a number is being typed, then goes ahead by itself',()=>{
  for(const busy of [{open:true},{typing:true}]){
    const p=page(busy);let went=0;p.U.ready(()=>went++);assert.equal(went,0,JSON.stringify(busy));const tick=()=>p.timers.filter(t=>t.every).forEach(t=>t.f());tick();assert.equal(went,0);
    p.c.document.querySelector=()=>null;p.c.document.activeElement=null;tick();assert.equal(went,1);tick();assert.equal(went,1,'only once')}
  const free=page();let went=0;free.U.ready(()=>went++);assert.equal(went,1);
});
test('a failed download is reported and tried again sooner than the five-minute check',async()=>{
  const w={state:'installing',addEventListener(k,f){this.f=f}},p=page({installing:w});await p.U.check(true);assert.equal(p.U.state.phase,'down');
  p.U._message({data:{type:'SW_PROGRESS',version:'myshift-v9999',done:41,total:82}});assert.match(p.U.footer(),/v9999 50%/);
  w.state='redundant';w.f();assert.equal(p.U.state.phase,'failed');assert.ok(p.timers.some(t=>t.ms===15e3));
});
test('the very first visit is not announced as a new version: the files for offline use are fetched quietly',async()=>{
  const w={state:'installing',addEventListener(k,f){this.f=f}},p=page({installing:w,first:true});await p.U.check();assert.equal(p.U.state.phase,'idle');await p.U.check(true);assert.equal(p.U.state.phase,'latest','asked by hand: it is the latest');
  w.state='redundant';w.f();assert.notEqual(p.U.state.phase,'down');
});
test('messages about the version already running are ignored',()=>{
  const p=page();p.U._message({data:{type:'SW_PROGRESS',version:'myshift-v'+p.U.VERSION,done:3,total:82}});assert.equal(p.U.state.phase,'idle');p.U._message({data:null});p.U._message({});
});
test('a browser without background workers compares the version on the site and reloads',async()=>{
  const p=page({worker:false});await p.U.check(true);assert.equal(p.calls.reload,1);
});
