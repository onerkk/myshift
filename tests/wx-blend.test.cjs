'use strict';
// 預報合成：官方＋兩個模式＋測站。每一條規則都對應 REDESIGN.md「v465」裡量過的數字。
process.env.TZ='Asia/Taipei';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=undefined;const O=require('../wx-official.js');globalThis.WxOfficial=O;const B=require('../wx-blend.js');
const H=3600000,D0=Date.parse('2026-12-29T00:00:00+08:00'),N=168,two=n=>String(n).padStart(2,'0');
const stamp=ms=>{const d=new Date(ms+8*H);return d.toISOString().slice(0,13)+':00'},T=Array.from({length:N},(_,i)=>D0+i*H),wave=i=>20+4*Math.sin((i%24-9)/24*2*Math.PI);
const model=(f,o={})=>({temp:T.map((_,i)=>f(i)),hum:T.map(()=>o.hum??80),wind:T.map(()=>o.wind??10),dir:T.map(()=>90),gust:T.map(()=>o.gust??20),pop:T.map((_,i)=>typeof o.pop==='function'?o.pop(i):o.pop??0),rain:T.map((_,i)=>typeof o.rain==='function'?o.rain(i):o.rain??0),code:T.map((_,i)=>typeof o.code==='function'?o.code(i):o.code??2),cloud:T.map(()=>o.cloud??50)});
/* 官方：06:00 起 36 小時逐時、之後每 3 小時到第 72 小時；一週每 12 小時 */
function official(f=wave,o={}){
  const point=[];for(let h=6;h<78;h++)if(h<42||h%3===0)point.push([D0+h*H,f(h),f(h)-1,o.hum??85]);
  const span=n=>Array.from({length:n},(_,k)=>k),pop=span(24).map(k=>[D0+(6+k*3)*H,D0+(9+k*3)*H,o.pop??20]),sky=span(24).map(k=>[D0+(6+k*3)*H,D0+(9+k*3)*H,o.code??2,o.text??'多雲']);
  const half=span(14).map(k=>{const day=k%2===0;return {s:D0+(6+k*12)*H,e:D0+(18+k*12)*H,hi:day?o.hi??24:o.hi??21,lo:o.lo??16,code:o.dayCode??1,text:o.dayText??'晴時多雲',uv:day?5:undefined}});
  return {kind:'cwa-town',id:'67000020',county:'臺南市',town:'鹽水區',near:{modified:D0,point,wind:point.map(p=>[p[0],o.wind??10,0]),pop,sky},week:o.week===false?null:{modified:D0,half},checkedAt:D0};
}
const make=(ec,ic,of,more={})=>({hTime:T.map(stamp),provider:'open-meteo',base:{ec,ic},official:of,code:2,currentPrecip:0,days:[],...more});
const build=(wx,at=D0+7*H)=>B.rebuild(wx,at),close=(a,b,e=.06)=>assert.ok(Math.abs(a-b)<=e,`${a} 應接近 ${b}`);

