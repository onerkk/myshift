/* v343 — procedural WebGL sky (back plane) and front plane: rain, refracting drops, lightning, fog, heat shimmer.
   Replaces the five static plates, cloud sprites, sun/moon/star sprites of the v341 background.
   The sky is computed per pixel from the real solar elevation/azimuth, cloud cover, wind and
   weather family; clouds are FBM noise lit by the sun so they drift, thicken and darken instead
   of being pasted bitmaps. Rain, snow, botany, animals, glass effects stay in nature-effects.js.
   Stage 2: rain streaks and rain haze in the sky pass; lightning is a procedural bolt that lights the
   cloud field from its position; drops on the glass (front plane) refract the rendered sky behind them
   and respect the text-protection mask from nature-effects.js.
   Fails closed: any WebGL problem sets SkyGL.ok=false and nature-effects falls back to v341 plates.
   No weather data, account or pay state is read or written here. */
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
 vec2 p=uv*vec2(scale,scale*.18);p.x+=p.y*uSlant*.6;p.y+=t*speed;
 vec2 c=floor(p),f=fract(p);float h=hash(c+seed);if(h<.62)return 0.;
 float x=mix(.2,.8,hash(c+seed+7.));float len=mix(.3,.9,hash(c+seed+3.));
 float d=abs(f.x-x)*scale*.05;float along=smoothstep(.0,.35,f.y)*smoothstep(len,len-.08,f.y);   // tail fades in, head is sharp
 return smoothstep(.02,.0,d)*along*(.4+.6*(h-.62)*2.6);}
// Procedural bolt in screen space; fades inside thick cloud. Returns core, glow in x,y.
vec2 bolt(vec2 uv,float asp){
 if(uFlash<=0.)return vec2(0.);
 float y=uv.y,bottom=.42+.1*hash(vec2(uSeed,2.));
 float path=uBoltX+(fbm(vec2(y*7.+uSeed*3.,uSeed),4.)-.5)*.14*(1.-y)+(noise(vec2(y*31.+uSeed,uSeed*5.))-.5)*.03;
 float d=abs(uv.x-path)*asp;float span=smoothstep(bottom,bottom+.06,y)*smoothstep(1.,.96,y);
 float core=exp(-d*260.)*span,glow=exp(-d*14.)*span*.35;
 // one branch
 float by=.62+.15*hash(vec2(uSeed,9.));float bp=path+(y-by)*(.5+.4*hash(vec2(uSeed,4.)))*sign(hash(vec2(uSeed,6.))-.5)+(noise(vec2(y*23.,uSeed))-.5)*.03;
 float bd=abs(uv.x-bp)*asp;float bspan=smoothstep(by-.2,by-.14,y)*smoothstep(by+.01,by-.01,y);
 core+=exp(-bd*300.)*bspan*.7;glow+=exp(-bd*18.)*bspan*.2;
 return vec2(core,glow)*uFlash;}
