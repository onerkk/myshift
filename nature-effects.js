/* v343 (stage 3: Taiwan ecology via nature-taiwan.js, all effects on the front plane) / v342 sky-gl / v341 atmosphere engine.
   Observed/modelled weather, solar geometry and season drive one scene:
   background plate (behind the app) + foreground particles (in front, text masked).
   Rain, snow, hail and glass are simulated here; places, sky, stars and animals are real (sky-gl.js, v4/vista.js, v4/heaven.js, v4/wings.js)
   allocation; adaptive frame budget so a weak phone degrades instead of hanging.
   No weather API, account data, or pay state is written by this module. */
(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
  /* 頁面被面板或對話框蓋住時，背景、特效、地球、月曆台都不必再畫；全站共用這一個判斷，關閉時送出同一個事件讓大家接著動 */
  const COVER='#mr .modal-bg,.wx-detail,dialog[open]';
  /* 全景開著時介面退場，只有背景與前景特效繼續動；其他畫布一律停 */
  const inStage=()=>!!(root.MyShiftDiorama&&root.MyShiftDiorama.live); // 逐時天氣／潮汐面板：那一塊看得到景，引擎要繼續畫
  const inVista=()=>!!(root.MyShiftVista&&root.MyShiftVista.isOpen),bare=()=>inVista()||inStage()||document.body.classList.contains('scene-theatre');
  root.MyShiftCovered=()=>typeof document!=='undefined'&&!!(document.querySelector&&document.querySelector(COVER));
  if(typeof document!=='undefined'&&document.addEventListener&&root.MutationObserver){
    let was=false,held=[];const check=()=>{const now=root.MyShiftCovered();
      if(now&&document.getAnimations){const app=document.getElementById('app');for(const a of document.getAnimations()){const t=a.effect&&a.effect.target;if(t&&a.playState==='running'&&app&&app.contains(t)&&a.effect.getTiming().iterations===Infinity){a.pause();held.push(a)}}}
      if(was&&!now){for(const a of held)try{a.play()}catch(e){}held=[];document.dispatchEvent(new Event('myshift:panorama-end'))}was=now};
    const watch=()=>{const mr=document.getElementById('mr'),o=new root.MutationObserver(check);if(mr)o.observe(mr,{childList:true});o.observe(document.body,{childList:true});document.addEventListener('close',()=>setTimeout(check,0),true)};
    if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch);
  }
  const known=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
  function classify(code,temp,wind){
    if(!known(code))return 'none';
    code=Number(code);
    if([96,99].includes(code))return 'hail';
    if(code===95)return 'storm';
    if([65,67,82].includes(code))return 'heavy';
    if([51,53].includes(code))return 'drizzle';
    if([55,56,57,61,63,66,80,81].includes(code))return 'rain';
    if([71,73,75,77,85,86].includes(code))return 'snow';
    if([45,48].includes(code))return 'fog';
    if(wind>=35)return 'wind';
    if(temp>=34)return 'heat';
    if(temp<=10)return 'cold';
    return code>=2?'cloud':'clear';
  }
  /* 班表上每一天那格要演什麼。未來的日子給那天的預報，今天給現在的實況（lo、hi 都傳現在的氣溫）。
     寒冷分三級，門檻用氣象署分冷空氣強弱的 14／12／10 度（大陸冷氣團、強烈大陸冷氣團、寒流），高溫從高溫資訊的 36 度起，
     強風用陸上強風特報的平均 6 級（39 km/h）或陣風 8 級（62 km/h）。回傳的 v 就是 v4/board-wx.js 要的九個數字。 */
  function dayScene(d){
    if(!d||!known(d.code))return null;
    const num=v=>known(v)?Number(v):null,code=Number(d.code),lo=num(d.lo),hi=num(d.hi),mm=num(d.rain)||0,wind=num(d.wind)||0,gust=num(d.gust)||0,dir=num(d.dir);
    const snow=(code>=71&&code<=77)||code===85||code===86,fog=code===45||code===48,wet=code>=51&&!snow,storm=code>=95,hail=code===96||code===99;
    let rain=!wet?0:hail||[65,67,82].includes(code)?1:storm?.88:[51,53].includes(code)?.34:[61,66,80].includes(code)?.58:.74;
    if(wet&&mm>=80)rain=1;else if(wet&&mm>=40)rain=Math.max(rain,.86); // 大雨、豪雨的日雨量
    const sky=storm||rain>=.86?4:wet||snow||fog||code>=3?3:clamp(Math.round(code),0,2);
    const cold=lo===null?0:lo<=10?1:lo<=12?.68:lo<=14?.36:0,heat=hi===null?0:hi>=38?1:hi>=36?.7:0,blow=wind>=39||gust>=62?1:wind>=29||gust>=50?.5:0;
    const slant=clamp((dir===null?-.5:-Math.sin(dir*Math.PI/180))*Math.max(wind,blow*34)/46,-.62,.62);
    const kind=hail?'hail':storm?'storm':wet?(rain>=.86?'heavy':rain<.5?'drizzle':'rain'):snow?'snow':fog?'fog':cold?'cold':heat?'heat':blow===1?'wind':code>=2?'cloud':'clear';
    const r=v=>Math.round(v*100)/100;
    return {kind,cold:cold===1?3:cold>.5?2:cold?1:0,heat:heat===1?2:heat?1:0,wind:blow===1,rain,v:[sky,r(rain),r(slant),blow,cold,heat,snow?.8:0,(storm?1:0)+(hail?2:0)+(fog?4:0),d.night?1:0]};
  }
  // NOAA fractional-year solar position (elevation + azimuth, degrees).
  function solarPosition(stamp,lat,lon){
    if(!known(lat)||!known(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
    const d=new Date(stamp);if(!Number.isFinite(d.getTime()))return null;
    const rad=Math.PI/180,day=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/86400000;
    const minutes=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60,g=TAU/365*(day-1+(minutes/60-12)/24);
    const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
    const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
    const solarMinutes=((minutes+eq+4*Number(lon))%1440+1440)%1440,ha=(solarMinutes/4-180)*rad,phi=Number(lat)*rad;
    const sinEl=clamp(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(ha),-1,1),elevation=Math.asin(sinEl)/rad;
    const azimuth=((Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/rad+180)%360+360)%360;
    return {elevation,azimuth,hourAngle:ha,declination:dec,solarHour:solarMinutes/60,daylight:elevation>0,twilight:elevation>-6&&elevation<=0};
  }
  // Moon phase 0 new → .5 full → 1, from true new-moon instants (Meeus ch.49, error about a minute).
  const newMoonCache={};
  function newMoonMs(k){
    if(newMoonCache[k]!==undefined)return newMoonCache[k];
    const T=k/1236.85,r=Math.PI/180,E=1-.002516*T-.0000074*T*T;
    const M=(2.5534+29.1053567*k-.0000014*T*T)*r,Mp=(201.5643+385.81693528*k+.0107582*T*T+.00001238*T*T*T)*r,F=(160.7108+390.67050284*k-.0016118*T*T)*r,O=(124.7746-1.56375588*k+.0020672*T*T)*r;
    let jde=2451550.09766+29.530588861*k+.00015437*T*T-.00000015*T*T*T;
    jde+=-.4072*Math.sin(Mp)+.17241*E*Math.sin(M)+.01608*Math.sin(2*Mp)+.01039*Math.sin(2*F)+.00739*E*Math.sin(Mp-M)-.00514*E*Math.sin(Mp+M)+.00208*E*E*Math.sin(2*M)-.00111*Math.sin(Mp-2*F)-.00057*Math.sin(Mp+2*F)+.00056*E*Math.sin(2*Mp+M)-.00042*Math.sin(3*Mp)+.00042*E*Math.sin(M+2*F)+.00038*E*Math.sin(M-2*F)-.00024*E*Math.sin(2*Mp-M)-.00017*Math.sin(O)-.00007*Math.sin(Mp+2*M)+.00004*Math.sin(2*Mp-2*F)+.00004*Math.sin(3*M)+.00003*Math.sin(Mp+M-2*F)+.00003*Math.sin(2*Mp+2*F)-.00003*Math.sin(Mp+M+2*F)+.00003*Math.sin(Mp-M+2*F)-.00002*Math.sin(Mp-M-2*F)-.00002*Math.sin(3*Mp+M)+.00002*Math.sin(4*Mp);
    return (newMoonCache[k]=(jde-2440587.5)*864e5-69e3);
  }
  function moonPhase(stamp){
    let k=Math.floor((stamp/864e5+2440587.5-2451550.09766)/29.530588861);
    while(newMoonMs(k)>stamp)k--;
    while(newMoonMs(k+1)<=stamp)k++;
    const a=newMoonMs(k);return (stamp-a)/(newMoonMs(k+1)-a);
  }
  function visualState(code,details={}){
    const mode=classify(code,20,0);
    const cloud=known(details.cloud)?clamp(Number(details.cloud)/100,0,1):({clear:.1,cloud:code===2?.55:.88,drizzle:.7,rain:.88,heavy:.98,storm:1,fog:.98,snow:.95}[mode]??.35);
    const rain=known(details.rain)?clamp(Number(details.rain),0,100):null;
    const intensity=['drizzle','rain','heavy','storm','hail'].includes(mode)?clamp(rain===null?({drizzle:.16,rain:.32,heavy:.75,storm:.9,hail:.75}[mode]??.32):.12+Math.sqrt(rain/15),.12,1):0;
    return {cloud,intensity,rain,mode};
  }
  // The same transport drives vapor, water, near/far rain and foliage.
  // The bearing describes the *source* direction. Integrate speed over each
  // frame instead of multiplying a changing wind by total session time.
  function windTransport(bearing,gust,dt){
    const a=known(bearing)?(Number(bearing)+180)*Math.PI/180:1.25;
    const x=Math.sin(a),z=Math.cos(a),speed=clamp(known(gust)?Number(gust):0,0,35);
    const step=clamp(known(dt)?Number(dt):0,0,.1)*speed*.003;
    return {x:Math.abs(x)<1e-8?0:x,z:Math.abs(z)<1e-8?0:z,step};
  }

  // 沒有 WebGL 時的底圖：台南北門井仔腳瓦盤鹽田的實景照片（來源見 images/scene/ATTRIBUTION.md），天空是實拍
  const PLATES=Object.fromEntries(['day','night','overcast','storm'].map(k=>[k,`images/scene/plate-${k}.webp`]));

  /* 玻璃和面板的顏色從眼前的實景取（v481）。px 是縮到很小的畫面（RGBA，由上到下）。
     sky、land：天空與地面那一截的顏色，壓到夠暗、讓白字看得清楚；gb：背景越亮，玻璃後面就壓得越暗，晚上反而放亮。
     改這裡的數字之後跑 scripts/preview/contrast.py，它會量每一行字和背後畫面的對比。 */
  function ambient(px,w,h){
    const luma=c=>.299*c[0]+.587*c[1]+.114*c[2],NAVY=[23,34,52];
    const part=(a,b)=>{const c=[0,0,0],l=[];for(let y=a;y<b;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;for(let k=0;k<3;k++)c[k]+=px[i+k];l.push(luma([px[i],px[i+1],px[i+2]]))}l.sort((p,q)=>p-q);return{c:c.map(v=>v/l.length),hi:l[Math.floor((l.length-1)*.85)]/255}};
    const dark=q=>{const y=Math.max(1,luma(q.c)),L=30+16*Math.min(1,q.hi/.8),w1=Math.min(1,y/36);return'#'+q.c.map((v,k)=>{const t=clamp(L+(v-y)*L/y*1.3,0,255);return Math.round(NAVY[k]+(t-NAVY[k])*w1).toString(16).padStart(2,'0')}).join('')};
    const sky=part(0,Math.max(1,Math.round(h*.4))),land=part(Math.round(h*.35),h),hi=Math.max(land.hi,sky.hi*.9);
    // nd：頁首那一段天空套上漸層減光鏡（像攝影師拍天空那樣），雲和顏色都還在，白字才看得清楚。bar：減光之後畫面最上緣的顏色，手機狀態列用同一色，天空就一路接到螢幕頂端
    const nd=Math.round(clamp(.4+.21/Math.max(.02,sky.hi),.62,1)*100)/100,edge=part(0,1).c,gray=luma(edge),bar='#'+edge.map(v=>Math.round(clamp((gray+(v-gray)*1.15)*nd,0,255)).toString(16).padStart(2,'0')).join('');
    return{bar,sky:dark(sky),land:dark(land),bright:Math.round(hi*100)/100,gb:Math.round(clamp(.54/Math.max(.02,hi),.55,1.2)*100)/100,nd};
  }
  root.NatureEffects={classify,dayScene,solarPosition,moonPhase,visualState,windTransport,ambient,create:function(){
    let canvas,sky,ctx,bg,w=0,h=0,raf=0,last=0,time=0,frameCount=0,accum=0,dprFx=1,dprSky=1;
    let details={},weatherState=visualState(null),solar=null;
    let flow=windTransport(null,0,0),lastScene='',lastHud='',lastEvidence='',lastEvidenceNode=null;
    let stageView=null; // 全景裡選的光線，或拖動時間時的預報；不寫回任何資料
    // 讀數到期後 30 毫秒內，主程式就會用剩下的資料重算；多等一秒，雨才不會為了換讀數閃掉一格。
    const stale=()=>!stageView&&!!details.context&&(!details.context.expiresAt||Date.now()>details.context.expiresAt+1000);
    let code=null,temp=0,wind=0,mode='none',preview=null,previewUntil=0,quiet=[],glMask=null,glMaskCtx=null,ledges=[],layoutDirty=true,scrollDirty=true,maskTick=-1,maskScale=.25;
    let signatureMode='',signatureStart=0,theatre=true,sceneCaption=null,returnFocus=null,hud=null,previewStarted=0,hudTimer=0,sceneLighting='auto';
    let previewTimer=0,previewToken=0,holdPreview=false,seasonPreview=null,lastIceStrike=-1;
    let cloudX=0,cloudZ=0,gust=0,cloudBlend=.3,lightning=0,strike=null,star=null,starAt=-9,interactionWind=0,lastLightUpdate=-1,failures=0;
    const tilt={x:0,y:0,tx:0,ty:0};let elNow=null,rainNow=0,lastView=null,skipped=false;let pill=null,chromeTick=-10,realFrame={ema:24,slow:0,glass:0,from:0};
    let plateKey='',plateFrom='',plateFade=1,gradeKey='',gradeCanvas=null,budget={ema:12,low:0,high:0},sessionLevel='';
    const previewModes=['clear','cloud','drizzle','rain','heavy','storm','typhoon','hail','snow','wind','fog','heat','cold','earthquake'];
    const labels={clear:['晴空','Cerah'],cloud:['雲層','Awan'],drizzle:['細雨','Gerimis'],rain:['降雨','Hujan'],heavy:['豪雨','Hujan lebat'],storm:['雷雨','Badai petir'],typhoon:['颱風','Topan'],hail:['冰雹','Hujan es'],snow:['飄雪','Salju'],wind:['強風','Angin kencang'],fog:['濃霧','Kabut'],heat:['熱浪','Panas'],cold:['寒流','Dingin'],earthquake:['地震情境','Simulasi gempa']};
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const plates=new Map(),glows=new Map(),streaks=new Map();
    let mask,maskCtx,pageRects=[],stickyEls=[];
    const rain=[],snow=[],hail=[],beads=[];
    let level='rich';try{level=localStorage.getItem('nature_quality')||level}catch(e){}
    /* 玻璃卡片的即時模糊由瀏覽器合成，手機跟不上時最先退這一項（html.glass-lite：同色的不透明玻璃），三天後再試一次；還不夠才降背景畫質 */
    let glassLite=false,glassKeep=false;try{const g=JSON.parse(localStorage.getItem('myshift.glass')||'null');glassKeep=!!(g&&g.keep);glassLite=!glassKeep&&!!g&&Date.now()-g.t<864e5}catch(e){}
    const glassMode=()=>{if(typeof document!=='undefined'&&document.documentElement.classList)document.documentElement.classList.toggle('glass-lite',glassLite||effLevel()==='subtle')};
    /* 背後實景的小色塊（48 像素）：面板和不透明玻璃拿它當底，顏色就和眼前的風景一致，不用再即時模糊 */
    let swatchAt=-1e9,swatchKey='',swCv=null;
    let barColor='',barDim=.68;const paintAmbient=q=>{const S=typeof document!=='undefined'&&document.documentElement&&document.documentElement.style;if(!S||!S.setProperty||!q||!/^#[0-9a-f]{6}$/.test(q.sky)||!/^#[0-9a-f]{6}$/.test(q.land)||!(q.gb>0))return;S.setProperty('--amb',q.sky);S.setProperty('--land',q.land);S.setProperty('--gb',String(q.gb));S.setProperty('--nd',String(q.v===2&&q.nd||.68));if(/^#[0-9a-f]{6}$/.test(q.bar||''))barColor=q.bar;barDim=q.v===2&&q.nd||.68};
    let amb='';try{amb=localStorage.getItem('myshift.amb')||'';paintAmbient(JSON.parse(amb||'null'))}catch(e){} // 先用上次的顏色，畫面不會一打開就變色
    /* 眼前實景的小樣：整個畫面縮成 9×16 取顏色（ambient），再放大成 48×86 給面板當底。
       staged＝拖著太陽或時間軸在看別的時刻：只更新玻璃和減光鏡，不存起來，放開後馬上換回現在的顏色 */
    function swatch(staged){
      const G=root.SkyGL,src=G&&G.canvas&&G.canvas(),V=root.MyShiftVista;if(!src||!src.width||(swatchAt<0&&G.fading?!G.scene()||G.fading():G.busy()))return; // 第一次不等：開場時就要知道天空多亮，不然畫面出來以後才突然變暗
      const key=(staged?'~':'')+(V&&V.shown?V.shown.id:'')+'|'+Math.round((elNow||0)/3)+'|'+Math.round(cloudBlend*4),wait=staged?.3:swatchKey[0]==='~'?.3:4;if(!staged&&key===swatchKey&&time-swatchAt<120)return;if(time-swatchAt<wait)return;swatchAt=time;swatchKey=key;
      try{swCv=swCv||[document.createElement('canvas'),document.createElement('canvas')];const[a,b]=swCv,x=a.getContext('2d',{willReadFrequently:true});if(a.width!==9){a.width=9;a.height=16}x.imageSmoothingQuality='high';x.drawImage(src,0,0,9,16);
        const q=Object.assign(ambient(x.getImageData(0,0,9,16).data,9,16),{v:2}),t=JSON.stringify(q);if(t!==amb){amb=t;paintAmbient(q);if(!staged)try{localStorage.setItem('myshift.amb',t)}catch(e){}}
        if(staged)return;if(root.MyShiftOpening&&MyShiftOpening.snap)MyShiftOpening.snap(src,elNow);const y=b.getContext('2d');b.width=48;b.height=86;y.imageSmoothingQuality='high';y.drawImage(a,0,0,48,86);document.documentElement.style.setProperty('--scene','url('+b.toDataURL('image/jpeg',.8)+')')}catch(e){}
    }
    // Low-memory phones start one step lighter for this session; the budget loop can still move either way.
    try{const mem=navigator.deviceMemory;if(mem&&mem<=2)sessionLevel=level==='rich'?'balanced':level==='balanced'?'subtle':'';}catch(e){}
    const allowed=k=>typeof root.isFxEnabled!=='function'||root.isFxEnabled(k);
    const effLevel=()=>sessionLevel||level;
    const rainModes=['drizzle','rain','heavy','storm','typhoon'];
    const activeMode=()=>preview&&performance.now()<previewUntil?preview:stageView?stageView.mode:stale()?'none':mode;
    const rainMode=()=>rainModes.includes(activeMode());

    // ---- asset loading ----
    function plate(key){
      if(!PLATES[key])return null;let e=plates.get(key);if(e)return e.ready?e.im:null;
      e={ready:false,im:null};plates.set(key,e);const im=new Image();im.decoding='async';
      im.onload=()=>{e.im=im;e.ready=true;if(reduced.matches)resume()};im.onerror=()=>plates.delete(key);im.src='./'+PLATES[key];return null;
    }
    // Radial glow sprite drawn scaled; one gradient per colour for the whole session.
    function glow(c,x,y,r,rgb,alpha){
      let cv=glows.get(rgb);if(!cv){cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.22,`rgba(${rgb},.42)`);gr.addColorStop(.6,`rgba(${rgb},.08)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,128,128);glows.set(rgb,cv)}
      if(alpha<=0||r<=0)return;c.globalAlpha=clamp(alpha,0,1);c.drawImage(cv,x-r,y-r,r*2,r*2);c.globalAlpha=1;
    }
    // Rain streak sprite per (length bucket, brightness) — drawn with setTransform, no gradients per drop.
    function streak(len,bright,dark){
      const L=Math.max(4,Math.round(len/4)*4),id=L+'|'+(bright?1:0)+(dark?1:0);let cv=streaks.get(id);if(cv)return cv;
      // 白天天空亮、面板暗：左邊一條暗、右邊一條亮，落在哪一種底色前面都看得見。兩條疊在一起會互相抵銷。
      cv=document.createElement('canvas');cv.width=8;cv.height=L*2;const c=cv.getContext('2d');c.scale(2,2);c.lineCap='round';
      const line=(x,wide,ink,a)=>{const g=c.createLinearGradient(0,0,0,L);g.addColorStop(0,`rgba(${ink},0)`);g.addColorStop(.75,`rgba(${ink},${a})`);g.addColorStop(1,`rgba(${ink},0)`);c.strokeStyle=g;c.lineWidth=wide;c.beginPath();c.moveTo(x,.5);c.lineTo(x,L-.5);c.stroke()};
      if(dark)line(2,bright?1.1:.8,'226,238,250',bright?.95:.7);else{line(1.5,bright?1.1:.9,'36,52,74',.95);line(2.6,bright?.9:.7,'244,250,255',.8)}
      streaks.set(id,cv);return cv;
    }
    // ---- lifecycle ----
    function init(){
      if(canvas)return;
      sky=document.createElement('canvas');sky.id='nature-sky';sky.setAttribute('aria-hidden','true');document.body.appendChild(sky);bg=sky.getContext('2d',{alpha:true});
      if(root.SkyGL)try{root.SkyGL.init()}catch(e){}
      canvas=document.createElement('canvas');canvas.id='wxfx';canvas.setAttribute('aria-hidden','true');document.body.appendChild(canvas);ctx=canvas.getContext('2d');
      mask=document.createElement('canvas');maskCtx=mask.getContext('2d');
      for(let i=0;i<360;i++)rain.push({x:Math.random(),y:Math.random(),z:rand(.15,1),jitter:rand(-1,1)});
      for(let i=0;i<110;i++)snow.push({x:Math.random(),y:Math.random(),z:rand(.2,1),phase:rand(0,TAU),kind:i%4,spin:rand(-.6,.6)});
      for(let i=0;i<80;i++)hail.push({x:Math.random(),y:Math.random(),z:rand(.2,1),bounce:0});
      for(let i=0;i<10;i++)beads.push({x:rand(.03,.97),y:rand(-.2,1),r:rand(2.4,5.5),v:rand(.004,.02),wob:rand(0,TAU),trail:0});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&preview)stopPreview()});
      const dirty=()=>{layoutDirty=true};
      const observer=new MutationObserver(dirty);
      for(const el of document.querySelectorAll('#app,#mr'))observer.observe(el,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden','open']});
      resize();addEventListener('resize',resize,{passive:true});addEventListener('scroll',()=>{scrollDirty=true},{passive:true,capture:true});
      document.addEventListener('transitionend',dirty,{passive:true});document.addEventListener('animationend',dirty,{passive:true});
      if(document.fonts)document.fonts.addEventListener('loadingdone',dirty);
      document.addEventListener('myshift:panorama-end',()=>{layoutDirty=true;maskTick=-1;resume()});document.addEventListener('myshift:panorama-start',()=>{layoutDirty=true;maskTick=-1;resume()});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)lightning=0;resume()});reduced.addEventListener('change',resume);
      document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){tilt.tx=clamp(e.clientX/w*2-1,-1,1);tilt.ty=clamp(e.clientY/h*2-1,-1,1);if(e.target.closest&&e.target.closest('.atmosphere-view'))interactionWind=3}},{passive:true});
      addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tilt.tx=clamp(e.gamma/30,-1,1);tilt.ty=clamp((e.beta-45)/30,-1,1)},{passive:true});
      // Touch light: mark the pressed control and place the bloom under the finger.
      document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#app button,#app [role=button],#app .day');if(!b||reduced.matches)return;const r=b.getBoundingClientRect();b.style.setProperty('--tx',(e.clientX-r.left)+'px');b.style.setProperty('--ty',(e.clientY-r.top)+'px');b.classList.remove('fx-touch');void b.offsetWidth;b.classList.add('fx-touch');setTimeout(()=>b.classList.remove('fx-touch'),600)},{passive:true});
      setInterval(()=>{syncSound();if(!raf)resume()},15000);resume();
    }
    function capDpr(){const d=devicePixelRatio||1,l=effLevel();return {fx:Math.min(d,l==='subtle'?1:l==='balanced'?1.25:1.5),sky:Math.min(d,1)}}
    function resize(){
      if(!canvas)return;glassMode();w=innerWidth;h=innerHeight;const d=capDpr();dprFx=d.fx;dprSky=d.sky;
      canvas.width=Math.round(w*dprFx);canvas.height=Math.round(h*dprFx);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dprFx,0,0,dprFx,0,0);
      sky.width=Math.round(w*dprSky);sky.height=Math.round(h*dprSky);sky.style.width=w+'px';sky.style.height=h+'px';bg.setTransform(dprSky,0,0,dprSky,0,0);
      if(root.SkyGL&&root.SkyGL.ok)root.SkyGL.resize(w,h,effLevel());
      mask.width=Math.ceil(w*maskScale);mask.height=Math.ceil(h*maskScale);gradeKey='';layoutDirty=true;if(!raf)draw(0);
    }

    // ---- text protection mask (quarter resolution, rebuilt only when layout changes) ----
    /* 面板＝畫面上真的有底色的方塊，看實際樣式判斷，不列類名。
       v440 換掉類名後，舊的類名清單漏掉所有新卡片，雨珠把天空畫到深色卡片上，變成一片白點（v454 修）。
       .v4-cell 是月曆的日期：積木由 WebGL 畫，按鈕本身透明，所以另外算。 */
    const tint=c=>{if(!c||c==='transparent')return 0;const m=/\/\s*([\d.]+)(%?)/.exec(c)||/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)()\)/.exec(c);return m?m[1]/(m[2]?100:1):1};
    // v480 起玻璃畫在自己的 ::before 上（元素本身透明、isolation:isolate），也算面板
    const glassy=e=>{const b=getComputedStyle(e,'::before');return b.content!=='none'&&b.content!=='normal'&&b.display!=='none'&&b.position==='absolute'&&(b.backgroundImage!=='none'&&!!b.clipPath&&b.clipPath!=='none')};
    function painted(e){if(e.classList.contains('v4-cell'))return true;const c=getComputedStyle(e);return c.visibility!=='hidden'&&Number(c.opacity)>.1&&(tint(c.backgroundColor)>.18||c.backgroundImage!=='none'||!!c.backdropFilter&&c.backdropFilter!=='none'||c.isolation==='isolate'&&glassy(e))}
    const fullSelector='.sky-caption,.pl-cost,.pl-records article header,.v4-pagehead,.v4-date,.v4-payhead-nav,.v4-kicker:not(.in),.v4-dock b,.v4-paynet-num,.v4-nav,.v4-dlg,.bottom-nav,.wk-row,.calendar-month-grid,.calendar-view-switch,.screen-heading,.page-returnbar,.modal-sheet,.wx-detail-sheet,.nature-preview-hud,input,select,textarea';
    const stickySelector='.v4-nav,.v4-dlg,.bottom-nav,.wk-row,.nature-preview-hud,.page-returnbar,.modal-sheet,.wx-detail-sheet';
    function scanLayout(){
      pageRects=[];ledges=[];const sy=scrollY||0,sx=scrollX||0;let outer=null;
      const push=(r,solid,panel)=>{if(r.width<=0||r.height<=0)return;pageRects.push({l:r.left+sx,t:r.top+sy,w:r.width,h:r.height,solid,panel:!!panel})};
      for(const e of document.querySelectorAll('#app *,#mr *')){
        if(outer&&outer.contains(e))continue; // 只記最外層，裡面的按鈕已經在它的範圍內
        const r=e.getBoundingClientRect();if(r.width<38||r.height<26||r.width>=w-2||!painted(e))continue;outer=e;push(r,false,true);
        if(e.closest(stickySelector))continue;
        // 雨會打在面板的上緣濺開；圓形的面板只有中間那一段真的在最上面
        const q=getComputedStyle(e).borderTopLeftRadius,round=parseFloat(q)>=(q.endsWith('%')?45:.45*Math.min(r.width,r.height)),in_=round?r.width*.38:0;
        ledges.push({l:r.left+sx+in_,t:r.top+sy,w:r.width-in_*2,b:r.bottom+sy});
      }
      document.querySelectorAll(fullSelector).forEach(e=>{if(!e.matches(stickySelector))push(e.getBoundingClientRect(),true)});
      document.querySelectorAll('.status-switch,.pref-switch,.header-actions,.brand-mark,.account-avatar,#app button svg,#app [role="button"] svg,.dial-face svg').forEach(e=>push(e.getBoundingClientRect(),false));
      if(root.MyShiftArc&&root.MyShiftArc.boxes)root.MyShiftArc.boxes().forEach(r=>push(r,false)); // 日行軌跡上的字和太陽畫在 canvas 裡，掃不到，要它自己說
      for(const scope of document.querySelectorAll('#app,#mr')){
        const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT,{acceptNode:node=>!node.textContent.trim()||!node.parentElement||node.parentElement.closest('script,style,svg,[aria-hidden="true"],'+fullSelector)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
        const range=document.createRange();let node;
        while((node=walker.nextNode())){range.selectNodeContents(node);for(const rect of range.getClientRects())push(rect,false)}
      }
      stickyEls=[...document.querySelectorAll(stickySelector)];layoutDirty=false;
    }
    function buildMask(){
      const sy=scrollY||0,sx=scrollX||0,m=maskScale,c=maskCtx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,mask.width,mask.height);c.fillStyle='#000';quiet=[];
            for(const r of pageRects){if(r.panel)continue;const top=r.t-sy,left=r.l-sx;if(top+r.h<0||top>h)continue;const pad=r.solid?5:4;c.fillRect((left-pad)*m,(top-pad)*m,(r.w+pad*2)*m,(r.h+pad*2)*m);quiet.push(r)}
      for(const el of stickyEls){const r=el.getBoundingClientRect();if(r.width<=0||r.height<=0||r.bottom<0||r.top>h)continue;c.fillRect((r.left-6)*m,(r.top-6)*m,(r.width+12)*m,(r.height+12)*m);quiet.push(r)}
      scrollDirty=false;maskTick=time;
      if(root.SkyGL&&root.SkyGL.ok){
        // v407: the glass shader gets its own mask — UI panels at half alpha (drops there are drawn as clear
        // lenses), text at full alpha. `mask` itself stays text-only: it also erases the 2D layer.
        if(!glMask){glMask=document.createElement('canvas');glMaskCtx=glMask.getContext('2d')}
        if(glMask.width!==mask.width||glMask.height!==mask.height){glMask.width=mask.width;glMask.height=mask.height}
        const g=glMaskCtx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,glMask.width,glMask.height);g.fillStyle='#000';g.globalAlpha=.5;const theatre=bare();
        // Theatre hides the app, so nothing needs protecting except the preview HUD.
        if(theatre){g.globalAlpha=1;const hudEl=document.getElementById('nature-preview-hud');if(hudEl){const r=hudEl.getBoundingClientRect();if(r.width>0)g.fillRect((r.left-6)*m,(r.top-6)*m,(r.width+12)*m,(r.height+12)*m)}root.SkyGL.setMask(glMask);return}
        for(const r of pageRects){if(!r.panel)continue;const top=r.t-sy,left=r.l-sx;if(top+r.h<0||top>h)continue;g.fillRect(left*m,top*m,r.w*m,r.h*m)}
        g.globalAlpha=1;g.drawImage(mask,0,0);root.SkyGL.setMask(glMask);
      }
    }

    // ---- scene state helpers ----
    function sceneIsNight(fallback){return preview&&sceneLighting!=='auto'?sceneLighting==='night':solar?solar.elevation< -6:fallback}
    function seasonName(){return seasonPreview&&performance.now()<previewUntil?seasonPreview:root.NatureContext?root.NatureContext.season(Date.now(),details.lat,details.lon):'spring'}
    // Sun elevation the sky should show: real solar geometry, or an equivalent when a preview
    // forces day/night or no location is known.
    function sceneElevation(phase,hour){
      if(solar&&!(preview&&sceneLighting!=='auto'))return solar.elevation;
      if(phase==='night')return -18;if(phase==='dusk')return -2;if(phase==='golden')return 8;
      const t=clamp((hour-6)/12,0,1);return Math.max(12,Math.sin(t*Math.PI)*62);
    }
    function fallbackAzimuth(hour){return clamp((hour-6)/12,0,1)*180+90}
    function lightPhase(hour){
      if(preview&&sceneLighting!=='auto')return sceneLighting==='night'?'night':'day';
      if(solar)return solar.elevation< -6?'night':solar.elevation<0?'dusk':solar.elevation<12?'golden':'day';
      return hour<5||hour>=19?'night':hour<6||hour>=18?'dusk':hour<8||hour>16?'golden':'day';
    }
    function sceneTemp(m){if(stageView&&!preview)return null;if(preview)return m==='cold'?5:m==='heat'?37:m==='snow'?-1:26;if(stale())return null;const t=details.context?.temp;return known(t)?Number(t):null}
    function sceneHumidity(){if(stageView&&!preview)return stageView.humidity;if(preview||stale())return null;const v=details.context?.humidity;return known(v)?Number(v):null}
    function windDir(){return flow.x}
    function rainSlope(m){
      return windDir()*clamp(gust/34+(m==='typhoon'?Math.sin(time*1.4)*.22:0),0,m==='typhoon'?1.6:.9);
    }
    function cloudCover(m){
      if(preview&&!(holdPreview&&seasonPreview&&stageView))return ({cloud:.58,drizzle:.76,rain:.90,heavy:.98,storm:1,typhoon:1,hail:.96,fog:.92,snow:.92,cold:.55,wind:.42}[m]??.12);
      if(stageView)return stageView.cover;if(stale())return .18;
      return weatherState.cloud;
    }
    function rainIntensity(m){return preview?(m==='drizzle'?.36:m==='typhoon'?1:m==='heavy'?.92:m==='storm'?.8:.5):stageView?stageView.rain:weatherState.intensity}
    function plateFor(m,phase,season){
      if(phase==='night')return 'night';
      if(m==='snow')return 'overcast';
      if(['storm','typhoon','hail','heavy'].includes(m))return 'storm';
      if(['rain','drizzle','fog'].includes(m)||(m==='cloud'&&cloudCover(m)>.72)||(season==='winter'&&m!=='clear'&&m!=='heat'&&cloudCover(m)>.45))return 'overcast';
      return 'day';
    }
    function coverRect(im,W,H){const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),dw=im.naturalWidth*s,dh=im.naturalHeight*s;return [(W-dw)/2,H-dh+(dh-H)*.12,dw,dh]}

    // ---- background: plate, grade, celestial bodies, clouds, fog ----
    function drawPlates(m,phase,season,dt){
      const want=plateFor(m,phase,season);
      if(want!==plateKey){plateFrom=plateKey;plateKey=want;plateFade=plateFrom?0:1}
      plateFade=Math.min(1,plateFade+dt/2.4);
      const cur=plate(plateKey),prev=plateFrom?plate(plateFrom):null;
      if(!cur&&!prev){const g=bg.createLinearGradient(0,0,0,h);const c=phase==='night'?['#0b1a2c','#1b2f44']:want==='storm'?['#3f4e5c','#7f8c95']:want==='overcast'?['#8795a0','#c3ccd0']:['#5e97c3','#cfe0e4'];g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);bg.fillStyle=g;bg.fillRect(0,0,w,h);return}
      const px=tilt.x*14,py=tilt.y*10,R=im=>{const r=coverRect(im,w+28,h+20);return [r[0]-14+px,r[1]-10+py,r[2],r[3]]};
      if(prev&&plateFade<1){bg.globalAlpha=1;bg.drawImage(prev,...R(prev))}
      if(cur){bg.globalAlpha=prev?plateFade:1;bg.drawImage(cur,...R(cur));bg.globalAlpha=1}
      else if(!prev){bg.fillStyle='#6d8da3';bg.fillRect(0,0,w,h)}
    }
    // Colour grading overlay cached per (season, phase, weather family); seasons differ strongly.
    function drawGrade(m,phase,season){
      const wet=rainModes.includes(m)||m==='hail',key=[season,phase,wet?'wet':m==='fog'?'fog':m==='snow'||m==='cold'?'cold':m==='heat'?'heat':'dry',w,h].join('|');
      if(key!==gradeKey){
        gradeKey=key;gradeCanvas=gradeCanvas||document.createElement('canvas');gradeCanvas.width=64;gradeCanvas.height=96;const c=gradeCanvas.getContext('2d');c.clearRect(0,0,64,96);
        const top={spring:'255,214,228',summer:'186,232,214',autumn:'255,186,110',winter:'168,196,224'}[season],bottom={spring:'214,236,206',summer:'255,240,190',autumn:'168,110,70',winter:'206,218,228'}[season];
        let a=phase==='night'?.22:phase==='golden'||phase==='dusk'?.34:.28;if(wet)a*=.6;if(m==='fog')a*=.7;
        const g=c.createLinearGradient(0,0,0,96);g.addColorStop(0,`rgba(${top},${a})`);g.addColorStop(.72,`rgba(${bottom},${a*.55})`);g.addColorStop(1,`rgba(${bottom},${a*.9})`);c.fillStyle=g;c.fillRect(0,0,64,96);
        if(phase==='golden'||phase==='dusk'){const sun=c.createLinearGradient(64,0,0,96);sun.addColorStop(0,'rgba(255,170,90,.42)');sun.addColorStop(.6,'rgba(255,140,80,.1)');sun.addColorStop(1,'rgba(90,60,110,.18)');c.fillStyle=sun;c.fillRect(0,0,64,96)}
        if(phase==='night'){c.fillStyle='rgba(10,20,44,.34)';c.fillRect(0,0,64,96)}
        if(m==='heat'){c.fillStyle='rgba(255,150,60,.16)';c.fillRect(0,0,64,96)}
        if(m==='cold'||m==='snow'){c.fillStyle='rgba(150,190,230,.2)';c.fillRect(0,0,64,96)}
        if(wet){c.fillStyle='rgba(40,60,80,.18)';c.fillRect(0,0,64,96)}
      }
      bg.globalCompositeOperation='soft-light';bg.drawImage(gradeCanvas,0,0,w,h);bg.globalCompositeOperation='source-over';
      if(season==='winter'&&phase!=='night'){bg.globalCompositeOperation='saturation';bg.fillStyle='rgba(120,130,140,.45)';bg.fillRect(0,0,w,h);bg.globalCompositeOperation='source-over'}
      if(season==='summer'&&phase==='day'&&!wet){bg.globalCompositeOperation='saturation';bg.fillStyle='rgba(60,200,180,.18)';bg.fillRect(0,0,w,h);bg.globalCompositeOperation='source-over'}
    }
    function drawFogBanks(m,phase,hum){
      const base=m==='fog'?1:hum!==null&&hum>=92&&!rainModes.includes(m)?.45:0;if(base<=0)return;
      const rgb=phase==='night'?'140,160,184':'214,226,232';
      for(let i=0;i<5;i++){const x=Math.sin(time*.06+i*1.7)*w*.55+w*.5,y=h*(.3+i*.16);bg.save();bg.scale(1,.42);glow(bg,x,y/.42,w*.9,rgb,.3*base);bg.restore()}
      bg.fillStyle=`rgba(${rgb},${.22*base})`;bg.fillRect(0,h*.4,w,h*.6);
    }

    // ---- foreground particles ----
    function vignette(x,y){return (.66+.34*clamp(Math.abs(x/w-.5)*2,0,1))*(y>h-120?.6:1)}
    /* 雨打在面板上緣：小水冠、彈起的水珠；雨大時面板下緣會掛水、滴落。落點存頁面座標，捲動時跟著走。 */
    const crowns=Array.from({length:44},()=>({t:9})),drips=Array.from({length:7},()=>({t:9}));let crownDue=0,dripDue=0;
    function ledge(key){
      const sy=scrollY||0,list=ledges.filter(q=>q[key]-sy>36&&q[key]-sy<h-78);if(!list.length)return null;
      const total=list.reduce((n,q)=>n+q.w,0);let k=Math.random()*total;return{q:list.find(q=>(k-=q.w)<=0)||list[0],total};
    }
    /* 落下來的東西（雨絲、雪、冰雹、面板上的水花）自己一層畫布：#wxfx 在 v4 介面只露出天空與兩側，那是給葉子用的。 */
    let wetCv=null,wetCtx=null,wetOn=false,wetDpr=1;
    function wetLayer(on){
      if(!on){if(wetOn){wetOn=false;wetCv.style.display='none'}return null}
      if(!wetCv){wetCv=document.createElement('canvas');wetCv.id='nature-splash';wetCv.setAttribute('aria-hidden','true');wetCv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:31;pointer-events:none;contain:strict;display:none';document.body.appendChild(wetCv);wetCtx=wetCv.getContext('2d')}
      const l=effLevel(),d=Math.min(devicePixelRatio||1,l==='subtle'?1:l==='balanced'?1.5:2),W=Math.round(w*d),H=Math.round(h*d);if(wetCv.width!==W||wetCv.height!==H){wetCv.width=W;wetCv.height=H}
      if(!wetOn){wetOn=true;wetCv.style.display=''}wetDpr=d;wetCtx.setTransform(d,0,0,d,0,0);wetCtx.clearRect(0,0,w,h);return wetCtx;
    }
    function drawImpacts(ctx,dt,intensity,tilt,dark){
      const sy=scrollY||0,sx=scrollX||0,l=effLevel(),scale=l==='subtle'?.4:l==='balanced'?.7:1;
      crownDue+=dt*scale*(5+62*intensity*intensity);
      while(crownDue>=1){crownDue--;const c=crowns.find(q=>q.t>=1),hit=c&&ledge('t');if(!hit)break;c.t=0;c.x=hit.q.l+9+Math.random()*(hit.q.w-18);c.y=hit.q.t+.5;c.s=(.62+Math.random()*.75)*(.72+.5*intensity);c.r=Math.random()}
      ctx.lineWidth=.8;
      for(const c of crowns){
        if(c.t>=1)continue;c.t+=dt/.36;if(c.t>=1)continue;const x=c.x-sx,y=c.y-sy,k=c.t,tau=k*.36,fade=1-k,s=c.s;if(y<20||y>h)continue;
        ctx.strokeStyle=`rgba(${dark?'188,212,236':'240,248,255'},${fade*.62})`;ctx.beginPath();ctx.ellipse(x,y+.6,1.4+k*10*s,.5+k*2.1*s,0,0,TAU);ctx.stroke();
        for(let i=0;i<4;i++){const vx=(i-1.5)*(17+9*c.r)*s+tilt*16,vy=-(46+26*((c.r*7+i*.37)%1))*s,px=x+vx*tau,py=y+vy*tau+155*tau*tau,rr=(1.05-.35*k)*(.75+.35*((c.r*5+i*.61)%1))*Math.min(1.15,s+.2);
          ctx.fillStyle=`rgba(46,60,78,${fade*.42})`;ctx.beginPath();ctx.arc(px,py+.45,rr,0,TAU);ctx.fill();ctx.fillStyle=`rgba(${dark?'196,218,240':'246,251,255'},${fade*.92})`;ctx.beginPath();ctx.arc(px,py,rr*.8,0,TAU);ctx.fill()}
      }
      if(intensity>.5){dripDue+=dt*scale*(intensity-.4)*3.4;if(dripDue>=1){dripDue=0;const c=drips.find(q=>q.t>=9),hit=c&&ledge('b');if(hit){c.t=0;c.x=hit.q.l+16+Math.random()*(hit.q.w-32);c.y=hit.q.b;c.r=1.5+Math.random()*1.1;c.g=.7+Math.random()*.7}}}
      for(const c of drips){
        if(c.t>=9)continue;c.t+=dt;const fall=Math.max(0,c.t-c.g),grow=Math.min(1,c.t/c.g),r=c.r*(.35+.65*grow),y=c.y-sy+r*.7+420*fall*fall,x=c.x-sx+tilt*30*fall;if(y>h+8||intensity<=.3&&!fall){c.t=9;continue}
        const st=1+Math.min(1.5,fall*4);ctx.fillStyle='rgba(28,40,56,.5)';ctx.beginPath();ctx.ellipse(x,y-r*.2,r*.92,r*1.1*st,0,0,TAU);ctx.fill();
        ctx.fillStyle=`rgba(${dark?'176,202,230':'232,243,252'},.86)`;ctx.beginPath();ctx.ellipse(x,y+r*.32*st,r*.66,r*.62*st,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(x-r*.28,y-r*.5,r*.24,0,TAU);ctx.fill();
      }
    }
    // 雨絲由 sky-gl.js 的玻璃層畫；沒有 WebGL 的裝置才在這裡畫。
    function drawStreaks(ctx,dt,m,dark,intensity,tilt){
      const l=effLevel(),drizzle=m==='drizzle',f=wetDpr,angle=Math.atan(tilt),cos=Math.cos(angle),sin=Math.sin(angle),count=Math.round((l==='subtle'?70:l==='balanced'?170:280)*Math.max(drizzle?.5:.18,intensity));
      for(let i=0;i<count;i++){
        const p=rain[i],speed=(drizzle?120+p.z*170:230+p.z*480)*(m==='typhoon'?1.6:m==='heavy'?1.25:1);
        p.y+=dt*speed/h;p.x+=dt*(speed*tilt+p.jitter*6)/w;
        if(p.y>1.03){p.y=-.04;p.x=Math.random()}if(p.x>1.12)p.x=-.12;if(p.x<-.12)p.x=1.12;
        const x=p.x*w,y=p.y*h,len=drizzle?6+10*p.z:9+30*p.z*(m==='heavy'?1.25:1),a=(drizzle?.34+.4*p.z:.22+.5*p.z)*vignette(x,y),cv=streak(len,p.z>.6,dark);
        ctx.globalAlpha=a;ctx.setTransform(cos*f,-sin*f,sin*f,cos*f,x*f,y*f);ctx.drawImage(cv,-2,0,4,cv.height/2);
      }
      ctx.setTransform(f,0,0,f,0,0);ctx.globalAlpha=1;
    }
    function drawFalling(dt,m,phase){
      const on=allowed('weather'),rainy=on&&rainMode(),glass=root.SkyGL&&root.SkyGL.glassActive&&root.SkyGL.glassActive(),hits=rainy&&!bare()&&ledges.length>0;
      const air=wetLayer(on&&(m==='snow'||m==='hail'||rainy&&(!glass||hits)));if(!air)return;
      const intensity=rainIntensity(m),tilt=rainSlope(m),dark=phase==='night';
      if(rainy&&!glass)drawStreaks(air,dt,m,dark,intensity,tilt);
      if(m==='snow')drawSnow(air,dt);
      if(m==='hail')drawHail(air,dt,dark);
      if(hits)drawImpacts(air,dt,intensity,tilt,dark);
      if(!bare()){air.globalCompositeOperation='destination-out';air.drawImage(mask,0,0,w,h);air.globalCompositeOperation='source-over'} // 文字上不畫
    }
    // Beads live on the glass in front of the app; the rain field lives outside it.
    function drawBeads(dt,m){
      if(!allowed('weather')||!rainMode())return;
      if(root.SkyGL&&root.SkyGL.glassActive&&root.SkyGL.glassActive())return; // v342: refracting drops live on the GL glass plane
      const l=effLevel(),drizzle=m==='drizzle',intensity=rainIntensity(m),tilt=rainSlope(m);
      const nb=drizzle?6:l==='subtle'?4:intensity>.7?10:7;
      for(let i=0;i<nb;i++){
        const b=beads[i];b.y+=dt*(b.v*(.6+intensity))*(1+.4*Math.sin(time*2+b.wob));b.x+=dt*tilt*.004*b.r;if(b.y>1.08){b.y=rand(-.25,-.05);b.x=rand(.03,.97);b.r=rand(2.2,5.5)}
        const x=b.x*w+Math.sin(time*1.7+b.wob)*.6,y=b.y*h,r=b.r;
        ctx.strokeStyle='rgba(206,228,236,.22)';ctx.lineWidth=r*.55;ctx.beginPath();ctx.moveTo(x,y-r*6-40*intensity);ctx.lineTo(x,y);ctx.stroke();
        ctx.fillStyle='rgba(220,236,244,.4)';ctx.beginPath();ctx.ellipse(x,y,r,r*1.5,0,0,TAU);ctx.fill();
      }ctx.globalAlpha=1;
    }
    // 飄落中的雪只看得出柔邊的白點，看不出結晶；外圈帶一點灰，在白色的天空前面才看得見。
    function flake(){
      const id='flake';let cv=streaks.get(id);if(cv)return cv;
      cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,31);
      for(const [at,ink] of [[0,'255,255,255,.98'],[.30,'252,254,255,.90'],[.58,'226,235,245,.46'],[.80,'150,170,194,.14'],[1,'120,142,170,0']])g.addColorStop(at,`rgba(${ink})`);
      c.fillStyle=g;c.fillRect(0,0,64,64);streaks.set(id,cv);return cv;
    }
    function drawSnow(ctx,dt){
      const l=effLevel(),count=l==='subtle'?44:l==='balanced'?76:110,f=wetDpr,drift=windDir()*gust*.4;
      for(let i=0;i<count;i++){
        const p=snow[i],near=p.z>.72;p.y+=dt*(.03+.075*p.z);p.x+=dt*(Math.sin(time*.7+p.phase)*.02+drift*.0015)*p.z;if(p.y>1.05){p.y=-.05;p.x=Math.random()}if(p.x>1.05)p.x=-.05;if(p.x<-.05)p.x=1.05;
        const x=p.x*w,y=p.y*h,s=near?4.6+(p.z-.72)*12:2+p.z*3.2,rot=near?time*p.spin+p.phase:0,c=Math.cos(rot),sn=Math.sin(rot);
        ctx.globalAlpha=(near?.95:.5+p.z*.5)*(y>h-120?.7:1);ctx.setTransform(c*f,sn*f,-sn*f,c*f,x*f,y*f);ctx.drawImage(flake(),-s,-s,s*2,s*2);
      }
      ctx.setTransform(f,0,0,f,0,0);ctx.globalAlpha=1;
    }
    function drawHail(ctx,dt,dark){
      const l=effLevel(),count=l==='subtle'?24:l==='balanced'?44:70,f=wetDpr;
      for(let i=0;i<count;i++){const p=hail[i],z=p.z,r=.8+z*2.6,speed=360+z*600;p.y+=dt*speed/h;p.x+=dt*(60+gust*4)/w;if(p.y>1.12){p.y=-.08;p.x=Math.random()}if(p.x>1.1)p.x=-.1;
        let x=p.x*w,y=p.y*h;const floor=h*(.84+(i%5)*.026);if(y>floor){const t=(y-floor)/(h-floor);y=floor-Math.sin(t*Math.PI)*(12+z*24);x+=t*24}
        const rot=time*.8+i,c=Math.cos(rot),s=Math.sin(rot);ctx.setTransform(c*f,s*f,-s*f,c*f,x*f,y*f);
        ctx.fillStyle=dark?'#cfe5f1':'#eef8fc';ctx.strokeStyle=dark?'#8bb2c6':'#5c8aa0';ctx.lineWidth=.6;ctx.beginPath();for(let j=0;j<7;j++){const a=j*TAU/7,rr=r*(j%2?.86:1);j?ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(-r*.3,-r*.35,r*.3,0,TAU);ctx.fill();
      }ctx.setTransform(f,0,0,f,0,0);
    }
    function flashStep(m,cam){
      const Z=root.MyShiftBolt,sim=!!preview||!!(stageView&&(!stageView.at||stageView.at>Date.now()+6e5));
      strike=Z?Z.step({time,now:Date.now(),on:allowed('weather')&&!reduced.matches&&!(sim&&!['storm','typhoon'].includes(m)),sim,rain:rainNow,day:clamp((elNow+6)/18,0,1),head:cam?cam.head:180,center:cam?cam.center:0,gaze:cam?cam.gaze:[-30,0,60,60]}):null;lightning=strike?strike.glow:0;
    }
    function drawLightning(m,phase){
      if(lightning<=0)return;const pulse=lightning;
      bg.globalCompositeOperation='screen';bg.fillStyle=`rgba(190,210,240,${pulse*.28})`;bg.fillRect(0,0,w,h);bg.globalCompositeOperation='source-over';
      glow(bg,w*(strike?strike.x:.5),h*.1,w*.8,'205,222,255',pulse*.3);
    }
    // Glass / optical signatures: heat shimmer, typhoon surge, fog. In a cold spell the window mists over (sky-gl.js); glass never freezes or cracks here.
    // gl：天空由 WebGL 畫時，熱浪的晃動和霧都在著色器裡，這裡不再疊一次（備用的天空畫布這時是舊畫面）。
    function drawSignature(m,phase,season,gl){
      if(signatureMode!==m){signatureMode=m;signatureStart=time;lastIceStrike=-1}
      if(!allowed('weather')||reduced.matches)return;
      const t=time-signatureStart,c=ctx,night=phase==='night',seed=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
      const temp=sceneTemp(m);
      if(m==='hail'){const cycle=Math.floor(t/2.7);if(cycle!==lastIceStrike){lastIceStrike=cycle;if(root.WxSfx&&root.WxSfx.triggerIceImpact)root.WxSfx.triggerIceImpact((seed(cycle)-.5)*1.4)}}
      if(m==='heat'||(season==='summer'&&temp!==null&&temp>=32&&!rainMode())){
        const d=sky.width/w,strength=m==='heat'?1:.5,rows=gl?0:effLevel()==='subtle'?10:20;
        for(let j=0;j<rows;j++){const y=h*.5+j*h*.023,dy=h*.024,offset=Math.sin(t*1.8+j*.7)*2.2*strength;c.globalAlpha=.34;c.drawImage(sky,0,y*d,sky.width,dy*d,offset,y,w,dy+1)}c.globalAlpha=1;
        if(m==='heat')glow(c,w*.8,h*.05,w,'255,153,57',.12);
      }
      if(m==='typhoon'){const surge=Math.pow((Math.sin(t*1.25)+1)/2,3);c.fillStyle=`rgba(24,47,61,${.1+surge*.16})`;c.fillRect(0,0,w,h);if(!(root.SkyGL&&root.SkyGL.ok))for(let i=0;i<7;i++){const x=((t*(190+i*17)+i*163)%(w+650))-650,y=(i*139)%h;c.save();c.translate(x,y);c.rotate(-.24);c.fillStyle=`rgba(193,218,229,${.07+surge*.12})`;c.fillRect(0,20,650,45);c.restore()}}
      if(m==='fog'&&!gl){for(let i=0;i<4;i++){const x=Math.sin(t*.07+i*1.7)*w*.6+w*.5,y=h*(.15+i*.22);c.save();c.scale(1,.5);glow(c,x,y*2,w*.9,night?'153,185,206':'229,241,246',.22);c.restore()}}
      if(m==='earthquake'&&preview){
        const elapsed=(performance.now()-previewStarted)/1000,envelope=Math.min(1,elapsed/1.5)*Math.max(0,1-elapsed/20),amp=(effLevel()==='subtle'?1:effLevel()==='rich'?5.5:3.5)*envelope;
        document.documentElement.style.setProperty('--quake-x',(Math.sin(time*31)+Math.sin(time*43)*.35)*amp+'px');document.documentElement.style.setProperty('--quake-y',Math.sin(time*37)*amp*.55+'px');
        for(let i=0;i<30;i++){const z=(i%9+1)/9,x=(i*81+Math.sin(time*.6+i)*18)%w,y=(h-i*29-time*(3+z*11))%h;glow(c,x,y,1.5+z*4,night?'170,182,194':'132,118,99',.34*envelope)}
      }
    }

    // ---- HUD / captions / evidence ----
    function evidenceLabel(){
      const state=details.context,zh=document.documentElement.lang!=='id';
      if(preview)return zh?'手動預覽 · 非當地實況':'Simulasi manual · bukan kondisi aktual';
      if(!state||activeMode()==='none'){return state?.reason==='measured-dry'&&Date.now()<=state.expiresAt?(zh?'日夜與季節光景運作中 · 近站無雨，其他天氣待確認':'Stasiun kering · menunggu data cuaca lokal'):(zh?'日夜與季節光景運作中 · 等待當地天氣資料':'Cahaya & musim aktif · menunggu data cuaca lokal')}
      const date=new Date(state.sourceTime),hm=date.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      if(state.reason==='model-forecast')return (zh?'氣象模式推估 ':'Model ')+hm+(zh?' · 非測站實測':' · bukan observasi stasiun');
      if(state.reason==='measured-dry-model')return (zh?'近站無雨 ':'Stasiun kering ')+hm+(zh?' · 其他天氣依氣象模式推估':' · lainnya dari model');
      return (zh?'近站實測 ':'Observasi ')+hm+(zh?'':'');
    }
    function updateHud(){
      const perf=sessionLevel&&sessionLevel!==level?(document.documentElement.lang!=='id'?' · 已自動降低動畫密度':' · kepadatan diturunkan otomatis'):'';
      const node=document.querySelector('[data-nature-evidence]');
      if(node){
        const key=[activeMode(),document.documentElement.lang,details.context?.sourceTime,details.context?.reason,stale(),!!preview,perf].join('|');
        if(lastEvidenceNode!==node||lastEvidence!==key){
          lastEvidence=key;lastEvidenceNode=node;
          const text=evidenceLabel()+perf;
          document.querySelectorAll('[data-nature-evidence]').forEach(el=>{if(el.textContent!==text)el.textContent=text});
        }
      }else lastEvidenceNode=null;
      const active=!!preview&&!holdPreview&&performance.now()<previewUntil,zh=document.documentElement.lang!=='id';
      if(!hud){hud=document.createElement('aside');hud.id='nature-preview-hud';hud.className='nature-preview-hud';hud.setAttribute('aria-label',zh?'情境預覽控制':'Kontrol pratinjau');hud.innerHTML='<span></span><button type="button"></button>';hud.querySelector('button').onclick=stopPreview;
        const toggle=document.createElement('label');toggle.className='theatre-toggle';toggle.innerHTML='<input type="checkbox" aria-label="顯示操作介面"><i></i><em></em>';toggle.querySelector('input').onchange=e=>{theatre=!e.target.checked;updateHud();layoutDirty=true};hud.insertBefore(toggle,hud.lastChild);
        const lighting=document.createElement('select');lighting.className='scene-lighting';lighting.setAttribute('aria-label','預覽光線');lighting.innerHTML='<option value="auto">目前光線</option><option value="day">白天</option><option value="night">夜晚</option>';lighting.onchange=e=>{sceneLighting=e.target.value;gradeKey='';syncSound();resume()};hud.insertBefore(lighting,hud.lastChild);document.body.appendChild(hud);
        sceneCaption=document.createElement('div');sceneCaption.className='theatre-caption';sceneCaption.setAttribute('aria-hidden','true');document.body.appendChild(sceneCaption)}
      const pure=active&&theatre&&!seasonPreview;
      // Rebuild the preview only when its controls change, never at 30 Hz.
      const hudKey=[active,pure,activeMode(),theatre,zh,sceneLighting,document.body.dataset.lightPhase].join('|');
      if(lastHud!==hudKey){
        lastHud=hudKey;hud.hidden=!active;
        document.body.classList.toggle('scene-theatre',pure);layoutDirty=true;maskTick=-1;
        const app=document.getElementById('app');if(app)app.inert=pure;
        if(sceneCaption)sceneCaption.hidden=!pure;
        if(!active)return;
        hud.setAttribute('aria-label',zh?'情境預覽控制':'Kontrol pratinjau');
        hud.querySelector('input').setAttribute('aria-label',zh?'顯示操作介面':'Tampilkan antarmuka');
        hud.querySelector('.scene-lighting').setAttribute('aria-label',zh?'預覽光線':'Pencahayaan pratinjau');
        hud.querySelector('.scene-lighting').value=sceneLighting;const optionText=zh?['目前光線','白天','夜晚']:['Saat ini','Siang','Malam'];hud.querySelectorAll('.scene-lighting option').forEach((o,i)=>o.textContent=optionText[i]);hud.querySelector('input').checked=!theatre;hud.querySelector('em').textContent=zh?'顯示介面':'Antarmuka';
        const descriptions={hail:'冰粒密集落下 · 落地彈起',cold:'空氣乾冷 · 玻璃起霧',typhoon:'低雲疾行 · 陣風雨牆',heavy:'密集降雨 · 水珠匯流 · 濺水',storm:'積雨雲 · 閃電與延遲雷聲',snow:'遠近雪花 · 緩慢飄落',fog:'低空霧帶 · 景深消退',heat:'灼熱日輪 · 熱氣擾動',clear:'日輪光束 · 雲影緩移',cloud:'多層雲影 · 光線明滅',wind:'陣風 · 近景飛葉',drizzle:'細雨落下 · 玻璃凝珠',rain:'斜落雨絲 · 水珠滑落',earthquake:'地面震動 · 微塵揚起'};
        if(sceneIsNight(new Date().getHours()<5||new Date().getHours()>=19)){descriptions.clear='月相與星空 · 夜間景深';descriptions.heat='暖夜 · 熱氣擾動'}
        sceneCaption.innerHTML='<small>ATMOSPHERE / '+(zh?'情境模擬':'SIMULASI')+'</small><strong>'+(labels[activeMode()]||labels.clear)[zh?0:1]+'</strong><p>'+(zh?(descriptions[activeMode()]||''): 'Cahaya · gerakan · suara')+'</p><span>'+(zh?'合成天氣情境，非當地即時攝影':'Latar sintetis & foto; bukan kamera langsung')+'</span>';
        hud.lastChild.textContent=zh?'結束預覽':'Akhiri';
      }
      if(!active)return;
      const label=(labels[activeMode()]||labels.clear)[zh?0:1],seconds=Math.max(0,Math.ceil((previewUntil-performance.now())/1000));
      const text=zh?`${label} · 情境示意 ${seconds}s${activeMode()==='earthquake'?' · 非即時警報':''}`:`${label} · Simulasi ${seconds}s${activeMode()==='earthquake'?' · Bukan peringatan langsung':''}`;
      if(hud.firstChild.textContent!==text)hud.firstChild.textContent=text;
    }

    // ---- frame ----
    function draw(dt){
      if(!ctx)return;
      const on=['weather','animals','seasonal'].some(allowed);
      if(preview&&(!on||!seasonPreview&&!allowed('weather'))){stopPreview();return}
      canvas.style.display=on?'':'none';sky.style.display=on?'':'none';if(!on)wetLayer(false);if(root.SkyGL&&root.SkyGL.ok)root.SkyGL.show(on);
      if(!on){ctx.clearRect(0,0,w,h);bg.clearRect(0,0,w,h);return}
      const m=activeMode(),d=new Date(),hour=d.getHours()+d.getMinutes()/60,name=seasonName();
      solar=stageView?stageView.solar:solarPosition(d.getTime(),details.lat,details.lon);
      const phase=lightPhase(hour),cover=cloudCover(m),hum=sceneHumidity();
      // A preview owns its weather. Leaving the theatre cannot leak simulated
      // typhoon wind, lightning or cloud cover into the actual local reading.
      const scene=preview?'preview:'+m:stale()?'stale':'local';
      const reset=scene!==lastScene||reduced.matches;
      const sceneWind=preview?({typhoon:110,wind:45,storm:32,heavy:26,rain:17,drizzle:7}[m]??8)
        :stageView?stageView.wind:stale()?0:known(details.context?.wind)?Number(details.context.wind):wind;
      const speed=clamp(sceneWind/3.6,0,52);
      if(reset){gust=speed;cloudBlend=cover;interactionWind=0;lightning=0;lastScene=scene}
      interactionWind*=Math.exp(-dt*.6);
      gust+=(speed*(1+.2*Math.sin(time*.31)+.1*Math.sin(time*.93))+interactionWind-gust)*Math.min(1,dt*1.3);
      flow=windTransport(preview?null:details.context?.windDirection,gust,dt);
      cloudX+=flow.x*flow.step;cloudZ+=flow.z*flow.step;
      cloudBlend+=(cover-cloudBlend)*(1-Math.exp(-dt*.67));
      tilt.x+=(tilt.tx-tilt.x)*Math.min(1,dt*3);tilt.y+=(tilt.ty-tilt.y)*Math.min(1,dt*3);
      if(time-chromeTick>.5||chromeTick<0){chromeTick=time;syncDock();syncChrome(phase,m)}
      const attr=document.body.dataset,light=phase==='dusk'?'golden':phase;
      if(attr.season!==name)attr.season=name;
      if(attr.lightPhase!==light)attr.lightPhase=light;
      if(attr.atmosphere!==m)attr.atmosphere=m;
      if(attr.fxQuality!==effLevel())attr.fxQuality=effLevel();
      if(time-lastLightUpdate>1||lastLightUpdate<0){lastLightUpdate=time;document.documentElement.style.setProperty('--sun-x',Math.round(clamp((hour-5)/14,0,1)*70+15)+'%')}
      if(m!=='earthquake'&&document.documentElement.style.getPropertyValue('--quake-x')!=='0px'){document.documentElement.style.setProperty('--quake-x','0px');document.documentElement.style.setProperty('--quake-y','0px')}
      // background plane
      bg.setTransform(dprSky,0,0,dprSky,0,0);if(!(root.SkyGL&&root.SkyGL.ok))bg.clearRect(0,0,w,h);
      const weather=allowed('weather');
      // Build the protection map before rendering the front glass, including
      // the first frame of a new screen or a preview.
      updateHud();
      if(layoutDirty&&(time-maskTick>.3||maskTick<0)){scanLayout();buildMask()}else if(scrollDirty&&time-maskTick>.065)buildMask();
      // 背景是使用者所在地的實景（v4/vista.js 取景、sky-gl.js 繪圖）；沒有 WebGL 的裝置才用下面的靜態底圖。
      const want=sceneElevation(phase,hour),wet=weather&&rainModes.includes(m)?rainIntensity(m):0,ease=reduced.matches||elNow===null?1:1-Math.exp(-dt*2.1);
      elNow=elNow===null?want:elNow+(want-elNow)*ease;rainNow+=(wet-rainNow)*ease;if(!wet&&rainNow<.004)rainNow=0; // 停雨後要真的歸零，玻璃層才會收起來
      let glSky=false,fresh=false;const V=root.MyShiftVista,GL=root.SkyGL;
      if(GL&&GL.ok&&V){
        const az=solar?solar.azimuth:fallbackAzimuth(hour),st={time,still:reduced.matches,humidity:weather?hum:null,cloudX,cloudZ,elevation:elNow,azimuth:az,cover:weather?cloudBlend:.15,wind:weather?gust*3.6:8,mode:weather?m:'clear',season:name,level:effLevel(),rain:rainNow,slant:rainSlope(m),flash:0,lift:inStage()?1.7:1,glass:!reduced.matches&&allowed('weather'),heat:weather&&m==='heat'?1:0,fog:weather&&m!=='fog'&&known(hum)&&hum>=92&&!rainModes.includes(m)?.25:0};
        V.sky(GL.skyFor({...st,elevation:want,cover:weather?cover:.15}),inVista()&&effLevel()!=='subtle');
        const camera=V.camera({w,h,dt,time,tilt,azimuth:az,still:reduced.matches});
        // 沒有雨、沒有人在動它的時候，景只是極慢地漂移：隔一格畫一次就好，省一半電。
        if(camera){
          // 閃電：平常只重播氣象署剛觀測到、真的打在附近的雷；自己選雷雨預覽或看未來的預報時才用模擬位置
          flashStep(m,camera);if(strike){if(strike.real&&inVista()&&V.bolt)V.bolt(strike.real);st.flash=lightning;st.boltX=strike.x;st.boltY=strike.y;if(strike.bolt){const im=root.MyShiftBolt.image();if(im)st.bolt={...strike.bolt,image:im}}}
          // 夜空照此刻、此地、看向景點的方位計算；鳥只在全景或今天頁的窗看得到時才飛（其他時候都被面板蓋住）
          const X=root.MyShiftHeaven,W=root.MyShiftWings,B=root.MyShiftWild,seen=inVista()||V.framed,lat=details.lat!=null?+details.lat:23.7,lon=details.lon!=null?+details.lon:121;
          if(X&&elNow<-1.5){let ms=stageView&&stageView.at||Date.now();if(stageView&&!stageView.at&&solar&&want<-1.5){const d=new Date();if(d.getHours()>=5&&d.getHours()<18)d.setHours(21,0,0,0);ms=d.getTime()}
            // 拖著時間走的時候星圖每 0.18 秒最多重畫一次，手才不會頓
            if(inStage()&&star&&time-starAt<.18)st.heaven=star;else{starAt=time;st.heaven=star=X.chart({ms,lat,lon,head:camera.head,level:inVista()?effLevel():effLevel()==='rich'?'balanced':effLevel(),keep:inVista()?2e4:inStage()?6e5:45e3})}}if(inVista()&&V.stars)V.stars(st.heaven||null,camera,weather?cover:.15);
          const wr=windDir()*Math.max(0,gust)*.7;if(W&&!reduced.matches&&seen&&allowed('animals')&&!(navigator.connection&&navigator.connection.saveData)&&B&&B.kinds)st.wings=W.step(dt,{camera,elevation:want,windX:wr,wind:weather?gust:2,mode:weather?m:'clear',kinds:B.kinds(),near:inVista()});if(inVista()&&V.birds&&st.wings)V.birds(st.wings,B.kinds(),camera);
          const v=camera.view,p=lastView,still_=p&&Math.abs(p[0]-v[0])+Math.abs(p[1]-v[1])+Math.abs(p[2]-v[2])<4e-4&&Math.abs(want-elNow)<.05;lastView=v;
          if(sky.classList.contains('off')&&still_&&!inVista()&&!wet&&rainNow<.01&&lightning<.02&&!GL.busy()&&!(st.wings&&st.wings.length)&&(dt===0&&!reduced.matches||(skipped=!skipped)))glSky=true;else{glSky=fresh=GL.render({...st,camera,hold:!!still_&&!inVista()&&!(st.wings&&st.wings.length)&&wet>0&&lightning<.02&&!GL.busy()&&dt>0&&(skipped=!skipped)})}}
        sky.classList.toggle('off',glSky);
        if(!glSky){const g=bg.createLinearGradient(0,0,0,h),c=phase==='night'?['#0a1628','#1c2c42']:phase==='day'?(cover>.7?['#8a97a3','#b9c3ca']:['#4f8fc6','#c3ddec']):['#6d6f98','#e2a884'];g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);bg.fillStyle=g;bg.fillRect(0,0,w,h)}
      }
      if(!(GL&&GL.ok&&V)){flashStep(m,null);sky.classList.remove('off');drawPlates(weather?m:'none',phase,name,dt);drawGrade(weather?m:'none',phase,name);if(weather){drawFogBanks(m,phase,hum);drawLightning(m,phase)}}
      // v343: every effect is painted on the front plane (above the app) so it is actually seen;
      // the text-protection mask cuts it away wherever there is copy, panels or controls.
      ctx.setTransform(dprFx,0,0,dprFx,0,0);ctx.clearRect(0,0,w,h);
      if(!reduced.matches)drawFalling(dt,m,phase);else wetLayer(false);
      drawSignature(weather?m:'none',phase,name,glSky);
      if(!reduced.matches)drawBeads(dt,m);
      if(!bare()){ctx.globalCompositeOperation='destination-out';ctx.drawImage(mask,0,0,w,h);ctx.globalCompositeOperation='source-over'}
      if(fresh&&!inVista()&&!inStage()&&!preview)swatch(!!stageView);
      if(fresh&&inStage())root.MyShiftDiorama.paint(canvas); // 逐時與潮汐面板：把剛畫好的那一塊拿過去
    }
    // Sliding glass pill under the active dock item.
    function syncDock(){
      const nav=document.querySelector('.bottom-nav');if(!nav)return;
      if(!pill||!nav.contains(pill)){pill=document.createElement('span');pill.className='dock-pill';pill.setAttribute('aria-hidden','true');nav.prepend(pill);nav.classList.add('has-pill')}
      const a=nav.querySelector('.bottom-nav-item.active');if(!a){pill.style.opacity='0';return}
      const nr=nav.getBoundingClientRect(),ar=a.getBoundingClientRect(),x=ar.left-nr.left-1,wd=ar.width;
      if(pill.dataset.x!==String(Math.round(x))||pill.dataset.w!==String(Math.round(wd))){pill.dataset.x=Math.round(x);pill.dataset.w=Math.round(wd);pill.style.width=wd+'px';pill.style.transform=`translateX(${x}px)`;pill.style.opacity='1'}
    }
    // Status-bar colour follows the sky so the phone chrome is part of the scene.
    function syncChrome(phase,m){
      const meta=document.querySelector('meta[name="theme-color"]');if(!meta)return;
      const stormy=['storm','typhoon','hail','heavy'].includes(m),c=barColor||(phase==='night'?'#0a1726':phase==='golden'||phase==='dusk'?'#5d5266':stormy?'#3c4a57':['rain','drizzle','fog','cloud'].includes(m)?'#7d8b96':'#6e9cc0');
      // The page darkens the sky behind its header; the bar has to be darkened by the same amount: the calendar one step more (--g-nd2), light glass not at all.
      const lite=document.documentElement.classList.contains('glass-lite'),k=!barColor?1:lite?1/barDim:document.querySelector('.app-shell[data-screen=calendar]')?.83:1;
      const tone=k===1?c:'#'+[1,3,5].map(i=>Math.round(clamp(parseInt(c.slice(i,i+2),16)*k,0,255)).toString(16).padStart(2,'0')).join('');
      document.documentElement.dataset.sceneChrome='1';if(meta.getAttribute('content')!==tone)meta.setAttribute('content',tone);
    }
    function onBackground(fn){const fc=ctx,fd=dprFx;ctx=bg;dprFx=dprSky;try{fn()}finally{ctx=fc;dprFx=fd;bg.setTransform(dprSky,0,0,dprSky,0,0);bg.globalAlpha=1}}
    // Adaptive budget: a slow phone drops to a lighter density for the session instead of freezing.
    function budgetFrame(ms){
      budget.ema+=(ms-budget.ema)*.08;const order=['subtle','balanced','rich'],idx=order.indexOf(effLevel());
      if(budget.ema>24){budget.high+=1;budget.low=0;if(budget.high>45&&idx>0){sessionLevel=order[idx-1];budget.high=0;budget.ema=12;resize()}}
      else if(budget.ema<9){budget.low+=1;budget.high=0;if(budget.low>900&&sessionLevel&&idx<order.indexOf(level)){sessionLevel=order[idx+1]===level?'':order[idx+1];budget.low=0;resize()}}
      else{budget.high=Math.max(0,budget.high-1)}
    }
    function tick(now){
      raf=0;const on=['weather','animals','seasonal'].some(allowed);
      if(!on&&canvas&&canvas.style.display!=='none')try{draw(0)}catch(e){} // switched off between two frames: take the last picture down, do not just stop
      if(document.hidden||root.MyShiftCovered()&&!preview&&!inVista()&&!inStage()||reduced.matches||!on)return;
      // Compositor cost (backdrop blur, GPU) is invisible to script timing; watch the real frame interval too.
      // 剛開啟、剛切回來的前六秒不算：那時候在下載和載入圖片，慢是正常的
      if(!last)realFrame.from=now;
      if(last){const gap=now-last;if(gap<1000){realFrame.ema+=(gap-realFrame.ema)*.05;
        if(realFrame.ema>34&&now-realFrame.from>6000&&!glassLite&&!glassKeep&&effLevel()!=='subtle'){if(++realFrame.glass>150){glassLite=true;realFrame.glass=realFrame.slow=0;realFrame.ema=24;try{localStorage.setItem('myshift.glass',JSON.stringify({t:Date.now()}))}catch(e){}glassMode()}}else realFrame.glass=Math.max(0,realFrame.glass-2);
        if(realFrame.ema>48){if(++realFrame.slow>90){realFrame.slow=0;realFrame.ema=33;const order=['subtle','balanced','rich'],idx=order.indexOf(effLevel());if(idx>0){sessionLevel=order[idx-1];resize()}}}else realFrame.slow=Math.max(0,realFrame.slow-2)}}
      const elapsed=last?Math.min((now-last)/1000,.08):0;last=now;accum+=elapsed;
      const rate=effLevel()==='subtle'?24:30;
      if(accum>=1/rate){const step=Math.floor(accum*rate)/rate,t0=performance.now();time+=step;try{draw(step);failures=0}catch(e){if(failures++<3)console.log('nature fx frame error',e);if(failures>60){console.log('nature fx stopped after repeated errors');return}}budgetFrame(performance.now()-t0);accum-=step;frameCount++}
      raf=requestAnimationFrame(tick);
    }
    function resume(){
      if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(!canvas)return;
      if(document.hidden||root.MyShiftCovered()&&!preview&&!inVista()&&!inStage()){
        if(root.WxSfx&&root.WxSfx.refresh)root.WxSfx.refresh();
        return;
      }
      try{draw(0)}catch(e){console.log('nature fx draw error',e)}
      if(!document.hidden&&!reduced.matches&&['weather','animals','seasonal'].some(allowed))raf=requestAnimationFrame(tick);
      if(root.WxSfx&&root.WxSfx.refresh)root.WxSfx.refresh();
    }
    function syncSound(){if(root.WxSfx){root.WxSfx.setMode(activeMode());if(root.WxSfx.setScene)root.WxSfx.setScene({season:seasonName(),wind,night:sceneIsNight(new Date().getHours()<5||new Date().getHours()>=19),preview:!!preview})}}
    function update(c,t,p,v,extra={}){code=c;details=extra||{};weatherState=visualState(c,details);temp=Number(t)||0;wind=Number(v)||0;mode=extra.context?extra.context.mode:extra.typhoon&&['rain','heavy','storm'].includes(classify(c,temp,wind))?'typhoon':classify(c,temp,wind);gradeKey='';init();syncSound();resume()}
    function setQuality(value){if(!['subtle','balanced','rich'].includes(value))return;level=value;sessionLevel='';glassLite=false;realFrame.glass=0;try{if(!glassKeep)localStorage.removeItem('myshift.glass')}catch(e){}budget={ema:12,low:0,high:0};try{localStorage.setItem('nature_quality',level)}catch(e){}resize();resume()}
    function previewMode(value,o){returnFocus=document.activeElement;if(!previewModes.includes(value)||!allowed('weather'))return;init();preview=value;seasonPreview=null;if(value==='typhoon')gust=Math.max(gust,30);beginPreview(o);if(hud&&!holdPreview)hud.querySelector('button').focus({preventScroll:true})}
    // hold: the panorama's weather theatre plays the same scenes without a countdown or the floating controls, and ends them itself.
    function beginPreview(o){holdPreview=!!(o&&o.hold);signatureMode='';gradeKey='';previewStarted=performance.now();previewUntil=holdPreview?Infinity:performance.now()+20000;previewToken++;if(holdPreview){clearTimeout(previewTimer);clearInterval(hudTimer);returnFocus=null;updateHud()}else schedulePreviewEnd(previewToken);syncSound();resume()}
    function previewSeason(value,o){
      if(!['spring','summer','autumn','winter'].includes(value))return;
      init();seasonPreview=value;preview=o&&o.hold||mode==='none'?'clear':mode;beginPreview(o);
    }
    function stopPreview(){clearTimeout(previewTimer);clearInterval(hudTimer);previewToken++;preview=null;holdPreview=false;seasonPreview=null;previewUntil=0;gradeKey='';document.querySelectorAll('.nature-controls .is-preview').forEach(el=>el.classList.remove('is-preview'));document.querySelectorAll('.nature-previews button,.nature-seasons button').forEach(el=>el.setAttribute('aria-pressed','false'));document.querySelectorAll('.nature-preview-state').forEach(el=>el.textContent='');document.documentElement.style.setProperty('--quake-x','0px');document.documentElement.style.setProperty('--quake-y','0px');syncSound();resume();updateHud();if(returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null}
    function schedulePreviewEnd(ticket){clearInterval(hudTimer);hudTimer=setInterval(updateHud,1000);clearTimeout(previewTimer);previewTimer=setTimeout(()=>{if(ticket===previewToken)stopPreview()},20050)}

    /* 全景的光線：{mode,cover,elevation,azimuth,rain,wind,humidity}；拖動時間：{at,code,wind,cover,hum}；null 恢復現在 */
    function stage(o){
      if(!o){if(!stageView)return;stageView=null}
      else if(o.at){const w0=known(o.wind)?Number(o.wind):8,s0=visualState(o.code,{cloud:o.cover});stageView={at:o.at,mode:classify(o.code,temp,w0),cover:known(o.cover)?clamp(Number(o.cover)/100,0,1):s0.cloud,rain:s0.intensity,wind:w0,humidity:known(o.hum)?Number(o.hum):60,solar:solarPosition(o.at,known(details.lat)?details.lat:23.7,known(details.lon)?details.lon:121)}}
      else stageView={mode:o.mode,cover:o.cover,rain:o.rain||0,wind:o.wind||9,humidity:o.humidity||60,solar:{elevation:o.elevation,azimuth:o.azimuth,hourAngle:(o.azimuth-180)/15*Math.PI/12*(o.elevation<0?1.35:1)}};
      if(stageView&&!stageView.solar)stageView.solar={elevation:30,azimuth:180,hourAngle:0};
      syncSound();if(!raf||reduced.matches)resume();
    }

    return{update,stage,stopPreview,previewModes:()=>previewModes.slice(),previewSeason,getSeason:seasonName,getMode:activeMode,refresh:resume,setQuality,getQuality:()=>level,glass:()=>glassLite||effLevel()==='subtle'?'solid':'live',preview:previewMode,_forceSilence(){if(root.WxSfx)root.WxSfx._forceSilence()},
      _debug:()=>({mode,active:activeMode(),frames:frameCount,running:!!raf,quality:level,effectiveQuality:effLevel(),frameMs:Math.round(budget.ema*10)/10,frameInterval:Math.round(realFrame.ema),tilt:{x:tilt.x,y:tilt.y},cloud:weatherState.cloud,cloudBlend,cloudX,cloudZ,intensity:weatherState.intensity,solar,reduced:reduced.matches,sceneLighting,plateCacheSize:plates.size,canvasCount:document.querySelectorAll('#wxfx').length,protectedRects:quiet.length,season:seasonName(),plate:plateKey,skyGL:root.SkyGL?root.SkyGL._debug():null,evidence:details.context||null,gust,preview:!!preview,held:holdPreview,staged:!!stageView,elevation:elNow,dpr:{fx:dprFx,sky:dprSky}})};
  }};
})(window);
