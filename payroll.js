/* Payroll v352 (disaster leave policy calibrated to 2026-10 payslip). Immutable night calibration, dated rules and slip audits. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Payroll=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const number=v=>!['number','string'].includes(typeof v)||(typeof v==='string'&&v.trim()==='')?null:
    (Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null);
  const money=v=>Math.round((number(v)||0)+1e-8);
  const standardPayRules=Object.freeze({sickRate:0.5,personalRate:1,otTier1Rate:1.33340,otTier2Rate:1.66670});
  function hourlyWage(monthlyBase){return (number(monthlyBase)??0)/240;}
  function monthlyLeaveDeductions(days){
    let sickRaw=0,personalRaw=0;
    for(const day of days){
      sickRaw+=day.dayLeaveHourly*day.daySickH*day.sickRate;
      personalRaw+=day.dayLeaveHourly*day.dayPersonalH*day.personalRate;
    }
    // The statement posts one deduction after all dates and leave types are combined.
    const leaveDed=money(sickRaw+personalRaw),sickDed=money(sickRaw);
    return {leaveDed,sickDed,personalDed:leaveDed-sickDed};
  }
  const incomeKeys=['baseSum','proposal','otherIncome','otTaxFree','otTaxable','holidayPay','nightPay'];
  const deductionKeys=['fixedDed','leaveDed','laborPensionSelf'];
  const totalKeys=['income','deduction','net'];
  const hourKeys=['weekdayH','holidayH','sickH','personalH','annualH','disasterH','generalH'];
  const optionalKeys=['nightCountOverride','nightTotalOverride','otFrontH','otBackH','sickHoursOverride','personalHoursOverride'];
  function migrate(source){
    const s=Object.assign({},source),old=Number(s.schemaVersion)||0;
    s.monthly=Object.assign({},s.monthly&&typeof s.monthly==='object'&&!Array.isArray(s.monthly)?s.monthly:{});
    if(old<5){
      // Only retire the exact fingerprint the old normalizer injected. Retain a backup.
      const july=s.monthly['2026-07'];
      if(july&&july.payrollCalibrationVersion===1&&Number(s.otWageBase)===39530&&Number(s.leaveWageBase)===39280&&Number(s.night)===553){
        s.retiredCalibration={otWageBase:s.otWageBase,leaveWageBase:s.leaveWageBase,night:s.night};
        s.otWageBase=0;s.leaveWageBase=0;s.night=0;s.legacyRulesNeedReview=true;
      }
      // Old forms wrote zero for every blank field; do not reinterpret those as explicit zero.
      for(const [key,value] of Object.entries(s.monthly)){
        const p=Object.assign({},value);
        if(!p.inputVersion){
          for(const k of optionalKeys)if(!(number(p[k])>0))p[k]=null;
          p.inputVersion=2;
        }
        s.monthly[key]=p;
      }
    }
    if(old<6){
      for(const [key,value] of Object.entries(s.monthly)){
        const p=Object.assign({},value),backup={};
        for(const k of optionalKeys.concat(['otHoursOverride','otTaxFreeOverride','otTaxableOverride','leaveDedOverride'])){
          if(number(p[k])!==null)backup[k]=p[k];
          delete p[k];
        }
        if(Object.keys(backup).length)p.manualEstimateBackup=Object.assign({},p.manualEstimateBackup,backup);
        p.inputVersion=3;s.monthly[key]=p;
      }
    }
    if(old<7){
      if(!s.dayRuleMode||s.dayRuleMode==='unconfirmed')s.dayRuleMode='roster';
      if(!s.nightPolicy||s.nightPolicy==='unconfirmed')s.nightPolicy='auto';
    }
    if(old<9){
      // 2026-10 公司薪資條：颱風停班的 12h 班只列「天災假 8h」，排定加班 4h 不給（平日＋假日給薪時數
      // 72h，App 舊預設 'paid' 多算 4h 加班）。'paid' 是 v348 未經證實的推論，非使用者選擇者一律改回 normalOnly。
      if(s.disasterPolicySource!=='user'){
        const fix=r=>{if(r&&typeof r==='object'&&(r.disasterPolicy===undefined||r.disasterPolicy==='paid'))r.disasterPolicy='normalOnly';};
        if(s.disasterPolicy===undefined||s.disasterPolicy==='paid'){s.disasterPolicy='normalOnly';s.disasterPolicySource='payslip-2026-10';}
        if(s.ruleBaseline&&typeof s.ruleBaseline==='object'){s.ruleBaseline=Object.assign({},s.ruleBaseline);fix(s.ruleBaseline);}
        if(Array.isArray(s.ruleHistory))s.ruleHistory=s.ruleHistory.map(r=>{const c=Object.assign({},r);if(c.disasterPolicy==='paid')c.disasterPolicy='normalOnly';return c;});
      }
    }
    s.schemaVersion=9;
    return s;
  }
  function period(source){
    const p=Object.assign({},source||{});
    for(const key of optionalKeys)p[key]=(!p.inputVersion&&!(number(p[key])>0))?null:number(p[key]);
    p.days=p.days&&typeof p.days==='object'&&!Array.isArray(p.days)?p.days:{};
    return p;
  }
  function slip(raw){
    const s={},errors=[];
    for(const key of incomeKeys.concat(deductionKeys,totalKeys,hourKeys)){
      s[key]=number(raw&&raw[key]);
      if(s[key]!==null&&!hourKeys.includes(key)&&!Number.isSafeInteger(s[key]))errors.push(key+': 金額請填整數元');
    }
    const complete=incomeKeys.concat(deductionKeys,totalKeys).every(k=>s[k]!==null);
    const sum=keys=>keys.reduce((n,k)=>n+(s[k]||0),0);
    if(incomeKeys.every(k=>s[k]!==null)&&s.income!==null&&sum(incomeKeys)!==s.income)errors.push('應領分項合計與公司應領不符');
    if(deductionKeys.every(k=>s[k]!==null)&&s.deduction!==null&&sum(deductionKeys)!==s.deduction)errors.push('應扣分項合計與公司應扣不符');
    if(totalKeys.every(k=>s[k]!==null)&&s.income-s.deduction!==s.net)errors.push('公司應領減應扣與實領不符');
    s.payDate=raw&&/^\d{4}-\d{2}-\d{2}$/.test(raw.payDate||'')?raw.payDate:'';
    return{data:s,complete,valid:complete&&errors.length===0,errors};
  }
  function parseImport(text){
    const raw=JSON.parse(text);
    if(!raw||raw.kind!=='myshift-payroll'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.month||''))throw Error('不是有效的班表薪資匯入檔');
    const result=slip(raw.slip);
    if(!result.valid)throw Error(result.errors.join('；')||'薪資條欄位不完整，未列項目請明確填 0');
    // Whitelist per-period forecast inputs. Never import global rules, identity or arbitrary keys.
    const inputs={};
    for(const key of ['proposal','otherIncome','sickHoursOverride','personalHoursOverride']){
      const n=number(raw.inputs&&raw.inputs[key]);if(n!==null)inputs[key]=n;
    }
    return{month:raw.month,slip:result.data,inputs};
  }
  function dailyOT(kind,worked,ordinaryOT,hourly,r1,r2){
    worked=Math.max(0,Math.min(12,number(worked)||0));
    const h=Math.max(0,Math.min(4,number(ordinaryOT)||0));
    r1=number(r1)??standardPayRules.otTier1Rate;r2=number(r2)??standardPayRules.otTier2Rate;
    if(kind==='rest')return{weekdayH:0,holidayH:worked,front:0,back:0,ordinary:0,
      holiday:hourly*(Math.min(worked,2)*r1+Math.min(Math.max(0,worked-2),6)*r2+Math.max(0,worked-8)*(1+r2))};
    if(kind==='holiday')return{weekdayH:0,holidayH:worked,front:0,back:0,ordinary:0,
      holiday:worked>0?hourly*(8+Math.min(Math.max(0,worked-8),2)*r1+Math.max(0,worked-10)*r2):0};
    return{weekdayH:h,holidayH:0,front:Math.min(h,2),back:Math.max(0,h-2),
      ordinary:hourly*(Math.min(h,2)*r1+Math.max(0,h-2)*r2),holiday:0};
  }
  // For 12-hour rosters, test a full four-hour block against this account's
  // statements. Only select cent precision if it explains a difference from
  // monthly rounding. Partial blocks retain the normal tier calculation.
  function fullShiftOtCents(source,month,hourly,rule){
    if(rule.payRounding!=='nearest'||!(hourly>0))return null;
    const raw=dailyOT('work',12,4,hourly,rule.otTier1Rate,rule.otTier2Rate).ordinary;
    const unit=money(raw*100)/100;
    let matches=0,distinguishes=false;
    for(const [key,record] of Object.entries(source.monthly||{})){
      if(key>month||!record?.slip)continue;
      const checked=slip(record.slip),s=checked.data;
      if(!checked.valid||!(s.weekdayH>0)||s.weekdayH%4!==0)continue;
      const historical=ruleAt(source,key+'-25');
      if(hourlyWage(historical.otWageBase||s.baseSum)!==hourly||
          historical.otTier1Rate!==rule.otTier1Rate||historical.otTier2Rate!==rule.otTier2Rate||
          historical.payRounding!=='nearest')continue;
      const count=s.weekdayH/4,paid=s.otTaxFree+s.otTaxable;
      if(money(unit*count)!==paid)return null;
      matches++;
      if(money(raw*count)!==paid)distinguishes=true;
    }
    return matches>=3&&distinguishes?unit:null;
  }
  // 班別落在停班時段內的時數。startMinute：班別起點（0–1439）；
  // stopFrom(offsetDay)：該日（0＝班別起始日、1＝翌日…）停班自幾分起算（0＝全日），非停班回傳 null。
  function suspensionHours(startMinute,shiftHours,stopFrom){
    const start=Math.max(0,number(startMinute)||0),end=start+Math.max(0,number(shiftHours)||0)*60;let minutes=0;
    for(let day=0;day*1440<end;day++){
      const from=stopFrom(day);if(from===null||from===undefined||!(number(from)!==null))continue;
      minutes+=Math.max(0,Math.min(end,(day+1)*1440)-Math.max(start,day*1440+Math.min(1440,number(from))));
    }
    return minutes/60;
  }
  // 2026-10 薪資條：10/22 晚班（20:00–翌日 08:00）做完，落在 10/23 停班日的 8h 列「假日給薪 8h」
  // ＝休息日倍率 2h×1.3334＋6h×1.6667；停班日之外的 4h 為正常工時、無平日加班。
  function suspensionWorkPay(worked,insideH,ordinaryOT,hourly,r1,r2){
    insideH=Math.max(0,Math.min(number(worked)||0,number(insideH)||0));
    const outside=Math.max(0,(number(worked)||0)-insideH),ot=Math.min(Math.max(0,number(ordinaryOT)||0),Math.max(0,outside-8));
    const w=dailyOT('work',outside,ot,hourly,r1,r2),r=dailyOT('rest',insideH,0,hourly,r1,r2);
    return{weekdayH:w.weekdayH,holidayH:r.holidayH,front:w.front,back:w.back,ordinary:w.ordinary,holiday:r.holiday,suspendedH:insideH};
  }
  function nightUnits(worked,shiftHours,policy){
    worked=Math.max(0,Math.min(shiftHours,number(worked)||0));
    if(!worked||!(shiftHours>0))return{units:0,unknown:false};
    if(policy==='attendance')return{units:1,unknown:false};
    if(policy==='prorated')return{units:worked/shiftHours,unknown:false};
    if(policy==='full')return{units:worked>=shiftHours-1e-7?1:0,unknown:false};
    return{units:worked>=shiftHours-1e-7?1:0,unknown:worked<shiftHours-1e-7};
  }
  function roundPay(value,policy){return policy==='floor'?Math.floor(value+1e-7):Math.round(value+1e-7);}
  const fixedKeys=['base','meal','transport','position','union','welfare','laborIns','healthIns','otherDed'];
  const ruleDefaults={night:0,nightMode:'shift',nightWindowStart:1200,nightWindowEnd:480,nightPolicy:'auto',nightRateSource:'unconfirmed',
    otWageBase:0,leaveWageBase:0,...standardPayRules,
    payRounding:'nearest',dayRuleMode:'roster',weeklyDayKinds:[],laborPensionWage:0,laborPensionSelfRate:0,laborPensionEmployerRate:6,
    // 天災假（颱風停班）：依「天然災害發生事業單位勞工出勤管理及工資給付要點」第 7 點，未出勤宜不扣發工資；
    // 2026-10 公司薪資條：12h 班停班列天災假 8h、未扣款、排定加班 4h 不給 → 預設 normalOnly。
    // paid＝本薪＋排定加班照給；unpaid＝全不給薪。
    disasterPolicy:'normalOnly',
    // 停班日仍出勤者，要點第 7 點「宜加給工資」，倍率由公司決定；0＝尚未確認，不計入。
    disasterWorkRate:0};
  const ruleKeys=Object.keys(ruleDefaults);
  function ruleSnapshot(source){
    const out={};
    for(const k of ruleKeys){const value=source&&source[k];out[k]=value===undefined?ruleDefaults[k]:Array.isArray(value)?value.slice():value;}
    if(out.nightPolicy==='unconfirmed')out.nightPolicy='auto';
    out.weeklyDayKinds=Array.from({length:7},(_,i)=>(out.weeklyDayKinds||[])[i]||'work');
    return out;
  }
  function ruleAt(source,date){
    const rows=(Array.isArray(source.ruleHistory)?source.ruleHistory:[]).filter(r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.effectiveFrom||''))
      .sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
    const out=ruleSnapshot(rows.length?source.ruleBaseline||source:source);
    for(const row of rows)if(row.effectiveFrom<=date)for(const key of ruleKeys)if(row[key]!==undefined)out[key]=Array.isArray(row[key])?row[key].slice():row[key];
    for(const key of Object.keys(standardPayRules))out[key]=number(out[key])??standardPayRules[key];
    return out;
  }
  // Clock ranges are relative to the start of the shift. Null means their location
  // is unknown: a legacy "4 hours" record cannot establish which night hours were worked.
  function attendanceRanges(shiftHours,absences,workedHours){
    const minutes=Math.round(shiftHours*60),missed=new Uint8Array(minutes);
    for(const leave of absences||[]){
      if(number(leave.startOffset)===null||number(leave.endOffset)===null||leave.endOffset<=leave.startOffset)return null;
      for(let i=Math.max(0,Math.round(leave.startOffset));i<Math.min(minutes,Math.round(leave.endOffset));i++)missed[i]=1;
    }
    const ranges=[];let start=null,count=0;
    for(let i=0;i<=minutes;i++){
      const present=i<minutes&&!missed[i];if(present){count++;if(start===null)start=i;}
      else if(start!==null){ranges.push([start,i]);start=null;}
    }
    return Math.abs(count/60-workedHours)<1e-7?ranges:null;
  }
  function nightAllowance(day,rule){
    const sh=number(day.shiftHours)||0,worked=Math.min(sh,number(day.worked)||0),rate=number(rule.night)||0;
    if(rule.nightMode!=='hour'){
      const result=day.shift==='晚'?nightUnits(worked,sh,rule.nightPolicy):{units:0,unknown:false};
      return{...result,amount:result.units*rate,hours:0,scheduledHours:day.shift==='晚'?sh:0,basis:'shift'};
    }
    const start=number(rule.nightWindowStart),end=number(rule.nightWindowEnd);
    if(start===null||end===null||start>=1440||end>=1440)return{units:0,hours:0,amount:0,unknown:true,scheduledHours:0,basis:'hour'};
    const clock=number(day.startMinute)||0,limit=Math.round(sh*60),eligible=new Uint8Array(limit);
    for(let i=0;i<limit;i++){
      const t=(clock+i)%1440;eligible[i]=start===end|| (start<end?t>=start&&t<end:t>=start||t<end)?1:0;
    }
    const scheduledHours=eligible.reduce((a,b)=>a+b,0)/60;
    if(!worked||!scheduledHours)return{units:0,hours:0,amount:0,unknown:false,scheduledHours,basis:'hour'};
    const ranges=day.workRanges;
    if(!Array.isArray(ranges)){
      const hours=scheduledHours*worked/sh;
      return{units:hours,hours,amount:hours*rate,unknown:true,scheduledHours,basis:'hour'};
    }
    const counted=new Uint8Array(limit);
    for(const range of ranges)for(let i=Math.max(0,Math.round(range[0]));i<Math.min(limit,Math.round(range[1]));i++)counted[i]=eligible[i];
    const hours=counted.reduce((a,b)=>a+b,0)/60;
    return{units:hours,hours,amount:hours*rate,unknown:false,scheduledHours,basis:'hour'};
  }
  // A screenshot can establish an observed attendance unit, but cannot prove a
  // company's complete policy. Keep that original observation immutable. Never
  // divide the slip amount by today's editable roster or leave totals.
  function calibrateNight(month,official,baseline){
    const check=slip(official),b=baseline||{};
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||!check.valid||b.source!=='app-screenshot')return null;
    // Newer screenshots show equivalent shifts directly, without the calendar boundaries.
    if(b.version===2){
      const units=number(b.equivalentShifts),days=number(b.workedDays),hours=number(b.workedHours),sh=number(b.shiftHours);
      if(b.policy!=='prorated'||!(units>0&&days>=units&&Number.isInteger(days)&&sh>0&&sh<=12&&hours>0&&hours<=days*sh)||
          !(number(b.nightRate)>0)||money(units*b.nightRate)!==number(b.nightPay)||
          number(b.baseSum)!==check.data.baseSum||number(b.otPay)!==check.data.otTaxFree+check.data.otTaxable||
          check.data.weekdayH===null||check.data.holidayH===null||number(b.otHours)!==check.data.weekdayH+check.data.holidayH||!(check.data.nightPay>0))return null;
      return {version:2,source:'payslip-calibrated',sourceMonth:month,sourceNightPay:check.data.nightPay,
        sourceUnits:units,shiftHours:sh,rate:check.data.nightPay/units,policy:b.policy,verified:false,baseline:{...b}};
    }
    if(b.version!==1||
        !['attendance','prorated','full'].includes(b.policy))return null;
    const validDate=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
      const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;};
    if(!validDate(b.periodStart)||!validDate(b.periodEnd)||b.periodStart>b.periodEnd)return null;
    const oldRate=number(b.nightRate),oldPay=number(b.nightPay),shiftHours=number(b.shiftHours),workedDays=number(b.workedDays),workedHours=number(b.workedHours);
    if(!(oldRate>0)||!(oldPay>0)||!(shiftHours>0)||shiftHours>12||!(workedDays>0)||!Number.isInteger(workedDays)||
        workedHours===null||workedHours>workedDays*shiftHours+1e-7)return null;
    const units=oldPay/oldRate,span=(Date.parse(b.periodEnd)-Date.parse(b.periodStart))/86400000+1;
    if(units>workedDays+1e-7||workedDays>span||check.data.nightPay<=0)return null;
    // Known non-night components and company hours must agree. Unknown fields
    // remain unknown and are never filled with zero to validate a policy.
    const pairs={baseSum:check.data.baseSum,otPay:check.data.otTaxFree+check.data.otTaxable,holidayPay:check.data.holidayPay,
      fixedDed:check.data.fixedDed,leaveDed:check.data.leaveDed,weekdayH:check.data.weekdayH,sickH:check.data.sickH};
    if(Object.entries(pairs).some(([key,value])=>value===null||number(b[key])===null||Math.abs(number(b[key])-value)>1e-7))return null;
    const snapshot={version:1,source:'app-screenshot',policy:b.policy,periodStart:b.periodStart,periodEnd:b.periodEnd,
      nightRate:oldRate,nightPay:oldPay,shiftHours,workedDays,workedHours};
    for(const key of Object.keys(pairs))snapshot[key]=number(b[key]);
    return{version:1,source:'payslip-calibrated',sourceMonth:month,sourceNightPay:check.data.nightPay,
      sourceUnits:units,shiftHours,rate:check.data.nightPay/units,policy:b.policy,verified:false,baseline:snapshot};
  }
  // Effective inputs for the verified reference account. They contain no
  // attendance totals or take-home target. The ordinary daily engine still
  // computes each component, including changes after editing a shift.
  const novemberTerms=Object.freeze({sourceMonth:'2026-11',nightRate:676,shiftHours:12,
    previousHealthIns:1129,healthIns:1036});
  function isReferenceOwner(user){
    return !!user?.uid&&user.emailVerified===true&&String(user.email||'').toLowerCase()==='onerkk@gmail.com';
  }
  function forecastRevision(source,month,user){
    if(!isReferenceOwner(user)||(source.referenceOwnerUid&&source.referenceOwnerUid!==user.uid))return null;
    const terms=savedTerms(source)||novemberTerms;
    return month>=terms.sourceMonth?terms:null;
  }
  // 這組金額正從程式搬到本人帳號（SAL.datedTerms）。帳號裡有了就只讀帳號的；下一版把程式裡的刪掉。
  function savedTerms(source){
    const t=source&&source.datedTerms;
    return t&&/^\d{4}-(0[1-9]|1[0-2])$/.test(t.sourceMonth||'')&&['nightRate','shiftHours','previousHealthIns','healthIns'].every(k=>number(t[k])>0)?t:null;
  }
  function moveTermsToAccount(source,user){
    if(!isReferenceOwner(user)||savedTerms(source)||(source.referenceOwnerUid&&source.referenceOwnerUid!==user.uid))return null;
    return Object.assign({},source,{datedTerms:Object.assign({},novemberTerms),referenceOwnerUid:user.uid});
  }
  function automaticNightCalibration(source,month,revision){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||''))return null;
    const monthly=source.monthly||{},keys=Object.keys(monthly).filter(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&k<=month).sort().reverse();
    for(const key of keys){
      if(revision&&key<revision.sourceMonth)break;
      const record=monthly[key]||{},saved=record.nightCalibration;
      if(!saved||saved.source!=='payslip-calibrated'||saved.sourceMonth!==key)continue;
      const result=calibrateNight(key,record.slip,saved.baseline);
      // A later edited statement invalidates the original observation; it must
      // not silently re-fit the original baseline to a different payment.
      if(result&&result.sourceNightPay===saved.sourceNightPay&&result.sourceUnits===saved.sourceUnits)return result;
    }
    if(revision)return {source:'dated-rate',sourceMonth:revision.sourceMonth,shiftHours:revision.shiftHours,
      policy:'prorated',rate:revision.nightRate,verified:false};
    return null;
  }
  function salaryAt(source,date){
    const rows=(Array.isArray(source.wageHistory)?source.wageHistory:[])
      .filter(r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.effectiveFrom||''))
      .sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
    const row=rows.filter(r=>r.effectiveFrom<=date).pop();
    // Future explicit changes in the normal salary form take precedence. Historical
    // rows remain immutable; editing today's salary must not rewrite previous pay.
    const out=Object.assign({},source,source.wageBaseline||{});
    // For dates after the last historical statement, a differing current setting
    // is retained without inventing a retrospective effective date.
    const hasDatedChange=rows.some(r=>r.source==='user-change'&&r.effectiveFrom>source.wageHistoryCutoff);
    const live=source.wageHistoryCutoff&&!hasDatedChange&&date>source.wageHistoryCutoff&&row&&row.effectiveFrom<=source.wageHistoryCutoff;
    if(live){for(const k of fixedKeys)if(number(source[k])!==null)out[k]=number(source[k]);}
    else {for(const r of rows)if(r.effectiveFrom<=date)for(const k of fixedKeys)if(number(r[k])!==null)out[k]=number(r[k]);}
    out.baseSum=['base','meal','transport','position'].reduce((v,k)=>v+(number(out[k])||0),0);
    out.fixedDed=['union','welfare','laborIns','healthIns','otherDed'].reduce((v,k)=>v+(number(out[k])||0),0);
    out.effectiveFrom=row?row.effectiveFrom:null;
    return out;
  }
  function attachReference(source,raw){
    const parsed=parseImport(JSON.stringify(raw)),s=migrate(source),details=raw.sourceDetails||{};
    const previous=s.monthly[parsed.month]||{};
    if(details.periodOnly&&slip(previous.slip).valid&&JSON.stringify(slip(previous.slip).data)!==JSON.stringify(parsed.slip))
      throw Error('此月份已有另一份有效薪資單');
    // A user's later saved, complete statement wins over the bundled reference.
    s.monthly[parsed.month]={...previous};
    if(!slip(previous.slip).valid)Object.assign(s.monthly[parsed.month],{slip:parsed.slip,referenceSource:'provided-payslip',inputVersion:3});
    const target=s.monthly[parsed.month];
    // HR's settlement hours document a payment. Daily attendance drives earnings.
    const hr=details.hrAttendance;
    if(details.periodOnly&&hr){
      const rows=Array.isArray(hr.overtimeHourRows)?hr.overtimeHourRows.map(number):[];
      const settled=number(hr.expiredCompPaidH);
      if(!rows.length||rows.includes(null)||settled===null)throw Error('HR 工時參照資料不完整');
      target.hrAttendance={overtimeHourRows:rows,expiredCompPaidH:settled};
    }
    const calibration=calibrateNight(parsed.month,target.slip,details.nightBaseline);
    if(calibration&&slip(target.slip).data.nightPay===parsed.slip.nightPay&&!target.nightCalibration)target.nightCalibration=calibration;
    const current={...(details.fixedIncome||{}),...(details.fixedDeduction||{})};
    if(!previous.fixedSalary&&Object.keys(current).length)target.fixedSalary={...current};
    target.bonusSources={...previous.bonusSources};
    for(const key of ['proposal','otherIncome']){
      if(target.bonusSources[key]!=='manual'&&!(number(previous[key])>0)){
        target[key]=slip(target.slip).data[key];target.bonusSources[key]='provided-payslip';
      }
    }
    if(details.periodOnly){
      // Carry a documented deduction change forward only while the prior setting still applies.
      // Income effective dates on a statement do not establish earlier deduction rates.
      if(!target.deductionForecast){
        const forecast={},prior=Object.keys(source.monthly||{}).filter(k=>k<parsed.month&&source.monthly[k]?.fixedSalary).sort().pop();
        const before=prior?source.monthly[prior].fixedSalary:{};
        for(const key of Object.keys(details.fixedDeduction||{})){
          if(fixedKeys.includes(key)&&number(before[key])!==null&&number(current[key])!==null&&before[key]!==current[key])
            forecast[key]={before:before[key],after:current[key]};
        }
        target.deductionForecast=forecast;
      }
      return s;
    }
    for(const k of fixedKeys)if(number(current[k])!==null&&(!(number(s[k])>0)||(details.fixedIncomeHistory||[]).some(r=>number(r[k])===number(s[k]))))s[k]=number(current[k]);
    const history=Array.isArray(s.wageHistory)?s.wageHistory.slice():[];
    for(const r of details.fixedIncomeHistory||[]){
      if(!r||!/^\d{4}-\d{2}-\d{2}$/.test(r.effectiveFrom||'')||history.some(h=>h.effectiveFrom===r.effectiveFrom))continue;
      const row={effectiveFrom:r.effectiveFrom,source:'provided-payslip'};
      for(const k of fixedKeys)if(number(r[k])!==null)row[k]=number(r[k]);
      history.push(row);
    }
    if(/^\d{4}-\d{2}-\d{2}$/.test(details.fixedPayEffectiveDate||'')&&!history.some(r=>r.effectiveFrom===details.fixedPayEffectiveDate)){
      history.push({effectiveFrom:details.fixedPayEffectiveDate,...current,source:'provided-payslip'});
    }
    if(!(number(s.night)>0)&&s.nightRateSource!=='configured'&&number(details.nightEstimate&&details.nightEstimate.rate)>0){
      s.night=number(details.nightEstimate.rate);s.nightPolicy='auto';s.nightRateSource='unconfirmed';
    }
    s.wageHistory=history;s.wageHistoryCutoff=[s.wageHistoryCutoff||'',parsed.month+'-25'].sort().pop();s.enabled=number(s.base)>0;
    return s;
  }
  function monthSalary(source,month,revision){
    const result=salaryAt(source,month+'-25'),saved=source.monthly&&source.monthly[month]&&source.monthly[month].fixedSalary;
    if(!saved){
      const prior=Object.keys(source.monthly||{}).filter(k=>k<month&&source.monthly[k]?.fixedSalary).sort();
      // Subsequent statements can confirm the same rate with an empty change
      // list. Replay consecutive changes rather than discarding their origin.
      let start=prior.length;
      while(start>0&&source.monthly[prior[start-1]].deductionForecast)start--;
      for(const k of prior.slice(start)){
        const record=source.monthly[k];
        for(const [key,change] of Object.entries(record.deductionForecast)){
          const edited=(source.wageHistory||[]).some(r=>r.source==='user-change'&&r.effectiveFrom.slice(0,7)>=k&&r.effectiveFrom<=month+'-25'&&number(r[key])!==null&&(!Array.isArray(r.changedKeys)||r.changedKeys.includes(key)));
          if(!edited&&result[key]===change.before){
            result[key]=change.after;
            if(key==='healthIns')result.healthInsSourceMonth=k;
          }
        }
      }
      if(revision&&result.healthIns===revision.previousHealthIns){
        const since=revision.sourceMonth;
        const edited=(source.wageHistory||[]).some(r=>r?.source==='user-change'&&r.effectiveFrom>=since+'-01'&&
          r.effectiveFrom<=month+'-25'&&number(r.healthIns)!==null&&(!r.changedKeys||r.changedKeys.includes('healthIns')));
        const recent=prior.filter(k=>k>=since&&number(source.monthly[k].fixedSalary.healthIns)!==null).pop();
        if(!edited){
          result.healthIns=recent?number(source.monthly[recent].fixedSalary.healthIns):revision.healthIns;
          result.healthInsSourceMonth=recent||since;
        }
      }
      result.fixedDed=['union','welfare','laborIns','healthIns','otherDed'].reduce((v,k)=>v+(number(result[k])||0),0);
    }
    if(saved){for(const key of fixedKeys)if(number(saved[key])!==null)result[key]=number(saved[key]);
      result.baseSum=['base','meal','transport','position'].reduce((v,k)=>v+(number(result[k])||0),0);
      result.fixedDed=['union','welfare','laborIns','healthIns','otherDed'].reduce((v,k)=>v+(number(result[k])||0),0);}
    return result;
  }
  function inferNightRule(observations){
    const rows=(observations||[]).filter(r=>r&&r.complete===true&&number(r.amount)!==null&&Array.isArray(r.days));
    if(rows.length<2)return null;
    const matches=[];
    for(const policy of ['attendance','prorated','full']){
      let low=0,high=Infinity;
      for(const r of rows){
        const units=r.days.reduce((v,d)=>v+nightUnits(d.worked,d.shiftHours,policy).units,0);
        if(!units){if(r.amount>0){high=-1;break;}continue;}
        low=Math.max(low,(r.amount-.5)/units);high=Math.min(high,(r.amount+.5)/units);
      }
      if(high>=low&&Number.isFinite(high)){
        const rate=Math.round((low+high)*50)/100;
        if(rate<high&&rows.every(r=>money(r.days.reduce((v,d)=>v+nightUnits(d.worked,d.shiftHours,policy).units,0)*rate)===r.amount))matches.push({policy,rate,sampleCount:rows.length});
      }
    }
    // Several policies can coincide for full shifts. Do not silently pick one.
    return matches.length===1?matches[0]:null;
  }
  function validateNightRule(observations){
    const unique=new Map();
    for(const r of observations||[])if(r&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month||''))unique.set(r.month,r);
    const rows=[...unique.values()].filter(r=>r.complete===true).sort((a,b)=>a.month.localeCompare(b.month));
    if(rows.length<3)return null;
    const train=rows.slice(0,-1),holdout=rows[rows.length-1],rule=inferNightRule(train);
    if(!rule)return null;
    const expected=money(holdout.days.reduce((n,d)=>n+nightUnits(d.worked,d.shiftHours,rule.policy).units,0)*rule.rate);
    if(number(holdout.amount)===null||expected!==holdout.amount)return null;
    return{...rule,sampleCount:rows.length,validatedMonth:holdout.month,source:'history-matched'};
  }
  function historyAudit(records){
    const rows=(records||[]).map(r=>{
      const check=slip(r.slip),e=r.estimate;
      if(!check.valid||!e)return{month:r.month,valid:false,pending:false,matched:false,differences:[],hourMismatches:[]};
      const compared=reconcile(e,check.data),s=check.data;
      const pairs={sickH:e.sickPayH,personalH:e.personalPayH,annualH:e.annualH,disasterH:e.disasterH,weekdayH:e.weekdayH,holidayH:e.holidayH};
      const hourMismatches=Object.keys(pairs).filter(k=>s[k]!==null&&number(pairs[k])!==null&&Math.abs(s[k]-pairs[k])>.001);
      const differences=compared.rows.filter(x=>x.delta!==null&&x.delta!==0).map(x=>({key:x.key,delta:x.delta}));
      return{month:r.month,valid:true,pending:!!e.dataPending,matched:compared.matched&&!hourMismatches.length,actual:s.net,estimate:e.net,differences,hourMismatches};
    });
    return{total:rows.length,valid:rows.filter(r=>r.valid).length,matched:rows.filter(r=>r.matched).length,rows};
  }
  function reconcile(est,official){
    const checked=slip(official),s=checked.data;
    const rows=incomeKeys.concat(deductionKeys).map(key=>{
      // Ordinary overtime tax categories require the actual company split; never prorate hours.
      const estimate=key==='otTaxFree'||key==='otTaxable'?null:number(est[key]);
      return{key,estimate,actual:s[key],delta:estimate===null||s[key]===null?null:estimate-s[key],deduction:deductionKeys.includes(key)};
    });
    const ordinary=s.otTaxFree!==null&&s.otTaxable!==null?s.otTaxFree+s.otTaxable:null;
    rows.splice(3,2,{key:'otPay',estimate:est.otPay,actual:ordinary,delta:ordinary===null?null:est.otPay-ordinary,deduction:false});
    const deltas={};for(const k of totalKeys)deltas[k]=s[k]===null?null:est[k]-s[k];
    const hourValues={weekdayH:est.weekdayH,holidayH:est.holidayH,sickH:est.sickPayH,personalH:est.personalPayH,annualH:est.annualH,disasterH:est.disasterH};
    const hourMismatches=Object.keys(hourValues).filter(k=>s[k]!==null&&number(hourValues[k])!==null&&Math.abs(s[k]-hourValues[k])>.001);
    return{...checked,rows,deltas,hourMismatches,matched:checked.valid&&!est.incomplete&&!hourMismatches.length&&rows.every(r=>r.delta===0)&&totalKeys.every(k=>deltas[k]===0)};
  }
  return{number,money,isReferenceOwner,forecastRevision,moveTermsToAccount,standardPayRules,hourlyWage,monthlyLeaveDeductions,migrate,period,slip,parseImport,dailyOT,fullShiftOtCents,suspensionHours,suspensionWorkPay,nightUnits,roundPay,salaryAt,monthSalary,ruleAt,ruleSnapshot,ruleKeys,attendanceRanges,nightAllowance,calibrateNight,automaticNightCalibration,attachReference,inferNightRule,validateNightRule,historyAudit,fixedKeys,reconcile,incomeKeys,deductionKeys,totalKeys,hourKeys,optionalKeys};
});
