/* radar/scene.js · 立體氣象沙盤（WebGL2，無函式庫）
   座標：1 單位＝一張 z6 圖磚（5.625 度經度，臺灣緯度約 573 公里）；x 向東、z 向南、y 向上；原點＝圖磚 (53,27) 中心
   層次：地形＋海底 → 雨區貼地色 → 雨柱與雲層（體積光線步進，低解析度離屏）→ 縣市線、雨絲、光柱 → 文字（2D 畫布）
   沒有 WebGL2 時由 Flat 畫同一份資料的平面圖，介面相同 */
(function(root){
'use strict';
const V=root.RADAR_VERSION||'',IMG='images/radar3d/',KM=573,REG=1.5,N=1536; // N：雷達場邊長（像素）＝3 單位
const MID=[-.5,-.375,1,1],HI=[-.296875,-.171875,.5,.6875];
const FOV=34*Math.PI/180,FF=1/Math.tan(FOV/2),clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
/* 雨勢色階：地圖、圖例、時間軸共用這一份 */
const STOPS=[[8,155,231,255,0],[14,155,231,255,.5],[18,86,200,255,.82],[25,34,142,255,.92],[30,20,190,140,.95],[35,96,224,74,.96],[40,255,225,74,.97],[45,255,160,46,.98],[50,255,75,62,1],[56,224,36,120,1],[62,198,59,255,1],[72,246,214,255,1]];
function rain(d){if(d<=STOPS[0][0])return[155,231,255,0];for(let i=1;i<STOPS.length;i++)if(d<=STOPS[i][0]){const a=STOPS[i-1],b=STOPS[i],t=(d-a[0])/(b[0]-a[0]);return[1,2,3,4].map(k=>mix(a[k],b[k],t))}return STOPS[STOPS.length-1].slice(1)}
const css=(d,o)=>{const c=rain(d);return`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${(o===undefined?c[3]:o).toFixed(3)})`};

const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`,COMMON=`
uniform mat4 uVP;uniform vec3 uEye;uniform float uZ,uTime;
const float REG=1.5;
vec2 fuv(vec2 w){return (w+REG)/(2.*REG);}
`;
const TERR_VS=HEAD+COMMON+`layout(location=0) in vec2 a;uniform sampler2D uH;uniform float uGeo;out vec2 w;out float hy;
void main(){w=a;vec2 u=a-vec2(-.5,-.375);float h=0.;if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)h=texture(uH,u).r;h=h*h*.034*uGeo;hy=h;gl_Position=uVP*vec4(a.x,h*uZ,a.y,1.);}`;
const TERR_FS=HEAD+COMMON+`in vec2 w;in float hy;out vec4 o;
uniform sampler2D uWide,uMid,uHi,uH,uLit,uLitW,uField,uPal;uniform float uDay,uGeo,uRain,uCloud,uSweep,uGold;uniform vec3 uSky,uSunC;uniform vec2 uSun,uMe,uPin;uniform vec4 uOn;
float box(vec2 p,vec2 a,vec2 s,float m){vec2 d=min(p-a,a+s-p);return clamp(min(d.x,d.y)/m,0.,1.);}
float ring(float d,float r,float t){float f=fwidth(d)*t;return smoothstep(f,0.,abs(d-r));}
void main(){
  vec3 c=texture(uWide,(w+1.5)/3.).rgb;float lit=0.,sd=-20.;
  vec2 m=w-vec2(-.5,-.375);
  if(uGeo>.5){
    float bm=box(w,vec2(-.5,-.375),vec2(1.),.06),bh=box(w,vec2(-.296875,-.171875),vec2(.5,.6875),.02);
    vec2 dx=dFdx(w),dy=dFdy(w);
    if(bm>0.)c=mix(c,textureGrad(uMid,m,dx,dy).rgb,bm);
    if(bh>0.)c=mix(c,textureGrad(uHi,(w-vec2(-.296875,-.171875))/vec2(.5,.6875),dx/vec2(.5,.6875),dy/vec2(.5,.6875)).rgb,bh);
    lit=mix(textureGrad(uLitW,(w+1.5)/3.,dx/3.,dy/3.).r,textureGrad(uLit,m,dx,dy).r,bm);
    if(bm>0.)sd=(textureLod(uH,m,0.).g*255.-128.)/8.;
  }
  c=pow(c,vec3(2.2));float lum=dot(c,vec3(.21,.72,.07));
  float water=smoothstep(.2,-.5,sd)*uGeo;
  // 白天：略降彩度，讓雨區顏色跳出來；夜晚：月光藍＋真實夜間燈光
  vec3 day=mix(vec3(lum),c,.80)*mix(vec3(1.),uSunC,.55)*.86;
  vec3 ngt=(vec3(lum)*vec3(.24,.38,.62)*.95+c*.12)+vec3(.004,.010,.022);
  float tw=.86+.14*sin(uTime*2.1+dot(w,vec2(731.,517.)));
  ngt+=pow(lit,2.6)*vec3(1.,.57,.18)*(.18+1.1*lum)*tw*1.15+lit*vec3(.10,.045,.01);
  vec3 col=mix(ngt,day,uDay);
  // 水面：細波反光，只在海上
  vec2 q=w*210.;float wv=sin(q.x*1.3+uTime*.7+sin(q.y*.8-uTime*.4)*1.7)*sin(q.y*1.7-uTime*.6+sin(q.x*.6+uTime*.3)*1.9);
  float wf=clamp(1.35-max(fwidth(q.x),fwidth(q.y))*1.5,0.,1.);wv*=wf;
  vec3 vd=normalize(uEye-vec3(w.x,0.,w.y));vec3 hv=normalize(vd+normalize(vec3(uSun.x,.75,uSun.y)));
  float gl=pow(max(0.,hv.y+wv*.012),220.)*wf;
  col+=water*(gl*mix(.018,.11,uDay)+max(0.,wv-.72)*.02*mix(.4,1.,uDay)*clamp((1.1-length(uEye-vec3(w.x,0.,w.y)))*2.,0.,1.))*mix(vec3(.6,.75,1.),uSunC,uDay);
  // 岸邊往外推的浪線
  if(sd>-4.5&&sd<.0)col+=smoothstep(.75,1.,sin(sd*4.2-uTime*1.1))*exp(sd*.8)*.10*mix(vec3(.35,.55,.7),vec3(.8,1.,1.),uDay);
  vec4 f=texture(uField,fuv(w));
  // 雲影
  float sh=texture(uField,fuv(w+uSun*.055*uZ)).g;col*=1.-.34*sh*uCloud;
  // 雨區貼地色：和圖例同一份色階
  vec4 p=texture(uPal,vec2(f.r,.5));vec3 pc=pow(p.rgb,vec3(2.2));
  col=mix(col,pc*mix(.62,.80,uDay),p.a*.66*uRain);
  // 距離圈與掃描
  if(uOn.x>.5){float d=length(w-uMe)*${KM}.;
    float g=ring(d,25.,1.4)*.5+ring(d,50.,1.5)*.55+ring(d,100.,1.6)*.6;
    float an=atan(w.x-uMe.x,uMe.y-w.y),s=fract((uSweep-an)/6.2831853);
    float inr=step(d,100.);col+=vec3(.20,.95,.62)*(g*.34+smoothstep(0.,.012,s)*pow(1.-s,16.)*.07*inr*uOn.z*smoothstep(0.,12.,d));
    float pr=fract(uTime*.32);col+=vec3(.30,1.,.70)*ring(d,pr*18.,3.)*(1.-pr)*.8*uOn.z;}
  if(uOn.y>.5){float d=length(w-uPin)*${KM}.;float pr=fract(uTime*.5);col+=vec3(1.,.78,.36)*(ring(d,pr*14.,3.)*(1.-pr)*.9);}
  float e=max(abs(w.x),abs(w.y)),fog=smoothstep(1.02,1.47,e);
  float far=smoothstep(1.1,3.2,length(uEye-vec3(w.x,0.,w.y)));
  col=mix(col,uSky,max(fog,far*.55));
  o=vec4(pow(max(col,0.),vec3(1./2.2)),1.);
}`;
const QUAD_VS=HEAD+`out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,.99999,1.);}`;
/* 某一時刻的雨區：兩張實測沿移動方向互推，中間不跳格；推估越遠越模糊 */
const FIELD_FS=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uA,uB,uFlow,uCl;uniform vec4 uT;uniform vec2 uHas;
float bs(sampler2D t,vec2 p,float k){vec2 n=vec2(textureSize(t,0)),q=p*n-.5,i=floor(q),f=q-i;vec2 f2=f*f,f3=f2*f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=i-1.+w1/g0+.5,h1=i+1.+w3/g1+.5;
 vec2 c=q+.5;h0=(c+(h0-c)*k)/n;h1=(c+(h1-c)*k)/n;
 return (texture(t,vec2(h0.x,h0.y)).r*g0.x+texture(t,vec2(h1.x,h0.y)).r*g1.x)*g0.y+(texture(t,vec2(h0.x,h1.y)).r*g0.x+texture(t,vec2(h1.x,h1.y)).r*g1.x)*g1.y;}
void main(){vec2 fl=texture(uFlow,u).xy;float r=0.;
 if(uHas.x>.5){r=bs(uA,u-fl*uT.x,uT.w);if(uT.z>0.)r=mix(r,bs(uB,u-fl*uT.y,uT.w),uT.z);}
 float c=uHas.y>.5?bs(uCl,u,1.):0.;o=vec4(r,c,0.,1.);}`;
