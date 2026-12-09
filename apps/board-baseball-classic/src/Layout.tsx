import type { TeamSide } from '@sync-board/core'
import {
  baseballStatus,
  gameOver,
  inningOf,
  inningsShown,
  isTop,
  totalRuns,
  type BaseballState,
} from '@sync-board/core/sports/baseball'
import { teamShort, type LayoutProps } from '@sync-board/ui'

const Dots = ({ n, max, cls, label }: { n: number; max: number; cls: string; label: string }) => (
  <span class="bb2-dots flex gap-[0.6cqmin]" aria-label={`${label} ${n}`}>
    {Array.from({ length: max }, (_, i) => (
      <span key={i} class={`bb2-dot ${i < n ? cls : ''}`} />
    ))}
  </span>
)

export function BaseballClassic({ state, t }: LayoutProps<BaseballState>) {
  const s = state.sport
  const n = inningsShown(s)
  const cur = inningOf(s) - 1
  const over = gameOver(s)
  // Bottom of the last inning not played because the home team already led.
  const skipped = (i: number) =>
    over === 'home' && i === cur && !isTop(s) && i + 1 >= s.options.innings && !s.runs.home[i]
  const row = (side: TeamSide) => (
    <tr data-side={side} class={over === side ? 'bb2-winner' : ''}>
      <th class="bb2-team">
        <span class="bb2-swatch" style={{ background: state.teams![side].color }} />
        {teamShort(state, side, t)}
      </th>
      {Array.from({ length: n }, (_, i) => {
        const v = s.runs[side][i]
        const live = i === cur && (side === 'away') === isTop(s) && !over
        return (
          <td key={i} class={`bb2-cell ${live ? 'bb2-live' : ''}`}>
            {skipped(i) && side === 'home' ? 'X' : (v ?? '')}
          </td>
        )
      })}
      <td data-swipe="runs" class="bb2-total bb2-r">
        {totalRuns(s, side)}
      </td>
      <td data-swipe="hits" class="bb2-total">
        {s.hits[side]}
      </td>
      <td data-swipe="errors" class="bb2-total">
        {s.errors[side]}
      </td>
    </tr>
  )
  return (
    <div class="bb2-root h-full w-full flex flex-col items-center justify-center gap-[5cqmin] p-[3cqmin]">
      <table class="bb2-table font-board tabular-nums">
        <thead>
          <tr>
            <th />
            {Array.from({ length: n }, (_, i) => (
              <th key={i} class={i === cur && !over ? 'text-board-accent' : ''}>
                {i + 1}
              </th>
            ))}
            <th class="bb2-total">{t('baseball.lineR')}</th>
            <th class="bb2-total">{t('baseball.lineH')}</th>
            <th class="bb2-total">{t('baseball.lineE')}</th>
          </tr>
        </thead>
        <tbody>
          {row('away')}
          {row('home')}
        </tbody>
      </table>
      <div class="bb2-situation flex items-center justify-center gap-[6cqmin]">
        <div data-swipe="inning" class="bb2-inning font-bold flex items-center gap-[1.5cqmin]">
          {!over && <span class="bb2-arrow text-board-accent">{isTop(s) ? '▲' : '▼'}</span>}
          {t.ref(baseballStatus(state))}
        </div>
        {!over && (
          <>
            <div class="bb2-count grid gap-x-[1.5cqmin] gap-y-[1cqmin] items-center">
              <span class="text-board-muted">B</span>
              <span data-swipe="balls">
                <Dots n={s.balls} max={3} cls="bb2-ball" label={t('baseball.balls')} />
              </span>
              <span class="text-board-muted">S</span>
              <span data-swipe="strikes">
                <Dots n={s.strikes} max={2} cls="bb2-strike" label={t('baseball.strikes')} />
              </span>
              <span class="text-board-muted">O</span>
              <span data-swipe="outs">
                <Dots n={s.outs} max={2} cls="bb2-out" label={t('baseball.outs')} />
              </span>
            </div>
            <div class="bb2-diamond" aria-label={t('baseball.inning')}>
              {/* 2nd on top, 3rd on the left, 1st on the right */}
              {([1, 2, 0] as const).map((b) => (
                <span
                  key={b}
                  data-swipe="base"
                  data-item={b}
                  class={`bb2-base bb2-base-${b + 1} ${s.bases[b] ? 'bb2-on' : ''}`}
                  aria-label={`${t(`baseball.base${b + 1}` as 'baseball.base1')}${s.bases[b] ? ' ●' : ''}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
