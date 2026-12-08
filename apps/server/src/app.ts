import express, { type Express } from 'express'
import helmet from 'helmet'
import type { Config } from './config.ts'
import type { Logger } from './logger.ts'
import { staticFiles } from './static.ts'

export interface AppDeps {
  config: Config
  logger: Logger
  version: string
  stats: () => { rooms: number; sockets: number }
  roomInfo?: (code: string) => { code: string; sportId: string } | null
}

const startedAt = Date.now()

export function createApp({ config, logger, version, stats, roomInfo }: AppDeps): Express {
  const app = express()
  app.disable('x-powered-by')
  if (config.trustProxy) app.set('trust proxy', true)

  const csp = (inlineScripts: boolean) =>
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: inlineScripts ? ["'self'", "'unsafe-inline'"] : ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          workerSrc: ["'self'"],
          manifestSrc: ["'self'"],
          // Board pages may be embedded by streaming tools; everything else stays same-origin.
          frameAncestors: ["'self'"],
          // LAN mode runs on plain http; upgrading would break every request.
          upgradeInsecureRequests: null,
        },
      },
      strictTransportSecurity: false,
      crossOriginEmbedderPolicy: false,
    })
  if (!config.dev) {
    const strict = csp(false)
    const docs = csp(true) // VitePress ships small inline scripts
    app.use((req, res, next) => (req.path.startsWith('/docs/') ? docs : strict)(req, res, next))
    app.use((req, res, next) => {
      if (/^\/board-[^/]+\//.test(req.path)) {
        res.removeHeader('X-Frame-Options')
        const policy = res.getHeader('Content-Security-Policy')
        if (typeof policy === 'string')
          res.setHeader(
            'Content-Security-Policy',
            policy.replace("frame-ancestors 'self'", 'frame-ancestors *'),
          )
      }
      next()
    })
  }

  app.get('/healthz', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json({
      status: 'ok',
      version,
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      ...stats(),
    })
  })

  app.use('/api', express.json({ limit: '8kb' }))
  app.get('/api/rooms/:code', (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const info = roomInfo?.(String(req.params.code).toUpperCase())
    if (!info) return res.status(404).json({ error: 'ROOM_NOT_FOUND' })
    res.json(info)
  })
  app.post('/api/client-errors', (req, res) => {
    logger.warn({ clientError: req.body, ip: req.ip }, 'client error')
    res.status(204).end()
  })

  if (!config.dev) app.use(staticFiles(config.publicDir))
  return app
}
