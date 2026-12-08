import type { Namespace, Socket } from 'socket.io'
import type { ClientToServerEvents, Role, ServerToClientEvents } from '@sync-board/core'

/** What the server remembers about each connection. */
export interface SocketData {
  clientId: string | null
  clientName: string | null
  roomCode: string | null
  role: Role | null
  displayId: string | null
  /** clientActionIds seen recently: a retried dispatch is applied once. */
  recentActions: string[]
  /** Dispatch times within the last second, for the per-socket rate limit. */
  actionHits: number[]
}

export const newSocketData = (): SocketData => ({
  clientId: null,
  clientName: null,
  roomCode: null,
  role: null,
  displayId: null,
  recentActions: [],
  actionHits: [],
})

export type BoardSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>
export type BoardNamespace = Namespace<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>
