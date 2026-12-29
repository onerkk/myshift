'use strict';
// 警報：頁面與背景通知（sw.js）對同一份官方資料要有同樣的判斷、同一個身分。
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),app=read('app.js'),cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert.ok(i>=0&&j>i,a);return app.slice(i,j)};
const O=require('../wx-official.js'),tw=ms=>new Date(ms+8*3600000).toISOString().slice(0,19),HERE={lat:23.32,lon:120.26,county:'臺南市',town:'鹽水區'};
/* 官方 CAP 檔的縮小版：同一波警報每次更新換編號，references 指回第一則 */
function cap(areas,o={}){
  const t=Date.now(),param=(k,v)=>`<parameter><valueName>${k}</valueName><value>${v}</value></parameter>`;
  return `<alert><identifier>${o.id||'strong-wind_2'}</identifier><sent>${tw(t-60000)}+08:00</sent><status>Actual</status><msgType>${o.type||'Update'}</msgType><references>cwa,strong-wind_1,${tw(t-86400000)}+08:00</references>`
    +`<info><event>強風</event><effective>${tw(t-60000)}+08:00</effective><expires>${tw(t+36000000)}+08:00</expires><headline>陸上強風特報</headline><description>局部地區有強風。</description>${param('alert_title','陸上強風特報')}${param('alert_color',o.color||'黃色')}${areas.map(a=>`<area><areaDesc>${a}</areaDesc></area>`).join('')}</info></alert>`;
}
/* 雲端服務的回應：只說縣市 */
function worker(){
  const t=Date.now(),s=ms=>tw(ms).replace('T',' ');
  return {ok:true,officialAlerts:[{id:'strongWind',official:true,event:'陸上強風特報',title:'陸上強風特報',headline:'陸上強風特報',areas:['臺南市'],matchedArea:true,effective:s(t-60000),expires:s(t+36000000)}],weatherWarnings:[],headline:'💨 陸上強風特報（臺南市）',target:{county:'臺南市',town:'鹽水區'},_clientFetchedAt:t};
}
const official=files=>({...O,warnings:(p,at)=>O.warnings(p,at,{fetch:async url=>{const b=files[url.slice(O.BASE.length)];return b?{ok:true,status:200,headers:{get:()=>null},arrayBuffer:async()=>new TextEncoder().encode(b).buffer}:{ok:false,status:403,headers:{get:()=>null}}}})});
const boxOf=store=>({open:async()=>({match:async k=>store.has(k)?new Response(store.get(k)):undefined,put:async(k,r)=>{store.set(k,await r.text())}}),keys:async()=>[]});
const plainGlobals={console,Date,Math,Number,String,Array,Object,Set,Map,JSON,Promise,URL,Response,Request,isFinite,isNaN,parseFloat,parseInt,setTimeout,clearTimeout,TextDecoder};

