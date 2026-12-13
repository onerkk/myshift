/* 所在地地標舞台（v432）
 * 一個常駐的 WebGL 畫布：程序天空（太陽高度決定色溫、雲量決定雲層、風向決定雲流）、
 * 遠景城鎮剪影（大氣透視、夜間窗光）、地標照片（自動去天空、依天氣重新打光、夜間投光、
 * 雨天濕地倒影、熱浪擾動）、前景雨絲／雪、雷暴時雲內閃電。
 * render() 每次重建 DOM 時只是把同一個 canvas 搬進新的 <landmark-stage>，不重建 GL。 */
(() => {
  'use strict';
  if (!window.customElements || customElements.get('landmark-stage')) return;

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform vec2 R;uniform float T,uElev,uCover,uRain,uFog,uFlash,uSnow,uHeat,uWet,uHas,uSeed,uDust;
uniform vec2 uSun,uWind,uTilt;uniform vec4 uRect,uCrop;uniform sampler2D uTex;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*n2(p);p=m*p;a*=.5;}return s;}
float fbm3(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){s+=a*n2(p);p=m*p;a*=.5;}return s/.875;}
vec4 tex(vec2 t){vec2 c=uCrop.xy+clamp(t,0.,1.)*uCrop.zw;float k=step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);return texture2D(uTex,c)*k*uHas;}
void main(){
  float asp=R.x/R.y;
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
  /* 雲：兩層透視雲，沿風向漂移、朝太陽一側自陰影 */
  float persp=1./(max(v.y,.16)*1.15+.32);
  vec2 q=vec2((v.x-.5)*asp*persp,persp*1.7)+tilt;
  float thr=mix(.74,.20,uCover);
  vec2 sdir=normalize(vec2(uSun.x-.5,max(.05,uSun.y))+1e-4)*.13;
  vec2 q1=q*1.35+uWind*T+uSeed;
  q1+=.4*vec2(fbm3(q1+T*.018),fbm3(q1+5.2-T*.014));
  float d1=fbm(q1),c1=smoothstep(thr,thr+.26,d1);
  float occ=smoothstep(thr-.04,thr+.34,fbm(q1+sdir));
  float light=1.-occ*(.55+.25*day);
  vec3 lit=mix(vec3(.50,.55,.63),vec3(1.,.985,.96),light);
  lit=mix(lit,lit*vec3(1.25,.72,.50),gold*(.4+.6*light));
  lit*=mix(1.,.42,storm*smoothstep(.2,1.,c1));
  vec3 nightCloud=vec3(.124,.186,.29)+vec3(.16,.09,.04)*(1.-smoothstep(.1,.75,v.y))*(.5+.5*oc);
  lit=mix(nightCloud*(.55+.75*light),lit*mix(.32,1.,day),max(day,gold*.7));
  float rim=c1*(1.-smoothstep(.15,.6,c1))*exp(-sd*3.5)*sunVis;
  lit+=vec3(1.,.9,.72)*rim*1.3;
  lit+=vec3(.70,.76,1.)*uFlash*(.35+.9*smoothstep(thr-.1,thr+.4,d1))*1.6;
  sky=mix(sky,lit,c1*.95);
  vec2 q2=q*.62+uWind*T*.55+vec2(11.,3.)+uSeed;
  float c2=smoothstep(thr+.06,thr+.34,fbm(q2))*(1.-c1)*.55;
  sky=mix(sky,mix(lit,sky,.35),c2);
  sky+=vec3(.6,.66,.9)*uFlash*.32*(1.-c1);
  /* 雨幕：雲底下垂的灰紗 */
  sky=mix(sky,gray*.85,uRain*.32*smoothstep(.0,.6,n2(vec2(v.x*5.+T*.08,v.y*.6)))*(1.-smoothstep(.35,.9,v.y)));
  /* 遠景：城鎮與樹林剪影，大氣透視淡入地平線色 */
  float H=.205;
  float bx=floor((v.x+tilt.x*.4)*46.);
  float bh=H+.010+h1(vec2(bx,uSeed+1.))*.042*step(.45,h1(vec2(bx,uSeed+4.)));
  float tree=H+.006+fbm3(vec2((v.x+tilt.x*.4)*34.,uSeed))*.028;
  float top=max(bh,tree);
  float sil=1.-smoothstep(top-.004,top+.003,v.y);
  vec3 farC=mix(hor*.5,hor*.95,.45+uFog*.45+uRain*.2);
  farC=mix(farC,vec3(.035,.045,.07),night*.6);
  vec2 wp=vec2((v.x+tilt.x*.4)*46.*4.,v.y*170.);
  float win=step(.93,h1(floor(wp)+uSeed))*step(.2,fract(wp.x))*step(.25,fract(wp.y))*step(v.y,bh-.006)*step(tree+.004,v.y);
  farC+=vec3(1.,.72,.38)*win*night*.75*(1.-uFog*.6);
  float ridge=.25+.13*fbm3(vec2(v.x*asp*3.+tilt.x*.2,uSeed+6.));
  sky=mix(sky,mix(hor,farC,.48),(1.-smoothstep(ridge-.003,ridge+.003,v.y))*.74);
  vec3 col=mix(sky,farC,sil);
  /* 地面：近處暗、遠處融入地平線 */
  float g=1.-smoothstep(H-.003,H+.002,v.y);
  vec3 grd=mix(hor*.22,hor*.5,smoothstep(0.,H,v.y));
  grd=mix(grd,vec3(.02,.025,.04),night*.8);
  grd+=vec3(1.,.62,.32)*night*.05*(1.-v.y/H);
  col=mix(col,grd,g);
  /* 地標 */
  vec2 tp=(v-uRect.xy-tilt*.55)/uRect.zw;
  tp.x+=sin(tp.y*70.+T*9.)*.0018*uHeat*(1.-tp.y);
  vec4 tx=tex(tp);
  float soft=smoothstep(0.,.16,tp.x)*smoothstep(-.01,.13,tp.y);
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
  float above=tex(tp+vec2(0.,.016)).a;
  float edge=clamp(tx.a-above,0.,1.);
  bc+=(hor*.55+vec3(.8,.85,1.)*uFlash)*edge*(.5+day*.3);
  bc+=vec3(.55,.6,.78)*uFlash*.22*tx.rgb;
  bc=mix(bc,farC*.9+hor*.1,clamp(.05+uFog*.5+uRain*.18,0.,.8));
  /* 接地陰影 */
  float cx=(tp.x-.55)/.5;float cont=exp(-pow((v.y-uRect.y+.01)/.022,2.))*max(0.,1.-cx*cx)*(.3+.25*day);
  col*=1.-cont*.6*(1.-tx.a);
  /* 濕地倒影 */
  if(v.y<uRect.y){
    float dy=uRect.y-v.y;
    vec2 rp=vec2(tp.x+sin(v.y*260.+T*5.)*.006*uWet+n2(vec2(v.x*60.,v.y*90.-T*2.))*.01*uWet,dy/uRect.w);
    vec4 rx=tex(rp);
    vec3 rc=rx.rgb*lc*(.55+.45*night)+rx.rgb*vec3(1.,.64,.34)*night*.4;
    col=mix(col,rc*.55,rx.a*uWet*.7*(1.-smoothstep(0.,.3,rp.y)));
    col+=vec3(.6,.7,.85)*uWet*.05*n2(vec2(v.x*120.,v.y*14.+T*3.))*day;
  }
  col=mix(col,bc,tx.a);
  /* 霧：貼地較濃 */
  vec3 fogC=mix(vec3(.08,.09,.12),vec3(.74,.78,.82),max(day,gold*.6));
  float fz=uFog*(.18+.55*(1.-smoothstep(0.,.55,v.y)))*(.75+.25*n2(vec2(v.x*3.-T*.05,v.y*4.)));
  col=mix(col,fogC,clamp(fz,0.,.9));
  /* 雨絲：三層景深，依風向傾斜 */
  float rain=0.;
  float slant=clamp(-uWind.x*70.,-.45,.45);
  for(int i=0;i<3;i++){
    float fi=float(i),s=1.+fi*.9;
    vec2 rp=vec2((v.x+tilt.x*(.2+fi*.3))*asp+v.y*slant,v.y);
    rp*=vec2(26.*s,2.6*s);rp.y+=T*(4.2+fi*1.6)*s;
    vec2 cl=floor(rp),fr=fract(rp);float rn=h1(cl+fi*13.);
    float lx=abs(fr.x-(.15+.7*rn));
    float on=step(1.-uRain*(.30+.22*fi),h1(cl+fi*7.3+.5));
    rain+=on*smoothstep(.045+fi*.02,0.,lx)*smoothstep(0.,.35,fr.y)*smoothstep(1.,.55,fr.y)*(.16+fi*.08);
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
  float a=smoothstep(0.,.26,v.y)*(1.-smoothstep(.74,1.,v.y)*.62);
  gl_FragColor=vec4(col*a,a);
}`;

  const st = { canvas:null, gl:null, prog:null, u:{}, host:null, raf:0, last:0, start:performance.now(),
    images:new Map(), current:null, tex:null, flash:0, flashAt:0, nextFlash:0, tilt:{x:0,y:0,tx:0,ty:0}, visible:true, dead:false };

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
      for (const n of ['R','T','uElev','uCover','uRain','uFog','uFlash','uSnow','uHeat','uWet','uHas','uSeed','uDust','uSun','uWind','uTilt','uRect','uCrop','uTex']) st.u[n] = gl.getUniformLocation(p, n);
      st.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, st.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR],[gl.TEXTURE_MAG_FILTER, gl.LINEAR],[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      gl.uniform1i(st.u.uTex, 0);
      st.prog = p; st.gl = gl;
      st.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.gl = null; st.current = null; cancelAnimationFrame(st.raf); st.raf = 0; });
      st.canvas.addEventListener('webglcontextrestored', () => { st.canvas = null; st.images.forEach(i => i.uploaded = false); if (st.host) { const h = st.host; st.host = null; attach(h); } });
    } catch (e) { console.warn('[landmark-stage]', e); st.dead = true; st.gl = null; return false; }
    return true;
  }

  /* 去天空：從上緣向下做洪水填充，顏色接近上緣、且與鄰點連續的像素視為天空。
     找不到天空或吃掉太多時，改用柔邊遮罩（照片當窗景）。 */
  function cutout(img, alphaReady) {
    const scale = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight));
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
    st.images.set(src, entry);
    const img = new Image();
    if (/^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const run = () => {
        const r = cutout(img, alphaReady);
        if (!r) { entry.failed = true; fallbackImg(); return; }
        Object.assign(entry, r, { ready:true });
        if (st.host && st.host.dataset.img === src) st.host.classList.add('ls-ready');
      };
      (window.requestIdleCallback || (f => setTimeout(f, 30)))(run, { timeout:900 });
    };
    img.onerror = () => { entry.failed = true; fallbackImg(); };
    img.src = src;
    return entry;
  }
  function fallbackImg() { if (st.host) st.host.classList.add('ls-noimg'); }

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
    const d = el.dataset, now = Date.now();
    let mode = '';
    try { const m = window.WxFx && WxFx.getMode && WxFx.getMode(); if (m && m !== 'none') mode = m; } catch {}
    if (!mode || mode === 'cloud' || mode === 'clear') mode = weatherFromCode(d.code) || mode;
    const m = MODE[mode] || {};
    let cover = Math.max(0, Math.min(1, (Number(d.cover) || 0) / 100));
    if (m.cover > 0) cover = Math.max(cover, m.cover); else if (m.cover < 0) cover = Math.min(cover, -m.cover);
    const lat = parseFloat(d.lat), lon = parseFloat(d.lon);
    let sun = null;
    try { if (Number.isFinite(lat) && Number.isFinite(lon) && window.NatureEffects) sun = NatureEffects.solarPosition(now, lat, lon); } catch {}
    if (!sun) { const h = new Date().getHours() + new Date().getMinutes()/60; sun = { elevation: 60*Math.sin((h-6)/12*Math.PI), hourAngle:(h-12)/6 }; }
    const wind = Math.min(90, Number(d.wind) || 0), bear = (Number(d.bearing) || 0) * Math.PI / 180;
    const speed = wind * .00085 + .004;
    return { mode, cover, rain:m.rain||0, fog:Math.max(m.fog||0, (Number(d.hum)||0) > 96 && cover > .85 ? .25 : 0), snow:m.snow||0, heat:m.heat||0, dust:Math.max(m.dust||0, wind > 45 ? .5 : 0),
      flash:m.flash||0, elev:sun.elevation, sunX:Math.max(.06, Math.min(.94, .5 + (sun.hourAngle||0)*.3)), sunY:.22 + Math.max(-.2, Math.min(90, sun.elevation))/90*.95,
      windX:-Math.sin(bear)*speed, windY:-Math.cos(bear)*speed*.35, seed:(Number(d.seed)||0)%97 };
  }

  function place(entry, W, H) {
    if (!entry || !entry.ready) return [0,0,1,1];
    const box = entry.box, A = (entry.w*box.w) / (entry.h*box.h), S = W / H;
    if (entry.mode === 'window') {
      const w = Math.min(.8, .9*A/S), h = w*S/A;
      return [1-w, .12, w, Math.min(.98, h)];
    }
    let h = .6, w = h*A/S;
    if (w > .62) { w = .62; h = w*S/A; }
    return [1 - w + .015, .125, w, h];
  }

  function frame(t) {
    st.raf = 0;
    const el = st.host, gl = st.gl;
    if (!el || !gl || !st.visible || document.hidden) return;
    const cw = st.canvas.clientWidth, ch = st.canvas.clientHeight;
    if (!cw || !ch) { schedule(); return; }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, el.dataset.q === 'low' ? 1 : 1.6);
    const W = Math.round(cw*dpr), H = Math.round(ch*dpr);
    if (st.canvas.width !== W || st.canvas.height !== H) { st.canvas.width = W; st.canvas.height = H; }
    gl.viewport(0, 0, W, H);
    const p = params(el), time = reduce ? 30 : (t - st.start) / 1000;
    const entry = el.dataset.img ? st.images.get(el.dataset.img) : null;
    if (entry && entry.ready && st.current !== entry) upload(entry);
    const has = entry && entry.ready && st.current === entry;
    // 閃電：兩次閃爍後衰減
    if (p.flash && !reduce) {
      if (t > st.nextFlash) { st.flashAt = t; st.nextFlash = t + (3200 + Math.random()*8000) / p.flash; }
      const k = (t - st.flashAt) / 1000;
      st.flash = k < .07 ? 1 : k < .13 ? .25 : k < .22 ? .85 : k < 1.2 ? Math.exp(-(k-.22)*7)*.85 : 0;
    } else st.flash = 0;
    st.tilt.x += (st.tilt.tx - st.tilt.x) * .06; st.tilt.y += (st.tilt.ty - st.tilt.y) * .06;
    const u = st.u, r = place(entry, W, H), b = entry && entry.box ? entry.box : {x:0,y:0,w:1,h:1};
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, time);
    gl.uniform1f(u.uElev, p.elev); gl.uniform1f(u.uCover, p.cover); gl.uniform1f(u.uRain, p.rain); gl.uniform1f(u.uFog, p.fog);
    gl.uniform1f(u.uFlash, st.flash); gl.uniform1f(u.uSnow, p.snow); gl.uniform1f(u.uHeat, p.heat); gl.uniform1f(u.uWet, Math.min(1, p.rain*1.3));
    gl.uniform1f(u.uHas, has ? 1 : 0); gl.uniform1f(u.uSeed, p.seed); gl.uniform1f(u.uDust, p.dust);
    gl.uniform2f(u.uSun, p.sunX, p.sunY); gl.uniform2f(u.uWind, p.windX, p.windY); gl.uniform2f(u.uTilt, st.tilt.x, st.tilt.y);
    gl.uniform4f(u.uRect, r[0], r[1], r[2], r[3]);
    gl.uniform4f(u.uCrop, b.x, 1 - b.y - b.h, b.w, b.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    el.dataset.mode = p.mode || 'calm';
    if (!reduce) schedule(); else st.raf = 0, setTimeout(() => st.host === el && schedule(), 4000);
  }
  function schedule() {
    if (st.raf || !st.host) return;
    st.raf = requestAnimationFrame(t => {
      // 30fps 上限：省電，雲與雨在這個速度下已經連續
      if (t - st.last < 31) { st.raf = 0; schedule(); return; }
      st.last = t; frame(t);
    });
  }

  let io = null;
  function attach(el) {
    st.host = el;
    if (!initGL()) { el.classList.add('ls-nogl'); return; }
    el.prepend(st.canvas);
    if (el.dataset.img) { const e = loadImage(el.dataset.img, el.dataset.cut === 'alpha'); if (e.ready) el.classList.add('ls-ready'); if (e.failed) el.classList.add('ls-noimg'); }
    if (!io) io = new IntersectionObserver(es => { for (const e of es) if (e.target === st.host) { st.visible = e.isIntersecting; schedule(); } });
    io.disconnect(); io.observe(el);
    schedule();
  }
  function detach(el) {
    if (st.host !== el) return;
    st.host = null;
    cancelAnimationFrame(st.raf); st.raf = 0;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });

  // 視差：手機傾斜時，遠景、雲、地標以不同深度微移
  addEventListener('deviceorientation', e => {
    if (e.gamma == null) return;
    st.tilt.tx = Math.max(-1, Math.min(1, e.gamma / 30));
    st.tilt.ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 30));
  }, { passive:true });

  class LandmarkStage extends HTMLElement {
    connectedCallback() { attach(this); }
    disconnectedCallback() { detach(this); }
    setSite(site) {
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
