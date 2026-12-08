import type { EpochMs, Role } from './common.ts'

/** An intent sent by a client. */
export interface ActionInput<T extends string = string, P = unknown> {
  type: T
  payload: P
}

export type Actor =
  | { kind: 'client'; clientId: string; name: string | null; role: Role }
  | { kind: 'system' }

/** An action accepted by the server (or the solo host), stamped with seq and time. */
export interface CommittedAction<T extends string = string, P = unknown> extends ActionInput<T, P> {
  seq: number
  /** The only "now" a reducer may use. */
  at: EpochMs
  actor: Actor
  clientActionId: string | null
}

export interface HistoryEntry {
  action: CommittedAction
  undoable: boolean
  reverted: boolean
}
