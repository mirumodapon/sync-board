import { IconPencil, IconPlayerPause, IconPlayerPlay, IconRefresh } from '@tabler/icons-preact'
import { useRef, useState } from 'preact/hooks'
import {
  displayMsAt,
  formatClock,
  isRunning,
  parseClock,
  type ActionInput,
  type BoardState,
  type ControlItem,
} from '@sync-board/core'
import { Clock } from '../components/Clock.tsx'
import { useT } from '../i18n.ts'
import type { ClockSource } from '../sync/clock.ts'
import { GuardedButton } from './HoldButton.tsx'

type TimerItem = Extract<ControlItem, { kind: 'timer' }>

export interface TimerControlProps {
  item: TimerItem
  state: BoardState
  clock: ClockSource
  label: string
  run: (a: ActionInput | ActionInput[] | null) => void
}

const signed = (ms: number) => {
  const abs = Math.abs(ms)
  const sign = ms > 0 ? '+' : '−'
  return abs < 60_000 ? `${sign}${abs / 1000}s` : `${sign}${formatClock(abs, { direction: 'up' })}`
}

export function TimerControl({ item, state, clock, label, run }: TimerControlProps) {
  const t = useT()
  const id = item.timerIds[0]!
  const timer = state.timers[id]
  const runIds = item.runIds ?? item.timerIds
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState('')
  if (!timer) return null
  const running = isRunning(timer)

  const toggle = () => {
    if (running) return run({ type: 'timer.pause', payload: { ids: runIds } })
    if (timer.direction === 'down' && displayMsAt(timer, clock.now()) === 0)
      return run([
        { type: 'timer.reset', payload: { ids: [id] } },
        { type: 'timer.start', payload: { ids: runIds } },
      ])
    run({ type: 'timer.start', payload: { ids: runIds } })
  }

  const openSet = () => {
    setDraft(formatClock(displayMsAt(timer, clock.now()), { direction: timer.direction }))
    dialog.current?.showModal()
  }
  const submitSet = (e: Event) => {
    e.preventDefault()
    const ms = parseClock(draft)
    if (ms !== null) run({ type: 'timer.set', payload: { id, ms } })
    dialog.current?.close()
  }

  if (item.compact)
    return (
      <div class="flex flex-col items-center gap-1 rounded-box bg-base-200 p-2 w-full">
        {label && <div class="text-xs opacity-70">{label}</div>}
        <Clock
          timer={timer}
          clock={clock}
          {...(item.tenthsBelowMs !== undefined ? { tenthsBelowMs: item.tenthsBelowMs } : {})}
          alertBelowMs={0}
          {...(item.secondsOnly ? { secondsOnly: true } : {})}
          class="text-4xl font-bold leading-none"
        />
        {item.adjust && (
          <div class="flex gap-1">
            {item.adjust.map((d) => (
              <GuardedButton
                key={d}
                class="btn btn-xs tabular-nums"
                onRun={() => run({ type: 'timer.adjust', payload: { ids: [id], deltaMs: d } })}
              >
                {signed(d)}
              </GuardedButton>
            ))}
          </div>
        )}
      </div>
    )

  return (
    <div class="flex flex-col items-center gap-3 w-full">
      {label && <div class="text-sm opacity-70">{label}</div>}
      <Clock
        timer={timer}
        clock={clock}
        {...(item.tenthsBelowMs !== undefined ? { tenthsBelowMs: item.tenthsBelowMs } : {})}
        class="text-6xl sm:text-7xl font-bold leading-none"
      />
      <GuardedButton
        class={`btn btn-xl w-full h-20 text-2xl ${running ? 'btn-warning' : 'btn-primary'}`}
        onRun={toggle}
      >
        {running ? <IconPlayerPause size={32} /> : <IconPlayerPlay size={32} />}
        {t(running ? 'common.pause' : 'common.start')}
      </GuardedButton>
      {item.adjust && (
        <div
          class="grid w-full gap-2"
          style={{ gridTemplateColumns: `repeat(${item.adjust.length}, minmax(0, 1fr))` }}
        >
          {item.adjust.map((d) => (
            <GuardedButton
              key={d}
              class="btn btn-lg tabular-nums"
              onRun={() => run({ type: 'timer.adjust', payload: { ids: [id], deltaMs: d } })}
            >
              {signed(d)}
            </GuardedButton>
          ))}
        </div>
      )}
      <div class="flex w-full gap-2">
        {item.allowSet && (
          <button type="button" class="btn flex-1" onClick={openSet}>
            <IconPencil size={18} />
            {t('common.set')}
          </button>
        )}
        {item.presets && (
          <select
            class="select flex-1"
            value=""
            aria-label={t('timer.presets')}
            onChange={(e) => {
              const ms = Number((e.currentTarget as HTMLSelectElement).value)
              if (ms)
                run({
                  type: 'timer.configure',
                  payload: { id, direction: timer.direction, durationMs: ms },
                })
              ;(e.currentTarget as HTMLSelectElement).value = ''
            }}
          >
            <option value="" disabled>
              {t('timer.presets')}
            </option>
            {item.presets.map((ms) => (
              <option key={ms} value={ms}>
                {formatClock(ms, { direction: 'up' })}
              </option>
            ))}
          </select>
        )}
        {item.allowReset && (
          <GuardedButton
            guard="longPress"
            class="btn btn-outline btn-error flex-1"
            onRun={() => run({ type: 'timer.reset', payload: { ids: [id] } })}
          >
            <IconRefresh size={18} />
            {t('common.reset')}
          </GuardedButton>
        )}
      </div>
      <dialog ref={dialog} class="modal">
        <form class="modal-box flex flex-col gap-4" onSubmit={submitSet}>
          <h3 class="font-bold text-lg">{t('timer.setTime')}</h3>
          <input
            class="input input-lg w-full text-center font-board text-4xl tabular-nums"
            inputMode="numeric"
            value={draft}
            placeholder="5:00"
            onInput={(e) => setDraft((e.currentTarget as HTMLInputElement).value)}
            autofocus
          />
          <div class="modal-action">
            <button type="button" class="btn" onClick={() => dialog.current?.close()}>
              {t('common.cancel')}
            </button>
            <button type="submit" class="btn btn-primary">
              {t('common.confirm')}
            </button>
          </div>
        </form>
        <form method="dialog" class="modal-backdrop">
          <button type="submit">close</button>
        </form>
      </dialog>
    </div>
  )
}
