/* MyShift v4 — 天氣頁（目前天氣／逐時／降雨／雨量站／多日預報／潮汐／警報）與各頁共用抬頭
   資料與判斷全部沿用原函式（_wxCurrentView、_rainObsMeta、evaluateWxAlerts、tidePhaseInfo、_normalPop…）；動作不變。
   新增：目前時刻的濕度／風速／陣風／雲量、未來 24 小時逐時列（標出你的上班時段）、多日預報溫度區間條。 */
(function(){
'use strict';
const obj=(name,size,fallback)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):fallback;
const two=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
function onShift(ms){
  const dt=new Date(ms);
  for(let k=-1;k<=0;k++){const b=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());
    if(r.isWork){const st=b.getTime()+r.startMinute*6e4;if(ms>=st&&ms<st+r.shiftHours*36e5)return true}}
  return false;
}

window._wxStatusHtml=function(){
  const zh=lang==='zh',d=wxData,stale=_wxStale(),offline=navigator.onLine===false;
  const status=_wxLoading?(zh?'更新中…':'Memperbarui…'):offline?(zh?'離線・顯示上次資料':'Offline · data tersimpan'):_wxErrorCode?(zh?'更新未成功・稍後自動重試':'Pembaruan gagal · dicoba otomatis'):stale?(zh?'資料較舊・等候更新':'Data lama · menunggu pembaruan'):(zh?'開啟時每 5 分鐘更新':'Diperbarui setiap 5 menit saat terbuka');
  const place=d?.place?.display||(d?Number(d.lat).toFixed(3)+', '+Number(d.lon).toFixed(3):'');
  const mode=d?.locationSource==='manual'?(zh?'手選地點':'Lokasi pilihan'):d?.locationSource==='last-known'?(zh?'最後定位':'Lokasi terakhir'):(zh?'定位':'Lokasi');
  return `<div class="v4-wxbar"><button type="button" class="v4-wxplace" onclick="openWxLocation()">${studioIcon('location',16)}<span><small>${esc(mode)}</small><b>${place?esc(place):(zh?'選擇地點':'Pilih tempat')}</b></span><em>${zh?'選擇地點':'Pilih tempat'}</em></button><div class="v4-wxlive${stale||offline||_wxErrorCode?' stale':''}${_wxLoading?' busy':''}" role="status" aria-live="polite"><span><i></i>${status}</span><button type="button" data-a="wxR" ${_wxLoading?'disabled':''}>${uiIcon('refresh',14)} ${zh?'更新':'Perbarui'}</button></div></div>`;
};

function hourlyStripHtml(d){
  if(!d||!Array.isArray(d.hTime))return'';
  const zh=lang==='zh',hour=new Date().setMinutes(0,0,0);
  const start=d.hTime.findIndex(t=>Date.parse(t)>=hour);
  if(start===-1)return '';
  const items=[],points=[],cur=_wxCurrentView(d);let any=false,lastDate='';
  for(let i=start;i<d.hTime.length&&items.length<24;i++){
    const ms=new Date(d.hTime[i]).getTime();if(!Number.isFinite(ms))continue;
    if(ms>=hour+24*36e5)break;
    const isNow=ms===hour;
    // 「現在」這一格跟最上面的大數字用同一個值，不顯示整點那一刻的
    const temp=isNow&&num(cur.exact)!==null?cur.exact:num(d.hTemp&&d.hTemp[i]),pop=d.hPrec?_normalPop(d.hPrec[i]):null,mm=num(d.hRain&&d.hRain[i]),code=isNow&&num(cur.code)!==null?num(cur.code):num(d.hCode&&d.hCode[i]),on=onShift(ms),dt=new Date(ms),dk=dt.getDate();
    if(on)any=true;
    points.push({ms,temp,pop,on,dt});
    const dayMark=lastDate!==''&&dk!==lastDate?`<span class="v4-dmark">${dt.getMonth()+1}/${dk}</span>`:'';lastDate=dk;
    items.push(`<div data-hour="${ms}" class="v4-hr${on?' on':''}${isNow?' now':''}${pop!==null&&pop>=70?' wet2':pop!==null&&pop>=40?' wet':''}" role="listitem" aria-label="${two(dt.getHours())}:00 ${temp!==null?Math.round(temp)+'°C':''} ${pop!==null?(zh?'降雨 ':'Hujan ')+pop+'%':''}${on?(zh?' 上班時段':' jam kerja'):''}"><small>${isNow?(zh?'現在':'Kini'):two(dt.getHours())}${dayMark}</small><i>${code!==null?studioWeatherIcon(code,22,typeof UI3D!=='undefined'&&UI3D.nightAt(ms,d)):'·'}</i><b>${temp!==null?Math.round(temp)+'°':'—'}</b><span class="pop"><u style="height:${pop===null?0:Math.max(4,pop)}%"></u></span><em${pop===null&&mm!==null?' class="mm"':''}>${pop===null?(mm!==null?(mm>=10?Math.round(mm):mm.toFixed(1))+'mm':'—'):pop+'%'}</em></div>`);
  }
  if(items.length<3)return'';
  const noPop=!points.some(pt=>pt.pop!==null),popSrc=noPop?'':_popSourceLabel(_popSourceAt(d,start),zh);
  return `<section class="v4-root x-card x-hours24"><div class="x-head"><h2>${zh?'逐時':'Per jam'}</h2><small>${noPop?(zh?'降雨機率暫時取不到，改列預估雨量':'Peluang hujan belum tersedia'):popSrc}</small></div><div class="v4-hrs" role="list">${items.join('')}</div>${any?`<p class="x-key"><i></i>${zh?'你的上班時段':'Jam kerja Anda'}</p>`:''}</section>`;
}

