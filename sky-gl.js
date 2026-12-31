/* 背景繪圖（v452）。後層：使用者所在地的真實景點照片＋景深＋真實天空，依時間與天氣重新打光。
   前層：玻璃上的雨滴、雨絲、霧（v343 起），會折射後層的畫面，並避開文字。閃電是真的落雷照片，畫在天空與景物之間（v474，v4/bolt.js）。
   照片、景深圖、天空由 v4/vista.js 解碼後交進來；這裡不發任何請求。
   任何 WebGL 問題都會讓 SkyGL.ok=false，nature-effects 改用靜態底圖。 */
(function(root){
  'use strict';
  const VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // noise + rain helpers of the front (glass) shader
  const NOISE=`
float hash(vec2 p){p=fract(p*.3183099+vec2(.71,.113));p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,float oct){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
 for(int i=0;i<5;i++){if(float(i)>=oct)break;v+=a*noise(p);p=m*p+vec2(17.3,9.1);a*=.5;}return v;}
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
uniform float uZoom,uSwap,uSkySwap,uSteps,uTop,uTopB,uFlip;uniform vec3 uAirL,uAirR;
uniform vec3 uKey,uAmb,uSide;   // light on the scene: key colour, sky fill, direction of the key (x,y) and strength
uniform float uSat,uNight,uDusk,uCover,uWet,uRain,uFog,uHaze,uSnow,uWind,uFlash,uDust;uniform vec2 uBolt;
uniform vec2 uCloudOffset;uniform float uHumidity;
uniform vec4 uMoon;             // azimuth, elevation (degrees), lit fraction, visibility
uniform sampler2D uStars;uniform vec4 uStarBox;uniform float uStarOn;uniform vec2 uLamp; // the sky of this moment; its box in the same degrees as uGaze
float hash(vec2 p){p=fract(p*.3183099+vec2(.71,.113));p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float air(vec2 p){return texture2D(uAir,(p+.5)/256.).r;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return air(i+f);}
float fbm(vec2 p){return .53*noise(p)+.27*noise(p*2.07+7.3)+.13*noise(p*4.3+3.1)+.07*noise(p*8.9);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 enc(vec3 c){c=max(c,0.);c=c*1.10/(1.+c*.16);c=pow(c,vec3(.4545));return mix(c,c*c*(3.-2.*c),.42);}
/* ── sky ── */
vec3 skyTex(vec2 q){
 vec3 a=texture2D(uSky,q).rgb;return uSkySwap<1.?mix(texture2D(uSkyB,q).rgb,a,uSkySwap):a;}
/* v469 the real sky: stars, planets and the moon of this moment, drawn by v4/heaven.js for the direction the place lies in.
   Only bright, small points twinkle, and more so near the horizon, as they do through real air. */
vec3 heaven(vec2 g){vec2 q=(g-uStarBox.xy)/uStarBox.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec3(0.);
 vec3 c=texture2D(uStars,q).rgb;float h=hash(floor(g*2.2)+7.);return c*(1.-(.10+.34*exp(-g.y*.055))*(.5+.5*sin(uTime*(2.3+h*4.)+h*40.))*(1.-smoothstep(.95,1.9,c.r+c.g)*.8));}
vec3 skyAt(vec2 g){ // g: azimuth, elevation
 float el=max(g.y,.4),hi=clamp((g.y-2.)/18.,0.,1.);
 vec2 q=vec2(.5+(g.x*uFlip)/120.,(el+3.)/68.);
 // clouds travel with the wind while the light source stays put. Always one single picture: blending two shifted copies
 // looked like a double exposure. The path is one slow sweep (4.5 minutes there and back), slower than the eye follows
 vec2 dir=vec2(uFlip,.10)*(.010+.020*min(uWind,2.))*(.3+.7*hi);
 vec2 turb=(vec2(noise(q*19.+uTime*.012),noise(q*17.+9.-uTime*.010))-.5)*.006*hi;
 q+=turb-dir*1.8*sin(uTime*.0231-1.);q.x=1.-abs(1.-abs(q.x));
 vec3 day=skyTex(q);
 vec3 c=lin(day);c*=mix(mix(vec3(.93,1.02,1.03),vec3(1.),smoothstep(.55,.9,uCover)),vec3(1.16,.90,.70),uDusk*(.45+.55*exp(-el*.05))*(1.-.75*smoothstep(.66,.95,uCover)));c=max(mix(vec3(dot(c,vec3(.24,.66,.10))),c,1.12),0.);
 if(uNight>0.){
  float l=dot(day,vec3(.3,.5,.2));
  float white=mix(.60,.86,exp(-el*.10)),cloud=smoothstep(white,white+.24,day.r/max(day.b,.03))*smoothstep(.03,.30,uCover+.05);
  cloud=mix(cloud,.72+.28*l,smoothstep(.72,.95,uCover));
  vec3 deep=mix(vec3(.030,.058,.125),vec3(.0050,.0115,.040),smoothstep(0.,42.,g.y));
  deep+=vec3(.075,.052,.030)*exp(-el*.13)*(1.+1.6*uCover);
  float clearing=(1.-cloud)*(1.-uFog)*smoothstep(.5,7.,g.y);
  deep+=heaven(g)*1.7*uStarOn*clearing*(1.-smoothstep(.55,.95,uCover));
  vec2 md=g-uMoon.xy;float r=length(md);float lit=uMoon.w*uMoon.z;
  vec3 glow=vec3(.42,.54,.80)*lit*(exp(-r*.42)*.55+exp(-r*.095)*.16)*(1.-smoothstep(.35,.95,uCover)*.88);
  vec3 cc=mix(vec3(.014,.022,.045),vec3(.10,.13,.19),l*l)*(.42+1.5*lit*exp(-r*.05))+vec3(.050,.034,.020)*exp(-el*.09);
  deep=mix(deep+glow,cc+glow*.5,cloud*.93);
  c=mix(c,deep,uNight);
 }
 vec2 bp=vec2((g.x-uGaze.x)/uGaze.z,(g.y-uGaze.y)/uGaze.w);
 c+=vec3(.62,.72,1.)*uFlash*(.10+.9*exp(-length((bp-uBolt)*vec2(.8,1.5))*3.2))*(.35+dot(day,vec3(.4)));
 return c;
}
// the colour of the air near the horizon: one lookup instead of a whole sky
// (measured once per sky in horizon() below, at both sides of the screen: read here for every column, each cloud near the horizon drew
// its own stripe down the hills)
vec3 airAt(float t){
 vec3 c=mix(uAirL,uAirR,clamp(t,0.,1.));c*=mix(mix(vec3(.93,1.02,1.03),vec3(1.),smoothstep(.55,.9,uCover)),vec3(1.16,.90,.70),uDusk*.97*(1.-.75*smoothstep(.66,.95,uCover)));
 vec3 n=mix(vec3(.030,.057,.123)+vec3(.048,.033,.019)*(1.+1.6*uCover),vec3(.055,.050,.050),smoothstep(.72,.95,uCover)*.7);
 return mix(c,n,uNight)+vec3(.62,.72,1.)*uFlash*.10;}
/* ── photograph ── stacked map: matte on top (2/3), disparity below left */
float matte(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.001,.999),.3346+clamp(p.y,.001,.999)*.6640)).r;}
float disp(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.003,.997)*.5,.0015+clamp(p.y,.003,.997)*.3300)).r;}
// what the ground is, looked up in the free corner of the map (scripts/scene/water.py): 1 = water, a third = paving, 0 = anything else
float land(sampler2D m,vec2 p){return texture2D(m,vec2(.5+clamp(p.x,.003,.997)*.5,.0325+clamp(p.y,.003,.985)*.3)).r;}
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
vec4 scene(sampler2D ph,sampler2D mp,vec2 p,vec4 look,vec3 own,float gain,float top,float lamp,vec2 g,out float d){
 vec2 raw=p;float under=max(0.,-p.y);
 // below the photograph the foreground continues as a wet, darkening reflection
 if(p.y<0.)p.y=-p.y*.55;
 // above the photograph the foliage that its upper edge cuts off carries on, bent a little (see the crown below)
 float over=max(0.,p.y-1.);if(over>0.){float lean=texture2D(mp,vec2(.5+clamp(raw.x,.004,.996)*.5,.0104)).g*2.-1.;
  p.x+=over*(lean<0.?-.62:.62)+(noise(raw*vec2(19.,17.))-.5)*.016*smoothstep(0.,.03,over);p.y=1.-over*1.12;}
 vec2 q=hit(mp,p,look.z,d);
 float gy=disp(mp,q+vec2(0.,.012))-disp(mp,q-vec2(0.,.012)),gx=disp(mp,q+vec2(.012,0.))-disp(mp,q-vec2(.012,0.));
 // grass, rocks and hillsides are neither: only real water takes the colour of the sky, only paving shines in the rain
 float flat_,water=0.;
 if(look.w>.5){float z=land(mp,q);water=smoothstep(.50,.84,z);flat_=smoothstep(.13,.28,z)*(1.-smoothstep(.40,.55,z));}
 else flat_=smoothstep(.004,.020,-gy)*(1.-smoothstep(.006,.030,abs(gx)))*(1.-smoothstep(look.x-.02,look.x+.10,q.y));
 float rip=0.,rip2=0.;
 if(water>.01||uWet>.01||under>0.){
  float persp=1./max(.06,look.x+.04-q.y);
  rip=noise(vec2(q.x*60.*min(persp*.12,1.6),q.y*260.)+vec2(uCloudOffset.x*60.,uTime*1.1))-.5;
  rip2=noise(vec2(q.x*130.,q.y*520.)-vec2(uTime*.7,uTime*1.7))-.5;
  q+=vec2(rip*.0040+rip2*.0016,rip*.0025)*water*(.5+min(uWind,3.));
 }
 vec3 a=texture2D(ph,q).rgb;
 float green=clamp((a.g-max(a.r,a.b))*9.,0.,1.);
 if(green>.05){float gust=noise(q*vec2(9.,5.)-uCloudOffset*22.+uTime*.35)-.5;q+=vec2(gust*.0050,gust*.0011)*green*(.25+min(uWind,3.5));a=mix(a,texture2D(ph,q).rgb,.9);}
 float cutout=matte(mp,q),sky=cutout;
 // the photograph ends here and the real sky goes on
 float up=smoothstep(.985,1.0,raw.y);
 // its upper edge often cuts through a tree or a hillside: a ruler-straight end in mid-air gives the photograph away. The cut
 // part grows into a crown instead: its height for every column lies in the free corner of the map (v4/vista.js), clumps and
 // single leaves make the outline
 if(top>.5&&raw.y>.9){
  float crown=texture2D(mp,vec2(.5+clamp(raw.x,.004,.996)*.5,.0104)).r*.30;
  if(crown>.006)up=smoothstep(-.007,.007,raw.y+((fbm(vec2(q.x*30.,raw.y*22.))-.5)*.15+(noise(vec2(q.x*170.,raw.y*128.))-.5)*.036)*smoothstep(0.,.07,crown)-.995-crown);
 }
 sky=max(sky,up);
 vec3 pix=a;a=lin(a);vec3 o=lin(own);
 a=max(a-o*cutout*.92,0.)/max(.12,1.-cutout*.92);a=mix(a,min(a,vec3(1.2)),.5);
 float L=dot(a,vec3(.24,.66,.10));
 // relight
 // depth for the air: near an outline the map is wider than the thing itself. Where a neighbour of the same colour is farther away,
 // this is background too, so nothing near wears a halo of clear air, while a thin blade or pole keeps its own depth. Equal
 // neighbours are averaged, so the compressed blocks of the map do not show as bands on a distant hill
 vec2 o1=vec2(.026,.022),dn=vec2(disp(mp,q+o1),disp(mp,q-o1));
 dn=mix(vec2(d),dn,1.-smoothstep(.07,.22,vec2(distance(texture2D(ph,q+o1).rgb,pix),distance(texture2D(ph,q-o1).rgb,pix))));
 float dl=min(d,min(dn.x,dn.y));vec2 wn=1.-smoothstep(.02,.07,dn-dl);float wd=1.-smoothstep(.02,.07,d-dl),dh=(dot(wn,dn)+wd*d)/(wn.x+wn.y+wd);
 // far hills are blue from the air of the day the photograph was taken; today's air is added below, so most of that blue goes
 float blue=(1.-smoothstep(.04,.16,dh))*clamp((a.b-a.r)*3.2,0.,1.)*(1.-water);
 vec3 c=mix(vec3(L),a,uSat*(1.-.45*blue))*gain;
 // slopes catch the light. Two things in the map are not slopes: the small steps between its compressed blocks (they showed as
 // bands on distant hills) and the jump from a thing to what lies behind it (it drew a bright ring around islands and trees)
 vec2 slope=vec2(gx,gy);slope=(slope-clamp(slope,-.010,.010))*(1.-smoothstep(vec2(.05,.10),vec2(.12,.22),abs(slope)));
 float facing=clamp(-(slope.x*uSide.x*uFlip*26.+slope.y*uSide.y*9.),-1.,1.);
 float sidelong=(p.x-.5)*uSide.x*uFlip;
 vec3 key=uKey*(1.+uSide.z*(facing*.55+sidelong*.5));
 // hills, lakes and shores have no lamps: at night they are lit by the sky alone, as the eye sees them once it is used to the dark
 c*=uAmb*(1.+uNight*(1.-lamp)*1.1)+key;
 // water has no colour of its own from far away: whatever light the photograph was taken in, it shows the sky of now
 vec3 mirror=vec3(0.);
 if(water>.02){mirror=skyAt(vec2(g.x+rip*2.,abs(g.y)*1.35+8.+rip*7.));float ml=dot(mirror,vec3(.24,.66,.10));
  
  // (foam and falling water are white by themselves)
  float foam=smoothstep(.42,.80,L)*(1.-smoothstep(.06,.24,max(a.r,max(a.g,a.b))-min(a.r,min(a.g,a.b))));
  c=mix(c,mirror/max(ml,.012)*dot(c,vec3(.24,.66,.10))*1.05,water*(.88-.55*foam));}
 // night: lamps at the foot of the subject, lanterns and signs, far windows
 if(uNight>0.){
  float near=exp(-abs(d-look.z)*7.);
  float foot=exp(-max(0.,q.y-look.x*.66)*6.4);
  float pools=.55+.75*exp(-pow((q.x-look.y+.11)*9.,2.))+.75*exp(-pow((q.x-look.y-.12)*9.,2.));
  float dry=lamp*(1.-min(1.,water*1.2));
  c+=a*vec3(1.75,.98,.44)*pools*foot*near*uNight*1.05*dry;
  float hot=clamp((a.r-a.b)*2.6-.75,0.,1.)*smoothstep(.30,.66,a.r); // lanterns and signs, not brick or red paint
  c+=a*vec3(1.5,.82,.42)*hot*uNight*.62*dry;
  float white=smoothstep(.52,.92,L)*(1.-flat_)*(1.-water);c+=a*vec3(1.,.86,.64)*white*uNight*.16*near*lamp;
  vec2 cell=vec2(q.x*150.,q.y*170.);float w=hash(floor(cell)+3.);vec2 fc=fract(cell)-.5;
  float town=step(.93,w)*exp(-dot(fc,fc)*26.)*(1.-smoothstep(.05,.12,d))*smoothstep(.004,.02,d)*(1.-green)*(1.-sky)*(1.-smoothstep(look.x+.05,look.x+.22,q.y));
  c+=vec3(1.5,.93,.45)*town*lamp*uNight*(.55+.45*sin(uTime*.7+w*90.));
 }
 // wet ground and water carry the sky and the building above them
 float wet=max(uWet*flat_*.80,max(water*.55,min(1.,under*9.)*.85));
 if(wet>.01){
  float base=look.x*.80;vec2 r=vec2(q.x+rip*.020+rip2*.008,base+(base-q.y)*1.15+rip*.03);
  float rs=matte(mp,r);vec3 rc=mix(lin(texture2D(ph,r).rgb)*gain*(uAmb+uKey*.7),water>.02?mirror:skyAt(vec2(g.x,abs(g.y)+7.+rip*6.)),rs);
  rc+=lin(texture2D(ph,r).rgb)*vec3(1.6,.9,.4)*uNight*.5*lamp*(1.-rs);
  float fres=.30+.45*smoothstep(0.,look.x,q.y);
  c=mix(c*(1.-.42*uWet*flat_),rc,wet*fres*(.78+.44*rip));
  if(uRain>.02){vec2 z=vec2(q.x*70.,q.y*240.);vec2 ce=floor(z);float s=hash(ce),ag=fract(uTime*(1.5+s)+s*17.);
   c+=vec3(.30,.36,.44)*exp(-abs(length(fract(z)-.5)-ag*.46)*30.)*(1.-ag)*step(1.-uRain*.8,s)*flat_*(1.-.7*uNight);}
 }
 c*=mix(1.,.40,smoothstep(0.,.55,under));
 // wet stone, tiles and leaves are darker and deeper in colour
 if(uWet>0.)c=mix(c,pow(max(c,0.),vec3(1.22))*.90,uWet*.62*(1.-sky*.6));
 // air between the camera and the place takes the colour of the horizon
 vec3 hz=airAt((g.x-uGaze.x)/uGaze.z);
 float far=1.-dh;float f=1.-exp(-far*far*uHaze);c=mix(c,hz,f*(1.-.35*uNight));
 if(uFog>.002){
  vec3 mist=mix(vec3(.62,.66,.70),vec3(.045,.055,.075),uNight);
  float bank=.72+.56*fbm(vec2(q.x*3.-uTime*.03,q.y*4.+uTime*.01));
  float fg=1.-exp(-uFog*bank*(.10+far*far*2.7));c=mix(c,mist,fg);
 }
 c+=vec3(.66,.76,1.)*uFlash*a*.9;
 // snow lies on what faces the sky. The depth map is compressed in blocks, so it is read through a wide soft kernel here;
 // the narrow gradient used for relighting would print those blocks on the roof. It looks far up and barely down, so the
 // snow stays on the object instead of spilling onto the wall behind its top edge.
 if(uSnow>0.){
  float hi=0.,lo=0.;for(int i=0;i<5;i++){float o=(float(i)-2.)*.013;hi+=disp(mp,q+vec2(o,.036-.004*abs(float(i)-2.)));lo+=disp(mp,q+vec2(o*.6,-.006));}
  float n=fbm(q*vec2(26.,38.)),lie=smoothstep(.010,.062,(lo-hi)*.2+(n-.5)*.03),dust=smoothstep(.12,.55,L)*clamp(.35+1.1*(n-.25),0.,1.);
  float cover=clamp(lie*.84+dust*.40,0.,.93)*(1.-water)*(1.-sky);
  c=mix(c,vec3(.84,.90,.97)*(.70+.36*smoothstep(0.,.5,L))*mix(1.,.16,uNight),uSnow*cover);
 }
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
 if(uSwap>0.&&open)A=scene(uPhoto,uMap,p,uLook,uOwn,uGain.x,uTop,uLamp.x,g,d);
 vec3 S=vec3(0.);
 if(uSwap<1.||A.a>.002){S=skyAt(g);
  vec3 mist=mix(vec3(.62,.66,.70),vec3(.045,.055,.075),uNight);
  S=mix(S,mist,(1.-exp(-uFog*2.6))*(1.-.45*smoothstep(8.,46.,g.y)));}
 vec3 col=mix(A.rgb,S,A.a);
 if(uSwap<1.){
  vec2 pb=uViewB.xy+uv*uViewB.zw;vec2 fb=vec2(uLookB.y,uLookB.x+.12);pb=fb+(pb-fb)*(1.-.22*uSwap);
  vec4 B=scene(uPhotoB,uMapB,pb,uLookB,uOwnB,uGain.y,uTopB,uLamp.y,g,db);vec3 cb=mix(B.rgb,S,B.a);
  // the old place leaves from near to far, the new one arrives behind it
  float t=smoothstep(0.,.42,uSwap*1.42-(1.-db)*.42*(1.-B.a)-.10*(noise(uv*vec2(7.,11.)+3.)-.5));
  col=mix(cb,col,t);
 }
 col=mix(col,mix(vec3(.55,.46,.34),vec3(.03),uNight),uDust*.30*noise(vec2(uv.x*3.-uTime*.9,uv.y*4.)));
 if(uRain>0.){col*=1.-uRain*mix(.24,.10,uNight);col=mix(col,mix(vec3(.40,.45,.51),vec3(.035,.045,.062),uNight),uRain*uRain*.17*(1.-.4*uv.y));}
 vec2 v=uv-.5;col*=1.-dot(v,v)*.34;
 col=enc(col);
 col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/200.;
 gl_FragColor=vec4(col,1.);
}`;
  /* 前面的玻璃。座標一律用 CSS 像素（y 向下），雨絲與水珠的大小不隨畫布解析度改變。
     遮罩：1＝文字，什麼都不畫；0.5＝介面面板；0＝直接看到景。
     雨絲看背景決定深淺：亮的天空前面是深色，暗的面板或夜景前面是亮色，白天的小雨才看得見。
     水珠是小透鏡，裡面是上下顛倒的景：上緣暗、下緣亮。面板底下的內容讀不到，就只畫暗上緣、亮下緣和反光。 */
  const GLASS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uPx;uniform float uTime;uniform sampler2D uSky;uniform sampler2D uMask;uniform float uRain;uniform float uSlant;uniform float uLayers;uniform float uFlash;
uniform float uDay;uniform float uFog;uniform float uHeat;uniform float uCold;
`+NOISE+`
float sat(float x){return clamp(x,0.,1.);}
vec3 N13(float p){vec3 p3=fract(vec3(p)*vec3(.1031,.11369,.13787));p3+=dot(p3,p3.yzx+19.19);return fract(vec3((p3.x+p3.y)*p3.z,(p3.x+p3.z)*p3.y,(p3.y+p3.z)*p3.x));}
// one sheet of falling streaks: cell size, speed (px/s), length and half width in CSS px
float sheet(vec2 P,vec2 cell,float speed,float len,float wid,float dens,float seed){
 P.x+=P.y*-uSlant;float cx=P.x/cell.x,id=floor(cx);vec3 c=N13(id*7.31+seed*91.7);
 float y=(P.y-uTime*speed*(.86+.28*c.x))/cell.y+c.y*31.,row=floor(y),f=(y-row)*cell.y;vec3 n=N13(id*3.17+row*17.13+seed*13.);
 if(n.z>dens)return 0.;
 float L=len*(.62+.76*n.y),x=abs((cx-id-(.16+.68*n.x))*cell.x),w=wid*(.7+.6*c.z);
 float along=smoothstep(0.,L*.72,f)*(1.-smoothstep(L-min(7.,L*.22),L,f));
 return (1.-smoothstep(w*.35,w+.55,x))*along*(.55+.45*n.y);
}
// a bead sitting on the pane: local position (−1..1, y down), coverage, shadow
vec4 bead(vec2 P,float cell,vec2 size,float dens,float seed,out vec2 at){
 vec2 g=P/cell,id=floor(g);vec3 n=N13(id.x*107.45+id.y*354.65+seed);at=vec2(0.);if(n.z>dens)return vec4(9.,9.,0.,0.);
 float ph=uTime*.045*(.5+n.x)+n.y*7.,life=fract(ph);vec3 m=N13(id.x*31.7+id.y*77.3+floor(ph)*5.1+seed);
 float r=mix(size.x,size.y,m.z*m.z)*smoothstep(0.,.05,life)*(1.-smoothstep(.93,1.,life));
 at=(id+.5+(m.xy-.5)*.6)*cell;vec2 d=(P-at)/max(r,.01);float a=atan(d.y,d.x),k=1.+.09*sin(a*2.+m.x*6.3)+.06*sin(a*3.+m.y*6.3);d.y*=.90;d/=k;
 float q=length(d),aa=.8/max(r*uPx,.8);
 return vec4(d,1.-smoothstep(1.-aa,1.+aa*.4,q),(1.-smoothstep(.75,1.45,length(d-vec2(0.,.34)))));
}
float pathX(float y,float s){return sin(y*.021+s*6.3)*5.5+sin(y*.057+s*17.)*2.2;}
// drops that let go and run down in fits and starts, leaving small beads behind
vec4 runner(vec2 P,float col,float dens,float seed,out vec2 at,out float film){
 float id=floor(P.x/col);vec3 c=N13(id*13.7+seed);float H=uRes.y/uPx,T=uTime*(.085+.075*c.x)+c.y*9.,k=floor(T),p=T-k;vec3 n=N13(id*5.3+k*11.9+seed);at=vec2(0.);film=0.;
 if(n.z>dens)return vec4(9.,9.,0.,0.);
 float go=p+.031*sin(p*31.+n.x*6.3),y=mix(-30.,H+190.,go),r=2.7+2.1*n.y,x0=(id+.24+.52*n.x)*col;
 at=vec2(x0+pathX(y,n.x),y);vec2 d=(P-at)/r;d.y*=d.y<0.?.60:.92;d.x*=1.+.32*sat(-d.y);float q=length(d),aa=.8/max(r*uPx,.8);
 float up=at.y-P.y,xt=P.x-x0-pathX(P.y,n.x);
 if(up>0.&&up<190.){float fade=1.-up/190.;film=(1.-smoothstep(r*.45,r*.85,abs(xt)))*fade*smoothstep(0.,r*2.,up);
  float s=11.+5.*n.y,ro=floor(P.y/s);vec3 b=N13(ro*3.1+id*7.7+k);float br=(.7+1.1*b.x)*(.45+.55*fade);vec2 e=vec2(xt-(b.y-.5)*r*.7,P.y-(ro+.5+(b.z-.5)*.5)*s)/br;float bq=length(e);
  if(bq<1.2&&up>r*2.4&&q>1.)return vec4(e,1.-smoothstep(.75,1.05,bq),0.);}
 return vec4(d,1.-smoothstep(1.-aa,1.+aa*.4,q),(1.-smoothstep(.75,1.45,length(d-vec2(0.,.34)))));
}
void over(inout vec3 col,inout float alpha,vec3 c,float a){col=col*(1.-a)+c*a;alpha=alpha*(1.-a)+a;}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;vec2 P=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx,W=uRes/uPx;
 float t=uTime*.2;vec3 col=vec3(0.);float alpha=0.;
 float cover=texture2D(uMask,uv).a;float hide=smoothstep(.62,.85,cover);float panel=smoothstep(.18,.38,cover)*(1.-hide);
 // 1. heat shimmer: a wavering copy of the scene low in the frame (hot air rising off the ground)
 if(uHeat>0.){
  float band=smoothstep(.0,.35,uv.y)*(1.-smoothstep(.3,.62,uv.y));
  vec2 wob=vec2(sin(uv.y*60.+t*5.+sin(uv.x*22.+t*3.)*.8),cos(uv.x*48.-t*4.))*.006*band;
  vec3 sh=texture2D(uSky,clamp(uv+wob,.001,.999)).rgb;
  float sa=band*.55*uHeat;col+=sh*sa;alpha+=sa;
 }
 if(uRain>0.&&hide<.99){
  float R=uRain,soft=smoothstep(.20,.80,R);vec3 bg=texture2D(uSky,uv).rgb;float Lb=mix(dot(bg,vec3(.30,.59,.11)),.20,panel),bright=smoothstep(.35,.43,Lb);
  // 2. streaks: far, middle, near
  float v=mix(.72,1.06,soft),a=sheet(P,vec2(7.,74.),560.*v,mix(7.,21.,soft),.42,mix(.10,.76,R),1.)*.74;
  a=max(a,sheet(P,vec2(19.,178.),900.*v,mix(12.,56.,soft),.62,mix(.08,.72,R),2.));
  if(uLayers>1.)a=max(a,sheet(P+vec2(3.,0.),vec2(12.,120.),720.*v,mix(9.,35.,soft),.5,mix(.06,.76,R),3.)*.88);
  if(uLayers>2.)a=max(a,sheet(P,vec2(58.,430.),1380.*v,mix(22.,138.,soft),1.2,mix(-.06,.70,R),4.)*.74);
  if(R>.7)a=max(a,sheet(P,vec2(5.2,58.),760.,30.,.40,(R-.62)*2.1,5.)*.70);
  float thin=1.-smoothstep(.35,.95,R),few=thin*(1.-uDay);                                      // sparse rain needs more contrast to be noticed at all, most of all at night
  vec3 lit=mix(vec3(.50,.58,.70)+vec3(.20,.21,.22)*few,vec3(.86,.92,.99),uDay)+uFlash*.4,shade=mix(vec3(.13,.17,.23),mix(vec3(.16,.21,.28),vec3(.37,.42,.49)-.08*thin,smoothstep(.50,.80,Lb)),uDay);
  float sa=a*mix(mix(.40+.13*few,.58,uDay),.60+.10*thin,bright)*mix(1.,.58+.14*few,panel)*mix(.86,1.16,R);
  over(col,alpha,mix(lit,shade,bright),sat(sa));
  float bands=abs(uSlant)>1.?smoothstep(.45,.75,fbm(vec2(uv.x*1.6+uv.y*uSlant*.5-t*.9,uv.y*.6+t*.15),3.))*.35*R:0.;
  over(col,alpha,mix(vec3(.3,.34,.38),vec3(.74,.78,.82),uDay),bands);
  // 3. water on the pane
  vec2 at,at2;float film=0.;vec4 d=bead(P,17.,vec2(.6,1.7),mix(.16,.46,R),3.,at);
  vec4 e=bead(P+vec2(7.,11.),43.,vec2(1.6,4.3),mix(.10,.44,R),8.,at2);if(e.z>=d.z&&e.x<8.){d=vec4(e.xyz,max(d.w,e.w));at=at2-vec2(7.,11.);}
  if(R>.30){float fl;vec4 u=runner(P,64.,smoothstep(.30,1.,R)*.62,21.,at2,fl);film=fl;if(u.z>.01){d=vec4(u.xyz,max(d.w,u.w));at=at2;}
   if(uLayers>1.&&R>.5){u=runner(P+vec2(31.,0.),83.,smoothstep(.5,1.,R)*.55,47.,at2,fl);film=max(film,fl);if(u.z>.01){d=vec4(u.xyz,max(d.w,u.w));at=at2-vec2(31.,0.);}}}
  over(col,alpha,mix(vec3(.05,.07,.10),bg*.72,1.-panel),film*mix(.10,.16,panel));
  over(col,alpha,vec3(.02,.03,.05),d.w*(1.-d.z)*mix(.20,.26,panel));
  if(d.z>.01){
   vec2 l=d.xy;float q=length(l),z=sqrt(max(0.,1.-min(q*q,1.)));vec2 c=vec2(at.x/W.x,1.-at.y/W.y);
   vec3 in_=texture2D(uSky,clamp(c+vec2(-l.x*.24,l.y*.17),.002,.998)).rgb;               // the scene, upside down
   vec3 w=in_*mix(.62,1.20,smoothstep(-.9,.9,l.y));w*=1.-.50*smoothstep(.72,1.,q)*(1.-smoothstep(.1,.9,l.y));
   w+=mix(vec3(.10,.13,.18),vec3(.34,.37,.40),uDay)*smoothstep(.35,.95,l.y)*smoothstep(.45,.85,q);
   float spec=exp(-dot(l-vec2(-.34,-.40),l-vec2(-.34,-.40))*26.);w+=vec3(.95,.98,1.)*spec*mix(.45,.9,uDay)+uFlash*.35;
   // on a panel: dark crown, bright foot, a glint — the panel itself shows through the middle
   float crown=smoothstep(.05,-.85,l.y)*smoothstep(.25,.95,q),foot=smoothstep(.05,.85,l.y)*smoothstep(.35,.92,q);float pa=sat(crown*.42+foot*.58+spec*.95+.07);
   vec3 pc=mix(vec3(.02,.04,.07),vec3(.80,.89,1.)*mix(.72,1.,uDay),sat((foot*.58+spec*.95+.03)/max(pa,.01)));
   over(col,alpha,mix(w,pc,panel),d.z*mix(.90,pa,panel));
  }
 }
 // 4. fog: drifting mist banks between the viewer and the scene
 if(uFog>0.){
  float mist=fbm(vec2(uv.x*2.2+t*.05,uv.y*3.-t*.02),4.)*.6+fbm(vec2(uv.x*5.+t*.09,uv.y*7.),3.)*.4;
  float fa=smoothstep(.38,.72,mist)*uFog*(.16+.34*(1.-uv.y))*(1.-.72*panel);
  over(col,alpha,mix(vec3(.1,.12,.15),vec3(.86,.89,.92),uDay),fa);
 }
 // a cold spell: the damp air of the room condenses on the pane, thickest along the bottom and in the corners, in fine beads
 if(uCold>0.){
  float rim=pow(1.-uv.y,2.4)*1.05+pow(abs(uv.x-.5)*2.,3.4)*.62+pow(uv.y,7.)*.45,n=fbm(vec2(uv.x*7.,uv.y*9.),4.);
  float m=smoothstep(.50,1.06,rim+(n-.5)*.62)*uCold,g=N13(floor(P/1.6).x*17.3+floor(P/1.6).y*3.7).x;
  over(col,alpha,mix(vec3(.10,.125,.16),vec3(.86,.90,.94),uDay)*(.90+.16*g),m*(.50+.12*g)*(1.-.86*panel));
 }
 if(alpha<.003){gl_FragColor=vec4(0.);return;}
 alpha*=(1.-hide);
 // Every source above is already premultiplied. Apply the text mask once.
 gl_FragColor=vec4(min(vec3(alpha),col*(1.-hide)),alpha);
}`;
  let canvas=null,gl=null,prog=null,U={},w=1,h=1,scale=.66,lost=false,failed=false;
  // glass plane (front): its own context; the sky canvas is uploaded as a texture while it rains
  let gcanvas=null,ggl=null,gprog=null,GU={},gtexSky=null,gtexMask=null,gfailed=false,glassOn=false,maskSrc=null,maskDirty=true,drawn=false;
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
  let quality='rich',theatre=false,part=null; // part：只畫螢幕上的這一塊（CSS px），逐時與潮汐面板用
  const scissor=(g,c)=>{if(!part){g.disable(g.SCISSOR_TEST);return}const k=c.width/w;g.enable(g.SCISSOR_TEST);g.scissor(Math.floor(part.x*k)-1,Math.floor(c.height-(part.y+part.h)*k)-1,Math.ceil(part.w*k)+2,Math.ceil(part.h*k)+2)};
  const slots={photo:[null,null],map:[null,null],sky:[null,null]},have={sky:'',swapAt:-9,sceneAt:-9};
  const UNIT={photo:[0,2],map:[3,4],sky:[5,6]},NAMES={photo:['uPhoto','uPhotoB'],map:['uMap','uMapB'],sky:['uSky','uSkyB']};
  const bindings={photo:0,map:0,sky:0};
  let now=null,before=null,skyNow='',airOld=null,clock=0,starTex=null,starKey='';
  /* v469 真的鳥：去背的實拍振翅，畫在天空與景物之間。每隻有自己的方位、仰角、距離；飛到建築後面會被擋住，顏色跟著當下的光。 */
  const WING_V=`attribute vec2 p;uniform vec4 uBox;uniform vec2 uRot;uniform float uAsp;varying vec2 vT,vS;
void main(){vec2 q=(p-.5)*uBox.zw;q=vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x);q.y*=uAsp;vS=uBox.xy+q;vT=p;gl_Position=vec4(vS*2.-1.,0.,1.);}`;
  const WING_F=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uBird,uMap;uniform vec4 uCell,uView;uniform vec3 uLook2,uLit,uAirC;uniform float uFace,uFar,uShow,uBehind;varying vec2 vT,vS;
float matte(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.001,.999),.3346+clamp(p.y,.001,.999)*.6640)).r;}
vec3 enc(vec3 c){c=max(c,0.);c=c*1.10/(1.+c*.16);c=pow(c,vec3(.4545));return mix(c,c*c*(3.-2.*c),.42);}
void main(){
 vec2 t=vT;if(uFace<0.)t.x=1.-t.x;t=clamp(t,.004,.996);vec4 c=texture2D(uBird,uCell.xy+t*uCell.zw);if(c.a<.01)discard;
 vec3 l=pow(c.rgb/c.a,vec3(2.2))*uLit;l=enc(mix(l,uAirC,uFar));
 vec2 q=uView.xy+vS*uView.zw,f=vec2(uLook2.y,uLook2.x+.12);q=f+(q-f)*uLook2.z;
 float k=c.a*uShow*(uBehind>0.?smoothstep(.35,.8,matte(uMap,q)):1.);gl_FragColor=vec4(l*k,k);}`;
  /* v474 真的雷：NASA 拍到的落雷照片（v4/bolt.js 給方位、大小、亮度），加在天空上；建築、樹和山會擋住它，上端溶進雲裡。 */
  const BOLT_F=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uBird,uMap;uniform vec4 uCell,uView;uniform vec3 uLook2;uniform float uFace,uShow;varying vec2 vT,vS;
