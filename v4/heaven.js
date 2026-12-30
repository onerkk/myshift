/* 真實夜空（v469）：此刻、在你這裡、往那個方向看，天上真的有哪些星。
   恆星：HYG 星表（依巴谷衛星＋耶魯亮星表，4.75 等以上 1,203 顆），位置補上歲差。行星與月亮：Schlyter 簡化軌道根數＋主要攝動，誤差約 0.1 度以內，拿 astropy 核對過（tests/heaven.test.cjs）。
   方位：全景以「你 → 那個景點」的方向為正前方。只在這裡計算，不送出任何資料。星圖檔 images/scene/stars.json 由 scripts/scene/README.md 記載的步驟產生。 */
(function(root){
'use strict';
const V='472',R=Math.PI/180,sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),tan=x=>Math.tan(x*R),at2=(y,x)=>Math.atan2(y,x)/R,asin=x=>Math.asin(Math.max(-1,Math.min(1,x)))/R,rev=x=>(x%360+360)%360;
const jd=ms=>ms/864e5+2440587.5,sidereal=(ms,lon)=>rev(280.46061837+360.98564736629*(jd(ms)-2451545)+lon);
/* 赤道座標 → 地平座標：方位（北 0、東 90）與仰角 */
function horizon(ra,dec,lat,lst){const H=lst-ra,el=asin(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(H));return{az:rev(at2(-cos(dec)*sin(H),sin(dec)*cos(lat)-cos(dec)*cos(H)*sin(lat))),el,H}}
const refract=el=>el>-1.2?el+1.02/tan(el+10.3/(el+5.11))/60:el;
/* 軌道根數：升交點、傾角、近日點、半長軸、離心率、平近點角（隨天數 d 線性變化） */
const ORB={mercury:[48.3313,3.24587e-5,7.0047,5e-8,29.1241,1.01444e-5,.387098,.205635,5.59e-10,168.6562,4.0923344368],venus:[76.6799,2.4659e-5,3.3946,2.75e-8,54.891,1.38374e-5,.72333,.006773,-1.302e-9,48.0052,1.6021302244],mars:[49.5574,2.11081e-5,1.8497,-1.78e-8,286.5016,2.92961e-5,1.523688,.093405,2.516e-9,18.6021,.5240207766],jupiter:[100.4542,2.76854e-5,1.303,-1.557e-7,273.8777,1.64505e-5,5.20256,.048498,4.469e-9,19.895,.0830853001],saturn:[113.6634,2.3898e-5,2.4886,-1.081e-7,339.3939,2.97661e-5,9.55475,.055546,-9.499e-9,316.967,.0334442282]};
const kepler=(M,e)=>{let E=M+e/R*sin(M)*(1+e*cos(M));for(let i=0;i<6;i++){const d=(E-e/R*sin(E)-M)/(1-e*cos(E));E-=d;if(Math.abs(d)<1e-6)break}return E};
function sun(d){const w=282.9404+4.70935e-5*d,e=.016709-1.151e-9*d,M=rev(356.047+.9856002585*d),E=kepler(M,e),x=cos(E)-e,y=Math.sqrt(1-e*e)*sin(E),r=Math.hypot(x,y),lon=rev(at2(y,x)+w);return{lon,r,x:r*cos(lon),y:r*sin(lon),M,L:rev(M+w)}}
const equator=(x,y,z,d)=>{const o=23.4393-3.563e-7*d,Y=y*cos(o)-z*sin(o),Z=y*sin(o)+z*cos(o);return{ra:rev(at2(Y,x)),dec:at2(Z,Math.hypot(x,Y)),r:Math.hypot(x,Y,Z)}};
function planet(k,d,S){
  const o=ORB[k],N=o[0]+o[1]*d,i=o[2]+o[3]*d,w=o[4]+o[5]*d,a=o[6],e=o[7]+o[8]*d,M=rev(o[9]+o[10]*d),E=kepler(M,e),xv=a*(cos(E)-e),yv=a*Math.sqrt(1-e*e)*sin(E),v=at2(yv,xv);let r=Math.hypot(xv,yv);
  let x=r*(cos(N)*cos(v+w)-sin(N)*sin(v+w)*cos(i)),y=r*(sin(N)*cos(v+w)+cos(N)*sin(v+w)*cos(i)),z=r*sin(v+w)*sin(i),lon=at2(y,x),lat=at2(z,Math.hypot(x,y));
  if(k==='jupiter'||k==='saturn'){const J=rev(19.895+.0830853001*d),T=rev(316.967+.0334442282*d);
    if(k==='jupiter')lon+=-.332*sin(2*J-5*T-67.6)-.056*sin(2*J-2*T+21)+.042*sin(3*J-5*T+21)-.036*sin(J-2*T)+.022*cos(J-T)+.023*sin(2*J-3*T+52)-.016*sin(J-5*T-69);
    else{lon+=.812*sin(2*J-5*T-67.6)-.229*cos(2*J-4*T-2)+.119*sin(J-2*T-3)+.046*sin(2*J-6*T-69)+.014*sin(J-3*T+32);lat+=-.02*cos(2*J-4*T-2)+.018*sin(2*J-6*T-49)}
    x=r*cos(lon)*cos(lat);y=r*sin(lon)*cos(lat);z=r*sin(lat)}
  const q=equator(x+S.x,y+S.y,z,d),R0=S.r,FV=Math.acos(Math.max(-1,Math.min(1,(r*r+q.r*q.r-R0*R0)/(2*r*q.r))))/R;
  q.mag={mercury:-.36+.027*FV+2.2e-13*FV**6,venus:-4.34+.013*FV+4.2e-7*FV**3,mars:-1.51+.016*FV,jupiter:-9.25+.014*FV,saturn:-8.75+.044*FV}[k]+5*Math.log10(r*q.r);return q;
}
function moon(d,S){
  const N=rev(125.1228-.0529538083*d),i=5.1454,w=rev(318.0634+.1643573223*d),a=60.2666,e=.0549,M=rev(115.3654+13.0649929509*d),E=kepler(M,e),xv=a*(cos(E)-e),yv=a*Math.sqrt(1-e*e)*sin(E),v=at2(yv,xv);let r=Math.hypot(xv,yv);
  const x=r*(cos(N)*cos(v+w)-sin(N)*sin(v+w)*cos(i)),y=r*(sin(N)*cos(v+w)+cos(N)*sin(v+w)*cos(i)),z=r*sin(v+w)*sin(i);let lon=at2(y,x),lat=at2(z,Math.hypot(x,y));
  const L=rev(N+w+M),D=rev(L-S.L),F=rev(L-N),Ms=S.M;
  lon+=-1.274*sin(M-2*D)+.658*sin(2*D)-.186*sin(Ms)-.059*sin(2*M-2*D)-.057*sin(M-2*D+Ms)+.053*sin(M+2*D)+.046*sin(2*D-Ms)+.041*sin(M-Ms)-.035*sin(D)-.031*sin(M+Ms)-.015*sin(2*F-2*D)+.011*sin(M-4*D);
  lat+=-.173*sin(F-2*D)-.055*sin(M-F-2*D)-.046*sin(M+F-2*D)+.033*sin(F+2*D)+.017*sin(2*M+F);r+=-.58*cos(M-2*D)-.46*cos(2*D);
  const q=equator(cos(lon)*cos(lat),sin(lon)*cos(lat),sin(lat),d);q.r=r;q.lon=rev(lon);q.lat=lat;return q;
}
const LABEL={mercury:['水星','Merkurius'],venus:['金星','Venus'],mars:['火星','Mars'],jupiter:['木星','Jupiter'],saturn:['土星','Saturnus']};
function bodies(ms,lat,lon){
  const d=jd(ms)-2451543.5,S=sun(d),lst=sidereal(ms,lon),out=[];
  for(const k in ORB){const q=planet(k,d,S),h=horizon(q.ra,q.dec,lat,lst);out.push({k,zh:LABEL[k][0],id:LABEL[k][1],az:h.az,el:refract(h.el),mag:q.mag,ra:q.ra,dec:q.dec})}
  const m=moon(d,S),h=horizon(m.ra,m.dec,lat,lst),el=h.el-asin(cos(h.el)/m.r),sq=equator(S.x,S.y,0,d); // 月亮近，要扣掉視差
  const elong=Math.acos(Math.max(-1,Math.min(1,cos(S.lon-m.lon)*cos(m.lat))))/R,lit=(1-cos(elong))/2,limb=at2(cos(sq.dec)*sin(sq.ra-m.ra),sin(sq.dec)*cos(m.dec)-cos(sq.dec)*sin(m.dec)*cos(sq.ra-m.ra)),par=at2(sin(h.H),tan(lat)*cos(m.dec)-sin(m.dec)*cos(h.H));
  return{list:out,moon:{az:h.az,el:refract(el),lit,elong,waxing:rev(m.lon-S.lon)<180,limb:rev(limb-par),up:-par,size:2*asin(.2725/(m.r-sin(h.el))),ra:m.ra,dec:m.dec},sun:(()=>{const g=horizon(sq.ra,sq.dec,lat,lst);return{az:g.az,el:refract(g.el)}})()};
}
/* ── 星表 ── */
let S=null,job=null,last=null;
function unpack(j){const b=typeof atob==='function'?Uint8Array.from(atob(j.d),c=>c.charCodeAt(0)):Uint8Array.from(Buffer.from(j.d,'base64')),v=new DataView(b.buffer,b.byteOffset),ra=new Float32Array(j.n),dec=new Float32Array(j.n),mag=new Float32Array(j.n),ci=new Float32Array(j.n),yr=26.5;
  for(let i=0;i<j.n;i++){const a=v.getUint16(i*6,true)/65535*360,d=v.getUint16(i*6+2,true)/65535*180-90;ra[i]=a+yr*(3.075+1.336*sin(a)*tan(Math.max(-88,Math.min(88,d))))/240;dec[i]=d+yr*20.04*cos(a)/3600;mag[i]=v.getUint8(i*6+4)/30-2;ci[i]=v.getUint8(i*6+5)/100-.4}
  return{n:j.n,ra,dec,mag,ci,names:j.names,con:j.con}}
const ready=()=>S?Promise.resolve(S):job||(job=fetch('images/scene/stars.json?v='+V).then(r=>{if(!r.ok)throw Error('stars '+r.status);return r.json()}).then(j=>S=unpack(j)).catch(e=>{job=null;return null}));
/* 此刻看得到的：地平線以上的星（方位、仰角、星等、顏色），每 12 秒重算一次；天空一秒只轉 0.004 度 */
function sky(ms,lat,lon){
  if(!S){ready();return null}if(last&&Math.abs(ms-last.ms)<12000&&last.lat===lat&&last.lon===lon)return last;
  const lst=sidereal(ms,lon),a=new Float32Array(S.n*4);let n=0;const at=new Int16Array(S.n).fill(-1);
  for(let i=0;i<S.n;i++){const h=horizon(S.ra[i],S.dec[i],lat,lst);if(h.el<-.5)continue;at[i]=n;a[n*4]=h.az;a[n*4+1]=refract(h.el);a[n*4+2]=S.mag[i];a[n*4+3]=S.ci[i];n++}
  const b=bodies(ms,lat,lon),names=S.names.filter(q=>at[q[0]]>=0).map(q=>({zh:q[1],id:q[2],az:a[at[q[0]]*4],el:a[at[q[0]]*4+1],mag:a[at[q[0]]*4+2]}));
  return last={ms,lat,lon,key:Math.round(ms/12000)+'|'+lat+'|'+lon,n,data:a.subarray(0,n*4),moon:b.moon,planets:b.list,names,lst};
}
/* 這段時間裡，每顆星經過正南方的那一刻與當時的仰角（天氣頁 24 小時天空帶用：橫向是時間，直向是仰角） */
function transits(from,to,lat,lon){
  if(!S){ready();return null}const l0=sidereal(from,lon),out=[];for(let i=0;i<S.n;i++){const el=90-lat+S.dec[i];if(el<6||el>90)continue;const ms=from+rev(S.ra[i]-l0)/360.98564736629*864e5;if(ms<=to)out.push({ms,el:refract(el),mag:S.mag[i],ci:S.ci[i]})}
  return out;
}
/* 月亮此刻的樣子：{canvas,el,az,lit}；在地平線下回傳 null */
function face(ms,lat,lon,N){const m=bodies(ms,lat,lon).moon;if(m.el<0)return null;const c=moonFace(m,N);return c?{canvas:c,...m}:{canvas:null,...m}}
/* 月相的名字 */
const PHASE=m=>m.lit<.03?['新月','Bulan baru']:m.lit>.97?['滿月','Purnama']:m.lit>=.45&&m.lit<=.55?(m.waxing?['上弦月','Paruh awal']:['下弦月','Paruh akhir']):m.lit<.45?(m.waxing?['眉月','Sabit awal']:['殘月','Sabit akhir']):m.waxing?['盈凸月','Cembung awal']:['虧凸月','Cembung akhir'];
/* 天氣卡晴朗夜晚的大圖：NASA 月面照片，圓缺和傾斜照那一刻。<real-moon ms lat lon size> 放進頁面就自己畫好 */
const icon=(ms,lat,lon,size)=>{const m=bodies(ms,lat,lon).moon,zh=typeof lang==='undefined'||lang==='zh';return`<real-moon ms="${Math.round(ms)}" lat="${(+lat).toFixed(2)}" lon="${(+lon).toFixed(2)}" size="${size}"><canvas aria-hidden="true"></canvas><small>${PHASE(m)[zh?0:1]} ${Math.round(m.lit*100)}%</small></real-moon>`};
if(typeof customElements!=='undefined'&&typeof HTMLElement!=='undefined'&&!customElements.get('real-moon'))customElements.define('real-moon',class extends HTMLElement{
  connectedCallback(){const at=k=>+this.getAttribute(k),n=Math.round(at('size')*Math.min(3,root.devicePixelRatio||1)),v=this.querySelector('canvas');if(!v||!n)return;const f=moonFace(bodies(at('ms'),at('lat'),at('lon')).moon,Math.min(384,n));
    if(!f){document.addEventListener('myshift:moon',()=>{if(this.isConnected)this.connectedCallback()},{once:true});return}v.width=f.width;v.height=f.height;v.getContext('2d').drawImage(f,0,0)}
});
/* 星座連線（地平座標，度） */
function figures(ms,lat,lon){if(!S)return[];const lst=sidereal(ms,lon);return S.con.map(([zh,id,lines])=>({zh,id,lines:lines.map(l=>{const o=[];for(let i=0;i<l.length;i+=2){const h=horizon(l[i],l[i+1],lat,lst);o.push([h.az,refract(h.el)])}return o})}))}
/* ── 畫成一張貼圖，交給 sky-gl.js 合成：雲會遮住它、景物會擋住它 ── 寬 64 度、高 62 度，中央是景點的方向 */
const BOX={w:64,h:62,el0:-2};let cv=null,cg=null,done='',moonImg=null,moonCv=null,moonKey='';
const tint=c=>{const t=Math.max(-.3,Math.min(1.7,c)),u=(t+.3)/2;return[Math.round(172+83*Math.min(1,u*1.55)),Math.round(200+38*(1-Math.abs(u-.42)*1.5)),Math.round(255-150*Math.max(0,u-.26))]};
function dot(x,y,r,a,c){const g=cg.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.28,`rgba(${c},${a*.82})`);g.addColorStop(.6,`rgba(${c},${a*.17})`);g.addColorStop(1,`rgba(${c},0)`);cg.fillStyle=g;cg.fillRect(x-r,y-r,r*2,r*2)}
/* 月面是 NASA 月球勘測軌道飛行器的影像；亮面、暗面和傾斜角都照此刻的太陽方向算 */
function moonFace(m,N){
  if(!moonImg){moonImg=new Image();moonImg.onload=()=>{done='';if(typeof document!=='undefined'&&document.dispatchEvent)document.dispatchEvent(new Event('myshift:moon'))};moonImg.src='images/scene/moon.webp?v='+V;return null}if(!moonImg.complete||!moonImg.naturalWidth)return null;
  const key=[Math.round(m.elong*4),Math.round(m.limb),Math.round(m.up),N].join();if(key===moonKey)return moonCv;moonKey=key;moonCv=document.createElement('canvas');moonCv.width=moonCv.height=N;const g=moonCv.getContext('2d');
  g.translate(N/2,N/2);g.rotate(-m.up*R);g.drawImage(moonImg,-N/2,-N/2,N,N);const d=g.getImageData(0,0,N,N),q=d.data,sx=-sin(m.elong)*sin(m.limb),sy=sin(m.elong)*cos(m.limb),sz=-cos(m.elong);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const j=(y*N+x)*4;if(!q[j+3])continue;const X=(x+.5)/N*2-1,Y=1-(y+.5)/N*2,Z=Math.sqrt(Math.max(0,1-X*X-Y*Y)),n=X*sx+Y*sy+Z*sz,l=.022+Math.pow(Math.max(0,Math.min(1,(n+.012)*3.2)),.8)*1.28;for(let c=0;c<3;c++)q[j+c]=Math.min(255,q[j+c]*l);q[j+3]*=Math.min(1,.07+l*2.4)} // 沒照到太陽的那一面融進天空，只留一點地球反照
  g.setTransform(1,0,0,1,0,0);g.putImageData(d,0,0);return moonCv;
}
/* o：{ms,lat,lon,head,level}。看得到幾等星取決於高度：越低，空氣越厚、光害越重 */
let drawn=null;
function chart(o){
  // 天空每秒只轉 0.004 度：同一個畫面隔 o.keep 毫秒才重畫、重傳一次，不必每 12 秒
  const same=[Math.round(o.lat*100),Math.round(o.lon*100),Math.round(o.head),o.level,moonImg&&moonImg.complete?1:0].join();if(done&&drawn&&drawn.same===same&&Math.abs(o.ms-drawn.sky.ms)<(o.keep||0))return drawn;
  const k=sky(o.ms,o.lat,o.lon);if(!k||typeof document==='undefined')return null;const px=o.level==='subtle'?15:o.level==='balanced'?19:24,key=[k.key,Math.round(o.head),px,moonImg&&moonImg.complete?1:0].join();
  if(key!==done){
    const W=BOX.w*px,H=BOX.h*px;if(!cv||cv.width!==W){cv=document.createElement('canvas');cv.width=W;cv.height=H;cg=cv.getContext('2d')}cg.globalCompositeOperation='source-over';cg.fillStyle='#000';cg.fillRect(0,0,W,H);cg.globalCompositeOperation='lighter';
    const at=(az,el)=>[(((az-o.head+540)%360)-180+BOX.w/2)*px,(BOX.el0+BOX.h-el)*px],air=el=>.24/(sin(Math.max(.6,el))+.15*Math.pow(Math.max(.6,el)+3.885,-1.253))-.24;
    const put=(az,el,mag,c,big=1)=>{const[x,y]=at(az,el);if(x<-9||x>W+9||el<0||y<-9)return;const m=mag+air(el),a=Math.max(0,Math.min(1,(4.9-m)/2.9));if(a<.03)return;dot(x,y,px*(.105+.062*Math.max(0,3.2-m))*big,Math.pow(a,1.25),c)};
    for(let i=0;i<k.n;i++)put(k.data[i*4],k.data[i*4+1],k.data[i*4+2],tint(k.data[i*4+3]).join());
    const hue={mercury:'235,226,210',venus:'255,252,238',mars:'255,176,120',jupiter:'255,240,214',saturn:'250,226,170'};for(const p of k.planets)put(p.az,p.el,p.mag,hue[p.k],1.08);
    const m=k.moon,[x,y]=at(m.az,m.el),r=m.size*px*.9;if(m.el>-.6&&x>-r&&x<W+r){const f=moonFace(m,Math.max(20,Math.ceil(r*2)));if(f){cg.globalCompositeOperation='source-over';cg.drawImage(f,x-r,y-r,r*2,r*2)}}
    done=key;
  }
  return drawn={canvas:cv,key,w:BOX.w,h:BOX.h,el0:BOX.el0,head:o.head,moon:k.moon,sky:k,same};
}
root.MyShiftHeaven={ready,sky,chart,transits,face,icon,phase:PHASE,tint,figures,bodies,horizon,sidereal,unpack,_load:s=>{S=s;last=null}};
})(typeof window!=='undefined'?window:globalThis);
