import type * as v from 'valibot'
import type { MessageRef } from '../i18n/types.ts'
import type { TimerOps } from '../timer/ops.ts'
import type { TimerState } from '../timer/types.ts'
import type { CommittedAction } from '../types/action.ts'
import type { BoardState } from '../types/board.ts'
import type { ControlSchema, ShortcutDef, SwipeTargets, ActionBuilder } from '../types/controls.ts'
import type { EpochMs } from '../types/common.ts'

export interface ReduceContext {
  /** = action.at. Reducers must never read the clock themselves. */
  now: EpochMs
  timers: TimerOps
}

export interface ActionSpec<P = any, S = any> {
  schema: v.GenericSchema<unknown, P>
  /** Default true. */
  undoable?: boolean
  /** Only the server / solo host may dispatch it (e.g. timer.expire). */
  system?: boolean
  describe?: (payload: P, state: BoardState<S>) => MessageRef
}

/** Home-page groups, in display order. */
export const SPORT_CATEGORIES = ['general', 'sports', 'boardgames'] as const
export type SportCategory = (typeof SPORT_CATEGORIES)[number]

/** Synthesised sounds the boards can play. */
export const SOUND_KINDS = ['buzzer', 'horn', 'beep', 'chime'] as const
export type SoundKind = (typeof SOUND_KINDS)[number]

/** How a gesture is drawn in the on-board help (a solo board on a touch screen). */
export type GestureKind = 'tap' | 'doubletap' | 'vertical' | 'horizontal' | 'left'
export interface GestureHelp {
  gesture: GestureKind
  label: MessageRef
}
/** A help line from the shared `gestures.*` messages. */
export const gestureHelp = (gesture: GestureKind, key: string): GestureHelp => ({
  gesture,
  label: { key: `gestures.${key}` as MessageRef['key'] },
})

export interface SportPreset<O> {
  id: string
  label: MessageRef
  options: Partial<O>
}

/** A sport's state must carry the options it was created with (used by "new game"). */
export interface SportStateBase<O> {
  options: O
}

/**
 * A part of the control panel one person runs (e.g. timekeeper vs scorer), picked per device.
 * Sections no role lists appear in every view.
 */
export interface ControlRole {
  id: string
  label: MessageRef
  /** Section ids, `signal` included for the signal buttons. */
  sections: string[]
}

export interface SportDefinition<S extends SportStateBase<O> = any, O = any> {
  id: string
  /** Bump when S changes shape; provide migrate(). */
  version: number
  teams: boolean
  /** Tabler icon component name, e.g. "IconBallBasketball". */
  icon: string
  /** Group on the home page. */
  category: SportCategory
  optionsSchema: v.GenericSchema<unknown, O>
  defaultOptions: O
  presets?: SportPreset<O>[]
  /** layoutId suggested when creating a board */
  defaultLayout: string
  createInitialState(options: O): { sport: S; timers: Record<string, TimerState> }
  actions: Record<string, ActionSpec<any, S>>
  /** Pure: no Date.now / Math.random, no mutation. Return `state` itself when nothing changes. */
  reduce(state: BoardState<S>, action: CommittedAction, ctx: ReduceContext): BoardState<S>
  /** React to a timer reaching zero (e.g. end of period). */
  onTimerExpire?(state: BoardState<S>, timerId: string, ctx: ReduceContext): BoardState<S>
  migrate?(state: BoardState<unknown>, fromVersion: number): BoardState<S>
  controls: ControlSchema<S>
  shortcuts: ShortcutDef<S>[]
  /** Options shown in the Settings tab (display preferences), not in the control panel. */
  settings?: ControlSchema<S>
  /** Splits the control panel into views a device can pick, e.g. timekeeper / scorer. */
  controlRoles?: ControlRole[]
  /** Sound when a timer reaches zero (default `buzzer`), e.g. a different one for a shot clock. */
  timerSounds?: Record<string, SoundKind>
  /** Signals the control panel can sound on the displays (default: low and high buzzer). */
  signals?: SoundKind[]
  /** Timers that are switched off or hidden right now: no buzzer, no flash. */
  silentTimers?: (state: BoardState<S>, now: EpochMs) => string[]
  /** Numbers that can be swiped up / down on a solo board. */
  swipe?: SwipeTargets<S>
  /** Horizontal swipes on a solo board: dir +1 = right, −1 = left. */
  swipeX?: SwipeTargets<S>
  /** Marked elements that act on a tap on a solo board, e.g. a clock starts / pauses. */
  tap?: Record<string, ActionBuilder<S>>
  /** Marked elements that also act on a double tap; their single tap then waits a moment. */
  doubleTap?: Record<string, ActionBuilder<S>>
  /** What the gestures above do, for the help shown on touch screens. */
  gestureHelp?: GestureHelp[]
}

export function defineSport<S extends SportStateBase<O>, O>(
  def: SportDefinition<S, O>,
): SportDefinition<S, O> {
  return def
}
