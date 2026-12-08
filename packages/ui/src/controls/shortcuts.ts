import { useEffect, useRef } from 'preact/hooks'
import type { ActionInput, BoardState, ShortcutCommand, ShortcutDef } from '@sync-board/core'
import type { ClockSource } from '../sync/clock.ts'

/** App-wide shortcuts every sport gets. */
export const APP_SHORTCUTS: ShortcutDef[] = [
  { keys: ['Mod+KeyZ'], label: { key: 'common.undo' }, group: 'app', run: 'undo' },
  {
    keys: ['Mod+Shift+KeyZ', 'Mod+KeyY'],
    label: { key: 'common.redo' },
    group: 'app',
    run: 'redo',
  },
  { keys: ['Shift+Slash'], label: { key: 'board.shortcuts' }, group: 'app', run: 'help' },
  { keys: ['KeyF'], label: { key: 'common.fullscreen' }, group: 'app', run: 'fullscreen' },
]

export function comboOf(e: KeyboardEvent): string {
  const mods = `${e.metaKey || e.ctrlKey ? 'Mod+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.altKey ? 'Alt+' : ''}`
  return mods + e.code
}

/** Human form of a combo for the help overlay. */
export function prettyKey(combo: string): string {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)
  return combo
    .replace('Mod+', mac ? '⌘' : 'Ctrl+')
    .replace('Shift+', '⇧')
    .replace('Alt+', mac ? '⌥' : 'Alt+')
    .replace(/^(.*?)Key([A-Z])$/, '$1$2')
    .replace(/Digit(\d)/, '$1')
    .replace('ArrowUp', '↑')
    .replace('ArrowDown', '↓')
    .replace('ArrowLeft', '←')
    .replace('ArrowRight', '→')
    .replace('Slash', '?')
    .replace('Space', 'Space')
}

const HOLD_MS = 600

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

export interface ShortcutHandlers {
  state: BoardState | null
  clock: ClockSource
  run: (a: ActionInput | ActionInput[] | null) => void
  command: (c: ShortcutCommand) => void
  enabled?: boolean
}

/** Keyboard shortcuts for the controller and solo single-screen mode. */
export function useShortcuts(defs: ShortcutDef[], h: ShortcutHandlers) {
  const ref = useRef(h)
  ref.current = h
  useEffect(() => {
    const all = [...defs, ...APP_SHORTCUTS]
    const holds = new Map<string, ReturnType<typeof setTimeout>>()
    const fire = (def: ShortcutDef) => {
      const { state, clock, run, command } = ref.current
      if (typeof def.run === 'string') return command(def.run)
      if (!state) return
      run(def.run({ state, now: clock.now() }))
    }
    const down = (e: KeyboardEvent) => {
      if (ref.current.enabled === false || isTyping(e.target)) return
      const combo = comboOf(e)
      const def = all.find((d) => d.keys.includes(combo))
      if (!def) return
      e.preventDefault()
      if (e.repeat) return
      if (def.release) pressed.set(e.code, def)
      if (def.hold) {
        holds.set(
          e.code,
          setTimeout(() => fire(def), HOLD_MS),
        )
      } else fire(def)
    }
    const pressed = new Map<string, ShortcutDef>()
    const up = (e: KeyboardEvent) => {
      const released = pressed.get(e.code)
      pressed.delete(e.code)
      if (released?.release) {
        const { state, clock, run } = ref.current
        if (state) run(released.release({ state, now: clock.now() }))
      }
      const t = holds.get(e.code)
      if (t) clearTimeout(t)
      holds.delete(e.code)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      holds.forEach(clearTimeout)
    }
  }, [defs])
}
