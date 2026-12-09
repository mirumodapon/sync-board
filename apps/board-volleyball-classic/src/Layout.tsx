import { IconBallVolleyball } from '@tabler/icons-preact'
import type { TeamSide } from '@sync-board/core'
import {
  currentSet,
  currentSetWinner,
  matchWinner,
  setsWon,
  type VolleyballState,
} from '@sync-board/core/sports/volleyball'
import { teamName, type LayoutProps } from '@sync-board/ui'

function Side({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<VolleyballState>, 'state' | 't'>) {
  const s = state.sport
  const color = state.teams![side].color
  const serving = s.serving === side
  return (
    <section
      data-side={side}
      class={`vb-team vb-${side} flex flex-col items-center justify-center gap-[1.5cqmin] min-w-0`}
    >
      <div data-swipe="serve" class="flex items-center gap-[1.5cqmin] max-w-full">
        <span class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]" style={{ background: color }} />
        <h2 class="vb-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <div class="relative">
        <span
          data-swipe="score"
          class="inline-block vb-score font-board font-bold tabular-nums leading-none"
        >
          {currentSet(s)[side]}
        </span>
        <IconBallVolleyball
          class={`vb-serve absolute top-[8%] text-board-accent ${side === 'home' ? '-left-[0.9em]' : '-right-[0.9em]'} ${serving ? '' : 'invisible'}`}
          size="1em"
          aria-label={serving ? t('volleyball.serve') : undefined}
        />
      </div>
      <div class="vb-meta flex items-center gap-[3cqmin] text-board-muted">
        <span data-swipe="sets">
          {t('volleyball.sets')} <b class="font-board text-board-fg">{setsWon(s)[side]}</b>
        </span>
        {/* One light per timeout; it lights up once the timeout has been used. */}
        <span
          data-swipe="timeouts"
          class="vb-timeouts flex gap-[0.6cqmin] py-[1cqmin]"
          aria-label={String(Math.max(0, s.options.timeoutsPerSet - s.timeoutsLeft[side]))}
        >
          {Array.from(
            { length: Math.max(s.options.timeoutsPerSet, s.timeoutsLeft[side]) },
            (_, i) => (
              <span
                key={i}
                class={`inline-block rounded-full size-[2cqmin] ${i < s.options.timeoutsPerSet - s.timeoutsLeft[side] ? 'bg-board-accent' : 'bg-board-muted/30'}`}
              />
            ),
          )}
        </span>
      </div>
    </section>
  )
}

export function VolleyballClassic({ state, t }: LayoutProps<VolleyballState>) {
  const s = state.sport
  const status = matchWinner(s)
    ? t('volleyball.matchWon')
    : currentSetWinner(s)
      ? t('volleyball.setWon')
      : t('volleyball.setN', { n: s.sets.length })
  return (
    <div class="vb-grid h-full w-full p-[3cqmin]">
      <Side side="home" state={state} t={t} />
      <section class="vb-center flex flex-col items-center justify-center gap-[2cqmin]">
        <div data-swipe="status" class="vb-status font-semibold">
          {status}
        </div>
        <ol class="vb-history flex flex-col items-center gap-[0.6cqmin] text-board-muted tabular-nums font-board">
          {s.sets.slice(0, -1).map((g, i) => (
            <li key={i}>
              <span class={g.home > g.away ? 'text-board-fg font-bold' : ''}>{g.home}</span>
              {' – '}
              <span class={g.away > g.home ? 'text-board-fg font-bold' : ''}>{g.away}</span>
            </li>
          ))}
        </ol>
      </section>
      <Side side="away" state={state} t={t} />
    </div>
  )
}
