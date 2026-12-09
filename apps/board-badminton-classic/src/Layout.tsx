import { IconBallTennis } from '@tabler/icons-preact'
import type { TeamSide } from '@sync-board/core'
import {
  currentGame,
  currentGameWinner,
  matchWinner,
  gamesWonBy,
  serveCourt,
  type BadmintonState,
} from '@sync-board/core/sports/badminton'
import { teamName, type LayoutProps } from '@sync-board/ui'

function Side({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<BadmintonState>, 'state' | 't'>) {
  const s = state.sport
  const color = state.teams![side].color
  const serving = s.serving === side
  return (
    <section
      data-side={side}
      class={`bm-team bm-${side} flex flex-col items-center justify-center gap-[1.5cqmin] min-w-0`}
    >
      <div data-swipe="serve" class="flex items-center gap-[1.5cqmin] max-w-full">
        <span class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]" style={{ background: color }} />
        <h2 class="bm-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <div class="relative">
        <span
          data-swipe="score"
          class="inline-block bm-score font-board font-bold tabular-nums leading-none"
        >
          {currentGame(s)[side]}
        </span>
        <IconBallTennis
          class={`bm-serve absolute top-[8%] text-board-accent ${side === 'home' ? '-left-[0.9em]' : '-right-[0.9em]'} ${serving ? '' : 'invisible'}`}
          size="1em"
          aria-label={serving ? t('badminton.serve') : undefined}
        />
      </div>
      <div class="bm-meta flex items-center gap-[3cqmin] text-board-muted">
        <span data-swipe="games">
          {t('badminton.games')} <b class="font-board text-board-fg">{gamesWonBy(s)[side]}</b>
        </span>
        {serving && s.options.serveRule === 'winner' && (
          <span>
            {t(serveCourt(s) === 'right' ? 'badminton.court.right' : 'badminton.court.left')}
          </span>
        )}
      </div>
    </section>
  )
}

export function BadmintonClassic({ state, t }: LayoutProps<BadmintonState>) {
  const s = state.sport
  const status = matchWinner(s)
    ? t('badminton.matchWon')
    : currentGameWinner(s)
      ? t('badminton.gameWon')
      : t('badminton.gameN', { n: s.games.length })
  return (
    <div class="bm-grid h-full w-full p-[3cqmin]">
      <Side side="home" state={state} t={t} />
      <section class="bm-center flex flex-col items-center justify-center gap-[2cqmin]">
        <div data-swipe="status" class="bm-status font-semibold">
          {status}
        </div>
        <ol class="bm-history flex flex-col items-center gap-[0.6cqmin] text-board-muted tabular-nums font-board">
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
