# Li Chun Ming (Simon) — GitHub Pages Portfolio (`salire123.github.io`)

個人履歷與作品集網站，支援 **繁體中文 (Traditional Chinese)** 與 **English** 即時切換，視覺風格參考《明日方舟：終末地》官網（Arknights: Endfield）工業科幻戰術介面設計。

## 特色功能
- **雙語即時切換（繁中 / EN）**：支援網址參數（`?lang=zh` / `?lang=en`）與瀏覽器記憶設定。
- **Endfield 戰術工業風格**：高對比黑／白／亮黃（`#FFFA00`）視覺語言、互動粒子拓撲畫布、切角按鈕與右側章節進度軌。
- **互動工作經歷檔案（Mission Log）**：分頁切換檢視 SDS-TechGlobal Limited 與 The Hebe Haven Yacht Club 實戰經歷。
- **GitHub 即時數據同步**：自動透過 GitHub Public API 同步公開專案數與 Star 數（離線時自動回退至內建快照）。
- **零建置純靜態架構**：無需 Node/Webpack，直接推送至 GitHub Pages 即可上線。

## 檔案結構
```text
├── index.html      # 主頁面結構
├── css/style.css   # Endfield 風格樣式與響應式設計
├── js/i18n.js      # 繁體中文 / 英文雙語內容與履歷資料
└── js/main.js      # 互動邏輯、畫布動畫與 GitHub API 同步
```

## 自訂與部署
1. **更換個人大頭照**：將證件照或個人照放入 `assets/avatar.jpg`，再將 `index.html` 內 `#operator-avatar` 的 `src` 改為 `assets/avatar.jpg`。
2. **補充中文姓名**：可於 `js/i18n.js` 的 `zh-Hant` 區塊內修改 `nameMain` 或 `title`。
3. **部署到 GitHub Pages**：
   ```bash
   git add .
   git commit -m "Build Endfield-inspired bilingual GitHub Pages portfolio"
   git push -u origin main
   ```
   推送後前往 GitHub Repository 的 **Settings → Pages**，確認 Source 為 `Deploy from a branch` (`main` / `/ (root)`)，約 1–2 分鐘後即可透過 `https://salire123.github.io` 存取。