window.uiPrecipChartHtml=function(d){
  if(!d||!Array.isArray(d.hTime)||!Array.isArray(d.hPrec))return'';
  const zh=lang==='zh',hour=new Date().setMinutes(0,0,0);
  const start=d.hTime.findIndex(t=>Date.parse(t)>=hour);
  if(start===-1)return '';
  const pts=[];
  for(let i=start;i<d.hTime.length&&Date.parse(d.hTime[i])<hour+12*36e5&&pts.length<12;i++){
    const p=_normalPop(d.hPrec[i]);if(p===null)continue;
    pts.push({p,hour:String(d.hTime[i]).slice(11,13),src:_popSourceAt(d,i)});
  }
  if(pts.length<3)return'';
  const W=320,H=104,padX=10,base=78,barW=16,gap=(W-padX*2-barW*pts.length)/Math.max(1,pts.length-1),max=Math.max(...pts.map(x=>x.p));
  const bars=pts.map((x,i)=>{const h=Math.max(2,x.p/100*60),px=padX+i*(barW+gap),y=base-h,hot=x.p>=70?' high':x.p>=40?' mid':'';return `<g class="pb${hot}"><rect class="bg" x="${px.toFixed(1)}" y="${base-60}" width="${barW}" height="60" rx="8"/><rect x="${px.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="${Math.min(8,h/2).toFixed(1)}"/>${x.p===max&&max>0?`<text class="top" x="${(px+barW/2).toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle">${x.p}</text>`:''}<text x="${(px+barW/2).toFixed(1)}" y="98" text-anchor="middle">${i%2===0||i===pts.length-1?x.hour:''}</text></g>`}).join('');
  const source=pts.some(x=>x.src==='cwa')?(zh?'CWA 區間預報':'Interval CWA'):(zh?'模式預報':'Model');
  const values=pts.map(x=>`${x.hour}:00 ${x.p}%`).join('、');
  return `<div class="v4-root v4-slab v4-precip"><div class="v4-sec-head tight"><div><h2>${zh?'未來 12 小時降雨機率':'Hujan 12 jam'}</h2><p><span class="v4-badge">${source}</span></p></div><span class="v4-sec-count">${max}<small>% ${zh?'最高':'maks.'}</small></span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${zh?'降雨機率':'Kemungkinan hujan'}：${values}">${bars}</svg></div>`;
};

window.rainObsHtml=function(){
  const m=_rainObsMeta(_stationHere()?.rainObservation);if(!m)return'';
  const zh=lang==='zh',ro=m.ro,light=!!wxData&&_wxCurrentView().context.reason.startsWith('measured-light'),station=esc(ro.stationName||'雨量站'),town=esc([ro.countyName,ro.townName].filter(Boolean).join('')),dist=m.hasDistance?`${m.distanceKm.toFixed(m.distanceKm<10?1:0)}km`:'',obs=ro.obsTime?`${zh?'觀測':'Obs'} ${esc(_fmtTimeShort(ro.obsTime))}`:'';
  let state='remote',trust=zh?'測站較遠，僅供參考':'Reference only';
  if(m.local){state=m.raining||light?'raining':'local';trust=light?(zh?'雨很小，雨量站量不到，應該還在下':'Gerimis, terlalu kecil untuk diukur'):zh?(m.raining?'近站 10 分鐘內測得降雨':'近站實測'):(m.raining?'Stasiun dekat mencatat hujan selama 10 menit terakhir':'Stasiun terdekat')}
  else if(m.nearby){state='nearby';trust=zh?'鄰近測站參考':'Nearby reference'}
  else if(!m.fresh){state='stale';trust=zh?`資料約 ${Number.isFinite(m.ageMin)?m.ageMin:'--'} 分鐘前`:'Observation is stale'}
  const values=[[zh?'10 分鐘':'10m',m.r10],[zh?'1 小時':'1h',m.r1],[zh?'3 小時':'3h',m.r3],[zh?'24 小時':'24h',m.r24]];
  return `<div class="v4-root v4-slab v4-rain st-${state}">${`<div class="v4-sec-head"><span class="v4-sec-ic">${obj(state==='raining'?'wrain':'drop',40,studioIcon(state==='raining'?'rain':'location',19))}</span><div><h2>${zh?'即時雨量站':'Live rain station'}</h2><p>${trust}</p></div><span class="v4-badge${m.local?' ok':''}">${m.local?(zh?'本地實測':'Lokal'):(zh?'測站參考':'Ref')}</span></div>`}<div class="v4-rain-place"><b>${station}</b>${town?`<span>${town}</span>`:''}<small>${dist?`${zh?'距離':'Jarak'} ${dist} · `:''}${obs}</small></div><div class="v4-rain-grid">${values.map(([label,value])=>`<div><span>${label}</span><strong>${_rainMm(value)}</strong><small>mm</small></div>`).join('')}</div></div>`;
};

