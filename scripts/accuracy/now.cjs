#!/usr/bin/env node
/* 「現在幾度」準多少：最近約 15 天、全臺約 870 個測站輪流當成使用者的位置，用正式版的 near＋combine 推估，再和那一站自己的實測比。
   改 wx-official.js 的測站合成之前後各跑一次，數字變差就不要改。

   node scripts/accuracy/now.cjs --dir /tmp/now [--days 15]     第一次約 1 分鐘（每小時一個檔，共 360 個），之後只補新的

   App 平常只讀 361 個每 10 分鐘更新的氣象站（wx-index.json 的 wx），這裡也只准用那些站來推，而且不含那一站自己。 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process');
const O=require('../../wx-official.js'),arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]},DIR=arg('dir')||'/tmp/now',DAYS=Number(arg('days'))||15;
const curl=url=>new Promise((ok,no)=>execFile('curl',['-sf','-m','90','--retry','2',url],{maxBuffer:32<<20,encoding:'utf8'},(e,b)=>e?no(e):ok(b)));
const get=(s,k)=>{const m=new RegExp(`<${k}>([^<]*)`).exec(s);return m?m[1].trim():''},within=(v,lo,hi)=>v!==''&&Number(v)>=lo&&Number(v)<=hi?Number(v):null;
function read(xml){
  const all=xml.split('<Station>').slice(1),n={};for(const s of all){const t=get(s,'DateTime');n[t]=(n[t]||0)+1}
  const time=Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0]; // 停擺的站會留著舊時間，用最多站的時刻
  return {time,rows:all.filter(s=>get(s,'DateTime')===time).map(s=>{const w=s.slice(s.indexOf('WGS84'));return {id:get(s,'StationId'),lat:Number(get(w,'StationLatitude')),lon:Number(get(w,'StationLongitude')),alt:within(get(s,'StationAltitude'),-10,4000),t:within(get(s,'AirTemperature'),-30,45)}}).filter(r=>r.t!==null&&r.alt!==null)};
}
async function fetchAll(){
  fs.mkdirSync(DIR,{recursive:true});const end=Math.floor((Date.now()-36e5)/36e5)*36e5,todo=[];
  for(let t=end-DAYS*864e5;t<=end;t+=36e5){const f=path.join(DIR,new Date(t).toISOString().replace(/\D/g,'').slice(0,12)+'.json');if(!fs.existsSync(f))todo.push(f)}
  let miss=0;const work=async()=>{while(todo.length){const f=todo.shift();try{fs.writeFileSync(f,JSON.stringify(read(await curl(O.BASE+'history/Observation/'+path.basename(f,'.json')+'.QPESUMS_AUTO_STATION.10M.xml'))))}catch(e){miss++}}};
  await Promise.all(Array.from({length:10},work));if(miss)console.log('缺檔',miss,'個時刻');
}
/* 以前的兩種做法，留著當對照 */
const old={
  '最近一站（v464 以前）':(all,here)=>all[0].t,
  '四站、換算最多 3 度（v466）':(all,here)=>{const same=all.filter(r=>Math.abs(r.alt-here.alt)<=400),use=(same.length?same:all.slice(0,1)).slice(0,4),lift=r=>r.t+Math.max(-3,Math.min(3,(r.alt-here.alt)*.0055)),v=use.map(lift).sort((a,b)=>a-b),mid=v[v.length>>1],ok=use.length<3?use:use.filter(r=>Math.abs(lift(r)-mid)<=2.5);let a=0,b=0;for(const r of ok){const w=1/(r.km*r.km+9);a+=w*lift(r);b+=w}return a/b},
};
const now=(all,here,table)=>{const pick=O.near(table,here,4,25,here.alt),by=new Map(all.map(r=>[r.id,r]));const r=O.combine(pick.map(p=>({id:p.id,name:p.id,km:p.km,alt:p.alt,time:0,t:by.get(p.id).t,h:null,w:null,d:null,g:null,gAt:null,text:'',hi:null,hiAt:null,lo:null,loAt:null})),here.alt);return r&&r.temperature};
(async()=>{
  await fetchAll();const index=O.prepare(JSON.parse(fs.readFileSync(path.join(__dirname,'../../wx-index.json'),'utf8'))),pool=new Set(index.wx.rows.map(r=>r.id)),S={},ZONE=[['平地（100 公尺以下）',100],['丘陵（500 公尺以下）',500],['山區（1500 公尺以下）',1500],['高山',1e9]];let hours=0;
  const add=(way,zone,e)=>{for(const z of [zone,'全部']){const q=(S[way]=S[way]||{})[z]=S[way][z]||[0,0,0];q[0]++;q[1]+=Math.abs(e);if(Math.abs(e)>2)q[2]++}};
  for(const f of fs.readdirSync(DIR).filter(f=>/^\d{12}\.json$/.test(f)).sort()){
    const {rows}=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8')),use=rows.filter(r=>pool.has(r.id));hours++;
    for(const here of rows){
      const all=use.filter(r=>r.id!==here.id&&Math.abs(r.lat-here.lat)<.25&&Math.abs(r.lon-here.lon)<.27).map(r=>({...r,km:O.distanceKm(here.lat,here.lon,r.lat,r.lon)})).filter(r=>r.km<=25).sort((a,b)=>a.km-b.km);if(!all.length)continue;
      const zone=ZONE.find(z=>here.alt<=z[1])[0];for(const way in old)add(way,zone,old[way](all,here)-here.t);const v=now(all,here,{rows:all});if(v!==null)add('現在的正式版',zone,v-here.t);
    }
  }
  console.log(`${hours} 個時刻`);for(const way in S)console.log(way.padEnd(16),Object.entries(S[way]).sort((a,b)=>b[1][0]-a[1][0]).map(([z,q])=>`${z} ${(q[1]/q[0]).toFixed(2)}°（差超過 2 度 ${Math.round(100*q[2]/q[0])}%，${q[0]} 次）`).join('  '));
})();
