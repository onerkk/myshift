/* Weather renderer — depth pass. Ray-integrated cloud volume with light probes,
   a separate high ice layer, wind-roughened water and rain impacts. No remote assets.
   v343 — procedural WebGL sky (back plane) and front plane: rain, refracting drops, lightning, fog, heat shimmer.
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
  const FRAG=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime;uniform vec3 uSun;uniform float uEl;
uniform sampler2D uLandscape;
uniform sampler2D uPrior;
uniform float uTransition;
uniform sampler2D uAir;

uniform float uHumidity,uDisc;
// A 256² periodic lattice packs two adjacent slices per texel. The GPU handles
// x/y interpolation, including tile boundaries. Only one lookup per octave.
float volume(vec3 p) {
 vec3 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 st=(cell.xy+cell.z*vec2(37.,17.)+f.xy+.5)/256.;
 vec2 rg=texture2D(uAir,st).rg;
 return mix(rg.x,rg.y,f.z);
}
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
 float tw=.6+.4*sin(t*(1.+h*3.)+h*40.);return (1.-smoothstep(.0,.07,d))*tw*(.2+.8*(h-.93)*14.);}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
 // Camera facing south; horizon at 28% from the bottom, same framing as v341 plates.
 float waterY=mix(.28,mix(uPlate.x,.30,smoothstep(.7,1.45,asp)),uPlate.z);
 vec3 rd=normalize(vec3((uv.x-.5)*asp+uTilt.x*.018,uv.y-waterY-uTilt.y*.018,1.));
 float el=uEl;                       // sun elevation, degrees
 float day=smoothstep(-8.,12.,el);   // 0 night -> 1 full day
 float dusk=exp(-pow(abs(el-1.)/7.,2.)); // twilight band around the horizon
 float night=1.-smoothstep(-12.,-3.,el);
 float sunDot=clamp(dot(rd,uSun),0.,1.);
 float solarLight=smoothstep(-1.,3.,el)*(1.-smoothstep(.58,.98,uCover))*(1.-.90*uWet);
 vec2 solarPos=uSun.xy/uSun.z;
 float sd=length(rd.xy/rd.z-solarPos);
 float lunarLight=night*(.5-.5*cos(uMoonPhase*6.283185))*smoothstep(.0,.12,uMoon.y);
 float moisture=smoothstep(.55,.99,uHumidity);
 float horizon=1.-clamp(rd.y,0.,1.);
 // sky colours
 vec3 zenithDay=vec3(.077,.32,.625),horDay=vec3(.72,.86,.97);
 vec3 zenithNight=vec3(.017,.041,.116),horNight=vec3(.11,.20,.30);
 vec3 zenith=mix(zenithNight,zenithDay,day),hor=mix(horNight,horDay,day);
 vec3 sky=mix(zenith,hor,pow(horizon,2.35-moisture*.59));
 // twilight: warm band where the sun sits, violet opposite
 float sunSide=.5+.5*dot(normalize(vec2(rd.x,rd.z)),normalize(vec2(uSun.x,uSun.z)+1e-4));
 vec3 duskCol=mix(vec3(.32,.22,.46),vec3(1.,.55,.28),sunSide);
 sky=mix(sky,duskCol,dusk*pow(horizon,2.2)*.85);
 sky=mix(sky,vec3(1.,.74,.42),dusk*pow(sunDot,18.)*.6);
 // haze & sun glow (Mie)
 vec3 direct=mix(vec3(1.,.96,.87),vec3(1.,.62,.25),dusk);
 sky+=direct*solarLight*(exp(-sd*6.)*.33+exp(-sd*31.)*.59);
 sky+=vec3(1.,.89,.59)*solarLight*uDisc*(1.-smoothstep(.013,.0155,sd))*1.47;
 sky+=direct*solarLight*exp(-abs(rd.y/rd.z-solarPos.y)*225.-sd*9.)*.20;
 sky+=vec3(.7,.78,1.)*uFlash*.03;
 // weather darkening of the whole dome
 vec3 overcast=mix(vec3(.46,.52,.58),vec3(.22,.26,.31),uStorm);
 overcast=mix(overcast*.12,overcast,day);
 sky=mix(sky,overcast,smoothstep(.55,1.,uCover)*.6);
 // stars + moon
 float starV=night*(1.-uCover)*(1.-uFog);
 if(starV>0.&&rd.y>0.)sky+=vec3(.9,.95,1.)*star(rd,uTime)*starV;
 float moonDot=clamp(dot(rd,uMoon),-1.,1.);
 if(uMoon.y>-.05){
  vec2 mp=(rd.xy/rd.z-uMoon.xy/uMoon.z)/.023;
  float disc=1.-smoothstep(.94,1.,length(mp));
  // phase: lit side faces the sun direction
  float ph=uMoonPhase,u=mp.x,k=cos(ph*6.2832);
  float z=sqrt(max(0.,1.-dot(mp,mp)));
  float lit=smoothstep(-.06,.06,u*sin(ph*6.2832)-z*k);
  vec3 moonCol=vec3(.97,.96,.92)*(.09+lit*.99);
  if(disc>0.)moonCol*=.75+.36*fbm(mp*2.4+vec2(3.,1.),4.);
  sky=mix(sky,moonCol,disc*uDisc*night*(1.-smoothstep(.5,.95,uCover)));
  sky+=vec3(.6,.7,.9)*pow(max(moonDot,0.),175.)*.36*lunarLight*(1.-uCover*.8);
 }
 // Ice veil behind a shallow cumulus volume. Project each sample along
 // the view ray, integrating extinction from near to far (not a scrolling image).
 float cl=clamp(uCover,0.,1.);
 vec3 col=sky;
 if(rd.y>.005){
  float rise=max(.065,rd.y);
  vec2 projected=rd.xz/rise;
  float fade=smoothstep(.08,.28,rd.y);
  float phase=uTime*.006;
  vec2 high=projected*vec2(2.3,4.9)-uCloudOffset*.68;
  float wisps=volume(vec3(high,4.1+phase));
  wisps=.68*wisps+.32*volume(vec3(high*2.9+wisps,7.-phase));
  vec3 ice=mix(vec3(.27,.40,.6),vec3(1.,.97,.91),day);
  float veil=smoothstep(.47,.83,wisps)*(.04+.33*cl)*(1.-smoothstep(.52,.93,cl));
  col=mix(col,ice,veil*fade);
  if(cl>.002&&fade>0.){
   float storm=max(uStorm*.82,uRain);
   float threshold=.762-.488*cl;
   float steps=uOct>4.?6.:uOct>3.?4.:2.;
   vec2 key=mix(solarPos,uMoon.xy/uMoon.z,night)-rd.xy/rd.z;
   vec3 light=normalize(vec3(mat2(.865,.5,-.5,.865)*vec2(key.x,.22-key.y),.22));
   vec3 shade=mix(vec3(.041,.075,.139),vec3(.52,.64,.79),day);
   shade=mix(shade,vec3(.31,.25,.37),dusk*.92);
   shade*=1.-storm*.50;
   vec3 rim=mix(vec3(.14,.24,.40)+vec3(.16,.17,.2)*lunarLight,vec3(1.13,1.12,1.1),day);
   rim=mix(rim,vec3(1.16,.67,.36),dusk);
   vec3 radiance=vec3(0.);
   float tr=1.;
   float jitter=(hash(gl_FragCoord.xy)-.5)*.093;
   float glow=exp(-length((uv-vec2(uBoltX,.78))*vec2(asp,1.4))*2.4)*uFlash;
   float forward=solarLight*exp(-sd*6.)+lunarLight*exp(-length(rd.xy/rd.z-uMoon.xy/uMoon.z)*6.)*.35;
   for(int i=0;i<6;i++){
    if(float(i)>=steps||tr<.035)break;
    float k=(float(i)+.5+jitter)/steps;
    vec3 q=vec3(projected*(.55+k*(.121+.08*storm))-uCloudOffset*1.24+uTilt*.026, .45+k*.185);
    q.xy=mat2(.865,.5,-.5,.865)*q.xy;
    q=q*5.3+vec3(3.5,1.2,7.5);
    float coarse=volume(q);
    float fine=volume(q*2.29+vec3(1.,phase,-phase)+coarse*.68);
    float mass=.50*coarse+.248*fine+.16*volume(q*5.67-phase+fine*.86);
    mass+=uOct>3.?.092*volume(q*14.04+phase*2.+mass):.046;
    float edge=abs(k*2.-1.);
    float density=smoothstep(threshold,threshold+.154,mass-.105*edge*edge*edge);
    if(density<.004)continue;
    // A displaced sample toward the light resolves self-shadowed billows.
    float shadeProbe=volume(q+light*.37);
    float exposed=clamp(.56+1.8*(coarse-shadeProbe)+.37*k-.46*density+.59*(fine-.5),0.,1.);
    vec3 scatter=mix(shade,rim,exposed*(1.-storm*.56));
    scatter+=mix(direct,vec3(.60,.76,1.),night)*forward*(1.-density)*.84;
    scatter+=vec3(.66,.78,1.)*glow*(.31+.65*density);
    float alpha=1.-exp(-density*(5.1+2.6*storm)/steps);
    radiance+=tr*alpha*scatter;
    tr*=1.-alpha;
   }
   col=mix(col,tr*col+radiance,fade*smoothstep(.002,.19,cl));
  }
 } else {
  // ground: distant ridges and a haze layer, lit by the same sky
  float x=rd.x/(rd.z+.3);
  float r1=-.01+.16*(fbm(vec2(x*7.+3.,0.),3.)-.45)+uTilt.y*.01;
  float r2=-.07+.22*(fbm(vec2(x*4.2+9.,2.),3.)-.45);
  vec3 ridgeFar=mix(hor*.75,vec3(.33,.42,.47),.55)*mix(.22,1.,day);
  vec3 ridgeNear=mix(hor*.5,vec3(.19,.28,.25),.6)*mix(.18,1.,day);
  ridgeFar=mix(ridgeFar,ridgeFar*vec3(.6,.62,.66),uCover*.8);ridgeNear=mix(ridgeNear,ridgeNear*vec3(.6,.62,.66),uCover*.8);
  ridgeNear=mix(ridgeNear,ridgeNear*vec3(1.08,1.02,.9),uHeat);ridgeNear=mix(ridgeNear,ridgeNear*vec3(.9,.95,1.08),uCold);
  float g=(1.-smoothstep(-.004,.0,rd.y-r1));
  col=mix(sky,ridgeFar,g);
  col=mix(col,ridgeNear,(1.-smoothstep(-.004,.0,rd.y-r2)));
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
   vec2 tc=vec2(.5+(uv.x-.5)*aspectScale,(uv.y-waterY)*min(1.,.666667/asp)+uPlate.x);
   tc=tc*.974+.013+clamp(uTilt,-1.,1.)*.009;
   float depth=uPlate.x-tc.y;
   float water=smoothstep(.005,.07,depth)*(1.-smoothstep(.14,.26,depth));
   float air=smoothstep(.015,.30,-depth);
   vec3 lake=texture2D(uLandscape,tc).rgb;
   // Avoid distorting the reeds and shore. Wave crests move with the wind,
   // while rain rings spread radially from local impacts in perspective.
   if(water>.001){
    float rough=clamp(uWind*.65,0.,1.);
    vec2 drift=uCloudOffset*vec2(1.,-1.);
    float wave=noise(tc*vec2(91.,330.)-drift*91.+vec2(0.,uTime*.63))-.5;
    float ripple=noise(tc*vec2(35.,180.)-drift*54.-vec2(0.,uTime*.37))-.5;
    float reflectivity=smoothstep(.05,.23,dot(lake,vec3(.2126,.7152,.0722))*(1.+night*1.9));
    water*=reflectivity;
    vec2 bent=tc+vec2(.0014*wave,.004*ripple+.002*wave)*water*(.45+rough*1.35);
    lake=texture2D(uLandscape,bent).rgb;
    float path=abs((uv.x-.5)*asp-mix(solarPos.x,uMoon.x/uMoon.z,night)+wave*.04);
    float line=exp(-path*mix(45.,17.,rough))*pow(max(.0,ripple+wave*.5+.5),4.);
    lake+=mix(direct*solarLight,vec3(.52,.73,1.)*lunarLight*(1.-cl),night)*line*water*.50;
    lake+=water*(ripple+wave)*.062;
    if(uRain>.01&&uOct>3.){
      vec2 cell=tc*vec2(48.,143.);
      float seed=hash(floor(cell));
      float age=fract(uTime*(1.7+seed*.6)+seed*17.);
      float radius=length(fract(cell)-.5);
      float ring=exp(-abs(radius-age*.48)*52.)*(1.-age)*step(1.-uRain,seed);
      lake+=vec3(.32,.38,.43)*ring*water;
    }
   }
   if(uTransition<1.)lake=mix(texture2D(uPrior,tc).rgb,lake,uTransition);
   lake*=mix(vec3(.88,.94,1.),vec3(1.06,.84,.65),dusk);
   float blend=mix(.97,uPlate.y,air)*uPlate.z;
   blend*=1.-solarLight*exp(-sd*39.)*smoothstep(.0,.034,-depth);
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
  float fa=smoothstep(.38,.72,mist)*uFog*(.4+.5*(1.-uv.y))*(1.-.72*panel);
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
  const TINT={spring:[1.05,.98,1.03],summer:[.97,1.05,1.0],autumn:[1.08,.97,.86],winter:[.9,.96,1.06]};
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
  let landscape=null,prior=null,loaded=null,received=0,lastKey='',blending=false,quality='rich';
  function clearPrior(){
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,prior);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    gl.activeTexture(gl.TEXTURE0);blending=false;
  }
  function setup(){
    const opts={alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power',preserveDrawingBuffer:true};
    gl=canvas.getContext('webgl',{...opts,failIfMajorPerformanceCaveat:true})||canvas.getContext('webgl',opts);
    if(!gl)throw Error('no webgl');
    const r=program(gl,FRAG,['uRes','uTime','uSun','uEl','uCover','uCloudOffset','uWind','uStorm','uWet','uFog','uMoonPhase','uMoon','uTint','uTilt','uOct','uHeat','uCold','uRain','uSlant','uFlash','uBoltX','uSeed','uLandscape','uPlate','uAir','uHumidity','uDisc','uPrior','uTransition']);prog=r.p;U=r.u;
    createLattice(gl);landscape=texture(gl,0);loaded=null;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    gl.uniform1i(U.uLandscape,0);
    prior=texture(gl,2);gl.uniform1i(U.uPrior,2);clearPrior();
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
      canvas.addEventListener('webglcontextrestored',()=>{try{setup();lost=false;api.ok=true;resize(w,h,quality);maskDirty=true;if(root.WxFx)root.WxFx.refresh()}catch(e){fail(e)}},false);
      setup();api.ok=true;setupGlass();
    }catch(e){fail(e)}
    return api.ok;
  }
  function fail(e){failed=true;api.ok=false;try{console.log('sky-gl unavailable, using plates',e&&e.message)}catch(_){}if(canvas&&canvas.parentNode)canvas.parentNode.removeChild(canvas);canvas=null;gl=null}
  function resize(W,H,level){
    w=Math.max(1,W|0);h=Math.max(1,H|0);
    quality=level;
    // Pixel ceilings apply only to the background and glass, never to UI text.
    scale=Math.min(level==='subtle'?.65:level==='balanced'?.77:.92,
      Math.sqrt((level==='subtle'?205000:level==='balanced'?350000:580000)/(w*h)));
    if(!canvas)return;
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));
    if(gl)gl.viewport(0,0,canvas.width,canvas.height);
    if(gcanvas){gcanvas.style.width=w+'px';gcanvas.style.height=h+'px';const gs=Math.min(level==='subtle'?.75:level==='balanced'?1:Math.min(1.35,root.devicePixelRatio||1),Math.sqrt((level==='subtle'?300000:level==='balanced'?540000:920000)/(w*h)));gcanvas.width=Math.max(2,Math.round(w*gs));gcanvas.height=Math.max(2,Math.round(h*gs));if(ggl)ggl.viewport(0,0,gcanvas.width,gcanvas.height)}
  }
  function setMask(cv){maskSrc=cv;maskDirty=true}
  function show(on){if(canvas)canvas.style.display=on?'':'none';if(!on&&gcanvas){gcanvas.style.display='none';glassOn=false}}
  // s: {time, elevation, azimuth, hourAngle, moonPhase, cover, wind, mode, season, tilt:{x,y}, level, fog}
  function render(s){
    if(!gl||lost||!api.ok)return false;
    const rad=Math.PI/180,el=s.elevation,az=(s.azimuth==null?180:s.azimuth)*rad;
    // The view is a narrow window facing south; azimuth is compressed so the sun stays in frame like the v341 plates.
    const aspect=w/h;
    const sx=-Math.sin(az)*Math.min(aspect*.346,.5),sy=Math.sin(el*rad)*.627,sz=1;
    const sl=Math.hypot(sx,sy,sz)||1;
    const ph=s.moonPhase||0,ha=(s.hourAngle||0)-ph*Math.PI*2;
    const mx=Math.sin(ha)*Math.min(aspect*.34,.5),my=Math.cos(ha)*.408,mz=1,ml=Math.hypot(mx,my,mz)||1;
    const m=s.mode||'clear',stormy=['storm','typhoon','hail','heavy'].includes(m)?1:0,wet=['drizzle','rain','heavy','storm','typhoon','hail'].includes(m)?1:0;
    const tint=TINT[s.season]||TINT.spring,oct=s.level==='subtle'?3:s.level==='balanced'?4:5;
    // Keep the last shoreline while its replacement decodes. Only retain a
    // second full-size texture during an actual crossfade, never on subtle.
    const now=s.time||0;
    if(s.photo && loaded!==s.photo){
      if(loaded&&!s.still&&s.level!=='subtle'){
        const old=landscape;landscape=prior;prior=old;
        gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,prior);gl.activeTexture(gl.TEXTURE0);
        blending=true;
      }
      gl.bindTexture(gl.TEXTURE_2D,landscape);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.photo);
      received=now;loaded=s.photo;lastKey=s.photoKey;
    }
    const line=({day:.27,night:.45,storm:.24,overcast:.31,winter:.44})[lastKey]||.3;
    const mix=blending&&!s.still?Math.min(1,Math.max(0,(now-received)*1.25)):1;
    if(blending&&mix===1)clearPrior();
    gl.uniform1f(U.uTransition,mix*mix*(3-2*mix));
    gl.uniform1f(U.uDisc,s.hideDisc?0:1);
    gl.uniform1f(U.uHumidity,Math.max(0,Math.min(1,(s.humidity||0)/100)));
    gl.uniform3f(U.uPlate,line,lastKey==='day'?.12:stormy?.39:.22,loaded?1:0);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);
    gl.uniform1f(U.uTime,s.time||0);
    gl.uniform3f(U.uSun,sx/sl,sy/sl,sz/sl);gl.uniform1f(U.uEl,el);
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
