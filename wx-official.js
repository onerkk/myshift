/* 中央氣象署公開資料讀取器：鄉鎮逐時／一週預報、10 分鐘測站、雨量站、雷達 1 小時雨量預估。
 *
 * 來源是氣象署放在 AWS 的開放資料（https://registry.opendata.aws/cwa_opendata/），不需要授權碼，
 * 也允許網頁直接讀取，所以這裡沒有任何金鑰，也不經過自己的伺服器。
 *
 * 檔案很大（鄉鎮預報一個縣市 0.1～3 MB、測站 0.7 MB、雨量格點 2.7 MB），因此只用 HTTP Range 讀需要的那一段：
 *   鄉鎮預報 ≈ 80 + 47 KB（氣象署一天發布 4 次，沒更新就不重抓）、測站每站 ≈ 4 KB、格點 ≈ 10 KB。
 * 每一段在檔案裡的位置記在 wx-index.json（scripts/build-wx-index.cjs 產生）；檔案長度改變時按比例換算，
 * 測站增減造成位移時，用讀到的鄰站編號校正後再讀一次。
 *
 * 欄位定義：https://opendata.cwa.gov.tw/opendatadoc/Forecast/F-D0047-001_093.pdf
 *           https://opendata.cwa.gov.tw/opendatadoc/Observation/O-A0003-001.pdf
 */
(function(root){
'use strict';
const BASE='https://cwaopendata.s3.ap-northeast-1.amazonaws.com/',HOUR=3600000,TW=8*HOUR;
const DIR={'偏北風':0,'東北風':45,'偏東風':90,'東南風':135,'偏南風':180,'西南風':225,'偏西風':270,'西北風':315};
// 「>= 11」這類寫法取數字本身；「-」「X」與空白是沒有資料，不能當 0。
const num=v=>{if(v===null||v===undefined||typeof v==='object')return null;const m=/^\s*(?:>=|<=|≧|≦|>|<)?\s*(-?\d+(?:\.\d+)?)\s*$/.exec(String(v));return m?Number(m[1]):null};
const within=(v,lo,hi)=>{const n=num(v);return n!==null&&n>=lo&&n<=hi?n:null};
const list=v=>Array.isArray(v)?v:v?[v]:[];
const clean=s=>String(s==null?'':s).replace(/台/g,'臺').replace(/\s/g,'');
const kmh=ms=>ms===null?null:Math.round(ms*36)/10;
const latin=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return s};
const utf8=bytes=>new TextDecoder('utf-8').decode(bytes);
// 定位結果有時是文字（"23.32180"），先轉成數字，否則相加會變成字串接在一起
const spot=p=>p?{lat:Number(p.lat),lon:Number(p.lon)}:null;
function distanceKm(a,b,c,d){const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371}

/* 天氣現象文字 → 圖示用的天氣碼。與 backend/cwa-forecast-worker.mjs、nature-context.js 同一套分級。 */
function skyCode(text){
  const s=String(text||'');if(!s)return null;
  if(/冰雹/.test(s))return 96;if(/雪|霰/.test(s))return /雨/.test(s)?68:71;if(/雷/.test(s))return 95;if(/豪雨|大雨|暴雨/.test(s))return 65;
  if(/毛毛雨|細雨/.test(s))return 51;if(/陣雨/.test(s))return 80;if(/雨/.test(s))return 61;if(/霧/.test(s))return 45;
  if(/^陰|多雲時陰/.test(s))return 3;if(/多雲/.test(s))return /晴/.test(s)?(/^晴/.test(s)?1:2):2;return /晴/.test(s)?0:null;
}

/* 給畫面用的短詞：官方原文常有十幾個字（多雲時陰短暫陣雨或雷雨），列表只留最重要的那一段。 */
function shortSky(text){
  const s=clean(text).replace(/^(陰|晴)天$/,'$1');if(!/[雨雷雪霰雹]/.test(s)||/雪|霰|冰雹/.test(s))return s;
  const noon=/午後/.test(s),brief=/短暫/.test(s),heavy=(/豪雨|大雨/.exec(s)||[])[0];
  if(/雷/.test(s))return noon?'午後雷陣雨':'陣雨或雷雨';if(heavy)return heavy;
  if(/陣雨/.test(s))return noon?'午後陣雨':brief?'短暫陣雨':'陣雨';return brief?'短暫雨':'有雨';
}

function client(opt={}){
  const send=opt.fetch||((...a)=>fetch(...a)),wait=opt.timeout||12000;
  async function call(key,headers,method,body,cache){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),wait);
    try{
      const r=await send(BASE+key,{method:method||'GET',headers:headers||{},cache:cache||'no-store',credentials:'omit',signal:c.signal});
      if(r.status===416)return null;
      if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{status:r.status});
      return await body(r);
    }finally{clearTimeout(t)}
  }
  const stamp=r=>Date.parse(r.headers.get('last-modified'))||0;
  /* 檔案大小與更新時間；大小讀不到（舊瀏覽器）時回 0，改用較寬的範圍去找。 */
  const head=key=>call(key,null,'HEAD',async r=>({size:Number(r.headers.get('content-length'))||0,modified:stamp(r)}));
  async function part(key,from,to){
    from=Math.max(0,Math.floor(from));
    return call(key,{Range:`bytes=${from}-${Math.floor(to)}`},'GET',async r=>{const bytes=new Uint8Array(await r.arrayBuffer());return {bytes,from:r.status===200?0:from,modified:stamp(r)}});
  }
  /* 整個小檔（警特報，2～30 KB）。no-cache＝瀏覽器先問有沒有更新，沒有就只回 304，不重新下載。 */
  const whole=key=>call(key,null,'GET',async r=>new Uint8Array(await r.arrayBuffer()),'no-cache');
  /* 從開頭的 { 找到對應的 }；字串裡的括號不算。 */
  function close(s,a){let depth=0,q=false;for(let i=a;i<s.length;i++){const c=s.charCodeAt(i);if(q){if(c===92)i++;else if(c===34)q=false;continue}if(c===34)q=true;else if(c===123)depth++;else if(c===125&&--depth===0)return i}return -1}
  /* 讀出一筆紀錄。field 是編號欄位（Geocode／StationId），expect(id) 回傳該編號預期的位置。 */
  async function record(key,field,id,expect,len,pad){
    let guess=expect(id),from=guess-pad,to=guess+len+pad;
    for(let tries=0;tries<4;tries++){
      const p=await part(key,from,to);if(!p)return null;
      const s=latin(p.bytes),i=s.indexOf(`"${field}": "${id}"`);
      if(i>=0){
        const a=s.lastIndexOf('{',i),b=a<0?-1:close(s,a);
        if(a>=0&&b>0)return {data:JSON.parse(utf8(p.bytes.subarray(a,b+1))),at:p.from+a,modified:p.modified};
        if(a<0){to=from+i+len+pad;from-=len}else{from=p.from+a;to=from+len*1.3+pad}
        continue;
      }
      let shift=null;for(const m of s.matchAll(new RegExp(`"${field}": "(\\w+)"`,'g'))){const e=expect(m[1]),a=s.lastIndexOf('{',m.index);if(e!==null&&a>=0){shift=p.from+a-e;break}}
      if(shift===null||shift===0){pad=Math.max(pad*3,len*2);from=guess-pad;to=guess+len+pad}
      else{guess+=shift;from=guess-Math.max(pad,len);to=guess+len+Math.max(pad,len)}
    }
    return null;
  }
  return {head,part,record,whole};
}

