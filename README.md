# Li Chun Ming (Simon) — GitHub Pages Portfolio (`salire123.github.io`)

個人履歷、Markdown 雙語技術網誌與 WebApp 工具箱網站，支援 **繁體中文 (Traditional Chinese)** 與 **English** 即時切換，視覺風格參考《明日方舟：終末地》（Arknights: Endfield）官網。

網站網址：https://salire.stream/

## 目錄結構
```text
├── index.html                      # 主頁面結構
├── css/style.css                   # Endfield 風格樣式與響應式設計
├── js/
│   ├── i18n.js                     # 繁體中文 / 英文雙語內容
│   ├── markdown.js                 # 輕量級 Markdown 渲染器（自動解析 ./img/ 路徑）
│   └── main.js                     # 互動引擎、網誌閱讀器與 GitHub API 同步
├── blog/
│   ├── posts.json                  # 網誌文章索引清單
│   └── {title}/                    # 每篇文章獨立資料夾
│       ├── zh.md                   # 繁體中文內文
│       ├── en.md                   # 英文內文
│       └── img/                    # 該文章專屬圖片資料夾
└── tools/
    ├── tools.json                  # WebApp 工具箱清單
    └── log-viewer/                 # 範例工具：純本地 Log 檔案檢視器
        └── index.html
```

## 如何新增 Markdown 網誌文章
1. 在 `blog/` 下建立文章資料夾，例如：`blog/my-new-post/`。
2. 於資料夾內放入：
   - `zh.md`（繁體中文）
   - `en.md`（英文）
   - `img/`（放圖片，在 `.md` 裡直接寫 `![說明](img/pic.png)` 即可自動解析正確路徑）
3. 在 `blog/posts.json` 最上方新增一筆索引：
   ```json
   {
     "slug": "my-new-post",
     "code": "LOG-03",
     "date": "2026-12-10",
     "category": "cloud",
     "tags": ["Azure", "Python"],
     "title": { "zh-Hant": "文章中文標題", "en": "English Title" },
     "summary": { "zh-Hant": "中文摘要...", "en": "English summary..." },
     "files": { "zh-Hant": "zh.md", "en": "en.md" }
   }
   ```

## 如何新增 WebApp 小工具
1. 在 `tools/` 下建立新資料夾與頁面，例如：`tools/my-tool/index.html`。
2. 在 `tools/tools.json` 加入一筆項目（將 `status` 設為 `"ready"` 並填寫 `"url": "tools/my-tool/"`），首頁工具箱就會自動出現啟動按鈕。

## 部署到 GitHub Pages
```bash
git add .
git commit -m "Add Markdown blog and WebApp tools hub"
git push -u origin main
```
