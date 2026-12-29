'use strict';
/* 用正式程式碼（wx-blend.js）把 cases.json 裡每個真實案例重算一遍，跟實測比。
   node scripts/accuracy/score.cjs [--dir /tmp/myshift-accuracy] [--no-official | --hourly-only] [--site]
   「舊」＝ v464 以前畫面用的 ECMWF 原值；數字是平均絕對誤差，括號是平均偏差。 */
process.env.TZ='Asia/Taipei';
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'../..'),args=process.argv.slice(2),flag=k=>args.includes(k),at=args.indexOf('--dir'),dir=at>=0?args[at+1]:'/tmp/myshift-accuracy';
const O=globalThis.WxOfficial=require(path.join(root,'wx-official.js')),B=require(path.join(root,'wx-blend.js'));
if(flag('--mountain')){ // 山區：官方預報要不要換算高度（資料由 mountain.py 產生）
  const M=JSON.parse(fs.readFileSync(path.join(dir,'mountain.json'),'utf8')),sum={},blank=M[0].hTime.map(()=>null),rows=t=>({temp:t,hum:blank,wind:blank,dir:blank,gust:blank,pop:blank,rain:blank,code:blank,cloud:blank});
  for(const c of M){const run=alt=>B.rebuild({hTime:c.hTime,provider:'open-meteo',elevation:c.ground,base:{ec:rows(c.ec),ic:rows(c.ic)},official:{alt,near:{point:c.cwa.map(p=>[p[0],p[1],null,null]),wind:[],pop:[],sky:[]}},days:[]},Date.parse(c.hTime[7])).hTemp,plain=run(null),lift=run(c.alt),s=sum[c.site]=sum[c.site]||[c.ground-c.alt,0,0,0,0];
    c.obs.forEach((o,i)=>{if(o===null||o===undefined||o<-50||i<7||c.ec[i]===null||c.ic[i]===null)return;s[1]++;s[2]+=Math.abs(c.ec[i]-o);s[3]+=Math.abs(plain[i]-o);s[4]+=Math.abs(lift[i]-o)})}
  const T=[0,0,0];for(const [k,s] of Object.entries(sum)){const v=s.slice(2).map(x=>x/s[1]);v.forEach((x,i)=>T[i]+=x/Object.keys(sum).length);console.log(k.padEnd(5),`比代表點高 ${Math.round(s[0])} 公尺`.padEnd(16),`只用 ECMWF ${v[0].toFixed(2)}°　官方不換算 ${v[1].toFixed(2)}°　換算後 ${v[2].toFixed(2)}°　(${s[1]} 小時)`)}
  console.log('平均　　',T.map(x=>x.toFixed(2)).join('　'));process.exit(0);
}
const cases=JSON.parse(fs.readFileSync(path.join(dir,'cases.json'),'utf8')),H=3600000;
const acc={},add=(k,e)=>{const a=acc[k]=acc[k]||[0,0,0];a[0]++;a[1]+=e;a[2]+=Math.abs(e)},show=k=>acc[k]?`${(acc[k][2]/acc[k][0]).toFixed(2)}(${acc[k][1]>=0?'+':''}${(acc[k][1]/acc[k][0]).toFixed(2)})`:'—',row=(k,list,name=k)=>console.log(name.padEnd(10),list.map(x=>show(k+x)).join('  '));
const real=v=>v!==null&&v!==undefined&&v>-50,ok=v=>v!==null&&v!==undefined&&v>=0,brier={new:[0,0],old:[0,0],far:[0,0],farOld:[0,0]},odds={};
for(const c of cases){
  for(const p of c.near.sky)p[2]=O.skyCode(p[3]);for(const p of c.half)p.code=O.skyCode(p.text);
  const T=c.hTime.map(t=>Date.parse(t)),day=h=>Math.floor(h/24)+1,fill=m=>({...m,dir:T.map(()=>90),code:m.rain.map(r=>r===null?null:r>=.1?61:2)}),ec=c.base.ec;
  const make=()=>({hTime:c.hTime,provider:'open-meteo',base:{ec:fill(ec),ic:fill(c.base.ic)},official:flag('--no-official')?null:{near:c.near,week:flag('--hourly-only')?null:{half:c.half}},days:[]}),wx=B.rebuild(make(),T[7]);
  for(let i=7;i<168;i++){const o=c.obs[i],d=day(i);if(!o)continue;
    if(real(o[0])){if(wx.hTemp[i]!==null){add('溫度新'+d,wx.hTemp[i]-o[0]);if(d<=3)add('站新'+c.site,wx.hTemp[i]-o[0])}if(ec.temp[i]!==null){add('溫度舊'+d,ec.temp[i]-o[0]);if(d<=3)add('站舊'+c.site,ec.temp[i]-o[0])}}
    if(d<=3&&o[1]>0){if(wx.hHum[i]!==null)add('濕度新'+d,wx.hHum[i]-o[1]);if(ec.hum[i]!==null)add('濕度舊'+d,ec.hum[i]-o[1])}
    if(d<=3&&ok(o[2])){if(wx.hWind[i]!==null)add('風新'+d,wx.hWind[i]-o[2]);if(ec.wind[i]!==null)add('風舊'+d,ec.wind[i]-o[2])}}
  for(let d=0;d<7;d++){const o=c.day[d],q=wx.days.find(x=>x.date===c.hTime[d*24].slice(0,10)),e=ec.temp.slice(d*24,d*24+24).filter(v=>v!==null);if(!o||!real(o.hi)||!real(o.lo)||!q)continue;
    add('高新'+(d+1),q.hi-o.hi);add('低新'+(d+1),q.lo-o.lo);if(e.length>20){add('高舊'+(d+1),Math.round(Math.max(...e))-o.hi);add('低舊'+(d+1),Math.round(Math.min(...e))-o.lo)}}
  // 降雨機率：每 3 小時一格，量到 0.1 mm 以上算有雨
  for(let i=8;i<165;i++){if(new Date(T[i]).getHours()%3)continue;const r=[1,2,3].map(k=>c.obs[i+k]&&c.obs[i+k][4]);if(!r.every(ok))continue;
    const y=r[0]+r[1]+r[2]>=.1?1:0,p=wx.hPrec[i],e=Math.max(...[0,1,2].map(k=>ec.pop[i+k]??-1));if(p===null||e<0)continue;const own=wx.hPopSource[i]==='cwa',a=brier[own?'new':'far'],b=brier[own?'old':'farOld'];a[0]++;a[1]+=(p/100-y)**2;b[0]++;b[1]+=(e/100-y)**2;
    if(own&&day(i)===1){const g=odds[p]=odds[p]||[0,0];g[0]++;g[1]+=y}}
  // 在不同時刻打開 App：有當下的測站值
  for(const h of [3,8,12,16,20]){const o=c.obs[h];if(!o||!real(o[0]))continue;const past=c.obs.slice(0,h+1).filter(x=>x&&real(x[0])).map(x=>x[0]),x=make();
    x.obs={time:T[h],temperature:o[0],humidity:o[1],windKmh:ok(o[2])?o[2]:null,gustKmh:ok(o[3])?o[3]:null,gustAt:T[h],hi:Math.max(...past),lo:Math.min(...past)};B.rebuild(x,T[h]+60000);
    for(const k of [1,2,3,6,12]){const q=c.obs[h+k];if(!q)continue;
      if(real(q[0])){add('溫度校正後'+k,x.hTemp[h+k]-q[0]);add('溫度校正前'+k,wx.hTemp[h+k]-q[0]);if(ec.temp[h+k]!==null)add('溫度原本'+k,ec.temp[h+k]-q[0])}
      if(ok(q[2])&&ec.wind[h+k]!==null){add('風校正後'+k,x.hWind[h+k]-q[2]);add('風原本'+k,ec.wind[h+k]-q[2])}if(ok(q[3])&&ec.gust[h+k-1]!==null){add('陣風校正後'+k,x.hGust[h+k-1]-q[3]);add('陣風原本'+k,ec.gust[h+k-1]-q[3])}}
    const D=c.day[0],q=x.days[0];if(D&&real(D.hi)&&real(D.lo)){add('今天最高'+h,q.hi-D.hi);add('今天最低'+h,q.lo-D.lo)}}
}
console.log(cases.length,'個案例',flag('--no-official')?'（沒有官方預報）':flag('--hourly-only')?'（只有官方逐時）':'','\n第 1～7 天');
for(const k of ['溫度舊','溫度新','高舊','高新','低舊','低新'])row(k,[1,2,3,4,5,6,7]);for(const k of ['濕度舊','濕度新','風舊','風新'])row(k,[1,2,3]);
console.log('\n用現在的測站值校正，1／2／3／6／12 小時後');for(const k of ['溫度原本','溫度校正前','溫度校正後','風原本','風校正後','陣風原本','陣風校正後'])row(k,[1,2,3,6,12]);
console.log('\n3／8／12／16／20 點看今天');row('今天最高',[3,8,12,16,20]);row('今天最低',[3,8,12,16,20]);
const b=a=>a[0]?(a[1]/a[0]).toFixed(4):'—';console.log('\n降雨機率 Brier（越小越準）：官方時段',b(brier.new),'（ECMWF 原值',b(brier.old)+'）；官方沒有的時段',b(brier.far),'（ECMWF 原值',b(brier.farOld)+'）');
console.log('氣象署報的機率 → 實際下雨',Object.entries(odds).map(([p,g])=>`${p}%→${Math.round(100*g[1]/g[0])}%(${g[0]})`).join(' '));
if(flag('--site')){console.log('\n各站前三天逐時溫度 舊 → 新');for(const s of new Set(cases.map(c=>c.site)))console.log(s,show('站舊'+s),'→',show('站新'+s))}