function page(o={}){
  const values=new Map(),shown=[],box=new Map(),place={county:HERE.county,town:HERE.town};
  const c={...plainGlobals,WxOfficial:official(o.files||{}),lang:o.lang||'zh',wxData:null,typhoonData:o.worker===undefined?worker():o.worker,earthquakeData:null,_wxRevision:0,
    APP_CFG:{wxAlerts:{master:true,notifyEnabled:true,notifyStrongWind:true,...o.cfg}},USER_PREFS:o.prefs||{},navigator:{onLine:true,serviceWorker:{ready:Promise.resolve({showNotification:async(title,opt)=>shown.push([title,opt])})}},
    Notification:{permission:'granted'},localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},caches:boxOf(box),
    render(){},_wxStale:()=>false,_alertCoords:()=>({lat:HERE.lat,lon:HERE.lon}),_currentGpsPlace:()=>place,_inTaiwan:()=>true,_cwaCleanName:s=>String(s||'').replace(/台/g,'臺').replace(/\s/g,''),_geoDistKm:O.distanceKm,_nNum:v=>Number.isFinite(parseFloat(v))?parseFloat(v):null,
    _isValidTwCounty:s=>!!s,_isValidTwTown:s=>!!s,_cleanTwAreaName:s=>s,_twNameVariants:s=>[s,s.replace('臺','台')],_gpsPlaceText:()=>place.county+' '+place.town,_gpsPlaceKeys:()=>[place.county,place.town],evaluateTyphoonCWA:()=>null,evaluateEarthquake:()=>null,_rainObservationAlert:()=>null};
  c.window=c;vm.createContext(c);
  for(const [a,b] of [['let localWarnings=null','async function loadCwaData('],['function _pickCwaText(','function _numRain('],['function evaluateWxAlerts(){','// ═══ 警報橫幅 HTML ═══'],['const ALERT_LEVEL_CRITICAL','// 通知權限狀態'],['/* 背景檢查（sw.js）另有一份','// 在前台顯示「啟用通知」提示卡']])vm.runInContext(cut(a,b),c);
  return {c,shown,box,load:()=>vm.runInContext('_warnAt=0;_loadWarnings(_alertCoords(),_currentGpsPlace())',c),alerts:()=>JSON.parse(JSON.stringify(vm.runInContext('evaluateWxAlerts()',c))),notify:async()=>{const go=vm.runInContext('checkAndNotifyAlerts()',c);do await new Promise(r=>setTimeout(r,2));while(vm.runInContext('_notifyBusy',c));return go}};
}
const WIND='Warning/W-C0033-006.cap';

test('the county warning becomes "not your township" once the official list has been read, and nothing is pushed',async()=>{
  const p=page({files:{[WIND]:cap(['臺南市北門區','南投縣信義鄉'])}});
  assert.match(p.alerts()[0].detail,/尚無法確認本鄉鎮/,'還沒讀到名單以前照舊');assert.equal(p.alerts()[0].notifyEligible,false);
  await p.load();const [a,...rest]=p.alerts();
  assert.equal(rest.length,0,'縣市級那一則不重複出現');assert.equal(a.id,'strongWindElsewhere');assert.equal(a.elsewhere,true);assert.equal(a.title,'強風特報不含鹽水區');assert.match(a.detail,/臺南市北門區/);
  await p.notify();assert.equal(p.shown.length,0);
});
test('your own township is named: one push, no repeat on later updates, again only when the colour rises',async()=>{
  const files={[WIND]:cap(['臺南市鹽水區'])},p=page({files});await p.load();const a=p.alerts()[0];
  assert.equal(a.id,'strongWind');assert.equal(a.regional,false);assert.equal(a.notifyEligible,true);assert.equal(a.eventKey,'official:strongWind:strong-wind_1');assert.match(a.bodyFull,/局部地區有強風/);
  await Promise.all([p.notify(),p.notify()]);assert.equal(p.shown.length,1,'同時觸發兩次也只推一次');
  files[WIND]=cap(['臺南市鹽水區'],{id:'strong-wind_3'});await p.load();await p.notify();assert.equal(p.shown.length,1,'六小時後的更新不再推');
  files[WIND]=cap(['臺南市鹽水區'],{id:'strong-wind_4',color:'橙色'});await p.load();await p.notify();assert.equal(p.shown.length,2,'燈號升高要再說一次');
  files[WIND]=cap(['臺南市鹽水區'],{id:'strong-wind_5'});await p.load();await p.notify();assert.equal(p.shown.length,2,'燈號降低不吵');
});
test('official files unreachable: the county notice stays; the cloud service down: the official list alone still works',async()=>{
  const a=page({files:{}});await a.load();assert.match(a.alerts()[0].detail,/縣市級公告/);
  const b=page({files:{[WIND]:cap(['臺南市'])},worker:null});await b.load();assert.equal(b.alerts()[0].notifyEligible,true);
  const c=page({files:{[WIND]:cap(['臺南市鹽水區'],{type:'Cancel'})},worker:{...worker(),officialAlerts:[]}});await c.load();assert.equal(c.alerts().length,0,'已解除');
});
test('an empty official answer is final: other text in the reply is never read as a warning',()=>{
  const p=page({worker:{...worker(),officialAlerts:[],typhoonText:'颱風外圍環流，南部有豪雨、強風、高溫'}});assert.equal(p.alerts().length,0);
});
test('switches still apply: a type turned off by the admin or by the user is not shown',async()=>{
  for(const o of [{cfg:{strongWind:false}},{prefs:{wxItems:{strongWind:false}}}])for(const areas of [['臺南市鹽水區'],['臺南市北門區']]){const p=page({files:{[WIND]:cap(areas)},...o});await p.load();assert.equal(p.alerts().length,0)}
});
test('a list older than ten minutes, or made for a place more than 2 km away, is not used',async()=>{
  const p=page({files:{[WIND]:cap(['臺南市鹽水區'])},worker:null});await p.load();assert.equal(p.alerts().length,1);
  vm.runInContext('localWarnings.checkedAt-=11*60000',p.c);assert.equal(p.alerts().length,0);
  await p.load();assert.equal(p.alerts().length,1);p.c._alertCoords=()=>({lat:23.35,lon:120.30});assert.equal(p.alerts().length,0);
});