const VOL_FS=HEAD+COMMON+`in vec2 u;out vec4 o;uniform sampler2D uField,uPal,uNoise;uniform mat4 uInv;uniform float uDay,uRain,uCloud,uFlash;uniform vec3 uSunC;uniform vec2 uSun;uniform vec4 uFocus;
float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec4 b=uInv*vec4(u*2.-1.,1.,1.);vec3 d=normalize(b.xyz/b.w-uEye);if(d.y>-.02){o=vec4(0.);return;}
  float Y=.108*uZ,t0=max(0.,(Y-uEye.y)/d.y),t1=(0.-uEye.y)/d.y;
  float L=t1-t0,dt=L/float(STEPS),t=t0+dt*h(gl_FragCoord.xy);
  vec4 R=vec4(0.),C=vec4(0.);float up=-d.y; // up：越俯視越接近 1
  for(int i=0;i<STEPS;i++,t+=dt){
    vec3 p=uEye+d*t;if(abs(p.x)>1.45||abs(p.z)>1.45)continue;float y=p.y/uZ;vec2 q=fuv(p.xz),f=texture(uField,q).rg;
    if(uCloud>0.&&y>.048&&f.g>.03&&C.a<.97){
      float n=texture(uNoise,p.xz*3.1/ (.35+.65*uZ)+vec2(uTime*.0011,0.)).r*.62+texture(uNoise,p.xz*8.7+vec2(0.,uTime*.0017)).r*.38;
      float th=.004+.046*smoothstep(.02,.95,f.g)*(.35+n*.95),k=(y-.052)/th;
      float dn=smoothstep(-.10,.12,k)*smoothstep(1.,.45,k)*smoothstep(.05,.45,f.g*(.45+n*1.1));
      if(dn>0.){float s=texture(uField,fuv(p.xz+uSun*.02*uZ)).g;
        float li=clamp(.42+.62*k+(f.g-s)*1.1,.18,1.15);
        vec3 cc=mix(vec3(.17,.23,.36)*(.40+li*1.25),mix(vec3(.50,.58,.70),uSunC*1.02,li),uDay);
        float a=(1.-exp(-dn*dt/uZ*62.))*(1.-C.a);C+=vec4(cc*a,a);}
    }
    if(uRain>0.&&y<.05&&f.r>.24&&R.a<.985){
      float z=f.r*85.-10.,tp=.008+.031*smoothstep(12.,58.,z);
      float dn=smoothstep(10.5,17.,z)*smoothstep(tp+.002,tp-.006,y);
      if(dn>0.){float s=texture(uField,fuv(p.xz+uSun*.012*uZ)).r*85.-10.;
        vec4 pc=texture(uPal,vec2(f.r,.5));vec3 k=pow(pc.rgb,vec3(2.2));
        float hi=clamp(y/tp,0.,1.),li=.58+.40*hi+clamp((z-s)*.030,-.22,.34);
        // 雨柱的直向紋理：往下落的雨幕
        float st=texture(uNoise,vec2(dot(p.xz,vec2(9.7,6.1)),y*3.2+uTime*.11)).r;
        k=k*li*mix(1.12,1.12,uDay)*(.90+.20*st)+pc.rgb*pow(hi,5.)*.10;
        float a=(1.-exp(-dn*dt/uZ*mix(80.,190.,smoothstep(16.,42.,z))*mix(.55,1.,hi)*mix(1.,.62,1.-up)))*(1.-R.a);R+=vec4(k*a,a);}
    }
  }
  vec3 g=uEye+d*t1;float nr=smoothstep(uFocus.w*1.05,uFocus.w*.30,length(g.xz-uFocus.xy));
  float ck=uCloud*mix(1.,.55,nr)*(1.-.62*R.a);C*=ck;R*=uRain;
  float e=smoothstep(1.47,1.1,max(abs(g.x),abs(g.z)));
  o=(C+R*(1.-C.a))*e;o.rgb=pow(max(o.rgb/max(o.a,1e-4),0.),vec3(1./2.2))*o.a;
}`;
const COPY_FS=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uT;void main(){vec2 p=1./vec2(textureSize(uT,0));o=texture(uT,u)*.28;for(int i=0;i<4;i++){float s=i<2?1.:-1.;vec2 a=(i&1)==0?vec2(s,0.):vec2(0.,s);o+=texture(uT,u+a*p*1.1)*.11+texture(uT,u+vec2(a.x+a.y,a.y-a.x)*p*1.2)*.07;}}`;
const SKY_FS=HEAD+`in vec2 u;out vec4 o;uniform vec3 uTop,uLow;uniform float uDay,uTime,uAsp;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=mix(uLow,uTop,smoothstep(.62,1.02,u.y));vec2 g=vec2(u.x*uAsp,u.y)*70.;vec2 i=floor(g),f=fract(g)-.5;float r=h(i);
 c+=(1.-uDay)*step(.93,r)*smoothstep(.16,.0,length(f))*(.35+.35*sin(uTime*1.4+r*90.))*smoothstep(.7,.95,u.y);o=vec4(pow(c,vec3(1./2.2)),1.);}`;
const LINE_VS=HEAD+COMMON+`layout(location=0) in vec4 s;layout(location=1) in float k;uniform sampler2D uH;uniform vec2 uRes;uniform vec4 uW;uniform vec4 uA;out float al;out float ed;flat out float kk;
float H(vec2 a){vec2 u=a-vec2(-.5,-.375);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;float h=textureLod(uH,u,0.).r;return h*h*.034;}
void main(){int v=gl_VertexID;vec2 a=s.xy,b=s.zw;vec4 A=uVP*vec4(a.x,(H(a)+.0006)*uZ,a.y,1.),B=uVP*vec4(b.x,(H(b)+.0006)*uZ,b.y,1.);
 int K=int(k+.5);float w=K==0?uW.x:K==1?uW.y:K==2?uW.z:uW.w;al=K==0?uA.x:K==1?uA.y:K==2?uA.z:uA.w;kk=k;
 vec2 d=(B.xy/B.w-A.xy/A.w)*uRes;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float e=(v&1)==0?-1.:1.;vec4 P=v<2?A:B;float ext=v<2?-1.:1.;
 ed=e;P.xy+=(n*e*(w*.5+.6)+d*ext*.5)/uRes*2.*P.w;P.z-=.0004*P.w;gl_Position=al>0.&&A.w>0.&&B.w>0.?P:vec4(2.,2.,2.,1.);}`;
const LINE_FS=HEAD+`in float al;in float ed;flat in float kk;out vec4 o;uniform float uDay;void main(){vec3 c=kk<.5?mix(vec3(.55,.86,.92),vec3(.93,1.,.98),uDay):kk>2.5?vec3(.42,1.,.74):vec3(1.);float a=al*smoothstep(1.,.45,abs(ed));o=vec4(c*a,a);}`;
const DROP_VS=HEAD+COMMON+`layout(location=0) in vec4 r;uniform sampler2D uField;uniform vec2 uC,uRes;uniform float uSize,uAmt;out float al;
void main(){int v=gl_VertexID;vec2 p=uC+(fract(r.xy-uC/uSize)-.5)*uSize;float z=textureLod(uField,fuv(p),0.).r*85.-10.;float g=smoothstep(14.,46.,z);
 float tp=(.012+.040*smoothstep(12.,58.,z))*uZ,sp=.75+r.w*.6,y=tp*(1.-fract(r.z+uTime*sp));float len=(.0028+.0055*g)*uZ;
 al=(r.w<.22+g?1.:0.)*smoothstep(13.,20.,z)*uAmt*smoothstep(0.,.15,y/tp)*(.45+.5*g);
 vec4 A=uVP*vec4(p.x,y,p.y,1.),B=uVP*vec4(p.x,y+len,p.y,1.);vec2 d=(B.xy/B.w-A.xy/A.w)*uRes;float l=length(d);d=l>1e-4?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);
 vec4 P=v<2?A:B;P.xy+=n*((v&1)==0?-1.:1.)*(.9+.7*g)/uRes*2.*P.w;gl_Position=al>.01?P:vec4(2.,2.,2.,1.);}`;
const DROP_FS=HEAD+`in float al;out vec4 o;void main(){o=vec4(vec3(.86,.95,1.)*al,al*.6);}`;
/* 雨區移動方向：貼在雨區上方往前流動的箭號 */
const FLOW_VS=HEAD+COMMON+`layout(location=0) in vec2 r;uniform sampler2D uField,uFlow;uniform vec2 uC;uniform float uStep,uAmt;out vec2 q;out float al;
void main(){vec2 g=(floor(uC/uStep)+r)*uStep;vec2 f=textureLod(uFlow,fuv(g),0.).xy;float l=length(f);vec2 d=l>1e-7?f/l:vec2(0.);float ph=fract(uTime*.35+fract(sin(dot(r,vec2(12.9,78.2)))*437.5));
 vec2 p=g+d*(ph-.5)*uStep*.7;float z=textureLod(uField,fuv(p),0.).r*85.-10.;al=smoothstep(14.,20.,z)*sin(ph*3.14159)*uAmt*smoothstep(.0000010,.0000045,l);
 float y=(.011+.032*smoothstep(12.,58.,z))*uZ;int v=gl_VertexID;q=vec2((v&1)==0?-1.:1.,v<2?-1.:1.);vec2 n=vec2(-d.y,d.x);p+=(n*q.x+d*q.y)*uStep*.13;
 gl_Position=al>.01?uVP*vec4(p.x,y,p.y,1.):vec4(2.,2.,2.,1.);}`;
const FLOW_FS=HEAD+`in vec2 q;in float al;out vec4 o;void main(){float d=abs(q.y-.45+abs(q.x)*.95);float a=smoothstep(.34,.20,d)*step(abs(q.x),.86)*al;o=vec4(vec3(1.)*a,a);}`;
const BEAM_VS=HEAD+COMMON+`uniform vec4 uB;uniform vec2 uRes;out vec2 q;void main(){int v=gl_VertexID;q=vec2((v&1)==0?-1.:1.,v<2?0.:1.);vec4 P=uVP*vec4(uB.x,uB.z+q.y*.085*uZ,uB.y,1.);P.x+=q.x*uB.w/uRes.x*2.*P.w;gl_Position=P;}`;
const BEAM_FS=HEAD+`in vec2 q;out vec4 o;uniform vec3 uCol;void main(){float a=(pow(1.-abs(q.x),3.)*.55+pow(max(0.,1.-abs(q.x)*3.5),2.)*.8)*pow(1.-q.y,1.4);o=vec4(uCol*a,a*.35);}`;

function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function inv(m){const a=Array.from(m,Number),o=new Float32Array(16),M=[];for(let r=0;r<4;r++)M.push([a[r],a[4+r],a[8+r],a[12+r],+(r===0),+(r===1),+(r===2),+(r===3)]);
  for(let i=0;i<4;i++){let p=i;for(let r=i+1;r<4;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];const k=M[i][i]||1e-12;for(let c=0;c<8;c++)M[i][c]/=k;for(let r=0;r<4;r++)if(r!==i){const f=M[r][i];if(f)for(let c=0;c<8;c++)M[r][c]-=f*M[i][c]}}
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=M[r][4+c];return o}
/* 太陽高度／方位（NOAA 近似式） */
function sun(ms,lat,lon){const d=ms/86400000-10957.5,g=(357.529+.98560028*d)*Math.PI/180,L=(280.459+.98564736*d)*Math.PI/180,l=L+(1.915*Math.sin(g)+.02*Math.sin(2*g))*Math.PI/180,e=.40909,dec=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),H=((18.697374558+24.06570982441908*d)*15+lon)*Math.PI/180-ra,p=lat*Math.PI/180;
  return{el:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H)),az:Math.atan2(-Math.sin(H)*Math.cos(dec),Math.sin(dec)*Math.cos(p)-Math.cos(dec)*Math.cos(H)*Math.sin(p))}}
const ORG={x:53.5,y:27.5};
function toW(lat,lon){const n=64,p=lat*Math.PI/180;return[(lon+180)/360*n-ORG.x,(1-Math.asinh(Math.tan(p))/Math.PI)/2*n-ORG.y]}
function toLL(x,z){const n=64;return[Math.atan(Math.sinh(Math.PI*(1-2*(z+ORG.y)/n)))*180/Math.PI,(x+ORG.x)/n*360-180]}
const img=src=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('image '+src));i.src=src});

/* ── 相機與手勢：GL 與平面共用 ── */
class View{
  constructor(host,canvas,over){
    this.host=host;this.cv=canvas;this.ov=over;this.cx=over.getContext('2d');
    this.cam={x:-.17,z:.09,d:2.6,tilt:.35,az:0};this.vel={x:0,z:0};this.fly_=null;this.pads={t:120,b:180};this.reduce=root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.minutes=0;this.show={rain:true,cloud:true,path:false,names:true};this.me=null;this.pin=null;this.geo=null;this.taiwan=true;this.dirty=true;this.moved=0;this.clock=0;this.meTown=null;
    this.touches=new Map();this.bind();this.resize();
    this.tick=this.tick.bind(this);this.last=0;requestAnimationFrame(this.tick);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){this.last=0;this.dirty=true;requestAnimationFrame(this.tick)}});
  }
  resize(){const r=this.host.getBoundingClientRect(),dpr=Math.min(this.maxDpr||2.5,root.devicePixelRatio||1);this.w=Math.max(1,r.width);this.h=Math.max(1,r.height);this.dpr=dpr;
    for(const c of[this.cv,this.ov]){const W=Math.round(this.w*dpr),H=Math.round(this.h*dpr);if(c.width!==W||c.height!==H){c.width=W;c.height=H}}this.sized&&this.sized();this.dirty=true;this.moved++}
  zs(){return clamp(this.cam.d/.85,.30,1)}
  matrices(){
    const c=this.cam,st=Math.sin(c.tilt),ct=Math.cos(c.tilt),sa=Math.sin(c.az),ca=Math.cos(c.az),E=[c.x+c.d*st*sa,c.d*ct,c.z+c.d*st*ca],F=[-st*sa,-ct,-st*ca],R=[ca,0,-sa],U=[R[1]*F[2]-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]-R[1]*F[0]];
    const asp=this.w/this.h,s=(this.pads.b-this.pads.t)/this.h,q=(this.pads.l||0)/this.w,n=c.d*.04,f=c.d*3+5;this.sh=s;this.sq=q;
    const V=new Float32Array([R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-(R[0]*E[0]+R[1]*E[1]+R[2]*E[2]),-(U[0]*E[0]+U[1]*E[1]+U[2]*E[2]),F[0]*E[0]+F[1]*E[1]+F[2]*E[2],1]);
    const P=new Float32Array([FF/asp,0,0,0,0,FF,0,0,-q,-s,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0]);
    this.E=E;this.B={F,R,U};this.VP=mul(P,V);this.INV=inv(this.VP);return this.VP;
  }
  project(x,y,z){const m=this.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5*this.w+.5*this.w,.5*this.h-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5*this.h,w]}
  ground(px,py){this.matrices();const nx=(px/this.w*2-1-(this.sq||0))*(this.w/this.h)/FF,ny=(1-py/this.h*2-this.sh)/FF,{F,R,U}=this.B,d=[F[0]+R[0]*nx+U[0]*ny,F[1]+R[1]*nx+U[1]*ny,F[2]+R[2]*nx+U[2]*ny];if(d[1]>-.03)return null;const t=-this.E[1]/d[1];return[this.E[0]+d[0]*t,this.E[2]+d[2]*t]}
  limit(){const c=this.cam;c.x=clamp(c.x,-1.15,1.15);c.z=clamp(c.z,-1.1,1.1);c.d=clamp(c.d,.24,3);c.tilt=clamp(c.tilt,0,1.08);this.dirty=true;this.moved++}
  fly(to,ms){const f=Object.assign({},this.cam);let az=to.az===undefined?f.az:to.az;while(az-f.az>Math.PI)az-=2*Math.PI;while(az-f.az<-Math.PI)az+=2*Math.PI;const t=Object.assign({},f,to,{az});this.vel.x=this.vel.z=0;
    if(this.reduce||!ms){Object.assign(this.cam,t);this.fly_=null;this.limit();return}this.fly_={f,t,k:0,ms};this.dirty=true}
  bind(){
    const el=this.host,T=this.touches,pt=e=>{const r=el.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};let down=null,tapT=0,tapP=null,two=null;
    const start2=()=>{const[a,b]=[...T.values()];two={d:Math.hypot(a.x-b.x,a.y-b.y),an:Math.atan2(b.y-a.y,b.x-a.x),y:(a.y+b.y)/2,cam:Object.assign({},this.cam),g:this.ground((a.x+b.x)/2,(a.y+b.y)/2),mode:0,a:{x:a.x,y:a.y},b:{x:b.x,y:b.y}}};
    el.addEventListener('pointerdown',e=>{if(e.target!==el&&e.target!==this.cv&&e.target!==this.ov)return;try{el.setPointerCapture(e.pointerId)}catch(_){}
      T.set(e.pointerId,pt(e));this.fly_=null;this.vel.x=this.vel.z=0;const p=pt(e);
      if(T.size===1){down={x:p.x,y:p.y,t:e.timeStamp,moved:false,btn:e.button,cam:Object.assign({},this.cam)};this.grab=this.ground(p.x,p.y)}else{down&&(down.moved=true);start2()}this.touching=true});
    el.addEventListener('pointermove',e=>{if(!T.has(e.pointerId))return;const p=pt(e),o=T.get(e.pointerId);T.set(e.pointerId,p);
      if(T.size===1&&down){if(!down.moved&&Math.hypot(p.x-down.x,p.y-down.y)<9)return;if(!down.moved){down.moved=true;this.grab=this.ground(p.x,p.y);this.onmove&&this.onmove()}
        if(down.btn===2||e.ctrlKey){this.cam.az=down.cam.az-(p.x-down.x)*.008;this.cam.tilt=down.cam.tilt+(p.y-down.y)*-.006;this.limit();return}
        const g=this.ground(p.x,p.y);if(g&&this.grab){const dx=this.grab[0]-g[0],dz=this.grab[1]-g[1],m=this.cam.d*.25;this.cam.x+=clamp(dx,-m,m);this.cam.z+=clamp(dz,-m,m);const now=performance.now(),dt=Math.max(8,now-(this.mt||now-16));this.mt=now;this.vel.x=mix(this.vel.x,dx/dt,.4);this.vel.z=mix(this.vel.z,dz/dt,.4);this.limit()}}
      else if(T.size===2&&two){const[a,b]=[...T.values()],d=Math.hypot(a.x-b.x,a.y-b.y),an=Math.atan2(b.y-a.y,b.x-a.x),y=(a.y+b.y)/2;let da=an-two.an;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
        if(!two.mode){ // 兩指的事件是分開到的：等兩指都動了，再分辨是一起上下（傾斜）還是縮放旋轉
          const ax=a.x-two.a.x,ay=a.y-two.a.y,bx=b.x-two.b.x,by=b.y-two.b.y,ma=Math.hypot(ax,ay),mb=Math.hypot(bx,by),hi=Math.max(ma,mb);if(hi<9||(Math.min(ma,mb)<5&&hi<26))return;
          two.mode=ay*by>0&&Math.abs(ay)>Math.abs(ax)*1.4&&Math.abs(by)>Math.abs(bx)*1.4&&Math.min(ma,mb)>hi*.4?2:1;this.onmove&&this.onmove()}
        if(two.mode===2){this.cam.tilt=two.cam.tilt-(y-two.y)*.0075;this.limit()}
        else{this.cam.d=clamp(two.cam.d*two.d/Math.max(20,d),.24,3);this.cam.az=two.cam.az-da;const g=this.ground((a.x+b.x)/2,y);if(g&&two.g){this.cam.x+=two.g[0]-g[0];this.cam.z+=two.g[1]-g[1]}this.limit()}}});
    const up=e=>{if(!T.has(e.pointerId))return;T.delete(e.pointerId);
      if(T.size===1){const p=[...T.values()][0];this.grab=this.ground(p.x,p.y);two=null;this.vel.x=this.vel.z=0;return}
      if(T.size===0){this.touching=false;const now=e.timeStamp;if(down&&!down.moved&&e.type==='pointerup'&&now-down.t<450){const p=pt(e);
          if(now-tapT<320&&tapP&&Math.hypot(p.x-tapP.x,p.y-tapP.y)<34){clearTimeout(this.tapTimer);tapT=0;const g=this.ground(p.x,p.y);if(g)this.fly({x:mix(this.cam.x,g[0],.55),z:mix(this.cam.z,g[1],.55),d:Math.max(.24,this.cam.d*.55)},420)}
          else{tapT=now;tapP=p;clearTimeout(this.tapTimer);this.tapTimer=setTimeout(()=>{const g=this.ground(p.x,p.y);if(g&&this.ontap)this.ontap(g[0],g[1])},330)}}
        else if(performance.now()-(this.mt||0)>60)this.vel.x=this.vel.z=0;down=null;two=null}};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('wheel',e=>{e.preventDefault();const p=pt(e),g=this.ground(p.x,p.y);this.fly_=null;this.cam.d=clamp(this.cam.d*Math.exp(e.deltaY*.0012),.24,3);const h=this.ground(p.x,p.y);if(g&&h){this.cam.x+=g[0]-h[0];this.cam.z+=g[1]-h[1]}this.limit()},{passive:false});
    el.addEventListener('keydown',e=>{const s=this.cam.d*.08,k={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];if(k){this.cam.x+=k[0];this.cam.z+=k[1]}else if(e.key==='+'||e.key==='=')this.cam.d*=.85;else if(e.key==='-')this.cam.d*=1.18;else return;e.preventDefault();this.limit()});
  }
  tick(now){
    if(document.hidden||this.dead){this.last=0;return}requestAnimationFrame(this.tick);
    const dt=this.last?Math.min(80,now-this.last):16;this.last=now;
    if(this.fly_){const f=this.fly_;f.k=Math.min(1,f.k+dt/f.ms);const e=f.k<.5?4*f.k**3:1-Math.pow(-2*f.k+2,3)/2;for(const k of['x','z','tilt','az'])this.cam[k]=mix(f.f[k],f.t[k],e);this.cam.d=Math.exp(mix(Math.log(f.f.d),Math.log(f.t.d),e));this.dirty=true;this.moved++;if(f.k>=1){this.fly_=null;this.onrest&&this.onrest()}}
    else if(!this.touching&&(Math.abs(this.vel.x)+Math.abs(this.vel.z))>1e-7*this.cam.d){this.cam.x+=this.vel.x*dt;this.cam.z+=this.vel.z*dt;const k=Math.exp(-dt/210);this.vel.x*=k;this.vel.z*=k;if(Math.abs(this.vel.x)+Math.abs(this.vel.z)<4e-5*this.cam.d)this.vel.x=this.vel.z=0;this.limit()}
    // 靜止時的環境動態降到約 30 張／秒；減少動態時只在有變化才畫
    this.idle=(this.idle||0)+dt;const busy=this.dirty||this.touching;if(!busy&&(this.reduce||this.quiet||this.idle<31))return;
    if(!this.reduce)this.clock+=Math.min(.1,this.idle/1000);this.idle=0;this.dirty=false;this.matrices();
    const t=performance.now();this.draw(dt);if(this.seen!==this.moved||this.ovDirty||this.show.path||(this.pin&&!this.reduce&&false)){this.seen=this.moved;this.ovDirty=false;this.overlay()}
    this.onframe&&this.onframe(performance.now()-t,dt);
  }
  /* 文字層：縣市／鄉鎮名、距離圈、雲路徑 */
  overlay(){
    const c=this.cx,dp=this.dpr,d=this.cam.d;c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,this.w,this.h);this.under&&this.under(c);
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const used=[],top=this.pads.t+12,bot=this.h-this.pads.b-10,Z=this.zs();
    const put=(x,z,txt,size,wt,col,halo,y,force)=>{const p=this.project(x,(y||0)*Z,z);if(!p||p[0]<-10||p[0]>this.w+10||p[1]<top||p[1]>bot)return false;c.font=`${wt} ${size}px system-ui,"Noto Sans TC","Noto Sans CJK TC",sans-serif`;const w=c.measureText(txt).width/2+4,h=size*.62+2,b=[p[0]-w,p[1]-h,p[0]+w,p[1]+h];
      if(b[0]<2||b[2]>this.w-2)return false;if(!force&&used.some(q=>q[0]<b[2]&&q[2]>b[0]&&q[1]<b[3]&&q[3]>b[1]))return false;used.push(b);c.lineWidth=3.4;c.strokeStyle=halo;c.strokeText(txt,p[0],p[1]);c.fillStyle=col;c.fillText(txt,p[0],p[1]);return true};
    for(const b of this.avoid||[])used.push(b);
    if(this.me){const p=this.project(this.me[0],0,this.me[1]);if(p)used.push([p[0]-30,p[1]-46,p[0]+30,p[1]+20])}
    if(this.pin){const p=this.project(this.pin[0],0,this.pin[1]);if(p)used.push([p[0]-20,p[1]-40,p[0]+20,p[1]+8])}
    if(this.show.path&&this.path)this.drawPath(c);if(this.show.rain&&this.bolts&&this.bolts.length)this.drawBolts(c,Z);
    const G=this.geo;if(G&&this.taiwan&&this.show.names){const K=G.k,zh=this.zh!==false,near=d<.62;
      const cs=G.counties.map((q,i)=>[q,i]).sort((a,b)=>b[0][4]-a[0][4]);
      if(near){for(const q of G.towns){if(this.meTown&&q===this.meTown)continue;if(q[5]*Math.pow(.62/d,2)<700&&d>.34)continue;put(q[3]/K,q[4]/K,zh?q[0]:q[1],d<.4?12:11,600,'rgba(238,246,250,.92)','rgba(6,14,24,.62)',.006)}}
      for(const[q]of cs)put(q[2]/K,q[3]/K,zh?q[0]:q[1],near?15:d>1.5?11:13,800,near?'rgba(255,255,255,.62)':'#fff','rgba(6,14,24,.72)',.008);}
    if(this.me&&d<1.5)for(const km of[25,50,100]){if(km/KM/d<.09)continue;const r=km/KM;put(this.me[0]+r*Math.sin(this.cam.az),this.me[1]+r*Math.cos(this.cam.az),km+' km',11,700,'rgba(140,255,204,.95)','rgba(4,18,16,.7)',0)}
    this.onoverlay&&this.onoverlay();
  }
  /* v474 真的雷：氣象署觀測到的每一次。十字＝打到地面，空心圓＝在雲裡；離時間軸那一刻越近越亮，半小時後消失 */
  setBolts(l){this.bolts=(l||[]).map(s=>{const w=toW(s.lat,s.lon);return{x:w[0],z:w[1],t:s.t,g:s.ground}});this.touch()}
  drawBolts(c,Z){
    const ref=this.boltAt||Date.now(),L=[];for(const b of this.bolts){const age=(ref-b.t)/6e4;if(age<-.5||age>30)continue;const p=this.project(b.x,0,b.z);if(p&&p[0]>-20&&p[0]<this.w+20&&p[1]>-20&&p[1]<this.h+20)L.push([b,age,p])}
    if(!L.length)return;L.sort((a,b)=>b[1]-a[1]);if(L.length>1200)L.splice(0,L.length-1200);const k=clamp(8.5/Math.pow(this.cam.d,.5),5,14)*(L.length>250?.8:1);c.save();c.lineCap='round';
    for(const[b,age,p]of L){ // 舊的先畫，新的在上面
      if(age>=15){c.globalAlpha=.62;c.fillStyle='#ff9a45';c.beginPath();c.arc(p[0],p[1],k*.17,0,7);c.fill();continue}
      const hot=age<6,r=k*(hot?.62:.4);c.globalAlpha=hot?1:.88;
      if(hot){const h=c.createRadialGradient(p[0],p[1],0,p[0],p[1],k*1.7);h.addColorStop(0,'rgba(255,246,190,.5)');h.addColorStop(1,'rgba(255,230,140,0)');c.fillStyle=h;c.beginPath();c.arc(p[0],p[1],k*1.7,0,7);c.fill();
        if(b.g){const q=this.project(b.x,.075*Z,b.z);if(q){const g=c.createLinearGradient(p[0],p[1],q[0],q[1]);g.addColorStop(0,'rgba(255,250,210,.95)');g.addColorStop(1,'rgba(190,210,255,0)');c.strokeStyle=g;c.lineWidth=1.8;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}}}
      const mark=()=>{c.beginPath();if(b.g){c.moveTo(p[0]-r,p[1]);c.lineTo(p[0]+r,p[1]);c.moveTo(p[0],p[1]-r);c.lineTo(p[0],p[1]+r)}else c.arc(p[0],p[1],r*.62,0,7);c.stroke()};
      if(hot){c.strokeStyle='rgba(30,20,6,.6)';c.lineWidth=3.8;mark()}c.strokeStyle=hot?'#fffbd6':'#ffd34f';c.lineWidth=hot?2:1.6;mark()}
    c.restore();
  }
  drawPath(c){const P=this.path,Z=this.zs(),q=P.map(p=>this.project(p.x,.03*Z,p.z)).filter(Boolean);if(q.length<2)return;const g=(this.clock*22)%18;
    c.lineCap='round';c.lineWidth=7;c.strokeStyle='rgba(6,16,30,.5)';c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.lineWidth=3.6;c.strokeStyle='#bfe2ff';c.setLineDash([9,9]);c.lineDashOffset=-g;c.stroke();c.setLineDash([]);
    q.forEach((p,i)=>{if(!i)return;c.beginPath();c.arc(p[0],p[1],5,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=2.4;c.strokeStyle='#4a90d9';c.stroke();c.font='800 12px system-ui,sans-serif';c.lineWidth=3.4;c.strokeStyle='rgba(6,14,24,.8)';const t='+'+i+(this.zh!==false?' 時':' jam');c.strokeText(t,p[0]+24,p[1]);c.fillStyle='#d9efff';c.fillText(t,p[0]+24,p[1])})}
  touch(){this.dirty=true;this.ovDirty=true}
  setMe(lat,lon){this.me=toW(lat,lon);this.touch()}
  setPin(p){this.pin=p;this.touch()}
}

/* ── WebGL2 ── */
class Scene extends View{
  static ok(){try{const c=document.createElement('canvas').getContext('webgl2');return!!c}catch(e){return false}}
  constructor(host,canvas,over){
    super(host,canvas,over);const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw new Error('webgl2');
    this.level=3;this.maxDpr=2.5;this.slow=0;this.fast=0;this.tex={};this.f={a:-1,b:-1};this.frames=[];this.vals=new Map();this.hasCloud=false;this.sunAt=0;
    this.build();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;this.onlost&&this.onlost()});
    this.resize();
  }
  prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error('radar shader: '+gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('radar link: '+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}}
  t2(o){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const w=o.wrap?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    if(o.src)gl.texImage2D(gl.TEXTURE_2D,0,o.i||gl.RGBA8,o.f||gl.RGBA,o.t||gl.UNSIGNED_BYTE,o.src);else gl.texImage2D(gl.TEXTURE_2D,0,o.i||gl.RGBA8,o.w,o.h,0,o.f||gl.RGBA,o.t||gl.UNSIGNED_BYTE,o.data||null);if(o.mip){gl.generateMipmap(gl.TEXTURE_2D);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}return t}
  build(){
    const gl=this.gl;this.P={terr:this.prog(TERR_VS,TERR_FS),field:this.prog(QUAD_VS,FIELD_FS),copy:this.prog(QUAD_VS,COPY_FS),sky:this.prog(QUAD_VS,SKY_FS),line:this.prog(LINE_VS,LINE_FS),drop:this.prog(DROP_VS,DROP_FS),flow:this.prog(FLOW_VS,FLOW_FS),beam:this.prog(BEAM_VS,BEAM_FS)};this.volume();
    this.none=gl.createVertexArray();
    // 地形網格：臺灣範圍密、外海疏
    const ax=(a,b)=>{const o=[-1.5,-1.2,-.95,-.75,-.6];const n=this.level>1?300:170;for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);for(const v of[.6,.75,.95,1.2,1.5])if(v>b)o.push(v);return o.filter((v,i,q)=>v<a?v<a-.02||i===0:true).sort((x,y)=>x-y)},X=ax(-.5,.5),Y=ax(-.375,.625),v=new Float32Array(X.length*Y.length*2),ix=new Uint32Array((X.length-1)*(Y.length-1)*6);let k=0;for(const y of Y)for(const x of X){v[k++]=x;v[k++]=y}k=0;for(let j=0;j<Y.length-1;j++)for(let i=0;i<X.length-1;i++){const a=j*X.length+i;ix.set([a,a+X.length,a+1,a+1,a+X.length,a+X.length+1],k);k+=6}
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);this.mesh={vao,n:ix.length};
    const inst=(arr,size)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,size,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);return{vao:a,n:arr.length/size}};
    const r=new Float32Array(2600*4).map(()=>Math.random());this.drops=inst(r,4);const g=[];for(let y=-7;y<=7;y++)for(let x=-6;x<=6;x++)g.push(x,y);this.chev=inst(new Float32Array(g),2);gl.bindVertexArray(null);
    // 色階、雜訊、空白貼圖
    const pal=new Uint8Array(256*4);for(let i=0;i<256;i++){const c=rain(i/3-10);pal.set([c[0],c[1],c[2],c[3]*255],i*4)}
    const ns=128,ff=new Float32Array(ns*ns);for(let o=0,am=1,s=4;o<5;o++,am*=.55,s*=2){const l=new Float32Array(s*s).map(()=>Math.random());for(let y=0;y<ns;y++)for(let x=0;x<ns;x++){const fx=x/ns*s,fy=y/ns*s,i=fx|0,j=fy|0,a=fx-i,b2=fy-j,u=a*a*(3-2*a),w=b2*b2*(3-2*b2),L=(p,q)=>l[(q%s)*s+p%s];ff[y*ns+x]+=am*mix(mix(L(i,j),L(i+1,j),u),mix(L(i,j+1),L(i+1,j+1),u),w)}}
    let lo=1e9,hi=-1e9;for(const q of ff){lo=Math.min(lo,q);hi=Math.max(hi,q)}const nb=new Uint8Array(ns*ns).map((_,i)=>(ff[i]-lo)/(hi-lo)*255);
    const T=this.tex,z=new Uint8Array([0]);T.pal=this.t2({w:256,h:1,data:pal});T.noise=this.t2({w:ns,h:ns,data:nb,i:gl.R8,f:gl.RED,wrap:true,mip:true});T.zero=this.t2({w:1,h:1,data:z,i:gl.R8,f:gl.RED});T.navy=this.t2({w:1,h:1,data:new Uint8Array([18,58,86,255])});
    T.flow=this.t2({w:1,h:1,data:new Float32Array([0,0]),i:gl.RG16F,f:gl.RG,t:gl.FLOAT});
    for(const k of['wide','mid','hi'])T[k]=T.navy;T.h=this.t2({w:1,h:1,data:new Uint8Array([0,0,0,255])});T.lit=T.litW=T.cloud=T.zero;
    this.fieldN=0;this.fieldTarget(this.level>1?1536:768);
  }
  volume(){const s=this.level>2?40:this.level>1?30:18;this.P.vol=this.prog(QUAD_VS,VOL_FS.replace(/STEPS/g,s))}
  fieldTarget(n){const gl=this.gl;if(this.fieldN===n)return;this.fieldN=n;this.tex.field=this.t2({w:n,h:n,i:gl.RG8,f:gl.RG});this.fbF=this.fbF||gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex.field,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.stale=true}
  sized(){const gl=this.gl;if(!gl)return;const k=[.30,.34,.42,.5][this.level],w=Math.max(8,Math.round(this.cv.width*k)),h=Math.max(8,Math.round(this.cv.height*k));if(this.vw===w&&this.vh===h)return;this.vw=w;this.vh=h;if(this.tex.vol)gl.deleteTexture(this.tex.vol);this.tex.vol=this.t2({w,h});this.fbV=this.fbV||gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbV);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex.vol,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  async loadGround(){
    const gl=this.gl,put=async(k,n,o)=>{try{const i=await img(IMG+n+'.webp?v='+V);this.tex[k]=this.t2(Object.assign({src:i},o));this.touch();return true}catch(e){return false}};
    const a=await put('wide','relief-wide',{mip:true});await Promise.all([put('mid','relief-mid',{mip:true}),put('h','height',{}),put('lit','lights',{mip:true}),put('litW','lights-wide',{mip:true})]);await put('hi','relief',{mip:true});return a}
  setWide(c){this.tex.wide=this.t2({src:c,mip:true});this.touch()}
  setGeo(G){this.geo=G;const K=G.k,gl=this.gl,seg=[];const add=(a,k)=>{let x=a[0],y=a[1];for(let i=2;i<a.length;i+=2){const X=x+a[i],Y=y+a[i+1];seg.push(x/K,y/K,X/K,Y/K,k);x=X;y=Y}};G.arcs.forEach((a,i)=>add(a,G.kind[i]));this.lines=this.segs(seg);this.touch()}
  segs(s){const gl=this.gl,a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(s),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.vertexAttribDivisor(0,1);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);gl.vertexAttribDivisor(1,1);gl.bindVertexArray(null);return{vao:a,n:s.length/5}}
  setTown(t){this.meTown=t;const G=this.geo;if(!t||!G){this.town=null;return}const K=G.k,s=[];for(const r of t[6])for(const i of r){const a=G.arcs[i>=0?i:~i];let x=a[0],y=a[1];for(let q=2;q<a.length;q+=2){const X=x+a[q],Y=y+a[q+1];s.push(x/K,y/K,X/K,Y/K,3);x=X;y=Y}}this.town=this.segs(s);this.touch()}
  setFrames(fr){const gl=this.gl,keep=new Set(fr.map(f=>f.time));for(const[t,x]of this.vals)if(!keep.has(t)){gl.deleteTexture(x);this.vals.delete(t)}for(const f of fr)if(!this.vals.has(f.time))this.vals.set(f.time,this.t2({w:N,h:N,data:f.data,i:gl.R8,f:gl.RED}));else if(f.fresh){gl.bindTexture(gl.TEXTURE_2D,this.vals.get(f.time));gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RED,gl.UNSIGNED_BYTE,f.data)}this.frames=fr;this.stale=true;this.touch()}
  setMotion(m){const gl=this.gl;if(!m){this.tex.flow=this.t2({w:1,h:1,data:new Float32Array([0,0]),i:gl.RG16F,f:gl.RG,t:gl.FLOAT})}else{const u=new Float32Array(m.uv.length);for(let i=0;i<u.length;i++)u[i]=m.uv[i]/m.n;this.tex.flow=this.t2({w:m.grid,h:m.grid,data:u,i:gl.RG16F,f:gl.RG,t:gl.FLOAT})}this.moving=!!m;this.stale=true;this.touch()}
  setCloud(data,n){const gl=this.gl;this.hasCloud=!!data;if(data)this.tex.cloud=this.t2({w:n,h:n,data,i:gl.R8,f:gl.RED});this.stale=true;this.touch()}
  setMinutes(m){if(m===this.minutes)return;this.minutes=m;this.stale=true;this.dirty=true}
  bindT(u,list){const gl=this.gl;list.forEach(([n,t],i)=>{if(u[n]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)})}
  env(){const now=Date.now();if(now-this.sunAt<20000&&this.light)return this.light;this.sunAt=now;const ll=toLL(this.me?this.me[0]:-.17,this.me?this.me[1]:.09),s=sun(now,ll[0],ll[1]),e=s.el*180/Math.PI,day=clamp((e+7)/13,0,1),gold=Math.exp(-Math.pow((e-1)/6,2));
    const sc=[mix(1,1.16,gold),mix(.97,.80,gold),mix(.90,.58,gold)],low=[mix(mix(.012,.26,day),.42,gold*.6),mix(mix(.024,.42,day),.24,gold*.6),mix(mix(.050,.56,day),.20,gold*.6)],top=[mix(.004,.07,day),mix(.009,.19,day),mix(.026,.38,day)];
    const el=Math.max(.5,s.el);return this.light={day:day*day*(3-2*day),gold,sc,low,top,sun:e>-6?[Math.sin(s.az)*Math.cos(el),-Math.cos(s.az)*Math.cos(el)]:[-.55,-.45],el:e}}
  common(u){const gl=this.gl;gl.uniformMatrix4fv(u.uVP,false,this.VP);if(u.uEye)gl.uniform3fv(u.uEye,this.E);if(u.uZ)gl.uniform1f(u.uZ,this.zs());if(u.uTime)gl.uniform1f(u.uTime,this.clock)}
  draw(dt){
    const gl=this.gl,T=this.tex,L=this.env(),c=this.cam,on=k=>{const g=this['g_'+k]===undefined?(this.show[k]?1:0):this['g_'+k],t=this.show[k]?1:0,v=this.reduce?t:g+(t-g)*Math.min(1,dt/140);this['g_'+k]=Math.abs(v-t)<.004?t:v;if(v!==t)this.dirty=true;return this['g_'+k]};
    const rn=on('rain'),cl=on('cloud');gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    if(this.stale){this.stale=false;const p=this.P.field,F=this.frames;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbF);gl.viewport(0,0,this.fieldN,this.fieldN);gl.useProgram(p.p);let a=T.zero,b=T.zero,q=[0,0,0,1];
      if(F.length){const s=root.RadarField.locate(F,this.minutes);a=this.vals.get(F[s.a].time)||T.zero;b=this.vals.get(F[s.b].time)||a;q=[s.da,s.db,s.f,s.f||s.a!==F.length-1?1:1+Math.max(0,s.da)*.045]}
      this.bindT(p.u,[['uA',a],['uB',b],['uFlow',T.flow],['uCl',T.cloud]]);gl.uniform4fv(p.u.uT,q);gl.uniform2f(p.u.uHas,F.length?1:0,this.hasCloud?1:0);gl.bindVertexArray(this.none);gl.drawArrays(gl.TRIANGLES,0,3)}
    // 體積層
    const wantVol=(rn>0&&this.frames.length)||(cl>0&&this.hasCloud);
    if(wantVol){const p=this.P.vol,u=p.u;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbV);gl.viewport(0,0,this.vw,this.vh);gl.useProgram(p.p);this.common(u);gl.uniformMatrix4fv(u.uInv,false,this.INV);this.bindT(u,[['uField',T.field],['uPal',T.pal],['uNoise',T.noise]]);gl.uniform1f(u.uDay,L.day);gl.uniform1f(u.uRain,rn);gl.uniform1f(u.uCloud,this.hasCloud?cl:0);gl.uniform3fv(u.uSunC,L.sc);gl.uniform2fv(u.uSun,L.sun);const f=this.pin||this.me||[c.x,c.z];gl.uniform4f(u.uFocus,f[0],f[1],0,Math.min(.62,c.d*.55));gl.bindVertexArray(this.none);gl.drawArrays(gl.TRIANGLES,0,3)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.cv.width,this.cv.height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(this.none);
    {const p=this.P.sky;gl.useProgram(p.p);gl.uniform3fv(p.u.uTop,L.top);gl.uniform3fv(p.u.uLow,L.low);gl.uniform1f(p.u.uDay,L.day);gl.uniform1f(p.u.uTime,this.clock);gl.uniform1f(p.u.uAsp,this.w/this.h);gl.drawArrays(gl.TRIANGLES,0,3)}
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    {const p=this.P.terr,u=p.u,m=this.me||[9,9],n=this.pin||[9,9];gl.useProgram(p.p);this.common(u);this.bindT(u,[['uWide',T.wide],['uMid',T.mid],['uHi',T.hi],['uH',T.h],['uLit',T.lit],['uLitW',T.litW],['uField',T.field],['uPal',T.pal]]);gl.uniform1f(u.uGeo,this.taiwan?1:0);gl.uniform1f(u.uDay,L.day);gl.uniform1f(u.uRain,this.frames.length?rn:0);gl.uniform1f(u.uCloud,this.hasCloud?cl:0);gl.uniform1f(u.uSweep,this.clock*.85);gl.uniform3fv(u.uSky,L.low);gl.uniform3fv(u.uSunC,L.sc);gl.uniform2fv(u.uSun,L.sun);gl.uniform2fv(u.uMe,m);gl.uniform2fv(u.uPin,n);gl.uniform4f(u.uOn,this.me?1:0,this.pin?1:0,this.reduce?0:1,0);gl.bindVertexArray(this.mesh.vao);gl.drawElements(gl.TRIANGLES,this.mesh.n,gl.UNSIGNED_INT,0)}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    if(this.lines&&this.taiwan){const p=this.P.line,u=p.u,d=c.d,nr=clamp((.72-d)/.3,0,1);gl.useProgram(p.p);this.common(u);gl.uniform2f(u.uRes,this.cv.width,this.cv.height);gl.uniform1f(u.uDay,L.day);this.bindT(u,[['uH',T.h]]);const k=this.dpr;gl.uniform4f(u.uW,1.3*k,(1.1+.5*nr)*k,.9*k,2.6*k);gl.uniform4f(u.uA,mix(.62,.5,L.day),mix(.50,.72,nr),.36*nr,.95);gl.bindVertexArray(this.lines.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.lines.n);if(this.town&&d<1.4){gl.bindVertexArray(this.town.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.town.n)}}
    gl.disable(gl.DEPTH_TEST);
    if(wantVol){const p=this.P.copy;gl.useProgram(p.p);this.bindT(p.u,[['uT',T.vol]]);gl.bindVertexArray(this.none);gl.drawArrays(gl.TRIANGLES,0,3)}
    if(rn>0&&this.frames.length&&!this.reduce&&this.level>0){const amt=rn*clamp((1.25-c.d)/.6,0,1);if(amt>.01){const p=this.P.drop,u=p.u;gl.useProgram(p.p);this.common(u);this.bindT(u,[['uField',T.field]]);gl.uniform2f(u.uRes,this.cv.width,this.cv.height);gl.uniform2f(u.uC,c.x,c.z);gl.uniform1f(u.uSize,c.d*1.25);gl.uniform1f(u.uAmt,amt*.75);gl.bindVertexArray(this.drops.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.level>1?this.drops.n:900)}}
    if(rn>0&&this.moving&&this.frames.length){const p=this.P.flow,u=p.u;gl.useProgram(p.p);this.common(u);if(this.reduce)gl.uniform1f(u.uTime,1.43);this.bindT(u,[['uField',T.field],['uFlow',T.flow]]);gl.uniform2f(u.uC,c.x,c.z);gl.uniform1f(u.uStep,clamp(c.d*.085,.024,.14));gl.uniform1f(u.uAmt,rn*.62);gl.bindVertexArray(this.chev.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.chev.n)}
    gl.blendFunc(gl.ONE,gl.ONE);const beam=(q,col,w)=>{const p=this.P.beam,u=p.u;gl.useProgram(p.p);this.common(u);gl.uniform4f(u.uB,q[0],q[1],0,w*this.dpr);gl.uniform2f(u.uRes,this.cv.width,this.cv.height);gl.uniform3fv(u.uCol,col);gl.bindVertexArray(this.none);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
    if(this.me)beam(this.me,[.22,.95,.60],11);if(this.pin)beam(this.pin,[1,.70,.24],10);
    gl.depthMask(true);gl.bindVertexArray(null);
    // 自動畫質：連續偏慢就降一級，不會自己升回去（避免來回跳）
    if(dt>40&&!this.fixed)this.slow+=dt>70?3:1;else this.slow=Math.max(0,this.slow-.5);
    if(this.slow>50&&this.onslow&&this.onslow())this.slow=0;else if(this.slow>50&&this.level>0){this.level--;this.slow=0;this.volume();this.maxDpr=[1.25,1.5,2,2.5][this.level];if(this.level<2)this.fieldTarget(768);this.vw=0;this.resize();this.matrices();this.draw(0)}
  }
  heightAt(){return 0}
}

/* ── 平面備援（沒有 WebGL2）── */
class Flat extends View{
  constructor(h,c,o){super(h,c,o);this.cam.tilt=0;this.flat=true;this.pics={}}
  limit(){this.cam.tilt=0;super.limit()}
  fly(t,m){super.fly(Object.assign({},t,{tilt:0}),m)}
  async loadGround(){const g=async(k,n)=>{try{this.pics[k]=await img(IMG+n+'.webp?v='+V);this.touch()}catch(e){}};await g('wide','relief-wide');await g('mid','relief-mid');await g('hi','relief');return!!this.pics.wide}
  setWide(c){this.pics.wide=c;this.touch()}
  setGeo(G){this.geo=G;const K=G.k;this.paths=[0,1,2].map(k=>{const p=new Path2D();G.arcs.forEach((a,i)=>{if(G.kind[i]!==k)return;let x=a[0],y=a[1];p.moveTo(x/K,y/K);for(let j=2;j<a.length;j+=2){x+=a[j];y+=a[j+1];p.lineTo(x/K,y/K)}});return p});this.touch()}
  setTown(t){this.meTown=t;this.touch()}
  setFrames(f){this.frames=f;this.stale=true;this.touch()}setMotion(m){this.motion=m;this.stale=true;this.touch()}
  setCloud(d,n){this.cloudPic=null;if(d){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),i=x.createImageData(n,n);for(let k=0;k<n*n;k++){i.data[k*4]=i.data[k*4+1]=i.data[k*4+2]=235;i.data[k*4+3]=d[k]*.5}x.putImageData(i,0,0);this.cloudPic=c}this.touch()}
  setMinutes(m){if(m!==this.minutes){this.minutes=m;this.stale=true;this.touch()}}
  paint(){const F=root.RadarField,n=384,c=this.rc=this.rc||Object.assign(document.createElement('canvas'),{width:n,height:n}),x=c.getContext('2d'),im=x.createImageData(n,n),f=this.frames;for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){const v=F.sample(f,this.motion,N,(i+.5)*4,(j+.5)*4,this.minutes);if(v<54)continue;const q=rain(v/3-10);im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=q[3]*225}x.putImageData(im,0,0)}
  draw(){this.ovDirty=true}
  under(c){const s=this.project(1,0,0),o=this.project(0,0,0),k=s[0]-o[0];c.save();c.fillStyle='#0c3047';c.fillRect(0,0,this.w,this.h);c.translate(o[0],o[1]);c.rotate(Math.atan2(s[1]-o[1],s[0]-o[0]));const u=Math.hypot(s[0]-o[0],s[1]-o[1]);c.scale(u,u);c.imageSmoothingQuality='high';const P=this.pics;if(P.wide)c.drawImage(P.wide,-1.5,-1.5,3,3);if(this.taiwan){if(P.mid)c.drawImage(P.mid,MID[0],MID[1],1,1);if(P.hi)c.drawImage(P.hi,HI[0],HI[1],HI[2],HI[3])}c.fillStyle='rgba(5,14,26,.34)';c.fillRect(-1.5,-1.5,3,3);
    if(this.show.cloud&&this.cloudPic)c.drawImage(this.cloudPic,-1.5,-1.5,3,3);if(this.show.rain&&this.frames&&this.frames.length){if(this.stale){this.paint();this.stale=false}c.drawImage(this.rc,-1.5,-1.5,3,3)}
    if(this.paths&&this.taiwan){c.strokeStyle='rgba(200,240,240,.6)';c.lineWidth=1.2/u;c.stroke(this.paths[0]);c.strokeStyle='rgba(255,255,255,.6)';c.stroke(this.paths[1]);if(this.cam.d<.6){c.strokeStyle='rgba(255,255,255,.28)';c.stroke(this.paths[2])}}
    if(this.me){c.strokeStyle='rgba(120,255,196,.6)';c.lineWidth=1.3/u;for(const r of[25,50,100]){c.beginPath();c.arc(this.me[0],this.me[1],r/KM,0,7);c.stroke()}}c.restore()}
}
/* 臺灣以外：用公開高程圖磚即時算一張陰影地形 */
async function remoteGround(tx,ty){
  const c=Object.assign(document.createElement('canvas'),{width:768,height:768}),x=c.getContext('2d',{willReadFrequently:true});const j=[];
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)j.push(img(`https://elevation-tiles-prod.s3.amazonaws.com/terrarium/6/${(tx-1+a+64)%64}/${ty-1+b}.png`).then(i=>x.drawImage(i,a*256,b*256)).catch(()=>{}));await Promise.all(j);
  const d=x.getImageData(0,0,768,768),p=d.data,h=new Float32Array(768*768);for(let i=0;i<h.length;i++)h[i]=p[i*4+3]?p[i*4]*256+p[i*4+1]+p[i*4+2]/256-32768:0;
  for(let y=0;y<768;y++)for(let i=0;i<768;i++){const k=y*768+i,e=h[k],gx=h[y*768+Math.min(767,i+1)]-h[y*768+Math.max(0,i-1)],gy=h[Math.min(767,y+1)*768+i]-h[Math.max(0,y-1)*768+i],s=clamp(.78+(gx+gy)*(e>0?.0011:.00035),.42,1.25),t=e>0?[96+Math.min(90,e*.03),124+Math.min(50,e*.012),84+Math.min(80,e*.03)]:[18+30*Math.exp(e/120),70+70*Math.exp(e/300),104+60*Math.exp(e/500)];const cst=e>0&&(h[y*768+Math.max(0,i-1)]<=0||h[y*768+Math.min(767,i+1)]<=0||h[Math.max(0,y-1)*768+i]<=0||h[Math.min(767,y+1)*768+i]<=0);for(let q=0;q<3;q++)p[k*4+q]=cst?[196,240,236][q]:t[q]*s;p[k*4+3]=255}
  x.putImageData(d,0,0);return c;
}
root.RadarScene={Scene,Flat,toW,toLL,ORG,N,KM,REG,rain,css,STOPS,sun,remoteGround,img};
})(window);
