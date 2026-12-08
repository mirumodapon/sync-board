import {
  IconChevronDown,
  IconMinus,
  IconPlus,
  IconRefresh,
  IconStarFilled,
  IconTrash,
  IconUserPlus,
} from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import {
  MAX_ENTRIES,
  entryName,
  ranked,
  type LeaderboardState,
  type RankedEntry,
} from '@sync-board/core/sports/leaderboard'
import { ColorPicker } from '../../components/ColorPicker.tsx'
import { confirmDialog } from '../../components/Dialog.tsx'
import { useT } from '../../i18n.ts'
import { registerCustomControl, type CustomControlProps } from '../ControlPanel.tsx'
import { GuardedButton } from '../HoldButton.tsx'
import { text } from '../util.ts'

/** A text field that sends its value when it loses focus or on Enter. */
function CommitInput(props: {
  value: string
  onCommit: (v: string) => void
  class: string
  placeholder?: string
  maxLength?: number
  label?: string
  numeric?: boolean
}) {
  const { value, onCommit } = props
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const common = {
    class: props.class,
    placeholder: props.placeholder ?? '',
    maxLength: props.maxLength ?? 200,
    'aria-label': props.label ?? props.placeholder ?? '',
    value: draft,
    onInput: (e: Event) => setDraft((e.currentTarget as HTMLInputElement).value),
    onBlur: () => {
      if (draft !== value) onCommit(draft)
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur()
    },
  }
  return props.numeric ? <input type="number" {...common} /> : <input type="text" {...common} />
}

const MEDAL = ['bg-[#e5b300] text-black', 'bg-[#b8bcc6] text-black', 'bg-[#c27c3a] text-white']

