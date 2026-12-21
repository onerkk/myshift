/* MyShift v4 — 逐時天氣彈窗、潮汐明細彈窗
   資料與判斷同原 wxDetailHtml／tideDetailHtml；.wx-detail／.wx-detail-sheet 類名保留（導覽模組與捲動鎖定依賴）。
   新增：當日氣溫曲線、上班時段標示、目前這一小時標示、潮位高度條。選地點對話框由原函式建立，樣式在 skin.css。 */
(function(){
'use strict';
const two=n=>String(n).padStart(2,'0');
function onShift(ms){
  const dt=new Date(ms);
  for(let k=-1;k<=0;k++){const b=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());
    if(r.isWork){const st=b.getTime()+r.startMinute*6e4;if(ms>=st&&ms<st+r.shiftHours*36e5)return true}}
  return false;
}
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
window.jumpWeatherHour=function(which){
  const root=document.querySelector('#mr .v4-wxsheet');
  const row=root?.querySelector(which==='now'?'.v4-hrow.now':'.v4-hrow.on');
  if(!row)return;
  const pinned=['.sheet-returnbar','.v4-hrow.head'].reduce((n,key)=>n+(root.querySelector(key)?.offsetHeight||0),0);
  root.scrollTo({top:root.scrollTop+row.getBoundingClientRect().top-root.getBoundingClientRect().top-pinned-8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};

window.wxDetailHtml=function(){
  if(!wxDetailShow||!wxData)return'';
  const zh=lang==='zh',desc=zh?WXZ:WXD,day=wxData.days[wxDetailDay];if(!day)return'';
  const today=day.date,windowH=Number(wxData._popWindowH)||null,nowKey=_nowHourKey();
  let rows='';const temps=[];let anyShift=false,hasNow=false;
  for(let h=0;h<24;h++){
    const k=today+'T'+two(h)+':00',i=wxData.hTime.indexOf(k);if(i<0)continue;
    const tv=wxData.hTemp&&WeatherData.num(wxData.hTemp[i])!==null?Math.round(Number(wxData.hTemp[i])):null;
    const pop=_normalPop(wxData.hPrec&&wxData.hPrec[i]),src=_popSourceAt(wxData,i);
    const popBadge=src==='cwa'?(zh?`官方${windowH?` ${windowH}h`:''}`:`CWA${windowH?` ${windowH}h`:''}`):(src==='open-meteo'||src==='met-no'?(zh?'模式':'Model'):'');
    const wind=wxData.hGust&&WeatherData.num(wxData.hGust[i])!==null?Math.round(Number(wxData.hGust[i])):null;
    const hum=wxData.hHum&&WeatherData.num(wxData.hHum[i])!==null?Math.round(Number(wxData.hHum[i])):null;
    const mmv=wxData.hRain?WeatherData.num(wxData.hRain[i]):null;const code=WeatherData.num(wxData.hCode?.[i]),on=onShift(new Date(k).getTime()),isNow=String(nowKey).slice(0,13)===k.slice(0,13);
    if(tv!==null)temps.push({h,t:tv});if(on)anyShift=true;if(isNow)hasNow=true;
    rows+=`<div class="v4-hrow${on?' on':''}${isNow?' now':''}${pop!==null&&pop>=70?' wet2':pop!==null&&pop>=40?' wet':''}" role="row"><span class="h" role="cell">${isNow?(zh?'現在':'Kini'):two(h)+':00'}</span><span class="w" role="cell" title="${esc(desc[code]||'')}">${code===null?'':studioWeatherIcon(code,18)}<b>${tv===null?'--':tv+'°'}</b></span><span class="p wx-pop-cell" role="cell">${pop===null?(mmv!==null?`<em class="mm">${zh?'預估 ':''}${mmv>=10?Math.round(mmv):mmv.toFixed(1)} mm</em>`:'<em>--</em>'):`<i><u style="width:${Math.max(3,pop)}%"></u></i><b class="wx-pop-value">${pop}%</b>${popBadge?`<small class="wx-pop-badge ${src==='cwa'?'official':'model'}">${popBadge}</small>`:''}`}</span><span class="g" role="cell">${wind===null?'--':wind+'<small>km/h</small>'}</span><span class="u" role="cell">${hum===null?'--':hum+'<small>%</small>'}</span></div>`;
  }
  let curve='';
  if(temps.length>=4){
    const W=320,H=90,px=10,mn=Math.min(...temps.map(x=>x.t)),mx=Math.max(...temps.map(x=>x.t)),sp=Math.max(1,mx-mn),X=h=>px+h/23*(W-px*2),Y=t=>14+(mx-t)/sp*(H-50);
    // Missing hourly forecasts leave a break in both the curve and its shaded area.
    const runs=[];
    temps.forEach((v,i)=>{
      if(!i||v.h!==temps[i-1].h+1)runs.push([]);
      runs[runs.length-1].push([X(v.h),Y(v.t)]);
    });
    const paths=runs.map(pts=>{
      const x=pts[0][0].toFixed(1),y=pts[0][1].toFixed(1);
      if(pts.length===1)return `<circle cx="${x}" cy="${y}" r="2" fill="#ffd27a"/>`;
      let path=`M ${x} ${y}`;
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],b=pts[i],m=((a[0]+b[0])/2).toFixed(1);
        path+=` C ${m} ${a[1].toFixed(1)}, ${m} ${b[1].toFixed(1)}, ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      }
      return `<path d="${path} L ${pts[pts.length-1][0].toFixed(1)} ${H-20} L ${x} ${H-20} Z" fill="url(#v4tc)"/><path d="${path}" fill="none" stroke="#ffd27a" stroke-width="2.2" stroke-linecap="round"/>`;
    }).join('');
    const hi=temps.reduce((a,b)=>b.t>a.t?b:a),lo=temps.reduce((a,b)=>b.t<a.t?b:a);
    curve=`<div class="v4-tcurve"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${zh?`當日氣溫 ${mn}–${mx}°C`:`Suhu ${mn}–${mx}°C`}"><defs><linearGradient id="v4tc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient></defs>${paths}<circle cx="${X(hi.h).toFixed(1)}" cy="${Y(hi.t).toFixed(1)}" r="3.4" fill="#ff9c6e"/><text x="${Math.min(W-14,Math.max(14,X(hi.h))).toFixed(1)}" y="${(Y(hi.t)-6).toFixed(1)}" text-anchor="middle" class="hi">${hi.t}°</text><circle cx="${X(lo.h).toFixed(1)}" cy="${Y(lo.t).toFixed(1)}" r="3.4" fill="#8fd3ff"/><text x="${Math.min(W-14,Math.max(14,X(lo.h))).toFixed(1)}" y="${(Y(lo.t)+14).toFixed(1)}" text-anchor="middle" class="lo">${lo.t}°</text>${[0,6,12,18].map(h=>`<text x="${X(h).toFixed(1)}" y="${H-2}" text-anchor="${h===0?'start':'middle'}">${two(h)}</text>`).join('')}</svg></div>`;
  }
  const dayTabs=wxData.days.map((d,i)=>{const dt=new Date(d.date+'T00:00:00');return `<button type="button" class="detail-day-tab${i===wxDetailDay?' active':''}" aria-pressed="${i===wxDetailDay}" aria-label="${esc(d.date)}" onclick="wxDetailDay=${i};render();event.stopPropagation()">${d.date===nowKey.slice(0,10)?(zh?'今天':'Hari ini'):t('wk')[dt.getDay()]}<small>${dt.getMonth()+1}/${dt.getDate()}</small></button>`}).join('');
  const hasCwa=Array.isArray(wxData.hPopSource)&&wxData.hPopSource.some((v,i)=>v==='cwa'&&String(wxData.hTime[i]||'').startsWith(today));
  const sourceNote=hasCwa?(zh?`降雨機率採中央氣象署${wxData._cwaScope==='county'?'縣市':'鄉鎮'}預報原始${windowH?windowH+' 小時':'區間'}值；雨量站只顯示實況，不會改寫預報。`:`Peluang hujan mengikuti interval CWA. Hasil pengamatan stasiun tidak mengubah prakiraan.`):(zh?`本日 CWA 降雨機率暫無資料，採 ${esc(wxData.source||'Open-Meteo')} 模式；未提供的機率保持空白，不視為 0%。`:`Peluang hujan CWA belum tersedia. Model ${esc(wxData.source||'Open-Meteo')} digunakan. Kolom kosong berarti data belum tersedia.`);
  const place=(wxData.place&&wxData.place.display)||_gpsPlaceText(),updated=_wxTimeLabel(wxData.sourceTime||wxData.updatedAt);
  return `<div class="wx-detail" onclick="closeWxDetail()"><div class="wx-detail-sheet v4-wxsheet" onclick="event.stopPropagation()"><header class="v4-sheet-head"><div><p>${esc(place||'GPS')} · ${zh?'更新':'Diperbarui'} ${esc(updated)}</p><h2 class="wx-detail-title">${zh?'逐時天氣與降雨區間':'Cuaca per jam dan hujan'}</h2></div><span class="v4-wxsheet-range">${WeatherData.num(day.lo)??'—'}°<i></i>${WeatherData.num(day.hi)??'—'}°</span></header>
   ${tabs(dayTabs,zh)}${curve}
   ${hasNow||anyShift?`<div class="hour-jump">
      ${hasNow?`<button type="button" onclick="jumpWeatherHour('now')">${studioIcon('clock',15)}${zh?'目前時段':'Jam ini'}</button>`:''}
      ${anyShift?`<button type="button" onclick="jumpWeatherHour('work')">${studioIcon('event',15)}${zh?'首個上班時段':'Jam kerja pertama'}</button>`:''}
    </div>`:''}
   <div class="v4-hgrid" role="table" aria-label="${zh?'逐時預報':'Per jam'}"><div class="v4-hrow head" role="row"><span role="columnheader">${zh?'時間':'Jam'}</span><span role="columnheader">${zh?'天氣':'Cuaca'}</span><span role="columnheader">${zh?'降雨區間':'Hujan'}</span><span role="columnheader">${zh?'陣風':'Angin'}</span><span role="columnheader">${zh?'濕度':'Lembap'}</span></div>${rows||`<p class="v4-empty">${zh?'這一天沒有逐時資料。':'Tidak ada data per jam.'}</p>`}</div>
   ${anyShift?`<p class="v4-wxsheet-key"><i></i>${zh?'綠色底＝你的上班時段':'Hijau = jam kerja Anda'}</p>`:''}
   <p class="wx-source-note v4-note">${sourceNote}</p>
   <div class="v4-wxsheet-rain">${rainObsHtml()}</div>
   <button class="modal-done v4-btn primary wide" onclick="closeWxDetail()">${t('done')}</button></div></div>`;
};

window.tideDetailHtml=function(){
  if(!tideDetailShow||!tideData||!tideData.tides)return'';
  const zh=lang==='zh',wk=t('wk'),byDate={};
  tideData.tides.forEach(x=>{if(!byDate[x.date])byDate[x.date]=[];byDate[x.date].push(x)});
  const dates=Object.keys(byDate).sort().slice(0,7),selDate=typeof tideDetailDay==='string'?tideDetailDay:dates[0];
  const items=(byDate[selDate]||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
  const hs=items.map(x=>WeatherData.num(x.height)).filter(Number.isFinite),mn=Math.min(...hs,0),mx=Math.max(...hs,1),sp=Math.max(1,mx-mn),now=Date.now();
  const rows=items.map(item=>{const isHi=item.type==='滿潮',h=WeatherData.num(item.height),past=new Date(item.time).getTime()<now;
    return `<div class="v4-trow ${isHi?'hi':'lo'}${past?' past':''}"><b class="tm">${item.time.slice(11,16)}</b><span class="ty">${isHi?'▲ '+(zh?'滿潮':'Pasang'):'▼ '+(zh?'乾潮':'Surut')}</span><i class="bar"><u style="width:${Number.isFinite(h)?Math.max(6,(h-mn)/sp*100).toFixed(1):0}%"></u></i><b class="ht">${h??'—'}<small>cm</small></b></div>`}).join('');
  const dayTabs=dates.map((d,i)=>{const dt=new Date(d+'T00:00:00');return `<button type="button" class="detail-day-tab${d===selDate?' active':''}" aria-pressed="${d===selDate}" aria-label="${esc(d)}" onclick="tideDetailDay='${d}';render();event.stopPropagation()">${d===_nowHourKey().slice(0,10)?(zh?'今天':'Hari ini'):wk[dt.getDay()]}<small>${dt.getMonth()+1}/${dt.getDate()}</small></button>`}).join('');
  return `<div class="wx-detail" onclick="closeTideDetail()"><div class="wx-detail-sheet v4-wxsheet tide" onclick="event.stopPropagation()"><header class="v4-sheet-head"><div><p>${zh?'中央氣象署潮位預報':'Prakiraan CWA'}</p><h2 class="wx-detail-title">${esc(tideData.station)} ${zh?'潮汐詳情':'Detail Pasang Surut'}</h2></div></header>${tabs(dayTabs,zh)}<div class="v4-trows">${rows||`<p class="v4-empty">${zh?'這一天沒有潮汐資料。':'Tidak ada data.'}</p>`}</div><p class="v4-note">${zh?'資料來源：中央氣象署 · 潮位：相對臺灣高程系統(cm)':'Sumber: CWA Taiwan'}</p><button class="modal-done v4-btn primary wide" onclick="closeTideDetail()">${t('done')}</button></div></div>`;
};
if(typeof render==='function')render();
})();
