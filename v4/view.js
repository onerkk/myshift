/* MyShift v4 — 新視圖層（預覽：next.html）
   只重寫「畫面」：覆寫 app.js / schedule-experience.js 的同名全域視圖函式；
   資料、薪資、請假、天氣、同步等邏輯一律沿用原函式，不複製、不改動。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
var SHIFT_KEY={'早':'early','中':'mid','晚':'night','休':'off'};
function sk(s){return SHIFT_KEY[s]||'none'}
function two(n){return String(n).padStart(2,'0')}
function i3(name,size,fallback){return typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback}

/* ── 頂列 ── */
var _origPageBar=MyShiftNavigation.pageBar;
MyShiftNavigation.pageBar=function(){return ''}; /* 返回鍵併入 v4 頂列，不再有一條黏在上面蓋住內容的返回列 */
function todayShiftKey(){try{return sk(gs(TY,TM,TD))}catch(e){return 'none'}}
window.uiHeaderHtml=function(){
  var zh=lang==='zh',WK=t('wk'),dw=new Date(TY,TM-1,TD).getDay();
  var big=zh?TM+'月'+TD+'日':TD+'/'+TM,sub=zh?'週'+WK[dw]+' · '+TY:WK[dw]+' · '+TY;
  var bar=_origPageBar.call(MyShiftNavigation),dest=bar?((bar.match(/return-destination">([^<]*)</)||[])[1]||''):'';
  var back=bar?'<button class="v4-back" data-a="navBack" aria-label="'+(zh?'返回':'Kembali ke ')+dest+'">'+uiIcon('chevron',16)+'<span>'+(dest||(zh?'返回':'Kembali'))+'</span></button>':'';
  var marker='<span class="day-mark" aria-hidden="true"><i></i><b>'+TD+'</b></span>';
  return '<header class="v4-top'+(back?' has-back':'')+'">'+back+'<button class="v4-date" data-a="tabToday" aria-label="'+(zh?'回到今天':'Kembali ke hari ini')+'">' + (back?'':marker)+'<span class="date-stack"><strong>'+big+'</strong><span>'+sub+'</span></span></button>'
   +'<div class="v4-top-actions"><button class="v4-round appearance-toggle" onclick="MyShiftAppearance.cycle()" aria-label="'+(zh?'切換日夜外觀':'Ganti tampilan')+'">'+studioIcon('sun',18)+'</button>'
   +'<button class="v4-round v4-lang" data-a="lang" aria-label="'+(zh?'切換為印尼文':'Ganti ke bahasa Mandarin')+'">'+(zh?'中<i>ID</i>':'ID<i>中</i>')+'</button>'
   +'<button class="v4-round" data-a="tabMore" aria-label="'+(zh?'功能與設定':'Fitur dan pengaturan')+'">'+uiIcon('settings',20)+'</button></div></header>';
};

// The five places in the dock are the same modelled objects used on their pages.
function instrument(name){
  const object={today:'compass',calendar:'cal',pay:'wallet',weather:'wpartd',more:'grid'}[name];
  return typeof UI3D!=='undefined'?UI3D.icon(object,27):uiIcon(name,23);
}
/* ── 底部導覽 ── 同五個分頁與動作；強調色跟著今天的班別 */
window.uiBottomNavHtml=function(){
  var zh=lang==='zh',defs=[['today','tabToday','today',zh?'今天':'Hari ini'],['calendar','tabCalendar','calendar',zh?'班表':'Jadwal'],['pay','tabPay','pay',zh?'薪資':'Gaji'],['weather','tabWeather','weather',zh?'天氣':'Cuaca'],['more','tabMore','more',zh?'更多':'Lainnya']];
  return '<nav class="v4-nav v4-s-'+todayShiftKey()+'" aria-label="'+(zh?'主要導覽':'Main navigation')+'">'+defs.map(function(d){var on=UI_TAB===d[0];
    return '<button class="v4-nav-item'+(on?' on':'')+'" data-a="'+d[1]+'" aria-current="'+(on?'page':'false')+'"><span class="v4-nav-ic">'+instrument(d[2])+'</span><span class="v4-nav-tx">'+d[3]+'</span></button>'}).join('')+'</nav>';
};

/* ── 通知提示 ── 同原顯示條件與動作 */
window.notifyCtaHtml=function(){
  if(typeof Notification==='undefined'||S.step!=='cal')return'';
  var cfg=APP_CFG.wxAlerts||{},up=USER_PREFS||{};
  if(cfg.master===false||cfg.notifyEnabled===false||up.wxMaster===false||up.wxNotify===false||Notification.permission==='granted')return'';
  var dismissed=0;try{dismissed=parseInt(localStorage.getItem('_wxNotifyCtaDismiss'))||0}catch(e){}
  if(dismissed&&Date.now()-dismissed<7*24*3600*1000)return'';
  var zh=lang==='zh',denied=Notification.permission==='denied';
  return '<div class="v4-root v4-slab v4-notice"><span class="v4-notice-ic">'+i3('bell',42,uiIcon('bell',20))+'</span><div class="v4-notice-copy"><h2>'+(zh?'天氣與災防通知':'Notifikasi cuaca')+'</h2><p>'+(denied?(zh?'通知已被瀏覽器封鎖，可到手機系統設定開啟。':'Notifikasi diblokir. Aktifkan di pengaturan perangkat.'):(zh?'接收所在地的天氣與災防提醒；背景通知依裝置支援。':'Terima peringatan lokal. Notifikasi latar belakang bergantung pada perangkat.'))+'</p>'
   +(denied?'':'<button type="button" class="v4-notice-go" onclick="requestNotifyPermission()">'+(zh?'啟用通知':'Aktifkan notifikasi')+uiIcon('arrow',16)+'</button>')+'</div>'
   +'<button type="button" class="v4-notice-x" onclick="dismissWxNotifyCta()" aria-label="'+(zh?'暫時隱藏通知提示':'Tutup saran notifikasi')+'">✕</button></div>';
};

/* 拖曳天球儀時的讀數：該時刻 + 是否在班 + 逐時預報（有資料才顯示） */
window.MyShiftV4={scrubText:function(dt){
  var zh=lang==='zh',out=[(zh?(dt.getMonth()+1)+'/'+dt.getDate():dt.getDate()+'/'+(dt.getMonth()+1))+' '+two(dt.getHours())+':'+two(dt.getMinutes())];
  try{
    var on=false;for(var k=-1;k<=0;k++){var b=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());
      if(r.isWork){var st=b.getTime()+r.startMinute*6e4;if(dt>=st&&dt<st+r.shiftHours*36e5)on=true}}
    out.push(on?(zh?'上班中':'Bekerja'):(zh?'非上班時段':'Di luar shift'));
    if(typeof wxData!=='undefined'&&wxData&&!_wxStale()){
      var point=experienceWeatherAt(dt,wxData);
      if(point&&point.temp!==null)out.push(Math.round(point.temp)+'°');
      if(point&&point.pop!==null&&point.pop>=0&&point.pop<=100)out.push((zh?'降雨機率 ':'Hujan ')+Math.round(point.pop)+'%');
    }
  }catch(e){}
  return out.join(' · ');
}};
if(typeof render==='function')render();
})();
