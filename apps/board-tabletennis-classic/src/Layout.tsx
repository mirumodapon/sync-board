import { IconBallTennis } from '@tabler/icons-preact'
import type { TeamSide } from '@sync-board/core'
import {
  currentGame,
  currentGameWinner,
  matchWinner,
  gamesWonBy,
  type TableTennisState,
} from '@sync-board/core/sports/tabletennis'
import { teamName, type LayoutProps } from '@sync-board/ui'

function Side({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<TableTennisState>, 'state' | 't'>) {
  const s = state.sport
  const color = state.teams![side].color
  const serving = s.serving === side
  return (
    <section
      data-side={side}
      class={`tt-team tt-${side} flex flex-col items-center justify-center gap-[1.5cqmin] min-w-0`}
    >
      <div data-swipe="serve" class="flex items-center gap-[1.5cqmin] max-w-full">
        <span class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]" style={{ background: color }} />
        <h2 class="tt-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <div class="relative">
        <span
          data-swipe="score"
          class="inline-block tt-score font-board font-bold tabular-nums leading-none"
        >
          {currentGame(s)[side]}
        </span>
        <IconBallTennis
          class={`tt-serve absolute top-[8%] text-board-accent ${side === 'home' ? '-left-[0.9em]' : '-right-[0.9em]'} ${serving ? '' : 'invisible'}`}
          size="1em"
          aria-label={serving ? t('tabletennis.serve') : undefined}
        />
      </div>
      <div class="tt-meta flex items-center gap-[3cqmin] text-board-muted">
        <span data-swipe="games">
          {t('tabletennis.games')} <b class="font-board text-board-fg">{gamesWonBy(s)[side]}</b>
        </span>
      </div>
    </section>
  )
}

export function TableTennisClassic({ state, t }: LayoutProps<TableTennisState>) {
  const s = state.sport
  const status = matchWinner(s)
    ? t('tabletennis.matchWon')
    : currentGameWinner(s)
      ? t('tabletennis.gameWon')
      : t('tabletennis.gameN', { n: s.games.length })
  return (
    <div class="tt-grid h-full w-full p-[3cqmin]">
      <Side side="home" state={state} t={t} />
      <section class="tt-center flex flex-col items-center justify-center gap-[2cqmin]">
        <div data-swipe="status" class="tt-status font-semibold">
          {status}
        </div>
        <ol class="tt-history flex flex-col items-center gap-[0.6cqmin] text-board-muted tabular-nums font-board">
          {s.games.slice(0, -1).map((g, i) => (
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
