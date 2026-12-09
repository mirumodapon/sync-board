import type { TeamSide } from '@sync-board/core'
import {
  callout,
  gamesWon,
  pickleballScore,
  pickleballStatus,
  type PickleballState,
} from '@sync-board/core/sports/pickleball'
import { teamName, type LayoutProps } from '@sync-board/ui'

function Side({
  side,
  state,
  t,
}: { side: TeamSide } & Pick<LayoutProps<PickleballState>, 'state' | 't'>) {
  const s = state.sport
  const sc = pickleballScore(s)
  const serving = sc.serving === side && !sc.winner
  const showNo = s.options.doubles && !s.options.rally
  return (
    <section
      data-side={side}
      class={`pb-team pb-${side} flex flex-col items-center justify-center gap-[1.5cqmin] min-w-0`}
    >
      <div data-swipe="serve" class="flex items-center gap-[1.5cqmin] max-w-full">
        <span
          class="shrink-0 rounded-[0.6cqmin] size-[3.5cqmin]"
          style={{ background: state.teams![side].color }}
        />
        <h2 class="pb-name font-semibold truncate">{teamName(state, side, t)}</h2>
      </div>
      <span
        data-swipe="score"
        class="inline-block pb-score font-board font-bold tabular-nums leading-none"
      >
        {sc.score[side]}
      </span>
      <div class="pb-meta flex items-center gap-[3cqmin] text-board-muted">
        <span>
          {t('pickleball.games')} <b class="font-board text-board-fg">{gamesWon(sc)[side]}</b>
        </span>
        <span class={`pb-serving text-board-accent font-semibold ${serving ? '' : 'invisible'}`}>
          {showNo ? t('pickleball.serverN', { n: sc.serverNo }) : t('pickleball.serve')}
        </span>
      </div>
    </section>
  )
}

export function PickleballClassic({ state, t }: LayoutProps<PickleballState>) {
  const s = state.sport
  const sc = pickleballScore(s)
  return (
    <div class="pb-grid h-full w-full p-[3cqmin]">
      <Side side="home" state={state} t={t} />
      <section class="pb-center flex flex-col items-center justify-center gap-[2cqmin]">
        <div class="pb-status font-semibold">{t.ref(pickleballStatus(state))}</div>
        {!sc.winner && <div class="pb-call font-board font-bold tabular-nums">{callout(s)}</div>}
        <ol class="pb-history flex flex-col items-center gap-[0.6cqmin] text-board-muted tabular-nums font-board">
          {sc.games.map((g, i) => (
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
