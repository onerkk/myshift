# 在地實景的來源與授權

- **景點照片**：全部來自維基共享資源（Wikimedia Commons），不存放在這個專案裡，由使用者的手機直接讀取。App 的全景畫面會顯示每張照片的作者與授權。畫面中的天空、光線、雨霧是模擬，不是拍攝當時的樣子。
- **`m/*.webp`**：由對應照片計算出的天空遮罩與景深圖，屬於衍生作品，沿用下表中該照片的授權。景深使用 Depth Anything V2 Small（Apache-2.0），天空分割使用 skyseg（MIT），水面與鋪面使用 EoMT-L（ADE20K 語意分割，MIT）。照片上緣切斷的樹，樹冠是用同一張照片裡同一棵樹的葉子往上補的。
- **`sky/*.webp`**：Poly Haven 的天空全景，CC0：rustig_koppie、kloofendal_48d_partly_cloudy、sunflowers、mud_road、overcast_soil、kloppenheim_06、citrus_orchard_road、qwantani_dusk_2（puresky 版本；從 16K 原圖裁切、調整色調並壓縮，`-hd` 是全景用的 3072 像素版）。
- **`home.webp`、`plate-*.webp`**：北門井仔腳瓦盤鹽田，攝影 RJ Hsiao，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，[原始頁面](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%96%80%E4%BA%95%E4%BB%94%E8%85%B3%E7%93%A6%E7%9B%A4%E9%B9%BD%E7%94%B0_4_2018-04-21.jpg)。還不知道位置時的底圖；`plate-*` 是同一張照片接上 Poly Haven 天空、調整光線後的樣子，給不支援 WebGL 的瀏覽器用。衍生圖沿用 CC BY-SA 4.0。
- **`bolts.webp`**：真的落雷。NASA 甘迺迪太空中心 39B 發射台監測攝影機拍到的四次閃電（2022-06-10 的 KSC-20220610-PH-NAS01_0005、_0007、_0009，2022-09-12 的 KSC-20220912-PH-NAS01_0004），公有領域，[NASA 影像庫](https://images.nasa.gov/details/KSC-20220610-PH-NAS01_0005)。只扣掉背景天空並裁到地平線（`scripts/scene/bolts.py`），形狀沒有重畫。
- **`t/*.webp`**：「更多」裡天氣與時段的小預覽，是 App 自己的全景畫面縮小而成，底圖同上（北門井仔腳瓦盤鹽田，攝影 RJ Hsiao，CC BY-SA 4.0）；天空為 Poly Haven（CC0），`storm.webp` 的閃電是 NASA 的落雷照片，雨、雪、霧由程式繪製；`day.webp` 裡飛過的紅隼取自 `wild/a/`，作者見 `wild/CREDITS.md`。衍生圖沿用 CC BY-SA 4.0。
- **分享的海報與桌布**：底圖是使用者附近那個景點的照片（下表），天空為 Poly Haven（CC0），圖上印出地名、攝影者與授權；衍生圖沿用該照片的授權。
- **`stars.json`**：恆星取自 [HYG 星表](https://github.com/astronexus/HYG-Database)（David Nash，CC BY-SA 4.0；依巴谷、耶魯亮星、格利澤三份星表的整合），只留 4.75 等以上並壓縮，沿用同一授權。星座連線取自 [d3-celestial](https://github.com/ofrohn/d3-celestial)（Olaf Frohn，BSD-3-Clause）。
- **`cells.webp`**：班表每一天那格的天氣用的小圖（`scripts/scene/cells.py`）。四塊天空、閃電和月亮取自本資料夾的 `sky/`、`bolts.webp`、`moon.webp`，來源同上下各條；窗上的冰是真的窗霜照片 [Window frost 2015 02.jpg](https://commons.wikimedia.org/wiki/File:Window_frost_2015_02.jpg)，Tsyganov Sergey 拍攝，CC0。
- **`moon.webp`**：NASA 月球勘測軌道飛行器（LROC）的月面影像，投影成從地球看到的正面。
- **`images/news/*.webp`**：「換了什麼」的小圖，是 App 自己的畫面。`share.webp` 的底圖是義竹翁清江宅（LLTT，CC BY-SA 4.0），衍生圖沿用 CC BY-SA 4.0；`place.webp` 是大屯山（Peellden，CC BY-SA 3.0），衍生圖沿用 CC BY-SA 3.0；兩張的天空為 Poly Haven（CC0）。`tide.webp` 是布袋第三漁港（Taiwankengo，CC BY-SA 4.0），衍生圖沿用 CC BY-SA 4.0。`birds.webp` 裡的鹽水大眾廟由 Outlookxp 拍攝（CC BY-SA 4.0，見下表），大白鷺取自 LiCheng Shih 的影片（CC BY 2.0），天空為 Poly Haven（CC0）；衍生圖沿用 CC BY-SA 4.0。`sky.webp` 的月面為 NASA 影像。`bolt.webp` 為北門井仔腳瓦盤鹽田（RJ Hsiao，CC BY-SA 4.0）加上 NASA 的落雷照片。`hour.webp` 為鹽水大眾廟（Outlookxp，CC BY-SA 4.0），天空為 Poly Haven（CC0）。
- **景點名稱與座標**：Wikidata（CC0）。介紹文字開啟時才從維基百科讀取（CC BY-SA）。
- 授權條款全文：CC BY 與 CC BY-SA 見 https://creativecommons.org/licenses/ ；CC0 見 https://creativecommons.org/publicdomain/zero/1.0/ 。

| 景點 | 照片 | 作者 | 授權 |
|---|---|---|---|
| 安平古堡 | [Tainan Taiwan Fort-Zeelandia-01.jpg](https://commons.wikimedia.org/wiki/File:Tainan_Taiwan_Fort-Zeelandia-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 臺南孔子廟 | [Confucius Temple Tainan - Ta Cheng Hall 臺南孔廟大成殿 (2026) - img 06.jpg](https://commons.wikimedia.org/wiki/File:Confucius_Temple_Tainan_-_Ta_Cheng_Hall_%E8%87%BA%E5%8D%97%E5%AD%94%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF_%282026%29_-_img_06.jpg) | Chainwit. | CC BY 4.0 |
| 中正紀念堂 | [Chiang Kai-shek memorial amk.jpg](https://commons.wikimedia.org/wiki/File:Chiang_Kai-shek_memorial_amk.jpg) | AngMoKio | CC BY-SA 3.0 |
| 澎湖南方四島國家公園 | [DongJi Island (21359619055).jpg](https://commons.wikimedia.org/wiki/File:DongJi_Island_%2821359619055%29.jpg) | 白士 李 | CC BY 2.0 |
| 總統府 | [Taipei Taiwan Presidential-Office-Building-01.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Taiwan_Presidential-Office-Building-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 鵝鑾鼻燈塔 | [Eluanbi Lighthouse 20240918-3.jpg](https://commons.wikimedia.org/wiki/File:Eluanbi_Lighthouse_20240918-3.jpg) | Suicasmo | CC BY-SA 4.0 |
| 大屯火山群 | [Mount Qixing under clear sky on 13th February 2016.jpg](https://commons.wikimedia.org/wiki/File:Mount_Qixing_under_clear_sky_on_13th_February_2016.jpg) | Wei-Te Wong | CC BY-SA 2.0 |
| 花東縱谷 | [983, Taiwan, 花蓮縣富里鄉新興村 - panoramio (29).jpg](https://commons.wikimedia.org/wiki/File:983%2C_Taiwan%2C_%E8%8A%B1%E8%93%AE%E7%B8%A3%E5%AF%8C%E9%87%8C%E9%84%89%E6%96%B0%E8%88%88%E6%9D%91_-_panoramio_%2829%29.jpg) | 徐月春 | CC BY 3.0 |
| 高雄孔子廟 | [Kaohsiung Taiwan Kaohsiung-Confucius-Temple-01.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Taiwan_Kaohsiung-Confucius-Temple-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 觀音山 | [新北市 觀音山 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8C%97%E5%B8%82_%E8%A7%80%E9%9F%B3%E5%B1%B1_-_panoramio.jpg) | Chi-Hung Lin | CC BY-SA 3.0 |
| 富貴角燈塔 | [富貴角燈塔DSC 6721.JPG](https://commons.wikimedia.org/wiki/File:%E5%AF%8C%E8%B2%B4%E8%A7%92%E7%87%88%E5%A1%94DSC_6721.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 三貂角燈塔 | [三貂角燈塔FUJI7869.JPG](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E8%B2%82%E8%A7%92%E7%87%88%E5%A1%94FUJI7869.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 烏山頭水庫 | [2025年烏山頭水庫大壩石堤02.jpg](https://commons.wikimedia.org/wiki/File:2025%E5%B9%B4%E7%83%8F%E5%B1%B1%E9%A0%AD%E6%B0%B4%E5%BA%AB%E5%A4%A7%E5%A3%A9%E7%9F%B3%E5%A0%A402.jpg) | Mrmarkertw | CC BY 4.0 |
| 彭佳嶼燈塔 | [彭佳嶼燈塔 IMGP8608 (4789496016).jpg](https://commons.wikimedia.org/wiki/File:%E5%BD%AD%E4%BD%B3%E5%B6%BC%E7%87%88%E5%A1%94_IMGP8608_%284789496016%29.jpg) | Yee's photo | CC BY-SA 2.0 |
| 東莒島燈塔 | [馬祖東筥 東莒燈塔 (25017362077).jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%AC%E7%A5%96%E6%9D%B1%E7%AD%A5_%E6%9D%B1%E8%8E%92%E7%87%88%E5%A1%94_%2825017362077%29.jpg) | 大頭家族 from Taipei, Taiwan | CC BY-SA 2.0 |
| 高雄85大樓 | [20160531 Kaohsiung Harbor Skyline.jpg](https://commons.wikimedia.org/wiki/File:20160531_Kaohsiung_Harbor_Skyline.jpg) | dennis | CC BY-SA 2.0 |
| 玉山主峰 | [Yushan Main Peak seen from Dongpu Mountain in the afternoon on 28 January 2017.jpg](https://commons.wikimedia.org/wiki/File:Yushan_Main_Peak_seen_from_Dongpu_Mountain_in_the_afternoon_on_28_January_2017.jpg) | Chi-Hung Lin | CC BY-SA 2.0 |
| 壽山 | [2017 NSYSU bay1.jpg](https://commons.wikimedia.org/wiki/File:2017_NSYSU_bay1.jpg) | 黃明寶 | CC BY-SA 4.0 |
| 新光人壽保險摩天大樓 | [228 Memorial Park, Shin Kong Life Tower and Fubon Chengzhong Building 20120212.jpg](https://commons.wikimedia.org/wiki/File:228_Memorial_Park%2C_Shin_Kong_Life_Tower_and_Fubon_Chengzhong_Building_20120212.jpg) | lienyuan lee | CC BY 3.0 |
| 日月潭 | [Sonne-Mond-See Blick auf den Sonne-Mond-See 3.jpg](https://commons.wikimedia.org/wiki/File:Sonne-Mond-See_Blick_auf_den_Sonne-Mond-See_3.jpg) | Zairon | CC BY-SA 4.0 |
| 台北101 | [Taipei 101 from Xiangshan 20250731.jpg](https://commons.wikimedia.org/wiki/File:Taipei_101_from_Xiangshan_20250731.jpg) | User:Sinsyuan | CC BY-SA 4.0 |
| 古崗湖 | [古岗湖 - Gugang Lake - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%A4%E5%B2%97%E6%B9%96_-_Gugang_Lake_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 台中清真寺 | [Taichung Mosque November 2023.jpg](https://commons.wikimedia.org/wiki/File:Taichung_Mosque_November_2023.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 目斗嶼 | [澎湖目斗嶼燈塔.jpg](https://commons.wikimedia.org/wiki/File:%E6%BE%8E%E6%B9%96%E7%9B%AE%E6%96%97%E5%B6%BC%E7%87%88%E5%A1%94.jpg) | Mimicat1531 | CC BY-SA 3.0 |
| 陽明山國家公園 | [Yangmingshan National Park - Chien Ying Lee - 01.jpg](https://commons.wikimedia.org/wiki/File:Yangmingshan_National_Park_-_Chien_Ying_Lee_-_01.jpg) | H8010110 | CC BY-SA 4.0 |
| 中央山脈 | [Meilun River 美崙溪 （Hualien, Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Meilun_River_%E7%BE%8E%E5%B4%99%E6%BA%AA_%EF%BC%88Hualien%2C_Taiwan%29.jpg) | GeoEvan (www.polgeonow.com) | CC BY 4.0 |
| 艋舺龍山寺 | [台北市艋舺龍山寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8C%97%E5%B8%82%E8%89%8B%E8%88%BA%E9%BE%8D%E5%B1%B1%E5%AF%BA.jpg) | Goranq | CC BY-SA 3.0 |
| 高登島 | [凉亭和高登岛 - Pavilion and Gaodeng Island - 2015.05 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%87%89%E4%BA%AD%E5%92%8C%E9%AB%98%E7%99%BB%E5%B2%9B_-_Pavilion_and_Gaodeng_Island_-_2015.05_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 七星潭海灘 | [2004.02.01.七星潭 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:2004.02.01.%E4%B8%83%E6%98%9F%E6%BD%AD_-_panoramio.jpg) | MickeyDisney | CC BY-SA 3.0 |
| 關山 | [Summit of Guan Mountain.jpg](https://commons.wikimedia.org/wiki/File:Summit_of_Guan_Mountain.jpg) | Elsie Lin | CC BY-SA 2.0 |
| 海岸山脈 | [東海岸的風景 小野柳.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E6%B5%B7%E5%B2%B8%E7%9A%84%E9%A2%A8%E6%99%AF_%E5%B0%8F%E9%87%8E%E6%9F%B3.jpg) | Hatsune0831 | CC BY-SA 4.0 |
| 桃山 | [Mt Tao summit seen from Wuling Farm.jpg](https://commons.wikimedia.org/wiki/File:Mt_Tao_summit_seen_from_Wuling_Farm.jpg) | YangChen(TW) | CC BY 2.0 |
| 三貂角 | [Lighthouse at Sandiaojiao with Gueishan Island in the hazy background.jpg](https://commons.wikimedia.org/wiki/File:Lighthouse_at_Sandiaojiao_with_Gueishan_Island_in_the_hazy_background.jpg) | MiNe | CC BY 2.0 |
| 蓮池潭 | [Kaohsiung Lianchitan ( WEI, WAN-CHEN ).jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Lianchitan_%28_WEI%2C_WAN-CHEN_%29.jpg) | WEI, WAN-CHEN（魏琬臻） | CC BY-SA 4.0 |
| 雪霸國家公園 | [Shei-Pa National Park+cwtu+005.jpg](https://commons.wikimedia.org/wiki/File:Shei-Pa_National_Park%2Bcwtu%2B005.jpg) | Chengwei Tu | CC BY-SA 4.0 |
| 鼻頭角 | [Military radar station on top of a hill seen from the trail in Bitou Cape Park.jpg](https://commons.wikimedia.org/wiki/File:Military_radar_station_on_top_of_a_hill_seen_from_the_trail_in_Bitou_Cape_Park.jpg) | xiangyang17 | CC BY 2.0 |
| 大霸尖山 | [DabajianMountain.jpg](https://commons.wikimedia.org/wiki/File:DabajianMountain.jpg) | Peellden | CC BY-SA 3.0 |
| 墾丁國家公園 | [Kenting National Park+LiTungFeng+(WPDA9286 )(5).jpg](https://commons.wikimedia.org/wiki/File:Kenting_National_Park%2BLiTungFeng%2B%28WPDA9286_%29%285%29.jpg) | LiTungFeng | CC BY-SA 4.0 |
| 自由廣場 | [Taiwan 2009 Taipei Liberty Plaza Gateway at Chian Kai Shek Cultural Center FRD 7312.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_2009_Taipei_Liberty_Plaza_Gateway_at_Chian_Kai_Shek_Cultural_Center_FRD_7312.jpg) | Fred Hsu | CC BY-SA 3.0 |
| 秀姑巒山 | [Siougulan.JPG](https://commons.wikimedia.org/wiki/File:Siougulan.JPG) | Kailing3 | CC BY 3.0 |
| 延平郡王祠 | [Tainan Taiwan Koxingas-Shrine-01.jpg](https://commons.wikimedia.org/wiki/File:Tainan_Taiwan_Koxingas-Shrine-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 4.0 |
| 七星山 | [Chihsingshan, Tatun volcanoes.jpg](https://commons.wikimedia.org/wiki/File:Chihsingshan%2C_Tatun_volcanoes.jpg) | peellden | CC BY-SA 3.0 |
| 清水斷崖 | [Taiwan 2009 CingShui Cliffs on SuHua Highway FRD 6762 Pano Extracted.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_2009_CingShui_Cliffs_on_SuHua_Highway_FRD_6762_Pano_Extracted.jpg) | Fred Hsu | CC BY-SA 3.0 |
| 野柳岬 | [Yehliu Cape 20041113.jpg](https://commons.wikimedia.org/wiki/File:Yehliu_Cape_20041113.jpg) | peellden | CC BY-SA 3.0 |
| 雪山 | [IMGP3241-雪山.jpg](https://commons.wikimedia.org/wiki/File:IMGP3241-%E9%9B%AA%E5%B1%B1.jpg) | 庭富 | CC BY-SA 4.0 |
| 半屏山 | [Mt Ban Ping.jpg](https://commons.wikimedia.org/wiki/File:Mt_Ban_Ping.jpg) | Peellden | CC BY-SA 3.0 |
| 雪山山脈 | [北插天山.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E6%8F%92%E5%A4%A9%E5%B1%B1.jpg) | peellden | CC BY-SA 3.0 |
| 佛光山佛陀紀念館 | [Fo Guang Shan Buddha Museum 佛光山佛陀紀念館 .jpg](https://commons.wikimedia.org/wiki/File:Fo_Guang_Shan_Buddha_Museum_%E4%BD%9B%E5%85%89%E5%B1%B1%E4%BD%9B%E9%99%80%E7%B4%80%E5%BF%B5%E9%A4%A8_.jpg) | Huicheng1967 | CC BY-SA 4.0 |
| 南湖大山 | [NanhuMountain 02.jpg](https://commons.wikimedia.org/wiki/File:NanhuMountain_02.jpg) | Peellden | CC BY-SA 3.0 |
| 基隆嶼 | [Keelung Island 001.JPG](https://commons.wikimedia.org/wiki/File:Keelung_Island_001.JPG) | Bigmorr | Public domain |
| 紅毛城 | [台北Taipei-紅毛城-安東尼堡.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8C%97Taipei-%E7%B4%85%E6%AF%9B%E5%9F%8E-%E5%AE%89%E6%9D%B1%E5%B0%BC%E5%A0%A1.jpg) | Blowing Puffer Fish | CC BY 2.0 |
| 赤崁樓 | [Chihkan Tower night.JPG](https://commons.wikimedia.org/wiki/File:Chihkan_Tower_night.JPG) | Koika | CC BY-SA 3.0 |
| 大劍山 | [Mt.Dajian 20170702.jpg](https://commons.wikimedia.org/wiki/File:Mt.Dajian_20170702.jpg) | Peellden | CC BY-SA 4.0 |
| 北大武山 | [Dawu Mt+Hunag Chung Yu黃中佑+17755.jpg](https://commons.wikimedia.org/wiki/File:Dawu_Mt%2BHunag_Chung_Yu%E9%BB%83%E4%B8%AD%E4%BD%91%2B17755.jpg) | Huang Chung Yu | CC BY-SA 4.0 |
| 綠島燈塔 | [Lu-tao lighthouse.JPG](https://commons.wikimedia.org/wiki/File:Lu-tao_lighthouse.JPG) | Ying-lung LU | CC BY-SA 3.0 |
| 菁寮天主堂 | [菁寮天主堂.jpg](https://commons.wikimedia.org/wiki/File:%E8%8F%81%E5%AF%AE%E5%A4%A9%E4%B8%BB%E5%A0%82.jpg) | Tcj Space photo | CC BY-SA 4.0 |
| 高雄燈塔 | [旗後燈塔.JPG](https://commons.wikimedia.org/wiki/File:%E6%97%97%E5%BE%8C%E7%87%88%E5%A1%94.JPG) | 小鄧 | Public domain |
| 拉魯島 | [2013年8月19日拉魯島遠眺.JPG](https://commons.wikimedia.org/wiki/File:2013%E5%B9%B48%E6%9C%8819%E6%97%A5%E6%8B%89%E9%AD%AF%E5%B3%B6%E9%81%A0%E7%9C%BA.JPG) | Ckbubutp | CC BY-SA 3.0 |
| 貓鼻頭 | [貓鼻頭海岸線.jpg](https://commons.wikimedia.org/wiki/File:%E8%B2%93%E9%BC%BB%E9%A0%AD%E6%B5%B7%E5%B2%B8%E7%B7%9A.jpg) | Sang-Shiuan, Sun | CC BY-SA 4.0 |
| 大屯山 | [MountainDaTun.jpg](https://commons.wikimedia.org/wiki/File:MountainDaTun.jpg) | Peellden | CC BY-SA 3.0 |
| 屏風山 | [Taiwan Central Cross Island Highway 36.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_Central_Cross_Island_Highway_36.jpg) | Zairon | CC BY-SA 4.0 |
| 綠島 | [台東綠島鄉 哈巴狗與睡美人岩.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E6%9D%B1%E7%B6%A0%E5%B3%B6%E9%84%89_%E5%93%88%E5%B7%B4%E7%8B%97%E8%88%87%E7%9D%A1%E7%BE%8E%E4%BA%BA%E5%B2%A9.jpg) | 東部海岸國家風景區管理處 | CC BY 4.0 |
| 中央尖山 | [CentralRangePoint.jpg](https://commons.wikimedia.org/wiki/File:CentralRangePoint.jpg) | Peellden | CC BY-SA 3.0 |
| 能高山 | [NengGauMountain.jpg](https://commons.wikimedia.org/wiki/File:NengGauMountain.jpg) | Peellden | Public domain |
| 金門國家公園 | [Kinmen National Park 20140830.JPG](https://commons.wikimedia.org/wiki/File:Kinmen_National_Park_20140830.JPG) | 颐园新居 | CC BY-SA 4.0 |
| 高美濕地 | [高美溼地的黑灰白之美.jpg](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E7%BE%8E%E6%BA%BC%E5%9C%B0%E7%9A%84%E9%BB%91%E7%81%B0%E7%99%BD%E4%B9%8B%E7%BE%8E.jpg) | Lin Wen Hung | CC BY-SA 4.0 |
| 奇美博物館 | [Chimei Museum 奇美博物館 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:Chimei_Museum_%E5%A5%87%E7%BE%8E%E5%8D%9A%E7%89%A9%E9%A4%A8_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 瀰濃東門樓 | [Meinong East Gate Tower front view 20150124.jpg](https://commons.wikimedia.org/wiki/File:Meinong_East_Gate_Tower_front_view_20150124.jpg) | Peellden | CC BY-SA 4.0 |
| 阿里山山脈 | [Alishan Range 20230118.jpg](https://commons.wikimedia.org/wiki/File:Alishan_Range_20230118.jpg) | Jirka Matousek | CC BY 2.0 |
| 淡水港燈塔 | [淡水港燈塔.JPG](https://commons.wikimedia.org/wiki/File:%E6%B7%A1%E6%B0%B4%E6%B8%AF%E7%87%88%E5%A1%94.JPG) | Ianbu | CC BY-SA 4.0 |
| 目斗嶼燈塔 | [澎湖-目斗嶼燈塔4.jpg](https://commons.wikimedia.org/wiki/File:%E6%BE%8E%E6%B9%96-%E7%9B%AE%E6%96%97%E5%B6%BC%E7%87%88%E5%A1%944.jpg) | Mimicat1531 | CC BY-SA 3.0 |
| 蘭嶼 | [06.21 副總統參訪「野銀部落地下屋」 (50029231857).jpg](https://commons.wikimedia.org/wiki/File:06.21_%E5%89%AF%E7%B8%BD%E7%B5%B1%E5%8F%83%E8%A8%AA%E3%80%8C%E9%87%8E%E9%8A%80%E9%83%A8%E8%90%BD%E5%9C%B0%E4%B8%8B%E5%B1%8B%E3%80%8D_%2850029231857%29.jpg) | 總統府 | CC BY 2.0 |
| 太湖 | [金门太湖 - Taihu Lake - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E9%97%A8%E5%A4%AA%E6%B9%96_-_Taihu_Lake_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 觀霧國家森林遊樂區 | [Shei-pa Chiang ChengLin 03.jpg](https://commons.wikimedia.org/wiki/File:Shei-pa_Chiang_ChengLin_03.jpg) | Chiang,Cheng-Lin | CC BY-SA 4.0 |
| 鳳儀書院 | [Fongyi Tutorial Academy, Front Square, Fongshan District, Kaohsiung City (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Fongyi_Tutorial_Academy%2C_Front_Square%2C_Fongshan_District%2C_Kaohsiung_City_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 4.0 |
| 火炎山 | [17750 kkshe 01.jpg](https://commons.wikimedia.org/wiki/File:17750_kkshe_01.jpg) | Kkshen3352 | CC BY-SA 4.0 |
| 員貝嶼 | [員貝海堤 Yuanbei bank.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%A1%E8%B2%9D%E6%B5%B7%E5%A0%A4_Yuanbei_bank.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 漁翁島燈塔 | [漁翁島燈塔 01.JPG](https://commons.wikimedia.org/wiki/File:%E6%BC%81%E7%BF%81%E5%B3%B6%E7%87%88%E5%A1%94_01.JPG) | Jill11tw | CC BY-SA 3.0 |
| 明池國家森林遊樂區 | [Green landscape with lake in Mingchih Forest Recreation Area.jpg](https://commons.wikimedia.org/wiki/File:Green_landscape_with_lake_in_Mingchih_Forest_Recreation_Area.jpg) | Jiashiang | CC BY 2.0 |
| 翠峰湖 | [Cueifong Lake.jpg](https://commons.wikimedia.org/wiki/File:Cueifong_Lake.jpg) | Yc9660316 | CC BY-SA 4.0 |
| 台江國家公園 | [台江國家公園七股夕照.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E6%B1%9F%E5%9C%8B%E5%AE%B6%E5%85%AC%E5%9C%92%E4%B8%83%E8%82%A1%E5%A4%95%E7%85%A7.jpg) | 洪邵歆 | CC BY-SA 4.0 |
| 行天宮 | [行天宮臺北本宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%A1%8C%E5%A4%A9%E5%AE%AE%E8%87%BA%E5%8C%97%E6%9C%AC%E5%AE%AE.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 奇萊鼻燈塔 | [奇萊鼻燈塔.JPG](https://commons.wikimedia.org/wiki/File:%E5%A5%87%E8%90%8A%E9%BC%BB%E7%87%88%E5%A1%94.JPG) | Fcuk1203 | CC BY-SA 3.0 |
| 大安森林公園 | [Daan Park Ecological Pool West Zone.jpg](https://commons.wikimedia.org/wiki/File:Daan_Park_Ecological_Pool_West_Zone.jpg) | 玄史生 | CC BY-SA 3.0 |
| 白米甕砲台 | [Baimiwong fort (白米甕砲台) (11313783914).jpg](https://commons.wikimedia.org/wiki/File:Baimiwong_fort_%28%E7%99%BD%E7%B1%B3%E7%94%95%E7%A0%B2%E5%8F%B0%29_%2811313783914%29.jpg) | Alexander Synaptic from Toronto, Canada | CC BY-SA 2.0 |
| 蘭潭水庫 | [Cloudy sky over Lantan Lake.jpg](https://commons.wikimedia.org/wiki/File:Cloudy_sky_over_Lantan_Lake.jpg) | Blowing Puffer Fish | CC BY 2.0 |
| 建功嶼 | [建功屿步道 - Footpath to Jiangong Islet - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%BB%BA%E5%8A%9F%E5%B1%BF%E6%AD%A5%E9%81%93_-_Footpath_to_Jiangong_Islet_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 小烏來瀑布 | [2021 Xiao Wulai Waterfall in Fuxing District i.jpg](https://commons.wikimedia.org/wiki/File:2021_Xiao_Wulai_Waterfall_in_Fuxing_District_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 彰化孔子廟 | [彰化孔子廟大成殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%BD%B0%E5%8C%96%E5%AD%94%E5%AD%90%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 和平島 | [2020 Île HePing et le phare de QiuZiShan.jpg](https://commons.wikimedia.org/wiki/File:2020_%C3%8Ele_HePing_et_le_phare_de_QiuZiShan.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 鼻頭角燈塔 | [鼻頭角燈台FUJI5003.JPG](https://commons.wikimedia.org/wiki/File:%E9%BC%BB%E9%A0%AD%E8%A7%92%E7%87%88%E5%8F%B0FUJI5003.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 臺北孔子廟 | [ConfuciusTempleTaipei.jpg](https://commons.wikimedia.org/wiki/File:ConfuciusTempleTaipei.jpg) | Udo Schoene | CC BY-SA 3.0 |
| 無明山 | [Taiwan mountain.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_mountain.jpg) | David121378 | CC BY-SA 4.0 |
| 財團法人台北市松山慈祐宮 | [松山慈祐宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%BE%E5%B1%B1%E6%85%88%E7%A5%90%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 喀拉業山 | [Mt.Kalaye 20161217.jpg](https://commons.wikimedia.org/wiki/File:Mt.Kalaye_20161217.jpg) | Peellden | CC BY-SA 4.0 |
| 船帆石 | [Kenting Hengchun-Township Taiwan Sail-Rock-01.jpg](https://commons.wikimedia.org/wiki/File:Kenting_Hengchun-Township_Taiwan_Sail-Rock-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 臺北植物園 | [Taipei Botanical Garden Greenhouse.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Botanical_Garden_Greenhouse.jpg) | Meiguoren | CC0 |
| 庫哈諾辛山 | [庫哈諾辛山.jpg](https://commons.wikimedia.org/wiki/File:%E5%BA%AB%E5%93%88%E8%AB%BE%E8%BE%9B%E5%B1%B1.jpg) | David121378 | CC BY-SA 4.0 |
| 九九峰 | [East face of Jiujiu Peaks.jpg](https://commons.wikimedia.org/wiki/File:East_face_of_Jiujiu_Peaks.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 基隆山 | [茶壺山望基隆山DSC 0358.jpg](https://commons.wikimedia.org/wiki/File:%E8%8C%B6%E5%A3%BA%E5%B1%B1%E6%9C%9B%E5%9F%BA%E9%9A%86%E5%B1%B1DSC_0358.jpg) | Taiwankengo | CC BY-SA 3.0 |
| 鹽水八角樓 | [鹽水月津八角樓近拍.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E6%9C%88%E6%B4%A5%E5%85%AB%E8%A7%92%E6%A8%93%E8%BF%91%E6%8B%8D.jpg) | Guan Zhen Chen | CC BY-SA 4.0 |
| 加里山 | [Jia Li Shan.jpg](https://commons.wikimedia.org/wiki/File:Jia_Li_Shan.jpg) | Peellden | CC BY-SA 3.0 |
| 大龍峒保安宮 | [大龍峒保安宮20171210 1 (2).jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E9%BE%8D%E5%B3%92%E4%BF%9D%E5%AE%89%E5%AE%AE20171210_1_%282%29.jpg) | 林高志 | CC BY-SA 4.0 |
| 臺中國家歌劇院 | [台中大都會歌劇院 2014.7.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E4%B8%AD%E5%A4%A7%E9%83%BD%E6%9C%83%E6%AD%8C%E5%8A%87%E9%99%A2_2014.7.jpg) | Fcuk1203 | CC BY-SA 4.0 |
| 玉山國家公園 | [Mount Yu Shan - Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Mount_Yu_Shan_-_Taiwan.jpg) | original-uploaded by Kailing3 | CC BY-SA 3.0 |
| 琉球嶼 | [花瓶石.JPG](https://commons.wikimedia.org/wiki/File:%E8%8A%B1%E7%93%B6%E7%9F%B3.JPG) | Jessepylin | CC BY-SA 3.0 |
| 龜山島 | [龜山戴帽-攝影者吳裕隆.jpg](https://commons.wikimedia.org/wiki/File:%E9%BE%9C%E5%B1%B1%E6%88%B4%E5%B8%BD-%E6%94%9D%E5%BD%B1%E8%80%85%E5%90%B3%E8%A3%95%E9%9A%86.jpg) | Neycnsa | CC BY-SA 4.0 |
| 鯉魚潭 | [Taiwan 2009 HuaLien Carp Lake FRD 5321.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_2009_HuaLien_Carp_Lake_FRD_5321.jpg) | Fred Hsu (Wikipedia:User:Fred Hsu on en.wiki | CC BY-SA 3.0 |
| 基隆火山群 | [KeelungMountain 0001.jpg](https://commons.wikimedia.org/wiki/File:KeelungMountain_0001.jpg) | 大摩 Bigmorr | CC BY-SA 3.0 |
| 奇萊主峰 | [MountainChiLai.jpg](https://commons.wikimedia.org/wiki/File:MountainChiLai.jpg) | Peellden | CC BY-SA 3.0 |
| 嘉明湖 | [Jiaming Lake (229618779).jpeg](https://commons.wikimedia.org/wiki/File:Jiaming_Lake_%28229618779%29.jpeg) | Cho Hsun Lu | CC BY 3.0 |
| 蘭陽溪 | [Taiwan LanYang River 2.JPG](https://commons.wikimedia.org/wiki/File:Taiwan_LanYang_River_2.JPG) | vegafish | CC BY-SA 2.5 |
| 大膽島 | [大膽島全景.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E8%86%BD%E5%B3%B6%E5%85%A8%E6%99%AF.jpg) | 金門縣政府 | Attribution |
| 大鵬灣 | [巨鮪來富正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%B7%A8%E9%AE%AA%E4%BE%86%E5%AF%8C%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 翡翠水庫 | [Fetsui Reservoir aerial photography.jpg](https://commons.wikimedia.org/wiki/File:Fetsui_Reservoir_aerial_photography.jpg) | Chi Po-lin | Attribution |
| 太魯閣國家公園 | [Eternal Spring Shrine.jpg](https://commons.wikimedia.org/wiki/File:Eternal_Spring_Shrine.jpg) | lumoplank | CC0 |
| 龍潭大池 | [自龍潭大池南端看龍潭南天宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%AA%E9%BE%8D%E6%BD%AD%E5%A4%A7%E6%B1%A0%E5%8D%97%E7%AB%AF%E7%9C%8B%E9%BE%8D%E6%BD%AD%E5%8D%97%E5%A4%A9%E5%AE%AE.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 臺北賓館 | [Taipei Guest House Front Near View.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Guest_House_Front_Near_View.jpg) | 玄史生 | CC BY-SA 3.0 |
| 佳陽山 | [Mt.Jiayang 20170702.jpg](https://commons.wikimedia.org/wiki/File:Mt.Jiayang_20170702.jpg) | Peellden | CC BY-SA 4.0 |
| 桃園孔子廟 | [桃園孔子廟大成殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%A1%83%E5%9C%92%E5%AD%94%E5%AD%90%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 牡丹水庫 | [Mudan Reservoir with mountains in the background.jpg](https://commons.wikimedia.org/wiki/File:Mudan_Reservoir_with_mountains_in_the_background.jpg) | 中岑 范姜 | CC BY-SA 2.0 |
| 蜜月灣 | [Honeymoon Bay summer morning.jpg](https://commons.wikimedia.org/wiki/File:Honeymoon_Bay_summer_morning.jpg) | User:KasugaHuang | CC BY 2.5 |
| 大坵島 | [大坵島 - Daqiu Island - 2015.05 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%9D%B5%E5%B3%B6_-_Daqiu_Island_-_2015.05_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 金獅湖 | [金獅湖 Golden Lion Lake - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E7%8D%85%E6%B9%96_Golden_Lion_Lake_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 風櫃尾荷蘭城堡 | [馬公風櫃尾荷蘭城堡 peiiunwu.jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%AC%E5%85%AC%E9%A2%A8%E6%AB%83%E5%B0%BE%E8%8D%B7%E8%98%AD%E5%9F%8E%E5%A0%A1_peiiunwu.jpg) | 吳沛芸 | CC BY-SA 3.0 |
| 美濃湖 | [2012 美濃中正湖 Meinong Zhongzheng Lake.jpg](https://commons.wikimedia.org/wiki/File:2012_%E7%BE%8E%E6%BF%83%E4%B8%AD%E6%AD%A3%E6%B9%96_Meinong_Zhongzheng_Lake.jpg) | Greenchun | CC BY-SA 3.0 |
| 墾丁國家森林遊樂區 | [Kenting National Forest Recreation Area entrance WEI, WAN-CHEN.jpg](https://commons.wikimedia.org/wiki/File:Kenting_National_Forest_Recreation_Area_entrance_WEI%2C_WAN-CHEN.jpg) | WEI, WAN-CHEN | CC BY-SA 4.0 |
| 品田山 | [PintienMountain.jpg](https://commons.wikimedia.org/wiki/File:PintienMountain.jpg) | Peellden | CC BY-SA 3.0 |
| 國立臺灣博物館 | [National Taiwan Museum front 20070912.jpg](https://commons.wikimedia.org/wiki/File:National_Taiwan_Museum_front_20070912.jpg) | Taiwan Junior | CC BY 3.0 |
| 白沙灣海水浴場 | [白沙灣海水浴場.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%99%E7%81%A3%E6%B5%B7%E6%B0%B4%E6%B5%B4%E5%A0%B4.jpg) | Fcuk1203 | CC BY-SA 4.0 |
| 澄清湖 | [澄清湖一隅.jpg](https://commons.wikimedia.org/wiki/File:%E6%BE%84%E6%B8%85%E6%B9%96%E4%B8%80%E9%9A%85.jpg) | 雅婕 | CC BY-SA 4.0 |
| 五峰旗瀑布 | [Wufengqi Falls Taiwan.jpeg](https://commons.wikimedia.org/wiki/File:Wufengqi_Falls_Taiwan.jpeg) | Andrewhaimerl | CC BY-SA 4.0 |
| 臺北府城小南門 | [Little South Gate 20100808a.jpg](https://commons.wikimedia.org/wiki/File:Little_South_Gate_20100808a.jpg) | 玄史生 | CC BY-SA 3.0 |
| 西子灣風景區 | [View over Sizihwan.jpg](https://commons.wikimedia.org/wiki/File:View_over_Sizihwan.jpg) | Bevis Chen | CC BY-SA 2.0 |
| 白沙岬燈塔 | [李宜蘭-白沙岬燈塔.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%8E%E5%AE%9C%E8%98%AD-%E7%99%BD%E6%B2%99%E5%B2%AC%E7%87%88%E5%A1%94.jpg) | Leeilan54 | CC BY-SA 4.0 |
| 奚卜蘭島 | [Ciporan Island at the estuary of the Xiuguluan River.jpg](https://commons.wikimedia.org/wiki/File:Ciporan_Island_at_the_estuary_of_the_Xiuguluan_River.jpg) | Ken Marshall | CC BY 2.0 |
| 龍虎塔 | [Dragon and Tiger Pagodas 02.jpg](https://commons.wikimedia.org/wiki/File:Dragon_and_Tiger_Pagodas_02.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 七股鹽山 | [Salt Mountain,Chigu,Tainan,Taiwan 台灣台南七股鹽山 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Salt_Mountain%2CChigu%2CTainan%2CTaiwan_%E5%8F%B0%E7%81%A3%E5%8F%B0%E5%8D%97%E4%B8%83%E8%82%A1%E9%B9%BD%E5%B1%B1_-_panoramio.jpg) | The Erica Chang | CC BY 3.0 |
| 竹南慈裕宮 | [中港慈裕宮近照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E6%B8%AF%E6%85%88%E8%A3%95%E5%AE%AE%E8%BF%91%E7%85%A7.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 虎井嶼 | [風櫃洞 Fenggui Cave 08 遠眺虎井嶼.jpg](https://commons.wikimedia.org/wiki/File:%E9%A2%A8%E6%AB%83%E6%B4%9E_Fenggui_Cave_08_%E9%81%A0%E7%9C%BA%E8%99%8E%E4%BA%95%E5%B6%BC.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 磺溪書院 | [磺溪書院.jpg](https://commons.wikimedia.org/wiki/File:%E7%A3%BA%E6%BA%AA%E6%9B%B8%E9%99%A2.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 臺中市孔廟 | [臺中孔子廟大成殿.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E4%B8%AD%E5%AD%94%E5%AD%90%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 臺南市美術館 | [Building 1 of Tainan Art Museum.jpg](https://commons.wikimedia.org/wiki/File:Building_1_of_Tainan_Art_Museum.jpg) | Taiwania Justo | CC BY-SA 4.0 |
| 高美燈塔 | [高美燈塔.JPG](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E7%BE%8E%E7%87%88%E5%A1%94.JPG) | Ianbu | CC BY-SA 4.0 |
| 司法大廈 | [Taipei Taiwan Judicial-Yuan-01.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Taiwan_Judicial-Yuan-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 滬尾砲臺 | [固若金湯 Huwei Fort in Tamsui.jpg](https://commons.wikimedia.org/wiki/File:%E5%9B%BA%E8%8B%A5%E9%87%91%E6%B9%AF_Huwei_Fort_in_Tamsui.jpg) | 李鎮國 | CC BY-SA 4.0 |
| 花嶼燈塔 | [花嶼燈塔 Huayu Lighthouse.jpg](https://commons.wikimedia.org/wiki/File:%E8%8A%B1%E5%B6%BC%E7%87%88%E5%A1%94_Huayu_Lighthouse.jpg) | 黃國揚 | CC BY-SA 4.0 |
| 艋舺清水巖 | [Chin S Temple in Taipei.JPG](https://commons.wikimedia.org/wiki/File:Chin_S_Temple_in_Taipei.JPG) | Winertai | CC BY-SA 3.0 |
| 石門山 | [石門山 Shimen Mountain - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E9%96%80%E5%B1%B1_Shimen_Mountain_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 北港朝天宮 | [02.24 總統前往雲林北港朝天宮發放福袋，人潮絡繹不絕，朝天宮前廣場已被人群擠滿 (38666041960).jpg](https://commons.wikimedia.org/wiki/File:02.24_%E7%B8%BD%E7%B5%B1%E5%89%8D%E5%BE%80%E9%9B%B2%E6%9E%97%E5%8C%97%E6%B8%AF%E6%9C%9D%E5%A4%A9%E5%AE%AE%E7%99%BC%E6%94%BE%E7%A6%8F%E8%A2%8B%EF%BC%8C%E4%BA%BA%E6%BD%AE%E7%B5%A1%E7%B9%B9%E4%B8%8D%E7%B5%95%EF%BC%8C%E6%9C%9D%E5%A4%A9%E5%AE%AE%E5%89%8D%E5%BB%A3%E5%A0%B4%E5%B7%B2%E8%A2%AB%E4%BA%BA%E7%BE%A4%E6%93%A0%E6%BB%BF_%2838666041960%29.jpg) | 總統府 | CC BY 2.0 |
| 龍岡清真寺 | [Longgang Mosque مسجد لونغانغ.jpg](https://commons.wikimedia.org/wiki/File:Longgang_Mosque_%D9%85%D8%B3%D8%AC%D8%AF_%D9%84%D9%88%D9%86%D8%BA%D8%A7%D9%86%D8%BA.jpg) | Foxy1219 | CC BY-SA 4.0 |
| 拉拉山 | [La La Mountain 拉拉山 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:La_La_Mountain_%E6%8B%89%E6%8B%89%E5%B1%B1_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 吉貝嶼 | [吉貝菜宅 Caizhai in Jibei 03.jpg](https://commons.wikimedia.org/wiki/File:%E5%90%89%E8%B2%9D%E8%8F%9C%E5%AE%85_Caizhai_in_Jibei_03.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 高跟鞋教堂 | [高跟歡喜.jpg](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E8%B7%9F%E6%AD%A1%E5%96%9C.jpg) | Chujuste | CC BY-SA 4.0 |
| 台北清真寺 | [Taipei Grand Mosque 20060112.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Grand_Mosque_20060112.jpg) | Winertai | CC BY-SA 3.0 |
| 花嶼 | [花嶼：情人石.jpg](https://commons.wikimedia.org/wiki/File:%E8%8A%B1%E5%B6%BC%EF%BC%9A%E6%83%85%E4%BA%BA%E7%9F%B3.jpg) | 黃國揚 | CC BY-SA 4.0 |
| 阿公店水庫 | [Agongdian Reservoir04.jpg](https://commons.wikimedia.org/wiki/File:Agongdian_Reservoir04.jpg) | Eric Deng | CC BY-SA 4.0 |
| 大雪山 | [Mt.DaXue 20180422.jpg](https://commons.wikimedia.org/wiki/File:Mt.DaXue_20180422.jpg) | Peellden | CC BY-SA 4.0 |
| 三叉山 | [Sancha Mountain high definition.jpg](https://commons.wikimedia.org/wiki/File:Sancha_Mountain_high_definition.jpg) | Po-Wei CHU | CC BY 2.0 |
| 北門井仔腳瓦盤鹽田 | [北門井仔腳瓦盤鹽田 4 2018-04-21.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%96%80%E4%BA%95%E4%BB%94%E8%85%B3%E7%93%A6%E7%9B%A4%E9%B9%BD%E7%94%B0_4_2018-04-21.jpg) | RJ Hsiao | CC BY-SA 4.0 |
| 姑婆嶼 | [姑婆嶼1.jpg](https://commons.wikimedia.org/wiki/File:%E5%A7%91%E5%A9%86%E5%B6%BC1.jpg) | LeeYunHsuan | CC BY-SA 4.0 |
| 玉山南峰 | [JadeMountainSouthernPeak.jpg](https://commons.wikimedia.org/wiki/File:JadeMountainSouthernPeak.jpg) | Peellden | CC BY-SA 3.0 |
| 燭臺雙嶼 | [燭臺雙嶼近景.JPG](https://commons.wikimedia.org/wiki/File:%E7%87%AD%E8%87%BA%E9%9B%99%E5%B6%BC%E8%BF%91%E6%99%AF.JPG) | Outlookxp | CC BY-SA 3.0 |
| 六福村主題遊樂園 | [LeofooVillage MainEntrance Back.jpg](https://commons.wikimedia.org/wiki/File:LeofooVillage_MainEntrance_Back.jpg) | Rico Shen | CC BY-SA 3.0 |
| 野柳風景特定區 | [Yehliu, northern part.jpg](https://commons.wikimedia.org/wiki/File:Yehliu%2C_northern_part.jpg) | Jiekeren | CC BY-SA 3.0 |
| 石門水庫 | [Shimen Dam Overlook.jpg](https://commons.wikimedia.org/wiki/File:Shimen_Dam_Overlook.jpg) | Ken Marshall | CC BY 2.0 |
| 大甲溪 | [Dajia River, as taken on 9th October 2020.jpg](https://commons.wikimedia.org/wiki/File:Dajia_River%2C_as_taken_on_9th_October_2020.jpg) | Kai3952 | CC BY-SA 4.0 |
| 鐵砧山 | [Da-An River, Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Da-An_River%2C_Taiwan.jpg) | The original uploader was Mnb at Chinese Wik | CC BY-SA 3.0 |
| 田浦水庫 | [田埔水库 - Tianbu Reservoir - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%B0%E5%9F%94%E6%B0%B4%E5%BA%93_-_Tianbu_Reservoir_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 玉山前峰 | [Looking towards Mt. Jade Front Peak.jpg](https://commons.wikimedia.org/wiki/File:Looking_towards_Mt._Jade_Front_Peak.jpg) | bactizzy | CC BY-SA 2.0 |
| 澎湖跨海大橋 | [Penghu Great Bridge 20150619.jpg](https://commons.wikimedia.org/wiki/File:Penghu_Great_Bridge_20150619.jpg) | 翁維德 (Wei-Te Wong) | CC BY-SA 2.0 |
| 黃金瀑布 | [Jiufen Golden Waterfall 08.jpg](https://commons.wikimedia.org/wiki/File:Jiufen_Golden_Waterfall_08.jpg) | Zairon | CC BY-SA 4.0 |
| 田寮河 | [Keelung Tianliao River.jpg](https://commons.wikimedia.org/wiki/File:Keelung_Tianliao_River.jpg) | Foxy1219 | CC BY-SA 3.0 |
| 慈恩塔 | [Ci En Pagoda 01.jpg](https://commons.wikimedia.org/wiki/File:Ci_En_Pagoda_01.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 火石山 | [Mt.HuoShi 20180421.jpg](https://commons.wikimedia.org/wiki/File:Mt.HuoShi_20180421.jpg) | Peellden | CC BY-SA 4.0 |
| 國立歷史博物館 | [ROC-NHM 20240102.jpg](https://commons.wikimedia.org/wiki/File:ROC-NHM_20240102.jpg) | Yu tptw | CC BY-SA 4.0 |
| 七股潟湖 | [2019 Qigu Lagoon.jpg](https://commons.wikimedia.org/wiki/File:2019_Qigu_Lagoon.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 龍潭湖 | [Longtanhou Park 龍潭湖公園 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Longtanhou_Park_%E9%BE%8D%E6%BD%AD%E6%B9%96%E5%85%AC%E5%9C%92_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 南仁湖 | [Nanren Lake.jpg](https://commons.wikimedia.org/wiki/File:Nanren_Lake.jpg) | Mariversa | CC BY-SA 2.0 |
| 萬大水庫 | [萬大水庫 Wanda Reservoir - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:%E8%90%AC%E5%A4%A7%E6%B0%B4%E5%BA%AB_Wanda_Reservoir_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 南鯤鯓代天府 | [南鯤鯓代天府廣場.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E9%AF%A4%E9%AF%93%E4%BB%A3%E5%A4%A9%E5%BA%9C%E5%BB%A3%E5%A0%B4.jpg) | Outlookxp | CC BY-SA 3.0 |
| 大甲鎮瀾宮 | [Dajia Jenn Lann Temple-02.2024-08-27.jpg](https://commons.wikimedia.org/wiki/File:Dajia_Jenn_Lann_Temple-02.2024-08-27.jpg) | 阿道 | CC BY-SA 4.0 |
| 沙崙海水浴場 | [沙崙海水浴場與淡水新市鎮.JPG](https://commons.wikimedia.org/wiki/File:%E6%B2%99%E5%B4%99%E6%B5%B7%E6%B0%B4%E6%B5%B4%E5%A0%B4%E8%88%87%E6%B7%A1%E6%B0%B4%E6%96%B0%E5%B8%82%E9%8E%AE.JPG) | Outlookxp | CC BY-SA 3.0 |
| 鵝公髻山 | [Mt. Ergongji.jpg](https://commons.wikimedia.org/wiki/File:Mt._Ergongji.jpg) | Briston | CC BY-SA 3.0 |
| 基隆港 | [Port of Keelung 20241105.jpg](https://commons.wikimedia.org/wiki/File:Port_of_Keelung_20241105.jpg) | Heeheemalu | CC BY-SA 4.0 |
| 合歡山 | [Hehuanshan.jpg](https://commons.wikimedia.org/wiki/File:Hehuanshan.jpg) | Francisco Carin 范凱令 | CC BY-SA 3.0 |
| 旗後砲臺 | [Fort Qihou Gaoxiong barracks.JPG](https://commons.wikimedia.org/wiki/File:Fort_Qihou_Gaoxiong_barracks.JPG) | Felis domestica | CC BY-SA 3.0 |
| 高雄市忠烈祠 | [Martyrs' Shrine, Kaohsiung.jpg](https://commons.wikimedia.org/wiki/File:Martyrs%27_Shrine%2C_Kaohsiung.jpg) | Legolas1024 | CC BY-SA 4.0 |
| 打狗英國領事館文化園區 | [Former British Consul's Residence at Takow, Former British Consulate at Takow - Kaohsiung (2026) - img 07.jpg](https://commons.wikimedia.org/wiki/File:Former_British_Consul%27s_Residence_at_Takow%2C_Former_British_Consulate_at_Takow_-_Kaohsiung_%282026%29_-_img_07.jpg) | Chainwit. | CC BY 4.0 |
| 羅山瀑布 | [羅山瀑布.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%85%E5%B1%B1%E7%80%91%E5%B8%83.jpg) | Pipi | Public domain |
| 西巒大山 | [Mt. Xiluanda 20151213.jpg](https://commons.wikimedia.org/wiki/File:Mt._Xiluanda_20151213.jpg) | Peellden | CC BY-SA 4.0 |
| 北方澳 | [Warships moored at Beifang'ao.jpg](https://commons.wikimedia.org/wiki/File:Warships_moored_at_Beifang%27ao.jpg) | Jiashiang | CC BY 2.0 |
| 八卦台地 | [ChangHua Baguashan.jpg](https://commons.wikimedia.org/wiki/File:ChangHua_Baguashan.jpg) | Chunyang Lin from Taipei, Taiwan | CC BY 2.0 |
| 雲峰 | [DSC 8984南橫.jpg](https://commons.wikimedia.org/wiki/File:DSC_8984%E5%8D%97%E6%A9%AB.jpg) | David121378 | CC BY-SA 4.0 |
| 二沙灣砲台 | [Ershawan Battery 0001.jpg](https://commons.wikimedia.org/wiki/File:Ershawan_Battery_0001.jpg) | Bigmorr | CC BY-SA 3.0 |
| 猴猴鼻 | [2023 Houhou Bi A1.jpg](https://commons.wikimedia.org/wiki/File:2023_Houhou_Bi_A1.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 曾文水庫 | [20120130觀景涼亭旁曾文水庫.JPG](https://commons.wikimedia.org/wiki/File:20120130%E8%A7%80%E6%99%AF%E6%B6%BC%E4%BA%AD%E6%97%81%E6%9B%BE%E6%96%87%E6%B0%B4%E5%BA%AB.JPG) | Ckbubutp | CC BY-SA 4.0 |
| 高雄港 | [Cityscape of Kaohsiung, Taiwan 202303.jpg](https://commons.wikimedia.org/wiki/File:Cityscape_of_Kaohsiung%2C_Taiwan_202303.jpg) | 臺灣港務股份有限公司高雄港務分公司 | Attribution |
| 關渡宮 | [Kuan-du Temple.JPG](https://commons.wikimedia.org/wiki/File:Kuan-du_Temple.JPG) | gaga930 | Public domain |
| 小霸尖山 | [小霸尖山.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%8F%E9%9C%B8%E5%B0%96%E5%B1%B1.jpg) | Chiaso5213 | CC BY-SA 4.0 |
| 宜蘭河 | [Liwu Bridge across Yilan River in Yilan City.jpg](https://commons.wikimedia.org/wiki/File:Liwu_Bridge_across_Yilan_River_in_Yilan_City.jpg) | Ken Marshall | CC BY 2.0 |
| 向陽山 | [Siangyang.JPG](https://commons.wikimedia.org/wiki/File:Siangyang.JPG) | Kailing3 (talk) | CC BY 3.0 |
| 富基漁港 | [富基漁港FUJI1755.JPG](https://commons.wikimedia.org/wiki/File:%E5%AF%8C%E5%9F%BA%E6%BC%81%E6%B8%AFFUJI1755.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 八代灣 | [View along Badai Bay towards Lesser Orchid Island.jpg](https://commons.wikimedia.org/wiki/File:View_along_Badai_Bay_towards_Lesser_Orchid_Island.jpg) | Ken Marshall | CC BY 2.0 |
| 七彩湖 | [七彩湖與岩石.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E5%BD%A9%E6%B9%96%E8%88%87%E5%B2%A9%E7%9F%B3.jpg) | Raceduck | CC BY-SA 4.0 |
| 兌悅門 | [臺南兌悅門 (背面).JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E5%85%8C%E6%82%85%E9%96%80_%28%E8%83%8C%E9%9D%A2%29.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 雪山北峰 | [HsuehMountainNorthenPeak.jpg](https://commons.wikimedia.org/wiki/File:HsuehMountainNorthenPeak.jpg) | Peellden | CC BY-SA 3.0 |
| 中山樓 | [Chung-Shan Building face 20160320.jpg](https://commons.wikimedia.org/wiki/File:Chung-Shan_Building_face_20160320.jpg) | 翁維德 (Wei-Te Wong) | CC BY-SA 2.0 |
| 八卦山大佛 | [Changhua Baguashan Großer Buddha & Drachenbrunnen.jpg](https://commons.wikimedia.org/wiki/File:Changhua_Baguashan_Gro%C3%9Fer_Buddha_%26_Drachenbrunnen.jpg) | Zairon | CC BY-SA 4.0 |
| 嘉義神社 | [嘉義神社附屬館所.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E7%A5%9E%E7%A4%BE%E9%99%84%E5%B1%AC%E9%A4%A8%E6%89%80.jpg) | Husky221 | CC BY-SA 4.0 |
| 台北故事館 | [Taipei Story House 20100718a.jpg](https://commons.wikimedia.org/wiki/File:Taipei_Story_House_20100718a.jpg) | 玄史生 | CC BY-SA 3.0 |
| 六十石山 | [983, Taiwan, 花蓮縣富里鄉新興村 - panoramio (24).jpg](https://commons.wikimedia.org/wiki/File:983%2C_Taiwan%2C_%E8%8A%B1%E8%93%AE%E7%B8%A3%E5%AF%8C%E9%87%8C%E9%84%89%E6%96%B0%E8%88%88%E6%9D%91_-_panoramio_%2824%29.jpg) | 徐月春 | CC BY 3.0 |
| 雲潭瀑布 | [Yuntan Waterfall.jpg](https://commons.wikimedia.org/wiki/File:Yuntan_Waterfall.jpg) | 大雄 汪 | CC BY-SA 2.0 |
| 冬山河 | [268, Taiwan, 宜蘭縣五結鄉協和村 - panoramio (33).jpg](https://commons.wikimedia.org/wiki/File:268%2C_Taiwan%2C_%E5%AE%9C%E8%98%AD%E7%B8%A3%E4%BA%94%E7%B5%90%E9%84%89%E5%8D%94%E5%92%8C%E6%9D%91_-_panoramio_%2833%29.jpg) | 徐月春 | CC BY 3.0 |
| 先嗇宮 | [先嗇宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%88%E5%97%87%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 五妃廟 | [國定古蹟臺南五妃廟主建築體背面.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%8B%E5%AE%9A%E5%8F%A4%E8%B9%9F%E8%87%BA%E5%8D%97%E4%BA%94%E5%A6%83%E5%BB%9F%E4%B8%BB%E5%BB%BA%E7%AF%89%E9%AB%94%E8%83%8C%E9%9D%A2.jpg) | PPAnn | CC BY-SA 4.0 |
| 國立故宮博物院南部院區 | [Southern Branch of the National Palace Museum main building and zhimei bridge.jpg](https://commons.wikimedia.org/wiki/File:Southern_Branch_of_the_National_Palace_Museum_main_building_and_zhimei_bridge.jpg) | B2322858 | Public domain |
| 鹿港龍山寺 | [鹿港龍山寺正殿.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E6%B8%AF%E9%BE%8D%E5%B1%B1%E5%AF%BA%E6%AD%A3%E6%AE%BF.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 臺中市忠烈祠 | [The Main Hall of Taichung Martyrs' Shrine 02 20260908.jpg](https://commons.wikimedia.org/wiki/File:The_Main_Hall_of_Taichung_Martyrs%27_Shrine_02_20260908.jpg) | 阿道 | CC BY-SA 4.0 |
| 摘星山莊 | [摘星山莊.jpg](https://commons.wikimedia.org/wiki/File:%E6%91%98%E6%98%9F%E5%B1%B1%E8%8E%8A.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 竹子山 | [Mount Zhuzi 20060630.jpg](https://commons.wikimedia.org/wiki/File:Mount_Zhuzi_20060630.jpg) | peellden | CC BY-SA 3.0 |
| 東引島燈塔 | [Tungyin Tao Lighthouse.jpg](https://commons.wikimedia.org/wiki/File:Tungyin_Tao_Lighthouse.jpg) | Ying-lung LU | CC BY-SA 3.0 |
| 玉山北峰 | [JadeMountainNorthernPeak.jpg](https://commons.wikimedia.org/wiki/File:JadeMountainNorthernPeak.jpg) | Peellden | CC BY-SA 3.0 |
| 慈湖 | [慈湖 - panoramio - Daniel Guo (1).jpg](https://commons.wikimedia.org/wiki/File:%E6%85%88%E6%B9%96_-_panoramio_-_Daniel_Guo_%281%29.jpg) | Daniel Guo | CC BY-SA 3.0 |
| 頭鷹山 | [Mt.TouYing 20180422.jpg](https://commons.wikimedia.org/wiki/File:Mt.TouYing_20180422.jpg) | Peellden | CC BY-SA 4.0 |
| 旗山天后宮 | [旗山區天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%97%97%E5%B1%B1%E5%8D%80%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | WEI, WAN-CHEN（魏琬臻） | CC BY-SA 4.0 |
| 西門紅樓 | [Bangkah Taipei - Red House Theater - facade (2025) - img 07.jpg](https://commons.wikimedia.org/wiki/File:Bangkah_Taipei_-_Red_House_Theater_-_facade_%282025%29_-_img_07.jpg) | Chainwit. | CC BY 4.0 |
| 巴克禮紀念公園 | [Barclay Memorial Park, Tainan (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Barclay_Memorial_Park%2C_Tainan_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 4.0 |
| 東源濕地 | [Dongyuan Wetland3.jpg](https://commons.wikimedia.org/wiki/File:Dongyuan_Wetland3.jpg) | Eric850130 | CC BY-SA 4.0 |
| 烏來瀑布 | [Wulai Wulai Falls 04.jpg](https://commons.wikimedia.org/wiki/File:Wulai_Wulai_Falls_04.jpg) | Zairon | CC BY-SA 4.0 |
| 鹿港文武廟 | [Wunwu Temple, Lukang (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Wunwu_Temple%2C_Lukang_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 3.0 |
| 台北當代藝術館 | [臺北市政府舊址（原建成小學校）.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8C%97%E5%B8%82%E6%94%BF%E5%BA%9C%E8%88%8A%E5%9D%80%EF%BC%88%E5%8E%9F%E5%BB%BA%E6%88%90%E5%B0%8F%E5%AD%B8%E6%A0%A1%EF%BC%89.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 牡丹水壩 | [Mudan Reservoir.jpg](https://commons.wikimedia.org/wiki/File:Mudan_Reservoir.jpg) | Eric850130 | CC BY-SA 4.0 |
| 成功漁港 | [2010 07 13420 6400 Chenggong Chenggong Fishing Harbor Taiwan.JPG](https://commons.wikimedia.org/wiki/File:2010_07_13420_6400_Chenggong_Chenggong_Fishing_Harbor_Taiwan.JPG) | Lord Koxinga | CC BY-SA 3.0 |
| 車城福安宮 | [車城福安宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%BB%8A%E5%9F%8E%E7%A6%8F%E5%AE%89%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 水漾森林 | [水漾森林.JPG](https://commons.wikimedia.org/wiki/File:%E6%B0%B4%E6%BC%BE%E6%A3%AE%E6%9E%97.JPG) | Dellinger Wu | CC BY-SA 4.0 |
| 澎湖玄武岩自然保留區 | [Penghu MountLin.jpg](https://commons.wikimedia.org/wiki/File:Penghu_MountLin.jpg) | LinChunShan | CC BY-SA 4.0 |
| 布拉克桑山 | [Mount Bulaksang viewed from Mount Taguan.jpg](https://commons.wikimedia.org/wiki/File:Mount_Bulaksang_viewed_from_Mount_Taguan.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 太平山森林鐵路 | [Taiping Mountain Forest Railway 01.jpg](https://commons.wikimedia.org/wiki/File:Taiping_Mountain_Forest_Railway_01.jpg) | *嘟* | CC BY 2.0 |
| 豆腐岬 | [20180806 豆腐岬 (8).jpg](https://commons.wikimedia.org/wiki/File:20180806_%E8%B1%86%E8%85%90%E5%B2%AC_%288%29.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 淡水禮拜堂 | [Tamsui church.JPG](https://commons.wikimedia.org/wiki/File:Tamsui_church.JPG) | Diahf42 | CC BY-SA 3.0 |
| 龍鑾潭 | [龍鑾潭.jpg](https://commons.wikimedia.org/wiki/File:%E9%BE%8D%E9%91%BE%E6%BD%AD.jpg) | Outlookxp | CC BY-SA 4.0 |
| 藍田書院 | [藍田書院 Lantian Academy - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E8%97%8D%E7%94%B0%E6%9B%B8%E9%99%A2_Lantian_Academy_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 桃園慈護宮 | [桃園慈護宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%A1%83%E5%9C%92%E6%85%88%E8%AD%B7%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 金沙水庫 | [金沙水库 - Jinsha Reservoir - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E6%B2%99%E6%B0%B4%E5%BA%93_-_Jinsha_Reservoir_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 奧萬大國家森林遊樂區 | [奧萬大天梯.jpg](https://commons.wikimedia.org/wiki/File:%E5%A5%A7%E8%90%AC%E5%A4%A7%E5%A4%A9%E6%A2%AF.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 情人湖 | [Lovers Lake 情人湖 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:Lovers_Lake_%E6%83%85%E4%BA%BA%E6%B9%96_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 國立故宮博物院 | [NationalPalace MuseumFrontView.jpg](https://commons.wikimedia.org/wiki/File:NationalPalace_MuseumFrontView.jpg) | Peellden | CC BY 3.0 |
| 梅花湖 | [Looking down on Meihua Lake.jpg](https://commons.wikimedia.org/wiki/File:Looking_down_on_Meihua_Lake.jpg) | Hao-wei Paul Hsu | CC BY 2.0 |
| 指南宮 | [指南宮凌霄寶殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%8C%87%E5%8D%97%E5%AE%AE%E5%87%8C%E9%9C%84%E5%AF%B6%E6%AE%BF.jpg) | KasugaHuang | CC BY 2.5 |
| 利澤簡永安宮 | [利澤簡永安宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%88%A9%E6%BE%A4%E7%B0%A1%E6%B0%B8%E5%AE%89%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 中興塔 | [Pagoda at Cheng Ching Hu.jpg](https://commons.wikimedia.org/wiki/File:Pagoda_at_Cheng_Ching_Hu.jpg) | Cirrus888 | CC BY-SA 3.0 |
| 白楊瀑布 | [Baiyang falls.jpg](https://commons.wikimedia.org/wiki/File:Baiyang_falls.jpg) | Pipi | CC BY-SA 3.0 |
| 芳苑燈塔 | [Fangyuan Lighthouse.jpg](https://commons.wikimedia.org/wiki/File:Fangyuan_Lighthouse.jpg) | Jerry Lai | CC BY-SA 2.0 |
| 南安瀑布 | [Nan'an Waterfall.jpg](https://commons.wikimedia.org/wiki/File:Nan%27an_Waterfall.jpg) | Yu-Ching Chu | CC BY 2.0 |
| 球子山燈塔 | [2018 QiuZiShan Lighthouse b.jpg](https://commons.wikimedia.org/wiki/File:2018_QiuZiShan_Lighthouse_b.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 臺北府城北門 | [12.13 總統視察北門廣場並聽取西區門戶計畫簡報 (32425783878).jpg](https://commons.wikimedia.org/wiki/File:12.13_%E7%B8%BD%E7%B5%B1%E8%A6%96%E5%AF%9F%E5%8C%97%E9%96%80%E5%BB%A3%E5%A0%B4%E4%B8%A6%E8%81%BD%E5%8F%96%E8%A5%BF%E5%8D%80%E9%96%80%E6%88%B6%E8%A8%88%E7%95%AB%E7%B0%A1%E5%A0%B1_%2832425783878%29.jpg) | 總統府 | CC BY 2.0 |
| 長埤湖 | [長埤湖 Changpi Lake - panoramio (7).jpg](https://commons.wikimedia.org/wiki/File:%E9%95%B7%E5%9F%A4%E6%B9%96_Changpi_Lake_-_panoramio_%287%29.jpg) | lienyuan lee | CC BY 3.0 |
| 迎曦門 | [North West part of East Gate in modern Hsinchu.jpg](https://commons.wikimedia.org/wiki/File:North_West_part_of_East_Gate_in_modern_Hsinchu.jpg) | No machine-readable author provided. Atinncn | Public domain |
| 士林神農宮 | [士林神農宮.JPG](https://commons.wikimedia.org/wiki/File:%E5%A3%AB%E6%9E%97%E7%A5%9E%E8%BE%B2%E5%AE%AE.JPG) | Outlookxp | CC BY-SA 3.0 |
| 九族文化村 | [Culture Square of Formosan Aboriginal Culture Village 01 20260210.jpg](https://commons.wikimedia.org/wiki/File:Culture_Square_of_Formosan_Aboriginal_Culture_Village_01_20260210.jpg) | 阿道 | CC BY-SA 4.0 |
| 金包里慈護宮 | [金包里慈護宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E5%8C%85%E9%87%8C%E6%85%88%E8%AD%B7%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 安平小砲臺 | [安平小砲臺.JPG](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E5%B0%8F%E7%A0%B2%E8%87%BA.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 金龜頭砲臺 | [澎湖-馬公金龜頭砲臺入口.JPG](https://commons.wikimedia.org/wiki/File:%E6%BE%8E%E6%B9%96-%E9%A6%AC%E5%85%AC%E9%87%91%E9%BE%9C%E9%A0%AD%E7%A0%B2%E8%87%BA%E5%85%A5%E5%8F%A3.JPG) | Mimicat1531 | CC BY-SA 3.0 |
| 內洞國家森林遊樂區 | [Waterfall in Wawa Valley.jpg](https://commons.wikimedia.org/wiki/File:Waterfall_in_Wawa_Valley.jpg) | Jui-Nan Lin | CC BY-SA 2.0 |
| 富貴角 | [Tapien Point 富貴角 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Tapien_Point_%E5%AF%8C%E8%B2%B4%E8%A7%92_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 佳冬楊氏宗祠 | [IMG 1010佳冬楊氏宗祠.jpg](https://commons.wikimedia.org/wiki/File:IMG_1010%E4%BD%B3%E5%86%AC%E6%A5%8A%E6%B0%8F%E5%AE%97%E7%A5%A0.jpg) | 萬家良 | CC BY-SA 4.0 |
| 桃園忠烈祠 | [WorshipHallOfTouyanMartyrsShirne.jpg](https://commons.wikimedia.org/wiki/File:WorshipHallOfTouyanMartyrsShirne.jpg) | Kagami | CC BY-SA 4.0 |
| 屏東慈鳳宮 | [屏東慈鳳宮媽祖廟.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E6%85%88%E9%B3%B3%E5%AE%AE%E5%AA%BD%E7%A5%96%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 安平港 | [安平舊港 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E8%88%8A%E6%B8%AF_-_panoramio.jpg) | 338km | CC BY 3.0 |
| 北埔慈天宮 | [北埔慈天宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%9F%94%E6%85%88%E5%A4%A9%E5%AE%AE.jpg) | Nobutaka67 | CC BY-SA 3.0 |
| 草漯保障宮 | [草漯保障宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%89%E6%BC%AF%E4%BF%9D%E9%9A%9C%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 國泰置地廣場 | [Cathay Landmark 20230705.jpg](https://commons.wikimedia.org/wiki/File:Cathay_Landmark_20230705.jpg) | Yu tptw | CC BY-SA 4.0 |
| 馬利加南山 | [馬利加南山.jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%AC%E5%88%A9%E5%8A%A0%E5%8D%97%E5%B1%B1.jpg) | David121378 | CC BY-SA 4.0 |
| 東吉嶼 | [東吉島聚落.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E5%90%89%E5%B3%B6%E8%81%9A%E8%90%BD.jpg) | 吳華琳 | CC BY-SA 4.0 |
| 岡山壽天宮 | [岡山壽天宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%B2%A1%E5%B1%B1%E5%A3%BD%E5%A4%A9%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 白沙屯拱天宮 | [白沙屯拱天宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%99%E5%B1%AF%E6%8B%B1%E5%A4%A9%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 道東書院 | [和美道東書院.jpg](https://commons.wikimedia.org/wiki/File:%E5%92%8C%E7%BE%8E%E9%81%93%E6%9D%B1%E6%9B%B8%E9%99%A2.jpg) | No machine-readable author provided. Melonfl | Public domain |
| 潮州朝林宮 | [屏東潮州朝林宮 02.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E6%BD%AE%E5%B7%9E%E6%9C%9D%E6%9E%97%E5%AE%AE_02.jpg) | MELODY1101 | CC BY-SA 4.0 |
| 舊武昌宮遺蹟 | [武昌宫遗址 - Wuchang Temple Destroyed by 9.21 Earthquake - 2012.01 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%AD%A6%E6%98%8C%E5%AE%AB%E9%81%97%E5%9D%80_-_Wuchang_Temple_Destroyed_by_9.21_Earthquake_-_2012.01_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 明德水庫 | [明德水庫一景.jpg](https://commons.wikimedia.org/wiki/File:%E6%98%8E%E5%BE%B7%E6%B0%B4%E5%BA%AB%E4%B8%80%E6%99%AF.jpg) | Yuriy kosygin | CC BY-SA 4.0 |
| 紗帽山 | [紗帽山 Shamao Mountain - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%B4%97%E5%B8%BD%E5%B1%B1_Shamao_Mountain_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 桃園神社 | [WorshipHallOfTouyanMartyrsShirne.jpg](https://commons.wikimedia.org/wiki/File:WorshipHallOfTouyanMartyrsShirne.jpg) | Kagami | CC BY-SA 4.0 |
| 麟山鼻 | [麟山鼻風稜石FUJI1508.JPG](https://commons.wikimedia.org/wiki/File:%E9%BA%9F%E5%B1%B1%E9%BC%BB%E9%A2%A8%E7%A8%9C%E7%9F%B3FUJI1508.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 三角崙山 | [Big white cloud over Mt. Sanjiaolun in the morning on 4 June 2020.jpg](https://commons.wikimedia.org/wiki/File:Big_white_cloud_over_Mt._Sanjiaolun_in_the_morning_on_4_June_2020.jpg) | 芳蘭 徐芳蘭 | CC BY 2.0 |
| 台灣基督長老教會柳原教會 | [柳原教會舊堂.jpg](https://commons.wikimedia.org/wiki/File:%E6%9F%B3%E5%8E%9F%E6%95%99%E6%9C%83%E8%88%8A%E5%A0%82.jpg) | Fcuk1203 | CC BY-SA 4.0 |
| 社頭斗山祠 | [Dou Shan Temple, Shetou, Changhua (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Dou_Shan_Temple%2C_Shetou%2C_Changhua_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 3.0 |
| 宜蘭孔子廟 | [宜蘭孔子廟大成殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%AE%9C%E8%98%AD%E5%AD%94%E5%AD%90%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 興賢書院 | [員林興賢書院正殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%A1%E6%9E%97%E8%88%88%E8%B3%A2%E6%9B%B8%E9%99%A2%E6%AD%A3%E6%AE%BF.jpg) | Outlookxp | CC BY 4.0 |
| 蓬萊瀑布 | [RBC8580 蓬萊瀑布.jpg](https://commons.wikimedia.org/wiki/File:RBC8580_%E8%93%AC%E8%90%8A%E7%80%91%E5%B8%83.jpg) | LiCheng Shih | CC BY 2.0 |
| 台灣基督長老教會中山教會 | [Taipei Chung-Shan Presbyterian Church 02.JPG](https://commons.wikimedia.org/wiki/File:Taipei_Chung-Shan_Presbyterian_Church_02.JPG) | Ch.Andrew | CC BY 3.0 |
| 南華山 | [NanHuaMountain.jpg](https://commons.wikimedia.org/wiki/File:NanHuaMountain.jpg) | Peellden | Public domain |
| 朱銘美術館 | [Juming Museum.jpg](https://commons.wikimedia.org/wiki/File:Juming_Museum.jpg) | Juming museum pr | CC BY-SA 4.0 |
| 碧湖公園 | [Bihu Birdview 20100330a.jpg](https://commons.wikimedia.org/wiki/File:Bihu_Birdview_20100330a.jpg) | 玄史生 | CC BY-SA 3.0 |
| 白匏湖 | [2018 BaiPaoHu Lake.jpg](https://commons.wikimedia.org/wiki/File:2018_BaiPaoHu_Lake.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 臺中港 | [台中港港區.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E4%B8%AD%E6%B8%AF%E6%B8%AF%E5%8D%80.jpg) | 雅婕 | CC0 |
| 北勢溪 | [北勢溪 Beishi River - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%8B%A2%E6%BA%AA_Beishi_River_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 馬太鞍濕地公園 | [Wongwt 馬太鞍濕地公園 (16573716369).jpg](https://commons.wikimedia.org/wiki/File:Wongwt_%E9%A6%AC%E5%A4%AA%E9%9E%8D%E6%BF%95%E5%9C%B0%E5%85%AC%E5%9C%92_%2816573716369%29.jpg) | Wei-Te Wong from Taipei City, Taiwan, Republ | CC BY-SA 2.0 |
| 大溪漁港 | [大溪新港.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%BA%AA%E6%96%B0%E6%B8%AF.jpg) | Outlookxp | CC BY-SA 3.0 |
| 後厝漁港 | [2021 HouCuo Fishing Port Sanzhi District Q2.jpg](https://commons.wikimedia.org/wiki/File:2021_HouCuo_Fishing_Port_Sanzhi_District_Q2.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 中山漁港 | [Zhongshan Fishing Port2.jpg](https://commons.wikimedia.org/wiki/File:Zhongshan_Fishing_Port2.jpg) | Matt8830 | CC BY-SA 4.0 |
| 基隆燈塔 | [基隆燈塔.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%BA%E9%9A%86%E7%87%88%E5%A1%94.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 原臺南縣知事官邸 | [臺南縣知事官邸.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E7%B8%A3%E7%9F%A5%E4%BA%8B%E5%AE%98%E9%82%B8.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鄭成功像 | [開元殿本殿與鄭成功像.jpg](https://commons.wikimedia.org/wiki/File:%E9%96%8B%E5%85%83%E6%AE%BF%E6%9C%AC%E6%AE%BF%E8%88%87%E9%84%AD%E6%88%90%E5%8A%9F%E5%83%8F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 內埤海灣 | [Neipi Coast 內埤海岸 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:Neipi_Coast_%E5%85%A7%E5%9F%A4%E6%B5%B7%E5%B2%B8_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 鐵堡 | [Iron Fort 鐵堡 - panoramio (2).jpg](https://commons.wikimedia.org/wiki/File:Iron_Fort_%E9%90%B5%E5%A0%A1_-_panoramio_%282%29.jpg) | lienyuan lee | CC BY 3.0 |
| 嶺腳瀑布 | [Lingjiao Falls 嶺腳瀑布 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Lingjiao_Falls_%E5%B6%BA%E8%85%B3%E7%80%91%E5%B8%83_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 醉月湖 | [Southeast View of Drunken Moon Lake 20170205Fa.jpg](https://commons.wikimedia.org/wiki/File:Southeast_View_of_Drunken_Moon_Lake_20170205Fa.jpg) | 玄史生 | CC0 |
| 鹽寮海水浴場 | [Sand Sculpture Festival 2011 Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Sand_Sculpture_Festival_2011_Taiwan.jpg) | 嘟嘟嘟* ("Dududu") | CC BY 2.0 |
| 龜島 | [2013 0815 馬祖 北竿17 (9680783168).jpg](https://commons.wikimedia.org/wiki/File:2013_0815_%E9%A6%AC%E7%A5%96_%E5%8C%97%E7%AB%BF17_%289680783168%29.jpg) | Joe Lo from Changhwa, Taiwan | CC BY-SA 2.0 |
| 大漢據點 | [大汉据点 - Dahan Stronghold - 2014.04 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%B1%89%E6%8D%AE%E7%82%B9_-_Dahan_Stronghold_-_2014.04_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 埤頭合興宮 | [埤頭合興宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%A4%E9%A0%AD%E5%90%88%E8%88%88%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 畢祿山 | [Summit of Bilu Mountain.jpg](https://commons.wikimedia.org/wiki/File:Summit_of_Bilu_Mountain.jpg) | bactizzy | CC BY-SA 2.0 |
| 花蓮溪 | [Hualien River 1 , Hualien.JPG](https://commons.wikimedia.org/wiki/File:Hualien_River_1_%2C_Hualien.JPG) | Mnb at Chinese Wikipedia | CC BY-SA 3.0 |
| 鰲鼓濕地 | [Oweko Wetland.jpg](https://commons.wikimedia.org/wiki/File:Oweko_Wetland.jpg) | 卓勳 呂 | CC BY 2.0 |
| 大港橋 | [Dagang Bridge - Kaohsiung - 大港橋 (2026) - img 02.jpg](https://commons.wikimedia.org/wiki/File:Dagang_Bridge_-_Kaohsiung_-_%E5%A4%A7%E6%B8%AF%E6%A9%8B_%282026%29_-_img_02.jpg) | Chainwit. | CC BY 4.0 |
| 東石漁人碼頭 | [東石漁港.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E7%9F%B3%E6%BC%81%E6%B8%AF.jpg) | S099001 | CC BY-SA 4.0 |
| 臺北天空塔 | [Walsin Lihwa Building and The Sky Taipei 20240113.jpg](https://commons.wikimedia.org/wiki/File:Walsin_Lihwa_Building_and_The_Sky_Taipei_20240113.jpg) | Heeheemalu | CC BY-SA 4.0 |
| 好美寮溼地 | [Haomeiliao Wetland03.jpg](https://commons.wikimedia.org/wiki/File:Haomeiliao_Wetland03.jpg) | Billy1125 | Public domain |
| 南化水庫 | [南化水庫 Nanhua Reservouir - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E5%8C%96%E6%B0%B4%E5%BA%AB_Nanhua_Reservouir_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 十分瀑布 | [Shifen Waterfall 十分瀑布 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Shifen_Waterfall_%E5%8D%81%E5%88%86%E7%80%91%E5%B8%83_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 玉山西峰 | [JadeMountainWesternPeak.jpg](https://commons.wikimedia.org/wiki/File:JadeMountainWesternPeak.jpg) | Peellden | CC BY-SA 3.0 |
| 北投溫泉博物館 | [Beitou Hotspring Museum 2015.jpg](https://commons.wikimedia.org/wiki/File:Beitou_Hotspring_Museum_2015.jpg) | Wing1990hk | CC BY 3.0 |
| 天恩彌勒佛院佛像 | [天恩彌勒佛院 Nature Loving Wonderland - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A9%E6%81%A9%E5%BD%8C%E5%8B%92%E4%BD%9B%E9%99%A2_Nature_Loving_Wonderland_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 桃園景福宮 | [桃園景福宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%A1%83%E5%9C%92%E6%99%AF%E7%A6%8F%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 旗後長老教會 | [Kaohsiung Taiwan Cihou-Presbyterian-Church-01.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Taiwan_Cihou-Presbyterian-Church-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 新埔劉家祠 | [新埔劉家祠外觀.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%94%E5%8A%89%E5%AE%B6%E7%A5%A0%E5%A4%96%E8%A7%80.jpg) | Rick888chen | CC BY-SA 4.0 |
| 新港奉天宮 | [Singang Fengtian Temple 20081012.jpg](https://commons.wikimedia.org/wiki/File:Singang_Fengtian_Temple_20081012.jpg) | Peellden | CC BY-SA 3.0 |
| 香山天后宮 | [香山天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%99%E5%B1%B1%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 黃埔湖 | [Whampoa Lake 20140531a.jpg](https://commons.wikimedia.org/wiki/File:Whampoa_Lake_20140531a.jpg) | 玄史生 | CC BY-SA 3.0 |
| 龍洞岬 | [Longdong Cape 龍洞岬 - panoramio (2).jpg](https://commons.wikimedia.org/wiki/File:Longdong_Cape_%E9%BE%8D%E6%B4%9E%E5%B2%AC_-_panoramio_%282%29.jpg) | lienyuan lee | CC BY 3.0 |
| 鹽水護庇宮 | [鹽水護庇宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E8%AD%B7%E5%BA%87%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 高雄市立歷史博物館 | [Kaohsiung Museum of History face 20070106.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Museum_of_History_face_20070106.jpg) | Taiwan Junior | CC BY-SA 3.0 |
| 西螺廣福宮 | [台灣省雲林縣西螺鎮廣福宮-2.JPG](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E7%81%A3%E7%9C%81%E9%9B%B2%E6%9E%97%E7%B8%A3%E8%A5%BF%E8%9E%BA%E9%8E%AE%E5%BB%A3%E7%A6%8F%E5%AE%AE-2.JPG) | Shangkuanlc | CC BY-SA 3.0 |
| 八斗子漁港 | [Badouzih Fishing Harbor.JPG](https://commons.wikimedia.org/wiki/File:Badouzih_Fishing_Harbor.JPG) | Mnb at Chinese Wikipedia | CC BY-SA 3.0 |
| 英才書院 | [英才書院狀元橋與洩洪池.jpg](https://commons.wikimedia.org/wiki/File:%E8%8B%B1%E6%89%8D%E6%9B%B8%E9%99%A2%E7%8B%80%E5%85%83%E6%A9%8B%E8%88%87%E6%B4%A9%E6%B4%AA%E6%B1%A0.jpg) | Outlookxp | CC BY 4.0 |
| 四草礮臺 | [台南四草砲台.JPG](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8D%97%E5%9B%9B%E8%8D%89%E7%A0%B2%E5%8F%B0.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 前美國大使官邸 | [US CONSULATE IN TAIPEI01.jpg](https://commons.wikimedia.org/wiki/File:US_CONSULATE_IN_TAIPEI01.jpg) | Winertai | CC BY-SA 3.0 |
| 台中樂成宮 | [臺中樂成宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E4%B8%AD%E6%A8%82%E6%88%90%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新埔張氏家廟 | [新埔張氏家廟外觀.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%94%E5%BC%B5%E6%B0%8F%E5%AE%B6%E5%BB%9F%E5%A4%96%E8%A7%80.jpg) | Rick888chen | CC BY-SA 4.0 |
| 後勁溪 | [Hou Jin River.jpg](https://commons.wikimedia.org/wiki/File:Hou_Jin_River.jpg) | Peellden | CC BY-SA 3.0 |
| 國史館 | [ROC Academia Historica with ROC 100th anniversary decoration 20111126.jpg](https://commons.wikimedia.org/wiki/File:ROC_Academia_Historica_with_ROC_100th_anniversary_decoration_20111126.jpg) | lienyuan lee | CC BY 3.0 |
| 德基水庫 | [2011年4月5日德基水庫.JPG](https://commons.wikimedia.org/wiki/File:2011%E5%B9%B44%E6%9C%885%E6%97%A5%E5%BE%B7%E5%9F%BA%E6%B0%B4%E5%BA%AB.JPG) | Ckbubutp | CC BY-SA 3.0 |
| 伸港福安宮 | [伸港福安宫拜殿.jpg](https://commons.wikimedia.org/wiki/File:%E4%BC%B8%E6%B8%AF%E7%A6%8F%E5%AE%89%E5%AE%AB%E6%8B%9C%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大池西林寺 | [大池西林寺｜遠景.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%B1%A0%E8%A5%BF%E6%9E%97%E5%AF%BA%EF%BD%9C%E9%81%A0%E6%99%AF.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 雲山水夢幻湖 | [34-花蓮雲山水 (28896718933).jpg](https://commons.wikimedia.org/wiki/File:34-%E8%8A%B1%E8%93%AE%E9%9B%B2%E5%B1%B1%E6%B0%B4_%2828896718933%29.jpg) | Sinchen.Lin | CC BY 2.0 |
| 許家真靈殿 | [Hsuchia Zhenlin Temple (10).jpg](https://commons.wikimedia.org/wiki/File:Hsuchia_Zhenlin_Temple_%2810%29.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 池上鄉福德宮 | [池上鄉福德宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%B1%A0%E4%B8%8A%E9%84%89%E7%A6%8F%E5%BE%B7%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 竹北蓮華寺 | [竹北蓮華寺正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%8C%97%E8%93%AE%E8%8F%AF%E5%AF%BA%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 瓊林蔡氏家廟 | [瓊林蔡氏祠堂.jpg](https://commons.wikimedia.org/wiki/File:%E7%93%8A%E6%9E%97%E8%94%A1%E6%B0%8F%E7%A5%A0%E5%A0%82.jpg) | 張雅倫 | CC BY-SA 4.0 |
| 石聖爺廟 | [石聖爺廟.jpg](https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E8%81%96%E7%88%BA%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 瑞穗青蓮寺 | [瑞穗青蓮寺遠照.jpg](https://commons.wikimedia.org/wiki/File:%E7%91%9E%E7%A9%97%E9%9D%92%E8%93%AE%E5%AF%BA%E9%81%A0%E7%85%A7.jpg) | Outlookxp | CC0 |
| 平鎮褒忠祠 | [平鎮褒忠祠正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%B9%B3%E9%8E%AE%E8%A4%92%E5%BF%A0%E7%A5%A0%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 觀音復興宮 | [觀音復興宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%A7%80%E9%9F%B3%E5%BE%A9%E8%88%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大武力福德宮 | [大武力福德宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%AD%A6%E5%8A%9B%E7%A6%8F%E5%BE%B7%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新營太子宮 | [Xinying Taizi Temple in Tainan, Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Xinying_Taizi_Temple_in_Tainan%2C_Taiwan.jpg) | ​中華民國總統府 | CC BY 2.0 |
| 宜蘭磚窯 | [宜蘭磚窯.JPG](https://commons.wikimedia.org/wiki/File:%E5%AE%9C%E8%98%AD%E7%A3%9A%E7%AA%AF.JPG) | Alice | CC BY-SA 3.0 |
| 龜山 | [龍虎塔 Dragon and Tiger Pagodas - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%BE%8D%E8%99%8E%E5%A1%94_Dragon_and_Tiger_Pagodas_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 十八羅漢山 | [Luohan Mountain 羅漢山 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Luohan_Mountain_%E7%BE%85%E6%BC%A2%E5%B1%B1_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 青埔青昇宮 | [青埔青昇宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%9D%92%E5%9F%94%E9%9D%92%E6%98%87%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 宏德宮 | [鶯歌宏德宮孫臏廟.jpg](https://commons.wikimedia.org/wiki/File:%E9%B6%AF%E6%AD%8C%E5%AE%8F%E5%BE%B7%E5%AE%AE%E5%AD%AB%E8%87%8F%E5%BB%9F.jpg) | Outlookxp | CC BY 4.0 |
| 芳苑白馬峰普天宮 | [芳苑白馬峰普天宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%8A%B3%E8%8B%91%E7%99%BD%E9%A6%AC%E5%B3%B0%E6%99%AE%E5%A4%A9%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大社保元宮 | [大社保元宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E7%A4%BE%E4%BF%9D%E5%85%83%E5%AE%AE.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 樂善寺 | [樂善寺正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%A8%82%E5%96%84%E5%AF%BA%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 小鬼湖 | [XiaoGuiHu, Ivan Tsung-Yi Lin, 002.jpg](https://commons.wikimedia.org/wiki/File:XiaoGuiHu%2C_Ivan_Tsung-Yi_Lin%2C_002.jpg) | Ivan Tsung-Yi Lin | CC BY-SA 4.0 |
| 開元殿 | [開元殿與鄭成功紀念公園門口.jpg](https://commons.wikimedia.org/wiki/File:%E9%96%8B%E5%85%83%E6%AE%BF%E8%88%87%E9%84%AD%E6%88%90%E5%8A%9F%E7%B4%80%E5%BF%B5%E5%85%AC%E5%9C%92%E9%96%80%E5%8F%A3.jpg) | Outlookxp | CC BY-SA 4.0 |
| 永和保福宮 | [2016年永和保福宮.jpg](https://commons.wikimedia.org/wiki/File:2016%E5%B9%B4%E6%B0%B8%E5%92%8C%E4%BF%9D%E7%A6%8F%E5%AE%AE.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 東港鎮海宮 | [東港鎮海宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E6%B8%AF%E9%8E%AE%E6%B5%B7%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 基隆聖安宮 | [基隆聖安宮一景.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%BA%E9%9A%86%E8%81%96%E5%AE%89%E5%AE%AE%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鹿港民俗文物館 | [Lugang Koo's House.JPG](https://commons.wikimedia.org/wiki/File:Lugang_Koo%27s_House.JPG) | Rintojiang | CC BY-SA 3.0 |
| 玉山東峰 | [JadeMountainEasternPeak.jpg](https://commons.wikimedia.org/wiki/File:JadeMountainEasternPeak.jpg) | Peellden | CC BY-SA 3.0 |
| 大鬼湖 | [大鬼湖主湖.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E9%AC%BC%E6%B9%96%E4%B8%BB%E6%B9%96.jpg) | Mutex142857 | CC BY-SA 4.0 |
| 新埤玉環善牧天主堂 | [新埤鄉玉環善牧天主堂.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%A4%E9%84%89%E7%8E%89%E7%92%B0%E5%96%84%E7%89%A7%E5%A4%A9%E4%B8%BB%E5%A0%82.jpg) | WEI, WAN-CHEN（魏琬臻） | CC BY-SA 4.0 |
| 頭城開成寺城隍廟 | [頭城開成寺城隍廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%A0%AD%E5%9F%8E%E9%96%8B%E6%88%90%E5%AF%BA%E5%9F%8E%E9%9A%8D%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 齋明寺 | [齋明寺FUJI0171.JPG](https://commons.wikimedia.org/wiki/File:%E9%BD%8B%E6%98%8E%E5%AF%BAFUJI0171.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 月眉厝龍德廟 | [月眉厝龍德廟牌樓.jpg](https://commons.wikimedia.org/wiki/File:%E6%9C%88%E7%9C%89%E5%8E%9D%E9%BE%8D%E5%BE%B7%E5%BB%9F%E7%89%8C%E6%A8%93.jpg) | Outlookxp | CC BY-SA 4.0 |
| 安平燈塔 | [安平燈塔 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E7%87%88%E5%A1%94_-_panoramio.jpg) | 338km | CC BY 3.0 |
| 霄裡池 | [2021 Xiaoli Pond in Bade District Taoyuan ii.jpg](https://commons.wikimedia.org/wiki/File:2021_Xiaoli_Pond_in_Bade_District_Taoyuan_ii.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 大福補天宮 | [補天宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%A3%9C%E5%A4%A9%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新埔范氏家廟 | [新埔范氏家廟1.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%94%E8%8C%83%E6%B0%8F%E5%AE%B6%E5%BB%9F1.jpg) | 大三可 | CC BY-SA 4.0 |
| 陳清吉洋樓 | [陳清吉洋樓正面 (cropped).jpg](https://commons.wikimedia.org/wiki/File:%E9%99%B3%E6%B8%85%E5%90%89%E6%B4%8B%E6%A8%93%E6%AD%A3%E9%9D%A2_%28cropped%29.jpg) | 李家宇 | CC BY-SA 4.0 |
| 六堆忠義亭 | [六堆忠義祠後殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AD%E5%A0%86%E5%BF%A0%E7%BE%A9%E7%A5%A0%E5%BE%8C%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 國立海洋科技博物館 | [基隆海科館 Keelung Marine Science and Technology Museum - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%BA%E9%9A%86%E6%B5%B7%E7%A7%91%E9%A4%A8_Keelung_Marine_Science_and_Technology_Museum_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 關渡大橋 | [Guandu Bridge.jpg](https://commons.wikimedia.org/wiki/File:Guandu_Bridge.jpg) | Eshium | CC BY 2.0 |
| 合歡北峰 | [Hehuan North Peak retouched.jpg](https://commons.wikimedia.org/wiki/File:Hehuan_North_Peak_retouched.jpg) | bactizzy | CC BY-SA 2.0 |
| 台中朝聖宮 | [台中朝聖宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E4%B8%AD%E6%9C%9D%E8%81%96%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 南方澳南天宮 | [蘇澳鎮南方澳南天宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%98%87%E6%BE%B3%E9%8E%AE%E5%8D%97%E6%96%B9%E6%BE%B3%E5%8D%97%E5%A4%A9%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 觀音鼻 | [Looking north towards Guanyinbi.jpg](https://commons.wikimedia.org/wiki/File:Looking_north_towards_Guanyinbi.jpg) | Mariversa | CC BY-SA 2.0 |
| 廣應廟 | [廣應廟王爺誕辰日照.jpg](https://commons.wikimedia.org/wiki/File:%E5%BB%A3%E6%87%89%E5%BB%9F%E7%8E%8B%E7%88%BA%E8%AA%95%E8%BE%B0%E6%97%A5%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 嘉義孔子廟 | [嘉義孔子廟大成殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E5%AD%94%E5%AD%90%E5%BB%9F%E5%A4%A7%E6%88%90%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 東小南山 | [Dongxiaonanshan.JPG](https://commons.wikimedia.org/wiki/File:Dongxiaonanshan.JPG) | Mohyla103 | CC BY-SA 4.0 |
| 霧峰林家花園 | [霧峰林家將軍府.jpg](https://commons.wikimedia.org/wiki/File:%E9%9C%A7%E5%B3%B0%E6%9E%97%E5%AE%B6%E5%B0%87%E8%BB%8D%E5%BA%9C.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 湖西天后宮 | [湖西天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%B9%96%E8%A5%BF%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 國聖港燈塔 | [國聖港燈塔.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%8B%E8%81%96%E6%B8%AF%E7%87%88%E5%A1%94.jpg) | Wz4088 | CC BY-SA 4.0 |
| 愛河 | [Kaohsiung-Love-River.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung-Love-River.jpg) | Taken by Henry Trotter | Public domain |
| 白玉瀑布 | [Bai-Yu Waterfall01.jpg](https://commons.wikimedia.org/wiki/File:Bai-Yu_Waterfall01.jpg) | Eric850130 | CC BY-SA 4.0 |
| 東吉嶼燈塔 | [South Penghu Marine National Park (8).jpg](https://commons.wikimedia.org/wiki/File:South_Penghu_Marine_National_Park_%288%29.jpg) | Tony kang peppy | CC BY-SA 4.0 |
| 龍昇湖 | [苗栗縣造橋鄉龍昇湖與龍湖宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%8B%97%E6%A0%97%E7%B8%A3%E9%80%A0%E6%A9%8B%E9%84%89%E9%BE%8D%E6%98%87%E6%B9%96%E8%88%87%E9%BE%8D%E6%B9%96%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 原臺南水道 | [山上淨水廠.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%B1%E4%B8%8A%E6%B7%A8%E6%B0%B4%E5%BB%A0.jpg) | A0918342951 | CC BY-SA 4.0 |
| 宗聖公祠 | [屏東縣宗聖公祠.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E7%B8%A3%E5%AE%97%E8%81%96%E5%85%AC%E7%A5%A0.jpg) | 黃映溓 | CC BY-SA 4.0 |
| 竹南五穀宮 | [竹南五穀宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%8D%97%E4%BA%94%E7%A9%80%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 牡丹灣 | [Xuhai Guanyin nasal reserve area.jpg](https://commons.wikimedia.org/wiki/File:Xuhai_Guanyin_nasal_reserve_area.jpg) | S0929080674 | CC BY-SA 4.0 |
| 大溪福仁宮 | [大溪 福仁宮 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%BA%AA_%E7%A6%8F%E4%BB%81%E5%AE%AE_-_panoramio.jpg) | Foxy Who \(^∀^)/ | CC BY-SA 3.0 |
| 利澤簡廣惠宮 | [利澤簡廣惠宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%88%A9%E6%BE%A4%E7%B0%A1%E5%BB%A3%E6%83%A0%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 卯澳利洋宮 | [卯澳利洋宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%AF%E6%BE%B3%E5%88%A9%E6%B4%8B%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 慈雲寺 | [大庄慈雲寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%BA%84%E6%85%88%E9%9B%B2%E5%AF%BA.jpg) | Outlookxp | CC BY 4.0 |
| 三重義天宮 | [SanChung I-Tien temple 1.JPG](https://commons.wikimedia.org/wiki/File:SanChung_I-Tien_temple_1.JPG) | Latinboy | CC BY-SA 3.0 |
| 先天宮 | [Shian Tian Kung new.jpg](https://commons.wikimedia.org/wiki/File:Shian_Tian_Kung_new.jpg) | CYLu | CC BY-SA 4.0 |
| 下淡水溪鐵橋 | [下淡水溪鐵橋（高屏溪舊鐵橋）.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%8B%E6%B7%A1%E6%B0%B4%E6%BA%AA%E9%90%B5%E6%A9%8B%EF%BC%88%E9%AB%98%E5%B1%8F%E6%BA%AA%E8%88%8A%E9%90%B5%E6%A9%8B%EF%BC%89.jpg) | WEI, WAN-CHEN（魏琬臻） | CC BY-SA 4.0 |
| 雙連坡福明宮 | [雙連坡福明宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%99%E9%80%A3%E5%9D%A1%E7%A6%8F%E6%98%8E%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 天恩彌勒佛院 | [天恩彌勒佛院大殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A9%E6%81%A9%E5%BD%8C%E5%8B%92%E4%BD%9B%E9%99%A2%E5%A4%A7%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 基隆濟安宮 | [Keelung Jian Temple 02 20250615.jpg](https://commons.wikimedia.org/wiki/File:Keelung_Jian_Temple_02_20250615.jpg) | 阿道 | CC BY-SA 4.0 |
| 七股龍山宮 | [七股龍山宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E8%82%A1%E9%BE%8D%E5%B1%B1%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | 林振宇 | CC BY-SA 4.0 |
| 東石福靈宮 | [東石鄉福靈宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E7%9F%B3%E9%84%89%E7%A6%8F%E9%9D%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 池有山 | [ChiYouMountain.jpg](https://commons.wikimedia.org/wiki/File:ChiYouMountain.jpg) | Peellden | CC BY-SA 3.0 |
| 金城湖 | [金城湖.JPG](https://commons.wikimedia.org/wiki/File:%E9%87%91%E5%9F%8E%E6%B9%96.JPG) | Outlookxp | CC BY-SA 3.0 |
| 古坑嘉興宮 | [古坑嘉興宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%A4%E5%9D%91%E5%98%89%E8%88%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 銅鑼圈三元宮 | [銅鑼圈三元宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%8A%85%E9%91%BC%E5%9C%88%E4%B8%89%E5%85%83%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 桃園姜太公廟 | [桃園姜太公廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%A1%83%E5%9C%92%E5%A7%9C%E5%A4%AA%E5%85%AC%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 大溪龍山寺 | [大溪龍山寺正面遠照.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%BA%AA%E9%BE%8D%E5%B1%B1%E5%AF%BA%E6%AD%A3%E9%9D%A2%E9%81%A0%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 德元埤水庫 | [德元埤 Deyuanpi - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%BE%B7%E5%85%83%E5%9F%A4_Deyuanpi_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 鹽水大眾廟 | [鹽水大眾廟.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E5%A4%A7%E7%9C%BE%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新屋天后宮 | [新屋天后宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%B1%8B%E5%A4%A9%E5%90%8E%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 金門民俗文化村 | [山后民俗村 - Shanhou Folk Culture Village - 2014.09 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%B1%E5%90%8E%E6%B0%91%E4%BF%97%E6%9D%91_-_Shanhou_Folk_Culture_Village_-_2014.09_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 竹北六張犁林家祠 | [竹北六張犁林家祠(202011211023).jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%8C%97%E5%85%AD%E5%BC%B5%E7%8A%81%E6%9E%97%E5%AE%B6%E7%A5%A0%28202011211023%29.jpg) | WU, TIEN-HSI | CC BY-SA 4.0 |
| 台北郵局 | [2021年12月的臺北郵局.jpg](https://commons.wikimedia.org/wiki/File:2021%E5%B9%B412%E6%9C%88%E7%9A%84%E8%87%BA%E5%8C%97%E9%83%B5%E5%B1%80.jpg) | Mrmarkertw | CC BY-SA 4.0 |
| 羅東林業文化園區 | [羅東林區管理處貯木池區.JPG](https://commons.wikimedia.org/wiki/File:%E7%BE%85%E6%9D%B1%E6%9E%97%E5%8D%80%E7%AE%A1%E7%90%86%E8%99%95%E8%B2%AF%E6%9C%A8%E6%B1%A0%E5%8D%80.JPG) | 王彥翔 | CC BY-SA 3.0 |
| 東港東隆宮 | [Donglong Temple-02.2025-03-10.jpg](https://commons.wikimedia.org/wiki/File:Donglong_Temple-02.2025-03-10.jpg) | 阿道 | CC BY-SA 4.0 |
| 景美集應廟 | [景美集應廟.jpg](https://commons.wikimedia.org/wiki/File:%E6%99%AF%E7%BE%8E%E9%9B%86%E6%87%89%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 后里張天機宅 | [后里張天機宅第一進建築.jpg](https://commons.wikimedia.org/wiki/File:%E5%90%8E%E9%87%8C%E5%BC%B5%E5%A4%A9%E6%A9%9F%E5%AE%85%E7%AC%AC%E4%B8%80%E9%80%B2%E5%BB%BA%E7%AF%89.jpg) | Kuochien | CC BY-SA 4.0 |
| 苗栗市田心謝氏陳留堂 | [田心謝氏陳留堂.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%B0%E5%BF%83%E8%AC%9D%E6%B0%8F%E9%99%B3%E7%95%99%E5%A0%82.jpg) | Outlookxp | CC BY 4.0 |
| 戰爭與和平紀念公園主題館 | [高雄市戰爭與和平紀念公園主題館與「飛鄉」紀念碑.jpg](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E9%9B%84%E5%B8%82%E6%88%B0%E7%88%AD%E8%88%87%E5%92%8C%E5%B9%B3%E7%B4%80%E5%BF%B5%E5%85%AC%E5%9C%92%E4%B8%BB%E9%A1%8C%E9%A4%A8%E8%88%87%E3%80%8C%E9%A3%9B%E9%84%89%E3%80%8D%E7%B4%80%E5%BF%B5%E7%A2%91.jpg) | Bunnyman17 | CC BY-SA 4.0 |
| 太平山國家森林遊樂區 | [太平山森林遊樂區FUJI8469.JPG](https://commons.wikimedia.org/wiki/File:%E5%A4%AA%E5%B9%B3%E5%B1%B1%E6%A3%AE%E6%9E%97%E9%81%8A%E6%A8%82%E5%8D%80FUJI8469.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 崇蘭蕭氏家廟 | [崇蘭蕭氏家廟 2018.jpg](https://commons.wikimedia.org/wiki/File:%E5%B4%87%E8%98%AD%E8%95%AD%E6%B0%8F%E5%AE%B6%E5%BB%9F_2018.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 白河水庫 | [白河水庫 Baihe Reservoir - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%B3%E6%B0%B4%E5%BA%AB_Baihe_Reservoir_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 北寮保安宮 | [北寮保安宮 01 秀面.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%AF%AE%E4%BF%9D%E5%AE%89%E5%AE%AE_01_%E7%A7%80%E9%9D%A2.jpg) | 雲角 | CC BY-SA 4.0 |
| 新莊廣福宮 | [新莊廣福宮斜照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%8E%8A%E5%BB%A3%E7%A6%8F%E5%AE%AE%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 南投碧山巖 | [南投碧山巖正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E6%8A%95%E7%A2%A7%E5%B1%B1%E5%B7%96%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 中埔代天府 | [中埔代天府.JPG](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%9F%94%E4%BB%A3%E5%A4%A9%E5%BA%9C.JPG) | Outlookxp | CC BY-SA 4.0 |
| 東港豐隆宮 | [東港豐隆宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E6%B8%AF%E8%B1%90%E9%9A%86%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 張家旭昇居 | [張家旭昇居.jpg](https://commons.wikimedia.org/wiki/File:%E5%BC%B5%E5%AE%B6%E6%97%AD%E6%98%87%E5%B1%85.jpg) | Outlookxp | CC BY 4.0 |
| 新庄開山宮 | [新庄開山宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%BA%84%E9%96%8B%E5%B1%B1%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 萬和宮 | [萬和宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%90%AC%E5%92%8C%E5%AE%AE.jpg) | Eden Chen | CC BY-SA 3.0 |
| 白石湖吊橋 | [Baishihu Suspension Bridge2018.jpg](https://commons.wikimedia.org/wiki/File:Baishihu_Suspension_Bridge2018.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 集義祠 | [集義祠正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%86%E7%BE%A9%E7%A5%A0%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 高雄關帝廟 | [Kaohsiung Guandi Temple 01 20260115.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Guandi_Temple_01_20260115.jpg) | 阿道 | CC BY-SA 4.0 |
| 西嶼東臺 | [澎湖-東台古堡2.JPG](https://commons.wikimedia.org/wiki/File:%E6%BE%8E%E6%B9%96-%E6%9D%B1%E5%8F%B0%E5%8F%A4%E5%A0%A12.JPG) | Mimicat1531 | CC BY-SA 3.0 |
| 中都濕地公園 | [Zhongdu Wetlands Park 2015.JPG](https://commons.wikimedia.org/wiki/File:Zhongdu_Wetlands_Park_2015.JPG) | Wpcpey | CC BY 4.0 |
| 湖山水庫 | [Hushan Dam 2190908.jpg](https://commons.wikimedia.org/wiki/File:Hushan_Dam_2190908.jpg) | Alexchris | CC0 |
| 碧月軒 | [Biyuexuan (cropped).jpg](https://commons.wikimedia.org/wiki/File:Biyuexuan_%28cropped%29.jpg) | 李家宇 | CC BY-SA 4.0 |
| 林先生廟 | [二水林先生廟.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E6%B0%B4%E6%9E%97%E5%85%88%E7%94%9F%E5%BB%9F.jpg) | Outlookxp | CC BY 4.0 |
| 馬鳴山鎮安宮 | [馬鳴山鎮安宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%AC%E9%B3%B4%E5%B1%B1%E9%8E%AE%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 五條港安西府 | [五條港千歲廟.JPG](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E6%A2%9D%E6%B8%AF%E5%8D%83%E6%AD%B2%E5%BB%9F.JPG) | Suzuki1314 at Chinese Wikipedia | Public domain |
| 五指山 | [Mountain of fire-fingers.jpg](https://commons.wikimedia.org/wiki/File:Mountain_of_fire-fingers.jpg) | Peellden | CC BY-SA 3.0 |
| 北院廟 | [北院廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%99%A2%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 國家廣播文物館 | [National Radio Museum and a transmission antenna (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:National_Radio_Museum_and_a_transmission_antenna_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 3.0 |
| 吳鳳廟 | [吳鳳廟前殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%90%B3%E9%B3%B3%E5%BB%9F%E5%89%8D%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 烏石鼻 | [Wushibi Cape 烏石鼻 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Wushibi_Cape_%E7%83%8F%E7%9F%B3%E9%BC%BB_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 坪頂大湖福德宮 | [坪頂大湖福德宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%9D%AA%E9%A0%82%E5%A4%A7%E6%B9%96%E7%A6%8F%E5%BE%B7%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 九龍山天寶寺 | [九龍山天寶寺正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B9%9D%E9%BE%8D%E5%B1%B1%E5%A4%A9%E5%AF%B6%E5%AF%BA%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 舊打狗驛故事館 | [Takao Railway Museum.JPG](https://commons.wikimedia.org/wiki/File:Takao_Railway_Museum.JPG) | SSR2000 | CC BY-SA 3.0 |
| 國立自然科學博物館九二一地震教育園區 | [Museum 921.JPG](https://commons.wikimedia.org/wiki/File:Museum_921.JPG) | Iv0202 | CC BY-SA 3.0 |
| 水上苦竹寺 | [水上苦竹寺正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B4%E4%B8%8A%E8%8B%A6%E7%AB%B9%E5%AF%BA%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 石岡水壩 | [Shigang Dam, as taken on 7th October 2020.jpg](https://commons.wikimedia.org/wiki/File:Shigang_Dam%2C_as_taken_on_7th_October_2020.jpg) | Kai3952 | CC BY-SA 4.0 |
| 慶興廟 | [慶興廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%85%B6%E8%88%88%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 草屯林太師廟 | [草屯林太師廟.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%89%E5%B1%AF%E6%9E%97%E5%A4%AA%E5%B8%AB%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 原日軍臺南衛戍病院 | [成功大學台文系館(日軍臺南衛戍病院).jpg](https://commons.wikimedia.org/wiki/File:%E6%88%90%E5%8A%9F%E5%A4%A7%E5%AD%B8%E5%8F%B0%E6%96%87%E7%B3%BB%E9%A4%A8%28%E6%97%A5%E8%BB%8D%E8%87%BA%E5%8D%97%E8%A1%9B%E6%88%8D%E7%97%85%E9%99%A2%29.jpg) | Hsiaochenan | CC BY-SA 4.0 |
| 大湖法雲寺 | [大湖法雲禪寺大雄寶殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%B9%96%E6%B3%95%E9%9B%B2%E7%A6%AA%E5%AF%BA%E5%A4%A7%E9%9B%84%E5%AF%B6%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 通霄神社 | [通霄神社20130724.JPG](https://commons.wikimedia.org/wiki/File:%E9%80%9A%E9%9C%84%E7%A5%9E%E7%A4%BE20130724.JPG) | Comet115 | CC BY-SA 3.0 |
| 獅頭山 | [獅仔頭山 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%8D%85%E4%BB%94%E9%A0%AD%E5%B1%B1_-_panoramio.jpg) | Daniel Guo | CC BY-SA 3.0 |
| 烏石鼻海岸自然保留區 | [View through trees to Wushihbi.jpg](https://commons.wikimedia.org/wiki/File:View_through_trees_to_Wushihbi.jpg) | kxz Chen | CC BY-SA 2.0 |
| 鳳山紅毛港保安堂 | [鳳山(紅毛港)保安堂.JPG](https://commons.wikimedia.org/wiki/File:%E9%B3%B3%E5%B1%B1%28%E7%B4%85%E6%AF%9B%E6%B8%AF%29%E4%BF%9D%E5%AE%89%E5%A0%82.JPG) | Ahph | CC BY-SA 4.0 |
| 新莊文昌祠 | [新莊文昌祠一景.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%8E%8A%E6%96%87%E6%98%8C%E7%A5%A0%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 舊社南興宮 | [舊社南興宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%88%8A%E7%A4%BE%E5%8D%97%E8%88%88%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 頭份太陽宮 | [頭份太陽宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%A0%AD%E4%BB%BD%E5%A4%AA%E9%99%BD%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 牛峰境五靈公廟 | [牛角五靈公廟 Niujiao Wulinggong Temple - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%89%9B%E8%A7%92%E4%BA%94%E9%9D%88%E5%85%AC%E5%BB%9F_Niujiao_Wulinggong_Temple_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 南安 | [Zhuole Bridge from Nanan.jpg](https://commons.wikimedia.org/wiki/File:Zhuole_Bridge_from_Nanan.jpg) | wiccahwang | CC BY 2.0 |
| 四草溼地 | [Sihcao Green Tunnel.JPG](https://commons.wikimedia.org/wiki/File:Sihcao_Green_Tunnel.JPG) | Koika | CC BY-SA 1.0 |
| 鹽水武廟 | [鹽水武廟.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E6%AD%A6%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 高雄清真寺 | [Kaohsiung Mosque.JPG](https://commons.wikimedia.org/wiki/File:Kaohsiung_Mosque.JPG) | Chongkian | CC BY-SA 3.0 |
| 滿月圓國家森林遊樂區 | [滿月圓森林遊樂區遊客中心 Manyueyuan Forest Recreation Area Visitor Center - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%BB%BF%E6%9C%88%E5%9C%93%E6%A3%AE%E6%9E%97%E9%81%8A%E6%A8%82%E5%8D%80%E9%81%8A%E5%AE%A2%E4%B8%AD%E5%BF%83_Manyueyuan_Forest_Recreation_Area_Visitor_Center_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 萬華林宅 | [西園路旁的萬華林宅.jpg](https://commons.wikimedia.org/wiki/File:%E8%A5%BF%E5%9C%92%E8%B7%AF%E6%97%81%E7%9A%84%E8%90%AC%E8%8F%AF%E6%9E%97%E5%AE%85.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 小門鯨魚洞 | [Whale Cave in Penghu - side.JPG](https://commons.wikimedia.org/wiki/File:Whale_Cave_in_Penghu_-_side.JPG) | Sovxx | CC BY-SA 3.0 |
| 太陽埤 | [太陽埤 Taiyang Lake - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%AA%E9%99%BD%E5%9F%A4_Taiyang_Lake_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 南瀛天文教育園區 | [TAEA Dome.JPG](https://commons.wikimedia.org/wiki/File:TAEA_Dome.JPG) | SSR2000 | CC BY-SA 3.0 |
| 東新埤 | [Dongxin Lake 東新埤 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Dongxin_Lake_%E6%9D%B1%E6%96%B0%E5%9F%A4_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 貢寮新社慈仁宮 | [新社慈仁宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E7%A4%BE%E6%85%88%E4%BB%81%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 玉里慈惠堂 | [玉里慈惠堂 (15).jpg](https://commons.wikimedia.org/wiki/File:%E7%8E%89%E9%87%8C%E6%85%88%E6%83%A0%E5%A0%82_%2815%29.jpg) | 雲角 | CC BY-SA 4.0 |
| 龍潭永福宮 | [三坑子永福宮-三坑子永福宮01-開.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E5%9D%91%E5%AD%90%E6%B0%B8%E7%A6%8F%E5%AE%AE-%E4%B8%89%E5%9D%91%E5%AD%90%E6%B0%B8%E7%A6%8F%E5%AE%AE01-%E9%96%8B.jpg) | 創作者：林煒舒。貢獻者：桃園市政府 | CC BY 3.0 |
| 武昌宮 | [武昌宮.JPG](https://commons.wikimedia.org/wiki/File:%E6%AD%A6%E6%98%8C%E5%AE%AE.JPG) | 阿文 | CC BY-SA 3.0 |
| 嘉義北回歸線標誌 | [Tropic of Cancer Monument in Chiayi Taiwan 01.jpg](https://commons.wikimedia.org/wiki/File:Tropic_of_Cancer_Monument_in_Chiayi_Taiwan_01.jpg) | chia ying Yang | CC BY 2.0 |
| 元邦皇冠商業大樓 | [永豐銀行基隆分行 麗榮皇冠大樓 20070226.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E8%B1%90%E9%8A%80%E8%A1%8C%E5%9F%BA%E9%9A%86%E5%88%86%E8%A1%8C_%E9%BA%97%E6%A6%AE%E7%9A%87%E5%86%A0%E5%A4%A7%E6%A8%93_20070226.jpg) | Bigmorr | CC BY-SA 3.0 |
| 成龍溼地 | [11-雲林成龍溼地 (29484616426).jpg](https://commons.wikimedia.org/wiki/File:11-%E9%9B%B2%E6%9E%97%E6%88%90%E9%BE%8D%E6%BA%BC%E5%9C%B0_%2829484616426%29.jpg) | Sinchen.Lin | CC BY 2.0 |
| 內門紫竹寺 | [內門紫竹寺.JPG](https://commons.wikimedia.org/wiki/File:%E5%85%A7%E9%96%80%E7%B4%AB%E7%AB%B9%E5%AF%BA.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 大埔水庫 | [Tai Po Reservoir water.jpg](https://commons.wikimedia.org/wiki/File:Tai_Po_Reservoir_water.jpg) | Peellden | CC BY-SA 3.0 |
| 合歡東峰 | [Hehuan East Peak.jpg](https://commons.wikimedia.org/wiki/File:Hehuan_East_Peak.jpg) | Joe Lo | CC BY-SA 2.0 |
| 東港溪 | [Jinde Bridge 20210328.jpg](https://commons.wikimedia.org/wiki/File:Jinde_Bridge_20210328.jpg) | StevenK234 | CC BY-SA 4.0 |
| 成美公堂 | [成美公堂公媽廳.jpg](https://commons.wikimedia.org/wiki/File:%E6%88%90%E7%BE%8E%E5%85%AC%E5%A0%82%E5%85%AC%E5%AA%BD%E5%BB%B3.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 萬丹萬泉寺 | [萬泉寺.jpg](https://commons.wikimedia.org/wiki/File:%E8%90%AC%E6%B3%89%E5%AF%BA.jpg) | Outlookxp | CC BY-SA 4.0 |
| 慶誠宮 | [慶誠宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%85%B6%E8%AA%A0%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 開山凌雲寺 | [觀音山(開山凌雲寺).jpg](https://commons.wikimedia.org/wiki/File:%E8%A7%80%E9%9F%B3%E5%B1%B1%28%E9%96%8B%E5%B1%B1%E5%87%8C%E9%9B%B2%E5%AF%BA%29.jpg) | 李政吉 | CC BY-SA 4.0 |
| 金門朱子祠 | [Kinmen - Zhu Zi Ci - DSCF9441 (cropped).JPG](https://commons.wikimedia.org/wiki/File:Kinmen_-_Zhu_Zi_Ci_-_DSCF9441_%28cropped%29.JPG) | User:Vmenkov | CC BY-SA 3.0 |
| 竹北六張犁大夫第 | [竹北六張犁大夫第近照.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%8C%97%E5%85%AD%E5%BC%B5%E7%8A%81%E5%A4%A7%E5%A4%AB%E7%AC%AC%E8%BF%91%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 崗山之眼 | [Siaogangshan Skywalk Park 岡山之眼全景.jpg](https://commons.wikimedia.org/wiki/File:Siaogangshan_Skywalk_Park_%E5%B2%A1%E5%B1%B1%E4%B9%8B%E7%9C%BC%E5%85%A8%E6%99%AF.jpg) | (Mark Red) | CC0 |
| 貴文宮 | [貴文宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%B2%B4%E6%96%87%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新北市美術館 | [New Taipei City Art Museum 20230414.jpg](https://commons.wikimedia.org/wiki/File:New_Taipei_City_Art_Museum_20230414.jpg) | 新北市政府 | Attribution |
| 安平開臺天后宮 | [安平開臺天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E9%96%8B%E8%87%BA%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 3.0 |
| 嘉義市嘉興宮 | [嘉義市嘉興宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E5%B8%82%E5%98%89%E8%88%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 寶山第二水庫 | [Baoshan II Reservoir.jpg](https://commons.wikimedia.org/wiki/File:Baoshan_II_Reservoir.jpg) | Peellden | CC BY-SA 3.0 |
| 仁義潭水庫 | [Ren-Yi Tan Reservoir F1000015.JPG](https://commons.wikimedia.org/wiki/File:Ren-Yi_Tan_Reservoir_F1000015.JPG) | Teng Feng-Chou | CC BY-SA 3.0 |
| 五十三將軍廟 | [五十三將軍廟.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E5%8D%81%E4%B8%89%E5%B0%87%E8%BB%8D%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 姜子寮山 | [Mt JIANGZILIAO 山頂平台2016.jpg](https://commons.wikimedia.org/wiki/File:Mt_JIANGZILIAO_%E5%B1%B1%E9%A0%82%E5%B9%B3%E5%8F%B02016.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 野柳漁港 | [2021 Yeliu Fishing Port i.jpg](https://commons.wikimedia.org/wiki/File:2021_Yeliu_Fishing_Port_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 新埔陳氏宗祠 | [新埔陳氏宗祠外觀.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%94%E9%99%B3%E6%B0%8F%E5%AE%97%E7%A5%A0%E5%A4%96%E8%A7%80.jpg) | Rick888chen | CC BY-SA 4.0 |
| 虎頭埤 | [虎頭埤風景區 Hutoupi Scenic Area - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E8%99%8E%E9%A0%AD%E5%9F%A4%E9%A2%A8%E6%99%AF%E5%8D%80_Hutoupi_Scenic_Area_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 過溝建德宮 | [Jian de temple-1.jpg](https://commons.wikimedia.org/wiki/File:Jian_de_temple-1.jpg) | User:CYLu | CC BY-SA 4.0 |
| 奇萊鼻 | [Qilaibi Cape, Hualian 花蓮奇萊鼻 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Qilaibi_Cape%2C_Hualian_%E8%8A%B1%E8%93%AE%E5%A5%87%E8%90%8A%E9%BC%BB_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 宣王宮 | [宣王宮斜照.jpg](https://commons.wikimedia.org/wiki/File:%E5%AE%A3%E7%8E%8B%E5%AE%AE%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 雷公埤 | [雷公埤 Pond of Thor - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%B7%E5%85%AC%E5%9F%A4_Pond_of_Thor_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 鶯歌碧龍宮 | [鶯歌碧龍宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%B6%AF%E6%AD%8C%E7%A2%A7%E9%BE%8D%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 凌雲禪寺 | [2018 Lingyun Zen Temple.jpg](https://commons.wikimedia.org/wiki/File:2018_Lingyun_Zen_Temple.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 東港鎮明德佛堂 | [Donggang Ming Tak Buddhist Temple-01.2025-03-10.jpg](https://commons.wikimedia.org/wiki/File:Donggang_Ming_Tak_Buddhist_Temple-01.2025-03-10.jpg) | 阿道 | CC BY-SA 4.0 |
| 大橫屏山 | [Mount Dahengping and Mount Erzai.jpg](https://commons.wikimedia.org/wiki/File:Mount_Dahengping_and_Mount_Erzai.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 劉啟祥美術紀念館 | [頤樓主樓照.jpg](https://commons.wikimedia.org/wiki/File:%E9%A0%A4%E6%A8%93%E4%B8%BB%E6%A8%93%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 大崗山 | [Dagang Mountain Tourist Area paifang 20191231.jpg](https://commons.wikimedia.org/wiki/File:Dagang_Mountain_Tourist_Area_paifang_20191231.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 面天山 | [面天山.JPG](https://commons.wikimedia.org/wiki/File:%E9%9D%A2%E5%A4%A9%E5%B1%B1.JPG) | Ianbu | CC BY-SA 3.0 |
| 龜尾湖 | [Lagoon of Turtle Island 龜山島潟湖 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Lagoon_of_Turtle_Island_%E9%BE%9C%E5%B1%B1%E5%B3%B6%E6%BD%9F%E6%B9%96_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 雲林布袋戲館 | [Yunlin Hand Puppet Museum front view.jpg](https://commons.wikimedia.org/wiki/File:Yunlin_Hand_Puppet_Museum_front_view.jpg) | Bunkichi Chang | CC BY 2.0 |
| 小琉球三隆宮 | [小琉球三隆宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%8F%E7%90%89%E7%90%83%E4%B8%89%E9%9A%86%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 西螺振文書院 | [西螺振文書院.JPG](https://commons.wikimedia.org/wiki/File:%E8%A5%BF%E8%9E%BA%E6%8C%AF%E6%96%87%E6%9B%B8%E9%99%A2.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 蘭柵尾山 | [闌柵尾山 Lanzhawei Mountain - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%97%8C%E6%9F%B5%E5%B0%BE%E5%B1%B1_Lanzhawei_Mountain_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 崁斗山 | [Looking north towards the landslide scar area on the side of Mount Kandou on a sunny September afternoon.jpg](https://commons.wikimedia.org/wiki/File:Looking_north_towards_the_landslide_scar_area_on_the_side_of_Mount_Kandou_on_a_sunny_September_afternoon.jpg) | Kai3952 | CC BY-SA 4.0 |
| 永和山水庫 | [Yonghe Shan Reservoir.jpg](https://commons.wikimedia.org/wiki/File:Yonghe_Shan_Reservoir.jpg) | Yoxem | CC BY-SA 3.0 |
| 蘭陽冬瓜山進興宮 | [蘭陽冬瓜山進興宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%98%AD%E9%99%BD%E5%86%AC%E7%93%9C%E5%B1%B1%E9%80%B2%E8%88%88%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 芎林文林閣 | [芎林文林閣.jpg](https://commons.wikimedia.org/wiki/File:%E8%8A%8E%E6%9E%97%E6%96%87%E6%9E%97%E9%96%A3.jpg) | Outlookxp | CC BY-SA 4.0 |
| 港口灣 | [哑口海 - Yakou Sea - 2012.02 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%91%E5%8F%A3%E6%B5%B7_-_Yakou_Sea_-_2012.02_-_panoramio.jpg) | rheins | CC BY 3.0 |
| 岡山水塔 | [岡山水塔.JPG](https://commons.wikimedia.org/wiki/File:%E5%B2%A1%E5%B1%B1%E6%B0%B4%E5%A1%94.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 大湖公園 | [大湖公園 Dahu Park - panoramio (3).jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%B9%96%E5%85%AC%E5%9C%92_Dahu_Park_-_panoramio_%283%29.jpg) | lienyuan lee | CC BY 3.0 |
| 北埔姜氏家廟 | [北埔姜氏家廟.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%9F%94%E5%A7%9C%E6%B0%8F%E5%AE%B6%E5%BB%9F.jpg) | Ckfhouse | CC BY-SA 4.0 |
| 大安溪鐵橋 | [Old Mountain Railway Taiwan-Ta-an river-bridge-P1020654.JPG](https://commons.wikimedia.org/wiki/File:Old_Mountain_Railway_Taiwan-Ta-an_river-bridge-P1020654.JPG) | Ellery | CC BY-SA 2.5 |
| 集集泰順廊橋 | [集集泰順廊橋東側.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%86%E9%9B%86%E6%B3%B0%E9%A0%86%E5%BB%8A%E6%A9%8B%E6%9D%B1%E5%81%B4.jpg) | Outlookxp | CC BY 4.0 |
| 芝山巖惠濟宮 | [Zhishanyan Huiji Temple-01.2025-05-28.jpg](https://commons.wikimedia.org/wiki/File:Zhishanyan_Huiji_Temple-01.2025-05-28.jpg) | 阿道 | CC BY-SA 4.0 |
| 新東大橋 | [新東大橋.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E6%9D%B1%E5%A4%A7%E6%A9%8B.jpg) | Yuriy kosygin | CC BY-SA 4.0 |
| 興昌教會 | [Xingchang Taitung-County Taiwan Xingchang-Presbyterian-Church-02.jpg](https://commons.wikimedia.org/wiki/File:Xingchang_Taitung-County_Taiwan_Xingchang-Presbyterian-Church-02.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 舊庄開山大帝廟 | [舊庄開山大帝廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%88%8A%E5%BA%84%E9%96%8B%E5%B1%B1%E5%A4%A7%E5%B8%9D%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 三條崙海清宮 | [三條崙海清宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E6%A2%9D%E5%B4%99%E6%B5%B7%E6%B8%85%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 國立臺灣史前文化博物館 | [National Museum of Prehistory, Taitung 02.jpg](https://commons.wikimedia.org/wiki/File:National_Museum_of_Prehistory%2C_Taitung_02.jpg) | Kdm852 | CC BY-SA 4.0 |
| 八德敦德堂 | [八德敦德堂.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AB%E5%BE%B7%E6%95%A6%E5%BE%B7%E5%A0%82.jpg) | Outlookxp | CC BY 4.0 |
| 丹桂宮 | [丹桂宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%B9%E6%A1%82%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 南寮保寧宮 | [南寮保寧宮 立面(陰天).jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E5%AF%AE%E4%BF%9D%E5%AF%A7%E5%AE%AE_%E7%AB%8B%E9%9D%A2%28%E9%99%B0%E5%A4%A9%29.jpg) | 雲角 | CC BY-SA 4.0 |
| 鳳山縣舊城北門 | [Kaohsiung - North Gate (Gongchen Gate) - 北門 (拱辰門) (2026) - img 06.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_-_North_Gate_%28Gongchen_Gate%29_-_%E5%8C%97%E9%96%80_%28%E6%8B%B1%E8%BE%B0%E9%96%80%29_%282026%29_-_img_06.jpg) | Chainwit. | CC BY 4.0 |
| 姊妹潭 | [Two Sisters pond pagoda.jpg](https://commons.wikimedia.org/wiki/File:Two_Sisters_pond_pagoda.jpg) | Rybloo | CC BY-SA 3.0 |
| 愛河之心 | [Heart of Love River Ruyi Lake.jpg](https://commons.wikimedia.org/wiki/File:Heart_of_Love_River_Ruyi_Lake.jpg) | 大雄 汪 | CC BY-SA 2.0 |
| 三芝福成宮 | [三芝福成宮 20160805.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E8%8A%9D%E7%A6%8F%E6%88%90%E5%AE%AE_20160805.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 寶山玖龍宮 | [寶山玖龍宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%AF%B6%E5%B1%B1%E7%8E%96%E9%BE%8D%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 盧纘祥故宅 | [盧纘祥故宅外.jpg](https://commons.wikimedia.org/wiki/File:%E7%9B%A7%E7%BA%98%E7%A5%A5%E6%95%85%E5%AE%85%E5%A4%96.jpg) | Outlookxp | CC BY 4.0 |
| 鯉魚潭水庫 | [鯉魚潭水壩 Liyutan Dam - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%AF%89%E9%AD%9A%E6%BD%AD%E6%B0%B4%E5%A3%A9_Liyutan_Dam_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 轆轆山南峰 | [Lulu Valley Cabin seen from Mount Luk-Luk.jpg](https://commons.wikimedia.org/wiki/File:Lulu_Valley_Cabin_seen_from_Mount_Luk-Luk.jpg) | Taiwan_Mountain | CC BY 2.0 |
| 尾寮山 | [Mount Weiliao and Zhuokou River viewed from Teldreka.jpg](https://commons.wikimedia.org/wiki/File:Mount_Weiliao_and_Zhuokou_River_viewed_from_Teldreka.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 屏東書院 | [屏東書院.JPG](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E6%9B%B8%E9%99%A2.JPG) | Pbdragonwang This file was uploaded with Com | CC BY 3.0 |
| 鹽水埤水庫 | [鹽水埤水庫.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E5%9F%A4%E6%B0%B4%E5%BA%AB.jpg) | Eric850130 | CC BY-SA 4.0 |
| 觀音水庫 | [觀音湖水庫內湖景色.jpg](https://commons.wikimedia.org/wiki/File:%E8%A7%80%E9%9F%B3%E6%B9%96%E6%B0%B4%E5%BA%AB%E5%85%A7%E6%B9%96%E6%99%AF%E8%89%B2.jpg) | Eric850130 | CC BY-SA 4.0 |
| 靜思湖 | [Jing-Si Lake 2 (NPUST).jpg](https://commons.wikimedia.org/wiki/File:Jing-Si_Lake_2_%28NPUST%29.jpg) | Black9869184 | CC BY-SA 4.0 |
| 大甲溪鐵橋 | [2014年的大甲溪花樑鋼橋.jpg](https://commons.wikimedia.org/wiki/File:2014%E5%B9%B4%E7%9A%84%E5%A4%A7%E7%94%B2%E6%BA%AA%E8%8A%B1%E6%A8%91%E9%8B%BC%E6%A9%8B.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 北屯文昌廟 | [Beitun Wenchang Temple.JPG](https://commons.wikimedia.org/wiki/File:Beitun_Wenchang_Temple.JPG) | Fcuk1203 | CC BY-SA 3.0 |
| 九如三山國王廟 | [九如三山國王廟的組合屋.jpg](https://commons.wikimedia.org/wiki/File:%E4%B9%9D%E5%A6%82%E4%B8%89%E5%B1%B1%E5%9C%8B%E7%8E%8B%E5%BB%9F%E7%9A%84%E7%B5%84%E5%90%88%E5%B1%8B.jpg) | Outlookxp | CC BY-SA 4.0 |
| 頭前溪 | [舊港大橋與白地橋.jpg](https://commons.wikimedia.org/wiki/File:%E8%88%8A%E6%B8%AF%E5%A4%A7%E6%A9%8B%E8%88%87%E7%99%BD%E5%9C%B0%E6%A9%8B.jpg) | Yuriy kosygin | CC BY-SA 3.0 |
| 鯉魚潭水壩 | [LiYuTan Reservoir，Taiwan.jpg](https://commons.wikimedia.org/wiki/File:LiYuTan_Reservoir%EF%BC%8CTaiwan.jpg) | Mnb at Chinese Wikipedia | CC BY-SA 3.0 |
| 小琉球碧雲寺 | [小琉球碧雲寺正立面.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%8F%E7%90%89%E7%90%83%E7%A2%A7%E9%9B%B2%E5%AF%BA%E6%AD%A3%E7%AB%8B%E9%9D%A2.jpg) | Koala0090 | CC BY-SA 4.0 |
| 旗後山 | [Mountain Qi Hou, Kaohsiung, Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Mountain_Qi_Hou%2C_Kaohsiung%2C_Taiwan.jpg) | peellden | CC BY 2.0 |
| 港口吊橋 | [Gangkou Suspension Bridge.jpg](https://commons.wikimedia.org/wiki/File:Gangkou_Suspension_Bridge.jpg) | Chongkian | CC BY-SA 4.0 |
| 射日塔 | [View through trees to Sun Shooting Tower.jpg](https://commons.wikimedia.org/wiki/File:View_through_trees_to_Sun_Shooting_Tower.jpg) | Blowing Puffer Fish | CC BY 2.0 |
| 芬園寶藏寺 | [Fenyuan Baozan Temple01.JPG](https://commons.wikimedia.org/wiki/File:Fenyuan_Baozan_Temple01.JPG) | Tttkusoialonis | CC BY-SA 3.0 |
| 大崙湖 | [Dalun Lake.JPG](https://commons.wikimedia.org/wiki/File:Dalun_Lake.JPG) | Pppighil | CC BY-SA 3.0 |
| 烘爐地南山福德宮 | [烘爐地南山福德宮DSC 0245.jpg](https://commons.wikimedia.org/wiki/File:%E7%83%98%E7%88%90%E5%9C%B0%E5%8D%97%E5%B1%B1%E7%A6%8F%E5%BE%B7%E5%AE%AEDSC_0245.jpg) | Taiwankengo | CC BY-SA 3.0 |
| 雙連埤 | [Shuanglian-pi 雙連埤 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Shuanglian-pi_%E9%9B%99%E9%80%A3%E5%9F%A4_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 媽靈宮 | [媽靈宮一景1.jpg](https://commons.wikimedia.org/wiki/File:%E5%AA%BD%E9%9D%88%E5%AE%AE%E4%B8%80%E6%99%AF1.jpg) | Outlookxp | CC BY-SA 4.0 |
| 羅浮橋 | [羅浮橋.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%85%E6%B5%AE%E6%A9%8B.jpg) | Yc9660316 | CC BY-SA 4.0 |
| 八二三戰史館 | [Aug.23 Artillery Battle Museum 20050707.jpg](https://commons.wikimedia.org/wiki/File:Aug.23_Artillery_Battle_Museum_20050707.jpg) | Seasurfer (阿仁 拍攝) | CC BY-SA 3.0 |
| 正統鹿耳門聖母廟 | [鹿耳門聖母廟.JPG](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%80%B3%E9%96%80%E8%81%96%E6%AF%8D%E5%BB%9F.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 中柱港 | [Zhongzhu Harbor.jpg](https://commons.wikimedia.org/wiki/File:Zhongzhu_Harbor.jpg) | Ken Marshall | CC BY 2.0 |
| 成功湖 | [Cheng Kung Lake 成功湖 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Cheng_Kung_Lake_%E6%88%90%E5%8A%9F%E6%B9%96_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 北港溪 | [嘉義縣六腳鄉 北港溪 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E7%B8%A3%E5%85%AD%E8%85%B3%E9%84%89_%E5%8C%97%E6%B8%AF%E6%BA%AA_-_panoramio.jpg) | Chi-Hung Lin | CC BY-SA 3.0 |
| 崙仔庄天門宮 | [崙仔庄天門宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%B4%99%E4%BB%94%E5%BA%84%E5%A4%A9%E9%96%80%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 東豐露德聖母堂 | [東豐天主堂 (19).jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E8%B1%90%E5%A4%A9%E4%B8%BB%E5%A0%82_%2819%29.jpg) | 舟集工作室 Toadboat Studio | CC BY-SA 4.0 |
| 員林湖水開林寺 | [員林湖水開林寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%A1%E6%9E%97%E6%B9%96%E6%B0%B4%E9%96%8B%E6%9E%97%E5%AF%BA.jpg) | Outlookxp | CC BY 4.0 |
| 邱良功母節孝坊 | [金門 邱良功母節孝坊.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E9%96%80_%E9%82%B1%E8%89%AF%E5%8A%9F%E6%AF%8D%E7%AF%80%E5%AD%9D%E5%9D%8A.jpg) | yhmypath | CC BY-SA 3.0 |
| 綠島漁港 | [綠島漁港.jpg](https://commons.wikimedia.org/wiki/File:%E7%B6%A0%E5%B3%B6%E6%BC%81%E6%B8%AF.jpg) | Matt8830 | CC BY-SA 4.0 |
| 老湖口天主堂 | [Hukou Old Church ex.jpg](https://commons.wikimedia.org/wiki/File:Hukou_Old_Church_ex.jpg) | Whhalbert | CC BY-SA 3.0 |
| 鹿耳門天后宮 | [鹿耳門天后宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%80%B3%E9%96%80%E5%A4%A9%E5%90%8E%E5%AE%AE.JPG) | SSR2000 | CC BY-SA 3.0 |
| 台灣台中林氏宗廟 | [Taichung Lin Temple.JPG](https://commons.wikimedia.org/wiki/File:Taichung_Lin_Temple.JPG) | Fcuk1203 | CC BY-SA 3.0 |
| 五和宮 | [芎林鄉五龍村五和宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%8A%8E%E6%9E%97%E9%84%89%E4%BA%94%E9%BE%8D%E6%9D%91%E4%BA%94%E5%92%8C%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 竹東九牧第 | [竹東九牧第遠照(修復前).jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E6%9D%B1%E4%B9%9D%E7%89%A7%E7%AC%AC%E9%81%A0%E7%85%A7%28%E4%BF%AE%E5%BE%A9%E5%89%8D%29.jpg) | Outlookxp | CC BY 4.0 |
| 二結王公廟 | [二結王公廟近景.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E7%B5%90%E7%8E%8B%E5%85%AC%E5%BB%9F%E8%BF%91%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 三地山 | [口社溪與斷橋.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%A3%E7%A4%BE%E6%BA%AA%E8%88%87%E6%96%B7%E6%A9%8B.jpg) | Outlookxp | CC BY-SA 4.0 |
| 左營店仔頂慈德宮 | [左營店仔頂慈德宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%B7%A6%E7%87%9F%E5%BA%97%E4%BB%94%E9%A0%82%E6%85%88%E5%BE%B7%E5%AE%AE.jpg) | 愛高雄 | CC BY-SA 4.0 |
| 苑裡順天宮 | [Shuntian Temple 順天宮 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Shuntian_Temple_%E9%A0%86%E5%A4%A9%E5%AE%AE_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 金包里三界壇聖德宮 | [金山三界壇聖德宮2017.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E5%B1%B1%E4%B8%89%E7%95%8C%E5%A3%87%E8%81%96%E5%BE%B7%E5%AE%AE2017.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 蓮華山三聖宮 | [蓮華山三聖宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%93%AE%E8%8F%AF%E5%B1%B1%E4%B8%89%E8%81%96%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鯉魚山 | [木瓜溪橋 (10636824943).jpg](https://commons.wikimedia.org/wiki/File:%E6%9C%A8%E7%93%9C%E6%BA%AA%E6%A9%8B_%2810636824943%29.jpg) | billy1125 from Taiwan | CC BY 2.0 |
| 新北大都會公園 | [2020 New Taipei Metropolitan Park août i.jpg](https://commons.wikimedia.org/wiki/File:2020_New_Taipei_Metropolitan_Park_ao%C3%BBt_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 二龍太陽廟 | [20240608二龍太陽廟正面.jpg](https://commons.wikimedia.org/wiki/File:20240608%E4%BA%8C%E9%BE%8D%E5%A4%AA%E9%99%BD%E5%BB%9F%E6%AD%A3%E9%9D%A2.jpg) | HUNGCHILIN | CC BY-SA 4.0 |
| 白砂崙萬福宮 | [白砂崙萬福宮.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E7%A0%82%E5%B4%99%E8%90%AC%E7%A6%8F%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 義大遊樂世界 | [E-Da Theme Park Monorail.jpg](https://commons.wikimedia.org/wiki/File:E-Da_Theme_Park_Monorail.jpg) | SSR2000 | CC BY-SA 3.0 |
| 霧台谷川大橋 | [WutaiGuchuanBridgeWesternView20150507.jpg](https://commons.wikimedia.org/wiki/File:WutaiGuchuanBridgeWesternView20150507.jpg) | Peellden | CC BY-SA 4.0 |
| 臺東天后宮 | [台東天后宮三川殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E6%9D%B1%E5%A4%A9%E5%90%8E%E5%AE%AE%E4%B8%89%E5%B7%9D%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鹿耳門鎮門宮 | [鹿耳門鎮門宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%80%B3%E9%96%80%E9%8E%AE%E9%96%80%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 日月潭文武廟 | [Wen Wu Temple 01.jpg](https://commons.wikimedia.org/wiki/File:Wen_Wu_Temple_01.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 樂樂溪 | [樂樂溪畔的清水部落.jpg](https://commons.wikimedia.org/wiki/File:%E6%A8%82%E6%A8%82%E6%BA%AA%E7%95%94%E7%9A%84%E6%B8%85%E6%B0%B4%E9%83%A8%E8%90%BD.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 長濱漁港 | [Clear sky over Changbin Fishing Port.jpg](https://commons.wikimedia.org/wiki/File:Clear_sky_over_Changbin_Fishing_Port.jpg) | 大頭家族 | CC BY-SA 2.0 |
| 道教總廟三清宮 | [Sanching Temple wide angle.jpg](https://commons.wikimedia.org/wiki/File:Sanching_Temple_wide_angle.jpg) | Hao-wei Paul Hsu | CC BY 2.0 |
| 新港水仙宮 | [笨港水仙宮.jpg](https://commons.wikimedia.org/wiki/File:%E7%AC%A8%E6%B8%AF%E6%B0%B4%E4%BB%99%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 北港武德宮 | [Beigang Wude Temple-06.2024-09-18.jpg](https://commons.wikimedia.org/wiki/File:Beigang_Wude_Temple-06.2024-09-18.jpg) | 阿道 | CC BY-SA 4.0 |
| 高雄市立美術館 | [Taiwan Kaohsiung Museum of Fine Arts.JPG](https://commons.wikimedia.org/wiki/File:Taiwan_Kaohsiung_Museum_of_Fine_Arts.JPG) | vegafish, vegafish in zh-wikipedia | CC BY-SA 2.5 |
| 二仁溪 | [二層橋02 (仁德湖內).JPG](https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E5%B1%A4%E6%A9%8B02_%28%E4%BB%81%E5%BE%B7%E6%B9%96%E5%85%A7%29.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 陳德星堂 | [陳德星堂遠景.jpg](https://commons.wikimedia.org/wiki/File:%E9%99%B3%E5%BE%B7%E6%98%9F%E5%A0%82%E9%81%A0%E6%99%AF.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 靈隱寺 | [2022 Hsinchu Lingyin Temple X.jpg](https://commons.wikimedia.org/wiki/File:2022_Hsinchu_Lingyin_Temple_X.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 鹽水溪 | [Taijiang National Park from Anping.JPG](https://commons.wikimedia.org/wiki/File:Taijiang_National_Park_from_Anping.JPG) | Koika | CC BY-SA 3.0 |
| 睡美人岩 | [Sleeping Beauty Rock on Green Island in Taitung County.jpg](https://commons.wikimedia.org/wiki/File:Sleeping_Beauty_Rock_on_Green_Island_in_Taitung_County.jpg) | z81422 | CC BY-SA 2.0 |
| 塘后海灘 | [Tanghou Beach 塘后海灘 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Tanghou_Beach_%E5%A1%98%E5%90%8E%E6%B5%B7%E7%81%98_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 糖廠配天宮 | [糖廠配天宮.jpg](https://commons.wikimedia.org/wiki/File:%E7%B3%96%E5%BB%A0%E9%85%8D%E5%A4%A9%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鳳山縣舊城東門 | [鳳山縣舊城東門馬道入口.JPG](https://commons.wikimedia.org/wiki/File:%E9%B3%B3%E5%B1%B1%E7%B8%A3%E8%88%8A%E5%9F%8E%E6%9D%B1%E9%96%80%E9%A6%AC%E9%81%93%E5%85%A5%E5%8F%A3.JPG) | 小鄧 | Public domain |
| 中央公園 | [Central Park, Kaohsiung, Taiwan.jpg](https://commons.wikimedia.org/wiki/File:Central_Park%2C_Kaohsiung%2C_Taiwan.jpg) | tingyaoh | CC0 |
| 烏山頭水壩 | [2025年烏山頭水庫舊放水口03.jpg](https://commons.wikimedia.org/wiki/File:2025%E5%B9%B4%E7%83%8F%E5%B1%B1%E9%A0%AD%E6%B0%B4%E5%BA%AB%E8%88%8A%E6%94%BE%E6%B0%B4%E5%8F%A303.jpg) | Mrmarkertw | CC BY 4.0 |
| 學甲慈濟宮 | [學甲慈濟宮廟前廣場.jpg](https://commons.wikimedia.org/wiki/File:%E5%AD%B8%E7%94%B2%E6%85%88%E6%BF%9F%E5%AE%AE%E5%BB%9F%E5%89%8D%E5%BB%A3%E5%A0%B4.jpg) | Guan Zhen Chen | CC BY-SA 4.0 |
| 里港雙慈宮 | [里港雙慈宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%8C%E6%B8%AF%E9%9B%99%E6%85%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 小觀音山 | [七星山到小油坑步道.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E6%98%9F%E5%B1%B1%E5%88%B0%E5%B0%8F%E6%B2%B9%E5%9D%91%E6%AD%A5%E9%81%93.jpg) | Ianbu | CC BY-SA 3.0 |
| 石梯漁港 | [Shihtiping Harbor 02.jpg](https://commons.wikimedia.org/wiki/File:Shihtiping_Harbor_02.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 幼坑瀑布 | [2019 La Cascade de YouKeng Pingxi District New Taipei.jpg](https://commons.wikimedia.org/wiki/File:2019_La_Cascade_de_YouKeng_Pingxi_District_New_Taipei.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 司馬庫斯司立富瀑布 | [斯馬庫斯司立富瀑布 Smangus Sirifu Waterfall - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%AF%E9%A6%AC%E5%BA%AB%E6%96%AF%E5%8F%B8%E7%AB%8B%E5%AF%8C%E7%80%91%E5%B8%83_Smangus_Sirifu_Waterfall_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 馬武督瀑布 | [Mawudu Waterfall 馬武督瀑布 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Mawudu_Waterfall_%E9%A6%AC%E6%AD%A6%E7%9D%A3%E7%80%91%E5%B8%83_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 泰安瀑布 | [Taian Waterfall 泰安瀑布 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Taian_Waterfall_%E6%B3%B0%E5%AE%89%E7%80%91%E5%B8%83_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 新寮瀑布 | [Xinliao Waterfall with plenty of water.jpg](https://commons.wikimedia.org/wiki/File:Xinliao_Waterfall_with_plenty_of_water.jpg) | Ken Marshall | CC BY 2.0 |
| 三股龍德宮 | [三股龍德宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E8%82%A1%E9%BE%8D%E5%BE%B7%E5%AE%AE.jpg) | Rian15670905 | CC BY-SA 4.0 |
| 六腳順天宮 | [六腳順天宮 03.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AD%E8%85%B3%E9%A0%86%E5%A4%A9%E5%AE%AE_03.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 高雄旗山孔子廟 | [旗山孔子廟03.jpg](https://commons.wikimedia.org/wiki/File:%E6%97%97%E5%B1%B1%E5%AD%94%E5%AD%90%E5%BB%9F03.jpg) | Eric Deng | CC BY-SA 4.0 |
| 花蓮慈天宮 | [2023 Hualien Citian Temple A0.jpg](https://commons.wikimedia.org/wiki/File:2023_Hualien_Citian_Temple_A0.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 七美玉蓮寺 | [七美玉蓮寺 04 立面.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E7%BE%8E%E7%8E%89%E8%93%AE%E5%AF%BA_04_%E7%AB%8B%E9%9D%A2.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 雙溪三忠廟 | [雙溪三忠廟斜照.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%99%E6%BA%AA%E4%B8%89%E5%BF%A0%E5%BB%9F%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 八仙洞 | [Bashian Caves 01.jpg](https://commons.wikimedia.org/wiki/File:Bashian_Caves_01.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 社頭泰安巖 | [社頭泰安岩.jpg](https://commons.wikimedia.org/wiki/File:%E7%A4%BE%E9%A0%AD%E6%B3%B0%E5%AE%89%E5%B2%A9.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 林邊溪 | [屏東縣來義鄉林邊溪上游.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E7%B8%A3%E4%BE%86%E7%BE%A9%E9%84%89%E6%9E%97%E9%82%8A%E6%BA%AA%E4%B8%8A%E6%B8%B8.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大三鬮林宅 | [大三鬮林宅.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E4%B8%89%E9%AC%AE%E6%9E%97%E5%AE%85.jpg) | Outlookxp | CC BY-SA 4.0 |
| 臺南北極殿 | [2021年的臺南北極殿前殿.jpg](https://commons.wikimedia.org/wiki/File:2021%E5%B9%B4%E7%9A%84%E8%87%BA%E5%8D%97%E5%8C%97%E6%A5%B5%E6%AE%BF%E5%89%8D%E6%AE%BF.jpg) | Mrmarkertw | CC BY-SA 4.0 |
| 土城普安堂 | [土城普安堂門坊2017.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%9F%E5%9F%8E%E6%99%AE%E5%AE%89%E5%A0%82%E9%96%80%E5%9D%8A2017.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 呂家聲宅 | [呂家聲宅全景.jpg](https://commons.wikimedia.org/wiki/File:%E5%91%82%E5%AE%B6%E8%81%B2%E5%AE%85%E5%85%A8%E6%99%AF.jpg) | Outlookxp | CC BY 4.0 |
| 溪口吊橋 | [2019 New Xikou Suspension Bridge Fuxing District.jpg](https://commons.wikimedia.org/wiki/File:2019_New_Xikou_Suspension_Bridge_Fuxing_District.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 萬里橋溪 | [Miles River , Hualien.JPG](https://commons.wikimedia.org/wiki/File:Miles_River_%2C_Hualien.JPG) | Mnb at Chinese Wikipedia | CC BY-SA 2.5 |
| 善化慶安宮 | [Qing-An-Gong, Shanhua, Tainan City (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Qing-An-Gong%2C_Shanhua%2C_Tainan_City_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 4.0 |
| 牛將軍廟 | [太保牛將軍廟.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%AA%E4%BF%9D%E7%89%9B%E5%B0%87%E8%BB%8D%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 圓通禪寺 | [Zhonghe Yuantong Temple 20250601.jpg](https://commons.wikimedia.org/wiki/File:Zhonghe_Yuantong_Temple_20250601.jpg) | 阿道 | CC BY-SA 4.0 |
| 國立臺灣史前文化博物館南科考古館 | [國立臺灣史前文化博物館南科分館.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%8B%E7%AB%8B%E8%87%BA%E7%81%A3%E5%8F%B2%E5%89%8D%E6%96%87%E5%8C%96%E5%8D%9A%E7%89%A9%E9%A4%A8%E5%8D%97%E7%A7%91%E5%88%86%E9%A4%A8.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 高雄都會公園 | [Kaohsiung Metropolitan Park3.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Metropolitan_Park3.jpg) | Liaon98 | CC BY-SA 3.0 |
| 長春祠 | [Chang Chun Shrine amk.jpg](https://commons.wikimedia.org/wiki/File:Chang_Chun_Shrine_amk.jpg) | AngMoKio | CC BY-SA 3.0 |
| 枋橋頭七十二庄天門宮 | [枋橋頭七十二庄天門宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%9E%8B%E6%A9%8B%E9%A0%AD%E4%B8%83%E5%8D%81%E4%BA%8C%E5%BA%84%E5%A4%A9%E9%96%80%E5%AE%AE.jpg) | S131479 | CC BY-SA 3.0 |
| 新祖宮 | [鹿港新祖宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E6%B8%AF%E6%96%B0%E7%A5%96%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 外埔合興宮 | [外埔合興宮斜照.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%96%E5%9F%94%E5%90%88%E8%88%88%E5%AE%AE%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 國立臺灣文學館 | [National Museum of Taiwan Literature.JPG](https://commons.wikimedia.org/wiki/File:National_Museum_of_Taiwan_Literature.JPG) | 阿文 | CC BY 3.0 |
| 東營大將軍廟 | [東營大將軍廟.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E7%87%9F%E5%A4%A7%E5%B0%87%E8%BB%8D%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 東海湖 | [Tunghai lake.JPG](https://commons.wikimedia.org/wiki/File:Tunghai_lake.JPG) | E21201 | CC BY-SA 3.0 |
| 蘆竹五福宮 | [蘆竹五福宮 02.JPG](https://commons.wikimedia.org/wiki/File:%E8%98%86%E7%AB%B9%E4%BA%94%E7%A6%8F%E5%AE%AE_02.JPG) | James-in-europe | CC BY-SA 3.0 |
| 臺中刑務所演武場 | [台中刑務所演武場.JPG](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E4%B8%AD%E5%88%91%E5%8B%99%E6%89%80%E6%BC%94%E6%AD%A6%E5%A0%B4.JPG) | 勤岸 | CC BY-SA 3.0 |
| 苗栗玉清宮 | [苗栗玉清宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%8B%97%E6%A0%97%E7%8E%89%E6%B8%85%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 宜蘭美術館 | [Yilan Museum of Art 20230606.jpg](https://commons.wikimedia.org/wiki/File:Yilan_Museum_of_Art_20230606.jpg) | Yu tptw | CC BY-SA 4.0 |
| 永靖忠實第 | [永靖忠實第近照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E9%9D%96%E5%BF%A0%E5%AF%A6%E7%AC%AC%E8%BF%91%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 韭菜湖 | [A Barrier lake in Jiufen'er Mountain.jpg](https://commons.wikimedia.org/wiki/File:A_Barrier_lake_in_Jiufen%27er_Mountain.jpg) | 芳蘭 徐芳蘭 | CC BY 2.0 |
| 七美趙公祖祠 | [七美趙公祖祠 02.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E7%BE%8E%E8%B6%99%E5%85%AC%E7%A5%96%E7%A5%A0_02.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 東勢林業文化園區 | [Lake view in Dongshi Forestry Culture Park.jpg](https://commons.wikimedia.org/wiki/File:Lake_view_in_Dongshi_Forestry_Culture_Park.jpg) | Ares Hsu | CC BY 2.0 |
| 新蘭漁港 | [新蘭漁港.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%98%AD%E6%BC%81%E6%B8%AF.jpg) | Eric Deng | CC BY-SA 4.0 |
| 鏡面水庫 | [Jingmian Reservoir Lake.jpg](https://commons.wikimedia.org/wiki/File:Jingmian_Reservoir_Lake.jpg) | Eric850130 | CC BY-SA 4.0 |
| 朴子配天宮 | [朴子配天宮01.JPG](https://commons.wikimedia.org/wiki/File:%E6%9C%B4%E5%AD%90%E9%85%8D%E5%A4%A9%E5%AE%AE01.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 佐登妮絲城堡 | [Château de Jourdeness-01.2024-10-14.jpg](https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Jourdeness-01.2024-10-14.jpg) | 阿道 | CC BY-SA 4.0 |
| 眼鏡洞瀑布 | [Glasses Hole Waterfall 20151005a.jpg](https://commons.wikimedia.org/wiki/File:Glasses_Hole_Waterfall_20151005a.jpg) | lienyuan lee | CC BY 3.0 |
| 國民革命忠烈祠 | [National Martyrs Shrine (0732).JPG](https://commons.wikimedia.org/wiki/File:National_Martyrs_Shrine_%280732%29.JPG) | No machine-readable author provided. Jiang a | Public domain |
| 永安漁港 | [永安漁港 Yongan Fishing Harbor - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E5%AE%89%E6%BC%81%E6%B8%AF_Yongan_Fishing_Harbor_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 石和宮 | [石和宮斜照1.jpg](https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E5%92%8C%E5%AE%AE%E6%96%9C%E7%85%A71.jpg) | Outlookxp | CC BY-SA 4.0 |
| 銅鑼天后宮 | [銅鑼天后宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%8A%85%E9%91%BC%E5%A4%A9%E5%90%8E%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 羅東孔子廟 | [羅東孔廟大殿.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%85%E6%9D%B1%E5%AD%94%E5%BB%9F%E5%A4%A7%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 花壇福延宮 | [福延宮廟景.jpg](https://commons.wikimedia.org/wiki/File:%E7%A6%8F%E5%BB%B6%E5%AE%AE%E5%BB%9F%E6%99%AF.jpg) | 蔡祐祐 | CC0 |
| 斗南順安宮 | [Dounan Shun'an Temple 20160326.jpg](https://commons.wikimedia.org/wiki/File:Dounan_Shun%27an_Temple_20160326.jpg) | Solomon203 | CC BY-SA 4.0 |
| 中壢仁海宮 | [中壢仁海宮牌坊(2018年).jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%A3%A2%E4%BB%81%E6%B5%B7%E5%AE%AE%E7%89%8C%E5%9D%8A%282018%E5%B9%B4%29.jpg) | Outlookxp | CC BY-SA 4.0 |
| 義竹翁清江宅 | [義竹翁清江宅.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%A9%E7%AB%B9%E7%BF%81%E6%B8%85%E6%B1%9F%E5%AE%85.jpg) | LLTT | CC BY-SA 4.0 |
| 南瀛綠都心公園 | [Nanying Green Heart Park 20260912.jpg](https://commons.wikimedia.org/wiki/File:Nanying_Green_Heart_Park_20260912.jpg) | StevenK234 | CC BY-SA 4.0 |
| 舊東河橋 | [Donghe-Township Taiwan Old-Tungho-Bridge-01.jpg](https://commons.wikimedia.org/wiki/File:Donghe-Township_Taiwan_Old-Tungho-Bridge-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| 乾華新十八王公廟 | [乾華新十八王公廟與黑犬像.jpg](https://commons.wikimedia.org/wiki/File:%E4%B9%BE%E8%8F%AF%E6%96%B0%E5%8D%81%E5%85%AB%E7%8E%8B%E5%85%AC%E5%BB%9F%E8%88%87%E9%BB%91%E7%8A%AC%E5%83%8F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 國立臺灣歷史博物館 | [國立臺灣歷史博物館 01.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%8B%E7%AB%8B%E8%87%BA%E7%81%A3%E6%AD%B7%E5%8F%B2%E5%8D%9A%E7%89%A9%E9%A4%A8_01.jpg) | Pbdragonwang | CC BY-SA 3.0 |
| 曾文水壩 | [20120130曾文大壩溢洪道.JPG](https://commons.wikimedia.org/wiki/File:20120130%E6%9B%BE%E6%96%87%E5%A4%A7%E5%A3%A9%E6%BA%A2%E6%B4%AA%E9%81%93.JPG) | Ckbubutp | CC BY-SA 4.0 |
| 大凍山 | [大凍山 (臺南嘉義).jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%87%8D%E5%B1%B1_%28%E8%87%BA%E5%8D%97%E5%98%89%E7%BE%A9%29.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 柳營吳晉淮故居 | [吳晉淮故居 2020-10-10.jpg](https://commons.wikimedia.org/wiki/File:%E5%90%B3%E6%99%89%E6%B7%AE%E6%95%85%E5%B1%85_2020-10-10.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 大武崙海灘 | [大武崙澳底沙灘.JPG](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%AD%A6%E5%B4%99%E6%BE%B3%E5%BA%95%E6%B2%99%E7%81%98.JPG) | 賴亮名 | CC BY-SA 3.0 |
| 蘆洲忠義廟 | [蘆洲忠義廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%98%86%E6%B4%B2%E5%BF%A0%E7%BE%A9%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 嘉義市立美術館 | [Chiayi Art Museum.jpg](https://commons.wikimedia.org/wiki/File:Chiayi_Art_Museum.jpg) | 嘉義市政府 | Attribution |
| 二崙故事屋 | [Erlun Police Station.jpg](https://commons.wikimedia.org/wiki/File:Erlun_Police_Station.jpg) | MediocreVisitor | CC BY-SA 3.0 |
| 牛挑灣教會 | [牛挑灣教會.jpg](https://commons.wikimedia.org/wiki/File:%E7%89%9B%E6%8C%91%E7%81%A3%E6%95%99%E6%9C%83.jpg) | Shouji Hasegawa | CC0 |
| 陳中和紀念館 | [陳中和紀念館.JPG](https://commons.wikimedia.org/wiki/File:%E9%99%B3%E4%B8%AD%E5%92%8C%E7%B4%80%E5%BF%B5%E9%A4%A8.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 北極山北星真武寶殿 | [North Pole Mountain Zhenwu Temple 01 20251120.jpg](https://commons.wikimedia.org/wiki/File:North_Pole_Mountain_Zhenwu_Temple_01_20251120.jpg) | 阿道 | CC BY-SA 4.0 |
| 埔里正德大佛 | [竹南龍鳳宮廟頂大媽祖.JPG](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%8D%97%E9%BE%8D%E9%B3%B3%E5%AE%AE%E5%BB%9F%E9%A0%82%E5%A4%A7%E5%AA%BD%E7%A5%96.JPG) | Suzuki1314 at Chinese Wikipedia | Public domain |
| 軍艦岩 | [秀巒軍艦岩FUJI0964.JPG](https://commons.wikimedia.org/wiki/File:%E7%A7%80%E5%B7%92%E8%BB%8D%E8%89%A6%E5%B2%A9FUJI0964.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 新月沙灣 | [New Moon Beach.jpg](https://commons.wikimedia.org/wiki/File:New_Moon_Beach.jpg) | Yuriy kosygin | CC BY-SA 4.0 |
| 南壇水月庵 | [南壇水月庵.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E5%A3%87%E6%B0%B4%E6%9C%88%E5%BA%B5.jpg) | Outlookxp | CC BY-SA 4.0 |
| 八德龍山寺 | [八德龍山寺 Bade Longshan Temple 2024-12-11.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AB%E5%BE%B7%E9%BE%8D%E5%B1%B1%E5%AF%BA_Bade_Longshan_Temple_2024-12-11.jpg) | Foxy1219 | CC BY-SA 4.0 |
| 大山背樂善堂 | [大山背樂善堂 主廟正面 20200211.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%B1%B1%E8%83%8C%E6%A8%82%E5%96%84%E5%A0%82_%E4%B8%BB%E5%BB%9F%E6%AD%A3%E9%9D%A2_20200211.jpg) | Rick888chen | CC BY-SA 4.0 |
| 虎尾舊水塔 | [虎尾舊水塔.jpg](https://commons.wikimedia.org/wiki/File:%E8%99%8E%E5%B0%BE%E8%88%8A%E6%B0%B4%E5%A1%94.jpg) | Outlookxp | CC BY-SA 4.0 |
| 電姬戲院 | [電姬戲院.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%BB%E5%A7%AC%E6%88%B2%E9%99%A2.jpg) | Pbdragonwang | CC BY-SA 3.0 |
| 二林仁和宮 | [二林仁和宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E6%9E%97%E4%BB%81%E5%92%8C%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 三仙亭三山國王廟 | [Temple of the Lords of the Three Mountains in Dapi, Yunlin.jpg](https://commons.wikimedia.org/wiki/File:Temple_of_the_Lords_of_the_Three_Mountains_in_Dapi%2C_Yunlin.jpg) | MediocreVisitor | CC BY-SA 3.0 |
| 大潭生態景觀公園 | [Big Pond Landscape Park 01.jpg](https://commons.wikimedia.org/wiki/File:Big_Pond_Landscape_Park_01.jpg) | LibCtang | CC BY-SA 4.0 |
| 員林衡文宮 | [員林衡文宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%A1%E6%9E%97%E8%A1%A1%E6%96%87%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 枋寮東龍宮 | [枋寮東龍宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%9E%8B%E5%AF%AE%E6%9D%B1%E9%BE%8D%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 松柏漁港 | [2022 SongBo Fishing Port N.jpg](https://commons.wikimedia.org/wiki/File:2022_SongBo_Fishing_Port_N.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 土牛劉屋老夥房 | [土牛劉屋老夥房.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%9F%E7%89%9B%E5%8A%89%E5%B1%8B%E8%80%81%E5%A4%A5%E6%88%BF.jpg) | Outlookxp | CC BY 4.0 |
| 草屯新興宮 | [草屯新興宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%89%E5%B1%AF%E6%96%B0%E8%88%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 朗島漁港 | [Iraraley Fishing Port.jpg](https://commons.wikimedia.org/wiki/File:Iraraley_Fishing_Port.jpg) | Matt8830 | CC BY-SA 4.0 |
| 溪北六興宮 | [新港溪北六興宮.JPG](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E6%B8%AF%E6%BA%AA%E5%8C%97%E5%85%AD%E8%88%88%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 五鶴山五穀宮 | [五鶴山五穀宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E9%B6%B4%E5%B1%B1%E4%BA%94%E7%A9%80%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 善法寺 | [羅東善法寺大門.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%85%E6%9D%B1%E5%96%84%E6%B3%95%E5%AF%BA%E5%A4%A7%E9%96%80.jpg) | Outlookxp | CC BY-SA 4.0 |
| 永靖鄭成功紀念館 | [永靖鄭成功紀念館正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E9%9D%96%E9%84%AD%E6%88%90%E5%8A%9F%E7%B4%80%E5%BF%B5%E9%A4%A8%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 月眉池慈濟宮 | [月眉池慈濟宫.jpg](https://commons.wikimedia.org/wiki/File:%E6%9C%88%E7%9C%89%E6%B1%A0%E6%85%88%E6%BF%9F%E5%AE%AB.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 斗六南聖宮 | [斗六南聖宮.JPG](https://commons.wikimedia.org/wiki/File:%E6%96%97%E5%85%AD%E5%8D%97%E8%81%96%E5%AE%AE.JPG) | Outlookxp | CC BY-SA 3.0 |
| 東門巴克禮紀念教會 | [臺南東門巴克禮紀念教會大禮拜堂.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E6%9D%B1%E9%96%80%E5%B7%B4%E5%85%8B%E7%A6%AE%E7%B4%80%E5%BF%B5%E6%95%99%E6%9C%83%E5%A4%A7%E7%A6%AE%E6%8B%9C%E5%A0%82.jpg) | Sean Chiu | CC BY 4.0 |
| 彰化南瑤宮 | [彰化南瑤宮廟景.jpeg](https://commons.wikimedia.org/wiki/File:%E5%BD%B0%E5%8C%96%E5%8D%97%E7%91%A4%E5%AE%AE%E5%BB%9F%E6%99%AF.jpeg) | 蔡祐祐 | CC BY-SA 4.0 |
| 頂泰山巖 | [Upper Taishan Temple b 2018.jpg](https://commons.wikimedia.org/wiki/File:Upper_Taishan_Temple_b_2018.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 三春老樹 | [三春老樹一景.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E6%98%A5%E8%80%81%E6%A8%B9%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY 4.0 |
| 臺南左鎮化石園區 | [臺南左鎮化石園區.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E5%B7%A6%E9%8E%AE%E5%8C%96%E7%9F%B3%E5%9C%92%E5%8D%80.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 客家圓樓 | [Hakka Round House, Houlong Township, Miaoli County outside overview 20150507.jpg](https://commons.wikimedia.org/wiki/File:Hakka_Round_House%2C_Houlong_Township%2C_Miaoli_County_outside_overview_20150507.jpg) | Bunkichi Chang | CC BY 2.0 |
| 伸慶宮 | [伸慶宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%BC%B8%E6%85%B6%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 七美黃德宮 | [七美黃德宮 04 秀面.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E7%BE%8E%E9%BB%83%E5%BE%B7%E5%AE%AE_04_%E7%A7%80%E9%9D%A2.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 安平觀音亭 | [安平觀音亭.JPG](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E8%A7%80%E9%9F%B3%E4%BA%AD.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 保安宮騎虎王廟 | [騎虎王廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%A8%8E%E8%99%8E%E7%8E%8B%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 五甲龍成宮 | [五甲龍成宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E7%94%B2%E9%BE%8D%E6%88%90%E5%AE%AE.jpg) | Craneur | CC BY-SA 4.0 |
| 成廣澳天后宮 | [成廣澳天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%88%90%E5%BB%A3%E6%BE%B3%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | Eric850130 | CC BY-SA 4.0 |
| 淨業院 | [新竹淨業院02.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E7%AB%B9%E6%B7%A8%E6%A5%AD%E9%99%A202.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 湖口三元宮 | [Hukou Sanyuan Temple 20100731.jpg](https://commons.wikimedia.org/wiki/File:Hukou_Sanyuan_Temple_20100731.jpg) | Whhalbert | CC BY-SA 3.0 |
| 烏面將軍廟 | [烏面將軍廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%83%8F%E9%9D%A2%E5%B0%87%E8%BB%8D%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新莊地藏庵 | [新莊地藏庵正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%8E%8A%E5%9C%B0%E8%97%8F%E5%BA%B5%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 永靖五福宮 | [搭棚的永靖五福宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%90%AD%E6%A3%9A%E7%9A%84%E6%B0%B8%E9%9D%96%E4%BA%94%E7%A6%8F%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大武崙漁港 | [大武崙砲臺望外木山 IMG 5962.JPG](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%AD%A6%E5%B4%99%E7%A0%B2%E8%87%BA%E6%9C%9B%E5%A4%96%E6%9C%A8%E5%B1%B1_IMG_5962.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 市境之南樹 | [市境之南樹（東港方向）.jpg](https://commons.wikimedia.org/wiki/File:%E5%B8%82%E5%A2%83%E4%B9%8B%E5%8D%97%E6%A8%B9%EF%BC%88%E6%9D%B1%E6%B8%AF%E6%96%B9%E5%90%91%EF%BC%89.jpg) | Outlookxp | CC BY 4.0 |
| 嘉義仁武宮 | [嘉義仁武宮.JPG](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E4%BB%81%E6%AD%A6%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 柳營劉家宗祠 | [柳營劉家宗祠 (2019年).jpg](https://commons.wikimedia.org/wiki/File:%E6%9F%B3%E7%87%9F%E5%8A%89%E5%AE%B6%E5%AE%97%E7%A5%A0_%282019%E5%B9%B4%29.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 水林後寮埔七星宮 | [水林後寮埔七星宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B4%E6%9E%97%E5%BE%8C%E5%AF%AE%E5%9F%94%E4%B8%83%E6%98%9F%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 清水紫雲巖 | [清水紫雲巖.jpg](https://commons.wikimedia.org/wiki/File:%E6%B8%85%E6%B0%B4%E7%B4%AB%E9%9B%B2%E5%B7%96.jpg) | 烈羽 | CC BY-SA 4.0 |
| 員林地藏庵 | [員林地藏庵牌樓.jpg](https://commons.wikimedia.org/wiki/File:%E5%93%A1%E6%9E%97%E5%9C%B0%E8%97%8F%E5%BA%B5%E7%89%8C%E6%A8%93.jpg) | Outlookxp | CC BY-SA 4.0 |
| 溪湖霖肇宮 | [荷婆崙霖肇宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%B7%E5%A9%86%E5%B4%99%E9%9C%96%E8%82%87%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 水尾震威宮 | [水尾震威宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B4%E5%B0%BE%E9%9C%87%E5%A8%81%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 小馬天主堂 | [小馬天主堂.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%8F%E9%A6%AC%E5%A4%A9%E4%B8%BB%E5%A0%82.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 茅港尾天后宮 | [茅港尾天后宮.JPG](https://commons.wikimedia.org/wiki/File:%E8%8C%85%E6%B8%AF%E5%B0%BE%E5%A4%A9%E5%90%8E%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 4.0 |
| 隙頂山 | [嘉義縣番路鄉 隙頂山 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E7%B8%A3%E7%95%AA%E8%B7%AF%E9%84%89_%E9%9A%99%E9%A0%82%E5%B1%B1_-_panoramio_%281%29.jpg) | Chi-Hung Lin | CC BY-SA 3.0 |
| 燕潭 | [臺南公園 燕潭 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E5%85%AC%E5%9C%92_%E7%87%95%E6%BD%AD_-_panoramio.jpg) | 338km | CC BY 3.0 |
| 卑南溪 | [Beinan River.JPG](https://commons.wikimedia.org/wiki/File:Beinan_River.JPG) | David 75610 | CC BY-SA 3.0 |
| 苑裡慈和宮 | [慈和宮 Cihe Temple - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%85%88%E5%92%8C%E5%AE%AE_Cihe_Temple_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 勝利水庫 | [Shengli reservoir 20190424.jpg](https://commons.wikimedia.org/wiki/File:Shengli_reservoir_20190424.jpg) | Viy4092 | CC BY-SA 4.0 |
| 內轆慶福寺 | [內轆慶福寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%A7%E8%BD%86%E6%85%B6%E7%A6%8F%E5%AF%BA.jpg) | Outlookxp | CC BY-SA 4.0 |
| 靈雲寺哲學廟 | [靈雲寺哲學廟斜照.jpg](https://commons.wikimedia.org/wiki/File:%E9%9D%88%E9%9B%B2%E5%AF%BA%E5%93%B2%E5%AD%B8%E5%BB%9F%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 慈悲寺淑女祠 | [淑女祠斜照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B7%91%E5%A5%B3%E7%A5%A0%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新置山 | [202608 丹林村 Calasiv 09.jpg](https://commons.wikimedia.org/wiki/File:202608_%E4%B8%B9%E6%9E%97%E6%9D%91_Calasiv_09.jpg) | Jonashtand | CC BY-SA 4.0 |
| 三甲三爺宮 | [三甲三爺宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E7%94%B2%E4%B8%89%E7%88%BA%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 鳳山天公廟 | [鳳山天公廟.jpg](https://commons.wikimedia.org/wiki/File:%E9%B3%B3%E5%B1%B1%E5%A4%A9%E5%85%AC%E5%BB%9F.jpg) | Craneur | CC BY-SA 4.0 |
| 大肚萬興宮 | [頂街萬興宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%A0%82%E8%A1%97%E8%90%AC%E8%88%88%E5%AE%AE.JPG) | Suzuki1314 at Chinese Wikipedia | Public domain |
| 瑞穗北回歸線標 | [Ruisui Tropic of Cancer Marker 20171230.jpg](https://commons.wikimedia.org/wiki/File:Ruisui_Tropic_of_Cancer_Marker_20171230.jpg) | YangChen(TW) | CC BY 2.0 |
| 紅毛港文化園區 | [紅毛港舊式建築.jpg](https://commons.wikimedia.org/wiki/File:%E7%B4%85%E6%AF%9B%E6%B8%AF%E8%88%8A%E5%BC%8F%E5%BB%BA%E7%AF%89.jpg) | Liaon98 | CC BY-SA 3.0 |
| 荖濃溪 | [Laonung River downstream view.jpg](https://commons.wikimedia.org/wiki/File:Laonung_River_downstream_view.jpg) | Peellden | CC BY 3.0 |
| 八達樓子 | [Badalouzi 20150103.JPG](https://commons.wikimedia.org/wiki/File:Badalouzi_20150103.JPG) | BreakdownDiode | CC BY-SA 4.0 |
| 龍田崑慈堂 | [Kunci Temple02.jpg](https://commons.wikimedia.org/wiki/File:Kunci_Temple02.jpg) | Eric Deng | CC BY-SA 4.0 |
| 西螺新厝弓孝宮 | [西螺新厝弓孝宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%A5%BF%E8%9E%BA%E6%96%B0%E5%8E%9D%E5%BC%93%E5%AD%9D%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 五溝水忠勇祠 | [五溝水忠勇祠.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E6%BA%9D%E6%B0%B4%E5%BF%A0%E5%8B%87%E7%A5%A0.jpg) | Outlookxp | CC BY 4.0 |
| 鹽水天主聖神堂 | [鹽水天主堂.JPG](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E6%B0%B4%E5%A4%A9%E4%B8%BB%E5%A0%82.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 鹽埕天后宮 | [臺南鹽埕天后宮.JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E9%B9%BD%E5%9F%95%E5%A4%A9%E5%90%8E%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 林仔內三山國王廟 | [林仔內三山國王廟.jpg](https://commons.wikimedia.org/wiki/File:%E6%9E%97%E4%BB%94%E5%85%A7%E4%B8%89%E5%B1%B1%E5%9C%8B%E7%8E%8B%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 甘泉寺 | [甘泉寺正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%98%E6%B3%89%E5%AF%BA%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 臺中南天宮 | [Taichung Nantian Temple 6.jpg](https://commons.wikimedia.org/wiki/File:Taichung_Nantian_Temple_6.jpg) | Zairon | CC BY-SA 4.0 |
| 淨因寺 | [淨因寺三樓外.jpg](https://commons.wikimedia.org/wiki/File:%E6%B7%A8%E5%9B%A0%E5%AF%BA%E4%B8%89%E6%A8%93%E5%A4%96.jpg) | Outlookxp | CC BY-SA 4.0 |
| 白沙屯天德宮 | [Bai Sha Tun Tian De Temple 02.jpg](https://commons.wikimedia.org/wiki/File:Bai_Sha_Tun_Tian_De_Temple_02.jpg) | Allenwang6212a | CC BY 4.0 |
| 佳里興震興宮 | [佳里興震興宮.JPG](https://commons.wikimedia.org/wiki/File:%E4%BD%B3%E9%87%8C%E8%88%88%E9%9C%87%E8%88%88%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 金崙大橋 | [Jinlun Bridge04.jpg](https://commons.wikimedia.org/wiki/File:Jinlun_Bridge04.jpg) | Eric Deng | CC BY-SA 4.0 |
| 平鎮廣隆宮 | [平鎮廣隆宮二樓.jpg](https://commons.wikimedia.org/wiki/File:%E5%B9%B3%E9%8E%AE%E5%BB%A3%E9%9A%86%E5%AE%AE%E4%BA%8C%E6%A8%93.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大橋頭慈鳳宮 | [大村大橋頭慈鳳宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%9D%91%E5%A4%A7%E6%A9%8B%E9%A0%AD%E6%85%88%E9%B3%B3%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 八里開台天后宮 | [八里開臺天后宮.JPG](https://commons.wikimedia.org/wiki/File:%E5%85%AB%E9%87%8C%E9%96%8B%E8%87%BA%E5%A4%A9%E5%90%8E%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 公館五穀宮 | [公館五穀宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AC%E9%A4%A8%E4%BA%94%E7%A9%80%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 台中聖壽宮 | [Entrance Buildings of Shengshou-gong 01.jpg](https://commons.wikimedia.org/wiki/File:Entrance_Buildings_of_Shengshou-gong_01.jpg) | Tbatb | CC BY-SA 4.0 |
| 默園 | [和美默園入口.jpg](https://commons.wikimedia.org/wiki/File:%E5%92%8C%E7%BE%8E%E9%BB%98%E5%9C%92%E5%85%A5%E5%8F%A3.jpg) | Outlookxp | CC BY-SA 4.0 |
| 台灣鹽博物館 | [SaltMesum.jpg](https://commons.wikimedia.org/wiki/File:SaltMesum.jpg) | ICEFTP | Attribution |
| 新山夢湖 | [Dream Lake on Mount Xin.jpg](https://commons.wikimedia.org/wiki/File:Dream_Lake_on_Mount_Xin.jpg) | mr.5/4™ | CC BY 2.0 |
| 豐樂雕塑公園 | [FengLe Sculpture Park 20141231.jpg](https://commons.wikimedia.org/wiki/File:FengLe_Sculpture_Park_20141231.jpg) | Hsin-Jen Hsu | CC BY 2.0 |
| 竹圍漁港 | [2010 07 11020 4885 Dayuan Township.JPG](https://commons.wikimedia.org/wiki/File:2010_07_11020_4885_Dayuan_Township.JPG) | Lord Koxinga | CC BY-SA 3.0 |
| 下茄萣金鑾宮 | [下茄萣金鑾宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%8B%E8%8C%84%E8%90%A3%E9%87%91%E9%91%BE%E5%AE%AE.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 草屯陳府將軍廟 | [草屯陳府將軍廟.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%89%E5%B1%AF%E9%99%B3%E5%BA%9C%E5%B0%87%E8%BB%8D%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 竹塘慈航宮 | [竹塘慈航宮側景.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E5%A1%98%E6%85%88%E8%88%AA%E5%AE%AE%E5%81%B4%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 玉里崙敦古鳳宮 | [玉里崙敦古鳳宮 (40)立面.jpg](https://commons.wikimedia.org/wiki/File:%E7%8E%89%E9%87%8C%E5%B4%99%E6%95%A6%E5%8F%A4%E9%B3%B3%E5%AE%AE_%2840%29%E7%AB%8B%E9%9D%A2.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 鹿港丁家古厝 | [鹿港丁家大宅.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E6%B8%AF%E4%B8%81%E5%AE%B6%E5%A4%A7%E5%AE%85.jpg) | Art PH Chen | CC BY-SA 4.0 |
| 崁頭山 | [崁頭山.jpg](https://commons.wikimedia.org/wiki/File:%E5%B4%81%E9%A0%AD%E5%B1%B1.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 大塔山 | [Mountains in Alishan.jpg](https://commons.wikimedia.org/wiki/File:Mountains_in_Alishan.jpg) | Dquai | CC BY-SA 4.0 |
| 新莊武聖廟 | [新莊武聖廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%8E%8A%E6%AD%A6%E8%81%96%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 蕭壠文化園區 | [Soulangh Cultural Park (2).JPG](https://commons.wikimedia.org/wiki/File:Soulangh_Cultural_Park_%282%29.JPG) | T79979119 | CC BY-SA 4.0 |
| 新化朝天宮 | [新化朝天宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8C%96%E6%9C%9D%E5%A4%A9%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 新屋福興宮 | [新屋福興宮前殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%B1%8B%E7%A6%8F%E8%88%88%E5%AE%AE%E5%89%8D%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 潭子農會穀倉 | [潭子農會穀倉、碾米機房、糙米倉庫.jpg](https://commons.wikimedia.org/wiki/File:%E6%BD%AD%E5%AD%90%E8%BE%B2%E6%9C%83%E7%A9%80%E5%80%89%E3%80%81%E7%A2%BE%E7%B1%B3%E6%A9%9F%E6%88%BF%E3%80%81%E7%B3%99%E7%B1%B3%E5%80%89%E5%BA%AB.jpg) | Outlookxp | CC BY 4.0 |
| 大溪橋 | [Overlooking the Daxi Bridge Arch in the afternoon on 16 March 2012.jpg](https://commons.wikimedia.org/wiki/File:Overlooking_the_Daxi_Bridge_Arch_in_the_afternoon_on_16_March_2012.jpg) | MiNe | CC BY 2.0 |
| 明潭水壩 | [Taiwan Power Ccopany Mingtan Power Station.JPG](https://commons.wikimedia.org/wiki/File:Taiwan_Power_Ccopany_Mingtan_Power_Station.JPG) | David 75610 | CC BY-SA 3.0 |
| 平埔番祖廟 | [平埔番祖廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E5%B9%B3%E5%9F%94%E7%95%AA%E7%A5%96%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 寒林寺 | [寒林寺遠景.jpg](https://commons.wikimedia.org/wiki/File:%E5%AF%92%E6%9E%97%E5%AF%BA%E9%81%A0%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 元清觀 | [彰化元清觀01.JPG](https://commons.wikimedia.org/wiki/File:%E5%BD%B0%E5%8C%96%E5%85%83%E6%B8%85%E8%A7%8001.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 馬祖天后宮 | [Magang Tianhou Temple 20130506.jpg](https://commons.wikimedia.org/wiki/File:Magang_Tianhou_Temple_20130506.jpg) | Pppighil | CC BY-SA 3.0 |
| 恩烈祠十三位義民廟 | [恩烈祠正殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%81%A9%E7%83%88%E7%A5%A0%E6%AD%A3%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 後灣 | [Kenting National Park I Chung Hu 10.jpg](https://commons.wikimedia.org/wiki/File:Kenting_National_Park_I_Chung_Hu_10.jpg) | I Chung Hu | CC BY-SA 4.0 |
| 金星面庄中福德祠 | [金星面庄中福德祠.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%91%E6%98%9F%E9%9D%A2%E5%BA%84%E4%B8%AD%E7%A6%8F%E5%BE%B7%E7%A5%A0.jpg) | Outlookxp | CC BY-SA 4.0 |
| 陳有蘭溪 | [Chenyoulan River Overlook.jpg](https://commons.wikimedia.org/wiki/File:Chenyoulan_River_Overlook.jpg) | Yiken | CC BY-SA 3.0 |
| 梧棲漁港 | [Taiwan Wuci Fishery Harbor-3.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_Wuci_Fishery_Harbor-3.jpg) | Mnb at Chinese Wikipedia | CC BY-SA 3.0 |
| 三峽河 | [Sanxia River Viewed from Changfu Bridge.jpg](https://commons.wikimedia.org/wiki/File:Sanxia_River_Viewed_from_Changfu_Bridge.jpg) | Amelia Guo | CC BY-SA 3.0 |
| 後慈湖 | [慈湖陵寢 桃園縣 歷史建築其他 Venation 1.JPG](https://commons.wikimedia.org/wiki/File:%E6%85%88%E6%B9%96%E9%99%B5%E5%AF%A2_%E6%A1%83%E5%9C%92%E7%B8%A3_%E6%AD%B7%E5%8F%B2%E5%BB%BA%E7%AF%89%E5%85%B6%E4%BB%96_Venation_1.JPG) | Venation | CC BY-SA 3.0 |
| 頭份福德祠 | [頭份福德祠.jpg](https://commons.wikimedia.org/wiki/File:%E9%A0%AD%E4%BB%BD%E7%A6%8F%E5%BE%B7%E7%A5%A0.jpg) | Outlookxp | CC BY-SA 4.0 |
| 十三伯公福佑宮 | [十三伯公福佑宮正面.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%81%E4%B8%89%E4%BC%AF%E5%85%AC%E7%A6%8F%E4%BD%91%E5%AE%AE%E6%AD%A3%E9%9D%A2.jpg) | Outlookxp | CC BY-SA 4.0 |
| 笨港天后宮 | [笨港天后宮.JPG](https://commons.wikimedia.org/wiki/File:%E7%AC%A8%E6%B8%AF%E5%A4%A9%E5%90%8E%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 鹿滿教會 | [鹿滿教會.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E6%BB%BF%E6%95%99%E6%9C%83.jpg) | Shouji Hasegawa | CC0 |
| 草湳龍安宮 | [草湳龍安宮廟門.jpg](https://commons.wikimedia.org/wiki/File:%E8%8D%89%E6%B9%B3%E9%BE%8D%E5%AE%89%E5%AE%AE%E5%BB%9F%E9%96%80.jpg) | Outlookxp | CC BY-SA 4.0 |
| 慧明牛將軍廟 | [慧明牛將軍廟正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%85%A7%E6%98%8E%E7%89%9B%E5%B0%87%E8%BB%8D%E5%BB%9F%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 土牛客家文化館 | [土牛客家文物館.JPG](https://commons.wikimedia.org/wiki/File:%E5%9C%9F%E7%89%9B%E5%AE%A2%E5%AE%B6%E6%96%87%E7%89%A9%E9%A4%A8.JPG) | Fcuk1203 | CC BY-SA 3.0 |
| 義塚大墓公 | [擺接義塚大墓公廟殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%93%BA%E6%8E%A5%E7%BE%A9%E5%A1%9A%E5%A4%A7%E5%A2%93%E5%85%AC%E5%BB%9F%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 埔心武聖宮 | [埔心武聖宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%94%E5%BF%83%E6%AD%A6%E8%81%96%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 沙鹿朝興宮 | [沙鹿朝興宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B2%99%E9%B9%BF%E6%9C%9D%E8%88%88%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 崁頂福安宮 | [崁頂福安宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%B4%81%E9%A0%82%E7%A6%8F%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 冬山河親水公園 | [268, Taiwan, 宜蘭縣五結鄉協和村 - panoramio (39).jpg](https://commons.wikimedia.org/wiki/File:268%2C_Taiwan%2C_%E5%AE%9C%E8%98%AD%E7%B8%A3%E4%BA%94%E7%B5%90%E9%84%89%E5%8D%94%E5%92%8C%E6%9D%91_-_panoramio_%2839%29.jpg) | 徐月春 | CC BY 3.0 |
| 白沙坑文德宮 | [白沙坑文德宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%99%E5%9D%91%E6%96%87%E5%BE%B7%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 西螺福興宮 | [西螺福興宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E8%A5%BF%E8%9E%BA%E7%A6%8F%E8%88%88%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 慎修禪寺 | [2023 ShenXiu Temple.jpg](https://commons.wikimedia.org/wiki/File:2023_ShenXiu_Temple.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 內湖郭氏古宅 | [Neihu Kuos' House.JPG](https://commons.wikimedia.org/wiki/File:Neihu_Kuos%27_House.JPG) | Sekisama | CC0 |
| 礁溪協天廟 | [礁溪協天廟牌樓.jpg](https://commons.wikimedia.org/wiki/File:%E7%A4%81%E6%BA%AA%E5%8D%94%E5%A4%A9%E5%BB%9F%E7%89%8C%E6%A8%93.jpg) | Outlookxp | CC BY-SA 4.0 |
| 錫福宮 | [錫福宮一景2.jpg](https://commons.wikimedia.org/wiki/File:%E9%8C%AB%E7%A6%8F%E5%AE%AE%E4%B8%80%E6%99%AF2.jpg) | Outlookxp | CC BY-SA 4.0 |
| 內灣吊橋 | [Neiwan Suspension Bridge 內灣吊橋 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Neiwan_Suspension_Bridge_%E5%85%A7%E7%81%A3%E5%90%8A%E6%A9%8B_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 佳里子龍廟 | [佳里子龍廟／永昌宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%BD%B3%E9%87%8C%E5%AD%90%E9%BE%8D%E5%BB%9F%EF%BC%8F%E6%B0%B8%E6%98%8C%E5%AE%AE.jpg) | Mihara57 | CC BY-SA 3.0 |
| 朴子水道配水塔 | [朴子水塔.JPG](https://commons.wikimedia.org/wiki/File:%E6%9C%B4%E5%AD%90%E6%B0%B4%E5%A1%94.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 鹽埕北極殿 | [鹽埕北極殿.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E5%9F%95%E5%8C%97%E6%A5%B5%E6%AE%BF.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 王功福海宮 | [王功福海宮.JPG](https://commons.wikimedia.org/wiki/File:%E7%8E%8B%E5%8A%9F%E7%A6%8F%E6%B5%B7%E5%AE%AE.JPG) | Suzuki1314 | CC BY-SA 3.0 |
| 桃園文昌宮 | [桃園文昌宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%A1%83%E5%9C%92%E6%96%87%E6%98%8C%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 天雲廟 | [中元普渡期間的天雲廟.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%85%83%E6%99%AE%E6%B8%A1%E6%9C%9F%E9%96%93%E7%9A%84%E5%A4%A9%E9%9B%B2%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 北勢寮保安宮 | [北勢寮保安宮（新廟）.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%8B%A2%E5%AF%AE%E4%BF%9D%E5%AE%89%E5%AE%AE%EF%BC%88%E6%96%B0%E5%BB%9F%EF%BC%89.jpg) | Outlookxp | CC BY-SA 4.0 |
| 文心森林公園 | [文心森林公園.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%87%E5%BF%83%E6%A3%AE%E6%9E%97%E5%85%AC%E5%9C%92.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 虎山巖 | [花壇虎山巖3.JPG](https://commons.wikimedia.org/wiki/File:%E8%8A%B1%E5%A3%87%E8%99%8E%E5%B1%B1%E5%B7%963.JPG) | 賴亮名 | CC BY-SA 3.0 |
| 霧峰護國寺 | [霧峰護國寺山門.jpg](https://commons.wikimedia.org/wiki/File:%E9%9C%A7%E5%B3%B0%E8%AD%B7%E5%9C%8B%E5%AF%BA%E5%B1%B1%E9%96%80.jpg) | Outlookxp | CC BY-SA 4.0 |
| 春日五穀宮 | [玉里五穀宮 (1)立面.jpg](https://commons.wikimedia.org/wiki/File:%E7%8E%89%E9%87%8C%E4%BA%94%E7%A9%80%E5%AE%AE_%281%29%E7%AB%8B%E9%9D%A2.jpg) | 雲角 | CC BY-SA 4.0 |
| 林邊放索普龍殿 | [放索普龍殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%94%BE%E7%B4%A2%E6%99%AE%E9%BE%8D%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 東勢巧聖仙師祖廟 | [Dongshi Qiao Sheng Xian Shi Temple.JPG](https://commons.wikimedia.org/wiki/File:Dongshi_Qiao_Sheng_Xian_Shi_Temple.JPG) | SSR2000 | CC BY-SA 3.0 |
| 楊梅道東堂玉明屋 | [楊梅道東堂玉明屋.jpg](https://commons.wikimedia.org/wiki/File:%E6%A5%8A%E6%A2%85%E9%81%93%E6%9D%B1%E5%A0%82%E7%8E%89%E6%98%8E%E5%B1%8B.jpg) | 大三可 | CC BY-SA 4.0 |
| 鹿草圓山宮 | [鹿草圓山宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%8D%89%E5%9C%93%E5%B1%B1%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 七主宮 | [七主宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E4%B8%BB%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 五溝水劉氏宗祠 | [五溝水劉氏宗祠.JPG](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E6%BA%9D%E6%B0%B4%E5%8A%89%E6%B0%8F%E5%AE%97%E7%A5%A0.JPG) | Pbdragonwang | CC BY-SA 4.0 |
| 新竹水道取水口展示館 | [Aqueduct Museum of Hsinchu City.jpg](https://commons.wikimedia.org/wiki/File:Aqueduct_Museum_of_Hsinchu_City.jpg) | Yuriy kosygin | CC BY-SA 4.0 |
| 開元漁港 | [Kaiyuan Harbor.jpg](https://commons.wikimedia.org/wiki/File:Kaiyuan_Harbor.jpg) | David Hsu | CC BY-SA 2.0 |
| 社頭泰安宮 | [社頭泰安宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%A4%BE%E9%A0%AD%E6%B3%B0%E5%AE%89%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 朴子教會 | [朴子教會.jpg](https://commons.wikimedia.org/wiki/File:%E6%9C%B4%E5%AD%90%E6%95%99%E6%9C%83.jpg) | Shouji Hasegawa | CC0 |
| 龜吼漁港 | [2021 Guihou Fishing Port s.jpg](https://commons.wikimedia.org/wiki/File:2021_Guihou_Fishing_Port_s.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 白沙屯五雲宮 | [白沙屯五雲宮｜山門、立面.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%99%E5%B1%AF%E4%BA%94%E9%9B%B2%E5%AE%AE%EF%BD%9C%E5%B1%B1%E9%96%80%E3%80%81%E7%AB%8B%E9%9D%A2.jpg) | 雲角 | CC BY-SA 4.0 |
| 廖府先生廟 | [廖府先生廟近照.jpg](https://commons.wikimedia.org/wiki/File:%E5%BB%96%E5%BA%9C%E5%85%88%E7%94%9F%E5%BB%9F%E8%BF%91%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 鴨母寮興安宮 | [鴨母寮興安宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B4%A8%E6%AF%8D%E5%AF%AE%E8%88%88%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 下茄苳旌忠廟 | [下茄苳旌忠廟.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%8B%E8%8C%84%E8%8B%B3%E6%97%8C%E5%BF%A0%E5%BB%9F.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 蚵寮保安宮 | [北門蚵寮保安宮 01.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%96%80%E8%9A%B5%E5%AF%AE%E4%BF%9D%E5%AE%89%E5%AE%AE_01.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 開農宮 | [蔦松腳開農宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%94%A6%E6%9D%BE%E8%85%B3%E9%96%8B%E8%BE%B2%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 鹿草中寮安溪城隍廟 | [鹿草中寮安溪城隍廟廟貌.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%8D%89%E4%B8%AD%E5%AF%AE%E5%AE%89%E6%BA%AA%E5%9F%8E%E9%9A%8D%E5%BB%9F%E5%BB%9F%E8%B2%8C.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 新北大橋 | [2015新北大橋FUJI3612.JPG](https://commons.wikimedia.org/wiki/File:2015%E6%96%B0%E5%8C%97%E5%A4%A7%E6%A9%8BFUJI3612.JPG) | Taiwankengo | CC BY-SA 3.0 |
| 龍井福順宮 | [福順宮.JPG](https://commons.wikimedia.org/wiki/File:%E7%A6%8F%E9%A0%86%E5%AE%AE.JPG) | Evo101469 | Public domain |
| 沙鹿玉皇殿 | [沙鹿玉皇殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%B2%99%E9%B9%BF%E7%8E%89%E7%9A%87%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 士林官邸 | [Shilin Official Residence1.jpg](https://commons.wikimedia.org/wiki/File:Shilin_Official_Residence1.jpg) | Peter Bronski | Public domain |
| 哈巴狗岩 | [Close-up of Pekingese Dog Rock on Green Island in Taitung County.jpg](https://commons.wikimedia.org/wiki/File:Close-up_of_Pekingese_Dog_Rock_on_Green_Island_in_Taitung_County.jpg) | z81422 | CC BY-SA 2.0 |
| 碧湖 | [Bihu Park West Zone 20100404a.jpg](https://commons.wikimedia.org/wiki/File:Bihu_Park_West_Zone_20100404a.jpg) | 玄史生 | CC BY-SA 3.0 |
| 承天禪寺 | [Mahavira Hall of Chengtian Temple-01.2025-04-14.jpg](https://commons.wikimedia.org/wiki/File:Mahavira_Hall_of_Chengtian_Temple-01.2025-04-14.jpg) | 阿道 | CC BY-SA 4.0 |
| 真我山 | [Mount Avange viewed from Mount Weiliao February 2024.jpg](https://commons.wikimedia.org/wiki/File:Mount_Avange_viewed_from_Mount_Weiliao_February_2024.jpg) | Tiouraren (Y.-C. Tsai) | CC BY-SA 4.0 |
| 福社宮 | [福社宮三川殿.jpg](https://commons.wikimedia.org/wiki/File:%E7%A6%8F%E7%A4%BE%E5%AE%AE%E4%B8%89%E5%B7%9D%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 朱子公廟 | [朱子公廟斜照.jpg](https://commons.wikimedia.org/wiki/File:%E6%9C%B1%E5%AD%90%E5%85%AC%E5%BB%9F%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 青龍瀑布 | [Qinglong falls in taiji gorge.JPG](https://commons.wikimedia.org/wiki/File:Qinglong_falls_in_taiji_gorge.JPG) | Pipi | CC BY-SA 3.0 |
| 鳳山溪 | [FengShan River.jpg](https://commons.wikimedia.org/wiki/File:FengShan_River.jpg) | peellden | CC BY 2.0 |
| 林投鳳凰殿 | [林投鳳凰殿 (2) 立面.jpg](https://commons.wikimedia.org/wiki/File:%E6%9E%97%E6%8A%95%E9%B3%B3%E5%87%B0%E6%AE%BF_%282%29_%E7%AB%8B%E9%9D%A2.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 558峰 | [Looking down from Buyan Pavilion.jpg](https://commons.wikimedia.org/wiki/File:Looking_down_from_Buyan_Pavilion.jpg) | ⓥⓘⓣⓐ | CC BY 2.0 |
| 醒靈寺 | [埔里醒靈寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%94%E9%87%8C%E9%86%92%E9%9D%88%E5%AF%BA.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 苗栗市天后宮 | [苗栗天后宮一景.jpg](https://commons.wikimedia.org/wiki/File:%E8%8B%97%E6%A0%97%E5%A4%A9%E5%90%8E%E5%AE%AE%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 阿里山森林鐵路 | [20240918 - Alishan Forest Railway - 15 (54379442709).jpg](https://commons.wikimedia.org/wiki/File:20240918_-_Alishan_Forest_Railway_-_15_%2854379442709%29.jpg) | eugene_o | CC BY 2.0 |
| 桃園機場航空科學館 | [Aviation museum View from West 20130928.jpg](https://commons.wikimedia.org/wiki/File:Aviation_museum_View_from_West_20130928.jpg) | 玄史生 | CC BY-SA 3.0 |
| 關西太和宮 | [KuanhsiTaiheTemple.jpg](https://commons.wikimedia.org/wiki/File:KuanhsiTaiheTemple.jpg) | Shxpeng | CC BY-SA 3.0 |
| 花蓮勝安宮 | [Sheng-An Temple 2018b.jpg](https://commons.wikimedia.org/wiki/File:Sheng-An_Temple_2018b.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 新超峰寺 | [新超峰寺大雄寶殿.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%B6%85%E5%B3%B0%E5%AF%BA%E5%A4%A7%E9%9B%84%E5%AF%B6%E6%AE%BF.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 李光前將軍廟 | [李光前將軍廟牌坊.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%8E%E5%85%89%E5%89%8D%E5%B0%87%E8%BB%8D%E5%BB%9F%E7%89%8C%E5%9D%8A.jpg) | Koala0090 | CC BY-SA 4.0 |
| 埔心二重湳黃義故居 | [埔心二重湳黃義故居遠景.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%94%E5%BF%83%E4%BA%8C%E9%87%8D%E6%B9%B3%E9%BB%83%E7%BE%A9%E6%95%85%E5%B1%85%E9%81%A0%E6%99%AF.jpg) | Outlookxp | CC BY 4.0 |
| 茄拔天后宮 | [Chieba Matsu Temple D8958.jpg](https://commons.wikimedia.org/wiki/File:Chieba_Matsu_Temple_D8958.jpg) | A16898 | CC BY-SA 3.0 |
| 新化武德殿 | [新化武德殿.JPG](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8C%96%E6%AD%A6%E5%BE%B7%E6%AE%BF.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 安平城隍廟 | [安平城隍廟.JPG](https://commons.wikimedia.org/wiki/File:%E5%AE%89%E5%B9%B3%E5%9F%8E%E9%9A%8D%E5%BB%9F.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 後寮羅氏宗祠 | [後寮羅氏宗祠.jpg](https://commons.wikimedia.org/wiki/File:%E5%BE%8C%E5%AF%AE%E7%BE%85%E6%B0%8F%E5%AE%97%E7%A5%A0.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 虎尾德興宮 | [虎尾德興宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%99%8E%E5%B0%BE%E5%BE%B7%E8%88%88%E5%AE%AE.jpg) | 邰秉宥 | CC BY-SA 2.0 |
| 台灣基督長老教會北門嶼教會 | [北門嶼基督教堂.JPG](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E9%96%80%E5%B6%BC%E5%9F%BA%E7%9D%A3%E6%95%99%E5%A0%82.JPG) | Outlookxp | CC BY-SA 4.0 |
| 凹仔西安宮 | [凹仔西安宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%87%B9%E4%BB%94%E8%A5%BF%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 節孝祠 | [彰化節孝祠正殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%BD%B0%E5%8C%96%E7%AF%80%E5%AD%9D%E7%A5%A0%E6%AD%A3%E6%AE%BF.jpg) | G9351010 | CC BY-SA 4.0 |
| 北斗華嚴寺 | [北斗華嚴寺正殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E6%96%97%E8%8F%AF%E5%9A%B4%E5%AF%BA%E6%AD%A3%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 成功天軍殿 | [成功天軍殿｜立面 2.jpg](https://commons.wikimedia.org/wiki/File:%E6%88%90%E5%8A%9F%E5%A4%A9%E8%BB%8D%E6%AE%BF%EF%BD%9C%E7%AB%8B%E9%9D%A2_2.jpg) | 雲角 | CC BY-SA 4.0 |
| 鯉魚潭拱橋 | [Li-yu Dam Arch Bridge.JPG](https://commons.wikimedia.org/wiki/File:Li-yu_Dam_Arch_Bridge.JPG) | SSR2000 | CC BY-SA 3.0 |
| 經國先生紀念堂 | [2014-04-07 经国先生纪念堂.jpg](https://commons.wikimedia.org/wiki/File:2014-04-07_%E7%BB%8F%E5%9B%BD%E5%85%88%E7%94%9F%E7%BA%AA%E5%BF%B5%E5%A0%82.jpg) | rheins | CC BY 3.0 |
| 嘉義植物園 | [Shanzihding Botanical Garden ecology pond, Chiayi City (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Shanzihding_Botanical_Garden_ecology_pond%2C_Chiayi_City_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 3.0 |
| 台西海口故事屋 | [2019 HaiKouZhuang Office (Taixi Haikou Story House).jpg](https://commons.wikimedia.org/wiki/File:2019_HaiKouZhuang_Office_%28Taixi_Haikou_Story_House%29.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 許梓桑古厝 | [2022年的許梓桑古厝（2）.jpg](https://commons.wikimedia.org/wiki/File:2022%E5%B9%B4%E7%9A%84%E8%A8%B1%E6%A2%93%E6%A1%91%E5%8F%A4%E5%8E%9D%EF%BC%882%EF%BC%89.jpg) | Mrmarkertw | CC BY-SA 4.0 |
| 保安萬靈宮 | [保安萬靈宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%BF%9D%E5%AE%89%E8%90%AC%E9%9D%88%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 戶亞宇山 | [202608 林邊溪近二峰圳方形進水塔 02.jpg](https://commons.wikimedia.org/wiki/File:202608_%E6%9E%97%E9%82%8A%E6%BA%AA%E8%BF%91%E4%BA%8C%E5%B3%B0%E5%9C%B3%E6%96%B9%E5%BD%A2%E9%80%B2%E6%B0%B4%E5%A1%94_02.jpg) | Jonashtand | CC BY-SA 4.0 |
| 下茄苳泰安宮 | [下茄苳泰安宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%8B%E8%8C%84%E8%8B%B3%E6%B3%B0%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 鹿陶開基北極殿 | [鹿陶開基北極殿.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E9%99%B6%E9%96%8B%E5%9F%BA%E5%8C%97%E6%A5%B5%E6%AE%BF.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 橋頭糖廠 | [橋仔頭糖廠 Taiwan Sugar Museum - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%A9%8B%E4%BB%94%E9%A0%AD%E7%B3%96%E5%BB%A0_Taiwan_Sugar_Museum_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 新莊慈祐宮 | [新莊慈祐宮正面照.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E8%8E%8A%E6%85%88%E7%A5%90%E5%AE%AE%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 關山親水公園 | [Gate of Guanshan Waterfront Park 關山親水公園大門 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Gate_of_Guanshan_Waterfront_Park_%E9%97%9C%E5%B1%B1%E8%A6%AA%E6%B0%B4%E5%85%AC%E5%9C%92%E5%A4%A7%E9%96%80_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 天鵝湖 | [Swan Lake Park 天鵝湖公園 - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:Swan_Lake_Park_%E5%A4%A9%E9%B5%9D%E6%B9%96%E5%85%AC%E5%9C%92_-_panoramio_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 德興瀑布 | [Dexing Waterfall in the forest.jpg](https://commons.wikimedia.org/wiki/File:Dexing_Waterfall_in_the_forest.jpg) | YangChen(TW) | CC BY 2.0 |
| 豐坪溪 | [豐坪溪橋 (10135967606).jpg](https://commons.wikimedia.org/wiki/File:%E8%B1%90%E5%9D%AA%E6%BA%AA%E6%A9%8B_%2810135967606%29.jpg) | billy1125 from Taiwan | CC BY 2.0 |
| 八份姑媽宮 | [八份姑媽宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AB%E4%BB%BD%E5%A7%91%E5%AA%BD%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 臺中州立圖書館 | [Taiwan Cooperative Bank, Taichung Branch 20260325.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_Cooperative_Bank%2C_Taichung_Branch_20260325.jpg) | 阿道 | CC BY-SA 4.0 |
| 姜阿新洋樓 | [姜阿新洋樓-外觀-1.jpg](https://commons.wikimedia.org/wiki/File:%E5%A7%9C%E9%98%BF%E6%96%B0%E6%B4%8B%E6%A8%93-%E5%A4%96%E8%A7%80-1.jpg) | 文化部文化資產局 | Attribution |
| 南澳關帝廟 | [東引南澳關帝廟 03.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E5%BC%95%E5%8D%97%E6%BE%B3%E9%97%9C%E5%B8%9D%E5%BB%9F_03.jpg) | Allenwang6212a | CC BY 4.0 |
| 北門水晶教堂 | [Beimen Crystal Church 北門水晶教堂 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Beimen_Crystal_Church_%E5%8C%97%E9%96%80%E6%B0%B4%E6%99%B6%E6%95%99%E5%A0%82_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 新化保生大帝宮 | [新化洋港保生大帝宮 (2016).jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8C%96%E6%B4%8B%E6%B8%AF%E4%BF%9D%E7%94%9F%E5%A4%A7%E5%B8%9D%E5%AE%AE_%282016%29.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 旗山武德殿 | [2015年的旗山武德殿.JPG](https://commons.wikimedia.org/wiki/File:2015%E5%B9%B4%E7%9A%84%E6%97%97%E5%B1%B1%E6%AD%A6%E5%BE%B7%E6%AE%BF.JPG) | Outlookxp | CC BY-SA 4.0 |
| 千佛山福慧寺 | [福慧寺大雄寶殿正面照.jpg](https://commons.wikimedia.org/wiki/File:%E7%A6%8F%E6%85%A7%E5%AF%BA%E5%A4%A7%E9%9B%84%E5%AF%B6%E6%AE%BF%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大灣廣護宮 | [大灣廣護宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E7%81%A3%E5%BB%A3%E8%AD%B7%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 山上天后宮 | [山上天后宮 2016.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%B1%E4%B8%8A%E5%A4%A9%E5%90%8E%E5%AE%AE_2016.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 台灣基督長老教會七美教會 | [七美教會靈修會館 01.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%83%E7%BE%8E%E6%95%99%E6%9C%83%E9%9D%88%E4%BF%AE%E6%9C%83%E9%A4%A8_01.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 大三鬮慈惠寺 | [2021 Dasanjiu CiHui Temple in Yuanshan Township i.jpg](https://commons.wikimedia.org/wiki/File:2021_Dasanjiu_CiHui_Temple_in_Yuanshan_Township_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 大灣國聖宮 | [大灣國聖宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E7%81%A3%E5%9C%8B%E8%81%96%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 右昌元帥府 | [右昌元帥府 (2011年).jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B3%E6%98%8C%E5%85%83%E5%B8%A5%E5%BA%9C_%282011%E5%B9%B4%29.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 來社山 | [202608 林邊溪近二峰圳方形進水塔 04.jpg](https://commons.wikimedia.org/wiki/File:202608_%E6%9E%97%E9%82%8A%E6%BA%AA%E8%BF%91%E4%BA%8C%E5%B3%B0%E5%9C%B3%E6%96%B9%E5%BD%A2%E9%80%B2%E6%B0%B4%E5%A1%94_04.jpg) | Jonashtand | CC BY-SA 4.0 |
| 雙溪水庫 | [雙溪水庫模擬照片.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%99%E6%BA%AA%E6%B0%B4%E5%BA%AB%E6%A8%A1%E6%93%AC%E7%85%A7%E7%89%87.jpg) | http://www.wra.gov.tw/ct.asp?xItem=92267&amp | Attribution |
| 多納高吊橋 | [2019 Duona Upper Suspension Bridge Maolin District Kaohsiung Taiwan.jpg](https://commons.wikimedia.org/wiki/File:2019_Duona_Upper_Suspension_Bridge_Maolin_District_Kaohsiung_Taiwan.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 白砂崙漁港 | [白砂崙漁港風景.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E7%A0%82%E5%B4%99%E6%BC%81%E6%B8%AF%E9%A2%A8%E6%99%AF.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 石雲禪寺 | [石雲禪寺遠景.jpg](https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E9%9B%B2%E7%A6%AA%E5%AF%BA%E9%81%A0%E6%99%AF.jpg) | Outlookxp | CC BY 4.0 |
| 錫安祠 | [錫安祠正面照.jpg](https://commons.wikimedia.org/wiki/File:%E9%8C%AB%E5%AE%89%E7%A5%A0%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 臺東農場 | [Taitung Farm.jpg](https://commons.wikimedia.org/wiki/File:Taitung_Farm.jpg) | Matt8830 | CC BY-SA 4.0 |
| 竹滬華山殿 | [竹滬華山殿.JPG](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E6%BB%AC%E8%8F%AF%E5%B1%B1%E6%AE%BF.JPG) | Pbdragonwang | CC BY-SA 4.0 |
| 武當山上帝廟 | [武當山上帝廟.jpg](https://commons.wikimedia.org/wiki/File:%E6%AD%A6%E7%95%B6%E5%B1%B1%E4%B8%8A%E5%B8%9D%E5%BB%9F.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 峨眉溪 | [2023 Emei River s1.jpg](https://commons.wikimedia.org/wiki/File:2023_Emei_River_s1.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 東山碧軒寺 | [東山碧軒寺01.JPG](https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E5%B1%B1%E7%A2%A7%E8%BB%92%E5%AF%BA01.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 大池漁港 | [大池漁港及大目船 08.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%B1%A0%E6%BC%81%E6%B8%AF%E5%8F%8A%E5%A4%A7%E7%9B%AE%E8%88%B9_08.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 蘆洲李宅 | [蘆洲李氏古宅 Luzhou Lee Family Historic Estate - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E8%98%86%E6%B4%B2%E6%9D%8E%E6%B0%8F%E5%8F%A4%E5%AE%85_Luzhou_Lee_Family_Historic_Estate_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 敦源聖廟 | [敦源聖廟.jpg](https://commons.wikimedia.org/wiki/File:%E6%95%A6%E6%BA%90%E8%81%96%E5%BB%9F.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 佳里金唐殿 | [佳里金唐殿.JPG](https://commons.wikimedia.org/wiki/File:%E4%BD%B3%E9%87%8C%E9%87%91%E5%94%90%E6%AE%BF.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 阿美族民俗中心 | [2010 07 14710 5388 Amis Folk Center Roofs in Chenggong Township Straw roofs Cobblestones Taiwan.JPG](https://commons.wikimedia.org/wiki/File:2010_07_14710_5388_Amis_Folk_Center_Roofs_in_Chenggong_Township_Straw_roofs_Cobblestones_Taiwan.JPG) | Lord Koxinga | CC BY-SA 3.0 |
| 六塊寮泰安宮 | [Liou Kuai Liau Tai An Gung 02.jpg](https://commons.wikimedia.org/wiki/File:Liou_Kuai_Liau_Tai_An_Gung_02.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 二水安德宮 | [Ershui Ande Temple 20120506.jpg](https://commons.wikimedia.org/wiki/File:Ershui_Ande_Temple_20120506.jpg) | 怕怕 | CC BY-SA 4.0 |
| 嘉犁嘉安宮 | [嘉犁里嘉安宮.JPG](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%8A%81%E9%87%8C%E5%98%89%E5%AE%89%E5%AE%AE.JPG) | Suzuki1314 at Chinese Wikipedia | Public domain |
| 永春宮 | [永春宮大樓.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E6%98%A5%E5%AE%AE%E5%A4%A7%E6%A8%93.jpg) | Outlookxp | CC BY-SA 4.0 |
| 新屋溪 | [2021 The River-mouth of Xinwu Creek i.jpg](https://commons.wikimedia.org/wiki/File:2021_The_River-mouth_of_Xinwu_Creek_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 芹壁境天后宫 | [馬祖 芹壁天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%A6%AC%E7%A5%96_%E8%8A%B9%E5%A3%81%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | yhmypath | CC BY-SA 3.0 |
| 二層行清王宮 | [二層行清王宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E5%B1%A4%E8%A1%8C%E6%B8%85%E7%8E%8B%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 四章堂 | [2021 SiZhang Ancestral Shrine x2.jpg](https://commons.wikimedia.org/wiki/File:2021_SiZhang_Ancestral_Shrine_x2.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 白河沈氏宗祠 | [白河沈氏宗祠.JPG](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%B3%E6%B2%88%E6%B0%8F%E5%AE%97%E7%A5%A0.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 白杞寮玉山岩 | [白杞寮玉山岩.jpg](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%9D%9E%E5%AF%AE%E7%8E%89%E5%B1%B1%E5%B2%A9.jpg) | Outlookxp | CC BY 4.0 |
| 布袋第三漁港 | [2023 Budai Third Fishing Port A5.jpg](https://commons.wikimedia.org/wiki/File:2023_Budai_Third_Fishing_Port_A5.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 竹林山寺公園 | [Zhulinshansi Park 07 20260317.jpg](https://commons.wikimedia.org/wiki/File:Zhulinshansi_Park_07_20260317.jpg) | 阿道 | CC BY-SA 4.0 |
| 里港鄉敬聖亭 | [里港鄉敬聖亭.jpg](https://commons.wikimedia.org/wiki/File:%E9%87%8C%E6%B8%AF%E9%84%89%E6%95%AC%E8%81%96%E4%BA%AD.jpg) | Outlookxp | CC BY-SA 4.0 |
| 滿州鄉敬聖亭 | [滿州鄉敬聖亭.jpg](https://commons.wikimedia.org/wiki/File:%E6%BB%BF%E5%B7%9E%E9%84%89%E6%95%AC%E8%81%96%E4%BA%AD.jpg) | Outlookxp | CC BY-SA 4.0 |
| 大甲慈濟宮 | [大甲慈濟宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E7%94%B2%E6%85%88%E6%BF%9F%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 大仙寺 | [Daxian Temple.JPG](https://commons.wikimedia.org/wiki/File:Daxian_Temple.JPG) | Iokseng | CC BY-SA 3.0 |
| 靈泉禪寺 | [靈泉禪寺開山堂2017.jpg](https://commons.wikimedia.org/wiki/File:%E9%9D%88%E6%B3%89%E7%A6%AA%E5%AF%BA%E9%96%8B%E5%B1%B1%E5%A0%822017.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 富岡原始福德祠 | [富岡原始福德祠.jpg](https://commons.wikimedia.org/wiki/File:%E5%AF%8C%E5%B2%A1%E5%8E%9F%E5%A7%8B%E7%A6%8F%E5%BE%B7%E7%A5%A0.jpg) | Outlookxp | CC BY 4.0 |
| 餘三館 | [Yusan Hall.jpg](https://commons.wikimedia.org/wiki/File:Yusan_Hall.jpg) | MediocreVisitor | CC BY-SA 3.0 |
| 菜埔沃水庫 | [View over Caipu Reservoir.jpg](https://commons.wikimedia.org/wiki/File:View_over_Caipu_Reservoir.jpg) | Ken Marshall | CC BY 2.0 |
| 寧南門 | [Tainan Great South Gate.JPG](https://commons.wikimedia.org/wiki/File:Tainan_Great_South_Gate.JPG) | Koika | CC BY-SA 3.0 |
| 新化太子宮 | [新化太子宮.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8C%96%E5%A4%AA%E5%AD%90%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 鹽埕三山國王廟 | [Sanshan Guowang Temple in Yancheng, Kaohsiung.JPG](https://commons.wikimedia.org/wiki/File:Sanshan_Guowang_Temple_in_Yancheng%2C_Kaohsiung.JPG) | SSR2000 | CC BY-SA 3.0 |
| 冬山河生態綠舟 | [Dongshan River Ecoark8.jpg](https://commons.wikimedia.org/wiki/File:Dongshan_River_Ecoark8.jpg) | Peter in s | CC BY-SA 4.0 |
| 高雄果嶺自然公園 | [Kaohsiung Green Park 08 20260114.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Green_Park_08_20260114.jpg) | 阿道 | CC BY-SA 4.0 |
| 勇男橋 | [Yong-Nan Bridge01.jpg](https://commons.wikimedia.org/wiki/File:Yong-Nan_Bridge01.jpg) | Eric Deng | CC BY-SA 4.0 |
| 成美文化園 | [Chengmei Cultural Park-02.2024-08-23.jpg](https://commons.wikimedia.org/wiki/File:Chengmei_Cultural_Park-02.2024-08-23.jpg) | 阿道 | CC BY-SA 4.0 |
| 北興北安宮 | [北興北安宮外觀 20250705.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E8%88%88%E5%8C%97%E5%AE%89%E5%AE%AE%E5%A4%96%E8%A7%80_20250705.jpg) | S8321414 | CC BY-SA 4.0 |
| 鹽行禹帝宮 | [鹽行禹帝宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E8%A1%8C%E7%A6%B9%E5%B8%9D%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 噶瑪噶居寺 | [噶瑪噶居寺如來殿.JPG](https://commons.wikimedia.org/wiki/File:%E5%99%B6%E7%91%AA%E5%99%B6%E5%B1%85%E5%AF%BA%E5%A6%82%E4%BE%86%E6%AE%BF.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 苗栗文昌祠 | [The Wunchang Shrine in Miaoli Township.JPG](https://commons.wikimedia.org/wiki/File:The_Wunchang_Shrine_in_Miaoli_Township.JPG) | SSR2000 | CC BY-SA 3.0 |
| 美濃南隆輔天五穀宮 | [輔天五穀宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%BC%94%E5%A4%A9%E4%BA%94%E7%A9%80%E5%AE%AE.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 壽山巖觀音寺 | [壽山巖觀音寺.JPG](https://commons.wikimedia.org/wiki/File:%E5%A3%BD%E5%B1%B1%E5%B7%96%E8%A7%80%E9%9F%B3%E5%AF%BA.JPG) | Nobutaka67 | CC BY-SA 3.0 |
| 歸仁仁壽宮 | [歸仁仁壽宮 (2016).jpg](https://commons.wikimedia.org/wiki/File:%E6%AD%B8%E4%BB%81%E4%BB%81%E5%A3%BD%E5%AE%AE_%282016%29.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 彰化市公會堂 | [Changhua Arts Hall 20261216.jpg](https://commons.wikimedia.org/wiki/File:Changhua_Arts_Hall_20261216.jpg) | 阿道 | CC BY-SA 4.0 |
| 六根庄三山國王廟 | [六根庄三山國王廟.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AD%E6%A0%B9%E5%BA%84%E4%B8%89%E5%B1%B1%E5%9C%8B%E7%8E%8B%E5%BB%9F.jpg) | Outlookxp | CC BY-SA 4.0 |
| 蘆洲湧蓮寺 | [蘆洲湧蓮寺.JPG](https://commons.wikimedia.org/wiki/File:%E8%98%86%E6%B4%B2%E6%B9%A7%E8%93%AE%E5%AF%BA.JPG) | Pbdragonwang | CC BY-SA 4.0 |
| 大村慈聖宮 | [大村慈聖宮廟觀1.JPG](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E6%9D%91%E6%85%88%E8%81%96%E5%AE%AE%E5%BB%9F%E8%A7%801.JPG) | 吳清潭 | CC BY-SA 3.0 |
| 油羅溪 | [Youluo River 油羅溪 - panoramio2.jpg](https://commons.wikimedia.org/wiki/File:Youluo_River_%E6%B2%B9%E7%BE%85%E6%BA%AA_-_panoramio2.jpg) | lienyuan lee | CC BY 3.0 |
| 大豐南天宮 | [大豐南天宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E8%B1%90%E5%8D%97%E5%A4%A9%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 社頭清水巖 | [社頭清水岩.JPG](https://commons.wikimedia.org/wiki/File:%E7%A4%BE%E9%A0%AD%E6%B8%85%E6%B0%B4%E5%B2%A9.JPG) | 賴亮名 | CC BY-SA 3.0 |
| 六甲頂開仙宮 | [六甲頂開仙宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%AD%E7%94%B2%E9%A0%82%E9%96%8B%E4%BB%99%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 范姜觀音寺 | [范姜觀音寺一景.jpg](https://commons.wikimedia.org/wiki/File:%E8%8C%83%E5%A7%9C%E8%A7%80%E9%9F%B3%E5%AF%BA%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY 4.0 |
| 許丑埤寮伽藍廟 | [許丑埤寮伽藍廟.jpg](https://commons.wikimedia.org/wiki/File:%E8%A8%B1%E4%B8%91%E5%9F%A4%E5%AF%AE%E4%BC%BD%E8%97%8D%E5%BB%9F.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 田洋合安宮 | [田洋合安宮 20250118.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%B0%E6%B4%8B%E5%90%88%E5%AE%89%E5%AE%AE_20250118.jpg) | S8321414 | CC BY-SA 4.0 |
| 大里杙福興宮 | [大里福興宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E9%87%8C%E7%A6%8F%E8%88%88%E5%AE%AE.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 台灣基督長老教會岡林教會 | [岡林教會 20221211.jpg](https://commons.wikimedia.org/wiki/File:%E5%B2%A1%E6%9E%97%E6%95%99%E6%9C%83_20221211.jpg) | S8321414 | CC BY-SA 4.0 |
| 鹽行天后宮 | [鹽行天后宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BD%E8%A1%8C%E5%A4%A9%E5%90%8E%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 半天岩紫雲寺 | [半天岩紫雲寺.JPG](https://commons.wikimedia.org/wiki/File:%E5%8D%8A%E5%A4%A9%E5%B2%A9%E7%B4%AB%E9%9B%B2%E5%AF%BA.JPG) | Outlookxp | CC BY-SA 3.0 |
| 淺水灣 | [三芝淺水灣 Sanzhi Qianshui Bay - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E8%8A%9D%E6%B7%BA%E6%B0%B4%E7%81%A3_Sanzhi_Qianshui_Bay_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 臺北府城隍廟 | [台北府城隍廟斜照.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8C%97%E5%BA%9C%E5%9F%8E%E9%9A%8D%E5%BB%9F%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 田中夫妻樹 | [田中夫妻樹.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%B0%E4%B8%AD%E5%A4%AB%E5%A6%BB%E6%A8%B9.jpg) | Outlookxp | CC BY 4.0 |
| 魚寮保安宮 | [太保魚寮保安宮 02 立面.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%AA%E4%BF%9D%E9%AD%9A%E5%AF%AE%E4%BF%9D%E5%AE%89%E5%AE%AE_02_%E7%AB%8B%E9%9D%A2.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 中和福和宮 | [中和市福和宮20100326.JPG](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%92%8C%E5%B8%82%E7%A6%8F%E5%92%8C%E5%AE%AE20100326.JPG) | Nicemanpower | Public domain |
| 平溪嶺腳蔡家紅磚洋樓 | [2020 LingJiaoLiao Cai Family Mansion i.jpg](https://commons.wikimedia.org/wiki/File:2020_LingJiaoLiao_Cai_Family_Mansion_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 國家漫畫博物館 | [刑務所001.jpg](https://commons.wikimedia.org/wiki/File:%E5%88%91%E5%8B%99%E6%89%80001.jpg) | 博美騎士 | CC BY-SA 4.0 |
| 後鎮保安宮 | [後鎮保安宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%BE%8C%E9%8E%AE%E4%BF%9D%E5%AE%89%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 玄奘寺 | [Xuanzang Temple 09 - Main building.jpg](https://commons.wikimedia.org/wiki/File:Xuanzang_Temple_09_-_Main_building.jpg) | S099001 | CC BY-SA 4.0 |
| 台東大橋 | [P50104-142426.jpg](https://commons.wikimedia.org/wiki/File:P50104-142426.jpg) | Eric Deng | CC BY-SA 4.0 |
| 西華堂 | [臺南西華堂.JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E8%A5%BF%E8%8F%AF%E5%A0%82.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 旗津貝殼博物館 | [Cijin Shell Museum.JPG](https://commons.wikimedia.org/wiki/File:Cijin_Shell_Museum.JPG) | SSR2000 | CC BY-SA 3.0 |
| 關廟山西宮 | [關廟山西宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%97%9C%E5%BB%9F%E5%B1%B1%E8%A5%BF%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 3.0 |
| 平鎮東勢建安宮 | [平鎮東勢建安宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%B9%B3%E9%8E%AE%E6%9D%B1%E5%8B%A2%E5%BB%BA%E5%AE%89%E5%AE%AE.jpg) | Outlookxp | CC BY 4.0 |
| 布袋鎮天宮 | [布袋鎮天宮 Budai Zhantian Temple 01.jpg](https://commons.wikimedia.org/wiki/File:%E5%B8%83%E8%A2%8B%E9%8E%AE%E5%A4%A9%E5%AE%AE_Budai_Zhantian_Temple_01.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 溪湖永安宮 | [後溪永安宮 01.jpg](https://commons.wikimedia.org/wiki/File:%E5%BE%8C%E6%BA%AA%E6%B0%B8%E5%AE%89%E5%AE%AE_01.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 童子軍廟 | [童子軍廟.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%A5%E5%AD%90%E8%BB%8D%E5%BB%9F.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 竹田義民亭 | [竹田義民亭 (3)正面.jpg](https://commons.wikimedia.org/wiki/File:%E7%AB%B9%E7%94%B0%E7%BE%A9%E6%B0%91%E4%BA%AD_%283%29%E6%AD%A3%E9%9D%A2.jpg) | 雲角 | CC BY-SA 4.0 |
| 鳶山堰水庫 | [Yuan Shan Weir.jpg](https://commons.wikimedia.org/wiki/File:Yuan_Shan_Weir.jpg) | Peellden | CC BY-SA 3.0 |
| 急水溪橋 | [急水溪橋.jpg](https://commons.wikimedia.org/wiki/File:%E6%80%A5%E6%B0%B4%E6%BA%AA%E6%A9%8B.jpg) | Outlookxp | CC BY-SA 4.0 |
| 臺灣糖業博物館 | [Taiwan Sugar Museum 20170825.jpg](https://commons.wikimedia.org/wiki/File:Taiwan_Sugar_Museum_20170825.jpg) | MiNe | CC BY 2.0 |
| 卓溪長老教堂 | [卓溪長老教堂 (4).jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%93%E6%BA%AA%E9%95%B7%E8%80%81%E6%95%99%E5%A0%82_%284%29.jpg) | 舟集 Toadboat | CC BY-SA 4.0 |
| 源興居 | [三芝源興居正面照.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E8%8A%9D%E6%BA%90%E8%88%88%E5%B1%85%E6%AD%A3%E9%9D%A2%E7%85%A7.jpg) | Outlookxp | CC BY 4.0 |
| 火山碧雲寺 | [Biyun Temple.JPG](https://commons.wikimedia.org/wiki/File:Biyun_Temple.JPG) | Iokseng | CC BY-SA 3.0 |
| 太平雲梯 | [太平雲梯 - 26529573198.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%AA%E5%B9%B3%E9%9B%B2%E6%A2%AF_-_26529573198.jpg) | Bevis Chen | CC BY-SA 2.0 |
| 左鎮北極殿 | [左鎮北極殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%B7%A6%E9%8E%AE%E5%8C%97%E6%A5%B5%E6%AE%BF.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 紅葉橋 | [Hong-Ya Bridge04.jpg](https://commons.wikimedia.org/wiki/File:Hong-Ya_Bridge04.jpg) | Eric Deng | CC BY-SA 4.0 |
| 上茄苳顯濟宮 | [上茄苳顯濟宮.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%8A%E8%8C%84%E8%8B%B3%E9%A1%AF%E6%BF%9F%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 五股西雲寺 | [五股西雲寺.jpg](https://commons.wikimedia.org/wiki/File:%E4%BA%94%E8%82%A1%E8%A5%BF%E9%9B%B2%E5%AF%BA.jpg) | Nobutaka67 | CC BY-SA 3.0 |
| 田中鼓山寺 | [田中鼓山寺外觀.jpg](https://commons.wikimedia.org/wiki/File:%E7%94%B0%E4%B8%AD%E9%BC%93%E5%B1%B1%E5%AF%BA%E5%A4%96%E8%A7%80.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 番路隙頂福德廟 | [Fanlu Xiding Fude Temple 02 20251210.jpg](https://commons.wikimedia.org/wiki/File:Fanlu_Xiding_Fude_Temple_02_20251210.jpg) | 阿道 | CC BY-SA 4.0 |
| 林口雷興寺仙公廟 | [Linkou Leixing Temple of Lu Dongbin 02 20260317.jpg](https://commons.wikimedia.org/wiki/File:Linkou_Leixing_Temple_of_Lu_Dongbin_02_20260317.jpg) | 阿道 | CC BY-SA 4.0 |
| 山川琉璃吊橋 | [Shanchuan Glass Suspension Bridge.jpg](https://commons.wikimedia.org/wiki/File:Shanchuan_Glass_Suspension_Bridge.jpg) | StevenK234 | CC BY-SA 4.0 |
| 新武呂溪 | [Sinwulyu River.jpg](https://commons.wikimedia.org/wiki/File:Sinwulyu_River.jpg) | Eric Deng | CC BY-SA 4.0 |
| 台南開元寺 | [臺南開元寺山門.JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E9%96%8B%E5%85%83%E5%AF%BA%E5%B1%B1%E9%96%80.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 雲林故事館 | [虎尾郡役所官邸.JPG](https://commons.wikimedia.org/wiki/File:%E8%99%8E%E5%B0%BE%E9%83%A1%E5%BD%B9%E6%89%80%E5%AE%98%E9%82%B8.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 城山寧城宮 | [城山寧城宮 (1).jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%8E%E5%B1%B1%E5%AF%A7%E5%9F%8E%E5%AE%AE_%281%29.jpg) | 雲角 | CC BY-SA 4.0 |
| 義虎堂 | [義虎堂斜照.jpg](https://commons.wikimedia.org/wiki/File:%E7%BE%A9%E8%99%8E%E5%A0%82%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 九芎湖 | [九芎湖 Jiuqiong Lake - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E4%B9%9D%E8%8A%8E%E6%B9%96_Jiuqiong_Lake_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 𩻸魚堀溪 | [逮魚堀溪 Daiyuku River - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E9%80%AE%E9%AD%9A%E5%A0%80%E6%BA%AA_Daiyuku_River_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 金龍湖 | [金龍湖與白色拱橋20100425.JPG](https://commons.wikimedia.org/wiki/File:%E9%87%91%E9%BE%8D%E6%B9%96%E8%88%87%E7%99%BD%E8%89%B2%E6%8B%B1%E6%A9%8B20100425.JPG) | Nicemanpower | Public domain |
| 鹿谷瑞龍宮 | [鹿谷瑞龍宮.jpg](https://commons.wikimedia.org/wiki/File:%E9%B9%BF%E8%B0%B7%E7%91%9E%E9%BE%8D%E5%AE%AE.jpg) | R26001142 | CC0 |
| 俞大維先生紀念館 | [Yu Da-wei Museum 20110824.jpg](https://commons.wikimedia.org/wiki/File:Yu_Da-wei_Museum_20110824.jpg) | pedist | CC BY 2.0 |
| 海口生活館 | [Haikou Living Museum 20150617.jpg](https://commons.wikimedia.org/wiki/File:Haikou_Living_Museum_20150617.jpg) | User:S099001 | Public domain |
| 白河福安宮 | [白河福安宮.JPG](https://commons.wikimedia.org/wiki/File:%E7%99%BD%E6%B2%B3%E7%A6%8F%E5%AE%89%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 李萬居故居 | [李萬居故居.jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%8E%E8%90%AC%E5%B1%85%E6%95%85%E5%B1%85.jpg) | Outlookxp | CC BY-SA 4.0 |
| 內社川鐵橋 | [Old Mountain Railway Taiwan-Li-yu Dam-bridge-P1020667.JPG](https://commons.wikimedia.org/wiki/File:Old_Mountain_Railway_Taiwan-Li-yu_Dam-bridge-P1020667.JPG) | Ellery | CC BY-SA 2.5 |
| 塭仔漁港 | [塭仔漁港.jpg](https://commons.wikimedia.org/wiki/File:%E5%A1%AD%E4%BB%94%E6%BC%81%E6%B8%AF.jpg) | Yuriy kosygin | CC BY-SA 4.0 |
| 沙坑龍家百年荔枝 | [橫山鄉沙坑龍家百年荔枝.jpg](https://commons.wikimedia.org/wiki/File:%E6%A9%AB%E5%B1%B1%E9%84%89%E6%B2%99%E5%9D%91%E9%BE%8D%E5%AE%B6%E7%99%BE%E5%B9%B4%E8%8D%94%E6%9E%9D.jpg) | Outlookxp | CC BY 4.0 |
| 湖下三間樓仔 | [湖下三間樓仔.jpg](https://commons.wikimedia.org/wiki/File:%E6%B9%96%E4%B8%8B%E4%B8%89%E9%96%93%E6%A8%93%E4%BB%94.jpg) | jeff~ | CC BY 2.0 |
| 將軍崙溫磘宮 | [溫磘宮.JPG](https://commons.wikimedia.org/wiki/File:%E6%BA%AB%E7%A3%98%E5%AE%AE.JPG) | Hclee | CC BY-SA 4.0 |
| 東門橋 | [台中東門橋03.JPG](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E4%B8%AD%E6%9D%B1%E9%96%80%E6%A9%8B03.JPG) | User:Josephjong； | Public domain |
| 苦瓜寮朝天宮 | [苦瓜寮朝天宮.jpg](https://commons.wikimedia.org/wiki/File:%E8%8B%A6%E7%93%9C%E5%AF%AE%E6%9C%9D%E5%A4%A9%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 旗山聖若瑟天主堂 | [旗山聖若瑟教堂.JPG](https://commons.wikimedia.org/wiki/File:%E6%97%97%E5%B1%B1%E8%81%96%E8%8B%A5%E7%91%9F%E6%95%99%E5%A0%82.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 三崁福興宮 | [三崁福興宮 20260822.jpg](https://commons.wikimedia.org/wiki/File:%E4%B8%89%E5%B4%81%E7%A6%8F%E8%88%88%E5%AE%AE_20260822.jpg) | S8321414 | CC BY-SA 4.0 |
| 新埔林氏家廟 | [新埔林氏家廟外觀.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%9F%94%E6%9E%97%E6%B0%8F%E5%AE%B6%E5%BB%9F%E5%A4%96%E8%A7%80.jpg) | Rick888chen | CC BY-SA 4.0 |
| 中和慈雲寺 | [Zhonghe Ciyun Temple 20250601.jpg](https://commons.wikimedia.org/wiki/File:Zhonghe_Ciyun_Temple_20250601.jpg) | 阿道 | CC BY-SA 4.0 |
| 藺草文化館 | [藺草文化館 Rush Grass Culture Center - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E8%97%BA%E8%8D%89%E6%96%87%E5%8C%96%E9%A4%A8_Rush_Grass_Culture_Center_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 嘉南大圳支線 | [DJI 0021.JPG](https://commons.wikimedia.org/wiki/File:DJI_0021.JPG) | Winterday1 | CC BY-SA 4.0 |
| 新厝仔參天府 | [新厝仔參天府外觀 20250705.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%8E%9D%E4%BB%94%E5%8F%83%E5%A4%A9%E5%BA%9C%E5%A4%96%E8%A7%80_20250705.jpg) | S8321414 | CC BY-SA 4.0 |
| 臺灣客家文化館 | [Miaoli Park, Hakka Affairs Council, Executive Yuan (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Miaoli_Park%2C_Hakka_Affairs_Council%2C_Executive_Yuan_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 3.0 |
| 內門南海紫竹寺 | [內門南海紫竹寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%A7%E9%96%80%E5%8D%97%E6%B5%B7%E7%B4%AB%E7%AB%B9%E5%AF%BA.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 吳沙故居 | [吳沙故居 Former Residence of Wusha - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%90%B3%E6%B2%99%E6%95%85%E5%B1%85_Former_Residence_of_Wusha_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 北湖呂山 | [型柴聯車 枋寮鐵路橋樑 (29151328332).jpg](https://commons.wikimedia.org/wiki/File:%E5%9E%8B%E6%9F%B4%E8%81%AF%E8%BB%8A_%E6%9E%8B%E5%AF%AE%E9%90%B5%E8%B7%AF%E6%A9%8B%E6%A8%91_%2829151328332%29.jpg) | billy1125 from Hualien, Taiwan | CC BY 2.0 |
| 火山橋 | [火山橋.jpg](https://commons.wikimedia.org/wiki/File:%E7%81%AB%E5%B1%B1%E6%A9%8B.jpg) | Matt8830 | CC BY-SA 4.0 |
| 南廠水門宮 | [南廠水門宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%8D%97%E5%BB%A0%E6%B0%B4%E9%96%80%E5%AE%AE.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 大安廟 | [冬山大安廟 17.jpg](https://commons.wikimedia.org/wiki/File:%E5%86%AC%E5%B1%B1%E5%A4%A7%E5%AE%89%E5%BB%9F_17.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 大眾爺廟 | [大眾爺廟 06.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E7%9C%BE%E7%88%BA%E5%BB%9F_06.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 北斗大橋組壽安宮 | [北斗大橋組壽安宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E6%96%97%E5%A4%A7%E6%A9%8B%E7%B5%84%E5%A3%BD%E5%AE%89%E5%AE%AE.jpg) | Outlookxp | CC BY-SA 4.0 |
| 褒忠福安宮 | [福安宮02.jpg](https://commons.wikimedia.org/wiki/File:%E7%A6%8F%E5%AE%89%E5%AE%AE02.jpg) | 林博仁 | CC BY-SA 4.0 |
| 新庄仔奉祈宮 | [雲林縣土庫鎮奉祈宮 01.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%B2%E6%9E%97%E7%B8%A3%E5%9C%9F%E5%BA%AB%E9%8E%AE%E5%A5%89%E7%A5%88%E5%AE%AE_01.jpg) | Wdw02008 | CC BY-SA 4.0 |
| 八連溪 | [Ba Lian River 八連溪 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Ba_Lian_River_%E5%85%AB%E9%80%A3%E6%BA%AA_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 文聖堂 | [灣裡文聖堂 02.jpg](https://commons.wikimedia.org/wiki/File:%E7%81%A3%E8%A3%A1%E6%96%87%E8%81%96%E5%A0%82_02.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 麻豆護濟宮 | [麻豆護濟宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%BA%BB%E8%B1%86%E8%AD%B7%E6%BF%9F%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 喜樹萬皇宮 | [臺南喜樹萬皇宮.JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E5%96%9C%E6%A8%B9%E8%90%AC%E7%9A%87%E5%AE%AE.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 暖暖雙生土地公廟 | [暖暖雙生土地公廟斜照.jpg](https://commons.wikimedia.org/wiki/File:%E6%9A%96%E6%9A%96%E9%9B%99%E7%94%9F%E5%9C%9F%E5%9C%B0%E5%85%AC%E5%BB%9F%E6%96%9C%E7%85%A7.jpg) | Outlookxp | CC BY-SA 4.0 |
| 寶山第二水壩 | [Baoshan II Reservoir.jpg](https://commons.wikimedia.org/wiki/File:Baoshan_II_Reservoir.jpg) | Peellden | CC BY-SA 3.0 |
| 范朝燈故居 | [范朝燈故居高平堂.jpg](https://commons.wikimedia.org/wiki/File:%E8%8C%83%E6%9C%9D%E7%87%88%E6%95%85%E5%B1%85%E9%AB%98%E5%B9%B3%E5%A0%82.jpg) | Outlookxp | CC BY 4.0 |
| 牛欄河 | [牛欄河 Niulan River - panoramio - lienyuan lee (1).jpg](https://commons.wikimedia.org/wiki/File:%E7%89%9B%E6%AC%84%E6%B2%B3_Niulan_River_-_panoramio_-_lienyuan_lee_%281%29.jpg) | lienyuan lee | CC BY 3.0 |
| 新屋范姜祖堂 | [新屋范姜祖堂.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%B0%E5%B1%8B%E8%8C%83%E5%A7%9C%E7%A5%96%E5%A0%82.jpg) | Honmingjun | CC BY-SA 3.0 |
| 龍井新東萬善祠 | [龍井新東萬善祠.jpg](https://commons.wikimedia.org/wiki/File:%E9%BE%8D%E4%BA%95%E6%96%B0%E6%9D%B1%E8%90%AC%E5%96%84%E7%A5%A0.jpg) | 舟集 Boattoad | CC BY-SA 4.0 |
| 永康公園 | [永康公園01.JPG](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E5%BA%B7%E5%85%AC%E5%9C%9201.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 坪林尾橋 | [坪林尾橋1.jpg](https://commons.wikimedia.org/wiki/File:%E5%9D%AA%E6%9E%97%E5%B0%BE%E6%A9%8B1.jpg) | Outlookxp | CC BY-SA 4.0 |
| 蓮峰寺 | [大崗山蓮峰寺.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%B4%97%E5%B1%B1%E8%93%AE%E5%B3%B0%E5%AF%BA.jpg) | DAN DAN 66 | CC BY-SA 4.0 |
| 長光天主堂 | [2023 ChangGuang Catholic Church A.jpg](https://commons.wikimedia.org/wiki/File:2023_ChangGuang_Catholic_Church_A.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 新屋葉芳題老屋 | [2023 YeFangTi Family Abode j2.jpg](https://commons.wikimedia.org/wiki/File:2023_YeFangTi_Family_Abode_j2.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 坪林茶業博物館 | [坪林茶業博物館一景.jpg](https://commons.wikimedia.org/wiki/File:%E5%9D%AA%E6%9E%97%E8%8C%B6%E6%A5%AD%E5%8D%9A%E7%89%A9%E9%A4%A8%E4%B8%80%E6%99%AF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 木瓜溪橋 | [台鐵花東線鐵路木瓜溪橋 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E9%90%B5%E8%8A%B1%E6%9D%B1%E7%B7%9A%E9%90%B5%E8%B7%AF%E6%9C%A8%E7%93%9C%E6%BA%AA%E6%A9%8B_-_panoramio.jpg) | MickeyDisney | CC BY-SA 3.0 |
| 永鎮海濱公園 | [永鎮海濱公園 Yongzhen Waterfront Park - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E6%B0%B8%E9%8E%AE%E6%B5%B7%E6%BF%B1%E5%85%AC%E5%9C%92_Yongzhen_Waterfront_Park_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 嘉南大圳官田溪渡槽橋 | [嘉南大圳官田溪渡槽橋.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E5%8D%97%E5%A4%A7%E5%9C%B3%E5%AE%98%E7%94%B0%E6%BA%AA%E6%B8%A1%E6%A7%BD%E6%A9%8B.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 屏東縣客家文物館 | [屏東縣客家文物館.jpg](https://commons.wikimedia.org/wiki/File:%E5%B1%8F%E6%9D%B1%E7%B8%A3%E5%AE%A2%E5%AE%B6%E6%96%87%E7%89%A9%E9%A4%A8.jpg) | Outlookxp | CC BY-SA 4.0 |
| 阿里山國家森林遊樂區 | [阿里山森林鐵路.jpg](https://commons.wikimedia.org/wiki/File:%E9%98%BF%E9%87%8C%E5%B1%B1%E6%A3%AE%E6%9E%97%E9%90%B5%E8%B7%AF.jpg) | 邱文強 | CC BY-SA 4.0 |
| 新北市客家文化園區 | [Hakka Museum 客家博物館 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Hakka_Museum_%E5%AE%A2%E5%AE%B6%E5%8D%9A%E7%89%A9%E9%A4%A8_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 海口宮 | [灣裡海口宮 06.jpg](https://commons.wikimedia.org/wiki/File:%E7%81%A3%E8%A3%A1%E6%B5%B7%E5%8F%A3%E5%AE%AE_06.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 鳳林茄苳神木 | [鳳林茄苳神木.jpg](https://commons.wikimedia.org/wiki/File:%E9%B3%B3%E6%9E%97%E8%8C%84%E8%8B%B3%E7%A5%9E%E6%9C%A8.jpg) | Outlookxp | CC BY 4.0 |
| 辛志平校長故居 | [辛志平校長故居 (11).JPG](https://commons.wikimedia.org/wiki/File:%E8%BE%9B%E5%BF%97%E5%B9%B3%E6%A0%A1%E9%95%B7%E6%95%85%E5%B1%85_%2811%29.JPG) | Yeehonge | CC BY-SA 3.0 |
| 青山瀑布 | [Qingshan Waterfall (28677717467).jpg](https://commons.wikimedia.org/wiki/File:Qingshan_Waterfall_%2828677717467%29.jpg) | yc ku from Taipei, Taiwan | CC BY 2.0 |
| 嘉南大圳急水溪渡槽橋 | [急水溪渡槽橋橋面.jpg](https://commons.wikimedia.org/wiki/File:%E6%80%A5%E6%B0%B4%E6%BA%AA%E6%B8%A1%E6%A7%BD%E6%A9%8B%E6%A9%8B%E9%9D%A2.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 後社角集和宮 | [集和宮5.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%86%E5%92%8C%E5%AE%AE5.jpg) | Selselsalt | CC BY-SA 4.0 |
| 下營北極殿玄天上帝廟 | [下營北極殿.JPG](https://commons.wikimedia.org/wiki/File:%E4%B8%8B%E7%87%9F%E5%8C%97%E6%A5%B5%E6%AE%BF.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 佳冬鄉張家商樓 | [佳冬張阿丁宅.jpg](https://commons.wikimedia.org/wiki/File:%E4%BD%B3%E5%86%AC%E5%BC%B5%E9%98%BF%E4%B8%81%E5%AE%85.jpg) | Outlookxp | CC BY 4.0 |
| 前金萬興宮 | [高雄市前金區萬興宮.JPG](https://commons.wikimedia.org/wiki/File:%E9%AB%98%E9%9B%84%E5%B8%82%E5%89%8D%E9%87%91%E5%8D%80%E8%90%AC%E8%88%88%E5%AE%AE.JPG) | Craneur | CC BY-SA 4.0 |
| 臺南文化中心 | [臺南市立文化中心演藝廳外觀.JPG](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E5%B8%82%E7%AB%8B%E6%96%87%E5%8C%96%E4%B8%AD%E5%BF%83%E6%BC%94%E8%97%9D%E5%BB%B3%E5%A4%96%E8%A7%80.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 員林廣寧宮 | [廣寧宮.JPG](https://commons.wikimedia.org/wiki/File:%E5%BB%A3%E5%AF%A7%E5%AE%AE.JPG) | Ianbu | CC BY-SA 3.0 |
| 斗六行啟記念館 | [行啟紀念館 11.JPG](https://commons.wikimedia.org/wiki/File:%E8%A1%8C%E5%95%9F%E7%B4%80%E5%BF%B5%E9%A4%A8_11.JPG) | 戴翊峰 | CC BY-SA 3.0 |
| 雲旭樓 | [雲旭樓前側.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%B2%E6%97%AD%E6%A8%93%E5%89%8D%E5%81%B4.jpg) | Outlookxp | CC BY 4.0 |
| 麻豆代天府 | [麻豆代天府 Madou Daitian Temple entrance.jpg](https://commons.wikimedia.org/wiki/File:%E9%BA%BB%E8%B1%86%E4%BB%A3%E5%A4%A9%E5%BA%9C_Madou_Daitian_Temple_entrance.jpg) | Craigbossley | CC BY-SA 4.0 |
| 二崙運動公園 | [Erlun Sport Park, Yunlin County (Taiwan).jpg](https://commons.wikimedia.org/wiki/File:Erlun_Sport_Park%2C_Yunlin_County_%28Taiwan%29.jpg) | Mk2010 | CC BY-SA 4.0 |
| 集慶宮 | [集慶宮 01.jpg](https://commons.wikimedia.org/wiki/File:%E9%9B%86%E6%85%B6%E5%AE%AE_01.jpg) | Allenwang6212a | CC BY-SA 4.0 |
| 光復橋 | [Guangfu Bridge.JPG](https://commons.wikimedia.org/wiki/File:Guangfu_Bridge.JPG) | David 75610 | CC BY-SA 3.0 |
| 寶來溪 | [2023 Baolai Niii.jpg](https://commons.wikimedia.org/wiki/File:2023_Baolai_Niii.jpg) | Taiwankengo | CC BY 4.0 |
| 大佛禪院 | [基隆中正公園大佛禪院.jpg](https://commons.wikimedia.org/wiki/File:%E5%9F%BA%E9%9A%86%E4%B8%AD%E6%AD%A3%E5%85%AC%E5%9C%92%E5%A4%A7%E4%BD%9B%E7%A6%AA%E9%99%A2.jpg) | 阿道 | CC BY-SA 4.0 |
| 臺北市忠烈祠 | [Taipei City Martyrs' Shrine 01 20250910.jpg](https://commons.wikimedia.org/wiki/File:Taipei_City_Martyrs%27_Shrine_01_20250910.jpg) | 阿道 | CC BY-SA 4.0 |
| 坤協盛 | [坤協盛商店.jpg](https://commons.wikimedia.org/wiki/File:%E5%9D%A4%E5%8D%94%E7%9B%9B%E5%95%86%E5%BA%97.jpg) | Outlookxp | CC BY 4.0 |
| 嘉義慈濟宮 | [嘉義慈濟宮三川殿.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E6%85%88%E6%BF%9F%E5%AE%AE%E4%B8%89%E5%B7%9D%E6%AE%BF.jpg) | Outlookxp | CC BY-SA 4.0 |
| 元長瓦磘庄集會所 | [元長瓦磘庄集會所.jpg](https://commons.wikimedia.org/wiki/File:%E5%85%83%E9%95%B7%E7%93%A6%E7%A3%98%E5%BA%84%E9%9B%86%E6%9C%83%E6%89%80.jpg) | Outlookxp | CC BY 4.0 |
| 萬年峽谷 | [Turquoise colored water of the Shimankeng River as it flows through Wannian Canyon.jpg](https://commons.wikimedia.org/wiki/File:Turquoise_colored_water_of_the_Shimankeng_River_as_it_flows_through_Wannian_Canyon.jpg) | 禮名畫的生活旅遊日記 FB | CC0 |
| 尖山埤水庫 | [尖山埤神仙島 Fairy Island in Jianshanpi lake - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%96%E5%B1%B1%E5%9F%A4%E7%A5%9E%E4%BB%99%E5%B3%B6_Fairy_Island_in_Jianshanpi_lake_-_panoramio.jpg) | lienyuan lee | CC BY 3.0 |
| 小紫澳水庫 | [小紫澳水库 - Xiaozi'ao Reservoir - 2016.04 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E5%B0%8F%E7%B4%AB%E6%BE%B3%E6%B0%B4%E5%BA%93_-_Xiaozi%27ao_Reservoir_-_2016.04_-_panoramio.jpg) | Chen Huang | CC BY 3.0 |
| 東勢客家文化園區 | [Dongshih Hakka Culture Area.JPG](https://commons.wikimedia.org/wiki/File:Dongshih_Hakka_Culture_Area.JPG) | No machine-readable author provided. Ludahai | CC BY-SA 3.0 |
| 梅嶺美術館 | [Mei-Ling Fine Arts Museum 20180603.jpg](https://commons.wikimedia.org/wiki/File:Mei-Ling_Fine_Arts_Museum_20180603.jpg) | 蔡宗訓(Guess Tsai) | CC BY-SA 2.0 |
| 國立臺灣工藝研究發展中心 | [地方工藝館.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%B0%E6%96%B9%E5%B7%A5%E8%97%9D%E9%A4%A8.jpg) | Fcuk1203 | CC BY-SA 3.0 |
| 高雄市文武聖殿 | [文武聖殿廟貌.jpg](https://commons.wikimedia.org/wiki/File:%E6%96%87%E6%AD%A6%E8%81%96%E6%AE%BF%E5%BB%9F%E8%B2%8C.jpg) | Sean Chiu | CC BY-SA 4.0 |
| 三坪祖師廟 | [2023 Sanping Zushi Temple i.jpg](https://commons.wikimedia.org/wiki/File:2023_Sanping_Zushi_Temple_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 保西代天府 | [保西代天府.jpg](https://commons.wikimedia.org/wiki/File:%E4%BF%9D%E8%A5%BF%E4%BB%A3%E5%A4%A9%E5%BA%9C.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 林園港埔黃家古厝 | [林園港埔黃家(江夏派)古厝.jpg](https://commons.wikimedia.org/wiki/File:%E6%9E%97%E5%9C%92%E6%B8%AF%E5%9F%94%E9%BB%83%E5%AE%B6%28%E6%B1%9F%E5%A4%8F%E6%B4%BE%29%E5%8F%A4%E5%8E%9D.jpg) | Outlookxp | CC BY-SA 4.0 |
| 苑港漁港 | [2022 YuanGang Fishing Port N1.jpg](https://commons.wikimedia.org/wiki/File:2022_YuanGang_Fishing_Port_N1.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 臺南西來庵 | [臺南西來庵.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E5%8D%97%E8%A5%BF%E4%BE%86%E5%BA%B5.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 北港義民廟 | [北港義民廟.JPG](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E6%B8%AF%E7%BE%A9%E6%B0%91%E5%BB%9F.JPG) | Pbdragonwang | CC BY-SA 3.0 |
| 龍隱寺 | [Chukou Longyin Temple front view 20110304.jpg](https://commons.wikimedia.org/wiki/File:Chukou_Longyin_Temple_front_view_20110304.jpg) | Bernard Gagnon | CC BY-SA 3.0 |
| 北仔店清水宮 | [QingShui Zushih Temple D7865.jpg](https://commons.wikimedia.org/wiki/File:QingShui_Zushih_Temple_D7865.jpg) | A16898 | CC BY-SA 3.0 |
| 紅葉溪橋 | [紅葉溪橋 (10135881825).jpg](https://commons.wikimedia.org/wiki/File:%E7%B4%85%E8%91%89%E6%BA%AA%E6%A9%8B_%2810135881825%29.jpg) | billy1125 from Taiwan | CC BY 2.0 |
| 田頭水文史館 | [Old building in Tianzhong nicole0711.jpg](https://commons.wikimedia.org/wiki/File:Old_building_in_Tianzhong_nicole0711.jpg) | Nicole0711 | CC BY-SA 4.0 |
| 邦腹溪 | [2023 Bangfu Creek D1.jpg](https://commons.wikimedia.org/wiki/File:2023_Bangfu_Creek_D1.jpg) | Taiwankengo | CC BY 4.0 |
| 明濟宮 | [大埤後庄明濟宮.jpg](https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%9F%A4%E5%BE%8C%E5%BA%84%E6%98%8E%E6%BF%9F%E5%AE%AE.jpg) | P81814 | CC0 |
| 仁愛公園 | [俯視永和市仁愛公園20100214.JPG](https://commons.wikimedia.org/wiki/File:%E4%BF%AF%E8%A6%96%E6%B0%B8%E5%92%8C%E5%B8%82%E4%BB%81%E6%84%9B%E5%85%AC%E5%9C%9220100214.JPG) | Nicemanpower | Public domain |
| 鶯歌成發居 | [鶯歌成發居（2）.jpg](https://commons.wikimedia.org/wiki/File:%E9%B6%AF%E6%AD%8C%E6%88%90%E7%99%BC%E5%B1%85%EF%BC%882%EF%BC%89.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| 新城天主堂 | [2023 Xincheng Catholic Church i.jpg](https://commons.wikimedia.org/wiki/File:2023_Xincheng_Catholic_Church_i.jpg) | Taiwankengo | CC BY-SA 4.0 |
| 蘇俊雄故居 | [蘇俊雄故居.jpg](https://commons.wikimedia.org/wiki/File:%E8%98%87%E4%BF%8A%E9%9B%84%E6%95%85%E5%B1%85.jpg) | Pbdragonwang | CC BY-SA 4.0 |
| 金廣福公館 | [北埔金廣福公館.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E5%9F%94%E9%87%91%E5%BB%A3%E7%A6%8F%E5%85%AC%E9%A4%A8.jpg) | Yuriy kosygin | CC BY-SA 3.0 |
