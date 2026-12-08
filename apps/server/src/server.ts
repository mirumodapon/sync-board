import { createServer as createHttpServer, type Server } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.ts'
import type { Config } from './config.ts'
import { createIo } from './io/index.ts'
import type { Logger } from './logger.ts'
import { RoomManager } from './rooms/room-manager.ts'

export interface RunningServer {
  port: number
  rooms: RoomManager
  http: Server
  close(): Promise<void>
}

export async function startServer(
  config: Config,
  logger: Logger,
  version = '0.0.0',
): Promise<RunningServer> {
  const rooms = new RoomManager(config, logger)
  rooms.start()

  let sockets = 0
  const app = createApp({
    config,
    logger,
    version,
    stats: () => ({ rooms: rooms.size, sockets }),
    roomInfo: (code) => {
      const room = rooms.get(code)
      return room ? { code: room.code, sportId: room.engine.state.sportId } : null
    },
  })
  const http: Server =
    config.tlsCert && config.tlsKey
      ? createHttpsServer(
          { cert: readFileSync(config.tlsCert), key: readFileSync(config.tlsKey) },
          app,
        )
      : createHttpServer(app)

  const { io, board } = createIo(http, rooms, logger)
  board.on('connection', (socket) => {
    sockets++
    socket.on('disconnect', () => sockets--)
  })

  if (process.env.SYNC_BOARD_DEV) {
    const { attachDevProxy } = await import('./dev-proxy.ts')
    attachDevProxy(app, http, logger)
  }

  await new Promise<void>((resolve) => http.listen(config.port, config.host, resolve))
  const port = (http.address() as AddressInfo).port

  return {
    port,
    rooms,
    http,
    close: () =>
      new Promise<void>((resolve) => {
        rooms.stop()
        io.close()
        http.close(() => resolve())
        http.closeAllConnections()
      }),
  }
}
