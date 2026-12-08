import { useEffect, useState } from 'preact/hooks'
import type { ClockSource } from './sync/clock.ts'

/** Re-renders every `intervalMs` while enabled; returns the current (server) time. */
export function useTicker(clock: ClockSource, intervalMs = 100, enabled = true): number {
  const [now, setNow] = useState(() => clock.now())
  useEffect(() => {
    if (!enabled) return
    setNow(clock.now())
    const id = setInterval(() => setNow(clock.now()), intervalMs)
    return () => clearInterval(id)
  }, [clock, intervalMs, enabled])
  return enabled ? now : clock.now()
}
