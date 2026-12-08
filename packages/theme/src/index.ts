import { themes } from '../generated/themes.ts'

export { themes }
export type ThemeMeta = (typeof themes)[number]
export type ThemeId = ThemeMeta['id']

export const THEME_IDS = themes.map((t) => t.id) as ThemeId[]
export const DEFAULT_LIGHT_THEME: ThemeId = 'catppuccin-latte'
export const DEFAULT_DARK_THEME: ThemeId = 'catppuccin-mocha'
/** Displays default to a dark theme: better from a distance and on projectors. */
export const DEFAULT_BOARD_THEME: ThemeId = 'catppuccin-mocha'

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === 'string' && (THEME_IDS as string[]).includes(v)
}

export function themeMeta(id: ThemeId): ThemeMeta {
  return themes.find((t) => t.id === id) ?? themes[0]
}

export { contrast } from './define.ts'
