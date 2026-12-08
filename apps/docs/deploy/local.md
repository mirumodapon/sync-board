# 本機執行與建置

需求：Node.js 26、pnpm 10（以 `packageManager` 欄位鎖定版本，可用 corepack 或 Volta）。

```bash
pnpm install
pnpm build        # 建置全部 app，輸出到 dist/
pnpm start        # = node dist/server/index.js
```

開啟 `http://localhost:3000`。`dist/` 可以整個複製到其他機器，只要有 Node.js 26 就能執行，不需要 `node_modules`。
