/* My Shift 446 — 使用說明：用「我想做什麼」找答案，每一題都能直接打開那個功能。
   內容依目前介面重寫；原本散在 t('h') 的 20 幾條長文有多處已和畫面不符（例：「點擊統計」「月曆下方薪資卡片」「兩種風格」）。
   保留的欄位與動作：#unitHelpChg、chUnit、closeH、reset。 */
(function(){
'use strict';
const root=typeof window!=='undefined'?window:globalThis,obj=(n,s)=>typeof UI3D!=='undefined'?UI3D.icon(n,s):'';
/* [圖示, 中文問題, 中文答案, 印尼文問題, 印尼文答案, 打開哪裡, 按鈕中文, 按鈕印尼文, 其他搜尋字]；答案是陣列＝步驟 */
const HELP=[
['班表','Jadwal',[
 ['sunset','把手機立著當班表鐘','「更多 → 今日顯示」用整個畫面顯示時間、班別、還有多久上下班，和接下來五天，直放橫放都可以。按「常亮」螢幕就不會熄，晚上 10 點到早上 6 點會自動變暗，點一下會亮回來。','Ponsel sebagai jam shift di meja','Lainnya → Layar hari ini: jam, shift, sisa waktu dan lima hari ke depan, tegak atau mendatar. Tekan "Nyala" agar layar tidak mati; pukul 22–06 layar meredup, sentuh untuk terang lagi.','glance','打開今日顯示','Buka layar hari ini','桌鐘 時鐘 常亮 床頭 立架 橫放 捷徑'],
 ['cal','看某一天上什麼班、幾點下班','到班表頁點那一天，下方會寫班別、上下班時間、天氣和請假人數；再點一次開明細。左右滑換月，按住日期再滑可以一天一天看過去。','Melihat shift dan jam kerja suatu hari','Buka Jadwal lalu ketuk tanggalnya. Shift, jam, cuaca dan jumlah cuti tampil di bawah; ketuk lagi untuk rincian. Geser ke samping untuk ganti bulan.','tab:calendar','打開班表','Buka jadwal','月曆 換月 時間'],
 ['search','查幾個月後的班，或下次連休','快速查班把 90 天排成一面牆。最上面先回答下次休假、最長連休、哪個週末剛好休；按「查某一天」可以直接選日期，按左右箭頭看前後 90 天。','Mencari tanggal jauh atau libur panjang berikutnya','Cari jadwal menampilkan 90 hari sekaligus, dengan jawaban libur berikutnya di atas. Pilih "Tanggal" untuk hari tertentu.','find','打開快速查班','Cari jadwal','未來 連假 休假 搜尋'],
 ['moon','只看早班、晚班或休假','點班表上方的早班、晚班、輪休，同一種日子會亮起來，再點一次取消。「人力」看每天幾人請假，「清單」列出節日、會議、請假和備註。','Hanya melihat satu jenis shift','Ketuk Pagi, Malam atau Libur di atas kalender; ketuk lagi untuk batal. Ada juga tampilan jumlah cuti dan daftar.','tab:calendar','打開班表','Buka jadwal','篩選 人力 清單'],
 ['swap','臨時換班，改某一天的班別',['班表頁點那一天','按「調班」，選新的班別'],'Mengubah shift pada satu hari',['Ketuk tanggalnya di jadwal','Pilih "Ubah shift" lalu shift baru'],'date','打開今天的明細','Buka hari ini','改班 代班 調班','只影響那一天，工時和薪資會自動重算。','Hanya hari itu; jam dan gaji dihitung ulang.'],
 ['note','記上課、公出、備註或颱風假','點日期 → 事項。可以標記上課、公出、發薪日、特休、颱風假，或寫最多 50 字的備註。班股會議與體檢由管理員設定，大家都看得到。','Mencatat kelas, dinas, memo atau cuti topan','Ketuk tanggal → Agenda. Memo maksimal 50 huruf. Rapat dan pemeriksaan kesehatan diatur admin.','date','打開今天的明細','Buka hari ini','事項 標記 颱風 天災'],
]],
['請假與特休','Cuti',[
 ['leave','請假',['班表頁點那一天，按「請假」','選假別','拖時段條的兩端，每格半小時；也可以按「全班」「正常 8h」「只不加班」','確認新增'],'Mengajukan cuti',['Ketuk tanggal, pilih Cuti','Pilih jenis cuti','Geser kedua ujung batang waktu (tiap 30 menit)','Konfirmasi'],'date','打開今天的明細','Buka hari ini','事假 病假 時段','送出前會先顯示扣幾小時假、少幾小時加班、薪資大約少多少。','Potongan cuti, lembur dan gaji ditampilkan sebelum dikirim.'],
 ['leave','請錯了，想取消','點那一天，在你的請假紀錄那一列按「取消」。工時、加班和薪資會自動恢復；要改時間就取消後重新請。','Membatalkan cuti yang salah','Ketuk tanggalnya lalu tekan Batal pada catatan cuti Anda. Jam kerja dan gaji kembali otomatis.','date','打開今天的明細','Buka hari ini','刪除 修改 撤銷'],
 ['noot','整班沒來，會扣幾小時假','12 小時的班＝前 8 小時正常、後 4 小時加班。整班沒來扣 8 小時假，後 4 小時是少掉的加班；如果只是不加班，不扣假也不扣本薪。','Berapa jam cuti untuk satu shift penuh','Shift 12 jam = 8 jam normal + 4 jam lembur. Tidak masuk penuh memotong 8 jam cuti; hanya tidak lembur tidak memotong cuti.','','','','加班 8小時 扣假'],
 ['people','同事看得到我請什麼假嗎','同事只看得到那天有幾個人請假，看不到是誰、什麼原因。管理員看得到明細和原因。','Apakah rekan melihat cuti saya','Rekan hanya melihat jumlah orang. Nama dan alasan hanya terlihat oleh admin.','','','','隱私 原因'],
 ['annual','特休還剩多少，明年度的怎麼先設定',['打開「設定特休」，上方選今年度或明年度','填那個年度的總時數，一天算 8 小時','儲存後，請特休會自動從那一天所屬的年度扣'],'Sisa cuti tahunan dan kuota tahun depan',['Buka "Atur cuti", pilih tahun ini atau tahun depan','Isi total jam (1 hari = 8 jam)','Simpan; cuti dipotong dari tahun tanggal tersebut'],'a:alEdit','設定特休','Atur cuti','額度 年度 明年 隔年 總時數 餘額','特休年度是 12/26 到隔年 12/25，兩個年度分開算。改總時數不會清掉已經請的時數；要從零起算，打開「重新起算」。','Periode 26 Des – 25 Des dan dihitung terpisah. Mengubah total tidak menghapus jam yang sudah dipakai.'],
]],
['薪資','Gaji',[
 ['wallet','實領金額怎麼算出來的','用你的固定薪資、班表、請假和加班逐日計算，扣掉勞健保、工會和福利金。薪資頁往下可以展開每一項的明細。金額是預估，實際以公司薪資單為準。','Cara menghitung gaji','Dihitung per hari dari gaji tetap, jadwal, cuti dan lembur, dikurangi potongan. Ini perkiraan; ikuti slip resmi.','tab:pay','打開薪資','Buka gaji','實領 加班費 扣款'],
 ['cal','這個月計薪日期不一樣','預設是上個月 26 日到這個月 25 日。公司某個月改日期時，到薪資設定只改那一個月，不影響其他月份。','Periode gaji bulan ini berbeda','Bawaan: tanggal 26 bulan lalu sampai 25 bulan ini. Bisa diubah khusus satu bulan.','a:salOpen','打開薪資設定','Atur gaji','結算 區間 26 25'],
 ['chart','調薪了，或夜點單價改了','薪資設定裡先選「從哪一天生效」，再改金額。生效日以前仍照舊的算，跨月也會逐日分開算。','Gaji atau tarif berubah','Pilih tanggal berlaku lebih dulu, lalu ubah nominal. Hari sebelumnya tetap memakai tarif lama.','a:salOpen','打開薪資設定','Atur gaji','加薪 夜點 單價 倍率'],
 ['pay','哪一天發薪','每月 5 日發薪資、20 日發績效獎金；遇到假日會提前到前一個工作日，班表上直接標在實際發放那天。','Kapan gaji dibayar','Gaji tanggal 5, bonus tanggal 20; jika libur, dimajukan ke hari kerja sebelumnya.','tab:calendar','打開班表','Buka jadwal','發薪日 績效 獎金'],
]],
['天氣','Cuaca',[
 ['umbrella','上班那段時間會不會下雨','逐時天氣把一天做成可以滑的地景：左右滑看每一小時，下方直接列出上班時段的氣溫和降雨。降雨機率優先用中央氣象署。','Apakah hujan saat jam kerja','Cuaca per jam bisa digeser; suhu dan hujan pada jam kerja tertulis di bawah. Peluang hujan mengutamakan CWA.','wx','看逐時天氣','Cuaca per jam','帶傘 逐時 降雨'],
 ['book','天氣數字從哪裡來，準不準','現在的溫度、濕度和風是附近幾個測站的實測；預報以中央氣象署的鄉鎮預報為主，再用兩個全球模式和測站現在的數字校正。天氣頁最下面寫著每一項是幾點的資料，打開「這份預報有多準」可以看平均差幾度，以及氣象署說的降雨機率實際下了幾成。','Dari mana angka cuaca, dan seberapa akurat','Suhu, kelembapan dan angin saat ini diukur oleh beberapa stasiun terdekat. Prakiraan memakai data kecamatan CWA, dikoreksi dengan dua model global dan stasiun. Di bagian bawah halaman Cuaca ada waktu setiap data; buka “Seberapa akurat?” untuk melihat selisih rata-rata dan seberapa sering hujan benar-benar turun.','tab:weather','打開天氣','Buka cuaca','準確 來源 測站 氣象署 溫度 誤差'],
 ['wrain','再過幾分鐘會下雨','天氣頁的雷達卡和立體雷達說的是同一句話；點地圖任一處可以看那裡。答案由三樣東西合起來：雨區往哪裡移動、附近雨量站現在是乾是濕和剛下了多少、氣象署的雷達外推。用 15 天、1,335 個雨量站對照過：說「很可能」時約 7 成真的下，「可能」約 4 成，「頂多飄幾滴」約 2 成，「應該不會」不到 1 成；時間寫成一段，10 次約 7 次在裡面。點主答案可以看三樣各說什麼。午後突然長出來的雷雨算不到。','Berapa menit lagi hujan','Kartu radar dan Radar 3D memberi jawaban yang sama, dari tiga hal: arah gerak hujan, stasiun hujan terdekat, dan ekstrapolasi radar CWA. Diuji 15 hari pada 1.335 stasiun: “kemungkinan besar” terjadi sekitar 70%, “mungkin” 40%, “paling gerimis” 20%. Ketuk jawabannya untuk rinciannya. Hujan petir yang baru tumbuh tidak terdeteksi.','radar','打開雷達','Buka radar','雷達 雨雲'],
 ['wheavy','外面在下雨，畫面卻沒有雨','畫面看的是離你（或你選的地點）最近的測站，每 10 分鐘量一次，再加上傳送時間，雨開始後大約 5 到 25 分鐘才會出現，停雨也一樣。雨量站最小量到 0.5 mm，毛毛雨量不到時會改看測站回報的天氣，連續兩次都沒有雨才停。10 公里內沒有測站，就用氣象模式推估。','Di luar hujan, tetapi layar tidak menampilkan hujan','Layar memakai stasiun terdekat dari Anda (atau tempat yang dipilih), diukur tiap 10 menit, jadi hujan tampil sekitar 5–25 menit setelah mulai, begitu juga saat berhenti. Alat ukur mulai dari 0,5 mm; untuk gerimis dipakai laporan cuaca stasiun. Tanpa stasiun dalam 10 km, dipakai model cuaca.','tab:weather','打開天氣','Buka cuaca','下雨 動畫 沒下雨 毛毛雨 小雨 測站 雨量站 延遲'],
 ['pin','換成別的地方的天氣','點立體地圖選縣市、再選鄉鎮，或直接打字。手選地點只用來看天氣，不會當成你現在的位置。','Melihat cuaca tempat lain','Pilih kota di peta 3D atau ketik namanya. Hanya untuk melihat cuaca.','loc','選地點','Pilih lokasi','定位 GPS 地圖'],
 ['typhoon','想看颱風、下雪、打雷的畫面','到「更多」的「光景與劇場」挑一種天氣，會把你附近的景點換成那個樣子，全螢幕播放；按「全螢幕輪播」就一個一個放。這些都是模擬，畫面上會寫，離開就恢復現在的天氣。','Melihat topan, salju, atau badai','Buka Lainnya, bagian Suasana & teater, lalu pilih cuaca. Tempat di sekitar Anda ditampilkan layar penuh dengan cuaca itu. Semuanya simulasi dan berakhir saat ditutup.','theatre','播放給我看','Putar','劇場 颱風 下雪 雷雨 冰雹 模擬 輪播 topan salju badai teater'],
 ['flower','「身邊的生命」是真的嗎','是。動物和開花的植物都來自 iNaturalist：附近的人真的拍到、有日期、物種經過其他人確認的紀錄，依你的地點、月份、現在的時段挑出來。影片是同一種動物的實拍，叫聲是野外錄音，都寫明拍攝者；沒有紀錄就不顯示，不會用畫的補。查詢時只送出四捨五入到約一公里的位置。點頁首的動物頭像，或今天頁下方的大圖就能打開；還能看其他月份、最近三週新拍到的，以及七股等地的官方直播。','Apakah "Satwa di sekitar" itu nyata','Ya. Semua berasal dari iNaturalist: catatan nyata dengan tanggal, difoto orang di sekitar dan jenisnya diperiksa pengamat lain. Video dan suara adalah rekaman asli jenis yang sama. Lokasi yang dikirim dibulatkan sekitar satu kilometer.','wild','看看附近有誰','Lihat satwa','生態 動物 鳥 花 開花 黑面琵鷺 叫聲 直播 真實 satwa burung bunga suara'],
 ['moon','晚上全景裡的星星是真的嗎','是。星星、行星和月亮依現在的時間、你的位置、看過去的方向計算，月亮的圓缺和傾斜也照當天。白天按「夜晚」會看到今晚九點的天空。點一下星星的名字，會說它在哪個方向、多高，並畫出星座；雲太多就不標。天氣頁的 24 小時天空也是：白天用符合那一小時天氣的實拍天空接起來，晚上每顆星畫在它經過正南方的那一刻，拖到夜裡看得到當時真正的月亮圓缺。','Apakah bintang di panorama malam itu nyata','Ya. Bintang, planet, dan bulan dihitung untuk waktu, lokasi, dan arah pandang Anda. Ketuk nama bintang untuk melihat arah, tinggi, dan garis rasinya. Pita langit 24 jam di halaman Cuaca juga memakai foto langit asli, bintang yang benar, dan fase bulan sebenarnya.','night','看今晚的星空','Lihat langit malam','星星 月亮 星座 行星 木星 夜晚 夜空 bintang bulan planet rasi'],
 ['sunset','背景的風景是哪裡','是你附近的真實景點照片，天空和光線會跟著現在的天氣變。點頁首的小圓窗或今天頁的「進入全景」就能走進去看：左右滑看四周、換別的景點、試試夕陽或下雨，也能把喜歡的固定當背景。看過的照片會留在手機裡，不會一直重新下載。','Pemandangan latar itu di mana','Foto asli tempat menarik di sekitar Anda; langit dan cahayanya mengikuti cuaca saat ini. Ketuk jendela bulat di bagian atas atau tombol Panorama di Hari ini untuk melihat sekeliling, berganti tempat, atau menjadikannya latar tetap.','vista','進入全景','Buka panorama','全景 地標 景點 照片 桌面 背景 固定'],
 ['bell','警報太多，或收不到通知','到天氣警報，每一種都能分開關「畫面橫幅」和「手機通知」，也能測試通知。關掉 App 之後能不能收到，要看手機的背景限制；iPhone 要先加到主畫面才能開通知。','Peringatan terlalu banyak atau tidak masuk','Setiap jenis bisa diatur terpisah untuk spanduk dan notifikasi. Saat aplikasi tertutup, tergantung batasan latar belakang ponsel.','a:prefs','打開天氣警報','Atur peringatan','地震 颱風 橫幅 推播'],
 ['shield','特報有沒有包含我這裡','看的是氣象署逐鄉鎮的名單，不是只看縣市。名單裡有你的鄉鎮才會警告和推播；只有同縣市別的地方時，天氣頁會寫範圍在哪裡，不推播。圓點的顏色就是官方燈號。大雷雨即時訊息只畫一小塊範圍，通常有效一小時。','Apakah peringatan berlaku di tempat saya','Aplikasi memakai daftar kecamatan resmi CWA, bukan hanya kabupaten. Notifikasi dikirim hanya jika kecamatan Anda ada di daftar. Warna titik adalah level resmi. Info hujan petir biasanya berlaku satu jam.','tab:weather','打開天氣','Buka cuaca','強風 大雨 豪雨 低溫 高溫 濃霧 雷雨 警報 燈號'],
 ['wave','看滿潮、乾潮','天氣頁往下有最近海岸測站的潮汐，點進去可以滑動看一整天的水位和七天預報。','Melihat pasang surut','Di halaman Cuaca ada stasiun pantai terdekat dengan prakiraan 7 hari.','tab:weather','打開天氣','Buka cuaca','潮汐 釣魚 海邊'],
]],
['分享、手機與帳號','Berbagi & akun',[
 ['plane','把班表傳給家人','分享班表有兩種：月曆海報含你的假別與事項；手機桌布只有班別和節日，適合放鎖定畫面。都有三種風格。','Mengirim jadwal ke keluarga','Dua jenis: poster bulanan (termasuk cuti Anda) dan wallpaper ponsel (hanya shift dan hari libur). Tiga gaya warna.','a:share','分享班表','Bagikan','桌布 海報 圖片 PNG'],
 ['compass','把 App 放到手機桌面','用 Chrome 打開，選單裡選「加到主畫面」；iPhone 用 Safari 的分享選單。裝好後長按桌面圖示，會出現「今日顯示」和「立體雷達」兩個捷徑。','Memasang di layar utama','Chrome: menu → Tambahkan ke layar utama. iPhone: Safari → Bagikan. Tekan lama ikon untuk pintasan "Layar hari ini" dan "Radar 3D".','','','','安裝 捷徑 主畫面'],
 ['user','換手機，資料會不見嗎','用同一個 Google 帳號登入就會回來：輪班、請假、備註、特休、警報設定都有。薪資也會同步，但只有你本人讀得到。','Ganti ponsel, data hilang?','Masuk dengan akun Google yang sama dan data kembali. Data gaji hanya bisa dibaca oleh Anda.','tab:more','打開更多','Buka lainnya','備份 同步 登入'],
 ['gear','太亮、太吵，或想省電','「更多 → 畫面與聲音」可以固定日間或夜間、開關聲音；「天氣警報」最下面可以關掉動畫與音效。','Terlalu terang, berisik, atau ingin hemat baterai','Lainnya → Tampilan & suara untuk mode siang/malam dan suara; matikan animasi di bagian bawah Peringatan cuaca.','tab:more','打開更多','Buka lainnya','夜間 音效 動畫 耗電'],
]]];
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
function match(item,q){const w=norm(q);return !w||norm([item[1],item[2],item[3],item[4],item[8],item[9]||'',item[10]||''].flat().join(' ')).includes(w)}
root.MyShiftHelp={items:HELP,match};
root.rHelp=function(){
  const zh=lang==='zh',ans=(a,extra)=>(Array.isArray(a)?`<ol>${a.map(x=>`<li>${x}</li>`).join('')}</ol>`:`<p>${a}</p>`)+(extra?`<p>${extra}</p>`:'');
  const one=(q,c,i)=>`<details data-help="${c}.${i}"><summary>${obj(q[0],40)}<span>${zh?q[1]:q[3]}</span>${uiIcon('chevron',15)}</summary><div class="x-hans">${ans(zh?q[2]:q[4],zh?q[9]:q[10])}${q[5]?`<button type="button" class="x-hgo" data-help-go="${q[5]}">${zh?q[6]:q[7]}${uiIcon('chevron',15)}</button>`:''}</div></details>`;
  const shift=(k,n,l)=>`<div class="v4-s-${k}">${obj(n,36)}${l}</div>`;
  return `<div class="modal-bg" data-a="closeH"><div class="modal-sheet help-sheet v4-sheet v4-help x-help" role="dialog" aria-modal="true" aria-label="${zh?'使用說明':'Panduan'}" onclick="event.stopPropagation()"><div class="modal-handle"></div>
  <header class="x-hhead"><div><h2 class="modal-title">${zh?'想做什麼？':'Mau apa?'}</h2><p>${zh?'點一題看答案，可以直接打開那個功能':'Ketuk untuk melihat jawaban dan membukanya'}</p></div>${obj('book',58)}</header>
  <input type="search" class="x-hq" data-help-q maxlength="40" autocomplete="off" placeholder="${zh?'找關鍵字，例如：調班、夜點、桌布':'Cari, misalnya: cuti, gaji'}" aria-label="${zh?'搜尋使用說明':'Cari panduan'}">
  <p class="x-hnone" hidden>${zh?'找不到這個關鍵字。換個說法試試，例如「請假」「下雨」「薪資」。':'Tidak ditemukan. Coba kata lain.'}</p>
  ${HELP.map((g,c)=>`<div data-help-group="${c}"><h3 class="x-hcat">${zh?g[0]:g[1]}</h3>${g[2].map((q,i)=>one(q,c,i)).join('')}</div>`).join('')}
  <div data-help-extra><h3 class="x-hcat">${zh?'顏色與記號':'Warna & tanda'}</h3><div class="x-legend">${shift('early','sun',zh?'早班':'Pagi')}${shift('mid','sunset',zh?'中班':'Siang')}${shift('night','moon',zh?'晚班':'Malam')}${shift('off','mug',zh?'休假':'Libur')}</div>
   <div class="x-marks"><div><b class="d now">24</b>${zh?'今天':'Hari ini'}</div><div><b class="d red">25</b>${zh?'週末或放假日':'Akhir pekan / libur'}</div>${[['pay','發薪','Gaji'],['trophy','績效獎金','Bonus'],['meeting','班股會議','Rapat'],['health','體檢','Medis'],['annual','特休','Cuti tahunan'],['note','備註','Memo'],['noot','未加班','Tanpa lembur'],['lantern','節慶','Hari raya']].map(q=>`<div>${obj(q[0],34)}${zh?q[1]:q[2]}</div>`).join('')}</div>
  <h3 class="x-hcat">${zh?'切換單位':'Ganti Unit'}</h3><section class="v4-card"><div class="v4-inline"><select id="unitHelpChg"${unitConfigAvailable()?'':' disabled'} aria-label="${zh?'切換單位':'Ganti Unit'}"><option value="">${zh?'-- 無 --':'-- None --'}</option>${isAdmin()?`<option value="__all"${S.unit==='__all'?' selected':''}>${zh?'全部單位':'Semua Unit'}</option>`:''}${getUnits().map(u=>`<option value="${esc(u)}"${S.unit===u?' selected':''}>${esc(u)}</option>`).join('')}</select><button class="v4-btn primary" data-a="chUnit" data-target="unitHelpChg"${unitConfigAvailable()?'':' disabled'}>${zh?'確認':'OK'}</button></div>${unitConfigStatusHtml('unitHelpConfigHint')}</section></div>
  <button class="modal-done v4-btn primary wide" data-a="closeH">${t('done')}</button>
  <button class="modal-done v4-btn danger wide" data-a="reset">${zh?'重新設定輪班':'Atur ulang jadwal'}</button></div></div>`;
};
if(typeof document==='undefined'||!document.addEventListener)return;
/* 打開某個功能：先關掉說明，再走和按鈕相同的路徑 */
function go(to){
  S.showH=false;render();
  setTimeout(()=>{
    const act=a=>handle({currentTarget:{dataset:{a}}}),[k,v]=to.split(':');
    if(k==='a')act(v);else if(k==='tab')act({calendar:'tabCalendar',pay:'tabPay',weather:'tabWeather',more:'tabMore'}[v]);else if(k==='date')handle({currentTarget:{dataset:{a:'openDate',y:TY,m:TM,d:TD}}});
    else if(k==='wx'){if(wxData)showWxDetail();else act('tabWeather')}else if(k==='loc')openWxLocation();else if(k==='radar')location.href='radar2.html';else if(k==='glance')location.href='index.html?w=1';else if(k==='vista')window.MyShiftVista?.enter();else if(k==='theatre')window.MyShiftVista?.enter('play');else if(k==='night')window.MyShiftVista?.enter('night');else if(k==='wild')window.MyShiftWild?.open();else if(k==='find'){const b=document.createElement('button');b.hidden=true;b.setAttribute('data-find','');document.body.append(b);b.click();b.remove()}
  },90);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-help-go]');if(b){e.preventDefault();go(b.dataset.helpGo)}},true);
document.addEventListener('input',e=>{
  const q=e.target;if(!q.matches||!q.matches('[data-help-q]'))return;const box=q.closest('.x-help');let any=false;const on=!!q.value.trim();
  box.querySelectorAll('[data-help-group]').forEach(g=>{let some=false;g.querySelectorAll('[data-help]').forEach(d=>{const[c,i]=d.dataset.help.split('.').map(Number),hit=match(HELP[c][2][i],q.value);d.hidden=!hit;if(hit)some=true});g.hidden=!some;any=any||some});
  box.querySelector('[data-help-extra]').hidden=on;box.querySelector('.x-hnone').hidden=any;
});
if(typeof render==='function')render();
})();
