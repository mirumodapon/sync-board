import { IconPalette } from '@tabler/icons-preact'
import { themes, type ThemeId } from '@sync-board/theme'
import { Select } from './Select.tsx'

export interface ThemeSwitchProps {
  value: ThemeId
  onChange: (id: ThemeId) => void
  label?: string
  size?: 'sm' | 'md'
  compact?: boolean
  class?: string
}

/** Theme picker; each option shows a swatch of the theme's background and accent. */
export function ThemeSwitch({
  value,
  onChange,
  label = 'Theme',
  size = 'sm',
  compact = false,
  class: cls,
}: ThemeSwitchProps) {
  return (
    <Select
      size={size}
      compact={compact}
      label={label}
      {...(cls ? { class: cls } : {})}
      icon={<IconPalette size={18} aria-hidden="true" />}
      value={value}
      options={themes.map((t) => ({
        value: t.id as ThemeId,
        label: t.name,
        icon: (
          <span
            class="inline-flex rounded-sm overflow-hidden border border-base-300 shrink-0"
            aria-hidden="true"
          >
            <span class="size-3" style={{ background: t.base }} />
            <span class="size-3" style={{ background: t.board.accent }} />
          </span>
        ),
      }))}
      onChange={onChange}
    />
  )
}
