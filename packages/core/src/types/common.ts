export const LOCALES = ['zh-TW', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'zh-TW'

/** Theme ids live in @sync-board/theme; core only knows they are short slugs. */
export type ThemeIdString = string

/** Milliseconds since epoch on the server clock (or the local clock in solo mode). */
export type EpochMs = number
export type DurationMs = number

export const TEAM_SIDES = ['home', 'away'] as const
export type TeamSide = (typeof TEAM_SIDES)[number]

export type Role = 'owner' | 'controller' | 'display' | 'viewer'

/** A value plus when it was last set; used to decide "local preference vs remote setting". */
export interface Stamped<T> {
  value: T
  updatedAt: EpochMs
}

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v)
}

export function otherSide(side: TeamSide): TeamSide {
  return side === 'home' ? 'away' : 'home'
}