window.wxAlertHtml=function(){
  if(S.step!=='cal')return'';
  // 同縣市別的鄉鎮才有的特報：天氣頁說明一下就好，不佔今天頁的位置，也不算進數量
  const alerts=evaluateWxAlerts().filter(a=>!a.elsewhere||UI_TAB==='weather');if(!alerts.length)return'';const zh=lang==='zh',mine=alerts.filter(a=>!a.elsewhere).length,quiet=!mine; // 沒有一則是你這個鄉鎮的：收成一條，點開才看範圍和期限，不佔掉氣溫的位置
  const items=alerts.map(a=>{
    const level=['danger','warn','info'].includes(a.level)?a.level:'warn';
    // 每一項自成一塊，放不下就整塊換行，不留一條分隔線掛在行尾
    const detail=_limitText(String(a.detail||'').replace(/[📍⏰]/g,''),240).split(/\s*[｜|]\s*/).filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join(''),hue={'黃':'#ffd54a','橙':'#ff9d3c','紅':'#ff5a52','紫':'#b98cff'}[a.color];
    const badge=a.elsewhere?(zh?'同縣市':'Sekabupaten'):a.official?(a.regional?(zh?'縣市公告':'Tingkat kabupaten'):(zh?'官方警特報':'Resmi')):(a.realtimeObs?(zh?'測站實況':'Hasil ukur'):(a.officialForecast?(zh?'官方預報':'Prakiraan resmi'):(a.modelOnly?(zh?'模式參考':'Model'):'')));
    const more=a.bodyFull?`<details class="v4-alert-more"><summary>${zh?'查看官方說明':'Keterangan resmi (Mandarin)'}</summary><div>${esc(String(a.bodyFull).slice(0,700))}</div></details>`:'';
    if(quiet)return `<details class="v4-alert lv-${level}"><summary><span class="v4-alert-ic" aria-hidden="true">${studioAlertVisual(a.id)}</span><strong>${hue?`<i class="hue" style="--c:${hue}"></i>`:''}${esc(a.title)}</strong>${badge?`<span class="v4-badge">${badge}</span>`:''}${uiIcon('chevron',16)}</summary><div class="v4-alert-copy"><p class="bits">${detail}</p>${more}</div></details>`;
    return `<article class="v4-alert lv-${level}"><div class="v4-alert-ic" aria-hidden="true">${studioAlertVisual(a.id)}</div><div class="v4-alert-copy"><div class="v4-alert-title"><strong>${hue?`<i class="hue" style="--c:${hue}"></i>`:''}${esc(a.title)}</strong>${badge?`<span class="v4-badge">${badge}</span>`:''}</div><p class="bits">${detail}</p>${more}</div></article>`;
  }).join('');
  if(quiet)return `<div class="v4-root v4-slab v4-alerts quiet">${items}</div>`;
  return `<div class="v4-root v4-slab v4-alerts"><div class="v4-sec-head tight"><span class="v4-sec-ic">${obj('shield',40,studioIcon('shield',18))}</span><div><h2>${zh?'即時災防與天氣':'Bencana & cuaca'}</h2></div>${mine?`<span class="v4-sec-count">${mine}</span>`:''}</div>${items}</div>`;
};

