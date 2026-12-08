import type { DurationMs, EpochMs } from '../types/common.ts'

/**
 * A timer is never broadcast tick by tick. Every client computes the current value from
 * `accumulatedMs + (now - startedAt)` using the (offset-corrected) server clock.
 */
export interface TimerState {
  direction: 'up' | 'down'
  /** Countdown: starting value. Count-up: optional limit (null = unlimited). */
  durationMs: DurationMs | null
  /** Elapsed time banked before the current run. May be negative when time was added. */
  accumulatedMs: DurationMs
  /** Server time the current run started; null when paused. */
  startedAt: EpochMs | null
  /** When the timer reached zero (or its limit); drives the "time's up" flash. */
  expiredAt: EpochMs | null
}

export function createTimer(direction: 'up' | 'down', durationMs: DurationMs | null): TimerState {
  return { direction, durationMs, accumulatedMs: 0, startedAt: null, expiredAt: null }
}
