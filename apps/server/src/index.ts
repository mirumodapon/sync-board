import { createServer as createHttpServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync } from 'node:fs'
import { createApp } from './app.ts'
import { loadConfig } from './config.ts'
import { createIo } from './io/index.ts'
import { createLogger } from './logger.ts'

const VERSION = process.env.SYNC_BOARD_VERSION ?? '0.0.0'

const config = loadConfig()
const logger = await createLogger(config.logLevel, config.dev)

let sockets = 0
const app = createApp({ config, logger, version: VERSION, stats: () => ({ rooms: 0, sockets }) })
const server =
  config.tlsCert && config.tlsKey
    ? createHttpsServer(
        { cert: readFileSync(config.tlsCert), key: readFileSync(config.tlsKey) },
        app,
      )
    : createHttpServer(app)

const { io, board } = createIo(server, logger)
board.on('connection', (socket) => {
  sockets++
  socket.on('disconnect', () => sockets--)
})

if (process.env.SYNC_BOARD_DEV) {
  const { attachDevProxy } = await import('./dev-proxy.ts')
  attachDevProxy(app, server, logger)
}

server.listen(config.port, config.host, () => {
  const scheme = config.tlsCert ? 'https' : 'http'
  logger.info(`Sync Board listening on ${scheme}://localhost:${config.port}`)
})

function shutdown(signal: string) {
  logger.info({ signal }, 'shutting down')
  io.close()
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
