import {
  displayMsAt,
  formatClock,
  isRunning,
  tenthsThreshold,
  type TimerState,
} from '@sync-board/core'
import { useTicker } from '../hooks.ts'
import type { ClockSource } from '../sync/clock.ts'

export interface ClockProps {
  timer: TimerState
  clock: ClockSource
  /** The layout's default; the timer's own `tenths` setting overrides it. */
  tenthsBelowMs?: number
  /** Switch to the alert colour below this many ms (countdowns only). */
  alertBelowMs?: number
  secondsOnly?: boolean
  /** Below this many ms show seconds only ("45" instead of "0:45"). */
  secondsBelowMs?: number
  /** Swipe target on solo boards (sets `data-swipe`). */
  swipe?: string
  class?: string
}

/** A timer display computed locally from the synced clock: no per-second network traffic. */
export function Clock({
  timer,
  clock,
  tenthsBelowMs: layoutTenths,
  alertBelowMs,
  secondsOnly,
  secondsBelowMs,
  swipe,
  class: cls = '',
}: ClockProps) {
  const tenthsBelowMs = tenthsThreshold(timer.tenths, layoutTenths)
  const now = useTicker(clock, tenthsBelowMs !== undefined ? 50 : 100, isRunning(timer))
  const ms = displayMsAt(timer, now)
  const fmt = {
    direction: timer.direction,
    ...(tenthsBelowMs !== undefined ? { tenthsBelowMs } : {}),
    ...(secondsOnly ? { secondsOnly } : {}),
    ...(secondsBelowMs !== undefined ? { secondsBelowMs } : {}),
  }
  const text = formatClock(ms, fmt)
  // Gestures tell minutes from seconds (data-item), e.g. swipe the minutes to move a whole minute.
  const cut = swipe ? text.lastIndexOf(':') : -1
  const alert =
    timer.direction === 'down' &&
    ((alertBelowMs !== undefined && ms <= alertBelowMs) || timer.expiredAt !== null)
  return (
    <span
      class={`font-board tabular-nums ${alert ? 'text-board-alert' : ''} ${timer.expiredAt !== null ? 'sb-flash' : ''} ${cls}`}
      data-running={isRunning(timer) ? '' : undefined}
      data-swipe={swipe}
    >
      {cut < 0 ? (
        text
      ) : (
        <>
          <span data-item="min">{text.slice(0, cut)}</span>:
          <span data-item="sec">{text.slice(cut + 1)}</span>
        </>
      )}
    </span>
  )
}
