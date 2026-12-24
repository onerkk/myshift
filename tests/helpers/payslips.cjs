'use strict';
// Three invented payslips. They follow the same rules as a real statement (components add up, a
// four-hour block is paid to the cent, one night rate explains the month) but no figure is a real one.
const wages={base:33060,meal:2400,transport:1200,position:900};
const baseSum=Object.values(wages).reduce((a,b)=>a+b,0);
const deductions={union:100,welfare:150,laborIns:1000,healthIns:800};
const fixedDed=Object.values(deductions).reduce((a,b)=>a+b,0);
const hourly=baseSum/240,fourHours=939.03;
const restDay=Math.round(hourly*(2*1.3334+6*1.6667));
const overtime=blocks=>Math.round(blocks*fourHours);
const sick=hours=>Math.round(hourly*hours*.5);
function slip(part){
  const s={baseSum,proposal:0,otherIncome:0,holidayPay:0,nightPay:0,fixedDed,leaveDed:0,laborPensionSelf:0,holidayH:0,sickH:0,
    personalH:null,annualH:null,disasterH:null,generalH:null,...part};
  s.otTaxable=Math.round(s.ot*.25);s.otTaxFree=s.ot-s.otTaxable;delete s.ot;
  s.income=s.baseSum+s.proposal+s.otherIncome+s.otTaxFree+s.otTaxable+s.holidayPay+s.nightPay;
  s.deduction=s.fixedDed+s.leaveDed+s.laborPensionSelf;s.net=s.income-s.deduction;return s;
}
const file=(month,s,details)=>({kind:'myshift-payroll',month,slip:s,sourceDetails:{fixedIncome:{...wages},fixedDeduction:{...deductions,otherDed:0},
  fixedPayEffectiveDate:'2026-07-01',attendancePeriodConfirmed:false,...details}});
const nights=7,oldNightRate=480,nightPay=3788;
const august=file('2026-08',slip({proposal:500,ot:overtime(11),weekdayH:44,holidayPay:restDay,holidayH:8,nightPay:3200,sickH:44,leaveDed:sick(44),disasterH:8,generalH:8,payDate:'2026-09-04'}),
  {fixedIncomeHistory:[{effectiveFrom:'2026-05-26',...wages,base:32060,...deductions,otherDed:0}]});
august.inputs={proposal:500,sickHoursOverride:44};
const sep=slip({proposal:300,ot:overtime(13),weekdayH:52,nightPay,sickH:32,leaveDed:sick(32),payDate:'2026-10-05'});
const september=file('2026-09',sep,{nightRuleConfirmed:false,nightBaseline:{version:1,source:'app-screenshot',periodStart:'2026-08-26',periodEnd:'2026-09-20',
  policy:'prorated',shiftHours:12,workedDays:13,workedHours:156,nightRate:oldNightRate,nightPay:nights*oldNightRate,baseSum,otPay:overtime(13),holidayPay:0,fixedDed,leaveDed:sick(32),weekdayH:52,sickH:32}});
const october=file('2026-10',slip({ot:overtime(16),weekdayH:64,holidayPay:restDay,holidayH:8,nightPay:4100,sickH:8,leaveDed:sick(8),disasterH:8,generalH:8,payDate:'2026-11-05'}),{nightRuleConfirmed:false});
const copy=x=>JSON.parse(JSON.stringify(x));
module.exports={wages,deductions,baseSum,fixedDed,hourly,fourHours,restDay,overtime,sick,nights,oldNightRate,nightPay,
  get august(){return copy(august)},get september(){return copy(september)},get october(){return copy(october)}};
