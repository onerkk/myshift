/* 更新工具的畫面 v486：一張真的照片（台南井仔腳鹽田），隨著實際進度從模糊對焦到清楚。
   只管畫面，不碰檔案，也看不到授權碼。照片載不到時留著天空的顏色，字和步驟照樣能用。 */
(function(root){
'use strict';
const host=document.getElementById('stage'),word=document.getElementById('word');
const CLEAR={idle:0,picked:.14,checking:.30,error:.06,ready:.42,deploying:.90,same:1,done:1};
const WORD={idle:'選一個更新包',picked:'收到了',checking:'正在比對',ready:'可以更新了',sending:'正在送出',deploying:'正在上線',same:'已經是最新版',done:'新版已上線',error:'沒有更新'};
let state='idle',sent=0;
root.UpdateScene={set(s,o){
  if(o&&o.progress!==undefined)sent=Math.max(0,Math.min(1,o.progress));if(!host)return;
  const c=s==='sending'?.45+.42*sent:CLEAR[s];if(c!==undefined)host.style.setProperty('--c',String(Math.round(c*1000)/1000));
  if(s&&s!==state&&word){state=s;word.textContent=WORD[s]||'';word.classList.remove('in');void word.offsetWidth;word.classList.add('in')}
}};
if(!host)return;
const pic=new Image();pic.onload=()=>host.style.setProperty('--shot',`url("${pic.src}")`);
try{pic.src=new URL((document.documentElement.dataset.siteRoot||'../')+'images/scene/home.webp',location.href).href}catch(e){}
})(window);
