# Monorepo 結構

```
apps/
  server/                 共用後端（express + socket.io，rolldown 打包成單檔）
  index/                  入口頁與控制端（/）
  board-<sport>-<layout>/ 各看板版面，每個版面一個 app（/board-.../）
  docs/                   本文件（VitePress，/docs/）
packages/
  core/                   前後端共用：型別、協定、規則 reducer、計時、i18n 字典
  theme/                  Catppuccin / Rosé Pine 的 daisyUI 主題與看板色
  ui/                     共用 Preact 元件與前端 runtime
scripts/                  建置與輔助腳本（Node 直接執行 TypeScript）
```

## 開發

```bash
pnpm dev                                  # 全部 app
pnpm dev index board-timer-classic        # 只啟動指定 app（server 一定會啟動）
```

只需開啟 `http://localhost:3000`：server 會把各 app 的請求轉給對應的 Vite dev server，所有 app 同源。

## 常用指令

| 指令             | 說明                                 |
| ---------------- | ------------------------------------ |
| `pnpm build`     | 建置全部並收集到 `dist/`             |
| `pnpm test`      | 單元與整合測試（Vitest，透過 Vite+） |
| `pnpm check`     | 格式、lint 檢查                      |
| `pnpm typecheck` | 各套件 TypeScript 型別檢查           |
