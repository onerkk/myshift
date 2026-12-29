'use strict';
/* 產生 wx-index.json：中央氣象署公開資料檔（AWS 開放資料，免授權碼）的「目錄」。
 *
 * 為什麼需要：官方檔案一個就 0.7～3 MB，手機不可能每次整份下載。網頁用 HTTP Range 只讀自己那個鄉鎮
 * （約 80 KB）、自己附近的測站（每站約 2 KB）；這份目錄記的就是每個鄉鎮、每個測站在檔案裡的位置。
 * 位置會隨檔案長度小幅移動，讀取端會依實際大小換算，找不到時再用鄰近的編號校正（見 wx-official.js）。
 *
 * 用法：node scripts/build-wx-index.cjs          下載最新檔案後重建
 *       node scripts/build-wx-index.cjs --dir X  用資料夾 X 裡已下載的檔案
 * 官方新增或裁撤測站、鄉鎮預報改版時重跑一次即可。
 */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const BASE='https://cwaopendata.s3.ap-northeast-1.amazonaws.com/',root=path.resolve(__dirname,'..');
const at=process.argv.indexOf('--dir'),dir=at>0?path.resolve(process.argv[at+1]):fs.mkdtempSync(path.join(os.tmpdir(),'wx-index-'));
function read(key){
  const file=path.join(dir,path.basename(key));
  if(!fs.existsSync(file))execFileSync('curl',['-sf','-m','120','-o',file,BASE+key]);
  return fs.readFileSync(file);
}
const offsets=(buf,marker)=>{const m=Buffer.from(marker),o=[];for(let i=buf.indexOf(m);i>=0;i=buf.indexOf(m,i+m.length))o.push(buf.lastIndexOf('{',i));return o};
const r3=v=>Math.round(Number(v)*1000);
const out={made:new Date().toISOString(),towns:{},wx:null,rain:null};
for(let id=1;id<=85;id+=4){
  const code=n=>String(n).padStart(3,'0'),a=read(`Forecast/F-D0047-${code(id)}.json`),b=read(`Forecast/F-D0047-${code(id+2)}.json`);
  const L=JSON.parse(a).cwaopendata.Dataset.Locations,W=JSON.parse(b).cwaopendata.Dataset.Locations,oa=offsets(a,'"LocationName":'),ob=offsets(b,'"LocationName":');
  const same=L.Location.every((x,i)=>x.Geocode===W.Location[i].Geocode);
  if(!same||oa.length!==L.Location.length||ob.length!==oa.length)throw Error('鄉鎮順序不一致：'+L.LocationsName);
  out.towns[L.LocationsName]={id,size:[a.length,b.length],list:L.Location.map((x,i)=>[x.Geocode,x.LocationName,r3(x.Latitude),r3(x.Longitude),oa[i],ob[i]])};
}
/* 每個鄉鎮代表點的地面高度（公尺）。人在山上時，官方鄉鎮預報要依高差換算（wx-blend.js 的 RISE）。 */
{
  const all=Object.values(out.towns).flatMap(c=>c.list);
  for(let i=0;i<all.length;i+=90){
    const q=all.slice(i,i+90),u='https://api.open-meteo.com/v1/elevation?latitude='+q.map(x=>(x[2]/1000).toFixed(3)).join(',')+'&longitude='+q.map(x=>(x[3]/1000).toFixed(3)).join(',');
    const e=JSON.parse(execFileSync('curl',['-sf','-m','60',u])).elevation;if(!Array.isArray(e)||e.length!==q.length||e.some(v=>!Number.isFinite(v)))throw Error('高度讀取失敗');
    q.forEach((x,k)=>x.push(Math.round(e[k])));
  }
}
function stations(key,withAltitude){
  const buf=read(key),d=JSON.parse(buf).cwaopendata,ds=d.dataset||d.Dataset,o=offsets(buf,'"StationName":');
  if(o.length!==ds.Station.length)throw Error('測站數不一致：'+key);
  const rows=ds.Station.map((s,i)=>{const c=s.GeoInfo.Coordinates.find(q=>q.CoordinateName==='WGS84'),row=[s.StationId,r3(c.StationLatitude),r3(c.StationLongitude)];if(withAltitude)row.push(Math.round(Number(s.GeoInfo.StationAltitude)||0));return row});
  // 每筆長度幾乎相同，只記每 40 筆的實際位置，中間用內插
  const marks=[];for(let i=0;i<o.length;i+=40)marks.push(o[i]);marks.push(o[o.length-1]);
  return {size:buf.length,step:40,marks,list:rows.map(r=>r.join(',')).join(';')};
}
out.wx=stations('Observation/O-A0003-001.json',true);
out.rain=stations('Observation/O-A0002-001.json',false);
const file=path.join(root,'wx-index.json');fs.writeFileSync(file,JSON.stringify(out)+'\n');
console.log(`wx-index.json ${fs.statSync(file).size} bytes · ${Object.values(out.towns).reduce((n,c)=>n+c.list.length,0)} 鄉鎮 · ${out.wx.list.split(';').length} 氣象站 · ${out.rain.list.split(';').length} 雨量站`);
