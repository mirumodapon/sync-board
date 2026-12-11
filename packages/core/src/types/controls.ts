import type { MessageRef } from '../i18n/types.ts'
import type { ActionInput } from './action.ts'
import type { BoardState } from './board.ts'
import type { DurationMs, EpochMs, TeamSide } from './common.ts'

export interface ControlContext<S = unknown> {
  state: BoardState<S>
  /** Set inside a "teams" section: the column's side. */
  side?: TeamSide
  /** Set for a list entry, e.g. the leaderboard row that was swiped or tapped. */
  item?: string
  /** Current (server) time, e.g. to decide between start and pause. */
  now: EpochMs
  /** A solo (offline) board's control panel. */
  solo?: boolean
}

/**
 * Swiping a number on a solo board: `dir` is +1 for up (right in `swipeX`), −1 for down (left). Layouts mark the number
 * with `data-swipe="<target>"` (and `data-side` inside a team column, `data-item` on a list row).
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
      icon?: Dynamic<string, S>
      /** Show only the icon; the label becomes the tooltip and accessible name. */
      iconOnly?: boolean
      /** With `release`: runs when pressed (pointer / key down) instead of on click. */
      action: ActionBuilder<S>
      /** Runs when a pressed button is let go (e.g. hold 24 to show it, release to start). */
      release?: ActionBuilder<S>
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
      value: (ctx: ControlContext<S>) => number | string | MessageRef
      inc: ActionBuilder<S>
      dec: ActionBuilder<S>
      /** Short values (a count): narrower, so several fit on one line of a phone. */
      compact?: boolean
    }
  | {
      kind: 'timer'
      /** The first id is displayed; start/pause apply to `runIds` (default: all ids). */
      timerIds: string[]
      runIds?: Dynamic<string[], S>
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
  /**
   * "teams": the items are rendered once per side, in two columns tinted with team colours.
   * "row" wraps on narrow screens; "inline" keeps every item on one line, sharing the width.
   */
  layout: 'teams' | 'row' | 'inline' | 'grid' | 'stack'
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
  /** Runs on key up (after `run` on key down). */
  release?: ActionBuilder<S>
  /** Must be held for 600 ms (for destructive actions). */
  hold?: boolean
  /** Not listed in the help overlay (another def documents this key). */
  hidden?: boolean
}
