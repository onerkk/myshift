/* My Shift 445 — 選天氣地點：立體臺灣地圖。
   點縣市 → 鏡頭飛過去、鄉鎮界線浮出來 → 點鄉鎮就換地點；不用打字，也不用網路搜尋（鄉鎮界線在 images/radar3d/taiwan.json）。
   國外或更細的地名仍走原本的 Open-Meteo 地名搜尋。真正換地點沿用原 chooseWxLocation／useWxGps。
   座標與雷達頁相同：1 單位＝一張 z6 圖磚，原點＝圖磚 (53,27) 中心；x 向東、z 向南、y 向上。沒有 WebGL2 時畫同一份界線的平面圖。 */
(function(root){
'use strict';
const V='441',IMG='images/radar3d/',R={x0:-.296875,z0:-.171875,w:.5,h:.6875},MID={x0:-.5,z0:-.375,w:1,h:1},ORG={x:53.5,y:27.5},FOV=.60,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
const toLL=(x,z)=>[Math.atan(Math.sinh(Math.PI*(1-2*(z+ORG.y)/64)))*180/Math.PI,(x+ORG.x)/64*360-180],toW=(lat,lon)=>{const p=lat*Math.PI/180;return[(lon+180)/360*64-ORG.x,(1-Math.asinh(Math.tan(p))/Math.PI)/2*64-ORG.y]};
const plain=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/台/g,'臺').replace(/\s+/g,'');
/* 離線搜尋：縣市、鄉鎮的中文或羅馬拼音 */
function find(G,q){
  const words=plain(q).replace(/[縣市鄉鎮區]$/,m=>q.trim().length>2?m:''),o=[];if(!G||words.length<1)return o;
  for(const T of G.towns){const c=G.counties[T[2]],full=plain(c[0]+T[0]),zh=plain(T[0]),en=plain(T[1]);let s=0;if(zh===words||en===words)s=4;else if(zh.startsWith(words)||en.startsWith(words))s=3;else if(full.includes(words)||plain(c[0].slice(0,-1)+T[0]).includes(words))s=2; // 「台南鹽水」也找得到
    else if(zh.includes(words))s=1;if(s)o.push([s,T])}
  return o.sort((a,b)=>b[0]-a[0]||b[1][5]-a[1][5]).slice(0,12).map(x=>x[1]);
}
root.MyShiftPlaceMap={find,toLL,toW};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;
let G=null,loading=null;const rings=new Map(),pics={};
const load=()=>loading||(loading=fetch(IMG+'taiwan.json?v='+V).then(r=>{if(!r.ok)throw new Error('map '+r.status);return r.json()}).then(g=>G=g).catch(e=>{loading=null;throw e}));
const img=n=>pics[n]||(pics[n]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{delete pics[n];no(new Error(n))};i.src=IMG+n+'.webp?v='+V}));
function arc(i){const a=G.arcs[i],o=[a[0]/G.k,a[1]/G.k];let x=a[0],y=a[1];for(let k=2;k<a.length;k+=2){x+=a[k];y+=a[k+1];o.push(x/G.k,y/G.k)}return o}
const arcs=[];const arcOf=i=>arcs[i]||(arcs[i]=arc(i));
function ringsOf(T){if(rings.has(T))return rings.get(T);const o=T[6].map(r=>{const p=[];for(const i of r){let a=arcOf(i>=0?i:~i);if(i<0){const b=[];for(let k=a.length-2;k>=0;k-=2)b.push(a[k],a[k+1]);a=b}for(let k=p.length?2:0;k<a.length;k+=2)p.push(a[k],a[k+1])}return p});rings.set(T,o);return o}
function townAt(x,z){const X=x*G.k,Y=z*G.k,near=G.towns.map(T=>[T,(T[3]-X)**2+(T[4]-Y)**2]).sort((a,b)=>a[1]-b[1]).slice(0,60);
  for(const[T]of near){let on=false;for(const r of ringsOf(T))for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];if(yi>z!==yj>z&&x<(xj-xi)*(z-yi)/(yj-yi)+xi)on=!on}if(on)return T}
  return near[0]&&Math.sqrt(near[0][1])/G.k<.02?near[0][0]:null}
