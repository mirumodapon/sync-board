# 新增版面

版面（layout）是顯示端的畫面，每個版面是一個獨立的 app：`apps/board-{sport}-{layout}/`，網址為 `/board-{sport}-{layout}/`。

## 1. 產生骨架

```sh
pnpm new:board volleyball classic
```

會建立 `apps/board-volleyball-classic/`、自動分配開發用 port，並執行 `pnpm install`。

## 2. 預覽

```sh
pnpm dev
```

開啟 `http://localhost:3000/board-volleyball-classic/#/preview`：預覽模式在瀏覽器內建立一個本機看板，不需要建立房間。要搭配控制端測試，請在首頁建立看板後，用 `#/r/房間代碼` 開啟版面。

## 3. `layout.meta.ts`

```ts
export default defineLayout({
  id: 'volleyball-classic', // = 目錄名稱去掉 board-
  sportId: 'volleyball',
  app: 'board-volleyball-classic',
  name: { 'zh-TW': '排球・經典大字', en: 'Volleyball · Classic' },
  description: { 'zh-TW': '…', en: '…' },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false, // true：支援 ?transparent=1（OBS 疊加）
  minSportVersion: 1,
})
```

建置時所有版面的 meta 會收集成 `/layouts.json`，控制端用它列出可選的版面。

## 4. `Layout.tsx`

```tsx
import type { VolleyballState } from '@sync-board/core/sports/volleyball'
import { Clock, teamName, type LayoutProps } from '@sync-board/ui'

export function VolleyballClassic({ state, clock, t, transparent, cause }: LayoutProps<VolleyballState>) {
  …
}
```

| prop          | 說明                                                                                 |
| ------------- | ------------------------------------------------------------------------------------ |
| `state`       | 看板狀態：`state.sport`（球類狀態）、`state.teams`、`state.timers`、`state.settings` |
| `clock`       | 已與伺服器校時的時鐘；顯示計時器請用 `<Clock timer={…} clock={clock} />`             |
| `t`           | 翻譯函式，例如 `t('volleyball.serve')`                                               |
| `transparent` | 是否為透明背景模式                                                                   |
| `cause`       | 最近一次變更的原因（可用來做得分動畫）                                               |

外框（全螢幕、防休眠、音效解鎖、連線狀態、語言／主題切換、倒數歸零蜂鳴）由 `mountBoardApp` 提供，版面只需要畫看板本身。

## 5. 排版原則

- 版面放在一個 container 中，**尺寸一律使用 container 單位**（`cqw`、`cqh`、`cqmin`），才能適應電視、平板與手機。
- 直式畫面用 `@container (orientation: portrait) { … }` 調整。
- 顏色使用看板專用 token：`bg-board-bg`、`text-board-fg`、`text-board-accent`、`text-board-alert`、`text-board-muted`，所有主題都保證遠距離可讀的對比度。
- 數字用 `font-board` class，才會套用使用者選擇的數字字型（標準或七段顯示器）；乘上 `var(--sb-font-scale)` 以支援字級設定。
- 圖示使用 Tabler icons（`@tabler/icons-preact`）。

## 6. 體積

每個版面 app 的 JavaScript 有 120 KB（gzip）的上限，`pnpm build` 會檢查。
