/* 管理後台的班表推算：純函式，不碰畫面、不發請求。
   算法與主程式 gs()／getShiftWorkRule() 相同：從 2024-01-01 起算天數，加上使用者的班次位置，再套用他自己改過的班。 */
(function(root){
'use strict';
const EPOCH=Date.UTC(2024,0,1),DAY=864e5,two=n=>String(n).padStart(2,'0');
const ORDER=['早','中','晚','休'],START12={'早':480,'中':960,'晚':1200},START8={'早':480,'中':960,'晚':0};
const keyOf=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
const parse=k=>{const[y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d,12)};
const shiftDays=(k,n)=>{const d=parse(k);d.setDate(d.getDate()+n);return keyOf(d)};
const dayIndex=k=>{const[y,m,d]=k.split('-').map(Number);return Math.floor((Date.UTC(y,m-1,d)-EPOCH)/DAY)};
const unitOf=u=>u.lockedUnit||u.unit||'';
const ruleOf=(u,rules)=>(rules||[]).find(r=>r.id===(u.lockedRt||u.rt))||null;
/* 雲端的 users 文件還放了薪資、備註等私人欄位；後台只留下管理會用到的欄位，其餘不進記憶體 */
const KEEP=['displayName','email','unit','lockedUnit','lockedRt','rt','pos','ep','lastLogin'];
function slim(id,data){
  const o={id};for(const k of KEEP)if(data&&data[k]!==undefined)o[k]=data[k];
  o.changes={};try{const v=JSON.parse(data&&data.shiftov||'{}');if(v&&typeof v==='object')for(const k in v)if(ORDER.includes(v[k]))o.changes[k]=v[k]}catch(e){}
  return o;
}
/* 某人某天的班：null＝算不出來（沒設定位置、沒選輪班規則，或規則已被刪除） */
function shiftOf(u,key,rules){
  if(u.changes&&u.changes[key])return u.changes[key];
  const r=ruleOf(u,rules),c=r&&r.cycle;if(!c||!c.length||u.pos===null||u.pos===undefined||!Number.isFinite(+u.pos))return null;
  let p=(+u.pos+dayIndex(key))%c.length;if(p<0)p+=c.length;return c[p];
}
function hoursOf(u,key,rules){
  const s=shiftOf(u,key,rules),r=ruleOf(u,rules);if(!s||s==='休'||!r)return null;
  const h=+r.hours||12,a=(h>8?START12:START8)[s];return{start:a,end:a+h*60,h};
}
const clock=m=>two(Math.floor(((m%1440)+1440)%1440/60))+':'+two(((m%60)+60)%60);
/* 請假對人力的影響：off＝整天不在；part＝只請一部分；noot＝會來，但不加班 */
function leaveKind(l){
  const h=Math.max(0,+l.hours||0),a=Number(l.startOffset),b=Number(l.endOffset),total=(+l.shiftHours||12)*60;
  if(!(h>0))return'noot';
  if(l.startOffset!=null&&l.endOffset!=null&&Number.isFinite(a)&&Number.isFinite(b)&&b>a&&a<=0&&b>=Math.min(480,total))return'off';
  return h>=8?'off':'part';
}
const RANK={off:3,part:2,noot:1};
function leavesOn(rows,key){
  const m=new Map();for(const l of rows||[]){if(l.date!==key||!l.uid)continue;const k=leaveKind(l),p=m.get(l.uid);if(!p)m.set(l.uid,{kind:k,rows:[l],hours:+l.hours||0});else{p.rows.push(l);p.hours+=+l.hours||0;if(RANK[k]>RANK[p.kind])p.kind=k;if(p.hours>=8)p.kind='off'}}return m;
}
/* 一天的人力：每一班排了誰、誰在、誰請假 */
function dayOf(users,key,rules,leaves,unit){
  const off=leavesOn(leaves,key),g={};ORDER.forEach(s=>g[s]={plan:[],here:[],off:[]});const none=[];
  for(const u of users){if(unit&&unitOf(u)!==unit)continue;const s=shiftOf(u,key,rules);if(!s||!g[s]){none.push(u);continue}
    const l=s==='休'?null:off.get(u.id)||null;g[s].plan.push(u);(l&&l.kind==='off'?g[s].off:g[s].here).push(u)}
  return{key,groups:g,none,leave:off};
}
/* 此刻正在上班的人：凌晨時要看前一天的晚班 */
function onDuty(users,now,rules,leavesFor){
  const m=now.getHours()*60+now.getMinutes(),t=keyOf(now),o=[];
  for(const[k,add]of[[t,0],[shiftDays(t,-1),1440]]){const off=leavesOn(leavesFor(k),k);for(const u of users){const h=hoursOf(u,k,rules);if(!h||m+add<h.start||m+add>=h.end)continue;const l=off.get(u.id);if(l&&l.kind==='off')continue;o.push({u,shift:shiftOf(u,k,rules),end:h.end%1440})}}
  return o;
}
/* 從週期推出名稱：每段上班天數相同、休假天數也相同時，才有「做X休Y」的說法 */
function nameCycle(c){
  if(!c.length)return null;const at=c.findIndex((s,i)=>s!=='休'&&c[(i+c.length-1)%c.length]==='休');if(at<0)return null; // 從休假後的第一個上班日開始數，頭尾相接的休假才不會被切成兩段
  const r=c.slice(at).concat(c.slice(0,at)),w=[],h=[];let i=0;while(i<r.length){const z=r[i]==='休';let n=0;while(i<r.length&&(r[i]==='休')===z){n++;i++}(z?h:w).push(n)}
  const one=a=>a.every(x=>x===a[0])?a[0]:0,a=one(w),b=one(h);return a&&b?{id:`${a}on${b}off`,name:`做${a}休${b}`,nameId:`${a}K ${b}L`}:null;
}
const parseCycle=s=>String(s||'').split(/[\s,，、]+/).filter(Boolean).flatMap(x=>/^[早中晚休]+$/.test(x)?[...x]:[x]);
root.AdminRoster={ORDER,keyOf,parse,shiftDays,dayIndex,unitOf,ruleOf,slim,shiftOf,hoursOf,clock,leaveKind,leavesOn,dayOf,onDuty,nameCycle,parseCycle};
})(typeof window!=='undefined'?window:globalThis);
