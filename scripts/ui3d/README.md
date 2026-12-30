# 圖示製作（v478）
60 個圖示加上四個會轉的班別圖。全部是真的：照片、掃描的物件，或照實物尺寸和材質做的模型，在同一組攝影棚燈光下算出來。

工作資料夾用環境變數 `OBJ` 指定（素材約 400 MB，不放進 repo），`REPO` 是專案根目錄。需要 `bpy`（Blender 5.3 的 Python 模組）、Pillow、numpy、opencv。

1. 素材：`get.py` 抓 Poly Haven 模型；ambientCG 材質放 `tex/`、Poly Haven HDRI 放 `hdri/`、天空全景放 `sky/`；Sketchfab 模型（CC BY，清單在 `images/ui3d/ATTRIBUTION.md`）放 `ov/glb/`；NASA 的太陽、月面圖、颱風照片放在根目錄與 `ty/`。
2. `cloud.py` 從天空照片剪出雲。
3. `OUT=final/ PX=384 SPP=64 python objects.py|objects2.py|objects3.py 名稱…` 算物件（每個約 5～10 秒）。
4. `weather.py` 用照片組合太陽、月亮、雲雨雷雪、颱風。
5. `pack.py` 排成 `atlas.webp`（每格 256 px，10 欄，順序＝`v4/icons3d.js` 的 `NAMES`）；`spins.py`＋`sunpos.py`＋`spinpack.py` 做四個轉盤（32 格，−40～+40 度）。
6. 換了圖要把 `v4/icons3d.js` 的 `V` 和各 CSS 裡 `images/ui3d/*.webp?v=` 一起改（`tests/roster-board.test.cjs` 會檢查一致）。
