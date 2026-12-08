import type { HistoryView } from '../engine/engine.ts'
import type { ActionInput } from '../types/action.ts'
import type { BoardState, TeamInfo } from '../types/board.ts'
import type { EpochMs, Locale, Role, TeamSide } from '../types/common.ts'
import type { Ack } from './errors.ts'

export interface RoomCreateReq {
  sportId: string
  options?: unknown
  teams?: Partial<Record<TeamSide, Partial<TeamInfo>>>
  locale: Locale
  theme: string
  /** Control password; empty -> the server generates 6 digits. */
  password?: string
  clientId: string
  clientName?: string
}
export interface RoomCreateRes {
  roomCode: string
  password: string
  controllerToken: string
  role: Role
  state: BoardState
  room: RoomPublicInfo
}

export interface RoomAuthReq {
  roomCode: string
  password: string
  clientId: string
}

export interface RoomJoinReq {
  roomCode: string
  clientId: string
  clientName?: string
  /** Present -> controller/owner; absent -> display/viewer. */
  token?: string
  /** Present -> registers as a display. */
  displayId?: string
  layoutId?: string
}
export interface RoomJoinRes {
  role: Role
  state: BoardState
  room: RoomPublicInfo
  history?: HistorySummary
}

export interface DispatchReq {
  action: ActionInput | ActionInput[]
  clientActionId: string
  baseVersion?: number
}
export interface DispatchRes {
  version: number
  changed: boolean
}

export interface HistorySummary {
  canUndo: boolean
  canRedo: boolean
  entries: HistoryView[]
}

export interface DisplayInfo {
  displayId: string
  name: string
  layoutId: string
  online: boolean
  lastSeenAt: EpochMs
}

export interface RoomPublicInfo {
  code: string
  sportId: string
  displays: DisplayInfo[]
  members: Array<{ clientId: string; role: Role; name: string | null }>
}

export interface Cause {
  kind: 'action' | 'undo' | 'redo' | 'system'
  type: string
  seq: number | null
  actor: { clientId: string; name: string | null } | null
  payload?: unknown
}

export interface ClientErrorReport {
  message: string
  stack?: string
  url?: string
  userAgent?: string
}

export interface ClientToServerEvents {
  'time:ping': (p: { t0: number }, ack: Ack<{ t0: number; serverTime: EpochMs }>) => void
  'room:create': (p: RoomCreateReq, ack: Ack<RoomCreateRes>) => void
  'room:auth': (p: RoomAuthReq, ack: Ack<{ controllerToken: string }>) => void
  'room:join': (p: RoomJoinReq, ack: Ack<RoomJoinRes>) => void
  'room:leave': (p: Record<string, never>, ack: Ack<Record<string, never>>) => void
  'room:setPassword': (p: { password: string }, ack: Ack<{ controllerToken: string }>) => void
  'room:close': (p: Record<string, never>, ack: Ack<Record<string, never>>) => void
  'action:dispatch': (p: DispatchReq, ack: Ack<DispatchRes>) => void
  'history:undo': (p: Record<string, never>, ack: Ack<DispatchRes>) => void
  'history:redo': (p: Record<string, never>, ack: Ack<DispatchRes>) => void
  'history:list': (p: { limit?: number }, ack: Ack<HistorySummary>) => void
  'display:update': (
    p: { displayId: string; layoutId?: string; name?: string },
    ack: Ack<Record<string, never>>,
  ) => void
  'display:identify': (p: { displayId: string }, ack: Ack<Record<string, never>>) => void
  'display:reload': (p: { displayId?: string }, ack: Ack<Record<string, never>>) => void
  'display:remove': (p: { displayId: string }, ack: Ack<Record<string, never>>) => void
  'pair:open': (
    p: { displayId: string },
    ack: Ack<{ pairCode: string; expiresAt: EpochMs }>,
  ) => void
  'pair:claim': (p: { pairCode: string; layoutId: string }, ack: Ack<{ displayId: string }>) => void
  'client:error': (p: ClientErrorReport) => void
}

export interface ServerToClientEvents {
  'state:sync': (p: { version: number; state: BoardState; cause: Cause | null }) => void
  'history:changed': (p: HistorySummary) => void
  'presence:updated': (p: RoomPublicInfo) => void
  'display:navigate': (p: { layoutId: string }) => void
  'display:identify': (p: Record<string, never>) => void
  'pair:claimed': (p: { roomCode: string; layoutId: string; displayId: string }) => void
  'room:roleChanged': (p: { role: Role }) => void
  'room:closed': (p: { reason: 'closed' | 'expired' }) => void
}
