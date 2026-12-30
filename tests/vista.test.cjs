'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.join(__dirname,'..'),code=fs.readFileSync(path.join(root,'v4/vista.js'),'utf8');
const atlas=JSON.parse(fs.readFileSync(path.join(root,'images/scene/index.json'),'utf8'));
const settle=async(n=40)=>{for(let i=0;i<n;i++)await new Promise(r=>setImmediate(r))};

/* The real module in a small page: requests are recorded, pictures decode at once. */
function page({fail=()=>false,wiki=null,reduce=false}={}){
  const requests=[],scenes=[],store=new Map(),listeners={};
  const c={console:{log(){}},URLSearchParams,AbortController,setTimeout,clearTimeout,Math,Date,JSON,Number,Promise,Map,Set,Error,Event:class{constructor(t){this.type=t}},
    innerWidth:360,innerHeight:703,performance:{now:()=>1000},matchMedia:()=>({matches:reduce}),requestAnimationFrame(){},lang:'zh',
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    URL:{createObjectURL:()=>'blob:x',revokeObjectURL(){}},createImageBitmap:async b=>({width:1280,height:853,url:b.url,close(){this.closed=true}}),
    Image:class{set src(v){requests.push(v);setImmediate(()=>fail(v)?this.onerror():this.onload())}},
    document:{addEventListener:(t,f)=>(listeners[t]=listeners[t]||[]).push(f),querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({getContext:()=>({translate(){},scale(){},setTransform(){},drawImage(){},putImageData(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(190)})})})},
    ImageData:class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}},Uint8Array,Uint8ClampedArray,
    fetch:async url=>{url=String(url);requests.push(url);
      if(url.startsWith('images/scene/index.json'))return fail(url)?{ok:false,status:500}:{ok:true,json:async()=>atlas};
      if(/api\.php/.test(url))return{ok:true,json:async()=>wiki||{}};
      return fail(url)?{ok:false,status:404}:{ok:true,clone(){return this},blob:async()=>({url})}}};
  c.window=c;c.SkyGL={setScene:(s,instant)=>scenes.push([s,instant]),setSky(){},busy:()=>false};c.WxFx={refresh(){}};
  vm.createContext(c);vm.runInContext(code,c);return{V:c.MyShiftVista,requests,scenes,store,c,listeners};
}
const place=(id,lat,lon,rank,kind='a')=>({id,lat,lon,rank,kind});

