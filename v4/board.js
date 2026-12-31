/* My Shift 440 · Roster board (WebGL2, no library).
   Each date is a bevelled glass block standing on a table. The DOM keeps every number, word and button;
   this canvas only draws the blocks behind them, with the same perspective, so text stays sharp and tappable.
   · light comes from the real sun (azimuth / height) or the moon at the chosen place
   · rain rings, wet gloss, snow caps, fog and lightning follow the same weather state as the page background
   · every date with a forecast is a window onto that day's weather, today's onto what is measured now (v4/board-wx.js)
   · blocks rise when chosen, ripple when touched, and turn over one by one when the month changes
   If WebGL2 is missing or lost, the attribute data-gl is removed and the CSS blocks take over. */
(function(root){
'use strict';
const P=980,BLEED=24,MAX=42,REST_X=13,FACE=15;
const TILE_VS=`#version 300 es
precision highp float;
layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;
layout(location=2) in vec4 iRect;layout(location=3) in vec4 iPose;layout(location=4) in vec4 iKind;layout(location=5) in vec4 iFx;
uniform mat3 uRot;uniform vec2 uRes;uniform vec4 uRip[4];uniform float uShift;
out vec3 vP,vN,vL,vF;out vec2 vBoard;flat out vec4 vRect,vKind,vFx;flat out float vT;
void main(){
  float r=min(11.,iRect.z-1.),b=min(3.6,iPose.y*.92),T=iPose.y;
  vec2 xy=aA.z*(aA.xy*(iRect.zw-r)+aB.xy*(r-b+b*aB.z));
  vec3 p=vec3(xy,aA.w*(T-b)+b*aB.w),n=aA.z>.5?vec3(aB.xy*aB.z,aB.w):vec3(0.,0.,aA.w);
  vL=p;vF=n;
  float c=cos(iPose.z),s=sin(iPose.z);
  p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  float wave=0.;
  for(int i=0;i<4;i++){float d=length(iRect.xy-uRip[i].xy),k=d-uRip[i].z*430.;wave+=uRip[i].w*exp(-k*k/1500.)*exp(-uRip[i].z*2.6);}
  p+=vec3(iRect.xy,iPose.x+wave*7.);vBoard=p.xy;
  p=uRot*p;n=uRot*n;p.x+=uShift;
  vP=p;vN=n;vRect=iRect;vKind=iKind;vFx=iFx;vT=T;
  float w=1.-p.z/${P}.;
  gl_Position=vec4(2.*p.x/uRes.x,-2.*p.y/uRes.y,-p.z/2400.*w,w);
}`;
const COMMON=`
uniform vec3 uL,uLc,uSky,uHor;uniform float uTm,uWet,uSnow,uFog,uFlash,uNight,uQ;uniform vec4 uTile[${MAX}];uniform vec4 uGrid;uniform vec2 uCell;uniform ivec2 uDim;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.56+vn(p*2.07+7.)*.29+vn(p*4.1+3.)*.15;}
float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 accent(float k){return k<.5?vec3(.55,.66,.8):k<1.5?vec3(.36,.98,.70):k<2.5?vec3(1.,.72,.34):k<3.5?vec3(.70,.60,1.):vec3(.50,.80,1.);}
// Soft shadow thrown by the neighbouring blocks onto height z.
float shade(vec2 p,float z,int self){
  ivec2 c=ivec2(floor((p-uGrid.xy)/uGrid.zw));float s=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    ivec2 q=c+ivec2(i,j);if(q.x<0||q.y<0||q.x>=uDim.x||q.y>=uDim.y)continue;
    int id=q.y*uDim.x+q.x;if(id==self)continue;vec4 t=uTile[id];float h=t.x-z;if(h<.6||t.w<.05)continue;
    vec2 o=uGrid.xy+(vec2(q)+.5)*uGrid.zw;float d=rr(p-o+uL.xy/max(uL.z,.35)*h*.62,uCell,11.);
    s=max(s,(1.-smoothstep(-3.,h*.95+2.5,d))*t.w);
  }
  return s;
}`;
const TILE_FS=`#version 300 es
precision highp float;precision highp int;
in vec3 vP,vN,vL,vF;in vec2 vBoard;flat in vec4 vRect,vKind,vFx;flat in float vT;out vec4 o;${COMMON}
vec3 env(vec3 r,vec3 L){
  float up=clamp(-r.y*.75+r.z*.35+.12,0.,1.);vec3 c=mix(uHor,uSky,up);
  float d=max(dot(r,L),0.);c+=uLc*(pow(d,220.)*2.4+pow(d,28.)*.30);
  vec2 q=vec2(r.x-.18,-r.y-.42)*vec2(1.,1.25);c+=vec3(.62,.80,1.)*(1.-smoothstep(.16,.24,max(abs(q.x),abs(q.y))))*.38;
  return c;
}
void main(){
  bool front=vF.z>=0.;float kind=front?vKind.x:vKind.y,flags=vKind.z;
  bool today=mod(flags,2.)>.5&&front,adj=mod(floor(flags/2.),2.)>.5,mark=mod(floor(flags/4.),2.)>.5,dim=mod(floor(flags/8.),2.)>.5;
  float lift=vFx.x,heat=vFx.y,seed=fract(vFx.z),press=vFx.w;
  vec3 N=normalize(vN),V=normalize(vec3(0.,0.,${P}.)-vP),L=normalize(uL);
  vec2 uv=vL.xy/vRect.zw;                       // −1..1 inside the block, y down
  if(!front)uv.x=-uv.x;
  float top=smoothstep(.86,.985,abs(vF.z)),t=uTm;
  vec3 A=accent(kind);
  vec3 lo,hi;
  if(kind<.5){lo=vec3(.045,.060,.085);hi=vec3(.090,.115,.150);}
  else if(kind<1.5){lo=vec3(.010,.100,.080);hi=vec3(.026,.172,.134);}
  else if(kind<2.5){lo=vec3(.200,.085,.022);hi=vec3(.330,.155,.044);}
  else if(kind<3.5){lo=vec3(.075,.055,.215);hi=vec3(.150,.112,.360);}
  else{lo=vec3(.040,.058,.088);hi=vec3(.095,.128,.175);}
  // 透得到後面：休假最淡，上班的日子實一點
  // Depth inside the glass: shift the inner layer against the view and the phone's tilt.
  vec2 par=(V.xy/max(V.z,.4))*22.;vec2 in1=vL.xy*vec2(front?1.:-1.,1.)-par;
  float g=clamp(.5+uv.y*.42+uv.x*.10,0.,1.);
  vec3 base=mix(hi,lo,smoothstep(0.,1.,g));
  if(uQ>.5&&top>.01){
    vec2 q=in1+seed*91.;
    if(kind>2.5&&kind<3.5){
      vec2 c=floor(q/8.5);float s=h21(c),tw=.55+.45*sin(t*(1.2+s*2.)+s*40.);vec2 f=fract(q/8.5)-.5-(vec2(h21(c+3.),h21(c+9.))-.5)*.6;
      base+=vec3(.75,.78,1.)*step(.86,s)*tw*exp(-dot(f,f)*120.)*.42;
      base+=vec3(.16,.10,.34)*smoothstep(.45,.85,fbm(q*.042+vec2(t*.05,0.)))*.26;
    }else if(kind>.5&&kind<1.5){
      vec2 s=(in1-vec2(vRect.z*.55,vRect.w*.95))/vRect.zw;float a=atan(s.y,s.x);
      base+=vec3(.95,.86,.38)*exp(-dot(s,s)*1.5)*.15;
      base+=vec3(.55,1.,.62)*pow(.5+.5*sin(a*13.+t*.22+seed*6.),4.)*exp(-dot(s,s)*.9)*.035;
    }else if(kind>1.5&&kind<2.5){
      base+=vec3(1.,.48,.20)*exp(-pow((uv.y-.35)*2.6,2.))*(.22+.05*sin(in1.x*.12+t*.8));
    }else if(kind>3.5){
      vec2 w=q*.075;float c=0.;for(int i=0;i<3;i++){w+=vec2(sin(w.y*1.3+t*.35+float(i)),cos(w.x*1.2-t*.28));c+=1./max(.35,abs(sin(w.x+w.y))*6.);}
      base+=vec3(.42,.78,1.)*min(c*.012,.05);
    }
  }
  if(heat>=0.&&front)base=mix(vec3(.050,.095,.175),mix(vec3(.42,.195,.042),vec3(.55,.105,.085),clamp((heat-1.)/3.,0.,1.)),clamp(heat,0.,1.)*.92)*(1.12-.42*g);
  float metal=0.;
  if(today){float sw=fract(t*.13)*5.-1.6;base=mix(vec3(1.,.955,.87),vec3(.93,.80,.58),smoothstep(-.1,1.05,g));base+=vec3(1.,.97,.88)*exp(-pow((uv.x+uv.y*.55-sw)*3.2,2.))*.30;A=vec3(1.,.90,.70);metal=.12;}
  if(adj&&!today)base=mix(vec3(dot(base,vec3(.33))),base,.42)*.50;
  if(dim)base*=.42;if(mark)base=mix(base,A*.52,.34)+A*(.05+.04*sin(t*2.4));
  // Weather on the surface: rings of falling drops, then snow on the upper edge.
  if(uWet>.02&&top>.5&&front){
    vec2 dn=vec2(0.);for(int k=0;k<2;k++){
      vec2 q=vBoard/(k==0?25.:17.)+float(k)*5.3,c=floor(q);float r=h21(c+float(k)*7.),ph=fract(t*(.62+r*.5)+r*9.);
      if(h21(c+floor(t*(.62+r*.5)+r*9.))>uWet*.95)continue;
      vec2 f=fract(q)-.5-(vec2(h21(c+2.),h21(c+5.))-.5)*.4;float d=length(f),w=sin((d-ph*.5)*46.)*exp(-pow((d-ph*.5)*13.,2.))*(1.-ph);dn+=f/max(d,.02)*w;}
    N=normalize(N+vec3(dn*.85,0.)*(today?.5:1.));
  }
  float ndl=max(dot(N,L),0.),ndv=max(dot(N,V),0.),fr=pow(1.-ndv,5.);
  float sh=uQ>.5?shade(vBoard,vL.z+vT+lift*13.,int(floor(vFx.z))):0.;
  vec3 amb=mix(vec3(.62),mix(uHor,uSky,.5+.5*N.z)*1.35,.34);
  vec3 col=base*(amb*.82+uLc*ndl*.78*(1.-sh*.62));
  // Edge-lit acrylic: the bevel and the side carry the shift colour.
  float edge=1.-top;
  col+=A*edge*(adj?.03:dim?.03:mark?.50:.11)*(.55+.45*smoothstep(-.4,.9,-N.y));
  col+=vec3(.94,.98,1.)*pow(clamp(-N.y*.72+N.z*.40-N.x*.24,0.,1.),6.)*edge*(adj?.12:.58);
  vec3 R=reflect(-V,N);float gl=(.045+.955*fr)*(adj?.4:1.)+uWet*.05+metal*.30;
  col+=env(R,L)*mix(vec3(1.),base*1.5,metal)*gl*(1.-sh*.5);
  if(uSnow>.02&&front){float s=smoothstep(.30,.52,uSnow*.58-(uv.y+1.)*1.55+fbm(vBoard*.16)*.52+edge*.25)*step(.2,vN.z+vN.y*-.6);col=mix(col,vec3(.90,.95,1.)*(.62+.45*ndl),s*.94);}
  if(lift>.01){col+=A*(.10+.05*sin(t*3.))*lift*(1.-g*.5);col+=mix(A,vec3(1.),.55)*edge*lift*.55;}
  if(today)col+=vec3(.10,.085,.055)*(1.1-g*.6);
  col+=A*press*.26;col+=uFlash*vec3(.55,.66,.95)*(.22+.6*edge+ndl*.3);
  col=mix(col,mix(uHor,vec3(.42,.50,.60),.6),uFog*(.10+.22*smoothstep(-.2,-1.,vBoard.y/240.)));
  col=col/(1.+max(max(col.r,col.g),col.b)*.16);col=pow(max(col,0.),vec3(.4545));
  float al=today?1.:front?(adj?.52:kind<.5||kind>3.5?.66:.90):1.;al=clamp(max(al,max(edge*.92,max(lift,press))),0.,1.);o=vec4(col*al,al);
}`;
const TABLE_VS=`#version 300 es
precision highp float;layout(location=0) in vec2 a;uniform mat3 uRot;uniform vec2 uRes,uHalf;uniform float uShift;out vec2 vBoard;
void main(){vec3 p=vec3(a*uHalf,0.);vBoard=p.xy;p=uRot*p;p.x+=uShift;float w=1.-p.z/${P}.;gl_Position=vec4(2.*p.x/uRes.x,-2.*p.y/uRes.y,-p.z/2400.*w,w);}`;
const TABLE_FS=`#version 300 es
precision highp float;precision highp int;in vec2 vBoard;out vec4 o;uniform vec2 uHalf;uniform vec4 uRip[4];${COMMON}
void main(){
  float s=shade(vBoard,0.,-1)*.62;vec3 g=vec3(0.);
  ivec2 c=ivec2(floor((vBoard-uGrid.xy)/uGrid.zw));
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=c+ivec2(i,j);if(q.x<0||q.y<0||q.x>=uDim.x||q.y>=uDim.y)continue;vec4 t=uTile[q.y*uDim.x+q.x];if(t.y<.01)continue;
    vec2 m=uGrid.xy+(vec2(q)+.5)*uGrid.zw;float d=max(rr(vBoard-m,uCell,11.),0.);vec3 A=t.z>8.?vec3(1.,.70,.28):accent(t.z);g+=A*A*t.y*(exp(-d/5.)*.13+exp(-d/14.)*.05);}
  for(int i=0;i<4;i++){float d=length(vBoard-uRip[i].xy),k=d-uRip[i].z*430.;g+=vec3(.42,.75,1.)*uRip[i].w*exp(-k*k/420.)*exp(-uRip[i].z*2.8)*.42;}
  float edge=1.-smoothstep(-26.,0.,rr(vBoard,uHalf,26.));
  g*=edge;s*=edge;o=vec4(pow(g,vec3(.62))*.9,clamp(s,0.,.85));
}`;
const RAIL_VS=`#version 300 es
precision highp float;layout(location=0) in vec2 a;layout(location=2) in vec4 iSeg;layout(location=3) in vec4 iK;uniform mat3 uRot;uniform vec2 uRes;uniform float uShift;out vec2 vQ;flat out vec4 vSeg,vK;
void main(){vec2 h=vec2((iSeg.y-iSeg.x)*.5+9.,9.);vQ=a*h;vec3 p=vec3((iSeg.x+iSeg.y)*.5+vQ.x,iSeg.z+vQ.y,iSeg.w);p=uRot*p;p.x+=uShift;vSeg=iSeg;vK=iK;float w=1.-p.z/${P}.;gl_Position=vec4(2.*p.x/uRes.x,-2.*p.y/uRes.y,(-p.z/2400.-.0009)*w,w);}`;
const RAIL_FS=`#version 300 es
precision highp float;precision highp int;in vec2 vQ;flat in vec4 vSeg,vK;out vec4 o;${COMMON}
void main(){float L=(vSeg.y-vSeg.x)*.5,x=clamp(vQ.x,-L,L),d=length(vQ-vec2(x,0.)),R=1.9;vec3 A=accent(vK.x);
  float body=1.-smoothstep(R-.55,R+.55,d),n=sqrt(max(0.,1.-d*d/(R*R)));float along=(vQ.x+L);
  float pulse=exp(-pow((mod(along-uTm*46.*vK.w,2.*L+90.)-45.)/15.,2.))*vK.w;
  vec3 c=A*(.42+.62*n)*vK.y+vec3(1.)*pow(n,5.)*.55*vK.y+vec3(1.)*pulse*.7;
  float gl=exp(-max(d-R,0.)/2.6)*.34*vK.y*(.65+pulse*1.6);
  float a=body*vK.z;o=vec4(c*a+A*gl*vK.z*(1.-body),a);}`;

const WX=root.MyShiftBoardWx;
let cv=null,gl=null,wxp=null,live=0,falling=false,pr={},vao={},buf={},failed=false,host=null,plane=null,cells=[],tiles=[],segs=[],dim=[7,5],grid=[0,0,1,1],cellHalf=[20,26];
let level=0,ema=16,slow=0,prevTick=0;
let W=0,H=0,dpr=1,raf=0,last=0,t0=performance.now(),seen=true,moving=true,page='',pending=0,mode='';
const cam={x:REST_X,y:0,tx:REST_X,ty:0,gx:0,gy:0,drag:0,vdrag:0},rip=Array.from({length:4},()=>({x:0,y:0,t:9,a:0}));let ripAt=0,flash=0,nextFlash=4;
const sky={wet:0,snow:0,fog:0,storm:0,l:[.4,-.6,.7],c:[1,1,1],top:[.2,.3,.5],hor:[.3,.4,.5],night:1,at:0};
const calmQ=root.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const still=()=>calmQ.matches||document.documentElement.classList.contains('ui-still');
const low=()=>{try{const q=root.WxFx?.getQuality?.();return q==='subtle'||q==='low'||document.body.dataset.fxQuality==='subtle'}catch{return false}};
const ease=(a,b,k)=>a+(b-a)*k;

function prog(vs,fs){
  const p=gl.createProgram();
  for(const [ty,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}
  return {p,u};
}
function block(){ // one bevelled block: centre fan + rings, front and back
  const v=[],ix=[],per=[],S=7;
  for(const [sx,sy,a] of [[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]])for(let i=0;i<=S;i++){const r=(a+90*i/S)*Math.PI/180;per.push([sx,sy,Math.cos(r),Math.sin(r)])}
  const n=per.length,rings=[[1,90],[1,62],[1,34],[1,8],[-1,-8],[-1,-34],[-1,-62],[-1,-90]];
  v.push(0,0,0,1,0,0,0,1);
  for(const [zs,th] of rings)for(const [sx,sy,dx,dy] of per)v.push(sx,sy,1,zs,dx,dy,Math.cos(th*Math.PI/180),Math.sin(th*Math.PI/180));
  v.push(0,0,0,-1,0,0,0,-1);const end=1+rings.length*n;
  for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(0,1+i,1+j);for(let k=0;k<rings.length-1;k++){const a=1+k*n,b=a+n;ix.push(a+i,b+i,b+j,a+i,b+j,a+j)}const q=1+(rings.length-1)*n;ix.push(end,q+j,q+i)}
  return {v:new Float32Array(v),i:new Uint16Array(ix)};
}
function init(){
  if(gl)return true;if(failed)return false;
  try{
    cv=cv||document.createElement('canvas');cv.className='board-gl';cv.setAttribute('aria-hidden','true');
    gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'low-power'});
    if(!gl)throw Error('WebGL2 unavailable');
    pr={tile:prog(TILE_VS,TILE_FS),table:prog(TABLE_VS,TABLE_FS),rail:prog(RAIL_VS,RAIL_FS)};
    const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const g=block();buf.n=g.i.length;
    vao.tile=gl.createVertexArray();gl.bindVertexArray(vao.tile);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,g.v,gl.STATIC_DRAW);
    for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.i,gl.STATIC_DRAW);
    buf.inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.inst);gl.bufferData(gl.ARRAY_BUFFER,MAX*64,gl.DYNAMIC_DRAW);
    for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}
    vao.table=gl.createVertexArray();gl.bindVertexArray(vao.table);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    vao.rail=gl.createVertexArray();gl.bindVertexArray(vao.rail);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    buf.rail=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.rail);gl.bufferData(gl.ARRAY_BUFFER,MAX*32,gl.DYNAMIC_DRAW);
    for(let i=0;i<2;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(2+i,1)}
    gl.bindVertexArray(null);
    // The weather windows are a program of their own: if a phone refuses it, the blocks stay and the small weather objects appear.
    wxp=null;try{if(WX)wxp=WX.make(gl,P,ok=>{if(!ok)wxp=null;if(host&&gl)read(false);moving=true;kick()})}catch(e){console.log('board: weather as small objects',e&&e.message)}
    if(!cv.dataset.on){cv.dataset.on='1';
      cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=wxp=null;if(host)host.removeAttribute('data-gl');reset()});
      cv.addEventListener('webglcontextrestored',()=>{page='';attach()})}
    return true;
  }catch(e){failed=true;gl=null;console.log('board: CSS fallback',e&&e.message);return false}
}
function reset(){for(const c of cells)c.style.transform='';if(plane)plane.style.transform=''}

