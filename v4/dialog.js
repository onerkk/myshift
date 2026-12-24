/* MyShift v4 — 站內對話框
   取代兩個原本不夠安全／不夠清楚的操作入口（全站所有入口一次攔截）：
   1. 特休設定（data-a="alEdit"，可用 data-ay 指定年度）：原本是瀏覽器 prompt()。改成站內對話框，寫入都交給 saveAnnual()。
   2. 重新設定輪班（data-a="reset"）：原本一按就清除、沒有確認。改成先確認，確認後仍交給原 handle 執行。 */
(function(){
'use strict';
let last=null;
function close(){const d=document.getElementById('v4-dialog');if(d)d.remove();document.removeEventListener('keydown',onKey,true);if(last&&last.isConnected)try{last.focus({preventScroll:true})}catch(e){}last=null}
function onKey(e){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
  if(e.key!=='Tab')return;
  const controls=Array.from(document.querySelectorAll('#v4-dialog :is(button,input):not(:disabled,[hidden])'));
  if(!controls.length)return;
  e.stopPropagation();
  const i=controls.indexOf(document.activeElement);
  if(i<0||i===(e.shiftKey?0:controls.length-1)){
    e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus();
  }
}
function open(o){
  close();last=document.activeElement;
  const zh=lang==='zh',d=document.createElement('div');d.id='v4-dialog';d.className='v4-dlg-scrim';
  d.innerHTML=`<div class="v4-dlg${o.danger?' danger':''}${o.cls?' '+o.cls:''}" role="dialog" aria-modal="true" aria-labelledby="v4-dlg-title"><span class="v4-dlg-ic">${o.icon||''}</span><h2 id="v4-dlg-title">${o.title}</h2>${o.body||''}<p class="v4-dlg-err" role="alert" hidden></p><div class="v4-dlg-actions"><button type="button" class="v4-btn" data-x="cancel">${zh?'取消':'Batal'}</button><button type="button" class="v4-btn ${o.danger?'danger solid':'primary'}" data-x="ok">${o.ok}</button></div></div>`;
  d.addEventListener('click',e=>{
    if(e.target===d||e.target.closest('[data-x=cancel]')){close();return}
    if(e.target.closest('[data-x=ok]')){const err=o.onOk(d);if(err){const p=d.querySelector('.v4-dlg-err');p.textContent=err;p.hidden=false}else close()}
  });
  document.body.appendChild(d);document.addEventListener('keydown',onKey,true);if(o.onOpen)o.onOpen(d);
  const f=o.focus&&d.querySelector(o.focus)||d.querySelector('input')||d.querySelector('[data-x=cancel]');if(f)setTimeout(()=>{if(!f.isConnected)return;try{f.focus();if(f.select)f.select()}catch(e){}},60);
}
/* ── 年度特休 ──
   一次看得到今年度與明年度，各年度分開存，改哪一年只動那一年。
   改總時數時，已登記的時數照樣扣（剩餘＝總時數－已登記）；要從零重新起算，由使用者自己打開開關。 */
const near=()=>{const y=curALY();return Math.ceil((Date.UTC(y+1,11,26)-Date.UTC(TY,TM-1,TD))/864e5)};
const annual={
  years(ay){const y=curALY(),s=new Set([y,y+1]);if(Number.isInteger(ay))s.add(ay);return[...s].sort((a,b)=>a-b)},
  name(ay,zh=lang==='zh'){const n=ay-curALY();return zh?(['去年度','今年度','明年度','後年度'][n+1]||`${ay+1} 年度`):n===0?'Tahun ini':n===1?'Tahun depan':n===-1?'Tahun lalu':String(ay+1)},
  /* 明年度要不要提示：已經設定、已經排了假，或再 60 天內就換年度 */
  showNext(){const y=curALY()+1;return getAL(y).total>0||alUsed(y)>0||near()<=60},
  /* 沒指定時先開哪一年：開著某天的明細就用那天；快換年度而明年還沒填，就直接到明年度 */
  pick(){const y=curALY();if(typeof S!=='undefined'&&S.modal&&S.modal.y)return alYear(S.modal.y,S.modal.m,S.modal.d);return getAL(y).total>0&&!(getAL(y+1).total>0)&&near()<=60?y+1:y}
};
const hrs=n=>String(Math.round(n*100)/100);
function daysText(h,zh){const d=Math.floor(h/8+1e-9),r=Math.round((h-d*8)*100)/100;return zh?(d?`${d} 天`:'')+(d&&r?'又 ':'')+(r?`${hrs(r)} 小時`:'')||'0 天':`${d} hari`+(r?` ${hrs(r)} jam`:'')}
function openAL(o){
  const zh=lang==='zh',years=annual.years(o&&o.ay);let ay=o&&Number.isInteger(o.ay)?o.ay:annual.pick();
  if(!years.includes(ay)){years.push(ay);years.sort((a,b)=>a-b)}
  /* 每個年度各自一份草稿：切換年度不會弄丟剛才填的數字 */
  const was={},draft={};for(const y of years){const al=getAL(y);was[y]=al.total>0?hrs(al.total):'';draft[y]={v:was[y],restart:false,used:alUsed(y)}}
  open({icon:typeof UI3D!=='undefined'?UI3D.icon('annual',64):studioIcon('leave',26),title:zh?'設定年度特休':'Atur cuti tahunan',ok:zh?'儲存':'Simpan',focus:'[data-aly][aria-pressed=true]',cls:'x-aldlg',
    body:`<div class="x-aly" role="group" aria-label="${zh?'選擇年度':'Pilih tahun'}" style="--n:${years.length}">${years.map(y=>`<button type="button" data-aly="${y}"><b>${annual.name(y,zh)}</b><small></small></button>`).join('')}</div>
    <p class="v4-dlg-range" data-al="range"></p>
    <div class="x-alsum" aria-live="polite"><div class="x-alleft"><b data-al="left"></b><span>${zh?'小時可以請':'jam tersisa'}</span></div><i class="x-altrack"><u></u></i><p data-al="sum"></p></div>
    <label class="x-allab" for="v4AlTotal">${zh?'這個年度總共有幾小時':'Total jam tahun ini'}</label>
    <div class="x-alset"><button type="button" data-al-step="-8" aria-label="${zh?'少 8 小時':'Kurangi 8 jam'}">−</button><input type="number" id="v4AlTotal" min="0" max="999" step="0.5" inputmode="decimal" autocomplete="off" placeholder="0"><button type="button" data-al-step="8" aria-label="${zh?'多 8 小時':'Tambah 8 jam'}">＋</button></div>
    <p class="x-aldays" data-al="days"></p>
    <button type="button" class="x-alcopy" data-al="copy" hidden></button>
    <button type="button" class="x-alre" data-al="restart" role="switch" hidden><span><b></b><small>${zh?'請假紀錄會留著，只是不再從餘額扣':'Catatan cuti tetap ada, hanya tidak memotong sisa'}</small></span><i aria-hidden="true"></i></button>
    <p class="v4-dlg-note" data-al="note"></p>`,
    onOpen(d){
      const q=k=>d.querySelector(`[data-al="${k}"]`),input=d.querySelector('#v4AlTotal'),errBox=d.querySelector('.v4-dlg-err');
      const paint=()=>{
        const f=draft[ay],raw=f.v,total=raw===''?0:parseFloat(raw)||0,used=f.restart?0:f.used,left=Math.max(0,total-used),set=raw!=='',cur=curALY(),src=getAL(ay-1).total||0,name=annual.name(ay,zh);
        d.querySelectorAll('[data-aly]').forEach(b=>{const y=+b.dataset.aly,g=draft[y],on=y===ay;b.setAttribute('aria-pressed',String(on));b.querySelector('small').textContent=g.v===''?(zh?'還沒設定':'Belum diatur'):(zh?'剩 ':'Sisa ')+hrs(Math.max(0,(parseFloat(g.v)||0)-(g.restart?0:g.used)))+' h'});
        q('range').textContent=alYRange(ay);
        q('left').textContent=set?hrs(left):zh?'還沒設定':'Belum diatur';
        d.querySelector('.x-altrack u').style.width=(set&&used>0?Math.min(100,used/Math.max(total,.5)*100):0).toFixed(1)+'%';
        d.querySelector('.x-alsum').classList.toggle('over',set&&used>total);d.querySelector('.x-alsum').classList.toggle('unset',!set);
        const word=ay>cur?(zh?'已排':'Terjadwal'):(zh?'已用':'Terpakai');
        q('sum').textContent=!set?(zh?'填好總時數就能開始請':'Isi total jam untuk mulai'):used>total?(zh?`${word} ${hrs(used)} h，比總時數多 ${hrs(used-total)} h`:`${word} ${hrs(used)} jam, lebih ${hrs(used-total)} jam`):`${word} ${hrs(used)} / ${hrs(total)} h`;
        q('days').textContent=total>0?(zh?`＝ ${daysText(total,zh)}（一天 8 小時）`:`= ${daysText(total,zh)} (8 jam per hari)`):(zh?'一天算 8 小時，例如 10 天填 80':'1 hari = 8 jam, mis. 10 hari = 80');
        const copy=q('copy');copy.hidden=!(src>0&&was[ay]===''&&raw!==hrs(src));copy.dataset.v=hrs(src);copy.textContent=zh?`跟${annual.name(ay-1,zh)}一樣，${hrs(src)} 小時`:`Sama seperti sebelumnya, ${hrs(src)} jam`;
        const re=q('restart');re.hidden=!(f.used>0);re.setAttribute('aria-checked',String(f.restart));re.querySelector('b').textContent=zh?`${word} ${hrs(f.used)} h 不算，重新起算`:`Abaikan ${hrs(f.used)} jam, mulai ulang`;
        q('note').textContent=ay>cur?(zh?`${ay}/12/26 起請的特休從這裡扣，${annual.name(cur,zh)}的數字不會動。`:`Dipakai mulai 26/12/${ay}; tahun ini tidak berubah.`):ay<cur?(zh?'這是已經結束的年度，只影響年度統計。':'Tahun yang sudah selesai; hanya untuk statistik.'):(zh?`用到 ${ay+1}/12/25 為止，之後改扣${annual.name(cur+1,zh)}。`:`Berlaku sampai 25/12/${ay+1}.`);
      };
      const show=y=>{ay=y;input.value=draft[y].v;errBox.hidden=true;paint()};
      const put=v=>{draft[ay].v=v;input.value=v;errBox.hidden=true;paint()};
      input.addEventListener('input',()=>{draft[ay].v=input.value===''&&input.validity&&input.validity.badInput?'x':input.value;errBox.hidden=true;paint()});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();d.querySelector('[data-x=ok]').click()}});
      d.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.aly)show(+b.dataset.aly);
        else if(b.dataset.alStep)put(hrs(Math.max(0,Math.min(999,(parseFloat(draft[ay].v)||0)+ +b.dataset.alStep))));
        else if(b.dataset.al==='copy')put(b.dataset.v);
        else if(b.dataset.al==='restart'){draft[ay].restart=!draft[ay].restart;paint()}
      });
      d.alShow=show;show(ay);
    },
    onOk(d){
      const changed=years.filter(y=>draft[y].v!==was[y]||draft[y].restart),bad=y=>{const n=Number(draft[y].v);return draft[y].v===''||!Number.isFinite(n)||n<0||n>999||Math.abs(n*2-Math.round(n*2))>1e-9};
      const list=changed.length?changed:draft[ay].v===''?[ay]:[];
      const wrong=list.find(bad);
      if(wrong!==undefined){if(wrong!==ay)d.alShow(wrong);return draft[wrong].v===''?(zh?`請填${annual.name(wrong,zh)}的總時數`:'Isi total jam'):(zh?'請填 0 到 999 的數字，最小單位 0.5 小時':'Isi angka 0–999, kelipatan 0,5')}
      for(const y of list)saveAnnual(y,Number(draft[y].v),draft[y].restart);
      if(list.length)keepLeaveForm(render);
      return'';
    }});
}
/* 從請假表單跳過來設定時，存完要回到剛才填到一半的假別、時段與原因 */
function keepLeaveForm(run){
  const ids=['leaveTypeSel','leaveStartSel','leaveEndSel','leaveReasonIn'],old=ids.map(id=>{const e=document.getElementById(id);return e?e.value:null}),sheet=document.querySelector('#mr .modal-sheet'),top=sheet?sheet.scrollTop:0;
  run();
  if(old[0]===null||!document.getElementById('leaveTypeSel'))return;
  const put=i=>{const e=document.getElementById(ids[i]);if(e&&old[i]!==null)e.value=old[i]};
  put(0);put(3);const m=S.modal,date=m&&ek(m.y,m.m,m.d);if(date&&typeof updateLeaveTimeOptions==='function'){updateLeaveTimeOptions(date);put(1);put(2);updateLeaveTimePreview(date)}
  const now=document.querySelector('#mr .modal-sheet');if(now)now.scrollTop=top;
}
function openReset(){
  const zh=lang==='zh',locked=!!S.lockedRt;
  open({danger:true,icon:typeof UI3D!=='undefined'?UI3D.icon('swap',64):uiIcon('refresh',26),title:zh?'重新設定輪班？':'Atur ulang shift?',ok:zh?'重新設定':'Atur ulang',
    body:`<p class="v4-dlg-note strong">${locked?(zh?'會回到「今天上什麼班？」重新對齊輪班位置；班制維持不變。':'Kembali ke langkah posisi shift; pola tetap.'):(zh?'會清除目前的班制與輪班位置，回到一開始的選擇畫面。':'Pola dan posisi shift saat ini dihapus dan kembali ke layar awal.')}</p><p class="v4-dlg-note">${zh?'請假、事項、備註、薪資設定不受影響。':'Cuti, agenda, catatan dan data gaji tidak berubah.'}</p>`,
    onOk(){
      const el=document.createElement('button');el.dataset.a='reset';
      S.showH=false; /* 從使用說明進來時一併關閉說明，與原本重設後看到設定畫面的結果一致 */
      handle({currentTarget:el,target:el,preventDefault(){},stopPropagation(){}});render();return'';
    }});
}
document.addEventListener('click',e=>{
  if(!document.body.classList.contains('v4'))return;
  const el=e.target.closest&&e.target.closest('[data-a="alEdit"],[data-a="reset"]');
  if(!el||el.closest('#v4-dialog'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(el.dataset.a==='alEdit')openAL(el.dataset.ay?{ay:+el.dataset.ay}:null);else openReset();
},true);
window.MyShiftV4Dialog={open,close,openAL,openReset,annual};
})();
