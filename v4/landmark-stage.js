/* 所在地地標舞台（v432）
 * 一個常駐的 WebGL 畫布：程序天空（太陽高度決定色溫、雲量決定雲層、風向決定雲流）、
 * 遠景城鎮剪影（大氣透視、夜間窗光）、地標照片（自動去天空、依天氣重新打光、夜間投光、
 * 雨天濕地倒影、熱浪擾動）、前景雨絲／雪、雷暴時雲內閃電。
 * render() 每次重建 DOM 時只是把同一個 canvas 搬進新的 <landmark-stage>，不重建 GL。 */
(() => {
  'use strict';
  if (!window.customElements || customElements.get('landmark-stage')) return;

  const VS = 'attribute vec2 p;varying vec2 screenUV;void main(){screenUV=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 screenUV;
uniform vec2 R;uniform float T,uElev,uCover,uRain,uFog,uFlash,uSnow,uHeat,uWet,uHas,uSeed,uDust;
uniform vec2 uSun,uWind,uTilt,uDrift;uniform vec4 uRect,uCrop;uniform sampler2D uTex,uNoise;
uniform vec3 uMoon;
uniform float uSteps;
// Wrap 3D lattice slices into RG pairs. Hardware filtering interpolates XY.
float volume(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy;
  vec2 pair=texture2D(uNoise,(uv+.5)/256.).rg;
  return mix(pair.r,pair.g,f.z);
}
float field(vec3 p){
  p*=5.6;
  return .53*volume(p)+.265*volume(p*2.09+T*.009)+.136*volume(p*4.23-T*.013)+.069*volume(p*9.1);
}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*n2(p);p=m*p;a*=.5;}return s;}
float fbm3(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){s+=a*n2(p);p=m*p;a*=.5;}return s/.875;}
vec4 tex(vec2 t){vec2 c=uCrop.xy+clamp(t,0.,1.)*uCrop.zw;float k=step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);return texture2D(uTex,c)*k*uHas;}
void main(){
  float asp=R.x/R.y;
  vec2 v=screenUV;
  // Lens beads bend the sample ray before evaluating the scene.
  float specular=0.,shade=0.;
  if(uRain>.05){
    for(int i=0;i<2;i++){
      float size=17.+float(i)*23.;
      vec2 lens=screenUV*vec2(asp,1.)*size;
      float speed=h1(vec2(floor(lens.x),size));
      lens.y+=T*(.09+speed*.8)+sin(T*1.7+speed*16.)*.065;
      vec2 cell=floor(lens);
      float rnd=h1(cell+size);
      vec2 drop=fract(lens)-.5-(vec2(h1(cell),h1(cell+4.))-.5)*.67;
      drop.y*=.77;
      float rad=.042+.096*h1(cell+7.);
      vec2 normal=drop/rad;
      float dist=length(normal);
      float alpha=step(1.-uRain*.47,rnd)*(1.-smoothstep(.73,1.,dist));
      v-=normal*vec2(1./asp,1.)*alpha*.019;
      shade+=alpha*.26*smoothstep(.0,.9,dist);
      specular+=alpha*(.79*exp(-length(normal-vec2(-.23,.42))*9.)+.34*exp(-abs(dist-.72)*12.)*max(0.,-normal.y));
    }
  }
  float day=smoothstep(-6.,8.,uElev),night=1.-smoothstep(-12.,-3.,uElev);
  float gold=smoothstep(-9.,1.,uElev)*(1.-smoothstep(3.,19.,uElev));
  float oc=smoothstep(.5,1.,uCover),storm=max(uRain,oc*.55);
  vec2 tilt=uTilt*.012;
  /* 天空：天頂與地平線兩色依太陽高度與暮光混合 */
  vec3 zen=mix(vec3(.025,.065,.155),vec3(.13,.34,.68),day);
  vec3 hor=mix(vec3(.15,.31,.46),vec3(.60,.75,.89),day);
  hor=mix(hor,vec3(.98,.58,.32),gold*.85);zen=mix(zen,vec3(.20,.21,.42),gold*.55);
  vec3 sky=mix(hor,zen,pow(smoothstep(.12,1.,v.y),.75));
  vec2 sd2=(v-uSun)*vec2(asp,1.);float sd=length(sd2);
  float sunVis=smoothstep(-3.,1.,uElev)*(1.-oc*.92);
  sky+=vec3(1.,.82,.55)*(exp(-sd*5.)*.35+exp(-sd*1.6)*gold*.35)*sunVis;
  vec3 gray=mix(vec3(.045,.05,.068),vec3(.52,.57,.63),day);gray=mix(gray,vec3(.62,.44,.38),gold*.35);
  gray*=1.-uRain*.38;
  sky=mix(sky,gray,oc*.88);
  /* 星星：只在夜晚、被雲遮住 */
  vec2 sp=(v+tilt*.3)*vec2(asp,1.)*70.;vec2 sc=floor(sp);float sr=h1(sc+uSeed);
  vec2 so=fract(sp)-.5-(vec2(h1(sc+3.1),h1(sc+7.7))-.5)*.7;
  float star=step(.975,sr)*smoothstep(.09,0.,length(so))*(.55+.45*sin(T*(1.2+sr*3.)+sr*50.));
  sky+=vec3(.9,.95,1.)*star*night*(1.-oc)*smoothstep(.3,.6,v.y)*1.4;
  // Scattered horizon light and a second, distant ridge behind the town.
  float glow=exp(-abs(v.y-.26)*7.)*(1.-oc);
  sky+=night*glow*vec3(.20,.09,.028);
  // Sun and approximate lunar disc sit BEHIND the cloud volume.
  float disc=1.-smoothstep(.026,.031,sd);
  float aureole=exp(-sd*23.)*.55+exp(-sd*7.)*.24;
  sky+=sunVis*vec3(1.,.78,.4)*aureole;
  sky+=vec3(1.,.72,.38)*exp(-abs(sd2.y)*180.-abs(sd2.x)*8.)*.20*sunVis;
  sky+=sunVis*vec3(1.,.87,.64)*(disc*1.9+.47*exp(-sd*17.));
  vec2 md=(v-uMoon.xy)*vec2(asp,1.);
  float mr=length(md),phase=uMoon.z*6.283185;
  vec3 mn=vec3(md/.033,sqrt(max(0.,1.-dot(md,md)/.001089)));
  float lunar=smoothstep(-.05,.05,dot(mn,vec3(sin(phase),0.,-cos(phase))));
  float moonVis=night*(1.-oc)*smoothstep(.23,.35,uMoon.y);
  sky+=vec3(.56,.72,1.)*moonVis*exp(-mr*9.)*(1.-cos(phase))*.19;
  sky=mix(sky,vec3(.085,.13,.21)+lunar*vec3(.94,.91,.84)*(.75+.35*fbm3(md*120.)),moonVis*(1.-smoothstep(.031,.034,mr)));
  // High ice filaments move independently of the lower cloud deck.
  vec2 uv=vec2((v.x-.5)*asp,v.y-.24);
  vec2 wind=uDrift;
  vec2 veil=uv*vec2(2.5,7.)-wind*.47+uSeed;
  float wisps=smoothstep(.48,.79,fbm(veil+fbm3(veil*.6)*1.8));
  sky=mix(sky,mix(vec3(.27,.38,.56),vec3(1.),day),wisps*(.09+.45*uCover)*(1.-oc));
  vec3 key=mix(vec3(.30,.41,.59),vec3(.96,.94,.92),day);
  key=mix(key,vec3(1.38,.76,.39),gold);
  vec3 shadow=mix(vec3(.066,.103,.179),vec3(.49,.61,.77),day);
  shadow=mix(shadow,vec3(.27,.205,.34),gold*.87);
  shadow*=1.-.52*storm;
  vec3 lamp=normalize(vec3((mix(uSun.x,uMoon.x,night)-v.x)*asp,.34+day*.52,.38));
  float trans=1.;
  vec3 scatter=vec3(0.);
  if(v.y>.205 && uCover>.005){
    float slope=max(.07,uv.y+.10);
    vec3 ray=vec3(uv.x,slope,.75);
    float jitter=.28+h1(floor(gl_FragCoord.xy))*.08;
    for(int i=0;i<12;i++){
      if(float(i)>=uSteps || trans<.028)break;
      float k=(float(i)+.16+jitter)/uSteps;
      vec3 pos=ray*((.42+k*.23)/slope);
      pos.xz+=vec2(uSeed,7.)-wind*1.45+tilt;
      pos.y+=T*.002;
      float mass=field(pos);
      float dens=smoothstep(.73-.51*uCover,.91-.51*uCover,mass-.12*pow(abs(k*2.-1.),3.));
      if(dens<.005)continue;
      float ahead=volume(pos*5.6+lamp*.53);
      float light=clamp(.55+(mass-ahead)*1.65+k*.23-dens*.34,0.,1.);
      vec3 radiance=mix(shadow,key,light*(1.-storm*.67));
      radiance+=vec3(1.,.8,.5)*sunVis*exp(-sd*4.)*(1.-dens)*.58;
      radiance+=vec3(.63,.76,1.)*uFlash*(.4+.55*dens);
      float absorb=1.-exp(-dens*(6.+storm*3.)/uSteps);
      scatter+=trans*absorb*radiance;
      trans*=1.-absorb;
    }
    sky=mix(sky,sky*trans+scatter,smoothstep(.21,.41,v.y));
  }
  // Haze, multiple receding ridges, irregular tree line and warm distant lights.
  sky=mix(sky,gray,uRain*.43*(1.-smoothstep(.24,.66,v.y)));
  float H=.202;
  float x=(v.x-.5)*asp+uSeed;
  vec3 farC=mix(hor,vec3(.045,.105,.18),.40+.33*night);
  vec3 col=sky;
  for(int i=0;i<3;i++){
    float layer=float(i);
    float xx=x+tilt.x*(.2+.28*layer);
    float ridge=.265-layer*.032+.14*(fbm(vec2(xx*(3.+layer*1.8),13.+layer))-.22);
    ridge+=.008*n2(vec2(xx*183.,layer));
    vec3 tone=mix(hor,farC,.38+.3*layer)*(1.-layer*.18);
    tone+=vec3(.82,.44,.25)*gold*exp(-sd*3.)*.32;
    float haze=fbm3(vec2(xx*5.-wind.x*.32,v.y*37.));
    tone=mix(tone,hor,.33*haze);
    col=mix(col,tone,1.-smoothstep(ridge-.002,ridge+.003,v.y));
  }
  float street=x+tilt.x*.8;
  float tree=H+.046*fbm(vec2(street*26.,uSeed))+.012*n2(vec2(street*175.,3.));
  vec2 blocks=vec2(street*92.,v.y*185.);
  float bh=H+.05*pow(h1(vec2(floor(blocks.x),5.)),3.);
  float silhouette=1.-smoothstep(max(tree,bh)-.002,max(tree,bh)+.002,v.y);
  col=mix(col,farC*vec3(.28,.41,.43),silhouette);
  vec2 town=blocks*vec2(1.53,1.);
  float point=length(fract(town)-.5);
  float lights=step(.78,h1(floor(town)))*smoothstep(H-.002,H+.005,v.y)*silhouette;
  col+=vec3(1.,.61,.24)*night*lights*(exp(-point*6.)*2.+.06)*(1.-uFog*.64);
  float depth=clamp((H-v.y)/H,0.,1.);
  vec2 ground=vec2(street*52.,v.y*322.);
  float gravel=fbm3(ground);
  vec3 grd=mix(hor*.43,vec3(.025,.05,.08),depth)*(.56+gravel*.64);
  float ripple=n2(ground+vec2(0.,T*2.4));
  float shine=exp(-abs(v.x-uSun.x)*13.)*gold;
  grd+=vec3(1.,.56,.22)*shine*(.04+.41*uWet)*ripple;
  grd+=uWet*(.14+.47*ripple)*mix(hor,sky,.3)*(1.-depth*.55);
  grd+=vec3(1.,.51,.19)*night*uWet*pow(n2(vec2(street*59.+ripple*.4,2.)),7.)*(.38+ripple);
  col=mix(col,grd,1.-smoothstep(H-.003,H+.002,v.y));
  /* 地標 */
  vec2 tp=(v-uRect.xy-tilt*.55)/uRect.zw;
  tp.x+=sin(tp.y*70.+T*9.)*.0018*uHeat*(1.-tp.y);
  vec4 tx=tex(tp);
  float left=smoothstep(0.,.17,tp.x);
  float footing=smoothstep(-.015,.105,tp.y+.022*(gravel-.5));
  float soft=left*(1.-smoothstep(.94,1.,tp.x))*footing;
  tx*=soft;
  vec3 lc=mix(vec3(.43,.5,.65),vec3(1.02,1.,.97),day);
  lc=mix(lc,vec3(1.12,.82,.62),gold*.75);
  lc=mix(lc,lc*vec3(.80,.85,.92),oc*.85);
  float lum=dot(tx.rgb,vec3(.299,.587,.114));
  vec3 b=mix(tx.rgb,vec3(lum),.3*oc+.25*uRain);
  b=mix(vec3(.5),b,1.-.12*oc);
  vec3 bc=b*lc;
  float up=pow(clamp(1.-tp.y,0.,1.),2.)*night;
  bc+=tx.rgb*vec3(1.,.64,.34)*(up*.89+night*.075);
  bc*=1.-night*.18*smoothstep(.45,1.,tp.y);
  // Albedo-preserving pools of warm uplight at the base of the facade.
  float beam=exp(-abs(fract(tp.x*3.2)-.5)*5.)*exp(-max(tp.y,0.)*4.);
  bc+=tx.rgb*vec3(1.,.58,.18)*beam*night*1.6;
  float above=tex(tp+vec2(0.,.016)).a;
  float edge=clamp(tx.a-above,0.,1.);
  bc+=(hor*.17+vec3(.8,.85,1.)*uFlash)*edge*(.5+day*.3);
  bc+=vec3(.55,.6,.78)*uFlash*.22*tx.rgb;
  bc=mix(bc,farC*.9+hor*.1,clamp(.05+uFog*.5+uRain*.18,0.,.8));
  /* 接地陰影 */
  float cx=(tp.x-.55)/.5;float cont=exp(-pow(abs(v.y-uRect.y+.01)/.022,2.))*max(0.,1.-cx*cx)*(.3+.25*day);
  col*=1.-cont*.6*uHas*(1.-tx.a);
  /* 濕地倒影 */
  if(uWet>0. && uHas>.5 && v.y<uRect.y){
    float dy=uRect.y-v.y;
    vec2 rp=vec2(tp.x+sin(v.y*260.+T*5.)*.006*uWet+n2(vec2(v.x*60.,v.y*90.-T*2.))*.01*uWet,dy/uRect.w+.04+(ripple-.5)*.045);
    vec4 rx=tex(rp);
    vec3 rc=rx.rgb*lc*(.55+.45*night)+rx.rgb*vec3(1.,.64,.34)*night*.4;
    col=mix(col,rc*(.72+.38*ripple),rx.a*uWet*.94*(1.-smoothstep(0.,.62,rp.y)));
    col+=vec3(.6,.7,.85)*uWet*.05*n2(vec2(v.x*120.,v.y*14.+T*3.))*day;
  }
  // Broken contact shadow and a band of stones on the near edge of the site.
  float apron=uHas*(1.-smoothstep(.44,.61,abs(tp.x-.5)));
  float baseY=uRect.y-.013+.007*gravel;
  float stone=apron*(1.-smoothstep(.003,.014,abs(v.y-baseY)));
  col=mix(col,farC*(.33+.32*gravel),stone*.91);
  col=mix(col,bc,tx.a);
  /* 霧：貼地較濃 */
  vec3 fogC=mix(vec3(.08,.09,.12),vec3(.74,.78,.82),max(day,gold*.6));
  float fz=uFog*(.18+.55*(1.-smoothstep(0.,.55,v.y)))*(.75+.25*n2(vec2(v.x*3.-T*.05,v.y*4.)));
  col=mix(col,fogC,clamp(fz,0.,.9));
  // Two banks of backlit foreground blades bend around their roots.
  if(v.y<.27 && abs(v.x-.5)>.27){
    float edgeX=min(v.x,1.-v.x);
    for(int i=0;i<2;i++){
      float layer=float(i);
      float anchor=.115-layer*.069;
      float altitude=v.y-anchor;
      float gust=sin(T*1.07+edgeX*14.+layer)+.43*sin(T*1.8+layer);
      float sway=(uWind.x*3.2+gust*(.045+length(uWind)*3.))*pow(max(0.,altitude)*6.,2.);
      float strand=(edgeX*asp+sway*.115*sign(v.x-.5)+altitude*.18)*155.;
      float random=h1(vec2(floor(strand),layer));
      float height=(.04+random*.116)*(1.-smoothstep(.0,.19,edgeX));
      float leaf=1.-smoothstep(.025,.20+.09*layer,abs(fract(strand)-.5)+altitude*.75);
      leaf*=smoothstep(-.04,.0,altitude)*(1.-smoothstep(height-.024,height,altitude));
      vec3 herb=mix(vec3(.015,.04,.056),vec3(.10,.18,.09),day)*(.6+random*.65);
      herb+=vec3(.64,.32,.08)*gold*max(0.,altitude)*4.;
      col=mix(col,herb,leaf*.85);
    }
  }
  /* 雨絲：三層景深，依風向傾斜 */
  float rain=0.;
  float slant=clamp(uWind.x*24.,-.39,.39);
  for(int i=0;i<3;i++){
    float fi=float(i),s=1.+fi*.9;
    vec2 rp=vec2((v.x+tilt.x*(.2+fi*.3))*asp+v.y*slant,v.y);
    rp.x*=43.*s;
    float colSeed=h1(vec2(floor(rp.x),fi));
    rp.y*=9.+fi*5.;
    rp.y+=T*(11.+fi*2.)*(.68+colSeed*.49)+colSeed*17.;
    vec2 cl=floor(rp),fr=fract(rp);
    float rn=h1(cl+fi*13.);
    float lx=abs(fr.x-(.15+.7*rn));
    float on=step(1.-uRain*(.32+.16*fi),h1(cl+fi*7.3+.5));
    float len=.12+.32*h1(cl+19.);
    rain+=on*(1.-smoothstep(.015,.077+fi*.032,lx))*(1.-smoothstep(.0,len,abs(fr.y-.5)))*(.34-fi*.064);
  }
  if(v.y<H && uWet>.01){
    vec2 slab=vec2(v.x*asp*24.,v.y*80.);
    vec2 c=floor(slab);
    float age=fract(T*2.7+h1(c));
    float distanceToDrop=length(fract(slab)-.5);
    float ring=1.-smoothstep(.01,.09,abs(distanceToDrop-age*.47));
    col+=uWet*ring*step(.64,h1(c+3.))*(1.-age)*.21;
  }
  vec3 rcol=mix(vec3(.40,.44,.52),vec3(.86,.9,.96),max(day,.25))+uFlash*.6;
  col+=rcol*rain*(.55+.45*uRain);
  /* 雪／冰雹 */
  float snow=0.;
  for(int i=0;i<2;i++){
    float fi=float(i);vec2 p=vec2(v.x*asp,v.y)*(9.+fi*7.);p.y+=T*(.55+fi*.35);p.x+=sin(T*.7+p.y*1.3+fi)*.35;
    vec2 cl=floor(p),fr=fract(p)-.5;float rn=h1(cl+fi*5.);
    snow+=step(.55,rn)*smoothstep(.13-fi*.03,0.,length(fr-(vec2(h1(cl+2.),h1(cl+9.))-.5)*.6));
  }
  col+=vec3(.95)*snow*uSnow*.9;
  /* 熱浪：地平線附近的亮紗 */
  col+=vec3(1.,.8,.55)*uHeat*.08*(1.-smoothstep(.1,.5,v.y))*day;
  /* 揚塵／強風：低空沙紗 */
  col=mix(col,mix(gray,hor,.5),uDust*.12*n2(vec2(v.x*4.-T*.6,v.y*3.)));
  col+=(h1(gl_FragCoord.xy+fract(T))-.5)/220.;
  col=col*(1.-shade)+specular;
  float a=1.;
  gl_FragColor=vec4(col*a,a);
}`;

  const st = { canvas:null, gl:null, prog:null, u:{}, host:null, raf:0, last:0, slow:0, start:performance.now(),
    images:new Map(), current:null, tex:null, flash:0, flashAt:0, nextFlash:0, tilt:{x:0,y:0,tx:0,ty:0,dx:0,dy:0,panX:0,panY:0}, visible:true, dead:false };

  function compile(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  }
  function initGL() {
    if (st.gl || st.dead) return !!st.gl;
    st.canvas = document.createElement('canvas');
    st.canvas.className = 'ls-canvas';
    st.canvas.setAttribute('aria-hidden', 'true');
    const gl = st.canvas.getContext('webgl', { premultipliedAlpha:true, alpha:true, antialias:false, depth:false, stencil:false, powerPreference:'low-power' });
    if (!gl) { st.dead = true; return false; }
    try {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS));
      gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link');
      gl.useProgram(p);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['R','T','uElev','uCover','uRain','uFog','uFlash','uSnow','uHeat','uWet','uHas','uSeed','uDust','uSun','uWind','uTilt','uDrift','uRect','uCrop','uTex','uNoise','uMoon','uSteps']) st.u[n] = gl.getUniformLocation(p, n);
      const pixels=new Uint8Array(256*256*4);
      let seed=7331;
      for(let i=0;i<65536;i++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        pixels[i*4]=seed>>>24;
        pixels[i*4+3]=255;
      }
      for(let y=0;y<256;y++)for(let x=0;x<256;x++)
        pixels[(y*256+x)*4+1]=pixels[(((y+17)&255)*256+((x+37)&255))*4];
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.uniform1i(st.u.uNoise,1);
      gl.activeTexture(gl.TEXTURE0);
      st.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, st.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR],[gl.TEXTURE_MAG_FILTER, gl.LINEAR],[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      gl.uniform1i(st.u.uTex, 0);
      st.prog = p; st.gl = gl;
      st.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.gl = null; st.current = null; cancelAnimationFrame(st.raf); st.raf = 0; });
      st.canvas.addEventListener('webglcontextrestored', () => { st.canvas.remove(); st.canvas = null; st.images.forEach(i => i.uploaded = false); if (st.host) { const h = st.host; st.host = null; attach(h); } });
    } catch (e) { console.warn('[landmark-stage]', e); st.dead = true; st.gl = null; return false; }
    return true;
  }

  /* 去天空：從上緣向下做洪水填充，顏色接近上緣、且與鄰點連續的像素視為天空。
     找不到天空或吃掉太多時，改用柔邊遮罩（照片當窗景）。 */
  function cutout(img, alphaReady) {
    const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(2, Math.round(img.naturalWidth * scale)), h = Math.max(2, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(img, 0, 0, w, h);
    let data;
    try { data = x.getImageData(0, 0, w, h); } catch { return null; }
    const px = data.data, n = w * h;
    let mode = 'alpha';
    if (!alphaReady) {
      const sky = new Uint8Array(n), queue = new Int32Array(n);
      let head = 0, tail = 0, r0 = 0, g0 = 0, b0 = 0;
      for (let i = 0; i < w; i++) { r0 += px[i*4]; g0 += px[i*4+1]; b0 += px[i*4+2]; }
      r0 /= w; g0 /= w; b0 /= w;
      const lum0 = .3*r0 + .59*g0 + .11*b0;
      const near = (i, r, g, b) => { const dr = px[i]-r, dg = px[i+1]-g, db = px[i+2]-b; return dr*dr + dg*dg + db*db; };
      for (let i = 0; i < w; i++) if (near(i*4, r0, g0, b0) < 4200) { sky[i] = 1; queue[tail++] = i; }
      while (head < tail) {
        const i = queue[head++], xx = i % w, yy = (i / w) | 0, o = i*4;
        const nb = [xx > 0 ? i-1 : -1, xx < w-1 ? i+1 : -1, yy < h-1 ? i+w : -1, yy > 0 ? i-w : -1];
        for (const j of nb) {
          if (j < 0 || sky[j]) continue;
          const k = j*4, l = .3*px[k] + .59*px[k+1] + .11*px[k+2];
          if (near(k, px[o], px[o+1], px[o+2]) < 260 && near(k, r0, g0, b0) < 6400 && l > lum0 * .55) { sky[j] = 1; queue[tail++] = j; }
        }
      }
      const ratio = tail / n;
      if (ratio > .05 && ratio < .72) {
        // 羽化：3×3 平均兩次，邊緣不鋸齒
        let a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = sky[i] ? 0 : 1;
        for (let pass = 0; pass < 2; pass++) {
          const o = new Float32Array(n);
          for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
            let s = 0, c2 = 0;
            for (let dy = -1; dy <= 1; dy++) { const y2 = yy+dy; if (y2 < 0 || y2 >= h) continue; for (let dx = -1; dx <= 1; dx++) { const x2 = xx+dx; if (x2 < 0 || x2 >= w) continue; s += a[y2*w+x2]; c2++; } }
            o[yy*w+xx] = s / c2;
          }
          a = o;
        }
        for (let i = 0; i < n; i++) px[i*4+3] = Math.round(255 * Math.min(1, Math.max(0, (a[i] - .25) / .6)));
        mode = 'cut';
      } else {
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const fx = Math.min(1, xx / (w*.32)), fy = Math.min(1, yy / (h*.38)), fr = Math.min(1, (w-1-xx) / (w*.06));
          px[(yy*w+xx)*4+3] = Math.round(255 * Math.min(fx*fx*(3-2*fx), fy*fy*(3-2*fy), fr));
        }
        mode = 'window';
      }
    }
    // 不透明區的外框：讓地標底部貼齊地面
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (px[(yy*w+xx)*4+3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    if (x1 <= x0 || y1 <= y0) return null;
    x.putImageData(data, 0, 0);
    return { canvas:c, w, h, mode, box:{ x:x0/w, y:y0/h, w:(x1-x0+1)/w, h:(y1-y0+1)/h } };
  }

  function loadImage(src, alphaReady) {
    if (st.images.has(src)) return st.images.get(src);
    const entry = { src, ready:false, failed:false, uploaded:false };
    // Keep a bounded working set of decoded, full colour canvases when travelling.
    if(st.images.size>=5)st.images.delete(st.images.keys().next().value);
    st.images.set(src, entry);
    const img = new Image();
    if (/^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const run = () => {
        let r;
        try { r=cutout(img,alphaReady); } catch { r=null; }
        if (!r) { entry.failed = true; fallbackImg(src); return; }
        Object.assign(entry, r, { ready:true });
        if (st.host && st.host.dataset.img === src) { st.host.classList.add('ls-ready'); schedule(); }
      };
      (window.requestIdleCallback || (f => setTimeout(f, 30)))(run, { timeout:900 });
    };
    img.onerror = () => { entry.failed = true; fallbackImg(src); };
    img.src = src;
    return entry;
  }
  function fallbackImg(src) { if (st.host?.dataset.img===src) st.host.classList.add('ls-noimg'); }

  function upload(entry) {
    const gl = st.gl;
    gl.bindTexture(gl.TEXTURE_2D, st.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, entry.canvas);
    st.images.forEach(i => i.uploaded = false);
    entry.uploaded = true; st.current = entry;
  }

  const MODE = {
    clear:{rain:0,cover:-.25}, cloud:{cover:.72}, drizzle:{rain:.28,cover:.86}, rain:{rain:.58,cover:.92}, heavy:{rain:.88,cover:1},
    storm:{rain:.78,cover:1,flash:1}, typhoon:{rain:1,cover:1,flash:.5,dust:.8}, hail:{rain:.5,cover:1,snow:.6,flash:.4},
    snow:{snow:1,cover:.9}, wind:{dust:1,cover:.55}, fog:{fog:.85,cover:.8}, heat:{heat:1,cover:-.2}, cold:{cover:.6}, earthquake:{}
  };
  function weatherFromCode(code) {
    code = Number(code);
    if (code >= 95) return 'storm';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 71 && code <= 77 || code === 85 || code === 86) return 'snow';
    if (code === 65 || code === 82 || code === 67) return 'heavy';
    if (code >= 61 && code <= 64 || code === 80 || code === 81 || code === 66) return 'rain';
    if (code >= 51 && code <= 57) return 'drizzle';
    return '';
  }

  function params(el) {
    const preview=el.preview;
    const d = preview?{...el.dataset,...preview}:el.dataset, now = preview?.at ?? Date.now();
    let mode = '';
    try { const m = window.WxFx && WxFx.getMode && WxFx.getMode(); if (m && m !== 'none') mode = m; } catch {}
    if (!mode || mode === 'cloud' || mode === 'clear') mode = weatherFromCode(d.code) || mode;
    if(preview)mode=weatherFromCode(preview.code)||'clear';
    const m = MODE[mode] || {};
    let cover = Math.max(0, Math.min(1, (Number(d.cover) || 0) / 100));
    if (preview?preview.cover===null:!el.hasAttribute('data-observed')) {
      cover=m.cover>0?m.cover:({1:.2,2:.5,3:.92}[d.code]??cover);
    }
    const lat = parseFloat(d.lat), lon = parseFloat(d.lon);
    let sun = null;
    try { if (Number.isFinite(lat) && Number.isFinite(lon) && window.NatureEffects) sun = NatureEffects.solarPosition(now, lat, lon); } catch {}
    if (!sun) { const h = new Date().getHours() + new Date().getMinutes()/60; sun = { elevation: 60*Math.sin((h-6)/12*Math.PI), hourAngle:(h-12)/6 }; }
    const demo=el.dataset.demo;
    if(demo && demo!=='live'){
      const [elevation,hourAngle,amount,weather]={
        day:[36,-.48,.49,'cloud'],gold:[4,1.25,.43,'cloud'],rain:[14,.4,.98,'heavy'],night:[-35,2.9,.22,'clear']
      }[demo];
      sun={elevation,hourAngle};cover=amount;mode=weather;
    }
    const wx=MODE[mode]||{};
    const wind = demo==='rain'?26:Math.min(90, Math.max(0,Number(d.wind) || 0)), bear = (Number(d.bearing) || 0) * Math.PI / 180;
    const speed = wind * .00085;
    return { mode, cover, rain:wx.rain||0, fog:Math.max(wx.fog||0, (Number(d.hum)||0) > 96 && cover > .85 ? .25 : 0), snow:wx.snow||0, heat:wx.heat||0, dust:Math.max(wx.dust||0, wind > 45 ? .5 : 0),
      flash:wx.flash||0, elev:sun.elevation, angle:sun.hourAngle||0, sunX:.5+Math.sin(sun.hourAngle||0)*.36, sunY:.30+Math.max(0,sun.elevation)/90*.53,
      windX:-Math.sin(bear)*speed, windY:-Math.cos(bear)*speed*.35, seed:(Number(d.seed)||0)%97 };
  }

  function place(entry, W, H) {
    if (!entry || !entry.ready) return [0,0,1,1];
    const box = entry.box, A = (entry.w*box.w) / (entry.h*box.h), S = W / H;
    if (entry.mode === 'window') {
      const w = Math.min(.8, .9*A/S), h = w*S/A;
      return [1-w, .12, w, Math.min(.98, h)];
    }
    let h = .55, w = h*A/S;
    const limit=st.host.dataset.demo ? .94 : .65;
    if (w > limit) { w = limit; h = w*S/A; }
    return [1 - w + .045, .125, w, h];
  }

  // Integrate wind velocity. Changing the hourly wind must not teleport clouds.
  const drift={x:0,y:0,time:0};
  function sampleSky(el,t,reduce){
    const target=params(el);
    // Frame low light in the gap between the text and the architecture.
    if(!el.dataset.demo && el.dataset.img){
      target.sunX=.36+Math.sin(target.angle)*.055;
      target.sunY=.39+Math.max(0,target.elev)/90*.37;
    }
    if(el.dataset.demo==='gold'){target.sunX=.16;target.sunY=.43}
    const dt=Math.min(.12,Math.max(0,(t-drift.time)/1000));
    drift.time=t;
    if(!reduce){
      drift.x+=target.windX*dt;
      drift.y+=target.windY*dt;
    }
    if(!el.light || reduce || el.lightKey!==el.dataset.key){
      el.light={...target};el.lightKey=el.dataset.key;
    }else{
      const mix=1-Math.exp(-dt*4.7);
      for(const k of ['elev','sunX','sunY','cover','rain','fog','snow','heat','dust']){
        el.light[k]+=(target[k]-el.light[k])*mix;
        if(Math.abs(el.light[k]-target[k])<.001)el.light[k]=target[k];
        target[k]=el.light[k];
      }
    }
    return target;
  }
  function frame(t) {
    st.raf = 0;
    const el = st.host, gl = st.gl;
    if (!el || !gl || !st.visible || document.hidden || !panorama && window.MyShiftCovered && window.MyShiftCovered()) return;
    const cw = st.canvas.clientWidth, ch = st.canvas.clientHeight;
    if (!cw || !ch) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const low=st.slow>40||el.dataset.q==='low'||document.body.dataset.fxQuality==='subtle';
    const dpr=Math.min(devicePixelRatio||1,low?1:1.65,Math.sqrt((low?215000:480000)/(cw*ch)));
    const W = Math.round(cw*dpr), H = Math.round(ch*dpr);
    if (st.canvas.width !== W || st.canvas.height !== H) { st.canvas.width = W; st.canvas.height = H; }
    gl.viewport(0, 0, W, H);
    const p = sampleSky(el,t,reduce), time = reduce ? 30 : (t - st.start) / 1000;
    const entry = el.dataset.img ? st.images.get(el.dataset.img) : null;
    if (entry && entry.ready && st.current !== entry) upload(entry);
    const has = entry && entry.ready && st.current === entry;
    // 閃電：兩次閃爍後衰減
    if (p.flash && !reduce) {
      if (t > st.nextFlash) { st.flashAt = t; st.nextFlash = t + (3200 + Math.random()*8000) / p.flash; }
      const k = (t - st.flashAt) / 1000;
      st.flash = k < .07 ? 1 : k < .13 ? .25 : k < .22 ? .85 : k < 1.2 ? Math.exp(-(k-.22)*7)*.85 : 0;
    } else st.flash = 0;
    if(reduce){st.tilt.tx=0;st.tilt.ty=0;}
    st.tilt.x += (st.tilt.tx - st.tilt.x) * .06; st.tilt.y += (st.tilt.ty - st.tilt.y) * .06;
    const u = st.u, r = place(entry, W, H), b = entry && entry.box ? entry.box : {x:0,y:0,w:1,h:1};
    if(el.dataset.demo && has){r[0]=.5-r[2]*.5;r[1]=.172;}

    const phase=el.dataset.demo==='night' ? .43 : (window.NatureEffects?.moonPhase(el.preview?.at??Date.now())??.5);
    const angle=p.angle-phase*2*Math.PI;
    gl.uniform3f(u.uMoon,el.dataset.demo ? .5+.33*Math.sin(angle):.39+.06*Math.sin(angle),.24+.48*Math.cos(angle),phase);
    gl.uniform1f(u.uSteps,low?5:10);
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, time);
    gl.uniform1f(u.uElev, p.elev); gl.uniform1f(u.uCover, p.cover); gl.uniform1f(u.uRain, p.rain); gl.uniform1f(u.uFog, p.fog);
    gl.uniform1f(u.uFlash, st.flash); gl.uniform1f(u.uSnow, p.snow); gl.uniform1f(u.uHeat, p.heat); gl.uniform1f(u.uWet, Math.min(1, p.rain*1.3));
    gl.uniform1f(u.uHas, has ? 1 : 0); gl.uniform1f(u.uSeed, p.seed); gl.uniform1f(u.uDust, p.dust);
    st.tilt.panX+=(st.tilt.dx-st.tilt.panX)*.14;
    st.tilt.panY+=(st.tilt.dy-st.tilt.panY)*.14;
    gl.uniform2f(u.uDrift,drift.x,drift.y);
    gl.uniform2f(u.uSun, p.sunX, p.sunY); gl.uniform2f(u.uWind, p.windX, p.windY); gl.uniform2f(u.uTilt, reduce?0:st.tilt.x+st.tilt.panX*2.6, reduce?0:st.tilt.y+st.tilt.panY*1.8);
    gl.uniform4f(u.uRect, r[0], r[1], r[2], r[3]);
    gl.uniform4f(u.uCrop, b.x, 1 - b.y - b.h, b.w, b.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if(el.dataset.mode!==(p.mode||'calm'))el.dataset.mode=p.mode||'calm';
    clearTimeout(st.wake);
    if (!reduce) schedule(); else st.wake=setTimeout(schedule,4000);
  }
  function schedule() {
    if (st.raf || !st.host) return;
    st.raf = requestAnimationFrame(t => {
      // 30fps 上限：省電，雲與雨在這個速度下已經連續
      if (t - st.last < 31) { st.raf = 0; schedule(); return; }
      const gap=t-st.last;
      if(gap<320)st.slow=Math.min(60,Math.max(0,st.slow+(gap>54?2:gap<39?-.3:0)));
      st.last = t; frame(t);
    });
  }

  // One renderer is shared between the header and the modal. Never duplicate
  // the GL context or write simulated conditions back into the weather model.
  let panorama=null;
  function openPanorama(source){
    if(panorama || !source || !st.gl || !window.HTMLDialogElement?.prototype.showModal)return;
    const zh=document.documentElement.lang!=='id';
    const dlg=document.createElement('dialog');
    dlg.className='ls-viewer';
    dlg.setAttribute('aria-label',zh?'全景模擬':'Simulasi panorama');
    const stage=document.createElement('landmark-stage');
    Object.assign(stage.dataset,source.dataset,{demo:'live'});
    stage.className='ls-wide';
    // Camera movement only. It never alters the location or time.
    let drag=null;
    stage.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      drag={x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove',e=>{
      if(!drag||!e.isPrimary)return;
      st.tilt.dx=Math.max(-1,Math.min(1,(e.clientX-drag.x)/110));
      st.tilt.dy=Math.max(-1,Math.min(1,(drag.y-e.clientY)/140));
    });
    function resetView(){drag=null;st.tilt.dx=0;st.tilt.dy=0;}
    stage.addEventListener('lostpointercapture',resetView);
    const header=document.createElement('header');
    const title=document.createElement('strong');
    title.textContent=source.querySelector('.ls-place')?.textContent||'';
    const close=document.createElement('button');
    close.type='button';close.textContent='×';close.setAttribute('aria-label',zh?'關閉':'Tutup');
    close.addEventListener('click',()=>dlg.close());
    header.append(title,close);
    const footer=document.createElement('footer');
    const note=document.createElement('p');note.setAttribute('role','status');
    const strip=document.createElement('div');
    const options=['live','day','gold','rain','night'];
    const labels=zh?['當下','晴雲','夕照','大雨','月夜']:['Kini','Siang','Senja','Hujan','Malam'];
    function select(mode){
      stage.dataset.demo=mode;
      for(const item of strip.children)item.setAttribute('aria-pressed',String(item.dataset.value===mode));
      note.textContent=mode==='live'?(source.hasAttribute('data-observed')?(zh?'依所在地天氣模擬':'Simulasi cuaca lokal'):(zh?'依時間模擬 · 等候天氣資料':'Simulasi waktu · menunggu cuaca')):(zh?'情境預覽 · 非即時天氣':'Pratinjau · bukan cuaca aktual');
      schedule();
    }
    options.forEach((mode,i)=>{
      const button=document.createElement('button');
      button.type='button';button.dataset.value=mode;button.textContent=labels[i];
      button.onclick=()=>select(mode);strip.append(button);
    });
    footer.append(note,strip);
    dlg.append(stage,header,footer);
    panorama=dlg;
    dlg.addEventListener('close',()=>{
      resetView();panorama=null;dlg.remove();
      document.dispatchEvent(new Event('myshift:panorama-end'));
      const target=document.querySelector('landmark-stage.local-sky');
      if(target)attach(target);
    },{once:true});
    document.body.append(dlg);dlg.showModal();select('live');
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest?.('.ls-expand');
    if(trigger)openPanorama(trigger.closest('landmark-stage'));
    if(event.target.closest?.('.open-landscape'))openPanorama(document.querySelector('landmark-stage.local-sky'));
  });

  if(window.ResizeObserver)st.resizer=new ResizeObserver(schedule);
  else addEventListener('resize',schedule);
  if(window.ResizeObserver)st.captionObserver=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const host=target.closest('landmark-stage');
      if(host && host.isConnected)host.style.setProperty('--caption-size',target.offsetHeight+'px');
    }
  });
  let io = null;
  let lastLight=null;
  function attach(el) {
    if(panorama && !panorama.contains(el)){
      const shown=panorama.querySelector('.ls-wide');
      if(shown && el.dataset.key===shown.dataset.key){
        for(const key of ['cover','wind','bearing','hum','code','observed']){
          if(el.dataset[key]===undefined)delete shown.dataset[key];else shown.dataset[key]=el.dataset[key];
        }
      }
      return;
    }
    st.visible=true;
    st.host = el;
    if(!el.dataset.demo && lastLight?.key===el.dataset.key && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      el.light={...lastLight.values};el.lightKey=el.dataset.key;
    }
    if (!initGL()) {
      document.documentElement.classList.remove('has-landscape');
      el.classList.add('ls-nogl');
      const fallback=el.querySelector('.ls-fallback');
      if(fallback && el.dataset.img && el.dataset.cut==='alpha'){
        const photo=new Image();
        photo.alt='';photo.src=el.dataset.img;fallback.replaceChildren(photo);
      }
      return;
    }
    el.prepend(st.canvas);
    const caption=el.querySelector('.sky-caption');
    if(caption && st.captionObserver){
      st.captionObserver.disconnect();
      st.captionObserver.observe(caption);
    }
    const trigger=el.querySelector('.ls-expand');if(trigger)trigger.hidden=!window.HTMLDialogElement?.prototype.showModal;
    document.documentElement.classList.toggle('has-landscape',!!window.HTMLDialogElement?.prototype.showModal);
    if (el.dataset.img) { const e = loadImage(el.dataset.img, el.dataset.cut === 'alpha'); if (e.ready) el.classList.add('ls-ready'); if (e.failed) el.classList.add('ls-noimg'); }
    if (!io) io = new IntersectionObserver(es => { for (const e of es) if (e.target === st.host) { st.visible = e.isIntersecting; document.documentElement.classList.toggle('sky-in-frame',st.visible && e.target.classList.contains('local-sky')); schedule(); } });
    io.disconnect(); io.observe(el);
    st.resizer?.disconnect();st.resizer?.observe(el);
    schedule();
  }
  function detach(el) {
    if (st.host !== el) return;
    document.documentElement.classList.remove('sky-in-frame');
    if(el.light&&!el.dataset.demo&&!el.preview)lastLight={key:el.dataset.key,values:el.light};
    io?.disconnect();st.resizer?.disconnect(); st.host = null; clearTimeout(st.wake);
    cancelAnimationFrame(st.raf); st.raf = 0;
  }
  document.addEventListener('myshift:panorama-end',schedule);
  window.addEventListener('myshift:scrub',schedule);
  // Only the low cost camera target is updated on pointer movement.
  document.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!st.host||!st.host.contains(event.target)||panorama)return;
    const r=st.host.getBoundingClientRect();
    st.tilt.tx=(event.clientX-r.left)/r.width*2-1;
    st.tilt.ty=(event.clientY-r.top)/r.height*2-1;
  },{passive:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });

  // 視差：手機傾斜時，遠景、雲、地標以不同深度微移
  addEventListener('deviceorientation', e => {
    if (e.gamma == null) return;
    st.tilt.tx = Math.max(-1, Math.min(1, e.gamma / 30));
    st.tilt.ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 30));
  }, { passive:true });

  class LandmarkStage extends HTMLElement {
    connectedCallback() { attach(this); }
    connectedMoveCallback() { attach(this); }
    disconnectedCallback() { detach(this); }
    setSite(site) {
      const wide=panorama?.querySelector('.ls-wide');
      if(wide && wide!==this && this.dataset.key===wide.dataset.key)wide.setSite(site);
      const img = site && site.image || '';
      if (img === (this.dataset.img || '')) return;
      if (img) { this.dataset.img = img; this.dataset.cut = site.cut || 'auto'; } else { delete this.dataset.img; }
      this.classList.remove('ls-ready', 'ls-noimg');
      if (st.host === this && img) { const e = loadImage(img, this.dataset.cut === 'alpha'); if (e.ready) this.classList.add('ls-ready'); }
    }
  }
  customElements.define('landmark-stage', LandmarkStage);
  window.LandmarkStage = { _state:() => ({ gl:!!st.gl, host:!!st.host, image:st.current && st.current.src, mode:st.current && st.current.mode, flash:st.flash }) };
})();
