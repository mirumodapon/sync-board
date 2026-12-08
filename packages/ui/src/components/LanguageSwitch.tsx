import { IconLanguage } from '@tabler/icons-preact'
import type { Locale } from '@sync-board/core'

const NAMES: Record<Locale, string> = { 'zh-TW': '繁體中文', en: 'English' }

export function LanguageSwitch({
  value,
  onChange,
  label = 'Language',
}: {
  value: Locale
  onChange: (l: Locale) => void
  label?: string
}) {
  return (
    <label class="select select-sm w-auto">
      <IconLanguage size={18} aria-hidden="true" />
      <span class="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value as Locale)}
      >
        {(Object.keys(NAMES) as Locale[]).map((l) => (
          <option key={l} value={l}>
            {NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  )
}
