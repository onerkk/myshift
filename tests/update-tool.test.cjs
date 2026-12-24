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
