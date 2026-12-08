# Sync Board

可遠端操作的電子看板：一台裝置全螢幕顯示計時器或計分板，另一台裝置（手機、平板、筆電）即時遠端控制。

## 需求

- Node.js 26（`.node-version`；使用 Volta 會自動切換）
- pnpm 10（版本鎖定於 `package.json` 的 `packageManager`）

## 開始

```bash
pnpm install
pnpm dev          # 開發模式，開啟 http://localhost:3000
pnpm build        # 建置到 dist/
pnpm start        # 執行 dist/server/index.js
```

## 結構

| 路徑             | 說明                                             |
| ---------------- | ------------------------------------------------ |
| `apps/server`    | express + socket.io 後端，同時提供所有前端靜態檔 |
| `apps/index`     | 入口頁與控制端                                   |
| `apps/board-*`   | 各看板版面（顯示端）                             |
| `apps/docs`      | 使用說明與開發者文件（VitePress，`/docs/`）      |
| `packages/core`  | 前後端共用的型別、協定、規則與計時邏輯           |
| `packages/theme` | Catppuccin / Rosé Pine 主題                      |
| `packages/ui`    | 共用 Preact 元件與前端 runtime                   |
| `scripts`        | 建置與輔助腳本                                   |

完整文件：執行後開啟 `/docs/`，或見 `apps/docs`。

## 授權

MIT，第三方授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
