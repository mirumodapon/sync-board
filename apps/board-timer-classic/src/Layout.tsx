import { IconPlayerPause } from '@tabler/icons-preact'
import { isRunning } from '@sync-board/core'
import { Clock, type LayoutProps } from '@sync-board/ui'
import type { TimerSportState } from '@sync-board/core'

export function TimerClassic({ state, clock, t, transparent }: LayoutProps<TimerSportState>) {
  const timer = state.timers.main!
  const paused = !isRunning(timer) && timer.accumulatedMs !== 0 && timer.expiredAt === null
  const title = state.sport.title
  return (
    <div
      class={`h-full flex flex-col items-center justify-center gap-[2cqh] ${transparent ? 'text-board-fg [text-shadow:0_0_1cqh_#000a]' : ''}`}
    >
      {title && (
        <div
          class="text-board-muted font-semibold text-center px-[4cqw] leading-tight"
          style={{ fontSize: 'calc(min(7cqw, 10cqh) * var(--sb-font-scale, 1))' }}
        >
          {title}
        </div>
      )}
      <Clock
        timer={timer}
        clock={clock}
        alertBelowMs={timer.direction === 'down' ? 10_000 : undefined}
        swipe="main"
        class="font-bold leading-none"
      />
      <div
        class="h-[8cqh] flex items-center gap-[1cqw] text-board-muted"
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
