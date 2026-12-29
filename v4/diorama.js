/* My Shift 444 — 立體長廊：逐時天氣（地景剖面）與潮汐（海面剖面）共用的 WebGL2 場景。
   橫軸就是時間：1 單位＝1 小時＝60 CSS px。鏡頭只做平移、用離軸投影，所以最前面那一面（z=0）與 HTML 的每一格完全對齊，
   氣溫數字可以直接用 CSS 標在稜線上。捲動用瀏覽器原生的橫向捲動（有慣性、能貼齊整點），畫面讀 scrollLeft。
   地形高度＝氣溫、前面水槽的水位＝降雨機率、雲量＝雲量預報、風車轉速＝陣風、天色＝當地太陽高度；潮汐模式的海面高度＝中央氣象署滿乾潮之間的餘弦推估。
   沒有 WebGL2 時改用同一份資料畫平面圖。只讀資料，不發任何請求。 */
(function(root){
'use strict';
const S=60,BASE=92,EY=2.5,D=7,H=36e5,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,two=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
const SHIFT={'早':1,'中':2,'晚':3};
/* ── 純資料：供 HTML、場景與測試共用 ── */
function shiftAt(ms){const d=new Date(ms);for(let k=-1;k<=0;k++){const b=new Date(d.getFullYear(),d.getMonth(),d.getDate()+k),r=getShiftWorkRule(b.getFullYear(),b.getMonth()+1,b.getDate());if(r.isWork){const s=b.getTime()+r.startMinute*6e4;if(ms>=s&&ms<s+r.shiftHours*H)return r.shift||gs(b.getFullYear(),b.getMonth()+1,b.getDate())||'早'}}return ''}
/* 某一天的逐時資料；缺的小時就缺，不補值 */
function hoursOf(d,date){
  if(!d||!Array.isArray(d.hTime))return[];const o=[];
  for(let h=0;h<24;h++){const k=date+'T'+two(h)+':00',i=d.hTime.indexOf(k);if(i<0)continue;const g=a=>num(a&&a[i]),ms=new Date(k).getTime();
    o.push({h,i,ms,temp:g(d.hTemp),code:g(d.hCode),pop:_normalPop(d.hPrec&&d.hPrec[i]),mm:g(d.hRain),gust:g(d.hGust),wind:g(d.hWind),dir:g(d.hWindDir),hum:g(d.hHum),feel:g(d.hFeel),word:d.hText&&d.hText[i]||'',cloud:g(d.hCloud),src:_popSourceAt(d,i),shift:shiftAt(ms)})}
  return o;
}
/* 氣溫 → 稜線高度（單位），前面與 HTML 共用 */
function scaleOf(list){const v=list.map(p=>p.temp).filter(x=>x!==null);if(!v.length)return{lo:0,hi:1,y0:.95,k:.2};const lo=Math.min(...v),hi=Math.max(...v),k=Math.min(.24,1.16/Math.max(1,hi-lo));return{lo,hi,y0:.66+(1.16-(hi-lo)*k)/2,k}}
const yOf=(s,t)=>s.y0+(t-s.lo)*s.k;
/* 潮位：相鄰滿乾潮之間用餘弦（潮汐常用的十二分法即其近似），只在兩個官方值之間成立 */
function tideEvents(d){return !d||!Array.isArray(d.tides)?[]:d.tides.map(x=>({ms:typeof _tideEventTs==='function'?_tideEventTs(x):Date.parse(x.time),h:num(x.height),hi:x.type==='滿潮',time:String(x.time).slice(11,16),date:x.date})).filter(x=>Number.isFinite(x.ms)&&x.h!==null).sort((a,b)=>a.ms-b.ms)}
function tideAt(ev,ms){for(let i=1;i<ev.length;i++){const a=ev[i-1],b=ev[i];if(ms>=a.ms&&ms<=b.ms){if(b.ms-a.ms>10*H)return null;return(a.h+b.h)/2+(a.h-b.h)/2*Math.cos(Math.PI*(ms-a.ms)/(b.ms-a.ms))}}return null}
root.MyShiftDiorama={S,BASE,shiftAt,hoursOf,scaleOf,yOf,tideEvents,tideAt};
if(typeof document==='undefined'||!document.getElementById||typeof requestAnimationFrame!=='function')return;

/* ── 著色器 ── */
const HEAD=`#version 300 es
precision highp float;
uniform vec4 uView;uniform float uC,uTime,uMode,uWind;uniform vec4 uA[40];uniform vec3 uT;uniform vec4 uSea;
const float D=${D}.,EY=${EY};
vec4 P(vec3 p){float w=(D-p.z)/D;const float n=.6,f=5.;float k2=2./(1./f-1./n),k1=-1.-k2/n;return vec4((p.x-uC)*2.*uView.z/uView.x,((uView.w+EY*uView.z)*w+(p.y-EY)*uView.z)*2./uView.y-w,k1*w+k2,w);}
vec4 at(float h){h=clamp(h+8.,0.,38.99);int i=int(h);return mix(uA[i],uA[i+1],fract(h));}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 seg(float e,float a,float b,vec3 A,vec3 B){return mix(A,B,clamp((e-a)/(b-a),0.,1.));}
vec3 skyT(float e){return e<-6.?seg(e,-18.,-6.,vec3(.020,.035,.115),vec3(.075,.105,.30)):e<2.?seg(e,-6.,2.,vec3(.075,.105,.30),vec3(.20,.30,.56)):e<14.?seg(e,2.,14.,vec3(.20,.30,.56),vec3(.22,.46,.78)):seg(e,14.,50.,vec3(.22,.46,.78),vec3(.13,.42,.80));}
vec3 skyL(float e){return e<-6.?seg(e,-18.,-6.,vec3(.060,.090,.22),vec3(.30,.22,.42)):e<2.?seg(e,-6.,2.,vec3(.30,.22,.42),vec3(.98,.58,.36)):e<14.?seg(e,2.,14.,vec3(.98,.58,.36),vec3(.98,.84,.64)):seg(e,14.,50.,vec3(.98,.84,.64),vec3(.70,.87,.98));}
float dayOf(float e){return smoothstep(-7.,11.,e);}
vec3 sunC(float e){return mix(vec3(1.,.50,.22),vec3(1.,.97,.90),smoothstep(0.,24.,e));}
vec3 tone(float s){return s<1.5?vec3(.38,.95,.68):s<2.5?vec3(1.,.74,.38):vec3(.72,.62,1.);}
`;
const SKY_VS=`#version 300 es
void main(){vec2 u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,.9999,1.);}`;
const SKY_FS=HEAD+`out vec4 o;uniform vec4 uSun,uMoon;uniform float uDpr,uFlash;
void main(){
  vec2 q=gl_FragCoord.xy/uDpr;float X=(q.x-uView.x*.5)/uView.z,hy=uView.w+EY*uView.z,Y=(q.y-hy)/uView.z;
  vec4 a=at(uC+X*1.45);float e=a.x*90.,g=clamp(Y/2.7,0.,1.);
  vec3 c=mix(skyL(e),skyT(e),pow(g,.62));float dy=dayOf(e);
  float gray=a.y*.62;c=mix(c,vec3(dot(c,vec3(.33)))*mix(vec3(.62,.72,.95),vec3(.90,.95,1.02),dy),gray*.62);
  // 星星
  vec2 sg=vec2(q.x+uC*9.,q.y)/11.;vec2 id=floor(sg);float r=hs(id);vec2 so=.2+.6*vec2(fract(r*63.),fract(r*145.));
  c+=step(.80,r)*(1.-smoothstep(.02,.115,length(fract(sg)-so)))*(1.-smoothstep(-13.,-3.,e))*(1.-a.y*.85)*smoothstep(.0,.5,g)*(.55+.45*sin(uTime*1.3+r*80.))*vec3(.85,.92,1.);
  // 太陽、月亮
  if(uSun.w>0.){float d=length(q-uSun.xy);vec3 sc=sunC(uSun.z);float vis=uSun.w*(1.-a.y*.42);
    c+=sc*(exp(-d/70.)*.34+exp(-d/22.)*.60)*vis;c=mix(c,mix(sc,vec3(1.),.72),smoothstep(17.5,15.,d)*min(1.,vis*1.5));}
  if(uMoon.w>0.){vec2 m=(q-uMoon.xy)/12.5;float r2=dot(m,m);float d=length(q-uMoon.xy);c+=vec3(.62,.74,1.)*exp(-d/34.)*.22*uMoon.w*(1.-dy*.8);
    if(r2<1.){vec3 n=vec3(m,sqrt(1.-r2));vec3 l=vec3(sin(6.2832*uMoon.z),0.,-cos(6.2832*uMoon.z));float li=smoothstep(-.08,.22,dot(n,l));float cr=.80+.26*fbm(m*2.3+7.);
      vec3 mc=mix(vec3(.10,.13,.24),vec3(.98,.97,.92)*cr,li);c=mix(c,mc,smoothstep(1.,.86,r2)*uMoon.w*(1.-dy*.55)*(.25+.75*li));}}
  // 雲：水平雲層的透視投影，濃淡依那一小時的雲量
  if(Y>.02){float w=2.35/Y;if(w<13.){vec2 p=vec2(uC+X*w,D*w);vec4 b=at(uC+X*min(w,1.6));float eb=b.x*90.;vec2 uvc=vec2(p.x*.52+uTime*.018,p.y*.155);
      float n=fbm(uvc),n2=fbm(uvc+vec2(.14,.10)),th=mix(.80,.20,clamp(b.y,0.,1.));float dn=smoothstep(th,th+.24,n)*smoothstep(.03,.12,b.y);
      float li=clamp(.55+(n-n2)*3.2,.0,1.);float db=dayOf(eb);
      vec3 cl=mix(vec3(.10,.14,.27)+vec3(.12,.15,.24)*li,mix(mix(vec3(.55,.62,.74),vec3(.40,.47,.60),b.z),mix(vec3(1.),sunC(eb),.55),li*(1.-b.z*.45)),db);
      cl+=vec3(1.,.42,.20)*exp(-pow((eb-1.)/6.,2.))*.26*li;cl+=uFlash*vec3(.8,.85,1.)*dn*.8;
      float sg2=uSun.w>0.?exp(-length(q-uSun.xy)/46.)*uSun.w*(1.-a.y*.6):0.;cl+=sunC(uSun.z)*sg2*.75;c=mix(c,cl,dn*smoothstep(13.,4.,w)*.93*(1.-sg2*.82));}}
  c+=uFlash*.16;
  // 地平線的薄霧
  c=mix(c,skyL(e),exp(-abs(Y)*5.)*.42);
  o=vec4(c,1.);}`;
const LAND_VS=HEAD+`layout(location=0) in vec4 a;layout(location=1) in vec3 n;out vec3 w;out vec3 nn;out float k;out float hh;void main(){w=a.xyz;nn=n;k=a.w;hh=a.w>.5?a.w-1.:a.y;gl_Position=P(a.xyz);}`;
const LAND_FS=HEAD+`in vec3 w;in vec3 nn;in float k;in float hh;out vec4 o;uniform float uFlash;
vec3 ramp(float t){vec3 c=mix(vec3(.16,.30,.95),vec3(.13,.60,.98),smoothstep(5.,13.,t));c=mix(c,vec3(.10,.82,.82),smoothstep(13.,18.,t));c=mix(c,vec3(.50,.88,.38),smoothstep(18.,22.,t));c=mix(c,vec3(1.,.80,.22),smoothstep(22.,26.,t));c=mix(c,vec3(1.,.52,.18),smoothstep(26.,31.,t));c=mix(c,vec3(1.,.24,.26),smoothstep(31.,36.,t));return c;}
void main(){
  vec4 a=at(w.x);float e=a.x*90.,dy=dayOf(e),wd=(D-w.z)/D;vec3 c;
  if(k>.5){ // 剖面：每一層＝攝氏 1 度
    float T=uT.x+(w.y-uT.y)/uT.z;vec3 r=ramp(T);float f=clamp(w.y/max(hh,.01),0.,1.);
    c=r*mix(.16,.86,pow(f,1.35));c=mix(c,vec3(.030,.075,.20),(1.-f)*.55);
    float px=fwidth(T),q=abs(fract(T+.5)-.5),five=step(abs(fract(T/5.+.5)-.5)*5.,.5);c+=r*smoothstep(px*1.5,0.,q)*mix(.16,.52,five)*smoothstep(.0,.25,f);
    float st=fbm(vec2(w.x*1.9,w.y*9.));c*=.88+.24*st;
    c*=mix(.74,1.10,dy);
    float d=hh-w.y,p2=fwidth(w.y);c+=mix(vec3(.75,.92,1.),r,.35)*(smoothstep(p2*3.2,p2*1.2,d)*.95+exp(-d*16.)*.26);
    float s=uA[clamp(int(floor(w.x))+8,0,39)].w;if(s>.5&&w.y<.15){float m=smoothstep(.15,.13,w.y);c=mix(c,tone(s)*(.80+.20*smoothstep(.0,.13,w.y)),m*.94);}
  }else{
    vec3 N=normalize(nn);float d=-w.z;vec3 L=normalize(vec3((12.-w.x)*.13,max(.10,sin(e*.01745)),-.10));
    float n=fbm(w.xz*1.7),n2=fbm(w.xz*6.1+3.);
    vec3 gr=mix(vec3(.13,.29,.12),vec3(.33,.42,.16),n);gr=mix(gr,vec3(.42,.37,.24),smoothstep(.52,.75,n2)*.45);gr=mix(gr,vec3(.27,.31,.36),smoothstep(.80,.50,N.y)*.7);
    float T=uT.x+(w.y-uT.y)/uT.z;gr=mix(gr,ramp(T),.10);
    float li=max(dot(N,L),0.);vec3 amb=mix(vec3(.11,.17,.36),mix(vec3(.50,.60,.74),skyT(e),.4),dy);
    float cs=1.-.42*smoothstep(.42,.70,fbm(vec2(w.x*.52+uTime*.018,w.z*.4)))*a.y;
    vec3 dayc=gr*(amb*.92+sunC(e)*li*1.42*cs*(1.-a.y*.45)),ng=gr*vec3(.42,.60,1.10)*(.40+.42*max(N.y,0.));
    c=mix(ng,dayc,dy);c+=sunC(e)*pow(1.-max(N.y,0.),2.)*.10*exp(-pow((e-3.)/8.,2.));
    // 道路：上班的那幾小時會亮
    float rd=smoothstep(.215,.19,abs(d-.47));if(rd>0.){float s=uA[clamp(int(floor(w.x))+8,0,39)].w;vec3 rc=mix(vec3(.075,.095,.14),vec3(.24,.27,.33),dy);
      float cen=smoothstep(.030,.018,abs(d-.47))*step(.42,fract(w.x*3.-uTime*(s>.5?.55:0.)));rc=mix(rc,vec3(.85,.88,.92)*mix(.55,1.,dy),cen*.8);
      if(s>.5){vec3 tc=tone(s);rc=mix(rc,tc*.42,.55)+tc*(smoothstep(.10,.19,abs(d-.47))*.75+cen*.5);}c=mix(c,rc,rd);}
    c+=uFlash*.22*max(N.y,0.);
    float edge=smoothstep(.05,.0,d);c=mix(c,c*1.35+.04,edge*.6);
    vec3 fogc=mix(skyL(e),skyT(e),.25);fogc=mix(fogc,vec3(dot(fogc,vec3(.33)))*mix(vec3(.62,.72,.95),vec3(.95,.98,1.03),dy),a.y*.4);c=mix(c,fogc,smoothstep(1.35,3.35,wd)*.86);
  }
  o=vec4(c,1.);}`;
/* 小物件：樹、房子、風車、漁船、蚵架，全部是實體網格 */
const OBJ_VS=HEAD+`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 i;layout(location=4) in vec4 j;out vec3 w;out vec3 nn;out vec4 cc;
void main(){vec3 q=p,m=n;float g=c.a;if(g>1.5&&g<2.5){float s=sin(j.x),k=cos(j.x);vec2 r=q.xy-vec2(0.,1.);q.xy=vec2(k*r.x-s*r.y,s*r.x+k*r.y)+vec2(0.,1.);m.xy=vec2(k*m.x-s*m.y,s*m.x+k*m.y);}
 float a=j.y,s2=sin(a),k2=cos(a);q=vec3(k2*q.x+s2*q.z,q.y,-s2*q.x+k2*q.z);m=vec3(k2*m.x+s2*m.z,m.y,-s2*m.x+k2*m.z);
 if(j.z!=0.){float s=sin(j.z),k=cos(j.z);q.xy=vec2(k*q.x-s*q.y,s*q.x+k*q.y);m.xy=vec2(k*m.x-s*m.y,s*m.x+k*m.y);}
 q=q*i.w;if(g>2.5)q.x+=sin(uTime*(1.+uWind*.05)+i.x*3.1)*q.y*q.y*.05*min(uWind*.05,1.6);q+=i.xyz;w=q;nn=m;cc=c;if(g>2.5)cc.rgb*=.82+.36*fract(i.x*7.13+i.z*3.7);gl_Position=P(q);}`;
const OBJ_FS=HEAD+`in vec3 w;in vec3 nn;in vec4 cc;out vec4 o;
void main(){vec4 a=at(w.x);if(uMode>.5)a=at(uC);float e=a.x*90.,dy=dayOf(e),wd=(D-w.z)/D;vec3 N=normalize(nn),L=normalize(vec3((12.-w.x)*.13,max(.18,sin(e*.01745)),.55));
 float li=max(dot(N,L),0.),hm=.5+.5*N.y;vec3 day=cc.rgb*(mix(vec3(.42,.48,.58),vec3(.66,.76,.90),hm)*.78+sunC(e)*li*.95*(1.-a.y*.4)),ng=cc.rgb*vec3(.36,.50,.92)*(.24+.30*hm+.12*li);
 vec3 c=mix(ng,day,dy);if(cc.a>.5&&cc.a<1.5){c=mix(vec3(1.,.77,.38)*1.25,cc.rgb*(.4+.5*li),smoothstep(-4.,9.,e));}
 vec3 fogc=mix(skyL(e),skyT(e),.25);c=mix(c,fogc,smoothstep(1.35,3.35,wd)*.86);o=vec4(c,1.);}`;
const DROP_VS=HEAD+`layout(location=0) in vec4 r;out float al;uniform float uDpr;
void main(){float x=uC+(fract(r.x-uC/14.)-.5)*14.,z=-.04-r.y*5.3;vec4 a=at(x);float p=smoothstep(.22,.95,a.z);al=(r.w<p*.95?1.:0.)*(.30+.45*p);float y=4.4*(1.-fract(r.z+uTime*(.85+r.w*.3)));float sl=.10+uWind*.004;
 vec4 A=P(vec3(x-y*sl,y,z)),B=P(vec3(x-(y+.34)*sl,y+.34,z));vec4 q=gl_VertexID<2?A:B;float s=(gl_VertexID&1)==0?-1.:1.;q.x+=s*(.65+.5*r.w)/uView.x*2.*q.w;gl_Position=al>.01?q:vec4(2.,2.,2.,1.);}`;
const DROP_FS=HEAD+`in float al;out vec4 o;void main(){o=vec4(vec3(.80,.91,1.)*al,al*.55);}`;
/* 前方水槽：水位＝降雨機率；潮汐模式則是整片海 */
const WAT_VS=HEAD+`layout(location=0) in vec3 a;out vec3 w;out float k;out float hh;uniform float uSeaY[52];
float tide(float x){x=clamp((x+1.)*2.,0.,50.99);int i=int(x);float f=fract(x);return mix(uSeaY[i],uSeaY[i+1],f);}
void main(){float x=a.x,h,z;vec3 p;k=a.z;if(uMode<.5){float q=at(x).z;h=q*.92;float wv=(sin(x*5.1+uTime*1.7)+sin(x*8.7-uTime*2.3))*.010*step(.03,q);z=mix(.02,.46,a.z>.5?1.:a.y);p=vec3(x,a.z>.5?(h+wv)*a.y:h+wv,z);}
 else{h=tide(x);float amp=.020;float wv=(sin(x*2.1+uTime*.9)+sin(x*4.7-uTime*1.4)*.6)*amp;z=a.z>.5?0.:-pow(a.y,1.8)*17.;float lv=mix(h,tide(uC),smoothstep(0.,3.2,-z));p=vec3(x,a.z>.5?(h+wv)*a.y:lv+wv*(1.-a.y),z);}
 hh=h;w=p;gl_Position=P(p);}`;
const WAT_FS=HEAD+`in vec3 w;in float k;in float hh;out vec4 o;uniform vec4 uSun,uMoon;uniform float uDpr;
void main(){vec4 a=at(w.x);float e=a.x*90.,dy=dayOf(e);
 if(uMode<.5){if(hh<.012)discard;vec3 c=mix(vec3(.10,.34,.86),vec3(.26,.66,1.),clamp(w.y/max(hh,.02),0.,1.));float al;
  if(k>.5){float d=hh-w.y;al=.66;c+=vec3(.75,.93,1.)*exp(-max(d,0.)*34.)*.75;al+=exp(-max(d,0.)*34.)*.35;}
  else{float s=smoothstep(.55,.9,vn(vec2(w.x*9.+uTime,w.z*14.-uTime*.7)));c=mix(vec3(.22,.55,.95),vec3(.82,.95,1.),s*.6);al=.58+s*.2;}
  c*=mix(.72,1.08,dy);al=min(al,1.)*smoothstep(.012,.05,hh);o=vec4(c*al,al);return;}
 a=at(uC);e=a.x*90.;dy=dayOf(e);float wd=(D-w.z)/D;
 if(k>.5){float cm=uSea.x+w.y/uSea.y;float d=hh-w.y,f=clamp(w.y/max(hh,.05),0.,1.);
  vec3 c=mix(vec3(.010,.050,.125),vec3(.05,.42,.62),pow(f,1.5));c=mix(c*vec3(.42,.52,.80),c,dy*.75+.25);
  vec2 cq=vec2(w.x*2.3,w.y*3.4);cq+=vec2(vn(cq*1.3+uTime*.22),vn(cq*1.3+9.-uTime*.18))*.9;float cau=pow(1.-abs(vn(cq*1.7+uTime*.12)*2.-1.),7.)*f*f;c+=cau*vec3(.16,.40,.44)*(.30+.70*dy);float ray=smoothstep(.45,.9,vn(vec2(w.x*1.6+w.y*.9+uTime*.06,3.)))*f;c+=ray*vec3(.03,.11,.13)*dy;
  float px=fwidth(cm),q=abs(fract(cm/20.+.5)-.5)*20.;c+=vec3(.30,.62,.80)*smoothstep(px*1.4,0.,q)*.26;float z0=smoothstep(px*2.2,px*.6,abs(cm));c=mix(c,vec3(1.,.82,.45),z0*.75);
  float p2=fwidth(w.y);c+=vec3(.70,.95,1.)*(smoothstep(p2*3.4,p2,d)*.9+exp(-max(d,0.)*13.)*.22);
  float s=uA[clamp(int(floor(w.x))+8,0,39)].w;if(s>.5&&w.y<.11)c=mix(c,tone(s),.9);
  o=vec4(c,1.);return;}
 // 海面：菲涅耳反射天空＋太陽或月亮的波光
 vec2 q=vec2(w.x*1.5,w.z*1.15);float t=uTime*.55,f1=clamp(1.9-wd,0.,1.),f2=clamp(3.1-wd,0.,1.);
 vec2 g=vec2(vn(q*3.1+vec2(t,t*.6))-vn(q*3.1+vec2(t+.35,t*.6)),vn(q*3.1+vec2(t,t*.6))-vn(q*3.1+vec2(t,t*.6+.35)))*1.0*f2+vec2(vn(q*8.3-vec2(t*1.6,t))-vn(q*8.3-vec2(t*1.6-.3,t)),vn(q*8.3-vec2(t*1.6,t))-vn(q*8.3-vec2(t*1.6,t-.3)))*.55*f1;g+=vec2(vn(q*1.1+t*.4)-.5,vn(q*1.1+5.-t*.4)-.5)*.34;
 vec3 N=normalize(vec3(g.x*.85,1.,g.y*.85));vec3 V=normalize(vec3((uC-w.x)*.35,EY-w.y,D*wd));float fr=.05+.95*pow(1.-max(dot(N,V),0.),3.2);
 vec3 rf=mix(skyL(e),skyT(e),clamp(.22+N.x*.5+N.z*.6,0.,1.));rf=mix(rf,vec3(dot(rf,vec3(.33)))*mix(vec3(.62,.72,.95),vec3(.92,.97,1.02),dy),a.y*.4);
 vec3 dp=mix(vec3(.012,.050,.12),vec3(.03,.27,.40),dy);vec3 c=mix(dp,rf,fr*.95);
 vec2 sp=gl_FragCoord.xy/uDpr;vec4 lt=uSun.w>.05?uSun:uMoon;float vis=uSun.w>.05?uSun.w*(1.-a.y*.7):uMoon.w*.5*(1.-a.y*.6);float dx=abs(sp.x-lt.x)/(13.+wd*5.);
 float glit=(smoothstep(.10,.55,g.x*.9+g.y*1.4)*max(f1,.35)+(1.-f1)*.30)*exp(-dx*dx*.55);c+=(uSun.w>.05?sunC(e):vec3(.72,.82,1.))*glit*vis*1.35;
 c+=smoothstep(.20,.34,g.y)*f1*.10*mix(vec3(.4,.55,.85),vec3(1.),dy);
 c=mix(c,mix(skyL(e),skyT(e),.2),smoothstep(1.5,3.35,wd)*.72);o=vec4(c,1.);}`;

/* ── 網格 ── */
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash(X,Y),hash(X+1,Y),u),mix(hash(X,Y+1),hash(X+1,Y+1),u),v)}
const fb=(x,y)=>noise(x,y)*.55+noise(x*2.1+3,y*2.1)*.28+noise(x*4.3,y*4.3+7)*.17;
class Mesh{constructor(){this.v=[]}
  tri(a,b,c,na,nb,nc,col,g){for(const[p,n]of[[a,na],[b,nb],[c,nc]])this.v.push(...p,...n,...col,g)}
  quad(a,b,c,d,n,col,g=0){this.tri(a,b,c,n,n,n,col,g);this.tri(a,c,d,n,n,n,col,g)}
  box(x0,y0,z0,x1,y1,z1,col,g=0){this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col,g);this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col,g);this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],col,g);this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col,g);this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col,g)}
  lathe(prof,seg,col,g=0,cx=0,cz=0){for(let i=1;i<prof.length;i++){const[r0,y0]=prof[i-1],[r1,y1]=prof[i],l=Math.hypot(r1-r0,y1-y0)||1,nr=(y1-y0)/l,ny=(r0-r1)/l;for(let j=0;j<seg;j++){const a=j/seg*6.2832,b=(j+1)/seg*6.2832,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)],p=(q,r,y)=>[cx+q[0]*r,y,cz+q[1]*r],n=q=>[q[0]*nr,ny,q[1]*nr];this.tri(p(A,r0,y0),p(B,r1,y1),p(B,r0,y0),n(A),n(B),n(B),col,g);this.tri(p(A,r0,y0),p(A,r1,y1),p(B,r1,y1),n(A),n(A),n(B),col,g)}}}
  ball(cx,cy,cz,rx,ry,col,g,seg=9,rows=6){for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const p=(u,v)=>{const a=u/seg*6.2832,b=v/rows*3.14159,n=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[[cx+n[0]*rx,cy+n[1]*ry,cz+n[2]*rx],n]};const A=p(j,i),B=p(j+1,i),C=p(j+1,i+1),E=p(j,i+1);this.tri(A[0],B[0],C[0],A[1],B[1],C[1],col,g);this.tri(A[0],C[0],E[0],A[1],C[1],E[1],col,g)}}
}
function props(){
  const tree=new Mesh();tree.lathe([[.045,0],[.03,.42]],6,[.30,.21,.14],3);tree.ball(0,.62,0,.30,.30,[.20,.44,.19],3);tree.ball(.17,.50,.06,.19,.18,[.25,.50,.21],3,7,5);tree.ball(-.17,.54,-.04,.20,.19,[.17,.39,.17],3,7,5);
  const house=new Mesh(),wl=[.90,.88,.83],rf=[.70,.33,.25];house.box(-.34,0,-.24,.34,.42,.24,wl);house.quad([-.40,.40,.30],[.40,.40,.30],[.40,.68,0],[-.40,.68,0],[0,.73,.68],rf);house.quad([.40,.40,-.30],[-.40,.40,-.30],[-.40,.68,0],[.40,.68,0],[0,.73,-.68],rf);house.tri([.34,.42,.24],[.34,.42,-.24],[.34,.66,0],[1,0,0],[1,0,0],[1,0,0],wl,0);house.tri([-.34,.42,-.24],[-.34,.42,.24],[-.34,.66,0],[-1,0,0],[-1,0,0],[-1,0,0],wl,0);
  for(const x of[-.22,.10])house.quad([x,.15,.246],[x+.13,.15,.246],[x+.13,.31,.246],[x,.31,.246],[0,0,1],[.38,.50,.62],1);house.quad([-.05,0,.246],[.06,0,.246],[.06,.26,.246],[-.05,.26,.246],[0,0,1],[.36,.24,.18],0);
  const mill=new Mesh(),wh=[.95,.97,1];mill.lathe([[.045,0],[.022,1]],10,wh);mill.box(-.035,.965,-.09,.035,1.035,.045,wh);mill.ball(0,1,.06,.035,.035,wh,2,8,5);
  for(let b=0;b<3;b++){const a=b*2.0944+1.5708,c=Math.cos(a),s=Math.sin(a),pt=(r,t,z)=>[c*r-s*t,1+s*r+c*t,.055+z],L=[[.03,.016],[.12,.042],[.46,.014]];for(let i=1;i<L.length;i++){const[r0,t0]=L[i-1],[r1,t1]=L[i];mill.quad(pt(r0,-t0*.4,.012),pt(r0,t0,0),pt(r1,t1,0),pt(r1,-t1*.4,.012),[.10,.06,.99],wh,2);mill.quad(pt(r1,-t1*.4,.004),pt(r1,t1,-.008),pt(r0,t0,-.008),pt(r0,-t0*.4,.004),[0,0,-1],wh,2)}}
  // 漁船：船身放樣，紅白配色
  const boat=new Mesh(),N=14,sec=u=>{const x=mix(-.78,.86,u),b=.235*Math.pow(Math.sin(Math.min(1,.20+u*1.02)*Math.PI),.55)*(u>.94?1-(u-.94)*13:1),y=.20+.17*Math.pow(Math.max(0,u-.45)/.55,2)+.05*Math.pow(Math.max(0,.25-u)/.25,2);return{x,b:Math.max(.004,b),y}};
  for(let i=0;i<N;i++){const A=sec(i/N),B=sec((i+1)/N);for(const s of[1,-1]){const k=(q,f)=>[q.x*(1-.10*(1-f)),mix(-.17,q.y,f),s*q.b*mix(.42,1,Math.sqrt(f))],nm=[.10,-.12,s*.98],q=(f0,f1,col)=>{const p=[k(A,f0),k(B,f0),k(B,f1),k(A,f1)];if(s<0)p.reverse();boat.quad(...p,nm,col)};q(0,.42,[.74,.16,.14]);q(.42,.86,[.96,.96,.94]);q(.86,1,[.12,.38,.62])}
    boat.quad([A.x,A.y-.035,A.b*.93],[B.x,B.y-.035,B.b*.93],[B.x,B.y-.035,-B.b*.93],[A.x,A.y-.035,-A.b*.93],[0,1,0],[.62,.47,.32])}
  {const A=sec(0);boat.quad([A.x*.9,-.17,-A.b*.42],[A.x*.9,-.17,A.b*.42],[A.x,A.y,A.b],[A.x,A.y,-A.b],[-1,0,0],[.96,.96,.94])}
  boat.box(-.44,.17,-.135,.02,.50,.135,[.95,.96,.97]);boat.box(-.49,.50,-.17,.08,.535,.17,[.12,.38,.62]);boat.quad([-.37,.31,.139],[-.25,.31,.139],[-.25,.44,.139],[-.37,.44,.139],[0,0,1],[.30,.44,.56],1);boat.quad([-.19,.31,.139],[-.05,.31,.139],[-.05,.44,.139],[-.19,.44,.139],[0,0,1],[.30,.44,.56],1);
  boat.lathe([[.014,.53],[.009,1.08]],6,[.86,.88,.90],0,-.16,0);boat.lathe([[.011,.20],[.007,.74]],6,[.86,.88,.90],0,.46,0);boat.ball(-.16,1.09,0,.026,.026,[1,.93,.70],1,8,6);boat.ball(.24,.235,.16,.055,.055,[1,.52,.18],0,8,6);boat.ball(-.02,.225,.20,.05,.05,[1,.52,.18],0,8,6);
  // 蚵架：一排竹竿與掛串
  const rack=new Mesh(),bm=[.50,.40,.27];for(let r=0;r<2;r++)for(let i=0;i<5;i++)rack.lathe([[.018,-.4],[.014,.62]],5,bm,0,-.8+i*.4,r*-.36);for(let r=0;r<2;r++){rack.box(-.86,.53,-.012-r*.36,.86,.555,.012-r*.36,bm);for(let i=0;i<15;i++){const x=-.78+i*.112;rack.lathe([[.006,.30],[.022,.33],[.026,.40],[.010,.53]],5,[.44,.46,.45],0,x,-r*.36)}}
  // 潮位標尺
  const staff=new Mesh();staff.box(-.075,-.02,-.05,.075,2.35,.02,[.97,.97,.95]);staff.box(-.115,-.02,-.12,.115,2.42,-.05,[.35,.30,.26]);
  return{tree,house,mill,boat,rack,staff};
}
const cr=(a,b,c,d,t)=>.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);