`;
  const FRAG=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime;uniform vec3 uSun;uniform float uEl;
uniform sampler2D uLandscape;
uniform vec3 uPlate;
uniform vec2 uCloudOffset;uniform float uCover;uniform float uWind;uniform float uStorm;uniform float uWet;uniform float uFog;
uniform float uMoonPhase;uniform vec3 uMoon;uniform vec3 uTint;uniform vec2 uTilt;uniform float uOct;uniform float uHeat;uniform float uCold;
uniform float uRain;uniform float uSlant;uniform float uFlash;uniform float uBoltX;uniform float uSeed;
float hash(vec2 p){p=fract(p*.3183099+vec2(.71,.113));p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,float oct){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
 for(int i=0;i<5;i++){if(float(i)>=oct)break;v+=a*noise(p);p=m*p+vec2(17.3,9.1);a*=.5;}return v;}
float star(vec3 rd,float t){vec2 q=rd.xz/(rd.y+.25)*42.;vec2 c=floor(q),f=fract(q)-.5;float h=hash(c);
 if(h<.93)return 0.;vec2 o=vec2(hash(c+1.7),hash(c+3.1))-.5;float d=length(f-o*.7);
 float tw=.6+.4*sin(t*(1.+h*3.)+h*40.);return smoothstep(.07,.0,d)*tw*(.2+.8*(h-.93)*14.);}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
 // Camera facing south; horizon at 28% from the bottom, same framing as v341 plates.
 vec3 rd=normalize(vec3((uv.x-.5)*asp*1.05+uTilt.x*.03,(uv.y-.28)*1.25-uTilt.y*.03,1.));
 float el=uEl;                       // sun elevation, degrees
 float day=smoothstep(-8.,12.,el);   // 0 night -> 1 full day
 float dusk=exp(-pow(abs(el-1.)/7.,2.)); // twilight band around the horizon
 float night=1.-smoothstep(-12.,-3.,el);
 float sunDot=max(dot(rd,uSun),0.);
 float horizon=1.-clamp(rd.y,0.,1.);
 // sky colours
 vec3 zenithDay=vec3(.19,.43,.78),horDay=vec3(.72,.84,.93);
 vec3 zenithNight=vec3(.03,.05,.11),horNight=vec3(.09,.12,.2);
 vec3 zenith=mix(zenithNight,zenithDay,day),hor=mix(horNight,horDay,day);
 vec3 sky=mix(zenith,hor,pow(horizon,1.9));
 // twilight: warm band where the sun sits, violet opposite
 float sunSide=.5+.5*dot(normalize(vec2(rd.x,rd.z)),normalize(vec2(uSun.x,uSun.z)+1e-4));
 vec3 duskCol=mix(vec3(.32,.22,.46),vec3(1.,.55,.28),sunSide);
 sky=mix(sky,duskCol,dusk*pow(horizon,2.2)*.85);
 sky=mix(sky,vec3(1.,.74,.42),dusk*pow(sunDot,18.)*.6);
 // haze & sun glow (Mie)
 sky+=vec3(1.,.95,.85)*pow(sunDot,6.)*.18*day;
 sky+=vec3(1.,.9,.7)*pow(sunDot,120.)*1.4*day;
 sky+=vec3(.7,.78,1.)*uFlash*.03;
 // weather darkening of the whole dome
 vec3 overcast=mix(vec3(.46,.52,.58),vec3(.22,.26,.31),uStorm);
 overcast=mix(overcast*.12,overcast,day);
 sky=mix(sky,overcast,smoothstep(.55,1.,uCover)*.6);
 // stars + moon
 float starV=night*(1.-uCover)*(1.-uFog);
 if(starV>0.&&rd.y>0.)sky+=vec3(.9,.95,1.)*star(rd,uTime)*starV;
 float moonDot=dot(rd,uMoon);
 if(uMoon.y>-.05){
  float disc=smoothstep(.99945,.9997,moonDot);
  // phase: lit side faces the sun direction
  vec3 side=normalize(cross(uMoon,vec3(0.,1.,0.)));float ph=uMoonPhase;
  float u=dot(rd-uMoon*moonDot,side)/.028,k=cos(ph*6.2832);
  float z=sqrt(max(0.,1.-2.*(1.-moonDot)/.0009));
  float lit=smoothstep(-.06,.06,u*sin(ph*6.2832)-z*k);
  vec3 moonCol=vec3(.93,.95,.98)*(.1+.9*lit);
  sky=mix(sky,moonCol,disc*night*(1.-smoothstep(.5,.95,uCover)));
  sky+=vec3(.6,.7,.9)*pow(max(moonDot,0.),300.)*.5*night*(1.-uCover*.6);
 }
 // clouds: two slabs projected from the camera onto planes at two heights
 float cl=clamp(uCover,0.,1.);
 vec3 col=sky;
 if(rd.y>.005){

  vec2 lo=rd.xz/rd.y*1.1-uCloudOffset*1.6+uTilt*.08;
  vec2 hi=rd.xz/rd.y*2.6-uCloudOffset*2.3;
  // domain warp gives billowing edges instead of streaks
  vec2 warp=vec2(fbm(lo*.6+vec2(1.,8.),uOct-2.),fbm(lo*.6+vec2(5.,2.),uOct-2.))-.5;
  lo+=warp*.9;
  float n=fbm(lo,uOct);
  float thr=.64-cl*.52;                        // more cover => lower threshold
  float dens=smoothstep(thr,thr+.3,n);
  float thick=smoothstep(thr+.04,thr+.46,n);
  float dHi=fbm(hi+vec2(7.,3.),uOct-1.);
  float cirrus=smoothstep(.62,.9,dHi)*(.25+.4*cl)*(1.-smoothstep(.75,1.,cl));
  // lighting: density gradient toward the sun lights the sun-facing edges
  vec2 sunStep=normalize(uSun.xz+1e-4)*.07*sign(uSun.y+.05);
  float nS=fbm(lo-sunStep,uOct);
  float shade=clamp(.5+(n-nS)*7.,0.,1.);
  vec3 lit=mix(vec3(1.,.98,.95),vec3(1.,.72,.45),dusk)*mix(.3,1.,day);
  vec3 dark=mix(vec3(.58,.63,.7),vec3(.3,.34,.4),uStorm)*mix(.22,1.,day);
  dark=mix(dark,dark*.8,uWet);
  vec3 cloudCol=mix(dark,lit,shade*(1.-uStorm*.45));
  cloudCol*=mix(1.,.72,thick);                                   // thick cores shadow themselves
  cloudCol+=vec3(1.,.9,.75)*pow(sunDot,8.)*.25*day*(1.-thick);   // silver lining near the sun
  // lightning lights the cloud field from inside: strongest near the bolt and where the cloud is thick
  float lDist=length((uv-vec2(uBoltX,.78))*vec2(asp,1.4));
  cloudCol+=vec3(.78,.84,1.)*uFlash*exp(-lDist*2.4)*(.25+.75*thick)*.85;
  float fade=smoothstep(.0,.12,rd.y);                            // thin out at the horizon
  float alpha=clamp(dens*(.7+.3*cl)*fade,0.,1.);
  col=mix(col,cloudCol,alpha);
  col=mix(col,mix(lit,vec3(.75,.8,.9),.5)*mix(.3,1.,day),cirrus*fade*.6);
 } else {
  // ground: distant ridges and a haze layer, lit by the same sky
  float x=rd.x/(rd.z+.3);
  float r1=-.01+.16*(fbm(vec2(x*7.+3.,0.),3.)-.45)+uTilt.y*.01;
  float r2=-.07+.22*(fbm(vec2(x*4.2+9.,2.),3.)-.45);
  vec3 ridgeFar=mix(hor*.75,vec3(.33,.42,.47),.55)*mix(.22,1.,day);
  vec3 ridgeNear=mix(hor*.5,vec3(.19,.28,.25),.6)*mix(.18,1.,day);
  ridgeFar=mix(ridgeFar,ridgeFar*vec3(.6,.62,.66),uCover*.8);ridgeNear=mix(ridgeNear,ridgeNear*vec3(.6,.62,.66),uCover*.8);
  ridgeNear=mix(ridgeNear,ridgeNear*vec3(1.08,1.02,.9),uHeat);ridgeNear=mix(ridgeNear,ridgeNear*vec3(.9,.95,1.08),uCold);
  float g=smoothstep(.0,-.004,rd.y-r1);
  col=mix(sky,ridgeFar,g);
  col=mix(col,ridgeNear,smoothstep(.0,-.004,rd.y-r2));
  col=mix(col,hor*mix(.3,1.,day),smoothstep(-.2,.0,rd.y)*.35);
  // Reflect the local sky beneath the low hills in a wind-roughened lagoon.
  float waterline=.16+.009*noise(vec2(x*32.,6.));
  float depth=waterline-uv.y;
  if(depth>-.018){
    float speed=.18+.23*uWind;
    vec2 plane=vec2(x*56.,uv.y*260.);
    float ripple=noise(plane+vec2(uTime*speed,uTime*.62));
    float wave=noise(plane*2.1-vec2(uTime*.7,uTime*speed));
    float bend=(wave+ripple-1.)*(.04+.35*max(depth,0.));
    float lightX=x+bend;
    float glint=exp(-abs(lightX-uSun.x*.77)*23.)*dusk;
    float silver=exp(-abs(lightX-uMoon.x*.77)*34.)*night*max(0.,uMoon.y)*(1.-uCover);
    vec3 water=mix(hor*.54,zenith*.44,smoothstep(.0,.18,depth))*(.6+.61*ripple);
    water+=vec3(1.,.59,.25)*glint*(wave+.22)+vec3(.7,.85,1.)*silver*wave;
    float windows=pow(noise(vec2(lightX*144.,4.)),8.)*night;
    water+=vec3(1.,.65,.34)*windows*(.25+.65*wave)*exp(-abs(depth)*16.);
    col=mix(col,water,smoothstep(-.002,.003,depth));
    col+=vec3(1.,.73,.44)*windows*exp(-abs(depth)*300.);
  }
 }
 // distant rain only dims and greys the scene here; the streaks, bands and bolt are on the front plane
 if(uRain>0.)col=mix(col,mix(vec3(.08,.1,.12),vec3(.62,.67,.72),day),uRain*.22*(.3+.7*horizon));
 // Resolve the shoreline in a fixed world frame. Wind and wave displacement
 // are confined to water so the banks and reeds never stretch as the user scrolls.
 if(uPlate.z>0.){
   float aspectScale=min(1.,asp/0.666667);
   vec2 tc=vec2(.5+(uv.x-.5)*aspectScale,(uv.y-.5)*min(1.,.666667/asp)+.5);
   tc=tc*.974+.013+clamp(uTilt,-1.,1.)*.009;
   float depth=uPlate.x-tc.y;
   float water=smoothstep(.005,.07,depth)*(1.-smoothstep(.14,.26,depth));
   float wave=noise(tc*vec2(91.,330.)+vec2(-uTime*.49,uTime*.93))-.5;
   float ripple=noise(tc*vec2(35.,180.)-vec2(-uTime*.27,uTime*.66))-.5;
   tc.y+=water*(ripple*.004+wave*.002)*(.54+uWind);
   vec3 lake=texture2D(uLandscape,tc).rgb;
   float lit=dot(lake,vec3(.2126,.7152,.0722));
   lake*=mix(vec3(.83,.92,1.),vec3(1.08,.89,.75),dusk);
   lake+=water*(ripple+wave)*.08*lit;
   float air=smoothstep(.015,.28,tc.y-uPlate.x);
   float blend=mix(.96,uPlate.y,air)*uPlate.z;
   col=mix(col,lake,blend);
   col+=vec3(.68,.78,1.)*uFlash*.32;
 }
 // fog, season tint, dither
 vec3 fogCol=mix(vec3(.08,.1,.13),vec3(.82,.85,.88),day);
 col=mix(col,fogCol,uFog*(.55+.45*horizon));
 col=mix(col,col*uTint,.22);
 col+=(hash(gl_FragCoord.xy+uTime)-.5)/255.;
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
float Saw(float b,float t){return smoothstep(0.,b,t)*smoothstep(1.,b,t);}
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
 float mainDrop=smoothstep(.4,.0,d);
 float r=sqrt(smoothstep(1.,y,st.y));float cd=abs(st.x-x);
 float trail=smoothstep(.23*r,.15*r*r,cd);float trailFront=smoothstep(-.02,.02,st.y-y);trail*=trailFront*r*r;
 y=UV.y;float trail2=smoothstep(.2*r,.0,cd);
 float droplets=max(0.,(sin(y*(1.-y)*120.)-st.y))*trail2*trailFront*n.z;
 y=fract(y*10.)+(st.y-.5);float dd=length(st-vec2(x,y));droplets=smoothstep(.3,0.,dd);
 float m=mainDrop+droplets*r*trailFront;
 return vec2(m,trail);
}
float StaticDrops(vec2 uv,float t){
 uv*=30.;vec2 id=floor(uv);uv=fract(uv)-.5;
 vec3 n=N13(id.x*107.45+id.y*3543.654);vec2 p=(n.xy-.5)*.6;float d=length(uv-p);
 float sz=mix(.12,.34,fract(n.x*7.3));   // v407: bead radius varies; most cells stay empty
 float fade=Saw(.025,fract(t*.6+n.z));return smoothstep(sz,sz*.25,d)*step(.45,fract(n.z*10.))*fade;}
vec2 Drops(vec2 uv,float t,float l0,float l1,float l2){
 float s=StaticDrops(uv,t)*l0;vec2 m1=DropLayer(uv,t)*l1;vec2 m2=DropLayer(uv*1.85,t)*l2;
 float c=s+m1.x+m2.x;c=smoothstep(.3,1.,c);return vec2(c,max(m1.y*l0,m2.y*l1));}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
 float t=uTime*.2;
 // drop field in a centred, aspect-correct space; wind slants the whole pane a little
 vec2 duv=(gl_FragCoord.xy-.5*uRes)/uRes.y*2.1;duv.x+=duv.y*uSlant*.12;
 // mist for any rain; sliding drops only once it rains properly, and never a full curtain of them
 float l0=smoothstep(-.3,1.,uRain)*1.2,l1=smoothstep(.55,1.,uRain)*.45,l2=smoothstep(.25,.8,uRain)*.6;
 vec2 c=uRain>0.?Drops(duv,t,l0,l1,l2):vec2(0.);
 vec2 e=vec2(.0015,0.);
 vec2 nrm=uRain>0.&&c.x>.001?vec2(Drops(duv+e,t,l0,l1,l2).x-c.x,Drops(duv+e.yx,t,l0,l1,l2).x-c.x):vec2(0.);
 float m=c.x;vec2 off=nrm*1.2;
 vec3 col=vec3(0.);float alpha=0.;
 // v407: mask alpha 1 = text (nothing drawn over it); ~.5 = a UI glass panel. The scene behind a drop
 // that sits on a dark panel is that panel, not the bright sky, so there the drop is a clear lens:
 // a highlight and a thin rim only. Painting sky through it made white specks all over the panels.
 float cover=texture2D(uMask,uv).a;float hide=smoothstep(.62,.85,cover);float panel=smoothstep(.18,.38,cover)*(1.-hide);
 // 1. heat shimmer: a wavering copy of the scene low in the frame (hot air rising off the ground)
 if(uHeat>0.){
  float band=smoothstep(.0,.35,uv.y)*smoothstep(.62,.3,uv.y);
  vec2 wob=vec2(sin(uv.y*60.+t*5.+sin(uv.x*22.+t*3.)*.8),cos(uv.x*48.-t*4.))*.006*band;
  vec3 sh=texture2D(uSky,clamp(uv+wob,.001,.999)).rgb;
  float sa=band*.55*uHeat;col+=sh*sa;alpha+=sa;
 }
 // 2. rain streaks + typhoon bands, in front of the app
 if(uRain>0.){
  vec2 ruv=vec2(uv.x*asp,uv.y);
  float r=rainSheet(ruv,64.,2.6,t,1.)*.5+rainSheet(ruv,36.,1.9,t,2.)*.75+rainSheet(ruv,19.,1.3,t,3.);
  r=sat(r*(.5+.7*uRain));
  float bands=abs(uSlant)>1.?smoothstep(.45,.75,fbm(vec2(uv.x*1.6+uv.y*uSlant*.5-t*.9,uv.y*.6+t*.15),3.))*.35*uRain:0.;
  vec3 rainCol=mix(vec3(.55,.6,.68),vec3(.9,.93,.96),uDay)+uFlash*.5;
  float ra=r*mix(.3,.46,uRain)*(1.-.45*panel);col=col*(1.-ra)+rainCol*ra;alpha=alpha*(1.-ra)+ra;
  vec3 bandCol=mix(vec3(.3,.34,.38),vec3(.8,.84,.88),uDay);col=col*(1.-bands)+bandCol*bands;alpha=alpha*(1.-bands)+bands;
 }
 // 3. drops on the glass: each one a small lens showing the scene behind, inverted and shrunk, with a
 //    highlight on the sun side; trails wipe a thin film that slightly darkens the pane
 if(uRain>0.&&m>.01){
  vec3 bg=texture2D(uSky,clamp(uv+off*vec2(1.,-1.),.001,.999)).rgb;
  // a drop is only the scene bent through it: no grey fill, a thin rim and one small highlight
  vec3 dc=bg*(1.04+uDay*.08)+vec3(.9,.95,1.)*pow(sat(dot(normalize(vec3(nrm*10.,.5)),normalize(vec3(-.4,.55,.7)))),18.)*(.35+.25*uDay)+uFlash*.25;
  dc+=smoothstep(.012,.03,length(off))*(.06+.08*uDay);
  float da=smoothstep(.05,.5,m)*(.6+.3*uRain);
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
  float fa=smoothstep(.38,.72,mist)*uFog*(.4+.5*(1.-uv.y));
  vec3 fc=mix(vec3(.1,.12,.15),vec3(.86,.89,.92),uDay);col=col*(1.-fa)+fc*fa;alpha=alpha*(1.-fa)+fa;
 }
 // 5. lightning bolt in front of everything
 vec2 bl=bolt(uv,asp);
 col+=vec3(.92,.95,1.)*bl.x*1.4+vec3(.6,.7,1.)*bl.y;alpha=sat(alpha+bl.x+bl.y*.6);
 if(alpha<.003){gl_FragColor=vec4(0.);return;}
 alpha*=(1.-hide);
 gl_FragColor=vec4(col*alpha,alpha);
}`;
  let canvas=null,gl=null,prog=null,U={},w=1,h=1,scale=.66,lost=false,failed=false;
  // glass plane (front): its own context; the sky canvas is uploaded as a texture while it rains
  let gcanvas=null,ggl=null,gprog=null,GU={},gtexSky=null,gtexMask=null,gfailed=false,glassOn=false,maskSrc=null,maskDirty=true;
  const TINT={spring:[1.05,.98,1.03],summer:[.97,1.05,1.0],autumn:[1.08,.97,.86],winter:[.9,.96,1.06]};
  function compile(g,type,src){const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS)){const e=g.getShaderInfoLog(s);g.deleteShader(s);throw Error(e)}return s}
  function program(g,frag,names){const p=g.createProgram();g.attachShader(p,compile(g,g.VERTEX_SHADER,VERT));g.attachShader(p,compile(g,g.FRAGMENT_SHADER,frag));g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
    const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const loc=g.getAttribLocation(p,'p');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
    const u={};for(const n of names)u[n]=g.getUniformLocation(p,n);return {p,u}}
  function texture(g,unit){const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
  let landscape=null,loaded=null,received=0;
  function setup(){
    const opts={alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power',preserveDrawingBuffer:true};
    gl=canvas.getContext('webgl',{...opts,failIfMajorPerformanceCaveat:true})||canvas.getContext('webgl',opts);
    if(!gl)throw Error('no webgl');
    const r=program(gl,FRAG,['uRes','uTime','uSun','uEl','uCover','uCloudOffset','uWind','uStorm','uWet','uFog','uMoonPhase','uMoon','uTint','uTilt','uOct','uHeat','uCold','uRain','uSlant','uFlash','uBoltX','uSeed','uLandscape','uPlate']);prog=r.p;U=r.u;
    landscape=texture(gl,0);loaded=null;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    gl.uniform1i(U.uLandscape,0);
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
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;api.ok=false},false);
      canvas.addEventListener('webglcontextrestored',()=>{try{setup();lost=false;api.ok=true;resize(w,h)}catch(e){fail(e)}},false);
      setup();api.ok=true;setupGlass();
    }catch(e){fail(e)}
    return api.ok;
  }
  function fail(e){failed=true;api.ok=false;try{console.log('sky-gl unavailable, using plates',e&&e.message)}catch(_){}if(canvas&&canvas.parentNode)canvas.parentNode.removeChild(canvas);canvas=null;gl=null}
  function resize(W,H,level){
    w=Math.max(1,W|0);h=Math.max(1,H|0);
    scale=level==='subtle'?.72:level==='balanced'?.9:1.12;
    if(!canvas)return;
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));
    if(gl)gl.viewport(0,0,canvas.width,canvas.height);
    if(gcanvas){gcanvas.style.width=w+'px';gcanvas.style.height=h+'px';const gs=level==='subtle'?.75:level==='balanced'?1:Math.min(1.35,root.devicePixelRatio||1);gcanvas.width=Math.max(2,Math.round(w*gs));gcanvas.height=Math.max(2,Math.round(h*gs));if(ggl)ggl.viewport(0,0,gcanvas.width,gcanvas.height)}
  }
  function setMask(cv){maskSrc=cv;maskDirty=true}
  function show(on){if(canvas)canvas.style.display=on?'':'none';if(!on&&gcanvas){gcanvas.style.display='none';glassOn=false}}
  // s: {time, elevation, azimuth, hourAngle, moonPhase, cover, wind, mode, season, tilt:{x,y}, level, fog}
  function render(s){
    if(!gl||lost||!api.ok)return false;
    const rad=Math.PI/180,el=s.elevation,az=(s.azimuth==null?180:s.azimuth)*rad;
    // The view is a narrow window facing south; azimuth is compressed so the sun stays in frame like the v341 plates.
    const ce=Math.cos(el*rad);let sx=-Math.sin(az)*ce*.32,sy=Math.sin(el*rad*.85),sz=Math.max(.3,-Math.cos(az)*ce);const sl=Math.hypot(sx,sy,sz)||1;sx/=sl;sy/=sl;sz/=sl;
    const ph=s.moonPhase||0,ha=(s.hourAngle||0)-ph*Math.PI*2,mEl=Math.cos(ha)*.78,mx=Math.sin(ha)*Math.sqrt(Math.max(0,1-mEl*mEl))*.35,mz=.6;
    const my=mEl*.5,ml=Math.hypot(mx,my,mz)||1;   // moon elevation compressed into the window like the sun
    const m=s.mode||'clear',stormy=['storm','typhoon','hail','heavy'].includes(m)?1:0,wet=['drizzle','rain','heavy','storm','typhoon','hail'].includes(m)?1:0;
    const tint=TINT[s.season]||TINT.spring,oct=s.level==='subtle'?3:s.level==='balanced'?4:5;
    if(s.photo && loaded!==s.photo){
      gl.bindTexture(gl.TEXTURE_2D,landscape);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.photo);
      received=s.time;loaded=s.photo;
    }
    const line=({day:.27,night:.45,storm:.24,overcast:.31,winter:.44})[s.photoKey]||.3;
    gl.uniform3f(U.uPlate,line,s.photoKey==='day'?.19:.48,s.photo?(s.still?1:Math.min(1,Math.max(0,(s.time-received)*1.8))):0);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);
    gl.uniform1f(U.uTime,s.time||0);
    gl.uniform3f(U.uSun,sx,sy,sz);gl.uniform1f(U.uEl,el);
    gl.uniform1f(U.uCover,Math.max(0,Math.min(1,s.cover||0)));
    gl.uniform2f(U.uCloudOffset,s.cloudX||0,s.cloudZ||0);
    gl.uniform1f(U.uWind,Math.max(0,Math.min(6,(s.wind||0)/20)));
    gl.uniform1f(U.uStorm,stormy);gl.uniform1f(U.uWet,wet);
    gl.uniform1f(U.uFog,m==='fog'?.75:Math.max(0,Math.min(.35,s.fog||0)));
    gl.uniform1f(U.uMoonPhase,ph);gl.uniform3f(U.uMoon,mx/ml,my/ml,mz/ml);
    gl.uniform3f(U.uTint,tint[0],tint[1],tint[2]);
    gl.uniform2f(U.uTilt,s.tilt?s.tilt.x:0,s.tilt?s.tilt.y:0);
    gl.uniform1f(U.uOct,oct);gl.uniform1f(U.uHeat,m==='heat'?1:0);gl.uniform1f(U.uCold,m==='cold'||m==='snow'?1:0);
    const rain=Math.max(0,Math.min(1,s.rain||0)),slant=Math.max(-1.6,Math.min(1.6,s.slant||0));
    gl.uniform1f(U.uRain,rain);gl.uniform1f(U.uSlant,slant);gl.uniform1f(U.uFlash,Math.max(0,Math.min(1,s.flash||0)));gl.uniform1f(U.uBoltX,s.boltX==null?.5:s.boltX);gl.uniform1f(U.uSeed,(s.boltSeed||0)+1);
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
  const api={ok:false,init,resize,render,show,setMask,glassActive:()=>glassOn,canvas:()=>canvas,glassCanvas:()=>gcanvas,_debug:()=>({ok:api.ok,lost,failed,scale,size:canvas?[canvas.width,canvas.height]:null,glass:{on:glassOn,failed:gfailed,size:gcanvas?[gcanvas.width,gcanvas.height]:null}})};
  root.SkyGL=api;
})(window);
