import { pino, type Logger } from 'pino'

export type { Logger }

export async function createLogger(level: string, dev: boolean): Promise<Logger> {
  if (process.env.SYNC_BOARD_DEV) {
    const { default: pretty } = await import('pino-pretty')
    return pino(
      { level },
      pretty({ colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' }),
    )
  }
  return pino({ level: dev ? 'debug' : level, base: undefined })
}
