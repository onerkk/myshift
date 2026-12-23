const F=require('../../radar/field.js'),fs=require('fs');const n=1536;
const T=fs.readdirSync('raw').map(f=>+f.split('.')[0]).sort();
const all=T.map(t=>{const px=fs.readFileSync(`raw/${t}.rgba`),d=new Uint8Array(n*n);const t0=performance.now();const h=F.decode(px,d,0,n,n,n);return{time:t,data:d,h,ms:performance.now()-t0}});
console.log('decode ms',all.map(a=>a.ms|0).join(),'cover',(all[0].h/n/n).toFixed(3));
const kmpp=573/512; // roughly, at 23.7N
function csi(pred,obs,th){let a=0,b=0,c=0;for(let y=20;y<n-20;y+=3)for(let x=20;x<n-20;x+=3){const o=F.dec(obs[y*n+x])>=th,p=pred(x,y)>=th;if(o&&p)a++;else if(p)b++;else if(o)c++}return a/(a+b+c)}
// tolerance version: "will it rain within ~5 km"
const R={};
for(let k=6;k<all.length-1;k++){
  const fr=all.slice(k-6,k+1).map(f=>({minutes:(f.time-all[k].time)/60,data:f.data}));const t0=performance.now();const m=F.motion(fr,n);const ms=performance.now()-t0;
  const sp=Math.hypot(m.mean.u,m.mean.v)*60*kmpp,dir=(Math.atan2(m.mean.u,-m.mean.v)*180/Math.PI+360)%360;
  console.log('t',k,'motion ms',ms|0,'speed',sp.toFixed(1),'km/h dir',dir.toFixed(0),'vec',m.count,'spread',(m.spread*60*kmpp).toFixed(1),'w',m.weight.toFixed(2));
  for(let l=1;k+l<all.length&&l<=6;l++){const o=all[k+l].data;(R[l]=R[l]||[]).push([15,30].map(th=>[csi((x,y)=>F.dec(F.sample(fr,m,n,x,y,l*10)),o,th),csi((x,y)=>F.dec(all[k].data[y*n+x]),o,th)]))}
}
for(const l in R)console.log('+'+l*10,'n',R[l].length,[0,1].map(i=>['>=15','>=30'][i]+' extrap '+(R[l].reduce((s,q)=>s+q[i][0],0)/R[l].length).toFixed(3)+' persist '+(R[l].reduce((s,q)=>s+q[i][1],0)/R[l].length).toFixed(3)).join(' | '));