window.wxHtml=function(){
  const zh=lang==='zh';
  if(!wxData)return `<div class="v4-root v4-slab v4-wxempty" aria-busy="${_wxLoading}"><div class="v4-wxempty-ic">${_wxLoading?'<span class="v4-spin"></span>':obj('wcloud',64,studioIcon('cloud',30))}</div><strong>${_wxLoading?(zh?'正在取得天氣':'Memuat cuaca'):(zh?'暫時無法取得天氣':'Cuaca belum tersedia')}</strong><p>${_wxLoading?(zh?'正在取得所在地的最新預報。':'Mencari lokasi dan data cuaca gratis.'):_wxErrorText()}</p><div class="v4-wxempty-actions"><button type="button" class="v4-btn primary" data-a="wxR" ${_wxLoading?'disabled':''}>${uiIcon('refresh',16)} ${zh?'重新載入':'Muat ulang'}</button><button type="button" class="v4-btn" onclick="openWxLocation()">${zh?'選擇地點':'Pilih tempat'}</button></div></div>`;
  const d=wxData,now=_wxCurrentView(d),wk=t('wk'),desc=zh?WXZ:WXD,updated=_wxTimeLabel(now.sourceTime||d.sourceTime||d.updatedAt);
  const idx=now.hourIndex??_wxHourIndex(),at=a=>idx>=0&&a?num(a[idx]):null;
  const hum=now.humidity??at(d.hHum),wind=now.wind??at(d.hWind),gust=now.gust??num(d.gust)??at(d.hGust),cloud=now.cloud??num(d.currentCloud)??at(d.hCloud);
    const dir=wind===0?null:now.windDirection??at(d.hWindDir);
  const sunNow=(()=>{try{return NatureEffects.solarPosition(Date.now(),num(d.lat),num(d.lon))}catch{return null}})();
  const isNight=sunNow?sunNow.elevation<-4:(new Date().getHours()<6||new Date().getHours()>=18);
  const wc=num(now.code),kind=wc===null?"unknown":wc>=95?"storm":(wc>=51&&wc<=67)||(wc>=80&&wc<=82)?"rain":wc===45||wc===48?"fog":wc>=68&&wc<=86?"snow":wc===3?"cloud":wc===1||wc===2?"partly":"clear";
  // 儀表：濕度／雲量是環形、風速是指向實際風去向的羅盤、陣風是蒲福風級條
  const beaufort=v=>[1,6,12,20,29,39,50,62,75,89,103,118].findIndex(x=>v<x)<0?12:[1,6,12,20,29,39,50,62,75,89,103,118].findIndex(x=>v<x);
  const ring=(v,kind)=>`<svg class="v4-gauge-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" class="trk"/><circle cx="22" cy="22" r="18" class="val ${kind}" style="stroke-dasharray:${(Math.max(0,Math.min(100,v))/100*113.1).toFixed(1)} 113.1"/></svg>`;
  const gauge=([label,v,u],k)=>{
    const val=Math.round(v);
    if(k===0||k===3)return `<div class="v4-gauge g-${k===0?'hum':'cloud'}">${ring(v,k===0?'hum':'cloud')}<span class="v4-gauge-v"><b>${val}<small>${u}</small></b></span><span class="v4-gauge-l">${label}</span></div>`;
    if(k===1)return `<div class="v4-gauge g-wind"><span class="v4-compass" aria-hidden="true"><i class="n">${zh?'北':'U'}</i>${dir===null?'':`<i class="arw" style="--deg:${Math.round(dir+180)}deg"></i>`}</span><span class="v4-gauge-v"><b>${val}<small>${u}</small></b></span><span class="v4-gauge-l">${dir===null?label:compass(dir,zh)}</span></div>`;
    const bf=beaufort(v);
    return `<div class="v4-gauge g-gust"><span class="v4-gustbar" aria-hidden="true">${Array.from({length:8},(_,j)=>`<i class="${j<Math.min(8,Math.ceil(bf*8/12))?'on':''}${j>=5?' hi':''}"></i>`).join('')}</span><span class="v4-gauge-v"><b>${val}<small>${u}</small></b></span><span class="v4-gauge-l">${label}${zh?` · ${bf} 級`:`<br>Bf ${bf}`}</span></div>`;
  };
  const todayKey=_nowHourKey().slice(0,10),lows=d.days.map(f=>num(f.lo)).filter(v=>v!==null),highs=d.days.map(f=>num(f.hi)).filter(v=>v!==null),mn=Math.min(...lows),mx=Math.max(...highs),span=Math.max(1,mx-mn);
  const wet=key=>{let m=null;(d.hTime||[]).forEach((s,k)=>{if(String(s).slice(0,10)!==key)return;const v=d.hPrec?_normalPop(d.hPrec[k]):null;if(v!==null&&(m===null||v>m))m=v});return m};
  const fc=d.days.map((f,i)=>{const dt=new Date(f.date+'T12:00:00'),dw=dt.getDay(),today=f.date===todayKey,lo=num(f.lo),hi=num(f.hi),ok=lo!==null&&hi!==null,s=gs(dt.getFullYear(),dt.getMonth()+1,dt.getDate()),pp=wet(f.date),key={'早':'early','中':'mid','晚':'night','休':'off'}[s]||'none';
    return `<button class="v4-fday x-fday v4-s-${key}${today?' today':''}${dw===0||dw===6?' we':''}" aria-label="${f.date} ${esc(studioShiftLabel(s))} ${esc(zh&&f.text||wxWord(f.code))} ${f.lo}–${f.hi}°C${pp!==null?` ${zh?'降雨':'hujan'} ${pp}%`:''}" onclick="wxDetailShow=true;wxDetailDay=${i};render();event.stopPropagation()"><span class="d"><b>${today?(zh?'今天':'Kini'):(zh?'週':'')+wk[dw]}</b><small>${zh?`${dt.getMonth()+1}/${dt.getDate()}`:`${dt.getDate()}/${dt.getMonth()+1}`}</small></span><i class="ic">${typeof UI3D!=='undefined'?UI3D.icon(UI3D.weather(f.code,false),38):studioWeatherIcon(f.code,24)}</i><span class="t"><b>${esc(wxWord(f.code,f.label))}</b><small><u>${s==='休'?(zh?'休':'Libur'):esc(uiShiftShort(s)||'')}</u>${pp!==null?`${zh?'雨':'<i class="dr"></i>'} ${pp}%`:''}</small></span><small class="lo">${ok?Math.round(lo)+'°':'—'}</small><span class="bar"><u style="left:${ok?((lo-mn)/span*100).toFixed(1):0}%;width:${ok?Math.max(8,(hi-lo)/span*100).toFixed(1):0}%"></u></span><strong class="hi">${ok?Math.round(hi)+'°':'—'}</strong></button>`}).join('');
  const sourceLink=d.provider==='met-no'?'https://www.met.no/en':'https://open-meteo.com/';
  const soon=nextHour(d,now,zh),popNow=d.hPrec&&idx>=0?_normalPop(d.hPrec[idx]):null,today=d.days.find(f=>f.date===todayKey)||d.days[0]||{},thumb=radarThumb(num(d.lat),num(d.lon));
  const gauges=[[zh?'濕度':'Lembap',hum,'%'],[zh?'風速':'Angin',wind,'km/h'],[zh?'陣風':'Hembusan',gust,'km/h'],[zh?'雲量':'Awan',cloud,'%']].map((m,k)=>m[1]===null?'':gauge(m,k)).join('');
  return `<section class="v4-root x-sky" data-sky aria-busy="${_wxLoading}"><button class="x-sky-main" onclick="showWxDetail()"><span class="x-sky-tx"><small data-k="when">${_wxStale()?(zh?'上次天氣資料':'Cuaca tersimpan'):(now.statusLabel||(zh?'目前模式預報':'Prakiraan saat ini'))}</small><strong><span data-k="temp">${now.temp??d.temp}</span><i>°C</i></strong><em data-k="desc">${esc(wxWord(now.code)||(zh?'天氣狀態待確認':'Condition unconfirmed'))}</em></span><span class="x-sky-ic" data-k="icon">${kind!=='unknown'&&typeof UI3D!=='undefined'?(UI3D.weather(wc,isNight)==='moon'&&window.MyShiftHeaven&&d.lat!=null?MyShiftHeaven.icon(Date.now(),d.lat,d.lon,108):UI3D.icon(UI3D.weather(wc,isNight),124)):''}</span></button>
    <div class="w-free" data-vista-swipe aria-hidden="true"></div>
    <div class="w-panel"><dl class="x-facts"><div><dt>${zh?'今天':'Hari ini'}</dt><dd>${num(today.hi)!==null?Math.round(today.hi)+'°':'—'}<small>${num(today.lo)!==null?Math.round(today.lo)+'°':'—'}</small></dd></div>${now.feels===null||now.feels===undefined?'':`<div><dt>${zh?'體感':'Terasa'}</dt><dd data-k="feel">${now.feels}°</dd></div>`}<div><dt>${zh?'降雨':'Hujan'}</dt><dd data-k="pop">${popNow===null?'—':popNow+'%'}</dd></div><div><dt>${zh?'風速':'Angin'}</dt><dd data-k="wind">${wind===null?'—':Math.round(wind)+'<u>km/h</u>'}</dd></div><div><dt>${zh?'濕度':'Lembap'}</dt><dd data-k="hum">${hum===null?'—':Math.round(hum)+'%'}</dd></div></dl>
    <div class="x-ribbon" data-ribbon role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="24" aria-valuenow="0" aria-valuetext="${zh?'現在':'Sekarang'}" aria-label="${zh?'拖動看接下來 24 小時的天氣':'Geser untuk melihat cuaca 24 jam'}"></div>
    <p class="x-hint">${zh?'拖動看那一小時的天氣，背景會跟著變':'Geser: angka dan latar ikut berubah'}</p>${now.note?`<p class="v4-wxnow-note">${esc(now.note)}</p>`:''}</div></section>`
   +(window.MyShiftBolt?MyShiftBolt.card():'')+uiShiftWeatherHtml()
   +`<a class="v4-root x-card x-radar${soon.wet?' wet':''}" href="radar2.html"><span class="x-radar-map" aria-hidden="true"><i class="x-radar-tilt"${thumb.pin}><img src="./images/radar3d/relief-mid.webp?v=441" alt="" loading="lazy">${thumb.url?`<img class="echo" src="${esc(thumb.url)}" alt="">`:''}<u></u></i></span><span class="x-radar-tx"><small>${thumb.time?`${zh?'雷達實測':'Radar'} ${thumb.time}`:(zh?'即時雷達':'Radar langsung')}</small><b>${soon.text}</b><em>${zh?'打開立體雷達':'Buka radar 3D'}${uiIcon('chevron',15)}</em></span></a>`
   +hourlyStripHtml(d)
   +`<section class="v4-root x-card x-days"><div class="x-head"><h2>${zh?d.days.length+' 日預報':'Prakiraan '+d.days.length+' hari'}</h2><small>${zh?'點一天看逐時':'Ketuk untuk per jam'}</small></div>${fc}${d.dayRangeEstimated?`<p class="v4-note">${zh?'備援高低溫取自可用預報時段；較遠日期未提供的逐時欄位保持空白。':'Suhu min/maks dari jam prakiraan tersedia; jam tanpa data tetap kosong.'}</p>`:''}</section>`
   +(gauges?`<section class="v4-root x-card x-dials"><div class="x-head"><h2>${zh?'現在的空氣':'Udara sekarang'}</h2><small>${esc(now.briefLabel||now.sourceLabel)}</small></div><div class="v4-gauges">${gauges}</div></section>`:'')
   +rainObsHtml()+tideHtml()
   +`<section class="v4-root x-card x-source">${_wxStatusHtml()}${sourcesHtml(d,now,updated,zh)}<p class="v4-credit"><a href="https://opendata.cwa.gov.tw/" target="_blank" rel="noopener noreferrer">${zh?'中央氣象署開放資料':'Data terbuka CWA'}</a> · <a href="${sourceLink}" target="_blank" rel="noopener noreferrer">${esc(d.source||'Open-Meteo')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p></section>`;
};
/* 接下來一小時會不會下雨。有雷達推估（radar/nowcast.js）時說得出大約幾分鐘後，和立體雷達頁同一套算法、同一句話；
   還沒載入或抓不到時，用氣象署雷達外推＋附近雨量站現在是乾是濕。都沒有就不下結論，請使用者打開雷達看。 */
