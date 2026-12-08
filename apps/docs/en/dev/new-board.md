# Adding a layout

A layout is what a display shows. Each layout is its own app, `apps/board-{sport}-{layout}/`, served at `/board-{sport}-{layout}/`.

## 1. Scaffold

```sh
pnpm new:board volleyball classic
```

This creates `apps/board-volleyball-classic/`, picks a free dev port and runs `pnpm install`.

## 2. Preview

```sh
pnpm dev
```

Open `http://localhost:3000/board-volleyball-classic/#/preview`: preview mode runs a local board in the page, no room needed. To try it with a controller, create a board from the home page and open the layout with `#/r/ROOMCODE`.

## 3. `layout.meta.ts`

```ts
export default defineLayout({
  id: 'volleyball-classic', // = directory name without "board-"
  sportId: 'volleyball',
  app: 'board-volleyball-classic',
  name: { 'zh-TW': '排球・經典大字', en: 'Volleyball · Classic' },
  description: { 'zh-TW': '…', en: '…' },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false, // true: supports ?transparent=1 (OBS overlays)
  minSportVersion: 1,
})
```

At build time every layout's meta is collected into `/layouts.json`, which the controller uses to list layouts.

## 4. `Layout.tsx`

```tsx
import type { VolleyballState } from '@sync-board/core/sports/volleyball'
import { Clock, teamName, type LayoutProps } from '@sync-board/ui'

export function VolleyballClassic({ state, clock, t, transparent, cause }: LayoutProps<VolleyballState>) {
  …
}
```

| prop          | Meaning                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------ |
| `state`       | Board state: `state.sport` (sport state), `state.teams`, `state.timers`, `state.settings`  |
| `clock`       | Clock synchronised with the server; render timers with `<Clock timer={…} clock={clock} />` |
| `t`           | Translator, e.g. `t('volleyball.serve')`                                                   |
| `transparent` | Transparent-background mode                                                                |
| `cause`       | Why the state last changed (useful for scoring animations)                                 |

The frame (full screen, keeping the screen awake, sound unlock, connection badge, language / theme switches, the buzzer at zero) comes from `mountBoardApp`; a layout only draws the board.

## 5. Guidelines

- The layout lives in a size container: **size everything in container units** (`cqw`, `cqh`, `cqmin`) so it fits TVs, tablets and phones.
- Adjust for portrait screens with `@container (orientation: portrait) { … }`.
- Use the board tokens for colour: `bg-board-bg`, `text-board-fg`, `text-board-accent`, `text-board-alert`, `text-board-muted`. Every theme guarantees contrast that reads from a distance.
- Use the `font-board` class for digits so the user's digit style (standard or seven-segment) applies, and multiply sizes by `var(--sb-font-scale)` for the font-size setting.
- Use Tabler icons (`@tabler/icons-preact`).

## 6. Size budget

Each layout's JavaScript is limited to 120 KB gzipped; `pnpm build` checks it.
