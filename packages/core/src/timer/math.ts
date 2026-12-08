import type { DurationMs, EpochMs } from '../types/common.ts'
import type { TimerState } from './types.ts'

export const isRunning = (t: TimerState): boolean => t.startedAt !== null

export function elapsedAt(t: TimerState, now: EpochMs): DurationMs {
  const e = t.accumulatedMs + (t.startedAt === null ? 0 : Math.max(0, now - t.startedAt))
  return t.durationMs === null ? e : Math.min(e, t.durationMs)
}

/** Countdown: time left. Count-up: time elapsed. Never negative. */
export function displayMsAt(t: TimerState, now: EpochMs): DurationMs {
  const e = elapsedAt(t, now)
  return Math.max(0, t.direction === 'down' ? (t.durationMs ?? 0) - e : e)
}

/** Server time when the timer will hit zero / its limit, or null if it never will. */
export function expiryAt(t: TimerState): EpochMs | null {
  if (t.startedAt === null || t.durationMs === null) return null
  return t.startedAt + (t.durationMs - t.accumulatedMs)
}

export function isExpired(t: TimerState, now: EpochMs): boolean {
  return t.durationMs !== null && elapsedAt(t, now) >= t.durationMs
}