test('famous and near places come first, one kind never fills the list, and doubles at one spot are dropped',()=>{
  const {V}=page();
  const all=[place('near',23.32,120.27,6),place('same-spot',23.3201,120.2701,5.9),place('famous',23.36,120.30,9),place('dull',23.33,120.28,2),
    ...Array.from({length:8},(_,i)=>place('temple'+i,23.30+i*.006,120.25,7,'t')),place('lake',23.27,120.31,6,'w'),place('bridge',23.38,120.22,6,'b')];
  const got=V.choose(all,23.32,120.27,6).map(s=>s.id);
  assert.equal(got[0],'famous');assert.ok(!(got.includes('near')&&got.includes('same-spot')));assert.ok(got.includes('lake')&&got.includes('bridge'));
  assert.ok(got.filter(x=>x.startsWith('temple')).length<=3,got.join());
});
test('the search widens only until there is enough to see, and never reaches across the island',()=>{
  const {V}=page(),far=[place('a',23.9,120.27,9),place('b',25.0,121.5,10)];
  assert.equal(V.choose([...far,place('c',23.33,120.27,3)],23.32,120.27).map(s=>s.id).join(),'c');
  const many=Array.from({length:9},(_,i)=>place('n'+i,23.32+i*.005,120.27,5,'k'+i));
  assert.ok(!V.choose([...many,place('x',23.5,120.27,10,'z')],23.32,120.27).some(s=>s.id==='x'));
});
test('the background changes by the day among the best few, and a pinned place always wins',()=>{
  const a=page(),list=['a','b','c','d','e'].map(id=>({id}));
  assert.deepEqual([0,1,2,3,4].map(d=>a.V.first(list,d)),[0,1,2,3,0]);assert.equal(a.V.first([],3),0);
  a.c.localStorage.setItem('myshift.vista.pin','e');
  const b=page();b.store.set('myshift.vista.pin','e');vm.runInContext(code,b.c);assert.equal(b.c.MyShiftVista.first(list,2),4);
});
test('with no place chosen yet the list holds famous scenes from all over, two of a kind at most',()=>{
  const {V}=page(),all=[...Array.from({length:12},(_,i)=>place('t'+i,22+i*.3,120.3,10-i*.1,'t')),place('m1',24,121,9,'m'),place('m2',24.01,121.01,9.5,'m'),place('c',22.2,120.8,8,'c')];
  const got=V.anywhere(all);assert.equal(got.filter(s=>s.kind==='t').length,2);assert.equal(got.filter(s=>s.kind==='m').length,1,'neighbours are not repeated');
  assert.ok(got.every(s=>s.distance===null));
});
test('photo addresses use the public thumbnail host with an allowed width, and small originals as they are',()=>{
  const {V}=page(),s={file:"Tainan (Taiwan) 廟's.jpg",w:4000,hash:'ab'};
  assert.equal(V.photoUrl(s,1280),'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Tainan_%28Taiwan%29_%E5%BB%9F%27s.jpg/1280px-Tainan_%28Taiwan%29_%E5%BB%9F%27s.jpg');
  assert.equal(V.photoUrl({...s,w:1100},1280),'https://upload.wikimedia.org/wikipedia/commons/a/ab/Tainan_%28Taiwan%29_%E5%BB%9F%27s.jpg');
});
test('every licence in the list links to its real text and forbids nothing we do',()=>{
  const {V}=page();for(const l of V.LIC.filter(Boolean)){assert.doesNotMatch(l,/ND|NC/);const u=V.licenseUrl(l);if(/^CC/.test(l))assert.match(u,/^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/\d\.\d\/(tw\/)?|publicdomain\/zero\/1\.0\/)$/,l)}
});
test('the atlas is complete: ids are unique, every place has its depth map, credit, licence and a true file address',()=>{
  const {V}=page(),ids=new Set(),maps=new Set(fs.readdirSync(path.join(root,'images/scene/m')));
  assert.ok(Number.isInteger(atlas.v)&&atlas.v>0);
  for(const r of atlas.items){const s=V.row(r),name=s.zh+' '+s.id;
    assert.ok(!ids.has(s.id),name);ids.add(s.id);assert.ok(maps.delete(s.id+'.webp'),name+' has a map');
    assert.equal(s.hash,crypto.createHash('md5').update(s.file.replace(/ /g,'_')).digest('hex').slice(0,2),name);
    assert.ok(s.lic,name+' has a licence');if(/^CC BY|^Attribution/.test(s.lic))assert.ok(s.by,name+' names its author');
    assert.ok(s.lat>21.5&&s.lat<26.5&&s.lon>118&&s.lon<122.5,name);assert.ok(s.asp>=.5&&s.asp<=6.5,name);assert.ok(s.w>=1000,name);
    for(const v of[s.hz,s.fx,s.sub])assert.ok(v>=0&&v<=1,name);assert.ok(s.rank>=0&&s.rank<=10,name);
  }
  assert.deepEqual([...maps],[]);
  // The built-in scene is a real, credited photograph too.
  const h=V.home;assert.ok(fs.existsSync(path.join(root,h.local))&&fs.existsSync(path.join(root,h.map)));assert.ok(h.by&&h.lic&&h.file);assert.equal(atlas.items.find(r=>h.map.endsWith(r[0]+'.webp'))[8],h.by);
});
test('trees and hillsides cut off by the upper edge of a photograph are listed as ordered spans inside the picture',()=>{
  const {V}=page();let n=0;for(const r of atlas.items){if(!r[23])continue;n++;const q=r[23],name=r[1];assert.ok(r[18]===1&&q.length%2===0&&q.length>1,name);q.forEach((v,i)=>assert.ok(Number.isInteger(v)&&v>=0&&v<=191&&(!i||v>q[i-1]),name));assert.deepEqual(V.row(r).cuts,q)}
  assert.ok(n>100,String(n));
});
test('opening the app at a place shows a real nearby scene; the same place is never asked for twice',async()=>{
  const {V,scenes,requests}=page();await V.locate(23.319,120.266);await settle();
  assert.equal(scenes.length,1);assert.ok(V.shown.distance<60);assert.ok(V.sites.length>=2);
  const n=requests.length;await V.locate(23.3191,120.2661);await settle();assert.equal(requests.length,n);
  for(const u of requests)assert.match(u,/^images\/scene\/|^https:\/\/(thumb|upload)\.wikimedia\.org\//);
});
test('a photo that cannot load is skipped for the next place, and with no network at all the built-in scene appears',async()=>{
  const broken=new Set(),a=page({fail:u=>/wikimedia/.test(u)&&!broken.has('ok')&&(broken.add(u),broken.size<=1)});
  await a.V.locate(23.319,120.266);await settle();assert.equal(a.scenes.length,1);assert.notEqual(a.V.shown.id,'home');assert.notEqual(a.V.index,-1);
  const b=page({fail:u=>/wikimedia|index\.json/.test(u)});await b.V.locate(23.319,120.266);await settle();
  assert.equal(b.V.shown.id,'home');assert.equal(b.scenes.length,1);
});
test('outside the atlas it asks Wikipedia with coordinates only, keeps landmarks with a usable photo and accepts the thumbnail host',async()=>{
  const pic=(title,o={})=>({pageid:title.length,title,pageimage:title+'.jpg',coordinates:[{lat:-6.2,lon:106.83}],thumbnail:{source:'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/x.jpg/1280px-x.jpg',width:1280,height:853},original:{source:'x'},...o});
  const wiki={query:{pages:[pic('National Monument tower'),pic('Some office'),pic('Flag tower',{pageimage:'Flag of X.jpg'}),pic('Tiny museum',{thumbnail:{source:'https://upload.wikimedia.org/x.jpg',width:300,height:200}}),pic('Old temple',{thumbnail:{source:'https://evil.example/x.jpg',width:1280,height:800}})]}};
  const a=page({wiki});await a.V.locate(-6.2,106.83);await settle();
  assert.deepEqual(Array.from(a.V.sites,s=>s.zh),['National Monument tower']);
  const q=a.requests.filter(u=>/api\.php/.test(u));assert.equal(q.length,1);assert.match(q[0],/^https:\/\/en\.wikipedia\.org\/w\/api\.php\?/);assert.match(q[0],/ggscoord=-6\.2%7C106\.83/);assert.doesNotMatch(q[0],/uid|user|name=|mail/i);
});
test('the photograph always covers the whole screen, whatever the phone and wherever you look',()=>{
  const {V}=page();
  for(const [W,H] of [[320,640],[360,703],[412,915],[703,360],[820,1180],[1440,900]])for(const asp of [.56,1.2,1.5,2.4,5])for(const hz of [.15,.3,.55])for(const fx of [.1,.5,.9])for(const top of [0,1]){
    V._cam.pan=0;const f=V.fit({asp,hz,fx,top},W,H,null);
    assert.ok(f.x<=.01&&f.x+f.w>=W-.01,`side gap ${W}x${H} ${asp}`);assert.ok(f.y<=.01,`gap below ${W}x${H}`);
    if(!top)assert.ok(f.y+f.s>=H-.01,`a photo without sky must reach the top ${W}x${H} ${asp} ${hz}`);
    if(!top)for(const frame of[{y:96,h:250},{y:240,h:180}]){const g=V.fit({asp,hz,fx,top},W,H,frame);assert.ok(g.y+g.s>=H-.01,'also behind the header of a page');assert.ok(H-g.y>=frame.y+frame.h,'and down to the lower edge of the window')}
    // pictures for sharing: the roof line lands where it was asked for, the sides and the lower part are always covered
    const p=V.posed({asp,hz,fx,top,roof:.8},W,H,{roof:H*.15,floor:H*.44});assert.ok(p.x<=.01&&p.x+p.w>=W-.01&&H-p.y>=Math.min(H,H*.44)-.01||p.s>=W/asp*1.8);if(top)assert.ok(Math.abs(H-p.y-.8*p.s-H*.15)<.01);else assert.ok(p.y+p.s>=H-.01);
  }
});
test('the weather theatre offers every scene the effects engine can play, with a drawn icon and both languages',()=>{
  const {V}=page(),S=V.scenes,fx=fs.readFileSync(path.join(root,'nature-effects.js'),'utf8'),icons=fs.readFileSync(path.join(root,'v4/icons3d.js'),'utf8');
  const modes=JSON.parse(/const previewModes=(\[[^\]]+\])/.exec(fx)[1].replace(/'/g,'"'));
  assert.deepEqual([...S.filter(s=>s.g==='w').map(s=>s.k)].sort(),modes.filter(m=>m!=='clear').sort());assert.equal(S.filter(s=>s.g==='s').length,0,'seasons are shown by real animals and flowers (v4/wild.js), not by drawn petals');
  assert.equal(S[0].k,'now');assert.equal(new Set(S.map(s=>s.k)).size,S.length);
  for(const s of S){assert.ok(s.zh&&s.en&&(s.k==='now'||s.noteZh&&s.noteEn&&Number.isFinite(s.el)&&Number.isFinite(s.az)),s.k);assert.match(icons,new RegExp("['\\s,\\[]"+s.icon+"['\\s,\\]]"),s.icon)}
  assert.match(S.find(s=>s.k==='earthquake').noteZh,/不是警報/);assert.match(S.find(s=>s.k==='earthquake').noteEn,/bukan peringatan/);
  assert.equal(V.scene,'now');assert.equal(V.playing,false);
});
test('names, authors and places from outside can never become page code',async()=>{
  const {V}=page();await V.locate(23.319,120.266);await settle();
  V.sites.forEach(s=>{s.zh='<img src=x onerror=1>'});V.shown.zh='<img src=x onerror=1>';V.shown.generic=false;
  assert.doesNotMatch(V.chip()+V.windowHtml(),/<img/);
});
