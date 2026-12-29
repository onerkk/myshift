/* radar/nowcast.js · 天氣頁的「接下來一小時」：最新、10 分前、30 分前三張雷達，只抓使用者附近的圖磚（多半 1 塊、共約 150 KB）
   算法和雷達頁同一份（radar/field.js）。拿 1,335 個雨量站對照：和完整版 92% 同一個答案，準確度一樣（scripts/accuracy/rain.cjs）。
   只有天氣頁打開時才載入；抓不到時 read() 回 null，畫面改用氣象署外推的說法。 */
(function(root){
'use strict';
const F=root.RadarField,RV='https://api.rainviewer.com/public/weather-maps.json',KEEP=4*60000,STALE=45;
const now={key:'',at:0,time:0,frames:null,motion:null,url:''};let busy=null;
const spot=(lat,lon)=>{const b=F.block(lat,lon);return Object.assign(b,{key:[b.x0,b.y0,b.w,b.h].join()})};
const image=url=>new Promise((ok,no)=>{const i=new Image(),t=setTimeout(()=>{i.src='';no(new Error('timeout'))},12000);i.crossOrigin='anonymous';i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);no(new Error('tile'))};i.src=url});
let canvas=null;
async function frame(host,f,b){
  const data=new Uint8Array(b.n*b.n);if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=512}const x=canvas.getContext('2d',{willReadFrequently:true}),jobs=[];
  for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++)jobs.push(image(`${host}${f.path}/512/6/${(b.x0+i+64)%64}/${b.y0+j}/2/1_1.png`).then(im=>{x.clearRect(0,0,512,512);x.drawImage(im,0,0);F.decode(x.getImageData(0,0,512,512).data,data,j*512*b.n+i*512,b.n,512,512)}));
  await Promise.all(jobs);return data; // 少一塊就不算：缺的那一塊會被當成沒有雨
}
/* 有新的一張才抓；成功而且畫面需要更新時回傳 true */
function refresh(lat,lon){
  const b=spot(lat,lon);if(busy)return busy;if(b.key===now.key&&Date.now()-now.at<KEEP)return Promise.resolve(false);
  busy=(async()=>{
    const r=await fetch(RV,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();
    const list=((d.radar&&d.radar.past)||[]).filter(f=>f&&isFinite(f.time)&&String(f.path).startsWith('/v2/radar/')).sort((p,q)=>p.time-q.time),last=list[list.length-1];if(!last)throw new Error('no frames');
    if(b.key===now.key&&last.time===now.time){now.at=Date.now();return false}
    list.forEach(f=>{f.minutes=Math.round((f.time-last.time)/60)});const pick=F.three(list),old=b.key===now.key&&now.frames?new Map(now.frames.map(f=>[f.time,f.data])):new Map();
    const frames=await Promise.all(pick.map(async f=>({time:f.time,minutes:f.minutes,data:old.get(f.time)||await frame(d.host,f,b)})));
    Object.assign(now,{key:b.key,at:Date.now(),time:last.time,frames,motion:frames.length>1?F.motion(frames,b.n):null,url:d.host+last.path+'/512/6/53/27/2/1_1.png'});return true;
  })().finally(()=>{busy=null});
  return busy;
}
/* 這個位置接下來一小時：answer() 的結果；wet＝附近雨量站現在就量到雨。資料超過 45 分鐘或還沒抓到時回 null */
function read(lat,lon,wet,t=Date.now()){
  const b=spot(lat,lon),lag=(t/1000-now.time)/60;if(b.key!==now.key||!now.frames||lag>STALE||lag<-2)return null;
  const from=Math.max(0,Math.floor(lag));return F.answer(F.series(now.frames,now.motion,b.n,b.x,b.y,b.k,from,from+62,2),from,wet?true:null);
}
root.MyShiftNowcast={refresh,read,latest:()=>now.time?{time:now.time*1000,url:now.url}:null};
if(typeof module==='object'&&module.exports)module.exports=root.MyShiftNowcast;
})(typeof window!=='undefined'?window:globalThis);