function nextHour(d,now,zh){
  const gauge=_stationHere(d)?.rainObservation,O=typeof WxOfficial!=='undefined'?WxOfficial:null,near=O?O.ground(gauge):'none',ground=now.stationWet?'now':near,sofar=near==='none'?0:O.sofar(ground,gauge.rain1h),next=d.outlook&&d.outlook.next&&Date.now()-d.outlook.next.at<45*60000?d.outlook.next:null;
  const lat=num(d.lat),lon=num(d.lon);
  // 「現在有沒有雨」還看了氣象站的文字和前幾次讀數；留給雷達頁用，兩頁才不會一個說在下、一個說剛停
  try{localStorage.setItem('_rainNow',JSON.stringify({ts:Date.now(),lat,lon,wet:!!now.stationWet}))}catch(e){}
  const live=window.MyShiftNowcast&&lat!==null&&lon!==null?MyShiftNowcast.read(lat,lon,ground==='now'):null,r=live&&RadarField.settle(live,{ground,sofar,mm:next?next.value||0:null});
  if(r)return{wet:r.level==='wet',text:RadarField.say(r,zh).main};
  const s=typeof WxBlend!=='undefined'?WxBlend.outlook(d,Date.now(),gauge):null;return{wet:!!s&&s.state==='wet',text:soonText(s,zh,now.stationWet)};
}
function soonText(s,zh,raining){
  const h='<span>1 小時內</span>';
  if(raining)return !s||s.state==='unknown'?(zh?'現在有雨':'Sedang hujan'):s.chance>=60?(zh?`<span>現在有雨，</span>${h}<span>還會下</span>`:'Sedang hujan, masih berlanjut'):s.chance>=50?(zh?`<span>現在有雨，</span>${h}<span>可能還會下</span>`:'Sedang hujan, mungkin masih berlanjut'):(zh?`<span>現在有雨，</span>${h}<span>可能會停</span>`:'Sedang hujan, mungkin segera reda');
  if(!s||s.state==='unknown')return zh?'幾分鐘後會下雨？':'Kapan akan hujan?';
  if(s.strong)return zh?`<span>強雨區靠近，</span>${h}<span>很可能下大雨</span>`:'Hujan lebat mendekat, dalam 1 jam';
  const again=s.ground==='past'||s.ground==='now';
  if(s.state==='wet')return again?(zh?`<span>雨剛停，</span>${h}<span>很可能再下</span>`:'Baru reda, kemungkinan hujan lagi'):(zh?`${h}<span>很可能下雨</span>`:'Kemungkinan besar hujan dalam 1 jam');
  if(s.state==='maybe')return again?(zh?`<span>雨剛停，</span>${h}<span>可能再下</span>`:'Baru reda, mungkin hujan lagi'):(zh?`${h}<span>可能下雨</span>`:'Mungkin hujan dalam 1 jam');
  if(s.state==='slight')return again?(zh?'<span>雨剛停，</span><span>多半不會再下</span>':'Baru reda, mungkin tidak hujan lagi'):(zh?`${h}<span>頂多飄幾滴雨</span>`:'1 jam ke depan paling gerimis');
  return zh?`${h}<span>應該不會下雨</span>`:'1 jam ke depan sepertinya kering';
}
/* 每個數字從哪裡來、多新；以及用實測算出來的平均誤差（計算方式見 scripts/accuracy/README.md）。 */
const TRUST=[['1 小時後氣溫','1 jam lagi',.42,1.33],['3 小時後氣溫','3 jam lagi',.69,1.39],['明天最高溫','Maks besok',.96,1.43],['明天最低溫','Min besok',.87,1.34],['第 4 天高低溫','Hari ke-4',1.03,1.51],['第 7 天高低溫','Hari ke-7',1.2,1.58]];
const ODDS=[20,30,50,70,90];
function sourcesHtml(d,now,updated,zh){
  const o=now.reading,f=d.official,near=f&&f.near,at=ms=>ms?_wxTimeLabel(ms):'—',next=d.outlook&&d.outlook.next,rows=[];
  if(now.weatherObserved&&o)rows.push([zh?'測站實測':'Stasiun',updated,(o.stations||[{name:o.stationName,km:o.distanceKm}]).map(s=>`${esc(s.name)} ${Number(s.km).toFixed(1)} km`).join(zh?'、':', ')]);
  if(f)rows.push([zh?`氣象署${f.scope==='county'?'縣市':'鄉鎮'}預報`:'Prakiraan CWA',at(near&&near.modified||f.week&&f.week.modified),zh?`${esc([f.county,f.town].filter(Boolean).join(' '))}・逐時 3 天、一週高低溫、降雨機率`:`${esc(f.town||f.county||'')} · 3 hari per jam, 7 hari`]);
  rows.push([(d.models||[]).length>1?'ECMWF＋ICON':esc(d.source||'Open-Meteo'),at(d.updatedAt),f?(zh?'補足官方沒有的時段，並和官方加權':'Melengkapi dan dibobot dengan data CWA'):zh?'這個地點沒有氣象署預報，只用模式':'Hanya model untuk lokasi ini']);
  if(next)rows.push([zh?'雷達 1 小時雨量':'Radar 1 jam',at(next.at),zh?'氣象署用雷達回波外推':'Ekstrapolasi radar CWA']);
  const real=typeof WxBlend!=='undefined'?WxBlend.realRain:null;
  return `<dl class="x-from">${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd><p>${r[2]}</p></div>`).join('')}</dl>`
    +(f&&f.kind==='cwa-town'&&real?`<details class="x-exact"><summary><span><b>${zh?'這份預報有多準':'Seberapa akurat?'}</b><small>${zh?'用 259 天的測站實測算出來的':'Dihitung dari 259 hari pengukuran'}</small></span>${uiIcon('chevron',15)}</summary>
      <h3>${zh?'平均差幾度':'Selisih rata-rata'}</h3><ul class="x-err">${TRUST.map(r=>`<li><span>${zh?r[0]:r[1]}</span><i style="--v:${(r[2]/1.7*100).toFixed(0)}%;--o:${(r[3]/1.7*100).toFixed(0)}%"></i><b>${r[2].toFixed(1)}°</b></li>`).join('')}</ul><p class="x-errkey"><span><i></i>${zh?'現在的算法':'Metode sekarang'}</span><span><u></u>${zh?'只用單一模式時':'Hanya satu model'}</span></p>
      <h3>${zh?'氣象署說的機率，實際下了幾成':'Peluang CWA vs kenyataan'}</h3><ol class="x-odds">${ODDS.map(p=>`<li><small>${zh?'報':''}${p}%</small><i style="--v:${real(p)}%"></i><b>${real(p)}%</b></li>`).join('')}</ol>
      <p>${zh?'8 個測站（鹽水、新營、臺南、嘉義、臺中、臺北、花蓮、臺東），2025/11/29–2026/8/18。雨量站最小刻度 0.5 mm，毛毛雨可能沒算到。':'8 stasiun, 29/11/2025–18/8/2026. Gerimis di bawah 0,5 mm mungkin tidak terukur.'}</p></details>`:'');
}
/* 雷達縮圖：最新一張 RainViewer 實測疊在立體地形上，同時推估接下來一小時。只在天氣頁打開時才載入；失敗就只顯示地形 */
const PARTS=['./radar/field.js?v=468','./radar/nowcast.js?v=466'];let parts=null,looked=0;
const part=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no(new Error(src))};document.head.appendChild(e)});
function radarThumb(lat,lon){
  const n=64,ok=lat!==null&&lon!==null,x=ok?(lon+180)/360*n-53:-1,y=ok?(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n-27.125:-1,inside=x>0&&x<1&&y>0&&y<1;
  if(inside&&Date.now()-looked>60000&&typeof fetch==='function'&&typeof document!=='undefined'&&!document.hidden&&navigator.onLine!==false&&UI_TAB==='weather'){looked=Date.now();
    parts=parts||PARTS.reduce((p,src)=>p.then(()=>part(src)),Promise.resolve()).catch(e=>{parts=null;throw e});
    parts.then(()=>MyShiftNowcast.refresh(lat,lon)).then(fresh=>{if(fresh&&UI_TAB==='weather')render()}).catch(()=>{})}
  const last=inside&&window.MyShiftNowcast?MyShiftNowcast.latest():null,dt=last&&new Date(last.time);
  return{url:last?last.url:'',time:last?two(dt.getHours())+':'+two(dt.getMinutes()):'',pin:inside?` style="--px:${(x*100).toFixed(1)}%;--py:${(y*100).toFixed(1)}%"`:' data-nopin'};
}

window.tideHtml=function(){
  const zh=lang==='zh';
  if(tideErr)return'';if(wxData&&!tideData&&!tideErr)return `<div class="v4-root v4-slab v4-tide loading">${studioIcon('wave',21)}<span>${zh?'潮汐資料載入中':'Memuat pasang surut'}</span></div>`;if(!tideData||!tideData.tides||!tideData.tides.length)return'';
  const wk=t('wk'),phase=tidePhaseInfo(),byDate={};tideData.tides.forEach(x=>{if(!byDate[x.date])byDate[x.date]=[];byDate[x.date].push(x)});
  const today=_nowHourKey().slice(0,10),dates=Object.keys(byDate).sort().filter(d=>d>=today).slice(0,7),far=num(tideData.km),target=phase&&phase.target,targetTime=target&&target.item.time?target.item.time.slice(11,16):'--:--',targetHeight=target&&Number.isFinite(+target.item.height)?`${target.item.height}cm`:'—',phaseDetail=phase&&target?(phase.key==='high'||phase.key==='low'?(zh?`${phase.targetLabel}時刻附近 · ${targetTime}`:`Sekitar ${phase.targetLabel} · ${targetTime}`):(zh?`距${phase.targetLabel}約 ${phase.duration}`:`Menuju ${phase.targetLabel} ${phase.duration}`)):'',progress=phase&&phase.progress!==null?Math.round(phase.progress*100):50;
  const fc=dates.map((date,i)=>{const dt=new Date(date+'T00:00:00+08:00'),items=byDate[date],hi=items.filter(x=>x.type==='滿潮').sort((a,b)=>b.height-a.height)[0],lo=items.filter(x=>x.type==='乾潮').sort((a,b)=>a.height-b.height)[0];return `<button class="v4-tday${date===today?' today':''}" onclick="showTideDetail('${date}');event.stopPropagation()"><span>${date===today?(zh?'今天':'Hari ini'):wk[dt.getDay()]}</span><b class="hi">${hi?hi.time.slice(11,16):'--:--'}<small>${zh?'滿':'P'}</small></b><b class="lo">${lo?lo.time.slice(11,16):'--:--'}<small>${zh?'乾':'S'}</small></b></button>`}).join('');
  return `<div class="v4-root v4-slab v4-tide"><button class="v4-tide-head" aria-expanded="${!tideCollapsed}" onclick="toggleTide();event.stopPropagation()"><span class="v4-sec-ic">${obj('wave',40,studioIcon('wave',21))}</span><span class="c"><strong>${esc(tideData.station)} ${zh?'潮汐':'Pasut'}</strong><small>${zh?'氣象署預報':'Prakiraan CWA'}${far===null?'':zh?`・離你 ${far<10?far.toFixed(1):Math.round(far)} 公里`:` · ${far<10?far.toFixed(1):Math.round(far)} km`}</small></span><em>${tideCollapsed?(zh?'展開':'Buka'):(zh?'收合':'Tutup')} ${uiIcon('chevron',15)}</em></button><button class="v4-tide-status ${phase?phase.key:''}" onclick="showTideDetail('${dates[0]||''}');event.stopPropagation()"><span class="arrow">${phase&&phase.key==='rising'?'↗':phase&&phase.key==='falling'?'↘':phase&&phase.key==='high'?'▲':'▼'}</span><span class="c"><small>${zh?'目前預報潮況':'Prakiraan saat ini'}</small><strong>${phase?phase.state:(zh?'計算中':'Menghitung')}</strong><em>${phaseDetail}</em></span><span class="n"><strong>${targetHeight}</strong><small>${zh?'下一潮位':'Berikutnya'} ${targetTime}</small></span><i class="p"><b style="width:${progress}%"></b></i></button>${tideCollapsed?'':`${uiTideCurveHtml()}<div class="v4-tdays">${fc}</div><button class="v4-btn wide ghost" onclick="showTideDetail('${dates[0]||''}');event.stopPropagation()">${zh?'查看七日完整潮位':'Lihat detail 7 hari'} ${uiIcon('arrow',14)}</button>`}</div>`;
};

/* 版面編排（v4）：與原 rCal 相同的模組，一個都不少；只調整順序 —— 警報與雨具提醒往前、目前天氣放天氣頁最上面。 */
const compass=(deg,zh)=>{if(deg===null)return'';const i=Math.round(((deg%360)+360)%360/45)%8;return zh?['北','東北','東','東南','南','西南','西','西北'][i]+'風':['U','TL','T','Tg','S','BD','B','BL'][i]};
/* 頁首：目前天氣與地點。後面的景色是整個 App 共用的背景（v4/vista.js），這裡只負責把地點交給它。 */
function localSkyHtml(){
  const zh=lang==='zh',d=wxData,place=d?.place||{},town=place.town||place.display||'';
  const lat=num(d?.lat),lon=num(d?.lon),located=lat!==null&&lon!==null&&Math.abs(lat)<=90&&Math.abs(lon)<=180,V=window.MyShiftVista;
  if(located)V?.locate(lat,lon);
  const view=d?_wxCurrentView(d):null,i=view?.hourIndex??-1,fresh=d&&!_wxStale();
  const wind=fresh?num(view.wind??d.hWind?.[i]):null,cloud=fresh?num(view.cloud??d.currentCloud??d.hCloud?.[i]):null;
  const bearing=fresh&&wind!==0?num(view.windDirection??d.hWindDir?.[i]):null;
  const code=fresh?view.code:null,temp=fresh?num(view.temp??d.temp):null;
  const desc=code!==null&&code!==undefined?((zh?WXZ:WXD)[code]||''):'';
  const info=[cloud===null?'':(zh?'雲量 ':'Awan ')+Math.round(cloud)+'%',wind===null?'':(compass(bearing,zh)?compass(bearing,zh)+' ':'')+Math.round(wind)+' km/h'].filter(Boolean);
  const detail=info.length?info.join(' · '):fresh?(view.statusLabel||''):d?(zh?'上次資料已過期':'Data kedaluwarsa'):(zh?'等候所在地天氣資料':'Menunggu cuaca setempat');
  const pin='<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9.8" r="2.3" fill="currentColor"/></svg>';
  return `<section class="local-sky" aria-label="${zh?'目前天氣與地點':'Cuaca dan lokasi'}"><div class="sky-caption"><button type="button" class="ls-place" onclick="openWxLocation()" aria-label="${esc((town||'')+' '+(zh?'選擇地點':'Pilih lokasi'))}">${pin}<strong>${esc(town||(zh?'選擇地點':'Pilih lokasi'))}</strong>${uiIcon('chevron',13)}</button>${temp!==null?`<button class="ls-now" type="button" data-a="tabWeather" aria-label="${esc((zh?'查看天氣':'Cuaca')+' '+Math.round(temp)+'° '+desc)}"><b>${Math.round(temp)}°</b><em>${esc(desc)}</em></button>`:''}<small>${esc(detail)}</small></div></section>`;
}
window.rCal=function(){
  const zh=lang==='zh',opt=f=>typeof f==='function'?f():'';let content='';
  if(UI_TAB==='calendar')content=uiCalendarPageHtml();
  else if(UI_TAB==='pay'){
    content=`${salaryEstHtml(PAY_VIEW.y,PAY_VIEW.m)}${MyShiftV4.annualBar()}`;
  }else if(UI_TAB==='weather'){
    content=`${opt(window.wxAlertHtml)}${wxHtml()}<button type="button" class="v4-root x-card x-row x-solo" data-a="prefs">${obj('bell',44,uiIcon('bell',22))}<span><strong>${zh?'天氣與警報設定':'Pengaturan cuaca'}</strong><small>${zh?'選擇要提醒的災防與天氣項目':'Pilih peringatan yang ingin diterima'}</small></span>${uiIcon('chevron',16)}</button>${opt(window.notifyCtaHtml)}`;
  }else if(UI_TAB==='more'){
    content=`${fbBarHtml()}${uiMoreHtml(S.yr,S.mo)}${window.MyShiftUpdate?MyShiftUpdate.footer():''}`;
  }else{
    content=uiTodayPageHtml();
  }
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent),showI=(!!DP||isIOS)&&!S.instH;
  const install=showI?`<div class="v4-root v4-slab v4-install"><img src="${IMG.icon}" alt=""><span><b>${t('instT')}</b><small>${DP?t('instS'):t('instSi')}</small></span>${DP?`<button class="v4-btn primary" data-a="inst">${t('instB')}</button>`:''}<button class="v4-notice-x" data-a="hideI" aria-label="${zh?'關閉安裝提示':'Tutup saran instalasi'}">✕</button></div>`:'';
  return `<div class="app-shell" data-screen="${UI_TAB}">${typeof MyShiftNavigation!=='undefined'?MyShiftNavigation.pageBar():''}<div class="sky-deck">${uiHeaderHtml()}${localSkyHtml()}</div><main class="app-main screen-${UI_TAB}" id="main-content">${content}${install}</main>${uiBottomNavHtml()}</div>`;
};
if(typeof render==='function')render();
})();
