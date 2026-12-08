import { effect, signal } from '@preact/signals'
import {
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  isThemeId,
  themeMeta,
  type ThemeId,
} from '@sync-board/theme'

const KEY = 'sb:theme'

export interface StampedTheme {
  value: ThemeId
  updatedAt: number
}

function systemTheme(fallbackDark?: ThemeId): ThemeId {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches
  return dark ? (fallbackDark ?? DEFAULT_DARK_THEME) : DEFAULT_LIGHT_THEME
}

export function readLocalTheme(): StampedTheme | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as StampedTheme | null
    return v && isThemeId(v.value) ? v : null
  } catch {
    return null
  }
}

/** The theme picked on this device (null = follow system / board). */
export const localTheme = signal<StampedTheme | null>(readLocalTheme())

export function setLocalTheme(value: ThemeId, now = Date.now()) {
  const v = { value, updatedAt: now }
  localStorage.setItem(KEY, JSON.stringify(v))
  localTheme.value = v
}

/** Theme actually applied to <html>. Apps may override via `themeOverride`. */
export const appliedTheme = signal<ThemeId>(localTheme.value?.value ?? systemTheme())

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
  }
  meta.content = themeMeta(id).base
}

/** Keep <html data-theme> in sync with `appliedTheme`. Call once at startup. */
export function startThemeSync(defaultDark?: ThemeId) {
  if (!localTheme.value) appliedTheme.value = systemTheme(defaultDark)
  effect(() => applyTheme(appliedTheme.value))
}
