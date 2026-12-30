'use strict';
/* Lightning is real: it flashes only for strikes the weather agency has just located near the user. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'v4/bolt.js'),'utf8'),MIN=6e4;
function page(o={}){const c={console,Date,Math,JSON,Number,String,Promise,Response,Blob,DecompressionStream,DataView,Uint8Array,TextDecoder,AbortController,setTimeout,clearTimeout,setInterval:()=>0,lang:o.lang||'zh',navigator:{},wxData:{lat:23.3218,lon:120.2581},fetch:o.fetch};c.window=c;vm.createContext(c);vm.runInContext(src,c,{filename:'v4/bolt.js'});return c}
const crc=b=>zlib.crc32?zlib.crc32(b):0;
function zip(name,text){const n=Buffer.from(name),d=Buffer.from(text),z=zlib.deflateRawSync(d),h=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(8,6+2);h.writeUInt16LE(n.length,26); // sizes only in the central directory, as streaming writers do
  c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(8,10);c.writeUInt32LE(crc(d),16);c.writeUInt32LE(z.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(0,42);
  e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(46+n.length,12);e.writeUInt32LE(30+n.length+z.length,16);const b=Buffer.concat([h,n,z,c,n,e]);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const mark=(k,when,lon,lat)=>`<Placemark>\n<name>${k}閃電</name>\n<description>閃電種類: ${k}</description><TimeStamp><when>${when}</when ></TimeStamp><Point><coordinates>${lon},${lat},0</coordinates></Point>\n</Placemark>\n`;
const doc=(end,rows)=>`<?xml version="1.0"?><kml><Document><name>中央氣象署閃電資料: 2026-08-06 16:05 ~ ${end}</name><Folder><name>閃電資料 (2筆)</name>${rows}</Folder></Document></kml>`;
const END=Date.UTC(2026,7,6,9,5);
test('the real file of a quiet evening reads as no strikes, not as an error',async()=>{
  const {MyShiftBolt:B}=page(),real=`<?xml version="1.0" encoding="UTF-8"?><kml><Document><Schema name="中央氣象署閃電資料" id="x"></Schema><name>中央氣象署閃電資料: 2026-12-30 21:45 ~ 2026-12-30 22:45</name><Folder><name>閃電資料 (0筆)</name></Folder></Document></kml>`;
  const d=B.parse(await B.unzip(zip('doc.kml',real)));assert.equal(d.list.length,0);assert.equal(d.end,Date.UTC(2026,11,30,14,45));assert.equal(B.summary(d,{lat:23.3,lon:120.2},d.end+2*MIN),null);assert.equal(B.card().includes('hidden'),true);
});
test('strikes keep their time, place and kind; records that cannot be read are skipped',()=>{
  const {MyShiftBolt:B}=page(),d=B.parse(doc('2026-08-06 17:05',mark('對地','2026-08-06T09:01Z','120.301','23.402')+mark('雲間','2026-08-06T08:59Z','120.2','23.1')+mark('對地','壞掉','120.3','23.4')+mark('對地','2026-08-06T09:02Z','0','0')));
  assert.equal(d.end,END);assert.equal(d.list.length,2);assert.equal(d.list[0].ground,false);assert.equal(d.list[1].ground,true);assert.equal(d.list[1].t,Date.UTC(2026,7,6,9,1));
});
test('distance, direction, warning level and trend come from the strikes themselves',()=>{
  const {MyShiftBolt:B}=page(),p={lat:23.3218,lon:120.2581},at=(k,age)=>({t:END-age*MIN,lat:p.lat+k/111.2,lon:p.lon,ground:true}),S=(...l)=>B.summary({list:l,end:END},p,END+2*MIN);
  let s=S(at(8,3));assert.ok(Math.abs(s.close.km-8)<.1);assert.ok(s.close.dir<1||s.close.dir>359);assert.equal(s.level,2);assert.equal(s.trend,0,'one strike says nothing about movement');
  assert.equal(S(at(15,3)).level,1);assert.equal(S(at(33,3)).level,0);assert.equal(S(at(60,3)),null);assert.equal(S(at(8,45)),null,'older than half an hour');
  assert.equal(S(...[25,24,26,25,24].map(k=>at(k,20)),...[9,8,10,9,9].map(k=>at(k,4))).trend,-1);assert.equal(S(...[5,6,5,6,5].map(k=>at(k,20)),...[19,18,20,19,19].map(k=>at(k,4))).trend,1);
  assert.equal(B.summary({list:[at(8,3)],end:END},p,END+40*MIN),null,'a file that stopped updating is not shown as now');
});
test('only the newly published five minutes are replayed, once, and never as rapid flashing',()=>{
  const {MyShiftBolt:B}=page(),p={lat:23.3218,lon:120.2581},now=END+80e3,L=[];for(let i=0;i<300;i++)L.push({t:END-(i%5)*MIN,lat:p.lat+.02+i*.0005,lon:p.lon,ground:!!(i%2)});L.push({t:END-20*MIN,lat:p.lat,lon:p.lon,ground:true});
  const q=[...B.plan({list:L,end:END},p,now)];assert.ok(q.length>20);assert.ok(q.every(s=>s.go>=now&&s.go<=now+6*MIN+1));assert.ok(q.every(s=>END-s.t<=5*MIN));for(let i=1;i<q.length;i++)assert.ok(q[i].go-q[i-1].go>=2400);
  const key=l=>l.map(s=>s.t+'|'+s.go).join();assert.equal(key([...B.plan({list:L,end:END},p,now)]),key(q),'the same file adds nothing');
  const next=[...B.plan({list:[...L,{t:END+2*MIN,lat:p.lat+.1,lon:p.lon,ground:true}],end:END+5*MIN},p,now+5*MIN)];assert.equal(next.filter(s=>s.t>END).length,1);assert.equal(next.filter(s=>s.t<=END&&s.go>now+5*MIN+500).length,q.filter(s=>s.go>now+5*MIN+500).length);
});
const view={center:0,head:0,gaze:[-20,-8,40,60],rain:0,day:0,on:true};
test('no strike, no flash; a real one flashes at its true bearing, size and once',()=>{
  const {MyShiftBolt:B}=page(),p={lat:23.3218,lon:120.2581};let any=false;for(let t=0;t<900;t+=.1)any=any||!!B.step({...view,time:t,now:END+t*1000,sim:false});assert.equal(any,false,'fifteen quiet minutes stay dark');
  B._reset();B._set({list:[{t:END-MIN,lat:p.lat+2/111.2,lon:p.lon+.35/111.2*2,ground:true}],end:END},p);const go=B.queue[0].go;let first=null,peak=0,n=0,on=false;
  for(let k=0;k<4000;k++){const t=100+k/30,r=B.step({...view,time:t,now:go-3000+k*1000/30,sim:false});if(r){first=first||r;peak=Math.max(peak,r.glow);if(!on)n++;on=true}else on=false}
  assert.equal(n,1);assert.ok(peak>.7);assert.ok(first.bolt);assert.ok(Math.abs(first.bolt.az-20)<9,'to the north by east: '+first.bolt.az);assert.ok(first.bolt.top>26&&first.bolt.top<34,'a cloud base 1.25 km up, 2 km away');
});
test('the light of the sky swells and fades once per flash; far strikes are small, dim and late',()=>{
  const {MyShiftBolt:B}=page();let t=0,prev=0,rises=0,up=false,flashes=0,lit=false,min=9,last=-9;const seen=[];
  for(;t<400;t+=1/60){const r=B.step({...view,time:t,now:0,sim:true}),g=r?r.glow:0;if(g>prev+1e-6&&!up){up=true;rises++}else if(g<prev)up=false;if(g>.05&&!lit){lit=true;flashes++;min=Math.min(min,t-last);last=t;seen.push(r)}else if(g<.01)lit=false;prev=g}
  assert.ok(flashes>20&&flashes<70);assert.ok(rises<=flashes+8,'no flicker of the whole sky');assert.ok(min>2,'at least two seconds apart');
  const near=seen.filter(r=>r.km<2),far=seen.filter(r=>r.km>5);assert.ok(near.length&&far.length);
});
test('the photographed strikes are where the sheet says',()=>{
  const {MyShiftBolt:B}=page(),b=fs.readFileSync(path.join(root,'images/scene/bolts.webp'));assert.ok(b.length<8e4);assert.equal(b.toString('latin1',8,12),'WEBP');assert.equal(B.CELL.length,4);for(const c of B.CELL){assert.ok(c[0]>=0&&c[0]+c[2]<=1&&c[1]>=0&&c[1]+c[3]<=1);assert.ok(c[5]>0&&c[5]<1&&c[6]>0&&c[6]<1)}
  const gl=fs.readFileSync(path.join(root,'sky-gl.js'),'utf8');assert.doesNotMatch(gl,/Procedural bolt|vec2 bolt\(/);assert.match(fs.readFileSync(path.join(root,'images/scene/ATTRIBUTION.md'),'utf8'),/bolts\.webp/);
});
test('Indonesian says the same',()=>{const c=page({lang:'id'}),p={lat:23.3218,lon:120.2581};c.MyShiftBolt._set({list:[{t:Date.now()-3*MIN,lat:p.lat+.06,lon:p.lon,ground:true}],end:Date.now()-MIN},p);const h=c.MyShiftBolt.card();assert.match(h,/Petir terdekat/);assert.match(h,/Arah utara/);assert.match(h,/Masuk|masuk/)});
