import {
  IconAdjustments,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconKeyboard,
  IconShare,
  IconSquareRoundedLetterC,
} from '@tabler/icons-preact'
import { useSignalEffect } from '@preact/signals'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { describeAction, getSport, type ActionInput, type ShortcutCommand } from '@sync-board/core'
import {
  ConnectionBadge,
  ControlPanel,
  ShortcutHelp,
  SocketTransport,
  Toasts,
  clientId,
  navigate,
  recentRooms,
  rememberRoom,
  route,
  toast,
  toggleFullscreen,
  useShortcuts,
  useT,
} from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'
import { AuthCard } from './AuthCard.tsx'
import { SettingsTab } from './SettingsTab.tsx'
import { ShareTab } from './ShareTab.tsx'

type Tab = 'control' | 'share' | 'settings'

/** Actions that get an undo toast. */
const DESTRUCTIVE = /(^|\.)reset$|^timer\.(set|configure)$|^mode\.set$|^period\.next$/

export function Room({ code }: { code: string }) {
  const t = useT()
  const transport = useMemo(
    () => new SocketTransport({ roomCode: code, asController: true }),
    [code],
  )
  useEffect(() => () => transport.close(), [transport])
  const [tab, setTab] = useState<Tab>(route.value.query.get('created') ? 'share' : 'control')
  const [help, setHelp] = useState(false)

  const state = transport.state.value
  const role = transport.role.value
  const status = transport.status.value
  const error = transport.error.value
  const sport = state ? getSport(state.sportId) : undefined
  const canEdit = role === 'owner' || role === 'controller'

  useEffect(() => {
    if (!state || !canEdit) return
    const password = recentRooms().find((r) => r.code === code)?.password
    rememberRoom({
      code,
      sportId: state.sportId,
      at: Date.now(),
      ...(password ? { password } : {}),
    })
  }, [canEdit, state?.sportId])

  // Arrived from scanning a display's pairing QR (#/claim/:code).
  const pairCode = route.value.query.get('pair')
  useEffect(() => {
    if (!pairCode || !canEdit || !sport) return
    void transport.request('pair:claim', { pairCode, layoutId: sport.defaultLayout }).then((r) => {
      if (r.ok) toast(t('room.pair'), 'success', undefined, 1500)
      else report(r)
      navigate(`/r/${code}`, { replace: true })
      setTab('share')
    })
  }, [pairCode, canEdit, sport?.id])

  // Tell the user when another controller changed the board.
  useSignalEffect(() => {
    const cause = transport.lastCause.value
    if (cause?.actor && cause.actor.clientId !== clientId && cause.kind !== 'system')
      toast(
        t('room.otherController', { name: cause.actor.name ?? t('room.someone') }),
        'info',
        undefined,
        2500,
      )
  })

  const report = (r: { ok: boolean; error?: { code: string } }) => {
    if (!r.ok && r.error) toast(t.raw(`errors.${r.error.code}`), 'error')
  }
  const run = (a: ActionInput | ActionInput[] | null) => {
    if (a === null || (Array.isArray(a) && a.length === 0)) return
    const action = (Array.isArray(a) ? a : [a]).find((x) => DESTRUCTIVE.test(x.type))
    // Describe with the state before the change (e.g. "Start of period 3").
    const before = transport.state.value
    void transport.dispatch(a).then((r) => {
      report(r)
      // Destructive actions get a one-tap undo.
      if (!r.ok || !r.data.changed || !action || !before) return
      const desc = describeAction(before, action)
      toast(
        desc ? t.ref(desc) : t('common.undo'),
        'info',
        { label: t('common.undo'), run: undo },
        5000,
      )
    })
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
    enabled: canEdit && tab === 'control',
  })

  if (error && error !== 'INVALID_TOKEN' && !state) {
    return (
      <>
        <TopBar />
        <main class="mx-auto max-w-md p-6 flex flex-col gap-4 items-center text-center">
          <div role="alert" class="alert alert-error w-full">
            {t.raw(`errors.${error}`)}
          </div>
          <button type="button" class="btn" onClick={() => navigate('/')}>
            {t('common.back')}
          </button>
        </main>
      </>
    )
  }

  const tabs: Array<[Tab, preact.ComponentType<{ size?: number }>, string]> = [
    ['control', IconSquareRoundedLetterC, t('room.tabControl')],
    ['share', IconShare, t('common.share')],
    ['settings', IconAdjustments, t('common.settings')],
  ]

  return (
    <div class="min-h-dvh flex flex-col">
      <TopBar>
        <span class="font-mono font-bold tracking-widest">{code}</span>
        <ConnectionBadge status={status} compact />
        {role && (
          <span class="badge badge-ghost badge-sm hidden sm:inline-flex">
            {t.raw(`roles.${role}`)}
          </span>
        )}
        <span class="flex-1" />
        {canEdit && (
          <>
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
          </>
        )}
      </TopBar>

      <main class="flex-1 mx-auto w-full max-w-2xl p-3 pb-24 flex flex-col gap-4">
        {role && !canEdit && sport && <AuthCard transport={transport} sportId={sport.id} />}
        {!state || !sport ? (
          <div class="grid place-items-center py-20">
            <span class="loading loading-spinner loading-lg" />
          </div>
        ) : tab === 'control' ? (
          <ControlPanel
            sport={sport}
            state={state}
            clock={transport.clock}
            run={run}
            disabled={!canEdit || status !== 'online'}
          />
        ) : tab === 'share' ? (
          <ShareTab transport={transport} canEdit={canEdit} />
        ) : (
          <SettingsTab
            roomCode={code}
            state={state}
            transport={transport}
            run={run}
            isOwner={role === 'owner'}
            canEdit={canEdit}
          />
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