/* ── 場景 ── */
class Scene{
  constructor(){this.cv=document.createElement('canvas');this.cv.setAttribute('aria-hidden','true');this.cv.className='x-dio-cv';this.gl=null;this.dead=false;this.q=1;this.slow=0;
    this.cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null});this.cv.addEventListener('webglcontextrestored',()=>{this.init();this.data&&this.load(this.data);kick()})}
  init(){
    if(this.gl)return true;if(this.dead)return false;let gl=null;try{gl=this.cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})}catch(e){}
    if(!gl){this.dead=true;return false}
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('diorama '+gl.getShaderInfoLog(o));return o},
      pr=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('diorama '+gl.getProgramInfoLog(p));const u={};return{p,u:n=>u[n]===undefined?u[n]=gl.getUniformLocation(p,n):u[n]}};
    try{this.P={sky:pr(SKY_VS,SKY_FS),land:pr(LAND_VS,LAND_FS),obj:pr(OBJ_VS,OBJ_FS),drop:pr(DROP_VS,DROP_FS),wat:pr(WAT_VS,WAT_FS)}}catch(e){console.error(e.message);this.dead=true;return false}
    this.gl=gl;const m=props();this.M={};for(const k in m){const v=gl.createVertexArray(),b=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m[k].v),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,4,24]].forEach(q=>{gl.enableVertexAttribArray(q[0]);gl.vertexAttribPointer(q[0],q[1],gl.FLOAT,false,40,q[2])});gl.bindBuffer(gl.ARRAY_BUFFER,ib);[[3,0],[4,16]].forEach(q=>{gl.enableVertexAttribArray(q[0]);gl.vertexAttribPointer(q[0],4,gl.FLOAT,false,32,q[1]);gl.vertexAttribDivisor(q[0],1)});this.M[k]={v,ib,n:m[k].v.length/10,c:0}}
    { // 雨絲
      const n=900,a=new Float32Array(n*4).map((_,i)=>hash(i,3.3)),v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);this.drops={v,n}}
    { // 水：前立面與水面
      const nx=300,ny=26,a=[],id=[];for(const face of[0,1]){const rows=face?6:ny,o=a.length/3;for(let r=0;r<=rows;r++)for(let i=0;i<=nx;i++)a.push(-12+i/nx*48,r/rows,face);for(let r=0;r<rows;r++)for(let i=0;i<nx;i++){const p=o+r*(nx+1)+i;id.push(p,p+1,p+nx+1,p+1,p+nx+2,p+nx+1)}}
      const v=gl.createVertexArray(),b=gl.createBuffer(),e=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(id),gl.STATIC_DRAW);this.wat={v,n:id.length}}
    this.land={v:gl.createVertexArray(),b:gl.createBuffer(),e:gl.createBuffer(),n:0};gl.bindVertexArray(null);return true;
  }
  put(k,a){const g=this.gl,m=this.M[k];g.bindBuffer(g.ARRAY_BUFFER,m.ib);g.bufferData(g.ARRAY_BUFFER,new Float32Array(a),g.DYNAMIC_DRAW);m.c=a.length/8}
  load(d){
    this.data=d;const hAt=x=>{const i=Math.floor(x),t=x-i,g=k=>d.y[clamp(k+8,0,39)];return cr(g(i-1),g(i),g(i+1),g(i+2),t)};if(d.mode===0)this.hAt=hAt;if(!this.init())return;const gl=this.gl;
    if(d.mode===0){
      const ter=(x,z)=>{const q=-z,b=hAt(x);if(q<.72)return b;const f=clamp((q-.72)/6,0,1),far=clamp((q-8)/5,0,1);return b*(1-.30*f)+(fb(x*.42+4,q*.42)-.42)*Math.min(q-.72,5)*.34+far*far*(1-Math.abs(fb(x*.30+9,q*.12)*2-1))*2.35};this.ter=ter;
      const X0=-12,X1=36,nx=300,zs=[0,-.05,-.16,-.27,-.47,-.67,-.80,-1,-1.3,-1.7,-2.2,-2.8,-3.5,-4.3,-5.2,-6.2,-7.3,-8.5,-9.7,-10.9,-12.1,-13.4,-15],a=[],id=[];
      for(const z of zs)for(let i=0;i<=nx;i++){const x=X0+i/nx*(X1-X0),y=ter(x,z),e=.07,dx=(ter(x+e,z)-ter(x-e,z))/(2*e),dz=z>-.05?0:(ter(x,z+e)-ter(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);a.push(x,y,z,0,-dx/l,1/l,-dz/l)}
      for(let r=0;r<zs.length-1;r++)for(let i=0;i<nx;i++){const p=r*(nx+1)+i;id.push(p,p+1,p+nx+1,p+1,p+nx+2,p+nx+1)}
      const o=a.length/7;for(let r=0;r<=1;r++)for(let i=0;i<=nx;i++){const x=X0+i/nx*(X1-X0),h=hAt(x);a.push(x,h*r,0,1+h,0,0,1)}for(let i=0;i<nx;i++){const p=o+i;id.push(p,p+1,p+nx+1,p+1,p+nx+2,p+nx+1)}
      gl.bindVertexArray(this.land.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.land.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.land.e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(id),gl.STATIC_DRAW);this.land.n=id.length;gl.bindVertexArray(null);
      const tr=[],ho=[];for(let i=0;i<420;i++){const x=-11+hash(i,1)*46,q=.92+Math.pow(hash(i,2),1.7)*7.6;if(fb(x*.5,q*.5+11)<.40)continue;tr.push(x,ter(x,-q)-.03,-q,.42+hash(i,4)*.34,0,hash(i,5)*6,0,0)}
      for(let i=0;i<30;i++){const x=-9+i*1.45+hash(i,8)*.8,q=1.0+hash(i,9)*1.7;ho.push(x,ter(x,-q)-.03,-q,.50+hash(i,6)*.20,0,(hash(i,7)-.5)*.7,0,0)}
      this.put('tree',tr);this.put('house',ho);this.mills=[];for(let x=-7;x<33;x+=3.5){const q=2.5+hash(x,2)*.6;this.mills.push([x+.4,ter(x+.4,-q)-.03,-q,1.25,hash(x,5)*6])}
    }else{
      const rk=[];for(let i=0;i<16;i++){const x=-6+i*2.5+hash(i,2)*.7,q=2.0+hash(i,4)*2.6;rk.push(x,d.rack,-q,1.05,0,(hash(i,6)-.5)*.35,0,0)}this.put('rack',rk);
    }
  }
  size(w,h){this.w=w;this.h=h;const dpr=Math.min(2,root.devicePixelRatio||1)*this.q;this.dpr=dpr;const W=Math.round(w*dpr),Q=Math.round(h*dpr);if(this.cv.width!==W||this.cv.height!==Q){this.cv.width=W;this.cv.height=Q}}
  /* 太陽與月亮在畫面上的位置：天色長廊的正午在 12 點 */
  orbs(c){const d=this.data,e=mix(d.a[(clamp(Math.floor(c)+8,0,39))*4],d.a[(clamp(Math.floor(c)+9,0,39))*4],c-Math.floor(c))*90,hz=BASE+EY*S,X=t=>this.w*clamp(.5+t*.046,.12,.74),Y=q=>hz+4+Math.pow(Math.max(0,q)/90,.55)*(this.h-hz-34);
    const mt=12+d.moon*24;let dt=mt-c;while(dt>12)dt-=24;while(dt<-12)dt+=24;const me=72*Math.cos(dt/12*Math.PI);
    return{e,sun:[X(12-c),Y(e)-(e<0?-e*3:0),e,clamp((e+3)/4,0,1)],moon:[X(dt),Y(me),d.moon,clamp((me+2)/6,0,1)]}}
  draw(c,t,dt){
    if(!this.data)return;if(!this.gl)return this.flat(c);const gl=this.gl,d=this.data,o=this.orbs(c),wind=mix(d.w[clamp(Math.floor(c)+8,0,39)],d.w[clamp(Math.floor(c)+9,0,39)],c-Math.floor(c));
    gl.viewport(0,0,this.cv.width,this.cv.height);gl.clear(gl.DEPTH_BUFFER_BIT);
    let fl=0;if(d.storm&&d.storm[clamp(Math.round(c)+8,0,39)]){const q=(t*.23)%1;fl=q<.03||q>.06&&q<.075?1:0}
    const use=k=>{const p=this.P[k];gl.useProgram(p.p);gl.uniform4f(p.u('uView'),this.w,this.h,S,BASE);gl.uniform1f(p.u('uC'),c);gl.uniform1f(p.u('uTime'),t);gl.uniform1f(p.u('uMode'),d.mode);gl.uniform1f(p.u('uWind'),wind);gl.uniform4fv(p.u('uA[0]'),d.a);gl.uniform3f(p.u('uT'),d.t[0],d.t[1],d.t[2]);gl.uniform4f(p.u('uSea'),d.sea[0],d.sea[1],0,0);gl.uniform1f(p.u('uDpr'),this.dpr);gl.uniform4f(p.u('uSun'),...o.sun);gl.uniform4f(p.u('uMoon'),...o.moon);gl.uniform1f(p.u('uFlash'),fl);return p};
    const obj=k=>{const m=this.M[k];if(!m.c)return;gl.bindVertexArray(m.v);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,m.c)};
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);use('sky');gl.bindVertexArray(this.drops.v);gl.drawArraysInstanced(gl.TRIANGLES,0,3,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    if(d.mode===0){
      use('land');gl.bindVertexArray(this.land.v);gl.drawElements(gl.TRIANGLES,this.land.n,gl.UNSIGNED_SHORT,0);
      const a=[];for(const m of this.mills){const h=clamp(Math.round(m[0]),-8,31),w=d.w[h+8];m[4]+=dt*Math.min(9,.25+w*.13);a.push(m[0],m[1],m[2],m[3],-m[4],.18,0,0)}this.put('mill',a);use('obj');obj('tree');obj('house');obj('mill');
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);use('drop');gl.bindVertexArray(this.drops.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.drops.n);use('wat');gl.bindVertexArray(this.wat.v);gl.drawElements(gl.TRIANGLES,this.wat.n,gl.UNSIGNED_SHORT,0);gl.depthMask(true);
    }else{
      const p=use('wat');gl.uniform1fv(p.u('uSeaY[0]'),d.seaY);gl.bindVertexArray(this.wat.v);gl.drawElements(gl.TRIANGLES,this.wat.n,gl.UNSIGNED_SHORT,0);
      const y=d.level(c),sl=(d.level(c+.2)-d.level(c-.2))/.4;this.put('boat',[c+.04,y+.03+Math.sin(t*1.3)*.018,-.62,1.02,0,-.20,Math.atan(sl)*.35+Math.sin(t*.9)*.035,0]);use('obj');obj('rack');obj('boat');
    }
    gl.bindVertexArray(null);
  }
  /* 平面備援 */
  flat(c){
    if(!this.c2){this.cv=this.cv.cloneNode();this.cv.className='x-dio-cv';this.c2=this.cv.getContext('2d');const r=el&&el.querySelector('.x-dio-stage');if(r)r.prepend(this.cv);this.size(this.w,this.h)}
    const g=this.c2,d=this.data,w=this.w,h=this.h,b=h-BASE;g.setTransform(this.dpr,0,0,this.dpr,0,0);const e=this.orbs(c).e,dy=clamp((e+7)/18,0,1),gr=g.createLinearGradient(0,0,0,b);gr.addColorStop(0,`rgb(${mix(10,58,dy)|0},${mix(18,120,dy)|0},${mix(54,205,dy)|0})`);gr.addColorStop(1,`rgb(${mix(38,214,dy)|0},${mix(46,226,dy)|0},${mix(98,240,dy)|0})`);g.fillStyle=gr;g.fillRect(0,0,w,h);
    const X=x=>w/2+(x-c)*S,f=d.mode?d.level:this.hAt||(this.hAt=x=>d.y[clamp(Math.round(x)+8,0,39)]);g.beginPath();g.moveTo(0,h);for(let x=-10;x<=w+10;x+=6)g.lineTo(x,b-f(c+(x-w/2)/S)*S);g.lineTo(w,h);g.closePath();const q=g.createLinearGradient(0,b-120,0,h);if(d.mode){q.addColorStop(0,'#2f9ec4');q.addColorStop(1,'#04142c')}else{q.addColorStop(0,'#ffc65c');q.addColorStop(.5,'#2aa6b8');q.addColorStop(1,'#0b1a38')}g.fillStyle=q;g.fill();g.lineWidth=2.5;g.strokeStyle='#eaf7ff';g.stroke();
    if(!d.mode)for(let i=Math.floor(c-4);i<c+4;i++){const p=d.a[clamp(i+8,0,39)*4+2];if(p>0){g.fillStyle='rgba(90,170,255,.72)';g.fillRect(X(i)-S/2+2,b-p*.92*S,S-4,p*.92*S)}}
  }
}

