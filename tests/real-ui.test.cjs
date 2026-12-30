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
  assert.deepEqual(files.map(m=>m[1]).sort(),['fonts/figures.woff2','fonts/num.woff2','fonts/serif-core.woff2','fonts/serif-more.woff2','fonts/serif-wild.woff2']);
  const sw=read('sw.js');for(const [,f,v] of files){assert.equal(v,V);assert.ok(fs.existsSync(path.join(root,f)),f);assert.equal(sw.includes(`"${f}?v=${v}"`),!f.includes('wild'),f+': all but the species names are kept offline')}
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
