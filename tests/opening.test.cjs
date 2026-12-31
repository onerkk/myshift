'use strict';
// The opening: real scenery at the first paint, the sun walks to now, the title turns into today's answer.  Nothing here may hold the page back.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),html=read('index.html');
const inline=(()=>{const a=html.indexOf('<div id="splash">'),i=html.indexOf('<script>',a);return html.slice(i+8,html.indexOf('</script>',i))})();
function first(nowISO,store={},width=360){
  const vars={},parts={},el=()=>({style:{},textContent:'',innerHTML:''}),sp={querySelector:q=>parts[q]||(parts[q]=el())},meta={content:''},T=Date.parse(nowISO);
  class D extends Date{constructor(...a){a.length?super(...a):super(T)}static now(){return T}}
  const c={Date:D,Math,JSON,innerWidth:width,localStorage:{getItem:k=>store[k]??null},document:{documentElement:{style:{setProperty:(k,v)=>vars[k]=v}},getElementById:()=>sp,querySelector:()=>meta}};
  vm.createContext(c);vm.runInContext(inline,c);return{vars,parts,meta};
}
const rgb=s=>s.match(/\d+/g).map(Number),luma=s=>{const[r,g,b]=rgb(s);return .299*r+.587*g+.114*b};
test('the first frame needs no file: colours, title font and text are inside the page',()=>{
  const head=html.slice(0,html.indexOf('<link rel="stylesheet"'));
  assert.match(head,/font-family:"MS Open";font-display:block;src:url\(data:font\/woff2;base64,[A-Za-z0-9+/=]{1000,}\)/);
  assert.match(html,/<div id="splash">.*<img src="\.\/icons\/icon-192x192\.png" alt="">.*<h1>.*<p>My Shift<\/p><\/div>/);
  assert.equal(html.match(/<h1>(.*?)<\/h1>/)[1].replace(/<[^>]+>/g,''),'我的班表');
  for(const f of ['base.css','v4/studio.css'])assert.doesNotMatch(read(f),/#splash/,f+' no longer repaints the opening');
});
test('the sky of the first frame is the sky of this hour',()=>{
  const noon=first('2026-12-31T12:00:00+08:00').vars,dusk=first('2026-12-31T17:20:00+08:00').vars,night=first('2026-12-31T22:00:00+08:00').vars,june=first('2026-06-21T18:20:00+08:00').vars;
  assert.ok(luma(noon['--o3'])>190);assert.ok(luma(night['--o3'])<45);const[r,,b]=rgb(dusk['--o3']);assert.ok(r>b+50,'the horizon is warm at sunset');assert.ok(luma(june['--o3'])>120,'at 18:20 it is still light in June');
});
test('last visit\'s picture is only used under the same kind of light',()=>{
  const o=el=>({'myshift.open':JSON.stringify({img:'data:image/jpeg;base64,xx',el,la:23.3,lo:120.3})});
  assert.ok(first('2026-12-31T12:00:00+08:00',o(35)).vars['--o-pic']);assert.ok(first('2026-12-31T23:30:00+08:00',o(-60)).vars['--o-pic']);
  assert.equal(first('2026-12-31T23:30:00+08:00',o(40)).vars['--o-pic'],undefined,'no noon photo at midnight');assert.equal(first('2026-12-31T12:00:00+08:00',o(-40)).vars['--o-pic'],undefined);
  const bad=first('2026-12-31T12:00:00+08:00',{'myshift.open':'{broken'});assert.ok(bad.vars['--o1'],'a damaged record changes nothing else');
});
test('both languages, and the words sit where the page will put its own',()=>{
  const zh=first('2026-12-31T09:00:00+08:00').parts,id=first('2026-12-31T09:00:00+08:00',{sb_l:'id'}).parts;
  assert.equal(zh.time.innerHTML.replace(/<[^>]+>/g,'|'),'|12 月 31 日||週四|');assert.equal(id.time.innerHTML.replace(/<[^>]+>/g,'|'),'|31 Des||Kam|');assert.match(id.h1.innerHTML,/Jadwal/);
  const geo={'myshift.open':JSON.stringify({geo:{w:360,h1:[17,122],time:[17,93,15.7]}})};assert.equal(first('2026-12-31T09:00:00+08:00',geo).parts.h1.style.top,'122px');assert.equal(first('2026-12-31T09:00:00+08:00',geo,412).parts.h1?.style.top,undefined,'another width measures again');
});
test('the page can never stay hidden: only a living, unfinished opening hides it',()=>{
  assert.match(html,/#splash:not\(\.out\)~:not\(canvas\)\{visibility:hidden\}/);assert.doesNotMatch(read('v4/real.css'),/#app\{[^}]*visibility:hidden/);
  const js=read('v4/opening.js');assert.match(js,/if\(!sp\.isConnected\)\{over=true;leave\(\);return\}/);assert.match(js,/if\(!left&&app&&app\.firstElementChild&&leaving\(now\)\)leave\(\)/);
});
test('the walk of the sun always ends before the words change',()=>{
  const c={window:{},Math,JSON,Date};c.window=c;vm.createContext(c);vm.runInContext(read('v4/opening.js'),c);const O=c.MyShiftOpening;
  for(const now of [420,800,1200,1590])assert.ok(now+O.walk(now)<=O.LAST-O.OUT+200,now+' ends at '+(now+O.walk(now)));assert.equal(O.leaving(O.LAST-O.OUT-1),false);assert.equal(O.leaving(O.LAST-O.OUT),true);
});
test('cards fly in from outside the screen: glass is never half transparent',()=>{
  const css=read('v4/real.css'),up=/@keyframes o-up\{([^}]*\}?)\}/.exec(css)[1],drop=/@keyframes o-drop\{([^}]*\}?)\}/.exec(css)[1];assert.doesNotMatch(up+drop,/opacity/);assert.match(css,/\[data-enter=open\] \.v4-nav\{--k:0;--far:120px\}/);
  assert.match(css,/\.app-shell:is\(\[data-enter=l\],\[data-enter=r\]\)/,'the page-change entrance does not play at the same time');
});
test('app icon: no white frame, a full plate for Android, one design in every size',()=>{
  const m=JSON.parse(read('manifest.json'));const mask=m.icons.filter(i=>i.purpose==='maskable');assert.deepEqual(mask.map(i=>i.sizes),['192x192','512x512']);assert.ok(m.icons.filter(i=>i.purpose==='any').length>=9);
  for(const i of [...m.icons,...m.shortcuts.flatMap(s=>s.icons)]){const b=fs.readFileSync(path.join(__dirname,'..',i.src)),w=b.readUInt32BE(16);assert.equal(w+'x'+b.readUInt32BE(20),i.sizes,i.src);assert.equal(b[25],i.purpose==='maskable'?2:6,i.src+(i.purpose==='maskable'?' is opaque':' has clear corners'))}
});
test('a warning for other townships of the county folds into one line above the temperature',()=>{
  const js=read('v4/weather.js'),css=read('v4/real.css');assert.match(js,/quiet=!mine/);assert.match(js,/<details class="v4-alert lv-\$\{level\}"><summary>/);
  assert.match(css,/\.app-main>\.v4-alerts\{z-index:1\}/,'the darkening of the sky passes behind the card');for(const m of css.matchAll(/:has\(((?:[^()]|\([^()]*\))*)\)/g))assert.doesNotMatch(m[1],/:has\(/,'nested :has() makes the whole rule invalid: '+m[0]);
});
