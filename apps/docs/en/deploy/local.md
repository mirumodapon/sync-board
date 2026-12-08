# Run & build

Requirements: Node.js 26 and pnpm 10 (pinned through `packageManager`; use corepack or Volta).

```bash
pnpm install
pnpm build        # builds every app into dist/
pnpm start        # = node dist/server/index.js
```

Open `http://localhost:3000`. `dist/` is self-contained: copy it anywhere with Node.js 26, no `node_modules` needed.