/* ── 接到畫面 ── */
let scene=null,el=null,track=null,raf=0,last=0,seen=true,list=[],kind='',from=0,sig='',dirty=true,sum=0,cnt=0,mapDrag=false,resize=false,aim=0;const keep={};
const calm=()=>root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('ui-still');
const io=root.IntersectionObserver?new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;kick()}):null;
const hourNow=()=>track?track.scrollLeft/S:0;
function dataWx(){
  const date=el.dataset.date,d=wxData,all=hoursOf(d,date),sc=scaleOf(all),t=new Date(date+'T00:00').getTime(),a=new Float32Array(160),y=[],w=[],storm=[],by=ms=>{const q=new Date(ms),k=`${q.getFullYear()}-${two(q.getMonth()+1)}-${two(q.getDate())}T${two(q.getHours())}:00`,i=d.hTime.indexOf(k);return i};
  let ly=null,lc=.3,lw=8;const first=all.find(p=>p.temp!==null);for(let i=0;i<40;i++){const ms=t+(i-8)*H,k=by(ms),g=q=>k<0?null:num(q&&q[k]),T=g(d.hTemp),pop=k<0?null:_normalPop(d.hPrec&&d.hPrec[k]),sun=typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,num(d.lat)??23.3,num(d.lon)??120.3):null,mm=g(d.hRain);
    lc=(g(d.hCloud)??lc*100)/100;lw=g(d.hGust)??g(d.hWind)??lw;if(T!==null)ly=clamp(yOf(sc,T),.32,2.05);const cd=g(d.hCode);
    a.set([(sun?sun.elevation:(new Date(ms).getHours()>=6&&new Date(ms).getHours()<18?30:-30))/90,lc,pop!==null?pop/100:mm?clamp(.3+mm/12,0,.95):0,SHIFT[shiftAt(ms)]||0],i*4);y.push(ly??(first?yOf(sc,first.temp):1));w.push(lw);storm.push(cd!==null&&cd>=95)}
  list=all;return{mode:0,a,y,w,storm,t:[sc.lo,sc.y0,sc.k],sea:[0,1],moon:typeof NatureEffects!=='undefined'?NatureEffects.moonPhase(t+12*H):.5};
}
function dataTide(){
  const date=el.dataset.date,t=new Date(date+'T00:00').getTime(),ev=tideEvents(tideData),lo=Number(el.dataset.lo),hi=Number(el.dataset.hi),k=.92/Math.max(40,hi-lo),yy=cm=>.92+(cm-lo)*k,lat=num(wxData&&wxData.lat)??23.38,lon=num(wxData&&wxData.lon)??120.15,a=new Float32Array(160),w=[];
  let lastV=(lo+hi)/2;const level=x=>{const v=tideAt(ev,t+x*H);if(v!==null)lastV=v;return yy(v===null?lastV:v)};
  for(let i=0;i<40;i++){const ms=t+(i-8)*H,sun=typeof NatureEffects!=='undefined'?NatureEffects.solarPosition(ms,lat,lon):null;let c=.25,wi=8;if(wxData&&Array.isArray(wxData.hTime)){const q=new Date(ms),j=wxData.hTime.indexOf(`${q.getFullYear()}-${two(q.getMonth()+1)}-${two(q.getDate())}T${two(q.getHours())}:00`);if(j>=0){c=(num(wxData.hCloud&&wxData.hCloud[j])??25)/100;wi=num(wxData.hWind&&wxData.hWind[j])??8}}a.set([(sun?sun.elevation:30)/90,c,0,SHIFT[shiftAt(ms)]||0],i*4);w.push(wi)}
  const seaY=new Float32Array(52);for(let i=0;i<52;i++)seaY[i]=level(-1+i/2);list=[];for(let h=0;h<24;h++){const ms=t+h*H;list.push({h,ms,cm:tideAt(ev,ms),shift:shiftAt(ms)})}
  return{mode:1,a,w,seaY,level,rack:yy(lo+(hi-lo)*.52)-.62,t:[0,0,1],sea:[lo-.92/k,k],moon:typeof NatureEffects!=='undefined'?NatureEffects.moonPhase(t+12*H):.5};
}
let shown=null;
function tell(force){
  const c=hourNow(),h=clamp(Math.round(c),0,23),key=kind==='tide'?Math.round(clamp(c,0,23.98)*6):h;if(!force&&shown===key)return;shown=key;const zh=lang==='zh',set=(k,v)=>{const n=el.querySelector(`[data-r="${k}"]`);if(n&&n.innerHTML!==v)n.innerHTML=v},tag=s=>s?`<em class="v4-s-${{'早':'early','中':'mid','晚':'night'}[s]}">${zh?s+'班時段':'jam kerja'}</em>`:'';
  track.querySelectorAll('.x-slot.sel').forEach(n=>n.classList.remove('sel'));const sl=track.querySelector(`.x-slot[data-h="${h}"]`);if(sl)sl.classList.add('sel');
  if(kind==='wx'){
    const p=list.find(q=>q.h===h),desc=zh?WXZ:WXD;if(!p){set('when',two(h)+':00');set('temp','—');set('desc',zh?'這一小時沒有預報':'Tidak ada data');for(const k of['pop','wind','hum'])set(k,'—');return}
    const night=typeof UI3D!=='undefined'&&UI3D.nightAt(p.ms),dirs=zh?['北','東北','東','東南','南','西南','西','西北']:['U','TL','T','TG','S','BD','B','BL'];
    set('when',two(h)+':00'+tag(p.shift));set('temp',p.temp===null?'—':Math.round(p.temp)+'<small>°</small>');set('desc',p.code===null?'':esc(zh&&p.word||desc[p.code]||'')+(p.feel===null?'':`<small>${zh?'體感':'terasa'} ${Math.round(p.feel)}°</small>`));if(p.code!==null&&typeof UI3D!=='undefined')set('icon',UI3D.icon(UI3D.weather(p.code,night),74));
    set('pop',p.pop!==null?Math.round(p.pop)+'<small>%</small>':p.mm!==null?(p.mm>=10?Math.round(p.mm):p.mm.toFixed(1))+'<small>mm</small>':'—');set('popt',p.pop===null&&p.mm!==null?(zh?'預估雨量':'Hujan'):(zh?'降雨機率':'Hujan'));const g=p.gust??p.wind;
    set('wind',g===null?'—':Math.round(g)+'<small>km/h</small>');set('windt',(p.gust!==null?(zh?'陣風':'Angin'):(zh?'風速':'Angin'))+(p.dir!==null?` · ${dirs[Math.round(p.dir/45)%8]}${zh?'風':''}`:''));set('hum',p.hum===null?'—':Math.round(p.hum)+'<small>%</small>');
    track.setAttribute('aria-valuetext',`${two(h)}:00 ${p.temp===null?'':Math.round(p.temp)+'°'} ${p.code===null?'':desc[p.code]||''} ${p.pop===null?'':(zh?'降雨 ':'hujan ')+p.pop+'%'}`);
  }else{
    const ms=from+clamp(c,0,23.98)*H,ev=tideEvents(tideData),v=tideAt(ev,ms),nx=ev.find(e=>e.ms>ms),d=new Date(Math.round(ms/6e5)*6e5),mins=nx?Math.round((nx.ms-ms)/6e4):0;
    set('when',two(d.getHours())+':'+two(d.getMinutes())+tag(shiftAt(ms)));set('temp',v===null?'—':Math.round(v)+'<small>cm</small>');set('desc',!nx||v===null?(zh?'這個時刻沒有資料':'Tidak ada data'):`<i class="${nx.hi?'up':'dn'}"></i>${nx.hi?(zh?'漲潮':'Naik'):(zh?'退潮':'Surut')} · ${zh?(nx.hi?'滿潮':'乾潮'):(nx.hi?'pasang':'surut')} ${nx.time}${mins>0?`<small>${zh?'還有 ':''}${mins>=60?Math.floor(mins/60)+(zh?' 小時 ':'j '):''}${mins%60}${zh?' 分':'m'}</small>`:''}`);
    track.setAttribute('aria-valuetext',`${two(d.getHours())}:${two(d.getMinutes())} ${v===null?'':Math.round(v)+' cm'}`);
  }
  track.setAttribute('aria-valuenow',String(h));
}
function place(){const m=el&&el.querySelector('.x-dio-map u'),c=hourNow();if(m){m.style.left=(clamp(c,0,23)+.5)/24*100+'%';m.style.width=Math.min(46,scene.w/S/24*100)+'%'}const pin=el&&el.querySelector('.x-dio-pin');if(pin&&scene.data){const y=kind==='tide'?scene.data.level(c):scene.hAt?scene.hAt(c):1;pin.style.setProperty('--y',(BASE+y*S).toFixed(1)+'px')}}
function frame(now){
  raf=0;if(!el||!el.isConnected||document.hidden||!seen&&!fly)return;step(now);const still=calm();if(!dirty&&now-last<31){raf=requestAnimationFrame(frame);return}
  const dt=Math.min(.1,(now-last)/1000);last=now;if(resize){resize=false;scene.size(scene.w,scene.h)}scene.draw(hourNow(),still?4:(now%36e5)/1000,still?0:dt);if(dirty){tell();place()}dirty=false;
  // 連續太慢就降一級解析度，不拔效果
  if(scene.gl&&!still){sum+=dt;if(++cnt===24){if(sum/24>.052&&scene.q>.55){scene.q*=.8;resize=true}sum=cnt=0}}
  if(!still||fly)raf=requestAnimationFrame(frame);
}
function kick(){if(el&&!raf&&!document.hidden){last=performance.now()-33;raf=requestAnimationFrame(frame)}}
/* 自己做補間：整點貼齊（scroll-snap）遇到版面更新會打斷瀏覽器的平滑捲動 */
let fly=null;const top=()=>kind==='tide'?24:23,land=()=>{fly=null;if(track&&!mapDrag)track.style.scrollSnapType=''};
function go(h,smooth=true){if(!track)return;const to=clamp(h,0,top())*S,a=track.scrollLeft;track.style.scrollSnapType='none';if(!smooth||calm()||Math.abs(to-a)<2){track.scrollLeft=to;land()}else fly={a,to,t:performance.now(),ms:Math.min(900,320+Math.abs(to-a)*.5)};dirty=true;kick()}
function step(now){if(!fly)return;const k=clamp((now-fly.t)/fly.ms,0,1),e=1-Math.pow(1-k,3);track.scrollLeft=fly.a+(fly.to-fly.a)*e;dirty=true;if(k>=1)land()}
function attach(){
  const n=document.querySelector('.x-dio[data-dio]');if(n===el&&(!n||scene&&n.contains(scene.cv)))return;if(el&&io)io.unobserve(el);el=n;if(!n){track=null;return}
  if(!scene)scene=new Scene();const stage=n.querySelector('.x-dio-stage');track=n.querySelector('.x-dio-track');stage.prepend(scene.cv);kind=n.dataset.dio;from=new Date(n.dataset.date+'T00:00').getTime();const r=stage.getBoundingClientRect();n.style.setProperty('--sw',r.width+'px');if(r.width<40){setTimeout(()=>{if(el===n){el=null;attach()}},120);return}
  scene.init();scene.size(r.width,r.height);scene.hAt=null;try{scene.load(kind==='tide'?dataTide():dataWx())}catch(e){console.error('diorama '+e.message);return}
  const start=keep[kind]!==undefined&&keep[kind+'d']!==undefined?keep[kind]:Number(n.dataset.start||0);track.scrollLeft=start*S;keep[kind+'d']=n.dataset.date;shown=null;tell(true);place();n.classList.add('ready');
  track.addEventListener('scroll',()=>{keep[kind]=track.scrollLeft/S;dirty=true;kick()},{passive:true});
  // 滑鼠沒有橫向慣性捲動，補上拖曳
  let mx=null;track.addEventListener('pointerdown',e=>{if(fly)land();if(e.pointerType==='mouse'){mx=[e.clientX,track.scrollLeft,false];track.style.scrollSnapType='none'}});track.addEventListener('pointermove',e=>{if(mx){if(Math.abs(e.clientX-mx[0])>4)mx[2]=true;track.scrollLeft=mx[1]-(e.clientX-mx[0])}});for(const k of['pointerup','pointerleave','pointercancel'])track.addEventListener(k,()=>{if(mx){const m=mx[2];mx=null;if(m&&kind==='wx')go(Math.round(hourNow()));else track.style.scrollSnapType=''}});
  track.addEventListener('click',e=>{const s=e.target.closest('.x-slot');if(s)go(+s.dataset.h)});
  track.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:6,PageDown:-6}[e.key];if(k){e.preventDefault();go(Math.round(hourNow())+k)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:23)}});
  const map=n.querySelector('.x-dio-map');if(map){const at=e=>{const q=map.getBoundingClientRect();return(e.clientX-q.left)/q.width*24-.5};map.addEventListener('pointerdown',e=>{mapDrag=true;try{map.setPointerCapture(e.pointerId)}catch(_){}fly=null;track.style.scrollSnapType='none';go(aim=at(e))});map.addEventListener('pointermove',e=>{if(mapDrag&&Math.abs(at(e)-aim)>.4){aim=at(e);fly=null;track.scrollLeft=clamp(at(e),0,top())*S;dirty=true;kick()}});for(const k of['pointerup','pointercancel'])map.addEventListener(k,()=>{if(mapDrag){mapDrag=false;go(kind==='wx'?Math.round(aim):aim)}})}
  seen=true;if(io)io.observe(n);dirty=true;kick();
}
Object.assign(root.MyShiftDiorama,{go,attach,scene:()=>scene,forget(k){delete keep[k];delete keep[k+'d']}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dio-go]');if(!b||!el)return;const box=el.closest('.wx-detail-sheet'),d=el.getBoundingClientRect().top-(box?box.getBoundingClientRect().top:0)-68;if(box&&d<-90)box.scrollTo({top:box.scrollTop+d,behavior:calm()?'instant':'smooth'});seen=true;go(Number(b.dataset.dioGo))},true); // 面板會停止冒泡，所以在攔截階段接
const mr=document.getElementById('mr');if(mr&&root.MutationObserver)new MutationObserver(attach).observe(mr,{childList:true,subtree:true});
root.addEventListener('resize',()=>{if(el&&scene){const r=el.querySelector('.x-dio-stage').getBoundingClientRect();if(r.width>40){el.style.setProperty('--sw',r.width+'px');scene.size(r.width,r.height);const h=keep[kind];if(h!==undefined)track.scrollLeft=h*S;dirty=true;kick()}}});
document.addEventListener('visibilitychange',kick);
})(typeof window!=='undefined'?window:globalThis);
