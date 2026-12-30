/* v347 · Editorial poster: continuous calendar weeks, drawn directly at 3840 px wide. */
'use strict';
const MyShiftShare=(()=>{
  const themes={
    orbit:{paper:'#060f22',paperEnd:'#132440',ink:'#f0f6ff',muted:'#c1d7f3',faint:'#97adc6',line:'#314460',lineStrong:'#526d92',panel:'#192f4a',panelEnd:'#0d1a34',gold:'#ffd49b',goldLine:'#81bcf0',shadow:'#03071490',highlight:'#c9ebff5a',
      heroA:'#214565',heroB:'#0c1635',heroInk:'#fff9f1',heroMuted:'#daf0ff',heroGold:'#ffdaa0',heroArt:'#9edbff',weekend:'#ffb8ae',
      today:['#225875','#13365c','#fff5d6','#ffdb99'],outside:'#10213a',
      shifts:{早:['#103e43','#8bf0ce','#c1f9ed'],晚:['#302f5b','#cbb9ff','#ede1ff'],中:['#4c3929','#ffd68d','#ffeac8'],休:['#21344e','#aaccf5','#dbecfe'],unknown:['#192c45','#acbfde','#dee7ff']},
      cat:{holiday:['#ffafa3','#ffcec4'],own:['#ffcc89','#ffe4b6'],other:['#a7ddfb','#d5e8fd'],adjusted:['#8ce3ce','#adf5eb']}},
    jade:{paper:'#edefe7',paperEnd:'#dde5d9',ink:'#17352c',muted:'#5d7367',faint:'#8a9b8f',line:'#c7d1c4',lineStrong:'#abb9ad',panel:'#f8f9f3',panelEnd:'#eef2e9',gold:'#8d7034',goldLine:'#c2a862',shadow:'#1a3f3120',highlight:'#ffffffcc',
      heroA:'#2b5a45',heroB:'#0b3529',heroInk:'#f7f2de',heroMuted:'#c6d7c0',heroGold:'#e6d3a0',heroArt:'#e9d9a3',weekend:'#a4555c',
      today:['#2d6a51','#154636','#fbf3d9','#d9c98a'],outside:'#eceee8',
      shifts:{早:['#d4e9dc','#2f6b50','#1e5540'],晚:['#dfd8ef','#6a5591','#4e3d78'],中:['#f6e7c3','#9a6f22','#775419'],休:['#eaece6','#8e9f93','#5a6c62'],unknown:['#eaece6','#8e9f93','#5a6c62']},
      cat:{holiday:['#b5555c','#883c43'],own:['#a07d2f','#735619'],other:['#4f7064','#3a564b'],adjusted:['#2f6f7c','#255661']}},
    night:{paper:'#0d1e17',paperEnd:'#172f26',ink:'#eef5e8',muted:'#a6bdab',faint:'#7a9183',line:'#2b4538',lineStrong:'#456353',panel:'#1a3328',panelEnd:'#132820',gold:'#e3cf98',goldLine:'#c4a965',shadow:'#00000066',highlight:'#dcf0d024',
      heroA:'#1d4433',heroB:'#071d14',heroInk:'#f7f1dc',heroMuted:'#b6cab3',heroGold:'#e8d6a3',heroArt:'#e6d49c',weekend:'#f0b6bc',
      today:['#357a5c','#1b4e3c','#fdf6dd','#e2d194'],outside:'#13251d',
      shifts:{早:['#1c4434','#8ad8ae','#cdf0dc'],晚:['#352e4e','#cfb8ff','#e8dcff'],中:['#463a1c','#f4cf79','#f9e3a8'],休:['#1f3128','#8ea697','#c3d2c6'],unknown:['#1f3128','#8ea697','#c3d2c6']},
      cat:{holiday:['#f2a8af','#f6c3c8'],own:['#ecd38c','#f4e2b0'],other:['#9ccab3','#c3e3d2'],adjusted:['#8fd2de','#b9e6ee']}}
  };
  const monthNames={zh:['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'],id:['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']};
  const englishMonths=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  let active=null,job=0,imageUrl='',readyFile=null,readyKey='',drawingKey='',busy=false,readySize=null;
  /* v476 在地實景：背景是你附近真的地方（和 App 背景同一個），白天、夕陽或夜晚自己選。畫不出來（沒有 WebGL、照片還沒到）就用星軌藍 */
  themes.real={...themes.orbit,paper:'#07101f',paperEnd:'#0d1a30',heroA:'#1c3552',heroB:'#0a1428',goldLine:'#cfe2f7'};
  const canReal=()=>!!(window.MyShiftVista&&MyShiftVista.still&&window.SkyGL&&SkyGL.ok&&document.body.classList.contains('v4')),LIGHTS=[['day','白天','Siang','sun'],['gold','夕陽','Senja','sunset'],['night','夜晚','Malam','moon']],lightOf=()=>LIGHTS.some(q=>q[0]===S.shareLight)?S.shareLight:'gold';
  const credit=(pic,zh)=>`${zh?'實景':'Foto asli'} ${pic.name}${pic.by?` · ${zh?'照片':'foto'} ${pic.by}`:''}${pic.lic?` · ${pic.lic}`:''}`;
  const formatOf=()=>S.shareFormat==='wall'?'wall':'poster';
  function shiftLabel(shift,language){return (language==='zh'?{早:'早班',晚:'晚班',中:'中班',休:'輪班休假'}:{早:'Pagi',晚:'Malam',中:'Siang',休:'Libur shift'})[shift]||(language==='zh'?'未排班':'Belum ada')}
  function buildModel(y,m){
    if(!Number.isInteger(y)||!Number.isInteger(m)||m<1||m>12||y<1900||y>9999)throw Error('Invalid calendar month');
    const language=lang==='zh'?'zh':'id',zh=language==='zh';
    const cells=experienceMonthDates(y,m).map(date=>{
      const source=calendarDayInfo(date.y,date.m,date.d),parts=[];
      if(source.holiday)parts.push({label:String(source.holiday),short:String(source.holiday),tone:'holiday'});
      for(const e of source.events||[])parts.push({label:String(e.label||e.short||''),short:String(e.short||e.label||''),tone:e.tone||'personal',own:!!e.own,hours:Number(e.hours)||0,id:e.id||''});
      if(source.adjusted)parts.push({label:zh?'已調班':'Shift diubah',short:zh?'已調班':'Diubah',tone:'adjusted'});
      // Copy presenters only: never export raw leave records, UIDs, reasons, or colleague names.
      return{...date,key:source.key,shift:source.shift,today:!!source.today,off:typeof isTWOff==='function'&&!!isTWOff(date.y,date.m,date.d),leaveCount:source.leaveCount===null||source.leaveCount===undefined?null:source.leaveCount,parts};
    });
    const days=cells.filter(day=>day.inMonth);
    const counts={早:0,晚:0,中:0,休:0,unknown:0};days.forEach(day=>counts[Object.hasOwn(counts,day.shift)?day.shift:'unknown']++);
    const rotation=(RN[language]&&RN[language][S.rt])||S.rt||'',unit=S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit||'';
    const now=new Date(),stamp=`${now.getFullYear()}/${String(now.getMonth()+1).padStart(2,'0')}/${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    return{y,m,language,zh,days,cells,first:fdw(y,m),rows:cells.length/7,counts,rotation,unit,stamp,weekdays:[...t('wk')],
      ownHours:Math.round(days.reduce((n,day)=>n+day.parts.filter(e=>e.own&&e.id!=='own-overtime').reduce((s,e)=>s+e.hours,0),0)*100)/100};
  }
  function textLines(c,value,width){
    const result=[];let line='';
    const tokens=String(value).replace(/\s+/g,' ').trim().match(/[A-Za-zÀ-ÿ0-9]+(?:[-'’][A-Za-zÀ-ÿ0-9]+)*|[^A-Za-zÀ-ÿ0-9]/gu)||[];
    for(const token of tokens){
      if(c.measureText(token).width>width){
        for(const char of Array.from(token)){if(line&&c.measureText(line+char).width>width){result.push(line.trim());line=char}else line+=char}
      }else if(line&&c.measureText(line+token).width>width){result.push(line.trim());line=token.trimStart()}else line+=token;
    }
    if(line.trim())result.push(line.trim());return result.length?result:[''];
  }
  function clippedLines(c,value,width,maxLines){
    const lines=textLines(c,value,width);if(lines.length<=maxLines)return lines;
    const out=lines.slice(0,maxLines);let last=out[maxLines-1];while(last&&c.measureText(last+'…').width>width)last=Array.from(last).slice(0,-1).join('');out[maxLines-1]=last+'…';return out;
  }
  // ── drawing primitives ─────────────────────────────────────────
  function round(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
  function gradient(c,x,y,w,h,a,b){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
  function panel(c,x,y,w,h,r,a,b,p,raised=true){
    c.save();
    if(raised){c.shadowColor=p.shadow;c.shadowBlur=26*(p.renderScale||1);c.shadowOffsetY=8*(p.renderScale||1);c.fillStyle=a;round(c,x,y,w,h,r);c.fill();c.shadowColor='transparent'}
    c.fillStyle=gradient(c,x,y,w,h,a,b);round(c,x,y,w,h,r);c.fill();c.restore();
    c.strokeStyle=p.line;c.lineWidth=1;round(c,x+.5,y+.5,w-1,h-1,r);c.stroke();
    c.save();round(c,x+1,y+1,w-2,h-2,r-1);c.clip();c.strokeStyle=p.highlight;c.lineWidth=1.5;c.beginPath();c.moveTo(x+r,y+1.5);c.lineTo(x+w-r,y+1.5);c.stroke();c.restore();
  }
  function line(c,x,y,w,color){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x,y+.5);c.lineTo(x+w,y+.5);c.stroke()}
  function vline(c,x,y,h,color){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x+.5,y);c.lineTo(x+.5,y+h);c.stroke()}
  function spaced(c,px){try{c.letterSpacing=px+'px'}catch(e){}}
  function glyph(c,type,x,y,size,color){
    c.save();c.translate(x,y);c.scale(size/24,size/24);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.7;c.lineCap='round';c.lineJoin='round';
    c.beginPath();
    if(type==='晚'){c.arc(12,12,7.3,.45,5.1);c.bezierCurveTo(7,8,8,16,18.6,15.2)}
    else if(type==='休'){c.moveTo(4,19);c.lineTo(12,5);c.lineTo(20,19);c.closePath();c.moveTo(12,5);c.lineTo(12,19);c.moveTo(3,20);c.lineTo(21,20)}
    else if(type==='mug'){c.moveTo(5,9);c.lineTo(5,16);c.bezierCurveTo(5,19,7,20,9,20);c.lineTo(12,20);c.bezierCurveTo(14,20,16,19,16,16);c.lineTo(16,9);c.closePath();c.moveTo(16,11);c.bezierCurveTo(20.5,10,20.5,17,16,16);c.moveTo(8.5,3);c.lineTo(8.5,6);c.moveTo(12.5,3);c.lineTo(12.5,6)}
    else if(type==='calendar'){c.roundRect(4,5,16,16,3);c.moveTo(8,3);c.lineTo(8,7);c.moveTo(16,3);c.lineTo(16,7);c.moveTo(4,10);c.lineTo(20,10);c.moveTo(8,15);c.lineTo(11,18);c.lineTo(16,13)}
    else if(type==='person'){c.arc(12,8,3.6,0,Math.PI*2);c.moveTo(5,20);c.bezierCurveTo(5,13,19,13,19,20)}
    else if(type==='clock'){c.arc(12,12,8,0,Math.PI*2);c.moveTo(12,7);c.lineTo(12,12);c.lineTo(15.5,14)}
    else{c.arc(12,12,4,0,Math.PI*2);for(let i=0;i<8;i++){const a=i*Math.PI/4;c.moveTo(12+Math.cos(a)*7,12+Math.sin(a)*7);c.lineTo(12+Math.cos(a)*9,12+Math.sin(a)*9)}}
    c.stroke();c.restore();
  }
  // Pill with centred text. Returns the width used.
  function pill(c,x,y,h,text,bg,fg,font,padX=12,stroke=null){
    c.font=font;const w=Math.ceil(c.measureText(text).width)+padX*2;
    if(bg){c.fillStyle=bg;round(c,x,y,w,h,h/2);c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1;round(c,x+.5,y+.5,w-1,h-1,h/2);c.stroke()}
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x+w/2,y+h/2+1);c.textAlign='left';c.textBaseline='alphabetic';return w;
  }
  function category(tone){return tone==='holiday'?'holiday':tone==='own-leave'?'own':tone==='adjusted'?'adjusted':'other'}
  // Procedural seasonal line art (Taiwan lowland ecology) drawn in the hero. Deterministic.
  function seasonArt(c,m,x,y,w,h,color){
    let seed=m*7919;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineJoin='round';
    if(m>=9&&m<=11){ // 芒草 silvergrass plumes
      for(let i=0;i<7;i++){const bx=x+w*(.06+i*.14)+rnd()*20,by=y+h+10,hh=h*(.62+rnd()*.36),lean=(rnd()-.5)*90,dir=lean>=0?1:-1;
        const top=[bx+lean,by-hh];c.globalAlpha=.34;c.lineWidth=1.3;c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+lean*.2,by-hh*.6,top[0],top[1]);c.stroke();
        const n=34;for(let k=0;k<n;k++){const t=.62+k/n*.38,px=bx+lean*(t*t),py=by-hh*t,ang=-Math.PI/2+dir*(.35+rnd()*.5)+(rnd()-.5)*.3,ll=6+(1-Math.abs(t-.82)/.2)*10+rnd()*6;
          c.globalAlpha=.22+rnd()*.3;c.lineWidth=.9;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+Math.cos(ang)*ll*.5,py+Math.sin(ang)*ll*.5-3,px+Math.cos(ang)*ll+dir*4,py+Math.sin(ang)*ll);c.stroke()}
        c.globalAlpha=.5;for(let k=0;k<6;k++){c.beginPath();c.arc(top[0]+dir*rnd()*18,top[1]+rnd()*20,1,0,Math.PI*2);c.fill()}}
    }else if(m>=3&&m<=5){ // 木棉／油桐 branch with blossoms
      c.globalAlpha=.4;c.lineWidth=2;c.beginPath();c.moveTo(x,y+h*.95);c.bezierCurveTo(x+w*.25,y+h*.75,x+w*.5,y+h*.6,x+w*.95,y+h*.25);c.stroke();
      c.lineWidth=1.3;for(let i=0;i<7;i++){const t=.2+i*.12,px=x+w*t,py=y+h*(.95-t*.72);c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+20,py-30-rnd()*20,px+40+rnd()*30,py-40-rnd()*40);c.stroke()}
      for(let i=0;i<22;i++){const px=x+w*(.15+rnd()*.85),py=y+h*(.05+rnd()*.75),r=4+rnd()*6;c.globalAlpha=.22+rnd()*.3;for(let k=0;k<5;k++){const a=k*Math.PI*2/5;c.beginPath();c.ellipse(px+Math.cos(a)*r*.9,py+Math.sin(a)*r*.9,r*.7,r*.42,a,0,Math.PI*2);c.fill()}c.globalAlpha=.6;c.beginPath();c.arc(px,py,1.6,0,Math.PI*2);c.fill()}
    }else if(m>=6&&m<=8){ // 鳳凰木 fronds + fireflies
      c.lineWidth=1.2;for(let i=0;i<6;i++){const bx=x+w*(.1+i*.16),by=y+h*.1+rnd()*h*.2,len=h*.6+rnd()*h*.3,ang=Math.PI/2+(rnd()-.5)*.6;c.globalAlpha=.38;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+Math.cos(ang)*len,by+Math.sin(ang)*len);c.stroke();
        for(let k=1;k<12;k++){const t=k/12,px=bx+Math.cos(ang)*len*t,py=by+Math.sin(ang)*len*t,ll=16*(1-t*.6);c.globalAlpha=.3;c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(ang-1.1)*ll,py+Math.sin(ang-1.1)*ll);c.moveTo(px,py);c.lineTo(px+Math.cos(ang+1.1)*ll,py+Math.sin(ang+1.1)*ll);c.stroke()}}
      for(let i=0;i<26;i++){const px=x+rnd()*w,py=y+rnd()*h,r=1.2+rnd()*2;const g=c.createRadialGradient(px,py,0,px,py,r*4);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.globalAlpha=.35+rnd()*.4;c.fillStyle=g;c.beginPath();c.arc(px,py,r*4,0,Math.PI*2);c.fill();c.fillStyle=color}
    }else{ // 落羽松 bald-cypress sprays
      c.lineWidth=1.2;for(let i=0;i<6;i++){const bx=x+w*(.08+i*.17)+rnd()*14,by=y+h+6,len=h*(.55+rnd()*.4),lean=(rnd()-.5)*50;c.globalAlpha=.34;c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+lean*.3,by-len*.5,bx+lean,by-len);c.stroke();
        for(let k=3;k<22;k++){const t=k/22,px=bx+lean*t*t,py=by-len*t,ll=(9+rnd()*5)*(1-t*.55),a=-Math.PI/2;c.globalAlpha=.2+rnd()*.2;c.lineWidth=.9;
          c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a-1.25)*ll,py+Math.sin(a-1.25)*ll);c.moveTo(px,py);c.lineTo(px+Math.cos(a+1.25)*ll,py+Math.sin(a+1.25)*ll);c.stroke()}}
      c.globalAlpha=.4;for(let i=0;i<18;i++){c.beginPath();c.arc(x+rnd()*w,y+rnd()*h*.6,.9+rnd()*.8,0,Math.PI*2);c.fill()}
    }
    c.restore();
  }
  function donut(c,cx,cy,r,width,segments,track){
    c.save();c.lineCap='butt';c.lineWidth=width;c.strokeStyle=track;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();
    const total=segments.reduce((n,s)=>n+s.value,0)||1,gapA=.045;let a=-Math.PI/2;
    for(const s of segments){const span=Math.PI*2*s.value/total;if(span<=0)continue;c.strokeStyle=s.color;c.beginPath();c.arc(cx,cy,r,a+gapA/2,a+span-gapA/2);c.stroke();a+=span}
    c.restore();
  }
  async function renderCanvas(model,style='jade'){
    if(document.fonts)await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1800))]);
    const outputWidth=3840,W=1440,renderScale=outputWidth/W,pic=style==='real'?await MyShiftVista.still(2880,1800,lightOf(),{roof:250,floor:1500}).catch(()=>null):null,p={...(themes[style]||themes.jade),renderScale},orbit=style==='orbit'||style==='real'&&!pic,night=style==='night'||style==='real'||orbit,{zh}=model;
    const pad=60,inner=W-pad*2,gap=10,gridPad=22,cellW=(inner-gridPad*2-gap*6)/7;
    // Today's extra shift label needs room for both "+N agenda" and the anonymous leave count.
    const cellH=model.cells.some(day=>day.today&&day.parts.length>3&&(day.leaveCount===null||day.leaveCount>0))?220:204;
    const cv=document.createElement('canvas'),c=cv.getContext('2d'),font=getComputedStyle(document.body).fontFamily||'system-ui, sans-serif';
    if(!c)throw Error(zh?'瀏覽器無法繪製圖片':'Browser tidak dapat membuat gambar');
    const context=[model.rotation,model.unit].filter(Boolean).join('  ·  ');
    const heroY=pad,heroH=318,calTop=pic?852:heroY+heroH+24,headH=118,calH=headH+model.rows*(cellH+gap)-gap+60;
    const footerTop=calTop+calH+22;
    const footers=[zh?'節日與輪班休假分開標示，實際出勤依班表。':'Hari libur nasional dan libur shift terpisah. Ikuti jadwal kerja.',zh?'月曆包含本人假別與事項標示；完整明細請至 App 查看。':'Kalender memuat tanda cuti pribadi & agenda. Rincian ada di aplikasi.'];
    c.font='500 19px '+font;const footerLines=footers.flatMap(s=>textLines(c,s,inner-20)),H=footerTop+92+footerLines.length*28+pad;
    if(Math.ceil(H*renderScale)>24000)throw Error(zh?'圖片超出瀏覽器可繪製大小':'Gambar melebihi ukuran yang didukung browser');
    cv.width=outputWidth;cv.height=Math.ceil(H*renderScale);c.scale(renderScale,renderScale);c.textBaseline='alphabetic';c.textAlign='left';
    // ── paper ──
    c.fillStyle=gradient(c,0,0,W,H,p.paper,p.paperEnd);c.fillRect(0,0,W,H);
    const halo=c.createRadialGradient(1180,120,0,1180,120,1100);halo.addColorStop(0,night?'#d9c98214':'#fff9dc80');halo.addColorStop(1,'#fff8d400');c.fillStyle=halo;c.fillRect(0,0,W,H);
    const vignette=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,night?'#00000040':'#1b3a2c12');c.fillStyle=vignette;c.fillRect(0,0,W,H);
    c.fillStyle=night?'#d7e9b705':'#123b260c';for(let i=0;i<1400;i++)c.fillRect((i*137.31)%W,(i*541.73)%H,.8,.8);
    if(pic){ // 上半頁就是那個地方：照片整頁寬，下緣慢慢沒入底色
      const photoH=900;c.imageSmoothingQuality='high';c.drawImage(pic.canvas,0,0,W,photoH);
      const fade=(y0,y1,k)=>{const g=c.createLinearGradient(0,y0,0,y1);for(const[t,a]of k)g.addColorStop(t,`rgba(6,14,29,${a})`);c.fillStyle=g;c.fillRect(0,y0,W,y1-y0)};
      fade(0,190,[[0,.60],[.45,.30],[1,0]]);fade(470,photoH+2,[[0,0],[.3,.42],[.6,.76],[.85,.94],[1,1]]);
    }
    c.strokeStyle=p.goldLine+(night?'70':'90');c.lineWidth=1;c.strokeRect(22.5,22.5,W-45,H-45);
    c.strokeStyle=p.goldLine+(night?'30':'45');c.strokeRect(28.5,28.5,W-57,H-57);
    c.strokeStyle=p.goldLine+(night?'b0':'c8');c.lineWidth=1.5;for(const [cx,cy,sx,sy] of [[22,22,1,1],[W-22,22,-1,1],[22,H-22,1,-1],[W-22,H-22,-1,-1]]){c.beginPath();c.moveTo(cx,cy+sy*26);c.lineTo(cx,cy);c.lineTo(cx+sx*26,cy);c.stroke()}
    // ── hero ──
    if(pic){
      const shade=(k,b)=>{c.shadowColor=k;c.shadowBlur=b*renderScale},base=800,monthText=zh?monthNames.zh[model.m-1]:monthNames.id[model.m-1],keys=['早','晚','中','休'],R=56,dx=W-pad-R-4,dy=base-46;
      panel(c,pad,pad-12,54,56,17,'#f3faff','#80c6f8',{...p,line:'#bbe6ff',highlight:'#fffbeec0',shadow:'#061e2452'});glyph(c,'calendar',pad+10,pad-1,34,'#274b33');
      shade('rgba(3,9,20,.75)',9);c.fillStyle='#fff';c.font='700 26px '+font;c.fillText(zh?'我的班表':'Jadwal Saya',pad+72,pad+14);c.fillStyle='#e3eefb';c.font='600 14px '+font;spaced(c,3.5);c.fillText('MY SHIFT  ·  MONTHLY PLANNER',pad+72,pad+37);spaced(c,0);shade('transparent',0);
      let right=W-pad;for(const[text,bg,fg,line]of[context?[context,'rgba(6,18,38,.62)','#f0f6ff','#cfe2f799']:null,model.ownHours>0?[(zh?'本人請假 ':'Cuti saya ')+model.ownHours+'h',p.heroGold,'#2d4433',null]:null].filter(Boolean)){c.font='600 18px '+font;const t=clippedLines(c,text,360,1)[0],w=Math.ceil(c.measureText(t).width)+32;pill(c,right-w,pad-2,36,t,bg,fg,'600 18px '+font,16,line);right-=w+10}
      shade('rgba(3,9,20,.6)',14);c.fillStyle=p.heroGold;c.font='650 25px '+font;spaced(c,6);c.fillText((zh?englishMonths[model.m-1]:'JADWAL BULANAN')+'  '+model.y,pad+4,base-(zh?136:112));spaced(c,0);
      c.fillStyle='#fff';c.font=(zh?'780 132px ':'750 100px ')+font;c.fillText(monthText,pad-4,base);shade('transparent',0);
      donut(c,dx,dy,R,13,keys.map(k=>({value:model.counts[k],color:p.shifts[k][1]})),'#ffffff1f');c.textAlign='center';c.fillStyle='#fff';c.font='400 38px '+font;c.fillText(String(model.days.length),dx,dy+9);c.fillStyle='#d3e2f4';c.font='600 13px '+font;c.fillText(zh?'天':'hari',dx,dy+29);c.textAlign='left';
      const cw=136;keys.forEach((k,i)=>{const x=dx-R-26-(4-i)*cw+cw,col=p.shifts[k][1];c.textAlign='right';c.font='500 17px '+font;const unit=zh?'天':'hari',uw=c.measureText(unit).width;c.fillStyle='#d3e2f4';c.fillText(unit,x,base-28);c.fillStyle='#fff';c.font='700 50px '+font;c.fillText(String(model.counts[k]),x-uw-6,base-28);
        c.fillStyle='#d9e6f6';c.font='600 18px '+font;const t=clippedLines(c,shiftLabel(k,model.language),cw-30,1)[0],tw=c.measureText(t).width;c.fillText(t,x,base+4);c.textAlign='left';c.fillStyle=col;c.beginPath();c.arc(x-tw-12,base-2,5.5,0,7);c.fill()});
    }else{
      panel(c,pad,heroY,inner,heroH,30,p.heroA,p.heroB,{...p,line:'#6f8d73',highlight:'#f4f4d548',shadow:'#0a241c66'});
      c.save();round(c,pad+1,heroY+1,inner-2,heroH-2,30);c.clip();
      const glow=c.createRadialGradient(W-pad-200,heroY+heroH/2,0,W-pad-200,heroY+heroH/2,420);glow.addColorStop(0,'#eadd9d30');glow.addColorStop(1,'#dcc78c00');c.fillStyle=glow;c.fillRect(pad,heroY,inner,heroH);
      if(orbit){
        // A calendar dial with one tick per date. Only this theme uses raised blue glass.
        c.save();c.translate(W-pad-366,heroY+heroH/2);
        const aura=c.createRadialGradient(0,0,36,0,0,245);
        aura.addColorStop(0,'#081633');aura.addColorStop(.35,'#66ceff51');aura.addColorStop(1,'#8b7bff00');
        c.fillStyle=aura;c.fillRect(-245,-245,490,490);
        for(let i=0;i<3;i++){
          c.beginPath();c.ellipse(-80,-5,318+i*80,112+i*41,-.32,0,Math.PI*2);
          c.strokeStyle=['#84e3ff70','#afcbff52','#87abff35'][i];c.lineWidth=1.6;c.stroke();
        }
        for(const day of model.days){
          const a=(day.d-1)/model.days.length*Math.PI*2-Math.PI/2;
          c.beginPath();c.arc(0,0,116,a-.009,a+.009);
          c.lineWidth=day.today?14:6;c.strokeStyle=day.today?p.heroGold:p.heroArt;c.stroke();
        }
        c.restore();
      }else seasonArt(c,model.m,pad+inner*.36,heroY+14,inner*.28,heroH-28,p.heroArt);
      c.strokeStyle=p.goldLine+'66';c.lineWidth=1;round(c,pad+9.5,heroY+9.5,inner-19,heroH-19,23);c.stroke();
      c.restore();
      panel(c,pad+34,heroY+34,56,58,17,orbit?'#f3faff':'#eef0cc',orbit?'#80c6f8':'#aac18d',{...p,line:orbit?'#bbe6ff':'#a7bd8e',highlight:'#fffbeec0',shadow:'#061e2452'});glyph(c,'calendar',pad+45,heroY+46,34,'#274b33');
      c.fillStyle=p.heroInk;c.font='700 26px '+font;c.fillText(zh?'我的班表':'Jadwal Saya',pad+106,heroY+62);
      c.fillStyle=p.heroMuted;c.font='500 14px '+font;spaced(c,3.5);c.fillText('MY SHIFT  ·  MONTHLY PLANNER',pad+106,heroY+86);spaced(c,0);
      c.fillStyle=p.heroInk;c.font=(zh?'750 84px ':'700 66px ')+font;const monthText=zh?monthNames.zh[model.m-1]:monthNames.id[model.m-1];c.fillText(monthText,pad+34,heroY+196);
      const mw=c.measureText(monthText).width;c.fillStyle=p.heroGold;c.font='600 22px '+font;spaced(c,5);c.fillText((zh?englishMonths[model.m-1]:'JADWAL BULANAN')+'  '+model.y,pad+34+mw+22,heroY+192);spaced(c,0);
      let cx=pad+34;
      if(context){c.font='500 18px '+font;cx+=pill(c,cx,heroY+222,36,clippedLines(c,context,inner*.34,1)[0],'#ffffff14',p.heroInk,'500 18px '+font,16,'#e8dcab55')+10}
      if(model.ownHours>0)pill(c,cx,heroY+222,36,(zh?'本人請假 ':'Cuti saya ')+model.ownHours+'h',p.heroGold,'#2d4433','650 18px '+font,16);
      // donut + legend (right)
      const dr=96,dcx=W-pad-366,dcy=heroY+heroH/2,shiftKeys=['早','晚','中','休'];
      donut(c,dcx,dcy,dr,20,shiftKeys.map(k=>({value:model.counts[k],color:p.shifts[k][1]})),'#ffffff14');
      c.textAlign='center';c.fillStyle=p.heroInk;c.font='300 58px '+font;c.fillText(String(model.days.length),dcx,dcy+14);c.fillStyle=p.heroMuted;c.font='500 15px '+font;spaced(c,2);c.fillText(zh?'本月天數':'HARI',dcx,dcy+42);spaced(c,0);c.textAlign='left';
      const lx=dcx+dr+40;shiftKeys.forEach((k,i)=>{const ly=dcy-78+i*52,col=p.shifts[k][1];c.fillStyle=col;c.beginPath();c.arc(lx+6,ly+8,6,0,Math.PI*2);c.fill();
        c.textAlign='right';c.font='500 13px '+font;const unit=zh?'天':'hari',uw=c.measureText(unit).width;c.fillStyle=p.heroMuted;c.fillText(unit,W-pad-34,ly+15);
        c.fillStyle=p.heroInk;c.font='650 30px '+font;const cnt=String(model.counts[k]),cw=c.measureText(cnt).width;c.fillText(cnt,W-pad-34-uw-5,ly+16);c.textAlign='left';
        c.fillStyle=p.heroMuted;c.font='500 17px '+font;c.fillText(clippedLines(c,shiftLabel(k,model.language),W-pad-34-uw-5-cw-10-(lx+22),1)[0],lx+22,ly+14);
        if(i<3)line(c,lx,ly+32,W-pad-34-lx,'#ffffff16')});
    }
    // ── calendar ──
    panel(c,pad,calTop,inner,calH,28,p.panel,p.panelEnd,p);
    c.fillStyle=p.ink;c.font='700 26px '+font;c.fillText(zh?'月份班表':'Kalender bulanan',pad+gridPad+6,calTop+44);
    c.font='500 17px '+font;c.fillStyle=p.muted;c.fillText(zh?'日期 · 班別 · 本人事項 · 當日請假人數':'Tanggal · Shift · Agenda · Jumlah cuti',pad+gridPad+6,calTop+70);
    let gx=W-pad-gridPad-6;c.font='600 15px '+font;
    for(const [cat,label] of [['other',zh?'事項':'Agenda'],['own',zh?'本人假別':'Cuti saya'],['holiday',zh?'節日':'Libur']]){const col=p.cat[cat];const tw=c.measureText(label).width;gx-=tw;c.fillStyle=p.muted;c.fillText(label,gx,calTop+46);gx-=14;c.fillStyle=col[0];round(c,gx,calTop+35,4,13,2);c.fill();gx-=26}
    line(c,pad+gridPad,calTop+84,inner-gridPad*2,p.lineStrong);
    c.font='650 17px '+font;c.textAlign='center';spaced(c,2);model.weekdays.forEach((s,i)=>{c.fillStyle=i===0||i===6?p.weekend:p.muted;c.fillText(s,pad+gridPad+i*(cellW+gap)+cellW/2,calTop+108)});spaced(c,0);c.textAlign='left';
    const gridY=calTop+headH;
    for(let index=0;index<model.rows*7;index++){
      const col=index%7,x=pad+gridPad+col*(cellW+gap),y=gridY+Math.floor(index/7)*(cellH+gap),day=model.cells[index];
      const weekend=col===0||col===6,colors=p.shifts[day.shift]||p.shifts.unknown,today=day.today,inMonth=day.inMonth,rest=day.shift==='休';
      c.save();
      if(today){c.shadowColor=night?'#00000080':'#15473633';c.shadowBlur=22*renderScale;c.shadowOffsetY=6*renderScale}
      c.fillStyle=today?gradient(c,x,y,0,cellH,p.today[0],p.today[1]):inMonth?colors[0]:p.outside;
      round(c,x,y,cellW,cellH,14);c.fill();c.restore();
      if(inMonth&&!today&&!rest){c.save();round(c,x,y,cellW,cellH,14);c.clip();const sheen=c.createLinearGradient(x,y,x,y+cellH);sheen.addColorStop(0,night?'#ffffff08':'#ffffff66');sheen.addColorStop(1,'#ffffff00');c.fillStyle=sheen;c.fillRect(x,y,cellW,cellH);c.restore()}
      c.strokeStyle=today?p.today[3]:inMonth?(night?'#ffffff12':'#0000000c'):p.line+'88';c.lineWidth=today?2.5:1;round(c,x+.5,y+.5,cellW-1,cellH-1,14);c.stroke();c.lineWidth=1;
      // day number: light, large
      const numColor=today?p.today[2]:!inMonth?p.faint:weekend?p.weekend:p.ink;
      c.fillStyle=numColor;c.font=(inMonth?'300 50px ':'300 26px ')+font;c.fillText(inMonth?String(day.d):`${day.m}/${day.d}`,x+12,y+54);
      // shift tag (top-right)
      c.font='650 14px '+font;const tag=shiftLabel(day.shift,model.language);
      if(today)pill(c,x+cellW-12-Math.ceil(c.measureText(zh?'今天':'Kini').width)-20,y+14,24,zh?'今天':'Kini',p.today[3],'#2d4433','700 14px '+font,10);
      else if(inMonth&&!rest)pill(c,x+cellW-12-Math.ceil(c.measureText(tag).width)-20,y+14,24,tag,colors[1],night?'#0d1e17':'#ffffff','650 14px '+font,10);
      else pill(c,x+cellW-12-Math.ceil(c.measureText(tag).width)-20,y+14,24,tag,null,inMonth?colors[2]:p.faint,'650 14px '+font,10,inMonth?colors[1]+'99':p.line);
      if(today){c.fillStyle='#e9dfad';c.font='650 14px '+font;c.fillText(tag,x+14,y+78)}
      // agenda lines (max 3): left colour bar + text
      const parts=day.parts.slice(0,3);let yy=today?y+88:y+72;
      for(const part of parts){
        const cat=p.cat[category(part.tone)];c.font='600 16px '+font;const text=clippedLines(c,part.short,cellW-36,1)[0];
        c.fillStyle=today?'#f3e9bf':inMonth?cat[0]:p.faint;round(c,x+13,yy+3,3,18,1.5);c.fill();
        c.fillStyle=today?'#f6efd2':inMonth?cat[1]:p.faint;c.fillText(text,x+24,yy+18);yy+=27;
      }
      if(day.parts.length>3){c.font='600 14px '+font;c.fillStyle=today?'#fff0bb':p.gold;c.fillText('+'+(day.parts.length-3)+(zh?' 項':' agenda'),x+24,yy+14)}
      // leave count (bottom-right): only when >0 or unknown
      if(inMonth&&(day.leaveCount===null||day.leaveCount>0)){
        const known=day.leaveCount!==null,fg=today?p.today[2]:known?p.gold:p.faint;
        c.textAlign='right';c.font='700 19px '+font;const v=known?String(day.leaveCount):'—';c.fillStyle=fg;c.fillText(v,x+cellW-13,y+cellH-13);
        const vw=c.measureText(v).width;c.font='500 13px '+font;c.fillText(zh?'請假':'cuti',x+cellW-13-vw-6,y+cellH-14);const lw=c.measureText(zh?'請假':'cuti').width;c.textAlign='left';
        glyph(c,'person',x+cellW-13-vw-6-lw-20,y+cellH-29,17,fg);
      }
    }
    c.font='500 16px '+font;c.fillStyle=p.faint;c.fillText(zh?'淡色日期為前後月，不計入本月統計；未標示請假人數即為 0；— 未取得人數；＋N 明細請至 App 查看。':'Tanggal redup di luar bulan ini; tanpa angka cuti = 0; — belum tersedia; +N lihat di aplikasi.',pad+gridPad+6,calTop+calH-24);
    // ── footer ──
    line(c,pad,footerTop,inner,p.lineStrong);
    c.fillStyle=p.muted;c.font='500 19px '+font;footerLines.forEach((s,i)=>c.fillText(s,pad+4,footerTop+40+i*28));
    const stampY=footerTop+72+footerLines.length*28;c.font='700 15px '+font;spaced(c,4);c.fillStyle=p.gold;c.fillText('MY SHIFT',pad+4,stampY);spaced(c,0);
    c.textAlign='right';c.fillStyle=p.faint;c.font='500 16px '+font;c.fillText((zh?'匯出 ':'Dibuat ')+model.stamp,W-pad-4,stampY);if(pic){c.textAlign='center';c.fillText(credit(pic,zh),W/2,stampY)}c.textAlign='left';
    cv.setAttribute('data-share-theme',style);if(pic)cv.setAttribute('data-share-photo','1');return cv;
  }
  /* 手機桌布 1440×3120：上方留給鎖定畫面時鐘、下方留給捷徑；只放班別與節日，不放請假、備註與人數（鎖定畫面別人看得到），也不標今天（桌布不會跟著換日） */
  async function renderWall(model,style='orbit'){
    if(document.fonts)await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1800))]);
    const W=1440,H=3120,pic=style==='real'?await MyShiftVista.still(1440,3120,lightOf(),{roof:470,floor:1340}).catch(()=>null):null,p={...(themes[style]||themes.orbit),renderScale:1},orbit=style==='orbit'||style==='real'&&!pic,dark=orbit||style==='night'||style==='real',{zh}=model,cv=document.createElement('canvas'),c=cv.getContext('2d'),font=getComputedStyle(document.body).fontFamily||'system-ui, sans-serif';
    if(!c)throw Error(zh?'瀏覽器無法繪製圖片':'Browser tidak dapat membuat gambar');cv.width=W;cv.height=H;c.textBaseline='alphabetic';let seed=model.m*977+7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    const glow=(x,y,r,a,b)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)};
    const bg=c.createLinearGradient(0,0,0,H);for(const[t,k]of orbit?[[0,'#050b1f'],[.34,'#0f2450'],[.62,'#0c1c40'],[1,'#050a1c']]:style==='night'?[[0,'#06150f'],[.36,'#14392b'],[.68,'#0e271e'],[1,'#050f0b']]:[[0,'#dfe9dc'],[.34,'#f6f6ea'],[.7,'#e8eee2'],[1,'#cddacb']])bg.addColorStop(t,k);c.fillStyle=bg;c.fillRect(0,0,W,H);
    if(pic){
      c.drawImage(pic.canvas,0,0,W,H);
      // 地面以下只留那個地方的顏色，不留倒影的形狀
      const y0=1240,t=document.createElement('canvas');t.width=9;t.height=12;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(pic.canvas,0,y0,W,H-y0,0,0,9,12);const b=document.createElement('canvas');b.width=W/4;b.height=(H-y0)/4;const z=b.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(t,0,0,b.width,b.height);z.globalCompositeOperation='destination-in';const m=z.createLinearGradient(0,0,0,b.height*.22);m.addColorStop(0,'#0000');m.addColorStop(1,'#000');z.fillStyle=m;z.fillRect(0,0,b.width,b.height);c.drawImage(b,0,y0,W,H-y0);
      const g=c.createLinearGradient(0,880,0,H);for(const[t,a]of[[0,0],[.07,.40],[.15,.70],[.30,.80],[.62,.84],[.80,.76],[1,.88]])g.addColorStop(t,`rgba(4,11,26,${a})`);c.fillStyle=g;c.fillRect(0,880,W,H-880);const u=c.createLinearGradient(0,0,0,420);u.addColorStop(0,'rgba(4,11,26,.42)');u.addColorStop(1,'rgba(4,11,26,0)');c.fillStyle=u;c.fillRect(0,0,W,420);
    }else if(orbit){
      for(let i=0;i<420;i++){c.globalAlpha=.18+rnd()*.7;c.fillStyle=['#fff','#cfe3ff','#ffe9c8'][i%3];c.beginPath();c.arc(rnd()*W,rnd()*H*.9,.8+rnd()*rnd()*3.4,0,7);c.fill()}c.globalAlpha=1;
      // 行星：受光面、大氣與環
      const X=1130,Y=560,R=330;glow(X-120,Y-110,900,'#5cb7ff3d','#5cb7ff00');for(let i=0;i<4;i++){c.beginPath();c.ellipse(X,Y,R*(1.45+i*.26),R*(.42+i*.09),-.36,0,7);c.strokeStyle=['#8fdcff8c','#b7c8ff5e','#ffd79a4d','#8fdcff33'][i];c.lineWidth=[4,3,3,2][i];c.stroke()}
      const g=c.createRadialGradient(X-140,Y-150,30,X,Y,R);g.addColorStop(0,'#d6f3ff');g.addColorStop(.28,'#5fb3ee');g.addColorStop(.62,'#1f4d9b');g.addColorStop(1,'#050d28');c.shadowColor='#6cc3ff99';c.shadowBlur=90;c.fillStyle=g;c.beginPath();c.arc(X,Y,R,0,7);c.fill();c.shadowBlur=0;
      c.save();c.beginPath();c.arc(X,Y,R,0,7);c.clip();for(let i=0;i<26;i++){c.globalAlpha=.05+rnd()*.10;c.fillStyle=i%2?'#ffffff':'#0a2a66';c.beginPath();c.ellipse(X+(rnd()-.5)*R*1.3,Y+(rnd()-.5)*R*1.9,R*(.3+rnd()*.7),8+rnd()*26,-.36,0,7);c.fill()}c.globalAlpha=1;const sh=c.createLinearGradient(X-R*.5,Y-R*.6,X+R*.9,Y+R*.8);sh.addColorStop(.35,'#02081c00');sh.addColorStop(1,'#02081cee');c.fillStyle=sh;c.fillRect(X-R,Y-R,R*2,R*2);c.restore();
      c.beginPath();c.ellipse(X,Y,R*1.45,R*.42,-.36,.12,2.72);c.strokeStyle='#d4f3ffd9';c.lineWidth=5;c.stroke();const sat=c.createRadialGradient(560,300,4,560,300,60);sat.addColorStop(0,'#fff4d6');sat.addColorStop(.3,'#ffcf80');sat.addColorStop(1,'#ffb84d00');c.fillStyle=sat;c.fillRect(480,220,160,160);
    }else{
      glow(1060,420,820,dark?'#e7d28a30':'#fff3bfcc',dark?'#e7d28a00':'#fff3bf00');const sun=c.createRadialGradient(1010,410,10,1060,460,230);sun.addColorStop(0,dark?'#f7edc4':'#fffdf0');sun.addColorStop(1,dark?'#c6ab64':'#f2cf83');c.fillStyle=sun;c.shadowColor=dark?'#ecd99680':'#f1c97399';c.shadowBlur=110;c.beginPath();c.arc(1060,460,210,0,7);c.fill();c.shadowBlur=0;
      for(let k=0;k<3;k++){c.beginPath();c.moveTo(0,980);for(let x=0;x<=W;x+=24)c.lineTo(x,(690+k*88)-Math.sin(x*.0031+k*2.1+model.m)*78-Math.sin(x*.0093+k*4)*26);c.lineTo(W,1100);c.lineTo(0,1100);c.closePath();const hill=c.createLinearGradient(0,620+k*88,0,1080);hill.addColorStop(0,dark?['#2a5b46','#1d4736','#123527'][k]:['#bcd3bf','#9dbfa6','#7ba78b'][k]);hill.addColorStop(1,dark?'#12302400':'#eef2e300');c.fillStyle=hill;c.fill()}
      for(let i=0;i<4;i++)seasonArt(c,model.m,-40+i*380,560,420,460,dark?'#e6d49c':'#2f6b50');
    }
    // 月份標題
    const pad=64,six=model.rows===6,gap=13,cellW=(W-pad*2-gap*6)/7,cellH=six?212:244,titleY=1096;
    c.fillStyle=p.ink;c.font=(zh?'800 150px ':'750 104px ')+font;const title=zh?model.m+'月':monthNames.id[model.m-1];c.fillText(title,pad+4,titleY);const tw=c.measureText(title).width;c.fillStyle=dark?p.heroGold:p.gold;c.font='600 60px '+font;spaced(c,4);c.fillText(String(model.y),pad+tw+34,titleY-6);spaced(c,0);
    const ctx=[model.rotation,model.unit].filter(Boolean).join(' · ');if(ctx){c.font='600 34px '+font;c.textAlign='right';c.fillStyle=p.muted;c.fillText(clippedLines(c,ctx,W-pad*2-tw-260,1)[0],W-pad-4,titleY-8);c.textAlign='left'}
    c.textAlign='center';c.font='700 34px '+font;model.weekdays.forEach((q,i)=>{c.fillStyle=i===0||i===6?p.weekend:p.muted;c.fillText(q,pad+i*(cellW+gap)+cellW/2,titleY+74)});c.textAlign='left';
    const top=titleY+104;
    for(let i=0;i<model.rows*7;i++){
      const d=model.cells[i];if(!d.inMonth)continue;const x=pad+(i%7)*(cellW+gap),y=top+Math.floor(i/7)*(cellH+gap),k=p.shifts[d.shift]||p.shifts.unknown,rest=d.shift==='休',hol=d.parts.find(q=>q.tone==='holiday'),red=i%7===0||i%7===6||d.off;
      c.save();c.shadowColor=dark?'#00000090':'#1a3f3140';c.shadowBlur=22;c.shadowOffsetY=10;c.fillStyle=pic?k[0]+'b8':k[0];round(c,x,y,cellW,cellH,34);c.fill();c.restore();
      const g=c.createLinearGradient(x,y,x,y+cellH);if(rest){g.addColorStop(0,dark?'#ffffff1f':'#ffffffb0');g.addColorStop(1,dark?'#ffffff05':'#ffffff30')}else{g.addColorStop(0,k[1]+(dark?'8c':'73'));g.addColorStop(1,k[1]+(dark?'2e':'24'))}c.fillStyle=g;round(c,x,y,cellW,cellH,34);c.fill();
      c.strokeStyle=rest?(dark?'#ffffff2e':'#ffffffd0'):k[1]+'b0';c.lineWidth=2.5;round(c,x+1.2,y+1.2,cellW-2.4,cellH-2.4,33);c.stroke();c.strokeStyle='#ffffff59';c.lineWidth=2;c.beginPath();c.moveTo(x+36,y+3);c.lineTo(x+cellW-36,y+3);c.stroke();
      c.fillStyle=red?p.weekend:p.ink;c.font='700 74px '+font;c.fillText(String(d.d),x+20,y+82);glyph(c,rest?'mug':d.shift,x+cellW-60,y+22,42,k[1]);
      const tag=zh?({早:'早班',晚:'晚班',中:'中班',休:'休'}[d.shift]||'—'):shiftLabel(d.shift,'id').split(' ')[0];c.fillStyle=k[2];let size=rest?38:46;do c.font=`800 ${size}px `+font;while(size>30&&c.measureText(tag).width>cellW-32&&(size-=2));c.fillText(clippedLines(c,tag,cellW-32,1)[0],x+20,y+(six?146:154));
      if(hol){c.font='650 27px '+font;c.fillStyle=p.cat.holiday[1];c.fillText(clippedLines(c,String(hol.short).replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').trim().split('／')[0],cellW-30,1)[0],x+20,y+cellH-26)}
    }
    // 圖例與天數
    const keys=['早','中','晚','休'].filter(k=>model.counts[k]),ly=top+model.rows*(cellH+gap)+62;c.font='700 40px '+font;const parts=keys.map(k=>[k,shiftLabel(k,model.language).replace('輪班休假','休假').replace('Libur shift','Libur'),model.counts[k]+(zh?' 天':' hari')]),ws=parts.map(q=>c.measureText(q[1]+'  '+q[2]).width+62),gapX=Math.min(70,(W-pad*2-ws.reduce((a,b)=>a+b,0))/Math.max(1,parts.length-1));let lx=(W-ws.reduce((a,b)=>a+b,0)-gapX*(parts.length-1))/2;
    parts.forEach((q,i)=>{glyph(c,q[0]==='休'?'mug':q[0],lx,ly-36,42,p.shifts[q[0]][1]);c.fillStyle=p.muted;c.fillText(q[1],lx+54,ly);const w=c.measureText(q[1]+'  ').width;c.fillStyle=p.ink;c.fillText(q[2],lx+54+w,ly);lx+=ws[i]+gapX});
    if(pic){c.font='500 25px '+font;c.textAlign='center';c.fillStyle='rgba(226,238,252,.72)';c.fillText(credit(pic,zh),W/2,H-40);c.textAlign='left'}
    cv.setAttribute('data-share-theme',style);if(pic)cv.setAttribute('data-share-photo','1');return cv;
  }
  async function canvas(y,m,options={}){return renderCanvas(options.model||buildModel(y,m),options.theme||'jade')}
  function owner(){return typeof fbUser!=='undefined'&&fbUser?fbUser.uid:''}
  function revoke(){if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl='';readyFile=null;readyKey='';drawingKey='';busy=false;job++}
  function open(y,m){
    restore(y,m);
    S.showShare=true;S.shareStyle=canReal()?'real':document.body.classList.contains('v4')?'orbit':document.documentElement.dataset.theme==='dark'?'night':'jade';render();
  }
  function restore(y,m){revoke();active={y,m,owner:owner(),model:buildModel(y,m)}}
  function refresh(){if(!active||active.owner!==owner())return;restore(active.y,active.m);afterRender()}
  function html(){
    const zh=lang==='zh',style=Object.hasOwn(themes,S.shareStyle)?S.shareStyle:'jade',model=active?.model,real=style==='real'&&canReal()&&MyShiftVista.places>1,place=style==='real'&&canReal()&&MyShiftVista.now()?MyShiftVista.now().name:'';
    const choices=[
      ['real',zh?'在地實景':'Foto asli',zh?'你附近的地方':'Tempat sekitar'],
      ['orbit',zh?'星軌藍':'Orbit',zh?'冰藍光環':'Biru langit'],
      ['jade',zh?'晨光翡翠':'Giok pagi',zh?'柔光陶瓷':'Cahaya pagi'],
      ['night',zh?'暮色金邊':'Giok malam',zh?'深綠香檳':'Hijau emas']
    ];
    return `<div class="modal-bg" data-a="closeShare"><section class="modal-sheet share-sheet" onclick="event.stopPropagation()" aria-labelledby="share-title">
      <header class="share-title-row">
        <span class="share-emblem">${studioIcon('calendar',24)}</span>
        <div><h2 id="share-title">${zh?'分享班表':'Bagikan jadwal'}</h2><p>${model?`${model.y} / ${String(model.m).padStart(2,'0')}`:''} · ${formatOf()==='wall'?(zh?'桌布 1440 × 3120':'Wallpaper 1440 × 3120'):(zh?'4K 月份海報':'Poster 4K')}</p></div>
        <button class="share-close" data-a="closeShare" aria-label="${zh?'關閉分享預覽':'Tutup pratinjau'}">×</button>
      </header>
      <div class="share-style-picker" role="group" aria-label="${zh?'圖片風格':'Gaya gambar'}">
        ${choices.filter(([key])=>key==='real'?canReal():key!=='orbit'||document.body.classList.contains('v4')).map(([key,label,note])=>`<button data-a="shareStyle" data-style="${key}" aria-pressed="${style===key}"><i class="share-style-swatch ${key}" aria-hidden="true"${key==='real'&&MyShiftVista.thumb&&MyShiftVista.thumb()?` style="background-image:url('${esc(MyShiftVista.thumb().url)}')"`:''}></i><span><b>${label}</b><small>${note}</small></span></button>`).join('')}
      </div>
      <div class="share-preview-head"><div class="x-fmt" role="group" aria-label="${zh?'圖片用途':'Jenis gambar'}">
        ${[['poster',zh?'月曆海報':'Poster'],['wall',zh?'手機桌布':'Wallpaper']].map(([k,l])=>`<button type="button" onclick="MyShiftShare.changeFormat('${k}')" aria-pressed="${formatOf()===k}">${l}</button>`).join('')}
      </div><div class="share-preview-tools${real?' is-real':''}">
        ${real?`<button type="button" class="x-other" onclick="MyShiftShare.changePlace()" aria-label="${zh?'換一個附近的地方當背景':'Ganti tempat latar'}">${uiIcon('refresh',17)}<span>${zh?'換地方':'Ganti'}</span></button>`:`<button data-a="shareRefresh" aria-label="${zh?'使用最新資料更新預覽':'Perbarui pratinjau'}">${uiIcon('refresh',17)}</button>`}
        <button id="share-zoom" data-a="shareZoom"${real?` aria-label="${zh?'放大檢視':'Perbesar'}"`:''} aria-controls="share-preview-frame" aria-expanded="false">${uiIcon('search',16)}<span>${zh?'放大檢視':'Perbesar'}</span></button>
      </div></div>
      <div class="share-preview-frame is-${formatOf()}" id="share-preview-frame" aria-busy="true" tabindex="0" role="region" aria-label="${zh?'海報預覽，放大後可滑動':'Pratinjau poster. Geser setelah memperbesar.'}">
        <div class="share-placeholder">${studioIcon('calendar',34)}<span>${zh?'正在製作班表…':'Menyiapkan jadwal…'}</span></div>
      </div>
      ${style==='real'?`<div class="x-lightbar" role="group" aria-label="${zh?'實景的光線':'Cahaya foto'}">${LIGHTS.map(q=>`<button type="button" onclick="MyShiftShare.changeLight('${q[0]}')" aria-pressed="${lightOf()===q[0]}">${window.UI3D?UI3D.icon(q[3],24):''}<span>${zh?q[1]:q[2]}</span></button>`).join('')}</div>`:''}
      <div class="poster-note">
        <p class="share-content-note">${studioIcon('shield',16)}<span>${formatOf()==='wall'?(zh?'桌布只放班別與節日，不放請假、備註和人數'+(place?'。':'；上方留給時鐘。'):'Hanya shift dan hari libur; tanpa cuti, memo, atau jumlah rekan.'):(zh?'含個人假別與事項，同事只顯示匿名請假人數。':'Cuti dan agenda Anda terlihat. Rekan hanya dihitung tanpa nama.')}${place?(zh?`背景是${esc(place)}，看得出你在哪一帶。`:` Latar: ${esc(place)}; daerah Anda bisa ditebak.`):''}</span></p>
        ${window.MyShiftCal?`<button type="button" class="share-ical" data-ical-open>${studioIcon('calendar',18)}<span>${zh?'放進手機行事曆，上班前會提醒':'Masukkan ke kalender HP dengan pengingat'}</span>${uiIcon('chevron',15)}</button>`:''}
        <p id="share-status" class="share-status" role="status" aria-live="polite"></p>
      </div>
      <div class="share-actions"><button data-a="shareSave" disabled>${uiIcon('download',19)}${zh?'儲存圖片':'Simpan gambar'}</button><button class="share-primary" data-a="shareSend" disabled>${uiIcon('share',19)}${zh?'分享圖片':'Bagikan gambar'}</button></div>
    </section></div>`;
  }
  function setStatus(message,error=false){const el=document.getElementById('share-status');if(el){el.textContent=message;el.classList.toggle('is-error',error)}}
  function controls(ready){document.querySelectorAll('.share-actions button,#share-zoom').forEach(el=>{el.disabled=!ready||busy})}
  async function afterRender(){
    const frame=document.getElementById('share-preview-frame');
    if(!S.showShare||!frame){if(active){revoke();active=null}return}
    if(!active||active.owner!==owner()){revoke();active=null;S.showShare=false;render();return}
    const language=lang==='zh'?'zh':'id';if(active.model.language!==language)active.model=buildModel(active.y,active.m);
    const style=Object.hasOwn(themes,S.shareStyle)?S.shareStyle:'jade',fmt=formatOf(),key=`${active.y}-${active.m}|${fmt}|${style}|${style==='real'?lightOf()+(MyShiftVista.now&&MyShiftVista.now()||{}).name:''}|${language}|${active.owner}`;
    if(readyKey===key&&readyFile&&imageUrl){mount(frame);controls(true);return}
    if(drawingKey===key)return;
    const token=++job;drawingKey=key;readyFile=null;readyKey='';controls(false);frame.setAttribute('aria-busy','true');
    setStatus(lang==='zh'?'正在製作班表…':'Menyiapkan jadwal…');
    try{
      const cv=await(fmt==='wall'?renderWall:renderCanvas)(active.model,style),photo=cv.getAttribute('data-share-photo')==='1',blob=await new Promise(resolve=>cv.toBlob(resolve,photo?'image/jpeg':'image/png',.94));
      if(token!==job||!S.showShare||active?.owner!==owner())return;
      if(!blob)throw Error(lang==='zh'?'無法產生班表圖片':'Gagal membuat gambar');readySize=[cv.width,cv.height];
      if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=URL.createObjectURL(blob);
      readyFile=new File([blob],`shift-${active.y}-${String(active.m).padStart(2,'0')}-${fmt==='wall'?'wallpaper-':''}${style}.${photo?'jpg':'png'}`,{type:photo?'image/jpeg':'image/png'});readyKey=key;drawingKey='';
      const current=document.getElementById('share-preview-frame');if(current)mount(current);controls(true);setStatus('');
    }catch(error){if(token!==job)return;drawingKey='';const current=document.getElementById('share-preview-frame');if(current){current.setAttribute('aria-busy','false');current.querySelector('.share-placeholder span')?.replaceChildren(document.createTextNode(lang==='zh'?'圖片製作失敗，可重試':'Gambar gagal dibuat. Coba lagi.'))}setStatus((lang==='zh'?'製作失敗：':'Gagal: ')+(error.message||''),true);controls(false)}
  }
  function mount(frame){
    frame.setAttribute('aria-busy','false');frame.dataset.shareStyle=S.shareStyle;frame.dataset.format=formatOf();let img=frame.querySelector('img');
    if(!img){img=document.createElement('img');img.alt=lang==='zh'?'4K 月份班表，包含班別、請假人數及月曆標示':'Kalender 4K, shift, jumlah cuti dan tanda agenda';img.draggable=false;const stand=document.createElement('figure');stand.className='x-print';stand.append(img);frame.replaceChildren(stand)}
    const stand=img.closest('.x-print');if(stand){const wall=formatOf()==='wall';stand.classList.toggle('phone',wall);if(readySize)stand.style.setProperty('--ar',(readySize[0]/readySize[1]).toFixed(5));let clock=stand.querySelector('.x-lock');
      if(wall&&!clock){const n=new Date();clock=document.createElement('div');clock.className='x-lock';clock.setAttribute('aria-hidden','true');clock.innerHTML=`<b>${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}</b><small>${lang==='zh'?`${n.getMonth()+1}月${n.getDate()}日`:`${n.getDate()}/${n.getMonth()+1}`}</small>`;stand.append(clock)}else if(!wall&&clock)clock.remove();
      if(!frame.dataset.tilt){frame.dataset.tilt='1';let from=null;const rest=()=>{if(from){from=null;frame.classList.remove('is-held');for(const k of['--rx','--ry','--mx'])frame.style.removeProperty(k)}};
        frame.addEventListener('pointerdown',e=>{if(!frame.classList.contains('is-zoomed'))from=[e.clientX,e.clientY]});frame.addEventListener('pointermove',e=>{if(!from||!frame.style)return;const dx=e.clientX-from[0],dy=e.clientY-from[1];if(Math.hypot(dx,dy)<6&&!frame.classList.contains('is-held'))return;frame.classList.add('is-held');frame.style.setProperty('--ry',Math.max(-32,Math.min(32,dx*.22))+'deg');frame.style.setProperty('--rx',Math.max(-20,Math.min(20,-dy*.16))+'deg');frame.style.setProperty('--mx',Math.max(0,Math.min(100,50+dx*.4))+'%')});
        for(const k of['pointerup','pointercancel','pointerleave'])frame.addEventListener(k,rest)}}
    if(img.src!==imageUrl)img.src=imageUrl;
    img.onclick=e=>{if(!frame.classList.contains('is-zoomed')&&!frame.classList.contains('is-held'))zoom(e)};

  }
  function changeFormat(fmt){S.shareFormat=fmt==='wall'?'wall':'poster';busy=false;render()}
  async function changePlace(){const b=document.querySelector('#mr .x-other');if(b)b.disabled=true;revoke();try{await MyShiftVista.step(1)}catch(e){}if(S.showShare)render()}
  function changeLight(k){S.shareLight=k;busy=false;render()}
  function changeStyle(style){if(!Object.hasOwn(themes,style))return;S.shareStyle=style;busy=false;render()}
  function zoom(pointer){
    const frame=document.getElementById('share-preview-frame'),button=document.getElementById('share-zoom');
    const img=frame?.querySelector('img');
    if(!img||!button||button.disabled)return;
    const box=img.getBoundingClientRect(),on=frame.classList.toggle('is-zoomed');
    button.setAttribute('aria-expanded',String(on));
    const span=button.querySelector('span');
    if(span)span.textContent=lang==='zh'?(on?'顯示整張':'放大檢視'):(on?'Seluruhnya':'Perbesar');
    // Keep the tapped date under the thumb when zooming. The toolbar opens at top left.
    if(on&&pointer&&box.width&&box.height&&img.naturalWidth&&img.naturalHeight){
      const fit=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight);
      const x=.5+(pointer.clientX-box.left-box.width/2)/(img.naturalWidth*fit);
      const y=.5+(pointer.clientY-box.top-box.height/2)/(img.naturalHeight*fit);
      frame.scrollLeft=x*img.offsetWidth-frame.clientWidth/2;
      frame.scrollTop=y*img.offsetHeight-frame.clientHeight/2;
    }else{frame.scrollLeft=frame.scrollTop=0}
  }
  function save(){
    if(!readyFile||!imageUrl||busy||active?.owner!==owner())return;
    const downloadUrl=URL.createObjectURL(readyFile),link=document.createElement('a');link.href=downloadUrl;link.download=readyFile.name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(downloadUrl),30000);
    setStatus(lang==='zh'?'已送出下載請求，可在瀏覽器的下載紀錄查看。':'Unduhan dimulai. Periksa daftar unduhan browser.');
  }
  async function send(){
    if(!readyFile||busy||active?.owner!==owner())return;
    const file=readyFile,token=job;let supported=false;
    try{supported=!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
    if(!supported){save();return}
    busy=true;controls(false);setStatus('');
    // File is prepared before this click, preserving native share's user activation.
    try{await navigator.share({title:lang==='zh'?'我的班表':'Jadwal Saya',files:[file]});if(token===job)setStatus(lang==='zh'?'已完成系統分享操作。':'Berbagi selesai.')}
    catch(error){if(token===job&&error.name!=='AbortError')setStatus(lang==='zh'?'系統分享未開啟，請改用「儲存圖片」或再次嘗試。':'Berbagi tidak terbuka. Simpan gambar atau coba lagi.',true)}
    finally{if(token===job){busy=false;controls(!!readyFile)}}
  }
  return{buildModel,canvas,renderCanvas,renderWall,changeFormat,textLines,open,restore,refresh,html,afterRender,changeStyle,changeLight,changePlace,zoom,save,send};
})();
