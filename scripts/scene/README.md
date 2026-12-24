# 在地實景的製作腳本

這些腳本在雲端工作區執行，不會被網站載入；路徑（`/home/claude/pano`）與模型檔要自己準備。

1. Wikidata 查臺灣景點 → `c4.json`（名稱、座標、代表照片、知名度）。
2. `wm.py`：有禮貌地下載維基縮圖（表明身分、單一連線、遵守 Retry-After）。
3. `clip.py`＋`net.py`：評估照片像不像景點照、有沒有天空、是不是夜景或室內。
4. `select_.py` → `csheet.py`（聯絡表，人工挑）→ `pick.py`（名氣＋照片品質排序、分類）。
5. `bake.py`：Depth Anything V2 Small（Apache-2.0）做視差、skyseg（MIT）＋色彩摳圖做天空遮罩。
6. `build.py`：產生 `images/scene/index.json`、`m/*.webp`、`ATTRIBUTION.md`。
7. `qa.py`：把每張換上新天空，依可疑程度排序，再人工看過一次。

加景點：把照片與座標加進清單後重跑 5～7，再執行 `node --test tests/vista.test.cjs`（檢查遮罩、作者、授權、檔案位址）與 `node scripts/update-shell.cjs`。