/* ── 目錄 ── */
let indexJob=null;
function loadIndex(url,send){
  if(!indexJob)indexJob=(async()=>{const r=await (send||fetch)(url);if(!r.ok)throw new Error('index '+r.status);return prepare(await r.json())})().catch(e=>{indexJob=null;throw e});
  return indexJob;
}
function prepare(raw){
  const table=t=>{const rows=t.list.split(';').map((s,i)=>{const c=s.split(',');return {id:c[0],lat:c[1]/1000,lon:c[2]/1000,alt:c[3]===undefined?null:Number(c[3]),i}}),by=new Map(rows.map(r=>[r.id,r]));
    const off=i=>{const k=Math.floor(i/t.step),a=t.marks[k],last=k>=t.marks.length-2,b=t.marks[k+1],n=last?rows.length-1-k*t.step:t.step;return n>0?a+(b-a)*(i-k*t.step)/n:a};
    return {rows,by,size:t.size,len:Math.ceil(t.size/rows.length),expect:id=>{const r=by.get(id);return r?off(r.i):null}}};
  return {towns:raw.towns,wx:table(raw.wx),rain:table(raw.rain)};
}
/* 縣市＋鄉鎮名稱要都對得上；只有名稱反查失敗時才用座標找最近的鄉鎮（15 公里內），避免把別縣市的預報當成自己的。 */
function townOf(index,place,pos){
  const county=clean(place&&place.county),town=clean(place&&place.town);
  if(county&&index.towns[county]){
    const c=index.towns[county],k=c.list.findIndex(x=>x[1]===town);
    if(k>=0)return pack(county,k);
    if(!town&&pos)return nearest([county]);
    return null;
  }
  if(county||!pos)return null;
  return nearest(Object.keys(index.towns));
  function nearest(names){let best=null;for(const n of names)index.towns[n].list.forEach((x,k)=>{const d=distanceKm(pos.lat,pos.lon,x[2]/1000,x[3]/1000);if(!best||d<best.d)best={d,n,k}});return best&&best.d<=15?pack(best.n,best.k):null}
  function pack(n,k){const c=index.towns[n],x=c.list[k];return {county:n,town:x[1],id:x[0],k,lat:x[2]/1000,lon:x[3]/1000,alt:num(x[6]),data:c}}
}
const dataset=(t,week)=>'Forecast/F-D0047-'+String(t.data.id+(week?2:0)).padStart(3,'0')+'.json';

