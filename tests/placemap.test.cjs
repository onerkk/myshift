'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),G=JSON.parse(fs.readFileSync(path.join(root,'images/radar3d/taiwan.json'),'utf8'));
const c={};c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'v4/placemap.js'),'utf8'),c);const M=c.MyShiftPlaceMap;
const names=q=>[...M.find(G,q)].map(T=>G.counties[T[2]][0]+T[0]);
test('township search works offline, accepts 台 for 臺 and Latin spelling',()=>{
  assert.equal(names('鹽水')[0],'臺南市鹽水區');assert.equal(names('台南鹽水')[0],'臺南市鹽水區');assert.equal(names('yanshui')[0],'臺南市鹽水區');
  assert.ok(names('東區').length>=3,'the same name in several counties is listed for each');assert.deepEqual(names('東京'),[]);assert.deepEqual(names(''),[]);
});
test('map coordinates convert back to the same latitude and longitude',()=>{
  for(const[lat,lon]of[[23.30,120.25],[25.03,121.56],[22.0,120.75],[24.45,118.38]]){const[x,z]=M.toW(lat,lon),[a,b]=M.toLL(x,z);assert.ok(Math.abs(a-lat)<1e-9&&Math.abs(b-lon)<1e-9)}
  const T=G.towns.find(t=>t[0]==='鹽水區'),[lat,lon]=M.toLL(T[3]/G.k,T[4]/G.k);assert.ok(Math.abs(lat-23.30)<.05&&Math.abs(lon-120.25)<.05,lat+','+lon);
});
