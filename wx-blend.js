/* 天氣預報合成：官方鄉鎮預報 ＋ 兩個全球模式 ＋ 附近測站實測 → 畫面上的每一個數字。
 *
 * 只有這一個檔案決定「顯示什麼」。輸入（wx.base 模式、wx.official 氣象署、wx.obs 測站）任何一項更新，
 * 就從原始值重算一次，不會在舊結果上再疊一次修正。
 *
 * 權重與係數不是憑感覺訂的：用 2025-12-02～2026-08-11 每天清晨那一版預報、8 個測站（鹽水、新營、臺南、嘉義、臺中、臺北、
 * 花蓮、臺東）共 1,992 個案例逐時比對實測求得；scripts/accuracy/ 可以重跑。平均絕對誤差（改前＝只用 ECMWF 模式）：
 *   逐時溫度  第 1 天 1.28→0.93°  第 2 天 1.36→0.93°  第 3 天 1.42→0.99°；加上測站校正：1 小時後 0.42°、3 小時後 0.69°
 *   最高溫    明天 1.43→0.96°  第 4 天 1.62→1.11°；最低溫 明天 1.34→0.87°（原本平均偏低 1.1°）
 *   相對濕度  7.4→5.8%；用測站校正後 1 小時後的風速 3.7→2.3、陣風 6.4→3.8 km/h
 *   沒有官方機率的時段：模式說 90% 時實際下雨只有 29%，換算後 Brier 0.147→0.045
 */
