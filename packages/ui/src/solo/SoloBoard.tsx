import { IconChevronDown, IconChevronUp } from '@tabler/icons-preact'
import { useSignalEffect } from '@preact/signals'
import { useEffect, useMemo, useState } from 'preact/hooks'
import {
  getSport,
  isRunning,
  type ActionInput,
  type LayoutMeta,
  type ShortcutCommand,
} from '@sync-board/core'
import { BoardShell, type LayoutComponent } from '../board/BoardShell.tsx'
import { toggleFullscreen } from '../board/device.ts'
import { ShortcutHelp } from '../components/ShortcutHelp.tsx'
import { toast } from '../components/Toast.tsx'
import { ControlPanel } from '../controls/ControlPanel.tsx'
import { useShortcuts } from '../controls/shortcuts.ts'
import { useT } from '../i18n.ts'
import { LocalTransport } from './local-transport.ts'
import { persistStorage } from './store.ts'

export interface SoloBoardProps {
  boardId: string
  panel: boolean
  meta: LayoutMeta
  Layout: LayoutComponent
  transparent: boolean
}

/** A display window of a solo board; with `panel` it also carries the controls (one screen). */
export function SoloBoard({ boardId, panel, meta, Layout, transparent }: SoloBoardProps) {
  const t = useT()
  const transport = useMemo(() => new LocalTransport(boardId), [boardId])
  useEffect(() => {
    void persistStorage()
    return () => transport.close()
  }, [transport])
  const [help, setHelp] = useState(false)
  const [open, setOpen] = useState(true)
  const state = transport.state.value
  const sport = getSport(meta.sportId)!

  const report = (r: { ok: boolean; error?: { code: string } }) => {
    if (!r.ok && r.error) toast(t.raw(`errors.${r.error.code}`), 'error')
  }
  const run = (a: ActionInput | ActionInput[] | null) => {
    if (a === null || (Array.isArray(a) && a.length === 0)) return
    void transport.dispatch(a).then(report)
  }
  const command = (c: ShortcutCommand) => {
    if (c === 'undo') void transport.undo().then(report)
    else if (c === 'redo') void transport.redo().then(report)
    else if (c === 'help') setHelp((v) => !v)
    else if (c === 'fullscreen') void toggleFullscreen()
  }
  useShortcuts(sport.shortcuts, { state, clock: transport.clock, run, command })

  // After a reload with clocks running, offer to pause them (time kept running meanwhile).
  useSignalEffect(() => {
    if (!transport.restoredRunning.value) return
    transport.restoredRunning.value = false
    const ids = Object.entries(transport.state.peek()?.timers ?? {})
      .filter(([, tm]) => isRunning(tm))
      .map(([id]) => id)
    toast(
      t('board.restored'),
      'info',
      { label: t('common.pause'), run: () => run({ type: 'timer.pause', payload: { ids } }) },
      8000,
    )
  })

  const footer = panel && state && (
    <div class="bg-base-100 text-base-content border-t border-base-300 shrink-0">
      <button
        type="button"
        class="btn btn-ghost btn-sm w-full rounded-none"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        {open ? <IconChevronDown size={18} /> : <IconChevronUp size={18} />}
        {t('board.panel')}
      </button>
      {open && (
        <div class="max-h-[45dvh] overflow-y-auto p-3">
          <ControlPanel sport={sport} state={state} clock={transport.clock} run={run} />
        </div>
      )}
    </div>
  )

  return (
    <BoardShell
      transport={transport}
      meta={meta}
      Layout={Layout}
      transparent={transparent}
      onSwipe={(target, side, dir) => {
        const handler = sport.swipe?.[target]
        const s = transport.state.peek()
        if (handler && s)
          run(handler({ state: s, now: transport.clock.now(), ...(side ? { side } : {}) }, dir))
      }}
      footer={footer || undefined}
      onShowShortcuts={() => setHelp(true)}
      overlay={
        help ? <ShortcutHelp defs={sport.shortcuts} onClose={() => setHelp(false)} /> : undefined
      }
    />
  )
}
