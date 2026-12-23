'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../v4'),read=f=>fs.readFileSync(path.join(dir,f),'utf8'),names=s=>new Set([...s.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/\.(x-[a-z0-9-]+)/g)].map(m=>m[1]));
test('x- class names belong to one stylesheet only, so a new panel cannot restyle an existing page',()=>{
  const owner={},clash=[];for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.css')))for(const n of names(read(f))){if(owner[n]&&owner[n]!==f)clash.push(n+': '+owner[n]+' / '+f);owner[n]=f}
  assert.deepEqual(clash,[]);
});
test('a class styled for a panel is not reused by another view module',()=>{
  const panel=names(read('diorama.css')),pages=['today.js','calendar.js','board.js','pay.js','more.js','weather.js','view.js','sheet.js','panels.js','ribbon.js','orrery.js'],hit=[];
  for(const f of pages){const s=read(f);for(const n of panel)if(new RegExp('(?<![\\w-])'+n+'(?![\\w-])').test(s))hit.push(f+' '+n)}
  assert.deepEqual(hit,[]);
});
