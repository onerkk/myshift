/* 我的班表・管理後台：登入、讀取、寫入。畫面在 views.js，班表推算在 roster.js，3D 在 stage.js／scenes.js。

   寫入規則（每一條只在一個地方實作）
   1. 設定沒有成功讀到之前，一律不寫（cfgState）。
   2. 每次只寫被改的那一個欄位，而且是拿雲端當下的值去改（mutate 用交易），不會用這支手機的舊資料蓋掉別人的修改。
   3. 寫入失敗就回到原來的樣子，並告訴使用者；不會看起來像已經存好。 */
const fbConfig={apiKey:"AIzaSyBKgqmsDIZgqf8nxWTDdTqVS01H0TIOCj4",authDomain:"myshift-a67f1.firebaseapp.com",projectId:"myshift-a67f1",storageBucket:"myshift-a67f1.firebasestorage.app",messagingSenderId:"779297515930",appId:"1:779297515930:web:7f5ba8992c5d5081a9f223"};
firebase.initializeApp(fbConfig);
const fbAuth=firebase.auth(),fbDb=firebase.firestore();
fbAuth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

const SUPER_ADMINS=["onerkk@gmail.com","asus0814999@gmail.com"];

let user=null;
let authReady=false;
let activeTab="today";
let cfgState="loading"; // loading／ready／error
let usersState="loading";
let CFG={units:[],rotations:[],leaveTypes:[],admins:[],visualFx:{enabled:true},wxAlerts:{}};
const WX_ALERTS_DEFAULTS={
  master:true,
  typhoon:true,storm:true,heavyRain:true,rain:true,strongWind:true,heat:true,cold:true,fog:false,
  earthquake:true,
  rainProb:60,heavyRainProb:80,windThreshold:50,typhoonWind:62,heatThreshold:36,coldThreshold:10,
  cwaWorkerUrl:"",
  typhoonWorkerUrl:"",
  typhoonAlertDistanceKm:800,
  typhoonMinIntensity:'td',
  typhoonAlertOnNotice:true,
  earthquakeMinMagnitude:4.0,
  earthquakeMinIntensity:3,
  earthquakeMaxDistanceKm:0,
  earthquakeMaxAgeMinutes:120,
  notifyEnabled:true,
  notifyTyphoon:true,notifyStorm:true,notifyHeavyRain:true,notifyRain:false,
  notifyStrongWind:true,notifyHeat:false,notifyCold:false,notifyFog:false,
  notifyEarthquake:true,
  cooldownHours:3,quietStart:22,quietEnd:7,quietIgnoreCritical:true,
  timeWindows:{rain:[],heavyRain:[],strongWind:[],heat:[],cold:[],fog:[]}
};
let USERS=[];
let userSearch="";

// ═══ 請假資料 ═══
let LEAVES_DATA=[];
let leavesYM="";
let leavesUnitFilter="";
let leavesLoading=false;
let leavesRequest=0;
let leavesError=false;
let leavesTypeFilter="";
let leavesNameSearch="";
const LEAVES_BY_MONTH={}; // 今日人力用的月份快取：{ym:{rows,state}}

// ═══ 小工具 ═══
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
let _toastTimer=null;
function toast(msg,type){
  const t=$("toast");if(!t)return;
  const top=document.querySelector("dialog[open]");(top||document.body).appendChild(t); // 開著視窗時，提示要在視窗上面
  t.textContent=msg;t.className="toast show "+(type||"");clearTimeout(_toastTimer);_toastTimer=setTimeout(()=>{t.className="toast"},type==="err"?4200:2200);
}
function isSuper(){return !!user&&SUPER_ADMINS.includes(user.email)}
function isAdmin(){if(!user)return false;if(isSuper())return true;return CFG.admins.some(a=>a.email===user.email)}
function errText(e){const c=String(e&&e.code||"");return c.includes("permission")?"沒有權限":c.includes("unavailable")||/offline|network/i.test(String(e&&e.message))?"網路不通":(e&&e.message)||"原因不明"}