/* ── 鄉鎮預報 ── */
const rowsOf=(block,name)=>list((list(block.WeatherElement).find(e=>e.ElementName===name)||{}).Time);
const valueOf=t=>Object.assign({},...list(t.ElementValue));
function parseHours(block){
  const by=new Map(),slot=t=>{const ms=Date.parse(t.DataTime||t.StartTime);if(!Number.isFinite(ms))return null;if(!by.has(ms))by.set(ms,{});return by.get(ms)};
  for(const [name,key,lo,hi,field] of [['溫度','Temperature',-30,50,'t'],['體感溫度','ApparentTemperature',-40,65,'a'],['相對濕度','RelativeHumidity',0,100,'h']])for(const t of rowsOf(block,name)){const v=within(valueOf(t)[key],lo,hi),s=v===null?null:slot(t);if(s)s[field]=v}
  const point=[...by].filter(x=>x[1].t!==undefined).sort((a,b)=>a[0]-b[0]).map(([ms,s])=>[ms,s.t,s.a??null,s.h??null]);
  const speed=new Map(rowsOf(block,'風速').map(t=>[Date.parse(t.DataTime),kmh(within(valueOf(t).WindSpeed,0,90))]));
  const wind=rowsOf(block,'風向').map(t=>[Date.parse(t.DataTime),speed.get(Date.parse(t.DataTime))??null,DIR[valueOf(t).WindDirection]??null]).filter(x=>Number.isFinite(x[0])&&x[1]!==null);
  const span=(name,f)=>rowsOf(block,name).map(t=>[Date.parse(t.StartTime),Date.parse(t.EndTime),...f(valueOf(t))]).filter(x=>x[1]>x[0]);
  return {point,wind,pop:span('3小時降雨機率',v=>[within(v.ProbabilityOfPrecipitation,0,100)]).filter(x=>x[2]!==null),sky:span('天氣現象',v=>[skyCode(v.Weather),String(v.Weather||'')]).filter(x=>x[2]!==null)};
}
function parseWeek(block){
  const by=new Map();
  const put=(name,key,field,lo,hi)=>{for(const t of rowsOf(block,name)){const s=Date.parse(t.StartTime),e=Date.parse(t.EndTime);if(!(e>s))continue;const v=lo===undefined?valueOf(t)[key]:within(valueOf(t)[key],lo,hi);if(v===null||v===undefined||v==='')continue;if(!by.has(s))by.set(s,{s,e});by.get(s)[field]=v}};
  put('最高溫度','MaxTemperature','hi',-30,50);put('最低溫度','MinTemperature','lo',-30,50);put('最高體感溫度','MaxApparentTemperature','ahi',-40,65);put('最低體感溫度','MinApparentTemperature','alo',-40,65);
  put('12小時降雨機率','ProbabilityOfPrecipitation','pop',0,100);put('天氣現象','Weather','text');put('平均相對濕度','RelativeHumidity','h',0,100);put('紫外線指數','UVIndex','uv',0,20);
  return [...by.values()].filter(x=>x.hi!==undefined&&x.lo!==undefined&&x.hi>=x.lo).sort((a,b)=>a.s-b.s).map(x=>({...x,code:skyCode(x.text)}));
}
/* 前一次的結果傳進來，官方檔案沒更新就直接沿用，不重抓。 */
async function forecast(place,pos,opt={}){
  pos=spot(pos);const index=opt.index,t=townOf(index,place,pos);if(!t)return null;
  const c=client(opt),old=opt.previous&&opt.previous.id===t.id?opt.previous:null;
  const get=async(week,prev)=>{
    const key=dataset(t,week),h=await c.head(key).catch(()=>null);
    if(prev&&h&&h.modified&&h.modified===prev.modified)return prev;
    const size=t.data.size[week?1:0],ratio=h&&h.size?h.size/size:1,len=Math.ceil(size/t.data.list.length),at=x=>x?x[week?5:4]*ratio:null;
    const r=await c.record(key,'Geocode',t.id,id=>at(t.data.list.find(x=>x[0]===id)),len,h&&h.size?5000:Math.max(5000,Math.ceil(size*.02)));
    if(!r||r.data.Geocode!==t.id)return prev||null;
    return week?{modified:r.modified,half:parseWeek(r.data)}:{modified:r.modified,...parseHours(r.data)};
  };
  const [near,week]=await Promise.all([get(false,old&&old.near).catch(()=>old&&old.near),get(true,old&&old.week).catch(()=>old&&old.week)]);
  if(!(near&&near.point.length)&&!(week&&week.half.length))return null;
  return {kind:'cwa-town',id:t.id,county:t.county,town:t.town,alt:t.alt,near:near||null,week:week||null,checkedAt:opt.now||Date.now()};
}

