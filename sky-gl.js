/* 背景繪圖（v452）。後層：使用者所在地的真實景點照片＋景深＋真實天空，依時間與天氣重新打光。
   前層：玻璃上的雨滴、雨絲、霧、閃電（v343 起），會折射後層的畫面，並避開文字。
   照片、景深圖、天空由 v4/vista.js 解碼後交進來；這裡不發任何請求。
   任何 WebGL 問題都會讓 SkyGL.ok=false，nature-effects 改用靜態底圖。 */
(function(root){
  'use strict';
  const VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // noise + rain + bolt helpers shared by the front (glass) shader
  const NOISE=`
float hash(vec2 p){p=fract(p*.3183099+vec2(.71,.113));p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,float oct){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
 for(int i=0;i<5;i++){if(float(i)>=oct)break;v+=a*noise(p);p=m*p+vec2(17.3,9.1);a*=.5;}return v;}
`;
  const FRONT_HELPERS=`
// One sheet of rain: tall cells, a streak per cell, falling with slant. Returns coverage 0..1.
float rainSheet(vec2 uv,float scale,float speed,float t,float seed){
 // Slant is horizontal travel / vertical drop in view space. Shear *before*
 // stretching the cells so far streaks and near particles share a direction.
 uv.x+=uv.y*uSlant;
 vec2 p=uv*vec2(scale,scale*.39);
 p.y+=t*speed*scale*.53;
 vec2 c=floor(p),f=fract(p);
 float h=hash(c+seed);
 if(h<.9-.54*uRain)return 0.;
 float x=mix(.18,.82,hash(c+seed+7.));
 float len=mix(.20,.69,hash(c+seed+3.))*(.57+.52*uRain);
 float width=scale*max(.00057,.96/uRes.y);
 float fade=smoothstep(0.,len*.78,f.y)*(1.-smoothstep(len-.043,len,f.y));
 return (1.-smoothstep(.0,width,abs(f.x-x)))*fade*(.39+.61*h);
}
// Procedural bolt in screen space; fades inside thick cloud. Returns core, glow in x,y.
vec2 bolt(vec2 uv,float asp){
 if(uFlash<=0.)return vec2(0.);
 float y=uv.y,bottom=.42+.1*hash(vec2(uSeed,2.));
 float path=uBoltX+(fbm(vec2(y*7.+uSeed*3.,uSeed),4.)-.5)*.14*(1.-y)+(noise(vec2(y*31.+uSeed,uSeed*5.))-.5)*.03;
 float d=abs(uv.x-path)*asp;float span=smoothstep(bottom,bottom+.06,y)*(1.-smoothstep(.96,1.,y));
 float core=exp(-d*260.)*span,glow=exp(-d*14.)*span*.35;
 // one branch
 float by=.62+.15*hash(vec2(uSeed,9.));float bp=path+(y-by)*(.5+.4*hash(vec2(uSeed,4.)))*sign(hash(vec2(uSeed,6.))-.5)+(noise(vec2(y*23.,uSeed))-.5)*.03;
 float bd=abs(uv.x-bp)*asp;float bspan=smoothstep(by-.2,by-.14,y)*(1.-smoothstep(by-.01,by+.01,y));
 core+=exp(-bd*300.)*bspan*.7;glow+=exp(-bd*18.)*bspan*.2;
 return vec2(core,glow)*uFlash;}
`;
  /* v452 — back plane: the real place the user is in.
     A photograph of a nearby landmark, its depth map and its sky matte (made offline, images/scene/m).
     The photograph's own sky is taken out and a photographed sky for the current weather is put behind it
     (images/scene/sky, CC0). The ground and buildings are relit by time and weather, hazed by depth, and
     the camera can slide sideways: near things move more than far ones. */
  const FRAG=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime;
uniform sampler2D uPhoto,uPhotoB,uMap,uMapB,uSky,uSkyB,uAir;
uniform vec4 uView,uViewB;      // photo coordinate at the lower left corner, and photo units across the screen
uniform vec4 uGaze;             // sky: azimuth and elevation (degrees) at the lower left corner, degrees across
uniform vec4 uLook,uLookB;      // horizon, focus x, subject disparity, water amount
uniform vec3 uOwn,uOwnB;        // mean colour of the photograph's own sky, for clean edges
uniform vec2 uGain;             // exposure correction of each photograph
uniform vec2 uShift;            // camera offset
uniform float uZoom,uSwap,uSkySwap,uSteps,uTop,uTopB,uFlip;
uniform vec3 uKey,uAmb,uSide;   // light on the scene: key colour, sky fill, direction of the key (x,y) and strength
uniform float uSat,uNight,uDusk,uCover,uWet,uRain,uFog,uHaze,uSnow,uWind,uFlash,uBoltX,uSeed,uDust;
uniform vec2 uCloudOffset;uniform float uHumidity;
uniform vec4 uMoon;             // azimuth, elevation (degrees), phase, visibility
float hash(vec2 p){p=fract(p*.3183099+vec2(.71,.113));p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float air(vec2 p){return texture2D(uAir,(p+.5)/256.).r;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return air(i+f);}
float fbm(vec2 p){return .53*noise(p)+.27*noise(p*2.07+7.3)+.13*noise(p*4.3+3.1)+.07*noise(p*8.9);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 enc(vec3 c){c=max(c,0.);c=c*1.10/(1.+c*.16);c=pow(c,vec3(.4545));return mix(c,c*c*(3.-2.*c),.42);}
/* ── sky ── */
vec3 skyTex(vec2 q){
 vec3 a=texture2D(uSky,q).rgb;return uSkySwap<1.?mix(texture2D(uSkyB,q).rgb,a,uSkySwap):a;}
float star(vec2 g){vec2 q=g*vec2(1.15,1.3),c=floor(q),f=fract(q)-.5;float h=hash(c);if(h<.74)return 0.;
 vec2 o=vec2(hash(c+1.7),hash(c+3.1))-.5;float d=length(f-o*.7),m=(h-.74)*3.85;m*=m;
 return (exp(-d*d*(520.-370.*m*m)))*(.55+.45*sin(uTime*(1.+h*3.)+h*40.))*(.25+.95*m*m);}
vec3 skyAt(vec2 g){ // g: azimuth, elevation
 float el=max(g.y,.4),hi=clamp((g.y-2.)/18.,0.,1.);
 vec2 q=vec2(.5+(g.x*uFlip)/120.,(el+3.)/68.);
 // clouds travel with the wind while the light source stays put: two overlapping phases
 vec2 dir=vec2(uFlip,.16)*(.010+.020*min(uWind,3.))*(.3+.7*hi);float k=uTime*.021;
 float f1=fract(k),f2=fract(k+.5),w1=1.-abs(2.*f1-1.);
 vec2 turb=(vec2(noise(q*19.+uTime*.012),noise(q*17.+9.-uTime*.010))-.5)*.006*hi;
 vec3 day=mix(skyTex(q-dir*(f2-.5)*2.+turb),skyTex(q-dir*(f1-.5)*2.+turb),w1);
 vec3 c=lin(day);c*=mix(mix(vec3(.93,1.02,1.03),vec3(1.),smoothstep(.55,.9,uCover)),vec3(1.16,.90,.70),uDusk*(.45+.55*exp(-el*.05)));c=max(mix(vec3(dot(c,vec3(.24,.66,.10))),c,1.12),0.);
 if(uNight>0.){
  float l=dot(day,vec3(.3,.5,.2));
  float cloud=smoothstep(-.10,.16,day.r-day.b*.80)*(.35+.65*smoothstep(.25,.75,l))*smoothstep(.03,.30,uCover+.05);
  cloud=mix(cloud,.72+.28*l,smoothstep(.72,.95,uCover));
  vec3 deep=mix(vec3(.030,.058,.125),vec3(.0050,.0115,.040),smoothstep(0.,42.,g.y));
  deep+=vec3(.075,.052,.030)*exp(-el*.13)*(1.+1.6*uCover);
  float clearing=(1.-cloud)*(1.-uFog)*smoothstep(3.,16.,g.y);
  deep+=vec3(.86,.93,1.)*star(g)*clearing*(1.-smoothstep(.55,.95,uCover));
  vec2 md=g-uMoon.xy;float r=length(md);float lit=uMoon.w*(.5-.5*cos(uMoon.z*6.283185));
  vec3 glow=vec3(.42,.54,.80)*lit*(exp(-r*.42)*.55+exp(-r*.095)*.16)*(1.-smoothstep(.35,.95,uCover)*.88);
  vec3 cc=mix(vec3(.014,.022,.045),vec3(.10,.13,.19),l*l)*(.42+1.5*lit*exp(-r*.05))+vec3(.050,.034,.020)*exp(-el*.09);
  deep=mix(deep+glow,cc+glow*.5,cloud*.93);
  float R=1.05;if(r<R*1.1&&uMoon.w>0.){vec2 m=md/R;float z=sqrt(max(0.,1.-dot(m,m))),ph=uMoon.z*6.283185;
   float t=smoothstep(-.05,.12,m.x*sin(ph)-z*cos(ph));float face=.80+.34*fbm(m*2.6+4.);
   deep=mix(deep,vec3(1.05,1.02,.92)*(face*t+.022),(1.-smoothstep(.93,1.,length(m)))*uMoon.w*(1.-cloud*.80)*(1.-smoothstep(.60,.86,uCover)));}
  c=mix(c,deep,uNight);
 }
 vec2 bp=vec2((g.x-uGaze.x)/uGaze.z,(g.y-uGaze.y)/uGaze.w);
 c+=vec3(.62,.72,1.)*uFlash*(.10+.9*exp(-length((bp-vec2(uBoltX,.80))*vec2(.8,1.5))*3.2))*(.35+dot(day,vec3(.4)));
 return c;
}
// the colour of the air near the horizon: one lookup instead of a whole sky
vec3 airAt(float x){
 vec3 c=lin(skyTex(vec2(.5+x*uFlip/120.,.0956)));c*=mix(mix(vec3(.93,1.02,1.03),vec3(1.),smoothstep(.55,.9,uCover)),vec3(1.16,.90,.70),uDusk*.97);
 vec3 n=mix(vec3(.030,.057,.123)+vec3(.048,.033,.019)*(1.+1.6*uCover),vec3(.055,.050,.050),smoothstep(.72,.95,uCover)*.7);
 return mix(c,n,uNight)+vec3(.62,.72,1.)*uFlash*.10;}
/* ── photograph ── stacked map: matte on top (2/3), disparity below left */
float matte(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.001,.999),.3346+clamp(p.y,.001,.999)*.6640)).r;}
float disp(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.003,.997)*.5,.0015+clamp(p.y,.003,.997)*.3300)).r;}
vec2 hit(sampler2D m,vec2 p,float zero,out float d){
 vec2 c=uShift;float h=1.,last=1.,dl=1.;float n=uSteps;d=0.;vec2 q=p;
 for(int i=0;i<16;i++){
  if(float(i)>n)break;
  h=1.-float(i)/n;q=p-c*(h-zero);
  d=disp(m,q);
  if(d>=h)break;last=h;dl=d;
 }
 float a=d-h,b=last-dl;float hh=a+b>1e-4?mix(h,last,clamp(a/(a+b),0.,1.)):h;q=p-c*(hh-zero);d=disp(m,q);return q;
}
vec4 scene(sampler2D ph,sampler2D mp,vec2 p,vec4 look,vec3 own,float gain,float top,vec2 g,out float d){
 vec2 raw=p;float under=max(0.,-p.y);
 // below the photograph the foreground continues as a wet, darkening reflection
 if(p.y<0.)p.y=-p.y*.55;
 vec2 q=hit(mp,p,look.z,d);
 float gy=disp(mp,q+vec2(0.,.012))-disp(mp,q-vec2(0.,.012)),gx=disp(mp,q+vec2(.012,0.))-disp(mp,q-vec2(.012,0.));
 float flat_=smoothstep(.004,.020,-gy)*(1.-smoothstep(.006,.030,abs(gx)))*(1.-smoothstep(look.x-.02,look.x+.10,q.y));
 float water=look.w*flat_;
 float persp=1./max(.06,look.x+.04-q.y);
 float rip=noise(vec2(q.x*60.*min(persp*.12,1.6),q.y*260.)+vec2(uCloudOffset.x*60.,uTime*1.1))-.5;
 float rip2=noise(vec2(q.x*130.,q.y*520.)-vec2(uTime*.7,uTime*1.7))-.5;
 q+=vec2(rip*.0040+rip2*.0016,rip*.0025)*water*(.5+min(uWind,3.));
 vec3 a=texture2D(ph,q).rgb;
 float green=clamp((a.g-max(a.r,a.b))*9.,0.,1.);
 if(green>.05){float gust=noise(q*vec2(9.,5.)-uCloudOffset*22.+uTime*.35)-.5;q+=vec2(gust*.0050,rip2*.0012)*green*(.25+min(uWind,3.5));a=mix(a,texture2D(ph,q).rgb,.9);}
 float sky=matte(mp,q);
 // no sky at the very top of the picture: dissolve the canopy into the real sky
 float up=smoothstep(mix(.80,.985,top),1.0,raw.y);sky=max(sky,up);
 a=lin(a);vec3 o=lin(own);
 a=max(a-o*sky*.92,0.)/max(.12,1.-sky*.92);a=mix(a,min(a,vec3(1.2)),.5);
 float L=dot(a,vec3(.24,.66,.10));
 // relight
 vec3 c=mix(vec3(L),a,uSat)*gain;
 float facing=clamp(-(gx*uSide.x*uFlip*26.+gy*uSide.y*9.),-1.,1.);
 float sidelong=(p.x-.5)*uSide.x*uFlip;
 vec3 key=uKey*(1.+uSide.z*(facing*.55+sidelong*.5));
 c*=uAmb+key;
 // night: lamps at the foot of the subject, lanterns and signs, far windows
 if(uNight>0.){
  float near=exp(-abs(d-look.z)*7.);
  float foot=exp(-max(0.,q.y-look.x*.72)*4.6);
  float pools=.55+.75*exp(-pow((q.x-look.y+.11)*9.,2.))+.75*exp(-pow((q.x-look.y-.12)*9.,2.));
  c+=a*vec3(1.75,.98,.44)*pools*foot*near*uNight*1.05;
  float hot=clamp((a.r-a.b)*2.4-.18,0.,1.)*smoothstep(.10,.42,a.r);
  c+=a*vec3(1.5,.82,.42)*hot*uNight*.62;
  float white=smoothstep(.52,.92,L)*(1.-flat_);c+=a*vec3(1.,.86,.64)*white*uNight*.16*near;
  vec2 cell=vec2(q.x*150.,q.y*170.);float w=hash(floor(cell)+3.);vec2 fc=fract(cell)-.5;
  float town=step(.93,w)*exp(-dot(fc,fc)*26.)*(1.-smoothstep(.05,.12,d))*smoothstep(.004,.02,d)*(1.-green)*(1.-sky)*(1.-smoothstep(look.x+.05,look.x+.22,q.y));
  c+=vec3(1.5,.93,.45)*town*uNight*(.55+.45*sin(uTime*.7+w*90.));
 }
 // wet ground and water carry the sky and the building above them
 float wet=max(uWet*flat_*.80,max(water*.55,min(1.,under*9.)*.85));
 if(wet>.01){
  float base=look.x*.80;vec2 r=vec2(q.x+rip*.020+rip2*.008,base+(base-q.y)*1.15+rip*.03);
  float rs=matte(mp,r);vec3 rc=mix(lin(texture2D(ph,r).rgb)*gain*(uAmb+uKey*.7),skyAt(vec2(g.x,abs(g.y)+7.+rip*6.)),rs);
  rc+=lin(texture2D(ph,r).rgb)*vec3(1.6,.9,.4)*uNight*.5*(1.-rs);
  float fres=.30+.45*smoothstep(0.,look.x,q.y);
  c=mix(c*(1.-.42*uWet*flat_),rc,wet*fres*(.78+.44*rip));
  if(uRain>.02){vec2 z=vec2(q.x*70.,q.y*240.);vec2 ce=floor(z);float s=hash(ce),ag=fract(uTime*(1.5+s)+s*17.);
   c+=vec3(.30,.36,.44)*exp(-abs(length(fract(z)-.5)-ag*.46)*30.)*(1.-ag)*step(1.-uRain*.8,s)*flat_*(1.-.7*uNight);}
 }
 c*=mix(1.,.40,smoothstep(0.,.55,under));
 // air between the camera and the place takes the colour of the horizon
 vec3 hz=airAt(g.x*.4);
 float far=1.-d;float f=1.-exp(-far*far*uHaze);c=mix(c,hz,f*(1.-.35*uNight));
 vec3 mist=mix(vec3(.62,.66,.70),vec3(.045,.055,.075),uNight);
 float bank=.72+.56*fbm(vec2(q.x*3.-uTime*.03,q.y*4.+uTime*.01));
 float fg=1.-exp(-uFog*bank*(.10+far*far*2.7));c=mix(c,mist,fg);
 c+=vec3(.66,.76,1.)*uFlash*a*.9;
 c=mix(c,vec3(.80,.86,.93)*mix(1.,.16,uNight),uSnow*smoothstep(.0,.03,-gy)*.62*(1.-water));
 return vec4(c,sky);
}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;
 vec2 g=uGaze.xy+uv*uGaze.zw;
 float d,db=0.;vec2 p=uView.xy+uv*uView.zw;
 vec2 f=vec2(uLook.y,uLook.x+.12);p=f+(p-f)*uZoom;
 vec4 A=vec4(0.,0.,0.,1.);d=0.;
 // most of the screen is either open sky or solid ground: do only the half that shows
 vec2 e=uShift*1.2;bool open=uSwap<1.||p.y<uLook.x+.06||min(matte(uMap,p),min(matte(uMap,p+e),matte(uMap,p-e)))<.997;
 if(uSwap>0.&&open)A=scene(uPhoto,uMap,p,uLook,uOwn,uGain.x,uTop,g,d);
 vec3 S=vec3(0.);
 if(uSwap<1.||A.a>.002){S=skyAt(g);
  vec3 mist=mix(vec3(.62,.66,.70),vec3(.045,.055,.075),uNight);
  S=mix(S,mist,(1.-exp(-uFog*2.6))*(1.-.45*smoothstep(8.,46.,g.y)));}
 vec3 col=mix(A.rgb,S,A.a);
 if(uSwap<1.){
  vec2 pb=uViewB.xy+uv*uViewB.zw;vec2 fb=vec2(uLookB.y,uLookB.x+.12);pb=fb+(pb-fb)*(1.-.22*uSwap);
  vec4 B=scene(uPhotoB,uMapB,pb,uLookB,uOwnB,uGain.y,uTopB,g,db);vec3 cb=mix(B.rgb,S,B.a);
  // the old place leaves from near to far, the new one arrives behind it
  float t=smoothstep(0.,.42,uSwap*1.42-(1.-db)*.42*(1.-B.a)-.10*(noise(uv*vec2(7.,11.)+3.)-.5));
  col=mix(cb,col,t);
 }
 col=mix(col,mix(vec3(.55,.46,.34),vec3(.03),uNight),uDust*.30*noise(vec2(uv.x*3.-uTime*.9,uv.y*4.)));
 if(uRain>0.)col=mix(col,mix(vec3(.46,.51,.57),vec3(.035,.045,.062),uNight),uRain*.20*(1.-.4*uv.y));
 vec2 v=uv-.5;col*=1.-dot(v,v)*.34;
 col=enc(col);
 col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/200.;
 gl_FragColor=vec4(col,1.);
}`;
  const GLASS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime;uniform sampler2D uSky;uniform sampler2D uMask;uniform float uRain;uniform float uSlant;uniform float uLayers;uniform float uFlash;
uniform float uBoltX;uniform float uSeed;uniform float uDay;uniform float uFog;uniform float uHeat;
`+NOISE+FRONT_HELPERS+`
float sat(float x){return clamp(x,0.,1.);}
// Rain on the glass, after Martijn Steinrucken's "Heartfelt": one layer of fine static droplets that
// bloom and fade, plus two layers of sliding drops with a stutter (gravity vs surface tension) that
// leave a trail of small droplets. The coverage field's gradient gives each drop a lens normal.
vec3 N13(float p){vec3 p3=fract(vec3(p)*vec3(.1031,.11369,.13787));p3+=dot(p3,p3.yzx+19.19);return fract(vec3((p3.x+p3.y)*p3.z,(p3.x+p3.z)*p3.y,(p3.y+p3.z)*p3.x));}
float Saw(float b,float t){return smoothstep(0.,b,t)*(1.-smoothstep(b,1.,t));}
vec2 DropLayer(vec2 uv,float t){
 vec2 UV=uv;uv.y+=t*.75;
 vec2 a=vec2(6.,1.);vec2 grid=a*2.;
 vec2 id=floor(uv*grid);float colShift=N13(id.x).x;uv.y+=colShift;
 id=floor(uv*grid);vec3 n=N13(id.x*35.2+id.y*2376.1);
 vec2 st=fract(uv*grid)-vec2(.5,0.);
 float x=n.x-.5;float y=UV.y*20.;float wiggle=sin(y+sin(y));
 x+=wiggle*(.5-abs(x))*(n.z-.5);x*=.7;
 float ti=fract(t+n.z);y=(Saw(.85,ti)-.5)*.9+.5;
 vec2 p=vec2(x,y);float d=length((st-p)*a.yx);
 float mainDrop=(1.-smoothstep(0.,.4,d));
 float r=sqrt(1.-smoothstep(y,1.,st.y));float cd=abs(st.x-x);
 float trail=1.-smoothstep(.15*r*r,max(.0001,.23*r),cd);float trailFront=smoothstep(-.02,.02,st.y-y);trail*=trailFront*r*r;
 y=UV.y;
 y=fract(y*10.)+(st.y-.5);float dd=length(st-vec2(x,y));float droplets=1.-smoothstep(0.,.3,dd);
 float m=mainDrop+droplets*r*trailFront;
 return vec2(m,trail);
}
float StaticDrops(vec2 uv,float t){
 uv*=30.;vec2 id=floor(uv);uv=fract(uv)-.5;
 vec3 n=N13(id.x*107.45+id.y*3543.654);vec2 p=(n.xy-.5)*.6;float d=length(uv-p);
 float sz=mix(.12,.34,fract(n.x*7.3));   // v407: bead radius varies; most cells stay empty
 float fade=Saw(.025,fract(t*.6+n.z));return (1.-smoothstep(sz*.25,sz,d))*step(.65,fract(n.z*10.))*fade;}
vec2 Drops(vec2 uv,float t,float l0,float l1,float l2){
 float s=StaticDrops(uv,t)*l0;vec2 m1=DropLayer(uv,t)*l1;vec2 m2=DropLayer(uv*1.85,t)*l2;
 float c=s+m1.x+m2.x;c=smoothstep(.3,1.,c);return vec2(c,max(m1.y*l0,m2.y*l1));}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
 float t=uTime*.2;
 // drop field in a centred, aspect-correct space; wind slants the whole pane a little
 vec2 duv=(gl_FragCoord.xy-.5*uRes)/uRes.y*2.1;duv.x+=duv.y*uSlant*.12;
 // mist for any rain; sliding drops only once it rains properly, and never a full curtain of them
 float l0=smoothstep(-.3,1.,uRain)*1.1,l1=smoothstep(.43,1.,uRain)*.73,l2=smoothstep(.25,.8,uRain)*.65;
 vec2 c=uRain>0.?Drops(duv,t,l0,l1,l2):vec2(0.);
 vec2 e=vec2(.0015,0.);
 vec2 nrm=uRain>0.&&c.x>.001?vec2(Drops(duv+e,t,l0,l1,l2).x-c.x,Drops(duv+e.yx,t,l0,l1,l2).x-c.x):vec2(0.);
 float m=c.x;vec2 off=clamp(nrm*.45,vec2(-.063),vec2(.063));
 vec3 col=vec3(0.);float alpha=0.;
 // v407: mask alpha 1 = text (nothing drawn over it); ~.5 = a UI glass panel. The scene behind a drop
 // that sits on a dark panel is that panel, not the bright sky, so there the drop is a clear lens:
 // a highlight and a thin rim only. Painting sky through it made white specks all over the panels.
 float cover=texture2D(uMask,uv).a;float hide=smoothstep(.62,.85,cover);float panel=smoothstep(.18,.38,cover)*(1.-hide);
 // 1. heat shimmer: a wavering copy of the scene low in the frame (hot air rising off the ground)
 if(uHeat>0.){
  float band=smoothstep(.0,.35,uv.y)*(1.-smoothstep(.3,.62,uv.y));
  vec2 wob=vec2(sin(uv.y*60.+t*5.+sin(uv.x*22.+t*3.)*.8),cos(uv.x*48.-t*4.))*.006*band;
  vec3 sh=texture2D(uSky,clamp(uv+wob,.001,.999)).rgb;
  float sa=band*.55*uHeat;col+=sh*sa;alpha+=sa;
 }
 // 2. rain streaks + typhoon bands, in front of the app
 if(uRain>0.){
  vec2 ruv=vec2(uv.x*asp,uv.y);
  float r=rainSheet(ruv,36.,1.9,t,2.)*.85;
  if(uLayers>1.)r+=rainSheet(ruv,19.,2.6,t,3.);
  if(uLayers>2.)r+=rainSheet(ruv,64.,1.3,t,1.)*.55;
  r=sat(r*(.5+.7*uRain));
  float bands=abs(uSlant)>1.?smoothstep(.45,.75,fbm(vec2(uv.x*1.6+uv.y*uSlant*.5-t*.9,uv.y*.6+t*.15),3.))*.35*uRain:0.;
  vec3 rainCol=mix(vec3(.55,.6,.68),vec3(.9,.93,.96),uDay)+uFlash*.5;
  float ra=r*mix(.085,.26,uRain)*(1.-.72*panel);col=col*(1.-ra)+rainCol*ra;alpha=alpha*(1.-ra)+ra;
  vec3 bandCol=mix(vec3(.3,.34,.38),vec3(.8,.84,.88),uDay);col=col*(1.-bands)+bandCol*bands;alpha=alpha*(1.-bands)+bands;
 }
 // 3. drops on the glass: each one a small lens showing the scene behind, inverted and shrunk, with a
 //    highlight on the sun side; trails wipe a thin film that slightly darkens the pane
 if(uRain>0.&&m>.01){
  vec3 bg=texture2D(uSky,clamp(uv+off*vec2(1.,-1.),.001,.999)).rgb;
  // a drop is only the scene bent through it: no grey fill, a thin rim and one small highlight
  vec3 dc=bg*(1.04+uDay*.08)+vec3(.9,.95,1.)*pow(sat(dot(normalize(vec3(nrm*10.,.5)),normalize(vec3(-.4,.55,.7)))),18.)*(.35+.25*uDay)+uFlash*.25;
  dc+=smoothstep(.012,.03,length(off))*(.025+.06*uDay);
  float da=smoothstep(.05,.5,m)*(.47+.37*uRain);
  float sp=pow(sat(dot(normalize(vec3(nrm*10.,.5)),normalize(vec3(-.4,.55,.7)))),18.);
  float rim=smoothstep(.012,.03,length(off));
  vec3 dcP=mix(vec3(.05,.08,.12),vec3(.9,.95,1.),sat(sp*1.4));float daP=smoothstep(.05,.5,m)*sat(sp*.85+rim*.16);
  dc=mix(dc,dcP,panel);da=mix(da,daP,panel);
  col=col*(1.-da)+dc*da;alpha=alpha*(1.-da)+da;
 }
 if(uRain>0.&&c.y>.01){float ta=c.y*.08;col=col*(1.-ta)+vec3(.55,.6,.68)*ta;alpha=alpha*(1.-ta)+ta;}
 // 4. fog: drifting mist banks between the viewer and the scene
 if(uFog>0.){
  float mist=fbm(vec2(uv.x*2.2+t*.05,uv.y*3.-t*.02),4.)*.6+fbm(vec2(uv.x*5.+t*.09,uv.y*7.),3.)*.4;
  float fa=smoothstep(.38,.72,mist)*uFog*(.16+.34*(1.-uv.y))*(1.-.72*panel);
  vec3 fc=mix(vec3(.1,.12,.15),vec3(.86,.89,.92),uDay);col=col*(1.-fa)+fc*fa;alpha=alpha*(1.-fa)+fa;
 }
 // 5. lightning bolt in front of everything
 vec2 bl=bolt(uv,asp);
 col+=vec3(.92,.95,1.)*bl.x*1.4+vec3(.6,.7,1.)*bl.y;alpha=sat(alpha+bl.x+bl.y*.6);
 if(alpha<.003){gl_FragColor=vec4(0.);return;}
 alpha*=(1.-hide);
 // Every source above is already premultiplied. Apply the text mask once.
 gl_FragColor=vec4(min(vec3(alpha),col*(1.-hide)),alpha);
}`;
  let canvas=null,gl=null,prog=null,U={},w=1,h=1,scale=.66,lost=false,failed=false;
  // glass plane (front): its own context; the sky canvas is uploaded as a texture while it rains
  let gcanvas=null,ggl=null,gprog=null,GU={},gtexSky=null,gtexMask=null,gfailed=false,glassOn=false,maskSrc=null,maskDirty=true;
  function compile(g,type,src){const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS)){const e=g.getShaderInfoLog(s);g.deleteShader(s);throw Error(e)}return s}
  function program(g,frag,names){const p=g.createProgram();g.attachShader(p,compile(g,g.VERTEX_SHADER,VERT));g.attachShader(p,compile(g,g.FRAGMENT_SHADER,frag));g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
    const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const loc=g.getAttribLocation(p,'p');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
    const u={};for(const n of names)u[n]=g.getUniformLocation(p,n);return {p,u}}
  function texture(g,unit){const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
  // Seeded once per context, 256 KiB and no external texture requests.
  function createLattice(g){
    const data=new Uint8Array(256*256*4);let seed=5381;
    for(let i=0;i<data.length;i+=4){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      data[i]=seed>>>24;data[i+3]=255;
    }
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      data[(y*256+x)*4+1]=data[(((y+17)&255)*256+((x+37)&255))*4];
    }
    texture(g,1);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.REPEAT);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,data);
    g.uniform1i(U.uAir,1);g.activeTexture(g.TEXTURE0);
  }
  /* Texture slots: 0/2 photographs, 3/4 maps, 5/6 skies. Slot pairs swap roles; nothing is uploaded twice. */
  let quality='rich',theatre=false;
  const slots={photo:[null,null],map:[null,null],sky:[null,null]},have={sky:'',swapAt:-9,sceneAt:-9};
  const UNIT={photo:[0,2],map:[3,4],sky:[5,6]},NAMES={photo:['uPhoto','uPhotoB'],map:['uMap','uMapB'],sky:['uSky','uSkyB']};
  const bindings={photo:0,map:0,sky:0};
  let now=null,before=null,skyNow='',clock=0;
  function put(kind,source){ // the newest picture takes the other slot and becomes the current one
    const i=bindings[kind]=1-bindings[kind];gl.activeTexture(gl.TEXTURE0+UNIT[kind][i]);gl.bindTexture(gl.TEXTURE_2D,slots[kind][i]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.uniform1i(U[NAMES[kind][0]],UNIT[kind][i]);gl.uniform1i(U[NAMES[kind][1]],UNIT[kind][1-i]);gl.activeTexture(gl.TEXTURE0);
  }
  function setup(){
    const opts={alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power',preserveDrawingBuffer:true};
    gl=canvas.getContext('webgl',{...opts,failIfMajorPerformanceCaveat:true})||canvas.getContext('webgl',opts);
    if(!gl)throw Error('no webgl');
    const r=program(gl,FRAG,['uRes','uTime','uPhoto','uPhotoB','uMap','uMapB','uSky','uSkyB','uAir','uView','uViewB','uGaze','uLook','uLookB','uOwn','uOwnB','uGain','uShift','uZoom','uSwap','uSkySwap','uSteps','uTop','uTopB','uFlip','uKey','uAmb','uSide','uSat','uNight','uDusk','uCover','uWet','uRain','uFog','uHaze','uSnow','uWind','uFlash','uBoltX','uSeed','uDust','uCloudOffset','uHumidity','uMoon']);prog=r.p;U=r.u;
    createLattice(gl);const blank=new Uint8Array([0,0,0,255]);
    for(const kind in slots)for(let i=0;i<2;i++){slots[kind][i]=texture(gl,UNIT[kind][i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,blank);gl.uniform1i(U[NAMES[kind][i]],UNIT[kind][i])}
    gl.activeTexture(gl.TEXTURE0);bindings.photo=bindings.map=bindings.sky=0;have.sky='';have.sceneAt=have.swapAt=-9;before=null;
    if(now){const keep=now;now=null;setScene(keep,true)}
    if(skyNow){const k=skyNow;skyNow='';setSky(k.key,k.image,true)}
  }
  /* scene: {id,photo,map,look:[horizon,focusX,subject,water],own:[r,g,b],gain,top,aspect} — decoded images only */
  function setScene(scene,instant){
    if(!gl||lost){now=scene;return}
    put('photo',scene.photo);put('map',scene.map);before=now&&!instant?now:null;now=scene;have.sceneAt=instant||!before?-9:clock;
  }
  function setSky(key,image,instant){
    if(skyNow&&skyNow.key===key)return;skyNow={key,image};if(!gl||lost)return;
    const first=!have.sky;put('sky',image);have.sky=key;have.swapAt=instant||first?-9:clock;
  }
  function setupGlass(){
    if(gcanvas||gfailed)return;
    try{
      gcanvas=document.createElement('canvas');gcanvas.id='nature-glass-gl';gcanvas.setAttribute('aria-hidden','true');gcanvas.style.display='none';
      const fx=document.getElementById('wxfx');if(fx)document.body.insertBefore(gcanvas,fx);else document.body.appendChild(gcanvas);
      ggl=gcanvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power'});
      if(!ggl)throw Error('no webgl (glass)');
      const r=program(ggl,GLASS,['uRes','uTime','uSky','uMask','uRain','uSlant','uLayers','uFlash','uBoltX','uSeed','uDay','uFog','uHeat']);gprog=r.p;GU=r.u;
      gtexSky=texture(ggl,0);gtexMask=texture(ggl,1);ggl.uniform1i(GU.uSky,0);ggl.uniform1i(GU.uMask,1);
      ggl.enable(ggl.BLEND);ggl.blendFunc(ggl.ONE,ggl.ONE_MINUS_SRC_ALPHA);ggl.pixelStorei(ggl.UNPACK_FLIP_Y_WEBGL,true);
      gcanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();glassOn=false;gfailed=true;gcanvas.style.display='none'},false);
    }catch(e){gfailed=true;try{console.log('glass-gl unavailable, using 2D beads',e&&e.message)}catch(_){}if(gcanvas&&gcanvas.parentNode)gcanvas.parentNode.removeChild(gcanvas);gcanvas=null;ggl=null}
  }
  function init(){
    if(canvas||failed)return api.ok;
    try{
      canvas=document.createElement('canvas');canvas.id='nature-sky-gl';canvas.setAttribute('aria-hidden','true');
      const sky=document.getElementById('nature-sky');if(sky)document.body.insertBefore(canvas,sky);else document.body.appendChild(canvas);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;api.ok=false;show(false)},false);
      canvas.addEventListener('webglcontextrestored',()=>{try{lost=false;setup();api.ok=true;resize(w,h,quality);maskDirty=true;if(root.WxFx)root.WxFx.refresh()}catch(e){fail(e)}},false);
      setup();api.ok=true;setupGlass();
    }catch(e){fail(e)}
    return api.ok;
  }
  function fail(e){failed=true;api.ok=false;try{console.log('sky-gl unavailable, using plates',e&&e.message)}catch(_){}if(canvas&&canvas.parentNode)canvas.parentNode.removeChild(canvas);canvas=null;gl=null}
  function resize(W,H,level){
    w=Math.max(1,W|0);h=Math.max(1,H|0);
    quality=level;
    // Pixel ceilings apply only to the background and glass, never to UI text. With the interface away the
    // picture is the whole point, so it gets three times the budget.
    const dpr=Math.min(root.devicePixelRatio||1,theatre?2.4:1.5);
    scale=Math.min(dpr*(level==='subtle'?.62:level==='balanced'?.82:1),
      Math.sqrt((theatre?(level==='subtle'?520000:level==='balanced'?1000000:1900000):(level==='subtle'?230000:level==='balanced'?380000:620000))/(w*h)));
    if(!canvas)return;
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));
    if(gl)gl.viewport(0,0,canvas.width,canvas.height);
    if(gcanvas){gcanvas.style.width=w+'px';gcanvas.style.height=h+'px';const gs=Math.min(level==='subtle'?.75:level==='balanced'?1:Math.min(1.35,root.devicePixelRatio||1),Math.sqrt((level==='subtle'?300000:level==='balanced'?540000:920000)/(w*h)));gcanvas.width=Math.max(2,Math.round(w*gs));gcanvas.height=Math.max(2,Math.round(h*gs));if(ggl)ggl.viewport(0,0,gcanvas.width,gcanvas.height)}
  }
  function setMask(cv){maskSrc=cv;maskDirty=true}
  function show(on){if(canvas)canvas.style.display=on?'':'none';if(!on&&gcanvas){gcanvas.style.display='none';glassOn=false}}
  const clamp=(v,a,b)=>v<a?a:v>b?b:v,ramp=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mixv=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  /* Light on the place. Every value is a function of sun height, cloud and weather, so it never jumps. */
  function light(s){
    const el=s.elevation,cover=clamp(s.cover||0,0,1),m=s.mode||'clear',rain=clamp(s.rain||0,0,1),stormy=['storm','typhoon','hail','heavy'].includes(m)?1:0;
    const night=1-ramp(-11,-5,el),dusk=ramp(-9,-1,el)*(1-ramp(4,16,el)),gray=ramp(.55,.95,cover);
    let key=mixv([1.02,.99,.92],[.50,.53,.57],gray),amb=mixv([.13,.16,.20],[.40,.43,.47],gray);
    key=mixv(key,mixv([1.22,.66,.28],[.46,.38,.38],gray),dusk);amb=mixv(amb,mixv([.17,.15,.24],[.24,.24,.30],gray),dusk);
    const low=1-ramp(-8,4,el);key=mixv(key,[.20,.18,.27],low*(1-night));amb=mixv(amb,[.16,.16,.26],low*(1-night));
    const moon=s.moonUp||0;key=mixv(key,[.016+.030*moon,.026+.044*moon,.062+.078*moon],night);amb=mixv(amb,[.013,.021,.052],night);
    const dim=1-.34*rain-.24*stormy;key=key.map(v=>v*dim);amb=amb.map(v=>v*(1-.20*stormy));
    return{key,amb,night,dusk,sat:(1.06-.26*gray-.16*rain-.10*stormy)*(1-.38*night),side:(.95-.8*gray)*(1-.4*night),
      haze:(.08+.26*ramp(.75,1,(s.humidity||60)/100)+.16*gray+.20*dusk+.85*rain+(m==='heat'?.35:0)+(m==='typhoon'?.8:0)),
      fog:m==='fog'?.95:clamp(s.fog||0,0,.35)*.8,dust:m==='wind'?.6:m==='typhoon'?.45:0,snow:m==='snow'?1:0,wet:m==='snow'?0:clamp(rain*1.6,0,1)};
  }
  /* Which photographed sky belongs to this moment. */
  function skyFor(s){
    const m=s.mode||'clear',c=s.cover||0,el=s.elevation;
    if(['storm','typhoon','hail','heavy'].includes(m))return'storm';
    if(['rain','drizzle','fog','snow'].includes(m))return el>-6&&el<5&&m==='drizzle'?'glow':'gray';
    if(c>.86)return'gray';
    if(el>-9&&el<=-1.5)return c>.30?'glow':'dusk';
    if(el>-1.5&&el<9)return c>.62?'glow':'gold';
    return c<.16?'clear':c<.52?'fair':'cloud';
  }
  // s: {time, elevation, azimuth, hourAngle, moonPhase, cover, wind, mode, season, level, fog, camera}
  function render(s){
    if(!gl||lost||!api.ok)return false;clock=s.time||0;
    if(!now||!skyNow)return false;
    const ph=s.moonPhase||0,ha=(s.hourAngle||0)-ph*Math.PI*2,moonEl=8+Math.cos(ha)*30,L=light({...s,moonUp:(.5-.5*Math.cos(ph*Math.PI*2))*ramp(2,14,moonEl)*(1-.8*clamp(s.cover||0,0,1))}),C=s.camera,fade=(at,len)=>s.still?1:clamp((clock-at)/len,0,1),swap=before?fade(have.sceneAt,1.5):1,sk=fade(have.swapAt,2.6);
    if(before&&swap>=1)before=null;
    const f3=(n,v)=>gl.uniform3f(U[n],v[0],v[1],v[2]),f4=(n,v)=>gl.uniform4f(U[n],v[0],v[1],v[2],v[3]);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);gl.uniform1f(U.uTime,clock);
    f4('uView',C.view);f4('uViewB',C.viewB||C.view);f4('uGaze',C.gaze);const old=before||now;
    f4('uLook',now.look);f4('uLookB',old.look);f3('uOwn',now.own);f3('uOwnB',old.own);gl.uniform2f(U.uGain,now.gain,old.gain);gl.uniform1f(U.uTop,now.top);gl.uniform1f(U.uTopB,old.top);
    gl.uniform2f(U.uShift,C.shift[0],C.shift[1]);gl.uniform1f(U.uZoom,C.zoom);
    gl.uniform1f(U.uSwap,before?swap*swap*(3-2*swap):1);gl.uniform1f(U.uSkySwap,sk*sk*(3-2*sk));
    gl.uniform1f(U.uSteps,s.level==='subtle'?5:theatre?(s.level==='balanced'?10:15):7);gl.uniform1f(U.uFlip,C.flip);
    f3('uKey',L.key);f3('uAmb',L.amb);gl.uniform3f(U.uSide,1,.55,L.side);
    gl.uniform1f(U.uSat,L.sat);gl.uniform1f(U.uNight,L.night);gl.uniform1f(U.uDusk,L.dusk);gl.uniform1f(U.uCover,clamp(s.cover||0,0,1));
    const rain=clamp(s.rain||0,0,1),slant=clamp(s.slant||0,-1.6,1.6);
    gl.uniform1f(U.uWet,L.wet);gl.uniform1f(U.uRain,rain);gl.uniform1f(U.uFog,L.fog);gl.uniform1f(U.uHaze,L.haze);gl.uniform1f(U.uSnow,L.snow);gl.uniform1f(U.uDust,L.dust);
    gl.uniform1f(U.uWind,clamp((s.wind||0)/20,0,6));gl.uniform2f(U.uCloudOffset,s.cloudX||0,s.cloudZ||0);gl.uniform1f(U.uHumidity,clamp((s.humidity||0)/100,0,1));
    gl.uniform1f(U.uFlash,clamp(s.flash||0,0,1));gl.uniform1f(U.uBoltX,s.boltX==null?.5:s.boltX);gl.uniform1f(U.uSeed,(s.boltSeed||0)+1);
    f4('uMoon',[C.gazeMid+Math.sin(ha)*12,moonEl,ph,L.night*ramp(2,9,moonEl)]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    renderGlass(s,rain,slant);
    return true;
  }
  // Drops on the front glass, refracting the sky frame just rendered. Off (and hidden) when dry.
  function renderGlass(s,rain,slant){
    const flash=Math.max(0,Math.min(1,s.flash||0)),fog=s.mode==='fog'?.75:Math.max(0,Math.min(.35,s.fog||0)),heat=s.heat?1:0;
    const want=(rain>0||flash>0||fog>0||heat>0)&&!!ggl&&!gfailed&&s.glass!==false;
    if(want!==glassOn){glassOn=want;if(gcanvas)gcanvas.style.display=want?'':'none'}
    if(!want)return;
    ggl.activeTexture(ggl.TEXTURE0);ggl.bindTexture(ggl.TEXTURE_2D,gtexSky);ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGB,ggl.RGB,ggl.UNSIGNED_BYTE,canvas);
    ggl.activeTexture(ggl.TEXTURE1);ggl.bindTexture(ggl.TEXTURE_2D,gtexMask);
    if(maskDirty){maskDirty=false;if(maskSrc)ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGBA,ggl.RGBA,ggl.UNSIGNED_BYTE,maskSrc);else ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGBA,1,1,0,ggl.RGBA,ggl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]))}
    ggl.uniform2f(GU.uRes,gcanvas.width,gcanvas.height);ggl.uniform1f(GU.uTime,s.time||0);ggl.uniform1f(GU.uRain,rain);ggl.uniform1f(GU.uSlant,slant);
    ggl.uniform1f(GU.uLayers,s.level==='subtle'?1:s.level==='balanced'?2:3);ggl.uniform1f(GU.uFlash,flash);
    ggl.uniform1f(GU.uBoltX,s.boltX==null?.5:s.boltX);ggl.uniform1f(GU.uSeed,(s.boltSeed||0)+1);ggl.uniform1f(GU.uDay,Math.max(0,Math.min(1,(s.elevation+8)/20)));ggl.uniform1f(GU.uFog,fog);ggl.uniform1f(GU.uHeat,heat);
    ggl.clearColor(0,0,0,0);ggl.clear(ggl.COLOR_BUFFER_BIT);ggl.drawArrays(ggl.TRIANGLES,0,3);
  }
  const api={ok:false,init,resize,render,show,setMask,setScene,setSky,skyFor,light,theatre(on){if(theatre===!!on)return;theatre=!!on;resize(w,h,quality)},busy:()=>!!before||clock-have.swapAt<2.6,scene:()=>now,glassActive:()=>glassOn,canvas:()=>canvas,glassCanvas:()=>gcanvas,_debug:()=>({ok:api.ok,lost,failed,scale,size:canvas?[canvas.width,canvas.height]:null,glass:{on:glassOn,failed:gfailed,size:gcanvas?[gcanvas.width,gcanvas.height]:null}})};
  root.SkyGL=api;
})(window);
