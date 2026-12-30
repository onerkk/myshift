/* MyShift v4 — 初次設定（選單位／班制／輪班位置）
   動作與欄位 id 同原版：pick / wizShift / wizOff / wn / wwd / wod / wb / lzh / lid、#unitSel、#alTI。使用說明在 help.js。
   班制卡直接把一輪的班排出來；最後一步每個選項都列出接下來 7 天，對照紙本班表就知道選哪個，不必記得今天是第幾天。 */
(function(){
'use strict';
const SK={'早':'early','中':'mid','晚':'night','休':'off'},sk=s=>SK[s]||'none';
const langSeg=()=>`<div class="v4-seg small v4-setup-lang" role="group" aria-label="Language"><button data-a="lzh" aria-pressed="${lang==='zh'}">中文</button><button data-a="lid" aria-pressed="${lang==='id'}">Indonesia</button></div>`;
const obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'',SHORT=x=>lang==='zh'?(x||'—'):({'早':'P','中':'S','晚':'M','休':'L'}[x]||'—');
/* 從今天（週期位置 pos）往後排 n 天 */
function ahead(c,pos,n){const w=t('wk');return Array.from({length:n},(_,i)=>{const d=new Date(TY,TM-1,TD+i),s=c[(pos+i)%c.length];return `<u class="v4-s-${sk(s)}"><small>${i===0?(lang==='zh'?'今':'Ini'):w[d.getDay()]}</small><b>${SHORT(s)}</b><i>${d.getDate()}</i></u>`}).join('')}
/* 循環圖每列幾格：挑能整除的長度，規律才會上下對齊（12 天＝6 格兩列、39 天＝13 格三列） */
function perRow(n){if(n<=8)return n;const[a,b,d]=n>16?[10,20,18]:[5,8,8];for(let k=a;k<=b;k++)if(n%k===0)return k;return d}
/* 今天可能落在循環的哪幾個位置。長循環裡同一班會出現好幾段（例：做5休1＋做5休2 有兩段早班），原本只取第一段會差一週，所以全部列出 */
function candidates(c,type,want){
  const n=c.length,o=[];for(let i=0;i<n;i++){let hit;if(type==='w')hit=c[i]===want;else{let j=i,g=0;while(c[j%n]==='休'&&g++<n)j++;hit=c[i]==='休'&&c[j%n]===want}if(!hit)continue;let day=1;while(day<n&&c[(i-day+n)%n]===c[i])day++;o.push({pos:i,day})}
  return o.sort((a,b)=>a.day-b.day||a.pos-b.pos);
}
let chosen=null;
for(const k of['rW','rO']){const orig=window[k];if(typeof orig==='function')window[k]=function(){return chosen===null?orig.apply(this,arguments):chosen}}
const googleBtn=zh=>`<button onclick="fbLogin()" class="auth-signin v4-btn v4-google"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="">${zh?'Google 登入':'Login Google'}</button>`;

window.rType=function(){
  const zh=lang==='zh',unitOpts=getUnits().map(u=>`<option value="${esc(u)}"${S.unit===u?' selected':''}>${esc(u)}</option>`).join('');
  const cards=Object.keys(R).length?Object.entries(R).map(([k,v])=>{
    const shifts=v.c.filter(x=>x!=='休').length;
    const first=esc(RN[lang]&&RN[lang][k]||k);
    const days=v.c.length;
    const count=zh?`上班 ${shifts} 天、休 ${days-shifts} 天`:`${shifts} hari kerja, ${days-shifts} hari libur`;
    return `<button class="v4-rot" data-a="pick" data-k="${esc(k)}">
      <span class="v4-rot-badge"><strong>${esc(String(v.h))}</strong><small>${zh?'小時':'jam'}</small></span>
      <span class="v4-rot-copy"><b>${first}</b><small>${days} ${zh?'天循環':'hari'} · ${count}</small>
        <i class="x-cycle${v.c.length>16?' long':''}" style="--n:${perRow(v.c.length)}" aria-hidden="true">${v.c.map(x=>`<u class="v4-s-${sk(x)}">${v.c.length>16?'':SHORT(x)}</u>`).join('')}</i>
      </span>${uiIcon('chevron',18)}</button>`}).join(''):`<p class="v4-setup-warn">${zh?'尚未設定輪班規則，請管理員到後台設定':'Belum ada aturan shift'}</p>`;
  return `<div class="v4-setup x-setup"><div class="v4-setup-hero x-welcome">
    <span class="x-orbs" aria-hidden="true">${obj('sun',62)}${obj('moon',50)}${obj('mug',44)}</span>
    <div><h1>${t('app')}</h1><p>${zh?'選班制、告訴我今天上什麼班，整年班表就排好了':t('desc')}</p></div>
  </div>${langSeg()}
  <section class="v4-setup-card"><h3><i>1</i><label for="unitSel">${zh?'選擇單位':'Pilih Unit'}</label></h3><select id="unitSel" ${unitConfigAvailable()?'':' disabled'} aria-describedby="unitConfigHint" onchange="if(!changeSelectedUnit(this.value))this.value=getUnits().includes(S.unit)?S.unit:''"><option value="">${zh?'-- 請選擇 --':'-- Pilih --'}</option>${unitOpts}</select>${unitConfigAvailable()&&getUnits().length>1&&getUnits().length<=8?`<div class="x-units" role="group" aria-label="${zh?'選擇單位':'Pilih Unit'}">${getUnits().map(u=>`<button type="button" data-pick-unit="${esc(u)}" aria-pressed="${S.unit===u}">${esc(u)}</button>`).join('')}</div>`:''}<div id="unitConfigHint">${unitConfigStatusHtml()}</div></section>
  <details class="v4-setup-card ds-annual">
    <summary>${studioIcon('vacation',18)}<span>${zh?'年度特休（選填）':'Cuti tahunan (opsional)'}</span>${uiIcon('chevron',16)}</summary>
    <p class="v4-setup-range">${alYRange(curALY())}</p>
    <label class="v4-field"><span>${t('alTotal')}</span><input type="number" id="alTI" value="${getAL().total||''}" placeholder="0" min="0" step="0.5" inputmode="decimal"></label><p class="v4-hint">${t('alSkip')}</p>
  </details>
  <section class="v4-setup-card"><h3><i>2</i>${zh?'選擇輪班制度':'Pilih pola shift'}</h3><div class="ds-shift-key">${Object.keys(SK).map(x=>`<span class="v4-s-${sk(x)}">${sf(x)}</span>`).join('')}</div><div class="v4-rots">${cards}</div></section>
  ${!fbUser&&fbAuthReady?`<div class="v4-setup-auth">${googleBtn(zh)}</div>`:fbUser?`<p class="v4-setup-user"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5.2 5.2L20 7"/></svg>${esc(fbUser.displayName||fbUser.email||'')}</p>`:''}</div>`;
};
function wizPage(q,step,ct){
  return `<div class="v4-setup wiz"><div class="v4-wiz-top"><button class="v4-round" data-a="wb" aria-label="${lang==='zh'?'上一步':'Kembali'}">${uiIcon('chevron',18)}</button><div><small>${lang==='zh'?TM+'月'+TD+'日':TD+'/'+TM} · ${step}</small><h1>${q}</h1></div><span class="v4-badge">${esc((RN[lang]&&RN[lang][S.rt])||S.rt||'')}</span></div><div class="v4-wiz-steps" aria-hidden="true"><i class="on"></i><i class="${step==='2/2'?'on':''}"></i></div>${ct}</div>`;
}
window.wS=wizPage;
window.rWiz=function(){
  const zh=lang==='zh',c=cyc();
  if(!R[S.rt]||!c.length){S.step='type';return rType()}
  const icon={早:'sun',中:'sunset',晚:'moon',休:'mug'};
  const opt=(attr,s,label)=>`<button class="v4-opt v4-s-${sk(s)}" ${attr}><span class="x-orb" aria-hidden="true">${obj(icon[s]||'cal',58)}</span><b>${label}</b></button>`;
  const seqs=a=>{const list=candidates(c,S.wT,S.wT==='w'?S.wS:S.wN),key=(q,n)=>Array.from({length:n},(_,i)=>c[(q.pos+i)%c.length]).join('');let n=7;while(n<14&&new Set(list.map(q=>key(q,n))).size<list.length)n++;
    return `<p class="x-seqtip">${zh?`對照你的班表，選接下來 ${n} 天一樣的那一列`:`Pilih baris yang sama dengan ${n} hari ke depan`}</p><div class="v4-opts x-seqs">${list.map(q=>`<button class="v4-opt num x-seq v4-s-${sk(c[q.pos])}" data-a="${a}" data-v="${q.day}" data-pos="${q.pos}"><b>${t('dn').replace('#n#',q.day)}</b><span class="x-ahead" style="--n:${n<=8?n:7}">${ahead(c,q.pos,n)}</span></button>`).join('')}</div>`};
  if(!S.wT){
    const allSh=[...new Set(c)];
    const login=!fbAuthReady?`<p class="v4-setup-user dim">${zh?'⏳ 檢查登入狀態...':'⏳ Checking login...'}</p>`:!fbUser?`<div class="v4-setup-auth">${googleBtn(zh)}</div>`:'';
    return wizPage(zh?'今天上什麼班？':'Shift hari ini?','1/2',`<div class="v4-opts">${allSh.filter(x=>x!=='休').map(s=>opt(`data-a="wizShift" data-v="${s}"`,s,sf(s))).join('')}${opt('data-a="wizOff"','休',t('off'))}</div>${login}`);
  }
  if(S.wT==='o'&&!S.wN){const sh=[...new Set(c.filter(x=>x!=='休'))];return wizPage(zh?'休假後接什麼班？':'Shift setelah libur?','1/2',`<div class="v4-opts">${sh.map(s=>opt(`data-a="wn" data-v="${s}"`,s,'→ '+sf(s))).join('')}</div>`)}
  if(S.wT==='w'&&S.wS&&S.wD===null)return wizPage(t('q3w').replace('#s#',sf(S.wS)),'2/2',seqs('wwd'));
  if(S.wT==='o'&&S.wN&&S.wD===null)return wizPage(t('q3o'),'2/2',seqs('wod'));
  return'';
};

if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('.x-seq[data-pos]');chosen=q?+q.dataset.pos:null},true);document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pick-unit]');if(!b)return;const q=document.getElementById('unitSel');if(q&&!q.disabled){q.value=b.dataset.pickUnit;q.dispatchEvent(new Event('change',{bubbles:true}));b.parentElement.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.pickUnit===q.value)))}})}
if(typeof render==='function')render();
})();
