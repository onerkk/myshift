'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../v4'),read=f=>fs.readFileSync(path.join(dir,f),'utf8'),names=s=>new Set([...s.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/\.(x-[a-z0-9-]+)/g)].map(m=>m[1]));
// real.css is the one exception: it holds the material (type, glass, light) for every page and is loaded last, so it restyles on purpose.
test('x- class names belong to one stylesheet only, so a new panel cannot restyle an existing page',()=>{
  const owner={},clash=[];for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.css')&&f!=='real.css'))for(const n of names(read(f))){if(owner[n]&&owner[n]!==f)clash.push(n+': '+owner[n]+' / '+f);owner[n]=f}
  assert.deepEqual(clash,[]);
  const links=[...fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').matchAll(/<link rel="stylesheet" href="\.\/([^"?]+)/g)].map(m=>m[1]);assert.equal(links.at(-1),'v4/real.css');
  assert.deepEqual([...names(read('real.css'))].filter(n=>!owner[n]&&!/^x-(kitcap|kithere)$/.test(n)),[],'the material layer names no block of its own');
});
test('a class styled for a panel is not reused by another view module',()=>{
  const panel=names(read('diorama.css')),pages=['today.js','calendar.js','board.js','pay.js','more.js','weather.js','view.js','sheet.js','panels.js','ribbon.js','orrery.js'],hit=[];
  for(const f of pages){const s=read(f);for(const n of panel)if(new RegExp('(?<![\\w-])'+n+'(?![\\w-])').test(s))hit.push(f+' '+n)}
  assert.deepEqual(hit,[]);
});

test('selectors that force whole-page work stay out: :has() on inline style',()=>{
  const bad=[];for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.css')))for(const m of read(f).replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/(?:^|[},])([^{}@]*):has\([^)]*\[style/g))bad.push(f+': '+m[1].trim().slice(0,60));
  assert.deepEqual(bad,[]);
});
test('every endless drawing loop asks the shared "covered" check',()=>{
  const root=path.join(__dirname,'..');for(const f of ['nature-effects.js','v4/orrery.js','v4/board.js','v4/ribbon.js'])assert.match(fs.readFileSync(path.join(root,f),'utf8'),/MyShiftCovered/,f);
});
