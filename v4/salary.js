/* My Shift 446 — 薪資設定：把原本一長頁拆成五格（計薪日期／獎金／固定薪資／規則／特殊出勤），底部固定儲存。
   欄位、驗證與儲存全部是原 rSalary／saveSalaryForm：這裡先取原表單，再把同一批欄位搬到新版面；少任何一個欄位就直接用原版，不會漏存。 */
(function(){
'use strict';
const root=typeof window!=='undefined'?window:globalThis,orig=root.rSalary;if(typeof orig!=='function')return;
const obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'',INCOME=['base','meal','transport','position'],DEDUCT=['laborIns','healthIns','union','welfare','otherDed'];
let tab='period';
function rebuild(html){
  const doc=new DOMParser().parseFromString(html,'text/html'),zh=lang==='zh',f=doc.querySelector('.payroll-form');if(!f)return html;
  const ids=[...f.querySelectorAll('[id]')].map(e=>e.id),$=id=>doc.getElementById(id),field=k=>{const e=$('sal_'+k);return e&&e.closest('.payroll-field')},el=(h)=>{const t=doc.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
  const period=$('payPeriodEditor'),eff=$('sal_effectiveFrom'),night=$('sal_nightMode'),rule=$('sal_dayRuleMode'),days=[...f.querySelectorAll('.payroll-day')],actions=f.querySelector('.payroll-form-actions'),bonus=field('proposal')&&field('proposal').closest('section');if(!period||!eff||!night||!rule||!bonus||!actions||!field('base'))return html;
  const ym=(period.querySelector('.pay-period-kicker')?.textContent.match(/\d{4}-\d{2}/)||[''])[0]||`${PAY_VIEW.y}-${String(PAY_VIEW.m).padStart(2,'0')}`,[Y,M]=ym.split('-').map(Number);
  const calib=[...f.children].filter(e=>e.matches('section.payroll-form-section')&&![period,bonus].includes(e)&&!e.classList.contains('payroll-basis')&&!e.contains(eff));
  const sheet=el(`<div class="modal-sheet help-sheet payroll-form x-sal" role="dialog" aria-modal="true" aria-label="${zh?'薪資設定':'Pengaturan gaji'}" onclick="event.stopPropagation()"></div>`);
  const T=[['period','cal',zh?'計薪日期':'Periode'],['bonus','trophy',zh?'獎金':'Bonus'],['fixed','wallet',zh?'固定薪資':'Gaji tetap'],['rules','gear',zh?'規則':'Aturan'],['special','swap',zh?'特殊出勤':'Khusus']];
  sheet.append(...f.querySelectorAll('.modal-handle'),el(`<header class="x-salhead"><div><h2>${zh?'薪資設定':'Pengaturan gaji'}</h2><p>${zh?`${Y} 年 ${M} 月的薪資`:`Gaji ${M}/${Y}`}</p></div><button type="button" class="icon-action" data-a="salClose" aria-label="${zh?'關閉':'Tutup'}">×</button></header>`),
    el(`<div class="x-saltabs" role="tablist">${T.map(q=>`<button type="button" role="tab" data-saltab="${q[0]}" aria-selected="${q[0]==='period'}">${obj(q[1],34)}<span>${q[2]}</span></button>`).join('')}</div>`));
  const pane=(k,...n)=>{const p=el(`<div class="x-salpane" role="tabpanel" data-salpane="${k}"${k==='period'?'':' hidden'}></div>`);p.append(...n.filter(Boolean));sheet.append(p);return p},tip=(t)=>el(`<p class="x-saltip">${t}</p>`),card=(title,icon,...n)=>{const c=el(`<section class="x-salcard"><h3>${icon?obj(icon,34):''}<span>${title}</span></h3></section>`);c.append(...n.filter(Boolean));return c},grid=(...n)=>{const g=el('<div class="payroll-form-grid"></div>');g.append(...n.filter(Boolean));return g};
  for(const i of['sal_periodStart','sal_periodEnd','sal_effectiveFrom']){const q=$(i),l=q&&q.closest('label');if(l){l.classList.add('x-datebox');q.after(el(`<b class="x-dateval" data-day-of="${i}"></b>`))}}
  // 1 計薪日期：兩塊日期牌＋整段時間條
  period.querySelector('.pay-period-inputs')?.after(el('<div class="x-salbar" data-salbar><i></i><b></b></div>'));pane('period',period,...calib);
  // 2 獎金
  pane('bonus',card(zh?`${M} 月的獎金`:`Bonus ${M}/${Y}`,'trophy',tip(zh?'班表算不出獎金，還沒發的先填在這裡；已有薪資單的月份會自動帶入。':'Bonus tidak bisa dihitung dari jadwal. Isi di sini bila belum ada slip.'),grid(field('proposal'),field('otherIncome'))));
  // 生效日：固定薪資與規則兩格共用
  const effField=eff.closest('.payroll-field'),effCard=el(`<section class="x-salcard x-saleff" data-salpane="fixed rules" hidden><h3>${obj('flag',34)}<span>${zh?'從哪一天開始生效':'Berlaku mulai'}</span></h3></section>`);effCard.append(effField,tip(zh?'生效日以前照舊的算。只改計薪日期或獎金，不用管這一格。':'Hari sebelumnya tetap memakai aturan lama.'));sheet.append(effCard);
  // 3 固定薪資
  const sum=(k,l)=>el(`<p class="x-salsum ${k}"><span>${l}</span><b data-salsum="${k}">$0</b></p>`);
  pane('fixed',card(zh?'每月固定領':'Pendapatan tetap','pay',grid(...INCOME.map(field)),sum('in',zh?'合計':'Total')),card(zh?'每月固定扣':'Potongan tetap','wallet',grid(...DEDUCT.map(field)),sum('out',zh?'合計':'Total')));
  // 4 規則
  const nightSec=night.closest('section'),dayGrid=$('sal_week_0')&&$('sal_week_0').closest('.payroll-form-grid'),win=$('sal_nightWindowStart').closest('.payroll-form-grid'),nHelp=nightSec.querySelector('.payroll-help');win.setAttribute('data-when','sal_nightMode=hour');if(dayGrid)dayGrid.setAttribute('data-when','sal_dayRuleMode=weekly');field('nightPolicy').setAttribute('data-when','sal_nightMode=shift');
  const more=(t,...n)=>{const d=el(`<details class="x-salmore"><summary>${t}${uiIcon('chevron',15)}</summary></details>`);d.append(...n.filter(Boolean));return d};
  pane('rules',card(zh?'夜點':'Tunjangan malam','moon',grid(field('nightMode'),field('night'),field('nightPolicy')),win,more(zh?'夜點怎麼算的':'Cara hitung',nHelp)),
    card(zh?'平日與假日怎麼分':'Jenis hari','cal',rule.closest('.payroll-field'),dayGrid,tip(zh?'輪班的休息日不一定是週六日；公司固定按星期分類時才選「固定依星期」。':'Pilih aturan mingguan hanya bila perusahaan demikian.')),
    card(zh?'加班':'Lembur','chart',grid(field('otTier1Rate'),field('otTier2Rate'),field('otWageBase'),field('payRounding'))),card(zh?'請假扣薪':'Potongan cuti','leave',grid(field('sickRate'),field('personalRate'),field('leaveWageBase'))),card(zh?'天災停班':'Libur bencana','typhoon',grid(field('disasterPolicy'),field('disasterWorkRate'))),card(zh?'勞退':'Pensiun','shield',grid(field('laborPensionWage'),field('laborPensionSelfRate'),field('laborPensionEmployerRate'))));
  // 5 特殊出勤
  const spec=pane('special',tip(zh?'平常不用填，系統會照班表和請假自動判斷。只有公司安排和班表不同的那天才改。':'Biasanya tidak perlu diisi. Ubah hanya hari yang berbeda dari jadwal.'));
  days.forEach(d=>{const s=d.querySelector('strong'),q=d.querySelector('select');if(s){const m=s.textContent.match(/^(.*?)·\s*(.*)$/),k=(q?.id||'').slice(-10),w=k?new Date(k+'T12:00').getDay():0;if(m)s.innerHTML=`${typeof UI3D!=='undefined'?UI3D.icon(UI3D.shift(gs(...k.split('-').map(Number))),30):''}<span>${m[1].trim()}<small>${zh?'週':''}${t('wk')[w]}</small></span>`}spec.append(d)});
  // 其餘沒有歸類到的欄位一律收在規則頁最後，確保不會遺失
  const keep=[...f.querySelectorAll('.payroll-field')].filter(n=>n.querySelector('[id]'));if(keep.length)sheet.querySelector('[data-salpane=rules]').append(card(zh?'其他':'Lainnya','note',grid(...keep)));
  sheet.append(actions);
  const have=new Set([...sheet.querySelectorAll('[id]')].map(e=>e.id));if(ids.some(i=>/^sal/i.test(i)&&!have.has(i))){console.error('salary form: missing '+ids.filter(i=>/^sal/i.test(i)&&!have.has(i)).join());return html}
  f.replaceWith(sheet);return doc.body.innerHTML;
}
root.rSalary=function(){const html=orig.apply(this,arguments);if(typeof DOMParser==='undefined'||typeof document==='undefined')return html;try{return rebuild(html)}catch(e){console.error('salary form '+e.message);return html}};
if(typeof document==='undefined'||!document.addEventListener)return;
const money=n=>'$'+Math.round(n).toLocaleString('en-US'),val=k=>{const e=document.getElementById('sal_'+k),n=e?parseFloat(e.value):0;return Number.isFinite(n)?n:0};
function live(){
  const s=document.querySelector('#mr .x-sal');if(!s)return;const set=(k,l)=>{const n=s.querySelector(`[data-salsum="${k}"]`);if(n)n.textContent=money(l.reduce((a,q)=>a+val(q),0))};set('in',INCOME);set('out',DEDUCT);
  s.querySelectorAll('[data-day-of]').forEach(n=>{const v=document.getElementById(n.dataset.dayOf)?.value||'',[y,m,d]=v.split('-').map(Number);n.innerHTML=!d?'—':`${lang==='zh'?m+'/'+d:d+'/'+m}<small>${y} ${lang==='zh'?'週':''}${t('wk')[new Date(y,m-1,d).getDay()]}</small>`});
  s.querySelectorAll('[data-when]').forEach(n=>{const[id,v]=n.dataset.when.split('='),e=document.getElementById(id);n.hidden=!!e&&e.value!==v});
  const a=document.getElementById('sal_periodStart'),b=document.getElementById('sal_periodEnd'),bar=s.querySelector('[data-salbar]');
  if(a&&b&&bar){const def=defaultSalaryPeriod(PAY_VIEW.y,PAY_VIEW.m),D=x=>Date.parse(x+'T00:00')/864e5,p0=D(def.start)-6,p1=D(def.end)+6,X=x=>Math.max(0,Math.min(100,(x-p0)/(p1-p0+1)*100));if(Number.isFinite(D(a.value))&&Number.isFinite(D(b.value)))bar.style.cssText=`--a:${X(D(a.value))}%;--b:${X(D(b.value)+1)}%;--da:${X(D(def.start))}%;--db:${X(D(def.end)+1)}%`}
  s.querySelectorAll('.payroll-day').forEach(d=>d.classList.toggle('changed',d.querySelector('select')?.value!=='auto'));
}
function show(k,stay){tab=k;const s=document.querySelector('#mr .x-sal');if(!s)return;s.querySelectorAll('[data-saltab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.saltab===k)));s.querySelectorAll('[data-salpane]').forEach(p=>{p.hidden=!p.dataset.salpane.split(' ').includes(k)});if(!stay)s.scrollTop=0;const b=s.querySelector(`[data-saltab="${k}"]`),w=b&&b.parentElement;if(w)w.scrollLeft=b.offsetLeft-(w.clientWidth-b.offsetWidth)/2}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-saltab]');if(b)show(b.dataset.saltab);else if(e.target.closest&&e.target.closest('.pay-period-editor-foot button'))setTimeout(live,0);
  // 儲存前先翻到有問題的那一格，錯誤訊息才對得上畫面
  if(e.target.closest&&e.target.closest('.x-sal [data-a=salSave]')){const a=parseSalaryDate(document.getElementById('sal_periodStart')?.value),z=parseSalaryDate(document.getElementById('sal_periodEnd')?.value);if(!a||!z||z<a||salaryRangeDays(a,z)>MAX_SALARY_PERIOD_DAYS)show('period');else if(!(val('base')>0))show('fixed')}},true);
for(const ev of['input','change'])document.addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('.x-sal'))live()});
const mr=document.getElementById('mr');if(mr&&root.MutationObserver)new MutationObserver(()=>{if(document.querySelector('#mr .x-sal')){show(tab,true);live()}else tab='period'}).observe(mr,{childList:true});
})();
