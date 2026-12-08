import type { ComponentChildren } from 'preact'
import { IconScoreboard } from '@tabler/icons-preact'
import {
  LanguageSwitch,
  ThemeSwitch,
  appliedLocale,
  appliedTheme,
  setLocalLocale,
  setLocalTheme,
  useT,
} from '@sync-board/ui'

export function TopBar({ children }: { children?: ComponentChildren }) {
  const t = useT()
  return (
    <header class="navbar bg-base-200 gap-2 px-3 sticky top-0 z-30">
      <a class="btn btn-ghost btn-sm px-1 text-lg font-bold" href="#/">
        <IconScoreboard size={22} />
        <span class="hidden sm:inline">{t('app.name')}</span>
      </a>
      <div class="flex-1 flex items-center gap-2 min-w-0">{children}</div>
      <LanguageSwitch
        compact
        value={appliedLocale.value}
        label={t('settings.language')}
        onChange={(l) => {
          setLocalLocale(l)
          appliedLocale.value = l
        }}
      />
      <ThemeSwitch
        compact
        value={appliedTheme.value}
        label={t('settings.theme')}
        onChange={(id) => {
          setLocalTheme(id)
          appliedTheme.value = id
        }}
      />
    </header>
  )
}
