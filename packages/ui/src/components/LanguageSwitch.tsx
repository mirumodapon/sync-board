import { IconLanguage } from '@tabler/icons-preact'
import { LOCALES, type Locale } from '@sync-board/core'
import { Select } from './Select.tsx'

export const LOCALE_NAMES: Record<Locale, string> = { 'zh-TW': '繁體中文', en: 'English' }

export function LanguageSwitch({
  value,
  onChange,
  label = 'Language',
  compact = false,
}: {
  value: Locale
  onChange: (l: Locale) => void
  label?: string
  compact?: boolean
}) {
  return (
    <Select
      size="sm"
      compact={compact}
      label={label}
      icon={<IconLanguage size={18} aria-hidden="true" />}
      value={value}
      options={LOCALES.map((l) => ({ value: l, label: LOCALE_NAMES[l] }))}
      onChange={onChange}
    />
  )
}
