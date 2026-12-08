# Frontend-only build (build:static)

A version with no server: only **offline mode** (control and display on the same device). It can be hosted on any static host, such as GitHub Pages, Cloudflare Pages, Netlify or a NAS web server.

```bash
pnpm install
pnpm build:static   # output in dist-static/
```

Upload the contents of `dist-static/` to the host.

## Differences from the full build

| Feature                                   | Full (`pnpm build`) | Frontend only (`pnpm build:static`) |
| ----------------------------------------- | ------------------- | ----------------------------------- |
| Offline mode, swipe and tap on the board  | ✓                   | ✓                                   |
| Several windows (display windows) in sync | ✓                   | ✓ (same browser)                    |
| Install as an app, work offline           | ✓                   | ✓                                   |
| Online rooms, control from another phone  | ✓                   | ✗                                   |
| Join a room, pair a display               | ✓                   | ✗                                   |

The home page creates offline boards directly; under **More** only **My boards** and the docs remain.

## Hosting notes

- Serve it from the **site root** (`https://example.com/`): boards live at `/board-…/` and the docs at `/docs/`. A sub-path such as `https://example.com/sync-board/` is not supported.
- Use HTTPS (most static hosts do by default) so the app can be installed and used offline; see [LAN and HTTPS](/en/deploy/lan).
- No rewrite rules are needed: every page uses `#/…` URLs.
