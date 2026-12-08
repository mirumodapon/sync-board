import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'
import { PROTOCOL_VERSION } from '@sync-board/core'
import type { Logger } from '../logger.ts'

export function createIo(http: HttpServer, logger: Logger) {
  const io = new Server(http, {
    path: '/socket.io/',
    serveClient: false,
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 10_000,
    pingTimeout: 8_000,
  })
  const board = io.of('/board')

  board.use((socket, next) => {
    const protocol = (socket.handshake.auth as { protocol?: unknown }).protocol
    if (protocol !== PROTOCOL_VERSION) {
      const err = new Error('PROTOCOL_MISMATCH') as Error & { data?: unknown }
      err.data = { code: 'PROTOCOL_MISMATCH', server: PROTOCOL_VERSION }
      return next(err)
    }
    next()
  })

  board.on('connection', (socket) => {
    logger.debug({ socketId: socket.id }, 'connected')
    socket.on('time:ping', (p: { t0?: unknown }, ack?: (r: unknown) => void) => {
      if (typeof ack !== 'function') return
      ack({ ok: true, data: { t0: typeof p?.t0 === 'number' ? p.t0 : 0, serverTime: Date.now() } })
    })
    socket.on('disconnect', (reason) =>
      logger.debug({ socketId: socket.id, reason }, 'disconnected'),
    )
  })

  return { io, board }
}