/* ── 測站 ── */
function near(table,pos,max,limit,elev){
  const all=[];for(const r of table.rows){if(Math.abs(r.lat-pos.lat)>.45||Math.abs(r.lon-pos.lon)>.45)continue;const km=distanceKm(pos.lat,pos.lon,r.lat,r.lon);if(km<=limit)all.push({...r,km})}
  all.sort((a,b)=>a.km-b.km);
  if(elev===null||elev===undefined)return all.slice(0,max);
  // 高度相近的站優先；山上常常一站都沒有，這時改拿 25 公里內高度最接近的幾站，再依高差換算
  const gap=r=>Math.abs(r.alt-elev),level=all.filter(r=>r.alt===null||gap(r)<=400);
  return (level.length?level:all.sort((a,b)=>gap(a)-gap(b))).slice(0,max);
}
function parseStation(d,meta){
  const w=d.WeatherElement||{},g=w.GustInfo||{},x=w.DailyExtreme||{},hi=(x.DailyHigh||{}).TemperatureInfo||{},lo=(x.DailyLow||{}).TemperatureInfo||{},when=o=>Date.parse((o.Occurred_at||{}).DateTime)||null;
  const text=String(w.Weather||'').trim();
  return {id:d.StationId,name:String(d.StationName||''),km:meta.km,alt:meta.alt??num((d.GeoInfo||{}).StationAltitude),time:Date.parse((d.ObsTime||{}).DateTime),
    t:within(w.AirTemperature,-30,50),h:within(w.RelativeHumidity,1,100),w:kmh(within(w.WindSpeed,0,90)),d:within(w.WindDirection,0,360),
    g:kmh(within(g.PeakGustSpeed,0,120)),gAt:when(g),text:/^-?\d/.test(text)?'':text,hi:within(hi.AirTemperature,-30,50),hiAt:when(hi),lo:within(lo.AirTemperature,-30,50),loAt:when(lo)};
}
/* 附近幾站合成「這裡的現在」：越近、高度越接近，權重越大（高差 40 公尺當成遠 1 公里），再把高差換算成溫差（每 100 公尺 0.55°）。
   15 天、約 870 站輪流當「這裡」、30 萬次對照（2026-12-14～29，scripts/accuracy/now.cjs）：只取最近一站平均差 1.24°，這個做法 0.66°；
   500～1500 公尺 1.03°、更高的山 1.40°（v466 是 1.14°、2.56°，因為換算最多只給 3 度）。 */
const LAPSE=.0055;
function combine(rows,elev){
  const ok=rows.filter(r=>r&&Number.isFinite(r.time));if(!ok.length)return null;
  const time=Math.max(...ok.map(r=>r.time)),live=ok.filter(r=>time-r.time<=600000).sort((a,b)=>a.km-b.km);
  const up=r=>elev===null||elev===undefined||r.alt===null?0:r.alt-elev,lift=r=>up(r)*LAPSE,weight=r=>1/(r.km*r.km+(up(r)/40)**2+9);
  const temps=live.filter(r=>r.t!==null).map(r=>r.t+lift(r)).sort((a,b)=>a-b),mid=temps.length?temps[Math.floor(temps.length/2)]:null;
  const good=live.filter(r=>r.t===null||temps.length<3||Math.abs(r.t+lift(r)-mid)<=2.5);
  const mean=f=>{let a=0,b=0;for(const r of good){const v=f(r);if(v!==null&&v!==undefined){a+=weight(r)*v;b+=weight(r)}}return b?a/b:null};
  const t=mean(r=>r.t===null?null:r.t+lift(r)),day=ms=>new Date(ms+TW).toISOString().slice(0,10),today=(v,at,r)=>v===null||at===null||day(at)!==day(time)?null:v+lift(r);
  let u=0,v=0,n=0;for(const r of good)if(r.w!==null&&r.d!==null&&r.w>0){u+=weight(r)*r.w*Math.sin(r.d*Math.PI/180);v+=weight(r)*r.w*Math.cos(r.d*Math.PI/180);n++}
  const first=good.find(r=>r.text)||null,main=good.find(r=>r.t!==null)||good[0];if(!main)return null;
  const hi=mean(r=>today(r.hi,r.hiAt,r)),lo=mean(r=>today(r.lo,r.loAt,r)),r1=x=>x===null?null:Math.round(x*10)/10;
  return {kind:'observation',sourceDataset:'O-A0003-001',time,obsTime:new Date(time).toISOString(),stationName:main.name,stationId:main.id,distanceKm:Math.round(main.km*10)/10,count:good.filter(r=>r.t!==null).length,
    stations:good.map(r=>({name:r.name,km:Math.round(r.km*10)/10,t:r.t})),temperature:r1(t),humidity:mean(r=>r.h)===null?null:Math.round(mean(r=>r.h)),windKmh:r1(mean(r=>r.w)),windDirection:n&&Math.hypot(u,v)>.05?Math.round((Math.atan2(u,v)*180/Math.PI+360)%360):null,
    gustKmh:r1(mean(r=>r.g)),gustAt:good.map(r=>r.gAt).find(Boolean)||null,weatherText:first?first.text:'',weather:first?first.text:'',hi:r1(hi===null||t===null?hi:Math.max(hi,t)),lo:r1(lo===null||t===null?lo:Math.min(lo,t))};
}
async function stations(pos,opt={}){
  pos=spot(pos);const table=opt.index.wx,pick=near(table,pos,opt.max||4,25,opt.elev);if(!pick.length)return null;
  const c=client(opt),rows=await Promise.all(pick.map(r=>c.record('Observation/O-A0003-001.json','StationId',r.id,table.expect,table.len,1300).then(x=>x&&parseStation(x.data,r)).catch(()=>null)));
  return combine(rows,opt.elev);
}

