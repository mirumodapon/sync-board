import {
  IconAdjustments,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconDeviceTv,
  IconHistory,
  IconKeyboard,
  IconLayoutBottombar,
  IconSquareRoundedLetterC,
} from '@tabler/icons-preact'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { getSport, type ActionInput, type LayoutMeta, type ShortcutCommand } from '@sync-board/core'
import {
  ControlPanel,
  LocalTransport,
  ShortcutHelp,
  Toasts,
  appliedLocale,
  boardUrl,
  layoutsFor,
  loadLayouts,
  persistStorage,
  soloStore,
  toast,
  toggleFullscreen,
  useShortcuts,
  useT,
} from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'
import { HistoryTab } from './HistoryTab.tsx'
import { SettingsTab } from './SettingsTab.tsx'

type Tab = 'control' | 'history' | 'settings'

/** Controller of a solo (offline) board; displays open in other windows of this browser. */
export function SoloRoom({ boardId }: { boardId: string }) {
  const t = useT()
  const transport = useMemo(() => new LocalTransport(boardId), [boardId])
  useEffect(() => {
    void persistStorage()
    void loadLayouts()
    return () => transport.close()
  }, [transport])
  const [tab, setTab] = useState<Tab>('control')
  const [help, setHelp] = useState(false)
  const [layoutId, setLayoutId] = useState<string | null>(null)
  useEffect(() => void soloStore.get(boardId).then((r) => r && setLayoutId(r.layoutId)), [boardId])

  const state = transport.state.value
  const sport = state ? getSport(state.sportId) : undefined
  const layouts = state ? layoutsFor(state.sportId) : []
  const layout: LayoutMeta | undefined = layouts.find((l) => l.id === layoutId) ?? layouts[0]

  const report = (r: { ok: boolean; error?: { code: string } }) => {
    if (!r.ok && r.error) toast(t.raw(`errors.${r.error.code}`), 'error')
  }
  const run = (a: ActionInput | ActionInput[] | null) => {
    if (a === null || (Array.isArray(a) && a.length === 0)) return
    void transport.dispatch(a).then(report)
  }
  const undo = () => void transport.undo().then(report)
  const redo = () => void transport.redo().then(report)
  const command = (c: ShortcutCommand) => {
    if (c === 'undo') undo()
    else if (c === 'redo') redo()
    else if (c === 'help') setHelp((v) => !v)
    else if (c === 'fullscreen') void toggleFullscreen()
  }
  useShortcuts(sport?.shortcuts ?? [], {
    state,
    clock: transport.clock,
    run,
    command,
    enabled: tab === 'control',
  })

  if (transport.error.value)
    return (
      <>
        <TopBar />
        <main class="mx-auto max-w-md p-6 flex flex-col gap-4 items-center text-center">
          <div role="alert" class="alert alert-error w-full">
            {t('errors.ROOM_NOT_FOUND')}
          </div>
          <a class="btn" href="#/solo">
            {t('common.back')}
          </a>
        </main>
      </>
    )

  const tabs: Array<[Tab, preact.ComponentType<{ size?: number }>, string]> = [
    ['control', IconSquareRoundedLetterC, t('room.tabControl')],
    ['history', IconHistory, t('room.history')],
    ['settings', IconAdjustments, t('common.settings')],
  ]

  return (
    <div class="min-h-dvh flex flex-col">
      <TopBar>
        <span class="badge badge-accent badge-sm">{t('solo.title')}</span>
        <span class="flex-1" />
        <button
          type="button"
          class="btn btn-sm btn-ghost btn-square"
          disabled={!transport.history.value?.canUndo}
          onClick={undo}
          aria-label={t('common.undo')}
        >
          <IconArrowBackUp size={20} />
        </button>
        <button
          type="button"
          class="btn btn-sm btn-ghost btn-square"
          disabled={!transport.history.value?.canRedo}
          onClick={redo}
          aria-label={t('common.redo')}
        >
          <IconArrowForwardUp size={20} />
        </button>
        <button
          type="button"
          class="btn btn-sm btn-ghost btn-square hidden md:inline-flex"
          onClick={() => setHelp(true)}
          aria-label={t('board.shortcuts')}
        >
          <IconKeyboard size={20} />
        </button>
      </TopBar>

      <main class="flex-1 mx-auto w-full max-w-2xl p-3 pb-24 flex flex-col gap-4">
        {layout && (
          <div class="flex flex-wrap gap-2">
            {layouts.length > 1 && (
              <select
                class="select select-sm w-auto"
                aria-label={t('room.layout')}
                value={layout.id}
                onChange={(e) => setLayoutId((e.currentTarget as HTMLSelectElement).value)}
              >
                {layouts.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name[appliedLocale.value]}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              class="btn btn-sm btn-primary"
              onClick={() =>
                window.open(boardUrl(layout, `/solo/${boardId}`), `sb-display-${boardId}`, 'popup')
              }
            >
              <IconDeviceTv size={16} />
              {t('solo.openDisplay')}
            </button>
            <a class="btn btn-sm" href={boardUrl(layout, `/solo/${boardId}?panel=1`)}>
              <IconLayoutBottombar size={16} />
              {t('solo.singleScreen')}
            </a>
          </div>
        )}
        {!state || !sport ? (
          <div class="grid place-items-center py-20">
            <span class="loading loading-spinner loading-lg" />
          </div>
        ) : tab === 'control' ? (
          <ControlPanel sport={sport} state={state} clock={transport.clock} run={run} />
        ) : tab === 'history' ? (
          <HistoryTab history={transport.history.value} onUndo={undo} onRedo={redo} />
        ) : (
          <SettingsTab state={state} transport={transport} run={run} isOwner canEdit />
        )}
      </main>

      <nav class="dock dock-md z-30" aria-label="tabs">
        {tabs.map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            class={tab === id ? 'dock-active' : ''}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
          >
            <Icon size={22} />
            <span class="dock-label">{label}</span>
          </button>
        ))}
      </nav>
      {help && sport && <ShortcutHelp defs={sport.shortcuts} onClose={() => setHelp(false)} />}
      <Toasts />
    </div>
  )
}
