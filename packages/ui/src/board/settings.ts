import { effect } from '@preact/signals'
import { isThemeId } from '@sync-board/theme'
import type { BoardState } from '@sync-board/core'
import type { ReadonlySignal } from '@preact/signals'
import { appliedLocale, localLocale, newer } from '../i18n.ts'
import { appliedTheme, localTheme } from '../theme.ts'

/**
 * Displays follow the board's language / theme, unless someone changed it on the display
 * itself more recently (newest wins). Also applies appearance settings to <html>.
 */
export function followBoardSettings(state: ReadonlySignal<BoardState | null>) {
  return effect(() => {
    const s = state.value
    if (!s) return
    const locale = newer(localLocale.value, s.settings.locale)
    if (locale) appliedLocale.value = locale
    const theme = newer(localTheme.value, s.settings.theme)
    if (isThemeId(theme)) appliedTheme.value = theme
    const a = s.settings.appearance.value
    const root = document.documentElement
    root.style.setProperty('--sb-font-scale', String(a.fontScale))
    root.dataset.digits = a.digits
    root.dataset.contrast = a.highContrast ? 'high' : 'normal'
  })
}
