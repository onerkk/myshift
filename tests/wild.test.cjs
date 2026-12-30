'use strict';
/* Ecology shows real records only: every film, call, place and number has a source. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),at=(...p)=>path.join(root,...p),read=f=>fs.readFileSync(at(f),'utf8'),index=JSON.parse(read('wild/index.json')),fx=read('nature-effects.js');
function page(lang='zh',opt={}){
  const nodes={'[data-wild-chip]':[],'[data-wild-tile]':[],'[data-wild-hero]':[]};
  const c={console:{log(){}},URL,URLSearchParams,AbortController,Response:globalThis.Response,setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},Math,Date,JSON,Promise,lang,innerWidth:360,innerHeight:703,devicePixelRatio:3,
    location:{href:'https://onerkk.github.io/myshift/'},matchMedia:()=>({matches:false,addEventListener(){}}),HTMLElement:class{},customElements:{define(){},get(){}},IntersectionObserver:class{observe(){}disconnect(){}},
    document:{addEventListener(){},querySelector:()=>null,querySelectorAll:s=>nodes[s]||[],createElement:()=>({style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},addEventListener(){},append(){},querySelector:()=>null}),body:{classList:{add(){},remove(){},contains:()=>false}},hidden:false},
    addEventListener(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},fetch:opt.fetch||(async()=>{throw Error('offline')}),isFxEnabled:()=>true,localStorage:{getItem:()=>null,setItem(){}}};
  c.window=c;c.self=c;vm.createContext(c);vm.runInContext(read('v4/wild.js'),c,{filename:'v4/wild.js'});return c;
}
test('every film and call exists, is named, licensed and credited, and nothing on disk is unaccounted for',()=>{
  const F=new Set(),C=new Set(),credits=read('wild/CREDITS.md');assert.ok(Object.keys(index.s).length>=90);
  for(const [id,e] of Object.entries(index.s)){assert.match(id,/^\d+$/);
    if(e.k){F.add(e.k);for(const x of ['.mp4','.webp','-s.webp'])assert.ok(fs.existsSync(at('wild/f/'+e.k+x)),e.k+x);assert.ok(fs.statSync(at('wild/f/'+e.k+'.mp4')).size<1.9e6,e.k+' is light enough for mobile data')}
    if(e.c){C.add(e.c.k);assert.ok(fs.existsSync(at('wild/c/'+e.c.k+'.mp3')),e.c.k);assert.equal(e.c.w.length,54);assert.ok(e.c.w.every(v=>v>=0&&v<=99)&&Math.max(...e.c.w)>40);assert.ok(e.c.d>1.5&&e.c.d<30)}
    for(const q of [e.k?e:null,e.c].filter(Boolean)){assert.ok(q.by&&q.zhAt&&q.idAt,id);assert.match(q.url,/^https:\/\//);assert.match(q.lic,/^(CC0|CC BY(-SA|-NC|-NC-SA)?( \d\.\d)?( NL)?|Public domain)/,q.lic);assert.doesNotMatch(q.lic,/ND/);assert.ok(credits.includes(q.by),'credited: '+q.by)}
    if(e.h){assert.equal(e.h.length,24);assert.equal(e.m.length,12)}
    if(e.fly)assert.ok(fs.existsSync(at('wild/a/'+e.fly.split(' ')[0]+'.webp')),e.fly);
  }
  assert.deepEqual(fs.readdirSync(at('wild/f')).filter(f=>f.endsWith('.mp4')).map(f=>f.slice(0,-4)).sort(),[...F].sort());assert.deepEqual(fs.readdirSync(at('wild/c')).map(f=>f.slice(0,-4)).sort(),[...C].sort());
  assert.ok(index.live.length>=6);for(const l of index.live){assert.match(l.id,/^[\w-]{11}$/);assert.ok(l.zh&&l.en&&l.what&&l.whatId&&l.by);assert.ok(l.lat>21.5&&l.lat<26.5&&l.lon>118&&l.lon<122.5)}
});
test('the drawn, foreign and generated material is gone for good',()=>{
  for(const f of ['nature-taiwan.js','nature-photos.js','images/fx','images/nature-photo','images/atmosphere/lagoon-day.webp','images/atmosphere/frost-glass.webp','images/atmosphere/glass-impact.webp','audio/nature/birds.mp3','audio/nature/crickets.mp3'])assert.ok(!fs.existsSync(at(f)),f);
  assert.doesNotMatch(fx,/drawAnimals|drawBotany|drawRice|drawButterflies|petal|sprite\(|images\/fx/);
  const used=[];for(const f of [...fs.readdirSync(root),...fs.readdirSync(at('v4')).map(f=>'v4/'+f)].filter(f=>/\.(js|css|html)$/.test(f)&&!/^(sw|update)\./.test(f)))for(const m of read(f).matchAll(/images\/(fx|nature-photo)\/|atmosphere\/(lagoon|frost|glass)/g))used.push(f+' '+m[0]);assert.deepEqual(used,[]);
  for(const k of ['day','night','overcast','storm'])assert.ok(fs.existsSync(at('images/scene/plate-'+k+'.webp')));
});
test('the day is divided without gaps in every month; months wrap around the year',()=>{
  const {MyShiftWild:W}=page();for(let m=1;m<=12;m++){const all=['dawn','day','dusk','night'].flatMap(k=>[...W.hoursOf(k,m)]).sort((a,b)=>a-b);assert.deepEqual(all,[...Array(24).keys()],'month '+m);for(let h=0;h<24;h++)assert.ok(W.hoursOf(W.segOf(h,m),m).includes(h))}
  assert.deepEqual([...W.around(1)],[12,1,2]);assert.deepEqual([...W.around(12)],[11,12,1]);assert.deepEqual([...W.around(6)],[5,6,7]);
});
test('dates and directions read naturally in both languages; a missing time is not shown as midnight',()=>{
  const now=new Date(2026,11,30,18),zh=page().MyShiftWild,id=page('id').MyShiftWild,o=(d,t)=>({observed_on:d,time_observed_at:t});
  assert.equal(zh.dayText(o('2026-12-30','2026-12-30T13:58:00+08:00'),now),'今天 13:58');assert.equal(zh.dayText(o('2026-12-29'),now),'昨天');assert.equal(zh.dayText(o('2026-12-27','2026-12-27T00:00:00+08:00'),now),'12/27');
  assert.equal(id.dayText(o('2026-12-27','2026-12-27T16:25:00+08:00'),now),'27/12 16:25');assert.equal(zh.dayText(o('2025-03-25'),now),'2025/3/25');assert.equal(zh.dayText({},now),'');
  assert.ok(Math.abs(zh.bearing(23,120,24,120))<.01);assert.ok(Math.abs(zh.bearing(23,120,23,121)-90)<.5);assert.ok(Math.abs(zh.km(23,120,24,120)-111.2)<.3);
});
test('names, places and authors from outside can never become page code',()=>{
  const c=page(),W=c.MyShiftWild,x='<img src=x onerror=1>',pic={p:{id:1,url:'https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg',license_code:'cc-by',original_dimensions:{width:900,height:600}},o:{observed_on:'2026-12-30',place_guess:x,user:{login:x,name:x}}},r={id:1,set:'a',name:x,sci:x,n:3,pics:[pic],face:'https://static.inaturalist.org/a.jpg'};
  W._set({lat:23.32,lon:120.26},{list:[r],radius:20,total:3},{list:[{...r,set:'b',id:2}],radius:20,total:3});
  for(const h of [W.chip(),W.card(),W.tile('a'),W.tile('b')])assert.doesNotMatch(h,/<img src=x/);assert.match(W.chip(),/&lt;img/);
});
test('a place is sent rounded to about one kilometre, never the exact position, and without cookies',async()=>{
  const asked=[],c=page('zh',{fetch:async(u,o)=>{asked.push([String(u),o]);if(/index\.json/.test(u))return{ok:true,json:async()=>index};return{ok:true,status:200,text:async()=>'{"total_results":0,"results":[]}',json:async()=>({results:[]})}}});
  c.wxData={lat:23.321847,lon:120.258133};await c.MyShiftWild.load('a').catch(()=>{});await c.MyShiftWild.load('b').catch(()=>{});await new Promise(r=>setTimeout(r,20));
  const out=asked.filter(q=>/^https/.test(q[0]));assert.ok(out.length>=2);
  assert.ok(out.every(q=>/locale=zh-TW&preferred_place_id=7887/.test(q[0])));
  const far=[],d=page('id',{fetch:async u=>{far.push(String(u));if(/index\.json/.test(u))return{ok:true,json:async()=>index};return{ok:true,status:200,text:async()=>JSON.stringify({total_results:20,results:[{count:9,taxon:{id:1,name:'Recurvirostra avosetta',preferred_common_name:null,english_common_name:'Pied Avocet',iconic_taxon_name:'Aves',default_photo:{url:'https://static.inaturalist.org/square.jpg',license_code:'cc-by'}}}]})}}});
  d.wxData={lat:23.3,lon:120.2};await d.MyShiftWild.load('a').catch(()=>{});assert.ok(far.some(u=>/locale=id&preferred_place_id=6966/.test(u)),'Indonesian readers get Indonesian names');assert.equal(d.MyShiftWild.data.a.list[0].name,'Pied Avocet');
  for(const [u,o] of out){assert.match(u,/^https:\/\/api\.inaturalist\.org\/v2\//);assert.match(u,/lat=23\.32&lng=120\.26&/);assert.doesNotMatch(u,/23\.321|120\.258/);assert.equal(o.credentials,'omit')}
});
test('on mobile data the rotating card fetches two films by itself, then only what is asked for; at home there is no limit',async()=>{
  const run=async type=>{let n=0;const c=page('zh',{fetch:async()=>{n++;return{ok:true,clone(){return this},blob:async()=>({})}}});c.navigator={connection:{type}};for(let i=0;i<6;i++)await c.MyShiftWild.grab('wild/f/x'+i+'.mp4').catch(()=>{});return n};
  assert.equal(await run('cellular'),2);assert.equal(await run('wifi'),6);assert.equal(await run(undefined),6);
});
test('each season is stood for by the species most of its own, once, and only with a photo that may be shown',()=>{
  const {MyShiftWild:W}=page(),photo=(by,lic='cc-by-nc')=>({url:'https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg',license_code:lic,attribution:`(c) ${by}, some rights reserved`}),x=(id,name,count,p=photo('甲'))=>({count,taxon:{id,name,preferred_common_name:name,default_photo:p}});
  const all=[[x(1,'留鳥',50),x(2,'春客',20),x(9,'不能用',90,photo('乙',null))],[x(1,'留鳥',50),x(3,'夏蛙',18)],[x(1,'留鳥',50),x(4,'秋蜓',16)],[x(1,'留鳥',50),x(5,'冬鷗',30)]],r=W.representative(all);
  assert.deepEqual([...r].map(q=>q.name),['春客','夏蛙','秋蜓','冬鷗']);assert.deepEqual([...r].map(q=>q.m),[4,7,10,1]);assert.ok([...r].every(q=>q.by==='甲'&&/CC BY-NC/.test(q.lic)));assert.equal(W.representative([[],[],[],[]]).filter(Boolean).length,0);
});
test('every weather preview is a small picture of the real scene',()=>{
  const names=[...read('v4/more.js').matchAll(/pic\('?([a-z]+)'?\)/g)],dir=fs.readdirSync(at('images/scene/t'));assert.equal(dir.length,16);for(const f of dir)assert.ok(fs.statSync(at('images/scene/t/'+f)).size<12000,f);assert.match(read('images/scene/ATTRIBUTION.md'),/`t\/\*\.webp`/);
});
