import type { TeamSide } from '@sync-board/core'
import type { ScoreboardState } from '@sync-board/core/sports/scoreboard'
import { teamName, type LayoutProps } from '@sync-board/ui'

function Side({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<ScoreboardState>, 'state' | 't'>) {
  const s = state.sport
  const color = state.teams![side].color
  return (
    <section
      data-side={side}
      class={`sc-team sc-${side} flex flex-col items-center justify-center gap-[1.5cqmin] min-w-0`}
    >
      <div class="flex items-center gap-[1.5cqmin] max-w-full">
        <span class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]" style={{ background: color }} />
        <h2 class="sc-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <span
        data-swipe="score"
        class="inline-block sc-score font-board font-bold tabular-nums leading-none"
      >
        {s.score[side]}
      </span>
      <div class="sc-meta text-board-muted">
        {t('scoreboard.games')}{' '}
        <b data-swipe="games" class="sc-games font-board text-board-fg">
          {s.games[side]}
        </b>
      </div>
    </section>
  )
}

export function ScoreboardClassic({ state, t }: LayoutProps<ScoreboardState>) {
  return (
    <div class="sc-grid h-full w-full p-[3cqmin]">
      <Side side="home" state={state} t={t} />
      <section class="sc-center flex flex-col items-center justify-center gap-[1cqmin]">
        <div class="sc-match-label font-semibold text-board-muted">{t('scoreboard.match')}</div>
        <div
          data-swipe="match"
          class="sc-match font-board font-bold tabular-nums leading-none text-board-accent"
        >
          {state.sport.match}
        </div>
      </section>
      <Side side="away" state={state} t={t} />
    </div>
  )
}