/* 背景通知 */
function background(files,over={}){
  const store=over.store||new Map(),shown=[],handlers={};
  store.set('lastPos',JSON.stringify({lat:HERE.lat,lon:HERE.lon,ts:Date.now(),place:{county:HERE.county,town:HERE.town}}));store.set('wxAlerts',JSON.stringify({master:true,notifyEnabled:true,strongWind:true,notifyStrongWind:true}));
  const c={...plainGlobals,caches:boxOf(store),importScripts:url=>{if(over.noImport)throw new Error('offline');assert.match(url,/^\.\/wx-official\.js\?v=\d+$/);c.WxOfficial=official(files)},
    fetch:async url=>{if(!String(url).includes('cwa-data')||over.worker===null)throw new Error('offline');return new Response(JSON.stringify(over.worker||worker()))},
    registration:{showNotification:async(t,o)=>shown.push([t,o]),scope:'https://onerkk.github.io/myshift/'},location:{origin:'https://onerkk.github.io',href:'https://onerkk.github.io/myshift/sw.js'},addEventListener:(k,f)=>{(handlers[k]=handlers[k]||[]).push(f)},clients:{matchAll:async()=>[]},skipWaiting(){}};
  c.self=c;vm.createContext(c);vm.runInContext(read('sw.js'),c);return {shown,store,run:()=>vm.runInContext('swBackgroundCheck()',c)};
}
test('in the background: only your own township, once, with the same identity the page uses',async()=>{
  const no=background({[WIND]:cap(['臺南市北門區'])});await no.run();assert.equal(no.shown.length,0);
  const yes=background({[WIND]:cap(['臺南市鹽水區'])});await yes.run();await yes.run();assert.equal(yes.shown.length,1);assert.match(yes.shown[0][0],/強風特報・黃色燈號/);assert.match(yes.shown[0][1].body,/包含你所在的鹽水區/);
  assert.deepEqual(Object.keys(JSON.parse(yes.store.get('notifyState')).events),['official:strongWind:strong-wind_1']);
  const p=page({files:{[WIND]:cap(['臺南市鹽水區'])}});p.box.set('notifyState',yes.store.get('notifyState'));await p.load();await p.notify();assert.equal(p.shown.length,0,'背景推過的，打開 App 不再推一次');
  const q=page({files:{[WIND]:cap(['臺南市鹽水區'])}});await q.load();await q.notify();assert.equal(q.shown.length,1);
  const back=background({[WIND]:cap(['臺南市鹽水區'])},{store:new Map(q.box)});await back.run();assert.equal(back.shown.length,0,'頁面推過的，背景不再推一次');
});
test('in the background: losing the shared file or the cloud service never invents or repeats anything',async()=>{
  const a=background({[WIND]:cap(['臺南市鹽水區'])},{noImport:true});await a.run();assert.equal(a.shown.length,0,'只有縣市級資料時照舊不推');
  const b=background({[WIND]:cap(['臺南市鹽水區'])},{worker:null});await b.run();assert.equal(b.shown.length,1,'雲端服務斷線，官方名單照樣能推');
  const c=background({},{worker:null});await c.run();assert.equal(c.shown.length,0);
});
