import type { DurationMs } from '../types/common.ts'
import type { TenthsMode } from './types.ts'

/** The `tenthsBelowMs` to use for a timer's mode, given the layout's own default. */
export function tenthsThreshold(
  mode: TenthsMode | undefined,
  layoutDefault: DurationMs | undefined,
): DurationMs | undefined {
  switch (mode ?? 'auto') {
    case 'never':
      return undefined
    case 'lastMinute':
      return 60_000
    case 'always':
      return Number.POSITIVE_INFINITY
    default:
      return layoutDefault
  }
}

export interface ClockFormat {
  /** Show tenths of a second below this value (e.g. 60_000 for basketball). */
  tenthsBelowMs?: DurationMs
  direction: 'up' | 'down'
  /** Plain seconds ("24", "4.3"), e.g. a shot clock. */
  secondsOnly?: boolean
  /** Below this value drop the minutes: "45" instead of "0:45". */
  secondsBelowMs?: DurationMs
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Countdowns round up (0.3s left shows 0:01; 0:00 only at zero), count-ups round down.
 */
export function formatClock(ms: DurationMs, fmt: ClockFormat): string {
  const v = Math.max(0, ms)
  if (fmt.tenthsBelowMs !== undefined && v < fmt.tenthsBelowMs) {
    const tenths = fmt.direction === 'down' ? Math.ceil(v / 100) : Math.floor(v / 100)
    const total = Math.floor(tenths / 10)
    const d = tenths % 10
    if (total < 60 || fmt.secondsOnly) return `${total}.${d}`
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}.${d}` : `${m}:${pad(s)}.${d}`
  }
  const total = fmt.direction === 'down' ? Math.ceil(v / 1000) : Math.floor(v / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (fmt.secondsOnly || (fmt.secondsBelowMs !== undefined && v < fmt.secondsBelowMs))
    return String(total)
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Parse "m:ss", "h:mm:ss" or plain seconds into ms; null when invalid. */
export function parseClock(text: string): DurationMs | null {
  const parts = text.trim().split(':')
  if (parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null
  const nums = parts.map(Number)
  let secs = 0
  for (const n of nums) secs = secs * 60 + n
  return Math.round(secs * 1000)
}

/**
 * How far a swipe on a clock moves it: its minutes (`item` "min", as boards mark them) a whole
 * minute, its seconds or a seconds-only display one second.
 */
export const clockStep = (item: string | undefined): DurationMs => (item === 'min' ? 60_000 : 1000)
