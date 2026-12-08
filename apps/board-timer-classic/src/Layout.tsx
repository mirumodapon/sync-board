import { IconPlayerPause } from '@tabler/icons-preact'
import { displayMsAt, isRunning, timerDisplay } from '@sync-board/core'
import { Clock, useTicker, type LayoutProps } from '@sync-board/ui'
import type { TimerSportState } from '@sync-board/core'

// Hue (oklch) from full time to no time left: green → red.
const GREEN = 145
const RED = 25

export function TimerClassic({ state, clock, t, transparent }: LayoutProps<TimerSportState>) {
  const timer = state.timers.main!
  const paused = !isRunning(timer) && timer.accumulatedMs !== 0 && timer.expiredAt === null
  const title = state.sport.title
  const display = timerDisplay(state.sport)
  const countdown = timer.direction === 'down' && timer.durationMs !== null
  const tinted = countdown && !transparent && (display.gradient || display.flashBelowMs > 0)
  const now = useTicker(clock, 200, tinted && isRunning(timer))
  const ms = displayMsAt(timer, now)

  let background: string | undefined
  if (countdown && display.gradient && !transparent) {
    const left = Math.max(0, Math.min(1, ms / timer.durationMs!))
    background = `oklch(0.55 0.16 ${RED + (GREEN - RED) * left})`
  }
  // Only once the countdown is under way (or over): a short timer must not flash before it starts.
  const started = isRunning(timer) || ms < timer.durationMs! || timer.expiredAt !== null
  const flashing =
    countdown && started && !transparent && display.flashBelowMs > 0 && ms <= display.flashBelowMs
  return (
    <div
      class={`tm-root h-full flex flex-col items-center justify-center gap-[2cqh] ${transparent ? 'text-board-fg [text-shadow:0_0_1cqh_#000a]' : ''} ${background ? 'tm-tinted' : ''} ${flashing ? 'tm-flash' : ''}`}
      style={background ? { background } : undefined}
    >
      {title && (
        <div
          class="tm-title text-board-muted font-semibold text-center px-[4cqw] leading-tight"
          style={{ fontSize: 'calc(min(7cqw, 10cqh) * var(--sb-font-scale, 1))' }}
        >
          {title}
        </div>
      )}
      <Clock
        timer={timer}
        clock={clock}
        // On a coloured background the alert colour would vanish into the red.
        alertBelowMs={timer.direction === 'down' && !background && !flashing ? 10_000 : undefined}
        secondsBelowMs={display.hideMinutes ? 60_000 : undefined}
        swipe="main"
        class="font-bold leading-none"
      />
      <div
        class="tm-status h-[8cqh] flex items-center gap-[1cqw] text-board-muted"
        style={{ fontSize: 'min(5cqw, 6cqh)' }}
      >
        {paused && (
          <>
            <IconPlayerPause size="1em" />
            {t('common.pause')}
          </>
        )}
        {timer.expiredAt !== null && (
          <span class="text-board-alert font-bold">{t('board.timeUp')}</span>
        )}
      </div>
    </div>
  )
}