float matte(sampler2D m,vec2 p){return texture2D(m,vec2(clamp(p.x,.001,.999),.3346+clamp(p.y,.001,.999)*.6640)).r;}
void main(){
 vec2 t=vT;if(uFace<0.)t.x=1.-t.x;float v=texture2D(uBird,uCell.xy+t*uCell.zw).r;if(v<.012)discard;
 v*=1.-smoothstep(.74,.985,vT.y);float core=smoothstep(.42,.92,v);
 vec2 q=uView.xy+vS*uView.zw,f=vec2(uLook2.y,uLook2.x+.12);q=f+(q-f)*uLook2.z;
 gl_FragColor=vec4(mix(vec3(.50,.58,1.),vec3(1.),core)*pow(v,1.5)*uShow*smoothstep(.35,.8,matte(uMap,q)),0.);}`;
  let boltP=null,BU=null,boltTex=null;
  let wingP=null,WU=null,mainBuf=null,wingBuf=null;const wingTex=new Map();
  function quad(p){const loc=gl.getAttribLocation(prog,'p');gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,wingBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);
    return()=>{gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTex);gl.activeTexture(gl.TEXTURE0);gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,mainBuf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)}}
  function drawBolt(b,C){
    if(!b||!wingBuf||!b.image)return;
    if(boltP===null){boltP=false;try{const p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,WING_V));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,BOLT_F));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      BU={};for(const n of['uBox','uRot','uAsp','uBird','uMap','uCell','uView','uLook2','uFace','uShow'])BU[n]=gl.getUniformLocation(p,n);boltTex=texture(gl,7);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,b.image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,starTex);gl.activeTexture(gl.TEXTURE0);boltP=p}catch(e){try{console.log('bolt off',e&&e.message)}catch(_){}}}
    if(!boltP)return;const done=quad(boltP),asp=canvas.width/canvas.height,hY=b.top/C.gaze[3],wX=b.top*b.cell[4]/C.gaze[2],foot=b.flip<0?1-b.cell[5]:b.cell[5],y0=(0-C.gaze[1])/C.gaze[3],x=(b.az-C.gaze[0])/C.gaze[2]+(.5-foot)*wX;
    gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1i(BU.uMap,UNIT.map[bindings.map]);gl.uniform1i(BU.uBird,7);gl.uniform4f(BU.uView,C.view[0],C.view[1],C.view[2],C.view[3]);gl.uniform3f(BU.uLook2,now.look[0],now.look[1],C.zoom);gl.uniform1f(BU.uAsp,asp);gl.uniform2f(BU.uRot,1,0);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,boltTex);gl.uniform4f(BU.uBox,x,y0+hY/2,wX,hY/asp);gl.uniform4f(BU.uCell,b.cell[0],b.cell[1],b.cell[2],b.cell[3]);gl.uniform1f(BU.uFace,b.flip);gl.uniform1f(BU.uShow,clamp(b.on,0,1.4));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);done();
  }
  function setupWings(){
    wingP=null;boltP=null;boltTex=null;wingTex.clear();mainBuf=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    try{const p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,WING_V));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,WING_F));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      WU={};for(const n of['uBox','uRot','uAsp','uBird','uMap','uCell','uView','uLook2','uLit','uAirC','uFace','uFar','uShow','uBehind'])WU[n]=gl.getUniformLocation(p,n);
      wingBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,wingBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,mainBuf);wingP=p}catch(e){try{console.log('wings off',e&&e.message)}catch(_){}}
  }
  function drawWings(list,L,C,s){
    if(!wingP||!list||!list.length)return;const asp=canvas.width/canvas.height,loc=gl.getAttribLocation(prog,'p');
    gl.useProgram(wingP);gl.bindBuffer(gl.ARRAY_BUFFER,wingBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(WU.uMap,UNIT.map[bindings.map]);gl.uniform1i(WU.uBird,7);gl.uniform4f(WU.uView,C.view[0],C.view[1],C.view[2],C.view[3]);gl.uniform3f(WU.uLook2,now.look[0],now.look[1],C.zoom);gl.uniform1f(WU.uAsp,asp);
    const lit=[0,1,2].map(i=>(L.amb[i]*1.15+L.key[i]*.86)*(1-.25*L.wet)),dim=mixv([.52,.60,.68],[.030,.040,.066],L.night),warm=mixv(dim,[.62,.44,.36],L.dusk*(1-L.night)*.7);
    gl.uniform3f(WU.uLit,lit[0],lit[1],lit[2]);gl.uniform3f(WU.uAirC,warm[0],warm[1],warm[2]);gl.activeTexture(gl.TEXTURE7);let held='';
    for(const b of list){
      let t=wingTex.get(b.key);if(!t){if(!b.image)continue;t=texture(gl,7);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b.image);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);wingTex.set(b.key,t);held=b.key}
      if(held!==b.key){gl.bindTexture(gl.TEXTURE_2D,t);held=b.key}
      const x=(b.az-C.gaze[0])/C.gaze[2],y=(b.el-C.gaze[1])/C.gaze[3],w=b.size/C.gaze[2];if(x<-w||x>1+w||y<-.2||y>1.2)continue;
      gl.uniform4f(WU.uBox,x,y,w,w*b.ratio);gl.uniform2f(WU.uRot,Math.cos(b.roll||0),Math.sin(b.roll||0));gl.uniform4f(WU.uCell,b.cell[0],b.cell[1],b.cell[2],b.cell[3]);gl.uniform1f(WU.uFace,b.face);gl.uniform1f(WU.uFar,clamp(1-Math.exp(-b.dist*(.0022+.010*L.haze)),0,.9));gl.uniform1f(WU.uShow,b.show==null?1:b.show);gl.uniform1f(WU.uBehind,b.dist>18?1:0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,starTex);gl.activeTexture(gl.TEXTURE0);gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,mainBuf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  }
  function put(kind,source){ // the newest picture takes the other slot and becomes the current one
    const i=bindings[kind]=1-bindings[kind];gl.activeTexture(gl.TEXTURE0+UNIT[kind][i]);gl.bindTexture(gl.TEXTURE_2D,slots[kind][i]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.uniform1i(U[NAMES[kind][0]],UNIT[kind][i]);gl.uniform1i(U[NAMES[kind][1]],UNIT[kind][1-i]);gl.activeTexture(gl.TEXTURE0);
  }
  function setup(){
    const opts={alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power',preserveDrawingBuffer:true};
    gl=canvas.getContext('webgl',{...opts,failIfMajorPerformanceCaveat:true})||canvas.getContext('webgl',opts);
    if(!gl)throw Error('no webgl');
    const r=program(gl,FRAG,['uRes','uTime','uPhoto','uPhotoB','uMap','uMapB','uSky','uSkyB','uAir','uView','uViewB','uGaze','uLook','uLookB','uOwn','uOwnB','uGain','uShift','uZoom','uSwap','uSkySwap','uSteps','uTop','uTopB','uFlip','uAirL','uAirR','uKey','uAmb','uSide','uSat','uNight','uDusk','uCover','uWet','uRain','uFog','uHaze','uSnow','uWind','uFlash','uBolt','uDust','uCloudOffset','uHumidity','uMoon','uStars','uStarBox','uStarOn','uLamp']);prog=r.p;U=r.u;
    createLattice(gl);const blank=new Uint8Array([0,0,0,255]);
    for(const kind in slots)for(let i=0;i<2;i++){slots[kind][i]=texture(gl,UNIT[kind][i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,blank);gl.uniform1i(U[NAMES[kind][i]],UNIT[kind][i])}
    starTex=texture(gl,7);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,blank);gl.uniform1i(U.uStars,7);starKey='';setupWings();gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);bindings.photo=bindings.map=bindings.sky=0;have.sky='';have.sceneAt=have.swapAt=-9;before=null;
    if(now){const keep=now;now=null;setScene(keep,true)}
    if(skyNow){const k=skyNow;skyNow='';setSky(k.key,k.image,true)}
  }
  /* scene: {id,photo,map,look:[horizon,focusX,subject,water],own:[r,g,b],gain,top,aspect} — decoded images only */
  function setScene(scene,instant){
    if(!gl||lost){now=scene;return}
    put('photo',scene.photo);put('map',scene.map);before=now&&!instant?now:null;now=scene;have.sceneAt=instant||!before?-9:clock;
  }
  /* the colour of the sky just above the horizon, nine soft samples from one side of the picture to the other (linear light) */
  function horizon(image){
    const N=9,out=[];try{const c=document.createElement('canvas');c.width=96;c.height=1;const x=c.getContext('2d',{willReadFrequently:true}),w=image.width,h=image.height;x.drawImage(image,0,Math.round(h*.89),w,Math.max(1,Math.round(h*.03)),0,0,96,1);
      const p=x.getImageData(0,0,96,1).data,l=v=>Math.pow(v/255,2.2);
      for(let k=0;k<N;k++){let W=0;const s=[0,0,0];for(let i=0;i<96;i++){const d=(i/95-k/(N-1))/.13,g=Math.exp(-d*d);W+=g;for(let j=0;j<3;j++)s[j]+=g*l(p[i*4+j])}out.push(s.map(v=>v/W))}
      if(out.every(q=>q.every(v=>v>=0)))return out}catch(e){}return Array.from({length:N},()=>[.30,.38,.48]);
  }
  function airAt(list,u){const v=clamp(u,0,1)*(list.length-1),i=Math.min(list.length-2,Math.floor(v)),f=v-i;return list[i].map((q,j)=>q+(list[i+1][j]-q)*f)}
  function setSky(key,image,instant){
    if(skyNow&&skyNow.key===key)return;airOld=skyNow&&skyNow.air;skyNow={key,image,air:horizon(image)};if(!gl||lost)return;
    const first=!have.sky;put('sky',image);have.sky=key;have.swapAt=instant||first?-9:clock;
  }
  function setupGlass(){
    if(gcanvas||gfailed)return;
    try{
      gcanvas=document.createElement('canvas');gcanvas.id='nature-glass-gl';gcanvas.setAttribute('aria-hidden','true');gcanvas.style.display='none';
      const fx=document.getElementById('wxfx');if(fx)document.body.insertBefore(gcanvas,fx);else document.body.appendChild(gcanvas);
      ggl=gcanvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power'});
      if(!ggl)throw Error('no webgl (glass)');
      const r=program(ggl,GLASS,['uRes','uPx','uTime','uSky','uMask','uRain','uSlant','uLayers','uFlash','uDay','uFog','uHeat','uCold']);gprog=r.p;GU=r.u;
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
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;drawn=false;api.ok=false;show(false)},false);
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
    drawn=false;if(!canvas)return;
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));
    if(gl)gl.viewport(0,0,canvas.width,canvas.height);
    if(gcanvas){gcanvas.style.width=w+'px';gcanvas.style.height=h+'px';const gs=Math.min(level==='subtle'?.85:level==='balanced'?1.2:Math.min(1.5,root.devicePixelRatio||1),Math.sqrt((level==='subtle'?300000:level==='balanced'?540000:920000)/(w*h)));gcanvas.width=Math.max(2,Math.round(w*gs));gcanvas.height=Math.max(2,Math.round(h*gs));if(ggl)ggl.viewport(0,0,gcanvas.width,gcanvas.height)}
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
      haze:(.08+.26*ramp(.75,1,(s.humidity||60)/100)*(1-.6*Math.min(1,rain*2.5))+.16*gray+.20*dusk+.10*rain+.52*rain*rain*rain+(m==='heat'?.35:0)+(m==='typhoon'?.8:0)),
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
    if(!gl||lost||!api.ok)return false;clock=s.time||0;lastState=s;
    if(!now||!skyNow)return false;
    // 下雨時每格都要畫的是玻璃上的雨；後面的景幾乎不動，隔一格重畫就好（s.hold）。
    if(s.hold&&drawn&&glassOn){renderGlass(s,clamp(s.rain||0,0,1),clamp(s.slant||0,-1.6,1.6),true);return true}
    scissor(gl,canvas);const C=s.camera,H=s.heaven,mo=H&&H.moon,L=light({...s,moonUp:mo?mo.lit*ramp(1,14,mo.el)*(1-.8*clamp(s.cover||0,0,1)):0}),fade=(at,len)=>s.still?1:clamp((clock-at)/len,0,1),swap=before?fade(have.sceneAt,1.5):1,sk=fade(have.swapAt,2.6);
    if(before&&swap>=1)before=null;if(s.lift>1&&L.night>0){const k=1+(s.lift-1)*L.night;L.amb=L.amb.map(v=>v*k);L.key=L.key.map(v=>v*k)} // 小畫面的夜景亮一點，像眼睛適應以後
    const f3=(n,v)=>gl.uniform3f(U[n],v[0],v[1],v[2]),f4=(n,v)=>gl.uniform4f(U[n],v[0],v[1],v[2],v[3]);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);gl.uniform1f(U.uTime,clock);
    f4('uView',C.view);f4('uViewB',C.viewB||C.view);f4('uGaze',C.gaze);const old=before||now;
    f4('uLook',now.look);f4('uLookB',old.look);f3('uOwn',now.own);f3('uOwnB',old.own);gl.uniform2f(U.uGain,now.gain,old.gain);gl.uniform1f(U.uTop,now.top);gl.uniform1f(U.uTopB,old.top);gl.uniform2f(U.uLamp,now.lamp==null?1:now.lamp,old.lamp==null?1:old.lamp);
    gl.uniform2f(U.uShift,C.shift[0],C.shift[1]);gl.uniform1f(U.uZoom,C.zoom);
    gl.uniform1f(U.uSwap,before?swap*swap*(3-2*swap):1);gl.uniform1f(U.uSkySwap,sk*sk*(3-2*sk));
    if(skyNow){const k=sk*sk*(3-2*sk),at=x=>{const u=.5+x*.4*C.flip/120,a=airAt(skyNow.air,u);return k<1&&airOld?airAt(airOld,u).map((q,j)=>q+(a[j]-q)*k):a};f3('uAirL',at(C.gaze[0]));f3('uAirR',at(C.gaze[0]+C.gaze[2]))}
    gl.uniform1f(U.uSteps,s.level==='subtle'?5:theatre?(s.level==='balanced'?10:15):7);gl.uniform1f(U.uFlip,C.flip);
    f3('uKey',L.key);f3('uAmb',L.amb);gl.uniform3f(U.uSide,1,.55,L.side);
    gl.uniform1f(U.uSat,L.sat);gl.uniform1f(U.uNight,L.night);gl.uniform1f(U.uDusk,L.dusk);gl.uniform1f(U.uCover,clamp(s.cover||0,0,1));
    const rain=clamp(s.rain||0,0,1),slant=clamp(s.slant||0,-1.6,1.6);
    gl.uniform1f(U.uWet,L.wet);gl.uniform1f(U.uRain,rain);gl.uniform1f(U.uFog,L.fog);gl.uniform1f(U.uHaze,L.haze);gl.uniform1f(U.uSnow,L.snow);gl.uniform1f(U.uDust,L.dust);
    gl.uniform1f(U.uWind,clamp((s.wind||0)/20,0,6));gl.uniform2f(U.uCloudOffset,s.cloudX||0,s.cloudZ||0);gl.uniform1f(U.uHumidity,clamp((s.humidity||0)/100,0,1));
    gl.uniform1f(U.uFlash,clamp(s.flash||0,0,1));gl.uniform2f(U.uBolt,s.boltX==null?.5:s.boltX,s.boltY==null?.8:s.boltY);
    if(H&&H.key!==starKey&&L.night>.01&&H.canvas){starKey=H.key;gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,H.canvas);gl.activeTexture(gl.TEXTURE0)}
    gl.uniform1f(U.uStarOn,H&&starKey?1:0);if(H)f4('uStarBox',[C.center-H.w/2,H.el0,H.w,H.h]);f4('uMoon',mo?[C.center+((mo.az-H.head+540)%360-180),mo.el,mo.lit,L.night*ramp(.5,6,mo.el)]:[0,-90,0,0]);
    gl.drawArrays(gl.TRIANGLES,0,3);drawBolt(s.bolt,C);drawWings(s.wings,L,C,s);drawn=true;
    renderGlass(s,rain,slant);
    return true;
  }
  /* v476 一張靜態大圖（分享用的桌布和海報）：換上指定的景、天空和大小畫一格，複製出來，再把畫面還原成原本那一格。全部在同一個工作裡，螢幕上看不到變化 */
  let lastState=null;
  function still(W,H,o){
    if(!gl||lost||!api.ok||!now||!skyNow||Math.max(W,H)>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))return null;const cw=canvas.width,ch=canvas.height,k={now,sky:skyNow,part,theatre,state:lastState};let out=null;
    try{part=null;theatre=true;canvas.width=W;canvas.height=H;if(gl.drawingBufferWidth!==W||gl.drawingBufferHeight!==H)throw Error('size');gl.viewport(0,0,W,H);if(o.scene!==now)setScene(o.scene,true);setSky(o.key,o.sky,true);before=null;
      if(render({time:40,elevation:30,azimuth:200,cover:.25,wind:4,mode:'clear',season:'spring',level:'rich',rain:0,slant:0,flash:0,humidity:55,cloudX:0,cloudZ:0,...o.state,camera:o.camera,still:true,hold:false,glass:false})){out=document.createElement('canvas');out.width=W;out.height=H;out.getContext('2d').drawImage(canvas,0,0)}
    }catch(e){out=null}
    part=k.part;theatre=k.theatre;canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch);if(now!==k.now)setScene(k.now,true);setSky(k.sky.key,k.sky.image,true);before=null;drawn=false;starKey='';lastState=k.state;if(k.state)try{render({...k.state,hold:false})}catch(e){}
    return out;
  }
  // Drops on the front glass, refracting the sky frame just rendered. Off (and hidden) when dry.
  function renderGlass(s,rain,slant,held){
    const flash=Math.max(0,Math.min(1,s.flash||0)),fog=s.mode==='fog'?.75:Math.max(0,Math.min(.35,s.fog||0)),heat=s.heat?1:0,cold=s.mode==='cold'?1:0;
    const want=(rain>0||fog>0||heat>0||cold>0)&&!!ggl&&!gfailed&&s.glass!==false;
    if(want!==glassOn){glassOn=want;if(gcanvas)gcanvas.style.display=want?'':'none'}
    if(!want)return;
    ggl.activeTexture(ggl.TEXTURE0);ggl.bindTexture(ggl.TEXTURE_2D,gtexSky);if(!held)ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGB,ggl.RGB,ggl.UNSIGNED_BYTE,canvas);
    ggl.activeTexture(ggl.TEXTURE1);ggl.bindTexture(ggl.TEXTURE_2D,gtexMask);
    if(maskDirty){maskDirty=false;if(maskSrc)ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGBA,ggl.RGBA,ggl.UNSIGNED_BYTE,maskSrc);else ggl.texImage2D(ggl.TEXTURE_2D,0,ggl.RGBA,1,1,0,ggl.RGBA,ggl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]))}
    ggl.uniform2f(GU.uRes,gcanvas.width,gcanvas.height);ggl.uniform1f(GU.uPx,gcanvas.width/w);ggl.uniform1f(GU.uTime,s.time||0);ggl.uniform1f(GU.uRain,rain);ggl.uniform1f(GU.uSlant,slant);
    ggl.uniform1f(GU.uLayers,s.level==='subtle'?1:s.level==='balanced'?2:3);ggl.uniform1f(GU.uFlash,flash);
    ggl.uniform1f(GU.uDay,Math.max(0,Math.min(1,(s.elevation+8)/20)));ggl.uniform1f(GU.uFog,fog);ggl.uniform1f(GU.uHeat,heat);ggl.uniform1f(GU.uCold,cold);
    ggl.disable(ggl.SCISSOR_TEST);ggl.clearColor(0,0,0,0);ggl.clear(ggl.COLOR_BUFFER_BIT);scissor(ggl,gcanvas);ggl.drawArrays(ggl.TRIANGLES,0,3);
  }
  const api={ok:false,still,crop(a){part=a||null;drawn=false},init,resize,render,show,setMask,setScene,setSky,skyFor,light,theatre(on){if(theatre===!!on)return;theatre=!!on;resize(w,h,quality)},busy:()=>!!before||clock-have.swapAt<2.6,fading:()=>!!before,scene:()=>now,glassActive:()=>glassOn,canvas:()=>canvas,glassCanvas:()=>gcanvas,_debug:()=>({ok:api.ok,lost,failed,scale,size:canvas?[canvas.width,canvas.height]:null,glass:{on:glassOn,failed:gfailed,size:gcanvas?[gcanvas.width,gcanvas.height]:null}})};
  root.SkyGL=api;
})(window);
