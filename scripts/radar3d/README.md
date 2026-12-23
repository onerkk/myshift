# 立體雷達頁的地圖素材

在這個資料夾執行（需要 Python：numpy、Pillow、opencv-python、shapely；gcc；網路）：

1. `npm pack taiwan-atlas@2021.9.20`，解到 `ta/package/`（行政區界，MIT，資料來自內政部）
2. `gcc -O3 -march=native -ffast-math shade.c -o shade -lm -lpthread`
3. `python3 dl.py && python3 dl2.py && python3 stitch.py`：下載高程（Tilezen Terrarium）、NASA Blue Marble、Black Marble
4. `python3 bake.py && python3 hi.py && python3 pack.py`：烘焙陰影地形 → `images/radar3d/*.webp`
5. `python3 vec.py`：縣市鄉鎮界與名稱 → `images/radar3d/taiwan.json`

`record.py` 錄下當下的真實雷達與衛星，供 `scripts/preview/radar-shot.py` 重播截圖；`backtest.cjs` 用真實雷達檢驗推估是否比「雨區不動」準。
下載與中間檔都不進版控。
