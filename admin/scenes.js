/* 管理後台的三個 3D 場景。資料由 views.js 給，這裡只負責擺放、動作與點選。 */
(function(root){
'use strict';
const G=root.AdminStage,R=root.AdminRoster;if(!G||!G.mount)return;
const rgb=G.rgb,light=()=>document.documentElement.dataset.theme==='light',mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const TONE={'早':'#3fd08f','中':'#f5a83c','晚':'#7f6bf0','休':'#6f8ba6'};
const PLATE={'早':['#6fbf9f','#9fdcc3'],'中':['#c99a5b','#f0d09c'],'晚':['#474c94','#a7a5e6'],'休':['#4c7a58','#a6d3a0'],'':['#3c5f80','#b4cbdb']};
const plate=k=>rgb((PLATE[k]||PLATE[''])[light()?1:0]),table=()=>light()?rgb('#c3d3df'):rgb('#132a45');
const now=()=>performance.now();
/* ── 人力沙盤：groups=[{id,tone,people:[{id,color,hat,ghost,ring}]}]，同一個人換組時會走過去 ── */
const SP=.60,men=new Map();let crewSc=null;
function crew(host,groups,opt){
  const asp=(host.clientWidth||340)/(host.clientHeight||300),wide=asp>1.75,big=Math.max(1,...groups.map(g=>g.people.length));
  const per=opt.per||(groups.length<=3?0:Math.max(2,Math.round(Math.sqrt(groups.length*asp*.8))));
  let rows;if(opt.rows&&!wide)rows=opt.rows;else if(!per||wide&&groups.length<5)rows=[groups.map((_,i)=>i)];else{rows=[];for(let i=0;i<groups.length;i+=per)rows.push(groups.slice(i,i+per).map((_,j)=>i+j))}
  const full=rows.map(r=>r.length),maxRow=Math.max(...full);
  const dim=groups.map((g,i)=>{const alone=rows.find(r=>r.includes(i)).length<maxRow,n=Math.max(1,g.people.length),c=n<=4?Math.max(opt.min||3,n):Math.min(alone?12:7,Math.ceil(Math.sqrt(Math.max(n,opt.even?big:0)*(alone?5:2.1))));return{c,r:Math.ceil(n/c)}});
  rows.forEach(r=>{const m=Math.max(...r.map(i=>dim[i].r));r.forEach(i=>dim[i].r=m)});
  if(opt.even){const c=Math.max(...dim.map(d=>d.c)),m=Math.max(...dim.map(d=>d.r));dim.forEach(d=>{d.c=c;d.r=m})}
  const back=opt.props===false?.52:.78,W=d=>d.c*SP+.34,H=d=>d.r*SP+.30+back,gap=.30,fr=.80,rowW=rows.map(r=>r.reduce((s,i)=>s+W(dim[i]),0)+gap*(r.length-1)),TW=Math.max(...rowW);
  // 標籤是固定的像素大小，平台縮小時列距要跟著加大，才不會蓋到後面的人
  const px=(host.clientWidth||340)/(TW+.9),gz=Math.max(opt.gz||1.0,(opt.props===false?72:44)/(px*Math.sin(opt.pitch||.70)));
  // 同一列的平台補到一樣寬，桌面才整齊
  const isl=[];let z=0;const depth=rows.map(r=>H(dim[r[0]])),TD=depth.reduce((a,b)=>a+b,0)+gz*(rows.length-1);z=-TD/2;
  rows.forEach((r,ri)=>{const add=(TW-rowW[ri])/r.length;let x=-TW/2;r.forEach(i=>{const w=W(dim[i])+add,h=depth[ri];isl[i]={x:x+w/2,z:z+h/2,hx:w/2,hz:h/2,tone:groups[i].tone,id:groups[i].id,sel:groups[i].sel};x+=w+gap});z+=depth[ri]+gz});
  const T=now(),still=G.calm(),seen=new Set();
  groups.forEach((g,gi)=>{const s=isl[gi],d=dim[gi],top=.16;g.people.forEach((p,i)=>{
      const r=Math.floor(i/d.c),n=Math.min(d.c,g.people.length-r*d.c),st=Math.min(SP*1.35,(s.hx*2-.42)/Math.max(1,d.c)),to=[s.x+(i%d.c-(n-1)/2)*st+(r%2?st*.22:0),top,s.z+s.hz-.36-r*SP],face=g.rest?((i*37%11)/11-.5)*1.1:((i*53%7)/7-.5)*.34;
      seen.add(p.id);const m=men.get(p.id),mood=g.tone==='晚'?1:g.tone==='中'?.32:0;
      if(!m){men.set(p.id,{p:to.slice(),from:to.slice(),to,t0:T+(still?-1e4:120+i*34),dur:520,yaw:face,face,mood,mTo:mood,mFrom:mood,s:still?1:0,info:p,drop:true})}
      else{const far=Math.hypot(m.to[0]-to[0],m.to[2]-to[2]);m.info=p;m.face=face;if(far>.02||m.mTo!==mood||m.gone){m.from=m.p.slice();m.to=to;m.mFrom=m.mood;m.mTo=mood;m.t0=T+(still?-1e4:(i*29)%260);m.dur=clampv(420+far*150,420,1150);m.gone=false;m.drop=far<.02&&m.s<.5}}})});
  for(const[id,m]of men)if(!seen.has(id)&&!m.gone){m.gone=true;m.t0=T;m.dur=still?1:260}
  const items=[],TB=table();items.push({m:'box',p:[0,-.17,(fr-.34)/2],h:[TW/2+.24,.12,TD/2+(fr+.34)/2],r:.11,a:TB,face:2});
  const lamps=[];isl.forEach(s=>{const c=plate(s.tone);items.push({m:'box',p:[s.x,.03,s.z],h:[s.hx,.13,s.hz],r:.09,a:c,mood:s.tone==='晚'?1:s.tone==='中'?.3:0,glow:s.sel?.9:0});if(opt.props!==false)props(items,s,lamps)});
  const box=[-TW/2-.24,-.29,-TD/2-.34,TW/2+.24,.95,TD/2+fr];
  const sc=crewSc={kind:'crew',box,mid:[0,.2,0],pitch:opt.pitch||.70,fov:.42,pad:opt.pad||[.05,.02,.03,.02],radius:Math.hypot(TW,TD)/2+1.1,home:0,yaw:crewSc&&crewSc.yaw||0,lamps,isl,
    step(ts,dt){const t=now(),turn=1-Math.exp(-dt*13);let live=false;for(const[id,m]of men){const q=clampv((t-m.t0)/m.dur,0,1);if(m.gone){m.s=1-q;if(q>=1)men.delete(id);else live=true;continue}if(q<1)live=true;
        if(m.drop){m.s=q<=0?0:1-Math.pow(1-q,3)*Math.cos(q*7);m.p=m.to.slice();m.p[1]+=Math.pow(1-q,2)*.9;m.yaw=m.face;m.mood=m.mTo;if(q>=1)m.drop=false;continue}
        const e=G.ease(q),dx=m.to[0]-m.from[0],dz=m.to[2]-m.from[2],L=Math.hypot(dx,dz),hops=Math.max(1,Math.round(L/.8));m.p=[m.from[0]+dx*e,m.to[1]+Math.abs(Math.sin(e*Math.PI*hops))*.20*(q<1?1:0),m.from[2]+dz*e];m.mood=m.mFrom+(m.mTo-m.mFrom)*e;m.s=1;
        const way=L>.05&&q<.92?Math.atan2(dx,dz):m.face,df=((way-m.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;if(Math.abs(df)>.012){m.yaw+=df*turn;live=true}}
      return live},
    items(){const o=items.slice();for(const m of men.values()){const p=m.info,s=Math.max(.001,m.s),sel=opt.picked&&opt.picked()===p.id;o.push({m:'man',p:m.p,h:[s,s,s],r:0,yaw:m.yaw,a:rgb(p.color),b:rgb(p.hat||'#e6ebf1'),mood:m.mood,al:p.ghost?.42:1,glow:sel?1:0});
        if(p.ring)o.push({m:'drum',p:[m.p[0],m.to[1]+.001,m.p[2]],h:[.27*s,.022,.27*s],r:0,a:rgb(p.ring),mood:m.mood*.4,glow:.35});}return o},
    targets(){const o=[];for(const[id,m]of men)if(!m.gone)o.push({id,min:[m.p[0]-.29,m.p[1]-.05,m.p[2]-.24],max:[m.p[0]+.29,m.p[1]+1.05,m.p[2]+.24]});isl.forEach(s=>o.push({id:'@'+s.id,min:[s.x-s.hx,-.1,s.z-s.hz],max:[s.x+s.hx,.15,s.z+s.hz]}));return o},
    tap(id){if(id===null)return;id[0]==='@'?opt.group&&opt.group(id.slice(1)):opt.tap&&opt.tap(id)},
    after(P){opt.labels&&opt.labels(isl.map(s=>({id:s.id,p:P([s.x,-.05,s.z+s.hz+.36]),l:P([s.x-s.hx,-.05,s.z+s.hz+.36]),r:P([s.x+s.hx,-.05,s.z+s.hz+.36])})))}};
  return G.mount(host,sc);
}
const clampv=(v,a,b)=>v<a?a:v>b?b:v;
/* 平台後排的道具：工作班有研磨機與鋼棒，休息區有樹和長椅 */
function props(o,s,lamps){
  const z=s.z-s.hz+.42,md=s.tone==='晚'?1:s.tone==='中'?.32:0,x0=s.x-s.hx,x1=s.x+s.hx;
  if(s.tone==='休'){[[x0+.42,1],[x1-.40,.82],[x1-.86,.6]].forEach(([x,k],i)=>{o.push({m:'post',p:[x,.15,z-.04],h:[.055*k,.42*k,.055*k],r:0,a:rgb('#8a5f3c')});[[0,.62,0,.27],[-.15,.50,.05,.19],[.16,.52,.03,.20]].forEach(q=>o.push({m:'leaf',p:[x+q[0]*k,.15+q[1]*k,z-.04+q[2]*k],h:[q[3]*k,q[3]*k*.92,q[3]*k],r:0,a:rgb(i%2?'#5fb06a':'#3f9a63')}))});
    const bx=x0+1.02;if(s.hx>.95){o.push({m:'box',p:[bx,.36,z+.04],h:[.30,.028,.11],r:.02,a:rgb('#c98d58')},{m:'box',p:[bx,.50,z-.08],h:[.30,.07,.02],r:.016,a:rgb('#c98d58')});for(const q of[-.22,.22])o.push({m:'box',p:[bx+q,.25,z+.02],h:[.022,.10,.09],r:.012,a:rgb('#45525f')})}return}
  const x=x0+.62;o.push({m:'box',p:[x,.36,z],h:[.44,.20,.21],r:.05,a:rgb('#e8edf2'),mood:md},{m:'box',p:[x-.17,.64,z-.03],h:[.25,.13,.16],r:.045,a:rgb(TONE[s.tone]||'#4aa3df'),mood:md},{m:'box',p:[x-.17,.65,z+.125],h:[.17,.07,.012],r:.01,a:rgb('#0c1a26'),mood:md},{m:'drum',p:[x+.22,.56,z],h:[.115,.10,.115],r:0,a:rgb('#8b97a5'),mood:md},{m:'bar',p:[x+.16,.60,z+.12],h:[.34,.022,.022],r:0,a:[.6,.62,.66],mood:md});
  if(s.hx>1.02){const bx=x1-.56;[[0,0],[1,0],[2,0],[3,0],[.5,1],[1.5,1],[2.5,1],[1,2],[2,2]].forEach(([i,j])=>o.push({m:'bar',p:[bx,.205+j*.088,z-.16+i*.102],h:[.44,.05,.05],r:0,a:[.62,.66,.72],mood:md}));for(const q of[-.30,.30])o.push({m:'box',p:[bx+q,.165,z],h:[.03,.02,.25],r:.012,a:rgb('#b07a42'),mood:md})}
  if(md>.5){const lx=x0+1.22<x1-1.1?x0+1.24:x0+.16;o.push({m:'post',p:[lx,.15,z-.12],h:[.030,.92,.030],r:0,a:rgb('#6b7894'),mood:md},{m:'drum',p:[lx,1.06,z-.12],h:[.15,.05,.15],r:0,a:rgb('#c9d3e6'),mood:md},{m:'leaf',p:[lx,1.05,z-.12],h:[.10,.085,.10],r:0,a:[1,.72,.36],mood:0,glow:1.4});lamps.push([lx,1.30,z+.18,1.7],[s.x+s.hx*.35,1.7,s.z+.2,.9])}
}
/* ── 請假月曆：一天一塊，請一個人疊一塊積木 ── */
let boardT=0,boardKey='';
function board(host,m,opt){ // m={ym,first(0–6),days,today,picked,stack:{d:[color]}}
  const weeks=Math.ceil((m.first+m.days)/7),max=Math.max(1,...Object.values(m.stack).map(a=>a.length)),u=Math.min(.21,.95/max),k=m.ym+JSON.stringify(m.stack);if(k!==boardKey){boardKey=k;boardT=now()}
  const base=[],TB=table(),lt=light(),W=7,z0=-weeks/2;base.push({m:'box',p:[0,-.17,.22],h:[W/2+.16,.12,weeks/2+.42],r:.11,a:TB,face:3});
  '日一二三四五六'.split('').forEach((s,i)=>base.push({m:'box',p:[i-3,-.045,weeks/2+.33],h:[.34,.012,.17],r:.01,a:TB,b:rgb(i===0||i===6?(lt?'#c23a3a':'#ff8f8f'):lt?'#31485b':'#b6cbe0'),cell:G.cell(s),face:0,ink:lt?0:.5}));
  const tiles=[];for(let d=1;d<=m.days;d++){const i=m.first+d-1;tiles.push({d,x:i%7-3,z:z0+Math.floor(i/7)+.5,wk:i%7===0||i%7===6})}
  const sc={kind:'board',box:[-W/2-.16,-.29,-weeks/2-.20,W/2+.16,Math.min(.7,max*u+.10),weeks/2+.64],mid:[0,.2,0],pitch:.86,fov:.42,pad:[.02,.015,.02,.015],radius:Math.hypot(7,weeks)/2+.9,home:0,
    step(){return now()-boardT<900},
    items(){const o=base.slice(),t=(now()-boardT)/1000;for(const q of tiles){const st=m.stack[q.d]||[],on=m.picked===q.d,td=m.today===q.d,past=m.today&&q.d<m.today,up=on?.08:0;
        o.push({m:'box',p:[q.x,.01+up,q.z],h:[.465,.075,.465],r:.055,a:td?rgb('#ffc14d'):past?rgb(lt?'#c9d6e0':'#1b3450'):rgb(lt?'#f3f8fc':'#2b5277'),b:td?rgb('#2b1a00'):rgb(q.wk?(lt?'#c23a3a':'#ff9d9d'):lt?'#1d3347':past?'#8fa9c4':'#ffffff'),cell:G.cell(q.d),face:4,glow:on?1.1:0,ink:td||lt?0:.35});
        st.forEach((c,j)=>{const s=G.calm()?1:clampv((t-(q.d*.012+j*.05))/.32,0,1),e=1-Math.pow(1-s,3);if(s<=0)return;o.push({m:'box',p:[q.x+.22,.085+up+u*(j+.5)+(1-e)*1.1,q.z-.17],h:[.205*Math.min(1,s*3),u*.47,.215*Math.min(1,s*3)],r:.035,a:rgb(c),glow:on?.5:0})})}return o},
    targets:()=>tiles.map(q=>({id:q.d,min:[q.x-.5,-.1,q.z-.5],max:[q.x+.5,Math.max(.1,.1+(m.stack[q.d]||[]).length*u),q.z+.5]})),tap(d){d!==null&&opt.tap(d)}};
  return G.mount(host,sc);
}
/* ── 輪班轉盤：一天一塊立牌圍成一圈，手指可以轉，正面那塊就是「現在看的那天」 ── */
let ringSc=null;
function ring(host,cycle,opt){
  const n=cycle.length,rad=Math.max(1.02,n*.60/(Math.PI*2)+.16),old=ringSc&&ringSc.key===opt.key?ringSc:null,born=(old&&old.born||[]).slice(0,n);while(born.length<n)born.push(now()+(old?0:born.length*26));
  const A=i=>i/n*Math.PI*2,snap=a=>Math.round(a/(Math.PI*2/n))*(Math.PI*2/n);
  const sc=ringSc={kind:'ring',key:opt.key,born,free:true,a:old?old.a:0,to:null,v:0,box:[-rad-.30,-.15,-rad-.18,rad+.30,.72,rad+.30],mid:[0,.25,0],pitch:.40,fov:.40,pad:[.05,.04,.03,.04],radius:rad+1.1,yaw:0,
    front(){if(!n)return-1;let i=Math.round(-sc.a/(Math.PI*2/n))%n;return i<0?i+n:i},
    step(ts,dt){let live=born.some(b=>now()-b<520);if(sc.held)return true;if(sc.to!==null){const d=sc.to-sc.a;if(Math.abs(d)<.002){sc.a=sc.to;sc.to=null}else{sc.a+=d*Math.min(1,dt*8);live=true}}else if(Math.abs(sc.v)>.15){sc.a+=sc.v*dt;sc.v*=Math.exp(-dt*2.6);live=true}else if(n&&Math.abs(snap(sc.a)-sc.a)>.002){sc.v=0;sc.to=snap(sc.a);live=true}
      const f=sc.front();if(f!==sc.f){sc.f=f;opt.front&&opt.front(f)}return live},
    items(){const TB=table(),o=[{m:'drum',p:[0,-.15,0],h:[rad+.28,.13,rad+.28],r:0,a:TB},{m:'drum',p:[0,-.02,0],h:[Math.max(.2,rad-.32),.035,Math.max(.2,rad-.32)],r:0,a:mixc(TB,[.5,.7,1],.10)}],f=sc.front();
      cycle.forEach((s,i)=>{const t=G.calm()?1:clampv((now()-born[i])/480,0,1);if(t<=0)return;const e=1-Math.pow(1-t,3)*Math.cos(t*6.5),a=A(i)+sc.a,on=i===f,k=on?1.10:1;o.push({m:'box',p:[Math.sin(a)*rad,-.02+.325*k*e,Math.cos(a)*rad],h:[.25*k*Math.max(.05,e),.32*k*Math.max(.05,e),.075],r:.05,yaw:a,a:rgb(TONE[s]||'#888'),b:[1,1,1],cell:G.cell(s),face:1,ink:.5,glow:on?.5:0,mood:s==='晚'?.18:0})});return o},
    spin(dx,g){if(sc.held===undefined||!sc.held){sc.held=true;sc.a0=sc.a}sc.to=null;sc.a=sc.a0+dx*.009},release(g){if(sc.held){sc.held=false;sc.v=clampv(g.v*9,-9,9)}},
    targets:()=>cycle.map((s,i)=>{const a=A(i)+sc.a,x=Math.sin(a)*rad,z=Math.cos(a)*rad;return{id:i,min:[x-.26,-.1,z-.2],max:[x+.26,.7,z+.2]}}),tap(i){if(i!==null)sc.turn(i)},
    turn(i){let t=-A(i),d=((t-sc.a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;sc.v=0;sc.to=sc.a+d;G.wake()}};
  return G.mount(host,sc);
}
root.AdminScenes={TONE,crew,board,ring,get ring3(){return ringSc}};
})(typeof window!=='undefined'?window:globalThis);
