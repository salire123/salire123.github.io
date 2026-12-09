# 個人網站與 Markdown 技術網誌啟用說明

歡迎來到我的技術筆記與網誌空間！這個網誌採用純靜態架構，直接部署在 **GitHub Pages** 上，並原生支援**繁體中文**與**英文**雙語文章切換。

![Blog Architecture](img/structure.svg)

## 目錄結構規範

每一篇文章都有獨立的資料夾，集中管理文字與圖片，方便維護：

```text
blog/
├── posts.json                 # 文章索引清單
└── {title}/                   # 每篇文章的資料夾（slug）
    ├── zh.md                  # 繁體中文內文
    ├── en.md                  # 英文內文
    └── img/                   # 該文章專屬圖片資料夾
        └── diagram.png
```

## 如何新增一篇文章？

1. 在 `blog/` 下建立新資料夾，例如 `blog/azure-monitoring-guide/`。
2. 放入 `zh.md` 與 `en.md`，圖片統一放入 `blog/azure-monitoring-guide/img/`。
3. 在 Markdown 內直接用相對路徑引用圖片，系統會自動解析正確路徑：

```markdown
![監控架構圖](img/architecture.png)
```

4. 在 `blog/posts.json` 最上方加入一筆文章索引並推送到 GitHub，網站就會自動顯示新文章！

> 提示：閱讀文章時點選右上角的 **繁中 / EN** 切換按鈕，會即時重新載入對應語言的 `.md` 檔案。