(function(root){
'use strict';
const official=()=>root.WxOfficial||(typeof require==='function'?require('./wx-official.js'):null);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HOUR=3600000,TW=8*HOUR,num=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const W={temp:{cwa:.4,ec:.2,ic:.4},hum:{cwa:.4,ec:.2,ic:.4},wind:{cwa:.2,ec:.8},near:{cwa:.4,ec:.3,ic:.3},far:{cwa:.25,ec:.375,ic:.375}};
/* 測站「現在值與預報的差」往後還剩多少有用（小時, 係數）。溫度在 24 小時後又升高，是因為同一時刻的誤差每天會重複。 */
const KEEP={
  temp:[[0,1],[1,.88],[2,.76],[3,.65],[4,.56],[5,.48],[6,.41],[7,.36],[8,.31],[9,.28],[10,.25],[12,.22],[15,.21],[18,.26],[21,.38],[24,.46],[27,.35],[30,.21],[36,0]],
  hum:[[0,1],[1,.88],[2,.77],[3,.67],[4,.6],[6,.5],[9,.4],[12,.34],[18,.31],[24,.3],[36,0]],
  wind:[[0,1],[1,.78],[2,.68],[3,.63],[4,.58],[6,.54],[8,.51],[12,.47],[18,.46],[24,.5],[36,.42],[72,.42],[96,0]],
  gust:[[0,1],[1,.81],[2,.67],[3,.58],[4,.52],[5,.47],[6,.43],[8,.36],[10,.32],[12,.3],[15,.29],[18,.33],[21,.39],[24,.45],[30,.3],[36,.23],[48,.3],[72,.3],[96,0]]
};
// 三個來源的濕度平均都偏高 2.5%，扣掉後誤差 6.1→5.8%
const DAMP=2.5,OBS_MAX=3*HOUR,SHOW_MAX=40*60000;
/* 官方鄉鎮預報講的是那個鄉鎮的代表點（多半在山腳），人在山上時要依高差換算：每 100 公尺白天差 0.8°、夜裡 0.6°。
   高差超過 1 公里，代表點就越來越說明不了山上，逐步改信模式（模式已經依所在地高度算過），2.5 公里以上只看模式。
   阿里山、鞍部、竹子湖、日月潭、玉山 5 個測站對照 9 個月：只用 ECMWF 平均差 1.82°，換算後 1.54°；不換算會差 7.1°（scripts/accuracy/mountain.py）。 */
const RISE={night:.006,day:.008,trust:1000,drop:2500};
const perMeter=t=>(RISE.night+RISE.day)/2+(RISE.day-RISE.night)/2*Math.cos(((t+TW)/HOUR%24-13)/12*Math.PI);
function keep(kind,h){const t=KEEP[kind];if(h<=0)return 1;for(let i=1;i<t.length;i++)if(h<=t[i][0]){const a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(h-a[0])/(b[0]-a[0])}return 0}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,wet=c=>c!==null&&c>=51&&c<=99;
/* 依權重平均；缺的來源不算，權重自動補滿。 */
function mix(parts){let a=0,b=0;for(const [w,v] of parts)if(v!==null&&v!==undefined&&w>0){a+=w*v;b+=w}return b?a/b:null}
/* 在時間點之間做直線內插；頭尾不外插。points=[[ms,值]…] 已排序。 */
function between(points,t){if(!points.length||t<points[0][0]||t>points[points.length-1][0])return null;let lo=0,hi=points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;points[m][0]<=t?lo=m:hi=m}const a=points[lo],b=points[hi];return b[0]===a[0]||t===a[0]?a[1]:a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
/* 中央氣象署體感溫度公式（溫度°C、相對濕度%、風速公尺/秒）。 */
function feels(t,h,kmh){if(t===null||h===null)return null;const e=h/100*6.105*Math.exp(17.27*t/(237.7+t));return 1.04*t+.2*e-.65*((kmh||0)/3.6)-2.35}
/* 模式降雨機率 → 氣象署刻度。模式（尤其 ECMWF）對臺灣嚴重高估，直接顯示會誤導。 */
function modelPop(ec,ic){
  if(ec===null&&ic===null)return null;
  const x=ec!==null&&ic!==null?.41*ec+.36*ic-10:ec!==null?.606*ec-9.9:.6*ic+6.1;
  return clamp(Math.round(x/5)*5,0,100);
}
/* 氣象署報多少，實際下雨幾成（259 天、8 站、每 3 小時一格，共 13,070 格）。 */
const REAL={0:0,10:1,20:4,30:16,40:26,50:46,60:56,70:65,80:82,90:80,100:100};
const realRain=pop=>{const v=num(pop);if(v===null)return null;const a=clamp(Math.floor(v/10)*10,0,100),b=Math.min(100,a+10);return Math.round(REAL[a]+(REAL[b]-REAL[a])*(v-a)/10)};

/* 舊的雲端服務（cwa-forecast）只有機率、天氣與溫度；轉成同一種形狀，後面只需要一套算法。 */
function fromWorker(fc){
  if(!fc||!fc.hourly)return null;
  const keys=Object.keys(fc.hourly).filter(k=>/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(k)).sort(),at=k=>Date.parse(k+':00:00+08:00'),code=root.WeatherData?root.WeatherData.num:num,pop=[],sky=[],point=[];
  keys.forEach((k,i)=>{const v=fc.hourly[k],s=at(k);
    const p=code(v.pop);if(p!==null&&p>=0&&p<=100)pop.push([s,s+HOUR,p]);
    const c=code(v.wmo);if(c!==null)sky.push([s,s+HOUR,c,String(v.wx||'')]);
    // 前 36 小時是逐時值，之後官方每 3 小時才有一筆，中間是服務補的同一個值，不能當成真的逐時
    const t=code(v.t);if(t!==null&&(i<36||Number(k.slice(11))%3===0))point.push([s,t,null,null])});
  if(!pop.length&&!sky.length&&!point.length)return null;
  return {kind:'cwa-worker',scope:fc._scope==='county'?'county':'town',county:fc.county||'',town:fc.town||'',near:{modified:Date.parse(fc.updatedAt||'')||0,point:fc._scope==='county'?[]:point,wind:[],pop,sky},week:null,window:Number(fc.popWindowHours)||3};
}

function rebuild(wx,now=Date.now()){
  if(!wx||!wx.base||!Array.isArray(wx.hTime))return wx;
  const T=wx.hTime.map(t=>Date.parse(t)),n=T.length,ec=wx.base.ec||{},ic=wx.base.ic||{},of=wx.official||null;
  const rise=of&&num(of.alt)!==null&&num(wx.elevation)!==null?wx.elevation-of.alt:0,local=clamp((RISE.drop-Math.abs(rise))/(RISE.drop-RISE.trust),0,1),lifted=(v,per)=>v===null||v===undefined?v:v-rise*per;
  const near=of&&of.near&&{...of.near,point:of.near.point.map(p=>[p[0],lifted(p[1],perMeter(p[0])),lifted(p[2],perMeter(p[0])),p[3]])},half=of&&of.week?of.week.half.map(x=>({...x,hi:lifted(x.hi,RISE.day),lo:lifted(x.lo,RISE.night)})):[];
  const g=(m,k)=>{const a=m[k];return Array.isArray(a)&&a.length===n?a.map(num):new Array(n).fill(null)},E={},I={};
  for(const k of ['temp','hum','wind','dir','gust','pop','rain','code','cloud']){E[k]=g(ec,k);I[k]=g(ic,k)}
  // 官方的「白天 6～18 時」是臺灣時間；手機設在別的時區（例如印尼時間）也要對到同一段。國外地點才看手機時間。
  const clock=ms=>of?new Date(ms+TW).getUTCHours():new Date(ms).getHours();
  const day=i=>wx.hTime[i].slice(0,10),lerpAt=(a,t)=>between(T.map((x,i)=>[x,a[i]]).filter(p=>p[1]!==null),t);

  /* 1. 逐時溫度：兩個模式先對齊官方（同一批時刻的平均相等），再加權。對齊是必要的：ICON 在花蓮、臺東的格點落在高山上，原始值差 4 度。 */
  const cwa=near?near.point.map(p=>[p[0],p[1]]):[],C=T.map(t=>{const p=cwa.length?between(cwa,t):null;return p});
  const exact=new Set(cwa.map(p=>p[0])),K=T.map((t,i)=>i).filter(i=>exact.has(T[i]));
  const shift=(m,ref)=>{const a=K.filter(i=>m[i]!==null&&ref[i]!==null);return a.length>=12?mean(a.map(i=>m[i]-ref[i])):null};
  const refAll=(m,ref)=>{const a=T.map((t,i)=>i).filter(i=>m[i]!==null&&ref[i]!==null);return a.length>=12?mean(a.map(i=>m[i]-ref[i])):null};
  let de=0,di=0;
  if(K.length>=12){de=shift(E.temp,C)??0;di=shift(I.temp,C)??0}else di=refAll(I.temp,E.temp)??0;
  const model=T.map((t,i)=>mix(K.length>=12?[[W.temp.ec,E.temp[i]===null?null:E.temp[i]-de],[W.temp.ic,I.temp[i]===null?null:I.temp[i]-di]]:[[.3,E.temp[i]],[.7,I.temp[i]===null?null:I.temp[i]-di]]));
  const gap=K.filter(i=>model[i]!==null).map(i=>[T[i],C[i]-model[i]]);
  // 重疊的時刻太少、無法對齊時，有官方值的小時直接用官方，不混進沒校正過的模式
  let temp=T.map((t,i)=>{if(model[i]===null||K.length<12&&C[i]!==null)return C[i];const d=gap.length?between(gap,t):null;return d===null?model[i]:model[i]+W.temp.cwa*d});
  const lastPoint=gap.length?gap[gap.length-1][0]:null;

  /* 2. 每日最高最低：官方白天最高、前後兩晚最低，加上對齊後的模式。 */
  const dates=[...new Set(wx.hTime.map(t=>t.slice(0,10)))],info={};
  for(const d of dates){
    const at=T.map((t,i)=>i).filter(i=>day(i)===d),r=m=>{const v=at.map(i=>m[i]).filter(x=>x!==null);return v.length>=20?[Math.max(...v),Math.min(...v)]:null};
    const dawn0=Date.parse(d+'T00:00'),noon=of?dawn0+(36*HOUR-(dawn0+TW)%(24*HOUR))%(24*HOUR):dawn0+12*HOUR,is=(h,ms)=>half.find(x=>x.s<=ms&&ms<x.e&&(clock(x.s)>=6&&clock(x.s)<18)===h);
    const light=is(true,noon),before=is(false,noon-12*HOUR),after=is(false,noon+12*HOUR),lows=[light,before,after].filter(Boolean).map(x=>x.lo);
    // 只有逐時資料（備援服務）時，由官方逐時推出當天高低；白天或清晨沒蓋到就不猜
    const seen=(a,b)=>cwa.filter(p=>p[0]>=noon+a*HOUR&&p[0]<=noon+b*HOUR).map(p=>p[1]),mid=seen(-1,3),dawn=seen(-12,-4);
    info[d]={at,e:r(E.temp),i:r(I.temp),light,before,after,hi:light?light.hi:!half.length&&mid.length>=2?Math.max(...seen(-6,6)):null,
      lo:lows.length>=2||light&&lows.length?Math.min(...lows):!half.length&&dawn.length>=2?Math.min(...seen(-12,11)):null};
  }
  const have=(k,s)=>dates.filter(d=>info[d][k]&&info[d][s]!==null),bias=(k,s,j)=>{const a=have(k,s);return a.length>=2?mean(a.map(d=>info[d][k][j]-info[d][s])):null};
  const b={eh:bias('e','hi',0),el:bias('e','lo',1),ih:bias('i','hi',0),il:bias('i','lo',1)};
  const both=dates.filter(d=>info[d].e&&info[d].i),gapEI=j=>both.length>=3?mean(both.map(d=>info[d].i[j]-info[d].e[j])):0;
  const first=half.length?new Date(half[0].s+TW).toISOString().slice(0,10):dates[0];
  const daily=(d,j)=>{
    const x=info[d],o=j?x.lo:x.hi,e=x.e?x.e[j]:null,i=x.i?x.i[j]:null,be=j?b.el:b.eh,bi=j?b.il:b.ih,lead=Math.round((Date.parse(d)-Date.parse(first))/86400000),w=lead>=5?W.far:W.near;
    if(o!==null)return mix([[w.cwa,o],[w.ec,e!==null&&be!==null?e-be:null],[w.ic,i!==null&&bi!==null?i-bi:null]]);
    if(b.eh!==null&&e!==null&&be!==null)return mix([[.5,e-be],[.5,i!==null&&bi!==null?i-bi:null]]);
    return mix([[.5,e],[.5,i===null?null:e===null?i:i-gapEI(j)]]);
  };
  const D={};for(const d of dates)D[d]={hi:daily(d,0),lo:daily(d,1)};

  /* 3. 官方逐時只到第 3 天；之後的逐時用模式的形狀，拉到剛好通過官方的最高與最低。 */
  if(lastPoint!==null&&half.length){
    const pins=[[lastPoint,temp[T.indexOf(lastPoint)]-model[T.indexOf(lastPoint)]]];
    for(const d of dates){
      const x=info[d];if(!x.e&&!x.i)continue;
      const pick=(list,better)=>list.filter(i=>T[i]>lastPoint+2*HOUR&&model[i]!==null).reduce((m,i)=>m===null||better(model[i],model[m])?i:m,null),hourOf=i=>clock(T[i]);
      const lo=pick(x.at.filter(i=>hourOf(i)<9),(p,q)=>p<q),hi=pick(x.at.filter(i=>hourOf(i)>=9&&hourOf(i)<18),(p,q)=>p>q);
      if(lo!==null&&x.lo!==null&&D[d].lo!==null)pins.push([T[lo],D[d].lo-model[lo]]);
      if(hi!==null&&x.hi!==null&&D[d].hi!==null)pins.push([T[hi],D[d].hi-model[hi]]);
    }
    pins.sort((p,q)=>p[0]-q[0]);
    if(pins.length>1)temp=temp.map((v,i)=>T[i]<=lastPoint||model[i]===null?v:model[i]+(between(pins,T[i])??pins[pins.length-1][1]));
  }

  if(local<1){
    const alone=(a,b)=>mix([[.5,a],[.5,b]]);temp=temp.map((v,i)=>{const m=alone(E.temp[i],I.temp[i]);return v===null||m===null?v??m:local*v+(1-local)*m});
    for(const d of dates)for(const [k,j] of [['hi',0],['lo',1]]){const m=alone(info[d].e&&info[d].e[j],info[d].i&&info[d].i[j]);if(m!==null)D[d][k]=D[d][k]===null?m:local*D[d][k]+(1-local)*m}
  }

  /* 4. 濕度、風、陣風、雲、雨量 */
  const ch=near?near.point.filter(p=>p[3]!==null).map(p=>[p[0],p[3]]):[],cw=near?near.wind.map(p=>[p[0],p[1]]):[];
  let hum=T.map((t,i)=>{const c=between(ch,t);return c===null?mix([[.3,E.hum[i]],[.7,I.hum[i]]]):mix([[W.hum.cwa,c],[W.hum.ec,E.hum[i]],[W.hum.ic,I.hum[i]]])}).map(v=>v===null?null:clamp(v-DAMP,5,100));
  let wind=T.map((t,i)=>{const m=E.wind[i]??I.wind[i],c=between(cw,t);return c===null?m:mix([[W.wind.cwa,c],[W.wind.ec,m]])});
  let gust=T.map((t,i)=>E.gust[i]??I.gust[i]);
  const dir=T.map((t,i)=>E.dir[i]??I.dir[i]);

  /* 5. 測站校正：把「現在實測」與「同一時刻預報」的差，按經驗係數往後遞減。 */
  const o=wx.obs&&now-wx.obs.time<=OBS_MAX&&wx.obs.time-now<=120000?wx.obs:null,left={},r2=a=>a.map(v=>v===null?null:Math.round(v*100)/100),pure={temp:r2(temp),hum:r2(hum),wind:r2(wind)};
  if(o){
    const fix=(kind,a,v,t0,lo,hi)=>{const f=v===null||v===undefined?null:lerpAt(a,t0);if(f===null)return a;const r=v-f;left[kind]={r,t:t0};return a.map((x,i)=>x===null||T[i]<t0-HOUR?x:clamp(x+r*keep(kind,(T[i]-t0)/HOUR),lo,hi))};
    temp=fix('temp',temp,o.temperature,o.time,-40,60);hum=fix('hum',hum,o.humidity,o.time,5,100);wind=fix('wind',wind,o.windKmh,o.time,0,400);
    // 測站的最大陣風是「上一個整點小時內」的最大值
    if(o.gustKmh!==null&&o.gustKmh!==undefined&&o.gustAt&&now-o.gustAt<=OBS_MAX)gust=fix('gust',gust,o.gustKmh,Math.floor((o.gustAt-60000)/HOUR)*HOUR,0,500);
  }
  gust=gust.map((v,i)=>v===null?null:Math.max(v,wind[i]??0));

  /* 6. 今天的最高最低：已經量到的用實測，還沒到的時段用校正後的預報。 */
  const today=dates.find(d=>info[d].at.some(i=>T[i]<=now&&now<T[i]+HOUR));
  if(today){
    const rest=info[today].at.filter(i=>T[i]>now&&temp[i]!==null).map(i=>temp[i]),has=o&&o.temperature!==null&&o.temperature!==undefined,h=clock(now);
    // 逐時值抓不到兩個整點之間的最高點，實測平均差 0.45°；最低 0.25°
    const past=info[today].at.filter(i=>T[i]<=now&&temp[i]!==null).map(i=>temp[i]),seenHi=has&&num(o.hi)!==null?o.hi:past.length?Math.max(...past):null,seenLo=has&&num(o.lo)!==null?o.lo:past.length?Math.min(...past):null;
    const up=rest.length?Math.max(...rest)+.45:null,down=rest.length?Math.min(...rest)-.25:null;
    if(has&&seenHi!==null){const v=Math.max(seenHi,up??-99);D[today].hi=h<9&&D[today].hi!==null?Math.max(seenHi,(v+D[today].hi)/2):v}
    if(has&&seenLo!==null)D[today].lo=Math.min(seenLo,down??99);
    D[today].seen=has&&num(o.hi)!==null;
  }

  /* 7. 降雨機率：官方 3 小時值照原樣；官方沒有的時段用換算過的模式值（同樣以 3 小時為一格）。 */
  const src=wx.provider||'open-meteo',pop=[],popSrc=[],official=new Array(n).fill(null),meta=new Array(n).fill(null),modelRow=[];
  const block=T.map(t=>Math.floor((t+TW)/(3*HOUR))),top=(a,i)=>{const v=[];for(let k=Math.max(0,i-2);k<Math.min(n,i+3);k++)if(block[k]===block[i]&&a[k]!==null)v.push(a[k]);return v.length?Math.max(...v):null};
  const calibrated=src==='open-meteo';
  for(let i=0;i<n;i++){
    const w=near&&near.pop.find(x=>x[0]<=T[i]&&T[i]<x[1]),raw=calibrated?modelPop(top(E.pop,i),top(I.pop,i)):E.pop[i];modelRow.push(raw);
    if(w){official[i]=w[2];const k=near.pop.filter(x=>x[2]===w[2]&&x[1]-x[0]===HOUR);meta[i]={start:new Date(w[0]).toISOString(),end:new Date(w[1]).toISOString(),windowHours:k.length?of.window:Math.round((w[1]-w[0])/HOUR)}}
    pop.push(official[i]??raw);popSrc.push(official[i]!==null?'cwa':raw===null?'none':src);
  }

  /* 8. 天氣圖示：官方有逐 3 小時就用它；更後面的日子用官方 12 小時天氣，由模式決定雨落在哪幾個小時。 */
  const rain=T.map((t,i)=>mix([[.5,E.rain[i]],[.5,I.rain[i]]])),cloud0=T.map((t,i)=>mix([[.5,E.cloud[i]],[.5,I.cloud[i]]])),dry=c=>c===null?null:c<=15?0:c<=40?1:c<=80?2:3;
  const twoWet=i=>I.code[i]===null?wet(E.code[i])||(rain[i]??0)>=.1:E.code[i]===null?wet(I.code[i]):wet(E.code[i])&&wet(I.code[i])||(rain[i]??0)>=.2;
  const modelCode=T.map((t,i)=>{const c=E.code[i]??I.code[i];if(c===null)return null;if(!wet(c)||twoWet(i))return c;return dry(cloud0[i])??c}),skyCwa=new Array(n).fill(null);
  const brief=t=>root.WxOfficial?root.WxOfficial.shortSky(t):String(t||''),words=new Array(n).fill('');
  const code=T.map((t,i)=>{
    const s=near&&near.sky.find(x=>x[0]<=t&&t<x[1]);if(s){skyCwa[i]=s[2];words[i]=brief(s[3]);return s[2]}
    const p=half.find(x=>x.s<=t&&t<x.e);if(!p||p.code===null)return modelCode[i];
    return !wet(p.code)?p.code:twoWet(i)?p.code:cloud0[i]===null?3:cloud0[i]>=75?3:2;
  });
  // 模式的「現在」只來自一個模式；另一個模式沒有雨時不當成正在下雨（ECMWF 報有雨而官方報 20% 時，實際下雨只有 4%）
  const at=T.findIndex(t=>t<=now&&now<t+HOUR);
  if(wx.codeNow===undefined){wx.codeNow=num(wx.code);wx.precipNow=num(wx.currentPrecip)}
  const calm=at>=0&&wet(wx.codeNow)&&modelCode[at]!==null&&!wet(modelCode[at]);
  wx.codeModel=calm?modelCode[at]:wx.codeNow;wx.currentPrecip=calm?0:wx.precipNow;
  const said=at>=0?skyCwa[at]:null;wx.code=said??wx.codeModel;wx.currentWeatherSource=said===null?wx.provider||'open-meteo':'cwa';
  const cloud=T.map((t,i)=>{const c=cloud0[i],k=skyCwa[i];if(k===null)return c;const v=c??50;return Math.round(k===0?Math.min(v,18):k===1?clamp(v,18,45):k===2?clamp(v,45,80):Math.max(v,85))});

  /* 9. 每天一個圖示：官方白天的天氣；沒有官方時看白天幾小時真的有雨，不用「當天最嚴重的一小時」。 */
  const days=dates.filter(d=>wx.dayKeys?wx.dayKeys.includes(d):true).map(d=>{
    const x=info[d],old=(wx.daysModel||[]).find(q=>q.date===d)||{},p=x.light||x.after||null,lit=x.at.filter(i=>{const h=clock(T[i]);return h>=6&&h<18&&code[i]!==null}),rainy=lit.filter(i=>wet(code[i]));
    const guess=!lit.length?num(old.code):rainy.length>=3?code[rainy[Math.floor(rainy.length/2)]]:lit.map(i=>code[i]).filter(c=>!wet(c)).sort((a,b)=>a-b)[Math.floor(lit.filter(i=>!wet(code[i])).length/2)]??num(old.code);
    let hi=D[d].hi??num(old.hi),lo=D[d].lo??num(old.lo);const v=x.at.map(i=>temp[i]).filter(q=>q!==null);
    if(hi===null||lo===null)return null;hi=Math.round(hi);lo=Math.round(lo);
    // 同一天的逐時數字不能超出當天的最高最低
    if(v.length){hi=Math.max(hi,Math.round(Math.max(...(d===today?x.at.filter(i=>T[i]>=now-HOUR&&temp[i]!==null).map(i=>temp[i]):v),-99)));lo=Math.min(lo,Math.round(Math.min(...(d===today?x.at.filter(i=>T[i]>=now-HOUR&&temp[i]!==null).map(i=>temp[i]):v),99)))}
    return {date:d,code:p&&p.code!==null&&p.code!==undefined?p.code:guess,hi:Math.max(hi,lo),lo:Math.min(hi,lo),text:p?p.text:'',label:p?brief(p.text):'',uv:x.light&&x.light.uv!==undefined?x.light.uv:null,source:x.hi!==null||x.lo!==null?'cwa':src,seen:!!D[d].seen};
  }).filter(Boolean);

  const r1=a=>a.map(v=>v===null?null:Math.round(v*10)/10),own=near?near.point.filter(p=>p[2]!==null).map(p=>[p[0],p[2]-p[1]]):[];
  Object.assign(wx,{hTemp:r1(temp),hHum:hum.map(v=>v===null?null:Math.round(v)),hWind:r1(wind),hGust:r1(gust),hWindDir:dir,hRain:rain.map(v=>v===null?null:Math.round(v*100)/100),hCloud:cloud,
    hFeel:T.map((t,i)=>{const d=between(own,t),v=temp[i]===null?null:d!==null?temp[i]+d:feels(temp[i],hum[i],wind[i]);return v===null?null:Math.round(v*10)/10}),
    hPrec:pop,hPopSource:popSrc,hPopCwa:official,hPopCwaMeta:meta,hPrecModel:modelRow,hCode:code,hText:words,hCodeCwa:skyCwa,hCodeModel:modelCode,
    _popWindowH:official.some(v=>v!==null)?(of.window||3):null,_popSource:official.some(v=>v!==null)?(popSrc.some(s=>s===src)?'cwa-mixed':'cwa'):src,_cwaPopHours:official.filter(v=>v!==null).length,_cwaForecastOk:!!of,_cwaScope:of?of.scope||'town':null,
    pure,left,builtAt:now});
  if(days.length)wx.days=days;
  return wx;
}

/* 此刻的數值：預報內插到這一分鐘，再加上測站校正。測站值本身有 10～20 分鐘的延遲，這樣才是「現在」而不是「剛才」。 */
function live(wx,now=Date.now()){
  if(!wx||!Array.isArray(wx.hTime))return null;
  const T=wx.hTime.map(t=>Date.parse(t)),i=T.findIndex((t,k)=>t<=now&&now<t+HOUR);if(i<0)return null;
  const f=(now-T[i])/HOUR,at=(shown,kind)=>{
    const a=wx.pure&&wx.pure[kind]||shown,p=num(a&&a[i]),q=num(a&&a[i+1]);if(p===null)return null;
    const L=wx.left&&wx.left[kind];return (q===null||T[i+1]-T[i]>HOUR?p:p+(q-p)*f)+(L&&now>=L.t?L.r*keep(kind,(now-L.t)/HOUR):0)};
  const o=wx.obs&&now-wx.obs.time<=SHOW_MAX&&wx.obs.time-now<=120000?wx.obs:null,temp=at(wx.hTemp,'temp'),hum=at(wx.hHum,'hum'),wind=at(wx.hWind,'wind'),gust=num(wx.hGust&&wx.hGust[i]);
  const h=hum===null?null:clamp(hum,0,100),w=wind===null?null:Math.max(0,wind);
  return {index:i,temp,humidity:h,wind:w,gust:gust===null?null:Math.max(gust,w||0),windDirection:o&&o.windDirection!==null&&o.windDirection!==undefined?o.windDirection:num(wx.hWindDir&&wx.hWindDir[i]),cloud:num(wx.hCloud&&wx.hCloud[i]),feels:feels(temp,h,w),measured:!!(o&&o.temperature!==null&&o.temperature!==undefined),obs:o};
}

/* 接下來一小時會不會下雨。天氣頁的雷達推估（radar/nowcast.js）還沒載入或抓不到時用這個：
   所在地上空的官方回波（<10、10、20、≥30 dBZ）× 附近雨量站現在是乾是濕，再依氣象署的雷達外推加減分（勝率的對數）。
   比例是 2026-12-14～29 共 15 天、1,335 個雨量站、47 萬次對照；外推沒有歷史檔，加減分用 12-29 上午量的（scripts/accuracy/rain.cjs history）。 */
const ECHO=[10,20,30],SEEN={dry:[3,22,27,39],past:[39,60,65,73],now:[56,72,80,86],none:[5,37,52,74]},NUDGE={dry:[-.78,.17,1.09],past:[-.77,.23,.7],now:[-.54,.07,.51],none:[-.77,.2,.8]};
function outlook(wx,now=Date.now(),gauge=wx&&wx.gauge){
  const o=wx&&wx.outlook;if(!o)return null;
  const next=o.next&&now-o.next.at<45*60000&&o.next.at-now<120000?o.next:null,echo=o.echo&&now-o.echo.at<35*60000&&o.echo.at-now<120000?o.echo:null;
  if(!next&&!echo)return null;
  const mm=next?next.value||0:null,dbz=echo?Math.max(echo.near??-99,echo.value??-99):null,ground=official().ground(gauge,now),rank=(edges,v)=>edges.filter(e=>v>=e).length;
  // 沒有雨時外推是「無效值」，資料中斷時也是；回波也讀不到就不下結論
  if(!mm&&dbz===null)return {state:'unknown',ground,chance:null,strong:false,at:next?next.at:null,until:next?next.at+HOUR:null,echoAt:null};
  // 外推的前兩級（0.05、0.5 mm）同時用來加減分；回波缺席時用外推推回大約幾級
  const level=mm===null?null:rank([.05,.5],mm),base=SEEN[ground][dbz===null?level:rank(ECHO,dbz)],odds=base/(100-base)*Math.exp((level===null?0:NUDGE[ground][level])+(ground==='none'?0:official().sofar(ground,gauge&&gauge.rain1h)));
  const chance=Math.round(100*odds/(1+odds)),strong=dbz!==null&&dbz>=40&&(mm===null||mm>=1);
  return {state:chance>=60||strong?'wet':chance>=35?'maybe':chance>=20?'slight':'dry',ground,chance:strong?Math.max(75,chance):chance,strong,at:next?next.at:null,until:next?next.at+HOUR:null,echoAt:echo?echo.at:null};
}

const api={rebuild,live,outlook,SEEN,NUDGE,perMeter,RISE,keep,feels,modelPop,realRain,fromWorker,between,KEEP,W,SHOW_MAX};
root.WxBlend=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