/* ── 雨量站（欄位名稱與 cwa-data 服務相同，畫面不必分兩套） ── */
const rain=v=>{const s=String((v||{}).Precipitation??'').trim().toUpperCase();if(s==='T')return .01;if(s==='-98')return 0;const n=num(s);return n===null||n<0?null:n};
function parseGauge(d,meta){
  const e=d.RainfallElement||{},g=d.GeoInfo||{};
  return {stationName:String(d.StationName||''),stationId:d.StationId,countyName:clean(g.CountyName),townName:clean(g.TownName),distanceKm:Math.round(meta.km*10)/10,precipitation:rain(e.Past10Min),rain10Min:rain(e.Past10Min),rain1h:rain(e.Past1hr),rain3h:rain(e.Past3hr),rain6h:rain(e.Past6Hr||e.Past6hr),rain12h:rain(e.Past12hr),rain24h:rain(e.Past24hr),rainToday:rain(e.Now),obsTime:String((d.ObsTime||{}).DateTime||''),lat:meta.lat,lon:meta.lon,sourceDataset:'O-A0002-001'};
}
/* 沒寫時區的觀測時間一律是臺灣時間。 */
const twTime=v=>{const t=String(v||'').trim();return Date.parse(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(t)?t.replace(' ','T')+'+08:00':t)};
/* 附近的雨量站現在是乾是濕：now＝近 10 分鐘有雨、past＝近 1 小時有雨、dry＝都沒有、none＝沒有 10 公里內或 45 分鐘內的讀數。 */
function ground(g,now=Date.now()){
  const t=g?twTime(g.obsTime):NaN;if(!g||!(Number(g.distanceKm)<=10)||!(now-t<45*60000)||t-now>120000)return 'none';
  const v=x=>x===null||x===undefined||x===''?null:Number(x),a=v(g.rain10Min),b=v(g.rain1h);return a===null&&b===null?'none':a>0?'now':b>0?'past':'dry';
}
/* 附近的站過去一小時量到多少，會影響「接下來一小時還會不會下」：加減分（勝率的對數），級距 <0.75、～1.25、～2.75、～5.25、更多 mm。
   只看有沒有下過的話，剛量到 0.5 mm 和剛下過 3 mm 會得到同一個答案，實際上是 41% 對 77%。2026-12-14～29、5 萬次剛下過雨的對照訂出來的；
   臺灣 40 站 2025-12～2026-11 的逐時雨量裡冬夏一致（0.5 mm：42%／44%，5 mm 以上：91%／89%）。scripts/accuracy/README.md */
const SOFAR={now:[-.75,0,.35,.6,.6],past:[-.3,.2,.45,.55,.55]};
function sofar(g,mm){const v=mm===null||mm===undefined||mm===''?NaN:Number(mm);return SOFAR[g]&&v>=0?SOFAR[g][[.75,1.25,2.75,5.25].filter(e=>v>=e).length]:0}
async function gauge(pos,opt={}){
  pos=spot(pos);const table=opt.index.rain,pick=near(table,pos,2,20);if(!pick.length)return null;
  const c=client(opt),rows=await Promise.all(pick.map(r=>c.record('Observation/O-A0002-001.json','StationId',r.id,table.expect,table.len,1300).then(x=>x&&parseGauge(x.data,r)).catch(()=>null)));
  return rows.find(r=>r&&r.rain10Min!==null&&Number.isFinite(Date.parse(r.obsTime)))||null;
}

