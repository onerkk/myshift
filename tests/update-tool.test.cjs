'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const js=read('update/update.js'),html=read('update/index.html');
const slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b));
test('the update tool never uploads private, hidden, test or key files and rejects unsafe paths',()=>{
  const c=vm.createContext({});vm.runInContext(slice('function safePath(','async function readZip('),c);
  for(const p of ['index.html','v4/vista.js','images/scene/sky/fair.webp','manifest.json'])assert.equal(c.safePath(p),true,p);
  for(const p of ['private-import/2026-08-payroll.json','tests/a.cjs','verification/x.md','.env','v4/.secret/x','server.key','a.pem','x.zip','node_modules/a.js'])assert.equal(c.safePath(p),false,p);
  for(const p of ['../x','/etc/x','a//b','a/./b','a\\b','',"a\u0000b"])assert.throws(()=>c.safePath(p),/不安全/,JSON.stringify(p));
});
test('every control the logic uses exists on the page once, and the key is never written to storage or an address',()=>{
  const ids=new Set([...js.matchAll(/\$\('([A-Za-z]+)'\)/g)].map(m=>m[1]).concat(['connect','inspect','publish','token','zip','owner','repo','branch','clear','retryDeploy','stepCheck','stepCommit','stepDeploy']));
  for(const id of ids)assert.equal(html.split(`id="${id}"`).length-1,1,id);
  for(const line of js.split('\n').filter(l=>/setItem|location\.|new URL\(|window\.open/.test(l)))assert.doesNotMatch(line.replace(/const siteHome.*|link\(.*/,''),/token/i,line.slice(0,120));
  assert.match(html,/id="token" type="password" autocomplete="off"/);
});
test('the single-file version is built from the same sources and needs no other file',()=>{
  require('node:child_process').execFileSync(process.execPath,[path.join(root,'scripts/build-updater.cjs'),'--check']);
  const one=read('update.html');assert.doesNotMatch(one,/<script[^>]+src=|<link[^>]+stylesheet/);assert.match(one,/data-site-root="\.\/"/);assert.match(one,/UpdateScene/);
});
test('the picture follows the real progress: every state has its word, and sending brings it into focus step by step',()=>{
  const props={},word={textContent:'選一個更新包',offsetWidth:0,classList:{add(){},remove(){}}},stage={style:{setProperty:(k,v)=>{props[k]=v}}};
  const c={document:{getElementById:id=>id==='stage'?stage:word,documentElement:{dataset:{}}},location:{href:'https://x.test/update/'},Image:class{},URL,Math,String};c.window=c;vm.createContext(c);vm.runInContext(read('update/scene.js'),c);
  const at=(s,o)=>{c.UpdateScene.set(s,o);return Number(props['--c'])};
  for(const [,s] of js.matchAll(/mood\((?:changes\.length\?)?'([a-z]+)'/g)){at(s,{progress:0});assert.ok(word.textContent&&word.textContent!=='undefined',s);assert.ok(props['--c']!==undefined,s)}
  assert.ok(at('sending',{progress:0})<at('sending',{progress:.5})&&at('sending',{progress:.5})<at('sending',{progress:1})&&at('sending',{progress:1})<at('deploying')&&at('deploying')<at('done'));
  assert.equal(at('done'),1);assert.equal(word.textContent,'新版已上線');at('error');assert.equal(word.textContent,'沒有更新');
  assert.doesNotMatch(read('update/scene.js'),/token|fetch\(/,'the picture knows nothing about the key');
});