const KIND={early:1,mid:2,night:3,off:4};
/* Read what the DOM says: position, shift, flags. Nothing here is computed from the roster itself. */
function read(first){
  if(!host||!plane)return;
  const list=[...plane.querySelectorAll('.v4-cell')],PW=plane.offsetWidth,PH=plane.offsetHeight;if(!list.length||!PW)return;
  const marking=!!plane.querySelector('.v4-cell.marked');mode=host.closest('[data-cal-mode]')?.dataset.calMode||'month';
  dim=[7,Math.round(list.length/7)];
  const old=tiles,a=list[0],b=list[1],c=list[7];cells=list;
  cellHalf=[a.offsetWidth/2,a.offsetHeight/2];
  const [ax,ay]=place(a),px=b?place(b)[0]-ax:50,py=c?place(c)[1]-ay:a.offsetHeight+5;
  grid=[ax+cellHalf[0]-px/2-PW/2,ay+cellHalf[1]-py/2-PH/2,px,py];
  tiles=list.map((el,i)=>{
    const [ex,ey]=place(el),cl=el.classList,kind=[...cl].map(k=>KIND[k.replace('v4-s-','')]).find(Boolean)||0;
    const wx=wxp&&mode!=='people'?WX.parse(el.dataset.wxp):null,today=cl.contains('today'),adj=cl.contains('adj')&&!wx,mark=cl.contains('marked'),dimmed=marking&&!mark,chosen=cl.contains('sel');
    const heat=mode==='people'?(cl.contains('unknown')?-.0:Number(el.querySelector('.c-leave b')?.textContent)||0):-1;
    let half=adj?3:kind===4||!kind?4.5:7.5;if(mode==='people')half=adj?3:4.5+Math.min(heat,5)*2.2;if(today)half=Math.max(half,8.5);if(mark)half+=2.5;if(dimmed)half=Math.min(half,3.4);
    const o=old[i]||{half,z:-20,vz:0,lift:0,press:0,flip:0,wait:0},same=wx&&o.wx&&o.key===el.dataset.date;
    return {el,key:el.dataset.date,x:ex+cellHalf[0]-PW/2,y:ey+cellHalf[1]-PH/2,kind,prev:o.kind??kind,today,wasToday:o.today,adj,mark,dimmed,heat,chosen,want:half,half:o.half,z:o.z,vz:o.vz,lift:o.lift,press:0,flip:o.flip||0,wait:o.wait,css:null,wx,show:same?o.show:0,grow:same?o.grow:0,seed:h(i),i};
  });
  live=tiles.reduce((n,x)=>n+(x.wx?1:0),0);falling=tiles.some(x=>x.wx&&(x.wx.a[1]>0||x.wx.b[2]>0));if(wxp?.ready)host.dataset.panes='1';else host.removeAttribute('data-panes');
  // One glass-fibre rail per unbroken run of the same shift inside a week.
  segs=[];
  if(mode!=='people')for(let r=0;r<dim[1];r++){let s=0;for(let k=1;k<=7;k++){const A=tiles[r*7+s],B=tiles[r*7+k];if(k<7&&B&&A&&B.kind===A.kind&&B.kind)continue;
    if(A&&A.kind){const E=tiles[r*7+k-1];let live=0;for(let q=s;q<k;q++)if(tiles[r*7+q].today)live=1;segs.push({a:A.x-cellHalf[0]+8,b:E.x+cellHalf[0]-8,y:A.y+cellHalf[1]-5.4,kind:A.kind,from:r*7+s,to:r*7+k-1,live})}s=k}}
  const now=host.closest('.v4-month')?.dataset.page||'';
  if(first||now!==page){
    const dir=pending||0;
    tiles.forEach((x,i)=>{const col=i%7,row=i/7|0;
      if(still()){x.flip=0;x.z=0;x.half=x.want}
      else if(!page||!old.length){x.z=-20;x.vz=0;x.wait=(col+row*1.35)*.017;x.flip=0;x.prev=x.kind} // a wave from the top left; every date is on its block, readable, from the first frame
      else{x.flip=Math.PI*(dir<0?-1:1);x.wait=(dir<0?col:6-col)*.032+row*.02}});
    if(page&&old.length&&!still()&&host.dataset.gl){const g=plane;g.classList.remove('turn-l','turn-r');void g.offsetWidth;g.classList.add(dir<0?'turn-l':'turn-r');setTimeout(()=>g.classList.remove('turn-l','turn-r'),900)}
    if(dir)cam.vdrag=dir*-10;pending=0;page=now;
  }else tiles.forEach(x=>{if(!x.flip)x.prev=x.kind});
  moving=true;
}
// preserve-3d turns the week rows into offset parents, so add the offsets up to the board itself.
const place=el=>{let x=0,y=0;for(let n=el;n&&n!==plane;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return [x,y]};
const h=i=>{const s=Math.sin(i*12.9898+4.1)*43758.5453;return s-Math.floor(s)};

function readSky(now){
  if(now-sky.at<1500)return;sky.at=now;
  let mode='none',solar=null,cover=30;
  try{mode=root.WxFx?.getMode?.()||'none'}catch{}
  try{if(typeof wxData!=='undefined'&&wxData){solar=NatureEffects.solarPosition(Date.now(),wxData.lat,wxData.lon);const v=_wxCurrentView(wxData);cover=Number(v.cloud??30);
    // Same reading as the page background; the user's weather-effect switch applies here too.
    if(mode==='none'&&!_wxStale())mode=NatureEffects.classify(v.code,v.temp??20,v.wind??0)}
    if(typeof isFxEnabled==='function'&&!isFxEnabled('weather'))mode='none'}catch{}
  const hr=new Date().getHours()+new Date().getMinutes()/60,el=solar?solar.elevation:Math.sin((hr-6)/12*Math.PI)*60,az=(solar?solar.azimuth:90+(hr-6)*15)*Math.PI/180;
  const day=Math.max(0,Math.min(1,(el+6)/18)),gold=Math.max(0,1-Math.abs(el-3)/13),c=cover/100*.55,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  // Always lit from the far edge of the table so bevels never read as dents; east/west and height are real.
  const lx=el>-6?Math.sin(az)*.85:-.42,lz=el>-6?.42+Math.max(0,Math.sin(el*Math.PI/180))*.62:.72,ly=-.62,n=Math.hypot(lx,ly,lz);
  sky.l=[lx/n,ly/n,lz/n];
  let col=mix([.52,.64,1.],[1.05,1.02,.96],day);col=mix(col,[1.35,.80,.46],gold*.72*(1-c));sky.c=col.map(v=>v*(1-c*.5*day)*(.86+.34*day));
  sky.top=mix(mix([.030,.055,.15],[.20,.40,.74],day),[.40,.47,.56],c*day);
  sky.hor=mix(mix(mix([.09,.14,.28],[.58,.74,.90],day),[.95,.52,.30],gold*.75*(1-c)),[.52,.58,.64],c*day);sky.night=1-day;
  sky.wetT={drizzle:.32,rain:.62,heavy:.95,storm:.9,typhoon:1,hail:.55}[mode]||0;sky.snowT=mode==='snow'?1:0;sky.fogT=mode==='fog'?1:0;sky.storm=['storm','typhoon'].includes(mode)?1:0;
}
function rot(){
  const a=cam.x*Math.PI/180,b=cam.y*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  // CSS rotateX(a) rotateY(b), column-major for GL
  return new Float32Array([cb,sa*sb,-ca*sb, 0,ca,sa, sb,-sa*cb,ca*cb]);
}
function size(){
  const w=host.offsetWidth+BLEED*2,h2=host.offsetHeight+BLEED*2,q=low()||level>0;dpr=Math.min(root.devicePixelRatio||1,q?(level===1&&!low()?2:1.25):live?3:2.25);
  const area=w*h2*dpr*dpr;if(area>1.5e6)dpr*=Math.sqrt(1.5e6/area);
  W=w;H=h2;const a=Math.round(w*dpr),b=Math.round(h2*dpr);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}
}
function step(dt,now){
  let busy=false;const s=still();
  cam.vdrag+=(-cam.vdrag*9)*dt;const swayX=s?0:Math.sin(now/3900)*.55,swayY=s?0:Math.sin(now/5100)*1.1;
  cam.tx=REST_X*Math.min(1,(330/Math.max(1,plane.offsetHeight))**.8)+cam.gy*5+swayX; // taller boards lean less, so the front row stays on screen
  cam.ty=cam.gx*6.5+swayY+cam.drag*.16+cam.vdrag;
  const k=s?1:1-Math.exp(-dt*9);cam.x=ease(cam.x,cam.tx,k);cam.y=ease(cam.y,cam.ty,k);
  if(Math.abs(cam.drag)>.5||Math.abs(cam.vdrag)>.2)busy=true;
  for(const r of rip)if(r.t<2.5){r.t+=dt;busy=true}
  for(const x of tiles){
    if(x.wait>0){x.wait-=dt;busy=true;if(!s)continue}
    const lt=x.chosen?1:0;
    if(s){x.half=x.want;x.lift=lt;x.z=0;x.flip=0;x.press=0;x.show=x.grow=1;continue}
    if(x.wx&&wxp?.ready){x.show=Math.min(1,x.show+dt/.7);x.grow=Math.min(1,x.grow+dt/3.4)} // the sky opens, then the ice takes its time
    const f=1-Math.exp(-dt*13);x.half=ease(x.half,x.want,f);x.lift=ease(x.lift,lt,1-Math.exp(-dt*15));
    if(x.z){x.vz+=(-x.z*190-x.vz*19)*dt;x.z+=x.vz*dt;if(Math.abs(x.z)<.05&&Math.abs(x.vz)<.5)x.z=x.vz=0;busy=true}
    if(x.flip){const d=x.flip>0?1:-1;x.flip-=d*dt*(6.2+Math.abs(x.flip)*1.6);if(x.flip*d<.02){x.flip=0;x.prev=x.kind}busy=true}
    x.press=ease(x.press,0,1-Math.exp(-dt*6));
    if(Math.abs(x.half-x.want)>.05||Math.abs(x.lift-lt)>.01||x.press>.02)busy=true;
  }
  const w=s?1:1-Math.exp(-dt*1.6);sky.wet=ease(sky.wet,sky.wetT||0,w);sky.snow=ease(sky.snow,sky.snowT||0,w*.6);sky.fog=ease(sky.fog,sky.fogT||0,w);
  flash*=Math.exp(-dt*7);if(sky.storm&&!s){nextFlash-=dt;if(nextFlash<0){flash=1;nextFlash=3+Math.random()*7}}
  return busy;
}
let moonAt=0,moonIs=.5;const moonNow=()=>{if(Date.now()-moonAt>36e5)try{moonAt=Date.now();moonIs=root.NatureEffects.moonPhase(moonAt)}catch{}return moonIs};
function pose(x){const float=x.lift*13;return {zc:x.half+float+x.z,top:x.half*2+float+x.z}}
function draw(now){
  size();const t=(now-t0)/1000%1200,R=rot(),PW=plane.offsetWidth,PH=plane.offsetHeight,q=low()||level>1?0:1;
  const inst=new Float32Array(MAX*16),info=new Float32Array(MAX*4);
  tiles.forEach((x,i)=>{
    if(i>=MAX)return;const p=pose(x),up=x.flip?Math.sin(Math.abs(x.flip))*15:0,vis=x.wait>0&&x.z<-20?0:1,flags=(x.today?1:0)+(x.adj?2:0)+(x.mark?4:0)+(x.dimmed?8:0);
    inst.set([x.x,x.y,vis?cellHalf[0]:0.01,vis?cellHalf[1]:0.01, p.zc+up,Math.max(1.2,x.half),x.flip,0, x.kind,x.prev,flags,0, x.lift,x.heat,i+x.seed*.98,x.press],i*16);
    const glow=x.today?1:x.lift>.02?.95*x.lift:x.mark?.62:x.adj||x.dimmed?.0:x.kind===4||!x.kind?.05:.20;
    info.set([p.top+up,glow*(x.flip?.4:1),x.today?9:x.kind,vis*(x.flip?Math.abs(Math.cos(x.flip)):1)],i*4);
  });
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const rp=new Float32Array(16);rip.forEach((r,i)=>rp.set([r.x,r.y,r.t,r.t<2.5?r.a:0],i*4));
  const common=({p,u})=>{gl.useProgram(p);const f=(n,...v)=>{if(u[n]!==undefined&&u[n]!==null)gl['uniform'+v.length+'f'](u[n],...v)};
    gl.uniformMatrix3fv(u.uRot,false,R);f('uRes',W,H);f('uShift',cam.drag*.30);f('uTm',t);f('uL',...sky.l);f('uLc',...sky.c);f('uSky',...sky.top);f('uHor',...sky.hor);
    f('uWet',sky.wet);f('uSnow',sky.snow);f('uFog',sky.fog);f('uFlash',flash);f('uNight',sky.night);f('uQ',q);f('uGrid',...grid);f('uCell',...cellHalf);f('uHalf',PW/2+22,PH/2+22);
    if(u.uDim)gl.uniform2i(u.uDim,dim[0],dim[1]);if(u.uTile)gl.uniform4fv(u.uTile,info);if(u.uRip)gl.uniform4fv(u.uRip,rp)};
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);common(pr.table);gl.bindVertexArray(vao.table);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  common(pr.tile);
  // A block is a closed body seen through its own glass: without this its far side was painted first and shone through as bright wedges.
  gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW);gl.cullFace(gl.BACK);
  gl.bindVertexArray(vao.tile);gl.bindBuffer(gl.ARRAY_BUFFER,buf.inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,inst);gl.drawElementsInstanced(gl.TRIANGLES,buf.n,gl.UNSIGNED_SHORT,0,Math.min(MAX,tiles.length));gl.disable(gl.CULL_FACE);
  if(live&&wxp)wxp.draw(common,tiles.filter(x=>x.wx&&!(x.wait>0&&x.z<-20)).map(x=>({x:x.x,y:x.y,hw:cellHalf[0],hh:cellHalf[1],z:pose(x).zc+(x.flip?Math.sin(Math.abs(x.flip))*15:0),half:Math.max(1.2,x.half),flip:x.flip,
    show:x.show*(x.dimmed?.30:1)*Math.max(0,Math.min(1,(Math.cos(x.flip)-.05)*4)),grow:x.grow,seed:x.seed,today:x.today,kind:x.kind,wx:x.wx})),{day:1-sky.night,still:still(),wide:document.documentElement.lang==='id',moon:moonNow()});
  if(segs.length){
    const d=new Float32Array(MAX*8);let n=0;
    for(const s of segs){const own=tiles.slice(s.from,s.to+1);if(own.some(x=>x.flip||x.wait>0||Math.abs(x.z)>4))continue;
      const base=own.filter(x=>!x.today&&x.lift<.5),z=Math.max(...(base.length?base:own).map(x=>x.half*2))+1.6,A=own[0],strong=A.mark?1.25:A.dimmed?.2:.92,solid=A.dimmed?.2:own.every(x=>x.adj)?.28:A.kind===4?.42:1;
      d.set([s.a,s.b,s.y,z, s.kind,strong,solid,s.live&&!still()?1:0],n++*8);if(n>=MAX)break}
    if(n){common(pr.rail);gl.depthMask(false);gl.bindVertexArray(vao.rail);gl.bindBuffer(gl.ARRAY_BUFFER,buf.rail);gl.bufferSubData(gl.ARRAY_BUFFER,0,d);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.depthMask(true)}
  }
  gl.bindVertexArray(null);
  /* The words ride on the blocks. They stay in ONE flat layer (separate 3D layers per date blur the type),
     lying at the height of an ordinary block. A block that is higher or lower gets the exact homothety that
     maps its top face onto that plane as seen from the camera, so words and glass never drift apart. */
  plane.style.transform=`translateX(${(cam.drag*.30).toFixed(2)}px) rotateX(${cam.x.toFixed(3)}deg) rotateY(${cam.y.toFixed(3)}deg) translateZ(${FACE}px)`;
  const eye=[R[2]*P,R[5]*P,R[8]*P];
  tiles.forEach(x=>{
    const dz=pose(x).top-FACE,k=(eye[2]-FACE)/(eye[2]-FACE-dz),tx=(x.x-eye[0])*(k-1),ty=(x.y-eye[1])*(k-1),c=x.css||(x.css=[0,0,1]);
    if(Math.abs(c[0]-tx)<.22&&Math.abs(c[1]-ty)<.22&&Math.abs(c[2]-k)<.004)return;
    x.css=[tx,ty,k];x.el.style.transform=`translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(4)})`;
  });
}
function blocked(){return document.hidden||!seen||!!(root.MyShiftCovered?root.MyShiftCovered():document.querySelector('#mr .modal-bg,dialog[open]'))||document.body.classList.contains('scene-theatre')}
function loop(now){
  raf=0;if(!gl||!host||!host.isConnected||blocked())return;
  // A phone that cannot keep up loses resolution first, then the layers inside the glass, then idle motion.
  if(prevTick&&now-prevTick<400){ema+=(now-prevTick-ema)*.05;slow=ema>38?slow+1:0;if(slow>70&&level<3&&!root.MyShiftBoard?.hold){level++;slow=0;ema=20}}prevTick=now;
  const dt=Math.min(.05,(now-last)/1000||.016),gap=moving?0:low()||level>1?64:falling&&!level?15:32; // rain and snow fall at 60 a second, everything else is content with 30
  if(now-last>=gap-2){readSky(now);moving=step(dt,now);draw(now);last=now}
  if((still()||level>2)&&!moving)return;
  raf=requestAnimationFrame(loop);
}
function kick(){prevTick=0;if(gl&&!raf&&host)raf=requestAnimationFrame(loop)}
const io=root.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.target===host){seen=e.isIntersecting;if(seen)kick()}}):null;
const ro=root.ResizeObserver?new ResizeObserver(()=>{if(host&&gl){read(false);kick()}}):null;
function attach(){
  const el=document.querySelector('.cal-board');
  if(el===host&&el&&(!gl||el.contains(cv)))return;
  if(io&&host)io.unobserve(host);if(ro)ro.disconnect();
  if(!el){host=plane=null;cells=[];return}
  const again=!!host;host=el;plane=el.querySelector('.v4-cells');seen=true;
  if(!init()){el.removeAttribute('data-gl');return}
  el.prepend(cv);if(!el.dataset.gl)el.dataset.gl='1';if(io)io.observe(el);if(ro)ro.observe(el);
  if(!again){page='';tiles=[]}
  read(!again);sky.at=0;last=0;
  // Pose the words in this same frame, so a refresh never shows them flat for a moment.
  const now=performance.now();readSky(now);if(blocked()){tiles.forEach(x=>{x.wait=0;x.z=0;x.flip=0;x.half=x.want;x.lift=x.chosen?1:0})}step(.001,now);draw(now);kick();
}
const app=document.getElementById('app');if(app&&root.MutationObserver)new MutationObserver(attach).observe(app,{childList:true,subtree:true});
const mr=document.getElementById('mr');if(mr&&root.MutationObserver)new MutationObserver(kick).observe(mr,{childList:true});
document.addEventListener('visibilitychange',kick);document.addEventListener('myshift:panorama-end',kick);
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;cam.gx=Math.max(-1,Math.min(1,e.gamma/30));cam.gy=Math.max(-1,Math.min(1,((e.beta||45)-45)/-34))},{passive:true});
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&host){const r=host.getBoundingClientRect();cam.gx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));cam.gy=-Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1))*.6}},{passive:true});
calmQ.addEventListener?.('change',()=>{read(false);kick()});
root.MyShiftBoard={
  ready:()=>!!gl, // the page markup can then arrive with data-gl already set, so it is styled once, not twice
  refresh(){if(gl&&host){read(false);kick()}},
  turn(dir){pending=dir},
  drag(dx){cam.drag=Math.max(-150,Math.min(150,dx));moving=true;kick()},
  release(){if(cam.drag){cam.vdrag=cam.drag*.08;cam.drag=0;moving=true;kick()}},
  touch(key,amp=1){const x=tiles.find(v=>v.key===key);if(!x||still())return;rip[ripAt=(ripAt+1)%4]={x:x.x,y:x.y,t:0,a:amp};x.press=1;moving=true;kick()},
  state:()=>({gl:!!gl,failed,level,ema:Math.round(ema),tiles:tiles.length,weather:live,windows:!!wxp?.ready,unseen:tiles.filter(x=>x.wait>0&&x.z<-20).length,page,cam:{...cam},sky:{...sky},canvas:cv?[cv.width,cv.height]:null}),
  _age(s){t0-=s*1000}, // tests: as if the page had been open for longer
  _sky(o){Object.assign(sky,o);sky.at=1e12}
};
attach();
})(window);
