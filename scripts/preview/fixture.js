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
  // 走正式的合成流程：兩個模式＋官方鄉鎮預報＋四個測站。文字故意用官方最長的幾種，檢查會不會被切掉。
  if(typeof WxBlend!=='undefined'&&window.__official!==false){
    const say=['多雲時陰短暫陣雨或雷雨','陰短暫陣雨','陰時多雲','晴時多雲','晴','多雲午後短暫雷陣雨','多雲時晴'],t0=+h0+6*36e5,H=36e5,temp=i=>22+4*Math.sin((i%24-8)/24*6.283),day=k=>Math.min(6,Math.floor((k+6)/24));
    const m=d=>({temp:arr(i=>temp(i)+d),hum:arr(()=>85),wind:arr(i=>6+i%7),dir:arr(()=>15),gust:arr(()=>24),pop:arr(i=>dayCode[i/24|0]>50?80:10),rain:arr(i=>dayCode[i/24|0]>50?1.2:0),code:arr(i=>dayCode[i/24|0]),cloud:arr(i=>[30,95,85,20,5,100,40][i/24|0])});
    const three=[...Array(24).keys()].map(k=>k*3),hours=[...Array(36).keys(),36,39,42,45,48,51,54,57,60,63,66,69];
    Object.assign(wxData,{base:{ec:m(.6),ic:m(-.8)},models:['ecmwf_ifs','icon_global'],provider:'open-meteo',elevation:8,
      official:{kind:'cwa-town',id:'67000020',county:'臺南市',town:'鹽水區',checkedAt:now,near:{modified:+h0+6.25*H,point:hours.map(k=>[t0+k*H,Math.round(temp(k+6)),Math.round(temp(k+6))-2,85]),wind:three.map(k=>[t0+k*H,14.4,0]),
        pop:three.map(k=>[t0+k*H,t0+(k+3)*H,dayCode[day(k)]>50?70:20]),sky:three.map(k=>[t0+k*H,t0+(k+3)*H,dayCode[day(k)],say[day(k)]])},
        week:{modified:+h0+6.25*H,half:[...Array(14).keys()].map(k=>({s:t0+k*12*H,e:t0+(k+1)*12*H,hi:26-k%3,lo:18-k%2,code:dayCode[Math.min(6,k>>1)],text:say[Math.min(6,k>>1)],uv:k%2?undefined:[3,1,2,6,8,4,5][Math.min(6,k>>1)]}))}},
      obs:{kind:'observation',sourceDataset:'O-A0003-001',time:now-14*6e4,obsTime:new Date(now-14*6e4).toISOString(),stationName:'國一N288K',stationId:'CAN010',distanceKm:3.7,count:4,stations:[{name:'國一N288K',km:3.7},{name:'南改義竹分場',km:4.8},{name:'六官養殖協會',km:11.2},{name:'臺南蘭花園區',km:12.6}],temperature:22.3,humidity:93,windKmh:window.__wind??13,windDirection:15,gustKmh:31,gustAt:now-50*6e4,weatherText:'',weather:'',hi:25.6,lo:17.4},
      outlook:{next:{at:now-18*6e4,value:window.__soon??null,near:window.__soon??null,known:true},echo:{at:now-9*6e4,value:null,near:8,known:true},checkedAt:now}});
    WxBlend.rebuild(wxData,now);wxData.code=wxData.codeModel=wxData.codeNow=code;
  }
  _wxLoading=false;loadWx=()=>Promise.resolve();
  try{const v=_wxCurrentView(wxData);WxFx.update(v.code,v.temp,v.wind,{lat:wxData.lat,lon:wxData.lon,context:v.context})}catch(e){console.error('fx '+e)}
  S.step='cal';render();
})()