const VS=`#version 300 es
layout(location=0) in vec2 a;uniform mat4 uVP;uniform sampler2D uH;uniform float uZ;out vec2 w;out float h;
void main(){w=a;vec2 u=a-vec2(-.5,-.375);h=texture(uH,u).r;h=h*h;gl_Position=uVP*vec4(a.x,h*uZ,a.y,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 w;in float h;out vec4 o;uniform sampler2D uHi,uMid,uH,uLit,uMask;uniform float uDay,uZ,uTime,uSel;uniform vec3 uEye;
void main(){vec2 m=w-vec2(-.5,-.375),q=(w-vec2(-.296875,-.171875))/vec2(.5,.6875);vec3 c=texture(uMid,m).rgb;float b=clamp(min(min(q.x,1.-q.x),min(q.y,1.-q.y))/.04,0.,1.);vec2 dx=dFdx(q),dy=dFdy(q);if(b>0.)c=mix(c,textureGrad(uHi,q,dx,dy).rgb,b);
 float sd=(texture(uH,m).g*255.-128.)/8.,sea=smoothstep(.2,-.5,sd);c=pow(c,vec3(2.2));float e=.0016,hx=texture(uH,m+vec2(e,0.)).r-texture(uH,m-vec2(e,0.)).r,hy=texture(uH,m+vec2(0.,e)).r-texture(uH,m-vec2(0.,e)).r;vec3 N=normalize(vec3(-hx*3.2,1.,-hy*3.2));float li=.62+.62*max(0.,dot(N,normalize(vec3(-.6,.62,-.5))));
 float lm=dot(c,vec3(.21,.72,.07));vec3 day=mix(vec3(lm),c,.86)*li*1.55,ngt=c*vec3(.35,.52,.95)*li*.8+vec3(.004,.010,.024)+pow(texture(uLit,m).r,2.2)*vec3(1.,.58,.2)*1.25;vec3 k=mix(ngt,day,uDay);
 k=mix(k,mix(vec3(.010,.032,.085),vec3(.020,.16,.32),uDay)*(1.+.35*sin(w.x*260.+sin(w.y*190.+uTime*.5)*2.+uTime*.7)*sin(w.y*230.-uTime*.6)*.4),sea*.86);
 k+=smoothstep(-5.,0.,sd)*sea*smoothstep(.6,1.,sin(sd*4.-uTime))*exp(sd*.7)*vec3(.16,.30,.36);
 vec4 s=texture(uMask,(w-vec2(-.5,-.375)));k=mix(k*mix(1.,.42,uSel*(1.-s.r)*(1.-sea)),k,s.r);
 float fog=smoothstep(.40,.56,max(abs(w.x),abs(w.y-.125)));k=mix(k,vec3(.008,.026,.070),fog);o=vec4(pow(max(k,0.),vec3(1./2.2)),1.);}`;
