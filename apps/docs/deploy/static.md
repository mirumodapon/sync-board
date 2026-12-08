# 純前端版本（build:static）

不需要伺服器的版本：只有**單機模式**（在同一台裝置上操作與顯示），可以放在任何靜態網站主機，例如 GitHub Pages、Cloudflare Pages、Netlify 或 NAS 的網頁伺服器。

```bash
pnpm install
pnpm build:static   # 輸出到 dist-static/
```

把 `dist-static/` 的內容上傳到主機即可。

## 與完整版的差異

| 功能                         | 完整版（`pnpm build`） | 純前端（`pnpm build:static`） |
| ---------------------------- | ---------------------- | ----------------------------- |
| 單機模式、在看板上滑動與點擊 | ✓                      | ✓                             |
| 多個視窗（顯示視窗）同步     | ✓                      | ✓（同一個瀏覽器）             |
| 安裝成 App、離線使用         | ✓                      | ✓                             |
| 線上房間、手機遙控其他裝置   | ✓                      | ✗                             |
| 加入房間、配對顯示器         | ✓                      | ✗                             |

首頁會直接建立單機看板，「更多」中只剩「我的看板」與說明文件。

## 部署注意事項

- 預設放在網站的**根目錄**（`https://example.com/`）。要放在子路徑時，建置時以 `SB_BASE` 指定，例如 `SB_BASE=/sync-board/ pnpm build:static`，再把 `dist-static/` 的內容放到 `https://example.com/sync-board/`。
- 使用 HTTPS（大多數靜態主機預設即是），才能安裝成 App 並離線使用，詳見[區網與 HTTPS](/deploy/lan)。
- 不需要任何重寫規則（rewrite）：所有頁面都使用 `#/…` 網址。

## GitHub Pages

專案附有 `.github/workflows/pages.yml`：推送到 `main`（或在 Actions 手動執行）時會檢查、執行測試、以 `build:static` 建置並發布到 GitHub Pages。

第一次使用前，在 GitHub 儲存庫的 **Settings → Pages → Build and deployment** 把 **Source** 設為 **GitHub Actions**。

網址的子路徑會自動處理：專案網站（`https://使用者.github.io/儲存庫/`）會以 `/儲存庫/` 建置；使用者網站或自訂網域則放在根目錄。
