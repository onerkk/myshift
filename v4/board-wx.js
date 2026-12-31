/* My Shift 485 · the weather on each calendar block (WebGL2, drawn in the board's own context by v4/board.js).
   A date that has a forecast becomes a small window onto that day: the sky is a real photograph, and rain, lightning, frost,
   snow, mist and heat happen in front of it. Today's window shows what is being measured now.
   · the window opens to the right and the top; the left keeps the shift colour, so the number and the shift stay readable
   · frost is a photograph of real window ice. It grows from the rim, further on a colder day (≤14°, ≤12°, ≤10°)
   · the values come from NatureEffects.dayScene through the attribute data-wxp; nothing is decided here
   If this program cannot be built the blocks still work and the small weather objects in the markup are shown instead. */
(function(root){
'use strict';
const PAD=6,MAX=42,FLOATS=20;
const here=typeof document!=='undefined'&&document.currentScript&&document.currentScript.src||'',ROOT=here.replace(/v4\/board-wx\.js.*$/,''),V=(here.match(/\?v=(\d+)/)||[])[1]||'485';
const VS=P=>`#version 300 es
precision highp float;
layout(location=0) in vec2 a;layout(location=2) in vec4 iR;layout(location=3) in vec4 iZ;layout(location=4) in vec4 iS;layout(location=5) in vec4 iA;layout(location=6) in vec4 iB;
uniform mat3 uRot;uniform vec2 uRes;uniform vec4 uRip[4];uniform float uShift;
out vec2 vP;flat out vec4 vR,vS,vA,vB;
void main(){
  vP=a*(iR.zw+${PAD}.);float c=cos(iZ.z),s=sin(iZ.z),T=iZ.y+.3;   // lies on the top face and turns with the block
  vec3 p=vec3(vP.x*c+T*s,vP.y,-vP.x*s+T*c);float wave=0.;
  for(int i=0;i<4;i++){float d=length(iR.xy-uRip[i].xy),k=d-uRip[i].z*430.;wave+=uRip[i].w*exp(-k*k/1500.)*exp(-uRip[i].z*2.6);}
  p+=vec3(iR.xy,iZ.x+wave*7.);p=uRot*p;p.x+=uShift;vR=iR;vS=iS;vA=iA;vB=iB;
  float w=1.-p.z/${P}.;gl_Position=vec4(2.*p.x/uRes.x,-2.*p.y/uRes.y,(-p.z/2400.-.0004)*w,w);
}`;
const FS=`#version 300 es
precision highp float;precision highp int;
in vec2 vP;flat in vec4 vR,vS,vA,vB;out vec4 o;
uniform sampler2D uTex;uniform float uTm,uDay,uQ,uStill,uWide,uMoon;
#define OVER(C,A) {float a_=clamp(A,0.,1.);acc=acc*(1.-a_)+vec4((C)*a_,a_);}
float h11(float n){return fract(sin(n*127.1+11.7)*43758.5453);}
// Cells are counted with time: without the wrap the numbers outgrow the phone's precision after some minutes and the rain freezes into stripes.
float h21(vec2 p){p=mod(p,289.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.56+vn(p*2.07+7.)*.29+vn(p*4.1+3.)*.15;}
float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 shot(float k,vec2 u){return texture(uTex,vec2((k+clamp(u.x,.02,.98))*.25,clamp(u.y,.02,.98)*.5)).rgb;}
// A photograph that keeps drifting one way: two copies, each fades out before it has to start over.
vec3 drift(float k,vec2 u,float t,float s){
  float a=fract(t+s),b=fract(t+s+.5),w=abs(2.*a-1.);vec2 q=u*.64+.18;
  return mix(shot(k,q+vec2((a-.5)*.32,(s-.5)*.10)),shot(k,q+vec2((b-.5)*.32,(.5-s)*.10)),w);
}
// Ferns of ice. q.x runs along the edge they stand on, q.y points into the pane (px).
float rime(vec2 q,float s){return texture(uTex,vec2(.004+abs(fract(q.x/176.+s)*2.-1.)*.492,.996-clamp(q.y/80.,0.,.98)*.492)).r;}
float streak(vec2 p,float cell,float len,float v,float amt,float wd,float s){
  float c=floor(p.x/cell),r=h11(c+s*37.),f=(fract(p.x/cell)-.25-.5*r)*cell,y=(p.y-uTm*v*(.86+.28*r))/(len*1.75)+r*17.,k=floor(y),q=y-k,n=h21(vec2(c,k)+s*3.1);
  return step(n,amt)*(.55+.45*fract(n*37.))*smoothstep(0.,.20,q)*(1.-smoothstep(.44,.58,q))*(1.-smoothstep(wd*.35,wd,abs(f)));
}
// Water on the pane: beads that sit, and drops that stick, slip and leave a broken trail. xy normal, z cover.
vec3 beads(vec2 p,float t,float amt,float s){
  vec3 b=vec3(0.);
  vec2 g=p/5.4+s*13.,id=floor(g);float n=h21(id),life=fract(t*.09+n*7.),R=(.55+.75*h21(id+8.))*smoothstep(0.,.10,life)*(1.-smoothstep(.88,1.,life))*step(n,amt*.95);
  vec2 f=(fract(g)-.5)*5.4-(vec2(h21(id+2.),h21(id+5.))-.5)*2.4;float l=length(f);if(R>.1&&l<R)b=vec3(f/R,1.-smoothstep(R-.5,R,l));
  vec2 a=vec2(9.4,30.);float col=floor(p.x/a.x),r=h11(col+s*53.),y0=p.y-t*5.+r*90.;id=vec2(col,floor(y0/a.y));n=h21(id+s*7.);
  f=vec2(fract(p.x/a.x)-.5,fract(y0/a.y)-.5)*a;float T=t*(.72+.36*n)+n*6.283,y=sin(T+sin(T+sin(T)*.5))*.38*a.y,x=(n-.5)*4.4+sin(p.y*.31+n*9.)*.8;
  vec2 e=f-vec2(x,y);float Rr=1.35+n*.70;
  if(h21(id+4.)<amt*.9){
    float tr=(1.-smoothstep(-3.,-1.,e.y))*smoothstep(-.46*a.y,-.1*a.y,f.y);vec2 e2=vec2(e.x,(fract(p.y/3.1)-.5)*3.1);float R2=.72*tr*(.6+.4*h21(vec2(floor(p.y/3.1),col)));
    l=length(e2);if(R2>.2&&l<R2)b=vec3(e2/R2,1.-smoothstep(max(R2-.45,0.),R2,l));
    l=length(e*vec2(1.,e.y<0.?.70:1.));if(l<Rr)b=vec3(e/Rr,1.-smoothstep(Rr-.55,Rr,l));
  }
  return b;
}
void main(){
  vec2 h=vR.zw,p=vP,uv=p/h;float d=rr(p,h,11.);if(d>${PAD}.)discard;
  float t=uTm,show=vS.x,grow=vS.y,s=vS.z,fl=mod(vS.w,4.),kind=floor(vS.w/4.+.01),sky=vA.x,rain=vA.y,sl=vA.z,wind=vA.w,cold=vB.x,heat=vB.y,snow=vB.z,ex=vB.w;
  bool today=mod(fl,2.)>.5,night=mod(floor(fl*.5+.01),2.)>.5,bolt=mod(ex,2.)>.5,hail=mod(floor(ex*.5+.01),2.)>.5,fog=mod(floor(ex*.25+.01),2.)>.5;
  float pane=1.-smoothstep(-2.5,-1.3,d),body=1.-smoothstep(-.8,.3,d);
  float open=today?smoothstep(.02,.60,uv.x-uv.y*.10):uWide>.5?smoothstep(-.50,.55,uv.x*.62-uv.y*.80):smoothstep(-.56,.52,uv.x*.94-uv.y*.32);
  if(today&&uWide>.5)open*=1.-.90*smoothstep(-.12,.34,uv.y);   // long shift names need the lower half
  float word=today?1.-smoothstep(-.02,.45,uv.x):uWide>.5?smoothstep(-.35,.30,uv.y)+(1.-smoothstep(-.10,.40,uv.x)):1.-smoothstep(-.10,.52,uv.x);word=min(word,1.);
  vec4 acc=vec4(0.);vec3 c;float sun=0.,glare=0.;
  vec2 u=uv*.5+.5;u.x+=heat*sin(u.y*19.-t*4.6+s*6.)*.016;float v=.020+.055*wind;
  // ── the sky of that day
  if(night){
    c=mix(vec3(.018,.040,.115),vec3(.11,.20,.38),u.y);float clr=1.-clamp(sky/3.,0.,1.);
    vec2 g=p/3.3+s*17.,id=floor(g);float st=h21(id);vec2 f=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;
    c+=vec3(.86,.93,1.)*step(.78,st)*exp(-dot(f,f)*30.)*(.62+.38*sin(t*(1.+st*2.)+st*40.))*clr;
    if(sky>.5)c=mix(c,drift(min(sky-1.,3.),u,t*v,s)*vec3(.30,.36,.50),sky>2.5?.94:.62);
    vec2 m=(p-vec2(h.x*.50,-h.y*.40))/(h.y*.34);float mr=length(m),k=cos(uMoon*6.2832),e=sqrt(max(0.,1.-m.y*m.y));
    float lit=uMoon<.5?smoothstep(-.10,.10,m.x-k*e):smoothstep(-.10,.10,-k*e-m.x),full=.5-.5*k;
    c+=vec3(.62,.74,1.)*exp(-max(mr-1.,0.)*1.5)*.30*full*(sky>2.5?.3:1.);
    float disc=(1.-smoothstep(.93,1.01,mr))*(sky>2.5?0.:sky>1.5?.75:1.);c=mix(c,mix(vec3(.022,.048,.13),texture(uTex,vec2(.75+(m.x*.46+.5)*.125,.5+(m.y*.46+.5)*.25)).rgb*1.12,lit),disc*smoothstep(.02,.10,max(full,lit*full*4.)));
  }else if(sky<.5){c=mix(vec3(.085,.315,.70),vec3(.40,.68,.93),smoothstep(-.1,1.05,u.y));sun=1.;}
  else{c=drift(sky-1.,u,t*v,s);sun=sky<1.5?.95:sky<2.5?.40:0.;if(sky>1.5&&sky<2.5)c=c*1.04;}
  if(rain>0.)c*=mix(vec3(.88,.95,1.04),vec3(.60,.70,.82),rain);if(bolt)c*=.92;
  if(heat>0.){c=mix(c,mix(vec3(1.,.50,.16),vec3(1.,.74,.34),u.y)*(.82+.18*sin(u.y*24.-t*5.+sin(u.x*9.+t))),heat*.52);sun=max(sun,.9);}
  if(cold>0.)c=mix(c,c*vec3(.70,.90,1.10)+vec3(.02,.05,.10),cold*.75);
  if(sun>0.){
    vec2 q=p-vec2(h.x*.57,-h.y*.48);float r=length(q)*(1.-heat*.24),an=atan(q.y,q.x);
    float star=pow(abs(cos(an*3.+t*.11)),24.)*exp(-r/8.5)+pow(abs(cos(an*4.-t*.08+.6)),36.)*exp(-r/6.5)*.6;
    vec3 gl=mix(vec3(1.,.80,.42),vec3(1.,.52,.18),heat)*(exp(-r*r/64.)*.80+exp(-r/11.)*.44+star*.85)*sun*(.94+.06*sin(t*1.9+s*6.));c=1.-(1.-min(c,1.))*(1.-min(gl,1.));
    c=mix(c,vec3(1.,.985,.92),(1.-smoothstep(3.1,4.4,r))*min(1.,sun*1.25));glare=exp(-r/20.)*sun;
  }
  float flash=0.;
  if(bolt){
    float cyc=t*.52+s*7.,k=floor(cyc),ph=cyc-k,side=h11(mod(k,61.)+s*9.);flash=exp(-ph*11.)+exp(-abs(ph-.14)*40.)*.8;float after=exp(-ph*2.3);
    if(uStill>.5){flash=.30;after=1.;side=.4;}
    float bx=(p.x-h.x*(.34+.22*(side-.5)))/(h.y*1.16)+.5,b=bx>.02&&bx<.98&&u.y>0.&&u.y<1.?texture(uTex,vec2(.5+(bx+(side>.5?1.:0.))*.125,.5+clamp(u.y,.01,.99)*.5)).r:0.;
    c+=vec3(.55,.62,.95)*flash*.62+vec3(.88,.93,1.)*(smoothstep(.34,.96,b)*flash*1.1+pow(b,1.5)*after*1.2);
  }
  float lum=night?1.:mix(.74,1.,uDay);c*=lum*(today?1.:mix(1.,.56,word));
  OVER(c,open*pane*show)
  if(!today)OVER(vec3(.035,.065,.14),.17*word*pane*show)   // a little shade behind the words
  if(!today)acc.rgb+=mix(vec3(1.,.66,.26),vec3(1.,.36,.10),heat)*glare*(.20+.16*heat)*pane*show*lum;
  if(heat>0.)OVER(vec3(1.,.40,.12)*lum,heat*.34*smoothstep(-.2,1.1,uv.y)*pane*show*(.8+.2*sin(p.x*.4+t*2.)))
  // ── mist
  if(fog){float a=fbm(vec2(p.x*.050-t*.16,p.y*.085+s*5.)),b=fbm(vec2(p.x*.085+t*.11,p.y*.12-s*9.)),m=smoothstep(.22,.78,a*.62+b*.44+uv.y*.16);OVER(mix(vec3(.66,.72,.78),vec3(.94,.96,.985),m)*mix(.72,1.,lum),mix(.16,.92,m)*mix(1.,.46,word)*pane*show)}
  // ── rain: three depths behind the pane, water on it, splashes along the light bar
  if(rain>0.){
    float x=p.x-p.y*sl,am=.26+.62*rain;vec3 rc=today?mix(vec3(.24,.38,.60),vec3(.90,.96,1.),open):vec3(.86,.94,1.);
    float r1=streak(vec2(x+3.,p.y),2.0,8.,92.,am,.36,s+.1)*.40+streak(vec2(x,p.y),3.1,14.,150.,am,.44,s+.3)*.62,r2=streak(vec2(x-2.,p.y),5.0,23.,238.,am*.95,.56,s+.7)*.92;
    float ws=today?mix(.55,1.,open):mix(1.,.46,word);
    OVER(rc,r1*ws*pane*show)OVER(rc,r2*ws*pane*show)
    if(uQ>.5){
      vec3 b=beads(p,t,.10+.46*rain,s);
      if(b.z>0.){vec3 w=today?mix(vec3(.44,.52,.62),c,open):c;w=mix(w*.46,w*1.25+.26,smoothstep(-.70,.90,b.y))+(1.-smoothstep(.10,.50,length(b.xy-vec2(-.34,-.40))))*.70;OVER(w,b.z*.86*mix(1.,.45,word)*pane*show)}
      float a=0.;for(int i=0;i<2;i++){float q=float(i),cx=floor(p.x/7.+q*.5),z=h11(cx+q*31.+s*11.),T=t*(2.2+z*.9)+z*9.,k=floor(T),ph=T-k;
        if(h21(vec2(cx,k)+q*5.)>am)continue;vec2 e=p-vec2((cx-q*.5+.2+.6*h21(vec2(k,cx)))*7.,i==0?h.y-7.4:-h.y+.6);
        if(i==0)a+=(1.-smoothstep(.25,.75,abs(length(e*vec2(1.,3.2))-ph*4.)))*(1.-ph)*.8;
        for(int j=0;j<2;j++){float dr=j==0?-1.:1.;vec2 f=e-vec2(dr*ph*2.8,-4.*sin(ph*2.7)*(.6+z*.6));a+=(1.-smoothstep(.25,.65,length(f)))*(1.-ph*.7);}}
      OVER(rc,min(a,1.)*.80*show*(1.-smoothstep(h.x-8.,h.x-5.,abs(p.x)))*(p.y<0.?1.:mix(1.,.6,word)))
    }
    if(rain>.8)OVER(vec3(.74,.82,.90)*lum,smoothstep(.35,1.,uv.y)*.30*fbm(vec2(p.x*.12-t*.7,p.y*.2))*2.*pane*show)
  }
  if(hail){float a=0.;for(int i=0;i<2;i++){float q=float(i);vec2 g=vec2(p.x-p.y*sl*.5+q*3.,p.y-t*(150.+40.*q))/vec2(7.,15.),id=floor(g);vec2 f=(fract(g)-.5-(vec2(h21(id+3.),h21(id+8.))-.5)*.6)*vec2(7.,15.);a+=step(.45,h21(id+q*9.))*(1.-smoothstep(.7,1.25,length(f)));}OVER(vec3(.98,.99,1.),a*pane*show)}
  // ── snow, and the bank it leaves
  if(snow>0.){
    float a=0.;for(int i=0;i<3;i++){float q=float(i),z=6.2+q*3.2;vec2 g=(p+vec2(sin(t*.8+q*2.+p.y*.10)*2.4-sl*t*9.,-t*(12.+q*7.)+q*31.))/z,id=floor(g);vec2 f=(fract(g)-.5-(vec2(h21(id+3.),h21(id+8.))-.5)*.55)*z;a+=step(h21(id+q*17.),.42+.5*snow)*(1.-smoothstep(.45+.40*q,1.0+.62*q,length(f)))*(.62+.19*q);}
    vec3 sc=today?mix(vec3(.58,.70,.86),vec3(1.),open):vec3(1.);OVER(sc,min(a,1.)*mix(1.,.62,word)*pane*show)
    float top=h.y-(3.6+3.4*snow*grow+1.8*vn(vec2(p.x*.16+s*9.,2.))+.8*vn(vec2(p.x*.5,s)));OVER(mix(vec3(.80,.88,.97),vec3(1.),smoothstep(top+3.,top,p.y)),smoothstep(top-.5,top+.5,p.y)*body*show*.96)
    float up=smoothstep(.45,.80,-uv.y),th=.5+1.9*vn(vec2(p.x*.24+s*5.,7.))*grow;OVER(vec3(.97,.985,1.),up*smoothstep(-2.9,-2.1,d)*(1.-smoothstep(th,th+.7,d))*show)
  }
  // ── wind
  if(wind>.45&&rain<=0.){float a=0.;for(int i=0;i<3;i++){float q=float(i);vec2 g=vec2(p.x*(sl<0.?1.:-1.)+t*(74.+34.*q)+q*37.,p.y+sin(p.x*.085+t*1.1+q*2.1)*2.6+q*5.3);float c1=floor(g.y/11.),r=h11(c1+q*7.+s*5.),X=g.x/74.+r*9.,k=floor(X),x=X-k,y=abs((fract(g.y/11.)-.5)*11.);
      a+=step(h21(vec2(c1,k)+q),.34+.42*wind)*smoothstep(0.,.16,x)*(1.-smoothstep(.30,.86,x))*(1.-smoothstep(.18+.12*(2.-q),.62+.16*(2.-q),y))*(.95-.2*q);}
    OVER(today?mix(vec3(.42,.54,.70),vec3(1.),open):vec3(.95,.98,1.),min(a,1.)*(.50+.40*wind)*mix(1.,.5,word)*pane*show)}
  // ── cold: icy air, then ice growing in from the rim
  if(cold>0.){
    vec3 air=today?vec3(.62,.80,.98):vec3(.50,.76,1.);OVER(air*mix(.7,1.,lum),(.10+.16*cold)*mix(today?1.:.30,1.,open)*pane*show)
    if(uQ>.5){float b=fbm(vec2(p.x*.050*(sl>0.?-1.:1.)+t*(.55+.5*wind),p.y*.15-t*.10)+s*7.);OVER(vec3(.90,.96,1.),smoothstep(.50,.84,b)*(.20+.44*cold)*mix(1.,.35,word)*pane*show)}
    float gr=grow*(.93+.07*sin(t*.55+s*6.3)),reach=mix(1.5,21.,cold)*gr,eB=h.y-p.y,eT=h.y+p.y,eR=h.x-p.x,eL=h.x+p.x,k=4.5;
    vec4 w=vec4(exp(-eB/k),exp(-eT*1.25/k),exp(-eR*.80/k),exp(-eL*1.75/k));float e=-k*log(w.x+w.y+w.z+w.w),n=.62+.76*fbm(p*.10+s*19.);
    w/=w.x+w.y+w.z+w.w;w=w*w;w/=w.x+w.y+w.z+w.w;
    float ice=w.x*rime(vec2(p.x,eB),s)+w.y*rime(vec2(-p.x+31.,eT),s+.37)+w.z*rime(vec2(p.y+57.,eR),s+.61)+w.w*rime(vec2(-p.y+13.,eL),s+.83);
    float cov=1.-e/max(reach*n,.01),a=smoothstep(.02,.40,cov+(ice-.5)*1.05-.10),solid=smoothstep(.35,1.05,cov);
    float al=clamp(a*(.34+.70*ice)+solid*.42,0.,1.)*mix(1.,.38,word*smoothstep(1.,6.,e))*body*show;
    vec3 ic=mix(today?vec3(.42,.62,.86):vec3(.46,.68,.90),vec3(.97,.99,1.),smoothstep(.16,.86,ice*.92+solid*.14))*mix(.74,1.,lum);
    if(!today&&kind>.5)ic=mix(ic,ic*(kind<1.5?vec3(.62,1.,.86):kind<2.5?vec3(1.,.86,.62):kind<3.5?vec3(.86,.78,1.12):vec3(.86,.95,1.05)),.75*(1.-open));   // ice on the shift's side picks up its light
    OVER(ic,al)
    vec2 g=p/3.5+s*31.,id=floor(g);float tw=pow(max(0.,sin(t*(1.1+h21(id)*1.8)+h21(id+9.)*6.283)),18.);vec2 q=(fract(g)-.5-(vec2(h21(id+2.),h21(id+6.))-.5)*.5)*3.5;
    float st=max(1.-smoothstep(.2,.95,length(q)),max(1.-smoothstep(.10,.34,abs(q.x)),1.-smoothstep(.10,.34,abs(q.y)))*(1.-smoothstep(.4,1.9,length(q))));
    acc.rgb+=vec3(.92,.97,1.)*st*tw*step(.62,h21(id+3.))*min(1.,al*1.6)*show;acc.a=max(acc.a,st*tw*al);
    // blown ice
    if(cold>.5&&uQ>.5){float a2=0.;for(int i=0;i<2;i++){float z=float(i);vec2 g2=vec2(p.x*(sl>0.?-1.:1.)+t*(46.+26.*z)+z*11.,p.y-t*(9.+5.*z)+sin(p.x*.16+t*1.7)*1.6)/(7.4+z*2.),i2=floor(g2);vec2 f=(fract(g2)-.5-(vec2(h21(i2+3.),h21(i2+8.))-.5)*.6)*(7.4+z*2.);a2+=step(h21(i2+z*13.),.50*cold)*(1.-smoothstep(.30,.42+.30*z,length(f*vec2(.42,1.))));}
      OVER(today?mix(vec3(.44,.62,.86),vec3(1.),open):vec3(1.),min(a2,1.)*.9*mix(1.,.5,word)*pane*show)}
  }
  // the pane itself: a soft reflection and a bright upper rim, so it still reads as glass
  acc.rgb+=vec3(.9,.96,1.)*(smoothstep(-2.6,-1.7,d)*(1.-smoothstep(-1.7,-.9,d))*(1.-smoothstep(-1.,.2,uv.y))*.34+exp(-pow((uv.x*.8+uv.y*.6-1.9+fract(t*.045+s)*5.2)*2.6,2.))*.07)*pane*open*show*lum;
  acc.rgb+=vec3(.50,.58,.92)*flash*.22*body*show;
  o=vec4(min(acc.rgb,vec3(1.)),clamp(acc.a,0.,1.));
}`;

/* sky, rain, slant, wind, cold, heat, snow, extra, night — see NatureEffects.dayScene */
function parse(text){
  if(!text)return null;const v=String(text).split(',').map(Number);
  return v.length>=9&&v.every(Number.isFinite)?{key:text,a:v.slice(0,4),b:v.slice(4,8),night:v[8]>0}:null;
}
/* Built in the background where the phone allows it: opening the calendar must not wait for this program.
   Returns null while it is being built, false when it is refused, otherwise {p,u}. */
function build(gl,vs,fs){
  const ext=gl.getExtension('KHR_parallel_shader_compile'),p=gl.createProgram(),shaders=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([type,src])=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);return s});
  gl.linkProgram(p);let done=null;
  return ()=>{
    if(done!==null||gl.isContextLost()||ext&&!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))return done;
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.log('board: weather as small objects',shaders.map(s=>gl.getShaderInfoLog(s)).join(' ')||gl.getProgramInfoLog(p));return done=false}
    const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}
    return done={p,u};
  };
}
/* change(ok) is called once: the windows can be drawn, or they never will be. */
function make(gl,P,change){
  const program=build(gl,VS(P),FS),vao=gl.createVertexArray(),quad=gl.createBuffer(),inst=gl.createBuffer(),data=new Float32Array(MAX*FLOATS);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<5;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,FLOATS*4,i*16);gl.vertexAttribDivisor(2+i,1)}
  gl.bindVertexArray(null);
  const tex=gl.createTexture();let pictured=false,pr=null,told=false;
  const look=()=>{if(told||gl.isContextLost())return;pr=program();if(pr===false){told=true;change(false)}else if(pr===null)setTimeout(look,50);else if(pictured){told=true;change(true)}};
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([120,135,150,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const im=new Image();im.decoding='async';im.onload=()=>{try{
    if(gl.isContextLost())return;gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);pictured=true;look()}catch(e){console.log('board weather picture',e&&e.message)}};
  im.src=`${ROOT}images/scene/cells.webp?v=${V}`;
  look();
  return {
    get ready(){return !!pr&&pictured},
    /* items: {x,y,hw,hh,z,half,flip,show,grow,seed,today,wx} */
    draw(common,items,o){
      if(!pr||!pictured)return 0;let n=0;for(const x of items){if(n>=MAX)break;
        data.set([x.x,x.y,x.hw,x.hh, x.z,x.half,x.flip,0, x.show,x.grow,x.seed,(x.today?1:0)+(x.wx.night?2:0)+(x.kind||0)*4, ...x.wx.a, ...x.wx.b],n++*FLOATS)}
      if(!n)return 0;
      common(pr);const f=(k,v)=>{if(pr.u[k]!=null)gl.uniform1f(pr.u[k],v)};f('uDay',o.day);f('uStill',o.still?1:0);f('uWide',o.wide?1:0);f('uMoon',o.moon);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);if(pr.u.uTex!=null)gl.uniform1i(pr.u.uTex,0);
      gl.depthMask(false);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,n*FLOATS));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.depthMask(true);
      return n;
    }
  };
}
root.MyShiftBoardWx={make,parse};
})(typeof window!=='undefined'?window:globalThis);
