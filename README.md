# Li Chun Ming (Simon) — GitHub Pages Portfolio (`salire123.github.io`)

個人履歷、Markdown 雙語技術網誌與純前端 WebApp 工具箱網站，支援 **繁體中文 (Traditional Chinese)** 與 **English** 即時切換，視覺風格參考《明日方舟：終末地》（Arknights: Endfield）官網，並透過 GitHub Pages 搭配 `CNAME` 部署於自訂網域。

網站網址：https://salire.stream/

## 網站架構與主要功能

- **個人主頁（`/`）**：包含 Hero 動態畫布、個人簡介與經歷、技術棧展示、GitHub 精選專案卡片，以及透過 GitHub API 同步公開儲存庫與 Star 數。
- **技術網誌（`/blog/`）**：純靜態雙語 Markdown 網誌系統，支援分類篩選、關鍵字搜尋、`?post=<slug>` / `#post/<slug>` 連結直達，以及透過 `js/markdown.js` 進行 XSS 安全渲染與 `./img/` 相對圖片路徑解析。
- **實用網頁工具箱（`/tools/`）**：由 `/tools/tools.json` 驅動的純瀏覽器端工具清單，所有資料處理皆於本地瀏覽器執行，不會上傳檔案至伺服器：
  - **TOOL-01 — Log 檔案檢視與篩選工具（`/tools/log-viewer/`）**：支援拖曳載入 `.log` / `.txt`、依 `ERROR` / `WARN` / `INFO` 篩選、關鍵字與 Regex 搜尋及篩選結果匯出。
  - **TOOL-02 — SBC 日誌分析器（`/tools/sbc-log-viewer/`）**：支援 AudioCodes 與 Ribbon SBC Syslog 自動辨識、互動式 SIP 梯形時序圖（Ladder Diagram）、`FLOW + RAW` 分割檢視、SIP / CDR / Events 詳情檢視、多主題切換與繁英雙語介面。
  - **TOOL-03 — 九巴 / 龍運實時到站查詢（`/tools/kmb-eta/`）**：直連香港開放數據 KMB / LWB RESTful API，支援路線與站點搜尋、沿線站序即時倒數、同站多線轉乘 ETA、GPS 附近車站定位、Leaflet 互動路線地圖（Esri 暗黑/街道/淺色與 OpenStreetMap 圖磚）、多主題切換與即時 API JSON 原文檢視。
  - **TOOL-04 — Web Magnet / Torrent 下載與播放器（`/tools/magnet-downloader/`）**：受 `ferrolho/magnet-player` 啟發、由 WebTorrent（WebRTC）驅動的純瀏覽器端 P2P 下載與串流播放工具，支援 Magnet 連結、Info Hash、`.torrent` 檔案或 URL、內嵌媒體預覽、檔案本地下載與自訂 `wss://` Tracker 設定（需 WebRTC 節點或 HTTP Web Seed 支援，檔案不上傳至伺服器）。

## 目錄結構

```text
├── CNAME                               # GitHub Pages 自訂網域設定 (salire.stream)
├── index.html                          # 主頁面 (/)
├── css/
│   └── style.css                       # Endfield 風格樣式與響應式設計
├── js/
│   ├── i18n.js                         # 繁體中文 / 英文雙語資料與介面文案
│   ├── markdown.js                     # XSS 安全 Markdown 渲染器（自動解析 ./img/ 路徑）
│   └── main.js                         # 互動引擎、網誌閱讀器、工具箱載入與 GitHub API 同步
├── blog/
│   ├── index.html                      # 技術網誌頁面 (/blog/)
│   ├── posts.json                      # 網誌文章索引清單
│   ├── test-first-blog/                # LOG-01 範例文章（zh.md, en.md, img/）
│   ├── welcome-endfield-portfolio/     # LOG-02 網誌系統說明（zh.md, en.md, img/）
│   └── ms-teams-sbc-notes/             # LOG-03 Teams & SBC 筆記範本（zh.md, en.md, img/）
└── tools/
    ├── index.html                      # 工具箱頁面 (/tools/)
    ├── tools.json                      # WebApp 工具箱清單
    ├── log-viewer/                     # TOOL-01：純本地 Log 檔案檢視與篩選器
    │   └── index.html
    ├── sbc-log-viewer/                 # TOOL-02：AudioCodes / Ribbon SBC 日誌分析器
    │   ├── index.html
    │   └── src/
    │       ├── app.js
    │       ├── flowView.js
    │       ├── i18n.js
    │       ├── parser.js
    │       ├── rawView.js
    │       └── styles.css
    ├── kmb-eta/                        # TOOL-03：九巴 / 龍運實時到站查詢 (KMB & LWB ETA)
    │   ├── index.html
    │   └── src/
    │       ├── api.js
    │       ├── app.js
    │       ├── i18n.js
    │       ├── jsonView.js
    │       ├── mapView.js
    │       └── styles.css
    └── magnet-downloader/              # TOOL-04：Web Magnet / Torrent 下載與播放器
        ├── index.html
        └── src/
            ├── app.js
            ├── i18n.js
            ├── styles.css
            └── torrent.js
```

## 如何新增 Markdown 網誌文章

1. 在 `blog/` 下建立文章資料夾，例如：`blog/my-new-post/`。
2. 於資料夾內放入：
   - `zh.md`（繁體中文）
   - `en.md`（英文）
   - `img/`（存放圖片，在 `.md` 裡寫 `![說明](img/pic.png)` 或 `./img/pic.png` 即可自動解析為 `/blog/my-new-post/img/pic.png`）
3. 在 `blog/posts.json` 最上方新增一筆索引：
   ```json
   {
     "slug": "my-new-post",
     "code": "LOG-04",
     "date": "2026-12-11",
     "category": "cloud",
     "tags": ["Azure", "Python"],
     "title": {
       "zh-Hant": "文章中文標題",
       "en": "English Title"
     },
     "summary": {
       "zh-Hant": "中文摘要...",
       "en": "English summary..."
     },
     "files": {
       "zh-Hant": "zh.md",
       "en": "en.md"
     }
   }
   ```

## 如何新增 WebApp 小工具

1. 在 `tools/` 下建立新資料夾與頁面，例如：`tools/my-tool/index.html`。
2. 在 `tools/tools.json` 新增或更新項目（將 `status` 設為 `"ready"` 並填寫 `"url": "/tools/my-tool/"`），`/tools/` 工具箱頁面即會自動顯示啟動按鈕。

## 本地預覽與部署

由於網誌與工具箱頁面會透過 `fetch()` 讀取 `/blog/posts.json`、`.md` 文章與 `/tools/tools.json`，建議使用本地靜態伺服器預覽（而非直接以 `file://` 開啟）：

```bash
python3 -m http.server 8080
```

確認修改後推送至 `main` 分支即可透過 GitHub Pages 自動部署：

```bash
git add .
git commit -m "Update site content"
git push origin main
```