test('hourly temperature is the measured-weight mix, and a model sitting on the wrong terrain does not drag it',()=>{
  const wx=build(make(model(i=>wave(i)+1),model(i=>wave(i)-4.5),official()));// ICON 在花蓮、臺東就是差這麼多
  for(const i of [8,20,40])close(wx.hTemp[i],wave(i));
  const w=build(make(model(i=>wave(i)+(i===30?3:0)),model(wave),official()));close(w.hTemp[30],wave(30)+.6,.12);// 只有 ECMWF 在那一小時高 3 度 → 影響 0.2
  assert.equal(build(make(model(wave),null,official())).hTemp[20],Math.round(wave(20)*10)/10,'少一個模式也能算');
  assert.ok(build(make(model(wave),model(wave),null)).hTemp.every(v=>v!==null),'沒有官方也能算');
});
test('on a mountain the township forecast is carried up to where the phone is, and far above it the models take over',()=>{
  const up=(m,of,rise)=>build({...make(model(i=>wave(i)-m),model(i=>wave(i)-m),{...of,alt:200}),elevation:200+rise}),flat=build(make(model(wave),model(wave),official()));
  const same=up(0,official(),0);assert.deepEqual(same.hTemp,flat.hTemp,'高度相同就完全不變');
  assert.deepEqual(build({...make(model(wave),model(wave),{...official(),alt:null}),elevation:900}).hTemp,flat.hTemp,'不知道高度時不亂換算');
  const a=up(7,official(),1000);close(a.hTemp[25],wave(25)-.4*6-.6*7,.1);close(a.hTemp[37],wave(37)-.4*8-.6*7,.1);// 官方 40%（夜裡每 100 公尺 0.6°、白天 0.8°）＋模式 60%
 
  const day=a.days[1];assert.ok(day.hi<=18&&day.hi>=15&&day.lo<=11,`每日高低也要換算：${day.lo}～${day.hi}`);
  const top=up(19,official(),3300);for(const i of [10,30,60])close(top.hTemp[i],wave(i)-19,.15);assert.ok(top.days[2].hi<8,'高差 2.5 公里以上只看模式');
  const low=build({...make(model(i=>wave(i)+5),model(i=>wave(i)+5),{...official(),alt:900}),elevation:100});assert.ok(low.hTemp[30]>wave(30)+4.5,'人在山下、代表點在山上，反過來換算');
  for(let h=0;h<24;h++)assert.ok(B.perMeter(D0+h*H)>=B.RISE.night-1e-9&&B.perMeter(D0+h*H)<=B.RISE.day+1e-9);assert.ok(B.perMeter(D0+13*H)>B.perMeter(D0+1*H));
});
test('rebuilding any number of times gives the same answer',()=>{
  const wx=make(model(wave,{pop:60,rain:.3,code:61}),model(i=>wave(i)+1),official());wx.obs={time:D0+9*H,temperature:17,humidity:90,windKmh:5,gustKmh:18,gustAt:D0+9*H,hi:18,lo:15};
  const pick=()=>JSON.stringify([wx.hTemp,wx.hHum,wx.hWind,wx.hGust,wx.hPrec,wx.hCode,wx.days,wx.code]);build(wx,D0+9.2*H);const a=pick();build(wx,D0+9.2*H);build(wx,D0+9.2*H);assert.equal(pick(),a);
});
test('a station reading corrects now fully and fades by the measured rate',()=>{
  const at=D0+10*H,plain=build(make(model(wave),model(wave),official()),at),wx=make(model(wave),model(wave),official());wx.obs={time:at,temperature:plain.hTemp[10]+2,humidity:95,windKmh:20};build(wx,at);
  close(wx.hTemp[10],plain.hTemp[10]+2);close(wx.hTemp[11]-plain.hTemp[11],1.76,.11);close(wx.hTemp[13]-plain.hTemp[13],1.3,.11);close(wx.hTemp[16]-plain.hTemp[16],.82,.11);
  close(wx.hTemp[34]-plain.hTemp[34],.92,.11);assert.equal(wx.hTemp[60],plain.hTemp[60],'兩天後不再受影響');assert.equal(wx.hTemp[5],plain.hTemp[5],'過去的時刻不改寫');
  build(wx,at+3.1*H);assert.equal(wx.hTemp[15],plain.hTemp[15],'讀數超過 3 小時就不用');
  assert.equal(B.keep('temp',0),1);assert.equal(B.keep('temp',1),.88);assert.equal(B.keep('temp',99),0);
});
test('the headline number is this minute, not the last station report',()=>{
  const wx=make(model(i=>10+i),model(i=>10+i),null);wx.obs={time:D0+8*H,temperature:18.5,humidity:90,windKmh:6,windDirection:0,count:4};build(wx,D0+8.3*H);
  const v=B.live(wx,D0+8.3*H);close(v.temp,18.3+.5*(1-.12*.3),.05);assert.equal(v.measured,true);assert.equal(v.windDirection,0);
  assert.equal(B.live(wx,D0+8*H+41*60000).measured,false,'40 分鐘後不再稱為實測');assert.equal(B.live(wx,D0-9*H),null);
});
test('today keeps what was already measured: the morning low does not disappear in the afternoon',()=>{
  const wx=make(model(wave),model(wave),official());wx.obs={time:D0+15*H,temperature:23,humidity:60,windKmh:5,hi:26.4,lo:13.2};build(wx,D0+15.1*H);
  const d=wx.days[0];assert.equal(d.hi,26);assert.equal(d.lo,13);assert.equal(d.seen,true);assert.equal(wx.days[1].seen,false);
  const early=make(model(wave),model(wave),official());early.obs={time:D0+10*H,temperature:21,humidity:60,windKmh:5,hi:21,lo:16};build(early,D0+10*H);assert.ok(early.days[0].hi>=24,'上午看，最高溫是還沒到的預報');
});
test('every hour of a day stays between that day\'s low and high',()=>{
  const wx=build(make(model(i=>wave(i)*1.1),model(i=>wave(i)*.9),official()));
  for(const d of wx.days.slice(1)){const v=wx.hTime.map((t,i)=>t.startsWith(d.date)?wx.hTemp[i]:null).filter(x=>x!==null);assert.ok(Math.round(Math.max(...v))<=d.hi&&Math.round(Math.min(...v))>=d.lo,d.date)}
});
test('from day four on the hours follow the official high and low, without jumps',()=>{
  const wx=build(make(model(i=>wave(i)-3),model(i=>wave(i)-3),official(wave,{hi:27,lo:12})));
  const day=wx.hTime.map((t,i)=>t.startsWith('2027-01-02')?wx.hTemp[i]:null).filter(v=>v!==null);assert.ok(Math.max(...day)>24&&Math.min(...day)<16);
  for(let i=1;i<N;i++)assert.ok(Math.abs(wx.hTemp[i]-wx.hTemp[i-1])<3.2,`第 ${i} 小時跳了 ${wx.hTemp[i-1]}→${wx.hTemp[i]}`);
});
test('official rain chances are shown untouched; model ones are converted to how often it really rains',()=>{
  const wx=build(make(model(wave,{pop:100}),model(wave,{pop:0}),official(wave,{pop:70})));
  assert.equal(wx.hPrec[8],70);assert.equal(wx.hPopSource[8],'cwa');assert.equal(wx.hPopCwaMeta[8].windowHours,3);
  assert.equal(wx.hPrec[100],30,'ECMWF 100%、ICON 0% → 30%');assert.equal(wx.hPopSource[100],'open-meteo');
  assert.equal(B.modelPop(100,100),65);assert.equal(B.modelPop(0,0),0);assert.equal(B.modelPop(90,null),45);assert.equal(B.modelPop(null,null),null);
  const none=build(make({...model(wave),pop:T.map(()=>null)},{...model(wave),pop:T.map(()=>null)},null));assert.equal(none.hPrec[50],null,'沒有資料不是 0%');assert.equal(none.hPopSource[50],'none');
  const met=build({...make(model(wave,{pop:40}),null,null),provider:'met-no'});assert.equal(met.hPrec[50],40,'沒量過的來源不換算');
  assert.equal(B.realRain(30),16);assert.equal(B.realRain(100),100);assert.equal(B.realRain(35),21);
});
test('one model drizzling alone does not make a rainy icon, now or later',()=>{
  const dry=build(make(model(wave,{code:51,rain:.1,cloud:60}),model(wave,{code:2,rain:0,cloud:60}),null,{code:51,currentPrecip:.1}));
  assert.ok(dry.hCode.every(c=>c<51));assert.equal(dry.codeModel,2);assert.equal(dry.currentPrecip,0);assert.ok(dry.days.every(d=>d.code<51));
  const both=build(make(model(wave,{code:61,rain:2}),model(wave,{code:61,rain:2}),null,{code:61,currentPrecip:1}));assert.equal(both.hCode[50],61);assert.equal(both.codeModel,61);assert.equal(both.currentPrecip,1);
  build(both);assert.equal(both.currentPrecip,1,'重算不會把雨弄丟');
});
test('icons use the official sky; a wet 12-hour forecast only rains in the hours the models agree on',()=>{
  const wet=i=>i%24>=13&&i%24<17,wx=build(make(model(wave,{code:i=>wet(i)?61:2,rain:i=>wet(i)?1:0,cloud:60}),model(wave,{code:i=>wet(i)?61:2,rain:i=>wet(i)?1:0,cloud:60}),official(wave,{code:3,text:'陰',dayCode:80,dayText:'晴午後短暫陣雨'})));
  assert.equal(wx.hCode[8],3);assert.equal(wx.hText[8],'陰');assert.equal(wx.hCloud[8]>=85,true,'天空跟圖示一致');
  assert.equal(wx.hCode[96+14],80);assert.equal(wx.hCode[96+8],2);assert.equal(wx.days[4].code,80);assert.equal(wx.days[4].label,'午後陣雨');assert.equal(wx.days[4].text,'晴午後短暫陣雨');assert.equal(wx.days[0].uv,5);
});
test('gusts, wind and humidity: units and limits',()=>{
  const wx=build(make(model(wave,{wind:20,gust:15,hum:99}),model(wave,{wind:60,gust:60,hum:99}),official(wave,{wind:10,hum:100})));
  close(wx.hWind[20],18);assert.ok(wx.hGust[20]>=wx.hWind[20],'陣風不會小於平均風');assert.ok(wx.hHum[20]<=100&&wx.hHum[20]>=95);
  close(B.feels(30,80,0),35,.8);assert.ok(B.feels(15,85,20)<13);assert.equal(B.feels(null,80,5),null);
});
test('the old cloud service still works as a backup, and a county forecast never sets a township temperature',()=>{
  const hourly={};for(let h=6;h<78;h++){const k=new Date(D0+(h+8)*H).toISOString().slice(0,13);hourly[k]={pop:h<9?null:50,wmo:80,wx:'短暫陣雨',t:Math.round(wave(h<42?h:h-h%3))}}
  const f=B.fromWorker({_scope:'town',town:'鹽水區',popWindowHours:3,hourly});assert.equal(f.near.point.length,48,'36 筆逐時＋每 3 小時一筆');
  const wx=build(make(model(i=>wave(i)+3),model(i=>wave(i)+3),f));close(wx.hTemp[20],wave(20),.6);assert.equal(wx.hPrec[10],50);assert.equal(wx.hPopSource[7],'open-meteo','官方缺值時用模式');assert.equal(wx.days[1].source,'cwa');
  const county=build(make(model(i=>wave(i)+3),model(i=>wave(i)+3),B.fromWorker({_scope:'county',hourly})));close(county.hTemp[20],wave(20)+3);assert.equal(county.hPrec[10],50);assert.equal(county._cwaScope,'county');
  assert.equal(B.fromWorker({hourly:{}}),null);assert.equal(B.fromWorker({hourly:{'2026-12-29T09':{pop:null,wmo:null}}}),null);
});
test('the next-hour answer needs evidence: no data is not "no rain"',()=>{
  const at=D0+9*H,say=(next,echo,age=10,gauge=null)=>{const r=B.outlook({outlook:{next:next&&{at:at-age*60000,...next},echo:echo&&{at:at-age*60000,...echo}}},at,gauge);return r&&r.state};
  assert.equal(say({value:null,near:null,known:false},{value:null,near:null}),'dry');assert.equal(say({value:null,near:null},null),'unknown','只有無效值時不敢說不會下');
  assert.equal(say({value:3,near:4},null,50),null,'太舊');assert.equal(B.outlook({}),null);
});
test('the same radar estimate means different things over a dry gauge and a wet one',()=>{
  const at=D0+9*H,g=(r10,r1,km=3,age=12)=>({rain10Min:r10,rain1h:r1,distanceKm:km,obsTime:new Date(at-age*60000).toISOString()});
  const ask=(v,gauge,z=null)=>B.outlook({outlook:{next:{at:at-10*60000,value:v,near:v},echo:{at:at-8*60000,value:z,near:z}}},at,gauge),say=(...a)=>ask(...a).state;
  assert.equal(say(1.5,g(0,1.5),22),'wet','剛下過雨、上空還有回波、外推 1.5 mm');assert.equal(say(1.5,g(0,0),22),'maybe','一小時都沒雨：可能');assert.equal(say(.3,g(0,0),15),'slight');assert.equal(say(null,g(0,0)),'dry');assert.equal(say(null,g(0,0),15),'dry','弱回波、外推沒有雨');
  assert.equal(say(null,g(0,.5)),'dry','只下過 0.5 mm、天上沒有回波：實際 17% 會再下');assert.equal(say(null,g(0,2)),'slight','下得比較多就比較會再來');assert.equal(say(.3,g(.5,1),25),'wet','正在下、外推還有雨');assert.ok(ask(null,g(.5,1)).chance<60,'正在下、上空沒有回波、外推沒有雨：可能會停');
  assert.equal(ask(1.5,g(0,0,18)).ground,'none','18 公里外的站不能代表這裡');assert.equal(ask(1.5,g(0,0,3,60)).ground,'none','一小時前的讀數太舊');
  assert.equal(say(6,g(0,0),46),'wet','對流胞靠近時，地面還沒濕也要說');assert.equal(ask(6,g(0,0),46).strong,true);assert.equal(ask(0,g(0,0),46).strong,false,'官方外推說沒雨時不當成強雨');
  const only=z=>B.outlook({outlook:{next:null,echo:{at:at-8*60000,value:z,near:z}}},at,g(0,0)).state;assert.equal(only(null),'dry');assert.equal(only(24),'slight','外推缺席時看回波');assert.equal(only(33),'maybe');
  const bare=v=>B.outlook({outlook:{next:{at:at-10*60000,value:v,near:v},echo:null}},at,g(0,0));assert.equal(bare(1).state,'maybe','回波缺席時看外推');assert.equal(bare(null).state,'unknown');
  for(const r of Object.values(B.SEEN))for(let i=1;i<r.length;i++)assert.ok(r[i]>=r[i-1],'回波越強，比例不能反而變低');for(const r of Object.values(B.NUDGE))assert.ok(r[0]<0&&r[0]<r[1]&&r[1]<r[2]);
});
test('real cases: the mix beats the single model by a wide margin at every station',()=>{
  const cases=JSON.parse(fs.readFileSync(path.join(__dirname,'helpers/wx-cases.json'),'utf8')),sum={};
  for(const c of cases){
    const t0=Date.parse(c.d+'T00:00:00+08:00'),t=Array.from({length:72},(_,i)=>t0+i*H),un=a=>a.map(v=>v===null?null:v/10),blank=t.map(()=>null),base=m=>({temp:un(m),hum:blank,wind:blank,gust:blank,pop:blank,rain:blank,code:blank,cloud:blank});
    const wx=B.rebuild({hTime:t.map(stamp),provider:'open-meteo',base:{ec:base(c.ec),ic:base(c.ic)},official:{near:{point:c.cwa.map(([h,v])=>[t0+h*H,v,null,null]),wind:[],pop:[],sky:[]}},days:[]},t0+7*H),s=sum[c.site]=sum[c.site]||[0,0,0];
    c.obs.forEach((o,i)=>{if(o===null||i<7)return;s[0]++;s[1]+=Math.abs(c.ec[i]-o)/10;s[2]+=Math.abs(wx.hTemp[i]-o/10)});
  }
  const all=Object.values(sum).reduce((a,s)=>[a[0]+s[0],a[1]+s[1],a[2]+s[2]],[0,0,0]);
  assert.equal(Object.keys(sum).length,8);assert.ok(all[0]>2500);assert.ok(all[2]/all[0]<all[1]/all[0]*.8,`改前 ${(all[1]/all[0]).toFixed(2)}° 改後 ${(all[2]/all[0]).toFixed(2)}°`);
  for(const [k,s] of Object.entries(sum))assert.ok(s[2]<s[1]*1.02,`${k} 變差：${(s[1]/s[0]).toFixed(2)} → ${(s[2]/s[0]).toFixed(2)}`);
});
