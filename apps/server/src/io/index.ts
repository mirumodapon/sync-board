import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'
import {
  PROTOCOL_VERSION,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@sync-board/core'
import type { Logger } from '../logger.ts'
import type { RoomManager } from '../rooms/room-manager.ts'
import { IoContext } from './context.ts'
import type { Connection, Handler } from './handler.ts'
import { actionHandlers } from './handlers/action.ts'
import { displayHandlers } from './handlers/display.ts'
import { pairHandlers } from './handlers/pair.ts'
import { roomHandlers } from './handlers/room.ts'
import { timeHandlers } from './handlers/time.ts'
import { newSocketData, type BoardSocket, type SocketData } from './types.ts'
import { withAck } from './with-ack.ts'

/** Every request a board client can make. Add a file under handlers/ and list it here. */
const HANDLERS: Handler[] = [
  ...timeHandlers,
  ...roomHandlers,
  ...actionHandlers,
  ...displayHandlers,
  ...pairHandlers,
]

export function createIo(http: HttpServer, rooms: RoomManager, logger: Logger) {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(http, {
    path: '/socket.io/',
    serveClient: false,
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 10_000,
    pingTimeout: 8_000,
  })
  const board = io.of('/board')
  const ctx = new IoContext(board, rooms, logger)

  // Old clients (a cached app) are told to reload instead of speaking an older protocol.
  board.use((socket, next) => {
    const protocol = (socket.handshake.auth as { protocol?: unknown }).protocol
    if (protocol === PROTOCOL_VERSION) return next()
    const err = new Error('PROTOCOL_MISMATCH') as Error & { data?: unknown }
    err.data = { code: 'PROTOCOL_MISMATCH', server: PROTOCOL_VERSION }
    next(err)
  })

  board.on('connection', (socket: BoardSocket) => {
    socket.data = newSocketData()
    const conn: Connection = { socket, ip: socket.handshake.address, ctx }
    for (const h of HANDLERS)
      socket.on(h.event, withAck(logger, h.event, h.schema, (p) => h.run(p, conn)) as never)

    socket.on('client:error', (p) => {
      logger.warn({ clientError: p, room: socket.data.roomCode }, 'client error')
    })
    socket.on('disconnect', () => {
      ctx.pairings.dropSocket(socket.id)
      ctx.leave(socket)
    })
  })

  return { io, board }
}
