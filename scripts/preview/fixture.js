// Synthetic fixture (names and leave are invented) shaped like the live data.
(()=>{
  const U='preview-uid',unit='研磨股C班',L=(date,uid,name,type,h,ot)=>{
    const r=getShiftWorkRule(...date.split('-').map(Number)),s=h?0:480,e=h?(ot?720:480):720;
    (leavesCache[date]=leavesCache[date]||[]).push({docId:date+uid+type,uid,name,type:'leave',leaveType:type,hours:h,reason:'',ts:{seconds:1},unit,startOffset:s,endOffset:e,shiftStartMinute:r.startMinute,shiftHours:12,shiftCode:r.shift,schemaVersion:3});
  };
  leavesCache={};
  L('2026-12-03',U,'我','no_overtime',0,1);L('2026-12-04',U,'我','personal',8,1);L('2026-12-06',U,'我','no_overtime',0,1);
  L('2026-11-29',U,'我','sick',8,1);L('2026-12-22',U,'我','no_overtime',0,1);
  L('2026-12-04','a','甲','annual',8,1);L('2026-12-10','a','甲','annual',8,1);L('2026-12-11','b','乙','sick',8,1);L('2026-12-16','c','丙','personal',8,1);
  L('2026-12-24','a','甲','annual',8,1);L('2026-12-24','b','乙','annual',8,1);L('2026-12-28','c','丙','annual',8,1);
  payrollLeaveState={uid:U,unit,loading:false,error:false,months:['2026-10','2026-11','2026-12','2027-01','2027-02'],ownHistoryLoaded:true};
  adminEvCache={'2026-12-16':['meeting'],'2027-01-13':['meeting'],'2027-01-20':['health']};
  adminEvState={months:['2026-10','2026-11','2026-12','2027-01','2027-02'],loading:false,error:false};
  EVS['2026-12-29']=['custom'];NOTES['2026-12-29']='載具保養會同';EVS['2026-12-18']=['class'];
  loadLeaves=()=>Promise.resolve();loadAdminEv=()=>Promise.resolve();
  const now=Date.now(),h0=new Date();h0.setMinutes(0,0,0);h0.setHours(0);const N=24*7,T=[],arr=f=>T.map((_,i)=>f(i));
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':00';
  for(let i=0;i<N;i++)T.push(iso(new Date(+h0+i*36e5)));
  const code=window.__code??2;
  const dayCode=[code,61,3,1,0,63,2];
  const D=[...Array(7)].map((_,i)=>iso(new Date(+h0+i*864e5)).slice(0,10));
  wxData={lat:23.32,lon:120.27,place:{display:'臺南市 鹽水區',town:'鹽水區',county:'臺南市'},source:'Open-Meteo',updatedAt:now,sourceTime:now,temp:22,code,codeModel:code,currentCloud:window.__cloud??30,currentWind:window.__wind??13,currentWindDir:15,currentHum:93,gust:31,
    hTime:T,hTemp:arr(i=>22+4*Math.sin((i%24-8)/24*6.283)),hPrec:arr(i=>dayCode[i/24|0]>50?70:[20,10,5][i%3]),hRain:arr(i=>dayCode[i/24|0]>50?1.2:0),hWind:arr(i=>6+i%7),hWindDir:arr(()=>15),hGust:arr(()=>24),hCode:arr(i=>dayCode[i/24|0]),hCodeModel:arr(i=>dayCode[i/24|0]),hCloud:arr(i=>[30,95,85,20,5,100,40][i/24|0]),hHum:arr(()=>85),
    days:D.map((d,i)=>({date:d,code:dayCode[i],hi:26-i%3,lo:18-i%2})),daily:D.map((d,i)=>({date:d,d,code:dayCode[i],max:26-i%3,min:18-i%2,pop:dayCode[i]>50?80:10})),dTime:D,dCode:dayCode,dMax:D.map((_,i)=>26-i%3),dMin:D.map((_,i)=>18-i%2),dPop:dayCode.map(c=>c>50?80:10)};
  _wxLoading=false;loadWx=()=>Promise.resolve();
  try{const v=_wxCurrentView(wxData);WxFx.update(v.code,v.temp,v.wind,{lat:wxData.lat,lon:wxData.lon,context:v.context})}catch(e){console.error('fx '+e)}
  S.step='cal';render();
})()
