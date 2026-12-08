import { io, type Socket } from 'socket.io-client'
import {
  PROTOCOL_VERSION,
  type AckResult,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@sync-board/core'

export type BoardClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>

export function connectBoard(): BoardClientSocket {
  return io('/board', {
    path: '/socket.io/',
    transports: ['websocket', 'polling'],
    auth: { protocol: PROTOCOL_VERSION },
    reconnectionDelayMax: 5000,
  })
}

/** emitWithAck with a timeout that never rejects: failures become AckResult errors. */
export async function emitAck<T>(
  socket: BoardClientSocket,
  event: string,
  payload: unknown,
  timeoutMs = 5000,
): Promise<AckResult<T>> {
  if (!socket.connected) return { ok: false, error: { code: 'OFFLINE' } }
  try {
    return (await (socket as any).timeout(timeoutMs).emitWithAck(event, payload)) as AckResult<T>
  } catch {
    return { ok: false, error: { code: 'TIMEOUT' } }
  }
}

let lobby: BoardClientSocket | null = null
/** A shared socket for requests outside a room (create, auth, pairing). */
export function lobbySocket(): BoardClientSocket {
  lobby ??= connectBoard()
  return lobby
}

export async function lobbyRequest<T>(event: string, payload: unknown): Promise<AckResult<T>> {
  const s = lobbySocket()
  if (!s.connected)
    await new Promise<void>((resolve) => {
      const done = () => resolve()
      s.once('connect', done)
      setTimeout(done, 4000)
    })
  return emitAck<T>(s, event, payload)
}
