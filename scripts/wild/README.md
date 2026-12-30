# 真實生態素材怎麼做出來的

這些是產生 `wild/` 的步驟，平常不用跑；要加新的動物時照這裡做。路徑寫的是當時的工作資料夾 `/home/claude/eco`，換地方請自行調整。

原則：**只用真的**。不畫、不用 AI 產生、不用臺灣沒有紀錄的物種；每個檔案都要有作者、授權、原始網址。

| 步驟 | 檔案 | 做什麼 |
|---|---|---|
| 影片 | `flget.py`、`obget.py` | 下載授權可再利用的原片（Flickr：LiCheng Shih CC BY 2.0、Alex M Shepherd CC0；openbeelden：Stichting Natuurbeelden CC BY-SA 3.0 NL） |
| 影片 | `clips.json`、`clip.py` | 每種動物一段 5–9 秒：自動跟著主角裁成直式，尾巴融回開頭，輸出 `f/<key>.mp4/.webp/-s.webp` |
| 飛鳥 | `cutseq.py`、`cut_egret.py`、`seg.py`、`egfix2.py`、`atlas.py` | 逐格去背（ISNet＋pymatting），對齊後排成一張圖，輸出 `a/*.webp` 和 `a/meta.json`（每格幾公尺寬、每秒幾格） |
| 叫聲 | `calls.py`、`mkcalls.py` | 從 iNaturalist 挑研究等級的野外錄音，用 BirdNET v2.4 核對物種，聽到人聲就退回，裁切並正規化音量 |
| 時刻 | `hist.py` | 全臺紀錄的 24 小時與 12 個月分布 |
| 彙整 | `live.json`、`mkindex.py` | 產生 `index.json` 和 `CREDITS.md` |

App 只收錄可再利用的授權（CC0、CC BY、CC BY-SA、CC BY-NC、CC BY-NC-SA），其中 iNaturalist 的照片多半是「非商業」。**如果 App 以後要收費或放廣告，要先把 `v4/wild.js` 的 `FREE` 改成不含 `nc`，並檢查 `wild/CREDITS.md`。**
