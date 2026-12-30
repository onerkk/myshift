'use strict';
/* The night sky is computed, not painted. Reference: astropy 7 (JPL-quality ephemeris) for 23.32 N 120.26 E, no refraction. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),raw=JSON.parse(fs.readFileSync(path.join(root,'images/scene/stars.json'),'utf8'));
require('../v4/heaven.js');const H=globalThis.MyShiftHeaven;H._load(H.unpack(raw));
const REF=[
  {"t": "2026-12-30T10:40:00Z", "mercury": [250.393, -18.968], "venus": [280.09, -59.38], "mars": [50.374, -40.401], "jupiter": [58.213, -28.706], "saturn": [206.207, 65.451], "moon": [43.378, -66.222], "sun": [251.686, -17.285], "Sirius": [108.325, 0.089], "Capella": [48.988, 36.766], "Vega": [309.244, 7.329], "Rigel": [110.947, 23.625], "elong": 93.84},
  {"t": "2026-12-30T21:00:00Z", "mercury": [108.639, -21.893], "venus": [119.338, 22.895], "mars": [224.817, 73.093], "jupiter": [252.491, 63.948], "saturn": [328.841, -62.097], "moon": [155.729, 55.945], "sun": [106.573, -22.325], "Sirius": [247.7, 8.243], "Capella": [314.691, 13.327], "Vega": [48.999, 3.688], "Rigel": [264.652, -8.343], "elong": 88.62},
  {"t": "2026-06-15T13:00:00Z", "mercury": [298.614, -6.385], "venus": [291.366, 5.036], "mars": [346.961, -48.335], "jupiter": [293.344, -0.354], "saturn": [47.082, -53.433], "moon": [313.122, -19.665], "sun": [313.797, -26.166], "Sirius": [263.987, -31.348], "Capella": [332.561, -11.506], "Vega": [58.019, 36.999], "Rigel": [285.023, -48.94], "elong": 6.53},
  {"t": "2027-03-01T12:00:00Z", "mercury": [277.226, -47.354], "venus": [276.09, -68.275], "mars": [88.064, 41.469], "jupiter": [92.251, 48.871], "saturn": [271.409, 4.565], "moon": [110.796, -75.808], "sun": [273.781, -27.897], "Sirius": [176.633, 49.871], "Capella": [329.858, 62.293], "Vega": [359.885, -27.878], "Rigel": [214.678, 52.739], "elong": 75.74},
  {"t": "2028-09-20T20:00:00Z", "mercury": [81.646, -45.503], "venus": [79.823, 16.426], "mars": [78.569, 22.95], "jupiter": [75.721, -32.608], "saturn": [245.706, 66.936], "moon": [83.678, -55.234], "sun": [77.463, -25.275], "Sirius": [131.141, 33.26], "Capella": [29.659, 62.494], "Vega": [328.984, -17.941], "Rigel": [147.982, 53.691], "elong": 30.3}
];
const LAT=23.32,LON=120.26,R=Math.PI/180,apart=(a,b)=>Math.acos(Math.min(1,Math.sin(a[1]*R)*Math.sin(b[1]*R)+Math.cos(a[1]*R)*Math.cos(b[1]*R)*Math.cos((a[0]-b[0])*R)))/R;
test('planets, sun and moon stand where an independent ephemeris puts them',()=>{
  for(const r of REF){const b=H.bodies(Date.parse(r.t),LAT,LON),at={moon:b.moon,sun:b.sun};for(const p of b.list)at[p.k]=p;
    for(const k of ['mercury','venus','mars','jupiter','saturn','moon','sun']){const el=r[k][1];if(el>-.8&&el<8)continue; // near the horizon the air itself lifts them by up to half a degree
      assert.ok(apart([at[k].az,at[k].el],r[k])<.14,r.t+' '+k+' '+apart([at[k].az,at[k].el],r[k]).toFixed(3))}
    // the reference phase is seen from the ground, ours from the centre of the Earth: up to one degree apart, under one per cent of the disc
    assert.ok(Math.abs(b.moon.elong-r.elong)<1.05,r.t+' moon phase');assert.ok(Math.abs(b.moon.lit-(1-Math.cos(r.elong*R))/2)<.01)}
});
test('bright stars rise and set at the right place, and low ones are lifted by refraction',()=>{
  const zh={Sirius:'天狼星',Capella:'五車二',Vega:'織女星',Rigel:'參宿七'};
  for(const r of REF){const s=H.sky(Date.parse(r.t),LAT,LON);for(const k in zh){const n=s.names.find(q=>q.zh===zh[k]);if(r[k][1]<-1){assert.equal(n,undefined,r.t+' '+k+' is below the horizon');continue}assert.ok(n,k);
    const d=apart([n.az,n.el],r[k]);assert.ok(d<(r[k][1]>12?.11:.62),r.t+' '+k+' '+d.toFixed(3));if(r[k][1]<12)assert.ok(n.el>r[k][1])}}
});
test('the moon shows the face of that evening: full on 24 December 2026, a thin smile low in the west on 12 January 2027',()=>{
  const full=H.bodies(Date.parse('2026-12-24T11:30:00Z'),LAT,LON).moon,thin=H.bodies(Date.parse('2027-01-12T10:40:00Z'),LAT,LON).moon;
  assert.ok(full.lit>.99);assert.ok(thin.lit>.14&&thin.lit<.23&&thin.waxing);assert.ok(thin.az>225&&thin.az<270);
  assert.ok(Math.abs(thin.limb-180)<25,'lit from below, as seen from Taiwan: '+thin.limb);for(const m of [full,thin])assert.ok(m.size>.48&&m.size<.57);
});
test('the star list is complete and named in both languages; constellation lines stay on the sphere',()=>{
  const S=H.unpack(raw);assert.equal(S.n,raw.n);assert.ok(S.n>1100);assert.ok(Math.min(...S.mag)<-1.3&&Math.max(...S.mag)<=4.8);
  for(const [i,zh,id] of S.names){assert.ok(i>=0&&i<S.n&&zh&&id);assert.match(zh,/[\u4e00-\u9fff]/)}assert.ok(S.con.length>=40);
  const f=H.figures(Date.parse('2026-12-30T13:00:00Z'),LAT,LON);assert.equal(f.length,S.con.length);for(const c of f)for(const l of c.lines)for(const [az,el] of l)assert.ok(az>=0&&az<=360&&el>=-90&&el<=90.5,c.zh);
  const orion=f.find(c=>c.zh==='獵戶座');assert.ok(orion.lines.flat().every(([az,el])=>el>5&&az>80&&az<200),'Orion stands in the east-south at 21:00 on 30 December');
});
test('the 24-hour strip: each star is drawn when it crosses due south, at the height it then has',()=>{
  const from=Date.parse('2026-12-30T10:00:00Z'),L=H.transits(from,from+864e5,LAT,LON);assert.ok(L.length>600);
  for(const s of L.filter((_,i)=>i%37===0)){assert.ok(s.ms>=from&&s.ms<=from+864e5);const k=H.sky(s.ms,LAT,LON);let best=9;for(let i=0;i<k.n;i++)best=Math.min(best,apart([k.data[i*4],k.data[i*4+1]],[180,s.el]));assert.ok(best<.35,'a star really stands due south then: '+best.toFixed(2))}
  const sirius=L.reduce((a,b)=>b.mag<a.mag?b:a);assert.ok(Math.abs(sirius.el-(90-LAT-16.75))<.2);const h=new Date(sirius.ms+8*36e5).getUTCHours();assert.ok(h===0||h===23,'Sirius is due south around midnight at the end of December: '+h);
});
test('the phase is named as people name it, in both languages',()=>{
  const at=t=>H.bodies(Date.parse(t),LAT,LON).moon,name=t=>H.phase(at(t))[0];
  assert.equal(name('2026-12-24T12:00:00Z'),'滿月');assert.equal(name('2026-12-30T19:00:00Z'),'下弦月');assert.equal(name('2027-01-04T12:00:00Z'),'殘月');assert.equal(name('2027-01-07T20:00:00Z'),'新月');assert.equal(name('2027-01-11T10:00:00Z'),'眉月');assert.equal(name('2027-01-18T12:00:00Z'),'盈凸月');assert.equal(name('2026-12-27T12:00:00Z'),'虧凸月');
  assert.match(H.icon(Date.parse('2026-12-24T12:00:00Z'),LAT,LON,108),/^<real-moon ms="\d+" lat="23\.32" lon="120\.26" size="108"><canvas aria-hidden="true"><\/canvas><small>滿月 100%<\/small><\/real-moon>$/);
});
