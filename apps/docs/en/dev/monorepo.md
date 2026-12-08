# Monorepo layout

```
apps/
  server/                 shared backend (express + socket.io, bundled into one file by rolldown)
  index/                  entry page and controller (/)
  board-<sport>-<layout>/ one app per board layout (/board-.../)
  docs/                   this site (VitePress, /docs/)
packages/
  core/                   shared by client and server: types, protocol, sport reducers, timers, i18n
  theme/                  daisyUI themes and board colours from Catppuccin / Rosé Pine
  ui/                     shared Preact components and frontend runtime
scripts/                  build and helper scripts (TypeScript run directly by Node)
```

## Development

```bash
pnpm dev                                  # every app
pnpm dev index board-timer-classic        # only these apps (the server always starts)
```

Open `http://localhost:3000` only: the server forwards each app's requests to its Vite dev server, so all apps share one origin.

## Commands

| Command          | What it does                                  |
| ---------------- | --------------------------------------------- |
| `pnpm build`     | build everything and collect it into `dist/`  |
| `pnpm test`      | unit and integration tests (Vitest via Vite+) |
| `pnpm check`     | formatting and lint                           |
| `pnpm typecheck` | TypeScript type check of every package        |
