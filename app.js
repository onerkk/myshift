/* ════════════════════════════════════════════════════════════
   農民曆引擎 + UI（歐那）— 純前端精算，已對 sxtwl+cnlunar 逐日驗證 0 誤差
   宜忌神煞資料另存 almanac-yiji.json（2025-2028）首次開農曆時載入並由 SW 快取
   ════════════════════════════════════════════════════════════ */
/* === MyShift 農民曆引擎 almanac.js ===
   純前端計算：農曆/干支(年立春界·月節界·日)/節氣/廿八宿/建除/黃黑道/沖煞/納音/彭祖/胎神/吉神方位
   宜忌神煞另由 almanac-yiji.json 提供(2025-2028 真實通書資料)
   所有演算法已對 sxtwl + cnlunar 標準庫逐日驗證 0 誤差 */
(function(global){
'use strict';
var GAN="甲乙丙丁戊己庚辛壬癸";
var ZHI="子丑寅卯辰巳午未申酉戌亥";
var SX ="鼠牛虎兔龍蛇馬羊猴雞狗豬";
var WX5=["木","木","火","火","土","土","金","金","水","水"]; // 天干五行
var XIU28=["角","亢","氐","房","心","尾","箕","斗","牛","女","虛","危","室","壁","奎","婁","胃","昴","畢","觜","參","井","鬼","柳","星","張","翼","軫"];
var XIU_LUCK={"角":"吉","亢":"凶","氐":"凶","房":"吉","心":"凶","尾":"吉","箕":"吉","斗":"吉","牛":"凶","女":"凶","虛":"凶","危":"凶","室":"吉","壁":"吉","奎":"凶","婁":"吉","胃":"吉","昴":"凶","畢":"吉","觜":"凶","參":"吉","井":"吉","鬼":"凶","柳":"凶","星":"凶","張":"吉","翼":"凶","軫":"吉"};
var JIANCHU=["建","除","滿","平","定","執","破","危","成","收","開","閉"];
var HD2=["青龍","明堂","天刑","朱雀","金匱","天德","白虎","玉堂","天牢","玄武","司命","勾陳"];
var HD_GOOD={"青龍":1,"明堂":1,"金匱":1,"天德":1,"玉堂":1,"司命":1};
var LUNAR=[19416,19168,42352,21717,53856,55632,91476,22176,39632,21970,19168,42422,42192,53840,119381,46400,54944,44450,38320,84343,18800,42160,46261,27216,27968,109396,11104,38256,21234,18800,25958,54432,59984,92821,23248,11104,100067,37600,116951,51536,54432,120998,46416,22176,107956,9680,37584,53938,43344,46423,27808,46416,86869,19872,42416,83315,21168,43432,59728,27296,44710,43856,19296,43748,42352,21088,62051,55632,23383,22176,38608,19925,19152,42192,54484,53840,54616,46400,46752,103846,38320,18864,43380,42160,45690,27216,27968,44870,43872,38256,19189,18800,25776,29859,59984,27480,23232,43872,38613,37600,51552,55636,54432,55888,30034,22176,43959,9680,37584,51893,43344,46240,47780,44368,21977,19360,42416,86390,21168,43312,31060,27296,44368,23378,19296,42726,42208,53856,60005,54576,23200,30371,38608,19195,19152,42192,118966,53840,54560,56645,46496,22224,21938,18864,42359,42160,43600,111189,27936,44448,84835,37744,18936,18800,25776,92326,59984,27296,108228,43744,37600,53987,51552,54615,54432,55888,23893,22176,42704,21972,21200,43448,43344,46240,46758,44368,21920,43940,42416,21168,45683,26928,29495,27296,44368,84821,19296,42352,21732,53600,59752,54560,55968,92838,22224,19168,43476,41680,53584,62034,54560];
// 節氣日（台灣/北京同為 UTC+8）1900–2100：每年 24 位數字＝當日−基準日，由 sxtwl 天文演算產生並逐日核對
var JQ_BASE=[4,19,3,18,4,19,4,19,4,20,4,20,6,22,6,22,6,22,7,22,6,21,6,21];
var JQ_PACK="211122112122112121222211221122122222212222222221222122222232222222222222222233223232223232222222322222112122112121222211221122122222212222222221222122222222222222222222222233223232223232222222322222112122112121222211221122122222212222222221222122222222222222222222222233223232223232222222322222112122112121222111211122122222212221222221221122122222222222222222222223222232222232222222222222112122112121122111211122122122212221222221221122122222222222222221222223222232222232222222222222112122112121122111211122112122212221222211221122122222222222222221222122222232222232222222222222112122112121122111211122112122212221222211221122122222212222222221222122222232222232222222222222112122112121111111211122112122112121222211221122122222212222222221222122222232222222222222222222112121112121111111211122112122112121222211221122122222212222222221222122222222222222222222222222112121112121111111211122112122112121222211221122122222212222222221222122222222222222222222222222112121112121111111211122112122112121222211221122122222212222222221222122222222222222222222222222111121112121111111211122112122112121122111211122122222212221222221221122122222222222222222222212111121111121111111111122112122112121122111211122112122212221222221221122122222222222222222222212111121111121111111111122112122112121122111211122112122212221222211221122122222212222222221222211111121111121111111111122112122112121122111211122112122112121222211221122122222212222222221222111111121111111111111111122112121112121111111211122112122112121222211221122122222212222222221222111111121111111111111111122112121112121111111211122112122112121222211221122122222212222222221222111111111111111111111111122112121112121111111211122112122112121222211221122122222212222222221222111111111111111111111111122111121112121111111211122112122112121222211221122122222212221222221222111011111111111111111111122111121111121111111211122112122112121122211211122122122212221222221222111011111111111111111111122111121111121111111211122112122112121122111211122112122212221222221221111011111101111111111111112111121111121111111111122112122112121122111211122112122112221222211221111011111101111111110111111111121111111111111111122112121112121122111211122112122112121222211221111011111101111111110111011111121111111111111111122112121112121111111211122112122112121222211221111011111101111111110111011111111111111111111111122112121112121111111211122112122112121222211221111011111101111111110111011111111111111111111111122112121112121111111211122112122112121222211221111011111101111111110111011111111111111111111111122111121111121111111211122112122112121222211221111011111101110111110111011011111111111111111111122111121111121111111211122112122112121122211221111011011101110111110111011011111101111111111111122111121111121111111211122112122112121122111211111001011101110111110110011011111101111111111111112111121111121111111111122112121112121122111211111001011001010111110110011011111101111111110111111111121111111111111111122112121112121122111211111001011001010111100110011011111101111111110111011111111111111111111111122112121112121111111211111001011001010111100110011011111101111111110111011111111111111111111111122112121112121111111211111001011001010111100110011011111101111111110111011111111111111111111111122111121111121111111211111001011001010111100110011011111101111111110111011111111111111111111111122111121111121111111211111001011001010111100110011011011101110111110111011011111111111111111111122111121111121111111211111001011001010011100110011001011101110111110111011011111101111111111111122111121111121111111211111001010001010011000100011001011001010111110110011011111101111111111111111111121111111111111111111001010001010011000100011001011001010111110110011011111101111111111111111111111111111111111111111001010001010011000100011001011001010111100110011011111101111111110111111111111111111111111111111001010001010000000100011001011001010111100110011011111101111111110111011111111111111111111111111001010001010000000100011001011001010111100110011011111101111111110111011111111111111111111111111000010000010000000100011001011001010111100110011011011101110111110111011111111111111111111111111000010000010000000100011001011001010011100110011011011101110111110111011011111101111111111111111000010000010000000100011001011001010011100110011001011001110111110111011011111101111111111111111000010000010000000100011001010001010011000110011001011001010111110110011011111101111111111111100000010000000000000000011001010001010011000100011001011001010111110110011011111101111111111111100000000000000000000000011001010001010011000100011001011001010111100110011011111101111111110111100000000000000000000000011001010001010000000100011001011001010111100110011011111101111111110111000000000000000000000000011001010000010000000100011001011001010111100110011011111101111111110111011111111111111111111";
var JQ_Y0=1900,JQ_Y1=2100,JQ={};
for(var _y=JQ_Y0;_y<=JQ_Y1;_y++){var _a=[];for(var _i=0;_i<24;_i++){var _d=JQ_BASE[_i]+(+JQ_PACK.charAt((_y-JQ_Y0)*24+_i));_a.push((_i<18?"0":"")+(Math.floor(_i/2)+1)+(_d<10?"0":"")+_d);}JQ[String(_y)]=_a;}
var NAYIN=["海中金","海中金","爐中火","爐中火","大林木","大林木","路旁土","路旁土","劍鋒金","劍鋒金","山頭火","山頭火","澗下水","澗下水","城頭土","城頭土","白蠟金","白蠟金","楊柳木","楊柳木","井泉水","井泉水","屋上土","屋上土","霹靂火","霹靂火","松柏木","松柏木","長流水","長流水","砂中金","砂中金","山下火","山下火","平地木","平地木","壁上土","壁上土","金箔金","金箔金","覆燈火","覆燈火","天河水","天河水","大驛土","大驛土","釵釧金","釵釧金","桑柘木","桑柘木","大溪水","大溪水","砂中土","砂中土","天上火","天上火","石榴木","石榴木","大海水","大海水"];
var FETUS=["碓磨門外東南","碓磨廁外東南","廚灶爐外正南","倉庫門外正南","房床廁外正南","佔門床外正南","佔碓磨外正南","廚灶廁外西南","倉庫爐外西南","房床門外西南","門碓棲外西南","碓磨床外西南","廚灶碓外西南","倉庫廁外西南","房床廁外正南","房床爐外正西","碓磨棲外正西","廚灶床外正西","倉庫碓外西北","房床廁外西北","佔門爐外西北","碓磨門外西北","廚灶棲外西北","倉庫床外西北","房床碓外正北","佔門廁外正北","碓磨爐外正北","廚灶門外正北","倉庫棲外正北","占房床房內北","佔門碓房內北","碓磨門房內北","廚灶爐房內北","倉庫門房內北","房床棲房內中","佔門床房內中","佔碓磨房內南","廚灶廁房內南","倉庫爐房內南","房床門房內南","門雞棲房內東","碓磨床房內東","廚灶碓房內東","倉庫廁房內東","房床爐房內東","佔大門外東北","碓磨棲外東北","廚灶床外東北","倉庫碓外東北","房床廁外東北","佔門爐外東北","碓磨門外正東","廚灶棲外正東","倉庫床外正東","房床碓外正東","佔門廁外正東","碓磨爐外東南","倉庫棲外東南","占房床外東南","佔門碓外東南"];
var PENG_GAN=["甲不開倉 財物耗散","乙不栽植 千株不長","丙不修灶 必見災殃","丁不剃頭 頭必生瘡","戊不受田 田主不祥","己不破券 二比並亡","庚不經絡 織機虛張","辛不合醬 主人不嘗","壬不泱水 更難提防","癸不詞訟 理弱敵強"];
var PENG_ZHI=["子不問卜 自惹禍殃","丑不冠帶 主不還鄉","寅不祭祀 神鬼不嘗","卯不穿井 水泉不香","辰不哭泣 必主重喪","巳不遠行 財物伏藏","午不苫蓋 屋主更張","未不服藥 毒氣入腸","申不安床 鬼祟入房","酉不會客 醉坐顛狂","戌不吃犬 作怪上床","亥不嫁娶 不利新郎"];
var DIRS=[["喜神東北","財神東北","福神正北","陽貴西南","陰貴東北"],["喜神西北","財神東北","福神西南","陽貴西南","陰貴正北"],["喜神西南","財神西南","福神西北","陽貴正西","陰貴西北"],["喜神正南","財神西南","福神東南","陽貴西北","陰貴正西"],["喜神東南","財神正北","福神東北","陽貴東北","陰貴西南"],["喜神東北","財神正北","福神正北","陽貴正北","陰貴西南"],["喜神西北","財神正東","福神西南","陽貴正南","陰貴東北"],["喜神西南","財神正東","福神西北","陽貴東北","陰貴正南"],["喜神正南","財神正南","福神東南","陽貴正東","陰貴東南"],["喜神東南","財神正南","福神東北","陽貴東南","陰貴正東"]];
var JQ_DISPLAY=["小寒","大寒","立春","雨水","驚蟄","春分","清明","穀雨","立夏","小滿","芒種","夏至","小暑","大暑","立秋","處暑","白露","秋分","寒露","霜降","立冬","小雪","大雪","冬至"];
var LM_CN=["正","二","三","四","五","六","七","八","九","十","冬","臘"];
var LD_CN=["初一","初二","初三","初四","初五","初六","初七","初八","初九","初十","十一","十二","十三","十四","十五","十六","十七","十八","十九","二十","廿一","廿二","廿三","廿四","廿五","廿六","廿七","廿八","廿九","三十"];
// 節在 display order 的偶數索引 -> 該節起的月支idx (小寒0->丑1, 立春2->寅2 ...大雪22->子0)
var JIE=[[0,1],[2,2],[4,3],[6,4],[8,5],[10,6],[12,7],[14,8],[16,9],[18,10],[20,11],[22,0]];

function jdn(y,m,d){var a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;
  return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;}
function mod(n,m){return ((n%m)+m)%m;}

// ---- 農曆 (lunarInfo 標準表, base 1900-01-31) ----
function leapMonth(y){return LUNAR[y-1900]&0xf;}
function leapDays(y){if(!leapMonth(y))return 0;return (LUNAR[y-1900]&0x10000)?30:29;}
function monthDays(y,m){return (LUNAR[y-1900]&(0x10000>>m))?30:29;}
function lYearDays(y){var s=348,i;for(i=0x8000;i>0x8;i>>=1)s+=(LUNAR[y-1900]&i)?1:0;return s+leapDays(y);}
function s2l(y,m,d){
  var offset=Math.round((Date.UTC(y,m-1,d)-Date.UTC(1900,0,31))/86400000);
  var i,temp=0,year,leap,isLeap=false,mo;
  for(i=1900;i<2101&&offset>0;i++){temp=lYearDays(i);offset-=temp;}
  if(offset<0){offset+=temp;i--;}
  year=i; leap=leapMonth(i); isLeap=false;
  for(mo=1;mo<13&&offset>0;mo++){
    if(leap>0&&mo==(leap+1)&&!isLeap){mo--;isLeap=true;temp=leapDays(year);}
    else{temp=monthDays(year,mo);}
    if(isLeap&&mo==(leap+1))isLeap=false;
    offset-=temp;
  }
  if(offset===0&&leap>0&&mo==leap+1){if(isLeap){isLeap=false;}else{isLeap=true;mo--;}}
  if(offset<0){offset+=temp;mo--;}
  var day=offset+1;
  return {year:year,month:mo,day:day,isLeap:isLeap,
          mCn:(isLeap?"閏":"")+LM_CN[mo-1]+"月",
          dCn:LD_CN[day-1],
          monthBig:(monthDays(year,mo)===30)};
}

// ---- 干支 ----
function dayGZ(y,m,d){var i=mod(jdn(y,m,d)+49,60);return {gz:GAN[i%10]+ZHI[i%12],g:i%10,z:i%12};}
function jqYear(y,idx){var s=(JQ[String(y)]||[])[idx];return s?{m:+s.slice(0,2),d:+s.slice(2)}:null;}
function yearGZ(y,m,d){ // 立春界
  var lc=jqYear(y,2); var yy=y;
  if(lc){ if(m<lc.m||(m===lc.m&&d<lc.d)) yy=y-1; }
  var gi=mod(yy-4,10),zi=mod(yy-4,12);
  return {gz:GAN[gi]+ZHI[zi],g:gi,z:zi,solarYear:yy};
}
function monthZhi(y,m,d){
  var target=m*100+d,best=null,arr=JQ[String(y)];
  if(arr){for(var k=0;k<JIE.length;k++){var di=JIE[k][0],s=arr[di];if(!s)continue;
    if(parseInt(s,10)<=target)best=JIE[k][1];}}
  if(best===null)best=0; // 立春前(早一月)屬子月
  return best;
}
function monthGZ(y,m,d){
  var yg=yearGZ(y,m,d).g;                 // 立春界年干
  var zi=monthZhi(y,m,d);                 // 月支idx
  var yin=mod(yg%5*2+2,10);               // 五虎遁:寅月起干
  var off=mod(zi-2,12);                   // 自寅起算
  var gi=mod(yin+off,10);
  return {gz:GAN[gi]+ZHI[zi],g:gi,z:zi};
}

// ---- 廿八宿 / 建除 / 黃黑道 / 沖煞 ----
function xiu(y,m,d){var x=XIU28[mod(jdn(y,m,d)-17,28)];return {name:x,luck:XIU_LUCK[x]||""};}
function jianChu(dz,mz){return JIANCHU[mod(dz-mz,12)];}
function huangDao(dz,mz){var q=mod((mz-2)*2,12);var g=HD2[mod(dz-q,12)];return {god:g,good:!!HD_GOOD[g]};}
var SHA={0:"南",1:"東",2:"北",3:"西"}; // 申子辰南/巳酉丑東/寅午戌北/亥卯未西
function chongSha(dz){
  var chong=SX[mod(dz+6,12)];
  var grp; // 三合局
  if([8,0,4].indexOf(dz)>=0)grp=0;       // 申子辰
  else if([5,9,1].indexOf(dz)>=0)grp=1;  // 巳酉丑
  else if([2,6,10].indexOf(dz)>=0)grp=2; // 寅午戌
  else grp=3;                            // 亥卯未
  return {chongSx:chong, chongZhi:ZHI[mod(dz+6,12)], sha:SHA[grp]};
}

// ---- 節氣 (當日 / 下一個 + 倒數) ----
function jieqiOn(y,m,d){var arr=JQ[String(y)];if(!arr)return null;var s=(""+m).padStart(2,"0")+(""+d).padStart(2,"0");
  for(var i=0;i<24;i++)if(arr[i]===s)return JQ_DISPLAY[i];return null;}
function nextJieqi(y,m,d){
  var today=Date.UTC(y,m-1,d);
  for(var yy=y;yy<=y+1;yy++){var arr=JQ[String(yy)];if(!arr)continue;
    for(var i=0;i<24;i++){var s=arr[i];if(!s)continue;var t=Date.UTC(yy,(+s.slice(0,2))-1,+s.slice(2));
      if(t>today)return {name:JQ_DISPLAY[i],month:+s.slice(0,2),day:+s.slice(2),days:Math.round((t-today)/86400000)};}}
  return null;
}

// ---- 納音 / 彭祖 / 胎神 / 方位 ----
function nayin(gzIdx){return NAYIN[gzIdx];}
function gz60(y,m,d){return mod(jdn(y,m,d)+49,60);}

// ---- 完整組裝 ----
function full(y,m,d){
  var L=s2l(y,m,d);
  var Y=yearGZ(y,m,d), M=monthGZ(y,m,d), D=dayGZ(y,m,d);
  var di=gz60(y,m,d);
  var hd=huangDao(D.z,M.z);
  var cs=chongSha(D.z);
  var xx=xiu(y,m,d);
  var nj=nextJieqi(y,m,d);
  var dow=["日","一","二","三","四","五","六"][new Date(y,m-1,d).getDay()];
  return {
    solar:{y:y,m:m,d:d,dow:dow},
    lunar:L,
    gz:{year:Y.gz,month:M.gz,day:D.gz,solarYear:Y.solarYear},
    zodiac:SX[mod(Y.solarYear-4,12)],          // 生肖(年, 立春界)
    dayWuxing:WX5[D.g],                          // 日干五行
    nayin:{year:nayin(mod(Y.solarYear-4,60)), day:nayin(di)},
    nayinDay:nayin(di),
    jieqiToday:jieqiOn(y,m,d),
    nextJieqi:nj,
    jianchu:jianChu(D.z,M.z),
    huangdao:hd,
    xiu:xx,
    chongsha:cs,
    peng:[PENG_GAN[D.g],PENG_ZHI[D.z]],
    fetus:FETUS[di],
    dirs:DIRS[D.g],                              // [喜神,財神,福神,陽貴,陰貴]
    gz60day:di
  };
}

var API={full:full,s2l:s2l,dayGZ:dayGZ,yearGZ:yearGZ,monthGZ:monthGZ,
  jianChu:jianChu,xiu:xiu,huangDao:huangDao,chongSha:chongSha,
  jieqiOn:jieqiOn,nextJieqi:nextJieqi,gz60:gz60,nayin:nayin,
  _const:{GAN:GAN,ZHI:ZHI,SX:SX}};
global.Almanac=API;
if(typeof module!=="undefined"&&module.exports)module.exports=API;
})(typeof window!=="undefined"?window:(typeof globalThis!=="undefined"?globalThis:this));
/* ===== MyShift 農民曆 UI helpers (歐那) ===== */
(function(){
'use strict';
// 宜忌神煞資料(2025-2028, almanac-yiji.json)：首次開啟農曆時載入一次，之後 Service Worker 已快取 → 離線可用
var YIJI=null, YIJI_STATE="idle"; // idle | loading | ready | error
var RANGE_LO=2025, RANGE_HI=2028; // 宜忌資料涵蓋年份(與 almanac-yiji.json 一致)
function inRange(y){return y>=RANGE_LO&&y<=RANGE_HI;}
function _base(){return location.pathname.replace(/[^/]*$/,"");}
window.loadYiji=function(){
  if(YIJI_STATE==="ready"||YIJI_STATE==="loading")return;
  YIJI_STATE="loading";
  fetch(_base()+"almanac-yiji.json")
    .then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json();})
    .then(function(j){YIJI=j;YIJI_STATE="ready";if(j&&j.range){var p=(""+j.range).split("-");if(p.length===2){RANGE_LO=+p[0];RANGE_HI=+p[1];}}try{if(typeof render==="function")render();}catch(e){}})
    .catch(function(e){YIJI_STATE="error";try{if(typeof render==="function")render();}catch(e2){}});
};
function yijiFor(y,m,d){
  if(!YIJI||!YIJI.days)return null;
  var rec=YIJI.days[y+"-"+m+"-"+d];
  if(!rec)return null;
  var V=YIJI.vocab, LV=YIJI.level||["從宜不從忌","從宜亦從忌","從忌不從宜","諸事皆忌"];
  return {good:rec[0].map(function(i){return V[i];}),
          bad: rec[1].map(function(i){return V[i];}),
          gGod:rec[2].map(function(i){return V[i];}),
          bGod:rec[3].map(function(i){return V[i];}),
          level:rec[4], levelName:LV[rec[4]]||""};
}

// CSS 一次性注入（index.html 不可改，故由 JS 注入）
function injCSS(){
  if(document.getElementById("alm-css"))return;
  var s=document.createElement("style"); s.id="alm-css";
  s.textContent=
   ".lun-mini{display:block;font-size:9px;line-height:1.05;margin-top:1px;color:#9e6000;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
  +".lun-mini.jq{color:#c62828}"
  +".lun-mini.first{color:#00695c;font-weight:700}"
  +".alm-strip{margin:6px 0;padding:9px 12px;border-radius:10px;background:linear-gradient(135deg,#fff8e1,#fff3e0);border:1px solid #ffd699;cursor:pointer;display:flex;align-items:center;gap:6px;font-size:12px;color:#6d4c00;line-height:1.4;flex-wrap:wrap}"
  +".alm-strip b{color:#bf360c}"
  +".alm-strip .ar{margin-left:auto;color:#bf8a00;font-size:11px;white-space:nowrap}"
  +".alm-box{margin:10px 0 4px;border:1px solid #e8d9b0;border-radius:12px;overflow:hidden;background:#fffdf7}"
  +".alm-hd{background:linear-gradient(135deg,#7a5c00,#a87b00);color:#fff;padding:9px 14px;font-weight:700;font-size:14px;letter-spacing:1px;display:flex;align-items:center;gap:6px}"
  +".alm-bd{padding:10px 14px}"
  +".alm-big{text-align:center;padding:2px 0 9px;border-bottom:1px dashed #e0cda0;margin-bottom:8px}"
  +".alm-big .gd{font-size:12px;color:#8a6a00}"
  +".alm-big .lz{font-size:21px;font-weight:800;color:#5d4000;margin:3px 0;letter-spacing:2px}"
  +".alm-big .dz{font-size:15px;color:#a05a00;font-weight:700}"
  +".alm-row{display:flex;font-size:12.5px;line-height:1.55;padding:3px 0;border-bottom:1px solid #f3ecd8}"
  +".alm-row .k{flex:0 0 52px;color:#9b8550;font-weight:600}"
  +".alm-row .v{flex:1;color:#4a3d20}"
  +".alm-tag{display:inline-block;font-size:10px;padding:0 5px;border-radius:4px;margin-left:5px}"
  +".alm-tag.g{background:#e8f5e9;color:#2e7d32}.alm-tag.b{background:#ffebee;color:#c62828}"
  +".alm-yi,.alm-ji{padding:7px 0;border-bottom:1px solid #f3ecd8}"
  +".alm-lvrow{padding:7px 0 3px;font-size:12px;color:#9b8550;display:flex;align-items:center;gap:6px;flex-wrap:wrap}"
  +".alm-lv{display:inline-block;font-size:11px;font-weight:700;padding:1px 8px;border-radius:5px}"
  +".alm-lv.g{background:#e8f5e9;color:#2e7d32}.alm-lv.n{background:#fff3e0;color:#a86b00}.alm-lv.b{background:#ffebee;color:#c62828}"
  +".alm-fierce{font-size:11px;font-weight:700;color:#fff;background:#c62828;padding:1px 8px;border-radius:5px}"
  +".alm-yi .lab{color:#2e7d32;font-weight:800;font-size:14px;margin-right:6px}"
  +".alm-ji .lab{color:#c62828;font-weight:800;font-size:14px;margin-right:6px}"
  +".alm-words{font-size:12px;color:#4a3d20;line-height:1.85;word-break:break-all}"
  +".alm-god{font-size:11px;line-height:1.7;color:#6b5b30;padding-top:3px}"
  +".alm-god .gl{color:#2e7d32;font-weight:700}.alm-god .bl{color:#c62828;font-weight:700}"
  +".alm-note{font-size:10.5px;color:#9a824f;background:#fbf6e8;border-radius:6px;padding:7px 9px;margin-top:8px;line-height:1.55}"
  +".alm-dirs{display:flex;flex-wrap:wrap;gap:4px 6px;font-size:11px;margin-top:2px}"
  +".alm-dirs span{background:#f3ecd8;border-radius:5px;padding:1px 7px;color:#6d4c00}";
  document.head.appendChild(s);
}

// 日格小字：節氣優先 → 初一顯示月名 → 其餘顯示農曆日
window.lunarCellText=function(y,m,d){
  injCSS();
  var A=window.Almanac; if(!A)return"";
  try{
    var jq=A.jieqiOn(y,m,d);
    if(jq)return '<span class="lun-mini jq">'+jq+'</span>';
    var L=A.s2l(y,m,d);
    if(L.day===1)return '<span class="lun-mini first">'+L.mCn+'</span>';
    return '<span class="lun-mini">'+L.dCn+'</span>';
  }catch(e){return"";}
};

// 今日農民曆橫條（可點 → 開今日完整農民曆）
window.lunarTodayStrip=function(){
  injCSS();
  var A=window.Almanac; if(!A)return"";
  if(YIJI_STATE==="idle")loadYiji();
  try{
    var f=A.full(TY,TM,TD);
    var jq=f.jieqiToday?('<b>'+f.jieqiToday+'</b> · '):'';
    var extra="";
    if(YIJI_STATE==="ready"){var yj=yijiFor(TY,TM,TD); if(yj&&yj.good.length){extra=' · 宜 '+yj.good.slice(0,3).join("、");}}
    else if(YIJI_STATE==="loading"){extra=' · 宜忌載入中…';}
    return '<div class="alm-strip" data-a="almToday">📜 今日 '+jq+'農曆'+f.lunar.mCn+f.lunar.dCn+' · <b>'+f.gz.day+'日</b> · 生肖'+f.zodiac+extra+'<span class="ar">完整 ›</span></div>';
  }catch(e){return"";}
};

// 完整農民曆（day-detail modal 內）
window.lunarModalBlock=function(y,m,d){
  injCSS();
  var A=window.Almanac; if(!A)return"";
  if(YIJI_STATE==="idle")loadYiji();
  try{
  var f=A.full(y,m,d);
  var hd=f.huangdao.good?'<span class="alm-tag g">黃道吉日</span>':'<span class="alm-tag b">黑道凶日</span>';
  var xl=f.xiu.luck==="吉"?'<span class="alm-tag g">吉</span>':(f.xiu.luck==="凶"?'<span class="alm-tag b">凶</span>':'');
  var jqLine;
  if(f.jieqiToday){jqLine='<b style="color:#c62828">'+f.jieqiToday+'</b>（今日交節）';}
  else if(f.nextJieqi){jqLine='下一節氣 <b>'+f.nextJieqi.name+'</b>（'+f.nextJieqi.month+'/'+f.nextJieqi.day+'，還有 '+f.nextJieqi.days+' 天）';}
  else{jqLine='—';}
  var yiji, yj=yijiFor(y,m,d);
  if(yj){
    var lvCls=yj.level===0?'g':(yj.level>=2?'b':'n');
    var lvTag=yj.levelName?'<span class="alm-lv '+lvCls+'">'+yj.levelName+'</span>':'';
    var fierce=(yj.level===3);
    yiji='<div class="alm-lvrow">宜忌等第 '+lvTag+(fierce?'<span class="alm-fierce">凶日・吉事勿用</span>':'')+'</div>'
        +'<div class="alm-yi"><span class="lab">宜</span><span class="alm-words">'+(yj.good.length?yj.good.join("、"):'諸事不宜')+'</span></div>'
        +'<div class="alm-ji"><span class="lab">忌</span><span class="alm-words">'+(yj.bad.length?yj.bad.join("、"):'諸事不忌')+'</span></div>'
        +'<div class="alm-god"><span class="gl">吉神宜趨：</span>'+(yj.gGod.join("、")||"—")+'</div>'
        +'<div class="alm-god"><span class="bl">凶神宜忌：</span>'+(yj.bGod.join("、")||"—")+'</div>';
  } else if(YIJI_STATE==="loading"){
    yiji='<div class="alm-words" style="color:#9a824f;padding:7px 0">宜忌・神煞資料載入中…</div>';
  } else if(YIJI_STATE==="error"){
    yiji='<div class="alm-words" style="color:#c62828;padding:7px 0">宜忌資料載入失敗（離線且尚未快取，連網開啟一次即可）</div>';
  } else if(!inRange(y)){
    yiji='<div class="alm-note">宜忌・吉凶神煞為真實通書資料，目前涵蓋 '+RANGE_LO+'–'+RANGE_HI+' 年；此日超出範圍，故僅顯示上方曆法資訊（干支/節氣/建除/黃黑道/廿八宿/沖煞/納音/彭祖/胎神/方位皆為精算）。</div>';
  } else {
    yiji='<div class="alm-words" style="color:#9a824f;padding:7px 0">宜忌・神煞資料載入中…</div>';
  }
  var dirs=f.dirs.map(function(x){return '<span>'+x+'</span>';}).join("");
  return '<div class="alm-box"><div class="alm-hd">📜 農民曆</div><div class="alm-bd">'
   +'<div class="alm-big"><div class="gd">'+f.solar.y+'年'+f.solar.m+'月'+f.solar.d+'日　星期'+f.solar.dow+'</div>'
   +'<div class="lz">'+f.gz.year+'年　'+f.lunar.mCn+(f.lunar.monthBig?'大':'小')+'　'+f.lunar.dCn+'</div>'
   +'<div class="dz">'+f.gz.day+'日</div></div>'
   +'<div class="alm-row"><div class="k">干支</div><div class="v">年 '+f.gz.year+'　月 '+f.gz.month+'　日 '+f.gz.day+'</div></div>'
   +'<div class="alm-row"><div class="k">生肖</div><div class="v">'+f.zodiac+'　納音 '+f.nayinDay+'（'+f.dayWuxing+'）</div></div>'
   +'<div class="alm-row"><div class="k">節氣</div><div class="v">'+jqLine+'</div></div>'
   +'<div class="alm-row"><div class="k">建除</div><div class="v">'+f.jianchu+'　值神 '+f.huangdao.god+hd+'</div></div>'
   +'<div class="alm-row"><div class="k">廿八宿</div><div class="v">'+f.xiu.name+'宿'+xl+'</div></div>'
   +'<div class="alm-row"><div class="k">沖煞</div><div class="v">沖'+f.chongsha.chongSx+'（'+f.chongsha.chongZhi+'）　煞'+f.chongsha.sha+'</div></div>'
   +yiji
   +'<div class="alm-row" style="border:none;margin-top:6px"><div class="k">彭祖</div><div class="v" style="font-size:11.5px">'+f.peng[0]+'　'+f.peng[1]+'</div></div>'
   +'<div class="alm-row" style="border:none"><div class="k">胎神</div><div class="v">'+f.fetus+'</div></div>'
   +'<div class="alm-row" style="border:none;align-items:flex-start"><div class="k">方位</div><div class="v"><div class="alm-dirs">'+dirs+'</div></div></div>'
   +'</div></div>';
  }catch(e){return'<div class="alm-box"><div class="alm-bd" style="color:#c62828;font-size:12px">農民曆計算錯誤：'+e.message+'</div></div>';}
};
})();

const fbConfig={apiKey:"AIzaSyBKgqmsDIZgqf8nxWTDdTqVS01H0TIOCj4",authDomain:"myshift-a67f1.firebaseapp.com",projectId:"myshift-a67f1",storageBucket:"myshift-a67f1.firebasestorage.app",messagingSenderId:"779297515930",appId:"1:779297515930:web:7f5ba8992c5d5081a9f223"};
firebase.initializeApp(fbConfig);
const fbAuth=firebase.auth(),fbDb=firebase.firestore();
fbAuth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
let fbUser=null;
let fbAuthReady=false;

// ═══════════════════════════════════════════════════════════════
// Firestore 寫入佇列 — 序列化所有寫入操作，避免 SDK INTERNAL ASSERTION bug
// 所有對 Firestore 的寫入都應透過 fsEnqueue(fn) 進行
// ═══════════════════════════════════════════════════════════════
const _fsQueue=[];let _fsRunning=false;
function fsEnqueue(fn,label){
  return new Promise((resolve,reject)=>{
    _fsQueue.push({fn,label:label||"",resolve,reject});
    _fsDrain();
  });
}
async function _fsDrain(){
  if(_fsRunning)return;
  _fsRunning=true;
  while(_fsQueue.length){
    const job=_fsQueue.shift();
    try{
      const r=await job.fn();
      job.resolve(r);
    }catch(e){
      console.log("fs err ["+job.label+"]",e);
      // 偵測 Firestore SDK 致命錯誤
      if(/INTERNAL ASSERTION/i.test(e&&e.message||"")){
        _fsQueue.length=0;// 清空佇列
        _fsRunning=false;
        _handleFatalFsError();
        job.reject(e);
        return;
      }
      job.reject(e);
    }
    // 讓出事件迴圈一輪（不固定 sleep，避免累積延遲）
    await Promise.resolve();
  }
  _fsRunning=false;
}
let _fatalShown=false;
function _handleFatalFsError(){
  if(_fatalShown)return;_fatalShown=true;
  setTimeout(()=>{
    if(confirm(lang==="zh"?"雲端連線出現異常，需重新載入頁面才能繼續。現在重新載入？":"Connection error. Reload?")){
      location.reload();
    }
  },100);
}

// ═══════════════════════════════════════════════════════════════
// cloudSave debounce — 短時間多次呼叫只執行最後一次
// ═══════════════════════════════════════════════════════════════
let _cloudSaveTimer=null;
function _scheduleCloudSave(){
  if(_cloudSaveTimer)clearTimeout(_cloudSaveTimer);
  const uid=fbUser&&fbUser.uid;
  _cloudSaveTimer=setTimeout(()=>{_cloudSaveTimer=null;if(uid&&fbUser&&fbUser.uid===uid)cloudSave().catch(e=>console.log("cloudSave err",e))},800);
}

let _authInitUid="",_authInitRequest=0,_cloudLoadRequest=0;
let _cloudLoading=false;
function _doAuthInit(){
  const user=fbUser;
  if(!user||_authInitUid===user.uid)return;
  _authInitUid=user.uid;
  const request=++_authInitRequest;
  const current=()=>request===_authInitRequest&&fbUser&&fbUser.uid===user.uid;
  _cloudLoading=true;render();
  // Configuration and location have their own live state; neither blocks the
  // user's roster. Only restore the user document before showing/editing it.
  loadAppConfig();
  _autoLocateOnLogin();
  return cloudLoad().then(restored=>{
    if(!current())return;
    _cloudLoading=false;render();
    // Touch this document only after its restore has finished: even the SDK's
    // pending local mutation must not sit in front of the initial user read.
    fsEnqueue(()=>fbDb.collection("users").doc(user.uid).set({displayName:user.displayName||"",email:user.email||"",photoURL:user.photoURL||"",lastLogin:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}),"loginTouch").catch(()=>{});
    // These reads must not wait for loginTouch/salary writes or each other.
    // loadLeaves already includes the full own history and synchronizes ALD.
    loadLeaves();loadAdminEv();
    if(restored!==false)loadPayrollReference().then(()=>{if(current())render()});
  }).catch(e=>{if(current()){_cloudLoading=false;render();console.log("auth init err",e)}});
}
// 登入後自動定位：權限已授予就重抓最新位置，確保天氣對應實際所在地
function _autoLocateOnLogin(){
  try{
    if(navigator.permissions&&navigator.permissions.query){
      navigator.permissions.query({name:'geolocation'}).then(ps=>{
        // 已授權 → 更新定位；失敗時保留最後有效的位置
        if(ps.state==='granted'){
          if(!_readWxManual())loadWx({relocate:true});
        }
        // 權限變動時（使用者後來才允許）自動重抓
        ps.onchange=function(){if(this.state==='granted'&&!_readWxManual())loadWx({force:true,relocate:true})};
      }).catch(()=>{});
    }
  }catch(e){}
}
function syncALYearLeaves(){
  if(!fbUser)return Promise.resolve();
  const uid=fbUser.uid;
  return Promise.resolve().then(async()=>{
    const start=`${curALY()}-12-26`; // 本年度與之後先排好的明年度都要對帳
    const annualIds=new Set();
    getLeaveTypes().forEach(lt=>{if(lt.id==="annual"||lt.name==="特休"||lt.nameId==="Cuti Tahunan")annualIds.add(lt.id)});
    if(!annualIds.size)annualIds.add("annual");
    const snap=await fbDb.collection("leaves").where("uid","==",uid).get();
    if(!fbUser||fbUser.uid!==uid)return;
    let changed=false;
    const found={};
    snap.forEach(doc=>{
      const v=doc.data();
      if(!annualIds.has(v.leaveType)||!v.date||v.date<start||alCleared(v,v.date))return;
      found[v.date]=(found[v.date]||0)+(v.hours||0);
    });
    for(const date in found){if(ALD[date]!==found[date]){ALD[date]=found[date];changed=true}}
    if(changed){sAL();render()}
  }).catch(e=>console.log("syncALYear err",e));
}
// Keep the existing offline cache, but give every signed-in account its own
// snapshot. An account without cloud data must never inherit another roster.
let _accountDataOwner=null;
try{_accountDataOwner=localStorage.getItem("sb_account_uid")}catch(e){}
const _accountSnapshots=new Map();
function _accountData(){
  return {config:{rt:S.rt,pos:S.pos,ep:true,unit:S.unit||"",lockedUnit:S.lockedUnit||"",lockedRt:S.lockedRt||""},
    ev:EVS,al:AL,ald:ALD,tyd:TYD,tym:TYM,otd:OTD,alReset:AL_RESET_TS,notes:NOTES,shiftov:SHIFT_OV,sal:SAL};
}
function _rememberAccountData(uid){
  if(!uid)return;
  const raw=JSON.stringify(_accountData());
  _accountSnapshots.set(uid,raw);
  try{localStorage.setItem("sb_account_data:"+uid,raw)}catch(e){}
}
function _selectAccountData(uid){
  const previous=fbUser&&fbUser.uid||_accountDataOwner;
  if(previous===uid||previous===null&&!uid)return;
  if(_cloudSaveTimer){clearTimeout(_cloudSaveTimer);_cloudSaveTimer=null}
  if(previous)_rememberAccountData(previous);
  let saved=null;
  if(uid){try{saved=JSON.parse(_accountSnapshots.get(uid)||localStorage.getItem("sb_account_data:"+uid)||"null")}catch(e){}}
  // Adopt the pre-update offline data on the first login only. Once ownership
  // is known, a different uid starts with its own snapshot or clean defaults.
  if(previous!==null||saved){
    const data=saved&&typeof saved==='object'?saved:{},cfg=data.config||{};
    S.rt=cfg.rt||"4on2off";S.pos=cfg.pos??null;S.unit=cfg.unit||"";
    S.lockedUnit=cfg.lockedUnit||"";S.lockedRt=cfg.lockedRt||"";
    S.step=S.pos===null?"type":"cal";
    S.wT=S.wS=S.wD=S.wN=S.modal=null;
    S.showH=S.showStats=S.showSal=S.showLeavesOv=S.showShare=false;
    EVS=data.ev||{};AL=data.al||{};ALD=data.ald||{};TYD=data.tyd||{};TYM=data.tym||{};OTD=data.otd||{};
    AL_RESET_TS=data.alReset||{};NOTES=data.notes||{};SHIFT_OV=data.shiftov||{};
    SAL=JSON.parse(JSON.stringify(Object.assign({},SAL_DEFAULT,data.sal||{})));
    if(typeof showAdmin!=="undefined")showAdmin=false;
    if(typeof LEAVES_OV_DATA!=="undefined"){LEAVES_OV_DATA=[];leavesOvRequest++;leavesOvLoading=false;leavesOvError=false;leavesOvSearch="";leavesOvUnitF="";leavesOvTypeF=""}
    if(typeof _lastOverlayKind!=="undefined")_lastOverlayKind="";
  }
  const data=_accountData(),keys={sb_c:data.config,sb_ev:data.ev,sb_al2:data.al,sb_ald:data.ald,
    sb_tyd:data.tyd,sb_tym:data.tym,sb_otd:data.otd,sb_al_reset:data.alReset,sb_notes:data.notes,sb_shiftov:data.shiftov,sb_sal:data.sal};
  for(const [key,value] of Object.entries(keys)){
    const raw=JSON.stringify(value);
    try{localStorage.setItem(key,raw)}catch(e){}
    if(key!=="sb_sal"&&key!=="sb_al_reset"&&key!=="sb_tym")try{sCk(key,raw,3650)}catch(e){}
  }
  _accountDataOwner=uid;
  try{localStorage.setItem("sb_account_uid",uid)}catch(e){}
}
function _acceptAuthUser(u){
  const changed=(fbUser&&fbUser.uid||"")!==(u&&u.uid||"");
  _selectAccountData(u&&u.uid||"");
  if(SAL.referenceOwnerUid&&(!u||u.uid!==SAL.referenceOwnerUid)){SAL=Object.assign({},SAL_DEFAULT,{monthly:{}});try{localStorage.removeItem("sb_sal")}catch(e){}}
  fbUser=u;fbAuthReady=true;
  if(changed){
    // Ignore late reads from a previous session, even when logging back into
    // the same uid. Popup, redirect and auth callbacks share one initializer.
    _authInitUid="";_authInitRequest++;_cloudLoadRequest++;
    _loading=false;_cloudLoading=false;
    payrollLeaveRequest++;leavesCache={};
    payrollLeaveState={uid:"",unit:"",loading:false,error:false,months:[]};
    payrollReferenceRequest++;payrollReferenceState='idle';
    loadAppConfig(true);
  }
  if(u){
    _doAuthInit();
  }else if(changed){loadAdminEv()}
  render();
}
fbAuth.onAuthStateChanged(_acceptAuthUser);
fbAuth.getRedirectResult().then(r=>{if(r&&r.user)_acceptAuthUser(r.user)}).catch(()=>{});
setTimeout(()=>{if(!fbAuthReady){fbAuthReady=true;render()}},3000);
let _loading=false;
function cloudSave(force){
  if(!fbUser||(!force&&_loading))return Promise.resolve();
  const uid=fbUser.uid;
  const payload={rt:S.rt,pos:S.pos,ep:true,unit:S.unit||"",displayName:fbUser.displayName||"",email:fbUser.email||"",ev:JSON.stringify(EVS),al:JSON.stringify(AL),ald:JSON.stringify(ALD),tyd:JSON.stringify(TYD),tym:JSON.stringify(TYM),otd:JSON.stringify(OTD),notes:JSON.stringify(NOTES),shiftov:JSON.stringify(SHIFT_OV),lang:lang,ts:firebase.firestore.FieldValue.serverTimestamp()};
  if(payload.notes==='{}')delete payload.notes;
  if(payload.shiftov==='{}')delete payload.shiftov;
  return fsEnqueue(async()=>{
    await fbDb.collection("users").doc(uid).set(payload,{merge:true});
  },"cloudSave");
}
function cloudLoad(){
  if(!fbUser)return Promise.resolve();
  const uid=fbUser.uid,request=++_cloudLoadRequest;
  const current=()=>request===_cloudLoadRequest&&fbUser&&fbUser.uid===uid;
  _loading=true;
  return Promise.resolve().then(async()=>{
    const doc=await fbDb.collection("users").doc(uid).get();
    if(!current())return;
    if(!doc.exists)return;
    const d=doc.data();
    S.lockedUnit=d.lockedUnit||"";S.lockedRt=d.lockedRt||"";
    if(d.rt&&d.pos!==null&&d.pos!==undefined){
      S.rt=d.rt;S.pos=d.pos;S.step="cal";
      const dd=JSON.stringify({rt:S.rt,pos:S.pos,ep:true,unit:S.unit||""});
      try{localStorage.setItem("sb_c",dd)}catch(e){}
      sCk("sb_c",dd,3650);
    }
    if(d.ev){try{EVS=JSON.parse(typeof d.ev==='string'?d.ev:JSON.stringify(d.ev))}catch(e){}}
    if(d.al){
      try{
        AL=JSON.parse(typeof d.al==='string'?d.al:JSON.stringify(d.al));
        ALD=d.ald?JSON.parse(typeof d.ald==='string'?d.ald:JSON.stringify(d.ald)):{};
      }catch(e){}
    }
    if(d.tyd){
      try{
        TYD=JSON.parse(typeof d.tyd==='string'?d.tyd:JSON.stringify(d.tyd));
        localStorage.setItem("sb_tyd",JSON.stringify(TYD));
      }catch(e){}
    }
    if(d.tym){
      try{TYM=JSON.parse(typeof d.tym==='string'?d.tym:JSON.stringify(d.tym));localStorage.setItem("sb_tym",JSON.stringify(TYM))}catch(e){}
    }
    if(d.otd){
      try{
        OTD=JSON.parse(typeof d.otd==='string'?d.otd:JSON.stringify(d.otd))||{};
        localStorage.setItem("sb_otd",JSON.stringify(OTD));
      }catch(e){}
    }
    if(d.notes){
      try{
        const raw=d.notes;
        const _n=typeof raw==='string'?JSON.parse(raw):(typeof raw==='object'?raw:{});
        if(Object.keys(_n).length)NOTES=_n;
      }catch(e){}
    }
    if(d.shiftov){
      try{
        const raw=d.shiftov;
        const _o=typeof raw==='string'?JSON.parse(raw):(typeof raw==='object'?raw:{});
        SHIFT_OV=_o||{};
        localStorage.setItem("sb_shiftov",JSON.stringify(SHIFT_OV));
      }catch(e){}
    }
    if(d.lockedUnit){S.unit=d.lockedUnit;S.lockedUnit=d.lockedUnit}
    else if(d.unit){S.unit=d.unit}
    if(d.lockedRt){
      S.lockedRt=d.lockedRt;
      // The live config may arrive after this document. Preserve its actual
      // rule id now; gs() shows unknown until rebuildR receives that rule.
      S.rt=d.lockedRt;
      if(S.pos===null&&d.pos!==null&&d.pos!==undefined)S.pos=d.pos;
      if(S.pos===null)S.pos=0;
      S.step="cal";
    }
    if(d.lang){lang=d.lang;try{localStorage.setItem("sb_l",lang)}catch(e){}sCk("sb_l",lang,3650)}
    // 薪資：從雲端拉回（隱私資料，僅自己可讀）
    try{cloudLoadSal(d)}catch(e){}
    // 只更新本地儲存，不觸發 cloudSave（否則 race condition）
    try{
      localStorage.setItem("sb_ev",JSON.stringify(EVS));
      localStorage.setItem("sb_al2",JSON.stringify(AL));
      localStorage.setItem("sb_ald",JSON.stringify(ALD));
      localStorage.setItem("sb_notes",JSON.stringify(NOTES));
    }catch(e){}
  }).then(()=>{
    if(!current())return;
    _loading=false;
    render();
  }).catch(e=>{
    if(!current())return;
    _loading=false;
    console.log("cloudLoad err",e);
    render();return false;
  });
}
let fbLoginPending=false,fbLogoutPending=false;
function _showAuthError(error){
  const code=error&&error.code||"";
  if(code==='auth/popup-closed-by-user'||code==='auth/cancelled-popup-request')return;
  const offline=code==='auth/network-request-failed';
  alert(lang==='zh'?(offline?'網路連線失敗，請確認連線後再試。':'帳號操作未完成，請稍後再試。'):(offline?'Koneksi gagal. Periksa jaringan lalu coba lagi.':'Operasi akun gagal. Coba lagi nanti.'));
}
async function fbLogin(){
  if(fbLoginPending||fbLogoutPending)return;
  fbLoginPending=true;render();
  try{
    const p=new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({prompt:'select_account'});
    fbAuth.languageCode=lang==='zh'?'zh-TW':'id';
    if(fbUser){
      _rememberAccountData(fbUser.uid);
      if(_cloudSaveTimer){clearTimeout(_cloudSaveTimer);_cloudSaveTimer=null;cloudSave().catch(e=>console.log("cloudSave err",e))}
    }
    // Open inside the click handler; do not await signOut or a cloud write.
    // A cancelled chooser leaves the original Firebase session intact.
    try{
      const r=await fbAuth.signInWithPopup(p);
      if(r&&r.user)_acceptAuthUser(r.user);
    }catch(e){
      if(e&&e.code==='auth/popup-blocked')await fbAuth.signInWithRedirect(p);
      else throw e;
    }
  }catch(e){_showAuthError(e)}
  finally{fbLoginPending=false;render()}
}
function fbSwitchAccount(){return fbLogin()}
async function fbLogout(){
  if(fbLoginPending||fbLogoutPending)return;
  fbLogoutPending=true;render();
  try{
    if(_cloudSaveTimer){clearTimeout(_cloudSaveTimer);_cloudSaveTimer=null;cloudSave().catch(e=>console.log("cloudSave err",e))}
    await fbAuth.signOut();_acceptAuthUser(null);
  }
  catch(e){_showAuthError(e)}
  finally{fbLogoutPending=false;render()}
}
let leavesCache={};
let payrollLeaveState={uid:"",unit:"",loading:false,error:false,months:[]};
let payrollLeaveRequest=0;
function loadLeaves(){
  const requestUid=fbUser&&fbUser.uid;
  if(!requestUid)return Promise.resolve();
  const request=++payrollLeaveRequest,requestUnit=S.unit||"";
  payrollLeaveState.loading=true;payrollLeaveState.error=false;
  return Promise.resolve().then(async()=>{
    const y=S.yr||TY,m=S.mo||TM;    const addPair=(set,yy,mm)=>{
      set.add(yy+"-"+String(mm).padStart(2,"0"));
      const pm=mm===1?12:mm-1,py=mm===1?yy-1:yy;
      set.add(py+"-"+String(pm).padStart(2,"0"));
    };
    const ymSet=new Set();
    addPair(ymSet,y,m);
    experienceMonthDates(y,m).forEach(date=>ymSet.add(date.y+"-"+String(date.m).padStart(2,"0")));
    // 薪資月份可自訂日期範圍；載入整段涵蓋的月份，避免跨月請假或加班紀錄漏算。
    if(typeof PAY_VIEW!=="undefined"&&PAY_VIEW)addPair(ymSet,PAY_VIEW.y,PAY_VIEW.m);
    const addRange=range=>{if(range&&range.sd&&range.ed)salaryCalendarMonths(range.sd,range.ed).forEach(k=>ymSet.add(k))};
    if(typeof PAY_VIEW!=="undefined"&&PAY_VIEW&&typeof calcPayPeriod==='function')addRange(calcPayPeriod(PAY_VIEW.y,PAY_VIEW.m));
    // Home always previews the latest closed period, even after browsing older pay.
    const latest=latestClosedSalaryMonth();addPair(ymSet,latest.y,latest.m);if(typeof calcPayPeriod==='function')addRange(calcPayPeriod(latest.y,latest.m));
    const ymList=Array.from(ymSet),ymBatches=[];
    for(let i=0;i<ymList.length;i+=10)ymBatches.push(ymList.slice(i,i+10));
    const [monthSnaps,own]=await Promise.all([
      Promise.all(ymBatches.map(batch=>fbDb.collection("leaves").where("ym","in",batch).get())),
      fbDb.collection("leaves").where("uid","==",requestUid).get()
    ]);
    const d={},seen=new Set();
    const collect=doc=>{
      if(seen.has(doc.id))return;seen.add(doc.id);
      const v=doc.data();
      // Changing the displayed unit must never drop this user's historical payroll leave.
      if(v.uid!==requestUid&&requestUnit&&requestUnit!=="__all"&&v.unit&&v.unit!==requestUnit)return;
      const k=v.date;
      if(!d[k])d[k]=[];
      d[k].push({docId:doc.id,uid:v.uid,name:v.name,type:v.type,leaveType:v.leaveType||"",hours:+v.hours||0,reason:v.reason||"",ts:v.ts,unit:v.unit||"",startOffset:leaveNumber(v.startOffset),endOffset:leaveNumber(v.endOffset),shiftStartMinute:leaveNumber(v.shiftStartMinute),shiftHours:leaveNumber(v.shiftHours),shiftCode:v.shiftCode||"",schemaVersion:+v.schemaVersion||1});
    };monthSnaps.forEach(snap=>snap.forEach(collect));own.forEach(collect);
    if(request!==payrollLeaveRequest||!fbUser||fbUser.uid!==requestUid||requestUnit!==(S.unit||""))return;
    leavesCache=d;
    payrollLeaveState={uid:requestUid,unit:requestUnit,loading:false,error:false,months:ymList,ownHistoryLoaded:true};
    _syncAnnualToALD();
    render();
  }).catch(e=>{if(request!==payrollLeaveRequest)return;payrollLeaveState.loading=false;payrollLeaveState.error=true;console.log("loadLeaves err",e);render()});
}
function _syncAnnualToALD(){if(!fbUser)return;const annualIds=new Set();getLeaveTypes().forEach(lt=>{if(lt.id==="annual"||lt.name==="特休"||lt.nameId==="Cuti Tahunan")annualIds.add(lt.id)});if(!annualIds.size)annualIds.add("annual");let changed=false;for(const date in leavesCache){let h=0;leavesCache[date].forEach(l=>{if(l.uid!==fbUser.uid||!annualIds.has(l.leaveType)||alCleared(l,date))return;h+=l.hours||0});if(h>0){if(ALD[date]!==h){ALD[date]=h;changed=true}}}if(changed)sAL()}
function _syncAnnualDateToALD(date){
  if(!date)return;
  let h=0;
  const uid=fbUser&&fbUser.uid;
  (leavesCache[date]||[]).forEach(l=>{if((!uid||l.uid===uid)&&_isAnnualLT(l.leaveType)&&!alCleared(l,date))h+=Math.max(0,+l.hours||0)});
  if(h>0)ALD[date]=Math.round(h*100)/100;else delete ALD[date];
  sAL();
}
function annualQuotaError(date,type,hours){
  if(!(hours>0)||!_isAnnualLT(type))return "";
  const year=alYearOf(date);
  const quota=Number(AL[year]?.total)||0,start=year+"-12-26",end=(year+1)+"-12-25";
  const used=Object.entries(ALD).reduce((sum,[day,value])=>sum+(day>=start&&day<=end?Number(value)||0:0),0);
  const remaining=Math.max(0,quota-used);
  if(hours<=remaining)return "";
  const span=year+"/12/26 ~ "+(year+1)+"/12/25";
  if(!(quota>0))return lang==="zh"?"特休餘額 0 h，"+span+" 還沒設定總時數。":"Sisa cuti tahunan 0 jam; kuota "+span+" belum diatur.";
  return lang==="zh"?"特休餘額 "+remaining+" h（"+span+"），不足以登記這段正常工時。":"Sisa cuti tahunan "+remaining+" jam ("+span+") tidak mencukupi.";
}
// 那個年度根本還沒設定額度時，直接打開設定視窗，不是只跳一句「餘額不足」。
function alertQuota(date,type,message){
  const year=alYearOf(date),dialog=typeof MyShiftV4Dialog!=="undefined"?MyShiftV4Dialog:null;
  if(dialog&&_isAnnualLT(type)&&!(Number(AL[year]?.total)>0))dialog.openAL({ay:year});
  else alert(message);
}
function _newLeaveSegmentId(){return"seg_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8)}
function addLeave(date,leaveTypeId,hours,reason,detail){
  if(!fbUser)return Promise.resolve();
  reason=(reason||"").toString().slice(0,50);
  detail=detail&&typeof detail==="object"?detail:{};
  const segmentId=detail.segmentId||_newLeaveSegmentId();
  const precise=hasPreciseLeaveTime(detail),regularHours=precise?splitLeaveMinutes(detail.startOffset,detail.endOffset,detail.shiftHours).regularHours:Math.max(0,+hours||0);
  if(precise&&regularHours===0)leaveTypeId="no_overtime";
  const quotaError=annualQuotaError(date,leaveTypeId,regularHours);
  if(quotaError){alertQuota(date,leaveTypeId,quotaError);return Promise.resolve()}
  const docId=fbUser.uid+"_"+date+"_"+leaveTypeId+"_"+segmentId;
  const entry={docId,uid:fbUser.uid,name:fbUser.displayName||fbUser.email,type:"leave",leaveType:leaveTypeId,hours:regularHours,reason:reason,ts:{seconds:Math.floor(Date.now()/1000)},unit:S.unit||"",startOffset:leaveNumber(detail.startOffset),endOffset:leaveNumber(detail.endOffset),shiftStartMinute:leaveNumber(detail.shiftStartMinute),shiftHours:leaveNumber(detail.shiftHours),shiftCode:detail.shiftCode||"",schemaVersion:precise?3:1};
  if(!leavesCache[date])leavesCache[date]=[];
  leavesCache[date].push(entry);
  if(_isAnnualLT(leaveTypeId)&&entry.hours>0)_syncAnnualDateToALD(date);
  S.modal=null;
  render();
  return fsEnqueue(async()=>{
    const payload={
      uid:entry.uid,name:entry.name,date:date,ym:date.slice(0,7),
      type:"leave",leaveType:leaveTypeId,hours:entry.hours,unit:entry.unit,schemaVersion:entry.schemaVersion,
      startOffset:entry.startOffset,endOffset:entry.endOffset,shiftStartMinute:entry.shiftStartMinute,
      shiftHours:entry.shiftHours,shiftCode:entry.shiftCode,
      ts:firebase.firestore.FieldValue.serverTimestamp()
    };
    if(reason)payload.reason=reason;
    await fbDb.collection("leaves").doc(docId).set(payload);
  },"addLeave").then(()=>{
    if(!fbUser||fbUser.uid!==entry.uid)return;
    // 寫入成功才退役此日舊加班覆寫；失敗時仍保留原本的薪資資料。
    if(entry.schemaVersion>=3&&Object.prototype.hasOwnProperty.call(OTD,date)){delete OTD[date];sOTD()}
    return loadLeaves();
  }).catch(e=>{
    if(!fbUser||fbUser.uid!==entry.uid)return;
    if(!/INTERNAL ASSERTION/i.test(e&&e.message||"")){
      if(leavesCache[date]){
        leavesCache[date]=leavesCache[date].filter(l=>l.docId!==docId);
        if(!leavesCache[date].length)delete leavesCache[date];
      }
      if(_isAnnualLT(leaveTypeId)&&entry.hours>0)_syncAnnualDateToALD(date);
      render();
      alert((lang==="zh"?"請假失敗: ":"Leave failed: ")+(e&&e.message||""));
    }
  });
}
function _isAnnualLT(id){const lt=getLT(id);return id==="annual"||(lt&&(lt.name==="特休"||lt.nameId==="Cuti Tahunan"))}
function _isSickLT(id){const lt=getLT(id)||{};const txt=String((id||"")+" "+(lt.name||"")+" "+(lt.nameId||"")).toLowerCase();return txt.includes("sick")||txt.includes("病假")||txt.includes("sakit")}
function removeLeave(date,leaveTypeId,docId){
  if(!fbUser)return Promise.resolve();
  const uid=fbUser.uid;
  let backup=null,backupALD=null,targetId=docId||"";
  if(leavesCache[date]){
    backup=leavesCache[date].slice();
    backupALD=Object.prototype.hasOwnProperty.call(ALD,date)?{[date]:ALD[date]}:{};
    if(targetId){leavesCache[date]=leavesCache[date].filter(l=>l.docId!==targetId)}
    else if(leaveTypeId){
      const target=leavesCache[date].find(l=>l.uid===fbUser.uid&&l.leaveType===leaveTypeId);
      if(target&&target.docId)targetId=target.docId;
      leavesCache[date]=leavesCache[date].filter(l=>l!==target);
    }else leavesCache[date]=leavesCache[date].filter(l=>l.uid!==fbUser.uid);
    if(!leavesCache[date].length)delete leavesCache[date];
    if(backup.some(l=>_isAnnualLT(l.leaveType)&&l.hours>0&&!(leavesCache[date]||[]).includes(l)))_syncAnnualDateToALD(date);
  }
  render();
  return fsEnqueue(async()=>{
    if(targetId){await fbDb.collection("leaves").doc(targetId).delete()}
    else if(leaveTypeId){
      const legacyId=uid+"_"+date+"_"+leaveTypeId;
      await fbDb.collection("leaves").doc(legacyId).delete();
    }else{
      const snap=await fbDb.collection("leaves").where("uid","==",uid).where("date","==",date).get();
      const refs=[];snap.forEach(d=>refs.push(d.ref));
      for(const ref of refs){await ref.delete();await new Promise(r=>setTimeout(r,30))}
    }
  },"removeLeave").then(()=>{if(fbUser&&fbUser.uid===uid)return loadLeaves()}).catch(e=>{
    if(!fbUser||fbUser.uid!==uid)return;
    if(!/INTERNAL ASSERTION/i.test(e&&e.message||"")){
      if(backup)leavesCache[date]=backup;
      if(backupALD&&Object.keys(backupALD).length)Object.assign(ALD,backupALD);else delete ALD[date];
      sAL();render();
      alert((lang==="zh"?"取消失敗: ":"Remove failed: ")+(e&&e.message||""));
    }
  });
}
function getLeaves(date){return leavesCache[date]||[]}
function myLeave(date){return getLeaves(date).filter(l=>l.uid===(fbUser&&fbUser.uid))}

const ADMIN_EMAILS=["onerkk@gmail.com","asus0814999@gmail.com"];
const ADMIN_EV=["meeting","health"];
function isAdmin(){if(!fbUser)return false;if(ADMIN_EMAILS.includes(fbUser.email))return true;return APP_CFG.admins&&APP_CFG.admins.some(a=>a.email===fbUser.email)}

// ═══ 請假總覽（管理員前台快速查看）═══
let LEAVES_OV_DATA=[];
let leavesOvYM="";
let leavesOvLoading=false;
let leavesOvUnitF="";
let leavesOvTypeF="";
let leavesOvSearch="";
let leavesOvRequest=0;
let leavesOvError=false;
function loadLeavesOvData(ym){
  if(!isAdmin())return;
  const request=++leavesOvRequest;
  leavesOvLoading=true;
  leavesOvError=false;
  LEAVES_OV_DATA=[];
  if(S.showLeavesOv)render();
  return fbDb.collection("leaves").where("ym","==",ym).get().then(snap=>{
    if(request!==leavesOvRequest||ym!==leavesOvYM||!isAdmin())return;
    const rows=[];
    snap.forEach(d=>{
      const v=d.data();
      if(v.uid&&v.uid.startsWith("admin_"))return;
      rows.push(Object.assign({docId:d.id},v));
    });
    rows.sort((a,b)=>{
      const c=(a.date||"").localeCompare(b.date||"");
      if(c!==0)return c;
      const ta=a.ts&&a.ts.seconds||0,tb=b.ts&&b.ts.seconds||0;
      return ta-tb;
    });
    LEAVES_OV_DATA=rows;
  }).catch(e=>{
    if(request!==leavesOvRequest||ym!==leavesOvYM)return;
    leavesOvError=true;
    console.log("loadLeavesOvData err",e);
  }).then(()=>{
    if(request!==leavesOvRequest||ym!==leavesOvYM)return;
    leavesOvLoading=false;
    if(S.showLeavesOv)render();
  });
}
function changeLeavesOvMonth(delta){
  const[y,m]=leavesOvYM.split("-").map(Number);
  const d=new Date(y,m-1+delta,1);
  leavesOvYM=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  loadLeavesOvData(leavesOvYM);
}
function setLeavesOvUnitF(v){leavesOvUnitF=v;render()}
function setLeavesOvTypeF(v){leavesOvTypeF=v;render()}
function setLeavesOvSearch(v){
  leavesOvSearch=v;
  const list=document.getElementById("leavesOvListBody");
  if(list)_renderLeavesOvList(list);
}
function _renderLeavesOvList(container){
  const isZh=lang==="zh";
  if(leavesOvLoading||leavesOvError)return;
  let filtered=LEAVES_OV_DATA.slice();
  if(leavesOvUnitF)filtered=filtered.filter(l=>(l.unit||"")===leavesOvUnitF);
  if(leavesOvTypeF)filtered=filtered.filter(l=>(l.leaveType||"")===leavesOvTypeF);
  if(leavesOvSearch){
    const q=leavesOvSearch.toLowerCase();
    filtered=filtered.filter(l=>(l.name||"").toLowerCase().includes(q)||(l.reason||"").toLowerCase().includes(q));
  }
  if(!filtered.length){
    container.innerHTML='<p class="leaves-empty" role="status">'+(isZh?"本月沒有符合條件的請假紀錄":"Tidak ada cuti yang sesuai")+'</p>';
    return;
  }
  const byDate={};
  filtered.forEach(l=>{const d=l.date||"";if(!byDate[d])byDate[d]=[];byDate[d].push(l)});
  const dates=Object.keys(byDate).sort();
  const now=new Date(),today=ek(now.getFullYear(),now.getMonth()+1,now.getDate());
  const wkZh=["日","一","二","三","四","五","六"];
  const wkId=["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
  const wk=isZh?wkZh:wkId;
  const lts=getLeaveTypes();
  let html="";
  dates.forEach(d=>{
    const dayObj=new Date(d+"T00:00:00");
    const wkS=wk[dayObj.getDay()];
    const isToday=d===today;
    const isFuture=d>today;
    const totalHrs=byDate[d].reduce((s,l)=>s+(l.hours||0),0),people=new Set(byDate[d].filter(isRegularLeave).map(l=>l.uid)).size;
    html+='<section class="leave-date-group"><h3 class="leave-date-head'+(isToday?' is-today':isFuture?' is-future':'')+'"><span>'+esc(d.slice(5))+' ('+wkS+')'+(isToday?(isZh?" 今天":" Hari ini"):"")+'</span><small>'+people+(isZh?" 人 · 共 ":" org · ")+totalHrs+'h</small></h3>';
    byDate[d].forEach(l=>{
      const lt=lts.find(x=>x.id===l.leaveType);
      const ltName=lt?(isZh?lt.name:(lt.nameId||lt.name)):(l.leaveType||(isZh?"未知":"?"));
      const color=lt&&lt.color||'#888';
      let timeStr="";
      if(l.ts&&l.ts.seconds){
        const dt=new Date(l.ts.seconds*1000);
        timeStr=(dt.getMonth()+1)+"/"+dt.getDate()+" "+String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");
      }
      const reasonRow=l.reason?'<p class="leave-reason">💬 '+esc(l.reason)+'</p>':'';
      html+='<article class="leave-record" style="--leave-accent:'+esc(color)+'"><div class="leave-record-name"><strong>'+esc(l.name||(isZh?"未知":"?"))+'</strong><span>'+esc(l.unit||(isZh?"無單位":"-"))+'</span></div><div class="leave-record-meta"><span class="leave-type-label">'+esc(leaveRecordLabel(l))+'</span><span>🕒 '+esc(formatLeaveRange(l,d))+'</span>'+(timeStr?'<span class="leave-submitted">'+(isZh?"提交於 ":"Dikirim ")+timeStr+'</span>':'')+'</div>'+reasonRow+'</article>';
    });
    html+='</section>';
  });
  container.innerHTML=html;
}
function rLeavesOv(){
  if(!isAdmin())return "";
  const isZh=lang==="zh";
  if(!leavesOvYM){
    const now=new Date();
    leavesOvYM=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
    setTimeout(()=>loadLeavesOvData(leavesOvYM),0);
  }
  const realCount=LEAVES_OV_DATA.length;
  const byType={},byUnit={};
  LEAVES_OV_DATA.forEach(l=>{byType[l.leaveType]=(byType[l.leaveType]||0)+1;byUnit[l.unit||'(無)']=(byUnit[l.unit||'(無)']||0)+1});
  const totalHrs=LEAVES_OV_DATA.reduce((s,l)=>s+(l.hours||0),0);
  const reasonCount=LEAVES_OV_DATA.filter(l=>l.reason).length;
  const units=getUnits();
  const lts=getLeaveTypes();
  const unitOpts='<option value="">'+(isZh?"所有單位":"Semua Unit")+'</option>'+units.map(u=>'<option value="'+esc(u)+'"'+(leavesOvUnitF===u?' selected':'')+'>'+esc(u)+(byUnit[u]?' ('+byUnit[u]+')':'')+'</option>').join("");
  const typeOpts='<option value="">'+(isZh?"所有假別":"Semua Jenis")+'</option>'+lts.map(lt=>'<option value="'+esc(lt.id)+'"'+(leavesOvTypeF===lt.id?' selected':'')+'>'+esc(isZh?lt.name:(lt.nameId||lt.name))+(byType[lt.id]?' ('+byType[lt.id]+')':'')+'</option>').join("");
  const[y,m]=leavesOvYM.split("-");
  const monthLabel=isZh?(y+" 年 "+parseInt(m)+" 月"):(parseInt(m)+"/"+y);
  const known=!leavesOvLoading&&!leavesOvError;
  return '<div class="modal-bg" data-a="closeLeavesOv"><div class="modal-sheet help-sheet leaves-overview-sheet" role="dialog" aria-modal="true" aria-labelledby="leaves-overview-title" onclick="event.stopPropagation()"><div class="modal-handle"></div>'
    +'<header class="leaves-overview-header"><h2 id="leaves-overview-title">📅 '+(isZh?"請假總覽":"Ringkasan Cuti")+'</h2><div class="period-nav" role="group" aria-label="'+(isZh?"切換請假月份":"Pilih bulan cuti")+'"><button type="button" class="period-step previous" onclick="changeLeavesOvMonth(-1)" aria-label="'+(isZh?"上個月":"Bulan sebelumnya")+'" title="'+(isZh?"上個月":"Bulan sebelumnya")+'">'+uiIcon('chevron',20)+'</button><strong class="period-label" aria-live="polite">'+monthLabel+'</strong><button type="button" class="period-step" onclick="changeLeavesOvMonth(1)" aria-label="'+(isZh?"下個月":"Bulan berikutnya")+'" title="'+(isZh?"下個月":"Bulan berikutnya")+'">'+uiIcon('chevron',20)+'</button><button type="button" class="period-step period-refresh'+(leavesOvLoading?' is-loading':'')+'" onclick="loadLeavesOvData(leavesOvYM)" aria-label="'+(isZh?"重新載入請假紀錄":"Muat ulang cuti")+'" title="'+(isZh?"重新載入":"Muat ulang")+'"'+(leavesOvLoading?' disabled':'')+'>'+uiIcon('refresh',19)+'</button></div></header>'
    +'<div class="leaves-summary"><div class="leaves-summary-card"><strong>'+(known?realCount:'—')+'</strong><span>'+(isZh?"總筆數":"Total")+'</span></div><div class="leaves-summary-card"><strong>'+(known?totalHrs+'h':'—')+'</strong><span>'+(isZh?"總時數":"Jam")+'</span></div><div class="leaves-summary-card"><strong>'+(known?reasonCount:'—')+'</strong><span>'+(isZh?"有填原因":"Beralasan")+'</span></div></div>'
    +'<div class="leaves-filters"><label><span>'+(isZh?"單位":"Unit")+'</span><select id="leavesOvUnit" onchange="setLeavesOvUnitF(this.value)">'+unitOpts+'</select></label><label><span>'+(isZh?"假別":"Jenis cuti")+'</span><select id="leavesOvType" onchange="setLeavesOvTypeF(this.value)">'+typeOpts+'</select></label></div>'
    +'<label class="leaves-search"><span class="sr-only">'+(isZh?"搜尋姓名或原因":"Cari nama atau alasan")+'</span>'+uiIcon('search',19)+'<input id="leavesOvSearch" type="search" autocomplete="off" placeholder="'+(isZh?"搜尋姓名或原因…":"Cari nama atau alasan…")+'" value="'+esc(leavesOvSearch)+'" oninput="setLeavesOvSearch(this.value)"></label>'
    +'<div id="leavesOvListBody" aria-busy="'+leavesOvLoading+'">'+(leavesOvLoading?'<p class="leaves-empty" role="status">'+(isZh?"正在載入本月請假紀錄…":"Memuat cuti bulan ini…")+'</p>':leavesOvError?'<div class="leaves-load-error" role="alert"><p>'+(isZh?"請假資料載入失敗，請重試。":"Cuti gagal dimuat. Coba lagi.")+'</p><button type="button" class="control-primary" onclick="loadLeavesOvData(leavesOvYM)">'+(isZh?"重新載入":"Muat ulang")+'</button></div>':(LEAVES_OV_DATA.length?'':'<p class="leaves-empty" role="status">'+(isZh?"本月尚無請假紀錄":"Belum ada cuti")+'</p>'))+'</div>'
    +'<p class="leaves-privacy-note">🔒 '+(isZh?"此頁面僅管理員可見。員工只能看到當天請假人數（無姓名無原因）。":"Hanya admin dapat melihat nama dan alasan. Karyawan hanya melihat jumlah cuti.")+'</p>'
    +'<button class="modal-done" data-a="closeLeavesOv" style="margin-top:12px">'+t("done")+'</button></div></div>';
}

let adminEvCache={};
let adminEvState={months:[],loading:false,error:false},adminEvRequest=0;
function loadAdminEv(){
  const request=++adminEvRequest,y=S.yr||TY,m=S.mo||TM;
  const ymList=[...new Set(experienceMonthDates(y,m).map(date=>ek(date.y,date.m,1).slice(0,7)))];
  adminEvState.loading=true;adminEvState.error=false;
  return Promise.resolve().then(async()=>{
    const snaps=await Promise.all(ymList.map(ym=>fbDb.collection("adminEvents").where("ym","==",ym).get()));
    const d={};
    snaps.forEach((snap,i)=>snap.forEach(doc=>{const v=doc.data();if(typeof v.date!=="string"||!v.date.startsWith(ymList[i]+"-")||!ADMIN_EV.includes(v.type))return;if(!d[v.date])d[v.date]=[];if(!d[v.date].includes(v.type))d[v.date].push(v.type)}));
    if(request!==adminEvRequest)return;
    // Refresh every visible month's notices, retaining other cached months.
    for(const key of Object.keys(adminEvCache))if(ymList.includes(key.slice(0,7)))delete adminEvCache[key];
    Object.assign(adminEvCache,d);
    adminEvState={months:[...new Set([...adminEvState.months,...ymList])],loading:false,error:false};
    render();
  }).catch(e=>{if(request!==adminEvRequest)return;adminEvState.loading=false;adminEvState.error=true;console.log("loadAdminEv err",e);render()});
}
function setAdminEv(date,type,add){
  if(!isAdmin())return Promise.resolve();
  return fsEnqueue(async()=>{
    const id=type+"_"+date;
    if(add){
      await fbDb.collection("adminEvents").doc(id).set({date:date,ym:date.slice(0,7),type:type,ts:firebase.firestore.FieldValue.serverTimestamp()});
    }else{
      await fbDb.collection("adminEvents").doc(id).delete();
    }
  },"setAdminEv").then(()=>loadAdminEv()).catch(e=>console.log("setAdminEv err",e));
}
function getAdminEv(date){return adminEvCache[date]||[]}
function hasAdminEv(date){return getAdminEv(date).length>0}
const IMG={icon:"./images/icon.png",early:"./images/early.png",night:"./images/night.png",mid:"./images/mid.png",off:"./images/off.png"};

const SI={"早":IMG.early,"晚":IMG.night,"中":IMG.mid,"休":IMG.off};
const SC={"早":"e","晚":"n","中":"m","休":"o"};
const SE={"早":"🌅","晚":"🌙","中":"☀️","休":"🏠"};
const L={
zh:{app:"我的班表",sub:"My Shift",desc:"選擇輪班制度，三步自動排整年",s12:"12小時制",s8:"8小時制",cyc:"天循環",
  today:"今天",reset:"重設",help:"說明",lang:"ID",work:"上班",off:"休假",
  q1:"今天上班還是休假？",q2w:"上什麼班？",q2o:"休完接下來什麼班？",q3w:"#s#第幾天？",q3o:"休假第幾天？",dn:"第#n#天",
  早:"早班",晚:"晚班",中:"中班",休:"休假",workD:"上班",
  reqH:"應上班",totalH:"總工時",otH:"加班",alRem:"特休剩餘",
  rem:"🔔 本月提醒",mark:"標記事項",alarm:"⏰ 設鬧鐘",done:"完成",
  meeting:"班股會議",health:"體檢","class":"上課",biztrip:"公出",pay:"發薪日",annualL:"特休",custom:"自訂備註",typhoon:"颱風假",
  alPick:"使用特休時數",hr:"小時",alSetup:"🌴 特休設定（選填）",alTotal:"總時數",alUsed:"已使用",alSkip:"可跳過",
  instT:"安裝到主畫面",instS:"一鍵安裝",instSi:"Safari→分享→加入主畫面",instB:"安裝",
  aSet:"✅ 鬧鐘：#m#/#d# 07:00\n⚠️ 需保持瀏覽器開啟",aNow:"✅ 已提醒！",aBlock:"通知被封鎖",aNoPerm:"需開啟通知",aNo:"不支援通知",sRem:"班表提醒",
  helpT:"📖 使用說明",
  h:["初始設定|首次使用回答三個問題（上班或休假→班別→第幾天），系統自動排出整年班表。若管理員已在後台鎖定你的輪班規則，只需設定今天是哪一班即可。需要調整時，到「更多」選「重新設定輪班」。","查看班表|左右滑動或用箭頭換月，按「本月」回到當月。點日期，下方當日艙會寫出班別、上下班時間、天氣、事項與請假人數；再點一次開啟明細。按住後滑過日期可連續預覽，在當日艙左右滑可換日。點上方「早班／晚班／輪休」標出同班日期。「人力」看每日請假人數，— 代表尚未取得；「清單」可依事項類別篩選。","請假系統|點擊日期 → 選假別 → 選開始與結束 → 確認。可自訂完整班別內的時間（半小時刻度），也可選「全班 12h」「正常 8h」「只不加班」。早班 08:00–20:00、晚班 20:00–翌日08:00；前 8h 是正常工時，後 4h 是加班。全班未出勤只扣 8h 假，後 4h 自動減少加班；只選加班時段不扣假、不扣本薪。病假、事假等正常請假依設定單位檢查。送出前顯示扣假、當日加班與薪資估算，無需另填加班。同事僅看正常工時請假人數，管理員可看明細與原因。可取消紀錄恢復計算。","標記事項與颱風假|每日可標記：📚上課、🚗公出、💰發薪日、🌴特休、🌀颱風假、📝自訂備註（最多 50 字）。天災假可指定時數，依本期薪資條視為給薪時數，不扣加班與本薪。管理員可額外設定 📋班股會議與 🏥體檢日期，全體使用者可見。","特休管理|在請假彈窗下方輸入年度特休總時數與已使用時數（0.5 小時為單位）。日曆上勾選特休的日期會自動扣除並計算剩餘時數。特休年度為每年 12/26 到隔年 12/25（華新麗華制度）。","統計功能|點擊「統計」查看各班別天數、月工時、加班時數與特休使用率。12h 班由正常 8h＋加班 4h 組成；新增請假的完整時段會自動拆分，特休與請假統計只計正常工時。加班費按每天剩餘加班時數拆分前 2h／後段倍率。可切換年度。","薪資預估|月曆下方薪資卡片可設定薪資條完整欄位：職能俸、伙食津貼、交通津貼、崗位津貼、夜點費、勞健保自付、工會、福利金、其他固定扣款。系統自動估算當月實領金額，包含：前 2h 與後段加班費（不同倍率，公司 HR System 1.33340 / 1.66670）、免稅／應稅分項由薪資單核對、夜點依自動校準或生效規則按每日出勤計算、病假與事假扣款；天災假不扣加班。薪資資料同步至你個人雲端帳號（只有你看得到），換手機登入即可復原。","薪資計算週期|每月薪資計算區間為上月 26 日至當月 25 日。例如 3 月薪水計算的是 2/26 至 3/25 的出勤與加班時數。每月 5 日發放薪資（💰），每月 20 日發放績效獎金（🏆）。遇國定假日或週末自動提前至前一個工作日，日曆上直接標示實際發放日。","7 日天氣預報|自動偵測位置顯示 7 日天氣，點選可看逐時詳情（溫度、降雨機率、陣風、濕度）。App 開啟時每 5 分鐘檢查更新，回到畫面或恢復連線時補抓；來源資料依各機構更新週期提供。可在個人設定 ⚙️ 點「重新抓取」強制立即更新。降雨機率優先採中央氣象署鄉鎮區間預報，溫度/濕度/風速採 Open-Meteo；即時雨量站只顯示實況，不會改寫預報。","9 種天氣警報|系統自動偵測並顯示警報橫幅，共 9 種：🌍地震、🌀颱風、⛈雷雨、🌧豪大雨/高降雨、🌂一般降雨、💨強風、🥵高溫、🥶低溫、🌫濃霧。地震使用中央氣象署有感地震報告；優先採所在地觀測震度，尚無所在地震度時才以規模＋震源距離保守判斷，且舊報告不補推。颱風與其他警特報以 CWA 官方有效時間、GPS 鄉鎮／CAP 範圍為準。每種警報的觸發門檻可由管理員在後台調整。","下雨提醒|上班日出門時段（早班/中班/晚班各自上班前 1 至 2 小時）若降雨機率 ≥ 40%，會在日曆下方顯示醒目橘色提醒「☔ 出門記得帶雨具」。可在個人設定 ⚙️ 中關閉。","個人設定 ⚙️|點天氣卡片右上 ⚙️ 進入，包含：①目前狀況診斷（即時溫度、降雨、警報數量）②總開關（警報橫幅與手機通知 兩個獨立）③9 種警報個別開關（橫幅與系統通知分開控制）④動畫/音效總開關與分類開關（天氣、動物、季節、音效）⑤通知權限狀態與「測試通知」「重新抓取天氣」按鈕。所有設定即時生效並雲端同步。","手機系統通知|啟用通知權限後，App 開啟時約每 30 秒查一次官方資料；關閉 App 後則由手機的背景同步或伺服器 Web Push 決定，純前端無法保證秒級到達。靜音時段內（管理員可設定，預設 22:00 至 07:00）不通知，保護休息。iOS 必須先「分享 → 加入主畫面」並從主畫面開啟才能啟用通知。","潮汐預報|自動偵測位置，顯示最近海岸測站的 7 日潮汐（滿潮/乾潮時間與潮位高度）。點選任一日可查看當日逐時詳細資料。資料來源為中央氣象署 CWA 開放資料。可點卡片上方箭頭收合節省空間。","季節動畫與環境音效|搭配四季與天氣自動變化：春花蝶舞與青蛙吐舌、夏夜螢火與蟬鳴、秋楓飄落與蜻蜓、冬霜結晶與寒鴉、雨天雨滴水花與雷電閃光、颱風雲卷、晴天陽光暈與鳥鳴、夜晚星空與蟋蟀。可在個人設定 ⚙️ 中關閉以省電。","暗夜模式自動切換|19:00 至 05:00 自動切換為暗色 UI（黑底白字），05:00 至 19:00 自動恢復白天模式，不再使用漸暗遮罩。系統依手機時間自動判斷，無需手動切換。可保護夜間視力、省電、夜班使用不刺眼。","雲端同步|登入 Google 帳號後，班表設定、標記事項、請假紀錄、備註、特休額度、颱風假時數、語言偏好、個人警報設定全部自動同步至雲端 Firestore。更換手機或清除資料後重新登入即可完整恢復，無需備份碼。薪資設定也會同步，但僅限你本人帳號可讀取（Firestore 規則鎖定 uid），其他人與管理員都看不到。","單位與輪班管理|管理員可在後台建立單位（如「研磨股 A 班/B 班/C 班」）與多種輪班規則（如四休二、兩早兩晚循環等），並鎖定使用者的單位和輪班類型。鎖定後使用者無法自行更改，確保全員資料一致。管理員亦可設定假別、發薪日、體檢、會議、警報門檻、靜音時段、視覺特效開關等。","多單位查看|管理員可在頂部選擇「全部單位」一次查看所有單位請假人數，方便整廠人力調度。一般使用者只看到自己所屬單位的資料。","節慶與假日|自動顯示台灣國定假日（含補假、調整放假）與印尼節慶（開齋節、宰牲節、寧靜日、衛塞節等），假日以紅色頂部標線標示。語言隨中文/印尼文切換自動翻譯。同時顯示固定節慶（情人節、母親節、雙 11 等，不影響休假但便於記憶）。","分享班表|點擊「分享班表」先預覽目前月份的 PNG 海報，可選晨光翡翠或暮色金邊，放大檢視及更新資料。匯出 3840 像素寬的 4K PNG，只保留月份主卡、班別天數與月曆；月曆格內顯示班別、匿名請假人數、節日及本人假別。＋N 與省略內容請回 App 查看，不另附完整明細清單。「儲存圖片」下載 PNG，位置依瀏覽器設定；「分享圖片」開啟支援的系統分享面板，不支援時改為下載。取消分享不會自動下載，可隨時返回原頁。","安裝到桌面|底部安裝按鈕可將 App 加到手機桌面，如同原生 App 全螢幕使用，離線也能查看本月班表。右上角可切換中文（中）/印尼文（ID）。iOS 請用 Safari 開啟後「分享 → 加入主畫面」。Android 用 Chrome 自動跳出安裝提示。","桌面今日捷徑|想不開 App 一眼看今天什麼班？在瀏覽器網址列把 ?w=1 加在網址結尾（例：…/myshift/?w=1），打開後選「加入主畫面」，命名為「今日班別」。從此桌面上會多一個專屬捷徑，點開就是巨型今日班別顯示，完全離線、秒開。"],
  wk:["日","一","二","三","四","五","六"]},
id:{app:"My Shift",sub:"Jadwal Kerja",desc:"Pilih shift, 3 langkah otomatis setahun",s12:"12 jam",s8:"8 jam",cyc:"hari",
  today:"Hari ini",reset:"Reset",help:"Info",lang:"ZH",work:"Kerja",off:"Libur",
  q1:"Hari ini kerja atau libur?",q2w:"Shift apa?",q2o:"Setelah libur shift apa?",q3w:"#s# hari ke?",q3o:"Libur hari ke?",dn:"Hari #n#",
  早:"Pagi",晚:"Malam",中:"Siang",休:"Libur",workD:"Kerja",
  reqH:"Jam Wajib",totalH:"Total",otH:"Lembur",alRem:"Sisa Cuti",
  rem:"🔔 Pengingat",mark:"Tandai",alarm:"⏰ Alarm",done:"Selesai",
  meeting:"Rapat",health:"Kesehatan","class":"Kelas",biztrip:"Dinas",pay:"Gajian",annualL:"Cuti",custom:"Catatan",typhoon:"Libur Topan",
  alPick:"Jam cuti",hr:"jam",alSetup:"🌴 Cuti (opsional)",alTotal:"Total jam",alUsed:"Sudah pakai",alSkip:"Bisa dilewati",
  instT:"Pasang di HP",instS:"Satu klik",instSi:"Safari→Bagikan→Layar Utama",instB:"Pasang",
  aSet:"✅ Alarm: #m#/#d# 07:00",aNow:"✅ Terkirim!",aBlock:"Diblokir",aNoPerm:"Perlu izin",aNo:"Tidak mendukung",sRem:"Pengingat",
  helpT:"📖 Panduan",
  h:["Pengaturan Awal|Pertama kali pakai, jawab 3 pertanyaan (kerja/libur → shift apa → hari ke berapa), jadwal setahun otomatis dibuat. Jika admin sudah mengunci aturan shift Anda, cukup pilih hari ini shift apa. Untuk mengatur ulang, buka Lainnya lalu pilih Atur ulang shift.","Lihat Jadwal|Geser atau gunakan panah untuk mengganti bulan. Tekan Bulan ini untuk kembali. Ketuk tanggal untuk melihat shift, jam kerja, cuaca, agenda dan jumlah cuti pada panel di bawahnya; ketuk lagi untuk detail. Tahan lalu geser untuk melihat beberapa tanggal, atau geser panel ke samping untuk berganti hari. Ketuk Pagi, Malam atau Libur di atas untuk menandai tanggalnya. Cuti menampilkan jumlah orang per hari; — berarti data belum tersedia. Di Daftar, pilih filter sesuai kegiatan.","Sistem Cuti|Tekan tanggal → pilih jenis cuti → pilih waktu mulai/selesai → simpan. Waktu dapat dipilih setiap 30 menit sepanjang shift, termasuk lewat tengah malam. Tombol cepat: Penuh 12h, Normal 8h, Tanpa lembur. Shift pagi 08:00–20:00; malam 20:00–besok 08:00. Delapan jam awal adalah jam normal, empat jam akhir lembur. Absen penuh memakai 8h cuti dan mengurangi 4h lembur. Hanya absen pada jam lembur tidak memotong cuti atau gaji pokok. Minimum jam cuti mengikuti jenisnya. Pratinjau menampilkan cuti, sisa lembur, dan estimasi gaji; tidak perlu input lembur terpisah. Rekan hanya melihat jumlah orang cuti normal, admin dapat melihat rincian dan alasan. Data dapat dibatalkan.","Tanda Acara & Libur Topan|Tandai harian: 📚Kelas, 🚗Dinas, 💰Gajian, 🌴Cuti Tahunan, 🌀Libur Topan, 📝Catatan bebas (maks 50 huruf). Jam libur bencana dapat dicatat; sesuai slip periode ini tidak mengurangi lembur atau gaji pokok. Admin bisa tambah 📋Rapat dan 🏥Cek Kesehatan untuk semua user.","Kelola Cuti Tahunan|Di bawah jendela cuti, isi total jam cuti tahunan dan jam terpakai (per 0.5 jam). Tanggal yang ditandai cuti tahunan otomatis dikurangi dan sisa dihitung. Tahun cuti: 26 Desember tahun ini sampai 25 Desember tahun depan (aturan Walsin Lihwa).","Statistik|Tekan Stat untuk statistik tahunan: hari per shift, jam per bulan, lembur dan sisa cuti tahunan. Shift 12h terdiri dari 8h normal + 4h lembur. Waktu absen otomatis dipisah; kuota cuti hanya berkurang pada jam normal. Upah lembur dihitung per hari dari sisa jam lembur, dengan tarif 2h awal dan sisanya. Gunakan panah untuk mengganti tahun.","Estimasi Gaji|Kartu gaji di bawah kalender, atur semua kolom slip gaji: Gaji Pokok, Tunjangan Makan, Transport, Posisi, Tunjangan Malam (per shift malam), BPJS Tenaga Kerja, BPJS Kesehatan, Iuran Serikat, Tunjangan Kesejahteraan, Potongan Lain. Sistem otomatis hitung perkiraan gaji bersih, termasuk: lembur 2 jam awal dan sisanya (tarif berbeda, default 1.33340 dan 1.66670), batas bebas pajak sekitar 46,67 jam, jumlah shift malam × tunjangan malam (bisa override total per periode), potongan sakit/izin; libur bencana tidak mengurangi lembur. Data gaji disinkronkan ke akun cloud pribadi dan hanya dapat dilihat oleh Anda.","Periode Perhitungan Gaji|Periode gaji dihitung dari tanggal 26 bulan lalu sampai tanggal 25 bulan ini. Contoh: gaji Maret dihitung dari 26 Februari sampai 25 Maret. Gaji dibayar tanggal 5 setiap bulan (💰), bonus kinerja tanggal 20 (🏆). Jika jatuh di hari libur nasional atau weekend, otomatis dimajukan ke hari kerja sebelumnya. Tanggal pembayaran asli ditampilkan di kalender.","Prakiraan Cuaca 7 Hari|Deteksi lokasi otomatis, tampilkan cuaca 7 hari. Tekan untuk detail per jam (suhu, kemungkinan hujan, kecepatan angin, kelembaban). Saat aplikasi terbuka, data diperiksa setiap 5 menit dan saat kembali online; pembaruan sumber mengikuti jadwal penyedia. Bisa tekan ⚙️ Pengaturan lalu 'Reload' untuk update segera. Probabilitas hujan mengutamakan prakiraan interval CWA; suhu/kelembapan/angin memakai Open-Meteo. Observasi stasiun hujan tidak mengubah prakiraan.","9 Jenis Peringatan Cuaca|Sistem otomatis deteksi dan tampilkan banner peringatan, total 9 jenis: 🌍Gempa Bumi, 🌀Topan, ⛈Badai Petir, 🌧Hujan Lebat, 🌂Hujan Biasa, 💨Angin Kencang, 🥵Panas Ekstrem, 🥶Dingin Ekstrem, 🌫Kabut Tebal. Gempa pakai data realtime CWA Taiwan dengan ambang magnitudo, intensitas, jarak, dan waktu (salah satu lewat ambang langsung peringatan). Topan utamakan peringatan resmi CWA. Ambang setiap peringatan bisa diatur admin.","Pengingat Bawa Payung|Pada hari kerja, di jam berangkat (1 sampai 2 jam sebelum shift Pagi/Siang/Malam) jika kemungkinan hujan ≥ 40%, banner oranye 'Bawa payung' akan muncul di bawah kalender. Bisa dimatikan di Pengaturan ⚙️.","Pengaturan Pribadi ⚙️|Tekan ikon ⚙️ di pojok kanan atas kartu cuaca untuk masuk: ①Status saat ini (suhu, hujan, jumlah peringatan aktif) ②Saklar utama (Banner Peringatan dan Notifikasi HP — dua saklar terpisah) ③Saklar individu 9 peringatan (Banner dan Notifikasi diatur terpisah) ④Animasi cuaca dan suara on/off ⑤Status izin notifikasi dan tombol 'Test Notifikasi' dan 'Reload cuaca'. Semua pengaturan langsung aktif dan tersinkron ke cloud.","Notifikasi HP|Setelah izin notifikasi diaktifkan, peringatan serius seperti Topan, Hujan Lebat, Angin Kencang, Gempa akan muncul sebagai notifikasi sistem HP (bahkan saat App ditutup). Pada jam tenang (default 22:00 sampai 07:00, bisa diatur admin) tidak ada notifikasi, lindungi istirahat. iOS wajib 'Bagikan → Tambah ke Layar Utama' dan buka dari layar utama dulu, baru bisa aktifkan notifikasi.","Pasang Surut|Deteksi lokasi otomatis, tampilkan pasang surut 7 hari dari stasiun pantai terdekat (waktu pasang/surut dan ketinggian air). Tekan tanggal mana saja untuk detail per jam hari itu. Sumber data: CWA Taiwan open data. Tekan panah di atas kartu untuk lipat dan hemat ruang.","Animasi Musim dan Suara Alam|Berubah otomatis sesuai musim dan cuaca: musim semi (bunga, kupu-kupu, katak), musim panas malam (kunang-kunang, suara jangkrik), musim gugur (daun maple, capung), musim dingin (kristal es, burung gagak), hari hujan (tetesan, kilat petir), topan (awan bergulung), hari cerah (cahaya matahari, kicau burung), malam (langit berbintang, jangkrik). Bisa dimatikan di Pengaturan ⚙️ untuk hemat baterai.","Mode Gelap Otomatis|Pukul 19:00 sampai 05:00 otomatis ganti tampilan gelap (latar hitam, tulisan putih), 18:00 sampai 19:00 masa transisi (warna siang dengan layer gelap perlahan). Sistem otomatis berdasarkan jam HP, tidak perlu ganti manual. Melindungi mata di malam hari, hemat baterai, nyaman untuk shift malam.","Sinkronisasi Cloud|Login akun Google, semua pengaturan jadwal, tanda acara, riwayat cuti, catatan, kuota cuti tahunan, jam Libur Topan, bahasa, dan pengaturan peringatan pribadi otomatis tersimpan ke cloud Firestore. Ganti HP atau hapus data App, cukup login lagi untuk pulih lengkap, tanpa kode cadangan. Pengecualian: Data Gaji hanya di HP, tidak ke cloud (lindungi privasi).","Unit dan Aturan Shift|Admin bisa buat unit (contoh: Grinding Shift A/B/C) dan berbagai aturan shift (4 kerja 2 libur, 2 Pagi 2 Malam, dll) di panel admin, lalu kunci unit dan jenis shift setiap user. Setelah dikunci, user tidak bisa ubah sendiri agar data konsisten. Admin juga bisa atur jenis cuti, tanggal gajian, cek kesehatan, rapat, ambang peringatan, jam tenang, on/off animasi.","Lihat Semua Unit|Admin bisa pilih 'Semua Unit' di atas untuk lihat jumlah cuti semua unit sekaligus, memudahkan pengaturan tenaga kerja seluruh pabrik. User biasa hanya lihat data unitnya sendiri.","Hari Libur dan Perayaan|Otomatis tampilkan hari libur nasional Taiwan (termasuk pengganti, libur sambung) dan perayaan Indonesia (Idul Fitri, Idul Adha, Nyepi, Waisak, dll). Hari libur ditandai garis merah di atas tanggal. Terjemahan otomatis sesuai bahasa 中文/Indonesia. Perayaan tetap (Valentine, Hari Ibu, 11.11, dll) juga ditampilkan untuk diingat (tidak mempengaruhi libur).","Bagikan Jadwal|Pratinjau poster PNG bulan pilihan, pilih Giok pagi atau Giok malam, perbesar dan perbarui data. PNG 4K selebar 3840 px berisi kartu bulan, jumlah hari per shift dan kalender. Shift, jumlah cuti anonim, hari libur dan tanda cuti sendiri terlihat di kalender. +N dan rincian lengkap ada di aplikasi; daftar terpisah tidak diekspor. Simpan gambar mengunduh PNG sesuai pengaturan browser. Bagikan gambar membuka panel berbagi sistem; jika tidak didukung, PNG diunduh. Membatalkan berbagi tidak mengunduh gambar. Gunakan Kembali untuk kembali ke halaman sebelumnya.","Pasang ke Layar|Tombol pasang di bawah untuk tambah App ke layar utama HP, seperti app asli — layar penuh, bisa offline. Ganti bahasa 中/ID di pojok kanan atas. iOS: buka di Safari → Bagikan → Tambah ke Layar Utama. Android: Chrome akan otomatis muncul tombol pasang.","Pintasan Hari Ini|Mau lihat shift hari ini tanpa buka App? Di browser, tambahkan ?w=1 di akhir URL (contoh: …/myshift/?w=1), lalu pilih 'Tambah ke Layar Utama', beri nama 'Shift Hari Ini'. Akan ada pintasan baru di layar HP — buka langsung tampil shift hari ini ukuran besar, offline, instan."],
  wk:["Min","Sen","Sel","Rab","Kam","Jum","Sab"]}
};
let RN={zh:{"4on2off":"做4休2","2on2off":"做2休2"},id:{"4on2off":"4K 2L","2on2off":"2K 2L"}};
let R={"4on2off":{h:12,c:["早","早","早","早","休","休","晚","晚","晚","晚","休","休"]},"2on2off":{h:12,c:["早","早","休","休","晚","晚","休","休"]}};
function rebuildR(){
  if(!APP_CFG.rotations||!APP_CFG.rotations.length)return;
  R={};RN={zh:{},id:{}};
  APP_CFG.rotations.forEach(rot=>{
    R[rot.id]={h:rot.hours,c:rot.cycle};
    RN.zh[rot.id]=rot.name;
    RN.id[rot.id]=rot.nameId||rot.name;
  });
}
// ════════════ 節慶顯示系統（歐那）2026-07 重構 ════════════
// 為何重構：農曆/節氣節慶原本逐年「手打國曆日期」，會打錯(例:2026端午誤植2025的5/31)、新增年份會再錯、且無交叉驗證。
// 根治：農曆/節氣節慶一律「由本檔農民曆引擎(Almanac, 對sxtwl+cnlunar 0誤差)即時推算」，任何年份都不會錯、不會漏。
//   ├ 引擎算：春節/元宵/除夕/小年夜/端午/七夕/中元/中秋/重陽/尾牙(農曆) ＋ 清明/冬至(節氣) ＋ 母親節(5月2nd日)/父親節西式(6月3rd日)
//   ├ HOL_BASE：純固定國曆日(元旦/情人節/兒童節/勞動節/教師節/國慶/光復/萬聖/雙11/聖誕/台父親節08-08…)
//   ├ holYear(y)：補假標示——已公告年份用人事總處公告值(HOL_YEAR_OFFICIAL)，其餘年份由 twHolidayPlan 依法推算
//   └ idHolidays(y)：印尼假日(Imlek/復活節系推算＋SKB 公告的伊斯蘭曆/Nyepi/Waisak)，僅在印尼版(lang==='id')顯示
// getHOL 把四來源「同日合併」並以／串接(例:清明節／兒童節(補假)、💕七夕情人節／👔父親節)。薪資/排班放假認定走另一套 isTWOff，與此無關。
const HOL_BASE={"01-01":{zh:"元旦",id:"Tahun Baru"},"02-14":{zh:"💝 西洋情人節",id:"Hari Valentine"},"02-28":{zh:"和平紀念日",id:"Hari Perdamaian TW"},"03-08":{zh:"🌷 婦女節",id:"Hari Perempuan"},"03-14":{zh:"🤍 白色情人節",id:"White Day"},"04-01":{zh:"🤡 愚人節",id:"Hari April Mop"},"04-04":{zh:"兒童節",id:"Hari Anak TW"},"04-22":{zh:"🌏 世界地球日",id:"Hari Bumi"},"05-01":{zh:"勞動節",id:"Hari Buruh"},"08-08":{zh:"👔 父親節",id:"Hari Ayah TW"},"09-28":{zh:"教師節",id:"Hari Guru"},"10-10":{zh:"國慶日",id:"Hari Nasional TW"},"10-25":{zh:"光復節",id:"Hari Retrosesi"},"10-31":{zh:"🎃 萬聖節",id:"Halloween"},"11-11":{zh:"🛒 雙11購物節",id:"11.11 Shopping"},"12-24":{zh:"🎄 平安夜",id:"Malam Natal"},"12-25":{zh:"行憲紀念日／聖誕節",id:"Hari Natal"},"12-31":{zh:"🎆 跨年夜",id:"Malam Tahun Baru"}};
// 印尼假日（僅 lang==='id' 顯示，且不進台灣放假日）。伊斯蘭曆、Nyepi、Waisak 每年由印尼政府 SKB 3 Menteri 公告，
// 只用公告值（沒有公告的年份不顯示，避免顯示錯日期）；Imlek 由農曆引擎、受難日/復活節/升天日由復活節公式推算，固定日直接列
const HOL_ID_FIXED={"06-01":{zh:"建國五原則紀念日",id:"Hari Lahir Pancasila"},"08-17":{zh:"🇮🇩 印尼國慶",id:"🇮🇩 Kemerdekaan"}};
const HOL_ID_SKB={
  // SKB 2024 No.1017/2/2：2025 年
  2025:{"01-27":"isra","03-29":"nyepi","03-31":"fitri","04-01":"fitri","05-12":"waisak","06-06":"adha","06-27":"hijri","09-05":"maulid"},
  // SKB 2025 No.1497/2/5：2026 年
  2026:{"01-16":"isra","03-19":"nyepi","03-21":"fitri","03-22":"fitri","05-27":"adha","05-31":"waisak","06-16":"hijri","08-25":"maulid"},
  // SKB 2026 No.1205/3/2（2026-09-15）：2027 年
  2027:{"01-05":"isra","03-08":"nyepi","03-10":"fitri","03-11":"fitri","05-17":"adha","05-20":"waisak","06-06":"hijri","08-15":"maulid","12-26":"isra"}
};
const HOL_ID_NAME={isra:{zh:"夜行登霄節",id:"Isra Mi'raj"},nyepi:{zh:"寧靜日",id:"Nyepi"},fitri:{zh:"開齋節",id:"Idul Fitri"},waisak:{zh:"衛塞節",id:"Waisak"},adha:{zh:"宰牲節",id:"Idul Adha"},hijri:{zh:"伊斯蘭新年",id:"Tahun Baru Islam"},maulid:{zh:"先知誕辰",id:"Maulid Nabi"}};
const _HOL_ID_CACHE={};
function easterDate(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da);}
function idHolidays(y){
  if(_HOL_ID_CACHE[y])return _HOL_ID_CACHE[y];
  const map=Object.assign({},HOL_ID_FIXED),put=(dt,v)=>{map[hk(dt.getMonth()+1,dt.getDate())]=v;};
  const ez=easterDate(y),off=n=>{const x=new Date(ez);x.setDate(x.getDate()+n);return x;};
  put(off(-2),{zh:"耶穌受難日",id:"Wafat Yesus Kristus"});put(ez,{zh:"復活節",id:"Paskah"});put(off(39),{zh:"耶穌升天日",id:"Kenaikan Yesus Kristus"});
  const A=(typeof Almanac!=="undefined")?Almanac:((typeof window!=="undefined")?window.Almanac:null);
  if(A&&A.s2l)for(let dt=new Date(y,0,15);dt.getMonth()<2;dt.setDate(dt.getDate()+1)){const L=A.s2l(y,dt.getMonth()+1,dt.getDate());if(L.month===1&&L.day===1&&!L.isLeap){put(dt,{zh:"春節",id:"Imlek"});break;}}
  const skb=HOL_ID_SKB[y]||{};Object.keys(skb).forEach(k=>{map[k]=HOL_ID_NAME[skb[k]];});
  return(_HOL_ID_CACHE[y]=map);
}
// 農曆節慶座標(月-日)→名稱；初一/初二/初三 皆標春節
const FEST_LUNAR={"1-1":{zh:"春節",id:"Imlek"},"1-2":{zh:"春節",id:"Imlek"},"1-3":{zh:"春節",id:"Imlek"},"1-15":{zh:"🏮 元宵節",id:"Cap Go Meh"},"5-5":{zh:"端午節",id:"Peh Cun"},"7-7":{zh:"💕 七夕情人節",id:"Qixi"},"7-15":{zh:"中元節",id:"Zhongyuan"},"8-15":{zh:"中秋節",id:"Festival Kue Bulan"},"9-9":{zh:"🍂 重陽節",id:"Chongyang"},"12-16":{zh:"尾牙",id:"Weiya"}};
function _nthSun(y,m,n){let c=0;for(let d=1;d<=31;d++){const dt=new Date(y,m-1,d);if(dt.getMonth()!==m-1)break;if(dt.getDay()===0&&++c===n)return d;}return null;}
let _FEST_CACHE={};
// 由農民曆引擎推算某年所有「可算節慶」→ {"MM-DD":{zh,id}}，每年算一次後快取
function buildFest(y){
  if(_FEST_CACHE[y])return _FEST_CACHE[y];
  const map={},A=(typeof Almanac!=="undefined")?Almanac:((typeof window!=="undefined")?window.Almanac:null);
  if(A&&A.s2l){
    let spring=null;
    for(let dt=new Date(y,0,1);dt<=new Date(y,11,31);dt.setDate(dt.getDate()+1)){
      const mm=dt.getMonth()+1,dd=dt.getDate(),L=A.s2l(y,mm,dd);
      if(!L.isLeap){const key=L.month+"-"+L.day;if(FEST_LUNAR[key]){map[hk(mm,dd)]=FEST_LUNAR[key];if(key==="1-1")spring=new Date(y,mm-1,dd);}}
      const jq=A.jieqiOn?A.jieqiOn(y,mm,dd):null;
      if(jq==="清明")map[hk(mm,dd)]={zh:"清明節",id:"Qingming"};
      if(jq==="冬至")map[hk(mm,dd)]={zh:"❄️ 冬至",id:"Dongzhi"};
    }
    if(spring){const cx=new Date(spring);cx.setDate(cx.getDate()-1);map[hk(cx.getMonth()+1,cx.getDate())]={zh:"除夕",id:"Malam Imlek"};
      const xy=new Date(spring);xy.setDate(xy.getDate()-2);map[hk(xy.getMonth()+1,xy.getDate())]={zh:"小年夜",id:"Malam Tahun Baru Imlek"};}
    const ms=_nthSun(y,5,2);if(ms)map[hk(5,ms)]={zh:"🌸 母親節",id:"Hari Ibu"};
    const fs=_nthSun(y,6,3);if(fs)map[hk(6,fs)]={zh:"👨 父親節(西式)",id:"Hari Ayah"};
  }
  _FEST_CACHE[y]=map;return map;
}
// 補假／調整放假標示：官方已公告年份用公告值；其餘年份依《紀念日及節日實施條例》與補假要點推算（twHolidayPlan）
const HOL_YEAR_OFFICIAL={
  // 115年（2026）行政院人事行政總處辦公日曆表
  2026:{"02-20":{zh:"小年夜(補假)",id:"Libur Pengganti"},"02-27":{zh:"和平紀念日(補假)",id:"Libur Pengganti"},"04-03":{zh:"兒童節(補假)",id:"Libur Pengganti"},"04-06":{zh:"清明節(補假)",id:"Libur Pengganti"},"10-09":{zh:"國慶日(補假)",id:"Libur Pengganti"},"10-26":{zh:"光復節(補假)",id:"Libur Pengganti"}},
  // 116年（2027）辦公日曆表（2026-05-21 公告）：春節初一初二逢週末補 2/9、2/10；228 補 3/1；兒童節補 4/6；勞動節補 4/30；國慶補 10/11；行憲補 12/24；117 元旦逢週六於 12/31 補假
  2027:{"02-09":{zh:"春節(補假)",id:"Libur Pengganti"},"02-10":{zh:"春節(補假)",id:"Libur Pengganti"},"03-01":{zh:"和平紀念日(補假)",id:"Libur Pengganti"},"04-06":{zh:"兒童節(補假)",id:"Libur Pengganti"},"04-30":{zh:"勞動節(補假)",id:"Libur Pengganti"},"10-11":{zh:"國慶日(補假)",id:"Libur Pengganti"},"12-24":{zh:"行憲紀念日(補假)",id:"Libur Pengganti"},"12-31":{zh:"開國紀念日(補假)",id:"Libur Pengganti"}}
};
function holYear(y){return HOL_YEAR_OFFICIAL[y]||twHolidayPlan(y).labels;}
// 合併四來源(節慶/補假/固定/印尼)；印尼節僅 id 版；同日多節以／串接去重
function getHOL(y,m,d){
  const k=hk(m,d),srcs=[];
  const fest=buildFest(y)[k];            if(fest)srcs.push(fest);
  const pol=holYear(y)[k];            if(pol)srcs.push(pol);
  const base=HOL_BASE[k];               if(base)srcs.push(base);
  if(lang==="id"){const idh=idHolidays(y)[k];if(idh)srcs.push(idh);}
  if(!srcs.length)return null;
  if(srcs.length===1)return srcs[0];
  const join=f=>{const s=[];srcs.forEach(x=>{if(x[f]&&s.indexOf(x[f])<0)s.push(x[f])});return s.join("／")};
  return {zh:join("zh"),id:join("id")};
}

// 台灣放假日（影響加班基準、發薪日、國定假日標示）：含落在週末的法定日與補假日
// 官方已公告年份用公告值；其餘年份由 twHolidayPlan 推算（TW_OFF_ESTIMATE 為 true）
const TW_OFF_OFFICIAL={
  2026:["01-01","02-15","02-16","02-17","02-18","02-19","02-20","02-27","02-28","04-03","04-04","04-05","04-06","05-01","06-19","09-25","09-28","10-09","10-10","10-25","10-26","12-25"],
  2027:["01-01","02-04","02-05","02-06","02-07","02-08","02-09","02-10","02-28","03-01","04-04","04-05","04-06","04-30","05-01","06-09","09-15","09-28","10-10","10-11","10-25","12-24","12-25","12-31"]
};
const _TW_PLAN={};
// 法定日：元旦、小年夜、除夕、春節初一至初三、228、兒童節、清明、勞動節、端午、中秋、教師節、國慶、光復、行憲
// 補假：逢週六→前一上班日、逢週日→次一上班日；小年夜至初三逢週末的天數→春節假期後依序補；
// 兒童節與清明同日→兒童節前一日放假（逢週四改後一日）
function twHolidayPlan(y){
  if(_TW_PLAN[y])return _TW_PLAN[y];
  const A=(typeof Almanac!=="undefined")?Almanac:((typeof window!=="undefined")?window.Almanac:null);
  const off=new Set(),labels={},D=(yy,m,d)=>new Date(yy,m-1,d);
  const full=dt=>dt.getFullYear()+"-"+hk(dt.getMonth()+1,dt.getDate());
  const add=(dt,name,sub)=>{off.add(full(dt));if(sub&&dt.getFullYear()===y)labels[hk(dt.getMonth()+1,dt.getDate())]={zh:name+"(補假)",id:"Libur Pengganti"};};
  const workday=dt=>dt.getDay()!==0&&dt.getDay()!==6&&!off.has(full(dt));
  const step=(dt,dir)=>{const x=new Date(dt);do{x.setDate(x.getDate()+dir)}while(!workday(x));return x;};
  const lunarDay=(yy,lm,ld)=>{if(!A)return null;for(let dt=D(yy,1,1);dt.getFullYear()===yy;dt.setDate(dt.getDate()+1)){const L=A.s2l(yy,dt.getMonth()+1,dt.getDate());if(!L.isLeap&&L.month===lm&&L.day===ld)return new Date(dt);}return null;};
  let qmDay=5;if(A&&A.jieqiOn)for(let d=3;d<=6;d++)if(A.jieqiOn(y,4,d)==="清明")qmDay=d;
  const singles=[[D(y,1,1),"開國紀念日"],[D(y,2,28),"和平紀念日"],[D(y,5,1),"勞動節"],[D(y,9,28),"教師節"],[D(y,10,10),"國慶日"],[D(y,10,25),"光復節"],[D(y,12,25),"行憲紀念日"],[D(y+1,1,1),"開國紀念日"]];
  const dw=lunarDay(y,5,5),zq=lunarDay(y,8,15);if(dw)singles.push([dw,"端午節"]);if(zq)singles.push([zq,"中秋節"]);
  const child=D(y,4,4);if(qmDay===4)child.setDate(child.getDate()+(child.getDay()===4?1:-1));
  singles.push([child,"兒童節"],[D(y,4,qmDay),"清明節"]);
  const ny=lunarDay(y,1,1),block=[];
  if(ny)for(let k=-2;k<=2;k++){const dt=new Date(ny);dt.setDate(dt.getDate()+k);block.push(dt);}
  // 先登記全部法定日，再算補假，補假不會落在其他假日上
  singles.forEach(([dt])=>add(dt));block.forEach(dt=>add(dt));
  singles.slice().sort((a,b)=>a[0]-b[0]).forEach(([dt,name])=>{const w=dt.getDay();if(w===6)add(step(dt,-1),name,true);else if(w===0)add(step(dt,1),name,true);});
  const wk=block.map((dt,i)=>[dt,i]).filter(([dt])=>dt.getDay()===0||dt.getDay()===6);
  let last=block[block.length-1];
  wk.forEach(([,i])=>{last=step(last,1);add(last,i===0?"小年夜":i===1?"除夕":"春節",true);});
  const ys=new Set(),pre=y+"-";off.forEach(k=>{if(k.startsWith(pre))ys.add(k.slice(pre.length));});
  return(_TW_PLAN[y]={off:ys,labels,estimate:true});
}
const _TW_SET={};
function twOffSet(y){return _TW_SET[y]||(_TW_SET[y]=TW_OFF_OFFICIAL[y]?new Set(TW_OFF_OFFICIAL[y]):twHolidayPlan(y).off);}
function TW_OFF_ESTIMATE(y){return !TW_OFF_OFFICIAL[y];}
function isTWOff(y,m,d){return twOffSet(y).has(hk(m,d))}
function getPayDay(y,m,base){let d=new Date(y,m-1,base);for(let i=0;i<10;i++){const dw=d.getDay();if(dw!==0&&dw!==6&&!isTWOff(d.getFullYear(),d.getMonth()+1,d.getDate()))break;d.setDate(d.getDate()-1)}return d.getDate()}
const EI=["meeting","health","class","biztrip","pay","annualL","custom","typhoon"];
const EE={meeting:"📋",health:"🏥","class":"📚",biztrip:"🚗",pay:"💰",annualL:"🌴",custom:"📝",typhoon:"🌀"};
let NOW=new Date(),TY=NOW.getFullYear(),TM=NOW.getMonth()+1,TD=NOW.getDate(),TR=new Date(TY,TM-1,TD);
const EPOCH=new Date(2024,0,1);
const EPOCH_UTC=Date.UTC(2024,0,1);
function dayOff(y,m,d){return Math.floor((Date.UTC(y,m-1,d)-EPOCH_UTC)/864e5)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
function getSeason(){const m=new Date().getMonth()+1;if(m>=3&&m<=5)return'spring';if(m>=6&&m<=8)return'summer';if(m>=9&&m<=11)return'autumn';return'winter'}


let lang="zh";try{lang=localStorage.getItem("sb_l")||gCk("sb_l")||"zh"}catch(e){}
function t(k){return (L[lang]&&L[lang][k])||L.zh[k]||k}
function sf(s){return t(s)}
// ═══ ADMIN CONFIG (loaded from Firestore) ═══
// wxAlerts: 即時天氣警報設定 — 後台可開關每種警報、調整閾值
// 資料源：Open-Meteo 逐時預報 + CWA 官方警特報 worker（颱風/地震/豪大雨等官方優先）
// 注意：Open-Meteo 的降雨機率只作提醒；「豪雨警報」必須來自 CWA 官方警特報或明確雨量資料
let APP_CFG={admins:[],visualFx:{enabled:true},
  wxAlerts:{
    master:true,        // 警報系統總開關（前台橫幅）
    typhoon:true,       // 颱風（CWA 官方優先；無 worker 退回 Open-Meteo 推算跡象）
    storm:true,         // 雷雨
    heavyRain:true,     // CWA 豪大雨官方警特報優先；無官方資料時只顯示高降雨機率提醒
    rain:true,          // 一般降雨警告（未來 3h 任一小時 ≥ rainProb）
    strongWind:true,    // 強風
    heat:true,          // 高溫
    cold:true,          // 低溫
    fog:false,          // 濃霧（預設關閉，避免太頻繁）
    earthquake:true,    // 地震警報（需 CWA worker）
    // 閾值（可在後台調整）
    rainProb:60,
    heavyRainProb:80,
    windAlertMetric:"gust",   // 強風警報固定使用陣風，不再使用平均風速
    windThreshold:62,        // 舊欄位：只保留相容；儲存時會同步為陣風門檻
    windGustThreshold:62,    // 後台實際設定欄位：陣風門檻 km/h
    typhoonWind:62,
    heatThreshold:36,
    coldThreshold:10,
    // ── CWA 統合 worker（颱風 + 地震）──
    cwaWorkerUrl:"",            // 例 https://cwa-data.xxx.workers.dev
    typhoonWorkerUrl:"",        // 舊欄位（向後相容；讀取時若 cwaWorkerUrl 為空則用此）
    typhoonAlertDistanceKm:800,
    typhoonMinIntensity:'td',
    typhoonAlertOnNotice:true,
    // ── 地震警報門檻 ──
    earthquakeMinMagnitude:4.0,   // 規模門檻（M）
    earthquakeMinIntensity:3,     // 震度門檻（級）— 有所在地震度時以所在地震度為準；缺少震度資料才使用規模與距離備援
    earthquakeMaxDistanceKm:120,  // GPS 距用戶距離限制（km），預設 120；不再用全台不限距離
    earthquakeMaxAgeMinutes:120,  // 橫幅可顯示的地震報告最長時效
    earthquakeNotifyMaxAgeMinutes:15, // 手機通知只推送非常近期的地震，避免開 App 後補推舊事件
    officialAlertCacheMaxMinutes:10,   // 無明確失效時間的官方資料，超過此抓取時間即不再當作有效警報
    backgroundPositionMaxAgeMinutes:360, // 背景定位超過 6 小時即停推，避免人在外地仍收到舊地點警報
    foregroundAlertPollSeconds:30,     // App 在前景時的官方警報輪詢頻率
    // ── 系統通知 ──
    notifyEnabled:true,
    notifyTyphoon:true,
    notifyStorm:true,
    notifyHeavyRain:true,
    notifyRain:false,
    notifyStrongWind:true,
    notifyHeat:false,
    notifyCold:false,
    notifyFog:false,
    notifyEarthquake:true,       // 地震系統通知（預設 ON）
    cooldownHours:3,
    quietStart:22,
    quietEnd:7,
    quietIgnoreCritical:true,
    // ── 偵測時段 ──
    timeWindows:{
      rain:[],heavyRain:[],strongWind:[],heat:[],cold:[],fog:[]
    }
  },
  units:[], // The unit list comes exclusively from config/app. No demo fallback.
  rotations:[
    {id:"4on2off",name:"做4休2",nameId:"4K 2L",hours:12,cycle:["早","早","早","早","休","休","晚","晚","晚","晚","休","休"]},
    {id:"2on2off",name:"做2休2",nameId:"2K 2L",hours:12,cycle:["早","早","休","休","晚","晚","休","休"]},
    {id:"5on_mixed",name:"做5休1＋做5休2",nameId:"5K1L+5K2L",hours:8,cycle:["早","早","早","早","早","休","早","早","早","早","早","休","休","中","中","中","中","中","休","中","中","中","中","中","休","休","晚","晚","晚","晚","晚","休","晚","晚","晚","晚","晚","休","休"]}
  ],
  leaveTypes:[
    {id:"annual",name:"特休",nameId:"Cuti Tahunan",step:0.5,color:"#4caf50",otDeduct:4},
    {id:"sick",name:"病假",nameId:"Sakit",step:1,color:"#f44336",otDeduct:4},
    {id:"personal",name:"事假",nameId:"Izin Pribadi",step:1,color:"#ff9800",otDeduct:4},
    {id:"funeral",name:"喪假",nameId:"Duka Cita",step:1,color:"#616161",otDeduct:4},
    {id:"marriage",name:"婚假",nameId:"Nikah",step:1,color:"#e91e63",otDeduct:4},
    {id:"maternity",name:"產假",nameId:"Melahirkan",step:1,color:"#9c27b0",otDeduct:4},
    {id:"official",name:"公假",nameId:"Dinas",step:1,color:"#2196f3"},
    {id:"comp",name:"補休",nameId:"Kompensasi",step:0.5,color:"#009688"}
  ]
};
normalizePayrollLeaveTypes();
let appConfigState={phase:"loading",hasData:false,errorCode:""};
let appConfigSync=null;
try{window.APP_CFG=APP_CFG}catch(e){}

// ═══════════════════════════════════════════════════════════════
// 用戶個人設定（存 localStorage，不雲端同步以省流量）
// 分層權限：管理員設定 = 上限；用戶可在上限內進一步關閉
// ═══════════════════════════════════════════════════════════════
const USER_PREFS_DEFAULTS={
  wxMaster:true,
  wxNotify:true,
  wxItems:{
    typhoon:true,storm:true,heavyRain:true,rain:true,
    strongWind:true,heat:true,cold:true,fog:true,earthquake:true
  },
  wxNotifyItems:{
    typhoon:true,storm:true,heavyRain:true,rain:true,
    strongWind:true,heat:true,cold:true,fog:true,earthquake:true
  },
  visualFx:true,
  fxDetail:{
    weather:true,
    animals:true,
    seasonal:true,
    sound:true
  }
};
let USER_PREFS=Object.assign({},USER_PREFS_DEFAULTS,{
  wxItems:Object.assign({},USER_PREFS_DEFAULTS.wxItems),
  wxNotifyItems:Object.assign({},USER_PREFS_DEFAULTS.wxNotifyItems),
  fxDetail:Object.assign({},USER_PREFS_DEFAULTS.fxDetail)
});
try{
  const raw=localStorage.getItem('_userPrefs');
  if(raw){
    const p=JSON.parse(raw);
    if(typeof p==='object'){
      // 淺合併 + items 深合併
      if(typeof p.wxMaster==='boolean')USER_PREFS.wxMaster=p.wxMaster;
      if(typeof p.wxNotify==='boolean')USER_PREFS.wxNotify=p.wxNotify;
      if(typeof p.visualFx==='boolean')USER_PREFS.visualFx=p.visualFx;
      if(p.wxItems&&typeof p.wxItems==='object')Object.assign(USER_PREFS.wxItems,p.wxItems);
      if(p.wxNotifyItems&&typeof p.wxNotifyItems==='object')Object.assign(USER_PREFS.wxNotifyItems,p.wxNotifyItems);
      if(p.fxDetail&&typeof p.fxDetail==='object')Object.assign(USER_PREFS.fxDetail,p.fxDetail);
    }
  }
}catch(e){}
function _alertPrefsForSw(){
  return {wxMaster:USER_PREFS.wxMaster!==false,wxNotify:USER_PREFS.wxNotify!==false,wxNotifyItems:Object.assign({},USER_PREFS.wxNotifyItems||{})};
}
async function syncAlertPrefsToServiceWorker(){
  if(!('serviceWorker' in navigator))return;
  const msg={type:'WX_PREFS',prefs:_alertPrefsForSw()};
  try{
    const reg=await navigator.serviceWorker.ready;
    const sw=reg.active||reg.waiting||reg.installing||navigator.serviceWorker.controller;
    if(sw)sw.postMessage(msg);
  }catch(e){
    try{if(navigator.serviceWorker.controller)navigator.serviceWorker.controller.postMessage(msg)}catch(e2){}
  }
}
function saveUserPrefs(){
  try{localStorage.setItem('_userPrefs',JSON.stringify(USER_PREFS))}catch(e){}
  try{syncAlertPrefsToServiceWorker()}catch(e){}
}
function setUserPref(key,val){
  if(key.indexOf('.')>=0){
    const [g,k]=key.split('.');
    if(USER_PREFS[g]&&typeof USER_PREFS[g]==='object'){USER_PREFS[g][k]=val}
  }else{USER_PREFS[key]=val}
  saveUserPrefs();
  // 立即應用副作用
  applyVisualFxSetting();
  // 警報相關變更時，重評估通知（若有新警報且原本被自己關掉，可能要立刻推；若關掉了，不會誤推）
  try{checkAndNotifyAlerts()}catch(e){}
  render();
}
function isFxAdminEnabled(){
  return !(APP_CFG&&APP_CFG.visualFx&&APP_CFG.visualFx.enabled===false);
}
function isFxMasterEnabled(){
  return !(USER_PREFS&&USER_PREFS.visualFx===false);
}
function isFxEnabled(kind){
  try{
    if(!isFxAdminEnabled()||!isFxMasterEnabled()) return false;
    const detail=(USER_PREFS&&USER_PREFS.fxDetail)||{};
    if(kind==='weather') return detail.weather!==false;
    if(kind==='animals') return detail.animals!==false;
    if(kind==='seasonal') return detail.seasonal!==false;
    if(kind==='sound') return detail.sound!==false;
    return true;
  }catch(e){return true}
}
function anyVisualFxEnabled(){
  return isFxEnabled('weather')||isFxEnabled('animals')||isFxEnabled('seasonal');
}
try{window.USER_PREFS=USER_PREFS;window.setUserPref=setUserPref;window.isFxEnabled=isFxEnabled;window.anyVisualFxEnabled=anyVisualFxEnabled}catch(e){}

function getUnits(){return APP_CFG.units}
function getLeaveTypes(){return APP_CFG.leaveTypes}
function getLT(id){return APP_CFG.leaveTypes.find(t=>t.id===id)}
// 舊資料相容設定：舊版只有請假時數、沒有起訖時間與實際加班時數時，才用 otDeduct 推定未做加班。
function normalizePayrollLeaveTypes(){
  try{
    const list=APP_CFG.leaveTypes||[];
    for(const lt of list){
      const id=String(lt.id||"").toLowerCase(),nm=String(lt.name||"");
      const v=lt.otDeduct==null?null:Number(lt.otDeduct);
      // 只遷移舊版錯誤預設，不覆蓋管理員已自訂的合理值。
      if((id==="annual"||nm.indexOf("特休")>=0)&&v==null)lt.otDeduct=4;
      if((id==="sick"||nm.indexOf("病假")>=0)&&(v==null||v===8))lt.otDeduct=4;
      if((id==="personal"||nm.indexOf("事假")>=0)&&(v==null||v>4))lt.otDeduct=4;
      if((id==="official"||id==="comp"||nm.indexOf("公假")>=0||nm.indexOf("補休")>=0)&&v==null)lt.otDeduct=0;
    }
  }catch(e){}
}
function normalizeWxAlertConfig(){
  try{
    const wx=APP_CFG.wxAlerts||(APP_CFG.wxAlerts={});
    // v199：強風後台只設定「陣風門檻」。
    // 舊版後台/Firestore 可能仍寫 windThreshold；此欄位現在視為 legacy alias，讀到後同步到 windGustThreshold。
    let gust=parseFloat(wx.windGustThreshold);
    const legacy=parseFloat(wx.windThreshold);
    if(Number.isFinite(legacy)&&(!Number.isFinite(gust)||legacy!==gust)){
      // 兼容舊畫面：若舊 UI 仍改 windThreshold，儲存前也視為改了陣風門檻。
      gust=legacy;
    }
    if(!Number.isFinite(gust)||gust<=0) gust=62; // 預設用 CWA 陣風 8 級約 62 km/h
    wx.windAlertMetric='gust';
    wx.windGustThreshold=gust;
    wx.windThreshold=gust; // legacy mirror，避免舊 SW/舊 UI 讀不到
  }catch(e){}
}
function setWxGustThreshold(v){
  const wx=APP_CFG.wxAlerts||(APP_CFG.wxAlerts={});
  const n=parseFloat(v);
  if(!Number.isFinite(n)||n<=0)return;
  wx.windAlertMetric='gust';
  wx.windGustThreshold=n;
  wx.windThreshold=n; // legacy mirror
  saveAppConfig();
  try{checkAndNotifyAlerts()}catch(e){}
  render();
}
try{window.setWxGustThreshold=setWxGustThreshold}catch(e){}
function applyGustAdminUiCompat(){
  try{
    normalizeWxAlertConfig();
    const root=document.getElementById('app');
    if(!root)return;
    // 若舊版後台 UI 仍寫「風速」，這裡在畫面層改成「陣風」，避免管理員誤會。
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(n=>{
      let t=n.nodeValue||'';
      const o=t;
      t=t.replace(/當前或未來\s*3\s*小時風速/g,'當前或未來 3 小時陣風');
      t=t.replace(/每小時風速/g,'每小時陣風');
      t=t.replace(/風速門檻/g,'陣風門檻');
      t=t.replace(/風速 > 門檻/g,'陣風 > 門檻');
      t=t.replace(/風速 ≥ 門檻/g,'陣風 ≥ 門檻');
      if(t!==o)n.nodeValue=t;
    });
    // 兼容舊後台 input：若仍有強風 km/h 欄位，輸入時同步到 windGustThreshold。
    const inputs=[...root.querySelectorAll('input[type="number"],input[inputmode="numeric"],input[inputmode="decimal"]')];
    inputs.forEach(inp=>{
      const box=inp.closest('div');
      const ctx=(box&&box.innerText||'');
      if(!/強風/.test(ctx)||!/km\/h/.test(ctx))return;
      if(!/(風速門檻|陣風門檻|風速|陣風)/.test(ctx))return;
      if(!inp.dataset.gustCompat){
        inp.dataset.gustCompat='1';
        inp.value=String(APP_CFG.wxAlerts.windGustThreshold||62);
        const sync=function(){
          const v=parseFloat(inp.value);
          if(Number.isFinite(v)&&v>0){
            APP_CFG.wxAlerts.windAlertMetric='gust';
            APP_CFG.wxAlerts.windGustThreshold=v;
            APP_CFG.wxAlerts.windThreshold=v;
          }
        };
        inp.addEventListener('input',sync);
        inp.addEventListener('change',function(){sync();saveAppConfig();});
      }
    });
  }catch(e){}
}
function applyAppConfig(d){
  APP_CFG.units=Array.isArray(d.units)?[...new Set(d.units.filter(u=>typeof u==='string'&&u.trim()))]:[];
  if(d.leaveTypes&&d.leaveTypes.length)APP_CFG.leaveTypes=d.leaveTypes;
  normalizePayrollLeaveTypes();
  if(d.admins)APP_CFG.admins=d.admins;
  if(d.rotations&&d.rotations.length)APP_CFG.rotations=d.rotations;
  if(d.visualFx&&typeof d.visualFx.enabled==='boolean') APP_CFG.visualFx.enabled=d.visualFx.enabled;
  // wxAlerts: 合併讀取（保留預設值，後台可單獨覆寫部分欄位）
  if(d.wxAlerts&&typeof d.wxAlerts==='object'){
    for(const k in d.wxAlerts){
      if(d.wxAlerts[k]===undefined||d.wxAlerts[k]===null) continue;
      if(k==='timeWindows'&&typeof d.wxAlerts[k]==='object'){
        // 深層合併時段
        APP_CFG.wxAlerts.timeWindows=APP_CFG.wxAlerts.timeWindows||{};
        for(const aid in d.wxAlerts.timeWindows){
          if(Array.isArray(d.wxAlerts.timeWindows[aid])) APP_CFG.wxAlerts.timeWindows[aid]=d.wxAlerts.timeWindows[aid];
        }
      }else{
        APP_CFG.wxAlerts[k]=d.wxAlerts[k];
      }
    }
  }
  normalizeWxAlertConfig();
  rebuildR();
  // Login no longer waits for this public config: reconcile annual leave if
  // the administrator's leave-type mapping arrives after the own history.
  if(fbUser&&typeof _syncAnnualToALD==='function')_syncAnnualToALD();
  applyVisualFxSetting();
}
function loadAppConfig(force=false){
  if(!appConfigSync)appConfigSync=AppConfigSync.create({
    ref:fbDb.collection("config").doc("app"),
    onData:applyAppConfig,
    onState:state=>{appConfigState=state;render();}
  });
  return appConfigSync.start(force);
}
function unitConfigAvailable(){return appConfigState.hasData&&getUnits().length>0;}
function unitConfigStatusHtml(hintId='unitConfigHint'){
  const zh=lang==='zh',st=appConfigState,phase=st.phase;
  const denied=['permission-denied','unauthenticated'].includes(st.errorCode);
  let text=phase==='ready'?(getUnits().length?(zh?`已與後台同步 · ${getUnits().length} 個單位`:`Tersinkron · ${getUnits().length} unit`):(zh?'後台尚未設定單位，請管理員新增。':'Belum ada unit; hubungi admin.')):
    phase==='missing'?(zh?'後台設定尚未建立，請管理員確認。':'Konfigurasi belum tersedia; hubungi admin.'):
    phase==='cached'?(zh?'顯示上次同步的單位，連線後會自動更新。':'Unit terakhir ditampilkan; diperbarui setelah tersambung.'):
    phase==='error'?(denied&&!fbUser?(zh?'請先登入以載入後台單位。':'Masuk untuk memuat unit.'):(zh?'單位同步失敗，請檢查連線後重試。':'Unit gagal disinkronkan; periksa koneksi dan coba lagi.')):
    (zh?'正在同步後台單位…':'Menyinkronkan unit…');
  if(phase==='error'&&st.hasData)text+=' '+(zh?'目前顯示上次同步結果。':'Menampilkan hasil sinkronisasi terakhir.');
  const retry=['error','cached','missing'].includes(phase);
  const warning=st.hasData&&S.unit&&S.unit!=='__all'&&!getUnits().includes(S.unit)?`<p class="unit-config-warning">${esc(S.unit)} · ${S.lockedUnit?(zh?'管理員指派的單位已移除，請管理員更新。':'Unit yang ditetapkan sudah dihapus; hubungi admin.'):(zh?'已不在後台清單，請重新選擇。':'Sudah tidak tersedia; pilih unit kembali.')}</p>`:'';
  return `<div class="unit-config-status" data-state="${phase}" role="status"><span>${text}</span>${retry?`<button type="button" onclick="${denied&&!fbUser?'fbLogin()':'loadAppConfig(true)'}">${denied&&!fbUser?(zh?'登入':'Masuk'):(zh?'重新同步':'Sinkron ulang')}</button>`:''}</div>${warning}`;
}
function changeSelectedUnit(value){
  if(S.lockedUnit){alert(lang==='zh'?'單位已被管理員鎖定':'Unit dikunci oleh admin');return false;}
  if(!appConfigState.hasData||!(value===''||getUnits().includes(value)||(value==='__all'&&isAdmin()))){
    alert(lang==='zh'?'單位清單已更新或尚未載入，請重新選擇。':'Daftar unit diperbarui atau belum dimuat; pilih kembali.');return false;
  }
  S.unit=value;sv();if(fbUser)loadLeaves();return true;
}
// 全域 FX 開關：套用設定（影響 canvas 顯示 + 聲音）
// 最終開啟條件 = 管理員允許 AND 用戶啟用
function applyVisualFxSetting(){
  const visualOn=anyVisualFxEnabled();
  const soundOn=isFxEnabled('sound');
  try{
    const cv=document.getElementById('wxfx');
    if(cv) cv.style.display=visualOn?'':'none';
  }catch(e){}
  try{
    if(window.WxFx&&window.WxFx.refresh)window.WxFx.refresh();
  }catch(e){}
  try{
    if(!soundOn && window.WxSfx && window.WxSfx._forceSilence) window.WxSfx._forceSilence();
    else if(soundOn && window.WxSfx && window.WxFx && window.WxFx.getMode && window.WxSfx.setMode && !window.WxSfx.isMuted()) window.WxSfx.setMode(window.WxFx.getMode());
  }catch(e){}
  // 切換特效或後台設定後，立刻依目前最新天氣重新判定，不必等下一次 API 更新。
  try{_syncWeatherFx()}catch(e){}
}
function saveAppConfig(){
  if(!isAdmin())return Promise.resolve();
  try{normalizeWxAlertConfig()}catch(e){}
  return fsEnqueue(()=>fbDb.collection("config").doc("app").set({
    units:APP_CFG.units,leaveTypes:APP_CFG.leaveTypes,admins:APP_CFG.admins||[],rotations:APP_CFG.rotations||[],
    visualFx:APP_CFG.visualFx||{enabled:true},
    wxAlerts:APP_CFG.wxAlerts||{master:true},
    ts:firebase.firestore.FieldValue.serverTimestamp()
  },{merge:true}),"saveCfg").catch(e=>console.log("saveCfg err",e));
}
let S={step:"type",rt:"4on2off",pos:null,yr:TY,mo:TM,wT:null,wS:null,wD:null,wN:null,modal:null,showH:false,showStats:false,statsYr:TY,instH:false,unit:"",lockedUnit:"",lockedRt:"",showSal:false,showLeavesOv:false,showLunar:false,showShare:false,shareStyle:"jade"};

// Product-level information architecture: five stable top-level destinations.
// Kept separate from cloud shift settings so visual navigation never pollutes user data.
let UI_TAB="today";
let UI_CAL_VIEW="month",UI_CAL_FILTER="all";
try{
  const savedTab=localStorage.getItem("myshift_ui_tab");
  if(["today","calendar","pay","weather","more"].includes(savedTab))UI_TAB=savedTab;
}catch(e){}
function setUiTab(tab){
  if(!["today","calendar","pay","weather","more"].includes(tab))tab="today";
  if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.beforeChange();
  UI_TAB=tab;
  if(tab==="weather")loadWx({resume:true});
  try{localStorage.setItem("myshift_ui_tab",tab)}catch(e){}
  window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)?"auto":"smooth"});
}

try{if(localStorage.getItem("sb_lunar")==="1")S.showLunar=true;}catch(e){}
let EVS={};try{EVS=JSON.parse(localStorage.getItem("sb_ev"))||JSON.parse(gCk("sb_ev"))||{}}catch(e){}
function sEv(){const d=JSON.stringify(EVS);try{localStorage.setItem("sb_ev",d)}catch(e){}try{sCk("sb_ev",d,3650)}catch(e){}_scheduleCloudSave()}
let AL={};try{AL=JSON.parse(localStorage.getItem("sb_al2"))||JSON.parse(gCk("sb_al2"))||{}}catch(e){}
let ALD={};try{ALD=JSON.parse(localStorage.getItem("sb_ald"))||JSON.parse(gCk("sb_ald"))||{}}catch(e){}
let TYD={};try{TYD=JSON.parse(localStorage.getItem("sb_tyd"))||JSON.parse(gCk("sb_tyd"))||{}}catch(e){}
function sTYD(){const d=JSON.stringify(TYD);try{localStorage.setItem("sb_tyd",d)}catch(e){}try{sCk("sb_tyd",d,3650)}catch(e){}_scheduleCloudSave()}
// 天災假中繼資料：{key:{auto,src,text,at,worked}}。auto＝由停班公告自動建立；worked＝停班日仍出勤（計出勤加給、不列天災假）。
let TYM={};try{TYM=JSON.parse(localStorage.getItem("sb_tym"))||{}}catch(e){}
function sTYM(){const d=JSON.stringify(TYM);try{localStorage.setItem("sb_tym",d)}catch(e){}_scheduleCloudSave()}
// 每日實際加班時數。未設定時依排班預設；設定 0 代表當日不加班，並非請假。
let OTD={};try{OTD=JSON.parse(localStorage.getItem("sb_otd"))||JSON.parse(gCk("sb_otd"))||{}}catch(e){OTD={}}
function sOTD(){const d=JSON.stringify(OTD);try{localStorage.setItem("sb_otd",d)}catch(e){}try{sCk("sb_otd",d,3650)}catch(e){}_scheduleCloudSave()}
let AL_RESET_TS={};try{AL_RESET_TS=JSON.parse(localStorage.getItem("sb_al_reset"))||{}}catch(e){}let NOTES={};try{NOTES=JSON.parse(localStorage.getItem("sb_notes"))||JSON.parse(gCk("sb_notes"))||{}}catch(e){}

// ═══════════════════════════════════════════════════════════════
// 薪資模組（雲端同步 + 本機快取）
// 隱私：薪資存在 users/{自己uid} 的 sal 欄位，Firestore Rules 必須鎖 uid==自己才可讀寫
// ═══════════════════════════════════════════════════════════════
const SAL_DEFAULT={
  base:0,meal:0,transport:0,position:0,night:0,
  nightMode:'shift',nightWindowStart:1200,nightWindowEnd:480,
  // 舊版曾把本期浮動項目存成全域欄位；保留欄位只為相容，實際改用 monthly[YYYY-MM]。
  nightCountOverride:0,proposal:0,
  union:0,welfare:0,laborIns:0,healthIns:0,otherDed:0,
  // 公司薪資系統可使用不同的加班計薪基數與請假扣薪基數；0 代表沿用固定應領合計。
  otWageBase:0,leaveWageBase:0,
  // 勞退：自願提繳是員工扣款；公司提繳只顯示，不扣實領。
  laborPensionWage:0,laborPensionSelfRate:0,laborPensionEmployerRate:6,
  ...Payroll.standardPayRules,
  payRounding:'nearest',nightPolicy:'auto',dayRuleMode:'roster',weeklyDayKinds:[],
  disasterPolicy:'normalOnly',disasterWorkRate:0,
  // 每期只保存真正會變動的輸入，以及公司薪資條的「核對值」。核對值不得反向覆蓋公式結果。
  monthly:{},
  schemaVersion:9,
  enabled:false
};
let SAL={};
try{const s=localStorage.getItem("sb_sal");SAL=Object.assign({},SAL_DEFAULT,s?JSON.parse(s):{})}catch(e){SAL=Object.assign({},SAL_DEFAULT)}
function normalizeSal(){
  SAL=Payroll.migrate(SAL);
  for(const key of Object.keys(SAL_DEFAULT)){
    if(typeof SAL_DEFAULT[key]==='number'){
      const value=Payroll.number(SAL[key]);SAL[key]=value===null?SAL_DEFAULT[key]:value;
    }
  }
}
normalizeSal();
function salPeriodKey(y,m){return`${y}-${String(m).padStart(2,"0")}`}
function getSalPeriod(y,m){
  const src=Payroll.period((SAL.monthly&&SAL.monthly[salPeriodKey(y,m)])||{});
  // Monthly bonuses and overrides never fall back to a previous month's global value.
  return Object.assign({proposal:0,otherIncome:0,officialAnnualH:0,officialSickH:0,officialDisasterH:0,
    reportedTaxFree:0,reportedTaxable:0,reportedLeaveDed:0,reportedGross:0,reportedDeduction:0,reportedNet:0},src);
}

function salaryDateKey(date){return ek(date.getFullYear(),date.getMonth()+1,date.getDate())}
function parseSalaryDate(value){
  const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value||''));if(!match)return null;
  const year=+match[1],month=+match[2],day=+match[3],date=new Date(0);
  date.setHours(0,0,0,0);date.setFullYear(year,month-1,day);
  if(date.getFullYear()!==year||date.getMonth()+1!==month||date.getDate()!==day)return null;
  return date;
}
function defaultSalaryPeriod(y,m){
  const sd=new Date(y,m-2,26),ed=new Date(y,m-1,25);
  return{sd,ed,start:salaryDateKey(sd),end:salaryDateKey(ed)};
}
function salaryRangeDays(sd,ed){
  if(!(sd instanceof Date)||!(ed instanceof Date))return 0;
  return Math.floor((Date.UTC(ed.getFullYear(),ed.getMonth(),ed.getDate())-Date.UTC(sd.getFullYear(),sd.getMonth(),sd.getDate()))/86400000)+1;
}
function getSalaryPeriodRange(y,m){
  const fallback=defaultSalaryPeriod(y,m),saved=(SAL.monthly&&SAL.monthly[salPeriodKey(y,m)])||{};
  const sd=parseSalaryDate(saved.payPeriodStart),ed=parseSalaryDate(saved.payPeriodEnd);
  if(!sd||!ed||salaryDateKey(ed)<salaryDateKey(sd)||salaryRangeDays(sd,ed)>MAX_SALARY_PERIOD_DAYS)return{...fallback,custom:false};
  const start=salaryDateKey(sd),end=salaryDateKey(ed);
  return{sd,ed,start,end,custom:start!==fallback.start||end!==fallback.end};
}
function salaryCalendarMonths(sd,ed){
  if(!(sd instanceof Date)||!(ed instanceof Date)||ed<sd)return[];
  const out=[],cursor=new Date(sd.getFullYear(),sd.getMonth(),1),last=new Date(ed.getFullYear(),ed.getMonth(),1);
  while(cursor<=last){out.push(salPeriodKey(cursor.getFullYear(),cursor.getMonth()+1));cursor.setMonth(cursor.getMonth()+1)}
  return out;
}
function salaryMonthOffset(y,m,offset){const index=y*12+(m-1)+offset;return{y:Math.floor(index/12),m:((index%12)+12)%12+1}}
function salaryDateDistance(a,b){
  const first=a instanceof Date?a:parseSalaryDate(a),last=b instanceof Date?b:parseSalaryDate(b);
  if(!first||!last)return null;
  return Math.round((Date.UTC(last.getFullYear(),last.getMonth(),last.getDate())-Date.UTC(first.getFullYear(),first.getMonth(),first.getDate()))/86400000);
}
function salaryPeriodBoundaryWarnings(y,m,sd,ed){
  const previousMonth=salaryMonthOffset(y,m,-1),nextMonth=salaryMonthOffset(y,m,1),previous=getSalaryPeriodRange(previousMonth.y,previousMonth.m),next=getSalaryPeriodRange(nextMonth.y,nextMonth.m),warnings=[];
  const fromPrevious=salaryDateDistance(previous.ed,sd),toNext=salaryDateDistance(ed,next.sd);
  if(fromPrevious!==null&&fromPrevious<=0)warnings.push(`${salPeriodKey(previousMonth.y,previousMonth.m)} ${salaryDateLabel(sd)} ${lang==='zh'?`與前期重疊 ${1-fromPrevious} 天，可能重複計入。`:'tumpang tindih dengan periode sebelumnya.'}`);
  else if(fromPrevious!==null&&fromPrevious>1)warnings.push(`${salPeriodKey(previousMonth.y,previousMonth.m)} ${salaryDateLabel(previous.ed)}–${salaryDateLabel(sd)} ${lang==='zh'?'之間有':'memiliki jeda'} ${fromPrevious-1} ${lang==='zh'?'天未分配。':'hari yang tidak tercakup.'}`);
  if(toNext!==null&&toNext<=0)warnings.push(`${salPeriodKey(nextMonth.y,nextMonth.m)} ${salaryDateLabel(ed)} ${lang==='zh'?`與後期重疊 ${1-toNext} 天，可能重複計入。`:'tumpang tindih dengan periode berikutnya.'}`);
  else if(toNext!==null&&toNext>1)warnings.push(`${salPeriodKey(nextMonth.y,nextMonth.m)} ${salaryDateLabel(ed)}–${salaryDateLabel(next.sd)} ${lang==='zh'?'之間有':'memiliki jeda'} ${toNext-1} ${lang==='zh'?'天未分配。':'hari yang tidak tercakup.'}`);
  return warnings;
}
function salaryDateLabel(value){
  const date=value&&typeof value.getFullYear==='function'?value:parseSalaryDate(value);if(!date)return'';
  const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');
  return lang==='zh'?`${y}/${m}/${d}`:`${d}/${m}/${y}`;
}
const MAX_SALARY_PERIOD_DAYS=370;

// 薪資年月不是目前日曆月：最新已結算與目前薪資年月依每期實際迄日及日期範圍判定。
function latestClosedSalaryMonth(ref){
  const d=ref instanceof Date?new Date(ref):new Date(),today=new Date(d.getFullYear(),d.getMonth(),d.getDate()),todayKey=salaryDateKey(today);
  const anchor=d.getFullYear()*12+d.getMonth();let best=null;
  for(let offset=-48;offset<=1;offset++){
    const index=anchor+offset,y=Math.floor(index/12),m=((index%12)+12)%12+1,range=getSalaryPeriodRange(y,m);
    if(range.end>=todayKey)continue;
    if(!best||range.end>best.end||(range.end===best.end&&index>best.index))best={y,m,end:range.end,index};
  }
  if(best)return{y:best.y,m:best.m};
  const fallback={y:d.getFullYear(),m:d.getMonth()+1};
  if(d.getDate()<=25){fallback.m--;if(fallback.m<1){fallback.m=12;fallback.y--}}
  return fallback;
}
let PAY_VIEW=latestClosedSalaryMonth();
function payViewMove(delta){
  let idx=PAY_VIEW.y*12+(PAY_VIEW.m-1)+delta;
  PAY_VIEW={y:Math.floor(idx/12),m:(idx%12+12)%12+1};
}
function payViewLatest(){PAY_VIEW=latestClosedSalaryMonth()}
function payViewCurrent(ref){
  const d=ref instanceof Date?new Date(ref):new Date(),today=new Date(d.getFullYear(),d.getMonth(),d.getDate()),todayKey=salaryDateKey(today),anchor=d.getFullYear()*12+d.getMonth();
  const containing=[],future=[];
  for(let offset=-14;offset<=14;offset++){
    const index=anchor+offset,y=Math.floor(index/12),m=((index%12)+12)%12+1,range=getSalaryPeriodRange(y,m);
    if(range.start<=todayKey&&range.end>=todayKey)containing.push({y,m,start:range.start,index});
    else if(range.start>todayKey)future.push({y,m,start:range.start,index});
  }
  const selected=containing.sort((a,b)=>b.start.localeCompare(a.start)||b.index-a.index)[0]||future.sort((a,b)=>a.start.localeCompare(b.start)||a.index-b.index)[0]||latestClosedSalaryMonth(d);
  PAY_VIEW={y:selected.y,m:selected.m};
}
function setSalPeriod(y,m,data){
  if(!SAL.monthly||typeof SAL.monthly!=="object")SAL.monthly={};
  const key=salPeriodKey(y,m),prev=(SAL.monthly[key]&&typeof SAL.monthly[key]==="object")?SAL.monthly[key]:{};
  SAL.monthly[key]=Object.assign({},prev,data);
  // 完成舊版資料遷移後清空全域浮動值，避免下一期誤沿用。
  SAL.proposal=0;SAL.nightCountOverride=0;
}
function _leaveId(lt){return String((lt&&lt.id)||"").toLowerCase()}
function _leaveName(lt){return String((lt&&lt.name)||"")}
function leaveWageDeductRate(lt,date){
  const rules=Payroll.ruleAt(SAL,date);
  const id=_leaveId(lt),nm=_leaveName(lt);
  if(id==="sick"||nm.indexOf("病假")>=0)return rules.sickRate;
  if(id==="personal"||nm.indexOf("事假")>=0)return rules.personalRate;
  return 0;
}
function leaveNumber(v){return v!==null&&v!==undefined&&v!==""&&Number.isFinite(+v)?+v:null}
function hasPreciseLeaveTime(l){return !!l&&leaveNumber(l.startOffset)!==null&&leaveNumber(l.endOffset)!==null&&(+l.endOffset)>(+l.startOffset)}
// v3 的 hours 永遠只存正常工時；完整未出勤範圍由起訖分鐘保存，避免特休被扣 12h。
function splitLeaveMinutes(start,end,shiftHours){
  const limit=Math.max(0,Math.round((+shiftHours||0)*60)),regular=Math.min(480,limit);
  const st=Math.max(0,Math.min(limit,Math.round(+start||0))),en=Math.max(st,Math.min(limit,Math.round(+end||0)));
  const regularMinutes=Math.max(0,Math.min(en,regular)-Math.min(st,regular));
  return{regularHours:regularMinutes/60,overtimeHours:Math.max(0,en-Math.max(st,regular))/60,totalHours:(en-st)/60};
}
function leaveHoursDetail(l){
  if((+l.schemaVersion||1)>=3&&hasPreciseLeaveTime(l))return splitLeaveMinutes(l.startOffset,l.endOffset,leaveNumber(l.shiftHours)||12);
  const hours=Math.max(0,+l.hours||0);return{regularHours:hours,overtimeHours:0,totalHours:hours};
}
function isRegularLeave(l){return String(l.uid||"").startsWith("admin_")||leaveHoursDetail(l).regularHours>0}
function leaveRecordLabel(l){
  const lt=getLT(l.leaveType),name=lt?(lang==="zh"?lt.name:(lt.nameId||lt.name)):l.leaveType;
  const h=leaveHoursDetail(l),parts=[];
  if(h.regularHours>0)parts.push(name+" "+h.regularHours+"h");
  if(h.overtimeHours>0)parts.push((lang==="zh"?"未加班 ":"Tidak lembur ")+h.overtimeHours+"h");
  return parts.join(" · ")||name+" 0h";
}
// 班別時間基準：12h 早班 08-20、晚班 20-翌日08；正常工時固定前 8h，後 4h 為加班。
// 8h 輪班沒有班內加班：早 08-16、中 16-24、晚 00-08。
function getShiftWorkRule(y,m,d){
  const shift=gs(y,m,d),r=rot(),shiftHours=r?Math.max(0,+r.h||0):0;
  if(!shift||shift==="休"||!(shiftHours>0))return{isWork:false,shift,shiftHours:0,startMinute:0,regularMinutes:0,overtimeMinutes:0};
  const starts12={"早":480,"中":960,"晚":1200},starts8={"早":480,"中":960,"晚":0};
  const startMinute=(shiftHours>8?starts12:starts8)[shift];
  const regularMinutes=Math.min(8,shiftHours)*60,overtimeMinutes=Math.max(0,shiftHours-8)*60;
  return{isWork:true,shift,shiftHours,startMinute:Number.isFinite(startMinute)?startMinute:0,regularMinutes,overtimeMinutes};
}
function formatShiftOffset(rule,offset){
  const total=(rule.startMinute||0)+Math.max(0,+offset||0),day=Math.floor(total/1440),mm=((total%1440)+1440)%1440;
  const hh=String(Math.floor(mm/60)).padStart(2,"0"),mi=String(mm%60).padStart(2,"0");
  const prefix=day>0?(lang==="zh"?"翌日 ":"Besok "):"";
  return prefix+hh+":"+mi;
}
function formatLeaveRange(l,dateKey){
  if(!hasPreciseLeaveTime(l))return lang==="zh"?"舊資料：未記錄時段":"Data lama: tanpa waktu";
  let rule={startMinute:leaveNumber(l.shiftStartMinute)||0};
  if(leaveNumber(l.shiftStartMinute)===null&&dateKey){const a=dateKey.split("-").map(Number);rule=getShiftWorkRule(a[0],a[1],a[2])}
  return formatShiftOffset(rule,+l.startOffset)+"–"+formatShiftOffset(rule,+l.endOffset);
}
// 同一天的正常工時請假採分鐘聯集，避免多筆/重疊資料重複扣薪。
function summarizeRegularLeaveForDay(leaves,shiftHours,uid){
  const regularMinutes=Math.min(8,Math.max(0,+shiftHours||0))*60;
  const occupied=new Uint8Array(regularMinutes),entries=[];
  const list=(Array.isArray(leaves)?leaves:[]).filter(l=>!uid||l.uid===uid).slice();
  list.sort((a,b)=>{const ta=a.ts&&a.ts.seconds||0,tb=b.ts&&b.ts.seconds||0;return ta-tb});
  for(const l of list){
    let claimed=0;
    if(hasPreciseLeaveTime(l)){
      const st=Math.max(0,Math.min(regularMinutes,Math.round(+l.startOffset))),en=Math.max(st,Math.min(regularMinutes,Math.round(+l.endOffset)));
      for(let i=st;i<en;i++)if(!occupied[i]){occupied[i]=1;claimed++}
    }else{
      let need=Math.min(regularMinutes,Math.round(Math.max(0,+l.hours||0)*60));
      for(let i=0;i<regularMinutes&&need>0;i++)if(!occupied[i]){occupied[i]=1;claimed++;need--}
    }
    if(claimed>0)entries.push({leave:l,hours:claimed/60});
  }
  return{totalHours:occupied.reduce((a,b)=>a+b,0)/60,entries};
}
// 僅供舊資料相容：沒有時段、也沒有每日加班設定時，沿用舊版「請假會推定少做加班」邏輯。
function leaveOtDeductForDay(leaves,dailyOT,shiftHours,uid){
  if(!(dailyOT>0)||!Array.isArray(leaves))return 0;
  let total=0;
  for(const l of leaves){
    if(uid&&l.uid!==uid)continue;
    if(hasPreciseLeaveTime(l))continue;
    const lt=getLT(l.leaveType),cap=lt&&lt.otDeduct!=null?Math.max(0,+lt.otDeduct||0):0;
    if(!(cap>0))continue;
    const hrs=Math.min(Math.max(0,+l.hours||0),Math.max(0,shiftHours||0));
    total+=Math.min(hrs,cap,dailyOT);
  }
  return Math.min(dailyOT,total);
}
function getActualOTForDay(dateKey,dailyOT,shiftHours,uid,previewLeaves){
  dailyOT=Math.max(0,+dailyOT||0);
  if(!(dailyOT>0))return 0;
  const leaves=(previewLeaves||getPayrollLeaves(dateKey)).filter(l=>!uid||l.uid===uid);
  const unified=leaves.some(l=>(+l.schemaVersion||1)>=3&&hasPreciseLeaveTime(l));
  if(!unified){
    // 舊月份保留原計薪結果；新紀錄則完全以選取的時段換算。
    if(Object.prototype.hasOwnProperty.call(OTD,dateKey))return Math.max(0,Math.min(dailyOT,+OTD[dateKey]||0));
    const regularH=summarizeRegularLeaveForDay(leaves,shiftHours,uid).totalHours;
    const fullRegularH=Math.min(8,Math.max(0,+shiftHours||0));
    if(fullRegularH>0&&regularH>=fullRegularH-1e-7)return 0;
    return Math.max(0,dailyOT-leaveOtDeductForDay(leaves,dailyOT,shiftHours,uid));
  }
  const regularMinutes=Math.min(8,Math.max(0,+shiftHours||0))*60;
  const missed=new Uint8Array(Math.round(dailyOT*60));
  for(const l of leaves){
    if(!hasPreciseLeaveTime(l))continue;
    const st=Math.max(0,Math.min(missed.length,Math.round(+l.startOffset-regularMinutes)));
    const en=Math.max(st,Math.min(missed.length,Math.round(+l.endOffset-regularMinutes)));
    for(let i=st;i<en;i++)missed[i]=1;
  }
  return Math.max(0,dailyOT-missed.reduce((a,b)=>a+b,0)/60);
}
function getPayrollLeaves(dateKey){
  const uid=fbUser&&fbUser.uid;
  const out=uid?(getLeaves(dateKey)||[]).filter(l=>l.uid===uid).map(l=>Object.assign({},l)):[];
  const legacyH=Math.max(0,+ALD[dateKey]||0);
  const hasAnnual=out.some(l=>{const lt=getLT(l.leaveType);return isRegularLeave(l)&&(_leaveId(lt)==="annual"||_leaveName(lt).indexOf("特休")>=0)});
  if(legacyH>0&&!hasAnnual)out.push({uid:uid||"",leaveType:"annual",hours:legacyH,_legacy:true});
  return out;
}

// ═══ 班別覆寫（調班）═══
// 排班是公式算出來的，調班＝針對特定某天「覆寫」成別的班別，不影響其他天
// 格式：{ "2026-06-15":"晚", "2026-06-20":"休" }，值為 早/中/晚/休
let SHIFT_OV={};
try{SHIFT_OV=JSON.parse(localStorage.getItem("sb_shiftov"))||JSON.parse(gCk("sb_shiftov"))||{}}catch(e){SHIFT_OV={}}
function sShiftOv(){const d=JSON.stringify(SHIFT_OV);try{localStorage.setItem("sb_shiftov",d)}catch(e){}try{sCk("sb_shiftov",d,3650)}catch(e){}_scheduleCloudSave()}
// 設定/清除某天的調班
function setShiftOv(y,m,d,val){
  const k=ek(y,m,d);
  if(val===null||val===undefined||val===""){delete SHIFT_OV[k]}
  else{SHIFT_OV[k]=val}
  sShiftOv();
}
// 本機立即存（離線快取）+ 雲端同步（換機/清資料可復原）
function sSAL(){
  try{localStorage.setItem("sb_sal",JSON.stringify(SAL))}catch(e){}
  // 雲端：只寫到自己的 users 文件 sal 欄位
  if(fbUser){
    const uid=fbUser.uid,payload={sal:JSON.stringify(SAL)};
    return fsEnqueue(()=>fbDb.collection("users").doc(uid).set(payload,{merge:true}),"salSave").then(()=>true,e=>{console.log("salSave err",e);return false});
  }
}
// 登入後從雲端拉回薪資（雲端有就用雲端，並更新本機快取）
function cloudLoadSal(d){
  if(!d||!d.sal)return;
  try{
    const cloud=typeof d.sal==='string'?JSON.parse(d.sal):d.sal;
    if(cloud&&typeof cloud==='object'){
      SAL=Object.assign({},SAL_DEFAULT,cloud);
      const before=JSON.stringify(SAL);
      normalizeSal();
      try{localStorage.setItem("sb_sal",JSON.stringify(SAL))}catch(e){}
      // 薪資資料結構或公司核定值完成遷移後，立即回寫自己的雲端，避免換機後反覆套用舊資料。
      if(before!==JSON.stringify(SAL)&&fbUser){const uid=fbUser.uid;setTimeout(()=>{if(fbUser&&fbUser.uid===uid)sSAL()},0)}
    }
  }catch(e){console.log("cloudLoadSal err",e)}
}
let payrollReferenceState='idle';
let payrollReferenceRequest=0;
const privatePayrollMonth='2026-11';
let privatePayrollRead=null;
function privatePayrollOwner(){
  return Payroll.isReferenceOwner(fbUser);
}
function payrollUnlock(value){
  return /#payroll=(\d{4}-(?:0[1-9]|1[0-2]))\.([A-Za-z0-9_-]{43})$/.exec(String(value||'').trim());
}
function privatePayrollMissing(){
  return privatePayrollOwner()&&!Payroll.slip(SAL.monthly?.[privatePayrollMonth]?.slip).valid;
}
async function refreshPrivatePayroll(){
  if(!privatePayrollMissing()||_cloudLoading||payrollReferenceState==='loading')return;
  const uid=fbUser.uid,session=_authInitRequest;
  if(privatePayrollRead?.session===session)return privatePayrollRead.promise;
  const current=()=>session===_authInitRequest&&fbUser?.uid===uid&&privatePayrollMissing();
  const read={session};
  privatePayrollRead=read;
  read.promise=(async()=>{
    try{
      const doc=await fbDb.collection('users').doc(uid).get({source:'server'});
      if(!current()||!doc.exists)return;
      const data=doc.data().sal,cloud=typeof data==='string'?JSON.parse(data):data;
      const saved=cloud?.monthly?.[privatePayrollMonth];
      if(cloud?.referenceOwnerUid!==uid||!Payroll.slip(saved?.slip).valid)return;
      // Preserve roster edits made on this device while copying the owner's verified record.
      const record={...SAL.monthly[privatePayrollMonth],slip:saved.slip};
      for(const key of ['fixedSalary','deductionForecast','nightCalibration','hrAttendance','referenceSource']){
        if(saved[key]!==undefined)record[key]=saved[key];
      }
      SAL.monthly[privatePayrollMonth]=record;
      SAL.referenceOwnerUid=uid;
      try{localStorage.setItem('sb_sal',JSON.stringify(SAL))}catch(e){}
      render();
    }catch(e){/* Offline: keep the estimate and the private-link option available. */}
    finally{if(privatePayrollRead===read)privatePayrollRead=null}
  })();
  return read.promise;
}
async function loadPayrollReference(suppliedUnlock){
  const unlock=suppliedUnlock||payrollUnlock(typeof location==='undefined'?'':location.hash);
  const user=fbUser;
  if(!privatePayrollOwner()){
    if(unlock&&user)alert(lang==='zh'?'請用原本存放薪資單的已驗證帳號登入，再開啟此連結。':'Masuk dengan akun terverifikasi pemilik slip, lalu buka tautan lagi.');
    return;
  }
  // 薪資條只存在本人帳號的雲端資料裡。網站不放明文薪資檔；新的月份用加密檔＋私人連結匯入，匯入後即存進本人帳號。
  const REFERENCE_VERSION=353;
  if(!unlock){
    // 11 月起的夜點單價與健保費原本寫在公開的程式裡：雲端資料還原後，存進本人帳號一次。
    const moved=Payroll.moveTermsToAccount(SAL,user);
    if(moved){SAL=moved;await sSAL();}
    payrollReferenceState='ready';return;
  }
  const request=++payrollReferenceRequest;
  payrollReferenceState='loading';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
  try{
    const response=await fetch('./private-import/'+unlock[1]+'.enc?v=420',{signal:controller.signal,cache:'no-cache'});
    if(!response.ok)throw Error('Private reference unavailable');
    const bytes=new Uint8Array(await response.arrayBuffer());
    const secret=Uint8Array.from(atob(unlock[2].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
    const reference=JSON.parse(new TextDecoder().decode(plain));
    if(reference.month!==unlock[1]||!reference.sourceDetails?.periodOnly)throw Error('Private reference mismatch');
    if(request!==payrollReferenceRequest||!fbUser||fbUser.uid!==user.uid)return;
    SAL=Payroll.attachReference(SAL,reference);SAL.referenceOwnerUid=user.uid;SAL.referenceVersion=REFERENCE_VERSION;
    normalizeSal();const save=sSAL();
    if(await save===false)throw Error('Private reference sync failed');
    if(request!==payrollReferenceRequest||fbUser?.uid!==user.uid)return;
    if(!suppliedUnlock)history.replaceState(history.state,'',location.pathname+location.search);
    const [y,m]=unlock[1].split('-').map(Number);PAY_VIEW={y,m};setUiTab('pay');
    payrollReferenceState='ready';
  }catch(e){
    if(request===payrollReferenceRequest&&fbUser&&fbUser.uid===user.uid){
      payrollReferenceState='error';
      alert(lang==='zh'?'薪資單同步未完成。請檢查網路、確認本月沒有不同的薪資單，再重新開啟完整連結。':'Slip belum diimpor. Periksa jaringan dan slip yang sudah tersimpan, lalu buka kembali tautan lengkap.');
    }
  }
  finally{clearTimeout(timer);}
}
function payrollHistoryEstimates(beforeMonth){
  const out=[];
  for(const key of Object.keys(SAL.monthly||{}).filter(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&(!beforeMonth||k<beforeMonth)).sort().slice(-24)){
    const stored=SAL.monthly[key]||{},checked=Payroll.slip(stored.slip);
    if(!stored.slip&&!stored.reportedNet&&!stored.reportedGross)continue;
    const estimate=calcSalaryEst(Number(key.slice(0,4)),Number(key.slice(5)),{skipNightFit:true,skipNightCalibration:true});
    out.push({month:key,checked,estimate,legacy:!stored.slip});
  }
  return out;
}
function nightHistorySamples(records){
  const samples=[];
  for(const row of records){
    const est=row.estimate,record=row.checked;
    if(!record.valid||!est||est.dataPending)continue;
    // Matching totals alone cannot establish attendance. Every company attendance
    // field must be present; a missing field is not zero. Exclude legacy timing.
    const pairs=[['sickH',est.sickPayH],['personalH',est.personalPayH],['annualH',est.annualH],['disasterH',est.disasterH],['weekdayH',est.weekdayH],['holidayH',est.holidayH]];
    const complete=pairs.every(([k,v])=>record.data[k]!==null&&Math.abs(v-record.data[k])<.001)&&!est.legacyLeaveCount&&!est.notes.some(n=>['leaveOnOffDay','specialAttendance'].includes(n));
    samples.push({month:row.month,complete,amount:record.data.nightPay,days:est.days.filter(d=>d.shift==='晚').map(d=>({worked:d.worked,shiftHours:d.shiftHours}))});
  }
  return samples;
}
function automaticNightRule(beforeMonth){
  if(!fbUser||typeof payrollLeaveState==='undefined'||!payrollLeaveState.ownHistoryLoaded||payrollLeaveState.uid!==fbUser.uid)return null;
  return Payroll.validateNightRule(nightHistorySamples(payrollHistoryEstimates(beforeMonth)));
}
function salaryHistoryAudit(){
  const records=payrollHistoryEstimates();
  const canInfer=fbUser&&typeof payrollLeaveState!=='undefined'&&payrollLeaveState.ownHistoryLoaded&&payrollLeaveState.uid===fbUser.uid;
  const samples=canInfer?nightHistorySamples(records):[];
  for(const row of records){
    const fit=canInfer?Payroll.validateNightRule(samples.filter(s=>s.month<row.month)):null;
    // The displayed audit uses the same selector as the live forecast. Training
    // above always uses raw attendance, never a self-calibrated estimate.
    row.estimate=calcSalaryEst(Number(row.month.slice(0,4)),Number(row.month.slice(5)),{nightFit:fit});
  }
  return Payroll.historyAudit(records.map(r=>({month:r.month,slip:r.checked.valid?r.checked.data:null,errors:r.checked.errors,estimate:r.estimate,legacy:r.legacy})));
}
function sNotes(){const d=JSON.stringify(NOTES);try{localStorage.setItem("sb_notes",d)}catch(e){}try{sCk("sb_notes",d,3650)}catch(e){}_scheduleCloudSave()}
function alYear(y,m,d){return(m>12||(m===12&&d>=26))?y:y-1}
function alYearOf(date){return alYear(...String(date).split("-").map(Number))}
// 「重新起算」的時間也記在該年度的額度裡，會跟著帳號同步；只存在這支手機的舊紀錄仍然有效。
function alResetAt(y){return Math.max(+AL_RESET_TS[y]||0,+(AL[y]&&AL[y].resetAt)||0)}
// 重新起算以前登記的特休不再扣餘額（請假紀錄本身保留）。
function alCleared(l,date){const rst=alResetAt(alYearOf(date)),sec=l.ts&&l.ts.seconds||0;return !!(rst&&sec&&sec<Math.floor(rst/1000))}
function curALY(){return alYear(TY,TM,TD)}
function alYRange(ay){return`${ay}/12/26 ~ ${ay+1}/12/25`}
// 每個年度的額度各自獨立。沒設定就是沒設定：不從別的年度搬過來，否則換年會把舊額度當成新額度，
// 先填的明年度也會被當成今年度。
function getAL(y=curALY()){return AL[y]||{total:0,used:0}}
function setAL(total,used,y=curALY()){AL[y]=Object.assign({},AL[y],{total,used});sAL()}
// 存某一年度的總時數。restart＝把這個年度到目前為止的已用時數歸零（請假紀錄本身不動）。
function saveAnnual(y,total,restart){
  if(restart){
    const start=`${y}-12-26`,end=`${y+1}-12-25`;
    for(const k in ALD){if(k>=start&&k<=end)delete ALD[k]}
    AL_RESET_TS[y]=Date.now();AL[y]=Object.assign({},AL[y],{resetAt:AL_RESET_TS[y]});
    try{localStorage.setItem("sb_al_reset",JSON.stringify(AL_RESET_TS))}catch(e){}
  }
  setAL(total,0,y);
}
function sAL(){for(const y in AL_RESET_TS)if(AL[y]&&!(AL[y].resetAt>=AL_RESET_TS[y]))AL[y].resetAt=AL_RESET_TS[y];const a=JSON.stringify(AL),d=JSON.stringify(ALD);try{localStorage.setItem("sb_al2",a);localStorage.setItem("sb_ald",d)}catch(e){}try{sCk("sb_al2",a,3650);sCk("sb_ald",d,3650)}catch(e){}_scheduleCloudSave()}
function alUsed(ay=curALY()){const start=`${ay}-12-26`,end=`${ay+1}-12-25`;let s=0;for(let k in ALD){if(k>=start&&k<=end)s+=ALD[k]}return s}
function alRem(ay=curALY()){const a=getAL(ay);return Math.max(0,(a.total||0)-alUsed(ay))}
let DP=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();DP=e;render()});
function sCk(k,v,d){const e=new Date();e.setTime(e.getTime()+d*864e5);document.cookie=k+"="+encodeURIComponent(v)+";expires="+e.toUTCString()+";path=/;SameSite=Lax"}
function gCk(k){const m=document.cookie.match(new RegExp('(?:^|; )'+k+'=([^;]*)'));return m?decodeURIComponent(m[1]):null}
try{const c=JSON.parse(localStorage.getItem("sb_c"))||JSON.parse(gCk("sb_c"));if(c&&c.rt&&c.pos!==null&&c.pos!==undefined){S.rt=c.rt;S.pos=c.pos;if(c.unit)S.unit=c.unit;S.step="cal"}}catch(e){}
function sv(){const d=JSON.stringify({rt:S.rt,pos:S.pos,ep:true,unit:S.unit||""});try{localStorage.setItem("sb_c",d)}catch(e){}sCk("sb_c",d,3650);_scheduleCloudSave()}
function rot(){return S.rt?R[S.rt]:null}
function cyc(){return rot()?rot().c:[]}
function dim(y,m){return new Date(y,m,0).getDate()}
function fdw(y,m){return new Date(y,m-1,1).getDay()}
function gs(y,m,d){
  // 調班覆寫優先：使用者手動改過的某天，直接回傳覆寫值
  const ov=SHIFT_OV[ek(y,m,d)];
  if(ov)return ov;
  const c=cyc();if(!c.length||S.pos===null)return null;let p=(S.pos+dayOff(y,m,d))%c.length;if(p<0)p+=c.length;return c[p];
}
// 取得某天「公式原本」的班別（不看覆寫），用於調班 UI 顯示原班
function gsOrig(y,m,d){const c=cyc();if(!c.length||S.pos===null)return null;let p=(S.pos+dayOff(y,m,d))%c.length;if(p<0)p+=c.length;return c[p]}
function ek(y,m,d){return`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function hk(m,d){return`${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function gh(y,m,d){const h=getHOL(y,m,d);if(!h)return null;return h[lang]||null}
function en(id){return t(id)}
function calcOT(y,m,wd,sh){
  const dm=dim(y,m);let wdays=0,hwd=0;
  for(let d=1;d<=dm;d++){
    const dw=new Date(y,m-1,d).getDay();
    if(dw>=1&&dw<=5){wdays++;if(isTWOff(y,m,d))hwd++}
  }
  const rH=(wdays-hwd)*8,tH=wd*sh,dailyOT=Math.max(0,sh-8),uid=fbUser&&fbUser.uid;
  let actualOT=0;
  if(dailyOT>0){
    for(let d=1;d<=dm;d++){
      const shift=gs(y,m,d);if(!shift||shift==="休")continue;
      actualOT+=getActualOTForDay(ek(y,m,d),dailyOT,sh,uid);
    }
  }
  const oH=sh===12?actualOT:Math.max(0,tH-rH);
  return{tH,oH:Math.round(oH*10)/10,rH};
}
function calcPayPeriod(y,m){
  const range=getSalaryPeriodRange(y,m),sd=new Date(range.sd),ed=new Date(range.ed);
  const r=rot();
  if(!r)return{sd,ed,wd:0,tH:0,oH:0,rH:0,sh:12,leaveH:0,unworkedOT:0,otDeductTotal:0,typhoonH:0,typhoonOtDed:0,rawOH:0};
  const sh=r.h,dailyOT=Math.max(0,sh-8),uid=fbUser&&fbUser.uid;
  let wd=0,leaveH=0,actualOT=0,typhoonH=0;
  for(let dt=new Date(sd);dt<=ed;dt.setDate(dt.getDate()+1)){
    const cy=dt.getFullYear(),cm=dt.getMonth()+1,cd=dt.getDate(),key=ek(cy,cm,cd);
    const shift=gs(cy,cm,cd),isWork=!!(shift&&shift!=="休");
    if(isWork){
      wd++;
      const sum=summarizeRegularLeaveForDay(getPayrollLeaves(key),sh,uid);
      leaveH+=sum.totalHours;
      actualOT+=getActualOTForDay(key,dailyOT,sh,uid);
    }
    const tyHours=Math.max(0,+TYD[key]||0);
    if(tyHours&&isWork&&!(TYM[key]&&TYM[key].worked))typhoonH+=Math.min(tyHours,sh);
  }
  const tH=wd*sh;
  let wdays=0,hwd=0;
  for(let dt=new Date(sd);dt<=ed;dt.setDate(dt.getDate()+1)){
    const dw=dt.getDay(),cm=dt.getMonth()+1,cd=dt.getDate();
    if(dw>=1&&dw<=5)wdays++;
    if(dw>=1&&dw<=5&&isTWOff(dt.getFullYear(),cm,cd))hwd++;
  }
  const rH=(wdays-hwd)*8;
  const rawOH=sh===12?wd*dailyOT:Math.max(0,wd*sh-rH);
  const oH=sh===12?Math.max(0,Math.round(actualOT*10)/10):rawOH;
  const unworkedOT=Math.max(0,Math.round((rawOH-oH)*10)/10);
  return{sd,ed,wd,tH,oH,rH,sh,leaveH:Math.round(leaveH*100)/100,unworkedOT,otDeductTotal:unworkedOT,typhoonH,typhoonOtDed:0,rawOH};
}
function payCardHtml(y,m){
  const pp=calcPayPeriod(y,m);
  if(!pp||!rot())return"";
  const isZh=lang==="zh";
  const pLabel=`${salaryDateLabel(pp.sd)} – ${salaryDateLabel(pp.ed)}`;
  const pay5d=getPayDay(y,m,5),pay20d=getPayDay(y,m,20);
  const pay5=isZh?`${m}/${pay5d} 發薪`:`${m}/${pay5d} Gaji`;
  const pay20=isZh?`${m}/${pay20d} 績效獎金`:`${m}/${pay20d} Bonus`;
  return`<div class="pay-card fi">
    <div class="pay-header"><div class="pay-title">${isZh?"💳 薪資計算":"💳 Perhitungan Gaji"}</div><div class="pay-period">${pLabel}</div></div>
    <div class="pay-grid">
      <div class="pay-stat"><div class="pay-stat-val">${pp.wd}</div><div class="pay-stat-lbl">${isZh?"出勤日":"Hari Kerja"}</div></div>
      <div class="pay-stat"><div class="pay-stat-val">${pp.tH}h</div><div class="pay-stat-lbl">${isZh?"總工時":"Total Jam"}</div></div>
      <div class="pay-stat"><div class="pay-stat-val ot-val">${pp.oH}h</div><div class="pay-stat-lbl">${isZh?"加班":"Lembur"}${pp.unworkedOT?`<br><span style="color:var(--red);font-size:8px">-${pp.unworkedOT}h ${isZh?"未出勤":"tidak dikerjakan"}</span>`:""}${pp.typhoonOtDed?`<br><span style="color:#0288d1;font-size:8px">🌀 -${pp.typhoonOtDed}h ${isZh?"颱風":"topan"}</span>`:""}</div></div>
    </div>
    <div class="pay-dates">
      <div class="pay-date-item"><span class="pay-date-icon">💰</span><span>${pay5}</span></div>
      <div class="pay-date-item"><span class="pay-date-icon">🏆</span><span>${pay20}</span></div>
    </div>
  </div>`;
}

// ═══════════════════════════════════════════════════════════════
// 薪資預估計算（用 SAL 設定 + calcPayPeriod 資料）
// 公式：固定應領、加班、請假可使用各自的月薪基數 ÷ 240
//       12h 班每天加班 4h：前 2h ×1.33340、後 2h ×1.66670
//       新版依完整請假時段扣除未做加班；舊月份保留既有紀錄的計薪結果
//       整班加班依歷月薪資比對分位取整，合計再取整至元；公司薪資條的免稅／應稅分項僅供核對，不回寫總額
//       夜點費按當日生效規則計班次或實際夜間工時；提案與其他加項按薪資月保存
// ═══════════════════════════════════════════════════════════════
function calcSalaryEst(y,m,options={}){
  if(!SAL.enabled||!SAL.base)return null;
  const pp=calcPayPeriod(y,m);if(!pp||!rot())return null;
  const period=getSalPeriod(y,m),n=Payroll.number;
  const revision=Payroll.forecastRevision(SAL,salPeriodKey(y,m),fbUser);
  const monthSalary=Payroll.monthSalary(SAL,salPeriodKey(y,m),revision),baseSum=monthSalary.baseSum,monthRule=Payroll.ruleAt(SAL,salPeriodKey(y,m)+'-25');
  const hourly=Payroll.hourlyWage(baseSum),otHourly=Payroll.hourlyWage(monthRule.otWageBase||baseSum);
  const leaveHourly=Payroll.hourlyWage(monthRule.leaveWageBase||baseSum);
  const sh=rot().h,dailyOT=Math.max(0,sh-8),uid=fbUser&&fbUser.uid,notes=[],days=[];
  let annualH=0,disasterH=0,disasterAbsentH=0,legacyLeaveCount=0,disasterWorkedH=0,disasterPayRaw=0,disasterDedRaw=0,disasterOtCut=0,disasterAutoCount=0,disasterPaidRaw=0,disasterPaidOtH=0;
  let sickH=0,personalH=0,autoFront=0,autoBack=0,holidayH=0,holidayRaw=0,ordinaryRaw=0;
  const fullShiftUnit=sh===12?Payroll.fullShiftOtCents(SAL,salPeriodKey(y,m),otHourly,monthRule):null;
  let usedFullShiftUnit=false;
  const historicalFit=Object.prototype.hasOwnProperty.call(options,'nightFit')?options.nightFit:!options.skipNightFit?automaticNightRule(salPeriodKey(y,m)):null;
  const calibration=Object.prototype.hasOwnProperty.call(options,'nightCalibration')?options.nightCalibration:
    options.skipNightCalibration?null:Payroll.automaticNightCalibration(SAL,salPeriodKey(y,m),revision);
  const nightCalibration=calibration&&calibration.shiftHours===sh?calibration:null;
  // A more recent statement with observed night units supersedes an older fit.
  const nightFit=nightCalibration&&historicalFit?.validatedMonth<nightCalibration.sourceMonth?null:historicalFit;
  const monthAuto=monthRule.nightMode!=='hour'&&['auto','unconfirmed'].includes(monthRule.nightPolicy);
  const monthNightRule=monthAuto?(nightFit||nightCalibration):null;
  const nightPolicy=monthNightRule?monthNightRule.policy:(['attendance','prorated','full'].includes(monthRule.nightPolicy)?monthRule.nightPolicy:'prorated');
  const nightRate=monthNightRule?monthNightRule.rate:(n(monthRule.night)||0);
  let nightCalibrationUsed=false;
  let nightAutoCount=0,nightRaw=0,nightHours=0,partialNightCount=0,nightScheduledCount=0,workedDays=0,workedHours=0;
  for(let dt=new Date(pp.sd);dt<=pp.ed;dt.setDate(dt.getDate()+1)){
    const cy=dt.getFullYear(),cm=dt.getMonth()+1,cd=dt.getDate(),key=ek(cy,cm,cd);
    const shift=gs(cy,cm,cd),isWork=!!(shift&&shift!=="休"),o=period.days[key]||{};
    const daySalary=Payroll.salaryAt(SAL,key),dayRule=Payroll.ruleAt(SAL,key);
    const dayOtHourly=Payroll.hourlyWage(dayRule.otWageBase||daySalary.baseSum);
    const dayLeaveHourly=Payroll.hourlyWage(dayRule.leaveWageBase||daySalary.baseSum);
    const weekly=dayRule.dayRuleMode==='weekly'&&Array.isArray(dayRule.weeklyDayKinds)?dayRule.weeklyDayKinds[dt.getDay()]:'work';
    const kind=['work','rest','holiday'].includes(o.kind)?o.kind:(['rest','holiday'].includes(weekly)?weekly:'work');
    const leaves=options.leaveOverrides&&Object.prototype.hasOwnProperty.call(options.leaveOverrides,key)?options.leaveOverrides[key]:getPayrollLeaves(key),sum=summarizeRegularLeaveForDay(leaves,sh,uid);
    if(isWork)for(const entry of sum.entries){const type=getLT(entry.leave.leaveType)||{id:entry.leave.leaveType};if(_leaveId(type)==='annual'||_leaveName(type).includes('特休'))annualH+=entry.hours;if(!hasPreciseLeaveTime(entry.leave))legacyLeaveCount++;}
    let daySickH=0,dayPersonalH=0,legacyWageH=0;
    // Wage hours and attendance are different quantities. Old records explicitly
    // stored 10/12 payable leave hours; do not silently truncate those to eight.
    if(isWork&&kind==='work'){
      let extraBudget=Math.max(0,sh-Math.min(8,sh));
      for(const e of sum.entries){
        const lt=getLT(e.leave.leaveType)||{id:e.leave.leaveType},id=_leaveId(lt),nm=_leaveName(lt);
        const legacy=(!hasPreciseLeaveTime(e.leave)&&(+e.leave.schemaVersion||1)<3)?Math.min(extraBudget,Math.max(0,(+e.leave.hours||0)-Math.min(8,sh))):0;
        extraBudget-=legacy;legacyWageH+=legacy;
        if(id==='sick'||nm.indexOf('病假')>=0)daySickH+=e.hours+legacy;
        else if(id==='personal'||nm.indexOf('事假')>=0)dayPersonalH+=e.hours+legacy;
      }
      sickH+=daySickH;personalH+=dayPersonalH;
    }
    if(!isWork&&leaves.some(l=>['sick','personal'].includes(_leaveId(getLT(l.leaveType)||{id:l.leaveType}))))notes.push('leaveOnOffDay');
    let normalOT=isWork?getActualOTForDay(key,dailyOT,sh,uid,leaves):0;
    const tyMeta=TYM[key]||{},tyHours=isWork?Math.min(sh,Math.max(0,+TYD[key]||0)):0;
    // 停班日仍出勤：不列天災假，出勤時段依要點第 7 點另計加給；否則依公司政策給薪。
    const disasterHours=tyMeta.worked?0:tyHours;
    // 公司薪資條的「天災假時數」只列給薪的正常工時（2026-10：12h 班列 8h）；未出勤總時數另記供畫面說明。
    disasterAbsentH+=disasterHours;
    disasterH+=dayRule.disasterPolicy==='paid'?disasterHours:Math.min(disasterHours,Math.min(8,sh));if(disasterHours&&tyMeta.auto)disasterAutoCount++;
    if(disasterHours>0){
      if(dayRule.disasterPolicy==='normalOnly'||dayRule.disasterPolicy==='unpaid'){
        const cut=Math.min(normalOT,Math.max(0,disasterHours-Math.min(8,sh)));normalOT-=cut;disasterOtCut+=cut;
      }
      if(dayRule.disasterPolicy==='unpaid')disasterDedRaw+=Math.min(8,disasterHours)*dayLeaveHourly;
      else{
        // 照給金額（資訊列）：正常工時按固定時薪，排定加班按當日倍率；已包含在本薪與平日加班費內，不重複相加。
        const regH=Math.min(8,disasterHours),otH=dayRule.disasterPolicy==='paid'?Math.min(normalOT,Math.max(0,disasterHours-8)):0;
        const front=Math.min(2,otH),back=Math.max(0,otH-2);
        disasterPaidRaw+=regH*Payroll.hourlyWage(daySalary.baseSum)+front*dayOtHourly*dayRule.otTier1Rate+back*dayOtHourly*dayRule.otTier2Rate;disasterPaidOtH+=otH;
      }
    }
    const paidHours=isWork?Math.max(0,Math.min(8,sh)-sum.totalHours)+normalOT:0;
    if(tyMeta.worked&&tyHours>0){
      const attended=Math.min(tyHours,paidHours);disasterWorkedH+=attended;
      if(dayRule.disasterWorkRate>0)disasterPayRaw+=attended*dayOtHourly*dayRule.disasterWorkRate;
    }
    // Paid disaster leave is not physical night attendance. Keep its paid OT;
    // do not count an absent night as an attended night shift.
    const autoWorked=Math.max(0,paidHours-disasterHours);
    const manualWorked=kind!=='work'?n(o.workedHours):null;
    // A saved special-day total must never create attendance during leave.
    // With no special-day clock range, cap it at the remaining scheduled hours.
    const worked=manualWorked===null?autoWorked:Math.max(0,Math.min(12,manualWorked,isWork?autoWorked:12));
    if(isWork&&manualWorked>0&&manualWorked<sh&&autoWorked>0&&autoWorked<sh)notes.push('specialAttendance');
    // 停班日出勤：班別落在全日停班日的時段按休息日倍率列假日加班（含前一晚跨夜進停班日的晚班）。
    // 公司明訂加給倍率（disasterWorkRate>0）時沿用該設定；部分停班（時段不明）不猜。
    let pay=Payroll.dailyOT(kind,worked,normalOT,dayOtHourly,dayRule.otTier1Rate,dayRule.otTier2Rate),suspendedWorkH=0;
    if(isWork&&kind==='work'&&worked>0&&!(dayRule.disasterWorkRate>0)){
      const nd=new Date(cy,cm-1,cd+1),nextKey=ek(nd.getFullYear(),nd.getMonth()+1,nd.getDate()),nextMeta=TYM[nextKey]||{};
      // 停班起點：官方公告（含當日沒排班時只記錄的 stopOnly）用公告的起始時刻；手動標記且時數涵蓋整班視為全日；
      // 其餘（手動標記部分時數）時段不明，回傳 NaN 交由下方列待確認。
      const stopFrom=(k,meta)=>{
        if(meta.dismissed)return null;
        if(meta.src==='dgpa')return (Number.isFinite(+meta.fromHour)&&meta.fromHour!==null?+meta.fromHour:0)*60;
        if(+TYD[k]>0)return +TYD[k]>=sh-1e-7?0:NaN;
        return null;
      };
      const from0=tyMeta.worked?stopFrom(key,tyMeta):null,from1=stopFrom(nextKey,nextMeta);
      const unknownWindow=Number.isNaN(from0)||Number.isNaN(from1);
      const inside=Payroll.suspensionHours(getShiftWorkRule(cy,cm,cd).startMinute,sh,day=>{const f=day===0?from0:day===1?from1:null;return Number.isNaN(f)?null:f;});
      if(unknownWindow&&worked>0)notes.push('disasterCrossPartial');
      if(inside>0){
        if(worked>=sh-1e-7&&!sum.totalHours){
          pay=Payroll.suspensionWorkPay(worked,inside,normalOT,dayOtHourly,dayRule.otTier1Rate,dayRule.otTier2Rate);suspendedWorkH=pay.suspendedH;notes.push('disasterRestRate');
        }else notes.push('disasterCrossPartial');
      }
    }
    autoFront+=pay.front;autoBack+=pay.back;holidayH+=pay.holidayH;holidayRaw+=pay.holiday;
    const fullBlock=fullShiftUnit!==null&&pay.weekdayH===4&&dayOtHourly===otHourly&&
      dayRule.otTier1Rate===monthRule.otTier1Rate&&dayRule.otTier2Rate===monthRule.otTier2Rate&&dayRule.payRounding==='nearest';
    const ordinaryPay=fullBlock?fullShiftUnit:pay.ordinary;
    ordinaryRaw+=ordinaryPay;
    if(fullBlock)usedFullShiftUnit=true;
    if(worked>0){workedDays++;workedHours+=worked;}
    const dayAuto=dayRule.nightMode!=='hour'&&['auto','unconfirmed'].includes(dayRule.nightPolicy);
    const fitted=dayAuto&&nightFit;
    const calibrated=dayAuto&&!fitted&&nightCalibration&&(nightCalibration.source==='dated-rate'||nightCalibration.version===2||key>=nightCalibration.baseline.periodStart);
    const autoRule=fitted||(calibrated?nightCalibration:null);
    const nightRule={...dayRule,night:autoRule?autoRule.rate:dayRule.night,
      nightPolicy:autoRule?autoRule.policy:['attendance','prorated','full'].includes(dayRule.nightPolicy)?dayRule.nightPolicy:'prorated'};
    const shiftRule=getShiftWorkRule(cy,cm,cd),ownLeaves=leaves.filter(l=>!uid||l.uid===uid);
    const workRanges=Payroll.attendanceRanges(sh,ownLeaves,worked);
    const night=Payroll.nightAllowance({shift,shiftHours:sh,worked,startMinute:shiftRule.startMinute,workRanges},nightRule);
    const nightUnits=night.units,nightUnknown=night.unknown;
    if(shift==='晚'||night.scheduledHours>0){
      nightScheduledCount++;
      if(worked>0&&worked<sh-1e-7)partialNightCount++;
      nightAutoCount+=nightUnits;
      nightRaw+=night.amount;nightHours+=night.hours;
      if(calibrated&&night.scheduledHours>0){nightCalibrationUsed=true;notes.push('nightCalibratedEstimate');}
      if(nightUnknown)notes.push('nightAttendanceUnknown');
      if(nightUnits>0){
        if(!(nightRule.night>0)&&dayRule.nightRateSource!=='configured')notes.push('nightRate');
        else if(!autoRule&&((night.basis==='shift'&&['auto','unconfirmed'].includes(dayRule.nightPolicy))||['legacy-unverified','unconfirmed'].includes(dayRule.nightRateSource)))notes.push('nightEstimate');
      }
    }
    days.push({key,shift,kind,worked,shiftHours:sh,dayOtHourly,dayLeaveHourly,sickRate:dayRule.sickRate,personalRate:dayRule.personalRate,disasterHours,normalOT:pay.weekdayH,holidayH:pay.holidayH,
      ordinaryPay,nightUnits,nightUnknown,nightHours:night.hours,nightAmount:night.amount,nightRate:nightRule.night,nightBasis:night.basis,
      nightSource:fitted?'history-matched':calibrated?'payslip-calibrated':dayRule.nightRateSource,daySickH,dayPersonalH,legacyWageH,sickOrLeaveH:sum.totalHours,
      disasterWorked:!!(tyMeta.worked&&tyHours>0)||suspendedWorkH>0,suspendedWorkH,disasterAuto:!!tyMeta.auto,disasterText:tyMeta.text||''});
  }
  const autoOtH=autoFront+autoBack;
  // Always recalculate from daily attendance. Monthly totals / imported hours
  // are audit records, never inputs that freeze a forecast after schedule edits.
  const totalFront=autoFront,totalBack=autoBack;
  const weekdayH=totalFront+totalBack,otH=weekdayH+holidayH;
  const rawOtPay=ordinaryRaw;
  if(usedFullShiftUnit)notes.push('fullShiftCentEstimate');
  const otPay=Math.max(0,Payroll.roundPay(rawOtPay,monthRule.payRounding)),holidayPay=Math.max(0,Payroll.roundPay(holidayRaw,monthRule.payRounding));
  // Tax-exempt and taxable amounts cannot be inferred by prorating a monthly hour limit.
  const otTaxFree=null,otTaxable=null;
  const nightCount=nightAutoCount;
  const nightAutoPay=Payroll.roundPay(nightRaw,'nearest');
  const nightPay=nightAutoPay;
  const sickPayH=sickH,personalPayH=personalH;
  const {sickDed,personalDed,leaveDed}=Payroll.monthlyLeaveDeductions(days);
  const proposal=n(period.proposal)||0,otherIncome=n(period.otherIncome)||0;
  const pensionWage=n(monthRule.laborPensionWage)||0,pensionSelfRate=n(monthRule.laborPensionSelfRate)||0,pensionEmployerRate=n(monthRule.laborPensionEmployerRate)===null?6:n(monthRule.laborPensionEmployerRate);
  const laborPensionSelf=Math.round(pensionWage*pensionSelfRate/100),laborPensionEmployer=Math.round(pensionWage*pensionEmployerRate/100);
  const fixedDed=monthSalary.fixedDed;
  const disasterPay=Math.max(0,Payroll.roundPay(disasterPayRaw,monthRule.payRounding)),disasterDed=Math.round(disasterDedRaw+1e-8),disasterPaid=Math.round(disasterPaidRaw+1e-8);
  if(disasterH>0)notes.push(monthRule.disasterPolicy==='unpaid'?'disasterUnpaid':monthRule.disasterPolicy==='normalOnly'?'disasterNormalOnly':'disasterPaid');
  if(disasterAutoCount>0)notes.push('disasterAuto');
  const income=Math.round(baseSum+proposal+otherIncome+otPay+holidayPay+nightPay+disasterPay),deduction=Math.round(fixedDed+leaveDed+laborPensionSelf+disasterDed),net=income-deduction;
  const official=period.slip||{otTaxFree:period.reportedTaxFree||null,otTaxable:period.reportedTaxable||null,leaveDed:period.reportedLeaveDed||null,
    income:period.reportedGross||null,deduction:period.reportedDeduction||null,net:period.reportedNet||null,
    sickH:period.officialSickH||null,annualH:period.officialAnnualH||null,disasterH:period.officialDisasterH||null};
  if(n(official.sickH)!==null&&Math.abs(sickPayH-n(official.sickH))>.001)notes.push('sickHoursMismatch');
  if(n(official.holidayH)>0&&Math.abs(holidayH-n(official.holidayH))>.001)notes.push('holidayHoursMismatch');
  if(n(official.weekdayH)!==null&&Math.abs(weekdayH-n(official.weekdayH))>.001)notes.push('weekdayHoursMismatch');
  if(n(official.nightPay)!==null&&nightPay!==n(official.nightPay))notes.push('nightAmountMismatch');
  if(typeof payrollLeaveState!=='undefined'&&uid){
    const months=salaryCalendarMonths(pp.sd,pp.ed);
    if(payrollLeaveState.uid!==uid||payrollLeaveState.loading||payrollLeaveState.error||(!payrollLeaveState.ownHistoryLoaded&&months.some(k=>!payrollLeaveState.months.includes(k))))notes.push('leaveNotReady');
  }
  const est={liveForecast:Payroll.isReferenceOwner(fbUser),hrAttendance:period.hrAttendance,annualH,disasterH,disasterAbsentH,disasterWorkedH,disasterPay,disasterDed,disasterPaid,disasterPaidOtH,disasterOtCut,disasterPolicy:monthRule.disasterPolicy,disasterAutoCount,legacyLeaveCount,hourly,otHourly,leaveHourly,baseSum,proposal,otherIncome,nightCount,sickH,personalH,sickPayH,personalPayH,
    fullShiftUnit:usedFullShiftUnit?fullShiftUnit:null,healthIns:monthSalary.healthIns,healthInsSourceMonth:monthSalary.healthInsSourceMonth,
    otH,weekdayH,holidayH,autoOtH,otPay,holidayPay,rawOtPay,otTaxFree,otTaxable,nightPay,nightAutoPay,sickDed,personalDed,leaveDed,
    pensionWage,pensionSelfRate,pensionEmployerRate,laborPensionSelf,laborPensionEmployer,income,deduction,fixedDed,net,totalFront,totalBack,
    nightAutoCount,nightScheduledCount,partialNightCount,nightRate,nightPolicy,nightMode:monthRule.nightMode,nightHours,nightFit,
    nightCalibration:nightCalibrationUsed?nightCalibration:null,sickRate:monthRule.sickRate,workedDays,workedHours,days,notes,incomplete:notes.length>0,
    nightTotalOverridden:false,otHoursOverridden:false,taxSplitReported:false,
    officialAnnualH:official.annualH,officialSickH:official.sickH,officialDisasterH:official.disasterH,reportedLeaveDed:official.leaveDed,periodKey:salPeriodKey(y,m)};
  est.notes=Array.from(new Set(notes));est.incomplete=est.notes.length>0;
  est.missingComponents=est.notes.includes('nightRate');
  est.dataPending=est.notes.includes('leaveNotReady');
  const check=Payroll.reconcile(est,official);est.reconciliation=check;est.official=check.data;est.hasSlip=check.valid;est.verified=check.matched;
  est.reportedGross=check.data.income;est.reportedDeduction=check.data.deduction;est.reportedNet=check.data.net;
  est.grossDelta=check.deltas.income;est.deductionDelta=check.deltas.deduction;est.verificationDelta=check.deltas.net;
  return est;
}
function salaryEstHtml(y,m){return uiSalaryDashboardHtml(y,m)}

// ═══════════════════════════════════════════════════════════════
// 薪資設定 Modal
// ═══════════════════════════════════════════════════════════════
function salaryFieldLabels(){
  return lang==='zh'?{
    baseSum:'固定應領合計',proposal:'提案獎金',otherIncome:'其他加項',otPay:'平日加班費合計',otTaxFree:'免稅加班費',otTaxable:'應稅加班費',holidayPay:'假日加班費',nightPay:'夜點費',fixedDed:'固定扣款合計',leaveDed:'請假扣款',laborPensionSelf:'勞退自提',income:'應領合計',deduction:'應扣合計',net:'實領',weekdayH:'平日給薪時數',holidayH:'假日給薪時數',sickH:'病假時數',personalH:'事假時數',annualH:'特休時數',disasterH:'天災假時數',generalH:'一般加班（原表欄位）',disasterPay:'天災出勤加給',disasterDed:'天災假扣款'
  }:{baseSum:'Pendapatan tetap',proposal:'Bonus proposal',otherIncome:'Pendapatan lain',otPay:'Lembur hari kerja',otTaxFree:'Lembur bebas pajak',otTaxable:'Lembur kena pajak',holidayPay:'Lembur hari libur',nightPay:'Tunjangan malam',fixedDed:'Potongan tetap',leaveDed:'Potongan cuti',laborPensionSelf:'Pensiun sendiri',income:'Total pendapatan',deduction:'Total potongan',net:'Bersih',weekdayH:'Jam bayar hari kerja',holidayH:'Jam bayar libur',sickH:'Jam sakit',personalH:'Jam izin',annualH:'Jam cuti tahunan',disasterH:'Jam bencana',generalH:'Lembur umum (kolom slip)',disasterPay:'Tambahan kerja bencana',disasterDed:'Potongan cuti bencana'};
}
function salaryNoteText(code){
  const labels={
    fullShiftCentEstimate:['完整 4 小時的平日加班先算到分，月底再取整至元。此方式與過往薪資單相符；零星加班依實際時數分段計算。','Blok lembur penuh 4 jam dibulatkan ke sen sebelum total bulanan dibulatkan ke dolar, sesuai slip terdahulu. Blok parsial mengikuti jam per tingkat.'],
    nightRate:['既有資料缺少夜點單價，暫列已知金額小計。','Tarif malam belum tersedia; jumlah belum lengkap.'],
    nightEstimate:['夜點暫依既有單價與出勤比例估算；歷月資料尚不足以確認公司給付方式。','Tunjangan malam sementara memakai tarif tersimpan dan proporsi kehadiran.'],
    nightCalibratedEstimate:['夜點已依薪資單與原出勤基準自動校準，按目前班表與請假重算；部分出勤暫依比例估算，公司完整制度仍待確認。','Tarif malam dikalibrasi otomatis dari slip dan kehadiran asal. Jadwal dan cuti dihitung ulang; shift parsial memakai proporsi sementara.'],
    nightAmountMismatch:['夜點計算與本期公司實付不同；需核對公司單價、給付時段、考勤區間或補發項目。','Tunjangan malam berbeda dari slip; periksa tarif, rentang waktu, periode kehadiran atau pembayaran tambahan.'],
    nightAttendanceUnknown:['部分夜間出勤只有總時數，缺少實際時段；夜點時數仍為比例估算。','Kehadiran malam hanya memiliki total jam; waktu tepat belum tersedia.'],
    partialNight:['部分晚班的給付規則未設定；選定一次後，系統會按出勤自動計算。','Atur sekali aturan shift malam parsial untuk hitungan otomatis.'],
    legacyNightRate:['夜點單價已恢復為先前設定的 489 元；這不是已核實的公司單價，請在規則設定確認。','Tarif lama 489 dipulihkan; konfirmasikan tarif perusahaan pada pengaturan.'],
    unconfirmedNightRate:['夜點單價尚未確認，目前以填入單價試算。','Tarif malam belum dikonfirmasi; sementara memakai tarif yang diisi.'],
    dayRules:['平日／假日給薪分類尚未確認，目前暫依排班作平日試算。請設定一次公司分類規則。','Jenis hari kerja/libur belum dikonfirmasi. Atur sekali aturan perusahaan.'],
    leaveOnOffDay:['有請假紀錄落在目前班表的休假日，請在逐日明細核對調班。','Ada cuti pada hari istirahat; periksa perubahan jadwal.'],
    specialAttendance:['特殊出勤僅有手動總時數，已限制為扣假後可出勤時數；部分請假與特殊出勤的重疊時段仍需核對。','Jam kerja khusus dibatasi oleh sisa kehadiran; periksa tumpang tindih cuti karena waktu kerja khusus belum lengkap.'],
    sickHoursMismatch:['病假紀錄與既有核對資料不同；系統仍按目前紀錄自動計算。','Jam sakit berbeda dari catatan pembanding; tetap dihitung otomatis.'],
    holidayHoursMismatch:['假日給薪時數與既有核對資料不同，需核對出勤類別與紀錄。','Jam libur berbeda dari catatan pembanding.'],
    weekdayHoursMismatch:['平日給薪時數與既有核對資料不同，需核對每日出勤。','Jam kerja berbeda dari catatan pembanding.'],
    disasterPaid:['天災假（颱風停班）依勞動部「天然災害…工資給付要點」第 7 點及公司薪資條慣例，本薪與排定加班照給、不列請假扣款；逐日明細可見時數。','Cuti bencana dibayar penuh sesuai pedoman MOL dan slip perusahaan.'],
    disasterNormalOnly:['天災假依 2026/10 公司薪資條：停班只給正常 8h（列天災假），排定加班不計加班費。','Cuti bencana: hanya jam normal dibayar; lembur terjadwal tidak dihitung.'],
    disasterUnpaid:['天災假依設定不給薪，正常工時已列為天災假扣款；請確認是否符合公司規定。','Cuti bencana diatur tanpa gaji; periksa aturan perusahaan.'],
    disasterAuto:['有天災假是依行政院人事總處停班公告自動建立；若當天實際出勤，請在該日點「停班日仍出勤」。','Cuti bencana dibuat otomatis dari pengumuman DGPA; tandai "tetap masuk" jika Anda bekerja.'],
    disasterRestRate:['停班日出勤的時段（含前一晚跨夜進停班日的晚班）依 2026/10 薪資條按休息日倍率列假日加班：前 2h×1.3334、之後×1.6667。','Jam kerja pada hari libur bencana dihitung dengan tarif hari istirahat.'],
    disasterCrossPartial:['有班別落在停班日，但當班未全程出勤或停班時段不明（手動標記部分時數），停班時段的加給暫按平日計；請確認出勤或把颱風假時數改為整班。','Shift pada hari libur bencana tidak penuh; dihitung sebagai hari biasa.'],
    disasterWorkRate:['停班日仍出勤的加給倍率尚未設定（要點第 7 點「宜加給工資」，金額由公司決定）；目前未計入加給。','Tarif tambahan kerja saat libur bencana belum diatur; belum dihitung.'],
    leaveNotReady:['正在同步本計薪期的請假資料，完成後會自動重算。若持續未完成，請重新連線。','Menyinkronkan cuti; dihitung ulang setelah selesai. Sambungkan kembali jika belum selesai.']
  };return (labels[code]||[code,code])[lang==='zh'?0:1];
}
function salaryHistoryHtml(){
  const zh=lang==='zh',audit=salaryHistoryAudit();
  if(!audit.total)return '';
  const labels=salaryFieldLabels();
  return `<details class="payroll-history"><summary><span>${zh?'歷月計算核對':'Audit riwayat gaji'}<small>${audit.valid} ${zh?'份完整薪資條':'slip lengkap'} · ${audit.matched} ${zh?'期分項一致':'periode cocok'}</small></span>${uiIcon('chevron',16)}</summary><div class="payroll-history-body"><p>${zh?'每期依當時薪資與目前保存的逐日紀錄重新計算。實領相同仍需各分項相同，才列為一致。':'Dihitung ulang dari upah bertanggal dan catatan harian; semua komponen harus cocok.'}</p>${audit.rows.map(r=>`<div class="history-month"><header><b>${r.month}</b><span>${!r.valid?(zh?'記錄不完整':'Belum lengkap'):r.pending?(zh?'請假資料同步中':'Cuti dimuat'):r.matched?(zh?'分項一致':'Komponen cocok'):r.differences.length||r.hourMismatches.length?(zh?'有差額':'Ada selisih'):(zh?'規則待核對':'Aturan perlu diperiksa')}</span></header>${r.valid&&!r.pending?`<div class="history-amounts"><span>${zh?'公司':'Slip'} <b>${studioMoney(r.actual)}</b></span><span>${zh?'班表':'Jadwal'} <b>${studioMoney(r.estimate)}</b></span></div>${r.differences.length?`<ul>${r.differences.map(d=>`<li>${labels[d.key]} <b>${d.delta>0?'+':'−'}${studioMoney(Math.abs(d.delta))}</b></li>`).join('')}</ul>`:''}${r.hourMismatches.length?`<p class="history-gap">${zh?'時數不符：':'Jam berbeda: '}${r.hourMismatches.map(k=>labels[k]).join('、')}</p>`:''}`:''}</div>`).join('')}<p class="history-method">${zh?'夜點自動推算至少需要 3 期出勤完整、時數吻合的資料；以最末一期獨立驗證，且只用該薪資期之前的紀錄。資料不足時保留估算，不拿公司實領回填公式。':'Tarif malam memerlukan 3 periode kehadiran lengkap dan cocok; periode terakhir untuk validasi. Slip tidak menggantikan perhitungan.'}</p></div></details>`;
}
function salaryDaysForm(y,m){
  const p=getSalPeriod(y,m),pp=calcPayPeriod(y,m);if(!pp)return'';
  const zh=lang==='zh',out=[];
  for(let d=new Date(pp.sd);d<=pp.ed;d.setDate(d.getDate()+1)){
    const key=ek(d.getFullYear(),d.getMonth()+1,d.getDate()),o=p.days[key]||{},shift=gs(d.getFullYear(),d.getMonth()+1,d.getDate());
    const kind=['work','rest','holiday'].includes(o.kind)?o.kind:'auto';
    out.push(`<div class="payroll-day"><strong>${key.slice(5).replace('-','/')} · ${esc(shift||'—')}</strong><label>${zh?'計薪類別':'Jenis hari'}<select id="sal_kind_${key}" onchange="document.getElementById('sal_worked_${key}').disabled=['auto','work'].includes(this.value)">${[['auto',zh?'自動依固定規則':'Aturan otomatis'],['work',zh?'平日（本日例外）':'Biasa (pengecualian)'],['rest',zh?'休息日出勤':'Hari istirahat'],['holiday',zh?'有薪休假日出勤':'Libur berbayar']].map(([v,l])=>`<option value="${v}"${kind===v?' selected':''}>${l}</option>`).join('')}</select></label><label>${zh?'特殊出勤 h':'Jam kerja khusus'}<input id="sal_worked_${key}" type="number" min="0" max="12" step="0.5" inputmode="decimal" value="${Payroll.number(o.workedHours)===null?'':o.workedHours}" placeholder="${zh?'自動依班表扣除請假':'Otomatis dari jadwal'}"${['auto','work'].includes(kind)?' disabled':''}></label></div>`);
  }return out.join('');
}
function updateSalaryPeriodPreview(){
  const startEl=document.getElementById('sal_periodStart'),endEl=document.getElementById('sal_periodEnd'),preview=document.getElementById('salaryPeriodPreview'),count=document.getElementById('salaryPeriodDays'),message=document.getElementById('salaryPeriodMessage'),state=document.getElementById('salaryPeriodState'),card=document.getElementById('payPeriodEditor');
  if(!startEl||!endEl)return;
  const sd=parseSalaryDate(startEl.value),ed=parseSalaryDate(endEl.value),days=sd&&ed?salaryRangeDays(sd,ed):0,zh=lang==='zh';
  let error='';
  if(!sd||!ed)error=zh?'請選擇有效的起日與迄日。':'Pilih tanggal mulai dan akhir yang valid.';
  else if(ed<sd)error=zh?'迄日不可早於起日。':'Tanggal akhir harus setelah tanggal mulai.';
  else if(days>MAX_SALARY_PERIOD_DAYS)error=zh?`計薪區間最多 ${MAX_SALARY_PERIOD_DAYS} 天。`:`Maksimal ${MAX_SALARY_PERIOD_DAYS} hari.`;
  if(preview)preview.textContent=sd&&ed?`${salaryDateLabel(sd)} – ${salaryDateLabel(ed)}`:'—';
  if(count)count.textContent=!error&&days?`${days} ${zh?'天':'hari'}`:'—';
  const warnings=!error&&sd&&ed?salaryPeriodBoundaryWarnings(PAY_VIEW.y,PAY_VIEW.m,sd,ed):[];
  if(message){message.textContent=error||(warnings.length?warnings.join(' '):(zh?'起日與迄日當天都會納入計算。':'Tanggal mulai dan akhir ikut dihitung.'));message.setAttribute('data-state',error?'error':warnings.length?'warning':'ready');}
  if(card){card.classList.toggle('is-invalid',!!error);card.classList.toggle('has-boundary-warning',!error&&warnings.length>0)}
  if(state){
    const defaults=defaultSalaryPeriod(PAY_VIEW.y,PAY_VIEW.m),custom=!!sd&&!!ed&&(salaryDateKey(sd)!==defaults.start||salaryDateKey(ed)!==defaults.end);
    state.textContent=custom?(zh?'本月自訂':'Khusus bulan ini'):(zh?'預設區間':'Periode default');
    state.classList.toggle('is-custom',custom);
  }
}
function resetSalaryPeriodInputs(){
  const start=document.getElementById('sal_periodStart'),end=document.getElementById('sal_periodEnd');if(!start||!end)return;
  const defaults=defaultSalaryPeriod(PAY_VIEW.y,PAY_VIEW.m);start.value=defaults.start;end.value=defaults.end;updateSalaryPeriodPreview();
}
function salaryClockText(minutes){return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}
function parseSalaryClock(value){const match=/^(\d{2}):(\d{2})$/.exec(String(value||''));return match&&+match[1]<24&&+match[2]<60?+match[1]*60+(+match[2]):null}
function salaryNightCalibrationHtml(est){
  const model=est&&est.nightCalibration;if(!model)return'';const zh=lang==='zh';
  if(model.source==='dated-rate')return `<section class="payroll-form-section payroll-basis"><h3>${zh?'夜點費試算':'Estimasi tunjangan malam'}</h3><p>${zh?
    `本期 ${Number(est.nightCount.toFixed(4))} 等值班 × 每班 ${studioMoney(model.rate)}，夜點合計 ${studioMoney(est.nightPay)}。部分出勤暫按工時比例估算。`:
    `${Number(est.nightCount.toFixed(4))} shift setara × ${studioMoney(model.rate)} = ${studioMoney(est.nightPay)}. Shift parsial dihitung secara proporsional.`}</p></section>`;
  return `<section class="payroll-form-section payroll-basis"><h3>${zh?'夜點自動校準':'Kalibrasi malam otomatis'}</h3><p>${zh?
    `來源：${model.sourceMonth} 薪資單 ${studioMoney(model.sourceNightPay)} ÷ 原基準 ${Number(model.sourceUnits.toFixed(4))} 等值班，校準估算單價 $${model.rate.toFixed(4)}／等值班。`:
    `Sumber: slip ${model.sourceMonth} ${studioMoney(model.sourceNightPay)} / ${Number(model.sourceUnits.toFixed(4))} unit asal; tarif estimasi $${model.rate.toFixed(4)} / unit.`}</p><p>${zh?
    `本期按目前班表與請假計算 ${Number((est.nightCount||0).toFixed(4))} 等值班，夜點合計 ${studioMoney(est.nightPay)}。新增、取消請假或調班都會自動重算，無須手填夜點總額。`:
    `Periode ini: ${Number((est.nightCount||0).toFixed(4))} unit dari jadwal dan cuti, total ${studioMoney(est.nightPay)}. Perubahan jadwal dan cuti dihitung otomatis.`}</p><small>${zh?'校準基準固定為原截圖出勤；部分出勤暫按工時比例估算，公司完整給付制度仍待確認。':'Kehadiran asal tetap; shift parsial memakai proporsi sementara. Aturan perusahaan belum terkonfirmasi.'}</small></section>`;
}
function rSalary(){
  const zh=lang==='zh',y=PAY_VIEW.y,m=PAY_VIEW.m,p=getSalPeriod(y,m),range=getSalaryPeriodRange(y,m),boundaryWarnings=salaryPeriodBoundaryWarnings(y,m,range.sd,range.ed);
  const periodEditor=`<section class="payroll-form-section pay-period-editor${boundaryWarnings.length?' has-boundary-warning':''}" id="payPeriodEditor" data-depth><div class="pay-period-editor-top"><div><span class="pay-period-kicker">${salPeriodKey(y,m)} · ${zh?'薪資月':'Bulan gaji'}</span><h3>${zh?'本月計薪區間':'Periode hitung bulan ini'}</h3></div><span class="pay-period-state${range.custom?' is-custom':''}" id="salaryPeriodState">${range.custom?(zh?'本月自訂':'Khusus bulan ini'):(zh?'預設區間':'Periode default')}</span></div><div class="pay-period-inputs"><label class="pay-period-field" for="sal_periodStart"><span>${zh?'計薪起日':'Tanggal mulai'}</span><input type="date" id="sal_periodStart" value="${range.start}" oninput="updateSalaryPeriodPreview()" onchange="updateSalaryPeriodPreview()" required></label><span class="pay-period-arrow" aria-hidden="true">→</span><label class="pay-period-field" for="sal_periodEnd"><span>${zh?'計薪迄日':'Tanggal akhir'}</span><input type="date" id="sal_periodEnd" value="${range.end}" oninput="updateSalaryPeriodPreview()" onchange="updateSalaryPeriodPreview()" required></label></div><div class="pay-period-preview" aria-live="polite"><div><small>${zh?'實際計算範圍':'Rentang yang dihitung'}</small><strong id="salaryPeriodPreview">${salaryDateLabel(range.sd)} – ${salaryDateLabel(range.ed)}</strong></div><span id="salaryPeriodDays">${salaryRangeDays(range.sd,range.ed)} ${zh?'天':'hari'}</span></div><div class="pay-period-editor-foot"><span>${zh?'此設定只套用於本薪資月':'Hanya untuk bulan gaji ini'}</span><button type="button" onclick="resetSalaryPeriodInputs()">${zh?'恢復本月預設':'Pulihkan default'}</button></div><p class="pay-period-message" id="salaryPeriodMessage" data-state="${boundaryWarnings.length?'warning':'ready'}">${boundaryWarnings.join(' ')||(zh?'起日與迄日當天都會納入計算。':'Tanggal mulai dan akhir ikut dihitung.')}</p><p class="pay-period-note">${zh?'這段日期會重算每日班表、請假、加班與夜點；固定月薪、月獎金及薪資條仍按上方薪資年月保存。':'Rentang ini menghitung ulang jadwal, cuti, lembur dan tunjangan malam. Gaji tetap, bonus bulanan, dan slip tetap tersimpan pada bulan gaji di atas.'}</p></section>`;
  const num=(key,title,value,hint='')=>`<label class="payroll-field" for="sal_${key}"><span>${title}</span><input type="number" id="sal_${key}" value="${Payroll.number(value)===null?'':value}" min="0" step="0.01" inputmode="decimal" class="sal-in">${hint?`<small>${hint}</small>`:''}</label>`;
  const select=(key,title,value,options)=>`<label class="payroll-field" for="sal_${key}"><span>${title}</span><select id="sal_${key}">${options.map(([v,l])=>`<option value="${v}"${v===value?' selected':''}>${l}</option>`).join('')}</select></label>`;
  const fixed=[['base','職能俸','Gaji pokok'],['meal','伙食津貼','Makan'],['transport','交通津貼','Transport'],['position','崗位津貼','Posisi'],['union','工會會費','Iuran serikat'],['welfare','福利金','Kesejahteraan'],['laborIns','勞保自付','Asuransi kerja'],['healthIns','健保自付','Asuransi kesehatan'],['otherDed','其他固定扣款','Potongan lain']];
  return `<div class="modal-bg" data-a="salClose"><div class="modal-sheet help-sheet payroll-form" role="dialog" aria-modal="true" aria-label="${zh?'自動計薪依據':'Dasar hitungan otomatis'}" onclick="event.stopPropagation()"><div class="modal-handle"></div><div class="payroll-form-heading"><h2>${zh?'自動計薪依據':'Dasar hitungan otomatis'}</h2><button class="icon-action" data-a="salClose" aria-label="${zh?'關閉':'Tutup'}">×</button></div>
  <p>${zh?'已保存的薪資、調薪日期與請假紀錄會自動套用。正常使用只需維護班表與請假。':'Data gaji, tanggal perubahan dan cuti diterapkan otomatis. Cukup perbarui jadwal dan cuti.'}</p>
  ${periodEditor}<section class="payroll-form-section payroll-basis"><h3>${zh?'目前計算依據':'Dasar saat ini'}</h3><dl><div><dt>${zh?'固定應領':'Gaji tetap'}</dt><dd>${studioMoney(Payroll.monthSalary(SAL,salPeriodKey(y,m)).baseSum)}</dd></div><div><dt>${zh?'本期日期':'Periode'}</dt><dd>${salaryDateLabel(range.sd)} – ${salaryDateLabel(range.ed)}</dd></div><div><dt>${zh?'跨月調薪':'Perubahan gaji'}</dt><dd>${zh?'按生效日期逐日計算':'Mengikuti tanggal berlaku'}</dd></div><div><dt>${zh?'晚班請假':'Cuti shift malam'}</dt><dd>${zh?'扣除未出勤，再算夜點':'Kurangi ketidakhadiran'}</dd></div></dl><p>${zh?'固定月薪、固定扣款與月獎金維持按薪資年月保存；下方為公司制度變更時的修正入口。':'Gaji, potongan tetap, dan bonus tersimpan per bulan; bagian bawah untuk perubahan aturan perusahaan.'}</p></section>
  ${salaryNightCalibrationHtml(calcSalaryEst(y,m))}<section class="payroll-form-section"><h3>${salPeriodKey(y,m)} · ${zh?'本月浮動獎金':'Bonus bulan ini'}</h3><p>${zh?'已提供薪資單的獎金會自動記入所屬月份；尚未結算的獎金需在本月登錄，班表無法推算獎金金額。':'Bonus dari slip dicatat pada bulan yang sesuai. Bonus baru perlu dicatat bulan ini.'}</p><div class="payroll-form-grid">${num('proposal',zh?'提案獎金':'Bonus proposal',p.proposal)}${num('otherIncome',zh?'其他加項':'Pendapatan lain',p.otherIncome)}</div></section>
  <details class="payroll-form-section"><summary>${zh?'薪資或制度變更（選填）':'Perubahan gaji / aturan (opsional)'}</summary>
  <label class="payroll-field"><span>${zh?'薪資或規則變更生效日':'Tanggal berlaku gaji / aturan'}</span><input type="date" id="sal_effectiveFrom" value="${ek(TY,TM,TD)}"></label><p class="payroll-help">${zh?'變更單價、計薪基數或倍率，均由生效日起套用；僅改計薪日期或獎金不會建立制度變更。':'Tarif dan dasar hitungan mengikuti tanggal berlaku. Mengubah periode atau bonus tidak mengubah aturan.'}</p>
  <section class="payroll-form-section"><h3>${zh?'夜點給付規則':'Aturan tunjangan malam'}</h3><div class="payroll-form-grid">${select('nightMode',zh?'夜點計價方式':'Dasar tunjangan malam',SAL.nightMode||'shift',[['shift',zh?'每完整晚班單價':'Per shift penuh'],['hour',zh?'實際夜間工時單價':'Per jam malam']])}${num('night',zh?'夜點單價（元／班或小時）':'Tarif per shift / jam',SAL.night)}${select('nightPolicy',zh?'每班制的部分出勤':'Shift parsial (per shift)',SAL.nightPolicy||'auto',[
    ['auto',zh?'自動分析既有資料':'Analisis data tersimpan'],['attendance',zh?'有出勤即給一班':'Hadir = satu unit'],['prorated',zh?'依出勤工時比例':'Proporsi jam kerja'],['full',zh?'完整出勤才給付':'Hanya shift penuh']])}</div>
  <div class="payroll-form-grid"><label class="payroll-field"><span>${zh?'按小時計價：夜間起時':'Per jam: mulai malam'}</span><input type="time" id="sal_nightWindowStart" value="${salaryClockText(SAL.nightWindowStart??1200)}"></label><label class="payroll-field"><span>${zh?'按小時計價：夜間迄時':'Per jam: akhir malam'}</span><input type="time" id="sal_nightWindowEnd" value="${salaryClockText(SAL.nightWindowEnd??480)}"></label></div><p class="payroll-help">${zh?'時薪制只計實際出勤落在指定時段的工時，可跨午夜；相同起迄時表示全天。預填時段不是公司已核定規則，請依公司制度設定。自動模式優先採用可驗證的歷月規則；資料未齊時依薪資單與固定的原出勤基準校準估算，再按目前出勤重算，無須手填夜點總額。':'Per jam menghitung kehadiran dalam rentang malam, termasuk lewat tengah malam. Waktu sama berarti 24 jam. Isi sesuai aturan perusahaan.'}</p>
  </section>
  <section class="payroll-form-section"><h3>${zh?'平日與假日分類':'Jenis hari penggajian'}</h3>${select('dayRuleMode',zh?'採用的公司制度':'Aturan perusahaan',SAL.dayRuleMode||'roster',[['roster',zh?'輪班：排定工作日按平日；特殊日期另記':'Shift: hari terjadwal biasa'],['weekly',zh?'固定依星期分類':'Aturan mingguan tetap']])}
  <p class="payroll-help">${zh?'輪班休息日不一定是週六日。只有公司固定按星期分類時，才使用下列每週規則。':'Hari istirahat shift tidak selalu akhir pekan. Gunakan aturan mingguan hanya bila perusahaan demikian.'}</p>
  <div class="payroll-form-grid">${[0,1,2,3,4,5,6].map(i=>select('week_'+i,(zh?'星期':'Hari ')+(zh?['日','一','二','三','四','五','六'][i]:['Min','Sen','Sel','Rab','Kam','Jum','Sab'][i]),(SAL.weeklyDayKinds||[])[i]||'work',[
    ['work',zh?'一般工作日':'Hari biasa'],['rest',zh?'休息日':'Istirahat'],['holiday',zh?'公司指定有薪休假日':'Libur berbayar perusahaan']])).join('')}</div></section>
  <details class="payroll-form-section"><summary>${zh?'固定薪資、扣款與倍率':'Gaji tetap, potongan & tarif'}</summary><div class="payroll-form-grid">${fixed.map(([key,z,id])=>num(key,zh?z:id,SAL[key])).join('')}
  ${num('otWageBase',zh?'加班月基數（0＝固定應領）':'Basis lembur (0 = gaji tetap)',SAL.otWageBase)}${num('leaveWageBase',zh?'請假月基數（0＝固定應領）':'Basis cuti (0 = gaji tetap)',SAL.leaveWageBase)}
  ${num('otTier1Rate',zh?'平日前 2 小時倍率':'Tarif 2 jam pertama',SAL.otTier1Rate)}${num('otTier2Rate',zh?'平日後 2 小時倍率':'Tarif 2 jam berikut',SAL.otTier2Rate)}
  ${num('sickRate',zh?'病假扣薪率':'Potongan sakit',SAL.sickRate)}${num('personalRate',zh?'事假扣薪率':'Potongan izin',SAL.personalRate)}
  ${select('disasterPolicy',zh?'天災假（停班未出勤）給薪':'Gaji cuti bencana',SAL.disasterPolicy||'normalOnly',[['paid',zh?'本薪＋排定加班照給':'Dibayar penuh'],['normalOnly',zh?'只給正常 8h、排定加班不給（2026/10 薪資條）':'Hanya jam normal'],['unpaid',zh?'不給薪':'Tidak dibayar']])}${num('disasterWorkRate',zh?'停班日出勤加給倍率（0＝未確認）':'Tarif kerja saat libur bencana',SAL.disasterWorkRate)}
  ${select('payRounding',zh?'加班分項合計取整':'Pembulatan lembur',SAL.payRounding||'nearest',[['nearest',zh?'四捨五入至元':'Bulatkan terdekat'],['floor',zh?'捨去元以下':'Bulatkan ke bawah']])}
  ${num('laborPensionWage',zh?'勞退月提繳工資':'Basis pensiun',SAL.laborPensionWage)}${num('laborPensionSelfRate',zh?'勞退自提率 %':'Pensiun sendiri %',SAL.laborPensionSelfRate)}${num('laborPensionEmployerRate',zh?'公司提撥率 %（不扣實領）':'Pensiun perusahaan %',SAL.laborPensionEmployerRate)}</div></details>
  <details class="payroll-form-section"><summary>${salPeriodKey(y,m)} · ${zh?'特殊出勤':'Kerja khusus'}</summary>
  <p>${zh?'一般日期由固定規則判斷。僅在公司安排有例外时記錄日期與出勤，金額仍自動計算。':'Hari biasa memakai aturan tetap. Catat hanya pengecualian; jumlah dihitung otomatis.'}</p>${salaryDaysForm(y,m)}</details>
  </details><div class="payroll-form-actions"><button data-a="salClose" class="soft-btn">${zh?'關閉':'Tutup'}</button><button data-a="salSave" class="salary-primary-action">${zh?'儲存並自動重算':'Simpan & hitung ulang'}</button></div></div></div>`;
}
function saveSalaryForm(){
  const read=id=>{const el=document.getElementById(id),value=el?el.value.trim():'';if(value==='')return null;
    const n=Payroll.number(value);if(n===null)throw Error(lang==='zh'?'請填非負數字':'Isi angka non-negatif');return n;};
  const choice=(key,allowed,fallback)=>{const el=document.getElementById('sal_'+key),v=el?el.value:fallback;if(!allowed.includes(v))throw Error('計薪規則無效');return v;};
  try{
    const startField=document.getElementById('sal_periodStart'),endField=document.getElementById('sal_periodEnd');
    const periodStart=parseSalaryDate(startField&&startField.value),periodEnd=parseSalaryDate(endField&&endField.value);
    if(!periodStart||!periodEnd)throw Error(lang==='zh'?'請選擇有效的計薪起日與迄日。':'Pilih tanggal mulai dan akhir yang valid.');
    if(periodEnd<periodStart)throw Error(lang==='zh'?'計薪迄日不可早於起日。':'Tanggal akhir harus setelah tanggal mulai.');
    if(salaryRangeDays(periodStart,periodEnd)>MAX_SALARY_PERIOD_DAYS)throw Error(lang==='zh'?`計薪區間最多 ${MAX_SALARY_PERIOD_DAYS} 天。`:`Maksimal ${MAX_SALARY_PERIOD_DAYS} hari.`);
    const next=Object.assign({},SAL),globals=['base','meal','transport','position','night','union','welfare','laborIns','healthIns','otherDed','laborPensionWage','laborPensionSelfRate','laborPensionEmployerRate','otWageBase','leaveWageBase','otTier1Rate','otTier2Rate','sickRate','personalRate','disasterWorkRate'];
    for(const k of globals){if(!document.getElementById('sal_'+k))continue;const value=read('sal_'+k);next[k]=value??Payroll.standardPayRules[k]??0;}
    next.disasterPolicy=choice('disasterPolicy',['paid','normalOnly','unpaid'],['paid','normalOnly','unpaid'].includes(SAL.disasterPolicy)?SAL.disasterPolicy:'normalOnly');
    if(next.disasterPolicy!==SAL.disasterPolicy)next.disasterPolicySource='user';
    if(!(next.base>0))throw Error(lang==='zh'?'請先填職能俸':'Isi gaji pokok');
    if(next.sickRate>1||next.personalRate>1||next.laborPensionSelfRate>100||next.laborPensionEmployerRate>100)throw Error(lang==='zh'?'扣薪率請填 0–1；提繳率請填 0–100。':'Periksa persentase.');
    next.nightMode=choice('nightMode',['shift','hour'],SAL.nightMode||'shift');
    next.nightPolicy=choice('nightPolicy',['auto','attendance','prorated','full'],['auto','attendance','prorated','full'].includes(SAL.nightPolicy)?SAL.nightPolicy:'auto');
    next.dayRuleMode=choice('dayRuleMode',['roster','weekly'],SAL.dayRuleMode||'roster');
    next.payRounding=choice('payRounding',['nearest','floor'],SAL.payRounding||'nearest');
    for(const [key,fallback] of [['nightWindowStart',1200],['nightWindowEnd',480]]){
      const field=document.getElementById('sal_'+key),value=field?parseSalaryClock(field.value):SAL[key]??fallback;
      if(value===null)throw Error(lang==='zh'?'夜間起迄時間無效':'Waktu malam tidak valid');next[key]=value;
    }
    if(Array.from({length:7},(_,i)=>document.getElementById('sal_week_'+i)).some(Boolean))next.weeklyDayKinds=Array.from({length:7},(_,i)=>choice('week_'+i,['work','rest','holiday'],(SAL.weeklyDayKinds||[])[i]||'work'));
    if(['night','nightPolicy','nightMode','nightWindowStart','nightWindowEnd'].some(k=>(next[k]??Payroll.ruleSnapshot(SAL)[k])!==(SAL[k]??Payroll.ruleSnapshot(SAL)[k])))next.nightRateSource=next.nightMode==='hour'||next.nightPolicy!=='auto'?'configured':'unconfirmed';
    const oldRules=Payroll.ruleSnapshot(SAL),newRules=Payroll.ruleSnapshot(next),rulesChanged=JSON.stringify(oldRules)!==JSON.stringify(newRules);
    const fixedChanged=Payroll.fixedKeys.some(k=>next[k]!==SAL[k]);
    if(fixedChanged||rulesChanged){
      const now=new Date(),field=document.getElementById('sal_effectiveFrom'),date=field&&field.value?field.value:ek(now.getFullYear(),now.getMonth()+1,now.getDate());
      if(!parseSalaryDate(date))throw Error(lang==='zh'?'生效日期無效':'Tanggal berlaku tidak valid');
      if(fixedChanged){
        next.wageBaseline=SAL.wageBaseline||Object.fromEntries(Payroll.fixedKeys.map(k=>[k,SAL[k]||0]));
        const prior=(SAL.wageHistory||[]).find(r=>r.effectiveFrom===date&&r.source==='user-change');
        const changedKeys=new Set(prior?.changedKeys||(prior?Payroll.fixedKeys.filter(k=>Payroll.number(prior[k])!==null):[]));
        for(const k of Payroll.fixedKeys)if(next[k]!==SAL[k])changedKeys.add(k);
        next.wageHistory=(SAL.wageHistory||[]).filter(r=>r.effectiveFrom!==date).concat({effectiveFrom:date,...Object.fromEntries(Payroll.fixedKeys.map(k=>[k,next[k]])),source:'user-change',changedKeys:[...changedKeys]});
      }
      if(rulesChanged){next.ruleBaseline=SAL.ruleBaseline||oldRules;next.ruleHistory=(SAL.ruleHistory||[]).filter(r=>r.effectiveFrom!==date).concat({effectiveFrom:date,...newRules,source:'user-change'});}
    }
    const previous=getSalPeriod(PAY_VIEW.y,PAY_VIEW.m);
    const data={inputVersion:3,bonusSources:{...previous.bonusSources},
      payPeriodStart:salaryDateKey(periodStart),payPeriodEnd:salaryDateKey(periodEnd),days:{}};
    for(const key of ['proposal','otherIncome']){
      data[key]=document.getElementById('sal_'+key)?read('sal_'+key)||0:previous[key]||0;
      if(data[key]!==previous[key])data.bonusSources[key]='manual';
    }
    data.days=Object.assign({},previous.days||{});
    const pp=calcPayPeriod(PAY_VIEW.y,PAY_VIEW.m);
    if(pp)for(let d=new Date(pp.sd);d<=pp.ed;d.setDate(d.getDate()+1)){
      const key=ek(d.getFullYear(),d.getMonth()+1,d.getDate()),el=document.getElementById('sal_kind_'+key);
      if(!el){if(previous.days[key])data.days[key]=previous.days[key];continue;}
      const kind=el.value,h=read('sal_worked_'+key);
      if(h>12)throw Error(lang==='zh'?'每日出勤最多 12h。':'Jam harian 0–12.');
      if(!['auto','work','rest','holiday'].includes(kind))throw Error('計薪類別無效');
      if(kind==='auto')delete data.days[key];
      else data.days[key]={kind,workedHours:kind==='work'?null:h};
    }
    SAL=next;setSalPeriod(PAY_VIEW.y,PAY_VIEW.m,data);normalizeSal();SAL.enabled=true;sSAL();S.showSal=false;return true;
  }catch(e){alert(e.message);return false;}
}
// Keep every part of the opening and its full 2.6s, measured from first paint.
// Dismiss only after the complete styles and the first application view exist.
let _openingTimer=null;
function finishOpeningPresentation(){
  if(_openingTimer!==null||!document.getElementById('splash'))return;
  const paint=performance.getEntriesByType('paint').find(p=>p.name==='first-paint');
  const started=paint?paint.startTime:window.myshiftShellStartedAt;
  _openingTimer=setTimeout(()=>{const sp=document.getElementById('splash');if(sp)sp.remove()},Math.max(0,2600-(typeof started==='number'?performance.now()-started:0)));
}
window.addEventListener('myshift:styles-ready',()=>render());

let _renderRAF=null;
let _dashPainted=false; // 首次 dashboard 繪製後設 true；之後重繪移除 fi 入場淡入，避免開機資料分批到達時整片重播淡入(抖動)
let _lastAppHtml=null;
let _lastOverlayHtml=null;
let _lastOverlayKind="";

function render(){
  if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.sync();
  if(_renderRAF)cancelAnimationFrame(_renderRAF);
  _renderRAF=requestAnimationFrame(_doRender);
}

// 只在內容真的改變時才替換 DOM。背景天氣／雲端資料常會連續呼叫 render()；
// 舊作法每次都重建 modal，造成 slideUp 動畫重播、捲動位置歸零與輸入框閃爍。
function _overlayView(){
  if(wxDetailShow)return{kind:"wx",html:wxDetailHtml()};
  if(tideDetailShow)return{kind:"tide",html:tideDetailHtml()};
  if(S.modal){const v=S.modal,rule=getShiftWorkRule(v.y,v.m,v.d);return{kind:"day:"+ek(v.y,v.m,v.d)+":"+rule.shift+":"+rule.shiftHours,html:rMod()}};
  if(S.showShare)return{kind:"share",html:MyShiftShare.html()};
  if(typeof showUserPrefs!=="undefined"&&showUserPrefs)return{kind:"prefs",html:userPrefsModalHtml()};
  if(S.showH)return{kind:"help",html:rHelp()};
  if(S.showStats)return{kind:"stats",html:rStats()};
  if(S.showSal)return{kind:"salary",html:rSalary()};
  if(S.showLeavesOv&&isAdmin())return{kind:"leaves",html:rLeavesOv()};
  if(typeof showAdmin!=="undefined"&&showAdmin)return{kind:"admin",html:adminPanelHtml()};
  return{kind:"",html:""};
}
function _captureReplaceState(root){
  const state={scroll:[],fields:[],details:[],active:null};
  if(!root)return state;
  root.querySelectorAll('details').forEach((el,i)=>state.details.push({i,open:el.open}));
  root.querySelectorAll(".modal-sheet,.wx-detail-sheet").forEach((el,i)=>state.scroll.push({i,top:el.scrollTop,left:el.scrollLeft}));
  root.querySelectorAll("input[id],select[id],textarea[id]").forEach(el=>{
    state.fields.push({id:el.id,value:el.value,checked:!!el.checked,type:el.type||""});
  });
  const ac=document.activeElement;
  if(ac&&root.contains(ac)&&ac.id){
    state.active={id:ac.id,start:typeof ac.selectionStart==="number"?ac.selectionStart:null,end:typeof ac.selectionEnd==="number"?ac.selectionEnd:null};
  }
  return state;
}
function _restoreReplaceState(root,state){
  if(!root||!state)return;
  const details=root.querySelectorAll('details');
  (state.details||[]).forEach(x=>{if(details[x.i])details[x.i].open=x.open});
  const sc=root.querySelectorAll(".modal-sheet,.wx-detail-sheet");
  state.scroll.forEach(x=>{const el=sc[x.i];if(el){el.scrollTop=x.top;el.scrollLeft=x.left}});
  state.fields.forEach(x=>{
    const el=document.getElementById(x.id);if(!el||!root.contains(el))return;
    if(x.type==="checkbox"||x.type==="radio")el.checked=x.checked;
    else if(el.tagName==="SELECT"){
      if(Array.from(el.options).some(o=>o.value===x.value))el.value=x.value;
    }else el.value=x.value;
  });
  if(state.active){
    const el=document.getElementById(state.active.id);
    if(el&&root.contains(el)){
      try{el.focus({preventScroll:true})}catch(e){try{el.focus()}catch(e2){}}
      if(state.active.start!==null&&typeof el.setSelectionRange==="function")try{el.setSelectionRange(state.active.start,state.active.end)}catch(e){}
    }
  }
}
function _withoutEnterAnimation(html){
  if(!html)return html;
  return html.replace('class="modal-bg"','class="modal-bg modal-refresh"')
             .replace('class="wx-detail"','class="wx-detail modal-refresh"');
}
function _setModalLock(on){
  document.documentElement.classList.toggle("modal-open",!!on);
  document.body.classList.toggle("modal-open",!!on);
}
function _bindActions(root){
  (root||document).querySelectorAll("[data-a]").forEach(el=>{el.onclick=handle});
}
function _doRender(){
  _renderRAF=null;
  if(window.myshiftStylesReady===false)return;
  // 語言沒變就不要重寫：每寫一次，整頁的 :lang() 樣式都要重算。
  const pageLang=lang==='zh'?'zh-Hant':'id';if(document.documentElement.lang!==pageLang)document.documentElement.lang=pageLang;
  const a=document.getElementById("app"),mr=document.getElementById("mr");
  // ═══ WIDGET MODE：URL ?w=1 → 只渲染巨型今日顯示 ═══
  // 不等 Firebase，直接從 localStorage 讀本地班別設定渲染
  if(location.search.indexOf("w=1")>=0){
    try{
      const h=rWidget();
      if(h!==_lastAppHtml){a.innerHTML=h;_lastAppHtml=h}
    }catch(err){a.innerHTML=`<div style="padding:30px;color:#c62828;font-size:13px">Widget error: ${esc(err&&err.message||"unknown")}</div>`}
    if(mr&&mr.innerHTML){mr.innerHTML="";_lastOverlayHtml="";_lastOverlayKind=""}
    _setModalLock(false);
    _bindActions(document);
    finishOpeningPresentation();
    return;
  }
  if(!fbAuthReady||_cloudLoading){
    const h=`<div style="display:flex;align-items:center;justify-content:center;min-height:60vh;color:var(--tx3);font-size:13px">⏳ ${lang==="zh"?"載入中...":"Loading..."}</div>`;
    if(h!==_lastAppHtml){a.innerHTML=h;_lastAppHtml=h}
    finishOpeningPresentation();
    return;
  }
  try{
    const ov=_overlayView();
    if(ov.html&&typeof MyShiftNavigation!=='undefined')ov.html=MyShiftNavigation.decorate(ov.html);
    const overlayOpen=!!ov.html;

    // modal 開啟期間凍結底層 dashboard。資料仍會更新到記憶體，關閉 modal 後一次套用，
    // 避免半透明遮罩後方的月曆／薪資卡反覆重畫造成可見閃動。
    if(!overlayOpen||!_lastAppHtml||!a.firstElementChild){
      let h=S.step==="type"?rType():S.step==="wiz"?rWiz():rCal();
      if(_dashPainted)h=h.replace(/ fi"/g,'"');
      if(h!==_lastAppHtml){
        // Live configuration updates must not clear an unfinished setup form.
        const setupState=S.step==='type'&&a.querySelector('#unitSel')?_captureReplaceState(a):null;
        const focusId=a.contains(document.activeElement)&&document.activeElement.id;
        a.innerHTML=h;
        _lastAppHtml=h;
        _dashPainted=true;
        _bindActions(a);
        if(setupState)_restoreReplaceState(a,setupState);
        if(focusId){const focusEl=document.getElementById(focusId);if(focusEl)focusEl.focus({preventScroll:true})}
      }
    }

    if(ov.html!==_lastOverlayHtml||ov.kind!==_lastOverlayKind){
      const sameKind=!!ov.kind&&ov.kind===_lastOverlayKind;
      const saved=sameKind?_captureReplaceState(mr):null;
      mr.innerHTML=sameKind?_withoutEnterAnimation(ov.html):ov.html;
      _lastOverlayHtml=ov.html;
      _lastOverlayKind=ov.kind;
      _bindActions(mr);
      if(document.getElementById("leaveTypeSel")&&S.modal){
        const type=saved&&saved.fields.find(x=>x.id==="leaveTypeSel");
        if(type)document.getElementById("leaveTypeSel").value=type.value;
        updateLeaveTimeOptions(ek(S.modal.y,S.modal.m,S.modal.d));
      }
      if(saved)_restoreReplaceState(mr,saved);
    }
    _setModalLock(overlayOpen||!!document.querySelector(".modal-bg,.wx-detail"));

    if(document.getElementById("leaveTypeSel")&&S.modal)try{updateLeaveTimePreview(ek(S.modal.y,S.modal.m,S.modal.d))}catch(e){}
    // 請假總覽 modal：渲染列表內容（rLeavesOv 只生成空 container，列表內容需在這裡填入）
    if(S.showLeavesOv&&isAdmin()&&!leavesOvLoading){
      const list=document.getElementById("leavesOvListBody");
      if(list&&LEAVES_OV_DATA.length)_renderLeavesOvList(list);
    }
    applyGustAdminUiCompat();
    if(typeof MyShiftShare!=='undefined')MyShiftShare.afterRender();
    if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.afterRender();
    finishOpeningPresentation();
    window.MyShiftGuide?.sync(overlayOpen);
  }catch(err){
    console.log("render err",err);
    a.innerHTML=`<div style="padding:30px;color:#e74c3c;font-size:13px;line-height:1.6">
      <div style="font-size:16px;font-weight:700;margin-bottom:10px">⚠️ ${lang==="zh"?"畫面渲染出錯":"Render error"}</div>
      <div style="background:var(--amber-soft);color:var(--amber);padding:10px;border-radius:6px;margin-bottom:12px;word-break:break-all;font-family:monospace;font-size:11px">${esc(err&&err.message||"unknown")}</div>
      <button onclick="location.reload()" style="background:#00897b;color:#fff;border:none;padding:10px 20px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer">${lang==="zh"?"重新載入":"Reload"}</button>
    </div>`;
    _lastAppHtml=null;
    finishOpeningPresentation();
  }
}

function rType(){
  const unitOpts=getUnits().map(u=>`<option value="${esc(u)}"${S.unit===u?' selected':''}>${esc(u)}</option>`).join('');
  return`<div class="page"><div class="hero fu"><img src="${IMG.icon}"><h1>${t("app")}</h1><p>${t("desc")}</p></div>
  <div class="al-setup fu d1" style="margin-bottom:10px"><h3>🏭 ${lang==="zh"?"選擇單位":"Pilih Unit"}</h3>
    <select id="unitSel" ${unitConfigAvailable()?'':' disabled'} aria-describedby="unitConfigHint" onchange="if(!changeSelectedUnit(this.value))this.value=getUnits().includes(S.unit)?S.unit:''" style="width:100%;padding:10px;border:1.5px solid #ddd;border-radius:8px;font-size:14px;font-weight:600;background:var(--surface)">
      <option value="">${lang==="zh"?"-- 請選擇 --":"-- Pilih --"}</option>${unitOpts}
    </select><div id="unitConfigHint">${unitConfigStatusHtml()}</div>
  </div>
  ${Object.keys(R).length?Object.entries(R).map(([k,v],i)=>`<button class="rcard fu d${(i%3)+1}" data-a="pick" data-k="${k}"><div class="rcard-icon">${v.c.filter(x=>x!=="休").length>9?"":v.c.filter(x=>x!=="休").length}${v.c.filter(x=>x!=="休").length>9?k.substring(0,3):":"+v.c.filter(x=>x==="休").length}</div><div class="rcard-info"><div class="rcard-name">${RN[lang]&&RN[lang][k]||k}</div><div class="rcard-sub">${v.h}h · ${v.c.length}${t("cyc")}</div></div><div class="rcard-arrow">›</div></button>`).join(""):`<div style="padding:20px;text-align:center;color:var(--tx3);font-size:13px">${lang==="zh"?"⚠️ 尚未設定輪班規則，請管理員到後台設定":"⚠️ Belum ada aturan shift"}</div>`}
  <div class="al-setup fu d3"><h3>${t("alSetup")}</h3><div class="al-setup-hint" style="margin-bottom:8px;font-size:11px;color:var(--green);font-weight:600">${alYRange(curALY())}</div><div class="al-setup-row"><label>${t("alTotal")}</label><input type="number" id="alTI" value="${getAL().total||''}" placeholder="0" min="0" step="0.5"></div><div class="al-setup-hint">${t("alSkip")}</div></div>
  ${!fbUser&&fbAuthReady?`<div style="text-align:center;margin-top:14px"><button onclick="fbLogin()" class="auth-signin" style="background:var(--surface);border:1px solid var(--line-strong);padding:12px 24px;border-radius:10px;font-size:13px;font-weight:700;color:var(--tx);cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 1px 4px rgba(0,0,0,.08)"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" style="width:20px;height:20px">${lang==="zh"?"Google 登入":"Login Google"}</button></div>`:fbUser?`<div style="text-align:center;margin-top:10px;font-size:11px;color:var(--green);font-weight:600">✅ ${fbUser.displayName||fbUser.email}</div>`:""}<div style="text-align:center;margin-top:14px"><span class="lang-tog" style="display:inline-flex;height:36px;border-color:#ddd"><button class="lt-btn${lang==='zh'?' lt-on':''}" style="font-size:12px;padding:0 14px;color:${lang==='zh'?'var(--pri-d)':'var(--tx3)'}" data-a="lzh">中文</button><button class="lt-btn${lang==='id'?' lt-on':''}" style="font-size:12px;padding:0 14px;color:${lang==='id'?'var(--pri-d)':'var(--tx3)'}" data-a="lid">ID</button></span></div></div>`;
}

function rWiz(){
  const c=cyc();
  // If rotation doesn't exist (deleted/not loaded), go back to type selection
  if(!R[S.rt]||!c.length){S.step="type";return rType()}
  // Merged step: show ALL shift types (early/mid/night/off) on one page
  if(!S.wT){
    const allSh=[...new Set(c)];
    const shiftBtns=allSh.filter(x=>x!=="休").map(s=>`<button class="opt-btn" data-a="wizShift" data-v="${s}"><img class="oi" src="${SI[s]}">${sf(s)}</button>`).join("");
    const offBtn=`<button class="opt-btn" data-a="wizOff"><img class="oi" src="${IMG.off}">${t("off")}</button>`;
    let loginBtn="";if(!fbAuthReady){loginBtn=`<div style="margin-top:12px;text-align:center;color:var(--tx3);font-size:11px">${lang==="zh"?"⏳ 檢查登入狀態...":"⏳ Checking login..."}</div>`}else if(!fbUser){loginBtn=`<div style="margin-top:12px;text-align:center"><button onclick="fbLogin()" class="auth-signin" style="background:var(--surface);border:1px solid var(--line-strong);padding:10px 20px;border-radius:8px;font-size:12px;font-weight:600;color:var(--tx);cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 1px 3px rgba(0,0,0,.1)"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" style="width:18px;height:18px">${lang==="zh"?"Google 登入恢復設定":"Login Google untuk restore"}</button></div>`}
    return wS(lang==="zh"?"今天上什麼班？":"Shift hari ini?","1/2",`<div class="opts ${allSh.length>=4?'c2':'c2'}">${shiftBtns}${offBtn}</div>${loginBtn}`);
  }
  if(S.wT==="o"&&!S.wN){const sh=[...new Set(c.filter(x=>x!=="休"))];return wS(lang==="zh"?"休假後接什麼班？":"Shift setelah libur?","1/2",`<div class="opts ${sh.length===3?'c3':'c2'}">${sh.map(s=>`<button class="opt-btn" data-a="wn" data-v="${s}"><img class="oi" src="${SI[s]}">→${sf(s)}</button>`).join("")}</div>`);}
  if(S.wT==="w"&&S.wS&&S.wD===null){let mx=0,cr=0;for(let i=0;i<c.length*2;i++){if(c[i%c.length]===S.wS){cr++;mx=Math.max(mx,cr)}else cr=0}return wS(t("q3w").replace("#s#",sf(S.wS)),"2/2",`<div class="opts c3">${Array.from({length:mx},(_,i)=>`<button class="opt-btn" data-a="wwd" data-v="${i+1}">${t("dn").replace("#n#",i+1)}</button>`).join("")}</div>`);}
  if(S.wT==="o"&&S.wN&&S.wD===null){let mx=0;for(let i=0;i<c.length;i++){if(c[i]!=="休")continue;let j=i;while(j<c.length&&c[j]==="休")j++;if(c[j%c.length]===S.wN)mx=Math.max(mx,j-i)}return wS(t("q3o"),"2/2",`<div class="opts ${mx<=4?'c2':'c3'}">${Array.from({length:mx},(_,i)=>`<button class="opt-btn" data-a="wod" data-v="${i+1}">${t("dn").replace("#n#",i+1)}</button>`).join("")}</div>`);}
  return"";
}
function wS(q,step,ct){return`<div class="page"><div class="wiz-top fu"><button class="wiz-back" data-a="wb">←</button><div class="wiz-info"><div class="wiz-step">STEP ${step}</div><div class="wiz-q">${q}</div></div><div class="wiz-badge">${(RN[lang]&&RN[lang][S.rt])||S.rt||""}</div></div><div class="fu d1">${ct}</div></div>`}


// ═══════════════════════════════════════════════════════════════
// FINAL PRODUCT UI — coherent design system + task-based navigation
// ═══════════════════════════════════════════════════════════════
function uiIcon(name,size=22){
  const paths={
    today:'<path d="M8 2v3M16 2v3M3.5 9h17M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z"/><path d="m8.5 14 2 2 5-5"/>',
    calendar:'<path d="M8 2v3M16 2v3M3.5 9h17M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z"/><path d="M7.5 13h2M12 13h2M16.5 13h.1M7.5 17h2M12 17h2M16.5 17h.1"/>',
    pay:'<path d="M4 7.5h16v11H4z"/><path d="M7 7.5V5.8A1.8 1.8 0 0 1 8.8 4h6.4A1.8 1.8 0 0 1 17 5.8v1.7M4 11.5h16M12 14v2.5M10.5 15.2H12a1 1 0 1 1 0 2h-1.5"/>',
    weather:'<path d="M7.5 18.5h9.2a3.8 3.8 0 0 0 .4-7.6A5.6 5.6 0 0 0 6.4 9.5 4.5 4.5 0 0 0 7.5 18.5Z"/><path d="M8 3.5V2M4.6 4.9 3.5 3.8M14 4.4l1-1M3 9H1.5"/>',
    more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.34.28.56.67.6 1.1v.09h1v4h-.09A1.7 1.7 0 0 0 19.4 15Z"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.5M8.2 13.2l7.6 4.5"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    moon:'<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.4 2.4 0 1 1 3.5 2.15c-.85.43-1.3.91-1.3 1.85M12 17h.01"/>',
    'sound-off':'<path d="M11 5 6.5 8.5H3v7h3.5L11 19V5Z"/><path d="m16 9 6 6M22 9l-6 6"/>',
    sound:'<path d="M11 5 6.5 8.5H3v7h3.5L11 19V5Z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    chevron:'<path d="m9 18 6-6-6-6"/>',
    refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8A7 7 0 0 1 18.5 6L20 12M4 12l1.5 6A7 7 0 0 0 17.9 16"/>',
    logout:'<path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/>',
    radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 18.5 5.5M12 3v9"/>',
    alert:'<path d="M10.3 3.7 2.2 18a2 2 0 0 0 1.74 3h16.12a2 2 0 0 0 1.74-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    arrow:'<path d="M5 12h14M14 7l5 5-5 5"/>'
  };
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.more}</svg>`;
}
function uiShiftClass(s){return s==="早"?"early":s==="晚"?"night":s==="中"?"mid":"off"}
function uiShiftShort(s){return lang==="zh"?({"早":"早班","中":"中班","晚":"晚班","休":"休假"}[s]||s||"未排班"):({"早":"Pagi","中":"Siang","晚":"Malam","休":"Libur"}[s]||s||"Belum dijadwalkan")}
function uiFormatDuration(mins){
  mins=Math.max(0,Math.round(mins));const h=Math.floor(mins/60),m=mins%60;
  if(lang==="zh")return h?`${h}小時${m?m+"分":""}`:`${m}分鐘`;
  return h?`${h}j ${m?m+"m":""}`:`${m}m`;
}
function uiHeaderHtml(){
  const meta=`${(RN[lang]&&RN[lang][S.rt])||S.rt||""}${S.unit&&S.unit!=="__all"?" · "+S.unit:S.unit==="__all"?" · "+(lang==="zh"?"全部單位":"All Units"):""}`;
  return `<header class="app-header"><div class="brand-lockup"><img src="${IMG.icon}" alt="" class="brand-mark"><div class="brand-copy"><strong>${t("app")}</strong><span>${esc(meta)}</span></div></div><div class="header-actions"><button class="icon-button" data-a="sfx" aria-label="${lang==="zh"?"切換提示音":"Toggle sound"}">${uiIcon("sound",20)}<span class="sound-state${WxSfx.isMuted()?" muted":""}"></span></button><button class="icon-button header-language" data-a="lang" aria-label="${lang==="zh"?"切換為印尼文":"Ganti ke Bahasa Mandarin"}"><span>${lang==="zh"?"中":"ID"}</span></button><button class="icon-button" data-a="tabMore" aria-label="${lang==="zh"?"功能與設定":"Tools and settings"}">${uiIcon("settings",20)}</button></div></header>`;
}
function uiBottomNavHtml(){
  const defs=[
    ["today","tabToday","today",lang==="zh"?"今天":"Hari ini"],
    ["calendar","tabCalendar","calendar",lang==="zh"?"班表":"Jadwal"],
    ["pay","tabPay","pay",lang==="zh"?"薪資":"Gaji"],
    ["weather","tabWeather","weather",lang==="zh"?"天氣":"Cuaca"],
    ["more","tabMore","more",lang==="zh"?"更多":"Lainnya"]
  ];
  return `<nav class="bottom-nav" aria-label="${lang==="zh"?"主要導覽":"Main navigation"}">${defs.map(([tab,action,icon,label])=>`<button class="bottom-nav-item${UI_TAB===tab?" active":""}" data-a="${action}" aria-current="${UI_TAB===tab?"page":"false"}"><span class="bottom-nav-icon">${uiIcon(icon,21)}</span><span>${label}</span><i class="nav-active-mark" aria-hidden="true"></i></button>`).join("")}</nav>`;
}
function uiScreenHeading(title,sub,actionHtml=''){
  return `<div class="screen-heading"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${actionHtml}</div>`;
}
function uiTodayHeroHtml(){
  const s=gs(TY,TM,TD),rule=getShiftWorkRule(TY,TM,TD),WK=t("wk"),dw=new Date(TY,TM-1,TD).getDay();
  const dateLabel=lang==="zh"?`${TM}月${TD}日・星期${WK[dw]}`:`${WK[dw]}, ${TD}/${TM}`;
  let status=lang==="zh"?"今日尚未設定班別":"Belum ada shift",sub="",progress=0;
  if(s==="休"){
    let streak=1;for(let i=1;i<=14;i++){const d=new Date(TY,TM-1,TD+i);if(gs(d.getFullYear(),d.getMonth()+1,d.getDate())==="休")streak++;else break}
    status=lang==="zh"?"今天好好休息":"Hari libur";sub=streak>1?(lang==="zh"?`連續休假 ${streak} 天`:`Libur ${streak} hari`):(lang==="zh"?"下一個班次已排入班表":"Shift berikutnya sudah dijadwalkan");progress=100;
  }else if(rule.isWork){
    const now=new Date(),nowMin=now.getHours()*60+now.getMinutes();let current=nowMin;
    if(rule.startMinute>=1200&&current<720)current+=1440;
    const end=rule.startMinute+rule.shiftHours*60;
    const timeRange=`${formatShiftOffset(rule,0)}–${formatShiftOffset(rule,rule.shiftHours*60)}`;
    if(current<rule.startMinute){status=lang==="zh"?`距離上班 ${uiFormatDuration(rule.startMinute-current)}`:`Mulai dalam ${uiFormatDuration(rule.startMinute-current)}`;progress=0}
    else if(current<end){status=lang==="zh"?`距離下班 ${uiFormatDuration(end-current)}`:`Selesai dalam ${uiFormatDuration(end-current)}`;progress=Math.max(3,Math.min(100,(current-rule.startMinute)/(rule.shiftHours*60)*100))}
    else{status=lang==="zh"?"本班已完成":"Shift selesai";progress=100}
    sub=timeRange;
  }
  let nextOff="";
  if(s&&s!=="休")for(let i=1;i<=30;i++){const d=new Date(TY,TM-1,TD+i);if(gs(d.getFullYear(),d.getMonth()+1,d.getDate())==="休"){nextOff=lang==="zh"?`${i} 天後休假`:`Libur dalam ${i} hari`;break}}
  const todayKey=ek(TY,TM,TD),eventCount=(EVS[todayKey]||[]).length+(getAdminEv(todayKey)||[]).length;
  const leaveCount=new Set(getLeaves(todayKey).filter(isRegularLeave).map(x=>x.uid).filter(Boolean)).size;
  return `<section class="today-hero shift-${uiShiftClass(s)}"><div class="hero-noise"></div><div class="today-hero-top"><span class="eyebrow">${dateLabel}</span><span class="shift-pill">${uiShiftShort(s)}</span></div><div class="today-hero-main"><div><h1>${status}</h1><p>${sub}</p></div><div class="shift-monogram">${s||"—"}</div></div><div class="shift-progress"><span style="width:${progress.toFixed(1)}%"></span></div><div class="today-hero-meta"><span>${nextOff|| (lang==="zh"?"本月班表已同步":"Jadwal tersinkron")}</span><span>${eventCount?`${eventCount} ${lang==="zh"?"項行程":"agenda"}`:leaveCount?`${leaveCount} ${lang==="zh"?"人請假":"cuti"}`:(lang==="zh"?"今日無待辦":"Tidak ada agenda")}</span></div></section>`;
}
function uiWeekStripHtml(){
  const WK=t("wk");let items="";
  for(let i=0;i<7;i++){
    const dt=new Date(TY,TM-1,TD+i),y=dt.getFullYear(),m=dt.getMonth()+1,d=dt.getDate(),s=gs(y,m,d),key=ek(y,m,d),has=(EVS[key]||[]).length+(getAdminEv(key)||[]).length>0;
    items+=`<button class="week-chip shift-${uiShiftClass(s)}${i===0?" current":""}" data-a="openDate" data-y="${y}" data-m="${m}" data-d="${d}"><span class="week-name">${i===0?(lang==="zh"?"今天":"Hari ini"):WK[dt.getDay()]}</span><strong>${d}</strong><span class="week-shift">${uiShiftShort(s).replace(lang==="zh"?"班":"","")}</span>${has?'<i></i>':''}</button>`;
  }
  return `<section class="week-overview"><div class="section-kicker"><span>${lang==="zh"?"接下來 7 天":"7 hari ke depan"}</span><button data-a="tabCalendar">${lang==="zh"?"查看月曆":"Lihat kalender"} ${uiIcon("arrow",14)}</button></div><div class="week-strip">${items}</div></section>`;
}
function uiWeatherPreviewHtml(){
  if(!wxData)return `<button class="weather-preview is-loading" data-a="tabWeather"><div class="weather-symbol">•••</div><div><strong>${lang==="zh"?"正在取得即時天氣":"Memuat cuaca"}</strong><span>${lang==="zh"?"中央氣象署與即時雨量站":"CWA + stasiun hujan"}</span></div>${uiIcon("chevron",18)}</button>`;
  const d=wxData,now=_wxCurrentView(d),code=now.code===null||now.code===undefined?NaN:Number(now.code),glyph=code===0?"☀":code<=1?"🌤":code<=3?"◐":code>=95?"ϟ":code>=51?"☂":"☁";
  const desc=(lang==="zh"?WXZ:WXD)[now.code]||"";
  return `<button class="weather-preview" data-a="tabWeather"><div class="weather-symbol">${glyph}</div><div class="weather-preview-copy"><span>${lang==="zh"?"目前天氣":"Cuaca sekarang"}</span><strong>${d.temp}° <small>${esc(desc)}</small></strong>${now.note?`<small class="weather-preview-note">${esc(now.note)}</small>`:''}</div><div class="weather-preview-source">${esc(now.sourceLabel)}<br>${d.sourceTime?new Date(d.sourceTime).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}):""}</div>${uiIcon("chevron",18)}</button>`;
}
function uiPayPreviewHtml(y,m){
  const est=calcSalaryEst(y,m),pp=calcPayPeriod(y,m);
  if(!pp)return"";
  if(!est)return `<button class="pay-preview" data-a="tabPay"><div class="pay-preview-icon">${uiIcon("pay",22)}</div><div><span>${lang==="zh"?"本期工時":"Jam periode ini"}</span><strong>${pp.tH}h <small>· ${pp.oH}h ${lang==="zh"?"加班":"lembur"}</small></strong></div>${uiIcon("chevron",18)}</button>`;
  return `<button class="pay-preview" data-a="tabPay"><div class="pay-preview-icon">${uiIcon("pay",22)}</div><div><span>${lang==="zh"?"本期預估實領":"Estimasi gaji bersih"}</span><strong>$${Math.round(est.net).toLocaleString()} <small>· ${est.otH}h ${lang==="zh"?"加班":"lembur"}</small></strong></div>${uiIcon("chevron",18)}</button>`;
}
function uiLeaveSummaryHtml(y,m){
  const isZh=lang==="zh";
  if(!fbUser){
    return `<section class="leave-center leave-center-empty"><div class="leave-center-head"><div><span class="section-label">${isZh?"請假中心":"Pusat cuti"}</span><h3>${isZh?"登入後查看個人請假統計":"Login untuk melihat statistik cuti"}</h3></div>${uiIcon("user",22)}</div><p>${isZh?"請假時數、假別分布、特休餘額與即將到來的請假會集中顯示在這裡。":"Jam cuti, jenis cuti, sisa cuti tahunan, dan jadwal cuti akan tampil di sini."}</p></section>`;
  }
  const dm=dim(y,m),entries=[],days=new Set(),byType={};let total=0,next=null;
  for(let d=1;d<=dm;d++){
    const date=ek(y,m,d),mine=myLeave(date);
    mine.forEach(l=>{
      const h=leaveHoursDetail(l).regularHours,lt=getLT(l.leaveType)||{};
      if(!(h>0))return;
      total+=h;days.add(date);entries.push({date,h,leaveType:l.leaveType,lt});
      const key=l.leaveType||"other";if(!byType[key])byType[key]={h:0,lt};byType[key].h+=h;
      const ts=new Date(date+"T00:00:00+08:00").getTime();
      if(ts>=new Date(TY,TM-1,TD).setHours(0,0,0,0)&&(!next||ts<next.ts))next={ts,date,h,lt,leaveType:l.leaveType};
    });
  }
  const monthLabel=isZh?`${y}年${m}月`:`${m}/${y}`;
  const typeChips=Object.entries(byType).sort((a,b)=>b[1].h-a[1].h).map(([id,v])=>{
    const name=isZh?(v.lt.name||id):(v.lt.nameId||v.lt.name||id);
    const color=v.lt.color||"var(--brand)";
    return `<span class="leave-type-chip" style="--leave-color:${color}"><i></i>${esc(name)} ${Math.round(v.h*10)/10}h</span>`;
  }).join("")||`<span class="leave-none">${isZh?"本月尚無請假紀錄":"Belum ada cuti bulan ini"}</span>`;
  const a=getAL(),annual=a.total>0?`${Math.round(alRem()*10)/10}h`:(isZh?"未設定":"Belum diatur");
  const nextText=next?`${next.date.slice(5).replace('-', '/')} · ${esc(isZh?(next.lt.name||next.leaveType):(next.lt.nameId||next.lt.name||next.leaveType))}`:(isZh?"目前沒有":"Tidak ada");
  return `<section class="leave-center"><div class="leave-center-head"><div><span class="section-label">${isZh?"請假中心":"Pusat cuti"}</span><h3>${monthLabel}</h3></div><button class="leave-calendar-link" data-a="tabCalendar">${isZh?"查看班表":"Lihat jadwal"} ${uiIcon("chevron",15)}</button></div><div class="leave-metrics"><div><strong>${Math.round(total*10)/10}<small>h</small></strong><span>${isZh?"請假時數":"Jam cuti"}</span></div><div><strong>${days.size}</strong><span>${isZh?"請假天數":"Hari cuti"}</span></div><div><strong>${annual}</strong><span>${isZh?"特休餘額":"Sisa tahunan"}</span></div></div><div class="leave-type-list">${typeChips}</div><div class="leave-next"><span>${isZh?"下一筆請假":"Cuti berikutnya"}</span><strong>${nextText}</strong></div></section>`;
}
function effectDescription(v,zh){
 const copy={clear:['日輪・光暈','Cakram & cahaya'],cloud:['多層雲影慢移','Lapisan awan'],fog:['霧幕橫向漫入','Kabut bergulung'],drizzle:['細線雨絲・水珠','Gerimis & tetes'],rain:['斜落雨線','Hujan miring'],heavy:['玻璃水痕・濺水','Aliran & percikan'],wind:['風切・捲動碎葉','Hembusan & daun'],storm:['閃電・延遲雷聲','Kilat & guntur'],typhoon:['陣風雨牆・飛散物','Dinding hujan'],hail:['近景撞擊・裂紋復原','Benturan & retakan'],snow:['六角雪晶慢落','Kristal salju'],cold:['霜枝生長・凝結','Embun & kristal es'],heat:['熱氣波紋・灼光','Riak udara panas'],earthquake:['震動・揚塵示意','Guncangan & debu']};
 return (copy[v]||['',''])[zh?0:1];
}
function natureControlsHtml(){
  const zh=lang==='zh',quality=WxFx.getQuality(),volume=Math.round(WxSfx.getVolume()*100),buttonVolume=Math.round(WxSfx.getButtonVolume()*100),master=isFxMasterEnabled(),adminEnabled=isFxAdminEnabled(),enabled=master&&adminEnabled;
  return `<section class="nature-controls"><div class="nature-controls-head"><span class="nature-emblem" aria-hidden="true">${studioIcon('sun',22)}</span><div><h3>${zh?'全畫面沉浸光景':'Suasana layar penuh'}</h3><p>${zh?'日夜光景・當地氣象・四季生態':'Cahaya, cuaca lokal & ekologi musim'}</p></div><span class="nature-live">${zh?'情境播放':'Suasana'}</span></div><button class="nature-master" onclick="setUserPref('visualFx',!isFxMasterEnabled())" role="switch" aria-checked="${enabled}" ${adminEnabled?'':'disabled'}><span><b>${zh?'沉浸光景':'Suasana imersif'}</b><small>${!adminEnabled?(zh?'管理員已停用':'Dinonaktifkan admin'):enabled?(zh?'光影隨天氣與季節流動':'Cahaya mengikuti cuaca dan musim'):(zh?'已關閉，輕觸恢復':'Dimatikan; ketuk untuk aktif')}</small></span><span class="status-switch${enabled?' on':''}" aria-hidden="true"><i></i></span></button>${uiAtmosphereSceneHtml()}<p class="nature-observation-state" data-nature-evidence role="status"></p><details class="nature-adjustments"><summary>${zh?'光景與聲音設定':'Pengaturan suasana & suara'}</summary><div class="nature-level" role="group" aria-label="${zh?'動畫密度':'Kepadatan animasi'}">${[['subtle','輕柔','Lembut'],['balanced','自然','Alami'],['rich','沉浸','Imersif']].map(([v,z,id])=>`<button onclick="WxFx.setQuality('${v}');render()" aria-pressed="${quality===v}" class="${quality===v?'active':''}">${zh?z:id}</button>`).join('')}</div><label class="nature-volume"><span>${zh?'環境音量':'Volume'}</span><input type="range" min="0" max="100" value="${volume}" aria-label="${zh?'環境音量':'Volume ambience'}" oninput="WxSfx.setVolume(this.value/100);this.nextElementSibling.value=this.value+'%'"/><output>${volume}%</output></label><label class="nature-volume"><span>${zh?'按鍵音量':'Volume tombol'}</span><input type="range" min="0" max="100" value="${buttonVolume}" aria-label="${zh?'按鍵音量':'Volume tombol'}" oninput="WxSfx.setButtonVolume(this.value/100);this.nextElementSibling.value=this.value+'%'"/><output>${buttonVolume}%</output></label><small class="nature-audio-status">${WxSfx.isMuted()?(zh?'已靜音，開啟上方聲音開關即可聆聽':'Aktifkan suara di atas untuk mendengar'):(zh?'自然錄音與情境擬音依模式切換':'Rekaman mengikuti cuaca dan waktu')}</small></details><details class="nature-theatre-menu"><summary><span>${zh?'體驗氣象劇場':'Teater cuaca'}</span><small>${zh?'14 種全畫面情境・手動試播':'14 simulasi layar penuh'}</small></summary><div class="nature-previews"><span>${zh?'氣象劇場 · 全畫面 20 秒':'Pratinjau layar penuh 20 dtk'}</span>${[['clear','晴空','Cerah'],['cloud','雲層','Awan'],['fog','濃霧','Kabut'],['drizzle','細雨','Gerimis'],['rain','降雨','Hujan'],['heavy','豪雨','Hujan lebat'],['wind','強風','Angin'],['storm','雷雨','Badai'],['typhoon','颱風','Topan'],['hail','冰雹','Hujan es'],['snow','飄雪','Salju'],['cold','寒流','Dingin'],['heat','熱浪','Panas'],['earthquake','地震情境','Simulasi gempa']].map(([v,z,id])=>`<button data-effect="${v}" aria-pressed="false" onclick="previewNature('${v}',this)" ${enabled&&isFxEnabled('weather')?'':'disabled'}><span class="effect-tile-icon">${studioIcon(({clear:'sun',cloud:'cloud',rain:'rain',wind:'wind',storm:'storm',drizzle:'rain',heavy:'rain',typhoon:'typhoon',hail:'hail',snow:'snow',fog:'fog',heat:'sun',cold:'snow',earthquake:'quake'})[v],22)}</span><span class="effect-copy"><b>${zh?z:id}</b><small>${effectDescription(v,zh)}</small></span><span class="effect-play" aria-hidden="true">↗</span></button>`).join('')}</div></details><div class="nature-seasons" aria-label="${zh?'四季預覽':'Pratinjau musim'}">${[['spring','春','Semi'],['summer','夏','Panas'],['autumn','秋','Gugur'],['winter','冬','Dingin']].map(([v,z,id])=>`<button onclick="previewNatureSeason('${v}',this)" ${enabled?'':'disabled'}>${zh?z:id}</button>`).join('')}</div><div class="nature-visibility-controls" role="group" aria-label="${zh?'光景分類開關':'Sakelar suasana'}">${[['weather','天氣','Cuaca'],['seasonal','四季','Musim'],['animals','生態','Satwa']].map(([key,z,id])=>`<button onclick="setUserPref('fxDetail.${key}',!isFxEnabled('${key}'))" aria-pressed="${isFxEnabled(key)}" ${enabled?'':'disabled'}><i></i>${zh?z:id}</button>`).join('')}</div><div class="nature-resource-links"><button class="nature-photo-retry" type="button" onclick="WxFx.refresh()">${zh?'重新整理光景':'Segarkan suasana'}</button><p class="nature-preview-state" role="status"></p><a href="./images/nature-photo/ATTRIBUTION.md" target="_blank" rel="noopener">${zh?'攝影素材來源與限制':'Photo sources & limits'} ↗</a><a href="./audio/nature/ATTRIBUTION.md" target="_blank" rel="noopener">${zh?'錄音來源與授權':'Sumber & lisensi rekaman'} ↗</a></div></section>`;
}
function previewNature(mode,button){
  WxFx.preview(mode);experiencePreviewLabel(button,lang==='zh'?(mode==='earthquake'?'地震情境示意，非即時警報；20 秒後恢復，可隨時結束。':'全畫面情境示意，20 秒後恢復實際資料對應的情境。'):'Simulasi layar penuh; bukan peringatan langsung. Kembali setelah 20 detik.');
}
function uiMoreHtml(y,m){
  const zh=lang==='zh',lunarOn=!!S.showLunar,soundOn=!WxSfx.isMuted(),appearance=typeof MyShiftAppearance!=='undefined'?MyShiftAppearance.get():'auto';
  const row=(action,icon,title,sub)=>`<button class="settings-row" data-a="${action}"><span class="settings-row-icon">${uiIcon(icon,20)}</span><span class="settings-row-copy"><strong>${title}</strong><small>${sub}</small></span>${uiIcon('chevron',17)}</button>`;
  return `<section class="theme-panel"><h3>${zh?'介面外觀':'Tampilan'}</h3><p>${zh?'日間清晰、夜間柔和；自動模式依所在地日出日落切換（無定位時 05:00／19:00）。':'Mode otomatis mengikuti matahari terbit/terbenam (tanpa lokasi: 05.00 / 19.00).'}</p><div class="theme-choices" role="group" aria-label="${zh?'外觀模式':'Mode tampilan'}">${[['auto',zh?'自動':'Otomatis','clock'],['light',zh?'日間':'Terang','sun'],['dark',zh?'夜間':'Gelap','moon']].map(([value,label,icon])=>`<button type="button" onclick="MyShiftAppearance.set('${value}')" aria-pressed="${appearance===value}">${studioIcon(icon,16)}${label}</button>`).join('')}</div></section><section class="quick-controls"><h2 class="settings-group-title">${zh?'偏好設定':'Preferensi'}</h2><div class="quick-control-card language-control"><span class="quick-control-label">${zh?'顯示語言':'Bahasa'}</span><div class="segmented-language" role="group" aria-label="${zh?'顯示語言':'Bahasa'}"><button class="${lang==='zh'?'active':''}" data-a="lzh" aria-pressed="${lang==='zh'}">中文</button><button class="${lang==='id'?'active':''}" data-a="lid" aria-pressed="${lang==='id'}">Indonesia</button></div></div><button class="quick-control-card" data-a="lunar" role="switch" aria-checked="${lunarOn}"><span class="quick-control-icon">${uiIcon('moon',20)}</span><span class="quick-control-copy"><b>${zh?'農曆與宜忌':'Kalender lunar'}</b><small>${lunarOn?(zh?'在班表中顯示':'Tampil di kalender'):(zh?'目前隱藏':'Disembunyikan')}</small></span><span class="status-switch${lunarOn?' on':''}" aria-hidden="true"><i></i></span></button><button class="quick-control-card" data-a="sfx" role="switch" aria-checked="${soundOn}"><span class="quick-control-icon">${uiIcon('sound',20)}</span><span class="quick-control-copy"><b>${zh?'真實自然音與按鍵聲':'Suara alam & tombol'}</b><small>${soundOn?(zh?'已開啟':'Aktif'):(zh?'已靜音':'Dimatikan')}</small></span><span class="status-switch${soundOn?' on':''}" aria-hidden="true"><i></i></span></button></section>${uiUnitControlHtml()}${uiFeatureDirectoryHtml()}${natureControlsHtml()}${uiLeaveSummaryHtml(y,m)}<section class="settings-panel"><div class="settings-group"><h2 class="settings-group-title">${zh?'班表工具':'Alat jadwal'}</h2>${row('stats','chart',zh?'年度統計':'Statistik tahunan',zh?'班別、工時、加班與請假':'Shift, jam, lembur dan cuti')}${row('share','share',zh?'分享班表':'Bagikan jadwal',zh?'儲存目前月份的班表圖片':'Ekspor gambar kalender bulan ini')}${row('help','help',zh?'使用說明':'Bantuan',zh?'功能、標記與資料來源':'Fitur, tanda dan sumber data')}</div><div class="settings-group"><h2 class="settings-group-title">${zh?'天氣與通知':'Cuaca & notifikasi'}</h2>${row('prefs','settings',zh?'天氣與警報設定':'Cuaca & peringatan',zh?'定位、通知、動畫與音效':'Lokasi, notifikasi, animasi dan suara')}</div>${isAdmin()?`<div class="settings-group"><h2 class="settings-group-title">${zh?'單位管理':'Administrasi unit'}</h2>${row('leavesOv','calendar',zh?'單位請假總覽':'Ringkasan cuti unit',zh?'請假名單、時數與人力':'Nama, jam cuti dan tenaga')}</div>`:''}<div class="settings-group danger-zone">${row('reset','refresh',zh?'重新設定輪班':'Atur ulang shift',zh?'重新選擇班制與輪班位置':'Pilih kembali pola dan posisi shift')}</div></section>`;
}
function rCal(){
  const r=rot(),c=cyc(),y=S.yr,m=S.mo,dm=dim(y,m),fd=fdw(y,m),ic=y===TY&&m===TM;
  const st={};for(let d=1;d<=dm;d++){const s=gs(y,m,d);if(s)st[s]=(st[s]||0)+1}
  const wk=Object.entries(st).filter(([s])=>s!=="休").reduce((a,[,v])=>a+v,0);
  const WK=t("wk");
  let cells="";for(let i=0;i<fd;i++)cells+=`<div></div>`;
  const pd5=getPayDay(y,m,5),pd20=getPayDay(y,m,20);
  for(let d=1;d<=dm;d++){const s=gs(y,m,d),td=ic&&d===TD,hol=gh(y,m,d),ev=EVS[ek(y,m,d)]||[],he=ev.length>0,dayAL=ALD[ek(y,m,d)],aev=hasAdminEv(ek(y,m,d)),dw=new Date(y,m-1,d).getDay(),isOff=(dw===0||dw===6||isTWOff(y,m,d)),isPay=(d===pd5||d===pd20),isAdj=!!SHIFT_OV[ek(y,m,d)];
    cells+=`<div class="day ${SC[s]}${td?' today':''}${he?' has-ev':''}${aev?' admin-ev':''}${isPay?' pay-day':''}" data-a="open" data-d="${d}"><span class="num">${d}</span><span class="sn">${sf(s)}</span>${S.showLunar?lunarCellText(y,m,d):""}${isAdj?'<span style="position:absolute;top:1px;right:2px;font-size:9px;line-height:1" title="已調班">🔄</span>':''}${td?`<span class="td">${lang==="zh"?"今天":"TODAY"}</span>`:''}${d===pd5?'<span class="pay-tag">💰</span>':''}${d===pd20?'<span class="pay-tag">🏆</span>':''}${he?`<div class="evb">${ev.length}</div>`:''}${isOff?'<span class="hol-dot"></span>':''}${dayAL?'<span class="al-dot"></span>':''}${(()=>{const lc=getLeaves(ek(y,m,d)),n=new Set(lc.filter(isRegularLeave).map(x=>x.uid)).size;return n?`<span class="leave-badge">${n}</span>`:""})()}</div>`}
  const isPast=(dd)=>y<TY||(y===TY&&m<TM)||(y===TY&&m===TM&&dd<TD);
  const mh=[];for(let d=1;d<=dm;d++){if(isPast(d))continue;const h=gh(y,m,d);if(h)mh.push(`${m}/${d} ${h}`)}
  let holH=mh.length?`<div class="hol-strip">🎌 ${mh.join("　")}</div>`:"";
  let lvParts=[];for(let d=1;d<=dm;d++){if(isPast(d))continue;const lv=getLeaves(ek(y,m,d)),n=new Set(lv.filter(isRegularLeave).map(x=>x.uid)).size;if(n)lvParts.push(`${m}/${d} ${n}${lang==="zh"?"人請假":" cuti"}`)}
  let adParts=[];for(let d=1;d<=dm;d++){if(isPast(d))continue;const ae=getAdminEv(ek(y,m,d));if(ae.length)ae.forEach(t=>adParts.push(`${m}/${d} ${en(t)}`))}
  if(adParts.length)holH+=`<div class="hol-strip" style="background:rgba(198,40,40,.06);border-left-color:var(--red);color:var(--red)">📢 ${adParts.join("　")}</div>`;
  if(lvParts.length)holH+=`<div class="hol-strip" style="background:var(--amber-l);border-left-color:var(--amber);color:#b36b00;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px">📋 ${lvParts.map(p=>`<span style="white-space:nowrap">${p}</span>`).join("")}</div>`;
  const rems=[];for(let d=1;d<=dm;d++){if(isPast(d))continue;const evs=EVS[ek(y,m,d)];if(evs&&evs.length){const s=gs(y,m,d),dw=new Date(y,m-1,d).getDay();evs.forEach(eid=>rems.push({d,dw,shift:sf(s),eid}))}}
  let remH="";if(rems.length){remH=`<div class="rem-sec"><div class="rem-title">${t("rem")}</div><div class="rem-list">${rems.map(r=>{const nm=r.eid==="custom"&&NOTES[ek(y,m,r.d)]?esc(NOTES[ek(y,m,r.d)]):r.eid==="typhoon"&&TYD[ek(y,m,r.d)]?`${en(r.eid)} ${TYD[ek(y,m,r.d)]}h`:en(r.eid);return`<div class="rem-item" data-a="open" data-d="${r.d}"><div class="rem-date"><div class="d">${r.d}</div><div class="w">${WK[r.dw]}</div></div><div class="rem-info"><div class="rem-name">${nm}</div><div class="rem-shift">${r.shift}</div></div><div style="font-size:16px">${EE[r.eid]||"📌"}</div></div>`}).join("")}</div></div>`}
  let chips=Object.entries(st).map(([s,n])=>`<div class="dash-item"><div class="dash-val ${SC[s]}">${n}</div><div class="dash-lbl">${sf(s)}</div></div>`).join("");
  chips+=`<div class="dash-item"><div class="dash-val w">${wk}</div><div class="dash-lbl">${t("workD")}</div></div>`;
  const hH="";
  const alH=getAL().total>0?`<div class="al-bar fi" data-a="alEdit" style="cursor:pointer"><span class="al-bar-label">${studioIcon("leave",16)} ${t("alRem")} (${alYRange(curALY())})</span><span class="al-bar-val">${alRem()} ${t("hr")}</span></div>`:`<div class="al-bar fi" data-a="alEdit" style="cursor:pointer;background:rgba(76,175,80,.08);color:var(--green);font-weight:600;justify-content:center;text-align:center"><span>${studioIcon("leave",16)} ${lang==="zh"?`點此設定 ${curALY()+1} 年度特休時數`:`Atur cuti tahun ${curALY()+1}`}</span></div>`;
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent),showI=(!!DP||isIOS)&&!S.instH;
  let instH="";if(showI){instH=`<div class="install-wrap"><div class="install-card"><img class="install-icon" src="${IMG.icon}"><div class="install-info"><div class="install-title">${t("instT")}</div><div class="install-sub">${DP?t("instS"):t("instSi")}</div></div>${DP?`<button class="install-btn" data-a="inst">${t("instB")}</button>`:''}<button class="install-x" data-a="hideI">✕</button></div></div>`}
  const ml=lang==="zh"?`${y}年${m}月`:`${m}/${y}`;
  let todayBarH="";if(ic){const ts=gs(TY,TM,TD);if(ts){const tImg=SI[ts]||"";const tsName=sf(ts);
    let restInfo="",restDays=0;
    const _isOff=(y2,m2,d2)=>{if(gs(y2,m2,d2)==="休")return true;const ml2=myLeave(ek(y2,m2,d2));let lh=0;ml2.forEach(l=>lh+=l.hours||0);return lh>=8};
    if(!_isOff(TY,TM,TD)){for(let dd=1;dd<=30;dd++){const fd=new Date(TY,TM-1,TD+dd);if(_isOff(fd.getFullYear(),fd.getMonth()+1,fd.getDate())){restDays=dd;restInfo=(lang==="zh"?`${dd}天後休`:`${dd} hari lagi libur`);break}}}
    else{let streak=0;for(let dd=0;dd<=14;dd++){const fd=new Date(TY,TM-1,TD+dd);if(_isOff(fd.getFullYear(),fd.getMonth()+1,fd.getDate()))streak++;else break}if(streak>1)restInfo=(lang==="zh"?"連休 "+streak+" 天":"Libur "+streak+" hari");else restInfo=(lang==="zh"?"今天休假":"Hari ini libur")}
    let apd5=getPayDay(TY,TM,5),apd20=getPayDay(TY,TM,20);
    let payDay5=apd5-TD,payDay20=apd20-TD;
    if(payDay5<0){const nm=TM===12?1:TM+1,ny=TM===12?TY+1:TY;payDay5=getPayDay(ny,nm,5)+dim(TY,TM)-TD}
    if(payDay20<0){const nm=TM===12?1:TM+1,ny=TM===12?TY+1:TY;payDay20=getPayDay(ny,nm,20)+dim(TY,TM)-TD}
    const payInfo=payDay5<=7?(lang==="zh"?`💰 ${payDay5===0?"今天發薪":payDay5+"天後發薪"}`:`💰 ${payDay5===0?"Gaji hari ini":payDay5+" hari lagi gaji"}`):(payDay20<=7?(lang==="zh"?`🏆 ${payDay20===0?"今天績效獎金":payDay20+"天後績效獎金"}`:`🏆 ${payDay20===0?"Bonus hari ini":payDay20+" hari lagi bonus"}`):"");
    todayBarH=`<div class="today-bar fi"><div class="today-bar-main"><div class="today-bar-shift"><img src="${tImg}"><span>${TM}/${TD} ${tsName}</span></div><div class="today-bar-rest">${restInfo}</div></div>${payInfo?`<div class="today-bar-pay">${payInfo}</div>`:""}</div>`}}
  const topMeta=`${(RN[lang]&&RN[lang][S.rt])||S.rt||""}${S.unit&&S.unit!=="__all"?" · "+S.unit:S.unit==="__all"?" · "+(lang==="zh"?"全部單位":"All Units"):""}`;
  const monthHeading=uiScreenHeading(ml,lang==="zh"?"點選日期可查看班別、請假與標記事項":"Ketuk tanggal untuk detail",`<button class="text-action" data-a="today">${lang==="zh"?"回到本月":"Bulan ini"}</button>`);
  const calendarPanel=`${monthHeading}<section class="calendar-shell" aria-label="${ml}"><div class="mnav"><button class="mnav-btn" data-a="prev" aria-label="${lang==="zh"?"上個月":"Previous month"}">‹</button><div class="mnav-title"><span>${ml}</span><small>${lang==="zh"?"輪班月曆":"Shift calendar"}</small></div><button class="mnav-btn" data-a="next" aria-label="${lang==="zh"?"下個月":"Next month"}">›</button></div>${S.showLunar?lunarTodayStrip():""}<div class="wk-row">${WK.map((w,i)=>`<div class="wk-cell${i===0||i===6?" we":""}">${w}</div>`).join("")}</div><div class="cal fi">${cells}</div></section>${holH}${remH}<div class="dash fi">${chips}</div>`;
  let tabContent="";
  if(UI_TAB==="calendar"){
    tabContent=calendarPanel;
  }else if(UI_TAB==="pay"){
    tabContent=`${uiScreenHeading(lang==="zh"?"薪資中心":"Pusat gaji",lang==="zh"?"依公司週期彙整工時、加班與預估實領":"Ringkasan jam kerja dan estimasi gaji",`<button class="icon-action" data-a="salOpen">${uiIcon("settings",18)}</button>`)}${payCardHtml(y,m)}${salaryEstHtml(y,m)}${alH}<div class="dash fi">${chips}</div>`;
  }else if(UI_TAB==="weather"){
    tabContent=`${uiScreenHeading(lang==="zh"?"天氣與災防":"Cuaca & peringatan",lang==="zh"?"官方警特報、即時雨量、預報與潮汐":"Peringatan resmi, hujan, prakiraan, pasang",`<button class="icon-action" data-a="prefs">${uiIcon("settings",18)}</button>`)}${typeof notifyCtaHtml==='function'?notifyCtaHtml():''}${typeof wxAlertHtml==='function'?wxAlertHtml():''}${rainWarnHtml()}${typeof wxHtml==='function'?wxHtml():''}`;
  }else if(UI_TAB==="more"){
    tabContent=`${uiScreenHeading(lang==="zh"?"功能與設定":"Fitur & pengaturan",lang==="zh"?"農曆、語言、請假統計、分享與帳號集中管理":"Kalender lunar, bahasa, cuti, berbagi dan akun")}${uiMoreHtml(y,m)}${fbBarHtml()}`;
  }else{
    tabContent=`${uiTodayHeroHtml()}${uiQuickToolsHtml()}${uiDayFocusHtml()}${uiAtmosphereSceneHtml()}${typeof notifyCtaHtml==='function'?notifyCtaHtml():''}${typeof wxAlertHtml==='function'?wxAlertHtml():''}${rainWarnHtml()}${uiWeekStripHtml()}${remH}${uiWeatherPreviewHtml()}${uiPayPreviewHtml(y,m)}${todayBarH}`;
  }
  return `<div class="app-shell" data-screen="${UI_TAB}">${uiHeaderHtml()}<main class="app-main screen-${UI_TAB}">${tabContent}<div class="content-end-space"></div></main>${uiBottomNavHtml()}${instH}</div>`;

}

// ═══════════════════════════════════════════════════════════════
// WIDGET MODE — 用 URL 參數 ?w=1 開啟，顯示巨型今日班別
// 使用方式：把 https://你的網址/?w=1 加入主畫面，當成第二個捷徑
// 完全離線運作，不需登入也能看（只要本地已設定過班別）
// ═══════════════════════════════════════════════════════════════
function rWidget(){
  const s=gs(TY,TM,TD);
  // 顏色對應（與月曆同色系）
  const bg={"早":"#b3e5fc","晚":"#d1c4e9","中":"#ffe0b2","休":"#e0e0e0"};
  const tx={"早":"#01579b","晚":"#311b92","中":"#e65100","休":"#424242"};
  // 若未設定班別 → 引導回主 app
  if(!s){
    return`<div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;background:#f5f5f5;text-align:center">
      <div style="font-size:60px;margin-bottom:20px">⚙️</div>
      <div style="font-size:18px;font-weight:700;color:#333;margin-bottom:10px">${lang==="zh"?"尚未設定班別":"Belum atur shift"}</div>
      <div style="font-size:13px;color:#666;margin-bottom:30px;line-height:1.6">${lang==="zh"?"請先到主畫面完成輪班規則設定":"Buka aplikasi utama untuk atur shift dulu"}</div>
      <a href="./" style="background:#00897b;color:#fff;padding:14px 32px;border-radius:10px;font-size:14px;font-weight:700;text-decoration:none">${lang==="zh"?"開啟主畫面":"Buka Aplikasi"}</a>
    </div>`;
  }
  const WK=t("wk"),dw=new Date(TY,TM-1,TD).getDay();
  const dateStr=lang==="zh"?`${TY}年${TM}月${TD}日 週${WK[dw]}`:`${WK[dw]}, ${TD}/${TM}/${TY}`;
  // 明天班別預覽
  const tom=new Date(TY,TM-1,TD+1),ts=gs(tom.getFullYear(),tom.getMonth()+1,tom.getDate());
  const tomLabel=ts?(SE[ts]||"")+sf(ts):"";
  // 距下次休假天數
  let nextOff="";
  if(s!=="休"){
    for(let dd=1;dd<=30;dd++){
      const fd=new Date(TY,TM-1,TD+dd);
      if(gs(fd.getFullYear(),fd.getMonth()+1,fd.getDate())==="休"){
        nextOff=lang==="zh"?`再 ${dd} 天放假`:`${dd} hari lagi libur`;break;
      }
    }
  }else{
    // 今天休假 → 算連續休假還剩幾天
    let streak=1;
    for(let dd=1;dd<=14;dd++){
      const fd=new Date(TY,TM-1,TD+dd);
      if(gs(fd.getFullYear(),fd.getMonth()+1,fd.getDate())==="休")streak++;else break;
    }
    nextOff=streak>1?(lang==="zh"?`連休 ${streak} 天`:`Libur ${streak} hari`):(lang==="zh"?"今天休假":"Hari ini libur");
  }
  // 發薪/獎金倒數
  const pd5=getPayDay(TY,TM,5),pd20=getPayDay(TY,TM,20);
  let payD5=pd5-TD,payD20=pd20-TD;
  if(payD5<0){const nm=TM===12?1:TM+1,ny=TM===12?TY+1:TY;payD5=getPayDay(ny,nm,5)+dim(TY,TM)-TD}
  if(payD20<0){const nm=TM===12?1:TM+1,ny=TM===12?TY+1:TY;payD20=getPayDay(ny,nm,20)+dim(TY,TM)-TD}
  const payTxt=payD5<=7?`💰 ${payD5===0?(lang==="zh"?"今天發薪":"Gajian"):(payD5+(lang==="zh"?" 天後發薪":" hari lagi gaji"))}`:payD20<=7?`🏆 ${payD20===0?(lang==="zh"?"今天績效":"Bonus"):(payD20+(lang==="zh"?" 天後績效":" hari lagi bonus"))}`:"";
  // 節日提醒
  const hol=gh(TY,TM,TD);
  return`<div style="min-height:100vh;display:flex;flex-direction:column;background:${bg[s]||'#f5f5f5'};color:${tx[s]||'#333'};padding:0;position:fixed;inset:0;overflow:auto">
    <div style="text-align:right;padding:12px 16px"><a href="./" style="color:${tx[s]};opacity:.6;font-size:12px;text-decoration:none;background:rgba(255,255,255,.5);padding:6px 12px;border-radius:14px">${lang==="zh"?"完整版 ›":"Full ›"}</a></div>
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center">
      <div style="font-size:14px;font-weight:600;opacity:.7;margin-bottom:8px">${dateStr}</div>
      ${hol?`<div style="font-size:12px;font-weight:700;color:#c62828;background:rgba(255,255,255,.6);padding:4px 12px;border-radius:12px;margin-bottom:18px">🎌 ${hol}</div>`:'<div style="height:18px"></div>'}
      <div style="font-size:120px;line-height:1;margin-bottom:10px">${SE[s]||""}</div>
      <div style="font-size:64px;font-weight:900;letter-spacing:6px;line-height:1">${sf(s)}</div>
      ${nextOff?`<div style="font-size:15px;font-weight:600;opacity:.75;margin-top:24px">${nextOff}</div>`:""}
      ${tomLabel?`<div style="font-size:13px;opacity:.65;margin-top:6px">${lang==="zh"?"明天":"Besok"}：${tomLabel}</div>`:""}
      ${payTxt?`<div style="font-size:14px;font-weight:700;margin-top:18px;background:rgba(255,255,255,.6);padding:6px 14px;border-radius:14px">${payTxt}</div>`:""}
    </div>
    <div style="text-align:center;padding:16px;font-size:10px;opacity:.4">${lang==="zh"?"我的班表 · 今日顯示":"My Shift · Today"}</div>
  </div>`;
}

function rMod(){
  const{y,m,d}=S.modal,s=gs(y,m,d),hol=gh(y,m,d),ev=EVS[ek(y,m,d)]||[],dw=new Date(y,m-1,d).getDay();
  const WK=t("wk");const bg={"早":"rgba(0,77,86,.08)","晚":"var(--sec-l)","中":"rgba(158,96,0,.06)","休":"var(--green-l)"};
  let holL=hol?`<div style="padding:8px 10px;border-radius:8px;background:var(--red-l);margin-bottom:8px;font-size:11px;color:var(--red);font-weight:600">🎌 ${hol}</div>`:"";
  const evR=(EI.filter(id=>!ADMIN_EV.includes(id))).map(id=>{const a=ev.includes(id);return`<button class="ev-item${a?' on':''}" data-a="tev" data-eid="${id}"><span class="ev-emoji">${EE[id]}</span><span class="ev-name">${en(id)}</span><div class="ev-check">${a?'✓':''}</div></button>`}).join("");
  const ds=lang==="zh"?`${m}月${d}日 週${WK[dw]}`:`${WK[dw]}, ${d}/${m}/${y}`;
  const hasAL=ev.includes("annualL");const dayAL=ALD[ek(y,m,d)]||0;
  let alP="";if(hasAL){let opts="";for(let h=0.5;h<=12;h+=0.5){opts+=`<option value="${h}"${h===dayAL?' selected':''}>${h} ${t("hr")}</option>`}alP=`<div class="al-pick"><label>🌴 ${t("alPick")} (${t("alRem")}: ${alRem()}${t("hr")})</label><select id="alSel" data-a="alh">${opts}</select></div>`}
  const hasCust=ev.includes("custom");const custTxt=NOTES[ek(y,m,d)]||"";
  let custP="";if(hasCust){custP=`<div class="al-pick" style="border-color:var(--pri)"><label>📝 ${lang==="zh"?"備註內容":"Isi catatan"}</label><input type="text" id="custIn" value="${esc(custTxt)}" placeholder="${lang==="zh"?"輸入備註...":"Tulis catatan..."}" maxlength="50" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;font-size:13px;margin-top:4px" oninput="NOTES['${ek(y,m,d)}']=this.value;sNotes()"></div>`}
  const hasTy=ev.includes("typhoon");const dayTy=TYD[ek(y,m,d)]||0;
  let tyP="";if(hasTy){const meta=TYM[ek(y,m,d)]||{};let opts="";for(let h=0.5;h<=12;h+=0.5){opts+=`<option value="${h}"${h===dayTy?' selected':''}>${h} ${t("hr")}</option>`}
    const src=meta.auto?`<div class="disaster-source">${lang==="zh"?"依人事總處停班公告自動建立":"Otomatis dari pengumuman DGPA"}${meta.text?`：${esc(meta.text)}`:""}</div>`:"";
    const pol=(SAL&&SAL.disasterPolicy)||'normalOnly',polText=lang==="zh"?(pol==='unpaid'?'依設定不給薪':pol==='normalOnly'?'只給正常 8h、不計排定加班':'本薪與排定加班照給、不列請假扣款'):(pol==='unpaid'?'tidak dibayar':pol==='normalOnly'?'hanya jam normal':'dibayar penuh');
    tyP=`<div class="al-pick disaster-pick"><label>🌀 ${lang==="zh"?"颱風假（停班）時數":"Jam Libur Topan"}</label><select id="tySel" data-a="tyh" style="margin-top:4px">${opts}</select>${src}<button type="button" class="disaster-worked${meta.worked?' on':''}" data-a="tyw" aria-pressed="${!!meta.worked}"><i></i><span><b>${lang==="zh"?"停班日仍出勤":"Tetap masuk kerja"}</b><small>${lang==="zh"?(meta.worked?"已標記出勤：不列天災假，依設定倍率計出勤加給":"未出勤：依公司政策給薪"):(meta.worked?"Ditandai masuk":"Tidak masuk")}</small></span></button><div style="font-size:10px;color:var(--tx3);margin-top:6px;line-height:1.5">${lang==="zh"?`薪資：${polText}（勞動部天然災害要點第 7 點：未出勤宜不扣薪，出勤宜加給）。可在薪資規則修改。`:`Gaji: ${polText}.`}</div></div>`}
  return`<div class="modal-bg" data-a="close"><div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="day-dialog-title" onclick="event.stopPropagation()"><div class="modal-handle"></div><div class="modal-title" id="day-dialog-title">${ds}</div>${uiDaySheetNavigationHtml()}${uiDaySheetDateControlHtml(y,m,d)}
  <div class="modal-shift" style="background:${bg[s]||'var(--pri-l)'}"><img src="${SI[s]}" style="width:28px;height:28px;border-radius:8px"><div class="modal-shift-name">${sf(s)}</div></div>${calendarDaySummaryHtml(y,m,d)}${shiftAdjHtml(y,m,d)}${(()=>{try{return modalLeaveHtml(y,m,d)}catch(e){return'<div style="color:red;font-size:11px">Leave error: '+e.message+'</div>'}})()}${adminEvModalHtml(y,m,d)}<div class="modal-divider"></div><div class="modal-section" id="day-event-section">${t("mark")}</div><div class="ev-list">${evR}</div>${alP}${tyP}${custP}${S.showLunar?lunarModalBlock(y,m,d):""}
  <button class="modal-done" data-a="close">${t("done")}</button></div></div>`}

// ═══ 調班 UI ═══
function shiftAdjHtml(y,m,d){
  const isZh=lang==="zh";
  const key=ek(y,m,d);
  const orig=gsOrig(y,m,d);         // 公式原本的班
  const isOv=!!SHIFT_OV[key];        // 是否已調班
  const cur=SHIFT_OV[key]||orig;     // 目前顯示的班
  if(orig===null)return"";           // 還沒設定班表時不顯示
  const opts=[["早",isZh?"早班":"Pagi"],["中",isZh?"中班":"Siang"],["晚",isZh?"晚班":"Malam"],["休",isZh?"休假":"Libur"]];
  const btns=opts.map(([v,label])=>{
    const on=cur===v;
    return`<button type="button" aria-pressed="${on}" onclick="doShiftAdj('${key}','${v}')" style="flex:1;padding:8px 4px;border-radius:6px;border:1.5px solid ${on?'var(--pri)':'#ddd'};background:${on?'var(--pri)':'var(--card)'};color:${on?'var(--on-brand)':'var(--tx)'};font-size:12px;font-weight:${on?'700':'500'};cursor:pointer">${label}</button>`;
  }).join("");
  const origLabel={"早":isZh?"早班":"Pagi","中":isZh?"中班":"Siang","晚":isZh?"晚班":"Malam","休":isZh?"休假":"Libur"}[orig]||orig;
  return`<div class="al-pick" id="day-shift-section" style="border-color:#f57c00;background:rgba(245,124,0,.05)">
    <label style="color:var(--amber)">🔄 ${isZh?"調班（特殊狀況改這天班別）":"Ubah Shift Hari Ini"}</label>
    <div style="display:flex;gap:4px;margin-top:6px">${btns}</div>
    ${isOv?`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px"><span style="font-size:10px;color:var(--tx3)">${isZh?"原班表為「"+origLabel+"」":"Asli: "+origLabel}</span><button onclick="doShiftAdj('${key}','')" class="control-secondary" style="background:var(--surface-3);color:var(--ink);border:none;padding:4px 10px;border-radius:4px;font-size:10px;cursor:pointer">${isZh?"↩ 還原原班":"↩ Reset"}</button></div>`:`<div style="font-size:10px;color:var(--tx3);margin-top:6px">${isZh?"點上方按鈕即可把這天改成其他班別，只影響這一天。會自動重算工時與薪資。":"Klik untuk ubah shift hari ini saja."}</div>`}
  </div>`;
}
// 執行調班：覆寫某天班別並重新渲染
function doShiftAdj(key,val){
  const[y,m,d]=key.split("-").map(Number);
  // 若改成的班別 = 公式原本的班，視為還原（不留覆寫，保持資料乾淨）
  const orig=gsOrig(y,m,d);
  if(val&&val===orig){delete SHIFT_OV[key];sShiftOv()}
  else{setShiftOv(y,m,d,val)}
  render();
}

function fbBarHtml(){
  const zh=lang==='zh';
  if(!fbUser)return `<section class="account-card signed-out"><span class="account-avatar">${uiIcon('user',23)}</span><span class="account-copy"><strong>${zh?'讓班表隨你同步':'Sinkronkan jadwal Anda'}</strong><small>${zh?'登入以備份班表與請假資料':'Login untuk mencadangkan jadwal dan cuti'}</small></span><button class="account-login" onclick="fbLogin()" id="loginBtn" ${fbLoginPending?'disabled':''}>${fbLoginPending?(zh?'登入中…':'Memuat…'):(zh?'Google 登入':'Login Google')}</button></section>`;
  const name=fbUser.displayName||fbUser.email||'',pic=fbUser.photoURL?`<img src="${esc(fbUser.photoURL)}" alt="" referrerpolicy="no-referrer">`:uiIcon('user',23);
  const busy=fbLoginPending||fbLogoutPending;
  return `<section class="account-card" aria-busy="${busy}"><span class="account-avatar">${pic}</span><span class="account-copy"><strong>${esc(name)}</strong>${fbUser.displayName&&fbUser.email?`<small class="account-email">${esc(fbUser.email)}</small>`:''}<small>${S.unit?esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit):(zh?'尚未選擇單位':'Unit belum dipilih')}</small></span><span class="account-actions"><button type="button" class="account-switch" onclick="fbSwitchAccount()" ${busy?'disabled':''}>${fbLoginPending?(zh?'正在切換…':'Mengganti…'):(zh?'切換其他帳號':'Ganti akun')}</button><button type="button" class="account-logout" onclick="fbLogout()" ${busy?'disabled':''}>${fbLogoutPending?(zh?'登出中…':'Keluar…'):(zh?'登出':'Keluar')}</button></span></section>`;
}
function modalLeaveHtml(y,m,d){
  const date=ek(y,m,d),leaves=calendarScopedLeaves(date),myLeaves=myLeave(date),rule=getShiftWorkRule(y,m,d);
  const uniqueCount=a=>new Set((a||[]).filter(isRegularLeave).map((l,i)=>String(l.uid||l.docId||"record_"+i)+(String(l.uid||"").startsWith("admin_")?"|"+(l.unit||""):""))).size;
  let html="";
  const realLeaves=leaves.filter(l=>isRegularLeave(l)&&!String(l.uid||"").startsWith("admin_"));
  if(leaves.length){
    const people=uniqueCount(leaves),realPeople=uniqueCount(realLeaves);
    if(isAdmin()&&realLeaves.length){
      html+=`<div class="leave-info">${lang==="zh"?"📋 今日 "+realPeople+" 人請假":"📋 "+realPeople+" orang cuti"}<div class="leave-list">${realLeaves.map(l=>{
        let timeStr="";const lt=getLT(l.leaveType);const ltName=lt?(lang==="zh"?lt.name:lt.nameId):l.leaveType;
        if(l.ts&&l.ts.toDate){const dt=l.ts.toDate();timeStr=` ${String(dt.getMonth()+1)}/${dt.getDate()} ${String(dt.getHours()).padStart(2,"0")}:${String(dt.getMinutes()).padStart(2,"0")}`}
        const reasonStr=l.reason?`<br><small style="color:var(--pri);font-weight:600">💬 ${esc(l.reason)}</small>`:"";
        return`<span style="border-left:3px solid ${lt?lt.color:'#999'};padding-left:4px">${esc(l.name)} ${esc(leaveRecordLabel(l))}<br><small style="color:var(--tx2)">🕒 ${esc(formatLeaveRange(l,date))}</small>${l.unit&&l.unit!==S.unit?' ['+esc(l.unit)+']':''}${timeStr?'<br><small style="color:var(--tx3)">'+timeStr+'</small>':''}${reasonStr}</span>`
      }).join("")}</div></div>`;
    }
  }
  if(fbUser&&myLeaves.length){
    html+=`<div style="margin:6px 0"><div style="font-size:11px;font-weight:700;margin-bottom:4px">${lang==="zh"?"我的請假":"Cuti saya"}</div>`;
    myLeaves.forEach(l=>{
      const lt=getLT(l.leaveType),ltName=lt?(lang==="zh"?lt.name:lt.nameId):l.leaveType;
      const reasonRow=l.reason?`<div style="font-size:11px;color:var(--tx2);padding:3px 8px 0;font-style:italic">💬 ${esc(l.reason)}</div>`:"";
      const legacy=!hasPreciseLeaveTime(l)?`<div style="font-size:9px;color:var(--amber);padding:0 8px 4px">⚠️ ${lang==="zh"?"舊紀錄沒有起訖時間；薪資暫沿用舊推算。建議取消後重登。":"Data lama tanpa waktu; masukkan ulang untuk akurat."}</div>`:"";
      html+=`<div style="background:var(--card);border-radius:6px;margin-bottom:3px;border-left:3px solid ${lt?lt.color:'#999'};padding-bottom:${l.reason||legacy?'4px':'0'}"><div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;gap:8px"><span style="font-size:12px;font-weight:600">${esc(leaveRecordLabel(l))}<br><small style="color:var(--tx2);font-weight:500">🕒 ${esc(formatLeaveRange(l,date))}</small></span><button onclick="removeLeave('${date}','${l.leaveType}','${l.docId||''}')" style="background:var(--red);color:var(--on-danger);border:none;padding:3px 8px;border-radius:4px;font-size:10px;cursor:pointer">${lang==="zh"?"取消":"Batal"}</button></div>${reasonRow}${legacy}</div>`;
    });
    html+=`</div>`;
  }
  if(fbUser&&Object.prototype.hasOwnProperty.call(OTD,date)){
    html+=`<div class="leave-legacy-note">${lang==="zh"?"舊紀錄：當日加班 ":"Data lama: lembur hari ini "}${Math.max(0,+OTD[date]||0)}h <button onclick="clearLegacyOT('${date}')">${lang==="zh"?"取消舊紀錄":"Hapus data lama"}</button></div>`;
  }
  if(fbUser&&rule.isWork){
    const full=rule.regularMinutes+rule.overtimeMinutes,isZh=lang==="zh";
    const oldOT=Object.prototype.hasOwnProperty.call(OTD,date)?`<div class="leave-legacy-note">${isZh?`此日舊加班紀錄為 ${OTD[date]}h；新增後改依請假時段自動計算。`:`Lembur lama ${OTD[date]}h; setelah simpan dihitung dari waktu cuti.`}</div>`:"";
    html+=`<div class="leave-entry">
      <div class="leave-entry-title">${isZh?"➕ 新增請假":"➕ Tambah cuti"}</div>
      <select id="leaveTypeSel" aria-label="${isZh?"假別":"Jenis cuti"}" onchange="updateLeaveTimeOptions('${date}')">${getLeaveTypes().map(lt=>`<option value="${esc(lt.id)}">${esc(isZh?lt.name:(lt.nameId||lt.name))}</option>`).join('')}</select>
      <div class="leave-shift-hint">${isZh?`班別 ${formatShiftOffset(rule,0)}–${formatShiftOffset(rule,full)} · 正常 ${rule.regularMinutes/60}h${rule.overtimeMinutes?`＋加班 ${rule.overtimeMinutes/60}h`:""}`:`Shift ${formatShiftOffset(rule,0)}–${formatShiftOffset(rule,full)} · Normal ${rule.regularMinutes/60}h${rule.overtimeMinutes?` + lembur ${rule.overtimeMinutes/60}h`:""}`}</div>
      <div class="leave-time-grid"><label for="leaveStartSel">${isZh?"開始":"Mulai"}<select id="leaveStartSel" onchange="updateLeaveTimePreview('${date}')"></select></label><label for="leaveEndSel">${isZh?"結束":"Selesai"}<select id="leaveEndSel" onchange="updateLeaveTimePreview('${date}')"></select></label></div>
      <div class="leave-presets"><button onclick="setLeavePreset('${date}','full')">${isZh?`全班 ${rule.shiftHours}h`:`Penuh ${rule.shiftHours}h`}</button><button onclick="setLeavePreset('${date}','regular')">${isZh?`正常 ${rule.regularMinutes/60}h`:`Normal ${rule.regularMinutes/60}h`}</button>${rule.overtimeMinutes?`<button onclick="setLeavePreset('${date}','overtime')">${isZh?"只不加班":"Tanpa lembur"}</button>`:""}</div>
      <div id="leaveDraftImpact" class="leave-draft-impact" role="status" aria-live="polite" aria-atomic="true" hidden><span id="leaveDraftLabel"></span><strong id="leaveDraftMoney"></strong></div>
      <div id="leaveTimePreview" class="leave-time-preview" role="status" aria-live="polite"></div>
      ${oldOT}
      <input type="text" id="leaveReasonIn" maxlength="50" aria-label="${isZh?"請假原因（選填）":"Alasan (opsional)"}" placeholder="${isZh?"原因（選填，僅管理員可見）":"Alasan (opsional, hanya admin)"}">
      <button id="leaveSubmitBtn" class="leave-submit" onclick="submitLeave('${date}')">${isZh?"確認新增":"Simpan"}</button>
    </div>`;
  }else if(fbUser&&!rule.isWork)html+=`<div style="margin:8px 0;padding:9px;background:var(--green-l);border-radius:7px;font-size:11px;color:var(--green)">${lang==="zh"?"此日為休假日，沒有正常工時，不建立請假紀錄。":"Hari libur, tidak perlu cuti."}</div>`;
  if(isAdmin()){
    const people=uniqueCount(leaves);
    html+=`<div class="admin-leave-edit"><label>👑 ${lang==="zh"?"管理員：手動設定請假人數":"Admin: Set jumlah cuti"}</label><div style="margin-top:4px;display:flex;align-items:center;gap:4px"><input type="number" aria-label="${lang==="zh"?'當日請假人數':'Jumlah cuti hari ini'}" id="adminLeaveN" min="0" value="${people}" placeholder="0"><button class="control-primary" onclick="adminSetLeave('${date}')" style="background:var(--pri);color:var(--on-brand);border:none;padding:5px 12px;border-radius:4px;font-size:10px;font-weight:600;cursor:pointer">${lang==="zh"?"確認":"OK"}</button></div></div>`;
  }
  return html;
}
function adminSetLeave(date){
  if(!isAdmin())return Promise.resolve();
  const inp=document.getElementById("adminLeaveN");
  if(!inp)return Promise.resolve();
  const n=parseInt(inp.value)||0;
  const current=getLeaves(date);
  const adminEntries=current.filter(l=>String(l.uid||"").startsWith("admin_"));
  const realCount=new Set(current.filter(l=>isRegularLeave(l)&&!String(l.uid||"").startsWith("admin_")).map(l=>l.uid)).size;
  const need=n-realCount;
  if(need<0){alert(lang==="zh"?"已有 "+realCount+" 人實際請假，無法設低於此數":realCount+" orang sudah cuti, tidak bisa kurang");loadLeaves();return Promise.resolve();}
  return fsEnqueue(async()=>{
    // 先逐筆刪除舊的 admin entries
    for(const e of adminEntries){
      await fbDb.collection("leaves").doc(e.uid+"_"+date).delete();
      await new Promise(r=>setTimeout(r,40));
    }
    // 逐筆寫入新的
    for(let i=0;i<need;i++){
      const id="admin_"+i+"_"+date;
      await fbDb.collection("leaves").doc(id).set({
        uid:"admin_"+i,name:lang==="zh"?"員工":"Staff",date:date,ym:date.slice(0,7),
        type:"leave",leaveType:"admin",hours:0,unit:S.unit||"",
        ts:firebase.firestore.FieldValue.serverTimestamp()
      });
      await new Promise(r=>setTimeout(r,40));
    }
  },"adminSetLeave").then(()=>loadLeaves()).catch(e=>console.log("adminSetLeave err",e));
}
function adminEvModalHtml(y,m,d){
  const date=ek(y,m,d),aevs=getAdminEv(date);
  let html="";
  if(isAdmin()){
    ADMIN_EV.forEach(type=>{
      const active=aevs.includes(type);
      html+=`<button class="modal-done" style="background:${active?'var(--red)':'var(--tx3)'};margin-bottom:6px;font-size:11px" onclick="${active?`removeAdminEvBtn('${date}','${type}')`:`addAdminEvBtn('${date}','${type}')`}">${EE[type]} ${active?(lang==="zh"?"取消":"Batal"):(lang==="zh"?"設定":"Set")} ${en(type)}</button>`;
    });
  }
  return html;
}
function addAdminEvBtn(date,type){setAdminEv(date,type,true)}
function removeAdminEvBtn(date,type){setAdminEv(date,type,false)}
function _tideEventTs(item){
  if(!item||!item.time)return NaN;
  let raw=String(item.time).trim();
  if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(raw))raw=raw.replace(" ","T")+"+08:00";
  const ts=new Date(raw).getTime();return Number.isFinite(ts)?ts:NaN;
}
function tidePhaseInfo(atTs){
  if(!tideData||!Array.isArray(tideData.tides)||!tideData.tides.length)return null;
  const now=Number.isFinite(+atTs)?+atTs:Date.now();
  const evs=tideData.tides.map(x=>({item:x,ts:_tideEventTs(x)})).filter(x=>Number.isFinite(x.ts)).sort((a,b)=>a.ts-b.ts);
  if(!evs.length)return null;
  let prev=null,next=null,nearest=null;
  for(const ev of evs){
    if(ev.ts<=now)prev=ev;
    if(ev.ts>now){next=ev;break}
  }
  for(const ev of evs){if(!nearest||Math.abs(ev.ts-now)<Math.abs(nearest.ts-now))nearest=ev}
  const nearMin=nearest?Math.abs(nearest.ts-now)/60000:Infinity;
  let state="",key="",target=next||nearest;
  if(nearest&&nearMin<=25){
    key=nearest.item.type==="滿潮"?"high":"low";
    state=lang==="zh"?(key==="high"?"滿潮":"乾潮"):(key==="high"?"Pasang puncak":"Surut terendah");target=nearest;
  }else if(next){
    key=next.item.type==="滿潮"?"rising":"falling";
    state=lang==="zh"?(key==="rising"?"漲潮中":"退潮中"):(key==="rising"?"Air naik":"Air surut");
  }else{
    key=prev&&prev.item.type==="滿潮"?"falling":"rising";
    state=lang==="zh"?(key==="rising"?"漲潮中":"退潮中"):(key==="rising"?"Air naik":"Air surut");target=prev;
  }
  let progress=null;
  if(prev&&next&&next.ts>prev.ts)progress=Math.max(0,Math.min(1,(now-prev.ts)/(next.ts-prev.ts)));
  const mins=target?Math.max(0,Math.round(Math.abs(target.ts-now)/60000)):null;
  const duration=mins===null?"":(lang==="zh"?(mins>=60?`${Math.floor(mins/60)}小時${mins%60?mins%60+"分":""}`:`${mins}分鐘`):(mins>=60?`${Math.floor(mins/60)}j ${mins%60?mins%60+"m":""}`:`${mins}m`));
  const targetLabel=target?(lang==="zh"?(target.item.type==="滿潮"?"滿潮":"乾潮"):(target.item.type==="滿潮"?"pasang":"surut")):"";
  return {state,key,prev,next,target,progress,mins,duration,targetLabel};
}
function tideHtml(){
  if(tideErr)return"";
  if(wxData&&!tideData&&!tideErr)return`<div class="tide-card fi"><div class="tide-loading">🌊 ${lang==="zh"?"潮汐載入中...":"Memuat pasang surut..."}</div></div>`;
  if(!tideData||!tideData.tides||!tideData.tides.length)return"";
  const wk=t("wk"),phase=tidePhaseInfo();
  const byDate={};tideData.tides.forEach(t=>{if(!byDate[t.date])byDate[t.date]=[];byDate[t.date].push(t)});
  const dates=Object.keys(byDate).sort().slice(0,7);
  const phaseIcon=phase?(phase.key==="rising"?"↗":phase.key==="falling"?"↘":phase.key==="high"?"▲":"▼"):"≈";
  const target=phase&&phase.target;
  const targetTime=target&&target.item.time?target.item.time.slice(11,16):"--:--";
  const targetHeight=target&&Number.isFinite(+target.item.height)?`${target.item.height}cm`:"";
  const phaseDetail=phase&&target?(phase.key==="high"||phase.key==="low"?(lang==="zh"?`${phase.targetLabel}時刻附近 · ${targetTime} ${targetHeight}`:`Sekitar ${phase.targetLabel} · ${targetTime} ${targetHeight}`):(lang==="zh"?`距${phase.targetLabel}約 ${phase.duration} · ${targetTime} ${targetHeight}`:`Menuju ${phase.targetLabel} ${phase.duration} · ${targetTime} ${targetHeight}`)):"";
  const progress=phase&&phase.progress!==null?Math.round(phase.progress*100):50;
  const header=`<button class="tide-header" onclick="toggleTide();event.stopPropagation()"><span><b>🌊 ${esc(tideData.station)} ${lang==="zh"?"潮汐":"Pasut"}</b><small>${lang==="zh"?"中央氣象署潮位預報":"Prakiraan CWA"}</small></span><span class="tide-expand">${lang==="zh"?(tideCollapsed?"展開":"收合"):(tideCollapsed?"Buka":"Tutup")} ${tideCollapsed?"▾":"▴"}</span></button>`;
  const nowBlock=`<div class="tide-now tide-${phase?phase.key:"unknown"}" onclick="showTideDetail('${dates[0]||""}');event.stopPropagation()"><div class="tide-now-icon">${phaseIcon}</div><div class="tide-now-copy"><span>${lang==="zh"?"目前潮況":"Kondisi saat ini"}</span><strong>${phase?phase.state:(lang==="zh"?"資料計算中":"Menghitung")}</strong><small>${phaseDetail}</small></div><div class="tide-now-height">${targetHeight||"—"}<small>${lang==="zh"?"下一潮位":"Berikutnya"}</small></div><div class="tide-phase-track"><i style="width:${progress}%"></i></div></div>`;
  if(tideCollapsed)return`<div class="tide-card fi">${header}${nowBlock}</div>`;
  const fc=dates.map((date,i)=>{
    const dt=new Date(date+"T00:00:00+08:00"),dw=dt.getDay(),items=byDate[date];
    const hi=items.filter(x=>x.type==="滿潮").sort((a,b)=>b.height-a.height)[0];
    const lo=items.filter(x=>x.type==="乾潮").sort((a,b)=>a.height-b.height)[0];
    return`<button class="tide-day${i===0?' today':''}" onclick="showTideDetail('${date}');event.stopPropagation()"><div class="wx-day-name">${i===0?(lang==="zh"?"今天":"Hari ini"):wk[dw]}</div><div class="tide-extreme tide-high"><span>${lang==="zh"?"滿潮":"Pasang"}</span><b>${hi?hi.time.slice(11,16):"--:--"}</b><small>${hi?hi.height+"cm":"—"}</small></div><div class="tide-extreme tide-low"><span>${lang==="zh"?"乾潮":"Surut"}</span><b>${lo?lo.time.slice(11,16):"--:--"}</b><small>${lo?lo.height+"cm":"—"}</small></div></button>`;
  }).join("");
  return`<div class="tide-card fi">${header}${nowBlock}<div class="tide-fc" aria-label="${lang==="zh"?"七日潮汐":"Pasut tujuh hari"}">${fc}</div><div class="tide-footnote">${lang==="zh"?"點日期查看當日全部滿潮與乾潮":"Ketuk tanggal untuk detail"}</div></div>`;
}
let wxDetailShow=false,wxDetailDay=0,tideDetailShow=false,tideDetailDay=0;
let tideCollapsed=true;try{const v=localStorage.getItem("sb_tideCol");if(v==="0")tideCollapsed=false}catch(e){}
function toggleTide(){tideCollapsed=!tideCollapsed;try{localStorage.setItem("sb_tideCol",tideCollapsed?"1":"0")}catch(e){}render()}
function showWxDetail(){wxDetailShow=true;wxDetailDay=0;render()}
function showTideDetail(d){tideDetailShow=true;tideDetailDay=d||0;render()}
function closeWxDetail(){wxDetailShow=false;render()}
function closeTideDetail(){tideDetailShow=false;render()}

function wxDetailHtml(){
  if(!wxDetailShow||!wxData)return"";
  const isZh=lang==="zh",desc=isZh?WXZ:WXD;
  const day=wxData.days[wxDetailDay];if(!day)return"";
  const today=day.date,windowH=Number(wxData._popWindowH)||null;
  let rows="";
  for(let h=0;h<24;h++){
    const k=today+"T"+String(h).padStart(2,"0")+":00";
    const i=wxData.hTime.indexOf(k);if(i<0)continue;
    const tmp=wxData.hTemp&&WeatherData.num(wxData.hTemp[i])!==null?Math.round(Number(wxData.hTemp[i])):"--";
    const pop=_normalPop(wxData.hPrec&&wxData.hPrec[i]);
    const src=_popSourceAt(wxData,i);
    const popBadge=src==='cwa'?(isZh?`官方${windowH?` ${windowH}h`:''}`:`CWA${windowH?` ${windowH}h`:''}`):(src==='open-meteo'||src==='met-no'?(isZh?'模式':'Model'):'');
    const prec=pop===null?'--':`<div class="wx-pop-value">${pop}%</div>${popBadge?`<div class="wx-pop-badge ${src==='cwa'?'official':'model'}">${popBadge}</div>`:''}`;
    const wind=wxData.hGust&&WeatherData.num(wxData.hGust[i])!==null?Math.round(Number(wxData.hGust[i]))+"km/h":"--";
    const hum=wxData.hHum&&WeatherData.num(wxData.hHum[i])!==null?Math.round(Number(wxData.hHum[i]))+"%":"--";
    const code=wxData.hCode?wxData.hCode[i]:0;
    rows+=`<div class="cell">${String(h).padStart(2,"0")}:00</div><div class="cell">${WXI[code]||""} ${tmp}°</div><div class="cell wx-pop-cell">${prec}</div><div class="cell">${wind}</div><div class="cell">${hum}</div>`;
  }
  const dayTabs=wxData.days.map((d,i)=>{const dt=new Date(d.date+'T00:00:00');return`<button type="button" class="detail-day-tab${i===wxDetailDay?' active':''}" aria-pressed="${i===wxDetailDay}" aria-label="${esc(d.date)}" onclick="wxDetailDay=${i};render();event.stopPropagation()">${i===0?(isZh?'今天':'Hari ini'):t('wk')[dt.getDay()]}<small>${dt.getMonth()+1}/${dt.getDate()}</small></button>`}).join("");
  const hasCwa=Array.isArray(wxData.hPopSource)&&wxData.hPopSource.some((v,i)=>v==='cwa'&&String(wxData.hTime[i]||'').startsWith(today));
  const sourceNote=hasCwa
    ?(isZh?`降雨機率採中央氣象署鄉鎮預報原始${windowH?windowH+' 小時':'區間'}值；雨量站只顯示實況，不會改寫預報。`:`Rain probability uses original CWA interval values; station observations never overwrite the forecast.`)
    :(isZh?`本日 CWA 降雨機率暫無資料，採 ${esc(wxData.source||'Open-Meteo')} 模式；未提供的機率保持空白，不視為 0%。`:`CWA probability unavailable; using ${esc(wxData.source||'Open-Meteo')}. Missing probability stays blank, never 0%.`);
  const place=(wxData.place&&wxData.place.display)||_gpsPlaceText();
  const updated=_wxTimeLabel(wxData.sourceTime||wxData.updatedAt);
  return`<div class="wx-detail" onclick="closeWxDetail()"><div class="wx-detail-sheet" onclick="event.stopPropagation()"><div class="wx-detail-title">${isZh?'⛅ 逐時天氣與降雨區間':'⛅ Hourly weather & rain intervals'}</div>
    <div class="wx-source-panel"><div><b>${isZh?'位置':'Location'}：</b>${esc(place||'GPS')}</div><div><b>${isZh?'資料更新':'Updated'}：</b>${esc(updated)}</div><div class="wx-source-note">${sourceNote}</div></div>
    ${rainObsHtml()}
    <div class="detail-day-tabs" role="group" aria-label="${lang==="zh"?'選擇日期':'Pilih tanggal'}">${dayTabs}</div><div class="wx-detail-grid"><div class="hdr">${isZh?'時間':'Jam'}</div><div class="hdr">${isZh?'天氣':'Cuaca'}</div><div class="hdr">${isZh?'降雨區間':'Hujan'}</div><div class="hdr">${isZh?'陣風':'Gust'}</div><div class="hdr">${isZh?'濕度':'Humid'}</div>${rows}</div><button class="modal-done" onclick="closeWxDetail()" style="margin-top:12px">${t('done')}</button></div></div>`;
}

function tideDetailHtml(){
  if(!tideDetailShow||!tideData||!tideData.tides)return"";
  const wk=t("wk");
  const byDate={};
  tideData.tides.forEach(t=>{if(!byDate[t.date])byDate[t.date]=[];byDate[t.date].push(t)});
  const dates=Object.keys(byDate).sort().slice(0,7);
  const selDate=typeof tideDetailDay==="string"?tideDetailDay:dates[0];
  const items=(byDate[selDate]||[]).sort((a,b)=>a.time.localeCompare(b.time));
  let rows=items.map(item=>{
    const isHi=item.type==="滿潮";
    return`<div class="cell" style="font-weight:600">${item.time.slice(11,16)}</div><div class="cell" style="color:${isHi?"var(--red)":"#1565c0"};font-weight:700">${isHi?"▲ "+(lang==="zh"?"滿潮":"Pasang"):"▼ "+(lang==="zh"?"乾潮":"Surut")}</div><div class="cell" style="font-size:14px;font-weight:700">${item.height} cm</div>`;
  }).join("");
  const dayTabs=dates.map((d,i)=>{const dt=new Date(d+'T00:00:00');return`<button type="button" class="detail-day-tab${d===selDate?' active':''}" aria-pressed="${d===selDate}" aria-label="${esc(d)}" onclick="tideDetailDay='${d}';render();event.stopPropagation()">${i===0?(lang==="zh"?"今天":"Hari ini"):wk[dt.getDay()]}<small>${dt.getMonth()+1}/${dt.getDate()}</small></button>`}).join("");
  return`<div class="wx-detail" onclick="closeTideDetail()"><div class="wx-detail-sheet" onclick="event.stopPropagation()"><div class="wx-detail-title">🌊 ${tideData.station} ${lang==="zh"?"潮汐詳情":"Detail Pasang Surut"}</div><div class="detail-day-tabs" role="group" aria-label="${lang==="zh"?'選擇日期':'Pilih tanggal'}">${dayTabs}</div><div style="display:grid;grid-template-columns:70px 1fr 80px;gap:2px;font-size:12px"><div class="hdr">${lang==="zh"?"時間":"Jam"}</div><div class="hdr">${lang==="zh"?"潮汐":"Pasut"}</div><div class="hdr">${lang==="zh"?"潮位(cm)":"Tinggi(cm)"}</div>${rows}</div><div style="margin-top:10px;font-size:9px;color:var(--tx3);text-align:center">${lang==="zh"?"資料來源：中央氣象署 · 潮位：相對臺灣高程系統(cm)":"Sumber: CWA Taiwan"}</div><button class="modal-done" onclick="closeTideDetail()" style="margin-top:8px">${t("done")}</button></div></div>`}

function rHelp(){
  const steps=t("h");
  const isZh=lang==="zh";
  const colorLegend=`<div class="help-section">
    <div class="help-sec-title">${isZh?"📅 班表顏色說明":"📅 Warna Jadwal"}</div>
    <div class="help-colors">
      <div class="help-color-item"><div class="help-swatch" style="background:#d0eff5;border:1px solid #9dd8e6"></div><span>${isZh?"早班":"Pagi"}</span></div>
      <div class="help-color-item"><div class="help-swatch" style="background:#ddd0ec;border:1px solid #c0a9dc"></div><span>${isZh?"晚班":"Malam"}</span></div>
      <div class="help-color-item"><div class="help-swatch" style="background:#ffeecf;border:1px solid #ffd88a"></div><span>${isZh?"中班":"Siang"}</span></div>
      <div class="help-color-item"><div class="help-swatch" style="background:#f5f5f5;border:1px solid #e8e8e8"></div><span>${isZh?"休假":"Libur"}</span></div>
    </div>
  </div>
  <div class="help-section">
    <div class="help-sec-title">${isZh?"🔖 日曆標記說明":"🔖 Tanda Kalender"}</div>
    <div class="help-marks">
      <div class="help-mark-item"><div class="help-mark-demo" style="border:2.5px solid #ff6d00;background:rgba(255,109,0,.07);border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900">28</div><span>${isZh?"今天":"Hari ini"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border-radius:5px;width:32px;height:28px;position:relative;background:#d0eff5;border:1px solid #9dd8e6;overflow:hidden"><div style="position:absolute;top:0;left:0;right:0;height:2.5px;background:#c62828;border-radius:2px 2px 0 0"></div></div><span>${isZh?"國定假日 / 週末":"Libur nasional"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border:2px solid #e68a00;border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;position:relative"><div style="position:absolute;top:-3px;right:-3px;min-width:13px;height:13px;border-radius:3px;background:#c62828;color:#fff;font-size:7px;font-weight:800;display:flex;align-items:center;justify-content:center">1</div></div><span>${isZh?"有標記事項":"Ada catatan"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;background:#f5f5f5;position:relative"><div style="position:absolute;bottom:1px;left:2px;min-width:13px;height:13px;border-radius:3px;background:#e68a00;color:#fff;font-size:7px;font-weight:800;display:flex;align-items:center;justify-content:center">2</div></div><span>${isZh?"請假人數":"Jumlah cuti"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;background:#f5f5f5;position:relative"><div style="position:absolute;bottom:1px;right:2px;width:5px;height:5px;border-radius:50%;background:#2e7d32"></div></div><span>${isZh?"已排特休":"Pakai cuti"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border:2px solid #1565c0;border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;font-size:11px;position:relative"><span style="font-size:9px">5</span><span style="position:absolute;bottom:0;right:1px;font-size:8px">💰</span></div><span>${isZh?"發薪日（每月5日，遇假日提前）":"Gaji (tgl 5, maju jika libur)"}</span></div>
      <div class="help-mark-item"><div class="help-mark-demo" style="border:2px solid #1565c0;border-radius:5px;width:32px;height:28px;display:flex;align-items:center;justify-content:center;font-size:11px;position:relative"><span style="font-size:9px">20</span><span style="position:absolute;bottom:0;right:1px;font-size:8px">🏆</span></div><span>${isZh?"績效獎金（每月20日，遇假日提前）":"Bonus (tgl 20, maju jika libur)"}</span></div>
    </div>
  </div>
  <div class="help-section">
    <div class="help-sec-title">${isZh?"💳 薪資計算說明":"💳 Perhitungan Gaji"}</div>
    <div class="help-step" style="background:rgba(21,101,194,.05);border-left:3px solid #1565c0">
      <div class="help-num" style="background:var(--brand)">$</div>
      <div class="help-txt">
        <h3>${isZh?"薪資計算週期":"Periode Perhitungan"}</h3>
        <p>${isZh?"每月預設計薪區間為上月 26 日至當月 25 日（例如 3 月為 2/26～3/25）。公司某月結算日若有變動，可在「薪資」設定中的「本月計薪區間」單獨調整，起日與迄日都會計入。":"Periode default adalah tanggal 26 bulan lalu sampai tanggal 25 bulan ini. Jika tanggal perusahaan berubah pada bulan tertentu, atur masing-masing di pengaturan gaji; tanggal awal dan akhir ikut dihitung."}</p>
      </div>
    </div>
    <div class="help-step" style="background:rgba(21,101,194,.05);border-left:3px solid #1565c0">
      <div class="help-num" style="background:var(--brand)">💰</div>
      <div class="help-txt">
        <h3>${isZh?"發薪日與獎金日":"Gaji & Bonus"}</h3>
        <p>${isZh?"每月 5 日發放薪資，每月 20 日發放績效獎金。遇國定假日或週末則提前至前一個工作日。日曆上以 💰 和 🏆 標示實際發放日。":"Gaji tanggal 5, bonus tanggal 20. Jika jatuh di hari libur/weekend, dimajukan ke hari kerja sebelumnya. Ditandai 💰 dan 🏆."}</p>
      </div>
    </div>
  </div>
  <div class="help-section">
    <div class="help-sec-title">${isZh?"📋 功能說明":"📋 Panduan Fitur"}</div>`;
  const stepsHtml=steps.map((s,i)=>{const[title,desc]=s.split("|");return`<div class="help-step"><div class="help-num">${i+1}</div><div class="help-txt"><h3>${title}</h3><p>${desc}</p></div></div>`}).join("");
  return`<div class="modal-bg" data-a="closeH"><div class="modal-sheet help-sheet" role="dialog" aria-modal="true" aria-label="${isZh?'使用說明':'Panduan'}" onclick="event.stopPropagation()"><div class="modal-handle"></div><div class="help-header"><div class="help-header-icon"><img src="${IMG.icon}" style="width:40px;height:40px;border-radius:10px"></div><div><div class="modal-title" style="text-align:left;font-size:18px">${isZh?"我的班表 使用說明":"My Shift Panduan"}</div><div style="font-size:11px;color:var(--tx3);margin-top:2px">${isZh?"華新麗華 輪班管理系統":"Sistem Manajemen Shift"}</div></div></div><div style="height:16px"></div>
  ${colorLegend}${stepsHtml}</div>
  <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
    <div style="margin-bottom:12px"><label for="unitHelpChg" style="font-size:12px;font-weight:700;color:var(--tx)">🏭 ${isZh?"切換單位":"Ganti Unit"}</label><div style="display:flex;gap:6px;margin-top:6px"><select id="unitHelpChg"${unitConfigAvailable()?'':' disabled'} style="flex:1;padding:8px;border:1.5px solid #ddd;border-radius:6px;font-size:13px;font-weight:600"><option value="">${isZh?"-- 無 --":"-- None --"}</option>${isAdmin()?`<option value="__all"${S.unit==="__all"?" selected":""}>${isZh?"全部單位":"Semua Unit"}</option>`:""}
${getUnits().map(u=>`<option value="${esc(u)}"${S.unit===u?' selected':''}>${esc(u)}</option>`).join('')}</select><button class="control-primary" data-a="chUnit" data-target="unitHelpChg"${unitConfigAvailable()?'':' disabled'} style="padding:8px 14px;background:var(--pri);color:var(--on-brand);border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer">${isZh?"確認":"OK"}</button></div>${unitConfigStatusHtml('unitHelpConfigHint')}</div>
    <button class="modal-done" data-a="closeH">${t("done")}</button>
    
    <button class="modal-done" data-a="reset" style="background:var(--red);color:var(--on-danger);margin-top:6px">${isZh?"⚠️ 重新設定班表":"⚠️ Reset Jadwal"}</button>
  </div></div></div>`}

function rW(sh,day){const c=cyc();for(let i=0;i<c.length;i++){if(c[i]!==sh)continue;let n=1;for(let j=i-1;j>=0;j--){if(c[j]===sh)n++;else break}if(n===day)return i}return 0}
function rO(nx,day){const c=cyc();for(let i=0;i<c.length;i++){if(c[i]!=="休")continue;let j=i;while(j<c.length&&c[j]==="休")j++;if(c[j%c.length]!==nx)continue;let n=1;for(let k=i-1;k>=0;k--){if(c[k]==="休")n++;else break}if(n===day)return i}return 0}

// ═══ LEAVE HELPERS ═══
function leaveStepMinutes(lt){return Math.max(30,Math.round(((lt&&lt.step)||0.5)*60))}
function updateLeaveTimeOptions(date){
  const tSel=document.getElementById("leaveTypeSel"),sSel=document.getElementById("leaveStartSel"),eSel=document.getElementById("leaveEndSel");
  if(!tSel||!sSel||!eSel)return;
  const a=String(date||"").split("-").map(Number),rule=getShiftWorkRule(a[0],a[1],a[2]),max=rule.regularMinutes+rule.overtimeMinutes;
  const st=sSel.value,en=eSel.value;
  let starts="",ends="";
  // 起訖都能自訂到半小時；假別的最低單位以實際正常請假時數檢查。
  for(let off=0;off<max;off+=30)starts+=`<option value="${off}">${formatShiftOffset(rule,off)}</option>`;
  for(let off=30;off<=max;off+=30)ends+=`<option value="${off}">${formatShiftOffset(rule,off)}</option>`;
  sSel.innerHTML=starts;eSel.innerHTML=ends;
  sSel.value=st!==""&&+st<max?st:"0";eSel.value=en!==""&&+en<=max?en:String(max);
  updateLeaveTimePreview(date);
}
function leaveSelection(date){
  const tSel=document.getElementById("leaveTypeSel"),sSel=document.getElementById("leaveStartSel"),eSel=document.getElementById("leaveEndSel");
  if(!tSel||!sSel||!eSel)return null;
  const a=String(date||"").split("-").map(Number),rule=getShiftWorkRule(a[0],a[1],a[2]),lt=getLT(tSel.value);
  const st=leaveNumber(sSel.value),en=leaveNumber(eSel.value),full=rule.regularMinutes+rule.overtimeMinutes,isZh=lang==="zh";
  let error="";
  if(!rule.isWork)error=isZh?"休假日不需要請假。":"Hari libur tidak perlu cuti.";
  else if(st===null||en===null||!Number.isInteger(st)||!Number.isInteger(en)||st<0||en>full||st%30!==0||en%30!==0)error=isZh?"請選擇班別內有效的起訖時間。":"Pilih waktu yang valid dalam shift.";
  else if(en<=st)error=isZh?"結束時間必須晚於開始時間。":"Waktu selesai harus sesudah mulai.";
  const h=splitLeaveMinutes(st,en,rule.shiftHours),step=leaveStepMinutes(lt);
  if(!error&&h.regularHours>0&&!lt)error=isZh?"請選擇假別。":"Pilih jenis cuti.";
  if(!error&&Math.round(h.regularHours*60)%step!==0)error=isZh?`此假別的正常請假須以 ${step/60} 小時為單位。`:`Cuti normal harus kelipatan ${step/60} jam.`;
  const mine=getPayrollLeaves(date);
  if(!error&&mine.some(l=>hasPreciseLeaveTime(l)&&Math.max(st,+l.startOffset)<Math.min(en,+l.endOffset)))error=isZh?"此時段與已有紀錄重疊，請調整時間或取消舊紀錄。":"Waktu bertumpuk; ubah waktu atau batalkan data lama.";
  const used=summarizeRegularLeaveForDay(mine,rule.shiftHours,fbUser&&fbUser.uid).totalHours;
  if(!error&&used+h.regularHours>rule.regularMinutes/60+1e-7)error=isZh?"加入後超過當日正常工時，請先檢查舊請假或特休標記。":"Total cuti melebihi jam normal; periksa data lama.";
  if(!error)error=annualQuotaError(date,tSel.value,h.regularHours);
  const entry={uid:fbUser&&fbUser.uid,leaveType:h.regularHours?tSel.value:"no_overtime",hours:h.regularHours,startOffset:st,endOffset:en,shiftStartMinute:rule.startMinute,shiftHours:rule.shiftHours,shiftCode:rule.shift,schemaVersion:3};
  return{rule,lt,st,en,h,error,entry,mine};
}
function submitLeave(date){
  const selected=leaveSelection(date);if(!selected)return;
  if(selected.error){
    if(selected.error===annualQuotaError(date,selected.entry.leaveType,selected.h.regularHours))alertQuota(date,selected.entry.leaveType,selected.error);
    else alert(selected.error);
    return;
  }
  const rIn=document.getElementById("leaveReasonIn"),button=document.getElementById("leaveSubmitBtn");
  if(button&&button.dataset.saving==="1")return;
  if(button){button.dataset.saving="1";button.disabled=true}
  return addLeave(date,selected.entry.leaveType,selected.h.regularHours,rIn?rIn.value.trim():"",selected.entry);
}
function leaveSalaryImpact(date,entry){
  if(!SAL.enabled||!SAL.base)return null;
  const a=date.split('-').map(Number),periodDate=new Date(a[0],a[1]-1,a[2]);
  if(a[2]>25)periodDate.setMonth(periodDate.getMonth()+1,1);
  const defaults=salPeriodKey(periodDate.getFullYear(),periodDate.getMonth()+1);
  const months=[salPeriodKey(PAY_VIEW.y,PAY_VIEW.m),defaults,...Object.keys(SAL.monthly||{})];
  const match=months.find(key=>{
    const [yy,mm]=key.split('-').map(Number),range=getSalaryPeriodRange(yy,mm);
    return range.start<=date&&date<=range.end;
  });
  if(!match)return null;
  const [y,m]=match.split('-').map(Number);
  const before=calcSalaryEst(y,m);if(!before)return null;
  // Freeze the learnt rule for this comparison so adding a leave cannot change
  // the pay rule itself. The same period rounding is used before and after.
  const after=calcSalaryEst(y,m,{nightFit:before.nightFit,nightCalibration:before.nightCalibration,leaveOverrides:{[date]:getPayrollLeaves(date).concat(entry)}});
  if(!after)return null;
  const keys=['leaveDed','otPay','holidayPay','nightPay','net'];
  return{month:salPeriodKey(y,m),before,after,delta:Object.fromEntries(keys.map(k=>[k,after[k]-before[k]])),day:after.days.find(d=>d.key===date)};
}
function updateLeaveTimePreview(date){
  const box=document.getElementById("leaveTimePreview"),button=document.getElementById("leaveSubmitBtn"),v=leaveSelection(date);
  const draft=document.getElementById("leaveDraftImpact");
  if(draft)draft.hidden=true;
  if(!box||!v)return;
  const selector=document.getElementById("leaveTypeSel");
  const typeField=selector&&selector.closest&&selector.closest("label");
  if(typeField)typeField.hidden=v.h.regularHours===0&&v.h.overtimeHours>0;
  if(button)button.disabled=!!v.error||button.dataset.saving==="1";
  box.classList.toggle("invalid",!!v.error);
  if(v.error){box.textContent=v.error;return}
  const isZh=lang==="zh",hours=v.h,ltName=v.lt?(isZh?v.lt.name:(v.lt.nameId||v.lt.name)):"",lines=[];
  const afterOT=getActualOTForDay(date,v.rule.overtimeMinutes/60,v.rule.shiftHours,fbUser&&fbUser.uid,v.mine.concat(v.entry));
  lines.push(isZh?`${ltName} ${hours.regularHours}h${hours.overtimeHours?` · 未加班 ${hours.overtimeHours}h`:""}`:`${ltName} ${hours.regularHours}h${hours.overtimeHours?` · Tidak lembur ${hours.overtimeHours}h`:""}`);
  if(!hours.regularHours)lines[0]=isZh?`未加班 ${hours.overtimeHours}h · 不扣假、不扣本薪`:`Tidak lembur ${hours.overtimeHours}h · Cuti & gaji pokok tetap`;
  if(v.rule.overtimeMinutes)lines.push(isZh?`儲存後當日加班 ${afterOT}h`:`Lembur setelah simpan: ${afterOT}h`);
  const impact=leaveSalaryImpact(date,v.entry);
  if(draft){
    const loss=impact?-impact.delta.net:null;
    document.getElementById("leaveDraftLabel").textContent=loss<0?(isZh?"本次預估實領增加":"Estimasi kenaikan gaji"):(isZh?"本次請假預估損失":"Estimasi kehilangan gaji");
    document.getElementById("leaveDraftMoney").textContent=loss===null?(isZh?"待確認計薪設定":"Periksa pengaturan gaji"):"NT$ "+Math.abs(loss).toLocaleString("en-US");
    draft.hidden=false;
  }
  if(impact){
    const d=impact.delta,money=n=>'$'+Math.abs(n).toLocaleString('en-US'),netMoney=(impact.after.net<0?'−':'')+money(impact.after.net);
    lines.push(isZh?`${impact.month} 薪資期 · 本次增加扣薪 ${money(d.leaveDed)}`:`Periode ${impact.month} · Tambahan potongan ${money(d.leaveDed)}`);
    if(d.otPay||d.holidayPay)lines.push(isZh?`加班費${d.otPay+d.holidayPay<=0?'減少':'增加'} ${money(d.otPay+d.holidayPay)}`:`Perubahan lembur ${d.otPay+d.holidayPay>0?'+':'−'}${money(d.otPay+d.holidayPay)}`);
    if(d.nightPay)lines.push(isZh?`夜點費${d.nightPay<0?'減少':'增加'} ${money(d.nightPay)}`:`Perubahan tunjangan malam ${d.nightPay>0?'+':'−'}${money(d.nightPay)}`);
    lines.push(isZh?`預估實領${d.net<=0?'減少':'增加'} ${money(d.net)} · 儲存後 ${netMoney}`:`Estimasi bersih ${d.net>0?'+':'−'}${money(d.net)} · Sesudah ${netMoney}`);
    if(impact.after.incomplete)lines.push(isZh?'依目前計薪規則試算；待核對項目見薪資頁。':'Estimasi memakai aturan saat ini; rincian di halaman gaji.');
  }else if(hours.regularHours){
    const rate=leaveWageDeductRate(v.lt,date);
    lines.push(isZh?(rate>0?`正常請假依扣薪時薪 × ${hours.regularHours}h × ${rate} 計算。`:'正常請假不扣本薪；加班依所選時段換算。'):'Potongan mengikuti jenis cuti dan jam yang dipilih.');
  }
  box.textContent=lines.join("\n");
}
function setLeavePreset(date,type){
  const sSel=document.getElementById("leaveStartSel"),eSel=document.getElementById("leaveEndSel");if(!sSel||!eSel)return;
  const a=date.split("-").map(Number),rule=getShiftWorkRule(a[0],a[1],a[2]),full=rule.regularMinutes+rule.overtimeMinutes;
  sSel.value=String(type==="overtime"?rule.regularMinutes:0);
  eSel.value=String(type==="regular"?rule.regularMinutes:full);
  updateLeaveTimePreview(date);
}
function clearLegacyOT(date){if(!fbUser)return;delete OTD[date];sOTD();render()}
// 請假彈窗渲染後，由 render() 初始化起訖時間選單。
// ═══ ADMIN PANEL ═══
let showAdmin=false;
function adminPanelHtml(){
  if(!isAdmin()||!showAdmin)return"";
  const isZh=lang==="zh";
  let unitsHtml=APP_CFG.units.map((u,i)=>`<div style="display:flex;align-items:center;gap:6px;margin:3px 0;padding:4px 8px;background:var(--card);border-radius:6px"><span style="flex:1;font-size:12px">${esc(u)}</span><button aria-label="${esc((isZh?'刪除單位：':'Hapus unit: ')+u)}" onclick="adminDelUnit(${i})" style="background:var(--red);color:var(--on-danger);border:none;padding:2px 8px;border-radius:4px;font-size:10px;cursor:pointer">✕</button></div>`).join("");
  let ltHtml=APP_CFG.leaveTypes.map((lt,i)=>`<div style="display:flex;align-items:center;gap:6px;margin:3px 0;padding:4px 8px;background:var(--card);border-radius:6px;border-left:3px solid ${lt.color}"><span style="flex:1;font-size:12px">${esc(isZh?lt.name:lt.nameId)} (${lt.step}h)</span><button aria-label="${esc((isZh?'刪除假別：':'Hapus jenis cuti: ')+lt.name)}" onclick="adminDelLT(${i})" style="background:var(--red);color:var(--on-danger);border:none;padding:2px 8px;border-radius:4px;font-size:10px;cursor:pointer">✕</button></div>`).join("");
  return`<div class="modal-bg" onclick="showAdmin=false;render()"><div class="modal-sheet help-sheet admin-settings-sheet" role="dialog" aria-modal="true" aria-label="${isZh?'管理員設定':'Pengaturan admin'}" onclick="event.stopPropagation()"><div class="modal-handle"></div>
    <div class="modal-title">⚙️ ${isZh?"管理員後台":"Admin Panel"}</div>
    <div style="margin:12px 0"><h3 style="font-size:13px;margin-bottom:6px">🏭 ${isZh?"單位管理":"Unit Management"}</h3>${unitsHtml}
      <div style="display:flex;gap:4px;margin-top:6px"><input id="newUnit" placeholder="${isZh?"新增單位名稱":"Nama unit baru"}" style="flex:1;padding:6px 8px;border:1px solid #ddd;border-radius:6px;font-size:12px"><button class="control-primary" aria-label="${isZh?'新增單位':'Tambah unit'}" onclick="adminAddUnit()" style="background:var(--pri);color:var(--on-brand);border:none;padding:6px 12px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer">+</button></div>
    </div>
    <div style="margin:12px 0;padding-top:12px;border-top:1px solid var(--line)"><h3 style="font-size:13px;margin-bottom:6px">📋 ${isZh?"假別管理":"Leave Type Management"}</h3>${ltHtml}
      <div style="margin-top:8px;padding:8px;background:var(--surface-2);border-radius:8px">
        <div style="display:flex;gap:4px;margin-bottom:4px"><input id="newLTName" placeholder="${isZh?"假別名稱(中)":"Nama cuti"}" style="flex:1;padding:5px;border:1px solid #ddd;border-radius:4px;font-size:11px"><input id="newLTNameId" placeholder="${isZh?"印尼文名":"Nama ID"}" style="flex:1;padding:5px;border:1px solid #ddd;border-radius:4px;font-size:11px"></div>
        <div style="display:flex;gap:4px;align-items:center"><label style="font-size:10px;white-space:nowrap">${isZh?"計算單位":"Step"}:</label><select id="newLTStep" style="padding:5px;border:1px solid #ddd;border-radius:4px;font-size:11px"><option value="0.5">0.5h</option><option value="1" selected>1h</option></select><label style="font-size:10px;white-space:nowrap">${isZh?"顏色":"Color"}:</label><input id="newLTColor" type="color" value="#607d8b" style="width:30px;height:26px;border:none;cursor:pointer"><button class="control-primary" aria-label="${isZh?'新增假別':'Tambah jenis cuti'}" onclick="adminAddLT()" style="background:var(--pri);color:var(--on-brand);border:none;padding:5px 12px;border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">+</button></div>
      </div>
    </div>
    <button onclick="showAdmin=false;render()" class="modal-done" style="margin-top:10px">${isZh?"完成":"Done"}</button>
  </div></div>`;
}
function adminAddUnit(){const el=document.getElementById("newUnit");if(!el||!el.value.trim())return;APP_CFG.units.push(el.value.trim());saveAppConfig();render()}
function adminDelUnit(i){APP_CFG.units.splice(i,1);saveAppConfig();render()}
function adminAddLT(){
  const n=document.getElementById("newLTName"),ni=document.getElementById("newLTNameId"),s=document.getElementById("newLTStep"),c=document.getElementById("newLTColor");
  if(!n||!n.value.trim())return;
  const id=n.value.trim().toLowerCase().replace(/[^a-z0-9]/g,"_")||("lt_"+Date.now());
  APP_CFG.leaveTypes.push({id:id,name:n.value.trim(),nameId:ni?ni.value.trim()||n.value.trim():n.value.trim(),step:parseFloat(s?s.value:1),color:c?c.value:"#607d8b"});
  saveAppConfig();render();
}
function adminDelLT(i){APP_CFG.leaveTypes.splice(i,1);saveAppConfig();render()}

// ═══ MONTHLY REGULAR-WORK LEAVE HOURS ═══
function getMonthLeaveHours(y,m){
  let total=0;const dm=new Date(y,m,0).getDate(),uid=fbUser&&fbUser.uid,sh=rot()?rot().h:12;
  for(let d=1;d<=dm;d++)total+=summarizeRegularLeaveForDay(getPayrollLeaves(ek(y,m,d)),sh,uid).totalHours;
  return Math.round(total*100)/100;
}

function handle(e){
  const el=e.currentTarget,a=el.dataset.a;
  try{
  if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.beforeChange();
  switch(a){
    case "navBack":if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.back();return;
    case "pick":{if(S.lockedRt){alert(lang==="zh"?"輪班規則已被管理員鎖定":"Shift dikunci oleh admin");break}const ti=document.getElementById("alTI");if(ti&&ti.value!==""&&parseFloat(ti.value)>=0)setAL(parseFloat(ti.value),0);S.rt=el.dataset.k;S.step="wiz";S.wT=S.wS=S.wN=S.wD=null;break}
    case "wb":if(S.wD!==null)S.wD=null;else if(S.wS){S.wS=null;S.wT=null}else if(S.wN){S.wN=null;S.wT=null}else if(S.wT)S.wT=null;else{S.step="type";S.wT=null;S.wS=null;S.wN=null;S.wD=null}break;
    case "wt":{const ti=document.getElementById("alTI");if(ti&&ti.value!==""&&parseFloat(ti.value)>=0)setAL(parseFloat(ti.value),0);S.wT=el.dataset.v==="w"?"w":"o";S.wD=null;S.wS=null;S.wN=null;break}
    case "ws":S.wS=el.dataset.v;S.wD=null;break;
    case "wn":S.wN=el.dataset.v;S.wD=null;break;
    case "wizShift":S.wT="w";S.wS=el.dataset.v;S.wD=null;break;
    case "wizOff":{S.wT="o";S.wD=null;const sh=[...new Set(cyc().filter(x=>x!=="休"))];if(sh.length===1){S.wN=sh[0]}break}
    case "wwd":{S.wD=+el.dataset.v;const ci=rW(S.wS,S.wD),c=cyc(),todOff=dayOff(TY,TM,TD);S.pos=((ci-todOff%c.length)+c.length*1000)%c.length;S.step="cal";sv();break;}
    case "wod":{S.wD=+el.dataset.v;const ci=rO(S.wN,S.wD),c=cyc(),todOff=dayOff(TY,TM,TD);S.pos=((ci-todOff%c.length)+c.length*1000)%c.length;S.step="cal";sv();break;}
    case "tabToday":setUiTab("today");break;
    case "tabCalendar":setUiTab("calendar");break;
    case "tabPay":setUiTab("pay");refreshPrivatePayroll();break;
    case "payPrev":payViewMove(-1);loadLeaves();break;
    case "payNext":payViewMove(1);loadLeaves();break;
    case "payLatest":payViewLatest();loadLeaves();break;
    case "payCurrent":payViewCurrent();loadLeaves();break;
    case "tabWeather":setUiTab("weather");break;
    case "tabMore":setUiTab("more");break;
    case "prefs":openUserPrefs();return;
    case "openDate":S.yr=+el.dataset.y;S.mo=+el.dataset.m;S.modal={y:+el.dataset.y,m:+el.dataset.m,d:+el.dataset.d};loadLeaves();loadAdminEv();break;
    case "calendarView":if(['month','people','agenda'].includes(el.dataset.view)){UI_CAL_VIEW=el.dataset.view;UI_CAL_FILTER='all'}break;
    case "calendarFilter":if(['all','meeting','health','leave','mine','holiday','rest','adjusted','personal'].includes(el.dataset.filter)){UI_CAL_VIEW='agenda';UI_CAL_FILTER=el.dataset.filter}break;
    case "calendarReload":loadLeaves();loadAdminEv();break;
    case "prev":if(S.mo===1){S.yr--;S.mo=12}else S.mo--;loadLeaves();loadAdminEv();break;
    case "next":if(S.mo===12){S.yr++;S.mo=1}else S.mo++;loadLeaves();loadAdminEv();break;
    case "today":S.yr=TY;S.mo=TM;UI_CAL_VIEW="month";UI_CAL_FILTER="all";loadLeaves();loadAdminEv();break;
    case "chUnit":{if(S.lockedUnit){alert(lang==="zh"?"單位已被管理員鎖定，無法更改":"Unit dikunci oleh admin");break}const sel=document.getElementById(e.currentTarget.dataset.target||"unitChg");if(sel&&changeSelectedUnit(sel.value))render()}break;
    case "reset":if(S.lockedRt){S.pos=null;S.step="wiz";S.wT=S.wS=S.wN=S.wD=null;break}S.step="type";S.rt="4on2off";S.pos=null;S.wT=S.wS=S.wN=S.wD=null;try{localStorage.removeItem("sb_c")}catch(e){}sCk("sb_c","",0);if(fbUser){const uid=fbUser.uid;fsEnqueue(()=>fbDb.collection("users").doc(uid).update({rt:firebase.firestore.FieldValue.delete(),pos:firebase.firestore.FieldValue.delete(),ep:firebase.firestore.FieldValue.delete()}),"reset").catch(()=>{})}break;
    case "open":S.modal={y:S.yr,m:S.mo,d:+el.dataset.d};break;
    case "close":S.modal=null;break;
    case "lunar":S.showLunar=!S.showLunar;try{localStorage.setItem("sb_lunar",S.showLunar?"1":"0")}catch(e){}if(S.showLunar&&typeof loadYiji==="function")loadYiji();break;
    case "almToday":S.modal={y:TY,m:TM,d:TD};break;
    case "featureGuide":window.MyShiftGuide?.open();return;
    case "help":S.showH=true;break;
    case "sfx":WxSfx.initAudio();WxSfx.toggle();return;
    case "share":shareCalendar();return;
    case "closeShare":S.showShare=false;break;
    case "shareStyle":MyShiftShare.changeStyle(el.dataset.style);return;
    case "shareZoom":MyShiftShare.zoom();return;
    case "shareRefresh":MyShiftShare.refresh();return;
    case "shareSave":MyShiftShare.save();return;
    case "shareSend":MyShiftShare.send();return;
    case "stats":S.showStats=true;S.statsYr=TY;break;
    case "closeStats":S.showStats=false;break;
    case "leavesOv":{
      if(!isAdmin()){alert(lang==="zh"?"僅管理員可見":"Admin only");break}
      S.showLeavesOv=true;
      if(!leavesOvYM){const now=new Date();leavesOvYM=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");}
      loadLeavesOvData(leavesOvYM);
      break;
    }
    case "closeLeavesOv":S.showLeavesOv=false;break;

    case "salOpen":S.showSal=true;break;
    case "salClose":S.showSal=false;break;
    case "salReset":{
      if(!confirm(lang==="zh"?"確定清除所有薪資設定？此動作無法復原。":"Hapus semua data gaji?"))return;
      SAL=Object.assign({},SAL_DEFAULT,{monthly:{}});sSAL();S.showSal=false;break;
    }
    case "salSave":if(!saveSalaryForm())return;break;
    case "salRefresh":loadPayrollReference().then(()=>{render();loadLeaves()});break;

    case "closeH":S.showH=false;break;
    case "lzh":lang="zh";try{localStorage.setItem("sb_l",lang)}catch(e){}sCk("sb_l",lang,3650);_scheduleCloudSave();break;
    case "lid":lang="id";try{localStorage.setItem("sb_l",lang)}catch(e){}sCk("sb_l",lang,3650);_scheduleCloudSave();break;
    case "lang":lang=lang==="zh"?"id":"zh";try{localStorage.setItem("sb_l",lang)}catch(e){}sCk("sb_l",lang,3650);_scheduleCloudSave();break;
    case "tev":{const{y,m,d}=S.modal;const k=ek(y,m,d),eid=el.dataset.eid;if(!EVS[k])EVS[k]=[];const i=EVS[k].indexOf(eid);if(i>=0){EVS[k].splice(i,1);if(eid==="annualL")delete ALD[k];if(eid==="typhoon"){delete TYD[k];sTYD();if(TYM[k]){TYM[k]=Object.assign({},TYM[k],{dismissed:true,auto:false});sTYM()}}if(eid==="custom"){delete NOTES[k];sNotes()}}else{EVS[k].push(eid);if(eid==="annualL"&&!ALD[k])ALD[k]=4;if(eid==="typhoon"&&!TYD[k]){TYD[k]=(rot()&&rot().h)||12;sTYD();if(TYM[k]&&TYM[k].dismissed){delete TYM[k].dismissed;sTYM()}}}if(!EVS[k].length)delete EVS[k];sEv();sAL();break}
    case "alh":{const{y,m,d}=S.modal;const sel=document.getElementById("alSel");if(sel)ALD[ek(y,m,d)]=parseFloat(sel.value);sAL();return}
    case "tyh":{const{y,m,d}=S.modal;const sel=document.getElementById("tySel");const k=ek(y,m,d);if(sel)TYD[k]=parseFloat(sel.value);if(TYM[k]&&TYM[k].auto){TYM[k]=Object.assign({},TYM[k],{auto:false,manual:true});sTYM()}sTYD();return}
    case "tyw":{const{y,m,d}=S.modal;const k=ek(y,m,d);TYM[k]=Object.assign({},TYM[k]||{},{worked:!(TYM[k]&&TYM[k].worked)});sTYM();render();return}
    case "inst":if(DP){DP.prompt();DP.userChoice.then(()=>{DP=null;render()})}break;
    case "hideI":S.instH=true;break;
    case "alEdit":MyShiftV4Dialog.openAL(el.dataset.ay?{ay:+el.dataset.ay}:null);return;
    case "wxR":loadWx({force:true});return;
  }
  render();
  }catch(err){
    console.log("handle err ["+a+"]",err);
    try{render()}catch(e2){}
    alert((lang==="zh"?"操作失敗：":"Error: ")+(err&&err.message||"unknown"));
  }
}
let wxData=null,wxErr=false;
try{render();}catch(e){document.getElementById("app").innerHTML="<div style='padding:20px;color:red;font-size:14px;word-break:break-all'><b>ERROR:</b><br>"+e.message+"</div>";}
// ═══ SWIPE GESTURE ═══
(function(){
  // The redesigned month grid owns its swipe. Leave horizontal agenda filters to the browser.
  if(document.body.classList.contains("v4"))return;
  let sx=0,sy=0,swiping=false;
  document.addEventListener("touchstart",e=>{
    try{
      if(S.step!=="cal"||UI_TAB!=="calendar"||S.modal||S.showH||S.showStats||S.showSal||S.showLeavesOv||S.showShare||wxDetailShow||tideDetailShow)return;
      if(!e.touches||!e.touches[0])return;
      sx=e.touches[0].clientX;sy=e.touches[0].clientY;swiping=true;
    }catch(err){swiping=false}
  },{passive:true});
  document.addEventListener("touchend",e=>{
    try{
      if(!swiping)return;swiping=false;
      if(!e.changedTouches||!e.changedTouches[0])return;
      const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
      if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*0.7)return;
      if(dx<0){if(S.mo===12){S.yr++;S.mo=1}else S.mo++;loadLeaves();loadAdminEv();render()}
      else{if(S.mo===1){S.yr--;S.mo=12}else S.mo--;loadLeaves();loadAdminEv();render()}
    }catch(err){swiping=false}
  },{passive:true});
})();







// ═══ WEATHER ═══
const WXI={0:"☀️",1:"🌤",2:"⛅",3:"☁️",45:"🌫",48:"🌫",51:"🌦",53:"🌧",55:"🌧",61:"🌧",63:"🌧️",65:"🌧️",71:"🌨",73:"🌨",75:"❄️",80:"🌦",81:"🌧",82:"⛈",95:"⛈"};
const WXZ={0:"晴天",1:"大致晴",2:"局部多雲",3:"多雲",45:"霧",48:"霧",51:"小雨",53:"中雨",55:"大雨",61:"小雨",63:"中雨",65:"大雨",71:"小雪",73:"中雪",75:"大雪",80:"陣雨",81:"陣雨",82:"暴雨",95:"雷雨"};
const WXD={0:"Cerah",1:"Cerah",2:"Berawan",3:"Mendung",45:"Kabut",48:"Kabut",51:"Gerimis",53:"Hujan",55:"Hujan Lebat",61:"Hujan",63:"Hujan",65:"Hujan Lebat",71:"Salju",80:"Hujan",81:"Hujan",82:"Badai",95:"Petir"};
// Keep the full set of forecast and observation codes legible, including snow and hail.
// 雲量四級用氣象署的說法：代碼 2 是「多雲」、3 是整片雲蓋住的「陰」。以前寫成「局部多雲／多雲」，會跟官方差一級。
Object.assign(WXZ,{0:'晴',1:'晴時多雲',2:'多雲',3:'陰'});Object.assign(WXD,{1:'Cerah berawan'});
/* 有官方原文時中文直接用官方的詞（例：短暫陣雨、午後雷陣雨），其他用天氣碼對照。 */
function wxWord(code,label){return lang==='zh'&&label?label:(lang==='zh'?WXZ:WXD)[code]||''}
Object.assign(WXZ,{51:'毛毛雨',53:'毛毛雨',55:'濃毛毛雨',56:'凍毛毛雨',57:'凍毛毛雨',66:'凍雨',67:'強凍雨',68:'雨夾雪',69:'雨夾雪',77:'雪粒',85:'陣雪',86:'強陣雪',96:'雷雨伴冰雹',99:'雷雨伴強冰雹'});
Object.assign(WXD,{56:'Gerimis beku',57:'Gerimis beku',66:'Hujan beku',67:'Hujan beku lebat',68:'Hujan salju',69:'Hujan salju',73:'Salju',75:'Salju lebat',77:'Butir salju',85:'Hujan salju',86:'Hujan salju lebat',96:'Petir dan hujan es',99:'Petir dan hujan es lebat'});
let tideData=null,tideErr=false;
// ── 定位狀態（給 UI 顯示用）──
let geoState={status:'unknown',code:null,msg:'',source:'',accuracy:null,ts:0}; // status: unknown|locating|ok|fallback|denied
let wxPlace=null; // GPS 反查所在地：{county,town,display,source,lat,lon,ts}
const WX_POS_MAX_AGE_MS=30*60*1000;   // 位置快取最多 30 分鐘；避免人在移動後仍抓舊格點
const WX_PLACE_MAX_AGE_MS=30*60*1000; // 所在地反查快取最多 30 分鐘；與 GPS 位置同壽命
const WX_CACHE_MAX_AGE_MS=20*60*1000; // 逾時資料保留但明確標示，不能冒充即時。
const WX_OFFLINE_MAX_AGE_MS=6*60*60*1000;
const WX_REFRESH_MS=5*60*1000;
const WX_API_TIMEOUT_MS=12000;
const _wxClient=WeatherData.createClient();
let _wxPromise=null,_wxLoading=false,_wxErrorCode='',_wxLastAttemptAt=0,_wxRetryAt=0,_wxFailures=0;
let _wxRevision=0,_wxFlightRevision=0,_wxAuxPromise=null,_wxTideAt=0;
let _wxLocationResults=[],_wxSearchVersion=0,_wxSceneExpiry=0,_wxSceneTimer=0;
function _readWxJson(key){try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}}
function _readWxManual(){const p=_readWxJson('_wxManual');return WeatherData.validPosition(p)?p:null}
function _wxRecentFix(ts,now=Date.now()){
  const age=now-Number(ts);
  return Number.isFinite(age)&&age>=0&&age<WX_POS_MAX_AGE_MS;
}
function _wxStale(d=wxData){
  if(!d)return false;
  const now=Date.now(),updated=Number(d.updatedAt),source=Number(d.sourceTime||updated);
  return !Number.isFinite(updated)||!Number.isFinite(source)||updated>now||now-updated>WX_CACHE_MAX_AGE_MS||now-source>90*60000||source-now>30*60000;
}
const WX_CACHE_SCHEMA=465; // 存的是原始資料＋算好的結果；欄位改變時加號，舊的就不再採用
function _saveWxCache(){if(WeatherData.validWeather(wxData))try{localStorage.setItem('_wxCache',JSON.stringify({schema:WX_CACHE_SCHEMA,ts:wxData.updatedAt,d:wxData}))}catch(e){}}
function _restoreWxCache(){
  if(wxData)return;
  const c=_readWxJson('_wxCache'),manual=_readWxManual(),pos=manual||_readWxJson('_wxPos');
  // Reject old service-worker caches with stripped location parameters, malformed arrays and future timestamps.
  if(!c||c.schema!==WX_CACHE_SCHEMA||!WeatherData.validWeather(c.d)||!c.ts||Date.now()-c.ts<0||Date.now()-c.ts>WX_OFFLINE_MAX_AGE_MS)return;
  if(!!manual!==(c.d.locationSource==='manual')||c.ts!==c.d.updatedAt)return;
  if(WeatherData.validPosition(pos)&&_geoDistKm(pos.lat,pos.lon,c.d.lat,c.d.lon)>2)return;
  // 重算一次：存檔時的測站修正會隨時間減弱，不能照抄幾小時前的結果。
  wxData=WxBlend.rebuild(c.d);wxData._cached=true;wxErr=false;
}
function _wxErrorText(){
  const zh=lang==='zh';
  if(_wxErrorCode==='location'||_wxErrorCode==='denied')return zh?'無法取得位置；請開啟定位，或自行選擇地點。':'Lokasi tidak tersedia. Aktifkan lokasi atau pilih tempat.';
  if(_wxErrorCode==='offline')return zh?'目前沒有網路，連線恢復後會自動更新。':'Sedang offline. Cuaca diperbarui saat tersambung.';
  if(_wxErrorCode==='rate-limit')return zh?'免費來源暫時限制請求，系統會稍後自動重試。':'Sumber sedang membatasi permintaan; akan dicoba otomatis.';
  if(_wxErrorCode==='stale')return zh?'來源資料尚未更新，稍後會自動重試。':'Data sumber belum terbaru; akan dicoba otomatis.';
  return zh?'天氣來源暫時無法連線，系統會自動重試。':'Sumber cuaca belum terhubung; akan dicoba otomatis.';
}
const WX_REVERSE_TIMEOUT_MS=4500;

function _nNum(v){v=parseFloat(v);return Number.isFinite(v)?v:null}
function _geoDistKm(lat1,lon1,lat2,lon2){
  lat1=_nNum(lat1);lon1=_nNum(lon1);lat2=_nNum(lat2);lon2=_nNum(lon2);
  if(lat1===null||lon1===null||lat2===null||lon2===null)return null;
  const R=6371,toRad=d=>d*Math.PI/180;
  const dLat=toRad(lat2-lat1),dLon=toRad(lon2-lon1);
  const a=Math.sin(dLat/2)**2+Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function _twNameVariants(s){
  s=String(s||'').trim();
  if(!s)return[];
  const out=[s];
  if(s.indexOf('臺')>=0)out.push(s.replace(/臺/g,'台'));
  if(s.indexOf('台')>=0)out.push(s.replace(/台/g,'臺'));
  return [...new Set(out.filter(Boolean))];
}
const TW_COUNTY_SET=new Set('基隆市,臺北市,台北市,新北市,桃園市,新竹市,新竹縣,苗栗縣,臺中市,台中市,彰化縣,南投縣,雲林縣,嘉義市,嘉義縣,臺南市,台南市,高雄市,屏東縣,臺東縣,台東縣,花蓮縣,宜蘭縣,澎湖縣,金門縣,連江縣'.split(','));
function _isCountryOrBroadArea(s){
  s=String(s||'').trim();
  return !s||/^(臺灣|台灣|中華民國|Taiwan|Taiwan Province|Republic of China|ROC)$/i.test(s)||/^(全臺|全台|全國|北部|中部|南部|東部|離島)$/.test(s);
}
function _isValidTwCounty(s){
  s=_cleanTwAreaName(s);
  return !!s&&!_isCountryOrBroadArea(s)&&TW_COUNTY_SET.has(s);
}
function _isValidTwTown(s){
  s=_cleanTwAreaName(s);
  return !!s&&!_isCountryOrBroadArea(s)&&/[區鄉鎮市]$/.test(s)&&!TW_COUNTY_SET.has(s);
}
function _pickValidCounty(){
  for(const v of arguments){const c=_cleanTwAreaName(v);if(_isValidTwCounty(c))return c}
  return '';
}
function _pickValidTown(){
  for(const v of arguments){const t=_cleanTwAreaName(v);if(_isValidTwTown(t))return t}
  return '';
}
function _cleanTwAreaName(s){
  s=String(s||'').trim();
  if(!s)return'';
  const map={
    'Taipei City':'臺北市','New Taipei City':'新北市','Taoyuan City':'桃園市','Taichung City':'臺中市','Tainan City':'臺南市','Kaohsiung City':'高雄市',
    'Keelung City':'基隆市','Hsinchu City':'新竹市','Chiayi City':'嘉義市','Hsinchu County':'新竹縣','Miaoli County':'苗栗縣','Changhua County':'彰化縣','Nantou County':'南投縣','Yunlin County':'雲林縣','Chiayi County':'嘉義縣','Pingtung County':'屏東縣','Yilan County':'宜蘭縣','Hualien County':'花蓮縣','Taitung County':'臺東縣','Penghu County':'澎湖縣','Kinmen County':'金門縣','Lienchiang County':'連江縣',
    'Taiwan':'','Taiwan Province':'','Republic of China':'','ROC':'','臺灣':'','台灣':'','臺灣省':'','台灣省':''
  };
  if(map[s]!==undefined)return map[s];
  s=s.replace(/^台灣省/,'').replace(/^臺灣省/,'').replace(/^Taiwan Province/i,'').trim();
  if(_isCountryOrBroadArea(s))return'';
  return s;
}
function _extractGpsPlaceFromAddress(addr){
  addr=addr||{};
  // 嚴格只接受台灣縣市 + 鄉鎮市區；絕不把「臺灣 / 台灣 / 南部 / 全臺」當所在地。
  const county=_pickValidCounty(addr.county,addr.city,addr.state_district,addr.state);
  let town=_pickValidTown(addr.city_district,addr.town,addr.suburb,addr.village,addr.municipality,addr.district,addr.quarter);
  if(town===county)town='';
  return {county,town};
}
async function reverseGeocodeGps(lat,lon,force){
  const revision=_wxRevision;
  lat=_nNum(lat);lon=_nNum(lon);
  if(lat===null||lon===null)return null;
  if(!force){
    try{
      const c=JSON.parse(localStorage.getItem('_wxPlace'));
      const d=c&&_geoDistKm(lat,lon,c.lat,c.lon);
      if(c&&c.county&&c.ts&&Date.now()>=c.ts&&(Date.now()-c.ts)<WX_PLACE_MAX_AGE_MS&&d!==null&&d<2&&(_isValidTwCounty(c.county)||_isValidTwTown(c.town))){return c}
    }catch(e){}
  }
  // 完全以 GPS 經緯度反查目前行政區；反查失敗時不使用鹽水或任何固定地點頂替。
  const url=`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=zh-TW`;
  try{
    const {data}=await WeatherData.json(url,{timeout:WX_REVERSE_TIMEOUT_MS});
    const a=data&&data.address||{};
    const place=_extractGpsPlaceFromAddress(a);
    if(!place.county&&!place.town)return null;
    const out={county:place.county||'',town:place.town||'',display:[place.county,place.town].filter(Boolean).join(' '),source:'gps-reverse',lat,lon,ts:Date.now()};
    try{if(revision===_wxRevision)localStorage.setItem('_wxPlace',JSON.stringify(out))}catch(e){}
    return out;
  }catch(e){
    try{
      const u2=`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=zh`;
      const {data:d2}=await WeatherData.json(u2,{timeout:WX_REVERSE_TIMEOUT_MS});
      if(d2){
        const admin=d2.localityInfo&&d2.localityInfo.administrative||[];
        const pick=admin.find(x=>/區|鎮|鄉|District|Township/i.test(x.description||''));
        const county=_pickValidCounty(d2.principalSubdivision,d2.city,d2.localityInfo?.administrative?.find(x=>/縣|市|County|City/i.test(x.description||''))?.name);
        const town=_pickValidTown(d2.locality,pick&&pick.name);
        if(county||town){
          const out={county:county||'',town:town&&town!==county?town:'',display:[county,town&&town!==county?town:''].filter(Boolean).join(' '),source:'gps-reverse-bdc',lat,lon,ts:Date.now()};
          try{if(revision===_wxRevision)localStorage.setItem('_wxPlace',JSON.stringify(out))}catch(e2){}
          return out;
        }
      }
    }catch(e2){}
    return null;
  }
}
function _currentGpsPlace(){return wxPlace||(wxData&&wxData.place)||null}
function _gpsPlaceKeys(){
  const p=_currentGpsPlace();
  if(!p)return[];
  const county=_isValidTwCounty(p.county)?_cleanTwAreaName(p.county):'';
  const town=_isValidTwTown(p.town)?_cleanTwAreaName(p.town):'';
  if(!county&&!town)return[];
  const keys=[];
  if(county)_twNameVariants(county).forEach(x=>keys.push(x));
  if(town)_twNameVariants(town).forEach(x=>keys.push(x));
  if(county&&town){
    _twNameVariants(county+town).forEach(x=>keys.push(x));
    _twNameVariants(county+' '+town).forEach(x=>keys.push(x));
  }
  return [...new Set(keys.filter(k=>k&&!_isCountryOrBroadArea(k)))];
}
function _gpsPlaceText(){const p=_currentGpsPlace();if(!p)return'';const county=_isValidTwCounty(p.county)?_cleanTwAreaName(p.county):'';const town=_isValidTwTown(p.town)?_cleanTwAreaName(p.town):'';return [county,town].filter(Boolean).join(' ')}

// ── 官方標準定位：Permissions API 查狀態 → getCurrentPosition → 完整錯誤碼處理 ──
// opts.force=true 時：強制高精度、禁止使用系統位置快取（用於「重新抓取」）
// 回傳 {lat,lon,fresh,accuracy} 或 null（失敗）
async function getGeoPosition(opts){
  opts=opts||{};
  const force=!!opts.force;
  if(!('geolocation' in navigator)){geoState={status:'fallback',code:null,msg:'此裝置不支援定位',source:'unsupported',accuracy:null,ts:Date.now()};return null}
  let permState='prompt';
  try{
    if(navigator.permissions&&navigator.permissions.query){
      const ps=await navigator.permissions.query({name:'geolocation'});
      permState=ps.state; // granted | denied | prompt
    }
  }catch(e){}
  if(permState==='denied'){
    geoState={status:'denied',code:1,msg:lang==='zh'?'定位權限被拒絕':'Location denied',source:'permission',accuracy:null,ts:Date.now()};
    return null;
  }
  geoState={status:'locating',code:null,msg:'',source:force?'gps-force':'gps',accuracy:null,ts:Date.now()};
  try{
    const pos=await new Promise((ok,no)=>{
      const timer=setTimeout(()=>no({code:3}),force?12500:8500);
      const yes=p=>{clearTimeout(timer);ok(p)},bad=e=>{clearTimeout(timer);no(e)};
      navigator.geolocation.getCurrentPosition(yes,bad,{
        enableHighAccuracy:force,
        timeout:force?12000:8000,
        maximumAge:force?0:WX_POS_MAX_AGE_MS
      });
    });
    // Browsers may supply a cached fix. Preserve when the device really
    // measured it so cache hits cannot silently extend the GPS lifetime.
    const ts=Number(pos.timestamp??Date.now());
    if(!_wxRecentFix(ts))throw {code:3};
    const lat=Number(pos.coords.latitude).toFixed(5);
    const lon=Number(pos.coords.longitude).toFixed(5);
    const accuracy=Number.isFinite(pos.coords.accuracy)?Math.round(pos.coords.accuracy):null;
    geoState={status:'ok',code:null,msg:'',source:force?'gps-force':'gps',accuracy,ts};
    return {lat,lon,fresh:true,accuracy,ts};
  }catch(err){
    // 官方錯誤碼：1=PERMISSION_DENIED 2=POSITION_UNAVAILABLE 3=TIMEOUT
    const code=err&&err.code;
    let msg='';
    if(code===1)msg=lang==='zh'?'定位權限被拒絕':'Location denied';
    else if(code===2)msg=lang==='zh'?'目前無法取得位置':'Position unavailable';
    else if(code===3)msg=lang==='zh'?'定位逾時':'Location timeout';
    else msg=lang==='zh'?'定位失敗':'Location failed';
    geoState={status:code===1?'denied':'fallback',code:code,msg:msg,source:'error',accuracy:null,ts:Date.now()};
    return null;
  }
}

function _nowHourKey(){
  const n=new Date();
  return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")+"T"+String(n.getHours()).padStart(2,"0");
}

function _wxHourIndex(){
  if(!wxData||!wxData.hTime)return -1;
  const nh=_nowHourKey();
  return wxData.hTime.findIndex(t=>String(t).startsWith(nh));
}

// ═══ 預報來源 ═══
// 畫面上的每個預報數字都由 WxBlend.rebuild（wx-blend.js）從三種原始資料算出：
//   wx.base     兩個全球模式（weather-data.js）
//   wx.official 中央氣象署鄉鎮預報：逐時 3 天＋一週（wx-official.js 直接讀官方公開檔案）
//   wx.obs      附近測站的 10 分鐘實測
// 任何一項更新只要放進 wx 再 rebuild 一次；不在別處改寫 hTemp、hPrec、days 這些結果。
// 下面這個雲端服務只在官方檔案讀不到時當備援（只有機率、天氣與溫度）。
const CWA_FCST_URL='https://cwa-forecast.onerkk.workers.dev';
const WX_INDEX_URL='./wx-index.json?v=466',WX_OFFICIAL_CHECK_MS=10*60*1000;
const _inTaiwan=p=>!!p&&p.lat>=21.5&&p.lat<=26.6&&p.lon>=117.9&&p.lon<=122.6;

function _cwaForecastMatchesPlace(data,place){
  if(!place||!_isValidTwCounty(place.county)||data.scope==='county')return false;
  const p=data.place||data.location||{},clean=s=>String(s||'').replace(/台/g,'臺').replace(/\s/g,'');
  const county=_pickValidCounty(data.county,data.city,data.town,p.county,p.city,p.town);
  const town=_pickValidTown(data.town,p.town,p.district);
  if(county&&clean(county)!==clean(place.county))return false;
  if(town&&clean(town)!==clean(place.town))return false;
  // County forecasts must not be labelled as a township-specific forecast.
  return !!town&&clean(town)===clean(place.town);
}
async function _fetchCwaForecast(lat,lon,place,force){
  try{
    const u=new URL(CWA_FCST_URL);
    u.searchParams.set('lat',lat);
    u.searchParams.set('lon',lon);
    if(place&&place.county)u.searchParams.set('county',place.county);
    if(place&&place.town)u.searchParams.set('town',place.town);
    if(force)u.searchParams.set('_',String(Date.now()));
    const {data:d}=await WeatherData.json(u.toString(),{timeout:7000});
    const usable=x=>x&&x.ok&&x.hourly&&typeof x.hourly==='object';
    if(usable(d)&&_cwaForecastMatchesPlace(d,place)){d._scope='town';return d}
    // v406 治本：worker 目前回的是「縣市」預報（F-D0047-089），而且只用經緯度挑最近的縣市，
    // 不看 county 參數 —— 鹽水區會被配到嘉義縣。舊邏輯要求鄉鎮名完全相符，所以官方機率永遠被丟掉。
    // 現在：縣市相符就採用並標示為「縣市預報」；配錯縣市就改用該縣市的定位點重抓一次，仍不符才放棄。
    // A mismatched township does not become a county forecast just because
    // its parent county matches. Some legacy workers return the county in "town".
    const countyMatch=x=>usable(x)&&x.scope!=='town'&&_isValidTwCounty(place?.county)&&
      !_pickValidTown(x.town,x.place?.town,x.location?.town,x.place?.district,x.location?.district)&&
      _cwaForecastCountyOf(x)===_cwaCleanName(place.county);
    if(countyMatch(d)){d._scope='county';return d}
    const anchor=CWA_COUNTY_ANCHOR[_cwaCleanName(place&&place.county)];
    if(!anchor)return null;
    const u2=new URL(CWA_FCST_URL);
    u2.searchParams.set('lat',anchor[0]);u2.searchParams.set('lon',anchor[1]);
    if(force)u2.searchParams.set('_',String(Date.now()));
    const {data:d2}=await WeatherData.json(u2.toString(),{timeout:7000});
    if(countyMatch(d2)){d2._scope='county';return d2}
    return null;
  }catch(e){return null}
}
// 各縣市定位點（縣市政府所在地）。已逐一實測：以這些座標查詢，worker 回傳的就是該縣市。
const CWA_COUNTY_ANCHOR={'基隆市':[25.1283,121.7419],'臺北市':[25.0375,121.5637],'新北市':[25.0120,121.4657],'桃園市':[24.9937,121.3010],'新竹市':[24.8066,120.9686],'新竹縣':[24.8270,121.0129],'苗栗縣':[24.5648,120.8208],'臺中市':[24.1618,120.6469],'彰化縣':[24.0756,120.5445],'南投縣':[23.9026,120.6906],'雲林縣':[23.6993,120.5263],'嘉義市':[23.4812,120.4536],'嘉義縣':[23.4588,120.2930],'臺南市':[22.9920,120.1850],'高雄市':[22.6209,120.3120],'屏東縣':[22.6830,120.4880],'宜蘭縣':[24.7307,121.7631],'花蓮縣':[23.9913,121.6198],'臺東縣':[22.7554,121.1503],'澎湖縣':[23.5700,119.5664],'金門縣':[24.4368,118.3186],'連江縣':[26.1579,119.9517]};
function _cwaCleanName(s){return String(s||'').replace(/台/g,'臺').replace(/\s/g,'')}
function _cwaForecastCountyOf(data){
  const p=(data&&(data.place||data.location))||{};
  for(const v of [data&&data.county,data&&data.city,p.county,p.city,data&&data.town,p.town]){const c=_cwaCleanName(v);if(CWA_COUNTY_ANCHOR[c])return c}
  return '';
}

// 降雨機率的原則（計算在 WxBlend.rebuild）：
// 1. hPrec 只代表「預報機率」；官方有值就照原樣顯示，不改寫。
// 2. 官方沒有的時段（第 4 天以後、國外）才用模式，而且先換算成實際發生的頻率；不取兩者最大值。
// 3. 雨量站只描述「現在附近是否有雨」，不得修改未來的預報機率。
// 4. hPrecModel / hPopCwa / hPopSource 保留來源，可在 UI 與警報中清楚標示。
function _normalPop(v){
  if(v===null||v===undefined||v==='')return null;
  v=Number(v);
  return Number.isFinite(v)&&v>=0&&v<=100?Math.round(v):null;
}
function _popSourceAt(wx,i){
  if(wx&&Array.isArray(wx.hPopSource)&&wx.hPopSource[i])return wx.hPopSource[i];
  return wx&&wx._popSource&&String(wx._popSource).startsWith('cwa')?'cwa':'open-meteo';
}
function _popSourceLabel(src,isZh){
  if(src==='cwa'){const county=typeof wxData!=='undefined'&&wxData&&wxData._cwaScope==='county';return isZh?(county?'中央氣象署縣市預報':'中央氣象署鄉鎮預報'):(county?'Prakiraan kabupaten CWA':'Prakiraan kecamatan CWA')}
  if(src==='open-meteo')return isZh?'Open-Meteo 模式預報':'Prakiraan model Open-Meteo';
  if(src==='met-no')return isZh?'MET Norway 模式備援':'Model cadangan MET Norway';
  return isZh?'無資料':'Tidak ada data';
}

/* 把備援服務的回應放進 wx.official，再由同一套算法重算。 */
function _mergeCwaForecast(wx,fc){
  const official=wx&&Array.isArray(wx.hTime)?WxBlend.fromWorker(fc):null;if(!official)return false;
  wx.official={...official,checkedAt:Date.now()};WxBlend.rebuild(wx);return true;
}
/* 官方鄉鎮預報：先直接讀氣象署公開檔案（逐時溫度、體感、濕度、風、機率、天氣＋一週高低溫）；讀不到才用備援服務。
   地名反查失敗時用座標找最近的鄉鎮（只限臺灣）。同一鄉鎮 10 分鐘內不重複檢查。 */
async function _applyOfficial(wx,pos,place){
  const county=place&&_isValidTwCounty(place.county);
  if(!county&&(place&&(place.county||place.town)||!_inTaiwan(pos)))return false;
  const old=wx.official,same=old&&(!county||_cwaCleanName(old.county)===_cwaCleanName(place.county)&&(!place.town||_cwaCleanName(old.town)===_cwaCleanName(place.town)));
  if(old&&!same)wx.official=null;
  if(same&&old.kind==='cwa-town'&&Date.now()-old.checkedAt<WX_OFFICIAL_CHECK_MS)return false;
  let next=null;
  try{next=await WxOfficial.forecast(place,pos,{index:await WxOfficial.loadIndex(WX_INDEX_URL),previous:same?old:null})}catch(e){}
  if(next){wx.official=next;WxBlend.rebuild(wx);return true}
  if(same&&old.kind==='cwa-town'&&Date.now()-old.checkedAt<6*3600000)return false; // 這次讀不到，沿用上一份官方預報
  const fc=county?await _fetchCwaForecast(pos.lat,pos.lon,place,false):null;
  if(fc)return _mergeCwaForecast(wx,fc);
  if(!same&&old)WxBlend.rebuild(wx);
  return !same&&!!old;
}
/* 沒有任何模式時，只用官方鄉鎮預報組成一份完整的天氣資料（第 4 天以後只有高低溫，逐時欄位留空，不補假值）。 */
async function _officialOnly(pos,place){
  if(!_inTaiwan(pos)||place&&place.county&&!_isValidTwCounty(place.county))return null;
  try{
    const official=await WxOfficial.forecast(place&&place.county?place:null,pos,{index:await WxOfficial.loadIndex(WX_INDEX_URL),previous:wxData&&wxData.official||null});
    if(!official||!official.near||!official.week)return null;
    const now=Date.now(),start=new Date(now).setHours(0,0,0,0),hTime=Array.from({length:168},(_,i)=>{const d=new Date(start+i*3600000),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:00`});
    const wx=WxBlend.rebuild({lat:Number(pos.lat),lon:Number(pos.lon),elevation:wxData&&_geoDistKm(pos.lat,pos.lon,wxData.lat,wxData.lon)<1?wxData.elevation??null:null,provider:'cwa',source:'中央氣象署',models:[],updatedAt:now,sourceTime:now,code:null,currentPrecip:null,days:[],hTime,base:{ec:null,ic:null},official},now);
    const live=WxBlend.live(wx,now);wx.temp=live&&live.temp!==null?Math.round(live.temp):null;
    return WeatherData.validWeather(wx)?wx:null;
  }catch(e){return null}
}
/* 附近測站與雨量站。官方每 10 分鐘一筆，實測約 13 分鐘後（雨量約 7 分鐘後）才公開；還不到時間就不抓。 */
async function _applyStations(wx,pos){
  if(!_inTaiwan(pos)||navigator.onLine===false)return false;
  // 雲端服務那種單站讀數（沒有 stations）只是頂著用，仍要換成多站合成的。
  const now=Date.now(),seen=wx.obs&&wx.obs.stations?wx.obs.time:0,rained=wx.gauge?Date.parse(wx.gauge.obsTime):0;
  if(now-seen<22*60000&&now-rained<16*60000)return false;
  try{
    const index=await WxOfficial.loadIndex(WX_INDEX_URL),opt={index,elev:wx.elevation??null};
    const [s,g]=await Promise.all([now-seen<22*60000?null:WxOfficial.stations(pos,opt).catch(()=>null),now-rained<16*60000?null:WxOfficial.gauge(pos,opt).catch(()=>null)]);
    let changed=false;
    if(s&&s.time>seen&&s.temperature!==null){wx.obs=s;WxBlend.rebuild(wx);changed=true}
    if(g&&Date.parse(g.obsTime)>rained){wx.gauge=g;changed=true}
    if(changed)_rememberWet({rainObservation:wx.gauge||null,weatherObservation:wx.obs||null},pos);
    return changed;
  }catch(e){return false}
}
/* 你所在那一格（約 1.4 公里見方）的雷達回波，與氣象署用雷達外推的「未來 1 小時雨量」。每 10 分鐘一版，約 15 分鐘後公開。 */
async function _applyOutlook(wx,pos){
  if(!_inTaiwan(pos)||navigator.onLine===false)return false;
  const now=Date.now(),old=wx.outlook;if(old&&now-old.checkedAt<4*60000||old&&old.next&&now-old.next.at<24*60000)return false;
  const [next,echo]=await Promise.all(['next','echo'].map(kind=>WxOfficial.cells(kind,pos).catch(()=>null)));
  if(!next&&!echo)return false;
  wx.outlook={next:next||old&&old.next||null,echo:echo||old&&old.echo||null,checkedAt:now};return true;
}
/* 官方檔案一時讀不到測站時，用雲端服務回的那一站頂著。 */
function _takeWorkerReading(wx,data){
  const o=NatureContext.normalizeObservation(data&&data.weatherObservation);
  if(!wx||!wx.base||!o||o.temperature===null||!(o.distanceKm>=0&&o.distanceKm<=20)||!Number.isFinite(o.time)||wx.obs&&o.time-wx.obs.time<15*60000)return;
  wx.obs={...o,obsTime:new Date(o.time).toISOString(),count:1,gustKmh:null,gustAt:null,hi:null,lo:null};WxBlend.rebuild(wx);
}

// 前景動畫只代表目前狀態；未來降雨機率與警報不能把尚未下雨的現在畫成雨天。
function _syncWeatherFx(){
  try{
    const fx=window.WxFx;if(!fx||typeof fx.update!=='function')return;
    _wxSceneExpiry=0;
    if(!wxData||_wxStale()){fx.update(null,null,0,0,{context:{mode:'none',reason:'stale',expiresAt:0}});return}
    // Resolve the same station, timestamp, condition and units as the heading.
    // Only the artwork additionally needs the official local typhoon gate.
    let typhoon=null;
    try{
      const a=evaluateTyphoonCWA(APP_CFG.wxAlerts||{},true);
      if(a&&a.official&&a.notifyEligible&&typhoonData.landAlert&&_typhoonAreaMatch(typhoonData)){
        const at=Number(typhoonData._clientFetchedAt);
        typhoon={official:true,local:true,time:at,expires:at+600000};
      }
    }catch(_){}
    const context=_wxCurrentView(wxData,typhoon).context;
    _wxSceneExpiry=context.expiresAt;
    // 讀數一到期就馬上用剩下的資料重算；只靠每 15 秒檢查一次，雨會先停幾秒再回來。
    if(typeof setTimeout==='function'){clearTimeout(_wxSceneTimer);const left=context.expiresAt-Date.now();if(left>0&&left<7200000)_wxSceneTimer=setTimeout(()=>_refreshExpiredScene(),left+30)}
    fx.update(context.code,context.temp,0,context.wind,{...context,context,cloud:context.cloud,rain:context.rain,lat:wxData.lat,lon:wxData.lon});
    try{if(window.MyShiftAppearance)MyShiftAppearance.apply()}catch(_){}
  }catch(e){console.log('sync weather fx err',e)}
}
try{window._syncWeatherFx=_syncWeatherFx}catch(e){}

// Single flight: automatic updates, focus, login and manual reload share the same request.
function loadWx(arg){
  const opts=typeof arg==='boolean'?{force:arg}:(arg&&typeof arg==='object'?arg:{});
  // Dedupe per location, not globally. A previous provider may still be waiting
  // for its fallback while a new city is already selected.
  if(_wxPromise&&_wxFlightRevision===_wxRevision)return _wxPromise;
  _restoreWxCache();
  const now=Date.now();
  if(navigator.onLine===false){_wxErrorCode='offline';wxErr=!wxData;render();_syncWeatherFx();return Promise.resolve(false)}
  if(!opts.force&&!opts.relocate&&now<_wxRetryAt)return Promise.resolve(false);
  const minAge=opts.force?10000:(opts.resume?60000:WX_REFRESH_MS);
  if(!opts.relocate&&_wxLastAttemptAt&&now-_wxLastAttemptAt<minAge)return Promise.resolve(false);
  _wxLastAttemptAt=now;_wxLoading=true;_wxErrorCode='';wxErr=false;
  const revision=_wxRevision;_wxFlightRevision=revision;render();
  _wxPromise=(async()=>{
    try{
      let pos=_readWxManual(),locSource=pos?'manual':'cache';
      if(!pos){
        const cached=_readWxJson('_wxPos');
        if(!opts.relocate&&WeatherData.validPosition(cached)&&_wxRecentFix(cached.ts,now))pos=cached;
        if(!pos){
          const g=await getGeoPosition({force:!!opts.relocate});
          if(revision!==_wxRevision)return false;
          if(WeatherData.validPosition(g)){
            pos={...g,ts:g.ts??Date.now()};locSource='gps';
            if(typeof followWeatherLocation==='function')followWeatherLocation();
            try{localStorage.setItem('_wxPos',JSON.stringify(pos))}catch(e){}
          }else if(WeatherData.validPosition(cached)&&cached.ts>0&&cached.ts<=Date.now()){pos=cached;locSource='last-known'}
          else throw Object.assign(new Error('Location unavailable'),{code:'location'});
        }
      }
      if(revision!==_wxRevision)return false;
      const oldPlace=pos.place||_readWxJson('_wxPlace');
      const distance=oldPlace&&_geoDistKm(pos.lat,pos.lon,oldPlace.lat,oldPlace.lon);
      const place=oldPlace&&distance!==null&&distance<2&&(locSource==='manual'||(now>=oldPlace.ts&&now-oldPlace.ts<WX_PLACE_MAX_AGE_MS))?oldPlace:null;
      if(wxData&&_geoDistKm(pos.lat,pos.lon,wxData.lat,wxData.lon)>2){wxData=null;wxPlace=null;tideData=null;_wxTideAt=0;typhoonData=null;earthquakeData=null;_syncWeatherFx();render();}
      // 兩個模式來源都連不上時，臺灣還有官方預報可以單獨撐起整頁。
      const fresh=await _wxClient.get(pos).catch(async e=>{const alone=await _officialOnly(pos,place);if(alone)return alone;throw e});
      if(revision!==_wxRevision)return false;
      // 官方預報、測站讀數各有自己的更新時間；換新模式資料時一起帶過來，畫面不會先跳回純模式再跳回官方。
      const {official=fresh.official||null,obs=null,gauge=null,outlook=null}=wxData||{};
      wxData=WxBlend.rebuild({...fresh,official:fresh.official||official,obs,gauge,outlook,locationSource:locSource,positionAt:pos.ts,posAccuracy:pos.accuracy||null,place});
      wxPlace=place;wxErr=false;_wxErrorCode='';_wxFailures=0;_wxRetryAt=0;_saveWxCache();
      // Temperature and forecast are visible immediately; optional services run independently.
      render();_syncWeatherFx();
      _refreshWxExtras(wxData,pos,revision);
      return true;
    }catch(e){
      if(revision!==_wxRevision)return false;
      _wxErrorCode=e.code||'network';wxErr=!wxData;
      if(wxData)wxData._cached=true;
      _wxFailures++;_wxRetryAt=Math.max(e.retryAt||0,Date.now()+Math.min(WX_REFRESH_MS,15000*2**Math.min(_wxFailures-1,5)));
      return false;
    }finally{
      if(revision===_wxRevision){
        _wxLoading=false;_wxPromise=null;render();
        try{_syncWeatherFx();checkAndNotifyAlerts()}catch(e){}
      }
    }
  })();
  return _wxPromise;
}
async function _refreshWxExtras(wx,pos,revision){
  if(_wxAuxPromise&&_wxAuxPromise.revision===revision)return _wxAuxPromise;
  const here=()=>revision===_wxRevision&&wxData===wx,show=changed=>{if(changed&&here()){_saveWxCache();_syncWeatherFx();render()}};
  const task=(async()=>{
    // 測站與雷達只需要座標，不等地名反查。
    const stationJob=Promise.all([_applyStations(wx,pos).then(show),_applyOutlook(wx,pos).then(show)]);
    const locationJob=(async()=>{
      const place=wx.locationSource==='manual'?wx.place:await reverseGeocodeGps(pos.lat,pos.lon,false);
      if(revision!==_wxRevision||wxData!==wx)return;
      if(place){wx.place=place;wxPlace=place;render()}
      // Manual places and old GPS fixes are not sent as a fresh physical GPS location.
      if(wx.locationSource!=='manual'&&wx.locationSource!=='last-known'&&_wxRecentFix(pos.ts)){
        try{navigator.serviceWorker?.controller?.postMessage({type:'WX_POS',lat:Number(pos.lat),lon:Number(pos.lon),accuracy:pos.accuracy,place,ts:pos.ts})}catch(e){}
      }
      // The station report and the forecast are independent. A slow county
      // forecast should not hold back measured weather or official alerts.
      try{loadCwaData({force:false});loadPlaceStation()}catch(e){}
      show(await _applyOfficial(wx,pos,place));
    })();
    const tideJob=(async()=>{
      if(Date.now()-_wxTideAt<3600000)return;
      _wxTideAt=Date.now();
      try{
        // v409：帶座標（取到小數 2 位，約 1 公里，利於快取）。新版 worker 只回最近的一個地點（幾 KB）；
        // 舊版 worker 會忽略參數、照舊回整份 5 MB 資料，所以逾時放寬到 20 秒，兩種都能用。
        const tideUrl='https://cwa-tide.onerkk.workers.dev/?lat='+Number(pos.lat).toFixed(2)+'&lon='+Number(pos.lon).toFixed(2);
        const {data:td}=await WeatherData.json(tideUrl,{timeout:20000,cache:'default'});
        const forecasts=td.records?.TideForecasts||[];
        const ordered=forecasts.filter(f=>WeatherData.validPosition({lat:f.Location?.Latitude,lon:f.Location?.Longitude})).sort((a,b)=>_geoDistKm(pos.lat,pos.lon,a.Location.Latitude,a.Location.Longitude)-_geoDistKm(pos.lat,pos.lon,b.Location.Latitude,b.Location.Longitude));
        // 一天只有一次潮的地方，官方給的是單一物件而不是清單；澎湖吉貝沒有臺灣高程，只有當地平均海平面
        const loc=ordered[0]?.Location,tides=[],many=v=>Array.isArray(v)?v:v?[v]:[],station=_tidePlace(loc?.LocationName),recent=ts=>Number.isFinite(ts)&&ts>=Date.now()-24*3600000&&ts<Date.now()+7*24*3600000;
        let msl=false;
        many(loc?.TimePeriods?.Daily).forEach(day=>many(day.Time).forEach(t=>{
          let height=WeatherData.num(t.TideHeights?.AboveTWVD);if(height===null){height=WeatherData.num(t.TideHeights?.AboveLocalMSL);if(height!==null)msl=true}
          if(height!==null&&recent(Date.parse(t.DateTime)))tides.push({date:day.Date,time:t.DateTime,type:t.Tide||'',height});
        }));
        // 官方檔案每天從當天零點重新開始；前一晚最後一次潮留著，半夜到第一次潮之間才推得出水位
        const first=Math.min(...tides.map(x=>Date.parse(x.time)));
        if(tides.length&&tideData&&tideData.station===station)tides.push(...tideData.tides.filter(x=>recent(Date.parse(x.time))&&Date.parse(x.time)<first-3600000));
        tides.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
        if(revision!==_wxRevision||wxData!==wx)return;
        tideData=tides.length?{station,km:_geoDistKm(pos.lat,pos.lon,loc.Latitude,loc.Longitude),msl,tides}:null;tideErr=!tideData;
      }catch(e){if(revision===_wxRevision){tideErr=true;_wxTideAt=Date.now()-3600000+WX_REFRESH_MS}}
      if(revision===_wxRevision)render();
    })();
    await Promise.allSettled([locationJob,stationJob,tideJob]);
  })().finally(()=>{
    if(_wxAuxPromise!==task)return;
    _wxAuxPromise=null;
    if(revision===_wxRevision&&wxData&&wxData!==wx)_refreshWxExtras(wxData,{lat:wxData.lat,lon:wxData.lon,ts:wxData.positionAt},revision);
  });
  task.revision=revision;
  _wxAuxPromise=task;
  return task;
}
/* 潮汐地點的官方寫法把類別放在前面（漁港布袋、海水浴場南灣、海釣梧棲港），換成平常的說法。 */
function _tidePlace(name){
  const m=/^(漁港|海水浴場|海釣)(.+)$/.exec(String(name||''));
  return !m?String(name||''):m[1]==='海釣'||/(漁港|海水浴場|海園)$/.test(m[2])?m[2]:m[2]+m[1];
}

// ═══ 現在天氣用哪一個測站 ═══
// 上一次確定有雨是什麼時候。小雨每 10 分鐘的讀數會忽有忽無，下一次讀數是 0 時要靠這筆判斷是不是還在下。
// 測站的天氣文字比雨量晚 3～4 分鐘到，偶爾會空一下（超過 20 分鐘就不算數），所以文字回報有雨也一起記。
let _wetReadings=(()=>{try{return JSON.parse(localStorage.getItem('_rainWet'))||{}}catch(e){return{}}})();
function _rememberWet(data,at){
  const ro=data&&data.rainObservation,o=NatureContext.normalizeObservation(data&&data.weatherObservation),near=[];
  const mm=_numRain(ro&&(ro.rain10Min!=null?ro.rain10Min:ro.precipitation)),id=ro&&(ro.stationId||ro.stationName);
  if(id&&mm>0)near.push(['g:'+id,{time:_parseObsTimeMs(ro.obsTime),rain10:mm}]);
  if(at&&o&&o.distanceKm<=10&&o.code>=51&&o.code<=82&&!(o.code>=68&&o.code<=77))near.push(['text',{time:o.time,rain10:.1,lat:Number(at.lat),lon:Number(at.lon)}]);
  let changed=false;
  for(const [k,v] of near){
    if(!Number.isFinite(v.time)||_wetReadings[k]&&_wetReadings[k].time>=v.time)continue;
    for(const q in _wetReadings)if(!(v.time-_wetReadings[q].time<3600000))delete _wetReadings[q];
    _wetReadings[k]=v;changed=true;
  }
  if(changed)try{localStorage.setItem('_rainWet',JSON.stringify(_wetReadings))}catch(e){}
}
function _lastWetReading(ro,at){
  const g=ro&&_wetReadings['g:'+(ro.stationId||ro.stationName)]||null,w=_wetReadings.text,here=w&&at&&_geoDistKm(at.lat,at.lon,w.lat,w.lon)<=2?w:null;
  return g&&here?(g.time>=here.time?g:here):g||here;
}
/* 手選的地點，或手機暫時抓不到新定位（用上次的位置）時，也看那個地點旁邊的測站。
   只拿測站讀數：官方警報與通知仍然只跟著手機當下的 GPS，不受手選地點影響。 */
let placeStation=null,_placeStationAt=0,_placeStationJob=null;
function _placeStationCoords(d=wxData){
  const m=_readWxManual();if(m)return d&&d.locationSource==='manual'&&Math.abs(d.lat-m.lat)<.0001&&Math.abs(d.lon-m.lon)<.0001?{lat:Number(d.lat),lon:Number(d.lon)}:null;
  return d&&d.locationSource==='last-known'&&WeatherData.validPosition(d)?{lat:Number(d.lat),lon:Number(d.lon)}:null;
}
function loadPlaceStation(){
  const at=_placeStationCoords(),url=_getCwaWorkerUrl(),now=Date.now();
  if(!at||!url||navigator.onLine===false||!_inTaiwan(at))return null; // 只有臺灣有測站
  if(_placeStationJob)return _placeStationJob;
  const same=placeStation&&placeStation.lat===at.lat&&placeStation.lon===at.lon;
  if(now-_placeStationAt<(same?60000:5000))return null;
  _placeStationAt=now;const revision=_wxRevision;
  _placeStationJob=(async()=>{
    try{
      const req=new URL(url);req.searchParams.set('lat',at.lat);req.searchParams.set('lon',at.lon);req.searchParams.set('_',String(now));
      const {data}=await WeatherData.json(req.toString(),{timeout:8000});
      if(!data.ok||revision!==_wxRevision)return null;
      placeStation={...at,rainObservation:data.rainObservation||null,weatherObservation:data.weatherObservation||null};
      _rememberWet(data,at);_takeWorkerReading(wxData,data);_syncWeatherFx();render();return placeStation;
    }catch(e){return null}finally{_placeStationJob=null;if(revision!==_wxRevision){_placeStationAt=0;loadPlaceStation()}}
  })();
  return _placeStationJob;
}
/* 畫面上「現在天氣」用的測站：GPS 用官方警報那一份；手選或上次的位置用上面那一份。
   wx.obs／wx.gauge 是直接從官方檔案讀到、屬於這份天氣座標的讀數；兩邊都有時用比較新的，
   雲端服務空一下（它只收 20 分鐘內的讀數，而官方常常 13 分鐘後才公開）也不會退回模式。 */
function _stationHere(d=wxData){
  const at=_placeStationCoords(d),old=at?(placeStation&&placeStation.lat===at.lat&&placeStation.lon===at.lon?placeStation:null):_wxStationPayload(d);
  if(!d||!d.obs&&!d.gauge)return old;
  const seen=o=>o&&NatureContext.normalizeObservation(o)?.time||0,rained=g=>g&&_parseObsTimeMs(g.obsTime)||0,w=old&&old.weatherObservation,g=old&&old.rainObservation;
  return {...old,weatherObservation:seen(d.obs)&&seen(d.obs)>=seen(w)?d.obs:w||null,rainObservation:rained(d.gauge)&&rained(d.gauge)>=rained(g)?d.gauge:g||null};
}

// ═══════════════════════════════════════════════════════════════
// CWA 資料載入（颱風 + 地震，透過用戶部署的 Cloudflare Worker 代理）
// 若 worker URL 未設定，typhoonData 與 earthquakeData 保持 null
// ═══════════════════════════════════════════════════════════════
let typhoonData=null,typhoonErr=false;
let earthquakeData=null,earthquakeErr=false;

// CWA Worker URL — 已寫死，永遠使用此 worker
// 若要更換 worker，直接修改下方常數即可
const CWA_WORKER_URL='https://cwa-data.onerkk.workers.dev';

function _getCwaWorkerUrl(){
  // 寫死版本：永遠使用 CWA_WORKER_URL
  // 後台設定的 cwaWorkerUrl / typhoonWorkerUrl 已忽略
  return CWA_WORKER_URL;
}

let _cwaLoadPromise=null;
let _lastCwaFetchAt=0,_lastCwaAttemptAt=0,_cwaRetryAt=0,_cwaFailures=0;
function _stampCwaPayload(data,receivedAt,coords){
  if(!data||typeof data!=='object')return data;
  data._clientFetchedAt=Number(receivedAt)||Date.now();
  data._clientSource='cwa-data-worker';
  if(coords){data._clientLat=Number(coords.lat);data._clientLon=Number(coords.lon)}
  return data;
}
function _alertCoords(){
  if(_readWxManual())return null;
  const a=_nNum(wxData&&wxData.lat),b=_nNum(wxData&&wxData.lon);
  if(a!==null&&b!==null&&wxData.locationSource!=='manual'&&_wxRecentFix(wxData.positionAt))return{lat:a,lon:b};
  try{
    const c=JSON.parse(localStorage.getItem('_wxPos'));
    if(WeatherData.validPosition(c)&&_wxRecentFix(c.ts))return{lat:Number(c.lat),lon:Number(c.lon)};
  }catch(e){}
  return null;
}
/* 官方警特報的鄉鎮名單、燈號與大雷雨即時訊息（wx-official.js 的 warnings）。雲端服務只給縣市，看不出你的鄉鎮在不在內。
   讀得到就以名單為準；讀不到的種類沿用縣市級的結果，不可以當成沒有警報。檔案沒更新時瀏覽器只會收到 304。 */
let localWarnings=null,_warnAt=0,_warnJob=null,_warnFor='';
function _loadWarnings(coords,place){
  if(typeof WxOfficial==='undefined'||!WxOfficial.warnings||!coords||!_inTaiwan(coords)||navigator.onLine===false||_warnJob)return _warnJob;
  const county=_cwaCleanName(place&&place.county),town=_cwaCleanName(place&&place.town),key=county+town,w=localWarnings,now=Date.now();
  const same=w&&w.county===county&&w.town===town&&_geoDistKm(coords.lat,coords.lon,w.lat,w.lon)<=2;
  // 地名常常比座標晚幾秒才查到；一確定（或換了鄉鎮）就馬上重查，不等下一輪
  if(now-_warnAt<(same?120000:key===_warnFor?15000:0))return null;
  _warnAt=now;_warnFor=key;const revision=_wxRevision;
  _warnJob=WxOfficial.warnings({county,town},coords).then(next=>{
    if(!next||revision!==_wxRevision)return;
    const sign=x=>JSON.stringify((x&&x.list||[]).map(a=>[a.kind,a.at,a.rank,a.to,a.id])),changed=sign(next)!==sign(localWarnings);
    localWarnings=next;if(changed){render();try{checkAndNotifyAlerts()}catch(e){}}
  }).catch(()=>{}).finally(()=>{
    _warnJob=null;const p=_currentGpsPlace();if(_cwaCleanName(p&&p.county)+_cwaCleanName(p&&p.town)!==_warnFor)_loadWarnings(_alertCoords(),p);
  });
  return _warnJob;
}
/* 還在有效時間內、而且是替現在這個位置查的；超過 10 分鐘沒有重新確認就不算數。 */
function _localWarnings(cfg){
  const w=localWarnings,at=w&&_alertCoords(),now=Date.now();
  if(!at||now-w.checkedAt>(parseInt(cfg&&cfg.officialAlertCacheMaxMinutes)||10)*60000||_geoDistKm(at.lat,at.lon,w.lat,w.lon)>2)return[];
  return w.list.filter(a=>now<a.to);
}
async function loadCwaData(arg){
  const force=!!(arg&&arg.force),url=_getCwaWorkerUrl();
  if(!url)return null;
  const coords=_alertCoords();
  // 無新鮮 GPS 時保留既有資料但不再抓取，避免錯用固定地點或舊位置。
  if(!coords)return typhoonData||earthquakeData||null;
  _loadWarnings(coords,_currentGpsPlace());
  if(_cwaLoadPromise)return _cwaLoadPromise;
  const now=Date.now();
  if(now<_cwaRetryAt||(_lastCwaAttemptAt&&now-_lastCwaAttemptAt<30000))return typhoonData||earthquakeData||null;
  _lastCwaAttemptAt=now;
  const revision=_wxRevision;
  const place=_currentGpsPlace(),cwaKey=[String(coords.lat),String(coords.lon),place&&place.county||'',place&&place.town||''].join('|');
  if(!force){
    try{
      const c=JSON.parse(localStorage.getItem('_cwaCache'));
      if(c&&c.key===cwaKey&&c.ts&&Date.now()>=c.ts&&(Date.now()-c.ts)<90*1000&&c.d){
        _stampCwaPayload(c.d,c.ts,coords);typhoonData=c.d;earthquakeData=c.d;_syncWeatherFx();render();
      }
    }catch(e){}
  }
  _cwaLoadPromise=(async()=>{
    try{
      const req=new URL(url);
      req.searchParams.set('lat',coords.lat);req.searchParams.set('lon',coords.lon);req.searchParams.set('gps','1');req.searchParams.set('areaMode','gps');
      if(place&&place.county)req.searchParams.set('county',place.county);if(place&&place.town)req.searchParams.set('town',place.town);
      req.searchParams.set('_',String(Date.now()));
      const {data}=await WeatherData.json(req.toString(),{timeout:8000});
      if(!data.ok)throw new Error('cwa payload invalid');
      const currentCoords=_alertCoords();
      if(revision!==_wxRevision||!currentCoords||_geoDistKm(coords.lat,coords.lon,currentCoords.lat,currentCoords.lon)>2)return null;
      _cwaFailures=0;_cwaRetryAt=0;
      const fetchedAt=Date.now();_lastCwaFetchAt=fetchedAt;_stampCwaPayload(data,fetchedAt,coords);
      data._gpsQuery={lat:coords.lat,lon:coords.lon,place:place||null,ts:fetchedAt};
      typhoonData=data;earthquakeData=data;typhoonErr=false;earthquakeErr=false;_rememberWet(data,coords);
      if(wxData&&_geoDistKm(coords.lat,coords.lon,wxData.lat,wxData.lon)<=2)_takeWorkerReading(wxData,data);
      try{localStorage.setItem('_cwaCache',JSON.stringify({ts:fetchedAt,key:cwaKey,place:place||null,d:data}))}catch(e){}
      try{applyWorkSuspension(data)}catch(e){console.warn('workSuspension',e)}
      _syncWeatherFx();render();try{checkAndNotifyAlerts()}catch(e){}return data;
    }catch(e){if(revision!==_wxRevision)return null;typhoonErr=true;earthquakeErr=true;_cwaFailures++;_cwaRetryAt=Math.max(e.retryAt||0,Date.now()+Math.min(300000,30000*2**Math.min(_cwaFailures-1,4)));return typhoonData||earthquakeData||null}
    finally{_cwaLoadPromise=null}
  })();
  return _cwaLoadPromise;
}
// ═══ 停班公告 → 天災假自動化 ═══
// 來源：worker 代抓行政院人事行政總處「天然災害停止上班及上課情形」(dgpa.gov.tw/typh/daily/nds.html)。
// 規則：所在縣市（或鄉鎮）宣布停止上班，而該日有排班 → 自動建立 🌀 颱風假，時數＝班別內落在停班時段的工時；
// 公告撤回（改為照常上班）且紀錄仍為自動建立 → 自動移除。手動改過時數、或標記出勤的日期不再覆寫。
function _suspensionHoursForShift(dateKey,entry){
  const [y,m,d]=dateKey.split('-').map(Number),shift=gs(y,m,d);if(!shift||shift==='休')return 0;
  const r=rot(),sh=(r&&r.h)||12,rule=getShiftWorkRule(y,m,d),start=(+rule.startMinute||0)/60,end=start+sh;
  const from=Number.isFinite(entry.fromHour)?entry.fromHour:0;
  // 班別起點已在停班時段內 → 整班；否則只算停班起點之後的時段（班別跨夜部分仍屬同一班）。
  const hours=start>=from?sh:Math.max(0,Math.min(end,start+sh)-Math.max(start,from));
  return Math.round(hours*2)/2;
}
function applyWorkSuspension(data){
  const ws=data&&data.workSuspension;if(!ws||!Array.isArray(ws.days))return;
  const today=new Date(),todayKey=ek(today.getFullYear(),today.getMonth()+1,today.getDate());
  let changed=false;
  for(const entry of ws.days){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(entry.date||''))continue;
    const key=entry.date,meta=TYM[key]||{};
    if(entry.stopWork){
      if(meta.manual||meta.dismissed)continue;
      const hours=_suspensionHoursForShift(key,entry),fromHour=Number.isFinite(entry.fromHour)?entry.fromHour:null;
      if(!(hours>0)){
        // 當天沒排班也要記下停班公告：前一晚跨夜的晚班落在停班時段時，薪資需按停班日出勤計算。
        if(meta.src==='dgpa'&&meta.stopOnly&&meta.fromHour===fromHour&&(meta.text||'')===(entry.text||''))continue;
        if(+TYD[key]>0)continue;
        TYM[key]=Object.assign({},meta,{auto:true,src:'dgpa',stopOnly:true,text:entry.text||'',at:Date.now(),partial:!!entry.partial,fromHour});changed=true;continue;
      }
      const prevH=+TYD[key]||0,prevText=meta.text||'';
      if(meta.auto&&prevH===hours&&prevText===(entry.text||'')&&meta.fromHour===fromHour&&!meta.stopOnly)continue;
      const next=Object.assign({},meta,{auto:true,src:'dgpa',text:entry.text||'',at:Date.now(),partial:!!entry.partial,fromHour});delete next.stopOnly;
      TYD[key]=hours;TYM[key]=next;
      if(!EVS[key])EVS[key]=[];if(!EVS[key].includes('typhoon'))EVS[key].push('typhoon');changed=true;
    }else if(meta.auto&&!meta.manual&&key>=todayKey){
      // 公告改為照常上班：撤回自動建立的紀錄
      delete TYD[key];delete TYM[key];if(EVS[key]){EVS[key]=EVS[key].filter(e=>e!=='typhoon');if(!EVS[key].length)delete EVS[key]}changed=true;
    }
  }
  if(changed){sTYD();sTYM();sEv();render();}
}
// 向後相容 — loadTyphoon 仍可呼叫
function loadTyphoon(){return loadCwaData()}
try{window.loadCwaData=loadCwaData;window.loadTyphoon=loadTyphoon}catch(e){}

const SHIFT_HR={"早":[6,7,8],"中":[13,14,15],"晚":[18,19,20]};

// ═══ 即時天氣警報引擎 ═══
// 回傳警報陣列，依嚴重度排序（嚴重在前）
// 每個警報 = {id, level: 'danger'|'warn'|'info', icon, title, detail}
// 時段判定：警報是否在偵測時段內（空陣列 = 全天）
// 颱風、雷雨 不受時段限制（生命安全優先）
function isInDetectionWindow(alertId){
  if(alertId==='typhoon'||alertId==='storm') return true;
  const cfg=APP_CFG.wxAlerts||{};
  const tw=(cfg.timeWindows&&cfg.timeWindows[alertId])||[];
  if(!tw.length) return true;
  const now=new Date();
  const cur=now.getHours()*60+now.getMinutes();
  for(const w of tw){
    if(!w||!w.start||!w.end) continue;
    const [sh,sm]=String(w.start).split(':').map(Number);
    const [eh,em]=String(w.end).split(':').map(Number);
    if(isNaN(sh)||isNaN(eh)) continue;
    const s=sh*60+(sm||0),e=eh*60+(em||0);
    if(s<=e){
      if(cur>=s&&cur<=e) return true;
    }else{
      // 跨午夜（例：22:00-06:00）
      if(cur>=s||cur<=e) return true;
    }
  }
  return false;
}

// 颱風強度等級對應（與 worker 同步）
const TYPHOON_INTENSITY_ORDER={td:0,mild:1,moderate:2,severe:3};

// 評估 CWA 官方颱風警報
function _typhoonAreaMatch(data){
  const areas=Array.isArray(data&&data.affectedAreas)?data.affectedAreas:[];if(!areas.length)return false;
  const text=areas.join('｜'),p=_currentGpsPlace()||{},town=_cleanTwAreaName(p.town),county=_cleanTwAreaName(p.county);
  return (town&&_twNameVariants(town).some(k=>text.includes(k)))||(county&&_twNameVariants(county).some(k=>text.includes(k)));
}
function evaluateTyphoonCWA(cfg,isZh){
  if(!typhoonData||!typhoonData.active||!Array.isArray(typhoonData.typhoons)||!typhoonData.typhoons.length)return null;
  const tys=typhoonData.typhoons,minIntOrder=TYPHOON_INTENSITY_ORDER[cfg.typhoonMinIntensity||'td']||0,distLim=cfg.typhoonAlertDistanceKm||800;
  const land=!!typhoonData.landAlert,sea=!!typhoonData.seaAlert,hasOfficial=land||sea;
  const matched=tys.filter(t=>(TYPHOON_INTENSITY_ORDER[t.intensityId]||0)>=minIntOrder&&(hasOfficial||t.distanceKm<=distLim||t.minForecastDistKm<=distLim));
  if(!matched.length)return null;
  matched.sort((a,b)=>((TYPHOON_INTENSITY_ORDER[b.intensityId]||0)-(TYPHOON_INTENSITY_ORDER[a.intensityId]||0))||((_nNum(a.distanceKm)||99999)-(_nNum(b.distanceKm)||99999)));
  const t=matched[0],distance=Math.min(_nNum(t.distanceKm)??Infinity,_nNum(t.minForecastDistKm)??Infinity);
  const localLand=land&&(typhoonData.matchedArea===true||_typhoonAreaMatch(typhoonData));
  const fetched=_capParseTs(typhoonData._clientFetchedAt),fresh=Number.isFinite(fetched)&&Date.now()-fetched<=(parseInt(cfg.officialAlertCacheMaxMinutes)||10)*60000;
  const notifyEligible=fresh&&hasOfficial&&(localLand||(sea&&distance<=distLim));
  let title;
  if(land)title=isZh?`🌀 颱風陸上警報 — ${t.nameZh||t.name}`:`🌀 Peringatan topan (darat) — ${t.name}`;
  else if(sea)title=isZh?`🌀 颱風海上警報 — ${t.nameZh||t.name}`:`🌀 Peringatan topan (laut) — ${t.name}`;
  else title=isZh?`🌀 颱風動態 — ${t.nameZh||t.name}`:`🌀 Info topan — ${t.name}`;
  const parts=[];
  if(t.intensity)parts.push(isZh?`強度：${t.intensity}${t.maxWindKmh?`（最大風速 ${t.maxWindKmh} km/h）`:''}`:t.maxWindKmh?`Angin maks ${t.maxWindKmh} km/h`:`Kekuatan: ${t.intensity}`);
  if(t.distanceKm)parts.push(isZh?`距${t.nearestPoint||'台灣'} ${t.distanceKm} km`:`Jarak ${t.distanceKm} km`);
  if(t.movingDirection&&t.movingSpeedKmh)parts.push(isZh?`向${t.movingDirection}移動 ${t.movingSpeedKmh} km/h`:`Bergerak ${t.movingSpeedKmh} km/h`);
  if(typhoonData.affectedAreas&&typhoonData.affectedAreas.length)parts.push(isZh?`警戒區：${typhoonData.affectedAreas.slice(0,6).join('、')}`:`Wilayah: ${typhoonData.affectedAreas.slice(0,6).join(', ')}`);
  if(hasOfficial&&!fresh)parts.push(isZh?'官方資料已超過新鮮度上限；僅顯示不推播':'Data resmi sudah lama; hanya ditampilkan');
  else if(hasOfficial&&!notifyEligible)parts.push(isZh?'官方警報未精確命中所在地；僅顯示不推播':'Lokasi Anda belum tentu termasuk; hanya ditampilkan');
  if(!hasOfficial)parts.push(isZh?'尚非中央氣象署海上／陸上颱風警報':'Bukan peringatan resmi CWA');
  const eventKey='typhoon:'+String(t.id||t.typhoonNo||t.name||t.nameZh||'active');
  const revisionKey=[land?'land':sea?'sea':'track',(typhoonData.affectedAreas||[]).join(','),typhoonData.issueTime||typhoonData.sent||''].join('|');
  return {id:'typhoon',level:hasOfficial?'danger':'warn',icon:'🌀',title,detail:parts.join('；'),official:hasOfficial,modelOnly:!hasOfficial,critical:hasOfficial&&notifyEligible,notifyEligible,eventKey,revisionKey};
}

// ═══════════════════════════════════════════════════════════════
// 地震警報判定
// 邏輯：抓最新地震 → 比規模/震度門檻 → 比距離 → 比時間（多久內）
// 去重：用 EarthquakeNo 比對 localStorage，同筆地震不重複推
// ═══════════════════════════════════════════════════════════════
function _eqTs(v){
  if(!v)return NaN;
  let t=String(v).trim();
  if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(t))t=t.replace(' ','T')+'+08:00';
  const n=new Date(t).getTime();return Number.isFinite(n)?n:NaN;
}
function _eqIntensityNumber(v){
  if(v===null||v===undefined)return null;
  if(typeof v==='number'&&Number.isFinite(v))return v;
  const s=String(v).trim();
  if(!s)return null;
  const m=s.match(/([0-7])\s*(弱|強)?/);
  if(!m)return null;
  const n=Number(m[1]);
  if(m[2]==='強')return n+0.5;
  return n;
}
function _eqIntensityLabel(v){
  const n=_eqIntensityNumber(v);
  if(n===null)return'';
  const i=Math.floor(n),half=n-i;
  return i>=5?(String(i)+(half>=.5?'強':'弱')):String(i);
}
function _eqLocalIntensity(eq){
  const keys=_gpsPlaceKeys(),place=_currentGpsPlace()||{};
  if(!keys.length||!eq)return null;
  let best=null;
  const nameKeys=['townName','TownName','town','district','locationName','LocationName','areaName','AreaName','countyName','CountyName','county','areaDesc','description','name'];
  const intKeys=['intensity','Intensity','intensityValue','seismicIntensity','shakingIntensity','value','maxIntensity','MaxIntensity'];
  const visit=(v,d)=>{
    if(v==null||d>8)return;
    if(Array.isArray(v)){v.forEach(x=>visit(x,d+1));return}
    if(typeof v!=='object')return;
    const label=nameKeys.map(k=>v[k]).filter(x=>typeof x==='string').join(' ');
    const matchTown=place.town&&_twNameVariants(place.town).some(k=>label.includes(k));
    const matchCounty=place.county&&_twNameVariants(place.county).some(k=>label.includes(k));
    if(matchTown||matchCounty){
      for(const k of intKeys){
        const num=_eqIntensityNumber(v[k]);
        if(num!==null){
          const rank=matchTown?2:1;
          if(!best||rank>best.rank||(rank===best.rank&&num>best.value))best={value:num,label:_eqIntensityLabel(v[k]),area:label.trim(),rank};
        }
      }
    }
    Object.keys(v).forEach(k=>visit(v[k],d+1));
  };
  visit(eq,0);
  return best;
}
function _eqEventKey(eq){
  return String(eq&&eq.no||eq&&eq.earthquakeNo||eq&&eq.identifier||[eq&&eq.originTime,eq&&eq.lat,eq&&eq.lon,eq&&eq.magnitude].join('|'));
}
function evaluateEarthquake(cfg,isZh){
  if(!earthquakeData||!earthquakeData.earthquakeActive||!Array.isArray(earthquakeData.earthquakes)||!earthquakeData.earthquakes.length)return null;
  const minMag=parseFloat(cfg.earthquakeMinMagnitude)||4.0;
  const minInt=parseFloat(cfg.earthquakeMinIntensity)||3;
  const rawMaxDist=parseFloat(cfg.earthquakeMaxDistanceKm);
  const maxDist=(Number.isFinite(rawMaxDist)&&rawMaxDist>0)?rawMaxDist:120;
  const maxAge=parseInt(cfg.earthquakeMaxAgeMinutes)||120;
  const notifyMaxAge=parseInt(cfg.earthquakeNotifyMaxAgeMinutes)||15;
  const coords=_alertCoords(),myLat=_nNum(coords&&coords.lat),myLon=_nNum(coords&&coords.lon);
  if(myLat===null||myLon===null)return null;
  const now=Date.now();
  const eqs=earthquakeData.earthquakes.slice().sort((a,b)=>(_eqTs(b.originTime||b.time||b.reportTime)||0)-(_eqTs(a.originTime||a.time||a.reportTime)||0));
  for(const eq of eqs){
    const eventTime=_eqTs(eq.originTime||eq.time||eq.reportTime);
    const ageMin=Number.isFinite(eventTime)?Math.max(0,(now-eventTime)/60000):Infinity;
    if(maxAge>0&&ageMin>maxAge)continue;
    const mag=_nNum(eq.magnitude);
    const dep=Math.max(0,_nNum(eq.focalDepth)||0);
    const epiDist=_geoDistKm(myLat,myLon,eq.lat,eq.lon);
    if(epiDist===null)continue;
    const hypoDist=Math.sqrt(epiDist*epiDist+dep*dep);
    const localInt=_eqLocalIntensity(eq);
    // 優先採所在地觀測震度；資料尚未提供所在地震度時，才用「規模達標且距離在門檻內」作保守備援。
    const localOk=!!(localInt&&localInt.value>=minInt);
    const fallbackOk=!localInt&&mag!==null&&mag>=minMag&&hypoDist<=maxDist;
    if(!localOk&&!fallbackOk)continue;
    const isEew=eq.isEew===true||/速報|EEW/i.test(String(eq.reportType||eq.type||eq.source||''));
    const placeText=(String(eq.location||'').replace(/^[^（(]*[（(]/,'').replace(/[）)].*$/,'')||eq.maxIntensityArea||'台灣');
    const title=isZh?`🌍 ${isEew?'地震速報':'地震報告'} — M${mag!==null?mag.toFixed(1):'--'} ${placeText}`:`🌍 Gempa M${mag!==null?mag.toFixed(1):'--'} ${placeText}`;
    const parts=[];
    if(eq.location)parts.push(isZh?`震央：${eq.location}`:`Pusat gempa: ${eq.location}`);
    parts.push(isZh?`規模 ${mag!==null?mag.toFixed(1):'--'}，深度 ${dep.toFixed(1)} km`:`M${mag!==null?mag.toFixed(1):'--'}, kedalaman ${dep.toFixed(1)} km`);
    if(localInt)parts.push(isZh?`所在地觀測震度 ${localInt.label||localInt.value}`:`Intensitas di sini ${localInt.label||localInt.value}`);
    else if(eq.maxIntensityLabel&&eq.maxIntensityArea)parts.push(isZh?`全臺最大震度 ${eq.maxIntensityLabel} 於 ${eq.maxIntensityArea}`:`Intensitas maks ${eq.maxIntensityLabel} di ${eq.maxIntensityArea}`);
    parts.push(isZh?`震央距離約 ${Math.round(epiDist)} km`:`Jarak dari pusat gempa ~${Math.round(epiDist)} km`);
    if(Number.isFinite(eventTime))parts.push(isZh?`發生於 ${new Date(eventTime).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}（${Math.round(ageMin)} 分鐘前）`:`${Math.round(ageMin)} menit lalu`);
    const localCritical=localInt?localInt.value>=5:(mag!==null&&mag>=6&&hypoDist<=100);
    return {id:'earthquake',level:localCritical?'danger':'warn',icon:'🌍',title,detail:parts.join('；'),eqNo:_eqEventKey(eq),eventKey:'earthquake:'+_eqEventKey(eq),revisionKey:'event:'+_eqEventKey(eq),critical:localCritical,official:true,notifyEligible:ageMin<=notifyMaxAge};
  }
  return null;
}


// ═══════════════════════════════════════════════════════════════
// CWA 官方天氣警特報解析（相容多種 worker JSON 結構）
// 只要 cwa-data worker 有回傳 W-C0033-* 相關欄位，本函式會優先採用官方警特報；
// Open-Meteo 的降雨機率只降級為「提醒」，不再冒充官方豪雨警報。
// ═══════════════════════════════════════════════════════════════
function _pickCwaText(v,depth,bag){
  if(!v||depth>6||bag.length>120)return;
  if(typeof v==='string'){
    const t=v.trim();
    if(t&&t.length<600)bag.push(t);
    return;
  }
  if(Array.isArray(v)){for(const x of v)_pickCwaText(x,depth+1,bag);return;}
  if(typeof v==='object'){
    const prefer=['title','headline','event','phenomena','significance','description','desc','content','contentText','text','areaDesc','instruction','senderName','effective','expires','area','areas','locationName','county','town'];
    for(const k of prefer){if(v[k]!==undefined)_pickCwaText(v[k],depth+1,bag)}
    // 若 worker 使用未知鍵名，保守掃描少量欄位
    let n=0;
    for(const k in v){if(n++>40)break;if(prefer.includes(k))continue;_pickCwaText(v[k],depth+1,bag)}
  }
}
function _cwaTextIncludesAny(text,arr){return arr.some(k=>text.indexOf(k)>=0)}
function _cwaAreaMatches(text){
  text=String(text||'');
  if(!text)return false;
  const keys=_gpsPlaceKeys();
  if(!keys.length)return false;
  // 只接受 GPS 反查出的目前縣市/鄉鎮；不接受「全臺/南部/台灣」這種大範圍字串當所在地。
  return keys.some(k=>k&&text.indexOf(k)>=0);
}
function _capParseTs(v){
  if(v===null||v===undefined||v==='')return NaN;
  if(typeof v==='number')return v>1e12?v:v*1000;
  let t=String(v).trim();
  if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(t))t=t.replace(' ','T')+'+08:00';
  const n=new Date(t).getTime();return Number.isFinite(n)?n:NaN;
}
function _capAreaText(a){
  if(!a)return'';
  const areas=[];
  if(Array.isArray(a.areas))a.areas.forEach(x=>areas.push(typeof x==='string'?x:JSON.stringify(x)));
  else if(a.areas)areas.push(String(a.areas));
  return [a.areaDesc,a.area,a.county,a.town,a.locationName,a.matchedCounty,a.matchedTown,a.matchedAreaName,...areas].filter(Boolean).join('｜');
}
function _capPointInPoly(lat,lon,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const yi=poly[i][0],xi=poly[i][1],yj=poly[j][0],xj=poly[j][1];
    const hit=((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/((yj-yi)||1e-12)+xi);
    if(hit)inside=!inside;
  }
  return inside;
}
function _capParsePolygon(v){
  if(Array.isArray(v)){
    if(v.length>=3&&Array.isArray(v[0]))return v.map(p=>[parseFloat(p[0]),parseFloat(p[1])]).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
    return[];
  }
  return String(v||'').trim().split(/\s+/).map(x=>x.split(',').map(Number)).filter(p=>p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
}
function _capGeometryContainsGps(a){
  const lat=_nNum(wxData&&wxData.lat),lon=_nNum(wxData&&wxData.lon);if(lat===null||lon===null||!a)return false;
  const vals=[];
  const walk=(v,d)=>{if(v==null||d>5)return;if(Array.isArray(v)){v.forEach(x=>walk(x,d+1));return}if(typeof v==='object'){for(const k in v){if(/polygon|geometry|coordinate|circle/i.test(k))vals.push(v[k]);walk(v[k],d+1)}}};
  walk(a,0);
  for(const v of vals){
    const poly=_capParsePolygon(v);
    if(poly.length>=3&&(_capPointInPoly(lat,lon,poly)||_capPointInPoly(lat,lon,poly.map(p=>[p[1],p[0]]))))return true;
    if(typeof v==='string'){
      const m=v.trim().match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/);
      if(m){const d=_geoDistKm(lat,lon,parseFloat(m[1]),parseFloat(m[2]));if(d!==null&&d<=parseFloat(m[3]))return true}
    }
  }
  return false;
}
function _officialAlertScope(a){
  if(!a||a.matchedArea===false)return{match:'none',reason:'worker-no-match'};
  const p=_currentGpsPlace()||{},county=_isValidTwCounty(p.county)?_cleanTwAreaName(p.county):'',town=_isValidTwTown(p.town)?_cleanTwAreaName(p.town):'';
  if(!county&&!town)return{match:'none',reason:'no-place'};
  if(_capGeometryContainsGps(a))return{match:'local',reason:'geometry'};
  const text=_capAreaText(a),townVars=_twNameVariants(town);
  if(town&&townVars.some(k=>k&&text.includes(k)))return{match:'local',reason:'town'};
  const listedTowns=(text.match(/[一-鿿]{1,8}[區鄉鎮]/g)||[]).map(_cleanTwAreaName);
  if(town&&listedTowns.length&&!listedTowns.some(x=>townVars.includes(x)))return{match:'none',reason:'other-towns'};
  const countyMatch=county&&_twNameVariants(county).some(k=>k&&text.includes(k));
  if(countyMatch)return{match:'regional',reason:'county-only'};
  return{match:'none',reason:'no-area'};
}
function _officialAlertIsActive(a,cfg){
  if(!a)return false;
  const status=String(a.status||'Actual').toLowerCase(),msg=String(a.msgType||a.messageType||'Alert').toLowerCase();
  if(/test|exercise|draft|system/.test(status)||/cancel|error/.test(msg))return false;
  const vt=a.validTime||a.valid||{};
  let start=_capParseTs(a.effective||a.onset||a.startTime||vt.startTime),end=_capParseTs(a.expires||a.endTime||vt.endTime);
  if(!Number.isFinite(start)||!Number.isFinite(end)){
    const m=String(a.contentText||a.description||a.headline||'').match(/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?/g)||[];
    if(!Number.isFinite(start)&&m[0])start=_capParseTs(m[0]);
    if(!Number.isFinite(end)&&m[1])end=_capParseTs(m[1]);
  }
  const now=Date.now();
  if(Number.isFinite(start)&&start>now+5*60000)return false;
  if(Number.isFinite(end)&&end<now-2*60000)return false;
  // 若完全沒有有效時間，只信任最近抓回來的資料，避免網路失敗後舊警報永久殘留。
  if(!Number.isFinite(start)&&!Number.isFinite(end)){
    const data=typhoonData||earthquakeData,received=_capParseTs(data&&data._clientFetchedAt);
    const maxMin=parseInt(cfg&&cfg.officialAlertCacheMaxMinutes)||10;
    if(!Number.isFinite(received)||now-received>maxMin*60000)return false;
  }
  return true;
}
function _officialAlertMatchesGpsPlace(a){return _officialAlertScope(a).match==='local'}
function _officialAlertIdentity(a,id){
  const explicit=a&&(a.identifier||a.alertId||a.eventId||a.eventCode);if(explicit)return String(explicit);
  const start=String(a&&(a.effective||a.onset||a.startTime)||''),area=_capAreaText(a).slice(0,160),event=String(a&&(a.event||a.title||a.headline)||id||'alert');
  return [event,start,area].join('|');
}
function _officialAlertRevision(a){return String(a&&(a.sent||a.updateTime||a.updatedAt||a.expires||a.endTime||a.effective)||'initial')}
function _limitText(t,n){
  t=String(t||'').replace(/\s+/g,' ').replace(/[｜]{2,}/g,'｜').trim();
  return t.length>n?t.slice(0,n)+'…':t;
}
function _fmtTimeShort(t){
  if(!t)return'';
  try{
    const d=new Date(String(t).replace(' ','T'));
    if(!isNaN(d.getTime()))return `${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  }catch(e){}
  return String(t).slice(0,16);
}
function _alertIdFromText(text){
  text=String(text||'');
  if(/颱風/.test(text))return'typhoon';
  if(/豪雨|大雨|豪大雨|短延時強降雨/.test(text))return'heavyRain';
  if(/大雷雨|雷雨|雷擊/.test(text))return'storm';
  if(/強風|平均風|陣風/.test(text))return'strongWind';
  if(/高溫|橙色燈號|紅色燈號/.test(text))return'heat';
  if(/低溫|寒流/.test(text))return'cold';
  if(/濃霧|能見度/.test(text))return'fog';
  return'weather';
}
function _alertIcon(id){return({typhoon:'🌀',heavyRain:'🌧',storm:'⛈',strongWind:'💨',heat:'🥵',cold:'🥶',fog:'🌫',weather:'⚠️'})[id]||'⚠️'}
function _alertTitle(id,isZh){return({
  heavyRain:isZh?'中央氣象署豪大雨特報':'Peringatan hujan lebat CWA',
  storm:isZh?'中央氣象署雷雨特報':'Peringatan hujan petir CWA',
  strongWind:isZh?'中央氣象署強風特報':'Peringatan angin kencang CWA',
  heat:isZh?'中央氣象署高溫資訊':'Info suhu tinggi CWA',
  cold:isZh?'中央氣象署低溫特報':'Peringatan suhu rendah CWA',
  fog:isZh?'中央氣象署濃霧特報':'Peringatan kabut tebal CWA',
  typhoon:isZh?'中央氣象署颱風警報':'Peringatan topan CWA',
  weather:isZh?'中央氣象署天氣警特報':'Peringatan cuaca CWA'
})[id]|| (isZh?'中央氣象署天氣警特報':'Peringatan cuaca CWA')}
function _alertLevel(id,a){
  const text=String((a&&a.event||'')+' '+(a&&a.title||'')+' '+(a&&a.description||''));
  if(id==='typhoon'||id==='storm')return'danger';
  if(id==='heavyRain')return /豪雨|豪大雨|短延時強降雨/.test(text)?'danger':'warn';
  if(id==='strongWind'||id==='heat'||id==='cold')return'warn';
  return'info';
}

// v201：CWA 官方強風特報也必須通過「GPS 本地目前/未來 3 小時最大陣風 >= 後台門檻」。
// 修正 v201 只呼叫但未定義 _strongWindGustGatePass，導致畫面渲染出錯。
function _localMaxGustForGate(hours){
  if(!wxData)return{mx:0,at:null,available:false};
  const now=new Date();
  const nh=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0")+"T"+String(now.getHours()).padStart(2,"0");
  const times=wxData.hTime||[];
  const hi=times.findIndex(s=>String(s).startsWith(nh));
  // 官方預報沒有陣風；模式一時連不上時整排都是空的，那是「不知道」，不可以當成 0
  const arr=wxData.hGust||[];
  let mx=Number.isFinite(parseFloat(wxData.gust))?parseFloat(wxData.gust):null;
  let at=null;
  if(hi>=0&&arr.length){
    for(let k=hi;k<Math.min(hi+hours,arr.length);k++){
      const v=parseFloat(arr[k]);
      if(Number.isFinite(v)&&(mx===null||v>mx)){mx=v;at=times[k]||null}
    }
  }
  return{mx:mx??0,at,available:mx!==null};
}
function _strongWindGustGatePass(cfg){
  const th=parseFloat((cfg&&cfg.windGustThreshold)||(cfg&&cfg.windThreshold))||62;
  const g=_localMaxGustForGate(3);
  // 沒有本地 GPS 逐時陣風資料時，不讓 CWA 大範圍強風特報繞過門檻。
  if(!g.available)return false;
  return g.mx>=th;
}
function _appendGustGateDetail(detail,cfg,isZh){
  const g=_localMaxGustForGate(12);if(!g.available)return detail;
  const add=isZh?`你這裡預報陣風最大 ${Math.round(g.mx)} km/h`:`Hembusan maks di sini ${Math.round(g.mx)} km/h`;
  return (detail?detail+'｜':'')+add;
}
function _areasShort(areas){
  areas=Array.isArray(areas)?areas.filter(Boolean):[];
  return areas.length?areas.slice(0,5).join('、')+(areas.length>5?'等':''):'';
}
function _matchedAreaLabel(a){
  const place=_gpsPlaceText();
  const keys=_gpsPlaceKeys();
  const areas=Array.isArray(a&&a.areas)?a.areas.filter(Boolean):[];
  const matched=areas.filter(x=>keys.some(k=>String(x).indexOf(k)>=0||String(k).indexOf(x)>=0));
  if(place)return place+(matched.length&&matched[0]!==place?'（'+matched.slice(0,3).join('、')+'）':'');
  return matched.slice(0,3).join('、');
}
// ── CWA 警特報原文正規化（治本）──────────────────────────────
// 病根：cwa-data worker 把「語言碼；生效起；生效迄；發布；更新；一、概述：…」
// 全部攤平塞進同一個 description 字串，且未提供 effective/expires 結構化欄位，
// 前端只能整串硬切，砍掉使用者最需要的「何時下雨」那句。
// 本正規化器不論 worker 給乾淨欄位或攤平 blob，都還原出：生效時段 + 乾淨內文。
function _cwaTs(v){if(!v)return NaN;const d=new Date(String(v).trim().replace(' ','T'));const n=d.getTime();return Number.isFinite(n)?n:NaN}
function _cwaDateTokens(s){
  const re=/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?/g;
  const out=[];let m;
  while((m=re.exec(s)))out.push({raw:m[0],idx:m.index,end:re.lastIndex});
  return out;
}
function _cwaSmartTrim(t,n){
  t=String(t||'').replace(/\s+/g,' ').trim();
  if(t.length<=n)return t;
  let cut=t.slice(0,n);
  const p=Math.max(cut.lastIndexOf('。'),cut.lastIndexOf('，'),cut.lastIndexOf('；'),cut.lastIndexOf('！'),cut.lastIndexOf('？'),cut.lastIndexOf('、'));
  if(p>=Math.floor(n*0.5))cut=cut.slice(0,p+1);
  return cut.replace(/[，、；]$/,'')+'…';
}
function _cleanArea(label){
  label=String(label||'').trim();
  const m=label.match(/^(.*?)（(.+?)）\s*$/);
  if(m&&m[1].indexOf(m[2])>=0)return m[1].trim();   // 「臺南市 鹽水區（臺南市）」→「臺南市 鹽水區」
  return label;
}
// 回傳 {validText, body}：validText=生效時段、body=乾淨概述
function _parseCwaNarrative(a,isZh){
  const vt=(a&&(a.validTime||a.valid))||{};
  let startRaw=(a&&(a.effective||a.startTime||a.onset))||vt.startTime||'';
  let endRaw  =(a&&(a.expires ||a.endTime))||vt.endTime||'';
  let raw=String((a&&(a.contentText||a.description||a.headline||a.desc))||'');
  raw=raw.replace(/^\s*[a-z]{2}-[A-Za-z]{2,4}\s*[；;]\s*/,'');   // 剝離開頭語言碼「zh-TW；」
  // 取「緊貼開頭、之間只有分隔符」的連續時間戳當 metadata 前綴（worker 順序：生效起/迄/發布/更新）
  const toks=_cwaDateTokens(raw);
  let cur=0;const lead=[];
  for(const tk of toks){
    if(raw.slice(cur,tk.idx).replace(/[\s；;、｜.]/g,'')!=='')break;
    lead.push(tk);cur=tk.end;
  }
  let bodyStart=0;
  if(lead.length){
    bodyStart=lead[lead.length-1].end;
    if(!startRaw&&lead[0])startRaw=lead[0].raw;
    if(!endRaw&&lead[1])endRaw=lead[1].raw;
  }
  let body=raw.slice(bodyStart).replace(/^\s*[；;、｜]\s*/,'');
  body=body.replace(/^[一二三四五六七八九十]+[、.．]?\s*概述[：:]\s*/,'');     // 去「一、概述：」標號
  const cut=body.search(/[一二三四五六七八九十]+[、.．]?\s*(注意事項|其他)/);    // 砍掉「二、注意事項」後段
  if(cut>0)body=body.slice(0,cut);
  if(startRaw&&endRaw){const s=_cwaTs(startRaw),e=_cwaTs(endRaw);if(Number.isFinite(s)&&Number.isFinite(e)&&e<s){const tmp=startRaw;startRaw=endRaw;endRaw=tmp}}
  const validText=(startRaw||endRaw)?(_fmtTimeShort(startRaw)+(endRaw?'～'+_fmtTimeShort(endRaw):'')):'';
  return {validText,body:_cwaSmartTrim(body,140)};
}
function evaluateCwaWeatherWarnings(cfg,isZh){
  const data=typhoonData||earthquakeData,named=_localWarnings(cfg),out=[];
  for(const w of named){
    if(cfg[w.kind]===false)continue;
    const g=w.kind==='strongWind'?_localMaxGustForGate(12):null,n=WxOfficial.notice(w,isZh,g&&g.available?g.mx:null),elsewhere=w.at==='other';
    // 同縣市別的鄉鎮才有的，換一個編號：不推播，也不可以擋掉你這裡自己的強風、低溫提醒
    out.push({id:elsewhere?w.kind+'Elsewhere':w.kind,kind:w.kind,color:w.color,level:n.level,icon:_alertIcon(w.kind),official:true,elsewhere,regional:w.at==='county',notifyEligible:n.local,critical:n.critical,
      eventKey:'official:'+w.kind+':'+w.origin,revisionKey:'L'+w.rank,title:n.title,detail:n.detail,bodyFull:[n.body,elsewhere?'':w.advice].filter(Boolean).join('\n\n')});
  }
  if(!data)return out;
  const idOf=a=>a.id||_alertIdFromText((a.event||'')+' '+(a.title||'')+' '+(a.headline||'')+' '+(a.description||''));
  const all=[...(data.officialAlerts||[]),...(data.weatherWarnings||[]),...(data.capAlerts||[]),...(data.disasterAlerts||[])];
  const raw=all.filter(a=>a&&!named.some(w=>w.kind===idOf(a))&&_officialAlertIsActive(a,cfg)&&_officialAlertScope(a).match!=='none').sort((a,b)=>(_capParseTs(b.sent||b.updateTime||b.effective)||0)-(_capParseTs(a.sent||a.updateTime||a.effective)||0));
  const seen=new Set();
  // 服務已經用固定欄位回答（就算是空的），就不必再從整份文字裡猜；猜會把別的內容當成警報
  if(raw.length||named.length||Array.isArray(data.officialAlerts)){
    raw.forEach(a=>{
      const id=idOf(a);
      if(id==='weather')return;
      if(cfg[id]===false)return;
      // 官方警特報已經過所在地與有效時間驗證，不再用數值模式反向否決官方訊息。
      const scope=_officialAlertScope(a);
      const capId=_officialAlertIdentity(a,id);
      const key=id+'|'+capId+'|'+scope.match;
      if(seen.has(key))return;seen.add(key);
      const area=_cleanArea(_matchedAreaLabel(a));
      const np=_parseCwaNarrative(a,isZh);
      let detail='';
      if(area)detail+='📍'+area;
      if(np.validText)detail+=(detail?'｜':'')+(isZh?'⏰生效 ':'Berlaku ')+np.validText;
      // v210：豪大雨特報的官方長敘述改放摺疊區（bodyFull），預設只留地點/時效（＋後面補上的逐時機率雨量）；
      //        其餘官方警報維持原樣（敘述本身即重點，不摺疊）。
      let bodyFull='';
      if(np.body){
        if(id==='heavyRain')bodyFull=np.body;
        else detail+=(detail?'｜':'')+np.body;
      }
      if(!detail)detail=isZh?'中央氣象署官方警特報生效中':'Peringatan resmi CWA sedang berlaku';
      if(id==='strongWind')detail=_appendGustGateDetail(detail,cfg,isZh);
      if(scope.match==='regional')detail+=(detail?'｜':'')+(isZh?'縣市級公告；尚無法確認本鄉鎮，僅顯示不推播':'Tingkat kabupaten; kecamatan Anda belum pasti, tanpa notifikasi');
      const revision=_officialAlertRevision(a);
      const _alt={id,level:_alertLevel(id,a),icon:a.icon||_alertIcon(id),official:true,regional:scope.match==='regional',notifyEligible:scope.match==='local',critical:scope.match==='local'&&(id==='typhoon'||id==='storm'||(id==='heavyRain'&&_alertLevel(id,a)==='danger')),
        eventKey:'official:'+id+':'+capId,revisionKey:revision,title:_alertTitle(id,isZh),detail};
      if(bodyFull)_alt.bodyFull=bodyFull;
      out.push(_alt);
    });
    return out;
  }
  // 舊 worker 或未知結構 fallback：仍可讀文字，但限制長度避免警報卡爆版
  const bag=[];_pickCwaText(data,0,bag);
  if(!bag.length)return[];
  const text=[...new Set(bag)].join('｜');
  if(!_cwaAreaMatches(text))return[];
  function detailFor(kind){
    const place=_cleanArea(_gpsPlaceText());
    const hit=(bag.filter(t=>t.indexOf(kind)>=0||t.indexOf('特報')>=0||t.indexOf('警報')>=0).find(t=>_cwaAreaMatches(t))||'');
    const np=_parseCwaNarrative({description:hit},isZh);
    let d='';
    if(place)d+='📍'+place;
    if(np.validText)d+=(d?'｜':'')+(isZh?'⏰生效 ':'Valid ')+np.validText;
    let body=np.body;if(body)body=body.replace(/(臺灣|台灣|全臺|全台|北部|中部|南部|東部|離島)[；;、｜]*/g,'');
    if(body)d+=(d?'｜':'')+body;
    return d||(isZh?'中央氣象署官方警特報生效中':'CWA official alert is active');
  }
  if(cfg.heavyRain!==false&&_cwaTextIncludesAny(text,['豪雨','大雨','豪大雨','短延時強降雨']))out.push({id:'heavyRain',level:'danger',icon:'🌧',official:true,notifyEligible:false,critical:false,title:_alertTitle('heavyRain',isZh),detail:detailFor('雨')+'｜'+(isZh?'舊格式資料，僅顯示不推播':'Legacy format; no push')});
  if(cfg.storm!==false&&_cwaTextIncludesAny(text,['大雷雨','雷雨','雷擊']))out.push({id:'storm',level:'danger',icon:'⛈',official:true,notifyEligible:false,critical:false,title:_alertTitle('storm',isZh),detail:detailFor('雷')+'｜'+(isZh?'舊格式資料，僅顯示不推播':'Legacy format; no push')});
  if(cfg.strongWind!==false&&_cwaTextIncludesAny(text,['陸上強風','強風','平均風','陣風']))out.push({id:'strongWind',level:'warn',icon:'💨',official:true,notifyEligible:false,title:_alertTitle('strongWind',isZh),detail:_appendGustGateDetail(detailFor('風'),cfg,isZh)+'｜'+(isZh?'舊格式資料，僅顯示不推播':'Legacy format; no push')});
  if(cfg.heat!==false&&_cwaTextIncludesAny(text,['高溫','橙色燈號','紅色燈號']))out.push({id:'heat',level:'warn',icon:'🥵',official:true,notifyEligible:false,title:_alertTitle('heat',isZh),detail:detailFor('高溫')});
  if(cfg.cold!==false&&_cwaTextIncludesAny(text,['低溫','寒流']))out.push({id:'cold',level:'warn',icon:'🥶',official:true,notifyEligible:false,title:_alertTitle('cold',isZh),detail:detailFor('低溫')});
  if(cfg.fog!==false&&_cwaTextIncludesAny(text,['濃霧','能見度']))out.push({id:'fog',level:'info',icon:'🌫',official:true,notifyEligible:false,title:_alertTitle('fog',isZh),detail:detailFor('霧')});
  return out;
}

function _numRain(v){
  if(typeof v!=='number'&&!(typeof v==='string'&&v.trim()))return null;
  const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;
}
function _rainMm(v){v=_numRain(v);return v===null?'--':v.toFixed(1)}
function _wxStationPayload(d=wxData){
  const payload=typhoonData;
  if(!payload||typeof payload!=='object'||d?.locationSource==='manual'||d?.locationSource==='last-known'||_readWxManual())return null;
  // Distances in a worker reply are relative to the coordinates it was asked
  // about, not necessarily the coordinates of the latest weather request.
  if(payload._clientSource||'_clientLat' in payload||'_clientLon' in payload){
    // Official rain alerts may still be active during a model outage.
    const p=d||_readWxJson('_wxPos'),ts=d?d.positionAt:p?.ts;
    if(!WeatherData.validPosition(p)||((!d||ts!=null)&&!_wxRecentFix(ts))||
       !Number.isFinite(payload._clientLat)||!Number.isFinite(payload._clientLon)||
       Math.abs(payload._clientLat-p.lat)>=.0001||Math.abs(payload._clientLon-p.lon)>=.0001)return null;
  }
  return payload;
}
function _rainObs(){return _wxStationPayload()?.rainObservation||null}
function _parseObsTimeMs(v){
  if(!v)return NaN;
  if(typeof v==='number')return v;
  let t=String(v).trim();
  if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(t))t=t.replace(' ','T')+'+08:00';
  const n=new Date(t).getTime();return Number.isFinite(n)?n:NaN;
}
function _rainObsMeta(ro){
  ro=ro||_rainObs();if(!ro)return null;
  const obsMs=_parseObsTimeMs(ro.obsTime),ageMs=Date.now()-obsMs;
  const ageMin=Number.isFinite(ageMs)?Math.max(0,Math.round(ageMs/60000)):Infinity;
  const km=ro.distanceKm;
  const distanceKm=typeof km==='number'||(typeof km==='string'&&km.trim())?WeatherData.num(km):null;
  const hasDistance=distanceKm!==null&&distanceKm>=0;
  // Match NatureContext.fresh exactly. Do not round until after the freshness gate.
  const fresh=Number.isFinite(ageMs)&&ageMs>=-120000&&ageMs<=NatureContext.LIVE.rain;
  const local=fresh&&hasDistance&&distanceKm<=10;
  const nearby=fresh&&hasDistance&&distanceKm<=20;
  const r10=_numRain(ro.rain10Min!=null?ro.rain10Min:ro.precipitation),r1=_numRain(ro.rain1h),r3=_numRain(ro.rain3h),r24=_numRain(ro.rain24h);
  return {ro,obsMs,ageMin,distanceKm,hasDistance,local,nearby,fresh,r10,r1,r3,r24,rainKnown:r10!==null||r1!==null,
    rainNowKnown:local&&r10!==null,rainDryNow:local&&r10===0,
    raining:local&&r10!==null&&r10>0};
}
// A shared current reading. Forecast arrays stay untouched for commutes and
// hourly details. A gauge measures precipitation only, never cloud, lightning
// or snow. Different fields can legitimately come from different sources.
function _wxCurrentView(d=wxData,typhoon=null){
  if(!d)return{code:null,modelCode:null,sourceLabel:lang==='zh'?'尚無資料':'No data',note:'',stationDry:false,stationWet:false,hourIndex:-1};
  const times=Array.isArray(d.hTime)?d.hTime:[],now=Date.now(),key=_nowHourKey(),num=WeatherData.num,zh=lang==='zh';
  let hourIndex=times.findIndex(t=>String(t).startsWith(key));
  if(hourIndex<0&&times.length){
    let best=-1,diff=Infinity;
    for(let i=0;i<times.length;i++){const ts=Date.parse(times[i]);if(!Number.isFinite(ts))continue;const delta=Math.abs(ts-now);if(delta<diff){best=i;diff=delta}}
    if(best>=0&&diff<=90*60000)hourIndex=best;
  }
  const at=a=>hourIndex<0?null:num(a?.[hourIndex]);
  const payload=_stationHere(d),raw=payload?.weatherObservation;
  const station=NatureContext.normalizeObservation(raw);
  const km=station?.distanceKm;
  const valid=!!(typeof km==='number'||(typeof km==='string'&&km.trim()))&&NatureContext.fresh(station,now);
  const s=valid?station:null;
  const obs=payload?.rainObservation?_rainObsMeta(payload.rainObservation):null;
  const stationFresh=!!obs?.rainNowKnown,stationWet=stationFresh&&obs.r10>0,stationDry=stationFresh&&obs.r10===0;
  // A newer temperature-only sample cannot refute a rain observation.
  // Pass it to the condition resolver only when it also has a condition
  // code or the gauge itself is newer. Keep its valid scalar readings below.
  const useStation=s&&(s.code!==null||!stationFresh||s.time<=obs.obsMs);
  // codeModel is retained before merging CWA. A county's multi-hour forecast
  // can describe a thunderstorm elsewhere and must not trigger local lightning.
  const currentCode=num(d.codeModel===undefined?d.code:d.codeModel),modelCode=currentCode??at(d.hCodeModel??d.hCode);
  const rainCodes=[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99];
  const mm=num(d.currentPrecip),seconds=num(d.currentInterval);
  const rate=mm===null||mm<0?null:seconds>0?mm*3600/seconds:mm,modelWet=rate>0||rainCodes.includes(modelCode);
  const evidence=NatureContext.resolve({
    lat:d.lat,lon:d.lon,typhoon,observation:useStation?raw:null,
    rainObservation:stationFresh?{kind:'observation',time:obs.obsMs,distanceKm:obs.distanceKm,rain10:obs.r10,rain1h:obs.r1}:null,
    lastWet:stationFresh?_lastWetReading(obs.ro,d):null,modelWet
  },now);
  // 此刻的溫度、濕度、風：附近測站實測＋測站回報之後這十幾分鐘的預報變化（WxBlend.live）。
  // 只有雲端服務那一站的讀數時，直接用它；都沒有時才是純預報。
  const live=d.base?WxBlend.live(d,now):null,own=live&&live.measured?live:null;
  const temp=own?.temp??s?.temperature??live?.temp??num(d.temp),humidity=own?.humidity??s?.humidity??live?.humidity??num(d.currentHum)??at(d.hHum);
  const wind=own?.wind??s?.windKmh??live?.wind??num(d.currentWind)??at(d.hWind),windDirection=own?.windDirection??s?.windDirection??live?.windDirection??num(d.currentWindDir)??at(d.hWindDir);
  const peak=num(s?.gustKmh),gust=live?.gust??(peak!==null&&peak>=0&&peak<=540?peak:num(d.gust)??at(d.hGust));
  const cloud=s?.cloud??num(d.currentCloud)??at(d.hCloud),feels=WxBlend.feels(temp,humidity,wind);
  const wxObserved=!!own||valid&&[s.code,s.temperature,s.windKmh,s.windDirection,s.humidity,s.cloud,peak].some(v=>v!==null);
  const stationCode=evidence.code!==null,light=evidence.reason.startsWith('measured-light');
  let code=stationCode?evidence.code:modelCode;
  const dryCorrection=stationDry&&!stationCode&&rainCodes.includes(code);
  if(dryCorrection){
    code=cloud===null?3:cloud<=10?0:cloud<=30?1:cloud<=70?2:3;
  }else if(!stationFresh&&!stationCode&&rate>0&&[0,1,2,3,45,48].includes(code)){
    code=rate>=5?65:rate<.3?51:61;
  }
  const provider=d.source||'Open-Meteo',official=!!(d.official&&d.official.near);
  let briefLabel=zh?'預報值':'Prakiraan',statusLabel=official?(zh?'目前預報（氣象署＋模式）':'Prakiraan CWA + model'):zh?'目前模式預報':'Prakiraan saat ini';
  const county=d._cwaScope==='county';
  let sourceLabel=official?(zh?'中央氣象署'+(county?'縣市':'鄉鎮')+'預報＋模式':'Prakiraan '+(county?'kabupaten':'kecamatan')+' CWA + model'):zh?provider+' 模式預報':provider+' · prakiraan model';
  if(wxObserved){
    const o=own?own.obs:s,many=own&&o.count>1,name=o.stationName||(zh?'氣象站':'Stasiun'),distance=Number(o.distanceKm).toFixed(1)+' km';
    const dt=new Date(o.time),time=String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0');
    statusLabel=many?(zh?'附近 '+o.count+' 站實測':'Terukur di '+o.count+' stasiun'):zh?'附近測站實測':'Terukur di stasiun dekat';
    sourceLabel='CWA '+name+(many?(zh?' 等 '+o.count+' 站':' +'+(o.count-1)):'')+' · '+distance+' · '+time;
    briefLabel=(many?(zh?o.count+' 站實測':o.count+' stasiun'):name)+' · '+time;
  }else if(stationFresh){
    statusLabel=zh?'附近雨量實測＋雲況推估':'Pengukur hujan dan model';
    sourceLabel=zh?provider+' 模式預報＋CWA 雨量實測':provider+' + pengukur hujan CWA';
  }
  let note='';
  if(light){
    note=evidence.reason==='measured-light-hour'?(zh?'雨量站近1小時 '+obs.r1.toFixed(1)+' mm，雨勢小，應該還在下':'1 jam terakhir '+obs.r1.toFixed(1)+' mm, gerimis mungkin berlanjut')
      :(zh?'測站剛測到有雨，近10分鐘不到 0.5 mm':'Baru terukur hujan, 10 menit terakhir di bawah 0,5 mm');
  }else if(stationWet){
    note=zh?'附近雨量站近10分鐘 '+obs.r10.toFixed(1)+' mm':'Hujan sekitar '+obs.r10.toFixed(1)+' mm dalam 10 menit';
  }else if(stationDry){
    note=zh?'雨量站近10分鐘 0 mm':'Curah hujan 10 menit 0 mm';
    if(obs.r1>0)note+=zh?'，近1小時 '+obs.r1.toFixed(1)+' mm':', 1 jam '+obs.r1.toFixed(1)+' mm';
    if(dryCorrection)note+=cloud===null?(zh?'，雲量未知，暫以多雲呈現':', tutupan awan tidak tersedia'):(zh?'，雲況依模式估算':', awan dari model');
  }
  const modelTime=Number(d.sourceTime||d.updatedAt)||now;
  const sourceTime=own?own.obs.time:s?.temperature!=null?s.time:modelTime;
  const measured=stationCode;
  const mode=measured?evidence.mode:NatureEffects.classify(code,temp??20,wind??0);
  const reason=measured?evidence.reason:stationDry?'measured-dry-model':'model-forecast';
  const gpsExpiry=payload&&payload!==placeStation&&d.positionAt?Number(d.positionAt)+WX_POS_MAX_AGE_MS:Infinity;
  const expiresAt=Math.min(gpsExpiry,evidence.expiresAt||Infinity,s?s.time+NatureContext.LIVE.weather:Infinity,
    stationFresh?obs.obsMs+NatureContext.LIVE.rain:Infinity,modelTime+90*60000,(Number(d.updatedAt)||now)+WX_CACHE_MAX_AGE_MS);
  const context={...evidence,mode,code,temp,wind,windDirection,humidity,cloud,reason,expiresAt,observed:measured,
    sourceTime:stationFresh&&reason.startsWith('measured-')?obs.obsMs:measured?evidence.sourceTime:modelTime,
    rain:stationFresh?evidence.rain:stationCode?null:rate};
  return{code,modelCode,sourceLabel,briefLabel,statusLabel,note,stationDry:stationDry&&!light,stationWet:stationWet||light,stationFresh,hourIndex,
    weatherObserved:wxObserved,temp:temp===null?null:Math.round(temp),exact:temp,feels:feels===null?null:Math.round(feels),reading:own?own.obs:s,humidity,wind,windDirection,gust,cloud,sourceTime,context};
}
function _rainObservationAlert(cfg,userItems,isZh){
  const m=_rainObsMeta();if(!m||!m.fresh||!m.hasDistance||!m.nearby)return null;
  const station=m.ro.stationName||'雨量站';
  const where=m.local?(isZh?'本地':'di sini'):(isZh?'鄰近參考':'stasiun terdekat');
  const vals=[],span=(n,zhUnit,idUnit)=>isZh?`${n}${zhUnit}`:`${n} ${idUnit}`;
  if(m.r10!==null)vals.push(`${span(10,'分鐘','menit')} ${_rainMm(m.r10)}mm`);
  if(m.r1!==null)vals.push(`${span(1,'小時','jam')} ${_rainMm(m.r1)}mm`);
  if(m.r3!==null)vals.push(`${span(3,'小時','jam')} ${_rainMm(m.r3)}mm`);
  if(m.r24!==null)vals.push(`${span(24,'小時','jam')} ${_rainMm(m.r24)}mm`);
  const base=`${station} ${m.distanceKm.toFixed(m.distanceKm<10?1:0)}km｜${where}${vals.length?'｜'+vals.join('｜'):''}`;
  // 強降雨門檻可用 20 km 內的新鮮測站作「鄰近風險」提醒；一般正在下雨只接受 10 km 內本地觀測。
  if((m.r3!==null&&m.r3>=100)||(m.r24!==null&&m.r24>=200)){
    if(cfg.heavyRain===false||userItems.heavyRain===false)return null;
    return {id:'heavyRain',level:'danger',icon:'🌧',realtimeObs:true,critical:m.local,notifyEligible:m.local,eventKey:'rainobs:heavy:'+String(m.ro.stationId||m.ro.stationName||''),revisionKey:String(m.ro.obsTime||''),title:m.local?(isZh?'本地雨量達豪雨量級（非特報）':'Terukur hujan sangat lebat di sini'):(isZh?'鄰近雨量達豪雨量級（非特報）':'Terukur hujan sangat lebat di dekat sini'),detail:base};
  }
  if((m.r1!==null&&m.r1>=40)||(m.r24!==null&&m.r24>=80)){
    if(cfg.heavyRain===false||userItems.heavyRain===false)return null;
    return {id:'heavyRain',level:'warn',icon:'🌧',realtimeObs:true,notifyEligible:m.local,eventKey:'rainobs:rain:'+String(m.ro.stationId||m.ro.stationName||''),revisionKey:String(m.ro.obsTime||''),title:m.local?(isZh?'本地雨量達大雨量級（非特報）':'Terukur hujan lebat di sini'):(isZh?'鄰近雨量達大雨量級（非特報）':'Terukur hujan lebat di dekat sini'),detail:base};
  }
  if(m.raining){
    if(cfg.rain===false||userItems.rain===false)return null;
    return {id:'rain',level:'info',icon:'🌂',realtimeObs:true,notifyEligible:false,eventKey:'rainobs:now:'+String(m.ro.stationId||m.ro.stationName||''),revisionKey:String(m.ro.obsTime||''),title:isZh?'本地雨量站正在下雨':'Stasiun hujan di sini mencatat hujan',detail:base};
  }
  return null;
}

function evaluateWxAlerts(){
  const out=[],cfg=APP_CFG.wxAlerts||{};
  if(cfg.master===false)return out;
  const up=USER_PREFS||{};if(up.wxMaster===false)return out;
  const userItems=up.wxItems||{},isZh=lang==="zh";

  // 官方災防資料不依賴 Open-Meteo；即使一般天氣 API 暫時失敗，仍要顯示/判斷。
  if(cfg.typhoon!==false&&userItems.typhoon!==false){const a=evaluateTyphoonCWA(cfg,isZh);if(a)out.push(a)}
  if(cfg.earthquake!==false&&userItems.earthquake!==false){const a=evaluateEarthquake(cfg,isZh);if(a)out.push(a)}
  const elsewhere=[]; // 同縣市別的鄉鎮才有的特報，永遠排在最後面
  evaluateCwaWeatherWarnings(cfg,isZh).filter(a=>userItems[a.kind||a.id]!==false).forEach(a=>{if(a.elsewhere){elsewhere.push(a);return}if(a.id==='typhoon'&&out.some(x=>x.id==='typhoon'))return;if(!out.some(x=>x.eventKey&&x.eventKey===a.eventKey))out.push(a)});
  const roAlert=_rainObservationAlert(cfg,userItems,isZh);if(roAlert&&!out.some(x=>x.id===roAlert.id||x.id==='storm'||x.id==='typhoon'))out.push(roAlert);
  if(!wxData||_wxStale())return out.concat(elsewhere);

  // 找出當前小時 index
  const n=new Date();
  const nh=n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")+"T"+String(n.getHours()).padStart(2,"0");
  const hi=wxData.hTime?wxData.hTime.findIndex(s=>s.startsWith(nh)):-1;

  const curView=_wxCurrentView(wxData),curCode=curView.code||0;
  const curTemp=curView.temp??wxData.temp;
  const curWind=curView.wind||0,curGust=curView.gust||curWind;
  const curPrec=(hi>=0&&wxData.hPrec)?(wxData.hPrec[hi]||0):0;

  // 計算未來 N 小時降雨機率最大值與時間
  function maxRain(hours){
    if(hi<0||!wxData.hPrec) return {mx:0,at:null,source:'none'};
    let mx=-1,at=null,source='none';
    for(let k=hi;k<Math.min(hi+hours,wxData.hPrec.length);k++){
      const v=_normalPop(wxData.hPrec[k]);
      if(v!==null&&v>mx){mx=v;at=wxData.hTime[k];source=_popSourceAt(wxData,k)}
    }
    return {mx:Math.max(0,mx),at,source};
  }
  // 計算未來 N 小時預估最大降水量（mm/h）
  function maxPrecipMm(hours){
    if(hi<0||!wxData.hRain) return {mx:0,at:null};
    let mx=0,at=null;
    for(let k=hi;k<Math.min(hi+hours,wxData.hRain.length);k++){
      const v=parseFloat(wxData.hRain[k])||0;
      if(v>mx){mx=v;at=wxData.hTime[k]}
    }
    return {mx,at};
  }
  // 計算未來 N 小時最大陣風（強風警報用）
  function maxGust(hours){
    const arr=wxData.hGust||wxData.hWind;
    if(hi<0||!arr) return {mx:0,at:null};
    let mx=0,at=null;
    for(let k=hi;k<Math.min(hi+hours,arr.length);k++){
      const v=parseFloat(arr[k])||0;
      if(v>mx){mx=v;at=wxData.hTime[k]}
    }
    return {mx,at};
  }
  function hourLabel(iso){
    if(!iso) return "";
    const t=iso.slice(11,16);
    const dpart=iso.slice(0,10);
    const today=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;
    if(dpart===today) return t;
    const dt=new Date(iso);
    return (isZh?`${dt.getMonth()+1}/${dt.getDate()} `:`${dt.getMonth()+1}/${dt.getDate()} `)+t;
  }

  // 1. 颱風跡象（Open-Meteo 推算）— 僅在「沒有 CWA 官方資料時」才用作備援
  // 若上方 evaluateTyphoonCWA 已加入 typhoon，這裡會跳過
  const cwaHas=out.some(a=>a.id==='typhoon');
  if(!cwaHas && cfg.typhoon!==false && userItems.typhoon!==false){
    const wTh=cfg.typhoonWind||62;
    const isStormCode=(curCode===95||curCode===96||curCode===99);
    const r6=maxRain(6),w6=maxGust(6);
    if((curGust>=wTh||w6.mx>=wTh) && (isStormCode||r6.mx>=80)){
      out.push({
        id:"typhoon",level:"warn",icon:"🌀",modelOnly:true,critical:false,notifyEligible:false,
        title:isZh?"劇烈風雨模型提醒":"Model: angin dan hujan kuat",
        detail:isZh?`模型陣風最高 ${Math.round(Math.max(curGust,w6.mx))} km/h，伴隨${isStormCode?"雷暴訊號":"高降雨機率"}；這不是中央氣象署颱風警報`
          :`Hembusan menurut model ${Math.round(Math.max(curGust,w6.mx))} km/h; bukan peringatan topan resmi`
      });
    }
  }
  // 2. 雷雨
  if(cfg.storm!==false && userItems.storm!==false && !out.some(a=>a.id==='storm') && (curCode===95||curCode===96||curCode===99)){
    out.push({
      id:"storm",level:"warn",icon:"⛈",modelOnly:true,critical:false,notifyEligible:false,
      title:isZh?"雷雨模型提醒":"Model: mungkin hujan petir",
      detail:isZh?"模式格點顯示雷雨訊號；請以中央氣象署警特報與雷達實況確認":"Model menunjukkan tanda hujan petir; pastikan lewat peringatan resmi dan radar"
    });
  }
  // 3. 高降雨機率預報：可採 CWA 官方鄉鎮預報或 Open-Meteo 備援，但都不冒充「豪雨特報」。
  if(cfg.heavyRain!==false && userItems.heavyRain!==false && isInDetectionWindow('heavyRain') && !out.some(a=>a.id==='storm'||a.id==='typhoon')){
    const th=cfg.heavyRainProb||80;
    const r=maxRain(6),rainMm=maxPrecipMm(6),officialForecast=r.source==='cwa'&&r.mx>=th;
    if(r.mx>=th || rainMm.mx>=10){
      const srcLabel=_popSourceLabel(r.source,isZh);
      out.push({
        id:"heavyRainModel",level:"warn",icon:"🌧",modelOnly:!officialForecast,officialForecast:officialForecast,forecastOnly:true,critical:false,
        title:isZh?"高降雨機率預報":"Kemungkinan hujan tinggi",
        detail:isZh?`${hourLabel(r.at||rainMm.at)} 降雨機率 ${r.mx}%${rainMm.mx?`，模式預估雨量 ${rainMm.mx.toFixed(1)} mm/h`:''}｜來源：${srcLabel}；這不是中央氣象署豪雨特報`
          :`${hourLabel(r.at||rainMm.at)} kemungkinan hujan ${r.mx}%${rainMm.mx?`, model ${rainMm.mx.toFixed(1)} mm/jam`:''} | ${srcLabel}; bukan peringatan hujan lebat CWA`
      });
    }
  }
  // 4. 一般降雨（未來 3h）— 若豪雨（官方或模型高降雨）已觸發則跳過避免重複
  if(cfg.rain!==false && userItems.rain!==false && isInDetectionWindow('rain') && !out.some(a=>a.id==="heavyRain"||a.id==="heavyRainModel"||a.id==="storm"||a.id==="typhoon")){
    const th=cfg.rainProb||60;
    const r=maxRain(3);
    if(r.mx>=th){
      const isCwa=r.source==='cwa',srcLabel=_popSourceLabel(r.source,isZh);
      out.push({
        id:"rain",level:"warn",icon:"🌂",modelOnly:!isCwa,officialForecast:isCwa,forecastOnly:true,
        title:isZh?"降雨預報提醒":"Peringatan Prakiraan Hujan",
        detail:isZh?`${hourLabel(r.at)} 降雨機率 ${r.mx}%，建議攜帶雨具｜${srcLabel}`
          :`Pukul ${hourLabel(r.at)} prob hujan ${r.mx}%, bawa payung | ${srcLabel}`
      });
    }
  }
  // 5. 強風（單獨成立，颱風已含則跳過）
  if(cfg.strongWind!==false && userItems.strongWind!==false && isInDetectionWindow('strongWind') && !out.some(a=>a.id==="typhoon"||a.id==="strongWind")){
    const wTh=parseFloat(cfg.windGustThreshold||cfg.windThreshold)||62;
    const w3=maxGust(3);
    const mxW=Math.max(curGust,w3.mx);
    if(mxW>=wTh){
      out.push({
        id:"strongWind",level:"warn",icon:"💨",modelOnly:true,critical:false,notifyEligible:false,
        title:isZh?"強風模型提醒":"Model: angin kencang",
        detail:isZh?`模式最大陣風 ${Math.round(mxW)} km/h；非官方強風特報，騎車注意並固定戶外物品`
          :`Hembusan menurut model ${Math.round(mxW)} km/h; bukan peringatan resmi, hati-hati saat naik motor`
      });
    }
  }
  // 6. 高溫
  if(cfg.heat!==false && userItems.heat!==false && isInDetectionWindow('heat') && !out.some(a=>a.id==="heat")){
    const th=cfg.heatThreshold||36;
    if(curTemp>=th){
      out.push({
        id:"heat",level:"warn",icon:"🥵",modelOnly:true,critical:false,notifyEligible:false,
        title:isZh?"高溫實況提醒":"Sekarang sangat panas",
        detail:isZh?`目前約 ${curTemp}°C；非官方高溫資訊，多補水並避免長時間曝曬`
          :`Sekarang sekitar ${curTemp}°C; bukan peringatan resmi, banyak minum air`
      });
    }
  }
  // 7. 低溫
  if(cfg.cold!==false && userItems.cold!==false && isInDetectionWindow('cold') && !out.some(a=>a.id==="cold")){
    const th=cfg.coldThreshold||10;
    if(curTemp<=th){
      out.push({
        id:"cold",level:"warn",icon:"🥶",modelOnly:true,critical:false,notifyEligible:false,
        title:isZh?"低溫實況提醒":"Sekarang dingin",
        detail:isZh?`目前約 ${curTemp}°C；非官方低溫特報，注意保暖`
          :`Sekarang sekitar ${curTemp}°C; bukan peringatan resmi, jaga badan tetap hangat`
      });
    }
  }
  // 8. 濃霧
  if(cfg.fog!==false && userItems.fog!==false && isInDetectionWindow('fog') && !out.some(a=>a.id==="fog") && (curCode===45||curCode===48)){
    out.push({
      id:"fog",level:"info",icon:"🌫",modelOnly:true,critical:false,notifyEligible:false,
      title:isZh?"濃霧模型提醒":"Model: mungkin berkabut",
      detail:isZh?"模式顯示可能有霧；非官方濃霧特報，請以現場能見度為準":"Model menunjukkan kemungkinan kabut; bukan peringatan resmi"
    });
  }
  // ★ 官方豪大雨特報補逐時降雨機率%：特報只說「縣市有豪雨」、不給逐時機率；
  //   補上模型未來6小時最高降雨機率讓使用者掌握自己時段雨勢（維持單一橫幅、不另開重複警告）。
  const _hvy=out.find(a=>a.id==='heavyRain'&&a.official);
  if(_hvy&&hi>=0&&_hvy.detail.indexOf('降雨機率')<0&&_hvy.detail.indexOf('rain prob')<0){
    const _r6=maxRain(6),_mm6=maxPrecipMm(6);
    if(_r6.mx>0){
      const _src=_popSourceLabel(_r6.source,isZh);
      _hvy.detail+=(isZh
        ?`｜未來6小時最高降雨機率 ${_r6.mx}%${_r6.at?`（約${hourLabel(_r6.at)}）`:''}${_mm6.mx?`、模式預估雨量 ${_mm6.mx.toFixed(1)} mm/h`:''}（${_src}）`
        :`｜6 jam ke depan maks ${_r6.mx}%${_r6.at?` (~${hourLabel(_r6.at)})`:''}${_mm6.mx?`, model ${_mm6.mx.toFixed(1)} mm/jam`:''} (${_src})`);
    }
  }
  return out.concat(elsewhere);
}

// ═══ 警報橫幅 HTML ═══
(function(){
  if(document.getElementById('_wxAlertCss'))return;
  const s=document.createElement('style');s.id='_wxAlertCss';
  s.textContent='@keyframes wxAlertPulse{0%,100%{transform:scale(1);opacity:.45}50%{transform:scale(1.55);opacity:1}}.wx-alert-pulse .wx-alert-status-dot{animation:wxAlertPulse 1.8s ease-in-out infinite}';
  if(document.head)document.head.appendChild(s);
  else document.addEventListener('DOMContentLoaded',()=>document.head.appendChild(s));
})();
function wxAlertHtml(){
  if(S.step!=="cal") return "";
  const alerts=evaluateWxAlerts();
  if(!alerts.length) return "";
  const isZh=lang==="zh";
  const items=alerts.map(a=>{
    const level=['danger','warn','info'].includes(a.level)?a.level:'warn';
    const detail=esc(_limitText(a.detail||'',220));
    const badge=a.official?(a.regional?(isZh?'縣市公告':'Regional notice'):(isZh?'官方警特報':'Official warning')):(a.realtimeObs?(isZh?'官方測站實況':'Station observation'):(a.officialForecast?(isZh?'官方預報':'Official forecast'):(a.modelOnly?(isZh?'模式／實況':'Model / observation'):'')));
    const moreHtml=a.bodyFull?`<details class="wx-alert-more"><summary>${isZh?'查看官方說明':'Official detail'}</summary><div>${esc(_limitText(a.bodyFull,220))}</div></details>`:'';
    return `<article class="wx-alert wx-alert-${level} ${level==='danger'?'wx-alert-pulse':''}">
      <div class="wx-alert-icon" aria-hidden="true">${a.icon}</div>
      <div class="wx-alert-copy">
        <div class="wx-alert-title-row"><span class="wx-alert-status-dot" aria-hidden="true"></span><strong>${esc(a.title)}</strong>${badge?`<span class="wx-alert-badge">${badge}</span>`:''}</div>
        <div class="wx-alert-detail">${detail}</div>${moreHtml}
      </div>
    </article>`;
  }).join("");
  return `<section class="wx-alert-stack"><div class="wx-alert-head"><div><span class="wx-alert-head-icon">⌁</span><span>${isZh?"即時災防與天氣":"Disaster & weather alerts"}</span></div><span class="wx-alert-count">${alerts.length}</span></div>${items}</section>`;
}

// ═══════════════════════════════════════════════════════════════
// 系統通知（手機推播）引擎
// 開 app 時、回到 app 時、Android 背景同步喚醒 SW 時都會檢查
// 注意：iOS 必須先把 PWA 加到主畫面（Safari 16.4+）才能收到
// ═══════════════════════════════════════════════════════════════
const ALERT_LEVEL_CRITICAL=new Set(["typhoon","storm","earthquake"]);
function isCriticalAlert(a){return !!(a&&(a.critical===true||ALERT_LEVEL_CRITICAL.has(a.id)))}

function notifyKeyForAlert(id){
  return ({typhoon:"notifyTyphoon",storm:"notifyStorm",heavyRain:"notifyHeavyRain",
    rain:"notifyRain",strongWind:"notifyStrongWind",heat:"notifyHeat",cold:"notifyCold",fog:"notifyFog",
    earthquake:"notifyEarthquake"})[id];
}

function isInQuietHours(){
  const cfg=APP_CFG.wxAlerts||{};
  const qs=cfg.quietStart;const qe=cfg.quietEnd;
  if(qs===undefined||qe===undefined||qs===qe) return false;
  const h=new Date().getHours();
  if(qs<qe) return h>=qs&&h<qe;            // 例：8-18
  return h>=qs||h<qe;                        // 例：22-7（跨午夜）
}

function getNotifyState(){
  try{return JSON.parse(localStorage.getItem('_wxNotifyState'))||{}}catch(e){return {}}
}
function setNotifyState(s){
  try{localStorage.setItem('_wxNotifyState',JSON.stringify(s))}catch(e){}
}

// 過濾出「現在應該推送系統通知」的警報
function _notifyEventKey(a){return String(a&&a.eventKey||((a&&a.id)||'alert')+':generic')}
function _notifyRevisionKey(a){return String(a&&a.revisionKey||a&&a.eqNo||a&&a.detail||'')}
function _notifyStateRevision(v){return v&&typeof v==='object'?String(v.revision||''):String(v||'')}
function _pruneNotifyState(st,now){
  st.events=st.events&&typeof st.events==='object'?st.events:{};st.lastByType=st.lastByType&&typeof st.lastByType==='object'?st.lastByType:{};
  const max=45*24*3600*1000;Object.keys(st.events).forEach(k=>{const v=st.events[k];if(v&&typeof v==='object'&&v.ts&&now-v.ts>max)delete st.events[k]});return st;
}
function _notifyHash(v){let h=2166136261;for(const c of String(v||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
function filterAlertsForNotify(alerts){
  const cfg=APP_CFG.wxAlerts||{};
  if(cfg.notifyEnabled===false||cfg.master===false)return[];
  const up=USER_PREFS||{};
  if(up.wxNotify===false||up.wxMaster===false)return[];
  const userNotifyItems=up.wxNotifyItems||{},inQuiet=isInQuietHours();
  const cooldownMs=(cfg.cooldownHours||3)*3600*1000,now=Date.now(),st=_pruneNotifyState(getNotifyState(),now);
  const out=[];
  for(const a of alerts){
    if(a.notifyEligible===false)continue;
    if(a.modelOnly&&!a.official&&!a.realtimeObs)continue;
    const key=notifyKeyForAlert(a.id);
    if(!key||cfg[key]===false||userNotifyItems[a.id]===false)continue;
    if(inQuiet&&(!cfg.quietIgnoreCritical||!isCriticalAlert(a)))continue;
    const eventKey=_notifyEventKey(a),revisionKey=_notifyRevisionKey(a),told=_notifyStateRevision(st.events[eventKey]);
    if(a.eventKey&&(told===revisionKey||/^L\d$/.test(told)&&/^L\d$/.test(revisionKey)&&told>revisionKey))continue; // 燈號降級不再吵一次
    // 有唯一事件鍵的官方/CAP/地震/雨量事件，依版本去重；一般門檻提醒才套類型冷卻。
    if(!a.eventKey){
      const last=st.lastByType[a.id]||st[a.id]||0;
      if(now-last<cooldownMs)continue;
    }
    out.push(a);
  }
  return out;
}

// 通知權限狀態
function getNotifyPermission(){
  if(typeof Notification==='undefined') return 'unsupported';
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

// 請求權限（必須在 user gesture 內呼叫）
async function requestNotifyPermission(){
  if(typeof Notification==='undefined'){
    alert(lang==='zh'?'此裝置不支援通知（iOS 請先「加入主畫面」並使用 Safari 16.4+）':'Device not supported');
    return 'unsupported';
  }
  // iOS 提示：必須加到主畫面
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!window.MSStream;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone;
  if(isIOS&&!standalone){
    alert(lang==='zh'?'iOS 必須先把 App 加入主畫面才能啟用通知：\nSafari → 分享 → 加入主畫面\n然後從主畫面開啟':'iOS: add to home screen first');
    return 'need-install';
  }
  try{
    const p=await Notification.requestPermission();
    if(p==='granted'){
      try{syncAlertPrefsToServiceWorker()}catch(e){}
      // 註冊 periodic background sync（Android Chrome 才有用，iOS 不支援）
      tryRegisterPeriodicSync();
      // 立即檢查一次
      checkAndNotifyAlerts();
    }
    render();
    return p;
  }catch(e){return 'error'}
}

// 嘗試註冊 periodic sync（讓 SW 在背景定期被喚醒）
async function tryRegisterPeriodicSync(){
  if(!('serviceWorker' in navigator)) return;
  try{
    const reg=await navigator.serviceWorker.ready;
    try{syncAlertPrefsToServiceWorker()}catch(e){}
    if('periodicSync' in reg){
      const status=await navigator.permissions.query({name:'periodic-background-sync'});
      if(status.state==='granted'){
        await reg.periodicSync.register('wx-alert-check',{minInterval:3600*1000}); // 1 小時
      }
    }
  }catch(e){console.log('periodicSync register err',e)}
}

/* 背景檢查（sw.js）另有一份「推過哪些」的紀錄。兩邊合起來看，同一則警報才不會頁面推一次、背景再推一次。 */
async function _shareNotifyState(){
  try{
    const box=await caches.open('wx-notify-state-v2'),hit=await box.match('notifyState'),far=hit?await hit.json():{},st=getNotifyState(),a=st.events=st.events||{},b=far.events=far.events||{};
    let mine=false,theirs=false;const newer=(x,y)=>x&&x.ts&&!(y&&y.ts>=x.ts);
    for(const k in b)if(newer(b[k],a[k])){a[k]=b[k];mine=true}
    for(const k in a)if(newer(a[k],b[k])){b[k]=a[k];theirs=true}
    if(mine)setNotifyState(st);
    if(theirs)await box.put('notifyState',new Response(JSON.stringify(far),{headers:{'content-type':'application/json'}}));
  }catch(e){}
}
// 主檢查函式 — 比對警報、過濾、推送
let _notifyBusy=false;
async function checkAndNotifyAlerts(){
  if(_notifyBusy)return; // 名單和雲端服務幾乎同時回來時，只讓一輪在跑，同一則才不會推兩次
  _notifyBusy=true;
  try{
    if(typeof Notification==='undefined') return;
    if(Notification.permission!=='granted') return;
    if(!wxData&&!earthquakeData&&!typhoonData)return;
    await _shareNotifyState();
    const alerts=evaluateWxAlerts();
    if(!alerts.length) return;
    const toPush=filterAlertsForNotify(alerts);
    if(!toPush.length) return;
    // 取得 SW
    let reg=null;
    if('serviceWorker' in navigator){
      try{reg=await navigator.serviceWorker.ready}catch(e){}
    }
    const now=Date.now(),st=_pruneNotifyState(getNotifyState(),now);
    for(const a of toPush){
      const title=a.icon+' '+a.title;
      const body=a.detail;
      const opts={
        body:body,
        icon:'./admin/icon-192.png',
        badge:'./admin/icon-192.png',
        tag:'wx-'+a.id+(a.eventKey?'-'+_notifyHash(a.eventKey):''),
        renotify:true,
        requireInteraction:isCriticalAlert(a), // 嚴重警報需手動關閉
        data:{type:'wx-alert',id:a.id,eventKey:a.eventKey||'',ts:now},
        vibrate:isCriticalAlert(a)?[200,100,200,100,200]:[200]
      };
      try{
        if(reg&&reg.showNotification){
          await reg.showNotification(title,opts);
        }else{
          new Notification(title,opts);
        }
        const eventKey=_notifyEventKey(a),revisionKey=_notifyRevisionKey(a);
        if(a.eventKey)st.events[eventKey]={revision:revisionKey,ts:now};
        st.lastByType[a.id]=now;
        st[a.id]=now;
        if(a.id==='earthquake'&&a.eqNo)st._eqLastNo=a.eqNo;
      }catch(e){console.log('notify err',e)}
    }
    setNotifyState(st);await _shareNotifyState();
  }catch(e){console.log('checkAndNotifyAlerts err',e)}
  finally{_notifyBusy=false}
}

// 在前台顯示「啟用通知」提示卡（若未授權）
function notifyCtaHtml(){
  if(typeof Notification==='undefined'||S.step!=='cal')return'';
  const cfg=APP_CFG.wxAlerts||{},up=USER_PREFS||{};
  if(cfg.master===false||cfg.notifyEnabled===false||up.wxMaster===false||up.wxNotify===false||Notification.permission==='granted')return'';
  let dismissed=0;try{dismissed=parseInt(localStorage.getItem('_wxNotifyCtaDismiss'))||0}catch(e){}
  if(dismissed&&Date.now()-dismissed<7*24*3600*1000)return'';
  const zh=lang==='zh',denied=Notification.permission==='denied';
  return `<section class="notify-cta"><div class="notify-cta-title">${uiIcon('bell',19)}<h2>${zh?'天氣與災防通知':'Notifikasi cuaca'}</h2><button type="button" onclick="dismissWxNotifyCta()" aria-label="${zh?'暫時隱藏通知提示':'Tutup saran notifikasi'}">✕</button></div><p>${denied?(zh?'通知已被瀏覽器封鎖，可到手機系統設定開啟。':'Notifikasi diblokir. Aktifkan di pengaturan perangkat.'):(zh?'接收所在地的天氣與災防提醒；背景通知依裝置支援。':'Terima peringatan lokal. Notifikasi latar belakang bergantung pada perangkat.')}</p>${denied?'':`<button type="button" class="notify-enable" onclick="requestNotifyPermission()">${zh?'啟用通知':'Aktifkan notifikasi'}${uiIcon('arrow',16)}</button>`}</section>`;
}
function dismissWxNotifyCta(){try{localStorage.setItem('_wxNotifyCtaDismiss',Date.now())}catch(e){}render()}

// ═══════════════════════════════════════════════════════════════
// 用戶個人設定面板（前台 modal）
// 入口：天氣卡右上 ⚙️
// ═══════════════════════════════════════════════════════════════
let showUserPrefs=false;
function openUserPrefs(){showUserPrefs=true;render()}
function closeUserPrefs(){showUserPrefs=false;render()}
try{window.openUserPrefs=openUserPrefs;window.closeUserPrefs=closeUserPrefs}catch(e){}

// 警報項目定義（與後台一致）
// 各警報項目的視覺主題色（同時用於開關 ON 顏色與圖示底色）
const _USR_ALERTS=[
  {id:'earthquake',icon:'🌍',titleZh:'地震警報',titleId:'Gempa Bumi',color:'#c0392b',bgTint:'rgba(192,57,43,0.12)'},
  {id:'typhoon',icon:'🌀',titleZh:'颱風',titleId:'Topan',color:'#8e44ad',bgTint:'rgba(142,68,173,0.12)'},
  {id:'storm',icon:'⛈',titleZh:'雷雨',titleId:'Badai',color:'#e67e22',bgTint:'rgba(230,126,34,0.12)'},
  {id:'heavyRain',icon:'🌧',titleZh:'豪大雨/高降雨',titleId:'Rain Advisory',color:'#2980b9',bgTint:'rgba(41,128,185,0.12)'},
  {id:'rain',icon:'🌂',titleZh:'一般降雨',titleId:'Hujan',color:'#3498db',bgTint:'rgba(52,152,219,0.12)'},
  {id:'strongWind',icon:'💨',titleZh:'強風',titleId:'Angin Kencang',color:'#16a085',bgTint:'rgba(22,160,133,0.12)'},
  {id:'heat',icon:'🥵',titleZh:'高溫',titleId:'Panas',color:'#d35400',bgTint:'rgba(211,84,0,0.12)'},
  {id:'cold',icon:'🥶',titleZh:'低溫',titleId:'Dingin',color:'#1abc9c',bgTint:'rgba(26,188,156,0.12)'},
  {id:'fog',icon:'🌫',titleZh:'濃霧',titleId:'Kabut',color:'#7f8c8d',bgTint:'rgba(127,140,141,0.12)'}
];

// 暗色模式友善的迷你開關 — 可選自訂 ON 顏色
function _miniSwitch(checked,onclickStr,disabled,onColor,label){
  return `<button type="button" class="pref-switch" role="switch" aria-checked="${!!checked}" aria-label="${esc(label||(lang==='zh'?'切換設定':'Ubah pengaturan'))}" ${disabled?'disabled':''} onclick="${onclickStr}"><span class="status-switch${checked?' on':''}" aria-hidden="true"><i></i></span></button>`;
}

function userPrefsModalHtml(){
  if(!showUserPrefs) return "";
  const isZh=lang==='zh';
  const up=USER_PREFS;
  const cfg=APP_CFG.wxAlerts||{};
  const adminVisualOn=APP_CFG.visualFx&&APP_CFG.visualFx.enabled!==false;
  const adminWxOn=cfg.master!==false;
  const adminNotifyOn=cfg.notifyEnabled!==false;

  // ── 目前狀況診斷區（暗色模式友善）──
  let statusHtml='';
  if(wxData){
    const curT=_wxCurrentView(wxData).temp??wxData.temp;
    const heatTh=cfg.heatThreshold||36;
    const coldTh=cfg.coldThreshold||10;
    const heatDiff=heatTh-curT;
    const coldDiff=curT-coldTh;
    let curPrec=null,curPopSource='none';
    if(wxData.hTime&&wxData.hPrec){
      const n=new Date();
      const nh=n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")+"T"+String(n.getHours()).padStart(2,"0");
      const hi=wxData.hTime.findIndex(s=>s.startsWith(nh));
      if(hi>=0){curPrec=_normalPop(wxData.hPrec[hi]);curPopSource=_popSourceAt(wxData,hi)}
    }
    const obsMeta=_rainObsMeta();
    const obsStatus=obsMeta?.rainNowKnown?(isZh?(obsMeta.raining?`近站測得降雨（10分 ${_rainMm(obsMeta.r10)}mm）`:'本地雨量站未測得降雨'):(obsMeta.raining?'Local rain observed':'Local station dry')):(isZh?'無可信本地雨量實測':'No trusted local rain observation');
    const evaluated=(typeof evaluateWxAlerts==='function')?evaluateWxAlerts():[];
    const activeCount=evaluated.length;
    statusHtml=`<div style="padding:12px;background:var(--card);border:1px solid rgba(127,140,141,0.25);border-left:4px solid #3498db;border-radius:8px;margin-bottom:10px;font-size:11px;line-height:1.6;color:var(--tx)">
      <div style="font-weight:700;font-size:12px;margin-bottom:6px;color:var(--tx)">📊 ${isZh?'目前狀況':'Status'}</div>
      <div style="color:var(--tx)">${isZh?'目前溫度':'Temp'}：<strong style="color:var(--amber);font-size:14px">${curT}°C</strong>　${isZh?'預報降雨機率':'Forecast rain'}：<strong style="color:var(--brand);font-size:14px">${curPrec===null?'—':curPrec+'%'}</strong></div>
      <div style="margin-top:2px;color:var(--tx3);font-size:9px">${_popSourceLabel(curPopSource,isZh)}｜${obsStatus}</div>
      <div style="margin-top:4px;color:var(--tx2);font-size:10px">${isZh?`🥵 高溫門檻 ${heatTh}°C ${heatDiff>0?'(再 '+heatDiff+'°C 觸發)':'✓ 已達標'}　🥶 低溫門檻 ${coldTh}°C ${coldDiff>0?'(再 '+coldDiff+'°C 觸發)':'✓ 已達標'}`:`Heat ${heatTh}°C, Cold ${coldTh}°C`}</div>
      <div style="margin-top:6px;padding:5px 10px;background:${activeCount>0?'rgba(192,57,43,0.15)':'rgba(39,174,96,0.15)'};border-radius:5px;color:${activeCount>0?'var(--red)':'var(--green)'};font-weight:700;font-size:11px;display:inline-block">${activeCount>0?(isZh?`🚨 ${activeCount} 個警報觸發中`:`${activeCount} active`):(isZh?'✅ 目前無警報':'No alerts')}</div>
      ${(()=>{
        if(!wxData)return'';
        const st=geoState.status;
        let icon='📍',extra='';
        if(wxData.locationSource==='manual'){extra=isZh?'（手選地點）':'(Pilihan manual)'}
        else if(wxData.locationSource==='last-known'){extra=isZh?'（最後定位）':'(Lokasi terakhir)'}
        else if(wxData.locationSource==='cache'){extra=isZh?'（位置快取）':'(Lokasi tersimpan)'}
        else if(st==='ok'&&(geoState.source==='gps'||geoState.source==='gps-force')){icon='✅';extra=isZh?'（GPS 定位'+(geoState.accuracy?'，精度約 '+geoState.accuracy+'m':'')+'）':'(GPS'+(geoState.accuracy?', ~'+geoState.accuracy+'m':'')+')';}
        else if(st==='ok'&&geoState.source==='cache'){icon='📍';extra=isZh?'（使用 30 分鐘內記錄位置）':'(cached <=30m)';}
        else if(st==='denied'){icon='🚫';extra=isZh?'　定位權限被拒，請到手機設定→瀏覽器/APP→允許位置，再按「重新抓取」':' Location denied — enable in settings';}
        else if(st==='fallback'){icon='⚠️';extra='　'+(geoState.msg||'')+(isZh?'，未使用固定地點，請按「重新抓取」重試':'');}
        else if(st==='locating'){icon='🔄';extra=isZh?'定位中...':'Locating...';}
        const placeTxt=_gpsPlaceText();
        const placeLine=placeTxt?`｜${isZh?'所在地':'Area'}：${esc(placeTxt)}`:'';
        return`<div style="margin-top:8px;padding-top:6px;border-top:1px dashed rgba(127,140,141,0.25);color:var(--tx3);font-size:10px">${icon} ${isZh?'目前定位':'Location'}：${wxData.lat}, ${wxData.lon}${placeLine}${extra}</div>`;
      })()}
    </div>`;
  }

  // ── 動作按鈕（重抓 + 測試通知）──
  const permState=getNotifyPermission();
  const btnStyle='border:none;padding:10px 12px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 6px rgba(0,0,0,0.2);transition:transform .15s';
  const testBtnHtml=permState==='granted'?`<div style="display:flex;gap:8px;margin-bottom:14px">
    <button onclick="forceReloadWx()" onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform=''" style="flex:1;background:linear-gradient(135deg,#126e5b,#0d5449);${btnStyle}">🔄 ${isZh?'重新抓取':'Reload'}</button>
    <button onclick="testNotification()" onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform=''" style="flex:1;background:linear-gradient(135deg,#3949ab,#1a237e);${btnStyle}">🔔 ${isZh?'測試通知':'Test'}</button>
  </div>`:`<button onclick="forceReloadWx()" style="background:linear-gradient(135deg,#126e5b,#0d5449);${btnStyle};width:100%;margin-bottom:14px">🔄 ${isZh?'立即重新抓天氣':'Reload weather'}</button>`;

  // ── 各警報項目（每項有自己的色彩主題）──
  const alertRows=_USR_ALERTS.map((a,idx)=>{
    const adminItemOn=cfg[a.id]!==false;
    const adminNotifyKey=({typhoon:'notifyTyphoon',storm:'notifyStorm',heavyRain:'notifyHeavyRain',rain:'notifyRain',strongWind:'notifyStrongWind',heat:'notifyHeat',cold:'notifyCold',fog:'notifyFog',earthquake:'notifyEarthquake'})[a.id];
    const adminNotifyItemOn=cfg[adminNotifyKey]!==false;
    const userItemOn=(up.wxItems&&up.wxItems[a.id]!==false);
    const userNotifyOn=(up.wxNotifyItems&&up.wxNotifyItems[a.id]!==false);
    const adminBlocked=!adminItemOn;
    const adminNotifyBlocked=!adminNotifyItemOn;
    const title=isZh?a.titleZh:a.titleId;
    const isLast=idx===_USR_ALERTS.length-1;
    return `<div style="padding:12px;background:${a.bgTint};border-radius:8px;margin-bottom:${isLast?'0':'6px'};border-left:4px solid ${a.color}">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <div style="font-size:22px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:${a.color};border-radius:50%;flex-shrink:0">${a.icon}</div>
        <div style="flex:1;font-size:14px;font-weight:700;color:var(--tx)">${title}</div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;padding-left:42px">
        <div style="display:flex;align-items:center;gap:6px"><span style="font-size:11px;color:${adminBlocked?'var(--tx3)':'var(--tx2)'};font-weight:600">${isZh?'橫幅':'Banner'}</span>${_miniSwitch(userItemOn&&!adminBlocked,"setUserPref('wxItems."+a.id+"',!USER_PREFS.wxItems."+a.id+")",adminBlocked,a.color,(isZh?a.titleZh:a.titleId)+(isZh?'橫幅':' banner'))}</div>
        <div style="display:flex;align-items:center;gap:6px"><span style="font-size:11px;color:${adminNotifyBlocked?'var(--tx3)':'var(--tx2)'};font-weight:600">${isZh?'通知':'Push'}</span>${_miniSwitch(userNotifyOn&&!adminNotifyBlocked,"setUserPref('wxNotifyItems."+a.id+"',!USER_PREFS.wxNotifyItems."+a.id+")",adminNotifyBlocked,a.color,(isZh?a.titleZh:a.titleId)+(isZh?'通知':' notifikasi'))}</div>
      </div>
      ${(adminBlocked||adminNotifyBlocked)?`<div style="padding-left:42px;margin-top:6px;font-size:10px;color:var(--amber);font-weight:600">⚠ ${isZh?'管理員已停用此項':'Admin disabled'}</div>`:''}
    </div>`;
  }).join('');

  // ── 動畫區塊（拆分開關） ──
  const userVisualOn=up.visualFx!==false;
  const visualBlocked=!adminVisualOn;
  const fxDetail=Object.assign({weather:true,animals:true,seasonal:true,sound:true},up.fxDetail||{});
  const fxRows=[
    {key:'weather',icon:'🌦️',color:'#3498db',titleZh:'天氣動畫',titleId:'Animasi cuaca',descZh:'雨、雪、雷電、霧、強風、冷熱效果',descId:'Hujan, salju, petir, kabut, angin, panas/dingin'},
    {key:'animals',icon:'🦋',color:'#e67e22',titleZh:'動物動畫',titleId:'Animasi hewan',descZh:'緩緩飛行的蝴蝶與夜間螢火蟲',descId:'Kupu-kupu dan kunang-kunang malam'},
    {key:'seasonal',icon:'🍁',color:'#27ae60',titleZh:'季節動畫',titleId:'Animasi musim',descZh:'飄落花瓣、葉片翻轉、分層雲影',descId:'Kelopak, bunga, daun, embun beku, awan'},
    {key:'sound',icon:'🔊',color:'#8e44ad',titleZh:'環境音效',titleId:'Suara ambience',descZh:'實地錄製的雨、風、落葉、鳥鳴與蟲鳴',descId:'Suara hujan, angin, burung, serangga'}
  ].map(item=>`<div style="padding:10px 12px;background:var(--surface-2);border-radius:8px;display:flex;align-items:center;gap:10px;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
        <div style="font-size:18px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;background:${item.color};color:#fff;border-radius:50%;flex-shrink:0">${item.icon}</div>
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:700;color:var(--tx)">${isZh?item.titleZh:item.titleId}</div>
          <div style="font-size:10px;color:var(--tx2);margin-top:2px;line-height:1.35">${isZh?item.descZh:item.descId}</div>
        </div>
      </div>
      ${_miniSwitch(fxDetail[item.key]!==false,`setUserPref('fxDetail.${item.key}',!USER_PREFS.fxDetail.${item.key})`,visualBlocked,item.color,isZh?'切換此類動畫或音效':'Ubah kategori efek')}
    </div>`).join('');
  const visualSection=`<div style="padding:12px;background:rgba(155,89,182,0.12);border-radius:8px;border-left:4px solid #9b59b6">
    <div style="display:flex;align-items:center;gap:10px;justify-content:space-between;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:10px;flex:1">
        <div style="font-size:22px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:#9b59b6;border-radius:50%;flex-shrink:0">🎨</div>
        <div style="flex:1"><div style="font-size:14px;font-weight:700;color:var(--tx)">${isZh?'動畫與音效':'Animasi & Suara'}</div><div style="font-size:10px;color:var(--tx2);margin-top:2px;line-height:1.4">${isZh?'日夜模式直接切換，不再漸暗；下方可分開控制各類效果':'Mode siang/malam langsung ganti; kategori efek dipisah'}</div></div>
      </div>
      ${_miniSwitch(userVisualOn&&!visualBlocked,"setUserPref('visualFx',!USER_PREFS.visualFx)",visualBlocked,'#9b59b6',isZh?'動畫與音效':'Animasi dan suara')}
    </div>
    <div style="font-size:10px;color:var(--tx3);margin:0 0 8px 42px">${isZh?(userVisualOn?'總開關已開啟，可再細分控制。':'總開關已關閉，下列分類暫不生效。'):(userVisualOn?'Master aktif, kategori bisa diatur terpisah.':'Master nonaktif, kategori di bawah tidak berjalan.')}</div>
    <div style="display:grid;gap:8px">${fxRows}</div>
    ${visualBlocked?`<div style="margin-top:8px;padding-left:42px;font-size:10px;color:var(--amber);font-weight:600">⚠ ${isZh?'管理員已停用動畫':'Admin disabled'}</div>`:`<div style="margin-top:8px;padding-left:42px;font-size:10px;color:var(--tx3)">${isZh?'可依需求只留天氣、只留動物，或單獨關閉音效。':'Atur cuaca/hewan/suara secara terpisah.'}</div>`}
  </div>`;


  // ── 通知權限狀態 ──
  let permTip='';
  if(permState==='granted'){
    permTip=`<div style="padding:10px 12px;background:rgba(39,174,96,0.15);border:1px solid rgba(39,174,96,0.4);border-radius:8px;font-size:11px;color:var(--green);margin-bottom:10px;font-weight:600">✅ ${isZh?'系統通知已授權':'Notification allowed'}</div>`;
  }else if(permState==='denied'){
    permTip=`<div style="padding:10px 12px;background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);border-radius:8px;font-size:11px;color:var(--red);margin-bottom:10px;font-weight:600;line-height:1.5">🚫 ${isZh?'通知被瀏覽器封鎖，請到手機系統設定開啟':'Notification blocked'}</div>`;
  }else if(permState==='unsupported'){
    permTip=`<div style="padding:10px 12px;background:rgba(243,156,18,0.15);border:1px solid rgba(243,156,18,0.4);border-radius:8px;font-size:11px;color:var(--amber);margin-bottom:10px;font-weight:600;line-height:1.5">⚠ ${isZh?'此裝置不支援通知':'Device not supported'}</div>`;
  }else{
    permTip=`<div style="padding:10px 12px;background:rgba(52,152,219,0.15);border:1px solid rgba(52,152,219,0.4);border-radius:8px;font-size:11px;color:var(--brand);margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:600;line-height:1.4"><span>🔔 ${isZh?'尚未授權通知':'Tap to enable'}</span><button onclick="requestNotifyPermission()" style="background:var(--brand);color:var(--on-brand);border:none;padding:6px 14px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">${isZh?'啟用':'Enable'}</button></div>`;
  }

  // ── 總開關（兩個並排）──
  const masterRow=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div style="padding:12px;background:linear-gradient(135deg,#c0392b,#922b21);border-radius:8px;color:#fff;${!adminWxOn?'opacity:0.4':''}">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
        <div style="font-size:18px">🚨</div>
        <div style="font-size:11px;font-weight:700;line-height:1.2">${isZh?'警報橫幅':'Banner'}</div>
      </div>
      <div style="display:flex;justify-content:flex-end">${_miniSwitch(up.wxMaster!==false&&adminWxOn,"setUserPref('wxMaster',!USER_PREFS.wxMaster)",!adminWxOn,'#fff',isZh?'警報橫幅':'Banner peringatan')}</div>
      ${!adminWxOn?`<div style="margin-top:4px;font-size:9px;font-weight:600;opacity:0.9">⚠ ${isZh?'管理員停用':'Admin off'}</div>`:''}
    </div>
    <div style="padding:12px;background:linear-gradient(135deg,#246f9f,#1f5d8a);border-radius:8px;color:#fff;${!adminNotifyOn?'opacity:0.4':''}">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
        <div style="font-size:18px">📱</div>
        <div style="font-size:11px;font-weight:700;line-height:1.2">${isZh?'手機通知':'Push'}</div>
      </div>
      <div style="display:flex;justify-content:flex-end">${_miniSwitch(up.wxNotify!==false&&adminNotifyOn,"setUserPref('wxNotify',!USER_PREFS.wxNotify)",!adminNotifyOn,'#fff',isZh?'手機通知':'Notifikasi perangkat')}</div>
      ${!adminNotifyOn?`<div style="margin-top:4px;font-size:9px;font-weight:600;opacity:0.9">⚠ ${isZh?'管理員停用':'Admin off'}</div>`:''}
    </div>
  </div>`;

  // ── 區塊標題樣式 ──
  const sectionTitleStyle='font-size:11px;color:var(--tx2);margin:14px 4px 8px;font-weight:800;letter-spacing:.8px;display:flex;align-items:center;gap:6px';

  return `<div class="modal-bg" onclick="closeUserPrefs()">
    <div class="modal-sheet help-sheet user-prefs-sheet" role="dialog" aria-modal="true" aria-label="${isZh?'個人設定':'Pengaturan'}" onclick="event.stopPropagation()" style="max-width:480px">
      <div class="modal-handle"></div>
      <div class="modal-title" style="margin-bottom:14px">⚙️ ${isZh?'個人設定':'Pengaturan'}</div>
      ${permTip}
      ${statusHtml}
      ${testBtnHtml}
      <div style="${sectionTitleStyle}">⚡ ${isZh?'總開關':'MASTER'}</div>
      ${masterRow}
      <div style="${sectionTitleStyle}">🔔 ${isZh?'各警報項目':'EACH ALERT'}</div>
      ${alertRows}
      <div style="${sectionTitleStyle}">🎨 ${isZh?'外觀':'APPEARANCE'}</div>
      ${visualSection}
      <button class="modal-done" onclick="closeUserPrefs()" style="margin-top:18px">${t('done')}</button>
    </div>
  </div>`;
}

// 測試通知（用戶從前台設定面板呼叫）
async function testNotification(){
  if(typeof Notification==='undefined'){alert(lang==='zh'?'此裝置不支援通知':'Not supported');return}
  if(Notification.permission!=='granted'){alert(lang==='zh'?'尚未授權通知':'Permission denied');return}
  try{
    let reg=null;
    if('serviceWorker' in navigator){
      try{reg=await navigator.serviceWorker.ready}catch(e){}
    }
    const title=lang==='zh'?'🔔 測試通知':'🔔 Test';
    const opts={
      body:lang==='zh'?'這是測試通知。如果你看到這個，表示通知系統正常運作。':'Test notification works',
      icon:'./admin/icon-192.png',
      badge:'./admin/icon-192.png',
      tag:'wx-test',
      requireInteraction:false,
      vibrate:[200,100,200]
    };
    if(reg&&reg.showNotification){await reg.showNotification(title,opts)}
    else{new Notification(title,opts)}
  }catch(e){alert((lang==='zh'?'發送失敗：':'Failed: ')+e.message)}
}

// 強制重新抓天氣（用戶從設定面板呼叫）
// 清掉快取後重抓 → 取得最新資料 → 重新評估警報
async function forceReloadWx(){
  const ok=await loadWx({force:true});
  try{loadCwaData({force:false})}catch(e){}
  if(ok)alert(lang==='zh'?'已更新天氣；資料時間請見天氣卡。':'Cuaca diperbarui. Waktu data ada di kartu.');
  else if(!_wxLoading)alert(_wxErrorCode?_wxErrorText():(lang==='zh'?'剛剛已檢查過資料，請稍候再更新。':'Data baru diperiksa. Coba lagi sebentar.'));
}
try{window.testNotification=testNotification;window.forceReloadWx=forceReloadWx}catch(e){}


function rainObsHtml(){
  const m=_rainObsMeta();if(!m)return'';
  const isZh=lang==='zh',ro=m.ro;
  const station=esc(ro.stationName||'雨量站');
  const town=esc([ro.countyName,ro.townName].filter(Boolean).join(''));
  const dist=m.hasDistance?`${m.distanceKm.toFixed(m.distanceKm<10?1:0)}km`:'';
  const obs=ro.obsTime?`${isZh?'觀測':'Obs'} ${esc(_fmtTimeShort(ro.obsTime))}`:'';
  let trust,icon,bg,bc;
  if(m.local){
    trust=!m.rainKnown?(isZh?'雨量資料缺漏，無法判定':'Rain values unavailable'):(m.raining?(isZh?'近10分鐘測得降雨':'Rain measured in the past 10 min'):(isZh?'近10分鐘未測得降雨':'No rain measured in the past 10 min'));
    if(m.r1!==null&&m.r1>0&&m.r10===0)trust+=isZh?`；近1小時 ${m.r1.toFixed(1)}mm`:`; ${m.r1.toFixed(1)}mm in the past hour`;
    icon=m.raining?'🌧':m.rainKnown?'✅':'📡';bg=m.raining?'rgba(41,128,185,0.10)':m.rainKnown?'rgba(46,125,50,0.08)':'rgba(127,140,141,0.08)';bc=m.raining?'#2980b9':m.rainKnown?'#2e7d32':'#95a5a6';
  }
  else if(m.nearby){trust=isZh?'鄰近參考，不判定所在地正在下雨':'Nearby reference only';icon='📍';bg='rgba(245,124,0,0.08)';bc='#f57c00';}
  else if(!m.fresh){trust=isZh?`資料偏舊（約 ${Number.isFinite(m.ageMin)?m.ageMin:'--'} 分鐘）`:'Observation is stale';icon='🕒';bg='rgba(127,140,141,0.08)';bc='#95a5a6';}
  else{trust=isZh?'測站較遠，僅供參考':'Station too far; reference only';icon='📡';bg='rgba(127,140,141,0.08)';bc='#95a5a6';}
  return `<div class="wx-rain-observation" style="background:${bg};border-left-color:${bc}">
    <div class="wx-rain-observation-head"><b>${icon} ${isZh?'即時雨量站':'Live rain station'}</b><span>${esc(trust)}</span></div>
    <div>${station}${town?`（${town}）`:''}${dist?` · ${dist}`:''}${obs?` · ${obs}`:''}</div>
    <div class="wx-rain-values"><span>10m <b>${_rainMm(m.r10)}</b>mm</span><span>1h <b>${_rainMm(m.r1)}</b>mm</span><span>3h <b>${_rainMm(m.r3)}</b>mm</span><span>24h <b>${_rainMm(m.r24)}</b>mm</span></div>
  </div>`;
}
function _rainDbgBox(msg){
  return`<div class="fi" style="margin:4px 0;padding:7px 10px;background:#fff3cd;border-left:3px solid #f0ad4e;border-radius:3px;font-size:10px;font-weight:600;color:#8a6d3b">🐞 ☔偵錯：${msg}</div>`;
}
function rainWarnHtml(){
  const _dbg=(typeof location!=='undefined'&&location.search.indexOf('raindbg=1')>=0);  // 網址加 ?raindbg=1 開偵錯
  if(!wxData||!wxData.hPrec||S.step!=="cal")return _dbg?_rainDbgBox(`wxData/hPrec 未就緒或非月曆頁`):"";
  const sh=gs(TY,TM,TD);if(!sh||sh==="休")return _dbg?_rainDbgBox(`今天(${TY}/${TM}/${TD})班別=「${sh||'無'}」→休假或無班，不顯示`):"";
  const hrs=SHIFT_HR[sh];if(!hrs)return _dbg?_rainDbgBox(`SHIFT_HR 找不到班別鍵「${sh}」`):"";
  const ds=`${TY}-${String(TM).padStart(2,"0")}-${String(TD).padStart(2,"0")}`;
  let mx=0,mxSource='none';const _rows=[];
  hrs.forEach(h=>{const k=ds+"T"+String(h).padStart(2,"0")+":00";const i=wxData.hTime.indexOf(k);if(i>=0){const v=_normalPop(wxData.hPrec[i]);if(v!==null&&v>mx){mx=v;mxSource=_popSourceAt(wxData,i)}_rows.push(`${String(h).padStart(2,"0")}時=${v===null?'--':v}%`)}else{_rows.push(`${String(h).padStart(2,"0")}時=查無此刻`)}});
  if(_dbg)return _rainDbgBox(`今天=${ds}｜班別=${sh}｜出門時段${hrs.join('/')}時｜${_rows.join('，')}｜最大=${mx}%｜門檻40%→${mx>=40?'達標應顯示':'未達標故不顯示'}`);
  if(mx<40)return"";
  const sn=lang==="zh"?{"早":"早班","中":"中班","晚":"晚班"}[sh]:{"早":"Pagi","中":"Siang","晚":"Malam"}[sh];
  const tr=`${String(hrs[0]).padStart(2,"0")}:00-${String(hrs[hrs.length-1]+1).padStart(2,"0")}:00`;
  const srcLabel=_popSourceLabel(mxSource,lang==='zh');
  const tip=lang==="zh"?`🌂 ${sn}出門注意！${tr} 降雨機率 ${mx}%，建議攜帶雨具｜${srcLabel}`:`🌂 ${sn}: hujan ${mx}% (${tr}), bawa payung! | ${srcLabel}`;
  // v211：改用與上方警報橫幅一致的「固定淺底＋深字」配色。
  //   原本用 var(--red-l)/var(--red) 這類會隨暗色模式變暗的主題變數 → 暗色下對比不足看不清；
  //   警報橫幅本來就用寫死淺底深字，這裡對齊它，暗色亮色都清楚、視覺也統一。
  const _hi70=mx>=70;
  const bg=_hi70?"linear-gradient(90deg,#ffebee,#ffcdd2)":"linear-gradient(90deg,#fff8e1,#ffe082)";
  const bc=_hi70?"#c62828":"#f57f17";
  const tc=_hi70?"#b71c1c":"#bf360c";
  return`<div class="rain-warn fi" style="margin:4px 0;padding:8px 12px;background:${bg};border-left:4px solid ${bc};border-radius:6px;font-size:11px;font-weight:700;line-height:1.5;color:${tc}">${tip}</div>`
}
function wxHtml(){
  if(wxErr)return`<div class="wx-card fi"><div class="wx-err" style="text-align:center;padding:12px">🌡️ ${lang==="zh"?"天氣載入失敗":"Gagal muat cuaca"}<br><button data-a="wxR" style="margin-top:8px;padding:6px 16px;background:var(--pri);color:var(--on-brand);border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer">${lang==="zh"?"重新載入":"Muat Ulang"}</button></div></div>`;
  if(!wxData)return`<div class="wx-card fi"><div class="wx-loading">🌡️ ${lang==="zh"?"載入天氣中...":"Memuat cuaca..."}</div></div>`;
  const d=wxData,wk=t("wk"),desc=lang==="zh"?WXZ:WXD;
  const fc=d.days.map((f,i)=>{const dt=new Date(f.date),dw=dt.getDay();
    return`<div class="wx-day${i===0?' today':''}"><div class="wx-day-name">${i===0?(lang==="zh"?"今天":"Hari ini"):wk[dw]}</div><div class="wx-day-icon">${WXI[f.code]||"🌡"}</div><div class="wx-day-hi">${f.hi}°</div><div class="wx-day-lo">${f.lo}°</div></div>`}).join("");
  return`<div class="wx-card fi" style="cursor:pointer;position:relative"><button onclick="openUserPrefs();event.stopPropagation()" class="card-settings-button wx-settings-button" title="${lang==='zh'?'天氣與警報設定':'Pengaturan cuaca'}" aria-label="${lang==='zh'?'天氣與警報設定':'Pengaturan cuaca'}">${uiIcon("settings",18)}</button><div onclick="showWxDetail()"><div class="wx-head"><div class="wx-now"><div class="wx-now-icon">${WXI[d.code]||"🌡"}</div><div><div class="wx-now-temp">${d.temp}°C${d._cached?` <span style="font-size:9px;color:var(--tx3)">(${lang==="zh"?"快取":"cache"}${d._cacheAgeMin?" "+d._cacheAgeMin+"m":""})</span>`:""}</div><div class="wx-now-desc">${desc[d.code]||""}</div></div></div><div class="wx-loc">${lang==="zh"?(_popSourceAt(d,_wxHourIndex())==='cwa'?"雨量實測＋CWA預報 ▸":"雨量實測＋模式備援 ▸"):(_popSourceAt(d,_wxHourIndex())==='cwa'?"Rain obs + CWA forecast ▸":"Rain obs + model fallback ▸")}${d.updatedAt?`<br><span style="font-size:9px;color:var(--tx3)">${lang==="zh"?"預報更新":"Forecast"} ${new Date(d.updatedAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>`:""}</div></div>${rainObsHtml()}<div class="wx-fc">${fc}</div></div><a href="radar2.html" style="display:flex;align-items:center;justify-content:center;gap:6px;margin:0 10px 10px;padding:9px 12px;background:linear-gradient(135deg,#0b2942,#123a5a);color:#dff3ff;border:1px solid rgba(95,208,255,.35);border-radius:9px;font-size:12px;font-weight:700;text-decoration:none;letter-spacing:.3px">🛰 ${lang==='zh'?'即時雷達回波圖':'Live radar map'} ▸</a></div>${tideHtml()}`}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
try{
  const _ver='v227-apex-atelier';
  if(localStorage.getItem('_myshiftWxVer')!==_ver){
    ['_wxPlace','_cwaCache','_wxCache'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
    localStorage.setItem('_myshiftWxVer',_ver);
  }
}catch(e){}
let skyLocationWatch=null;
function stopSkyLocationWatch(){
  if(skyLocationWatch!==null)navigator.geolocation.clearWatch(skyLocationWatch);
  skyLocationWatch=null;
}
function followWeatherLocation(){
  if(document.hidden||_readWxManual()||skyLocationWatch!==null||!navigator.geolocation?.watchPosition)return;
  skyLocationWatch=navigator.geolocation.watchPosition(pos=>{
    if(document.hidden||_readWxManual())return;
    const {latitude:lat,longitude:lon,accuracy}=pos.coords;
    const ts=Number(pos.timestamp??Date.now());
    if(!WeatherData.validPosition({lat,lon})||accuracy>1500||!_wxRecentFix(ts))return;
    const prev=_readWxJson('_wxPos')||wxData;
    if(!prev||ts<(prev.ts??prev.positionAt)||_geoDistKm(lat,lon,prev.lat,prev.lon)<2)return;
    try{localStorage.setItem('_wxPos',JSON.stringify({lat,lon,accuracy,ts}))}catch{return}
    _changeWxLocation();
    loadWx({force:true});
  },()=>{}, {enableHighAccuracy:false,maximumAge:30000,timeout:60000});
}
async function resumeWeatherTracking(){
  if(document.hidden||_readWxManual())return;
  try{if((await navigator.permissions.query({name:'geolocation'})).state==='granted')followWeatherLocation()}catch{}
}
document.addEventListener('visibilitychange',()=>document.hidden?stopSkyLocationWatch():resumeWeatherTracking());
resumeWeatherTracking();
loadWx();
// 等 loadAppConfig 載入完才知道有沒有 typhoon worker URL
setTimeout(()=>{try{loadTyphoon()}catch(e){}},3000);
function _refreshExpiredScene(){
  if(!document.hidden&&_wxSceneExpiry&&Date.now()>_wxSceneExpiry){_syncWeatherFx();render()}
}
setInterval(()=>{
  _refreshExpiredScene();
  if(!document.hidden&&navigator.onLine!==false){
    const due=_wxErrorCode?_wxRetryAt:(wxData?wxData.updatedAt+WX_REFRESH_MS:0);
    if(Date.now()>=due)loadWx({resume:!!_wxErrorCode});
  }
},15000);
const _officialPollMs=Math.max(15000,(parseInt((APP_CFG.wxAlerts||{}).foregroundAlertPollSeconds)||30)*1000);
setInterval(()=>{if(!document.hidden)try{loadCwaData({force:true});loadPlaceStation()}catch(e){}},_officialPollMs);
setInterval(()=>{if(!document.hidden){try{checkAndNotifyAlerts()}catch(e){}try{if(typeof render==='function')render()}catch(e){}}},60000);
let _lastWxCheck=Date.now();
function _requestImmediateAlertCheck(forceWeather){
  if(document.hidden)return;
  const now=Date.now();
  _lastWxCheck=now;
  _refreshExpiredScene();
  if(forceWeather&&_wxErrorCode!=='rate-limit'){_wxRetryAt=0;_wxLastAttemptAt=0;_wxClient.networkRestored()}
  loadWx({resume:true});
  try{loadCwaData({force:true});loadPlaceStation()}catch(e){}
  try{checkAndNotifyAlerts()}catch(e){}
  // The foreground already checks official alerts; do not duplicate that request in the worker.
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)_requestImmediateAlertCheck(false)});
window.addEventListener('focus',()=>_requestImmediateAlertCheck(false));
window.addEventListener('pageshow',()=>_requestImmediateAlertCheck(false));
window.addEventListener('online',()=>_requestImmediateAlertCheck(true));
// 啟動時若已授權通知，順便嘗試註冊背景同步
if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
  setTimeout(()=>{try{tryRegisterPeriodicSync()}catch(e){}},2000);
}
loadAdminEv();


// ═══ SHARE CALENDAR ═══
async function shareCalendar(){
  try{MyShiftShare.open(S.yr,S.mo)}
  catch(err){console.log('share err',err);alert((lang==='zh'?'分享失敗：':'Share failed: ')+(err&&err.message||'unknown'))}
}

// ═══ ANNUAL STATS ═══
function rStats(){
  const isZh=lang==="zh";
  const y=S.statsYr;
  // Calculate full year stats (calendar year Jan-Dec)
  let monthData=[];
  for(let mo=1;mo<=12;mo++){
    const dm=dim(y,mo);
    let e=0,n=0,m=0,o=0,wd=0;
    for(let d=1;d<=dm;d++){
      const s=gs(y,mo,d);
      if(s==="早"){e++;wd++}else if(s==="晚"){n++;wd++}else if(s==="中"){m++;wd++}else if(s==="休")o++;
    }
    const r=rot();const sh=r?r.h:12;
    const dailyOT=Math.max(0,sh-8),uid=fbUser&&fbUser.uid;let actualOT=0;
    if(dailyOT>0)for(let d=1;d<=dm;d++){const ss=gs(y,mo,d);if(ss&&ss!=="休")actualOT+=getActualOTForDay(ek(y,mo,d),dailyOT,sh,uid)}
    const tH=wd*sh,oH=sh===12?Math.round(actualOT*10)/10:0;
    monthData.push({mo,e,n,m,o,wd,tH,oH});
  }
  const totals=monthData.reduce((a,md)=>({wd:a.wd+md.wd,tH:a.tH+md.tH,oH:a.oH+md.oH,e:a.e+md.e,n:a.n+md.n,m:a.m+md.m,o:a.o+md.o}),{wd:0,tH:0,oH:0,e:0,n:0,m:0,o:0});
  
  const maxH=Math.max(...monthData.map(d=>d.tH),1);
  const barChart=monthData.map((md,i)=>{
    const pct=Math.round(md.tH/maxH*100);
    const isCur=(i+1===TM&&y===TY);
    return`<div class="stat-bar-col${isCur?' cur':''}"><div class="stat-bar" style="height:${pct}%"><span>${md.tH}</span></div><div class="stat-bar-lbl">${i+1}${isZh?"月":""}</div></div>`}).join("");
  
  // Annual leave — use AL year (y-1)/12/26 ~ y/12/25
  const aly=y-1;
  const alData=AL[aly]||{total:0,used:0};
  const alRst=AL_RESET_TS[aly]||0;// 若有重置紀錄，只計算重置後的 ALD
  let alUsedCalc=0;
  const alStart=`${aly}-12-26`,alEnd=`${aly+1}-12-25`;
  for(let k in ALD){if(k>=alStart&&k<=alEnd)alUsedCalc+=ALD[k]}
  const alTotal=alData.total||0;
  const alRemCalc=Math.max(0,alTotal-alUsedCalc);
  const alPct=alTotal>0?Math.round(alUsedCalc/alTotal*100):0;
  const alRange=`${aly}/12/26 ~ ${aly+1}/12/25`;
  
  const yearNav=`<div class="period-nav stats-year-nav" role="group" aria-label="${isZh?'切換統計年度':'Pilih tahun statistik'}"><button type="button" class="period-step previous" onclick="S.statsYr=${y-1};render()" aria-label="${isZh?'上一年':'Tahun sebelumnya'}" title="${isZh?'上一年':'Tahun sebelumnya'}">${uiIcon('chevron',20)}</button><strong class="period-label" aria-live="polite">${y}${isZh?" 年度統計":" · Statistik"}</strong><button type="button" class="period-step" onclick="S.statsYr=${y+1};render()" aria-label="${isZh?'下一年':'Tahun berikutnya'}" title="${isZh?'下一年':'Tahun berikutnya'}">${uiIcon('chevron',20)}</button></div>`;
  
  return`<div class="modal-bg" data-a="closeStats"><div class="modal-sheet help-sheet stats-sheet" role="dialog" aria-modal="true" aria-label="${isZh?'年度統計':'Statistik tahunan'}" onclick="event.stopPropagation()"><div class="modal-handle"></div>
  ${yearNav}
  <div class="stat-summary">
    <div class="stat-sum-item"><div class="stat-sum-val">${totals.wd}</div><div class="stat-sum-lbl">${isZh?"出勤日":"Hari Kerja"}</div></div>
    <div class="stat-sum-item"><div class="stat-sum-val">${totals.tH}h</div><div class="stat-sum-lbl">${isZh?"總工時":"Total Jam"}</div></div>
    <div class="stat-sum-item"><div class="stat-sum-val ot-c">${totals.oH}h</div><div class="stat-sum-lbl">${isZh?"加班":"Lembur"}</div></div>
  </div>
  <div class="stat-shifts">
    <div class="stat-shift-item" style="color:var(--early)"><span class="stat-shift-dot" style="background:#d0eff5;border:1px solid #9dd8e6"></span>${isZh?"早班":"Pagi"} <b>${totals.e}</b></div>
    <div class="stat-shift-item" style="color:var(--night)"><span class="stat-shift-dot" style="background:#ddd0ec;border:1px solid #c0a9dc"></span>${isZh?"晚班":"Malam"} <b>${totals.n}</b></div>
    ${totals.m?`<div class="stat-shift-item" style="color:var(--mid)"><span class="stat-shift-dot" style="background:#ffeecf;border:1px solid #ffd88a"></span>${isZh?"中班":"Siang"} <b>${totals.m}</b></div>`:""}
    <div class="stat-shift-item" style="color:var(--off)"><span class="stat-shift-dot" style="background:#f5f5f5;border:1px solid #e8e8e8"></span>${isZh?"休假":"Libur"} <b>${totals.o}</b></div>
  </div>
  <div style="margin:14px 0 6px;font-size:13px;font-weight:800">${isZh?"📊 每月工時":"📊 Monthly Hours"}</div>
  <div class="stat-chart">${barChart}</div>
  ${alTotal>0?`<div style="margin:14px 0 6px;font-size:13px;font-weight:800">🌴 ${isZh?"特休使用率":"Penggunaan Cuti"} <span style="font-size:10px;font-weight:600;color:var(--tx3)">${alRange}</span></div>
  <div class="stat-al-bar"><div class="stat-al-fill" style="width:${alPct}%"></div></div>
  <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--tx2);margin-top:4px"><span>${isZh?"已用":"Terpakai"} ${alUsedCalc}h</span><span>${isZh?"剩餘":"Sisa"} ${alRemCalc}h / ${alTotal}h</span></div>`:""}
  <button class="modal-done" data-a="closeStats" style="margin-top:14px">${t("done")}</button></div></div>`}

// v310: one atmospheric renderer and one recorded-audio player.
const WxSfx=NatureAudio.create();
const WxFx=NatureEffects.create();
window.WxSfx=WxSfx;window.WxFx=WxFx;
try{_syncWeatherFx()}catch(e){}

// ══════════════ AUTO DARK MODE（直接切換，不再漸暗） ══════════════
(function(){
  function applyTheme(){
    const now=new Date();
    const t=now.getHours()+now.getMinutes()/60;
    // 19:00-05:00 → dark mode
    // 05:00-19:00 → light mode
    let preference='auto';try{preference=localStorage.getItem('_appearance')||'auto'}catch(e){}
    // v341: "auto" follows the same sun the atmosphere draws (civil dusk at the weather location);
    // without a location it keeps the original 05:00/19:00 clock.
    let autoDark=t>=19||t<5;
    try{if(typeof wxData!=='undefined'&&wxData&&window.NatureEffects){const sun=NatureEffects.solarPosition(Date.now(),wxData.lat,wxData.lon);if(sun)autoDark=sun.elevation< -3}}catch(e){}
    const darkUI=preference==='dark'||preference==='auto'&&autoDark;
    const cur=document.documentElement.getAttribute('data-theme');
    const want=darkUI?'dark':'';
    if(cur!==want){
      if(want) document.documentElement.setAttribute('data-theme','dark');
      else document.documentElement.removeAttribute('data-theme');
    }
    const mt=document.querySelector('meta[name="theme-color"]');
    if(mt&&document.documentElement.dataset.sceneChrome!=='1') mt.setAttribute('content',darkUI?'#101c25':'#e8e8e3');
    const dim=document.getElementById('_dim');
    if(dim) dim.remove();
  }
  window.MyShiftAppearance={get(){try{return localStorage.getItem('_appearance')||'auto'}catch(e){return 'auto'}},set(value){if(!['auto','light','dark'].includes(value))return;try{localStorage.setItem('_appearance',value)}catch(e){}applyTheme();if(window.WxFx)window.WxFx.refresh();render()},cycle(){this.set(document.documentElement.dataset.theme==='dark'?'light':'dark')},apply:applyTheme};
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',applyTheme);
  }else{
    applyTheme();
  }
  setInterval(applyTheme,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)applyTheme()});
})();

if('serviceWorker' in navigator){
  let _swRefreshing=false;
  let _swController=navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    try{syncAlertPrefsToServiceWorker()}catch(e){}
    // 每 5 分鐘檢查新版；真正替換現有 controller 時重載一次。
    // 沒有網路時 update() 會失敗；整晚開著的今日顯示每 5 分鐘都會遇到，不必理它。
    setInterval(()=>{const check=reg&&reg.update();if(check)check.catch(()=>{})},300000);
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    try{syncAlertPrefsToServiceWorker()}catch(e){}
    const previous=_swController;
    _swController=navigator.serviceWorker.controller;
    // First installation only claims this already-current page. Reload only
    // when an existing controller is replaced by a real update.
    if(!previous||previous===_swController||_swRefreshing)return;
    _swRefreshing=true;
    location.reload();
  })
}
// Note: 舊版曾寫死 'myshift-v136' 導致每次開 app 都清快取。現在由 SW 自己依 CACHE_NAME 管理。

// ═══════════════════════════════════════════════════════════════
// STUDIO MAX UI — refined hierarchy, unified iconography, data visuals
// Version 300
// ═══════════════════════════════════════════════════════════════
function studioIcon(name,size=22){
  const paths={
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    vacation:'<path d="M4 20h16M6.5 17.5c1.2-4.4 3.1-7.4 5.5-9 2.4 1.6 4.3 4.6 5.5 9M12 8.5V4M9.5 5.5 12 3l2.5 2.5"/>',
    event:'<path d="M8 3v3M16 3v3M4 9h16M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5Z"/><path d="M8 13h3M8 16h6"/>',
    leave:'<path d="M6 20h12M8 20c.2-3.8 1.5-6.7 4-8.6 2.5 1.9 3.8 4.8 4 8.6M12 11.4V5M9 7.5 12 4l3 3.5"/>',
    money:'<path d="M4 7h16v11H4zM7 7V5.8A1.8 1.8 0 0 1 8.8 4h6.4A1.8 1.8 0 0 1 17 5.8V7M4 11h16"/><path d="M12 13.2v3.6M10.6 14.2H12a1 1 0 1 1 0 2h-1.4"/>',
    award:'<path d="M8 3h8v4a4 4 0 0 1-8 0V3ZM8 5H5v1a4 4 0 0 0 4 4M16 5h3v1a4 4 0 0 1-4 4M12 11v5M8 20h8M9 16h6v4H9z"/>',
    wave:'<path d="M2 15c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2 2.2-2 4.4-2M2 19c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2 2.2-2 4.4-2M5 10.5 12 4l7 6.5"/>',
    location:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    shield:'<path d="M12 3 5 6v5c0 4.6 2.8 8 7 10 4.2-2 7-5.4 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    trend:'<path d="M4 17 9 12l3 3 7-8M15 7h4v4"/>',
    rain:'<path d="M7 15h9.5a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6-1.2A4 4 0 0 0 7 15Z"/><path d="m8 18-1 2M12 18l-1 2M16 18l-1 2"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloud:'<path d="M7 18h10a4 4 0 0 0 .4-8A5.8 5.8 0 0 0 6.2 8.7 4.7 4.7 0 0 0 7 18Z"/>',
    storm:'<path d="M7 15h10a4 4 0 0 0 .4-8A5.8 5.8 0 0 0 6.2 5.7 4.7 4.7 0 0 0 7 15Z"/><path d="m12 15-2 4h3l-1 3 4-5h-3l1-2"/>',
    snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    fog:'<path d="M4 9h16M2 14h16M6 19h16M8 4h8"/>',
    wind:'<path d="M3 8h11a3 3 0 1 0-3-3M2 12h16a3 3 0 1 1-3 3M4 16h5a2.5 2.5 0 1 1-2.5 2.5"/>',
    typhoon:'<path d="M18 3c-7-2-13 2-13 8 0 5 6 8 10 5 4-4 0-9-4-7-3 1-2 6 1 6M6 21c7 2 13-2 13-8"/>',
    quake:'<path d="M2 13h4l2-6 4 12 3-15 2 9h5"/>',
    hail:'<path d="M7 14h10a4 4 0 0 0 .4-8A5.8 5.8 0 0 0 6.2 4.7 4.7 4.7 0 0 0 7 14Z"/><circle cx="7" cy="19" r="1"/><circle cx="12" cy="21" r="1"/><circle cx="17" cy="18" r="1"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/>'
  };
  if(!paths[name])return uiIcon(name,size);
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
function studioWeatherSculpture(code){
  const c=code===null||code===undefined?NaN:Number(code),snow=[71,73,75,77,85,86].includes(c),fog=[45,48].includes(c);
  const type=!Number.isFinite(c)?'unknown':c===0?'clear':fog?'fog':snow?'snow':c>=95?'storm':c>=51?'rain':'cloudy';
  const hour=new Date().getHours();let night=hour<5||hour>=19;
  if(typeof NatureEffects!=='undefined'&&typeof wxData!=='undefined'&&wxData){const sun=NatureEffects.solarPosition(Date.now(),wxData.lat,wxData.lon);if(sun)night=sun.elevation<0;}
  const uid='weather-'+(studioWeatherSculpture.serial=(studioWeatherSculpture.serial||0)+1);
  const visibleSun=['clear','cloudy'].includes(type)&&c!==3;
  const sun=night?`<path d="M88 25a28 28 0 1 0 25 41 29 29 0 0 1-25-41Z" fill="url(#${uid}-moon)"/><circle cx="78" cy="60" r="3" fill="#b4cbd6" opacity=".4"/>`:`<circle cx="87" cy="53" r="49" fill="url(#${uid}-halo)"/><g stroke="#ffd47c" stroke-width="1.2" opacity=".55">${Array.from({length:12},(_,i)=>`<path d="M87 12v-7" transform="rotate(${i*30} 87 53)"/>`).join('')}</g><circle cx="87" cy="53" r="24" fill="url(#${uid}-sun)"/>`;
  const cloud=type!=='clear'?`<g filter="url(#${uid}-shadow)"><path d="M39 96C18 96 16 68 37 64 35 37 76 30 86 57 106 48 127 61 122 79 141 91 125 106 109 105H42Z" fill="url(#${uid}-cloud)"/><path d="M38 66c-14 3-18 20-6 26M45 58c2-19 28-24 36-6M94 61c13-2 23 5 22 16" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></g>`:'';
  const precipitation=type==='storm'?'<path d="m81 91-15 25h14l-7 24 28-32H86l10-17Z" fill="#ffe3a2"/>':type==='rain'?'<g stroke="#94d7ff" stroke-width="3" stroke-linecap="round"><path d="m48 115-5 11m31-11-5 11m31-11-5 11"/></g>':type==='snow'?'<g fill="#e5f6ff"><circle cx="45" cy="119" r="3"/><circle cx="74" cy="128" r="3"/><circle cx="103" cy="117" r="3"/></g>':type==='fog'?'<path d="M25 112h88m-78 10h88" stroke="#a5bdc9" stroke-width="3" stroke-linecap="round"/>':'';
  return `<span class="sky-sculpture sky-${type}${night?' sky-night':''}${c===3?' sky-overcast':''}" aria-hidden="true"><svg class="weather-object" viewBox="0 0 150 150" fill="none"><defs><radialGradient id="${uid}-halo"><stop stop-color="#ffda7d" stop-opacity=".6"/><stop offset=".48" stop-color="#ffc45c" stop-opacity=".18"/><stop offset="1" stop-color="#ffc45c" stop-opacity="0"/></radialGradient><radialGradient id="${uid}-sun"><stop stop-color="#fffde6"/><stop offset=".8" stop-color="#ffe9a1"/><stop offset="1" stop-color="#ffd475"/></radialGradient><linearGradient id="${uid}-moon" x2="1" y2="1"><stop stop-color="#f5fcff"/><stop offset="1" stop-color="#a5c3d5"/></linearGradient><linearGradient id="${uid}-cloud" x2="0" y2="1"><stop stop-color="${night?'#e4edf6':'#ffffff'}"/><stop offset=".5" stop-color="${type==='storm'?'#9eafc0':'#e5edf2'}"/><stop offset="1" stop-color="${type==='storm'?'#596d85':'#8ba5b9'}"/></linearGradient><filter id="${uid}-shadow" x="-25%" y="-35%" width="150%" height="180%"><feDropShadow dx="0" dy="6" stdDeviation="4" flood-color="#071b2e" flood-opacity=".35"/></filter></defs>${visibleSun?sun:''}${cloud}${precipitation}</svg></span>`;
}
function studioWeatherIcon(code,size=34){
  const c=code===null||code===undefined?NaN:Number(code);
  const name=c===0?'sun':c<=3?'cloud':c>=95?'storm':[71,73,75,77,85,86].includes(c)?'snow':c>=51?'rain':[45,48].includes(c)?'fog':'cloud';
  return studioIcon(name,size);
}
function studioShiftLabel(s){
  return lang==='zh'?({早:'早班',中:'中班',晚:'晚班',休:'休假'}[s]||'未排班'):({早:'Pagi',中:'Siang',晚:'Malam',休:'Libur'}[s]||'Belum ada');
}
function studioShiftTime(rule){
  if(!rule||!rule.isWork)return{start:'—',end:'—',range:''};
  const start=formatShiftOffset(rule,0),end=formatShiftOffset(rule,rule.shiftHours*60);
  return{start,end,range:`${start}–${end}`};
}
function uiHeaderHtml(){
  const WK=t('wk'),dw=new Date(TY,TM-1,TD).getDay();
  const date=lang==='zh'?`${TM}月${TD}日 · 週${WK[dw]}`:`${WK[dw]} · ${TD}/${TM}/${TY}`;
  return `<header class="app-header"><button class="brand-lockup" data-a="tabToday" aria-label="${lang==='zh'?'回到今天':'Kembali ke hari ini'}"><span class="brand-mark">${uiIcon('today',24)}</span><span class="brand-copy"><span class="brand-eyebrow">MY SHIFT · DAILY LIFE</span><strong>${t('app')}</strong><span>${date}</span></span></button><div class="header-actions"><button class="icon-button appearance-toggle" onclick="MyShiftAppearance.cycle()" aria-label="${lang==='zh'?'切換日夜外觀':'Ganti tampilan'}">${studioIcon('sun',18)}</button><button class="icon-button header-language" data-a="lang" aria-label="${lang==='zh'?'切換為印尼文':'Ganti ke bahasa Mandarin'}">${lang==='zh'?'中 / ID':'ID / 中'}</button><button class="icon-button" data-a="tabMore" aria-label="${lang==='zh'?'功能與設定':'Fitur dan pengaturan'}">${uiIcon('settings',21)}</button></div></header>`;
}
function uiTodayHeroHtml(){
  const zh=lang==='zh',timeline=experienceShiftTimeline(),row=timeline.row,s=row?row.shift:gs(TY,TM,TD),rule=row?row.rule:getShiftWorkRule(TY,TM,TD),time=studioShiftTime(rule),progress=timeline.progress;
  let lead=zh?'今天的節奏':'Ritme hari ini',value=zh?'尚未排班':'Belum ada shift',phase=zh?'設定輪班後顯示':'Atur jadwal Anda';
  if(timeline.phase==='off'&&s==='休'){const run=experienceRestRun(TY,TM,TD);lead=zh?'把時間留給自己':'Waktu untuk diri sendiri';value=zh?'今天休息':'Hari libur';phase=run?(zh?`接下來連休 ${run.count} 天`:`Libur ${run.count} hari mulai hari ini`):(zh?'今日不需出勤':'Tidak perlu bekerja hari ini')}
  else if(timeline.phase==='upcoming'){lead=zh?'距離上班':'Mulai dalam';value=uiFormatDuration(timeline.remaining);phase=zh?'準備迎接下一班':'Bersiap untuk shift'}
  else if(timeline.phase==='running'){lead=zh?'距離排定下班':'Selesai terjadwal dalam';value=uiFormatDuration(timeline.remaining);phase=timeline.previous?(zh?'昨日夜班 · 跨日延續':'Shift kemarin · lewat tengah malam'):timeline.stage==='overtime'?(zh?'排定加班時段':'Waktu lembur terjadwal'):(zh?'班次進行中':'Shift berlangsung')}
  else if(timeline.phase==='finished'){lead=zh?'辛苦了，今天':'Terima kasih, hari ini';value=zh?'班次已完成':'Shift selesai';phase=zh?'今日排定班次完成':'Jadwal hari ini selesai'}
  const rest=experienceRestRun(TY,TM,TD),nextOff=rest&&rest.offset>0?(zh?`${rest.offset} 天後休假`:`Libur dalam ${rest.offset} hari`):s==='休'?(zh?'好好休息':'Selamat beristirahat'):(zh?'依目前輪班設定':'Sesuai pengaturan shift');
  const y=row?row.y:TY,m=row?row.m:TM,d=row?row.d:TD,key=ek(y,m,d),day=calendarDayInfo(y,m,d),own=day.events.filter(e=>e.own||e.id==='annualL'||e.id==='typhoon');
  const taskText=day.events.length?(zh?`${day.events.length} 項事項`:`${day.events.length} agenda`):day.leaveCount>0?(zh?`${day.leaveCount} 人請假`:`${day.leaveCount} cuti`):(zh?'今日行程':'Agenda hari ini');
  const displayValue=zh?value.replace(/(\d+)(小時|分)/g,'<span class="time-part">$1<small>$2</small></span>'):value;
  const regular=(rule.regularMinutes??Math.min(8,rule.shiftHours)*60)/60,ot=(rule.overtimeMinutes??Math.max(0,rule.shiftHours-8)*60)/60;
  return `<section class="today-hero shift-${uiShiftClass(s)}" data-depth aria-label="${zh?'今日班次':'Shift hari ini'}"><div class="hero-topline"><span class="hero-shift-tag"><i></i>${s==='休'?(zh?'輪班休假':'Libur shift'):studioShiftLabel(s)}</span><span class="hero-phase">${phase}</span></div><div class="hero-main"><div class="hero-countdown"><span>${lead}</span><h1>${displayValue}</h1><small class="hero-date-context">${m}/${d} ${zh?'班表歸屬日':'Tanggal jadwal'}</small></div><div class="shift-dial" style="--progress:${Math.round(progress)}" aria-hidden="true"><i class="dial-halo"></i><div class="dial-case"><div class="dial-ring"><div class="dial-face">${studioIcon(s==='休'?'vacation':s==='晚'?'moon':'sun',24)}<b>${rule.isWork?Math.round(progress)+'<small>%</small>':s==='休'?'OFF':'—'}</b><span>${rule.isWork?(zh?'排定時間進度':'Waktu terjadwal'):(zh?'今日狀態':'Hari ini')}</span></div></div></div><i class="dial-shadow"></i></div></div>${uiDayLeaveCountHtml(day)}${own.length?`<div class="hero-own-leaves">${own.map(e=>`<span>${esc(e.label)}</span>`).join('')}</div>`:''}${rule.isWork?`<div class="hero-timeline"><div class="hero-time-labels"><span>${time.start}</span><span>${zh?'班次進度':'Progres'} ${Math.round(progress)}%</span><span>${time.end}</span></div><div class="hero-track" style="--regular-pct:${regular/rule.shiftHours*100}%" role="progressbar" aria-label="${zh?'排定班次進度':'Progres jadwal'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}"><span style="width:${progress.toFixed(1)}%"></span><i class="hero-regular-stop"></i></div><div class="hero-work-segments"><span>${zh?'正常班制':'Jam normal'} ${regular}h</span>${ot?`<span>${zh?'排定加班':'Lembur terjadwal'} ${ot}h</span>`:''}</div></div>`:`<p class="hero-rest-note">${zh?'點選日期，可查看行程與請假紀錄。':'Pilih tanggal untuk melihat agenda dan cuti.'}</p>`}<div class="hero-footer"><span>${studioIcon('vacation',16)}${nextOff}</span><button data-a="openDate" data-y="${y}" data-m="${m}" data-d="${d}">${studioIcon('event',16)}${taskText}${uiIcon('chevron',14)}</button></div></section>`;
}
function uiWeekStripHtml(){
  const WK=t('wk'),zh=lang==='zh';let items='';
  for(let i=0;i<7;i++){
    const dt=new Date(TY,TM-1,TD+i),y=dt.getFullYear(),m=dt.getMonth()+1,d=dt.getDate(),day=calendarDayInfo(y,m,d),s=day.shift,own=day.events.find(e=>e.own||e.id==='annualL'),weekend=dt.getDay()===0||dt.getDay()===6;
    const text=[`${y}/${m}/${d}`,studioShiftLabel(s),day.holiday,...day.events.map(e=>e.label),calendarLeaveLabel(day)].filter(Boolean).join(', ');
    items+=`<button class="schedule-day shift-${uiShiftClass(s)}${i===0?' current':''}${weekend?' is-weekend':''}${isTWOff(y,m,d)?' is-holiday':''}" data-a="openDate" data-y="${y}" data-m="${m}" data-d="${d}" aria-current="${i===0?'date':'false'}" aria-label="${esc(text)}"><span class="schedule-week">${i===0?(zh?'今天':'Kini'):WK[dt.getDay()]}</span><strong class="schedule-date">${d}</strong><span class="schedule-shift">${s==='休'?(zh?'輪班休':'Libur shift'):uiShiftShort(s)}</span><span class="week-day-tags">${day.holiday?`<span class="week-holiday">${esc(day.holiday)}</span>`:''}${own?`<span class="week-own-leave">${esc(own.short)}</span>`:day.events.length?`<span class="week-event-count">${day.events.length} ${zh?'事項':'agenda'}</span>`:''}</span>${uiDayLeaveCountHtml(day,'week')}</button>`;
  }
  return `<section class="week-overview"><div class="section-kicker"><h2>${zh?'接下來 7 天':'7 hari ke depan'}</h2><button data-a="tabCalendar">${zh?'完整班表':'Kalender'}${uiIcon('arrow',16)}</button></div><div class="schedule-strip">${items}</div></section>`;
}
function uiWeatherPreviewHtml(){
  if(!wxData)return `<button class="insight-row insight-weather" data-a="tabWeather"><span class="insight-icon weather">${studioIcon('cloud',22)}</span><span class="insight-copy"><small>${lang==='zh'?'目前天氣':'Cuaca sekarang'}</small><strong>${_wxLoading?(lang==='zh'?'正在取得天氣':'Memuat cuaca'):(lang==='zh'?'查看天氣與位置':'Lihat cuaca dan lokasi')}</strong></span>${uiIcon('chevron',18)}</button>`;
  const d=wxData,now=_wxCurrentView(d),desc=(lang==='zh'?WXZ:WXD)[now.code]||'',updated=_wxTimeLabel(now.sourceTime||d.sourceTime||d.updatedAt);
  return `<button class="insight-row insight-weather" data-a="tabWeather"><span class="insight-icon weather">${studioWeatherSculpture(now.code)}</span><span class="insight-copy"><small>${_wxStale()?(lang==='zh'?'上次天氣':'Cuaca tersimpan'):(now.statusLabel||(lang==='zh'?'目前模式預報':'Prakiraan saat ini'))}</small><strong>${now.temp??d.temp}° <em>${esc(desc)}</em></strong>${now.note?`<small>${esc(now.note)}</small>`:''}</span><span class="insight-meta">${esc(now.sourceLabel)}<b>${updated}</b></span>${uiIcon('chevron',18)}</button>`;
}
function salaryForecastTitle(est){
  if(est.dataPending)return lang==='zh'?'請假資料同步中':'Menyinkronkan cuti';
  if(est.missingComponents)return lang==='zh'?'已算項目小計 · 尚有缺項':'Subtotal · belum lengkap';
  if(est.incomplete)return lang==='zh'?'自動預估 · 含待核對項目':'Estimasi otomatis · belum cocok';
  return lang==='zh'?'自動預估實領':'Estimasi bersih otomatis';
}
function uiPayPreviewHtml(y,m){
  const pv=latestClosedSalaryMonth();y=pv.y;m=pv.m;
  const est=calcSalaryEst(y,m),pp=calcPayPeriod(y,m);if(!pp)return'';
  const actual=est&&est.hasSlip&&!est.liveForecast?est.official:null;
  const value=actual?studioMoney(actual.net):(est?(est.dataPending?'—':studioMoney(est.net)):`${pp.tH}h`);
  const title=actual?(lang==='zh'?'公司實領':'Gaji bersih'):est?salaryForecastTitle(est):(lang==='zh'?'設定自動計薪':'Atur hitungan otomatis');
  return `<button class="insight-row insight-pay" data-a="tabPay"><span class="insight-icon pay">${studioIcon('money',23)}</span><span class="insight-copy"><small>${m} 月 · ${title}</small><strong>${value}</strong></span><span class="insight-meta">${actual?(lang==='zh'?'薪資條記錄':'Slip tersimpan'):(lang==='zh'?'班表自動計算':'Hitungan jadwal')}</span>${uiIcon('chevron',18)}</button>`;
}
function studioMoney(n){return '$'+Math.round(Number(n)||0).toLocaleString()}
function studioSalaryRows(est){
  const labels=salaryFieldLabels(),isSlip=!!est.isSlip,keys=isSlip?Payroll.incomeKeys.concat(Payroll.deductionKeys):['baseSum','proposal','otherIncome','otPay','holidayPay','nightPay','disasterPay','disasterPaid','fixedDed','leaveDed','disasterDed','laborPensionSelf'];
  return keys.filter(k=>isSlip||est[k]||k==='baseSum'||k==='fixedDed'||(k==='nightPay'&&est.missingComponents)).map(k=>{
    if(k==='disasterPaid')return `<div class="salary-detail-row info"><span>${lang==='zh'?`🌀 天災假照給 ${est.disasterH}h（本薪 ${Math.min(8,est.disasterH)}h${est.disasterPaidOtH?`＋加班 ${est.disasterPaidOtH}h`:''}，已含於上列）`:`🌀 Cuti bencana ${est.disasterH}h dibayar (sudah termasuk di atas)`}</span><strong>${lang==='zh'?'含 ':'± '}${studioMoney(est[k])}</strong></div>`;
    const deduction=Payroll.deductionKeys.includes(k)||k==='disasterDed';
    let basis='';
    if(!isSlip){
      if(k==='otPay'&&Number.isFinite(est.fullShiftUnit))basis=lang==='zh'?`完整 4 小時班每班 $${est.fullShiftUnit.toFixed(2)} · 依歷月推估`:`Blok 4 jam $${est.fullShiftUnit.toFixed(2)} · estimasi dari riwayat`;
      if(k==='nightPay'&&est.nightCalibration)basis=lang==='zh'?`依 ${est.nightCalibration.sourceMonth} 薪資單估算`:`Estimasi dari slip ${est.nightCalibration.sourceMonth}`;
      if(k==='fixedDed'&&est.healthInsSourceMonth)basis=lang==='zh'?`健保沿用 ${est.healthInsSourceMonth} 的 ${studioMoney(est.healthIns)}`:`Asuransi kesehatan ${studioMoney(est.healthIns)} dari ${est.healthInsSourceMonth}`;
    }
    return `<div class="salary-detail-row ${deduction?'deduction':'income'}"><span>${labels[k]}${basis?'<br><small>'+esc(basis)+'</small>':''}</span><strong>${k==='nightPay'&&est.missingComponents&&!(est[k]>0)?(lang==='zh'?'待計算':'Belum dihitung'):(deduction?'−':'')+studioMoney(est[k])}</strong></div>`;
  }).join('');
}
function salaryReconciliationHtml(est){
  const check=est.reconciliation;if(!check)return'';
  if(est.dataPending)return `<p class="payroll-help">${salaryNoteText('leaveNotReady')}</p>`;
  const isZh=lang==='zh',labels=salaryFieldLabels(),hasTarget=check.rows.some(r=>r.actual!==null)||Object.values(check.deltas).some(x=>x!==null);
  if(!hasTarget)return '';
  const hr=est.hrAttendance;
  const hrRows=Array.isArray(hr?.overtimeHourRows)?hr.overtimeHourRows.map(Payroll.number):[];
  const showHr=hrRows.length>0&&!hrRows.includes(null)&&Payroll.number(hr.expiredCompPaidH)!==null;
  const hrText=showHr?(isZh?
    `HR 加班時數為 ${hrRows.join(' ＋ ')} 小時，屆期未休補折發工資 ${Number(hr.expiredCompPaidH)} 小時列作核對。加班費依逐日班表計入一次。`:
    `Rincian jam lembur HR: ${hrRows.join(' + ')} jam. Pencairan sisa cuti pengganti: ${Number(hr.expiredCompPaidH)} jam untuk dicocokkan. Lembur dihitung sekali dari jadwal harian.`):'';
  const companyDetail=est.liveForecast&&check.valid?
    `<details class="salary-breakdown"><summary>${isZh?'公司薪資單明細':'Rincian slip perusahaan'}</summary>${studioSalaryRows({...check.data,isSlip:true})}</details>`:'';
  const delta=n=>n===null?'—':n===0?'':(n>0?'+':'−')+studioMoney(Math.abs(n));
  return `<section class="payroll-reconciliation">${hrText?'<p>'+hrText+'</p>':''}<div class="payroll-reconciliation-title"><h3>${isZh?'估算與薪資條核對':'Estimasi vs slip'}</h3><span class="source-badge">${est.nightCalibration?(isZh?'校準估算':'Estimasi terkalibrasi'):check.matched?(isZh?'分項一致':'Cocok'):(isZh?'待核對':'Periksa')}</span></div><p>${isZh?'差額＝估算 − 公司；應扣的負差額表示少扣。':'Selisih = estimasi − slip. Selisih potongan negatif berarti potongan kurang.'}</p>${(()=>{const s=check.data||{},g=Payroll.number(s.generalH),sw=Payroll.number(s.weekdayH),ew=Payroll.number(est.weekdayH);
      if(!(g>0)||sw===null||ew===null||ew-sw<g-1e-3)return'';
      return `<p class="payroll-help payroll-action">${isZh?`公司列「一般加班 ${g}h」＝排定加班沒做、不給加班費；App 仍算平日加班 ${ew}h（公司 ${sw}h）。請在沒加班那天的日期彈窗把加班改成實際時數，差額會自動消失。`:`Slip mencatat lembur umum ${g} jam tidak dikerjakan; ubah jam lembur pada hari itu.`}</p>`;})()}<div class="payroll-net-compare"><span>${isZh?'班表估算實領':'Estimasi bersih'}<strong>${studioMoney(est.net)}</strong></span><span>${isZh?'與公司差額':'Selisih bersih'}<strong>${delta(check.deltas.net)}</strong></span></div><table><caption>${isZh?'薪資逐項對照':'Perbandingan komponen'}</caption><thead><tr><th scope="col">${isZh?'項目 / 差額':'Item / selisih'}</th><th scope="col">${isZh?'估算':'Estimasi'}</th><th scope="col">${isZh?'公司':'Slip'}</th></tr></thead><tbody>${check.rows.map(r=>`<tr><th scope="row">${labels[r.key]}<small class="${r.delta?'payroll-difference':''}">${delta(r.delta)}</small></th><td>${r.estimate===null?'—':studioMoney(r.estimate)}</td><td>${r.actual===null?'—':studioMoney(r.actual)}</td></tr>`).join('')}${Payroll.totalKeys.map(k=>`<tr class="payroll-total"><th scope="row">${labels[k]}<small>${delta(check.deltas[k])}</small></th><td>${studioMoney(est[k])}</td><td>${check.data[k]===null?'—':studioMoney(check.data[k])}</td></tr>`).join('')}</tbody></table>${companyDetail}${check.hourMismatches&&check.hourMismatches.length?`<p class="payroll-callout">${isZh?'公司與班表時數不符：':'Jam berbeda dari slip: '}${check.hourMismatches.map(k=>labels[k]).join('、')}</p>`:''}${!check.valid?`<p class="payroll-callout">${check.errors.length?esc(check.errors.join('；')):(isZh?'薪資條欄位尚未填齊；不會標示為已核對。':'Slip belum lengkap.')}</p>`:''}</section>`;
}
function salaryDailyAuditHtml(est){
  if(!est.days)return'';const isZh=lang==='zh';
  return `<details class="salary-breakdown"><summary><span>${isZh?'逐日計算依據':'Dasar per hari'}</span>${uiIcon('chevron',18)}</summary><p class="payroll-help">${isZh?'出勤＝班表工時減請假及未加班時段；未登入或缺少紀錄時仍屬推算。':'Jam kerja dihitung dari jadwal dikurangi cuti dan lembur yang tidak dikerjakan.'}</p>${est.days.filter(d=>d.worked||d.sickOrLeaveH||d.shift==='晚').map(d=>`<div class="payroll-audit-row"><strong>${d.key.slice(5).replace('-','/')} · ${esc(d.shift||'—')}</strong><span>${({work:isZh?'平日':'Biasa',rest:isZh?'休息日':'Istirahat',holiday:isZh?'國定休假日':'Libur'})[d.kind]} · ${d.worked}h</span><small>${isZh?'加班':'Lembur'} ${d.normalOT+d.holidayH}h${d.normalOT>0&&Number.isFinite(d.ordinaryPay)?' · $'+d.ordinaryPay.toFixed(2):''} · ${isZh?'夜點':'Malam'} ${d.nightUnknown?(isZh?'時段待核對':'Waktu perlu diperiksa'):Math.round(d.nightUnits*100)/100}${d.nightBasis==='hour'?'h':(isZh?' 班':' shift')} · ${isZh?(d.nightSource==='payslip-calibrated'?'校準估算單價':'夜點單價'):'Tarif malam'} $${Number((d.nightRate||0).toFixed(4))} · ${isZh?'金額':'Jumlah'} $${(d.nightAmount||0).toFixed(2)}<br>${isZh?'病假扣薪':'Sakit'} ${d.daySickH||0}h · ${isZh?'當日時薪':'Tarif hari ini'} $${(d.dayOtHourly||0).toFixed(2)}${d.disasterHours?` · ${isZh?'天災假':'Cuti bencana'} ${d.disasterHours}h${d.disasterAuto?(isZh?'（公告）':'（otomatis）'):''}`:''}${d.disasterWorked?` · ${isZh?'停班日出勤':'Kerja saat libur bencana'}`:''}${d.legacyWageH?` · ${isZh?'依舊紀錄時數':'Jam dari catatan lama'}`:''}</small></div>`).join('')}</details>`;
}
function uiSalaryDashboardHtml(y,m){
  const isZh=lang==='zh',pp=calcPayPeriod(y,m);if(!pp||!rot())return'';
  const payMY=m===12?{y:y+1,m:1}:{y,m:m+1};
  const pay5=getPayDay(payMY.y,payMY.m,5),pay20=getPayDay(payMY.y,payMY.m,20);
  const label=isZh?`${y} 年 ${m} 月`:`${String(m).padStart(2,'0')} / ${y}`;
  const period=`${salaryDateLabel(pp.sd)} – ${salaryDateLabel(pp.ed)}`;
  const head=`<div class="salary-dashboard-head"><div class="period-navigation"><button class="icon-action previous" data-a="payPrev" aria-label="${isZh?'上個薪資月':'Bulan gaji sebelumnya'}">${uiIcon('chevron',18)}</button><h2>${label}</h2><button class="icon-action" data-a="payNext" aria-label="${isZh?'下個薪資月':'Bulan gaji berikutnya'}">${uiIcon('chevron',18)}</button></div><div class="period-caption"><span>${period}</span><button class="text-action" data-a="payLatest">${isZh?'最近已結算':'Terbaru'}</button></div><button class="pay-current-action" data-a="payCurrent">${uiIcon('clock',15)}${isZh?'本期試算 · 請假後自動更新':'Periode aktif · otomatis setelah cuti'}${uiIcon('chevron',14)}</button></div>`;
  const est=calcSalaryEst(y,m);
  if(!est)return `<section class="salary-dashboard salary-empty">${head}<div class="salary-empty-copy">${studioIcon('money',34)}<h3>${isZh?'先設定，再掌握薪資':'Atur data gaji Anda'}</h3><p>${isZh?'填入固定應領、扣款與加班規則，即可查看預估實領。':'Masukkan data tetap untuk estimasi.'}</p><button class="salary-primary-action" data-a="salOpen">${isZh?'設定薪資資料':'Atur data gaji'}${uiIcon('arrow',17)}</button></div></section>`;
  const actual=est.hasSlip&&!est.liveForecast?est.official:null,display=actual||est;
  if(est.dataPending&&!actual)return `<section class="salary-dashboard">${head}<div class="payroll-auto-badge">${isZh?'薪資紀錄 · 自動核算':'Catatan gaji · hitungan otomatis'}</div><div class="salary-hero payroll-incomplete"><span>${salaryForecastTitle(est)}</span><p>${salaryNoteText('leaveNotReady')}</p><button class="soft-btn" data-a="salRefresh">${isZh?'重新同步':'Sinkronkan lagi'}</button></div></section>`;
  const gross=Math.max(1,display.income),netPct=Math.max(0,Math.min(100,display.net/gross*100)),dedPct=100-netPct;
  const notes=(est.notes||[]).map(k=>`<li>${salaryNoteText(k)}</li>`).join('');
  const moneyTitle=actual?(isZh?'公司實領 · 既有薪資條':'Gaji bersih · slip tersimpan'):salaryForecastTitle(est);
  const meta=actual?(isZh?'自動讀取你已提供的薪資條；下方另外顯示班表計算與差額。':'Slip tersimpan dimuat otomatis; estimasi jadwal ditampilkan terpisah.') : est.missingComponents?(isZh?'缺少項目未當作 0 元結清，這不是完整實領。':'Komponen yang belum diketahui tidak dianggap nol.'):
    (isZh?'班表 × 公司規則 · 修改出勤後自動重算':'Jadwal × aturan · diperbarui otomatis');
  const metrics=est.dataPending?'':`<div class="salary-metrics"><div><strong>${est.workedDays===undefined?pp.wd:est.workedDays}<small>${isZh?'天':'hri'}</small></strong><span>${isZh?'扣假後出勤':'Kerja setelah cuti'}</span></div><div><strong>${Math.round((est.workedHours===undefined?pp.tH:est.workedHours)*100)/100}<small>h</small></strong><span>${isZh?'扣假後工時':'Jam setelah cuti'}</span></div><div><strong>${est.otH}<small>h</small></strong><span>${isZh?'估算加班':'Estimasi lembur'}</span></div></div>`;
  const disasterMeta=!actual&&(est.disasterH>0||est.disasterWorkedH>0)?`<div class="salary-leave-meta salary-disaster-meta"><b>🌀 ${isZh?'天災假':'Bencana'}</b>${est.disasterH>0?`<span>${isZh?'停班未出勤':'Libur'} ${est.disasterAbsentH||est.disasterH}h${est.disasterAutoCount?(isZh?' · 自動公告':' · otomatis'):''}</span>`:''}${est.disasterWorkedH>0?`<span>${isZh?'停班日出勤':'Tetap masuk'} ${est.disasterWorkedH}h</span>`:''}${est.disasterOtCut>0?`<span>${isZh?'不計加班':'Lembur dipotong'} ${est.disasterOtCut}h</span>`:''}</div>`:'';
  const companyHours=actual?`<div class="salary-leave-meta"><b>${isZh?'公司時數':'Jam slip'}</b>${[['weekdayH','平日','Biasa'],['holidayH','假日','Libur'],['sickH','病假','Sakit'],['disasterH','天災假','Bencana']].filter(([k])=>Payroll.number(actual[k])!==null).map(([k,zh,id])=>`<span>${isZh?zh:id} ${actual[k]}h</span>`).join('')}</div>`:'';
  const salaryRows=actual?studioSalaryRows(Object.assign({isSlip:true},actual)):studioSalaryRows(est);
  return `<section class="salary-dashboard">${head}<div class="payroll-auto-badge">${isZh?'薪資紀錄 · 自動核算':'Catatan gaji · hitungan otomatis'}</div><div data-depth class="salary-hero${est.incomplete?' payroll-incomplete':''}"><div class="salary-hero-label"><span>${moneyTitle}</span><span class="salary-hero-seal" aria-hidden="true">${studioIcon(actual?'shield':'money',23)}</span></div><strong class="salary-net">${studioMoney(display.net)}</strong><p>${meta}</p></div><div class="salary-flow"><div class="salary-flow-label"><span>${isZh?'應領':'Pendapatan'}<b>${studioMoney(display.income)}</b></span><span>${isZh?'應扣':'Potongan'}<b>${studioMoney(display.deduction)}</b></span></div><div class="salary-flow-track" aria-hidden="true"><i style="width:${netPct}%"></i><b style="width:${dedPct}%"></b></div></div>${metrics}${disasterMeta}${companyHours}<div class="pay-calendar-row"><div>${studioIcon('money',20)}<span><small>${isZh?'發薪日':'Tanggal gaji'}</small><strong>${actual&&actual.payDate?esc(actual.payDate.slice(5).replace('-',' / ')):payMY.m+' / '+pay5}</strong></span></div><div>${studioIcon('award',20)}<span><small>${isZh?'績效獎金':'Bonus kinerja'}</small><strong>${payMY.m}<em> / </em>${pay20}</strong></span></div></div><details class="salary-breakdown" open><summary><span>${studioIcon('trend',18)}${actual?(isZh?'公司薪資明細':'Rincian slip'):(isZh?'估算明細':'Rincian estimasi')}</span>${uiIcon('chevron',18)}</summary><div class="salary-detail-list">${salaryRows}</div></details>${notes?`<aside class="payroll-callout"><strong>${isZh?'估算仍有待確認項目':'Estimasi perlu diperiksa'}</strong><ul>${notes}</ul><button class="text-action" data-a="salOpen">${isZh?'查看計算依據':'Lihat dasar perhitungan'}</button></aside>`:''}${salaryNightCalibrationHtml(est)}${salaryReconciliationHtml(est)?`<details class="salary-breakdown" open><summary>${isZh?'班表自動計算與公司差額':'Estimasi otomatis vs slip'}</summary>${salaryReconciliationHtml(est)}</details>`:''}<details class="salary-breakdown"><summary><span>${isZh?'估算公式與時數':'Rumus estimasi'}</span>${uiIcon('chevron',18)}</summary><div class="salary-detail-meta"><span>${isZh?'固定時薪':'Per jam'} $${est.hourly.toFixed(2)}</span><span>${isZh?'加班基數時薪':'Basis lembur'} $${est.otHourly.toFixed(2)}</span><span>${isZh?'請假基數時薪':'Basis cuti'} $${est.leaveHourly.toFixed(2)}</span></div><p class="payroll-help">${isZh?`病假合計 ${est.sickPayH||0}h，依每天生效的薪資與扣薪率加總＝${studioMoney(est.sickDed)}。平日加班前段 ${est.totalFront||0}h、後段 ${est.totalBack||0}h。夜點依逐日${est.nightMode==='hour'?'夜間出勤時段':'出勤班次'}與當日單價加總＝${studioMoney(est.nightPay)}；逐日明細顯示時數、單價及取整前金額。免稅與應稅不按比例推算。`:`Sakit tercatat ${est.sickH||0}h / dihitung ${est.sickPayH||0}h. Lembur tingkat 1: ${est.totalFront||0}h; tingkat 2: ${est.totalBack||0}h.`}</p></details>${salaryDailyAuditHtml(est)}${salaryHistoryHtml()}<p class="salary-disclaimer">${studioIcon('info',16)}<span>${isZh?'依班表與已記錄的獎金自動試算；未登記的浮動獎金不在此金額內。':'Dihitung dari jadwal dan bonus tercatat; bonus yang belum tercatat tidak termasuk.'}</span></p></section>`;
}
function uiPrecipChartHtml(d){
  if(!d||!Array.isArray(d.hTime)||!Array.isArray(d.hPrec))return'';
  let start=_wxHourIndex();if(start<0)start=0;const pts=[];
  for(let i=start;i<d.hTime.length&&new Date(d.hTime[i]).getTime()<Date.now()+12*3600000&&pts.length<12;i++){
    const p=_normalPop(d.hPrec[i]);if(p===null)continue;
    pts.push({p,hour:String(d.hTime[i]).slice(11,13),src:_popSourceAt(d,i)});
  }
  if(pts.length<3)return'';
  const W=320,H=100,padX=12,base=74,barW=14,gap=(W-padX*2-barW*pts.length)/Math.max(1,pts.length-1),max=Math.max(...pts.map(x=>x.p));
  const bars=pts.map((x,i)=>{const h=Math.max(1,x.p/100*58),px=padX+i*(barW+gap),y=base-h,hot=x.p>=70?' high':x.p>=40?' mid':'';return `<g class="precip-bar${hot}"><rect x="${px.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="3"/><text x="${(px+barW/2).toFixed(1)}" y="96" text-anchor="middle">${i===0||i===Math.floor(pts.length/2)||i===pts.length-1?x.hour+':00':''}</text></g>`}).join('');
  const source=pts.some(x=>x.src==='cwa')?(lang==='zh'?'CWA 區間預報':'Interval CWA'):(lang==='zh'?'模式預報':'Model');
  const values=pts.map(x=>`${x.hour}:00 ${x.p}%`).join('、');
  return `<section class="precip-visual"><div class="precip-head"><div><h3>${lang==='zh'?'未來 12 小時降雨機率':'Hujan 12 jam'}</h3><p>${lang==='zh'?'最高':'Maks.'} <strong>${max}<small>%</small></strong></p></div><span class="source-badge">${source}</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${lang==='zh'?'降雨機率':'Kemungkinan hujan'}：${values}"><line x1="12" y1="16" x2="308" y2="16" class="precip-guide"/><line x1="12" y1="45" x2="308" y2="45" class="precip-guide"/><line x1="12" y1="74" x2="308" y2="74"/>${bars}</svg></section>`;
}
function rainObsHtml(){
  const m=_rainObsMeta();if(!m)return'';
  const isZh=lang==='zh',ro=m.ro,station=esc(ro.stationName||'雨量站'),town=esc([ro.countyName,ro.townName].filter(Boolean).join('')),dist=m.hasDistance?`${m.distanceKm.toFixed(m.distanceKm<10?1:0)}km`:'',obs=ro.obsTime?`${isZh?'觀測':'Obs'} ${esc(_fmtTimeShort(ro.obsTime))}`:'';
  let state='remote',trust=isZh?'測站較遠，僅供參考':'Reference only';
  if(m.local){state=m.raining?'raining':'local';trust=isZh?(m.raining?'所在地正在下雨':'本地實測'):(m.raining?'Raining locally':'Local observation')}
  else if(m.nearby){state='nearby';trust=isZh?'鄰近測站參考':'Nearby reference'}
  else if(!m.fresh){state='stale';trust=isZh?`資料約 ${Number.isFinite(m.ageMin)?m.ageMin:'--'} 分鐘前`:'Observation is stale'}
  const icon=state==='raining'?'rain':'location';
  const values=[[isZh?'10 分鐘':'10m',m.r10],[isZh?'1 小時':'1h',m.r1],[isZh?'3 小時':'3h',m.r3],[isZh?'24 小時':'24h',m.r24]];
  return `<section class="rain-station rain-${state}"><div class="rain-station-head"><div class="rain-station-icon">${studioIcon(icon,19)}</div><div><strong>${isZh?'即時雨量站':'Live rain station'}</strong><span>${trust}</span></div><b>${m.local?(isZh?'本地實測':'Lokal'):(isZh?'測站參考':'Ref')}</b></div><div class="rain-station-place"><strong>${station}</strong>${town?`<span>${town}</span>`:''}</div><div class="rain-station-meta">${dist?`<span>${isZh?'距離':'Jarak'} ${dist}</span>`:''}<span>${obs}</span></div><div class="rain-metrics">${values.map(([label,value])=>`<div><span>${label}</span><strong>${_rainMm(value)}</strong><small>mm</small></div>`).join('')}</div></section>`;
}
function rainWarnHtml(){
  const _dbg=(typeof location!=='undefined'&&location.search.indexOf('raindbg=1')>=0);
  if(!wxData||_wxStale()||!wxData.hPrec||S.step!=='cal')return _dbg?_rainDbgBox('wxData/hPrec 未就緒或非月曆頁'):'';
  const sh=gs(TY,TM,TD);if(!sh||sh==='休')return _dbg?_rainDbgBox(`今天班別=${sh||'無'}，不顯示出勤雨具提醒`):'';
  const hrs=SHIFT_HR[sh];if(!hrs)return'';const ds=`${TY}-${String(TM).padStart(2,'0')}-${String(TD).padStart(2,'0')}`;let mx=0,mxSource='none';
  hrs.forEach(h=>{const i=wxData.hTime.indexOf(ds+'T'+String(h).padStart(2,'0')+':00');if(i>=0){const v=_normalPop(wxData.hPrec[i]);if(v!==null&&v>mx){mx=v;mxSource=_popSourceAt(wxData,i)}}});
  if(mx<40)return'';const sn=lang==='zh'?{早:'早班',中:'中班',晚:'晚班'}[sh]:{早:'Pagi',中:'Siang',晚:'Malam'}[sh],tr=`${String(hrs[0]).padStart(2,'0')}:00–${String(hrs[hrs.length-1]+1).padStart(2,'0')}:00`,src=_popSourceLabel(mxSource,lang==='zh');
  return `<section class="commute-alert ${mx>=70?'high':''}"><div class="commute-alert-icon">${studioIcon('rain',20)}</div><div><strong>${lang==='zh'?`${sn}出門帶雨具`:`${sn}: bawa payung`}</strong><span>${tr} · ${lang==='zh'?'最高降雨機率':'Kemungkinan hujan'} ${mx}% · ${src}</span></div></section>`;
}
function _wxTimeLabel(ts){
  return ts?new Date(ts).toLocaleString(lang==='zh'?'zh-TW':'id-ID',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'—';
}
function _wxStatusHtml(){
  const zh=lang==='zh',d=wxData,stale=_wxStale(),offline=navigator.onLine===false;
  const status=_wxLoading?(zh?'更新中…':'Memperbarui…'):
    offline?(zh?'離線・顯示上次資料':'Offline · data tersimpan'):
    _wxErrorCode?(zh?'更新未成功・稍後自動重試':'Pembaruan gagal · dicoba otomatis'):
    stale?(zh?'資料較舊・等候更新':'Data lama · menunggu pembaruan'):(zh?'開啟時每 5 分鐘更新':'Diperbarui setiap 5 menit saat terbuka');
  const place=d?.place?.display||(d?Number(d.lat).toFixed(3)+', '+Number(d.lon).toFixed(3):'');
  const mode=d?.locationSource==='manual'?(zh?'手選地點':'Lokasi pilihan'):d?.locationSource==='last-known'?(zh?'最後定位':'Lokasi terakhir'):(zh?'定位':'Lokasi');
  return `<div class="wx-live-status${stale||offline||_wxErrorCode?' is-stale':''}" role="status" aria-live="polite"><span><i></i>${status}</span><button type="button" data-a="wxR" ${_wxLoading?'disabled':''}>${uiIcon('refresh',14)} ${zh?'更新':'Perbarui'}</button></div><div class="wx-place-row"><span>${place?esc(mode+'：'+place):''}</span><button type="button" onclick="openWxLocation()">${zh?'選擇地點':'Pilih tempat'}</button></div>`;
}
function wxHtml(){
  const zh=lang==='zh';
  if(!wxData)return `<section class="weather-dashboard weather-unavailable" aria-busy="${_wxLoading}"><div class="weather-empty-icon">${_wxLoading?'<span class="weather-loader"></span>':studioIcon('cloud',30)}</div><strong>${_wxLoading?(zh?'正在取得天氣':'Memuat cuaca'):(zh?'暫時無法取得天氣':'Cuaca belum tersedia')}</strong><p>${_wxLoading?(zh?'正在取得所在地的最新預報。':'Mencari lokasi dan data cuaca gratis.'):_wxErrorText()}</p><div class="wx-empty-actions"><button type="button" data-a="wxR" ${_wxLoading?'disabled':''}>${uiIcon('refresh',16)} ${zh?'重新載入':'Muat ulang'}</button><button type="button" onclick="openWxLocation()">${zh?'選擇地點':'Pilih tempat'}</button></div></section>`;
  const d=wxData,now=_wxCurrentView(d),wk=t('wk'),desc=zh?WXZ:WXD,updated=_wxTimeLabel(now.sourceTime||d.sourceTime||d.updatedAt);
  const fc=d.days.map((f,i)=>{const dt=new Date(f.date+'T12:00:00'),dw=dt.getDay(),today=f.date===_nowHourKey().slice(0,10);return `<button class="forecast-day${today?' today':''}" aria-label="${f.date} ${esc(desc[f.code]||'')} ${f.lo}–${f.hi}°C" onclick="wxDetailShow=true;wxDetailDay=${i};render();event.stopPropagation()"><span>${today?(zh?'今天':'Hari ini'):wk[dw]}</span><i>${studioWeatherIcon(f.code,20)}</i><strong>${f.hi}°</strong><small>${f.lo}°</small></button>`}).join('');
  const sourceLink=d.provider==='met-no'?'https://www.met.no/en':'https://open-meteo.com/';
  return `<section class="weather-dashboard" aria-busy="${_wxLoading}"><button class="weather-current" data-depth onclick="showWxDetail()"><span class="weather-current-copy"><small>${_wxStale()?(zh?'上次天氣資料':'Cuaca tersimpan'):(now.statusLabel||(zh?'目前模式預報':'Prakiraan saat ini'))}</small><strong>${now.temp??d.temp}<span>°C</span></strong><em>${esc(desc[now.code]|| (zh?'天氣狀態待確認':'Condition unconfirmed'))}</em></span><span class="weather-current-icon">${studioWeatherSculpture(now.code)}</span>${now.note?`<small class="weather-current-note">${esc(now.note)}</small>`:''}<span class="weather-source"><b>${esc(now.sourceLabel)}</b><small>${zh?'溫度資料時間':'Temperature data'}<br>${updated}</small></span></button>${_wxStatusHtml()}${uiPrecipChartHtml(d)}${rainObsHtml()}<div class="forecast-heading"><h3>${zh?d.days.length+' 日預報':'Prakiraan '+d.days.length+' hari'}</h3><span>${zh?'點選查看逐時':'Ketuk untuk per jam'}</span></div><div class="forecast-strip">${fc}</div>${d.dayRangeEstimated?`<div class="wx-source-credit">${zh?'備援高低溫取自可用預報時段；較遠日期未提供的逐時欄位保持空白。':'Suhu min/maks dari jam prakiraan tersedia; jam tanpa data tetap kosong.'}</div>`:''}<div class="wx-source-credit"><a href="${sourceLink}" target="_blank" rel="noopener noreferrer">${esc(d.source||'Open-Meteo')}</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · ${zh?'模式預報；降雨機率與實況分開顯示':'Model forecast; rain probability and observations are separate'}</div><a class="radar-action" href="radar2.html">${studioIcon('shield',19)}<span><b>${zh?'即時雷達與降雨':'Radar & hujan langsung'}</b><small>${zh?'回波動畫 · 未來 4 小時雲流':'Animasi radar · arah awan 4 jam'}</small></span>${uiIcon('chevron',18)}</a></section>${tideHtml()}`;
}
function closeWxLocation(silent=false){_wxSearchVersion++;const el=document.getElementById('wx-location-dialog');if(el){el.remove();if(!silent)render()}}
function openWxLocation(){
  if(typeof MyShiftNavigation!=='undefined')MyShiftNavigation.beforeChange();
  closeWxLocation(true);const zh=lang==='zh',el=document.createElement('div');el.id='wx-location-dialog';el.className='wx-detail';
  el.innerHTML=`<section class="wx-detail-sheet wx-location-sheet" role="dialog" aria-modal="true" aria-labelledby="wx-location-title"><div class="wx-detail-title" id="wx-location-title">${zh?'選擇天氣地點':'Pilih lokasi cuaca'}</div><p>${zh?'未開啟定位也能查天氣。手選地點不會當成你目前的 GPS 位置發送災防通知。':'Cuaca dapat dilihat tanpa GPS. Lokasi pilihan tidak dipakai untuk notifikasi lokasi GPS.'}</p><button type="button" class="modal-done" onclick="useWxGps()">${zh?'使用目前定位':'Gunakan GPS saat ini'}</button><form id="wx-location-form"><label for="wx-location-query">${zh?'輸入城市或鄉鎮':'Masukkan kota atau daerah'}</label><div class="wx-search-row"><input id="wx-location-query" type="search" autocomplete="off" maxlength="80" placeholder="${zh?'例如：鹽水、台南、嘉義':'Contoh: Tainan, Yanshui'}" required><button type="submit">${zh?'搜尋':'Cari'}</button></div></form><div id="wx-location-results" role="status" aria-live="polite"></div><div class="wx-source-credit"><a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a></div><button type="button" class="modal-done wx-location-close" onclick="closeWxLocation()">${zh?'關閉':'Tutup'}</button></section>`;
  el.addEventListener('click',e=>{if(e.target===el)closeWxLocation()});document.body.appendChild(el);
  if(typeof MyShiftNavigation!=='undefined'){
    el.querySelector('.wx-detail-sheet').insertAdjacentHTML('afterbegin',MyShiftNavigation.bar(true));
    el.querySelector('[data-a="navBack"]').onclick=()=>MyShiftNavigation.back();
  }
  document.getElementById('wx-location-form').addEventListener('submit',e=>{e.preventDefault();searchWxLocation()});
  document.getElementById('wx-location-query').focus();
  render();
}
async function searchWxLocation(){
  const input=document.getElementById('wx-location-query'),out=document.getElementById('wx-location-results');
  if(!input||!out)return;const q=input.value.trim();if(q.length<2)return;
  const version=++_wxSearchVersion;out.textContent=lang==='zh'?'搜尋中…':'Mencari…';
  try{
    const {data}=await WeatherData.json('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:q,count:'10',language:'zh',format:'json'}),{timeout:8000,cache:'default'});
    if(version!==_wxSearchVersion)return;
    _wxLocationResults=(data.results||[]).filter(r=>WeatherData.validPosition({lat:r.latitude,lon:r.longitude}));
    out.innerHTML=_wxLocationResults.length?_wxLocationResults.map((r,i)=>`<button class="wx-place-option" type="button" onclick="chooseWxLocation(${i})"><b>${esc(r.name)}</b><span>${esc([r.admin2,r.admin3,r.admin1,r.country].filter(Boolean).join(' · '))}</span></button>`).join(''):(lang==='zh'?'找不到地點，請改用城市名稱或英文名稱。':'Lokasi tidak ditemukan. Coba nama kota atau ejaan Latin.');
  }catch(e){if(version===_wxSearchVersion)out.textContent=lang==='zh'?'地點搜尋暫時無法連線，請稍後再試。':'Pencarian belum terhubung. Coba lagi nanti.'}
}
function chooseWxLocation(index){
  const r=_wxLocationResults[index];if(!r)return;
  const lat=r.latitude,lon=r.longitude,county=_pickValidCounty(r.admin1,r.admin2),town=_pickValidTown(r.admin3,r.admin2),ts=Date.now();
  const p={lat,lon,ts,place:{lat,lon,ts,county,town,display:[county,town||r.name].filter(Boolean).join(' '),source:'manual-geonames'}};
  try{localStorage.setItem('_wxManual',JSON.stringify(p))}catch(e){return}
  try{navigator.serviceWorker?.controller?.postMessage({type:'WX_CLEAR_POS'})}catch(e){}
  stopSkyLocationWatch();closeWxLocation();_changeWxLocation();loadWx({force:true});
}
function _changeWxLocation(){
  _wxRevision++;_wxLoading=false;_wxLastAttemptAt=0;_wxRetryAt=0;_wxFailures=0;_wxTideAt=0;wxData=null;wxPlace=null;tideData=null;typhoonData=null;earthquakeData=null;
  try{localStorage.removeItem('_wxCache')}catch(e){}
  _syncWeatherFx();render();
}
function useWxGps(){try{localStorage.removeItem('_wxManual')}catch(e){}closeWxLocation();_changeWxLocation();loadWx({force:true,relocate:true})}
function uiTideCurveHtml(){
  if(!tideData||!Array.isArray(tideData.tides)||tideData.tides.length<3)return'';
  const now=Date.now(),all=tideData.tides.map(item=>({item,ts:new Date(item.time).getTime(),h:Number(item.height)})).filter(x=>Number.isFinite(x.ts)&&Number.isFinite(x.h)).sort((a,b)=>a.ts-b.ts);if(all.length<3)return'';
  let idx=all.findIndex(x=>x.ts>=now);if(idx<0)idx=all.length-1;const from=Math.max(0,idx-2),to=Math.min(all.length,idx+4),pts=all.slice(from,to);if(pts.length<3)return'';
  const W=320,H=112,padX=14,padY=14,minT=pts[0].ts,maxT=pts[pts.length-1].ts,minH=Math.min(...pts.map(x=>x.h)),maxH=Math.max(...pts.map(x=>x.h)),spanH=Math.max(1,maxH-minH),xOf=t=>padX+(t-minT)/(maxT-minT)*(W-padX*2),yOf=h=>padY+(maxH-h)/spanH*(H-padY*2-22);
  const p=pts.map(x=>({x:xOf(x.ts),y:yOf(x.h),...x}));let path=`M ${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;for(let i=1;i<p.length;i++){const prev=p[i-1],cur=p[i],mx=(prev.x+cur.x)/2;path+=` C ${mx.toFixed(1)} ${prev.y.toFixed(1)}, ${mx.toFixed(1)} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`}
  let current=null;if(now>=minT&&now<=maxT){const a=all[Math.max(0,idx-1)],b=all[Math.min(all.length-1,idx)];if(a&&b&&b.ts>a.ts){const q=(now-a.ts)/(b.ts-a.ts),smooth=(1-Math.cos(Math.PI*q))/2,h=a.h+(b.h-a.h)*smooth;current={x:xOf(now),y:yOf(h)}}}
  const area=`${path} L ${p[p.length-1].x.toFixed(1)} ${H-20} L ${p[0].x.toFixed(1)} ${H-20} Z`,labels=p.map((x,i)=>`<g class="tide-point ${x.item.type==='滿潮'?'high':'low'}"><circle cx="${x.x.toFixed(1)}" cy="${x.y.toFixed(1)}" r="3"/><text x="${x.x.toFixed(1)}" y="${H-5}" text-anchor="${i===0?'start':i===p.length-1?'end':'middle'}">${i===0||i===Math.floor(p.length/2)||i===p.length-1?String(x.item.time).slice(11,16):''}</text></g>`).join('');
  return `<div class="tide-curve"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${lang==='zh'?'潮位趨勢曲線':'Grafik pasang surut'}"><defs><linearGradient id="tideArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path class="tide-area" d="${area}"/><path class="tide-line" d="${path}"/>${labels}${current?`<g class="tide-current-point"><line x1="${current.x.toFixed(1)}" y1="10" x2="${current.x.toFixed(1)}" y2="92"/><circle cx="${current.x.toFixed(1)}" cy="${current.y.toFixed(1)}" r="5"/><text x="${current.x.toFixed(1)}" y="9" text-anchor="middle">${lang==='zh'?'現在':'Kini'}</text></g>`:''}</svg></div>`;
}
function tideHtml(){
  if(tideErr)return'';if(wxData&&!tideData&&!tideErr)return `<section class="tide-instrument tide-loading">${studioIcon('wave',21)}<span>${lang==='zh'?'潮汐資料載入中':'Memuat pasang surut'}</span></section>`;if(!tideData||!tideData.tides||!tideData.tides.length)return'';
  const wk=t('wk'),phase=tidePhaseInfo(),byDate={};tideData.tides.forEach(x=>{if(!byDate[x.date])byDate[x.date]=[];byDate[x.date].push(x)});const dates=Object.keys(byDate).sort().slice(0,7),target=phase&&phase.target,targetTime=target&&target.item.time?target.item.time.slice(11,16):'--:--',targetHeight=target&&Number.isFinite(+target.item.height)?`${target.item.height}cm`:'—',phaseDetail=phase&&target?(phase.key==='high'||phase.key==='low'?(lang==='zh'?`${phase.targetLabel}時刻附近 · ${targetTime}`:`Sekitar ${phase.targetLabel} · ${targetTime}`):(lang==='zh'?`距${phase.targetLabel}約 ${phase.duration}`:`Menuju ${phase.targetLabel} ${phase.duration}`)):'',progress=phase&&phase.progress!==null?Math.round(phase.progress*100):50;
  const fc=dates.map((date,i)=>{const dt=new Date(date+'T00:00:00+08:00'),items=byDate[date],hi=items.filter(x=>x.type==='滿潮').sort((a,b)=>b.height-a.height)[0],lo=items.filter(x=>x.type==='乾潮').sort((a,b)=>a.height-b.height)[0];return `<button class="tide-day${i===0?' today':''}" onclick="showTideDetail('${date}');event.stopPropagation()"><span>${date===_nowHourKey().slice(0,10)?(lang==='zh'?'今天':'Hari ini'):wk[dt.getDay()]}</span><div><b class="tide-high">${hi?hi.time.slice(11,16):'--:--'}</b><small>${lang==='zh'?'滿':'P'}</small></div><div><b class="tide-low">${lo?lo.time.slice(11,16):'--:--'}</b><small>${lang==='zh'?'乾':'S'}</small></div></button>`}).join('');
  return `<section class="tide-instrument"><button class="tide-instrument-head" aria-expanded="${!tideCollapsed}" onclick="toggleTide();event.stopPropagation()"><span class="tide-title-icon">${studioIcon('wave',21)}</span><span><strong>${esc(tideData.station)} ${lang==='zh'?'潮汐':'Pasut'}</strong><small>${lang==='zh'?'中央氣象署潮位預報':'Prakiraan CWA'}</small></span><em>${tideCollapsed?(lang==='zh'?'展開':'Buka'):(lang==='zh'?'收合':'Tutup')} ${uiIcon('chevron',15)}</em></button><button class="tide-status" onclick="showTideDetail('${dates[0]||''}');event.stopPropagation()"><span class="tide-status-icon ${phase?phase.key:''}">${phase&&phase.key==='rising'?'↗':phase&&phase.key==='falling'?'↘':phase&&phase.key==='high'?'▲':'▼'}</span><span class="tide-status-copy"><small>${lang==='zh'?'目前預報潮況':'Prakiraan saat ini'}</small><strong>${phase?phase.state:(lang==='zh'?'計算中':'Menghitung')}</strong><em>${phaseDetail}</em></span><span class="tide-next"><strong>${targetHeight}</strong><small>${lang==='zh'?'下一潮位':'Berikutnya'} ${targetTime}</small></span><i class="tide-progress"><b style="width:${progress}%"></b></i></button>${tideCollapsed?'':`${uiTideCurveHtml()}<div class="tide-days">${fc}</div><button class="tide-detail-link" onclick="showTideDetail('${dates[0]||''}');event.stopPropagation()">${lang==='zh'?'查看七日完整潮位':'Lihat detail 7 hari'} ${uiIcon('arrow',14)}</button>`}</section>`;
}
function studioCalendarLegendHtml(){
  const isZh=lang==='zh';
  return `<div class="calendar-legend" aria-label="${isZh?'班別與日期圖例':'Legenda shift dan tanggal'}"><span class="legend-today"><i></i>${isZh?'今天':'Hari ini'}</span><span class="legend-early"><i></i>${isZh?'早班':'Pagi'}</span><span class="legend-night"><i></i>${isZh?'晚班':'Malam'}</span><span class="legend-mid"><i></i>${isZh?'中班':'Siang'}</span><span class="legend-off"><i></i>${isZh?'輪班休假':'Libur shift'}</span><span class="legend-weekend"><i></i>${isZh?'週六／日':'Akhir pekan'}</span><span class="legend-holiday"><i></i>${isZh?'國定假日':'Libur nasional'}</span><span class="legend-break"><i></i>${isZh?'連假':'Libur panjang'}</span></div>`;
}
function uiCalendarTodayAnchorHtml(){
  const zh=lang==='zh',s=gs(TY,TM,TD),rule=getShiftWorkRule(TY,TM,TD),time=studioShiftTime(rule),day=calendarDayInfo(TY,TM,TD);
  return `<button class="calendar-today-anchor" data-a="openDate" data-y="${TY}" data-m="${TM}" data-d="${TD}"><span class="today-anchor-date">${TM}/${TD}</span><span><b>${zh?'今天':'Hari ini'} · ${studioShiftLabel(s)}</b><small class="today-anchor-leave">${esc(calendarLeaveLabel(day))}</small>${rule.isWork?`<small>${time.range}</small>`:''}</span>${uiIcon('chevron',17)}</button>`;
}
function uiMonthSummaryHtml(st,workDays){
  const zh=lang==='zh',defs=[{key:'早',tone:'early',label:zh?'早班':'Pagi'},{key:'晚',tone:'night',label:zh?'晚班':'Malam'},...(Number(st['中']||0)>0?[{key:'中',tone:'mid',label:zh?'中班':'Siang'}]:[]),{key:'休',tone:'off',label:zh?'休假':'Libur'}];
  return `<section class="month-summary-v300"><div class="month-summary-head"><h2>${zh?'本月概覽':'Ringkasan bulan'}</h2><span>${zh?'出勤':'Kerja'} <strong>${workDays}</strong> ${zh?'天':'hari'}</span></div><div class="month-summary-grid">${defs.map(x=>`<div class="month-summary-item tone-${x.tone}"><span><i></i>${x.label}</span><strong>${Number(st[x.key]||0)}</strong></div>`).join('')}</div></section>`;
}
function uiUpcomingEventsHtml(y,m){
  const WK=t('wk'),items=[];
  for(let d=1;d<=dim(y,m);d++){
    if(y<TY||(y===TY&&m<TM)||(y===TY&&m===TM&&d<TD))continue;
    const key=ek(y,m,d),events=EVS[key]||[];
    events.forEach(eid=>{const name=eid==='custom'&&NOTES[key]?esc(NOTES[key]):eid==='typhoon'&&TYD[key]?`${en(eid)} ${TYD[key]}h`:en(eid);
      items.push(`<button class="rem-item" data-a="openDate" data-y="${y}" data-m="${m}" data-d="${d}"><span class="rem-date"><strong>${d}</strong><small>${m}${lang==='zh'?'月':''}</small></span><span class="rem-info"><strong>${name}</strong><small>${WK[new Date(y,m-1,d).getDay()]} · ${studioShiftLabel(gs(y,m,d))}</small></span>${uiIcon('chevron',17)}</button>`);
    });
  }
  return items.length?`<section class="rem-sec"><h2 class="rem-title">${t('rem')}</h2><div class="rem-list">${items.join('')}</div></section>`:'';
}
function calendarHolidayRuns(y,m){
  const first=new Date(y,m-1,1),monthEnd=new Date(y,m,1),scan=new Date(y,m-1,1);scan.setDate(scan.getDate()-14);const scanEnd=new Date(monthEnd);scanEnd.setDate(scanEnd.getDate()+14);
  const runs=[];let current=[];
  const finish=()=>{if(current.length>=3&&current.some(x=>x.date>=first&&x.date<monthEnd)){const dates=current.map(x=>ek(x.date.getFullYear(),x.date.getMonth()+1,x.date.getDate()));const names=[];current.forEach(x=>{const name=isTWOff(x.date.getFullYear(),x.date.getMonth()+1,x.date.getDate())?gh(x.date.getFullYear(),x.date.getMonth()+1,x.date.getDate()):null;if(name&&!names.includes(name))names.push(name)});runs.push({dates,start:dates[0],end:dates[dates.length-1],length:dates.length,names})}current=[]};
  for(let i=0;i<70;i++){const date=new Date(scan);date.setDate(scan.getDate()+i);if(date>=scanEnd)break;const dw=date.getDay(),off=dw===0||dw===6||isTWOff(date.getFullYear(),date.getMonth()+1,date.getDate());if(off)current.push({date});else finish()}
  finish();return runs;
}
function uiCalendarBreakStripHtml(y,m){
  const runs=calendarHolidayRuns(y,m);if(!runs.length)return'';const wk=t('wk');
  const dateLabel=key=>{const [yy,mm,dd]=key.split('-').map(Number);return `${mm}/${dd}（${wk[new Date(yy,mm-1,dd).getDay()]}）`};
  return `<section class="calendar-breaks" aria-label="${lang==='zh'?'本月連續假期':'Libur panjang bulan ini'}"><div class="calendar-breaks-head"><span class="break-emblem">${studioIcon('calendar',19)}</span><div><strong>${lang==='zh'?'本月連假':'Libur panjang'}</strong><small>${runs.length}${lang==='zh'?' 段連續假期':' periode berturut-turut'}</small></div><span class="break-total">${runs.reduce((n,r)=>n+r.length,0)}<small>${lang==='zh'?'假日':'hari'}</small></span></div><div class="calendar-break-list">${runs.map(run=>{const [yy,mm,dd]=run.start.split('-').map(Number);return `<button type="button" class="calendar-break-item" data-a="openDate" data-y="${yy}" data-m="${mm}" data-d="${dd}" aria-label="${esc(dateLabel(run.start))} 至 ${esc(dateLabel(run.end))}，${run.length}${lang==='zh'?'天連假':' hari libur'}"><span class="break-dates"><strong>${esc(dateLabel(run.start))}</strong><i>→</i><strong>${esc(dateLabel(run.end))}</strong></span><span class="break-name">${run.names.length?esc(run.names.join('・')):(lang==='zh'?'週末連休':'Akhir pekan panjang')}</span><span class="break-length">${run.length}${lang==='zh'?'天':' hari'}</span></button>`}).join('')}</div></section>`;
}
// v315: retain every original calendar section; holiday information is always open.
function uiCalendarHolidaysHtml(days){
  const zh=lang==='zh',wk=t('wk'),holidays=days.filter(day=>day.holiday);
  return `<section class="calendar-holidays" aria-label="${zh?'本月假日與節日':'Hari libur dan perayaan bulan ini'}"><header class="calendar-section-head"><span class="holiday-section-icon">${studioIcon('calendar',20)}</span><div><h2>${zh?'本月假日與節日':'Hari libur & perayaan'}</h2><p>${zh?'完整月份・含補假與節慶':'Sebulan penuh · termasuk libur pengganti'}</p></div><span class="calendar-section-count">${holidays.length}${zh?' 個日期':' tanggal'}</span></header><div class="calendar-holiday-list">${holidays.map(day=>`<button type="button" class="calendar-holiday-row" data-a="open" data-d="${day.d}"><span class="holiday-row-date"><b>${day.m}/${String(day.d).padStart(2,'0')}</b><small>${zh?'週':''}${wk[new Date(day.y,day.m-1,day.d).getDay()]}</small></span><strong>${esc(day.holiday)}</strong>${uiIcon('chevron',15)}</button>`).join('')||`<p class="holiday-empty">${zh?'本月沒有已收錄的假日或節日。':'Tidak ada hari libur atau perayaan yang tercatat bulan ini.'}</p>`}</div><p class="holiday-work-note">${zh?'節日不一定放假，當日出勤仍依你的班別。':'Perayaan belum tentu hari libur; tetap ikuti shift Anda.'}</p></section>`;
}
function uiCalendarNoticesHtml(days){
  const zh=lang==='zh',upcoming=days.filter(day=>day.key>=ek(TY,TM,TD));
  const announcements=upcoming.flatMap(day=>day.events.filter(e=>['meeting','health'].includes(e.id)).map(e=>({day,label:e.label,tone:e.tone})));
  const leaves=upcoming.filter(day=>day.leaveCount>0).map(day=>({day,label:calendarLeaveLabel(day),tone:'pay'}));
  const section=(kind,icon,title,items)=>items.length?`<section class="calendar-notice ${kind} restored-notice"><header class="calendar-section-head"><span class="notice-icon">${studioIcon(icon,18)}</span><h2>${title}</h2></header><div class="calendar-notice-items">${items.map(({day,label,tone})=>`<button type="button" class="notice-date-action tone-${tone}" data-a="open" data-d="${day.d}"><b>${day.m}/${day.d}</b><span>${esc(label)}</span></button>`).join('')}</div></section>`:'';
  return section('event','event',zh?'單位公告':'Pengumuman unit',announcements)+section('leave','leave',zh?'請假動態':'Status cuti',leaves);
}

// v314: one day model feeds the month grid, agenda and date sheet.
function calendarScopedLeaves(date){
  if(!fbUser)return[];
  return getLeaves(date).filter(l=>!S.unit||S.unit==='__all'||!l.unit||l.unit===S.unit);
}
function calendarLeaveStatus(y,m){
  if(!fbUser)return{known:false,state:'guest'};
  const p=payrollLeaveState,ym=ek(y,m,1).slice(0,7);
  const known=p.uid===fbUser.uid&&p.unit===(S.unit||'')&&p.months.includes(ym);
  return{known,state:p.error?'error':p.loading?'loading':known?'ready':'pending'};
}
function calendarLeaveStatusText(status){
  const zh=lang==='zh';
  if(status.state==='guest')return zh?'登入後顯示請假人數':'Login untuk jumlah cuti';
  if(status.state==='error')return status.known?(zh?'更新失敗，保留上次人數':'Gagal memperbarui; jumlah tersimpan'):(zh?'請假人數尚未取得':'Jumlah cuti belum tersedia');
  if(status.state==='loading'||status.state==='pending')return status.known?(zh?'更新中，人數為上次資料':'Memperbarui; jumlah tersimpan'):(zh?'請假人數載入中':'Memuat jumlah cuti');
  return zh?'請假按人計算，同一人不重複':'Cuti dihitung per orang, tanpa duplikasi';
}
function calendarDayInfo(y,m,d){
  const zh=lang==='zh',key=ek(y,m,d),events=[],ids=new Set([...(getAdminEv(key)||[]),...(EVS[key]||[])]);
  if(ALD[key]>0)ids.add('annualL');
  if(d===getPayDay(y,m,5))ids.add('pay');
  if(d===getPayDay(y,m,20))ids.add('bonus');
  const shortZh={meeting:'班股會議',health:'健康檢查',class:'上課',biztrip:'公出',pay:'發薪',bonus:'績效',annualL:'特休',custom:'備註',typhoon:'颱風假'};
  const shortId={meeting:'Rapat',health:'Medis',class:'Kelas',biztrip:'Dinas',pay:'Gaji',bonus:'Bonus',annualL:'Cuti',custom:'Memo',typhoon:'Topan'};
  const priority={meeting:0,health:1,typhoon:2,annualL:3,custom:4,class:5,biztrip:6,pay:8,bonus:9};
  ids.forEach(id=>{
    const tone=id==='meeting'?'meeting':id==='health'?'health':['pay','bonus'].includes(id)?'pay':id==='annualL'?'annual':'personal';
    let label=id==='bonus'?(zh?'績效獎金':'Bonus kinerja'):en(id);
    if(id==='custom'&&NOTES[key])label=NOTES[key];
    if(id==='typhoon'&&TYD[key])label+=' '+TYD[key]+'h';
    if(id==='annualL'&&ALD[key])label+=' '+ALD[key]+'h';
    events.push({id,tone,label,short:(['annualL','typhoon'].includes(id)?label:(zh?shortZh:shortId)[id])||(zh?'事項':'Agenda')});
  });
  events.sort((a,b)=>(priority[a.id]??7)-(priority[b.id]??7));
  const own=experienceOwnLeaveEvents(key);
  if(own.some(e=>e.annual)){const i=events.findIndex(e=>e.id==='annualL');if(i>=0)events.splice(i,1)}
  events.unshift(...own);
  const status=calendarLeaveStatus(y,m),people=new Set(calendarScopedLeaves(key).filter(isRegularLeave).map((l,i)=>String(l.uid||l.docId||'record_'+i)+(String(l.uid||'').startsWith('admin_')?'|'+(l.unit||''):'')));
  return{y,m,d,key,shift:gs(y,m,d),events,status,leaveCount:status.known?people.size:null,holiday:gh(y,m,d)||'',adjusted:!!SHIFT_OV[key],today:y===TY&&m===TM&&d===TD};
}
function calendarLeaveLabel(day){
  return day.leaveCount===null?calendarLeaveStatusText(day.status):lang==='zh'?`${day.leaveCount} 人請假`:`${day.leaveCount} orang cuti`;
}
function calendarEventChipsHtml(day){
  const holiday=day.holiday?`<span class="agenda-chip tone-holiday">${esc(day.holiday)}</span>`:'';
  const adjusted=day.adjusted?`<span class="agenda-chip tone-adjusted">${lang==='zh'?'已調班':'Shift diubah'}</span>`:'';
  return day.events.map(e=>`<span class="agenda-chip tone-${e.tone}">${esc(e.label)}</span>`).join('')+adjusted+holiday;
}
function calendarDaySummaryHtml(y,m,d){
  const day=calendarDayInfo(y,m,d),zh=lang==='zh',chips=calendarEventChipsHtml(day);
  return `<section class="day-brief" aria-label="${zh?'當日事項':'Agenda hari ini'}"><header><h3>${zh?'當日事項':'Agenda hari ini'}</h3><span class="brief-leave${day.leaveCount>0?' has-leave':''}">${esc(calendarLeaveLabel(day))}</span></header><div class="day-brief-items">${chips||`<span class="agenda-empty-copy">${zh?'目前沒有其他事項':'Belum ada agenda lain'}</span>`}</div><small>${esc(S.unit==='__all'?(zh?'全部單位':'Semua unit'):S.unit||(zh?'目前範圍':'Lingkup saat ini'))} · ${esc(calendarLeaveStatusText(day.status))}</small></section>`;
}
function calendarHighlightsHtml(days){
  const zh=lang==='zh',month=days[0].key.slice(0,7),known=adminEvState.months.includes(month);
  return `<div class="calendar-highlights">${['meeting','health'].map(type=>{
    const found=days.filter(day=>day.events.some(e=>e.id===type)),next=found.filter(day=>day.key>=ek(TY,TM,TD)),shown=(next.length?next:found).slice(0,2);
    const dates=shown.map(day=>`${day.m}/${day.d}`).join('、');
    return `<button class="calendar-highlight tone-${type}" data-a="calendarFilter" data-filter="${type}"><span>${type==='meeting'?(zh?'班股會議':'Rapat regu'):(zh?'健康檢查':'Pemeriksaan medis')} ${uiIcon('chevron',13)}</span><strong>${dates||(!known?(zh?'待同步':'Menunggu'):(zh?'未安排':'Belum ada'))}</strong><small>${found.length?(zh?`本月 ${found.length} 天${next.length?' · 接下來':''}`:`${found.length} hari bulan ini${next.length?' · mendatang':''}`):(zh?'點此查看日期':'Lihat tanggal')}</small></button>`;
  }).join('')}</div>`;
}
function calendarDataNoticeHtml(y,m){
  const zh=lang==='zh',status=calendarLeaveStatus(y,m),ym=ek(y,m,1).slice(0,7);
  const adminKnown=adminEvState.months.includes(ym),adminPending=adminEvState.loading||!adminKnown;
  const messages=[calendarLeaveStatusText(status)];
  if(adminEvState.error)messages.push(zh?'會議／體檢更新失敗':'Gagal memperbarui rapat/medis');
  else if(adminPending)messages.push(zh?'單位事項同步中':'Memuat agenda unit');
  const retry=status.state==='error'||adminEvState.error;
  return `<div class="calendar-data-note" role="status"><span>${esc(messages.join(' · '))}</span>${retry?`<button data-a="calendarReload">${zh?'重試':'Coba lagi'}</button>`:''}</div>`;
}
function calendarAgendaHtml(days){
  const zh=lang==='zh',filter=UI_CAL_FILTER,filters=[['all',zh?'全部':'Semua'],['meeting',zh?'會議':'Rapat'],['health',zh?'體檢':'Medis'],['leave',zh?'有請假':'Cuti'],['mine',zh?'本人請假':'Cuti saya'],['holiday',zh?'節日':'Perayaan'],['rest',zh?'輪班休':'Libur shift'],['adjusted',zh?'調班':'Shift diubah'],['personal',zh?'個人事項':'Pribadi']];
  const matches=day=>filter==='all'||(filter==='leave'?day.leaveCount>0:filter==='mine'?day.events.some(e=>e.own||e.id==='annualL'):filter==='holiday'?!!day.holiday:filter==='rest'?day.shift==='休':filter==='adjusted'?day.adjusted:filter==='personal'?day.events.some(e=>!['meeting','health','pay','bonus'].includes(e.id)):day.events.some(e=>e.id===filter));
  const shown=days.filter(matches),wk=t('wk'),unavailable=(filter==='leave'&&!days[0].status.known)||(['meeting','health'].includes(filter)&&!adminEvState.months.includes(days[0].key.slice(0,7)));
  return `<div class="agenda-filters" role="group" aria-label="${zh?'篩選每日事項':'Filter agenda'}">${filters.map(([v,label])=>`<button id="agenda-filter-${v}" data-a="calendarFilter" data-filter="${v}" aria-pressed="${filter===v}">${label}</button>`).join('')}</div><div class="agenda-heading"><h3>${zh?'每日事項':'Agenda harian'}</h3><span>${zh?`${shown.length} 天`:`${shown.length} hari`}</span></div><div class="calendar-agenda">${shown.map(day=>{
    const chips=calendarEventChipsHtml(day),weekday=wk[new Date(day.y,day.m-1,day.d).getDay()];
    return `<button class="agenda-day${day.today?' is-today':''}" data-a="open" data-d="${day.d}" aria-current="${day.today?'date':'false'}" aria-label="${esc(`${day.today?(zh?'今天 ':'Hari ini '):''}${day.m}/${day.d} ${studioShiftLabel(day.shift)}, ${day.events.map(e=>e.label).join('、')}, ${calendarLeaveLabel(day)}`)}"><span class="agenda-date"><strong>${day.d}</strong><small>${day.today?(zh?'今天':'Hari ini'):(zh?'週':'')+weekday}</small></span><span class="agenda-body"><span class="agenda-day-head"><b class="agenda-shift shift-${uiShiftClass(day.shift)}">${studioShiftLabel(day.shift)}</b><span class="agenda-leave${day.leaveCount>0?' has-leave':''}">${day.leaveCount===null?(zh?'請假 —':'Cuti —'):esc(calendarLeaveLabel(day))}</span></span><span class="agenda-day-events">${chips||`<span class="agenda-empty-copy">${zh?'無其他事項':'Tidak ada agenda lain'}</span>`}</span></span>${uiIcon('chevron',14)}</button>`;
  }).join('')||`<div class="agenda-empty"><strong>${unavailable?(zh?'資料尚未取得':'Data belum tersedia'):(zh?'目前沒有符合的日期':'Belum ada tanggal yang sesuai')}</strong><p>${filter==='leave'&&!days[0].status.known?esc(calendarLeaveStatusText(days[0].status)):(zh?'可切換「全部」查看完整班表。':'Pilih Semua untuk jadwal lengkap.')}</p></div>`}</div>`;
}
function uiCalendarPageHtml(){
  const zh=lang==='zh',y=S.yr,m=S.mo,WK=t('wk');
  const gridDays=experienceMonthDates(y,m).map(date=>({...calendarDayInfo(date.y,date.m,date.d),inMonth:date.inMonth,monthOffset:date.monthOffset}));
  const days=gridDays.filter(day=>day.inMonth),st={};days.forEach(day=>{if(day.shift)st[day.shift]=(st[day.shift]||0)+1});
  const workDays=Object.entries(st).filter(([s])=>s!=='休').reduce((n,[,v])=>n+v,0);
  const breakByDate=new Map();calendarHolidayRuns(y,m).forEach(run=>run.dates.forEach((key,index)=>breakByDate.set(key,{run,index})));
  let cells='';
  gridDays.forEach(day=>{
    const {y:dy,m:dm,d,key,shift:s,today:td,holiday:hol,inMonth}=day,dw=new Date(dy,dm-1,d).getDay(),isWeekend=dw===0||dw===6,isPublicOff=isTWOff(dy,dm,d),breakInfo=breakByDate.get(key);
    const dateTag=isPublicOff?(zh?'假':'L'):isWeekend?(zh?(dw===0?'日':'六'):(dw===0?'M':'S')):'';
    const dateTitle=isPublicOff?(hol||(zh?'國定假日':'Libur nasional')):isWeekend?(zh?'星期'+WK[dw]:WK[dw]):'';
    const ariaRun=breakInfo?(zh?`連假第 ${breakInfo.index+1} 天，共 ${breakInfo.run.length} 天`:`Libur panjang hari ${breakInfo.index+1} dari ${breakInfo.run.length}`):'';
    const aria=[`${td?(zh?'今天 ':'Hari ini '):''}${inMonth?d:`${dy}/${dm}/${d}`} ${studioShiftLabel(s)}`,!inMonth?(zh?(day.monthOffset<0?'上個月':'下個月'):(day.monthOffset<0?'Bulan sebelumnya':'Bulan berikutnya')):'',dateTitle,hol,...day.events.map(e=>e.label),day.adjusted?(zh?'已調班':'Shift diubah'):'',calendarLeaveLabel(day),ariaRun].filter(Boolean).join(', ');
    const cellEvents=day.events;
    const holidayLabel=hol?`<span class="day-holiday tone-holiday" title="${esc(hol)}">${esc(hol)}</span>`:'';
    const labels=cellEvents.slice(0,2).map(e=>`<span class="day-event tone-${e.tone}" title="${esc(e.label)}">${esc(e.short)}</span>`).join('');
    const more=cellEvents.length>2?`<span class="day-event-more">+${cellEvents.length-2}</span>`:'';
    const monthLabel=zh?`${dm}月`:['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][dm-1];
    const action=inMonth?`data-a="open" data-d="${d}"`:`data-a="openDate" data-y="${dy}" data-m="${dm}" data-d="${d}"`;
    cells+=`<button type="button" class="day ${SC[s]}${!inMonth?' adjacent-month':''}${td?' today':''}${day.events.length?' has-ev':''}${isWeekend?' weekend '+(dw===0?'weekend-sun':'weekend-sat'):''}${isPublicOff?' public-holiday':''}${breakInfo?' break-day':''}${breakInfo&&breakInfo.index===0?' break-start':''}${breakInfo&&breakInfo.index===breakInfo.run.length-1?' break-end':''}" ${action} aria-current="${td?'date':'false'}" aria-label="${esc(aria)}" data-date="${key}" data-month-offset="${day.monthOffset}">${td?`<span class="today-label">${zh?'今天':'Hari ini'}</span>`:''}${!inMonth?`<span class="day-month-label" title="${dy}/${dm}">${monthLabel}</span>`:''}<span class="day-top"><span class="num">${d}</span>${dateTag?`<span class="calendar-date-tag${isPublicOff?' official':''}" title="${esc(dateTitle)}">${dateTag}</span>`:''}</span><span class="shift-code">${s==='休'?(zh?'輪班休':'Libur shift'):uiShiftShort(s)}</span>${holidayLabel}${S.showLunar?lunarCellText(dy,dm,d):''}<span class="day-event-stack">${labels}${more}${day.adjusted?`<span class="day-adjusted">${zh?'調班':'Ubah'}</span>`:''}</span><span class="day-leave${day.leaveCount>0?' has-leave':''}${day.leaveCount===null?' unknown':''}"><span>${zh?'請假':'Cuti'}</span><b>${day.leaveCount===null?'—':day.leaveCount}</b></span>${breakInfo?`<span class="break-day-tag" title="${esc(ariaRun)}"><span>${zh?'連假':'Libur'}</span><b>${breakInfo.index+1}/${breakInfo.run.length}</b></span>`:''}</button>`;
  });
  const ml=zh?`${y} 年 ${m} 月`:`${String(m).padStart(2,'0')} / ${y}`;
  const context=[(RN[lang]&&RN[lang][S.rt])||S.rt||'',S.unit&&S.unit!=='__all'?S.unit:S.unit==='__all'?(zh?'全部單位':'Semua unit'):''].filter(Boolean).join(' · ');
  const grid=`<div class="calendar-month-grid"><div class="wk-row" aria-label="${zh?'星期':'Hari'}">${WK.map((w,i)=>`<div class="wk-cell${i===0||i===6?' we':''}">${w}</div>`).join('')}</div><div class="cal">${cells}</div></div><p class="calendar-reading-hint">${zh?'月份標籤為前後月，不計入本月統計。請假數字＝當日人數；—＝尚未取得。點日期看全部事項。':'Label bulan = tanggal di luar bulan ini, tidak masuk statistik. Cuti = orang; — = belum tersedia. Ketuk tanggal untuk detail.'}</p>${studioCalendarLegendHtml()}`;
  const breaks=uiCalendarBreakStripHtml(y,m);
  return `${uiScreenHeading(zh?'班表':'Jadwal',esc(context),`<button class="text-action" data-a="today">${studioIcon('event',16)}${zh?'今天':'Hari ini'}</button>`)}<section class="calendar-shell calendar-v314" aria-label="${ml}"><div class="mnav"><button class="mnav-btn previous" data-a="prev" aria-label="${zh?'上個月':'Bulan sebelumnya'}">${uiIcon('chevron',18)}</button><div><h2 class="mnav-title">${ml}</h2><p class="month-caption">${zh?'班別・事項・當日人力':'Shift · Agenda · Cuti'}</p></div><button class="mnav-btn" data-a="next" aria-label="${zh?'下個月':'Bulan berikutnya'}">${uiIcon('chevron',18)}</button></div><div class="calendar-view-switch" role="group" aria-label="${zh?'班表顯示方式':'Tampilan jadwal'}"><button id="calendar-view-month" data-a="calendarView" data-view="month" aria-pressed="${UI_CAL_VIEW==='month'}">${studioIcon('calendar',16)}${zh?'月曆總覽':'Kalender'}</button><button id="calendar-view-agenda" data-a="calendarView" data-view="agenda" aria-pressed="${UI_CAL_VIEW==='agenda'}">${studioIcon('event',16)}${zh?'每日清單':'Agenda harian'}</button></div>${calendarDataNoticeHtml(y,m)}${S.showLunar?lunarTodayStrip():''}${UI_CAL_VIEW==='agenda'?calendarAgendaHtml(days):grid}<div class="calendar-secondary">${uiCalendarRestPlanHtml(y,m)}${breaks}${calendarHighlightsHtml(days)}${uiQuickToolsHtml()}</div>${uiCalendarTodayAnchorHtml()}</section>${uiCalendarHolidaysHtml(days)}${uiMonthSummaryHtml(st,workDays)}${uiCalendarNoticesHtml(days)}${uiUpcomingEventsHtml(y,m)}`;
}

function rCal(){
  let content='';
  if(UI_TAB==='calendar')content=uiCalendarPageHtml();
  else if(UI_TAB==='pay'){
    const al=getAL(),label=al.total>0?t('alRem'):(lang==='zh'?'設定年度特休':'Atur cuti tahunan');
    const annual=`<button class="al-bar" data-a="alEdit"><span class="insight-icon leave">${studioIcon('leave',22)}</span><span class="al-bar-copy"><strong>${label}</strong><small>${alYRange(curALY())}</small></span><b>${al.total>0?alRem()+' '+t('hr'):uiIcon('chevron',18)}</b></button>`;
    content=`${uiScreenHeading(lang==='zh'?'薪資':'Gaji',lang==='zh'?'工時、加班與每一筆明細':'Jam kerja, lembur dan rincian',`<button class="icon-action" data-a="salOpen" aria-label="${lang==='zh'?'薪資設定':'Pengaturan gaji'}">${uiIcon('settings',20)}</button>`)}${salaryEstHtml(PAY_VIEW.y,PAY_VIEW.m)}${annual}`;
  }else if(UI_TAB==='weather'){
    content=`${uiScreenHeading(lang==='zh'?'天氣':'Cuaca',lang==='zh'?'預報、雨量與災防資訊':'Prakiraan, hujan dan peringatan',`<button class="icon-action" data-a="prefs" aria-label="${lang==='zh'?'天氣與警報設定':'Pengaturan cuaca'}">${uiIcon('settings',20)}</button>`)}${typeof notifyCtaHtml==='function'?notifyCtaHtml():''}${typeof wxAlertHtml==='function'?wxAlertHtml():''}${rainWarnHtml()}${uiAtmosphereSceneHtml()}${uiShiftWeatherHtml()}${wxHtml()}`;
  }else if(UI_TAB==='more'){
    content=`${uiScreenHeading(lang==='zh'?'更多':'Lainnya',lang==='zh'?'常用工具與個人設定':'Alat dan pengaturan pribadi')}${fbBarHtml()}${uiMoreHtml(S.yr,S.mo)}<p class="app-version">${t('app')} · v355</p>`;
  }else{
    content=`${uiTodayHeroHtml()}${uiQuickToolsHtml()}${uiDayFocusHtml()}${uiAtmosphereSceneHtml()}${typeof notifyCtaHtml==='function'?notifyCtaHtml():''}${typeof wxAlertHtml==='function'?wxAlertHtml():''}${rainWarnHtml()}${uiWeekStripHtml()}${uiShiftWeatherHtml()}<div class="today-insights">${uiWeatherPreviewHtml()}${uiPayPreviewHtml(TY,TM)}</div>${uiUpcomingEventsHtml(TY,TM)}`;
  }
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent),showI=(!!DP||isIOS)&&!S.instH;
  const install=showI?`<aside class="install-wrap"><div class="install-card"><img class="install-icon" src="${IMG.icon}" alt=""><span class="install-info"><b>${t('instT')}</b><small>${DP?t('instS'):t('instSi')}</small></span>${DP?`<button class="install-btn" data-a="inst">${t('instB')}</button>`:''}<button class="install-x" data-a="hideI" aria-label="${lang==='zh'?'關閉安裝提示':'Tutup saran instalasi'}">✕</button></div></aside>`:'';
  return `<div class="app-shell" data-screen="${UI_TAB}">${typeof MyShiftNavigation!=='undefined'?MyShiftNavigation.pageBar():''}${uiHeaderHtml()}<main class="app-main screen-${UI_TAB}" id="main-content">${content}${install}</main>${uiBottomNavHtml()}</div>`;
}
function studioAlertVisual(id){
  if(id==='earthquake')return uiIcon('alert',22);
  if(id==='heavyRain'||id==='rain')return studioIcon('rain',22);
  if(id==='storm'||id==='typhoon')return studioIcon('storm',22);
  if(id==='strongWind')return studioIcon('trend',22);
  if(id==='heat')return studioIcon('sun',22);
  if(id==='fog'||id==='cold')return studioIcon('cloud',22);
  return studioIcon('shield',22);
}
function wxAlertHtml(){
  if(S.step!=='cal')return'';
  const alerts=evaluateWxAlerts();if(!alerts.length)return'';const isZh=lang==='zh';
  const items=alerts.map(a=>{
    const level=['danger','warn','info'].includes(a.level)?a.level:'warn';
    const detail=esc(_limitText(String(a.detail||'').replace(/[📍⏰]/g,'').replace(/\s*\|\s*/g,' · '),220));
    const badge=a.official?(a.regional?(isZh?'縣市公告':'Regional'):(isZh?'官方警特報':'Official')):(a.realtimeObs?(isZh?'測站實況':'Observation'):(a.officialForecast?(isZh?'官方預報':'Forecast'):(a.modelOnly?(isZh?'模式參考':'Model'):'')));
    const more=a.bodyFull?`<details class="wx-alert-more"><summary>${isZh?'查看官方說明':'Official detail'}</summary><div>${esc(_limitText(a.bodyFull,220))}</div></details>`:'';
    return `<article class="wx-alert wx-alert-${level} ${level==='danger'?'wx-alert-pulse':''}"><div class="wx-alert-icon" aria-hidden="true">${studioAlertVisual(a.id)}</div><div class="wx-alert-copy"><div class="wx-alert-title-row"><span class="wx-alert-status-dot" aria-hidden="true"></span><strong>${esc(a.title)}</strong>${badge?`<span class="wx-alert-badge">${badge}</span>`:''}</div><div class="wx-alert-detail">${detail}</div>${more}</div></article>`;
  }).join('');
  return `<section class="wx-alert-stack studio-alerts"><div class="wx-alert-head"><div><span class="wx-alert-head-icon">${studioIcon('shield',14)}</span><span>${isZh?'即時災防與天氣':'Disaster & weather'}</span></div><span class="wx-alert-count">${alerts.length}</span></div>${items}</section>`;
}

// Public configuration is independent of login and of the queued user writes.
// Start after the application globals are initialized; reattach terminal listeners
// when returning online or restoring the app from the browser's back/forward cache.
loadAppConfig();
function resumePrivatePayroll(){
  if(_cloudLoading||!fbUser)return;
  if(payrollUnlock(location.hash))loadPayrollReference().then(()=>render());
  else if(UI_TAB==='pay')refreshPrivatePayroll();
}
window.addEventListener('hashchange',resumePrivatePayroll);
window.addEventListener('online',()=>{loadAppConfig(true);resumePrivatePayroll()});
window.addEventListener('pageshow',event=>{if(event.persisted){loadAppConfig(true);resumePrivatePayroll()}});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)resumePrivatePayroll();
  if(!document.hidden&&['error','cached'].includes(appConfigState.phase)&&navigator.onLine!==false)loadAppConfig(true);
});
