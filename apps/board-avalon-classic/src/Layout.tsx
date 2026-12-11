import { IconCheck, IconCrown, IconX } from '@tabler/icons-preact'
import {
  currentQuest,
  failsNeeded,
  MAX_REJECTS,
  phaseLabel,
  QUESTS,
  sides,
  talkOn,
  teamSize,
  type AvalonState,
} from '@sync-board/core/sports/avalon'
import { Clock, type LayoutProps } from '@sync-board/ui'

function Quest({ s, i, t }: { s: AvalonState; i: number } & Pick<LayoutProps, 't'>) {
  const result = s.quests[i]
  const players = s.options.players
  const live = s.phase !== 'over' && s.phase !== 'assassin' && currentQuest(s) === i
  const state = result ? (result.success ? 'good' : 'evil') : live ? 'live' : 'todo'
  return (
    // Solo boards: tap to go round not played → success → fail.
    <li
      class="av-quest flex flex-col items-center gap-[1cqmin] min-w-0"
      data-state={state}
      data-swipe="quest"
      data-item={String(i)}
    >
      <div class="av-quest-label text-board-muted font-semibold whitespace-nowrap">
        {t('avalon.questN', { n: i + 1 })}
      </div>
      <div class="av-circle grid place-items-center rounded-full font-board font-bold leading-none">
        {result ? (
          result.success ? (
            <IconCheck class="av-mark" stroke={3} />
          ) : (
            <IconX class="av-mark" stroke={3} />
          )
        ) : (
          teamSize(players, i)
        )}
      </div>
      <div class="av-quest-note text-board-muted whitespace-nowrap">
        {result
          ? // A tapped result has no card count.
            result.fails === null
            ? ' '
            : t('avalon.failCards', { n: result.fails })
          : failsNeeded(players, i) > 1
            ? t('avalon.twoFails')
            : ' '}
      </div>
    </li>
  )
}

export function AvalonClassic({ state, clock, t, solo }: LayoutProps<AvalonState>) {
  const s = state.sport
  const [good, evil] = sides(s.options.players)
  const over = s.phase === 'over'
  return (
    <div class="av-root h-full w-full flex flex-col justify-between p-[4cqmin] pb-[max(4cqmin,3rem)] gap-[2cqmin]">
      <header class="av-header flex items-start justify-between gap-[3cqmin]">
        <div class="min-w-0">
          <h1
            // Solo boards: once three quests succeeded, tap for the assassin's pick.
            data-swipe="phase"
            class={`av-phase font-bold leading-tight ${over ? (s.winner === 'good' ? 'av-good-text' : 'text-board-alert') : ''}`}
          >
            {t.ref(phaseLabel(s))}
          </h1>
          {over && s.reason && (
            <div class="av-reason text-board-muted">{t(`avalon.reason.${s.reason}`)}</div>
          )}
        </div>
        {talkOn(s) && (
          <div class="av-talk flex flex-col items-end shrink-0">
            <div class="av-small text-board-muted">{t('avalon.talk')}</div>
            <Clock
              timer={state.timers.talk!}
              clock={clock}
              swipe="talk"
              class="av-clock font-bold leading-none"
            />
          </div>
        )}
      </header>

      <ol class="av-quests grid grid-cols-5 items-start gap-[2cqmin]">
        {Array.from({ length: QUESTS }, (_, i) => (
          <Quest key={i} s={s} i={i} t={t} />
        ))}
      </ol>

      {/* Solo boards: tap to add a rejected team (back to none after five). */}
      <section data-swipe="rejects" class="flex flex-col items-center gap-[1.5cqmin]">
        <div class="av-small text-board-muted font-semibold">{t('avalon.rejects')}</div>
        <ol class="flex gap-[2.5cqmin]">
          {Array.from({ length: MAX_REJECTS }, (_, i) => (
            <li
              key={i}
              class="av-reject grid place-items-center rounded-full font-board font-bold"
              data-on={i < s.rejects ? '' : undefined}
              data-last={i === MAX_REJECTS - 1 ? '' : undefined}
            >
              {i + 1}
            </li>
          ))}
        </ol>
      </section>

      <footer class="av-small flex flex-wrap items-center justify-between gap-x-[4cqmin] gap-y-[1cqmin] text-board-muted">
        <span>
          {t('avalon.playersN', { n: s.options.players })} · {t('avalon.sides', { good, evil })}
        </span>
        {!over && !solo && (
          <span class="flex items-center gap-[1cqmin] text-board-fg font-semibold">
            <IconCrown size="1.2em" class="text-board-accent" />
            {t('avalon.leaderSeat', { n: s.leader })}
          </span>
        )}
      </footer>
    </div>
  )
}
