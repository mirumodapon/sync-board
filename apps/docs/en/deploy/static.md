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

- By default it is served from the **site root** (`https://example.com/`). For a sub-path, set `SB_BASE` when building, e.g. `SB_BASE=/sync-board/ pnpm build:static`, and put the contents of `dist-static/` at `https://example.com/sync-board/`.
- Use HTTPS (most static hosts do by default) so the app can be installed and used offline; see [LAN and HTTPS](/en/deploy/lan).
- No rewrite rules are needed: every page uses `#/…` URLs.

## GitHub Pages

The repository includes `.github/workflows/pages.yml`: on every push to `main` (or when run by hand from **Actions**) it checks, runs the tests, builds with `build:static` and publishes to GitHub Pages.

Before the first run, open the repository's **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.

The sub-path is handled for you: a project site (`https://USER.github.io/REPO/`) is built for `/REPO/`; a user site or a custom domain is served from the root.
