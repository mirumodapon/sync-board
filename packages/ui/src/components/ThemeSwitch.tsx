import { IconPalette } from '@tabler/icons-preact'
import { themes, type ThemeId } from '@sync-board/theme'

export interface ThemeSwitchProps {
  value: ThemeId
  onChange: (id: ThemeId) => void
  label?: string
}

export function ThemeSwitch({ value, onChange, label = 'Theme' }: ThemeSwitchProps) {
  return (
    <label class="select select-sm w-auto">
      <IconPalette size={18} aria-hidden="true" />
      <span class="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value as ThemeId)}
      >
        {themes.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </label>
  )
}
