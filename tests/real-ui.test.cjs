'use strict';
// v480: the scene is the first screen, the sun's path is the timeline, and the type and the glass are the app's own.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),H=36e5;
const A=(()=>{const c={Math,Date};vm.createContext(c);vm.runInContext(read('v4/arc.js'),c);return c.MyShiftArc})();
const day=(h,d=24)=>new Date(2026,11,d,h).getTime();
test('sun path: a day shift shows the calendar day, a night shift keeps now and the whole shift in view',()=>{
  assert.deepEqual([...A.plan(day(10),day(8),day(20))],[day(0),day(24)]);
  assert.deepEqual([...A.plan(day(10),0,0)],[day(0),day(24)],'no shift: the whole day');
  for(const now of [day(6),day(10),day(19),day(23),day(3,25),day(7,25)]){
    const [a,b]=A.plan(now,day(20),day(8,25));assert.ok(a<=now&&b>=now,'now is visible');assert.ok(a<=day(20)&&b>=day(8,25),'the shift is visible');
    assert.ok(b-a>=24*H&&b-a<=30*H,'about a day: '+(b-a)/H);assert.equal(new Date(a).getHours()%3,0);
  }
});
test('sun path: sunrise and sunset are found where the sun crosses the horizon',()=>{
  const elev=ms=>50*Math.sin(((new Date(ms).getHours()+new Date(ms).getMinutes()/60)-6)/12*Math.PI),k=A.crossings(day(0),day(24),elev);
  assert.equal(k.length,2);assert.ok(k[0].rise&&!k[1].rise);assert.ok(Math.abs(k[0].ms-day(6))<6*6e4,'a little before six, because of refraction');assert.ok(k[0].ms<day(6)&&k[1].ms>day(18));
  assert.deepEqual([...A.crossings(day(0),day(24),()=>20)],[],'midnight sun: no crossing, no label');
});
test('first screen: the scene stays free, and dragging it or the sun is possible',()=>{
  const s=read('v4/today.js'),v=read('v4/vista.js');
  assert.match(s,/class="r-free" data-vista-swipe/);assert.match(s,/class="r-arc" data-arc[^>]*role="slider"/);assert.match(v,/\[data-vista-window\],\[data-vista-swipe\]/);
  assert.match(s,/data-a="sfx" aria-pressed/,'the sound switch is still one tap away');
  assert.match(v,/framed=!!frame\|\|openView\(H\)/,'filmed birds fly over the open scene');
});
test('type: every font file named by type.css exists, is in the offline list, and carries the same version as its builder',()=>{
  const css=read('v4/type.css'),V=/^V='(\d+)'/m.exec(read('scripts/fonts/build.py'))[1],files=[...css.matchAll(/url\(\.\.\/(fonts\/[a-z-]+\.woff2)\?v=(\d+)\)/g)];
  assert.deepEqual(files.map(m=>m[1]).sort(),['fonts/figures.woff2','fonts/num.woff2','fonts/serif-admin.woff2','fonts/serif-core.woff2','fonts/serif-more.woff2','fonts/serif-wild.woff2']);
  const sw=read('sw.js');for(const [,f,v] of files){assert.equal(v,V);assert.ok(fs.existsSync(path.join(root,f)),f);assert.equal(sw.includes(`"${f}?v=${v}"`),!/wild|admin/.test(f),f+': all but the species names and the admin pages are kept offline')}
  assert.ok(files.every(([,f])=>fs.statSync(path.join(root,f)).size<300*1024),'small enough for a phone on mobile data');
  // the parts of the serif never overlap, or the phone would download two files for one word
  const sets=[...css.matchAll(/serif-(?:core|more|wild)[^}]*unicode-range:([^}]+)\}/g)].map(m=>{const o=new Set();for(const r of m[1].split(',')){const [a,b]=r.replace('U+','').split('-').map(x=>parseInt(x,16));for(let i=a;i<=(b||a);i++)o.add(i)}return o});
  assert.equal(sets.length,3);for(let i=0;i<3;i++)for(let j=0;j<i;j++)assert.deepEqual([...sets[i]].filter(c=>sets[j].has(c)),[]);
  assert.match(read('fonts/OFL.txt'),/SIL OPEN FONT LICENSE Version 1\.1/);
});
test('glass: a phone that cannot keep up gets solid panels instead of blur',()=>{
  const css=read('v4/real.css'),js=read('nature-effects.js');
  assert.match(css,/html\.glass-lite body\.v4\.studio\{[^}]*--g-blur:none/);assert.match(js,/classList\.toggle\('glass-lite'/);assert.match(js,/now-realFrame\.from>6000/,'loading right after opening does not count as a slow phone');
  assert.match(js,/isolation==='isolate'&&glassy\(e\)/,'raindrops still know where the panels are');
  // Chrome fades a blur out along the right and lower edge, so the blurred layer must be larger than the panel and clipped back
  for(const m of css.matchAll(/([^{}]*)::before\{([^}]*backdrop-filter:var\(--g-blur\)[^}]*)\}/g)){assert.match(m[2],/inset:0 calc\(var\(--ex\)\*-1\) calc\(var\(--ey\)\*-1\) 0/,m[1].slice(-80));assert.match(m[2],/clip-path:inset\(0 var\(--ex\) var\(--ey\) 0/)}
});
test('glass takes its colour from the scene: bright scenes are held back, night is let through, white text always has something dark behind it',()=>{
  const c={window:{},Math,Date,Number,Intl,setTimeout,document:undefined};c.window=c;vm.createContext(c);vm.runInContext(read('nature-effects.js'),c);const f=c.NatureEffects.ambient;
  const pic=(top,low)=>{const px=new Uint8ClampedArray(9*16*4);for(let y=0;y<16;y++)for(let x=0;x<9;x++)px.set([...(y<7?top:low),255],(y*9+x)*4);return f(px,9,16)};
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),luma=h=>{const[r,g,b]=rgb(h);return .299*r+.587*g+.114*b};
  const fog=pic([205,208,212],[190,194,198]),noon=pic([90,150,215],[120,130,90]),dusk=pic([235,170,110],[150,95,60]),night=pic([12,18,34],[8,10,16]);
  for(const q of [fog,noon,dusk,night])for(const h of [q.sky,q.land]){assert.match(h,/^#[0-9a-f]{6}$/);assert.ok(luma(h)<=52,h+' stays dark enough for white text')}
  assert.ok(fog.gb<noon.gb&&noon.gb<night.gb,'the brighter the scene, the more the glass holds back');assert.ok(night.gb>=1,'city lights shine through at night');assert.equal(night.nd,1,'no filter on a night sky');assert.ok(fog.nd<=.68&&fog.nd>=.6,'a white sky is held back, but not turned grey: '+fog.nd);
  const n=rgb(noon.sky),d=rgb(dusk.sky);assert.ok(n[2]>n[0]+20,'blue sky, blue shade');assert.ok(d[0]>d[2]+10,'sunset, warm shade');
  const blank=f(new Uint8ClampedArray(9*16*4),9,16);assert.match(blank.sky,/^#[0-9a-f]{6}$/);assert.ok(Number.isFinite(blank.gb)&&Number.isFinite(blank.nd));
});
test('no page writes its own solid blue panel any more: colours come from the scene tokens',()=>{
  const css=read('v4/real.css').replace(/\/\*[\s\S]*?\*\//g,'');
  assert.match(css,/--g-tint:linear-gradient\(178deg,color-mix\(in srgb,var\(--ink1\)/);assert.match(css,/--g-blur:blur\(20px\)[^;]*brightness\(var\(--gb,/);assert.match(css,/--g-nd:brightness\(var\(--nd,/);
  assert.doesNotMatch(css,/data-theme=dark\]\) body\.v4\.studio\{--g-tint/,'day and night share one glass');
});
test('changing page: cards slide in before the first paint, only by position, and only once',()=>{
  const js=read('ui-effects.js'),css=read('v4/real.css');
  assert.match(js,/now\.dataset\.screen !== lastScreen\) \{ sync\(\); return; \}/,'not one frame late');assert.match(js,/delete shell\.dataset\.enter/);
  const key=/@keyframes page-in\{([^@]*?)\}\}/.exec(css)[1];assert.match(key,/translate:/);assert.doesNotMatch(key,/opacity|transform|filter/,'opacity would switch the blur off while it moves');
  assert.match(css,/prefers-reduced-motion:no-preference\)\{\s*html:not\(\.ui-still\)[^}]*\[data-enter=r\]/);
});
