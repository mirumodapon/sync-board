# 新增主題

主題定義在 `packages/theme/src/palettes/`，每個主題是一個 `ThemeDef`：

```ts
{
  id: 'rose-pine-moon',
  name: 'Rosé Pine Moon',
  family: 'rose-pine',
  scheme: 'dark',
  colors: { base: '#232136', text: '#e0def4', … },   // 色票：名稱 → #rrggbb
  roles: { 'base-100': 'base', primary: 'iris', … }, // daisyUI 角色 → 色票名稱
  board: { bg: 'base', fg: 'text', accent: 'gold', alert: 'love', muted: 'subtle' },
}
```

- `roles` 對應 daisyUI 的語意色（控制端介面）；`*-content` 文字色會自動選擇對比較高的顏色。
- `board` 是看板專用的 5 個 token。測試會檢查它們對 `bg` 的對比度：`fg`、`accent` ≥ 4.5，`alert`、`muted` ≥ 3。
- 色票請從官方套件讀取（例如 `@catppuccin/palette`），不要手抄色碼，並在 `THIRD_PARTY_NOTICES.md` 註明授權。
- 新的色系需要在 `define.ts` 的 `family` 型別加入名稱。

步驟：

1. 在 palette 檔案加入 `ThemeDef`，並加進 `palettes/index.ts` 的 `themeDefs`。
2. 產生 CSS：`pnpm gen:themes`（產物 `packages/theme/generated/` 需要 commit）。
3. 執行 `pnpm test` 確認對比度測試通過。
