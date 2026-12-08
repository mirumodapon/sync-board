import {
  basketballDisplay,
  inBonus,
  isRunning,
  periodLabel,
  shotClockVisible,
  type BasketballState,
  type TeamSide,
} from '@sync-board/core'
import { Clock, readableOn, teamShort, useTicker, type LayoutProps } from '@sync-board/ui'

/** Re-checks every 200 ms while the game clock runs (it can drop below the shot clock). */
function useShotVisible(state: LayoutProps<BasketballState>['state'], clock: LayoutProps['clock']) {
  const now = useTicker(clock, 200, isRunning(state.timers.game!))
  return shotClockVisible(state, now)
}

function TeamCell({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<BasketballState>, 'state' | 't'>) {
  const s = state.sport
  const color = state.teams![side].color
  return (
    <div data-side={side} class="ov-team flex items-stretch">
      <div
        class="ov-name flex items-center px-[1.2em] font-bold uppercase tracking-wide"
        style={{ background: color, color: readableOn(color) }}
      >
        {teamShort(state, side, t)}
        {s.possession === side && <span class="ml-[0.5em] text-[0.7em]">●</span>}
      </div>
      <div
        data-swipe="score"
        class="ov-score flex items-center justify-center min-w-[2.6em] px-[0.5em] font-board font-bold tabular-nums bg-base-100 text-base-content"
      >
        {s.score[side]}
      </div>
      <div class="flex flex-col justify-center gap-[0.15em] px-[0.5em] bg-base-200 text-[0.45em] leading-none">
        <span
          class={`flex items-center gap-[0.25em] ${basketballDisplay(s).bonus && inBonus(s, side) ? 'text-error font-bold' : 'opacity-70'}`}
        >
          F
          {basketballDisplay(s).foulLights ? (
            <span class="ov-fouls flex gap-[0.15em]" aria-label={String(s.teamFouls[side])}>
              {Array.from({ length: s.options.teamFoulLimit }, (_, i) => (
                <span
                  key={i}
                  class={`inline-block size-[0.6em] rounded-full ${i < s.teamFouls[side] ? 'bg-current' : 'bg-current/25'}`}
                />
              ))}
            </span>
          ) : (
            s.teamFouls[side]
          )}
        </span>
        <span class="opacity-70">TO {s.timeoutsLeft[side]}</span>
      </div>
    </div>
  )
}

export function BasketballOverlay({ state, clock, t }: LayoutProps<BasketballState>) {
  const s = state.sport
  const shotVisible = useShotVisible(state, clock)
  return (
    <div class="h-full w-full flex items-end p-[3cqh]">
      <div class="ov-bar flex items-stretch rounded-[0.3em] overflow-hidden shadow-xl">
        <TeamCell side="home" state={state} t={t} />
        <TeamCell side="away" state={state} t={t} />
        <div class="flex items-center gap-[0.6em] px-[0.8em] bg-base-300 text-base-content">
          <span class="text-[0.55em] font-semibold opacity-80 whitespace-nowrap">
            {s.phase === 'final' ? t('basketball.final') : t.ref(periodLabel(s))}
          </span>
          <Clock
            timer={state.timers.game!}
            clock={clock}
            tenthsBelowMs={60_000}
            alertBelowMs={0}
            swipe="game"
            class="font-bold tabular-nums"
          />
          {shotVisible && (
            <Clock
              timer={state.timers.shot!}
              clock={clock}
              tenthsBelowMs={5_000}
              alertBelowMs={5_000}
              secondsOnly
              swipe="shot"
              class="text-[0.8em] font-bold tabular-nums min-w-[1.8em] text-center rounded-[0.2em] bg-base-100 px-[0.2em]"
            />
          )}
        </div>
      </div>
    </div>
  )
}
