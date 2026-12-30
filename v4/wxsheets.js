/* MyShift v4 — 逐時天氣、潮汐明細
   上半部是立體長廊（diorama.js）：左右滑＝時間往前往後，大數字跟著中間那一小時走；下面是這一天的重點，點哪一列就飛到那一小時。
   完整 24 小時數字收在「逐時數字表」。資料與判斷沿用原 wxDetailHtml／tideDetailHtml；.wx-detail／.wx-detail-sheet 類名保留（導覽模組與捲動鎖定依賴）。 */
(function(){
'use strict';
const DIO=(typeof window!=='undefined'?window:globalThis).MyShiftDiorama,two=n=>String(n).padStart(2,'0');
const obj=(name,size)=>typeof UI3D!=='undefined'?UI3D.icon(name,size):'',onShift=ms=>!!DIO.shiftAt(ms),SK={'早':'early','中':'mid','晚':'night'};
// Browser back and day changes recreate the tab strip. Keep its active date in view,
// independent of the main vertical scroll position.
function tabs(html,zh){
  requestAnimationFrame(()=>{
    const tab=document.querySelector('#mr .v4-daytabs .active');
    if(!tab)return;
    const row=tab.parentElement;
    row.scrollLeft+=tab.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-tab.offsetWidth)/2;
  });
  return `<div class="detail-day-tabs v4-daytabs" role="group" aria-label="${zh?'選擇日期':'Pilih tanggal'}">${html}</div>`;
}

/* 縮圖列用的天色：由當地太陽高度決定 */
function skyTone(ms){
  const q=typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,wxData&&wxData.lat,wxData&&wxData.lon):null,h=new Date(ms).getHours(),e=q?q.elevation:(h>=6&&h<18?35:-25);
  const T=[[-14,[16,26,66]],[-4,[74,66,126]],[2,[228,138,96]],[14,[120,178,226]],[45,[74,152,226]]];if(e<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(e<=T[i][0]){const a=T[i-1],b=T[i],t=(e-a[0])/(b[0]-a[0]);return a[1].map((v,k)=>Math.round(v+(b[1][k]-v)*t))}return T[4][1];
}
const mapCells=(list,h1)=>Array.from({length:24},(_,h)=>{const p=list.find(q=>q.h===h),ms=h1+h*36e5,s=DIO.shiftAt(ms);return`<i class="${s?'v4-s-'+SK[s]+' on':''}" style="--k:rgb(${skyTone(ms)});--p:${p&&p.pop!==null&&p.pop!==undefined?p.pop:0}">${h%6===0?`<s>${two(h)}</s>`:''}</i>`}).join('');
/* 連續的小時併成一段：[起, 迄(含)] */
function runs(list,ok){const o=[];for(const p of list)if(ok(p)){const l=o[o.length-1];if(l&&l.b===p.h-1&&l.s===p.shift){l.b=p.h;l.v.push(p)}else o.push({a:p.h,b:p.h,s:p.shift,v:[p]})}return o}
const range=v=>{const q=v.map(p=>p.temp).filter(x=>x!==null);if(!q.length)return'';const a=Math.round(Math.min(...q)),b=Math.round(Math.max(...q));return a===b?a+'°':a+'–'+b+'°'},best=(v,k)=>v.reduce((m,p)=>p[k]!==null&&(m===null||p[k]>m[k])?p:m,null);
const hh=h=>two(h)+':00',row=(go,icon,title,text,cls='')=>`<button type="button" class="x-tell ${cls}" data-dio-go="${go}">${obj(icon,44)}<span><strong>${title}</strong><small>${text}</small></span>${uiIcon('chevron',15)}</button>`;
/* 這一天的重點：上班時段、雨、冷熱、風。只從逐時預報整理，沒有資料就不寫 */
function tellsWx(list,zh,isToday){
  const o=[],part=list.length<24,nowH=isToday?new Date().getHours():-1,pct=p=>p?Math.round(p.pop)+'%':'';
  for(const r of runs(list,p=>p.shift)){const w=best(r.v,'pop'),mm=r.v.reduce((n,p)=>n+(p.mm||0),0);o.push(row(Math.max(r.a,r.b>=nowH?Math.max(nowH,r.a):r.a),UI3D.shift(r.s),`${zh?r.s+'班':'Jam kerja'} ${hh(r.a)}–${r.b===23?'24:00':hh(r.b+1)}`,[range(r.v),w?(zh?'降雨最高 ':'hujan maks ')+pct(w):mm?(zh?'預估雨量 ':'hujan ')+mm.toFixed(1)+' mm':''].filter(Boolean).join(' · '),'v4-s-'+SK[r.s]))}
  const wet=runs(list.map(p=>({...p,shift:''})),p=>p.pop!==null&&p.pop>=40),top=best(list,'pop'),mm=list.reduce((n,p)=>n+(p.mm||0),0);
  if(wet.length){const w=best(wet.flatMap(r=>r.v),'pop');o.push(row(w.h,'umbrella',zh?'可能下雨的時段':'Jam berpeluang hujan',wet.slice(0,3).map(r=>`${hh(r.a)}–${r.b===23?'24:00':hh(r.b+1)}`).join(zh?'、':', ')+` · ${zh?'最高 ':'maks '}${pct(w)}`,'wet'))}
  else if(top)o.push(row(top.h,'umbrella',zh?(part?'剩下的時間降雨機率都低於 40%':'降雨機率整天都低於 40%'):'Peluang hujan di bawah 40%',`${zh?'最高 ':'Maks '}${pct(top)}（${hh(top.h)}）`));
  else if(list.some(p=>p.mm!==null)){const w=best(list,'mm');o.push(row(w.h,'umbrella',zh?'沒有降雨機率，只有預估雨量':'Hanya perkiraan curah hujan',`${zh?(part?'剩下的時間約 ':'整天約 '):'Total '}${mm.toFixed(1)} mm`))}
  const hot=best(list,'temp'),cold=list.reduce((m,p)=>p.temp!==null&&(m===null||p.temp<m.temp)?p:m,null);
  if(hot&&cold)o.push(row(hot.h,hot.temp>=33?'wheat':cold.temp<=12?'wcold':'sun',zh?`${part?'剩下的時間 ':'最熱 '}${part?Math.round(cold.temp)+'–'+Math.round(hot.temp)+'°':Math.round(hot.temp)+'°、最冷 '+Math.round(cold.temp)+'°'}`:`Maks ${Math.round(hot.temp)}°, min ${Math.round(cold.temp)}°`,`${zh?'最熱在 ':'Terpanas '}${hh(hot.h)}${zh?'，最冷在 ':', terdingin '}${hh(cold.h)}`));
  const g=best(list,'gust');if(g)o.push(row(g.h,'wind',zh?`陣風最大 ${Math.round(g.gust)} km/h`:`Angin maks ${Math.round(g.gust)} km/h`,`${hh(g.h)}${zh?' 最強':' terkuat'}`));
  return o.join('');
}
const facts=(a)=>`<div class="x-hfacts">${a.map(q=>`<div>${obj(q[0],36)}<span><small data-r="${q[1]}t">${q[2]}</small><b data-r="${q[1]}">—</b></span></div>`).join('')}</div>`;
const stage=(kind,date,start,label,max,slots,zh,extra='',attr='',over='',line='')=>`<div class="x-dio x-dio-${kind}" data-dio="${kind}" data-date="${date}" data-start="${start}"${attr}><div class="x-dio-stage"><div class="x-dio-read" aria-hidden="true"><p data-r="when"></p><strong data-r="temp"></strong><span data-r="desc"></span></div>
   ${over}<div class="x-dio-pin" aria-hidden="true"><i></i></div><div class="x-dio-track" tabindex="0" role="slider" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="0"><div class="x-dio-rail">${line}${slots}${extra}</div></div></div>`;

window.jumpWeatherHour=function(which){const n=document.querySelector(which==='now'?'#mr .x-nowpin':'#mr .x-slot.on');if(n)DIO.go(which==='now'?new Date().getHours():Number(n.dataset.h))};
window.wxDetailHtml=function(){
  if(!wxDetailShow||!wxData)return'';
  const zh=lang==='zh',desc=zh?WXZ:WXD,day=wxData.days[wxDetailDay];if(!day)return'';
  const today=day.date,windowH=Number(wxData._popWindowH)||null,nowKey=_nowHourKey();
  let rows='';let anyShift=false,hasNow=false;
  for(let h=0;h<24;h++){
    const k=today+'T'+two(h)+':00',i=wxData.hTime.indexOf(k);if(i<0)continue;
    const tv=wxData.hTemp&&WeatherData.num(wxData.hTemp[i])!==null?Math.round(Number(wxData.hTemp[i])):null;
    const pop=_normalPop(wxData.hPrec&&wxData.hPrec[i]),src=_popSourceAt(wxData,i);
    const popBadge=src==='cwa'?(zh?`官方${windowH?` ${windowH}h`:''}`:`CWA${windowH?` ${windowH}h`:''}`):(src==='open-meteo'||src==='met-no'?(zh?'模式':'Model'):'');
    const wind=wxData.hGust&&WeatherData.num(wxData.hGust[i])!==null?Math.round(Number(wxData.hGust[i])):null;
    const hum=wxData.hHum&&WeatherData.num(wxData.hHum[i])!==null?Math.round(Number(wxData.hHum[i])):null;
    const mmv=wxData.hRain?WeatherData.num(wxData.hRain[i]):null;const code=WeatherData.num(wxData.hCode?.[i]),on=onShift(new Date(k).getTime()),isNow=String(nowKey).slice(0,13)===k.slice(0,13);
    if(on)anyShift=true;if(isNow)hasNow=true;
    rows+=`<div class="v4-hrow${on?' on':''}${isNow?' now':''}${pop!==null&&pop>=70?' wet2':pop!==null&&pop>=40?' wet':''}" role="row"><span class="h" role="cell">${isNow?(zh?'現在':'Kini'):two(h)+':00'}</span><span class="w" role="cell" title="${esc(wxWord(code,wxData.hText&&wxData.hText[i]))}">${code===null?'':studioWeatherIcon(code,18)}<b>${tv===null?'--':tv+'°'}</b></span><span class="p wx-pop-cell" role="cell">${pop===null?(mmv!==null?`<em class="mm">${zh?'預估 ':''}${mmv>=10?Math.round(mmv):mmv.toFixed(1)} mm</em>`:'<em>--</em>'):`<i><u style="width:${Math.max(3,pop)}%"></u></i><b class="wx-pop-value">${pop}%</b>${popBadge?`<small class="wx-pop-badge ${src==='cwa'?'official':'model'}">${popBadge}</small>`:''}`}</span><span class="g" role="cell">${wind===null?'--':wind+'<small>km/h</small>'}</span><span class="u" role="cell">${hum===null?'--':hum+'<small>%</small>'}</span></div>`;
  }
  const dayTabs=wxData.days.map((d,i)=>{const dt=new Date(d.date+'T00:00:00');return `<button type="button" class="detail-day-tab${i===wxDetailDay?' active':''}" aria-pressed="${i===wxDetailDay}" aria-label="${esc(d.date)}" onclick="wxDetailDay=${i};render();event.stopPropagation()"><span>${d.date===nowKey.slice(0,10)?(zh?'今天':'Hari ini'):(zh?'週':'')+t('wk')[dt.getDay()]}</span>${typeof UI3D!=='undefined'&&WeatherData.num(d.code)!==null?UI3D.icon(UI3D.weather(d.code,false),30):''}<b>${WeatherData.num(d.hi)??'—'}°<em>${WeatherData.num(d.lo)??'—'}°</em></b><small>${zh?`${dt.getMonth()+1}/${dt.getDate()}`:`${dt.getDate()}/${dt.getMonth()+1}`}</small></button>`}).join('');
  const hasCwa=Array.isArray(wxData.hPopSource)&&wxData.hPopSource.some((v,i)=>v==='cwa'&&String(wxData.hTime[i]||'').startsWith(today));
  const official=day.source==='cwa';
  const sourceNote=(official?(zh?'高低溫與天氣採中央氣象署預報，並用 ECMWF、ICON 兩個模式和附近測站校正。':'Suhu dan cuaca dari CWA, dikoreksi dengan model ECMWF, ICON dan stasiun terdekat. '):'')
    +(hasCwa?(zh?`降雨機率是${wxData._cwaScope==='county'?'縣市':'鄉鎮'}預報原始的 ${windowH||3} 小時值；雨量站只顯示實況，不會改寫預報。`:'Peluang hujan mengikuti interval CWA; hasil stasiun tidak mengubah prakiraan.'):(zh?'氣象署的降雨機率只到第 3 天，這一天用模式值，並依過去實際下雨的比例換算過；沒有資料的欄位保持空白，不視為 0%。':'Peluang hujan CWA hanya 3 hari; hari ini memakai model yang sudah dikalibrasi. Kolom kosong berarti data belum tersedia.'));
  const uvWord=v=>zh?(v<=2?'低量':v<=5?'中量':v<=7?'高量':v<=10?'過量':'危險'):(v<=2?'rendah':v<=5?'sedang':v<=7?'tinggi':v<=10?'sangat tinggi':'ekstrem');
  const say=[zh&&day.text||wxWord(day.code),`${day.lo}–${day.hi}°`,Number.isFinite(day.uv)&&day.uv!==null?`${zh?'紫外線':'UV'} ${day.uv} ${uvWord(day.uv)}`:''].filter(Boolean).map(s=>`<span>${esc(s)}</span>`).join(' · ');
  const place=(wxData.place&&wxData.place.display)||_gpsPlaceText(),updated=_wxTimeLabel(wxData.sourceTime||wxData.updatedAt);
  const list=DIO.hoursOf(wxData,today),sc=DIO.scaleOf(list),isToday=today===nowKey.slice(0,10),nh=new Date().getHours(),first=list.find(p=>p.shift),start=isToday?nh:first?first.h:12,h0=new Date(today+'T00:00').getTime();
  const slots=Array.from({length:24},(_,h)=>{const p=list.find(q=>q.h===h);return `<div class="x-slot${p&&p.shift?' on v4-s-'+SK[p.shift]:''}${isToday&&h<nh?' past':''}" data-h="${h}">${p&&p.temp!==null?`<b style="bottom:${(DIO.BASE+DIO.yOf(sc,p.temp)*DIO.S+7).toFixed(1)}px">${Math.round(p.temp)}°</b>`:''}<span>${p&&p.code!==null&&typeof UI3D!=='undefined'?UI3D.icon(UI3D.weather(p.code,UI3D.nightAt(p.ms)),32):''}</span><em${p&&p.pop!==null&&p.pop>=40?' class="wet"':''}>${!p?'—':p.pop!==null?Math.round(p.pop)+'%':p.mm!==null?(p.mm>=10?Math.round(p.mm):p.mm.toFixed(1))+'mm':'—'}</em><s>${two(h)}</s></div>`}).join('');
  return `<div class="wx-detail" onclick="closeWxDetail()"><div class="wx-detail-sheet v4-wxsheet" onclick="event.stopPropagation()"><header class="v4-sheet-head"><div><p>${esc(place||'GPS')} · ${zh?'更新':'Diperbarui'} ${esc(updated)}</p><h2 class="wx-detail-title">${zh?'逐時天氣':'Cuaca per jam'}</h2></div></header>
   ${tabs(dayTabs,zh)}<p class="x-daysay">${say}</p>
   ${list.length?`${stage('wx',today,start,zh?'選擇時刻，左右滑動':'Geser untuk memilih jam',23,slots,zh,isToday?`<i class="x-nowpin" style="--h:${(nh+new Date().getMinutes()/60).toFixed(2)}"><s>${zh?'現在':'Kini'}</s></i>`:'','','',DIO.lineWx(wxData,today))}
    <div class="x-dio-map" aria-hidden="true">${mapCells(list,h0)}<u></u></div>${facts([['umbrella','pop',zh?'降雨機率':'Hujan'],['wind','wind',zh?'陣風':'Angin'],['drop','hum',zh?'濕度':'Lembap']])}<p class="x-dio-by" data-dio-by></p></div>
    <div class="x-tells">${tellsWx(list,zh,isToday)}</div>`:`<p class="v4-empty">${zh?'這一天沒有逐時資料。':'Tidak ada data per jam.'}</p>`}
   <details class="x-raw"><summary>${zh?'逐時數字表':'Tabel per jam'}${uiIcon('chevron',15)}</summary><div class="v4-hgrid" role="table" aria-label="${zh?'逐時預報':'Per jam'}"><div class="v4-hrow head" role="row"><span role="columnheader">${zh?'時間':'Jam'}</span><span role="columnheader">${zh?'天氣':'Cuaca'}</span><span role="columnheader">${zh?'降雨':'Hujan'}</span><span role="columnheader">${zh?'陣風':'Angin'}</span><span role="columnheader">${zh?'濕度':'Lembap'}</span></div>${rows||`<p class="v4-empty">${zh?'這一天沒有逐時資料。':'Tidak ada data per jam.'}</p>`}</div>${anyShift?`<p class="v4-wxsheet-key"><i></i>${zh?'綠色底＝你的上班時段':'Hijau = jam kerja Anda'}</p>`:''}</details>
   <p class="wx-source-note v4-note">${sourceNote}</p>
   <div class="v4-wxsheet-rain">${rainObsHtml()}</div>
   <button class="modal-done v4-btn primary wide" onclick="closeWxDetail()">${t('done')}</button></div></div>`;
};

window.tideDetailHtml=function(){
  if(!tideDetailShow||!tideData||!tideData.tides)return'';
  const zh=lang==='zh',wk=t('wk'),byDate={};
  tideData.tides.forEach(x=>{if(!byDate[x.date])byDate[x.date]=[];byDate[x.date].push(x)});
  const today=_nowHourKey().slice(0,10),dates=Object.keys(byDate).sort().filter(d=>d>=today).slice(0,7),selDate=typeof tideDetailDay==='string'&&dates.includes(tideDetailDay)?tideDetailDay:dates[0]||today,ev=DIO.tideEvents(tideData),all=ev.filter(e=>dates.includes(e.date)).map(e=>e.h);
  const items=(byDate[selDate]||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)),now=Date.now(),h0=new Date(selDate+'T00:00').getTime(),lo=all.length?Math.min(...all):0,hi=all.length?Math.max(...all):1;
  const day=ev.filter(e=>e.date===selDate),spanOf=d=>{const v=ev.filter(e=>e.date===d).map(e=>e.h);return v.length>1?Math.max(...v)-Math.min(...v):null},sp=spanOf(selDate),rank=sp===null?0:1+dates.map(spanOf).filter(v=>v!==null&&v>sp).length,k=.92/Math.max(40,hi-lo),yb=cm=>(DIO.BASE+(.92+(cm-lo)*k)*DIO.S).toFixed(1);
  const rows=day.map(e=>{const past=e.ms<now,m=Math.round((e.ms-now)/6e4),q=((e.ms-h0)/36e5).toFixed(2);
    return `<button type="button" class="x-ex v4-trow ${e.hi?'hi':'lo'}${past?' past':''}${!past&&!day.some(z=>z.ms>=now&&z.ms<e.ms)&&selDate===today?' next':''}" data-dio-go="${q}"><i></i><span><small>${e.hi?(zh?'滿潮':'Pasang'):(zh?'乾潮':'Surut')}</small><b>${e.time}</b></span><strong>${e.h}<small>cm</small></strong>${selDate===today?`<em>${past?(zh?'已過':'Lewat'):m>=60?`${Math.floor(m/60)}${zh?' 小時 ':'j '}${m%60}${zh?' 分後':'m'}`:`${m}${zh?' 分後':'m'}`}</em>`:''}</button>`}).join('');
  const dayTabs=dates.map(d=>{const dt=new Date(d+'T00:00:00'),v=spanOf(d);return `<button type="button" class="detail-day-tab${d===selDate?' active':''}" aria-pressed="${d===selDate}" aria-label="${esc(d)}" onclick="tideDetailDay='${d}';render();event.stopPropagation()"><span>${d===today?(zh?'今天':'Hari ini'):(zh?'週':'')+wk[dt.getDay()]}</span><i class="x-span7" style="--v:${v===null?0:(v/Math.max(1,hi-lo)*100).toFixed(0)}%"></i><small>${zh?`${dt.getMonth()+1}/${dt.getDate()}`:`${dt.getDate()}/${dt.getMonth()+1}`}</small></button>`}).join('');
  const wx=typeof wxData!=='undefined'&&wxData?DIO.hoursOf(wxData,selDate):[],lv=[-300,-200,-150,-100,-50,0,50,100,150,200,300].filter(c=>c>=lo-8&&c<=hi&&(hi-lo<=150||c%100===0)).map(c=>`<i class="x-lv${c===0?' zero':''}" style="bottom:${yb(c)}px">${c>0?'+':''}${c}</i>`).join('');
  const slots=Array.from({length:25},(_,h)=>{const s=h<24?DIO.shiftAt(h0+h*36e5):'';const p=wx.find(q=>q.h===h);return `<div class="x-slot${s?' on v4-s-'+SK[s]:''}" data-h="${h}"><span>${p&&p.code!==null&&typeof UI3D!=='undefined'?UI3D.icon(UI3D.weather(p.code,UI3D.nightAt(p.ms)),32):''}</span><em${p&&p.pop!==null&&p.pop>=40?' class="wet"':''}>${p&&p.pop!==null?Math.round(p.pop)+'%':''}</em><s>${two(h%24)}</s></div>`}).join('');
  const flags=day.map(e=>`<i class="x-flag ${e.hi?'hi':'lo'}" style="--h:${((e.ms-h0)/36e5).toFixed(3)};bottom:${yb(e.h)}px"><b>${e.time}</b><small>${e.hi?(zh?'滿潮':'Pasang'):(zh?'乾潮':'Surut')} ${e.h}</small></i>`).join('')+(selDate===today?`<i class="x-nowpin" style="--h:${((now-h0)/36e5).toFixed(2)}"><s>${zh?'現在':'Kini'}</s></i>`:'');
  const start=selDate===today?((now-h0)/36e5).toFixed(2):day.length?((day[0].ms-h0)/36e5).toFixed(2):12,phase=selDate===today&&typeof tidePhaseInfo==='function'?tidePhaseInfo():null;
  return `<div class="wx-detail" onclick="closeTideDetail()"><div class="wx-detail-sheet v4-wxsheet tide" onclick="event.stopPropagation()"><header class="v4-sheet-head"><div><p>${zh?'中央氣象署潮位預報':'Prakiraan CWA'}</p><h2 class="wx-detail-title">${esc(tideData.station)} ${zh?'潮汐':'Pasang surut'}${phase?`<em class="x-phase ${phase.key}">${phase.state}</em>`:''}</h2></div></header>${tabs(dayTabs,zh)}
   ${day.length?`${stage('tide',selDate,start,zh?'選擇時刻，左右滑動':'Geser untuk memilih jam',24,slots,zh,flags,` data-lo="${lo}" data-hi="${hi}"`,lv,DIO.lineTide(ev,h0,lo,hi))}<p class="x-dio-by" data-dio-by></p></div>
   <div class="x-exs v4-trows">${rows}</div>${sp===null?'':`<p class="x-spanline">${obj('wave',40)}<span><strong>${zh?`這天潮差 ${sp} 公分`:`Beda pasang ${sp} cm`}</strong><small>${rank===1?(zh?`這 ${dates.length} 天裡最大`:`Terbesar dalam ${dates.length} hari`):rank===dates.length?(zh?`這 ${dates.length} 天裡最小`:`Terkecil dalam ${dates.length} hari`):zh?`這 ${dates.length} 天裡第 ${rank} 大`:`Peringkat ${rank} dari ${dates.length} hari`}</small></span></p>`}`:`<p class="v4-empty">${zh?'這一天沒有潮汐資料。':'Tidak ada data.'}</p>`}
   <p class="v4-note">${zh?`滿潮、乾潮的時間與高度是中央氣象署預報，${tideData.msl?'以當地平均海平面為基準':'以臺灣高程系統為基準'}；兩者之間的水位線是餘弦推估，不是照片裡的水面高度；${selDate===today&&ev[0]&&ev[0].est?`今天第一次${ev[1]&&ev[1].hi?'滿潮':'乾潮'}以前的水位，是用同一個潮在之後兩天的預報往回推，通常差幾公分；`:''}海邊活動請以現場為準。`:`Waktu dan tinggi pasang/surut dari CWA (datum Taiwan). Garis di antaranya adalah perkiraan, bukan tinggi air di foto; ${selDate===today&&ev[0]&&ev[0].est?'tinggi air sebelum pasang/surut pertama hari ini dihitung mundur dari dua hari berikutnya; ':''}perhatikan kondisi nyata di laut.`}</p><button class="modal-done v4-btn primary wide" onclick="closeTideDetail()">${t('done')}</button></div></div>`;
};
if(typeof render==='function')render();
})();
