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

## Server

```
apps/server/src/
  index.ts / server.ts / app.ts  startup, HTTP (/healthz, /api, static files)
  config.ts                      environment variables
  rooms/                         rooms: Room, RoomManager (expiry, saving), passwords and tokens, rate limits
  io/
    index.ts                     creates socket.io, checks the protocol version, registers every handler
    context.ts                   shared by handlers: joining/leaving, broadcasting state and presence, permission checks, rate limits
    handler.ts                   handle(event, schema, run) declares one event
    handlers/                    one file per feature: time, room, action, display, pair
    pairings.ts                  display pair codes
    channels.ts                  socket.io room names
```

To add a client event:

1. Add its type to `ClientToServerEvents` and a valibot schema to `requestSchemas` in `packages/core`.
2. Add `handle('event', schema, (payload, { socket, ip, ctx }) => ok(...))` to the matching file in `io/handlers/`; a new feature group gets its own file, listed in `HANDLERS` in `io/index.ts`.
3. Throw `HandlerError('CODE')` to refuse; `withAck` validates the payload and always answers the ack.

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
