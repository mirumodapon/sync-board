import type { MessageRef } from '../i18n/types.ts'
import type { ActionInput } from './action.ts'
import type { BoardState } from './board.ts'
import type { DurationMs, EpochMs, TeamSide } from './common.ts'

export interface ControlContext<S = unknown> {
  state: BoardState<S>
  /** Set inside a "teams" section: the column's side. */
  side?: TeamSide
  /** Current (server) time, e.g. to decide between start and pause. */
  now: EpochMs
}

/**
 * Swiping a number on a solo board: `dir` is +1 for up, −1 for down. Layouts mark the number
 * with `data-swipe="<target>"` (and `data-side` inside a team column).
 */
export type SwipeHandler<S = unknown> = (ctx: ControlContext<S>, dir: 1 | -1) => ActionInput | null
export type SwipeTargets<S = unknown> = Record<string, SwipeHandler<S>>

/** Returns the action(s) to dispatch, or null to do nothing. */
export type ActionBuilder<S = unknown> = (
  ctx: ControlContext<S>,
) => ActionInput | ActionInput[] | null
export type Dynamic<T, S = unknown> = T | ((ctx: ControlContext<S>) => T)
export type Label<S = unknown> = Dynamic<MessageRef | string, S>

export type Guard = 'confirm' | 'longPress'

export type ControlItem<S = unknown> =
  | {
      kind: 'button'
      label: Label<S>
      icon?: string
      action: ActionBuilder<S>
      size?: 'xl' | 'lg' | 'md' | 'sm'
      variant?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'danger' | 'team' | 'ghost'
      guard?: Guard
      disabled?: (ctx: ControlContext<S>) => boolean
      hidden?: (ctx: ControlContext<S>) => boolean
      active?: (ctx: ControlContext<S>) => boolean
    }
  | {
      kind: 'stepper'
      label: Label<S>
      value: (ctx: ControlContext<S>) => number | string
      inc: ActionBuilder<S>
      dec: ActionBuilder<S>
    }
  | {
      kind: 'timer'
      /** The first id is displayed; start/pause apply to `runIds` (default: all ids). */
      timerIds: string[]
      runIds?: string[]
      label?: Label<S>
      presets?: DurationMs[]
      adjust?: DurationMs[]
      allowSet?: boolean
      allowReset?: boolean
      tenthsBelowMs?: DurationMs
      /** Small display without the big start button (secondary clocks such as a shot clock). */
      compact?: boolean
      secondsOnly?: boolean
    }
  | {
      kind: 'toggle'
      label: Label<S>
      value: (ctx: ControlContext<S>) => boolean
      action: ActionBuilder<S>
    }
  | {
      kind: 'select'
      label: Label<S>
      options: Dynamic<Array<{ value: string; label: MessageRef | string }>, S>
      value: (ctx: ControlContext<S>) => string
      action: (value: string, ctx: ControlContext<S>) => ActionInput | null
    }
  | {
      kind: 'value'
      label: Label<S>
      value: (ctx: ControlContext<S>) => MessageRef | string | number
      big?: boolean
    }
  | { kind: 'custom'; component: string }

export interface ControlSection<S = unknown> {
  id: string
  title?: Label<S>
  /** "teams": the items are rendered once per side, in two columns tinted with team colours. */
  layout: 'teams' | 'row' | 'grid' | 'stack'
  visible?: (ctx: ControlContext<S>) => boolean
  items: ControlItem<S>[]
}
export type ControlSchema<S = unknown> = ControlSection<S>[]

export type ShortcutCommand = 'undo' | 'redo' | 'help' | 'fullscreen' | 'mute'

export interface ShortcutDef<S = unknown> {
  /** KeyboardEvent.code with optional "Shift+" / "Mod+" prefix, e.g. "Space", "Shift+ArrowUp". */
  keys: string[]
  label: MessageRef
  group: 'timer' | 'score' | 'game' | 'app'
  run: ActionBuilder<S> | ShortcutCommand
  /** Must be held for 600 ms (for destructive actions). */
  hold?: boolean
  /** Not listed in the help overlay (another def documents this key). */
  hidden?: boolean
}
