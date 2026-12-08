// Development only: makes every Vite dev server reachable through this server, so all apps
// share one origin (needed for BroadcastChannel, IndexedDB and cross-app links).
import type { Express } from 'express'
import type { Server } from 'node:http'
import { createProxyMiddleware } from 'http-proxy-middleware'
import { listApps } from '../../../scripts/lib/apps.ts'
import { layoutsJson } from '../../../scripts/lib/layouts.ts'
import type { Logger } from './logger.ts'

export function attachDevProxy(app: Express, _server: Server, logger: Logger) {
  app.get('/layouts.json', async (_req, res) => {
    res.json(await layoutsJson())
  })
  const apps = listApps().filter((a) => a.devPort && a.kind !== 'server')
  // Most specific first; the index app ("/") is the catch-all.
  apps.sort((a, b) => b.base.length - a.base.length)
  for (const a of apps) {
    const target = `http://localhost:${a.devPort}`
    const proxy = createProxyMiddleware({ target, changeOrigin: false, ws: false })
    if (a.base === '/') app.use(proxy)
    else
      app.use((req, res, next) =>
        req.url.startsWith(a.base) || req.url === a.base.slice(0, -1)
          ? proxy(req, res, next)
          : next(),
      )
    logger.info(`dev proxy ${a.base} -> ${target}`)
  }
}
