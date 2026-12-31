/* 換新版（v473）。以前只有「關掉再開」和 5 分鐘一次的定時檢查會換版，切回來什麼都不會發生，也看不到進度。
   現在：一切回來、一連上網就檢查；下載時看得到百分比；失敗自己重試；正在打字或開著視窗時先不換，等關掉再換；換好後告訴你換了什麼。
   檔案由 sw.js 下載並逐一核對，全部正確才會換上（app.js 的 controllerchange 重新載入，載入前先問這裡的 ready()）。 */
(function(root){
'use strict';
const VERSION='485',KEY='myshift.ver',MIN=60*1000;
const zh=()=>typeof lang==='undefined'||lang==='zh',tr=(a,b)=>zh()?a:b,esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
/* 換了什麼：[版本, 圖, 標題, 說明, 標題（印尼文）, 說明（印尼文）, 動作]。最新的放最前面，看過的版本不再提 */
const NEWS=[
 ['485','images/news/485-days.webp','每一天的格子就是那天的天氣','下雨會落雨，雷雨會打雷，冷的日子結冰，越冷冰越厚。今天那格是現在的實況，後面幾天是預報。月底會多排一週，接下來幾天一定看得到。','Cuaca langsung di setiap tanggal','Hujan turun di kotaknya, petir menyambar, dan hari dingin membeku: makin dingin, makin tebal esnya. Kotak hari ini menunjukkan cuaca sekarang. Di akhir bulan, minggu berikutnya ikut tampil.','cal'],
 ['484','images/news/484-open.webp','打開就是你附近的實景','開場不再是一張深藍底圖：先看到你附近的地方對焦，太陽走到現在的位置，標題再換成今天的班。立體雷達和野外頁也換成同一種玻璃，手機最上面那一條跟天空同色，App 圖示的白框拿掉了。','Dibuka langsung ke pemandangan di sekitar Anda','Layar pembuka kini foto asli tempat Anda: matahari bergerak ke posisi sekarang, lalu judul berganti menjadi shift hari ini. Radar 3D dan halaman satwa memakai kaca yang sama, dan bingkai putih pada ikon sudah hilang.',''],
 ['481','images/news/glass.webp','玻璃會跟著天色變','每一頁的卡片和面板不再是固定的藍色：起霧是銀灰，晴天透出藍天，夕陽變暖，晚上是深夜的藍。背景越亮，玻璃就壓得越暗，白天的字比以前清楚。','Kaca ikut warna langit','Kartu dan panel tidak lagi biru tetap: perak saat berkabut, biru saat cerah, hangat saat senja, dan gelap di malam hari. Makin terang latarnya, makin redup kacanya, jadi tulisan siang hari lebih jelas.',''],
 ['480','images/news/front.webp','整個介面重做：真的風景在前面','打開就是你附近的實景，字寫在天空裡。拖著太陽走，看今天任何一個鐘頭的天色和天氣；卡片換成看得透的玻璃，每一頁都換了字和材質。','Tampilan baru: pemandangan nyata di depan','Layar pertama kini pemandangan asli di sekitar Anda. Geser matahari untuk melihat langit dan cuaca pada jam lain; kartu memakai kaca tembus pandang, huruf dan bahan di semua halaman ikut baru.',''],
 ['478','images/news/real.webp','60 個圖示全部換成真的','太陽是 NASA 12/30 拍的，月亮是探測船拍的月面，颱風是衛星實拍，雲從天空照片剪下來；其他是掃描或照實物做的物件。','60 ikon kini berupa benda nyata','Matahari dan bulan memakai foto NASA, topan difoto satelit, awan dipotong dari foto langit; sisanya benda hasil pemindaian atau tiruan benda nyata.','day'],
 ['477','images/news/tide.webp','半夜也看得到現在的潮位','過了午夜到今天第一次滿乾潮之間，以前只寫「沒有資料」，現在畫得出水位；推算的會標「約」。','Tinggi air lewat tengah malam','Sebelum pasang atau surut pertama hari ini, tinggi air sekarang tetap terlihat; angka perkiraan diberi tanda ±.','tide'],
 ['476','images/news/share.webp','班表海報和桌布換成實景','背景是你附近真的地方，白天、夕陽、夜晚自己選，也可以換地方；攝影者會寫在圖上。','Poster dan wallpaper dengan foto asli','Latar memakai tempat nyata di sekitar Anda: siang, senja, atau malam. Nama fotografer tercantum di gambar.','share'],
 ['476','images/news/place.webp','景點照片更像真的','草地、山和石頭不再被染成藍色，只有真的水才映出天空；被照片切斷的樹，樹冠長完整了。','Foto tempat lebih alami','Rumput, gunung, dan batu tidak lagi kebiruan; hanya air sungguhan yang memantulkan langit. Pohon yang terpotong kini utuh.','day'],
 ['475','images/news/hour.webp','逐時天氣和潮汐換成實景','左右滑，看你附近的地方在那一小時的樣子：光線、雲、雨和星星都照預報。潮汐換成離測站最近的漁港或海邊。','Cuaca per jam dan pasang surut kini nyata','Geser untuk melihat tempat di sekitar Anda pada jam itu: cahaya, awan, hujan, dan bintang mengikuti prakiraan. Pasang surut memakai pelabuhan terdekat.','hour'],
 ['474','images/news/bolt.webp','真的雷','附近真的打雷，畫面才會閃：方向、遠近、雷聲都照氣象署的觀測，閃電是 NASA 拍的實景。10 公里內會提醒你先進室內。','Petir sungguhan','Layar berkilat hanya bila petir tercatat di sekitar Anda. Arah, jarak, dan guntur mengikuti data CWA; gambarnya foto NASA.','storm'],
 ['474','icons/icon-192x192.png','放進手機行事曆','把接下來的班存成檔案，匯入手機的日曆，上班前會提醒你。之後只要再存改過的日子。','Masukkan ke kalender HP','Simpan jadwal sebagai berkas, impor ke Kalender, dan dapatkan pengingat sebelum masuk kerja.','ical'],
 ['473','icons/icon-192x192.png','新版自己會來','切回 App 就會檢查；下載時看得到進度，正在打字時不會打斷你。','Versi baru datang sendiri','Aplikasi memeriksa saat dibuka kembali, menampilkan kemajuan, dan tidak mengganggu saat Anda mengetik.',''],
 ['472','images/news/sky.webp','真的星星和月亮','晴朗的夜晚，天氣頁顯示今晚的月相；全景的星空依你的位置和時間計算，點星星看名字。','Bintang dan bulan sebenarnya','Malam cerah menampilkan fase bulan malam ini; bintang di panorama dihitung untuk lokasi dan waktu Anda.','night'],
 ['469','images/news/birds.webp','真的鳥飛過天空','全景裡會飛過大白鷺、紅隼、魚鷹，附近這個月真的有人拍到才會出現。','Burung asli melintas','Kuntul, alap-alap, dan elang tiram melintas hanya jika tercatat di sekitar Anda bulan ini.','day'],
 ['469','wild/f/platalea.webp','身邊的生命','你附近這個月真的被拍到的動物：實拍影片、叫聲、出現的時間和位置，還有官方直播。','Satwa di sekitar','Satwa yang benar-benar difoto di sekitar Anda: video asli, suara, waktu, lokasi, dan siaran langsung.','wild']
];
const S={phase:'idle',done:0,total:0,version:'',fails:0,last:0,go:null,at:0};let reg=null,timer=0,touched=0,pill=null,hideT=0;
const has=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator,num=v=>+String(v||'').replace(/\D/g,'')||0;
/* 這時候重新載入會不會弄丟東西：視窗開著、正在輸入、正在看全景或生態 */
function busy(){
  if(document.querySelector('dialog[open]:not(.x-news),.modal-bg,.wx-detail,.share-sheet'))return true;
  const a=document.activeElement;return!!(a&&(/^(TEXTAREA|SELECT)$/.test(a.tagName)||a.tagName==='INPUT'&&!/^(button|checkbox|radio|range)$/.test(a.type)||a.isContentEditable));
}
/* app.js 準備重新載入時先交給這裡：可以換就換；不行就留一條「新版好了」，等空下來 */
function ready(go){
  S.go=go;S.phase='ready';paint();const now=()=>{if(!S.go)return;const f=S.go;S.go=null;clearInterval(timer);try{sessionStorage.setItem('myshift.swap','1')}catch(e){}f()};
  const quiet=()=>!busy()&&(document.hidden||Date.now()-touched>1500);if(quiet()){now();return}
  clearInterval(timer);timer=setInterval(()=>{if(quiet())now()},700);S.now=now;
}
async function check(by){
  if(!has())return plain(by);S.last=Date.now();
  if(typeof navigator.onLine==='boolean'&&!navigator.onLine){if(by){S.phase='offline';paint()}return}
  if(by&&S.phase!=='down'){S.phase='checking';paint()}
  try{reg=reg||await navigator.serviceWorker.getRegistration();if(!reg)throw Error('no worker');watch(reg);await reg.update();
    if(reg.installing||reg.waiting){watch(reg);if(S.phase!=='ready'&&(by||!first()))S.phase=first()?'latest':'down';paint()}else if(by){S.phase='latest';paint()}}
  catch(e){if(by){S.phase='failed';S.why=String(e&&e.message||e).slice(0,80);paint()}}
}
/* 沒有 Service Worker 的瀏覽器：直接問站上的版本 */
async function plain(by){
  if(!by)return;S.phase='checking';paint();
  try{const t=await(await fetch('./sw.js?x='+Date.now(),{cache:'no-store'})).text(),v=num((/myshift-v(\d+)/.exec(t)||[])[1]);if(v>num(VERSION)){location.reload();return}S.phase='latest'}catch(e){S.phase='failed'}paint();
}
/* 第一次打開：背景正在存離線要用的檔案，不是「新版」，不用提醒 */
const first=()=>{try{return!navigator.serviceWorker.controller}catch(e){return true}};
function watch(r){
  const w=r.installing;if(!w||w._seen)return;w._seen=true;if(!first())S.phase='down';S.done=0;S.total=0;S.at=Date.now();paint();
  w.addEventListener('statechange',()=>{if(w.state==='redundant'&&S.phase==='down'){S.phase='failed';S.fails++;paint();clearTimeout(S.retry);S.retry=setTimeout(()=>check(),[15e3,45e3,12e4,3e5][Math.min(3,S.fails-1)])}else if(w.state==='activated'){S.fails=0}});
}
function onMessage(e){
  const d=e.data||{};if(d.type!=='SW_PROGRESS'||num(d.version)<=num(VERSION))return;
  if(d.state==='failed'){S.why=d.path||'';return}if(S.phase!=='ready')S.phase='down';S.done=d.done;S.total=d.total;S.version=String(num(d.version));if(!S.at)S.at=Date.now();paint();
}
/* 一直失敗時的最後手段：清掉下載到一半的 App 檔案重抓。班表、薪資、登入都存在別處，不受影響 */
async function repair(){
  S.phase='checking';paint();
  try{const r=await fetch('./index.html?x='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error(r.status);for(const g of await navigator.serviceWorker.getRegistrations())await g.unregister();for(const k of await caches.keys())if(/^myshift-v\d/.test(k))await caches.delete(k);location.reload()}
  catch(e){S.phase='failed';S.why=String(e&&e.message||e).slice(0,80);paint()}
}
/* ── 畫面 ── */
const pct=()=>S.total?Math.min(99,Math.round(S.done/S.total*100)):0;
function words(){
  const v=S.version?' v'+S.version:'';return({idle:tr('點一下檢查更新','Ketuk untuk memeriksa'),checking:tr('正在檢查…','Memeriksa…'),latest:tr('已經是最新版','Sudah versi terbaru'),offline:tr('現在沒有網路','Tidak ada jaringan'),
    down:tr(`正在下載新版${v}`,`Mengunduh${v}`)+(S.total?` ${pct()}%`:'…'),ready:tr(`新版${v} 好了`,`Versi baru${v} siap`),failed:S.fails>2?tr('一直下載不完，點一下重新抓','Gagal. Ketuk untuk unduh ulang'):tr('沒下載完，等一下會自己再試','Belum selesai, akan dicoba lagi')})[S.phase]||'';
}
const footer=()=>`<button type="button" class="x-ver" data-update="check"><b>${tr('我的班表','Jadwal Saya')} · v${VERSION}</b><small data-update-state>${esc(words())}</small></button><button type="button" class="x-ver-news" data-update="news">${tr('看看換了什麼','Lihat yang baru')}</button>`;
function paint(){
  if(typeof document==='undefined'||!document.body)return;document.querySelectorAll('[data-update-state]').forEach(e=>{e.textContent=words()});
  const show=S.phase==='ready'||S.phase==='down'&&Date.now()-S.at>900;clearTimeout(hideT);if(S.phase==='down'&&!show)hideT=setTimeout(paint,950);
  if(!show){if(pill){pill.classList.remove('on');const p=pill;pill=null;setTimeout(()=>p.remove(),400)}return}
  if(!pill){pill=document.createElement('div');pill.className='x-upd';pill.setAttribute('role','status');pill.innerHTML='<i></i><span></span><button type="button" data-update="now"></button>';document.body.append(pill);requestAnimationFrame(()=>pill&&pill.classList.add('on'))}
  pill.style.setProperty('--p',(S.phase==='ready'?100:pct())+'%');pill.querySelector('span').textContent=words();const b=pill.querySelector('button');b.hidden=S.phase!=='ready';b.textContent=tr('現在換上','Pasang');
}
function news(all){
  const seen=all?0:S.from||0,list=NEWS.filter(n=>num(n[0])>seen);if(!list.length)return;const d=document.createElement('dialog');if(!d.showModal)return;d.className='x-news';d.setAttribute('aria-label',tr('換了什麼','Yang baru'));
  d.innerHTML=`<header><h2>${tr('換了什麼','Yang baru')}</h2><button type="button" data-update="close" aria-label="${tr('關閉','Tutup')}">×</button></header><div class="list">${list.map(n=>`<article><img src="${n[1]}" alt="" width="104" height="104" loading="lazy"><div><h3>${esc(tr(n[2],n[4]))}</h3><p>${esc(tr(n[3],n[5]))}</p>${n[6]?`<button type="button" data-update="go" data-go="${n[6]}">${tr('去看看','Lihat')}</button>`:''}</div></article>`).join('')}</div>`;
  document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('click',e=>{if(e.target===d)d.close()});d.tabIndex=-1;d.showModal();d.focus({preventScroll:true});
}
/* 換好以後，畫面上方一條：換到哪一版、看看換了什麼 */
function welcome(){
  let was=0;try{was=num(localStorage.getItem(KEY));localStorage.setItem(KEY,VERSION)}catch(e){}
  let swapped='';try{swapped=sessionStorage.getItem('myshift.swap')||'';sessionStorage.removeItem('myshift.swap')}catch(e){}
  if(!was&&!swapped)return;if(was>=num(VERSION))return;S.from=was||num(VERSION)-1;const b=document.createElement('div');b.className='x-upd done';b.setAttribute('role','status');
  b.innerHTML=`<i></i><span>${tr(`已換成 v${VERSION}`,`Diperbarui ke v${VERSION}`)}</span><button type="button" data-update="news">${tr('看看換了什麼','Lihat yang baru')}</button><button type="button" class="c" data-update="drop" aria-label="${tr('關閉','Tutup')}">×</button>`;
  document.body.append(b);requestAnimationFrame(()=>b.classList.add('on'));setTimeout(()=>{if(b.isConnected){b.classList.remove('on');setTimeout(()=>b.remove(),400)}},14000);
}
function act(e){
  const b=e.target.closest&&e.target.closest('[data-update]');if(!b)return;const k=b.dataset.update;
  if(k==='check'){if(S.phase==='ready'&&S.now)S.now();else if(S.phase==='failed'&&S.fails>2)repair();else check(true)}else if(k==='now'){if(S.now)S.now()}
  else if(k==='news'){const u=b.closest('.x-upd');if(u)u.remove();news(!u)}else if(k==='drop')b.closest('.x-upd').remove();else if(k==='close')b.closest('dialog').close();
  else if(k==='go'){const g=b.dataset.go;b.closest('dialog').close();setTimeout(()=>{if(g==='wild'){if(root.MyShiftWild)MyShiftWild.open()}else if(g==='cal'){if(typeof UI_TAB!=='undefined'){UI_TAB='calendar';UI_CAL_VIEW='month';render();scrollTo(0,0)}}else if(g==='ical'){if(root.MyShiftCal)MyShiftCal.open()}else if(g==='share'){const d=new Date();if(typeof MyShiftShare!=='undefined')MyShiftShare.open(d.getFullYear(),d.getMonth()+1)}else if(g==='tide'){if(typeof showTideDetail==='function'&&typeof tideData!=='undefined'&&tideData)showTideDetail();else if(typeof UI_TAB!=='undefined'){UI_TAB='weather';render()}}else if(g==='hour'){if(typeof showWxDetail==='function'&&typeof wxData!=='undefined'&&wxData)showWxDetail()}else if(root.MyShiftVista)MyShiftVista.enter(g)},120)}
}
root.MyShiftUpdate={VERSION,NEWS,ready,check,footer,news,busy,repair,get state(){return{...S}},_message:onMessage};
if(typeof document==='undefined'||!document.addEventListener)return;
const back=()=>{if(!document.hidden&&Date.now()-S.last>MIN)check()};
document.addEventListener('click',act);for(const k of['pointerdown','keydown'])document.addEventListener(k,()=>{touched=Date.now()},{passive:true,capture:true});
document.addEventListener('visibilitychange',back);root.addEventListener('pageshow',e=>{if(e.persisted)back()});root.addEventListener('online',()=>{S.last=0;back()});
if(has())navigator.serviceWorker.addEventListener('message',onMessage);
const start=()=>{setTimeout(welcome,1600);setTimeout(()=>{if(has())navigator.serviceWorker.getRegistration().then(r=>{if(r){reg=r;watch(r);r.addEventListener('updatefound',()=>watch(r))}if(!document.hidden)check()}).catch(()=>{})},4000)};
if(document.readyState==='complete')start();else root.addEventListener('load',start,{once:true});
})(typeof window!=='undefined'?window:globalThis);
