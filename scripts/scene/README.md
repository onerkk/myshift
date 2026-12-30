# 在地實景的製作腳本

這些腳本在雲端工作區執行，不會被網站載入；路徑（`/home/claude/pano`）與模型檔要自己準備。

1. Wikidata 查臺灣景點 → `c4.json`（名稱、座標、代表照片、知名度）。
2. `wm.py`：有禮貌地下載維基縮圖（表明身分、單一連線、遵守 Retry-After）。
3. `clip.py`＋`net.py`：評估照片像不像景點照、有沒有天空、是不是夜景或室內。
4. `select_.py` → `csheet.py`（聯絡表，人工挑）→ `pick.py`（名氣＋照片品質排序、分類）。
5. `bake.py`：Depth Anything V2 Small（Apache-2.0）做視差、skyseg（MIT）＋色彩摳圖做天空遮罩。
6. `build.py`：產生 `images/scene/index.json`、`m/*.webp`、`ATTRIBUTION.md`。
7. `qa.py`：把每張換上新天空，依可疑程度排序，再人工看過一次。

8. `crown.py 照片資料夾`：找出被照片上緣切斷的樹和山坡（人工改判在 `crown-hand.json`），寫進 `index.json` 第 24 欄。
9. `segment.py`（EoMT-L，MIT）→ `water.py`：每張照片哪裡是水、哪裡是鋪面，寫進遮罩圖右下角與 `index.json` 第 20 欄。`water.py` 要從沒寫過的遮罩開始跑，才不會重複壓縮。

加景點：把照片與座標加進清單後重跑 5～9，再執行 `node --test tests/vista.test.cjs`（檢查遮罩、作者、授權、檔案位址）與 `node scripts/update-shell.cjs`。

## 天空（v469）

`sky-match.py` 找出每張舊天空對應的 Poly Haven 原圖與方位；`hdrcrop.c`（`gcc -O2 -o hdrcrop hdrcrop.c`）從 16K HDR 只解出需要的列；`sky-hd.py` 對齊、沿用原本的色調，輸出 2048 與 3072（`-hd`）兩種。`sky-hd.py` 會 `import crop`，執行前把 `sky-crop.py` 複製成 `crop.py`。

`stars.json`：HYG 星表取 4.75 等以上，每顆 6 位元組（赤經、赤緯各 16 位元，星等、色指數各 8 位元），星座連線取自 d3-celestial，中文星名人工對照。位置正確性由 `tests/heaven.test.cjs` 拿 astropy 的結果核對。
