import express, { type RequestHandler } from 'express'
import { basename } from 'node:path'

const NO_CACHE = new Set([
  'sw.js',
  'manifest.webmanifest',
  'layouts.json',
  'version.json',
  'changelog.json',
])

/** Serves dist/public with cache headers: hashed assets are immutable, entry files revalidate. */
export function staticFiles(publicDir: string): RequestHandler {
  return express.static(publicDir, {
    index: 'index.html',
    redirect: true,
    setHeaders(res, path) {
      const file = basename(path)
      if (/[\\/]assets[\\/]/.test(path)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      } else if (file.endsWith('.html') || NO_CACHE.has(file)) {
        res.setHeader('Cache-Control', 'no-cache')
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600')
      }
      if (file === 'sw.js') res.setHeader('Service-Worker-Allowed', '/')
    },
  })
}
