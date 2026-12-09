# 第一篇測試網誌：Markdown 與圖片載入測試

歡迎來到 **salire.stream/blog**！這是我的第一篇測試文章，用來驗證繁體中文與英文切換、Markdown 語法渲染，以及 `./blog/test-first-blog/img/` 圖片載入是否全部正常。

![Test First Blog Banner](img/test-banner.svg)

## 功能驗證清單

- **雙語切換**：點選右上角 `繁中 / EN`，文章會即時在 `zh.md` 與 `en.md` 之間切換。
- **獨立圖片資料夾**：上方的圖片存放在 `./blog/test-first-blog/img/test-banner.svg`，文章內只需寫 `![說明](img/test-banner.svg)`。
- **程式碼區塊**：支援語法標記與橫向捲動。

```bash
# 本地驗證或推送新文章
git add blog/
git commit -m "Publish new blog post"
git push origin main
```

## 表格排版測試

| 項目 | 路徑範例 | 狀態 |
| :--- | :--- | :--- |
| 主頁 | `https://salire.stream/` | 正常運作 |
| 技術網誌 | `https://salire.stream/blog` | 正常運作 |
| 網頁工具箱 | `https://salire.stream/tools` | 正常運作 |

> 之後新增文章時，只需複製這個 `test-first-blog` 資料夾改名，修改 `zh.md`、`en.md` 與 `img/`，並在 `blog/posts.json` 新增一筆紀錄即可！
