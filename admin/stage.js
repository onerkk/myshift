/* 管理後台的 3D 引擎：一個 WebGL2 畫布，三種場景共用（人力沙盤、請假月曆、輪班轉盤）。
   模型全部用旋轉曲面與圓角方塊即時產生，不載入模型檔；一盞主燈＋柔邊陰影＋攝影棚反光。
   只在需要時才畫：動畫進行中、手指拖動時才連續繪製，靜止就停。沒有 WebGL2 時 ok 為 false，畫面改用文字與長條。 */
(function(root){
'use strict';
const api={ok:false};root.AdminStage=api;
if(typeof document==='undefined'||!document.createElement||typeof requestAnimationFrame!=='function')return;
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const rgb=h=>{const n=parseInt(String(h||'').replace('#',''),16);return Number.isFinite(n)?[16,8,0].map(b=>Math.pow((n>>b&255)/255,2.2)):[.3,.4,.5]};
const canvas=document.createElement('canvas');canvas.className='gl';canvas.setAttribute('aria-hidden','true');
let gl=null,prog=null,meshes={},shadow=null,atlas=null,loc={};
/* ── 矩陣 ── */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(z+n)/(n-z);o[11]=-1;o[14]=2*z*n/(n-z);return o};
const ortho=(x,y,n,f)=>{const o=new Float32Array(16);o[0]=1/x;o[5]=1/y;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o};
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t)=>{const z=norm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=norm(cross([0,1,0],z)),y=cross(z,x),o=new Float32Array(16);for(let i=0;i<3;i++){o[i*4]=x[i];o[i*4+1]=y[i];o[i*4+2]=z[i]}o[12]=-dot(x,e);o[13]=-dot(y,e);o[14]=-dot(z,e);o[15]=1;return o};
const tf=(m,p)=>{const o=[0,1,2,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);return[o[0]/o[3],o[1]/o[3],o[2]/o[3],o[3]]};
/* ── 著色器 ── */
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aS;layout(location=3) in float aK;
layout(location=4) in vec4 iP;layout(location=5) in vec4 iH;layout(location=6) in vec4 iA;layout(location=7) in vec4 iB;layout(location=8) in vec4 iT;
uniform mat4 uVP,uL;uniform float uDepth;
out vec3 w;out vec3 n;out vec3 l;flat out float k;flat out vec4 cA;flat out vec4 cB;flat out vec4 t;flat out vec3 hh;out vec4 sh;
void main(){vec3 m;if(iH.w>0.){l=aS*(iH.xyz-iH.w)+aP*iH.w;m=aN;}else{l=aP*iH.xyz;m=normalize(aN/iH.xyz);}
 float s=sin(iP.w),c=cos(iP.w);w=vec3(c*l.x+s*l.z,l.y,-s*l.x+c*l.z)+iP.xyz;n=vec3(c*m.x+s*m.z,m.y,-s*m.x+c*m.z);
 k=aK;cA=iA;cB=iB;t=iT;hh=iH.xyz;sh=uL*vec4(w+n*.022,1.);gl_Position=uDepth>.5?uL*vec4(w,1.):uVP*vec4(w,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 w;in vec3 n;in vec3 l;flat in float k;flat in vec4 cA;flat in vec4 cB;flat in vec4 t;flat in vec3 hh;in vec4 sh;
uniform float uDepth,uLight;uniform vec3 uEye,uSun;uniform sampler2DShadow uSh;uniform sampler2D uTx;uniform vec4 uLamp[6];
out vec4 o;
float vis(){vec3 p=sh.xyz*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 1.;float s=0.;const float e=1.15/1024.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uSh,vec3(p.xy+vec2(x,y)*e,p.z-.0016));return s/9.;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float a=r*r,a2=a*a,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.,g=max(dot(L,H),.1);return a2/(12.6*d*d*g*g*(r+.5)*.33);}
void main(){
 if(uDepth>.5){if(cA.a<.99)discard;o=vec4(1.);return;}
 vec3 N=normalize(n),V=normalize(uEye-w),L=uSun;float mood=cB.a;
 vec3 c=cA.rgb;float r=.42,metal=0.,emit=0.;
 if(k>.5&&k<1.5){c=cB.rgb;r=.20;}else if(k<2.5&&k>1.5){c=vec3(.86,.58,.42);r=.6;}else if(k<3.5&&k>2.5){c=vec3(.035,.04,.05);r=.3;}else if(k<4.5&&k>3.5){c=mix(vec3(.62,.66,.72),cA.rgb,.12);r=.24;metal=1.;}else if(k<5.5&&k>4.5){c=vec3(.86,.93,.84);r=.32;emit=.10;}
 if(t.y>1.5&&t.y<2.5){ // 桌面：細格線
  vec2 g=abs(fract(w.xz/1.+.5)-.5),f=fwidth(w.xz);float ln=max(1.-smoothstep(0.,f.x*1.3,g.x),1.-smoothstep(0.,f.y*1.3,g.y));c=mix(c,c*1.9+.02,ln*.55*step(.6,N.y));r=.30;}
 bool top=t.y<.5||t.y>3.5;if(t.x>=0.){vec2 u=top?vec2(l.x,l.z)/hh.xz:vec2(l.x,-l.y)/hh.xy;float f=top?step(.8,N.y):step(.8,dot(N,vec3(sin(atan(n.x,n.z)),0.,cos(atan(n.x,n.z)))))*step(0.,l.z);
  u=u*(top?1.:.92)*.5+.5;if(t.y>3.5)u=(u-vec2(-.09,.33))/.68;if(f>.5&&u.x>.01&&u.x<.99&&u.y>.01&&u.y<.99){vec2 cell=vec2(mod(t.x,8.),floor(t.x/8.));float a=texture(uTx,(cell+u)/8.).r;c=mix(c,cB.rgb,a);emit+=a*t.w;}}
 float sd=vis(),nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),day=1.-mood;
 vec3 sun=mix(vec3(.52,.60,1.)*.80,vec3(1.,.94,.84)*2.35,day),sky=mix(vec3(.21,.26,.50),mix(vec3(.38,.50,.74),vec3(.72,.78,.86),uLight),day),gnd=mix(vec3(.08,.09,.18),mix(vec3(.20,.21,.26),vec3(.50,.49,.47),uLight),day);
 vec3 amb=mix(gnd,sky,N.y*.5+.5)*mix(.92,1.05,uLight);vec3 f0=mix(vec3(.04),c,metal);
 vec3 R=reflect(-V,N);vec3 env=mix(gnd,sky*1.25,smoothstep(-.25,.7,R.y));float box=smoothstep(.80,.90,dot(R,normalize(vec3(-.55,.72,.42))))*.9+smoothstep(.90,.95,dot(R,normalize(vec3(.75,.45,.5))))*.5;env+=box*mix(vec3(.45,.56,1.),vec3(1.,.97,.92),day)*mix(1.2,2.0,day)*(1.-r);
 float fr=pow(1.-nv,5.);vec3 F=f0+(1.-f0)*fr*(1.-r*.7);
 vec3 dif=c*(1.-metal),col=dif*(amb+sun*nl*sd*.92)+F*env*mix(1.,.35,r)+f0*sun*ggx(N,V,L,r)*nl*sd*1.4;
 for(int i=0;i<6;i++){if(uLamp[i].w<=0.)continue;vec3 d=uLamp[i].xyz-w;float q=dot(d,d);vec3 D=d/sqrt(q);float nd=max(dot(N,D),0.);col+=(dif+f0*ggx(N,V,D,max(r,.3)))*vec3(1.,.66,.34)*nd*uLamp[i].w*mood/(.35+q);}
 float occ=mix(.62,1.,smoothstep(.0,.30,w.y));if(k<4.5&&(t.y<1.5||t.y>3.5)&&N.y<.9)col*=mix(1.,occ,.5);
 col+=c*emit*1.3;col+=t.z*(pow(1.-nv,2.)*1.1+.10)*vec3(.55,.85,1.);
 col=pow(aces(col*.92),vec3(1./2.2));float al=cA.a;if(al<.99){al=mix(al*.55,min(1.,al*1.9),pow(1.-nv,1.6));}
 o=vec4(col*al,al);}`;
/* ── 網格 ── */
function lathe(rings,seg=22){ // rings: [半徑, 高度, 材質]；同一點放兩次＝硬邊
  const v=[],ix=[];rings.forEach(([r,y,k],i)=>{const a=rings[Math.max(0,i-1)],b=rings[Math.min(rings.length-1,i+1)];let q=i&&(a[0]!==r||a[1]!==y)?a:rings[i],z=i<rings.length-1&&(b[0]!==r||b[1]!==y)?b:rings[i];const nx=z[1]-q[1],ny=q[0]-z[0],L=Math.hypot(nx,ny)||1;for(let s=0;s<=seg;s++){const t=s/seg*Math.PI*2,S=Math.sin(t),C=Math.cos(t);v.push(S*r,y,C*r,S*nx/L,ny/L,C*nx/L,0,0,0,k)}});
  const w=seg+1;for(let i=0;i<rings.length-1;i++){const a=rings[i],b=rings[i+1];if(a[0]===b[0]&&a[1]===b[1])continue;for(let s=0;s<seg;s++){const p=i*w+s;ix.push(p,p+1,p+w,p+1,p+w+1,p+w)}}return{v,ix};
}
const arc=(cx,cy,r,a,b,n,k,sy=1)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[Math.max(0,cx+Math.cos(t)*r),cy+Math.sin(t)*r*sy,k]});
function ball(cx,cy,cz,r,k,seg=14,ry=r){const v=[],ix=[],n=seg>>1;for(let i=0;i<=n;i++)for(let s=0;s<=seg;s++){const p=i/n*Math.PI,t=s/seg*Math.PI*2,x=Math.sin(p)*Math.sin(t),y=Math.cos(p),z=Math.sin(p)*Math.cos(t);v.push(cx+x*r,cy+y*ry,cz+z*r,x,y,z,0,0,0,k)}const w=seg+1;for(let i=0;i<n;i++)for(let s=0;s<seg;s++){const p=i*w+s;ix.push(p,p+w,p+1,p+1,p+w,p+w+1)}return{v,ix}}
function rbox(n=5){ // 圓角方塊：六面都可任意放大，圓角半徑不變形
  const v=[],ix=[],F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],T=[];for(let i=0;i<=n;i++)T.push(Math.tan((i/n-1)*Math.PI/4));for(let i=0;i<=n;i++)T.push(Math.tan(i/n*Math.PI/4));const m=T.length;
  for(const f of F){const a=f[0]?[0,1,0]:f[1]?[0,0,1]:[1,0,0],b=cross(f,a),o=v.length/10;for(let i=0;i<m;i++)for(let j=0;j<m;j++){const p=[0,1,2].map(q=>f[q]+a[q]*T[i]+b[q]*T[j]),N=norm(p),su=i<=n?-1:1,sv=j<=n?-1:1,S=[0,1,2].map(q=>f[q]+a[q]*su+b[q]*sv);v.push(...N,...N,...S,0)}for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const p=o+i*m+j;ix.push(p,p+m,p+1,p+1,p+m,p+m+1)}}
  return{v,ix};
}
const tip=(g,t,py)=>{const c=Math.cos(t),q=Math.sin(t),v=g.v;for(let i=0;i<v.length;i+=10){let y=v[i+1]-py,z=v[i+2];v[i+1]=py+c*y+q*z;v[i+2]=c*z-q*y;y=v[i+4];z=v[i+5];v[i+4]=c*y+q*z;v[i+5]=c*z-q*y}return g};
const squash=(x,y,z,a,b,c,k)=>{const g=ball(0,0,0,1,k,14),v=g.v;for(let i=0;i<v.length;i+=10){v[i]=x+v[i]*a;v[i+1]=y+v[i+1]*b;v[i+2]=z+v[i+2]*c;const N=norm([v[i+3]/a,v[i+4]/b,v[i+5]/c]);v[i+3]=N[0];v[i+4]=N[1];v[i+5]=N[2]}return g};
const join=(...a)=>{const v=[],ix=[];for(const g of a){const b=v.length/10;for(const x of g.v)v.push(x);for(const i of g.ix)ix.push(i+b)}return{v,ix}};
const shapes={
  // 人偶：工作服＋反光帶＋安全帽
  man:()=>join(lathe([[0,0,3],[.150,0,3],[.176,.012,3],[.180,.045,3],[.180,.045,0],[.192,.11,0],[.196,.20,0],[.193,.27,0],[.193,.27,5],[.190,.315,5],[.190,.315,0],[.180,.40,0],[.160,.475,0],[.122,.53,0],[.084,.553,0]]),
    ball(-.207,.345,.02,.052,0,10,.135),ball(.207,.345,.02,.052,0,10,.135),ball(-.215,.205,.035,.043,2,8),ball(.215,.205,.035,.043,2,8),
    // 頭往上仰，從上方看也看得到臉
    tip(join(lathe([[.084,.52,2],...arc(0,.725,.178,-62,90,12,2,1.02)]),
      lathe([[.166,.786,1],[.226,.780,1],[.236,.792,1],[.226,.806,1],[.196,.816,1],[.194,.832,1],...arc(0,.832,.194,4,90,9,1,.84)]),
      ball(-.066,.722,.166,.0205,3,8,.028),ball(.066,.722,.166,.0205,3,8,.028),squash(0,.832,0,.036,.182,.198,1)),.40,.56)),
  box:()=>rbox(4),
  bar:()=>{const g=lathe([[0,-1,4],[.90,-1,4],[1,-.985,4],[1,.985,4],[.90,1,4],[0,1,4]],14);for(let i=0;i<g.v.length;i+=10){let q=g.v[i];g.v[i]=g.v[i+1];g.v[i+1]=-q;q=g.v[i+3];g.v[i+3]=g.v[i+4];g.v[i+4]=-q}return g},
  drum:()=>lathe([[0,0,0],[.97,0,0],[1,.03,0],[1,.97,0],[.985,1,0],[0,1,0]],56),
  leaf:()=>ball(0,0,0,1,0,18,1),
  post:()=>lathe([[1,0,0],[.8,1,0],[0,1,0]],10)
};
function compile(){
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  loc={};for(const n of['uVP','uL','uDepth','uLight','uEye','uSun','uSh','uTx','uLamp'])loc[n]=gl.getUniformLocation(prog,n);
  meshes={};for(const k in shapes){const g=shapes[k](),vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer(),inst=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.v),gl.STATIC_DRAW);[3,3,3,1].reduce((o,n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o*4);return o+n},0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.ix),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<5;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(4+i,1)}meshes[k]={vao,inst,n:g.ix.length}}
  gl.bindVertexArray(null);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);shadow={tex,fb};
  // 字：1–31、早中晚休、日一二三四五六（8×8 格）
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  CELLS.forEach((s,i)=>{const X=i%8*128+64,Y=Math.floor(i/8)*128+64;x.font=`800 ${/^\d/.test(s)?58:84}px system-ui,"Noto Sans TC","Noto Sans CJK TC",sans-serif`;x.fillText(s,X,Y+4)});
  atlas=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
}
const CELLS=[...Array.from({length:31},(_,i)=>String(i+1)),'早','中','晚','休','日','一','二','三','四','五','六'];
const cell=s=>CELLS.indexOf(String(s));
/* ── 一次繪製 ── */
/* 物件：{m:網格, p:[x,y,z], h:[半寬,半高,半深] 或縮放, r:圓角半徑(0＝縮放模式), yaw, a:主色, b:副色, al, mood, cell, face, glow, ink} */
function paint(sc,W,Hh,dpr){
  const vw=Math.round(W*dpr),vh=Math.round(Hh*dpr);if(canvas.width!==vw||canvas.height!==vh){canvas.width=vw;canvas.height=vh}
  const cam=frame(sc,W/Hh),S=sc.sun||norm([-.46,.86,.50]),R=sc.radius||6,lp=[S[0]*R*2+sc.mid[0],S[1]*R*2,S[2]*R*2+sc.mid[2]],LM=mul(ortho(R,R,.1,R*4),look(lp,[sc.mid[0],0,sc.mid[2]]));
  const by={solid:{},ghost:{}};for(const q of sc.items()){if(!q||q.al===0)continue;const g=q.al!==undefined&&q.al<.99?by.ghost:by.solid;(g[q.m]=g[q.m]||[]).push(q)}
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.uniformMatrix4fv(loc.uL,false,LM);gl.uniformMatrix4fv(loc.uVP,false,cam.vp);gl.uniform3fv(loc.uEye,cam.eye);gl.uniform3fv(loc.uSun,S);gl.uniform1f(loc.uLight,document.documentElement.dataset.theme==='light'?1:0);
  const L=new Float32Array(24);(sc.lamps||[]).slice(0,6).forEach((q,i)=>L.set(q,i*4));gl.uniform4fv(loc.uLamp,L);gl.uniform1i(loc.uSh,0);gl.uniform1i(loc.uTx,1);
  const draw=set=>{for(const m in set){const a=set[m],b=new Float32Array(a.length*20);a.forEach((q,i)=>{const h=q.h||[1,1,1],r=q.r===undefined?(q.m==='box'?.05:0):q.r;b.set([q.p[0],q.p[1],q.p[2],q.yaw||0,h[0],h[1],h[2],r,...(q.a||[.5,.5,.5]),q.al===undefined?1:q.al,...(q.b||[1,1,1]),q.mood||0,q.cell===undefined?-1:q.cell,q.face||0,q.glow||0,q.ink||0],i*20)});const g=meshes[m];gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ARRAY_BUFFER,g.inst);gl.bufferData(gl.ARRAY_BUFFER,b,gl.DYNAMIC_DRAW);gl.drawElementsInstanced(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0,a.length)}};
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fb);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(loc.uDepth,1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);draw(by.solid);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,vw,vh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(loc.uDepth,0);gl.bindTexture(gl.TEXTURE_2D,shadow.tex);
  gl.disable(gl.BLEND);draw(by.solid);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);draw(by.ghost);gl.disable(gl.BLEND);gl.bindVertexArray(null);return cam;
}
/* 取景：把場景的外框點全部放進畫布，留白依 pad（上右下左，比例）；轉動時沿用正面的取景，才不會忽大忽小 */
function frame(sc,asp){
  const key=asp.toFixed(3)+sc.box.join();if(!sc.fit||sc.fit.key!==key){
    const pad=sc.pad||[.04,.03,.04,.03],pit=sc.pitch,f=sc.fov||.5,dir=[0,Math.sin(pit),Math.cos(pit)],pts=[];const b=sc.box;for(const x of[b[0],b[3]])for(const y of[b[1],b[4]])for(const z of[b[2],b[5]])pts.push([x,y,z]);
    const at=(d,ox,oy)=>{const c=sc.mid,t=[c[0]+ox,c[1]+oy*Math.cos(pit),c[2]-oy*Math.sin(pit)],e=[t[0]+dir[0]*d,t[1]+dir[1]*d,t[2]+dir[2]*d],vp=mul(persp(f,asp,.3,80),look(e,t));let q=[9,9,-9,-9];for(const p of pts){const s=tf(vp,p);q=[Math.min(q[0],s[0]),Math.min(q[1],s[1]),Math.max(q[2],s[0]),Math.max(q[3],s[1])]}return{t,e,vp,q}};
    let d=20,ox=0,oy=0,r;for(let i=0;i<14;i++){r=at(d,ox,oy);const X0=-1+pad[3]*2,X1=1-pad[1]*2,Y0=-1+pad[2]*2,Y1=1-pad[0]*2,s=Math.max((r.q[2]-r.q[0])/(X1-X0),(r.q[3]-r.q[1])/(Y1-Y0)),hh=Math.tan(f/2)*d;ox+=((r.q[0]+r.q[2])/2-(X0+X1)/2)*hh*asp;oy+=((r.q[1]+r.q[3])/2-(Y0+Y1)/2)*hh;d=clamp(d*s,1.5,70)}
    sc.fit={key,d,ox,oy,f,pit};
  }
  const F=sc.fit,y=sc.yaw||0,c=sc.mid,t=[c[0]+F.ox,c[1]+F.oy*Math.cos(F.pit),c[2]-F.oy*Math.sin(F.pit)],e=[t[0]+Math.sin(y)*Math.cos(F.pit)*F.d,t[1]+Math.sin(F.pit)*F.d,t[2]+Math.cos(y)*Math.cos(F.pit)*F.d];
  return{eye:e,at:t,vp:mul(persp(F.f,asp,.3,80),look(e,t)),f:F.f,asp};
}
/* ── 掛到畫面 ── */
let host=null,scene=null,raf=0,last=0,cam=null,size=[0,0],drag=null,ro=null;
const visible=()=>{if(!host||!host.isConnected||document.hidden||document.querySelector('dialog[open]'))return false;const r=host.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
function tick(ts){
  raf=0;if(!scene||!visible())return;const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;let live=scene.step?scene.step(ts,dt):false;
  if(!drag&&scene.home!==undefined&&!scene.free){const d=scene.home-scene.yaw;if(Math.abs(d)>.0015){scene.yaw+=d*Math.min(1,dt*6);live=true}else scene.yaw=scene.home}
  api.frames++;try{cam=paint(scene,size[0],size[1],Math.min(devicePixelRatio||1,2.5));scene.after&&scene.after(p=>{const q=tf(cam.vp,p);return[(q[0]+1)/2*size[0],(1-q[1])/2*size[1]]})}catch(e){console.log('admin stage',e);return}
  if(live||drag)wake();
}
function wake(){if(!raf&&scene)raf=requestAnimationFrame(tick)}
function measure(){if(!host)return;const r=host.getBoundingClientRect();if(!r.width||!r.height)return;if(Math.abs(r.width-size[0])>.5||Math.abs(r.height-size[1])>.5){size=[r.width,r.height];canvas.style.width=r.width+'px';canvas.style.height=r.height+'px'}wake()}
function mount(h,sc){
  if(!api.ok||!h)return false;if(host!==h||canvas.parentNode!==h){host=h;h.prepend(canvas);if(ro)ro.disconnect();ro=new ResizeObserver(measure);ro.observe(h);size=[0,0]}
  scene=sc;if(sc.yaw===undefined)sc.yaw=0;measure();wake();return true;
}
/* 點選：射線打到的第一個外框 */
function pick(x,y){
  if(!cam||!scene||!scene.targets)return null;const f=norm([cam.at[0]-cam.eye[0],cam.at[1]-cam.eye[1],cam.at[2]-cam.eye[2]]),r=norm(cross(f,[0,1,0])),u=cross(r,f),t=Math.tan(cam.f/2),nx=(x/size[0]*2-1)*t*cam.asp,ny=(1-y/size[1]*2)*t,d=norm([0,1,2].map(i=>f[i]+r[i]*nx+u[i]*ny));let best=null,bt=1e9;
  for(const q of scene.targets()){let a=-1e9,b=1e9;for(let i=0;i<3;i++){const p=(q.min[i]-cam.eye[i])/d[i],s=(q.max[i]-cam.eye[i])/d[i];a=Math.max(a,Math.min(p,s));b=Math.min(b,Math.max(p,s))}if(b>=Math.max(a,0)&&a<bt){bt=a;best=q.id}}return best;
}
canvas.addEventListener('pointerdown',e=>{if(!scene)return;drag={x:e.clientX,y:e.clientY,yaw:scene.yaw,moved:false,id:e.pointerId,v:0,t:e.timeStamp,lx:e.clientX};wake()});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||!scene)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6)drag.moved=true;if(drag.moved){const dt=Math.max(1,e.timeStamp-drag.t);drag.v=drag.v*.6+(e.clientX-drag.lx)/dt*.4;drag.t=e.timeStamp;drag.lx=e.clientX;if(scene.spin)scene.spin(dx,drag);else scene.yaw=clamp(drag.yaw-dx*.006,-.62,.62)}wake()},{passive:true});
const lift=e=>{if(!drag||e.pointerId!==drag.id)return;const g=drag;drag=null;if(!scene)return;if(!g.moved&&e.type==='pointerup'&&scene.tap){const r=canvas.getBoundingClientRect();scene.tap(pick(e.clientX-r.left,e.clientY-r.top))}else if(scene.release)scene.release(g);wake()};
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
addEventListener('scroll',()=>{if(scene&&scene.live&&scene.live())wake()},{passive:true});document.addEventListener('visibilitychange',wake);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();api.ok=false;document.documentElement.classList.remove('gl-ok')});canvas.addEventListener('webglcontextrestored',()=>{try{compile();api.ok=true;document.documentElement.classList.add('gl-ok');for(const k in shots)delete shots[k];wake()}catch(e){}});
/* 小人頭像：同一個模型拍一張靜態照，之後直接用圖 */
const shots={};
function portrait(a,b){
  const k=a+b+(document.documentElement.dataset.theme||'');if(shots[k])return shots[k];if(!api.ok)return'';
  const sc={box:[-.25,.32,-.2,.25,1.02,.2],mid:[0,.62,0],pitch:.34,fov:.32,pad:[.03,.05,0,.05],radius:1.4,yaw:.34,items:()=>[{m:'man',p:[0,0,0],h:[1,1,1],r:0,yaw:.1,a:rgb(a),b:rgb(b)}]};
  const c=[canvas.width,canvas.height];try{paint(sc,56,56,2.5);shots[k]=canvas.toDataURL('image/png')}catch(e){return''}size=[0,0];if(c[0]&&host)measure();return shots[k];
}
try{gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});if(gl){compile();api.ok=true;document.documentElement.classList.add('gl-ok')}}catch(e){console.log('admin stage off',e&&e.message)}
Object.assign(api,{frames:0,mount,wake,portrait,rgb,cell,ease,calm,norm,refit(){if(scene)scene.fit=null;wake()},unmount(){scene=null;host=null},pick,project:p=>{const q=tf(cam.vp,p);return[(q[0]+1)/2*size[0],(1-q[1])/2*size[1]]}});
Object.defineProperties(api,{scene:{get:()=>scene},host:{get:()=>host}}); // Object.assign 會把 getter 當場取值，所以分開定義
})(typeof window!=='undefined'?window:globalThis);
