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

## Server

```
apps/server/src/
  index.ts / server.ts / app.ts  啟動、HTTP（/healthz、/api、靜態檔）
  config.ts                      環境變數
  rooms/                         房間：Room、RoomManager（逾時、保存）、密碼與 token、速率限制
  io/
    index.ts                     建立 socket.io、檢查協定版本、註冊所有 handler
    context.ts                   handler 共用：房間進出、廣播狀態與在線名單、權限檢查、速率限制
    handler.ts                   handle(event, schema, run) 宣告一個事件
    handlers/                    依功能分檔：time、room、action、display、pair
    pairings.ts                  顯示端配對碼
    channels.ts                  socket.io room 名稱
```

新增一個用戶端事件：

1. 在 `packages/core` 的 `ClientToServerEvents` 加上型別，`requestSchemas` 加上 valibot schema。
2. 在 `io/handlers/` 對應的檔案加一個 `handle('事件', schema, (payload, { socket, ip, ctx }) => ok(...))`；新的功能群組另開檔案並加到 `io/index.ts` 的 `HANDLERS`。
3. 需要拒絕時丟出 `HandlerError('錯誤碼')`；payload 驗證與 ack 回覆由 `withAck` 處理。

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