class Map3{
  constructor(host){this.host=host;this.cv=document.createElement('canvas');this.ov=document.createElement('canvas');this.cv.className='x-pm-cv';this.ov.className='x-pm-ov';for(const c of[this.cv,this.ov])c.setAttribute('aria-hidden','true');host.prepend(this.cv,this.ov);this.c=this.ov.getContext('2d');this.home={x:-.052,z:.168,d:1.13,tilt:.62,az:.10};this.cam=Object.assign({},this.home,{d:1.9,tilt:.2,az:-.35});this.county=-1;this.town=null;this.pin=null;this.me=null;this.t0=performance.now();this.raf=0;this.mask=document.createElement('canvas');this.mask.width=this.mask.height=1024;
    const h=new Date().getHours();this.day=h>=6&&h<18?1:0;this.size();this.initGL();this.fly(this.home,900);this.bind()}
  size(){const r=this.host.getBoundingClientRect(),d=Math.min(2.25,root.devicePixelRatio||1);this.w=Math.max(1,r.width);this.h=Math.max(1,r.height);this.dpr=d;for(const c of[this.cv,this.ov]){c.width=Math.round(this.w*d);c.height=Math.round(this.h*d)}}
  async initGL(){
    let gl=null;try{gl=this.cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})}catch(e){}if(!gl)return;
    try{const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('placemap '+gl.getShaderInfoLog(o));return o},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const[H,mid,lit]=await Promise.all([img('height'),img('relief-mid'),img('lights')]);if(this.dead)return;
      const tex=(i,s,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+s);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t};
      const n=220,v=[],id=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)v.push(-.56+i/n*1.1,-.44+j/n*1.1);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;id.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
      const A=gl.createVertexArray();gl.bindVertexArray(A);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(id),gl.STATIC_DRAW);
      tex(mid,0,true);tex(mid,1,true);tex(H,2);tex(lit,3,true);this.maskTex=tex(this.mask,4);this.n=id.length;this.A=A;this.p=p;this.U=k=>gl.getUniformLocation(p,k);this.H=this.field(H);this.gl=gl;this.kick();
      img('relief').then(i=>{if(!this.dead){tex(i,1,true);this.kick()}}).catch(()=>{});
    }catch(e){console.error(e.message)}
  }
  field(i){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,256,256);const d=g.getImageData(0,0,256,256).data;return(x,z)=>{const u=clamp(Math.round((x+.5)*256),0,255),v=clamp(Math.round((z+.375)*256),0,255),h=d[(v*256+u)*4]/255;return h*h}}
  get zs(){return clamp(this.cam.d*.085,.018,.096)}
  matrix(){const c=this.cam,st=Math.sin(c.tilt),ct=Math.cos(c.tilt),sa=Math.sin(c.az),ca=Math.cos(c.az),E=[c.x+c.d*st*sa,c.d*ct,c.z+c.d*st*ca],F=[-st*sa,-ct,-st*ca],Q=[ca,0,-sa],U=[Q[1]*F[2]-Q[2]*F[1],Q[2]*F[0]-Q[0]*F[2],Q[0]*F[1]-Q[1]*F[0]],f=1/Math.tan(FOV/2),as=this.w/this.h,n=c.d*.05,r=c.d*4+2;this.E=E;
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],T=[-dot(Q,E),-dot(U,E),-dot(F,E)],k=(r+n)/(r-n),m=2*r*n/(r-n);this.B={F,Q,U,f,as};
    return this.M=new Float32Array([Q[0]*f/as,U[0]*f,F[0]*k,F[0],Q[1]*f/as,U[1]*f,F[1]*k,F[1],Q[2]*f/as,U[2]*f,F[2]*k,F[2],T[0]*f/as,T[1]*f,T[2]*k-m,T[2]])}
  px(x,z,lift=.0012){const m=this.M,y=(this.H&&this.gl?this.H(x,z)*this.zs:0)+lift,w=m[3]*x+m[7]*y+m[11]*z+m[15];return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5*this.w+.5*this.w,.5*this.h-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5*this.h]}
  ground(px,py){const{F,Q,U,f,as}=this.B,nx=(px/this.w*2-1)*as/f,ny=(1-py/this.h*2)/f,d=[0,1,2].map(i=>F[i]+Q[i]*nx+U[i]*ny);if(d[1]>-.02)return null;let t=-this.E[1]/d[1];for(let i=0;i<3&&this.H&&this.gl;i++)t=(this.H(this.E[0]+d[0]*t,this.E[2]+d[2]*t)*this.zs-this.E[1])/d[1];return[this.E[0]+d[0]*t,this.E[2]+d[2]*t]}
  fly(to,ms=850){this.held=false;const a=Object.assign({},this.cam),b=Object.assign({},a,to);if(calm())ms=0;this.f={a,b,t:performance.now(),ms};this.kick()}
  focus(ci){ // 對準一個縣市：依實際範圍決定鏡頭遠近
    this.county=ci;this.town=null;if(ci<0){this.paint();return this.fly(this.home)}let x0=9,x1=-9,z0=9,z1=-9;for(const T of G.towns)if(T[2]===ci)for(const r of ringsOf(T)){if(r.length<30&&T[5]<3)continue;for(let i=0;i<r.length;i+=2){x0=Math.min(x0,r[i]);x1=Math.max(x1,r[i]);z0=Math.min(z0,r[i+1]);z1=Math.max(z1,r[i+1])}}
    if(G.counties[ci][0]==='高雄市'){x0=Math.max(x0,-.13);z1=Math.min(z1,.45)}if(G.counties[ci][0]==='宜蘭縣')z0=Math.max(z0,-.10);
    this.paint();const h=Math.max(z1-z0,(x1-x0)*this.h/this.w*.98);this.fly({x:(x0+x1)/2,z:(z0+z1)/2+.004,d:clamp(h/2/Math.tan(FOV/2)*1.26,.10,1.3),tilt:.52,az:0})}
  paint(){const g=this.mask.getContext('2d'),P=(x,z)=>[(x+.5)*1024,(z+.375)*1024],fill=(T,c)=>{g.fillStyle=c;g.beginPath();for(const r of ringsOf(T)){for(let i=0;i<r.length;i+=2){const p=P(r[i],r[i+1]);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath()}g.fill('evenodd')};g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,1024,1024);if(this.county>=0)for(const T of G.towns)if(T[2]===this.county)fill(T,'#f00');
    if(this.gl){const l=this.gl;l.activeTexture(l.TEXTURE4);l.bindTexture(l.TEXTURE_2D,this.maskTex);l.texImage2D(l.TEXTURE_2D,0,l.RGBA,l.RGBA,l.UNSIGNED_BYTE,this.mask)}this.kick()}
  bind(){const el=this.ov,ts=new Map();let st=null;const at=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    el.addEventListener('pointerdown',e=>{ts.set(e.pointerId,at(e));try{el.setPointerCapture(e.pointerId)}catch(_){}const p=[...ts.values()];st={p:p[0],cam:Object.assign({},this.cam),d:p[1]?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):0,moved:ts.size>1};this.f=null;this.held=true});
    el.addEventListener('pointermove',e=>{if(!ts.has(e.pointerId)||!st)return;ts.set(e.pointerId,at(e));const p=[...ts.values()];if(p[1]&&st.d){this.cam.d=clamp(st.cam.d*st.d/Math.max(20,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])),.09,1.6);st.moved=true}else{const dx=p[0][0]-st.p[0],dy=p[0][1]-st.p[1];if(!st.moved&&Math.hypot(dx,dy)<9)return;st.moved=true;const k=2*st.cam.d*Math.tan(FOV/2)/this.h,s=Math.sin(st.cam.az),c=Math.cos(st.cam.az),mx=-dx*k,mz=-dy*k/Math.cos(st.cam.tilt);this.cam.x=clamp(st.cam.x+mx*c+mz*s,-.42,.36);this.cam.z=clamp(st.cam.z-mx*s+mz*c,-.30,.55)}this.kick()});
    const up=e=>{if(!ts.has(e.pointerId))return;const p=ts.get(e.pointerId);ts.delete(e.pointerId);if(e.type==='pointerup'&&st&&!st.moved&&!ts.size&&G){const g=this.ground(...p);if(g)this.ontap&&this.ontap(townAt(...g))}if(ts.size){const q=[...ts.values()];st={p:q[0],cam:Object.assign({},this.cam),d:0,moved:true}}else st=null};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
  line(p,cl){const c=this.c;c.beginPath();for(let i=0;i<p.length;i+=2){const q=this.px(p[i],p[i+1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}if(cl)c.closePath()}
  overlay(t){
    const c=this.c;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.w,this.h);if(!G)return;c.lineJoin='round';
    if(!this.gl){c.fillStyle=this.day?'#14507f':'#06122c';c.fillRect(0,0,this.w,this.h);c.beginPath();for(const T of G.towns)for(const r of ringsOf(T)){for(let i=0;i<r.length;i+=2){const q=this.px(r[i],r[i+1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.closePath()}c.fillStyle=this.day?'#5d8b5a':'#2a4569';c.fill()}
    const on=this.county>=0;c.strokeStyle='rgba(214,240,255,.55)';c.lineWidth=.9;for(let i=0;i<G.arcs.length;i++)if(G.kind[i]<2){this.line(arcOf(i));c.stroke()}
    if(on){for(const T of G.towns)if(T[2]===this.county)for(const r of ringsOf(T)){this.line(r,true);if(!this.gl){c.fillStyle=T===this.town?'rgba(120,230,255,.55)':'rgba(120,190,255,.28)';c.fill()}c.strokeStyle='rgba(255,255,255,.62)';c.lineWidth=1;c.stroke()}}
    if(this.town){c.beginPath();for(const r of ringsOf(this.town)){for(let i=0;i<r.length;i+=2){const q=this.px(r[i],r[i+1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.closePath()}c.fillStyle='rgba(70,226,255,.42)';c.fill('evenodd');c.strokeStyle='#a5f6ff';c.lineWidth=2.6;c.shadowColor='#3fe0ff';c.shadowBlur=9;c.stroke();c.shadowBlur=0}
    // 名稱：大的先放，互相重疊就不畫，縮放後會再出現
    const L=on?G.towns.filter(T=>T[2]===this.county).map(T=>[T[3],T[4],T[lang==='zh'?0:1],T===this.town?1e6:T[5]]):G.counties.map(q=>[q[2],q[3],q[lang==='zh'?0:1],q[4]]),box=[];L.sort((a,b)=>b[3]-a[3]);c.textAlign='center';c.textBaseline='middle';const fs=on?14:12.5;c.font=`750 ${fs}px "Noto Sans TC",system-ui,sans-serif`;
    for(const q of L){const p=this.px(q[0]/G.k,q[1]/G.k,.004);if(q[3]===1e6)p[1]+=13;const w=c.measureText(q[2]).width/2+3;if(p[0]<w||p[0]>this.w-w||p[1]<12||p[1]>this.h-10)continue;if(box.some(b=>Math.abs(b[0]-p[0])<b[1]+w&&Math.abs(b[2]-p[1])<fs+2))continue;box.push([p[0],w,p[1]]);c.lineWidth=3;c.strokeStyle='rgba(3,14,38,.70)';c.strokeText(q[2],p[0],p[1]);c.fillStyle=q[3]===1e6?'#9df5ff':'#fff';c.fillText(q[2],p[0],p[1])}
    const mark=(w,col,ring)=>{const p=this.px(w[0],w[1],.002),y=p[1]-3*Math.abs(Math.sin(t*2.2));c.strokeStyle=col;c.globalAlpha=.8*(1-(t*.6)%1);c.lineWidth=2;c.beginPath();c.ellipse(p[0],p[1],5+((t*.6)%1)*17,(5+((t*.6)%1)*17)*.62,0,0,7);c.stroke();c.globalAlpha=1;if(ring){c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(p[0],y);c.bezierCurveTo(p[0]-13,y-15,p[0]-10,y-31,p[0],y-31);c.bezierCurveTo(p[0]+10,y-31,p[0]+13,y-15,p[0],y);c.fill();c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(p[0],y-20,3.6,0,7);c.fill()}else{c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(p[0],p[1],5,0,7);c.fill();c.stroke()}};
    if(this.me)mark(this.me,'#39e6a0');if(this.pin)mark(this.pin,'#ff8a3c',true);
  }
  kick(){if(!this.raf&&!this.dead)this.raf=requestAnimationFrame(t=>this.frame(t))}
  frame(now){this.raf=0;if(this.dead||!this.host.isConnected){this.end();return}const t=(now-this.t0)/1000;if(this.f){const k=this.f.ms?clamp((now-this.f.t)/this.f.ms,0,1):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;for(const q of['x','z','d','tilt','az'])this.cam[q]=mix(this.f.a[q],this.f.b[q],e);if(k>=1)this.f=null}
    if(!this.f&&!this.held&&this.county<0&&!calm())this.cam.az=this.home.az+Math.sin(t*.32)*.13; // 全島畫面緩緩擺動，看得出高山是立體的
    const idle=!this.f&&now-(this.last||0)<48;if(!idle){this.last=now;this.matrix();const gl=this.gl;if(gl){gl.viewport(0,0,this.cv.width,this.cv.height);gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.09,.2,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.p);gl.bindVertexArray(this.A);const U=this.U;gl.uniformMatrix4fv(U('uVP'),false,this.M);gl.uniform1f(U('uZ'),this.zs);gl.uniform1f(U('uTime'),t);gl.uniform1f(U('uDay'),this.day);gl.uniform1f(U('uSel'),this.county>=0?1:0);gl.uniform3f(U('uEye'),...this.E);[['uMid',0],['uHi',1],['uH',2],['uLit',3],['uMask',4]].forEach(q=>gl.uniform1i(U(q[0]),q[1]));gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_INT,0)}this.overlay(t)}
    if(!calm()||this.f)this.kick()}
  end(){this.dead=true;cancelAnimationFrame(this.raf);const x=this.gl&&this.gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
}
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still');
/* 最近用過的地點：只存在這台裝置 */
const KEY='myshift.places.v1',recent=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(p=>p&&isFinite(p.latitude)&&isFinite(p.longitude)&&p.name).slice(0,6):[]}catch(e){return[]}};
function remember(r){try{const id=q=>[q.admin1||'',q.admin3||q.name].join('|');localStorage.setItem(KEY,JSON.stringify([r,...recent().filter(q=>id(q)!==id(r))].slice(0,6)))}catch(e){}}
let map=null;
function pick(r){remember(r);_wxLocationResults=[r];chooseWxLocation(0)}
const asResult=T=>{const[lat,lon]=toLL(T[3]/G.k,T[4]/G.k);return{name:T[0],latitude:+lat.toFixed(4),longitude:+lon.toFixed(4),admin1:G.counties[T[2]][0],admin3:T[0],country:'臺灣'}};
if(typeof root.openWxLocation==='function'){const orig=root.openWxLocation;root.openWxLocation=function(){
  orig.apply(this,arguments);const el=document.getElementById('wx-location-dialog'),sheet=el&&el.querySelector('.wx-location-sheet');if(!sheet)return;try{document.activeElement&&document.activeElement.blur()}catch(e){}
  const zh=lang==='zh',bar=sheet.querySelector('.sheet-returnbar'),place=wxData&&wxData.place&&wxData.place.display||'',manual=wxData&&wxData.locationSource==='manual',obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'';
  sheet.classList.add('x-place');sheet.innerHTML=`<div class="x-pm-top"><h2 id="wx-location-title">${zh?'天氣地點':'Lokasi cuaca'}</h2><p>${place?`${manual?(zh?'手選':'Pilihan'):'GPS'} · ${esc(place)}`:''}</p></div>
   <div class="x-pm"><div class="x-pm-stage"><p class="x-pm-tip" role="status"></p><button type="button" class="x-pm-back" hidden>${uiIcon('chevron',16)}<span>${zh?'全臺':'Taiwan'}</span></button></div></div>
   <div class="x-pm-pick" hidden></div>
   <div class="x-pm-quick"><button type="button" class="x-pm-gps">${obj('pin',44)}<span><strong>${zh?'用我現在的位置':'Gunakan lokasi saya'}</strong><small>${zh?'開啟定位後會自動跟著你更新':'Mengikuti posisi GPS'}</small></span></button></div>
   <div class="x-pm-chips" role="group"></div>
   <form id="wx-location-form" class="x-pm-search"><input id="wx-location-query" type="search" autocomplete="off" maxlength="80" placeholder="${zh?'打字找鄉鎮、城市或國外地名':'Ketik kota atau daerah'}" aria-label="${zh?'搜尋地點':'Cari lokasi'}" required><button type="submit">${zh?'搜尋':'Cari'}</button></form><div id="wx-location-results" role="status" aria-live="polite"></div>
   <p class="x-pm-note">${zh?'手選地點只用來看天氣，不會當成你目前的位置發送地震等災防通知。':'Lokasi pilihan tidak dipakai untuk notifikasi bencana.'}</p>
   <div class="wx-source-credit"><a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · ${zh?'內政部國土測繪中心':'NLSC Taiwan'}</div>`;
  if(bar)sheet.prepend(bar);const $=q=>sheet.querySelector(q),chips=$('.x-pm-chips'),tip=$('.x-pm-tip'),back=$('.x-pm-back'),box=$('.x-pm-pick'),out=$('#wx-location-results'),q=$('#wx-location-query');
  $('.x-pm-gps').onclick=()=>useWxGps();
  const btn=(label,data,cls='')=>`<button type="button" class="${cls}" ${data}>${label}</button>`,town=T=>zh?T[0]:T[1],county=c=>zh?c[0]:c[1];
  function say(){tip.textContent=!G?(zh?'地圖載入中…':'Memuat peta…'):map.county<0?(zh?'點一個縣市':'Pilih kabupaten/kota'):map.town?(zh?`已選 ${map.town[0]}`:map.town[1]):(zh?`${G.counties[map.county][0]}：點一個鄉鎮市區`:`${G.counties[map.county][1]}: pilih daerah`);back.hidden=!G||map.county<0;tip.classList.toggle('side',!back.hidden)}
  function chip(){
    if(!G)return;const r=recent();
    chips.innerHTML=map.county<0?(r.length?`<p>${zh?'最近看過':'Terakhir'}</p><div>${r.map((p,i)=>btn(esc([p.admin1&&p.admin1!==p.name?p.admin1:'',p.name].filter(Boolean).join(' ')),`data-recent="${i}"`,'hot')).join('')}</div>`:'')+`<p>${zh?'縣市':'Kabupaten/kota'}</p><div>${['基隆市','臺北市','新北市','桃園市','新竹市','新竹縣','苗栗縣','臺中市','彰化縣','南投縣','雲林縣','嘉義市','嘉義縣','臺南市','高雄市','屏東縣','宜蘭縣','花蓮縣','臺東縣','澎湖縣','金門縣','連江縣'].map(n=>G.counties.findIndex(c=>c[0]===n)).filter(i=>i>=0).map(i=>btn(county(G.counties[i]),`data-county="${i}"`)).join('')}</div>`
      :`<p>${county(G.counties[map.county])}</p><div>${G.towns.map((T,i)=>[T,i]).filter(x=>x[0][2]===map.county).sort((a,b)=>a[0][4]-b[0][4]).map(x=>btn(town(x[0]),`data-town="${x[1]}"`,x[0]===map.town?'sel':'')).join('')}</div>`;
  }
  function choose(T){map.town=T;map.pin=[T[3]/G.k,T[4]/G.k];map.paint();box.hidden=false;box.innerHTML=`<span><small>${county(G.counties[T[2]])}</small><strong>${town(T)}</strong></span><button type="button">${zh?'看這裡的天氣':'Lihat cuaca'}</button>`;box.querySelector('button').onclick=()=>pick(asResult(T));chip();say()}
  function openCounty(i){box.hidden=true;map.pin=null;map.focus(i);chip();say();}
  if(map)map.end();map=new Map3($('.x-pm-stage'));say();
  map.ontap=T=>{if(!T)return;if(map.county!==T[2])openCounty(T[2]);else choose(T)};back.onclick=()=>openCounty(-1);
  chips.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.recent!==undefined)pick(recent()[+d.recent]);else if(d.county!==undefined){openCounty(+d.county);sheet.scrollTo({top:0,behavior:calm()?'auto':'smooth'})}else if(d.town!==undefined){choose(G.towns[+d.town]);sheet.scrollTo({top:0,behavior:calm()?'auto':'smooth'})}};
  const local=()=>{const v=q.value.trim(),l=find(G,v);_wxSearchVersion++;out.innerHTML=!v?'':l.map(T=>`<button class="wx-place-option" type="button" data-local="${G.towns.indexOf(T)}"><b>${esc(town(T))}</b><span>${esc(county(G.counties[T[2]]))}</span></button>`).join('')+`<button class="wx-place-option more" type="button" data-web><b>${zh?`用「${esc(v)}」找更多地名`:`Cari "${esc(v)}" lainnya`}</b><span>${zh?'國外城市、景點、村里':'Kota lain'}</span></button>`};
  q.oninput=local;$('#wx-location-form').addEventListener('submit',e=>{e.preventDefault();const l=find(G,q.value);if(l.length&&plain(l[0][0]).startsWith(plain(q.value))&&!out.querySelector('.asked')){pick(asResult(l[0]));return}searchWxLocation()});
  out.addEventListener('click',e=>{const a=e.target.closest('[data-local]'),w=e.target.closest('[data-web]');if(a)pick(asResult(G.towns[+a.dataset.local]));else if(w)searchWxLocation()});
  load().then(()=>{if(!sheet.isConnected)return;if(place){const T=G.towns.find(t=>plain(place).includes(plain(t[0]))&&plain(place).includes(plain(G.counties[t[2]][0])));if(T)map[manual?'pin':'me']=[T[3]/G.k,T[4]/G.k]}map.paint();chip();say()}).catch(()=>{tip.textContent=zh?'地圖載入失敗，可以用下方搜尋':'Peta gagal dimuat; gunakan pencarian'});
}}
if(typeof root.chooseWxLocation==='function'){const orig=root.chooseWxLocation;root.chooseWxLocation=function(i){const r=typeof _wxLocationResults!=='undefined'&&_wxLocationResults[i];if(r)remember({name:r.name,latitude:r.latitude,longitude:r.longitude,admin1:r.admin1,admin2:r.admin2,admin3:r.admin3,country:r.country});return orig.apply(this,arguments)}}
root.addEventListener('resize',()=>{if(map&&!map.dead&&map.host.isConnected){map.size();map.kick()}});
})(typeof window!=='undefined'?window:globalThis);
