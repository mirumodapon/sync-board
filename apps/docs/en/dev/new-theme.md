# Adding a theme

Themes live in `packages/theme/src/palettes/`. Each one is a `ThemeDef`:

```ts
{
  id: 'rose-pine-moon',
  name: 'Rosé Pine Moon',
  family: 'rose-pine',
  scheme: 'dark',
  colors: { base: '#232136', text: '#e0def4', … },   // palette: name -> #rrggbb
  roles: { 'base-100': 'base', primary: 'iris', … }, // daisyUI role -> palette name
  board: { bg: 'base', fg: 'text', accent: 'gold', alert: 'love', muted: 'subtle' },
}
```

- `roles` map daisyUI semantic colours (the controller UI). `*-content` text colours are derived automatically for best contrast.
- `board` holds the five board tokens. Tests check their contrast against `bg`: `fg` and `accent` ≥ 4.5, `alert` and `muted` ≥ 3.
- Read palettes from the official package (e.g. `@catppuccin/palette`) instead of copying hex codes, and credit the licence in `THIRD_PARTY_NOTICES.md`.
- A new colour family must be added to the `family` type in `define.ts`.

Steps:

1. Add the `ThemeDef` to a palette file and include it in `themeDefs` in `palettes/index.ts`.
2. Generate the CSS: `pnpm gen:themes` (commit the output in `packages/theme/generated/`).
3. Run `pnpm test` to check the contrast tests.
