import { variants } from '@rose-pine/palette'
import type { DaisyRole, ThemeDef } from '../define.ts'

const roles: Record<DaisyRole, string> = {
  'base-100': 'base',
  'base-200': 'surface',
  'base-300': 'overlay',
  'base-content': 'text',
  primary: 'iris',
  secondary: 'foam',
  accent: 'rose',
  neutral: 'highlightMed',
  'neutral-content': 'text',
  info: 'foam',
  success: 'pine',
  warning: 'gold',
  error: 'love',
}

export const rosePine: ThemeDef[] = (['main', 'moon', 'dawn'] as const).map((key) => {
  const variant = variants[key]
  const colors = Object.fromEntries(
    Object.entries(variant.colors).map(([name, c]) => [name, `#${c.hex}`]),
  )
  const light = key === 'dawn'
  return {
    id: variant.id,
    name: variant.name,
    family: 'rose-pine',
    scheme: light ? 'light' : 'dark',
    colors,
    // Iris only reaches 3.5:1 on Dawn, so Dawn swaps primary/secondary to pine/iris.
    roles: light ? { ...roles, primary: 'pine', secondary: 'iris' } : roles,
    board: {
      bg: 'base',
      fg: 'text',
      accent: light ? 'pine' : 'gold',
      alert: 'love',
      muted: 'subtle',
    },
  }
})
