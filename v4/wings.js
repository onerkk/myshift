/* 天上飛過的鳥（v469）：每一格都是實拍去背（wild/a，來源見 wild/CREDITS.md），不是畫的。
   只有「附近 20 公里、這個月前後真的有紀錄」的物種會出現（MyShiftWild.kinds）。大小用真實體長與距離換算成視角，速度用真實飛行速度；
   大白鷺：白天三兩隻，日出前後與黃昏成群往同一個方向飛。紅隼、魚鷹：迎風懸停找獵物，再滑走。天黑、大雨、強風、濃霧時不飛。 */
(function(root){
'use strict';
const V='469',DEG=180/Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* n 格、c 欄、r 列、fps、m＝一格寬度等於幾公尺、face＝原片面向（1 右、-1 左） */
const SHEET={};let sheets=null;const pics={};
const loadSheets=()=>sheets||(sheets=fetch('wild/a/meta.json?v='+V).then(r=>{if(!r.ok)throw Error('wings '+r.status);return r.json()}).then(j=>Object.assign(SHEET,j)).catch(()=>{sheets=null}));
function pic(k){if(pics[k])return pics[k].ok?pics[k].im:null;const o=pics[k]={ok:false,im:new Image()};o.im.onload=()=>{const go=()=>{o.ok=true};o.im.decode?o.im.decode().then(go,go):go()};o.im.src='wild/a/'+k+'.webp?v='+V;return null}
let birds=[],wait=1.2,last='',mood='';
/* 一群大白鷺：斜斜的一列，每隻的振翅節奏都差一點 */
function flock(count,wd,to){
  const dir=to||(Math.random()<.5?-1:1),D=rnd(24,count>3?58:46),el=rnd(8,count>3?19:23),turn=rnd(-.42,.42),v=rnd(8.4,10.2),out=[];
  for(let i=0;i<count;i++){const back=i*rnd(2.6,4.4),z=D+i*rnd(-.4,2.6)*(turn>=0?1:-1),half=Math.tan((wd/2+7)/DEG)*D;
    out.push({k:'egret',x:-dir*(half+back),y:Math.tan(el/DEG)*D+rnd(-.8,.8),z:Math.max(14,z),vx:dir*v*Math.cos(turn),vz:v*Math.sin(turn)*.6,face:dir,f:rnd(0,12),rate:rnd(.94,1.07),bob:rnd(0,6.28),age:0})}
  return out;
}
/* 迎風定在半空中往下看：紅隼近、魚鷹遠而高 */
function hang(k,wd,windX){const far=k==='osprey',D=far?rnd(30,52):rnd(17,28),side=Math.random()<.5?-1:1;return[{k,mode:'hang',x:side*Math.tan((wd/2+8)/DEG)*D,y:Math.tan((far?rnd(15,25):rnd(12,22))/DEG)*D,z:D,tx:rnd(-.62,.62)*Math.tan(wd/2/DEG)*D,face:windX>0?-1:1,f:rnd(0,60),rate:1,bob:rnd(0,6.28),age:0,stay:far?rnd(10,17):rnd(15,24)}]}
/* e：{camera,elevation,windX（往右的風，公尺/秒）,wind,mode,kinds,near} → 給 sky-gl.js 的清單 */
function step(dt,e){
  const C=e.camera,kinds=e.kinds;if(!C||!kinds)return birds=[];
  const names=Object.keys(kinds).filter(k=>kinds[k]>0);if(!names.length)return birds=[];loadSheets();
  const el=e.elevation,rush=el>-6.5&&el<7,light=el>-6.5,bad=['rain','heavy','storm','typhoon','hail','snow','fog','earthquake'].includes(e.mode)||e.wind>14,wd=C.gaze[2];
  const now=(light?rush?'rush':'day':'dark')+(e.near?'!':'');if(now!==mood){if(e.near&&!mood.endsWith('!'))wait=Math.min(wait,1.4);mood=now}
  if(light&&!bad){wait-=dt;if(wait<=0&&birds.length<14){
    const pool=names.filter(k=>k==='egret'||!rush||el>1),k=pool[Math.floor(Math.random()*pool.length)];
    if(k&&SHEET[k]&&pic(k)){const pick=k===last&&pool.length>1&&Math.random()<.6?pool.find(q=>q!==k):k,go=SHEET[pick]&&pic(pick)?pick:k;last=go;
      birds=birds.concat(go==='egret'?flock(rush?4+Math.floor(Math.random()*7):1+Math.floor(Math.random()*3),wd,rush?(el>0&&el<7&&new Date().getHours()<12?1:-1):0):hang(go,wd,e.windX));
      wait=(rush?rnd(9,17):rnd(13,26))*(e.near?.7:1)}else if(k)wait=.4}}
  const out=[];
  for(const b of birds){const S=SHEET[b.k];if(!S)continue;b.age+=dt;if((!light||bad)&&b.stay>b.age)b.stay=b.age;b.f+=dt*S.fps*b.rate;
    if(b.mode==='hang'){ // 先滑進來，再迎風定住，風大時左右晃得多
      const arrive=clamp(b.age/1.9,0,1),q=1-Math.pow(1-arrive,3),leave=clamp((b.age-b.stay)/1.7,0,1),s=.10+.03*Math.min(10,e.wind);
      const x=b.x+(b.tx-b.x)*q+(leave>0?leave*leave*b.face*b.z*1.15:0)+Math.sin(b.age*1.13+b.bob)*s+Math.sin(b.age*2.9)*s*.32,y=b.y+Math.sin(b.age*.83+b.bob)*s*.8-(leave>0?leave*leave*b.z*.10:0)+(1-q)*b.z*.07;
      push(out,b,S,C,x,y,b.z,(leave>0?-b.face*.2*leave:Math.sin(b.age*1.13+b.bob+1)*.035));if(leave>=1)b.dead=true;continue}
    b.x+=(b.vx+e.windX*.35)*dt;b.z=Math.max(12,b.z+b.vz*dt);const beat=b.k==='egret'?Math.sin((b.f/S.n)*6.283+2.2)*.022:0,y=b.y+beat+Math.sin(b.age*.7+b.bob)*.16;
    push(out,b,S,C,b.x,y,b.z,Math.sin(b.age*.6+b.bob)*.03);
    if(b.age>3&&Math.abs(Math.atan2(b.x,b.z)*DEG)>wd/2+12&&Math.sign(b.x)===Math.sign(b.vx))b.dead=true;if(b.age>40)b.dead=true}
  birds=birds.filter(b=>!b.dead);out.sort((a,b)=>b.dist-a.dist);return out;
}
function push(out,b,S,C,x,y,z,roll){
  const im=pic(b.k);if(!im)return;const D=Math.hypot(x,y,z),f=Math.floor(b.f)%S.n,col=f%S.c,row=Math.floor(f/S.c);
  out.push({key:b.k,image:im,az:C.center+Math.atan2(x,z)*DEG,el:Math.atan2(y,Math.hypot(x,z))*DEG,size:2*Math.atan(S.m/2/D)*DEG,ratio:S.h/S.w,cell:[col/S.c,1-(row+1)/S.r,1/S.c,1/S.r],face:b.face*S.face,dist:D,roll,show:clamp(b.age/.5,0,1)});
}
root.MyShiftWings={step,sheets:SHEET,load:loadSheets,clear(){birds=[];wait=1.2},get count(){return birds.length},_put:(b)=>{birds=b}};
})(typeof window!=='undefined'?window:globalThis);