// ═══ 登入 ═══
/* 由 views.js 在畫面函式都備妥後呼叫；登入回呼可能很快就到，不能早於畫面 */
function startAdmin(){
  render();
  fbAuth.onAuthStateChanged(onUser);
  fbAuth.getRedirectResult().catch(()=>{});
}
function onUser(u){
  user=u;authReady=true;
  if(u){
    // 立刻寫入 users 集合，讓 displayName 可見
    fbDb.collection("users").doc(u.uid).set({
      displayName:u.displayName||"",email:u.email||"",photoURL:u.photoURL||"",
      lastLogin:firebase.firestore.FieldValue.serverTimestamp()
    },{merge:true}).catch(()=>{});
    loadAll();
  } else {
    // 登出後不留任何人的資料在畫面或記憶體
    USERS=[];LEAVES_DATA=[];leavesRequest++;leavesYM="";for(const k in LEAVES_BY_MONTH)delete LEAVES_BY_MONTH[k];
    CFG={units:[],rotations:[],leaveTypes:[],admins:[],visualFx:{enabled:true},wxAlerts:{}};cfgState="loading";usersState="loading";activeTab="today";
    render();
  }
}

function login(){
  const p=new firebase.auth.GoogleAuthProvider();
  fbAuth.signInWithPopup(p).catch(e=>{
    if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){
      fbAuth.signInWithRedirect(p);
    } else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request'){
      toast("登入失敗："+errText(e),"err");
    }
  });
}
function logout(){fbAuth.signOut()}

// ═══ 讀取 ═══
function readConfig(d){
  d=d||{};
  CFG.units=d.units||[];
  CFG.rotations=d.rotations||[];
  CFG.leaveTypes=d.leaveTypes||[];
  CFG.admins=d.admins||[];
  CFG.visualFx=d.visualFx&&typeof d.visualFx.enabled==='boolean'?d.visualFx:{enabled:true};
  CFG.wxAlerts=fullAlerts(d.wxAlerts);
}
/* 雲端可能缺欄位：以預設值補齊（timeWindows 是巢狀物件，逐項合併） */
function fullAlerts(w){
  const o=JSON.parse(JSON.stringify(WX_ALERTS_DEFAULTS));
  if(w&&typeof w==='object')for(const k in w){
    if(w[k]===undefined||w[k]===null)continue;
    if(k==='timeWindows'&&typeof w[k]==='object'){for(const a in w[k])if(Array.isArray(w[k][a]))o.timeWindows[a]=w[k][a]}
    else o[k]=w[k];
  }
  return o;
}
async function loadAll(){
  const who=user&&user.uid;cfgState="loading";usersState="loading";render();
  try{
    const doc=await fbDb.collection("config").doc("app").get();
    if(!user||user.uid!==who)return;
    readConfig(doc.exists?doc.data():{});cfgState="ready";
  }catch(e){
    if(!user||user.uid!==who)return;
    cfgState="error";render();return;
  }
  render();
  if(isAdmin())await loadUsers();
}
async function loadUsers(){
  const who=user&&user.uid;usersState="loading";
  try{
    const snap=await fbDb.collection("users").get();
    if(!user||user.uid!==who||!isAdmin())return;
    const rows=[];snap.forEach(s=>rows.push(AdminRoster.slim(s.id,s.data())));
    rows.sort((a,b)=>(b.lastLogin&&b.lastLogin.seconds||0)-(a.lastLogin&&a.lastLogin.seconds||0));
    USERS=rows;usersState="ready";
  }catch(e){if(!user||user.uid!==who)return;usersState="error"}
  render();
}
/* 今日人力要看的月份；同一個月只讀一次，重新整理時才重讀 */
function monthLeaves(ym){return LEAVES_BY_MONTH[ym]&&LEAVES_BY_MONTH[ym].rows||[]}
async function ensureLeaves(ym,force){
  const c=LEAVES_BY_MONTH[ym];if(!isAdmin()||c&&(c.state==='loading'||c.state==='ready'&&!force))return;
  const box=LEAVES_BY_MONTH[ym]={rows:c&&c.rows||[],state:'loading'};
  try{const snap=await fbDb.collection("leaves").where("ym","==",ym).get();if(LEAVES_BY_MONTH[ym]!==box)return;box.rows=leaveRows(snap);box.state='ready'}
  catch(e){if(LEAVES_BY_MONTH[ym]!==box)return;box.state='error'}
  if(activeTab==='today'||activeTab==='units'||activeTab==='users')render();
}
function leaveRows(snap){
  const rows=[];
  snap.forEach(d=>{const v=d.data();if(v.uid&&v.uid.startsWith("admin_"))return;rows.push({docId:d.id,...v})});
  return rows.sort((a,b)=>(a.date||"").localeCompare(b.date||"")||(a.ts&&a.ts.seconds||0)-(b.ts&&b.ts.seconds||0));
}
async function loadLeavesData(ym){
  if(!isAdmin())return;
  const request=++leavesRequest;
  leavesLoading=true;leavesError=false;LEAVES_DATA=[];
  if(activeTab==='leaves')render();
  try{
    const snap=await fbDb.collection("leaves").where("ym","==",ym).get();
    if(request!==leavesRequest||ym!==leavesYM||!isAdmin())return;
    LEAVES_DATA=leaveRows(snap);LEAVES_BY_MONTH[ym]={rows:LEAVES_DATA,state:'ready'};
  }catch(e){
    if(request!==leavesRequest||ym!==leavesYM)return;
    leavesError=true;
  }
  if(request!==leavesRequest||ym!==leavesYM)return;
  leavesLoading=false;
  if(activeTab==='leaves')render();
}

