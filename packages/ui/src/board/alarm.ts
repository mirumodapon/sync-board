import { useEffect, useRef } from 'preact/hooks'
import { displayMsAt, getSport, type BoardState } from '@sync-board/core'
import type { ClockSource } from '../sync/clock.ts'
import { play } from './sound.ts'

/**
 * Buzzes when a countdown reaches zero, computed locally so it fires on time even before the
 * server's timer.expire arrives. Each expiry buzzes once (keyed by timer id + start time).
 */
export function useTimerAlarm(state: BoardState | null, clock: ClockSource) {
  const fired = useRef(new Set<string>())
  const ref = useRef(state)
  ref.current = state
  useEffect(() => {
    const id = setInterval(() => {
      const s = ref.current
      if (!s) return
      const sound = s.settings.sound.value
      const sport = getSport(s.sportId)
      const silent = sport?.silentTimers?.(s, clock.now()) ?? []
      for (const [timerId, t] of Object.entries(s.timers)) {
        if (t.direction !== 'down' || t.durationMs === null) continue
        if (silent.includes(timerId)) continue
        const key =
          t.startedAt !== null
            ? `${timerId}:${t.startedAt}:${t.accumulatedMs}`
            : `${timerId}:x${t.expiredAt}`
        const atZero =
          t.startedAt !== null ? displayMsAt(t, clock.now()) === 0 : t.expiredAt !== null
        if (!atZero) continue
        // An expired timer from the server matches the run that just reached zero locally.
        const runKey = `${timerId}:end:${t.expiredAt ?? (t.startedAt ?? 0) + (t.durationMs - t.accumulatedMs)}`
        if (fired.current.has(runKey) || fired.current.has(key)) continue
        fired.current.add(runKey)
        fired.current.add(key)
        // Do not buzz for timers that were already expired when the page loaded.
        if (t.expiredAt !== null && clock.now() - t.expiredAt > 3000) continue
        if (sound.enabled) play(sport?.timerSounds?.[timerId] ?? 'buzzer', sound.volume)
      }
    }, 50)
    return () => clearInterval(id)
  }, [clock])
}
