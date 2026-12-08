import { useEffect, useRef } from 'preact/hooks'
import { IconCaretLeftFilled, IconCaretRightFilled } from '@tabler/icons-preact'
import {
  basketballDisplay,
  inBonus,
  isRunning,
  periodLabel,
  shotClockVisible,
  timeoutsAllowed,
  type BasketballState,
  type TeamSide,
} from '@sync-board/core'
import { Clock, teamName, useTicker, type LayoutProps } from '@sync-board/ui'

/** Re-checks every 200 ms while the game clock runs (it can drop below the shot clock). */
function useShotVisible(state: LayoutProps<BasketballState>['state'], clock: LayoutProps['clock']) {
  const now = useTicker(clock, 200, isRunning(state.timers.game!))
  return shotClockVisible(state, now)
}

/** Re-triggers a CSS animation whenever `value` changes. */
function Bump({ value, swipe, class: cls }: { value: number; swipe?: string; class?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) return void (first.current = false)
    const el = ref.current
    el?.classList.remove('bb-bump')
    void el?.offsetWidth
    el?.classList.add('bb-bump')
  }, [value])
  return (
    <span ref={ref} data-swipe={swipe} class={cls}>
      {value}
    </span>
  )
}

function Dots({
  n,
  max,
  class: cls,
  kind = 'bb-timeouts',
  swipe,
}: {
  n: number
  max: number
  class: string
  kind?: string
  swipe?: string
}) {
  return (
    <span class={`${kind} flex gap-[0.6cqmin]`} aria-label={String(n)} data-swipe={swipe}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          class={`inline-block rounded-full size-[2.2cqmin] ${i < n ? cls : 'bg-board-muted/30'}`}
        />
      ))}
    </span>
  )
}

function Team({
  side,
  s,
  t,
  state,
}: { side: TeamSide } & Pick<LayoutProps<BasketballState>, 't' | 'state'> & {
    s: BasketballState
  }) {
  const team = state.teams![side]
  const display = basketballDisplay(s)
  const bonus = display.bonus && inBonus(s, side)
  const limit = s.options.teamFoulLimit
  return (
    <section
      data-side={side}
      class={`bb-team bb-${side} flex flex-col items-center justify-center min-w-0`}
    >
      <div class="flex items-center gap-[1.5cqmin] max-w-full">
        <span
          class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]"
          style={{ background: team.color }}
        />
        <h2 class="bb-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <Bump
        value={s.score[side]}
        swipe="score"
        class="bb-score inline-block font-board font-bold tabular-nums leading-none"
      />
      <div class="bb-stats flex items-center gap-[3cqmin] text-board-muted">
        <span class="flex items-center gap-[1cqmin]">
          {t('basketball.fouls')}
          {display.foulLights ? (
            // One light per foul up to the limit; they turn to the alert colour in the bonus.
            <Dots
              n={Math.min(s.teamFouls[side], limit)}
              max={limit}
              kind="bb-fouls"
              swipe="fouls"
              class={bonus ? 'bg-board-alert' : 'bg-board-fg'}
            />
          ) : (
            <b
              data-swipe="fouls"
              class={`font-board tabular-nums ${bonus ? 'text-board-alert' : 'text-board-fg'}`}
            >
              {s.teamFouls[side]}
            </b>
          )}
          {bonus && <span class="text-board-alert font-semibold">{t('basketball.bonus')}</span>}
        </span>
        <span class="flex items-center gap-[1cqmin]">
          {t('basketball.timeouts')}
          {/* Lights up as timeouts are used. */}
          <Dots
            n={Math.max(0, timeoutsAllowed(s) - s.timeoutsLeft[side])}
            max={Math.max(timeoutsAllowed(s), s.timeoutsLeft[side])}
            class="bg-board-accent"
          />
        </span>
      </div>
    </section>
  )
}

export function BasketballClassic({ state, clock, t }: LayoutProps<BasketballState>) {
  const s = state.sport
  const game = state.timers.game!
  const shot = state.timers.shot!
  const shotVisible = useShotVisible(state, clock)
  return (
    <div class="bb-grid h-full w-full p-[3cqmin]">
      <Team side="home" s={s} t={t} state={state} />
      <section class="bb-center flex flex-col items-center justify-center gap-[1.5cqmin]">
        <Clock
          timer={game}
          clock={clock}
          tenthsBelowMs={60_000}
          alertBelowMs={0}
          swipe="game"
          class="bb-game font-bold leading-none"
        />
        <div class="flex items-center gap-[4cqmin]">
          <span
            class={`bb-arrow ${s.possession === 'home' ? 'text-board-accent' : 'text-board-muted/25'}`}
          >
            <IconCaretLeftFilled size="1em" />
          </span>
          <div class={`bb-shotbox flex flex-col items-center ${shotVisible ? '' : 'invisible'}`}>
            <span class="bb-label text-board-muted">{t('basketball.shotClock')}</span>
            <Clock
              timer={shot}
              clock={clock}
              tenthsBelowMs={5_000}
              alertBelowMs={5_000}
              secondsOnly
              swipe="shot"
              class="bb-shot font-bold leading-none text-board-accent"
            />
          </div>
          <span
            class={`bb-arrow ${s.possession === 'away' ? 'text-board-accent' : 'text-board-muted/25'}`}
          >
            <IconCaretRightFilled size="1em" />
          </span>
        </div>
        <div class="bb-period font-semibold">
          {s.phase === 'final'
            ? t('basketball.final')
            : s.phase === 'break'
              ? `${t.ref(periodLabel(s))} · ${t('basketball.break')}`
              : t.ref(periodLabel(s))}
        </div>
      </section>
      <Team side="away" s={s} t={t} state={state} />
    </div>
  )
}