function changeLeavesMonth(delta){
  const[y,m]=leavesYM.split("-").map(Number);
  leavesYM=AdminRoster.keyOf(new Date(y,m-1+delta,1)).slice(0,7);
  loadLeavesData(leavesYM);
}
function setLeavesUnitFilter(v){leavesUnitFilter=v;render()}
function setLeavesTypeFilter(v){leavesTypeFilter=v;render()}

// ═══ 寫入設定 ═══
/* key：CFG 的欄位；fn：拿到目前的值，回傳新的值，回傳 undefined 代表不用改。
   畫面先改，成功後以雲端實際寫入的值為準；失敗就還原。回傳是否成功。 */
let _writing=0;
async function mutate(key,fn,done){
  if(cfgState!=="ready"){toast("設定還沒讀到，先不寫入，以免蓋掉雲端的資料","err");return false}
  const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),prev=copy(CFG[key]),next=fn(copy(prev));
  if(next===undefined)return false;
  CFG[key]=next;_writing++;render();
  const ref=fbDb.collection("config").doc("app");let ok=false;
  try{
    await fbDb.runTransaction(async tx=>{
      const doc=await tx.get(ref),d=doc.exists?doc.data():{},cur=key==='wxAlerts'?fullAlerts(d.wxAlerts):key==='visualFx'?(d.visualFx||{enabled:true}):(d[key]||[]);
      const v=fn(copy(cur));if(v===undefined)throw Object.assign(Error("這筆資料剛剛已經被改過，請重新整理後再試"),{stale:true});
      CFG[key]=v;tx.set(ref,{[key]:v,ts:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    });
    ok=true;if(done)toast(done,"ok");
  }catch(e){CFG[key]=prev;toast("沒有存成功，已還原："+(e.stale?e.message:errText(e)),"err")}
  _writing--;render();return ok;
}

// ═══ 單位 ═══
async function addUnit(){
  const el=$("newUnit"),v=(el.value||"").trim();
  if(!v)return toast("請輸入單位名稱","err");
  if(CFG.units.includes(v))return toast("這個單位已經有了","err");
  if(await mutate("units",a=>a.includes(v)?undefined:a.concat(v),`已新增「${v}」`)){const n=$("newUnit");if(n)n.value=""}
}
async function delUnit(v){
  const n=USERS.filter(u=>AdminRoster.unitOf(u)===v).length;
  if(!await ask({title:`刪除「${v}」？`,body:n?`有 <b>${n}</b> 位同事現在屬於這個單位。刪除後他們的資料不會消失，但選單裡不再有這個單位，要替他們改到別的單位。`:"目前沒有同事在這個單位。",ok:"刪除單位",danger:true}))return;
  mutate("units",a=>a.includes(v)?a.filter(x=>x!==v):undefined,"已刪除單位");
}

// ═══ 輪班規則 ═══
async function addRot(){
  const get=k=>($(k)&&$(k).value||"").trim(),id=get("newRotId"),name=get("newRotName"),nameId=get("newRotNameId")||name,hours=parseInt(get("newRotHours"))||12,cycle=AdminRoster.parseCycle(get("newRotCycle"));
  if(!cycle.length)return toast("先排出一輪的班","err");
  const bad=cycle.filter(s=>!AdminRoster.ORDER.includes(s));
  if(bad.length)return toast("週期只能用早、中、晚、休："+bad.join("、"),"err");
  if(!id||!name)return toast("代號和中文名稱要填","err");
  if(hours<1||hours>24)return toast("每班時數要在 1–24 之間","err");
  if(CFG.rotations.some(r=>r.id===id))return toast("代號「"+id+"」已經用過","err");
  return mutate("rotations",a=>a.some(r=>r.id===id)?undefined:a.concat({id,name,nameId,hours,cycle}),`已新增「${name}」`);
}
async function delRot(id){
  const r=CFG.rotations.find(x=>x.id===id);if(!r)return;
  const n=USERS.filter(u=>(u.lockedRt||u.rt)===id).length;
  if(!await ask({title:`刪除「${r.name}」？`,body:n?`有 <b>${n}</b> 位同事正在用這個規則。刪除後，<b>他們的班表會空白</b>，直到重新選擇規則。`:"目前沒有同事使用這個規則。",ok:"刪除規則",danger:true}))return;
  mutate("rotations",a=>a.some(x=>x.id===id)?a.filter(x=>x.id!==id):undefined,"已刪除輪班規則");
}

// ═══ 假別 ═══
async function addLT(){
  const name=($("newLTName").value||"").trim(),nameId=($("newLTNameId").value||"").trim()||name,step=parseFloat($("newLTStep").value)||1,otStr=($("newLTOT").value||"").trim(),otDeduct=otStr===""?null:parseFloat(otStr),color=$("newLTColor").value||"#607d8b";
  if(!name)return toast("請輸入中文名稱","err");
  if(otDeduct!==null&&!(otDeduct>=0&&otDeduct<=12))return toast("舊資料的加班時數要在 0–12 之間","err");
  // 保留中文與英數，其他符號（含 /、空白、.）轉成 _，再去頭尾底線
  const id=(name.toLowerCase().replace(/[\s/\\.#$\[\]]+/g,"_").replace(/^_+|_+$/g,""))||("lt_"+Date.now());
  if(CFG.leaveTypes.some(lt=>lt.id===id||lt.name===name))return toast("這個假別已經有了","err");
  const o={id,name,nameId,step,color};
  if(otDeduct!=null)o.otDeduct=otDeduct;
  return mutate("leaveTypes",a=>a.some(l=>l.id===id)?undefined:a.concat(o),`已新增「${name}」`);
}
async function delLT(id){
  const lt=CFG.leaveTypes.find(x=>x.id===id);if(!lt)return;
  if(!await ask({title:`刪除「${lt.name}」？`,body:`之後不能再請這個假。已經送出的請假紀錄會保留，但名稱會變成代號「${esc(id)}」。`,ok:"刪除假別",danger:true}))return;
  mutate("leaveTypes",a=>a.some(x=>x.id===id)?a.filter(x=>x.id!==id):undefined,"已刪除假別");
}

// ═══ 管理員 ═══
async function addAdmin(){
  if(!isSuper())return toast("只有超級管理員可以新增","err");
  const email=($("newAdEmail").value||"").trim().toLowerCase(),name=($("newAdName").value||"").trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return toast("Email 格式不對","err");
  if(SUPER_ADMINS.includes(email))return toast("他已經是超級管理員","err");
  if(CFG.admins.some(a=>a.email===email))return toast("他已經是管理員","err");
  if(!await ask({title:"新增這位管理員？",body:`<b>${esc(email)}</b> 會看到所有同事的班表、請假原因，也能修改全部設定。`,ok:"新增管理員"}))return;
  return mutate("admins",a=>a.some(x=>x.email===email)?undefined:a.concat({email,name}),"已新增管理員");
}
async function delAdmin(email){
  if(!isSuper())return toast("只有超級管理員可以移除","err");
  if(!await ask({title:"移除管理員權限？",body:`<b>${esc(email)}</b> 之後不能再進入後台。他自己的班表不受影響。`,ok:"移除權限",danger:true}))return;
  mutate("admins",a=>a.some(x=>x.email===email)?a.filter(x=>x.email!==email):undefined,"已移除管理員");
}

// ═══ 動畫與音效 ═══
async function toggleVisualFx(){
  const next=!(CFG.visualFx&&CFG.visualFx.enabled!==false);
  if(!await ask({title:next?"替所有人開啟動畫與音效？":"替所有人關閉動畫與音效？",body:next?"同事下次開啟班表時生效。":`會影響全部 <b>${USERS.length}</b> 位使用者，下次開啟班表時生效。`,ok:next?"全部開啟":"全部關閉",danger:!next}))return;
  mutate("visualFx",v=>({...v,enabled:next}),next?"已開啟動畫與音效":"已關閉動畫與音效");
}

// ═══ 天氣警報 ═══
function _wxNotifyKey(id){return 'notify'+id.charAt(0).toUpperCase()+id.slice(1)}
function _wxA(){if(!CFG.wxAlerts)CFG.wxAlerts=fullAlerts();return CFG.wxAlerts}
/* 連續調整（拉門檻、改時段）先集中，停手 0.5 秒後一次寫入；離開頁面前會先送出 */
let _wxTimer=null,_wxPatch=[];
function _wxQueue(fn){fn(_wxA());_wxPatch.push(fn);clearTimeout(_wxTimer);_wxTimer=setTimeout(_wxFlush,500)}
async function _wxFlush(){
  clearTimeout(_wxTimer);_wxTimer=null;if(!_wxPatch.length)return true;const list=_wxPatch;_wxPatch=[];
  return mutate("wxAlerts",w=>{list.forEach(f=>f(w));return w},"已儲存");
}
addEventListener("pagehide",()=>{if(_wxPatch.length)_wxFlush()});
async function _wxFlip(key){await _wxFlush();const v=_wxA()[key]===false;return mutate("wxAlerts",w=>({...w,[key]:v}))}
function wxToggleMaster(){return _wxFlip("master")}
function wxToggleNotifyMaster(){return _wxFlip("notifyEnabled")}
function wxToggle(id){return _wxFlip(id)}
function wxToggleNotify(id){return _wxFlip(_wxNotifyKey(id))}
function wxToggleQuietCritical(){return _wxFlip("quietIgnoreCritical")}
function wxToggleNoticeOverride(){return _wxFlip("typhoonAlertOnNotice")}
/* 門檻值超出合理範圍就拉回邊界，避免打錯數字讓警報永遠不響 */
function wxSetThr(key,val,min,max){
  let v=parseFloat(val);if(!Number.isFinite(v))return _wxA()[key];
  if(Number.isFinite(min))v=Math.max(min,v);if(Number.isFinite(max))v=Math.min(max,v);
  _wxQueue(w=>{w[key]=v});return v;
}
function wxSetStr(key,val){const v=String(val||'').trim();_wxQueue(w=>{w[key]=v})}
const _wxWin=(w,id)=>{if(!w.timeWindows)w.timeWindows={};if(!Array.isArray(w.timeWindows[id]))w.timeWindows[id]=[];return w.timeWindows[id]};
async function wxAddWindow(id){await _wxFlush();return mutate("wxAlerts",w=>{_wxWin(w,id).push({start:'07:00',end:'08:00'});return w})}
async function wxDelWindow(id,i){await _wxFlush();return mutate("wxAlerts",w=>{const a=_wxWin(w,id);if(!a[i])return undefined;a.splice(i,1);return w})}
function wxUpdWindow(id,i,field,val){if(!/^\d\d:\d\d$/.test(val))return;_wxQueue(w=>{const x=_wxWin(w,id)[i];if(x)x[field]=val})}
async function wxResetDefaults(){
  if(!await ask({title:"天氣警報全部恢復預設？",body:"門檻、偵測時段、靜音時段和每一項開關都會回到預設值，影響所有使用者。",ok:"恢復預設",danger:true}))return;
  clearTimeout(_wxTimer);_wxPatch=[];
  mutate("wxAlerts",()=>JSON.parse(JSON.stringify(WX_ALERTS_DEFAULTS)),"已恢復預設");
}

// ═══ 使用者 ═══
async function saveUserLock(id){
  const lu=$("lockUnit_"+id).value,lr=$("lockRt_"+id).value;
  try{
    const payload={lockedUnit:lu,lockedRt:lr};
    if(lu)payload.unit=lu;
    if(lr)payload.rt=lr;
    await fbDb.collection("users").doc(id).set(payload,{merge:true});
    const i=USERS.findIndex(x=>x.id===id);if(i>=0)USERS[i]={...USERS[i],...payload};
    toast("已儲存","ok");render();return true;
  }catch(e){toast("沒有存成功："+errText(e),"err");return false}
}
async function resetUserPos(id){
  const u=USERS.find(x=>x.id===id);if(!u)return;
  if(!await ask({title:`重設 ${u.displayName||u.email||"這位同事"} 的班次位置？`,body:"他下次開啟班表時，要重新告訴系統今天上什麼班。請假和備註不受影響。",ok:"重設位置",danger:true}))return;
  try{
    await fbDb.collection("users").doc(id).update({
      pos:firebase.firestore.FieldValue.delete(),
      ep:firebase.firestore.FieldValue.delete()
    });
    const i=USERS.findIndex(x=>x.id===id);if(i>=0){const o={...USERS[i]};delete o.pos;delete o.ep;USERS[i]=o}
    toast("已重設，他下次開啟時要重新設定","ok");render();return true;
  }catch(e){toast("沒有重設成功："+errText(e),"err");return false}
}
async function deleteUser(id){
  const u=USERS.find(x=>x.id===id);if(!u)return;
  if(!await ask({title:`永久刪除 ${u.displayName||u.email||"這位使用者"}？`,body:"會刪掉他存在雲端的班表設定、備註、加班和薪資資料，<b>無法復原</b>。他送出過的請假紀錄存在別的地方，不會一起刪除。",ok:"永久刪除",danger:true,check:"我知道刪除後無法復原"}))return;
  try{
    await fbDb.collection("users").doc(id).delete();
    USERS=USERS.filter(x=>x.id!==id);toast("已刪除","ok");render();return true;
  }catch(e){toast("沒有刪除成功："+errText(e),"err");return false}
}

// ═══ 註冊 service worker (PWA) ═══
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  });
}
