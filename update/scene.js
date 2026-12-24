/* 更新工具的出貨線：包裹 → 掃描門 → 雲端 → 手機。每一段動作都對應真正的進度，用管理後台的 3D 引擎繪製。 */
(function(root){
'use strict';
const G=root.AdminStage;const api=root.UpdateScene={set(){}};if(!G||!G.mount)return;
const host=document.getElementById('stage');if(!host||!G.ok)return;
const rgb=G.rgb,clamp=(v,a,b)=>v<a?a:v>b?b:v,now=()=>performance.now()/1000,light=()=>document.documentElement.dataset.theme==='light';
let state='idle',since=now(),files=[],progress=0,shown=0;
const X={in:-2.55,scan:-1.25,cloud:.72,phone:2.35},TOP=.30;
const pop=(t,d=.5)=>{t=clamp(t/d,0,1);return t<=0?0:1-Math.pow(1-t,3)*Math.cos(t*6.8)},slide=(a,b,t,d)=>a+(b-a)*G.ease(clamp(t/d,0,1));
function parcel(o,x,y,open,al=1,shake=0){
  const c=rgb('#d9a566'),t=rgb('#a97337'),k=shake?Math.sin(now()*42)*.03*shake:0;
  o.push({m:'box',p:[x+k,y+.27,0],h:[.36,.25,.30],r:.035,a:c,al},{m:'box',p:[x+k,y+.27,0],h:[.364,.253,.055],r:.02,a:rgb('#5bb8f2'),al});
  if(open<=0)o.push({m:'box',p:[x+k,y+.535,0],h:[.37,.022,.31],r:.018,a:t,al});
  else{const w=.30*open;o.push({m:'box',p:[x-.36-w*.6,y+.53-.10*open,0],h:[.18,.018,.30],r:.014,a:t,al},{m:'box',p:[x+.36+w*.6,y+.53-.10*open,0],h:[.18,.018,.30],r:.014,a:t,al})}
}
function items(){
  const o=[],T=now(),t=T-since,L=light(),dk=L?rgb('#c3d3df'):rgb('#132a45'),steel=rgb(L?'#8ea2b3':'#4a6580'),still=G.calm(),run=['checking','sending'].includes(state)&&!still;
  o.push({m:'box',p:[0,-.10,.02],h:[3.15,.10,.92],r:.09,a:dk,face:2});
  // 輸送帶與滾筒
  o.push({m:'box',p:[-.92,.20,0],h:[2.02,.075,.40],r:.05,a:rgb(L?'#34495c':'#0b1b2c')});for(const z of[-.43,.43])o.push({m:'box',p:[-.92,.21,z],h:[2.05,.095,.035],r:.03,a:steel});
  for(let i=0;i<14;i++){const p=((i*.29+(run?T*.55:0))%4.0)-2.86;o.push({m:'box',p:[p,.279,0],h:[.018,.006,.36],r:.005,a:rgb(L?'#5d7488':'#27435e')})}
  for(const x of[-2.6,-1.5,-.4,.75])for(const z of[-.34,.34])o.push({m:'post',p:[x,0,z],h:[.05,.16,.05],r:0,a:steel});
  // 掃描門
  const scan=state==='checking',bad=state==='error',lampC=bad?'#ff5a4d':['ready','sending','deploying','done'].includes(state)?'#3fdc92':'#5bb8f2';
  for(const z of[-.60,.60])o.push({m:'box',p:[X.scan,.62,z],h:[.10,.62,.07],r:.05,a:rgb('#e8edf2')});o.push({m:'box',p:[X.scan,1.24,0],h:[.13,.10,.68],r:.06,a:rgb('#e8edf2')},{m:'leaf',p:[X.scan,1.40,0],h:[.10,.10,.10],r:0,a:rgb(lampC),glow:scan&&!still?.6+.6*Math.sin(T*9):1.1});
  if(scan&&!still)o.push({m:'box',p:[X.scan+Math.sin(T*2.6)*.30,.70,0],h:[.012,.42,.42],r:.01,a:rgb('#6fe0ff'),al:.45,glow:1});
  // 雲端
  const lift=state==='deploying'&&!still?Math.sin(T*2.4)*.05:0,cy=1.02+lift,cs=state==='sending'?1+.05*Math.sin(T*8)*(still?0:1):1,cc=rgb(L?'#ffffff':'#dcebfa');
  for(const q of[[0,.10,0,.34],[-.36,-.02,.02,.25],[.36,0,0,.27],[-.15,.02,.18,.25],[.18,-.02,.18,.24],[0,-.06,-.12,.28]])o.push({m:'leaf',p:[X.cloud+.42+q[0]*cs,cy+q[1],q[2]],h:[q[3]*cs,q[3]*.86*cs,q[3]*cs],r:0,a:cc});
  // 手機
  const done=state==='done',up=done?pop(t,.7)*.12:0,scr=done?'#4fe0a0':state==='deploying'?'#3d8fd6':L?'#5b7388':'#16304c';
  o.push({m:'box',p:[X.phone,.66+up,0],h:[.32,.62,.055],r:.05,a:rgb('#1b2733'),yaw:-.22},{m:'box',p:[X.phone-.012,.66+up,.052],h:[.275,.56,.014],r:.012,a:rgb(scr),yaw:-.22,glow:done?.9:state==='deploying'?.35:0});
  if(done){const w=rgb('#ffffff');for(let r=0;r<4;r++)for(let c=0;c<4;c++){const s=pop(t-.25-(r*4+c)*.03,.4);if(s>0)o.push({m:'box',p:[X.phone-.165+c*.11,.90-r*.15+up,.085-(c*.11-.165)*-.22],h:[.042*s,.055*s,.012],r:.01,a:(r+c)%4===3?rgb('#ffd98a'):w,yaw:-.22})}}
  o.push({m:'box',p:[X.phone,.03,0],h:[.42,.05,.28],r:.04,a:steel});
  // 工作人員
  const hop=done&&!still?Math.abs(Math.sin(T*6))*.16*Math.max(0,1-t/3):0,wave=state==='checking'&&!still?Math.sin(T*3)*.12:0;
  o.push({m:'man',p:[-2.05,hop,.70],h:[1,1,1],r:0,yaw:.55+wave,a:rgb('#2f7fbf'),b:rgb('#ffd24a')});
  // 包裹與檔案
  const n=files.length,col=i=>rgb(files[i]);
  const block=(i,x,y,z,s=1,a)=>o.push({m:'box',p:[x,y,z],h:[.085*s,.075*s,.085*s],r:.02,a:col(i),al:a,yaw:i*.7});
  if(state==='idle')parcel(o,X.in+.35,TOP,0,.28);
  else if(state==='picked')parcel(o,X.in+.35,TOP+(still?0:Math.pow(1-clamp(t/.42,0,1),2)*1.1),0);
  else if(state==='checking')parcel(o,slide(X.in+.35,X.scan,t,.9),TOP,0);
  else if(state==='error')parcel(o,slide(X.scan,X.in+.35,t,.8),TOP,0,1,Math.max(0,1-t/.6));
  else if(state==='same')parcel(o,X.scan+.75,TOP,0);
  else{
    const px=slide(X.scan,X.scan+.78,t,.7),open=state==='ready'?pop(t-.45,.5):1;
    if(state==='ready'){parcel(o,px,TOP,open);for(let i=0;i<n;i++){const s=still?1:pop(t-.7-i*.035,.45);if(s<=0)continue;const c=i%6,r=Math.floor(i/6);block(i,px-.27+c*.108+(r%2)*.02,TOP+.62+r*.17,((i*7)%3-1)*.10,s)}}
    else if(state==='sending'){const sent=shown*n;parcel(o,X.scan+.78,TOP,1);for(let i=0;i<n;i++){const q=clamp(sent-i+1,0,1);if(q<=0){const c=i%6,r=Math.floor(i/6);block(i,X.scan+.51+c*.108,TOP+.62+r*.17,((i*7)%3-1)*.10)}else if(q<1){const e=G.ease(q);block(i,X.scan+.78+(X.cloud+.42-X.scan-.78)*e,TOP+.72+Math.sin(e*Math.PI)*.55+(cy-TOP-.72)*e,0,1-.55*e)}}}
    else if(state==='deploying'&&!still)for(let i=0;i<6;i++){const q=((T*.55+i/6)%1),a=X.cloud+.86,b=X.phone;block(i%Math.max(1,n),a+(b-a)*q,cy+Math.sin(q*Math.PI)*.28-(cy-.95)*q,.02,.62*Math.sin(q*Math.PI)+.05)}
    if(done&&!still)for(let i=0;i<26;i++){const a=i*2.4,q=t-.2-(i%5)*.05;if(q<0||q>2.6)continue;const v=.75+(i%4)*.22,y=1.15+v*1.7*q-1.5*q*q;if(y<0)continue;o.push({m:'box',p:[X.phone+Math.cos(a)*v*q*.62,y,Math.sin(a)*v*q*.5],h:[.035,.035,.012],r:.008,a:rgb(['#ffd24a','#ff7d6e','#6fd6ff','#59dd9b','#c49bff'][i%5]),yaw:a+q*7})}
  }
  return o;
}
/* 直式手機上鏡頭跟著貨走；橫向夠寬時一次看完整條線 */
const VIEW={idle:[-2.95,.05],picked:[-2.95,.05],checking:[-2.75,.25],same:[-2.3,.7],error:[-2.95,.05],ready:[-1.75,1.25],sending:[-1.45,1.75],deploying:[.25,3.05],done:[.25,3.05]};
const box=[-3.15,-.2,-.92,3.15,1.60,.94];
function aim(dt){
  const wide=(host.clientWidth||340)/(host.clientHeight||240)>2.3,v=wide?[-3.15,3.15]:VIEW[state],k=G.calm()||!dt?1:1-Math.exp(-dt*4.2),d=Math.max(Math.abs(v[0]-box[0]),Math.abs(v[1]-box[3]));
  box[0]+=(v[0]-box[0])*k;box[3]+=(v[1]-box[3])*k;sc.home=wide?0:({deploying:-.16,done:-.16,sending:.05}[state]??.14);return d>.004;
}
const sc={kind:'line',box,mid:[0,.5,0],pitch:.42,fov:.40,pad:[.05,.02,.05,.02],radius:3.9,home:0,items,
  step(ts,dt){const t=now()-since,move=aim(dt);shown+=(progress-shown)*Math.min(1,dt*7);if(G.calm())return false;return move||['checking','sending','deploying'].includes(state)||t<3.4}};
aim(0);
api.set=(s,o={})=>{if(o.colors)files=o.colors.slice(0,24);if(o.progress!==undefined)progress=o.progress;if(s&&s!==state){state=s;since=now();if(s==='sending')shown=0}G.wake()};
G.mount(host,sc);api.ok=true;
})(window);