function Row({
  e,
  s,
  medals,
  open,
  onToggle,
  run,
}: {
  e: RankedEntry
  s: LeaderboardState
  /** False while everyone is level: no medals yet. */
  medals: boolean
  open: boolean
  onToggle: () => void
  run: CustomControlProps['run']
}) {
  const t = useT()
  const step = s.options.step
  const name = text(entryName(e), t)
  const lit = s.highlight === e.id
  const score = (delta: number) => run({ type: 'entry.score', payload: { id: e.id, delta } })
  return (
    <li
      class={`rounded-box bg-base-200 border ${lit ? 'border-accent' : 'border-transparent'}`}
      data-entry={e.id}
    >
      <div class="flex items-center gap-1 p-1 pl-1.5">
        <button
          type="button"
          class="flex-1 min-w-0 flex items-center gap-2 text-left py-1.5 rounded-field"
          onClick={onToggle}
          aria-expanded={open}
        >
          <span
            class={`grid place-items-center shrink-0 size-7 rounded-full text-sm font-bold tabular-nums ${(medals && MEDAL[e.rank - 1]) || 'bg-base-300'}`}
            aria-label={`${t('leaderboard.rank')} ${e.rank}`}
          >
            {e.rank}
          </span>
          <span class="shrink-0 w-1.5 self-stretch rounded-full" style={{ background: e.color }} />
          <span class={`truncate font-semibold ${e.name ? '' : 'opacity-60'}`}>{name}</span>
          {lit && <IconStarFilled size={14} class="shrink-0 text-accent" />}
          <IconChevronDown
            size={16}
            class={`shrink-0 ml-auto opacity-40 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
        <GuardedButton
          class="btn btn-square btn-ghost"
          onRun={() => score(-step)}
          title={`${name} −${step}`}
        >
          <IconMinus size={18} />
        </GuardedButton>
        <span class="min-w-[3ch] text-center font-board text-2xl font-bold tabular-nums">
          {e.score}
        </span>
        <GuardedButton
          class="btn btn-square btn-primary"
          onRun={() => score(step)}
          title={`${name} +${step}`}
        >
          {step === 1 ? <IconPlus size={18} /> : <span class="text-sm">+{step}</span>}
        </GuardedButton>
      </div>
      {open && (
        <div class="grid gap-2 p-2 pt-0 sm:grid-cols-2">
          <label class="flex flex-col gap-1 text-xs">
            <span class="opacity-70">{t('leaderboard.rename')}</span>
            <CommitInput
              class="input input-sm w-full"
              value={e.name}
              placeholder={t('leaderboard.entryN', { n: e.no })}
              maxLength={40}
              onCommit={(v) => run({ type: 'entry.rename', payload: { id: e.id, name: v } })}
            />
          </label>
          <label class="flex flex-col gap-1 text-xs">
            <span class="opacity-70">{t('leaderboard.setScore')}</span>
            <CommitInput
              numeric
              class="input input-sm w-full tabular-nums"
              value={String(e.score)}
              label={`${name} ${t('leaderboard.setScore')}`}
              onCommit={(v) => {
                const n = Number(v)
                if (v.trim() !== '' && Number.isInteger(n))
                  run({ type: 'entry.set', payload: { id: e.id, score: n } })
              }}
            />
          </label>
          <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
            <ColorPicker
              value={e.color}
              label={t('leaderboard.color')}
              onChange={(color) => run({ type: 'entry.color', payload: { id: e.id, color } })}
            />
            <button
              type="button"
              class={`btn btn-sm ${lit ? 'btn-accent' : ''}`}
              onClick={() => run({ type: 'entry.highlight', payload: { id: lit ? null : e.id } })}
            >
              <IconStarFilled size={14} />
              {t(lit ? 'leaderboard.unspotlight' : 'leaderboard.spotlight')}
            </button>
            <span class="flex-1" />
            <button
              type="button"
              class="btn btn-sm btn-ghost text-error"
              onClick={async () => {
                if (
                  await confirmDialog({
                    title: t('leaderboard.remove'),
                    message: name,
                    danger: true,
                  })
                )
                  run({ type: 'entry.remove', payload: { id: e.id } })
              }}
            >
              <IconTrash size={16} />
              {t('leaderboard.remove')}
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

/** The leaderboard's control panel: title, ranked entries with −/+, add and reset. */
export function LeaderboardEntries({ state, run }: CustomControlProps) {
  const t = useT()
  const s = state.sport as LeaderboardState
  const [open, setOpen] = useState<string | null>(null)
  const list = ranked(s)
  const full = s.entries.length >= MAX_ENTRIES
  const medals = list.some((e) => e.score !== list[0]!.score)
  return (
    <div class="flex flex-col gap-3">
      <label class="flex items-center gap-2">
        <span class="text-sm opacity-70 shrink-0">{t('leaderboard.title')}</span>
        <CommitInput
          class="input input-sm flex-1 min-w-0"
          value={s.title}
          maxLength={60}
          placeholder={t('leaderboard.titlePlaceholder')}
          onCommit={(title) => run({ type: 'title.set', payload: { title } })}
        />
      </label>
      {list.length === 0 && <p class="opacity-60 text-center py-4">{t('leaderboard.empty')}</p>}
      <ul class="grid gap-2 md:grid-cols-2 md:items-start">
        {list.map((e) => (
          <Row
            key={e.id}
            e={e}
            s={s}
            medals={medals}
            open={open === e.id}
            onToggle={() => setOpen(open === e.id ? null : e.id)}
            run={run}
          />
        ))}
      </ul>
      <div class="flex flex-wrap gap-2 [&>*]:flex-[1_1_10rem]">
        <button
          type="button"
          class="btn"
          disabled={full}
          title={full ? t('leaderboard.full', { n: MAX_ENTRIES }) : undefined}
          onClick={() => run({ type: 'entry.add', payload: {} })}
        >
          <IconUserPlus size={18} />
          {t('leaderboard.add')}
        </button>
        <GuardedButton
          guard="longPress"
          class="btn btn-outline btn-error"
          onRun={() => run({ type: 'scores.reset', payload: {} })}
        >
          <IconRefresh size={18} />
          {t('leaderboard.reset')}
        </GuardedButton>
      </div>
    </div>
  )
}

registerCustomControl('leaderboard.entries', LeaderboardEntries)
