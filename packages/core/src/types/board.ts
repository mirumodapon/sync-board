import type { TimerState } from '../timer/types.ts'
import type { EpochMs, Locale, Stamped, TeamSide, ThemeIdString } from './common.ts'

export interface TeamInfo {
  /** User input, never translated. Empty -> the UI shows "Home"/"Away". */
  name: string
  /** At most 4 characters, used by compact layouts. */
  shortName: string
  /** #rrggbb */
  color: string
}

export interface SoundSettings {
  enabled: boolean
  /** 0..1 */
  volume: number
}

export interface AppearanceSettings {
  /** Multiplier on the layout's base font size. */
  fontScale: number
  /** Digits font on displays. */
  digits: 'barlow' | 'dseg7'
  /** Use the darkest palette colour as background for maximum contrast. */
  highContrast: boolean
}

export interface BoardSettings {
  locale: Stamped<Locale>
  theme: Stamped<ThemeIdString>
  sound: Stamped<SoundSettings>
  appearance: Stamped<AppearanceSettings>
}
export type SettingKey = keyof BoardSettings
export type SettingValue<K extends SettingKey> = BoardSettings[K]['value']

export interface BoardState<S = unknown> {
  schemaVersion: 1
  boardId: string
  sportId: string
  sportVersion: number
  /** +1 on every change, including undo / redo. */
  version: number
  settings: BoardSettings
  /** null for sports without teams (the plain timer). */
  teams: Record<TeamSide, TeamInfo> | null
  timers: Record<string, TimerState>
  sport: S
  updatedAt: EpochMs
  /** Last signal sounded from a control panel: displays play it when `n` changes. */
  signal?: { n: number; kind: 'buzzer' | 'horn' | 'beep' | 'chime'; at: EpochMs }
}

export const DEFAULT_TEAMS: Record<TeamSide, TeamInfo> = {
  home: { name: '', shortName: '', color: '#d20f39' },
  away: { name: '', shortName: '', color: '#1e66f5' },
}

export function defaultSettings(at: EpochMs, locale: Locale, theme: ThemeIdString): BoardSettings {
  return {
    locale: { value: locale, updatedAt: at },
    theme: { value: theme, updatedAt: at },
    sound: { value: { enabled: true, volume: 0.8 }, updatedAt: at },
    appearance: {
      value: { fontScale: 1, digits: 'barlow', highContrast: false },
      updatedAt: at,
    },
  }
}
