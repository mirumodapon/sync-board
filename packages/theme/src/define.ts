export type Scheme = 'light' | 'dark'

/** daisyUI semantic slots we fill from a palette. `*-content` colours are derived. */
export const DAISY_ROLES = [
  'base-100',
  'base-200',
  'base-300',
  'base-content',
  'primary',
  'secondary',
  'accent',
  'neutral',
  'neutral-content',
  'info',
  'success',
  'warning',
  'error',
] as const
export type DaisyRole = (typeof DAISY_ROLES)[number]

/** Board-specific tokens for big numbers seen from far away. */
export const BOARD_TOKENS = ['bg', 'fg', 'accent', 'alert', 'muted'] as const
export type BoardToken = (typeof BOARD_TOKENS)[number]

/** Minimum WCAG contrast of each board token against `bg`. */
export const BOARD_MIN_CONTRAST: Record<Exclude<BoardToken, 'bg'>, number> = {
  fg: 4.5,
  accent: 4.5,
  alert: 3,
  muted: 3,
}

export interface ThemeDef {
  id: string
  name: string
  family: 'catppuccin' | 'rose-pine'
  scheme: Scheme
  /** palette colour name -> `#rrggbb`, taken from the official package */
  colors: Record<string, string>
  /** daisyUI slot -> palette colour name */
  roles: Record<DaisyRole, string>
  /** board token -> palette colour name */
  board: Record<BoardToken, string>
}

export function hex(c: string): string {
  const v = c.startsWith('#') ? c : `#${c}`
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) throw new Error(`invalid colour: ${c}`)
  return v.toLowerCase()
}

function luminance(color: string): number {
  const h = hex(color)
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.x contrast ratio. */
export function contrast(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Pick the candidate with the highest contrast against `bg`. */
export function bestOn(bg: string, candidates: string[]): string {
  let best = candidates[0]!
  for (const c of candidates) if (contrast(c, bg) > contrast(best, bg)) best = c
  return best
}
