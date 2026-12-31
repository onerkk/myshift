/* 管理後台的真實物件（v486），取代原本的人偶沙盤。
   安全帽：同一頂帽子用同一組燈光算兩次（scripts/admin/helmet.py），一張只有塑膠本身的明暗、一張只有反光和帽帶；單位的顏色乘上去、再把反光加回來，任何顏色都像真的塑膠。
   架子：鋼板的紋路取自掃描（scripts/admin/build.py）。輪班轉盤：一天一齒的鋼齒輪，光不跟著轉。 */
(function(root){
'use strict';
const TONE={'早':'#3fd08f','中':'#f5a83c','晚':'#8d7bff','休':'#8ea6bd'},V='486';
if(typeof document==='undefined'||!document.createElement)return;
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ── 安全帽 ── */
const want=new Set(),made=new Set();let D=null,K=null,css=null;
const load=n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='../images/admin/'+n+'.webp?v='+V});
Promise.all([load('hat-d'),load('hat-k')]).then(a=>{[D,K]=a;want.forEach(tint)}).catch(()=>{}); // 載不到就留著姓名的第一個字
function tint(c){
  if(made.has(c)||!D||!/^#[0-9a-f]{6}$/i.test(c))return;made.add(c);
  const cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=D.naturalWidth;cv.height=D.naturalHeight;const w=cv.width,h=cv.height;
  x.drawImage(D,0,0);x.globalCompositeOperation='multiply';x.fillStyle=c;x.fillRect(0,0,w,h);x.globalCompositeOperation='destination-in';x.drawImage(D,0,0);x.globalCompositeOperation='lighter';x.drawImage(K,0,0);x.globalCompositeOperation='destination-in';x.drawImage(D,0,0);
  cv.toBlob(b=>{if(!b)return;if(!css){css=document.createElement('style');document.head.append(css)}css.append(`.hat[data-c="${c}"]{background-image:url(${URL.createObjectURL(b)})}`);document.documentElement.classList.add('hats')},'image/png');
}
const hat=c=>{want.add(c);tint(c);return c};

/* 換日期時，帽子從原來的架子飛到新的架子；新出現的從上面放下來 */
function shuffle(draw){
  const at=()=>[...document.querySelectorAll('.hk[data-id]')],old=new Map(),near=r=>r.bottom>-160&&r.top<innerHeight+160;
  for(const e of at())if(!e.classList.contains('off'))old.set(e.dataset.id,e.getBoundingClientRect());
  draw();if(calm()||!Element.prototype.animate)return;let i=0;
  for(const e of at()){const h=e.querySelector('.hat');if(!h||e.classList.contains('off'))continue;const r=e.getBoundingClientRect(),o=old.get(e.dataset.id);if(!near(r)&&!(o&&near(o)))continue;
    if(!o){h.animate([{opacity:0,transform:'translateY(-44px)'},{opacity:1,transform:'translateY(0) scale(1.05,.94)',offset:.7},{transform:'none'}],{duration:440,delay:Math.min(300,i++*24),easing:'cubic-bezier(.4,0,.5,1)',fill:'backwards'});continue}
    const dx=o.left-r.left,dy=o.top-r.top,far=Math.hypot(dx,dy);if(far<3)continue;h.classList.add('fly');
    h.animate([{transform:`translate(${dx}px,${dy}px)`,easing:'cubic-bezier(.3,.1,.6,1)'},{transform:`translate(${dx*.48}px,${dy*.48-clamp(26+far*.16,30,86)}px) rotate(${dx>0?-10:10}deg)`,offset:.5,easing:'cubic-bezier(.4,0,.6,1)'},{transform:'translate(0,0) scale(1.05,.94)',offset:.9},{transform:'none'}],{duration:clamp(460+far*.8,460,980),delay:i++*26%260,fill:'backwards'}).onfinish=()=>h.classList.remove('fly')}
}

/* ── 輪班轉盤 ── 手指沿著圈轉，每一天有一個卡榫；正上方的指針就是「現在看的那天」 */
let W=null;const TAU=Math.PI*2;
function ring(host,cycle,opt){
  const n=cycle.length;let cv=host.querySelector('canvas');if(!cv){cv=document.createElement('canvas');cv.className='gear';cv.setAttribute('aria-hidden','true');host.prepend(cv)}
  const s=W={key:opt.key,a:W&&W.key===opt.key?W.a:0,v:0,to:null,held:false,f:-2,born:performance.now(),raf:0,last:0};
  const seg=n?TAU/n:TAU,snap=a=>Math.round(a/seg)*seg;
  s.front=()=>{if(!n)return-1;const i=Math.round(-s.a/seg)%n;return i<0?i+n:i};
  s.turn=i=>{const d=((-i*seg-s.a+Math.PI)%TAU+TAU)%TAU-Math.PI;s.v=0;s.to=s.a+d;if(calm()){s.a=s.to;s.to=null}wake()};
  function step(t){
    s.raf=0;if(W!==s||!cv.isConnected)return;const dt=Math.min(.05,(t-(s.last||t))/1000);s.last=t;let live=s.held||t-s.born<620;
    if(!s.held){if(s.to!==null){const d=s.to-s.a;if(Math.abs(d)<.0015){s.a=s.to;s.to=null}else{s.a+=d*Math.min(1,dt*9);live=true}}else if(Math.abs(s.v)>.25){s.a+=s.v*dt;s.v*=Math.exp(-dt*2.4);live=true}else if(n&&Math.abs(snap(s.a)-s.a)>.0015){s.v=0;s.to=snap(s.a);live=true}}
    const f=s.front();if(f!==s.f){if(s.f!==-2&&s.touched&&navigator.vibrate)try{navigator.vibrate(5)}catch(e){}s.f=f;opt.front&&opt.front(f)}
    paint(t);if(live)wake();else s.last=0;
  }
  const wake=s.wake=()=>{if(!s.raf&&W===s)s.raf=requestAnimationFrame(step)};
  function paint(t){
    const r=host.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),w=r.width,h=r.height;if(w<40||h<40)return;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    const c=cv.getContext('2d'),R=Math.min(w,h-14)/2-5,cx=w/2,cy=h/2+7,T=n<1?16:n<7?n*2:n>28?28:n,th=R*.10,Rb=R-th,Rs=Rb*.925,Ri=R*.47,k=calm()?1:clamp((t-s.born)/600,0,1),e=1-Math.pow(1-k,3);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    const steel=(turn,x=cx,y=cy)=>{const g=c.createConicGradient(turn,x,y);[[0,'#f1f5f8'],[.07,'#a5afb9'],[.17,'#5b656f'],[.27,'#c6cfd7'],[.36,'#7d8791'],[.47,'#e4e9ee'],[.56,'#6b757f'],[.68,'#525c66'],[.79,'#b9c2cb'],[.9,'#717b85'],[1,'#f1f5f8']].forEach(q=>g.addColorStop(...q));return g};
    // 齒輪本體：形狀跟著轉，光留在原地
    c.save();c.shadowColor='rgba(0,4,10,.7)';c.shadowBlur=22;c.shadowOffsetY=12;c.beginPath();for(let i=0;i<T;i++){const m=s.a+i*TAU/T-Math.PI/2,q=TAU/T;[[-.5,Rb],[-.29,Rb],[-.20,R],[.20,R],[.29,Rb]].forEach(([u,ra],j)=>{const an=m+u*q;c[i===0&&j===0?'moveTo':'lineTo'](cx+Math.cos(an)*ra,cy+Math.sin(an)*ra)})}c.closePath();c.lineJoin='round';c.fillStyle=steel(-2.2);c.fill();c.restore();
    const rim=c.createLinearGradient(cx-R,cy-R,cx+R,cy+R);rim.addColorStop(0,'rgba(255,255,255,.95)');rim.addColorStop(.5,'rgba(255,255,255,.18)');rim.addColorStop(1,'rgba(6,12,20,.75)');c.lineWidth=1.4;c.strokeStyle=rim;c.stroke();
    // 鋼圈內緣往下凹
    const lip=c.createLinearGradient(cx-R,cy-R,cx+R,cy+R);lip.addColorStop(0,'rgba(4,9,16,.85)');lip.addColorStop(.55,'rgba(120,132,144,.5)');lip.addColorStop(1,'rgba(255,255,255,.85)');c.beginPath();c.arc(cx,cy,Rs+1.5,0,TAU);c.fillStyle='#0b1016';c.fill();c.lineWidth=2;c.strokeStyle=lip;c.stroke();
    // 每一天一塊琺瑯
    const f=s.front(),gap=n>30?.006:.012;for(let i=0;i<n;i++){const m=s.a+i*seg-Math.PI/2,on=i===f,col=TONE[cycle[i]]||'#8293a6',show=clamp(e*n*1.15-i*.95,0,1);if(!show)continue;c.beginPath();c.arc(cx,cy,Rs-1,m-seg/2+gap,m+seg/2-gap);c.arc(cx,cy,Ri+4,m+seg/2-gap*1.7,m-seg/2+gap*1.7,true);c.closePath();const g=c.createRadialGradient(cx,cy,Ri,cx,cy,Rs);g.addColorStop(0,col);g.addColorStop(1,col);c.globalAlpha=show;c.fillStyle=g;c.fill();const sh=c.createRadialGradient(cx,cy,Ri,cx,cy,Rs);sh.addColorStop(0,'rgba(4,10,18,.62)');sh.addColorStop(.3,'rgba(4,10,18,.36)');sh.addColorStop(.82,'rgba(4,10,18,.30)');sh.addColorStop(1,'rgba(4,10,18,.62)');c.fillStyle=sh;c.fill();if(!on){c.fillStyle='rgba(4,10,18,.26)';c.fill()}else{c.lineWidth=2;c.strokeStyle='rgba(255,255,255,.92)';c.stroke()}
      const mid=(Rs+Ri)/2,arcw=mid*seg,fs=Math.min((Rs-Ri)*.40,arcw*.66,26);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,6,14,.8)';c.shadowBlur=4;if(fs>9){c.font=`700 ${fs}px "MS Serif TC","Noto Serif TC",serif`;c.fillText(cycle[i],cx+Math.cos(m)*(mid-(fs>15?4:0)),cy+Math.sin(m)*(mid-(fs>15?4:0)))}if(arcw>24&&Rs-Ri>54){c.font='600 11px "MS Num",system-ui,sans-serif';c.fillText(i+1,cx+Math.cos(m)*(Rs-11),cy+Math.sin(m)*(Rs-11))}c.shadowBlur=0;c.globalAlpha=1}
    // 琺瑯上的反光也留在原地
    c.save();c.beginPath();c.arc(cx,cy,Rs-1,0,TAU);c.arc(cx,cy,Ri+4,0,TAU,true);c.clip();const gl=c.createLinearGradient(0,cy-Rs,0,cy+Rs);gl.addColorStop(0,'rgba(255,255,255,.34)');gl.addColorStop(.34,'rgba(255,255,255,.07)');gl.addColorStop(.5,'rgba(255,255,255,0)');gl.addColorStop(.86,'rgba(255,255,255,0)');gl.addColorStop(1,'rgba(255,255,255,.12)');c.fillStyle=gl;c.fillRect(0,0,w,h);c.restore();
    // 中間的錶面
    c.beginPath();c.arc(cx,cy,Ri+4,0,TAU);c.fillStyle=steel(1.1);c.fill();const hb=c.createRadialGradient(cx-Ri*.3,cy-Ri*.5,Ri*.1,cx,cy,Ri);hb.addColorStop(0,'#333d48');hb.addColorStop(1,'#10161d');c.beginPath();c.arc(cx,cy,Ri-1.5,0,TAU);c.fillStyle=hb;c.fill();c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.6)';c.stroke();
    // 指針
    c.save();c.shadowColor='rgba(0,4,10,.65)';c.shadowBlur=6;c.shadowOffsetY=3;const py=cy-R-9,ph=th+17;c.beginPath();c.moveTo(cx-10,py);c.quadraticCurveTo(cx,py-5,cx+10,py);c.lineTo(cx+1.6,py+ph);c.quadraticCurveTo(cx,py+ph+3,cx-1.6,py+ph);c.closePath();const pg=c.createLinearGradient(cx-10,0,cx+10,0);pg.addColorStop(0,'#ffb45e');pg.addColorStop(.45,'#f07a1c');pg.addColorStop(1,'#a8470a');c.fillStyle=pg;c.fill();c.restore();c.beginPath();c.arc(cx,py+5,2.6,0,TAU);c.fillStyle='#ffe2bd';c.fill();
  }
  let p=null;const ang=q=>{const r=cv.getBoundingClientRect();return Math.atan2(q.clientY-r.top-r.height/2-7,q.clientX-r.left-r.width/2)},dlt=(a,b)=>((a-b+Math.PI)%TAU+TAU)%TAU-Math.PI;
  cv.onpointerdown=q=>{if(!n)return;s.touched=true;s.held=true;s.to=null;s.v=0;p={id:q.pointerId,a:ang(q),x:q.clientX,y:q.clientY,t:q.timeStamp,moved:false};try{cv.setPointerCapture(q.pointerId)}catch(e){}wake()};
  cv.onpointermove=q=>{if(!p||q.pointerId!==p.id)return;const a=ang(q),d=dlt(a,p.a),dt=Math.max(1,q.timeStamp-p.t)/1000;if(Math.hypot(q.clientX-p.x,q.clientY-p.y)>7)p.moved=true;s.a+=d;s.v=s.v*.55+clamp(d/dt,-11,11)*.45;p.a=a;p.t=q.timeStamp;wake()};
  const up=q=>{if(!p||q.pointerId!==p.id)return;const g=p;p=null;s.held=false;if(q.timeStamp-g.t>90)s.v=0;if(!g.moved&&q.type==='pointerup'){const r=cv.getBoundingClientRect(),dx=q.clientX-r.left-r.width/2,dy=q.clientY-r.top-r.height/2-7,m=Math.hypot(dx,dy),R=Math.min(r.width,r.height-14)/2-5;s.v=0;if(m<R+6&&m>R*.47)s.turn(((Math.round((Math.atan2(dy,dx)+Math.PI/2-s.a)/seg)%n)+n)%n)}wake()};cv.onpointerup=cv.onpointercancel=up;
  if(root.ResizeObserver&&!host._ro){host._ro=new ResizeObserver(()=>W&&W.wake&&W.wake());host._ro.observe(host)}
  if(document.fonts&&document.fonts.load)document.fonts.load('700 20px "MS Serif TC"','早中晚休').then(()=>wake()).catch(()=>{});
  wake();return s;
}
root.AdminStage={ok:true,calm,hat,shuffle,unmount(){W=null},wake(){W&&W.wake&&W.wake()}};
root.AdminScenes={TONE,ring,get ring3(){return W}};
})(typeof window!=='undefined'?window:globalThis);
