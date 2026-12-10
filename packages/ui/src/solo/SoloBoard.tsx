import { IconAdjustmentsHorizontal } from '@tabler/icons-preact'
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
import { useShortcuts } from '../controls/shortcuts.ts'
import { useT } from '../i18n.ts'
import { LocalTransport } from './local-transport.ts'
import { persistStorage } from './store.ts'
import { sitePath } from '../env.ts'
import type { Gesture } from '../board/swipe.ts'

export interface SoloBoardProps {
  boardId: string
  /** A pure display window (opened from the control panel): no gestures, no buttons. */
  display: boolean
  meta: LayoutMeta
  Layout: LayoutComponent
  transparent: boolean
}

/**
 * A solo board. By default it is the board itself, operated by touch: swipe a number up / down,
 * tap a clock to start or pause it; a corner icon opens the full control panel.
 */
export function SoloBoard({ boardId, display, meta, Layout, transparent }: SoloBoardProps) {
  const t = useT()
  const transport = useMemo(() => new LocalTransport(boardId), [boardId])
  useEffect(() => {
    void persistStorage()
    return () => transport.close()
  }, [transport])
  const [help, setHelp] = useState(false)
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
    else if (c === 'fullscreen') void toggleFullscreen(true)
  }
  useShortcuts(sport.shortcuts, { state, clock: transport.clock, run, command, enabled: !display })

  // After a reload with clocks running, offer to pause them (time kept running meanwhile).
  useSignalEffect(() => {
    if (!transport.restoredRunning.value || display) return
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

  return (
    <BoardShell
      transport={transport}
      meta={meta}
      Layout={Layout}
      transparent={transparent}
      {...(display
        ? {}
        : {
            onSwipe: (
              target: string,
              side: 'home' | 'away' | undefined,
              gesture: Gesture,
              item?: string,
            ) => {
              const s = transport.state.peek()
              if (!s) return
              const ctx = {
                state: s,
                now: transport.clock.now(),
                ...(side ? { side } : {}),
                ...(item ? { item } : {}),
              }
              if (gesture === 'tap') {
                const tap = sport.tap?.[target]
                if (tap) run(tap(ctx))
              } else if (gesture === 'doubletap') {
                const double = sport.doubleTap?.[target]
                if (double) run(double(ctx))
              } else if (gesture === 'up' || gesture === 'down') {
                const swipe = sport.swipe?.[target]
                if (swipe) run(swipe(ctx, gesture === 'up' ? 1 : -1))
              } else {
                const swipe = sport.swipeX?.[target]
                if (swipe) run(swipe(ctx, gesture === 'right' ? 1 : -1))
              }
            },
            doubleTaps: Object.keys(sport.doubleTap ?? {}),
            onShowShortcuts: () => setHelp(true),
            corner: (
              <a
                class="btn btn-circle btn-lg opacity-60 hover:opacity-100 focus-visible:opacity-100"
                href={sitePath(`#/solo/${boardId}`)}
                aria-label={t('board.panel')}
                title={t('board.panel')}
              >
                <IconAdjustmentsHorizontal size={24} />
              </a>
            ),
          })}
      overlay={
        help ? (
          <ShortcutHelp
            defs={sport.shortcuts}
            {...(sport.gestureHelp ? { gestures: sport.gestureHelp } : {})}
            onClose={() => setHelp(false)}
          />
        ) : undefined
      }
    />
  )
}
