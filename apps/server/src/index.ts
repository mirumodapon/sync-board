import { loadConfig } from './config.ts'
import { createLogger } from './logger.ts'
import { startServer } from './server.ts'

const config = loadConfig()
const logger = await createLogger(config.logLevel, config.dev)
const server = await startServer(config, logger, process.env.SYNC_BOARD_VERSION ?? '0.0.0')
logger.info(
  `Sync Board listening on ${config.tlsCert ? 'https' : 'http'}://localhost:${server.port}`,
)
if (!config.dev && config.host === '0.0.0.0') {
  const { printLanAddresses } = await import('./lan.ts')
  printLanAddresses(server.port, Boolean(config.tlsCert), logger)
}

let stopping = false
async function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  logger.info({ signal }, 'shutting down')
  setTimeout(() => process.exit(0), 5000).unref()
  await server.close()
  process.exit(0)
}
process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
