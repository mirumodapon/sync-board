import { IconStarFilled, IconTrophy } from '@tabler/icons-preact'
import { ranked, type LeaderboardState } from '@sync-board/core/sports/leaderboard'
import { useTicker, type LayoutProps } from '@sync-board/ui'

/** Rows on one page; more entries rotate through pages. */
const PER_PAGE = 10
const PAGE_MS = 8000

export function LeaderboardClassic({ state, clock, t }: LayoutProps<LeaderboardState>) {
  const s = state.sport
  const list = ranked(s)
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const now = useTicker(clock, 1000, pages > 1)
  // A spotlighted entry keeps its page on screen.
  const lit = list.findIndex((e) => e.id === s.highlight)
  const page = lit >= 0 ? Math.floor(lit / PER_PAGE) : Math.floor(now / PAGE_MS) % pages
  const rows = Math.min(PER_PAGE, Math.max(list.length, 4))
  const top = Math.max(1, ...list.map((e) => e.score))
  const bars = s.options.order === 'desc'
  // No medals while everyone is level (e.g. a fresh board where all are tied for first).
  const medals = list.some((e) => e.score !== list[0]!.score)

  return (
    <div class="lb-root h-full w-full flex flex-col p-[3cqmin] gap-[2cqmin]">
      <header class="flex items-center gap-[2cqmin] min-w-0">
        <IconTrophy class="lb-trophy shrink-0 text-board-accent" />
        <h1 class="lb-title font-bold truncate flex-1">{s.title || t('leaderboard.name')}</h1>
        {pages > 1 && (
          <span class="lb-page font-board text-board-muted tabular-nums">
            {t('leaderboard.page', { n: page + 1, total: pages })}
          </span>
        )}
      </header>
      {list.length === 0 && (
        <div class="flex-1 grid place-items-center lb-name text-board-muted">
          {t('leaderboard.empty')}
        </div>
      )}
      <ol class="lb-list relative flex-1 min-h-0" style={{ '--rows': rows }}>
        {list.map((e, i) => {
          const onPage = Math.floor(i / PER_PAGE) === page
          const medal = medals && e.rank <= 3 ? `lb-medal-${e.rank}` : ''
          return (
            <li
              key={e.id}
              data-item={e.id}
              data-swipe="entry"
              class={`lb-row ${medal} ${e.id === s.highlight ? 'lb-lit' : ''} ${onPage ? '' : 'lb-off'}`}
              style={{ '--i': i % PER_PAGE, '--c': e.color }}
              aria-hidden={!onPage}
            >
              {bars && (
                <span class="lb-bar" style={{ width: `${Math.max(0, (e.score / top) * 100)}%` }} />
              )}
              <span class="lb-rank font-board font-bold tabular-nums">{e.rank}</span>
              <span class="lb-swatch" />
              <span class={`lb-name font-semibold truncate ${e.name ? '' : 'text-board-muted'}`}>
                {e.name || t('leaderboard.entryN', { n: e.no })}
              </span>
              {e.id === s.highlight && <IconStarFilled class="lb-star text-board-accent" />}
              <span class="lb-score font-board font-bold tabular-nums">{e.score}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
