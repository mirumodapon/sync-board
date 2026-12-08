import type { DurationMs, EpochMs } from '../types/common.ts'
import { elapsedAt, isExpired } from './math.ts'
import { createTimer, type TimerState } from './types.ts'

/** Pure timer transitions. Each returns the same object when nothing changes. */
export const timerOps = {
  start(t: TimerState, at: EpochMs): TimerState {
    if (t.startedAt !== null || isExpired(t, at)) return t
    return { ...t, startedAt: at, expiredAt: null }
  },

  pause(t: TimerState, at: EpochMs): TimerState {
    if (t.startedAt === null) return t
    return { ...t, accumulatedMs: elapsedAt(t, at), startedAt: null }
  },

  /** Set the displayed value (remaining for countdowns, elapsed for count-ups). */
  set(t: TimerState, valueMs: DurationMs, at: EpochMs): TimerState {
    const v = Math.max(0, valueMs)
    const accumulatedMs = t.direction === 'down' ? (t.durationMs ?? 0) - v : v
    return {
      ...t,
      accumulatedMs,
      startedAt: t.startedAt === null ? null : at,
      expiredAt: null,
    }
  },

  /** Add (positive) or remove (negative) time from what is displayed. */
  adjust(t: TimerState, deltaMs: DurationMs, at: EpochMs): TimerState {
    const paused = timerOps.pause(t, at)
    const shown =
      t.direction === 'down' ? (t.durationMs ?? 0) - paused.accumulatedMs : paused.accumulatedMs
    const next = timerOps.set(paused, shown + deltaMs, at)
    return t.startedAt === null ? next : { ...next, startedAt: at }
  },

  reset(t: TimerState, durationMs?: DurationMs | null): TimerState {
    return { ...createTimer(t.direction, durationMs === undefined ? t.durationMs : durationMs) }
  },

  configure(direction: 'up' | 'down', durationMs: DurationMs | null): TimerState {
    return createTimer(direction, durationMs)
  },

  expire(t: TimerState, at: EpochMs): TimerState {
    if (t.durationMs === null) return t
    return { ...t, accumulatedMs: t.durationMs, startedAt: null, expiredAt: at }
  },
}
export type TimerOps = typeof timerOps
