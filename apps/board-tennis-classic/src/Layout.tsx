import type { TeamSide } from '@sync-board/core'
import {
  pointLabel,
  tennisScore,
  tennisStatus,
  type TennisState,
} from '@sync-board/core/sports/tennis'
import { teamName, type LayoutProps } from '@sync-board/ui'

export function TennisClassic({ state, t }: LayoutProps<TennisState>) {
  const s = state.sport
  const sc = tennisScore(s)
  const status = tennisStatus(state)
  const sets = sc.sets
  const row = (side: TeamSide) => {
    const won = sc.winner === side
    return (
      <div class="tn-row contents" data-side={side}>
        <span class={`tn-serve ${sc.server === side && !sc.winner ? '' : 'invisible'}`} />
        <span data-swipe="serve" class="tn-name flex items-center gap-[1.5cqmin] min-w-0">
          <span
            class="shrink-0 rounded-[0.5cqmin] w-[1.2cqmin] self-stretch"
            style={{ background: state.teams![side].color }}
          />
          <span class={`truncate ${won ? 'text-board-accent' : ''}`}>
            {teamName(state, side, t)}
          </span>
        </span>
        {sets.map((g, i) => (
          <span
            key={i}
            class={`tn-set font-board tabular-nums ${g[side] > g[side === 'home' ? 'away' : 'home'] ? 'text-board-fg' : 'text-board-muted'}`}
          >
            {g[side]}
          </span>
        ))}
        {!sc.winner && (
          <span class="tn-games font-board tabular-nums font-bold">{sc.games[side]}</span>
        )}
        {!sc.winner && (
          <span data-swipe="score" class="inline-block tn-points font-board tabular-nums font-bold">
            {pointLabel(sc, side, s.options.noAd)}
          </span>
        )}
      </div>
    )
  }
  const live = sc.winner ? 0 : 2
  return (
    <div class="tn-root h-full w-full flex flex-col items-center justify-center gap-[4cqmin] p-[3cqmin]">
      <div
        class="tn-grid"
        style={{
          // (repeat(0, …) is invalid CSS, so list the columns one by one)
          gridTemplateColumns: [
            'auto',
            'minmax(0, 1fr)',
            ...sets.map(() => 'auto'),
            ...(live ? ['auto', 'auto'] : []),
          ].join(' '),
        }}
      >
        {row('home')}
        {row('away')}
      </div>
      <div class="tn-status font-semibold text-board-accent min-h-[1.2em]">
        {status ? t.ref(status) : ''}
      </div>
    </div>
  )
}