/* ── 格點：每格固定 10 個字元加逗號，知道第幾格就知道在第幾個位元組 ── */
const GRID={next:'Forecast/F-B0046-001.json',past:'Observation/O-B0045-001.json',echo:'Observation/O-A0059-001.json'},CELL=11;
async function cells(kind,pos,opt={}){
  pos=spot(pos);const c=client(opt),key=GRID[kind],h=await c.part(key,0,2600);if(!h)return null;
  const s=latin(h.bytes),f=k=>(new RegExp(`"${k}": "([^"]+)"`).exec(s)||[])[1],c0=s.search(/"[Cc]ontent": "\s*[-\d]/);if(c0<0)return null;
  // 第一格若是正數，前面補的空白會被去掉（只有 9 個字元），用它的實際長度回推整排的起點
  const open=s.indexOf('"',s.indexOf(':',c0))+1,start=s.indexOf(',',open)-10,res=Number(f('GridResolution')),nx=Number(f('GridDimensionX')),ny=Number(f('GridDimensionY')),at=Date.parse(f('DateTime'));
  // 格點用 TWD67 經緯度，手機定位是 WGS84，兩者在臺灣差約 850 公尺，不換算會偏一格
  const x=Math.round((pos.lon-.00823-Number(f('StartPointLongitude')))/res),y=Math.round((pos.lat+.00179-Number(f('StartPointLatitude')))/res);
  if(!(res>0&&nx>0&&ny>0&&Number.isFinite(at))||x<2||y<1||x>=nx-2||y>=ny-1)return null;
  const from=start+((y-1)*nx+x-2)*CELL,p=await c.part(key,from,from+(2*nx+5)*CELL-1);if(!p||p.modified!==h.modified)return null;
  const t=latin(p.bytes),v=[];
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){const q=t.slice((j*nx+i)*CELL,(j*nx+i)*CELL+10).trim();if(!/^-?\d\.\d+E[+-]\d+$/.test(q))return null;v.push(Number(q))}
  const good=v.map(n=>n<0?null:n),center=[6,7,8,2,12].map(i=>good[i]).filter(n=>n!==null);
  return {kind,at,value:good[7],near:center.length?Math.max(...center):null,known:v.some(n=>n>=0)};
}

/* ── 警特報：寫明哪些鄉鎮、什麼燈號、到什麼時候的官方 CAP 檔 ──
   縣市級清單（W-C0033-001）只說「臺南市有強風特報」，實際可能只有北門區；要回答「我這裡有沒有」得看這些檔案。
   大雷雨即時訊息畫的是多邊形，放在一個小的 zip 裡，通常只有效一小時。颱風警報另外處理（要看路徑與陸上／海上）。
   格式：https://docs.oasis-open.org/emergency/cap/v1.2/CAP-v1.2-os.html */
