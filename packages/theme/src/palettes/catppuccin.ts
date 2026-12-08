import { flavors } from '@catppuccin/palette'
import type { DaisyRole, ThemeDef } from '../define.ts'

const roles: Record<DaisyRole, string> = {
  'base-100': 'base',
  'base-200': 'mantle',
  'base-300': 'crust',
  'base-content': 'text',
  primary: 'mauve',
  secondary: 'pink',
  accent: 'teal',
  neutral: 'surface0',
  'neutral-content': 'text',
  info: 'sapphire',
  success: 'green',
  warning: 'yellow',
  error: 'red',
}

const names = {
  latte: 'Catppuccin Latte',
  frappe: 'Catppuccin Frappé',
  macchiato: 'Catppuccin Macchiato',
  mocha: 'Catppuccin Mocha',
} as const

export const catppuccin: ThemeDef[] = (['latte', 'frappe', 'macchiato', 'mocha'] as const).map(
  (key) => {
    const flavor = flavors[key]
    const colors = Object.fromEntries(
      Object.entries(flavor.colors).map(([name, c]) => [name, c.hex]),
    )
    const light = !flavor.dark
    return {
      id: `catppuccin-${key}`,
      name: names[key],
      family: 'catppuccin',
      scheme: light ? 'light' : 'dark',
      colors,
      // Latte's surface0 is almost the background, so its neutral is the dark text colour instead.
      roles: light ? { ...roles, neutral: 'text', 'neutral-content': 'base' } : roles,
      board: {
        bg: 'base',
        fg: 'text',
        // yellow is unreadable on Latte (2.3:1), mauve keeps 4.8:1
        accent: light ? 'mauve' : 'yellow',
        alert: 'red',
        muted: 'subtext0',
      },
    }
  },
)