const CAPS={heavyRain:'W-C0033-003.cap',cold:'W-C0033-004.cap',heat:'W-C0033-005.cap',strongWind:'W-C0033-006.cap',fog:'W-C0033-010.cap',storm:'W-C0033-007.zip'};
/* 大豪雨和超大豪雨的標題、顏色都一樣（豪雨特報、紅色），要看 severity_level 才分得出來；標準照氣象署 alert_color.pdf */
const RAINS={'大雨':[1,'24 小時 80 毫米以上，或 1 小時 40 毫米以上','Hujan lebat'],'豪雨':[2,'24 小時 200 毫米以上，或 3 小時 100 毫米以上','Hujan sangat lebat'],'大豪雨':[3,'24 小時 350 毫米以上，或 3 小時 200 毫米以上','Hujan ekstrem'],'超大豪雨':[4,'24 小時 500 毫米以上','Hujan ekstrem']};
const RANK={'黃':1,'橙':2,'紅':3,'紫':4},NEAR={here:3,county:2,other:1};
// 「臺南市山區」這種寫法不是行政區，看不出包不包含某個鄉鎮（但「鳳山區」「東山區」是）
const VAGUE=/^(山區|平地|沿海|近海|離島|北部|南部|東部|西部|中部)|地區$|[及、，（(]/;
const plain=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&').trim();
const tags=(s,k)=>[...s.matchAll(new RegExp('<'+k+'>([\\s\\S]*?)</'+k+'>','g'))].map(m=>m[1]),tag=(s,k)=>{const m=tags(s,k);return m.length?plain(m[0]):''};
function parseCap(raw){
  const s=String(raw||'').replace(/<!--[\s\S]*?-->/g,''),head=s.split('<info>')[0],id=tag(head,'identifier'),sent=Date.parse(tag(head,'sent'))||0;if(!id)return null;
  // 同一波警報每 6 小時換一個編號；最早那一則才代表「這一波」，拿它當身分才不會每次更新都再通知一次
  let first={id,sent};for(const r of tag(head,'references').split(/\s+/)){const [,x,t]=r.split(','),ms=Date.parse(t);if(x&&ms<first.sent)first={id:x,sent:ms}}
  return {id,origin:first.id,sent,status:tag(head,'status'),type:tag(head,'msgType'),info:tags(s,'info').map(i=>{
    const p=Object.fromEntries(tags(i,'parameter').map(x=>[tag(x,'valueName'),tag(x,'value')])),areas=tags(i,'area');
    return {event:tag(i,'event'),headline:tag(i,'headline'),title:p.alert_title||'',from:Date.parse(tag(i,'effective')||tag(i,'onset')),to:Date.parse(tag(i,'expires')),color:(p.alert_color||'').slice(0,1),criteria:p.alert_criteria||'',grade:p.severity_level||p.Severity_level||'',body:tag(i,'description'),advice:tag(i,'instruction'),
      areas:areas.map(a=>clean(tag(a,'areaDesc'))).filter(Boolean),shapes:areas.flatMap(a=>tags(a,'polygon')).map(t=>t.trim().split(/\s+/).map(q=>q.split(',').map(Number))).filter(a=>a.length>3&&a.every(q=>q.length===2&&q.every(Number.isFinite)))};
  })};
}
function insideShape(shape,lat,lon){let hit=false;for(let i=0,j=shape.length-1;i<shape.length;j=i++){const [a,b]=shape[i],[c,d]=shape[j];if((a>lat)!==(c>lat)&&lon<(d-b)*(lat-a)/(c-a)+b)hit=!hit}return hit}
/* 這一段警報和你這裡的關係：here＝名單裡有你的鄉鎮（或整個縣市）；other＝同縣市但只列了別的鄉鎮；county＝縣市有、但看不出是哪些鄉鎮。 */
function reach(info,place,pos){
  if(info.shapes.length)return pos&&info.shapes.some(s=>insideShape(s,pos.lat,pos.lon))?{at:'here',names:[]}:null;
  const county=clean(place&&place.county),town=clean(place&&place.town);if(!county)return null;
  const mine=info.areas.filter(a=>a.startsWith(county));if(!mine.length)return null;
  if(mine.includes(county)||town&&mine.includes(county+town))return {at:'here',names:[]};
  const names=mine.map(a=>a.slice(county.length));return {at:town&&names.every(n=>/[區鄉鎮市]$/.test(n)&&!VAGUE.test(n))?'other':'county',names};
}
/* 同一種警報可能有兩段（橙色一批鄉鎮、黃色另一批）：先看哪一段包含你，再看哪一段燈號高。過期、取消、測試的都不算。 */
function judge(kind,cap,place,pos,now){
  if(!cap||cap.status!=='Actual'||/cancel|error|ack/i.test(cap.type))return null;
  let best=null;
  for(const i of cap.info){
    if(!(now>=i.from-300000)||!(now<i.to))continue;
    const r=reach(i,place,pos);if(!r)continue;const rain=kind==='heavyRain'&&RAINS[i.grade]||null,rank=rain?rain[0]:RANK[i.color]||1;
    if(best&&best.at==='other'&&r.at==='other')best.names=[...new Set([...best.names,...r.names])];
    if(!best||NEAR[r.at]>NEAR[best.at]||r.at===best.at&&rank>best.rank)best={kind,at:r.at,names:best&&best.at===r.at?best.names:r.names,rank,color:i.color,title:rain?i.grade+'特報':i.title||i.headline,criteria:i.criteria||(rain?rain[1]:''),body:i.body,advice:i.advice,from:i.from,to:i.to,sent:cap.sent,id:cap.id,origin:cap.origin,county:clean(place&&place.county),town:clean(place&&place.town)};
  }
  return best;
}
/* zip：只處理「儲存」與 deflate 兩種；瀏覽器沒有解壓功能時當作沒有這份資料。 */
async function unzip(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),out=[];let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('zip');
  let p=v.getUint32(e+16,true);
  for(let n=v.getUint16(e+10,true);n>0&&p+46<=b.length&&v.getUint32(p,true)===0x02014b50;n--){
    const how=v.getUint16(p+10,true),size=v.getUint32(p+20,true),at=v.getUint32(p+42,true),from=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),raw=b.subarray(from,from+size);
    if(size&&how===0)out.push(raw);else if(size&&how===8)out.push(new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    p+=46+v.getUint16(p+28,true)+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  return out;
}
/* 讀得到的才列在 known；讀不到的種類由呼叫端沿用縣市級的結果，不可以當成「沒有警報」。 */
async function warnings(place,pos,opt={}){
  pos=spot(pos);const c=client(opt),now=opt.now||Date.now(),known=[],list=[];
  await Promise.all(Object.keys(CAPS).map(async kind=>{
    try{const b=await c.whole('Warning/'+CAPS[kind]),docs=/zip$/.test(CAPS[kind])?await unzip(b):[b];known.push(kind);for(const d of docs){const w=judge(kind,parseCap(utf8(d)),place,pos,now);if(w)list.push(w)}}catch(e){}
  }));
  if(!known.length)return null;
  list.sort((a,b)=>NEAR[b.at]-NEAR[a.at]||b.rank-a.rank||b.sent-a.sent);
  // 雷雨即時訊息：同一時間可能有好幾則蓋到你，留最新的一則
  return {lat:pos.lat,lon:pos.lon,county:clean(place&&place.county),town:clean(place&&place.town),checkedAt:now,known,list:list.filter((w,i)=>list.findIndex(x=>x.kind===w.kind)===i)};
}
/* 警報 → 畫面與通知用的句子。頁面和背景通知共用，兩邊才會說一樣的話。gust＝這裡預報的最大陣風（km/h）。 */
const NAME={heavyRain:['大雨特報','Hujan lebat'],cold:['低溫特報','Suhu rendah'],heat:['高溫資訊','Suhu tinggi'],strongWind:['強風特報','Angin kencang'],fog:['濃霧特報','Kabut tebal'],storm:['大雷雨即時訊息','Hujan petir']},HUE={'黃':'kuning','橙':'oranye','紅':'merah','紫':'ungu'};
const FORCE=[1,6,12,20,29,39,50,62,75,89,103,118],beaufort=v=>{const i=FORCE.findIndex(x=>v<x);return i<0?12:i};
function notice(w,zh=true,gust=null){
  const name=zh?(w.kind==='storm'?NAME.storm[0]:clean(w.title).replace(/^陸上/,'').replace(/[(（].*$/,'')||NAME[w.kind][0]):w.kind==='heavyRain'&&(Object.entries(RAINS).find(x=>x[0]+'特報'===w.title)||[])[1]?.[2]||NAME[w.kind][1],hue=w.kind==='storm'||!w.color?'':zh?w.color+'色燈號':HUE[w.color]||w.color;
  const stamp=ms=>{const d=new Date(ms+TW).toISOString();return (zh?Number(d.slice(5,7))+'/'+Number(d.slice(8,10)):Number(d.slice(8,10))+'/'+Number(d.slice(5,7)))+' '+d.slice(11,16)},time=stamp(w.from)+'～'+(stamp(w.from).split(' ')[0]===stamp(w.to).split(' ')[0]?stamp(w.to).split(' ')[1]:stamp(w.to));
  const some=w.names.slice(0,6).join('、')+(w.names.length>6?(zh?` 等 ${w.names.length} 個鄉鎮`:` (+${w.names.length-6})`):''),wind=w.kind==='strongWind'&&gust!==null&&Number.isFinite(gust)?(zh?`你這裡預報陣風最大 ${beaufort(gust)} 級（${Math.round(gust)} km/h）`:`Hembusan maks di sini ${Math.round(gust)} km/h (skala ${beaufort(gust)})`):'';
  if(w.at==='other')return {title:zh?`${name}不含${w.town}`:`${name}: tidak termasuk ${w.town}`,detail:[(zh?`範圍是${w.county}`:`Wilayah: ${w.county} `)+some,hue&&(zh?hue:'Level '+hue),time].filter(Boolean).join('｜'),body:w.body,level:'info',local:false,critical:false};
  const severe=w.rank>=3||w.kind==='storm'||w.rank===2&&(w.kind==='heavyRain'||w.kind==='strongWind');
  const where=w.at==='here'?(w.town?(zh?`範圍包含你所在的${w.town}`:`Termasuk ${w.town}`):zh?`範圍包含${w.county||'你的位置'}`:`Termasuk ${w.county||'lokasi Anda'}`):(zh?`${w.county}${some}，看不出包不包含你這裡`:`${w.county} ${some}`);
  return {title:!hue?name:zh?`${name}・${hue}`:`${name} (${hue})`,detail:[where,time,zh&&w.criteria&&'標準：'+w.criteria,wind].filter(Boolean).join('｜'),body:w.body,level:severe?'danger':w.kind==='fog'?'info':'warn',local:w.at==='here',critical:w.at==='here'&&(w.kind==='storm'||w.kind==='heavyRain'&&w.rank>=2||w.kind==='strongWind'&&w.rank>=3)};
}

const api={BASE,num,skyCode,shortSky,distanceKm,client,loadIndex,prepare,townOf,dataset,parseHours,parseWeek,forecast,near,parseStation,combine,stations,parseGauge,ground,sofar,gauge,cells,parseCap,judge,unzip,warnings,notice};
root.WxOfficial=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
