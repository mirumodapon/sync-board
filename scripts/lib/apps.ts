import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'

export type AppKind = 'index' | 'board' | 'docs' | 'server'

export interface AppInfo {
  /** directory name, e.g. board-basketball-classic */
  name: string
  dir: string
  kind: AppKind
  sport?: string
  devPort?: number
  /** URL base path the app is served from */
  base: string
}

export const ROOT = resolve(import.meta.dirname, '../..')
export const APPS_DIR = join(ROOT, 'apps')
export const DIST_DIR = join(ROOT, 'dist')
export const PUBLIC_DIR = join(DIST_DIR, 'public')

/** Paths under / that apps must never use as their name. */
export const RESERVED_NAMES = new Set([
  'assets',
  'icons',
  'fonts',
  'docs',
  'api',
  'socket.io',
  'healthz',
  'metrics',
  'sw.js',
])

interface SyncBoardField {
  kind: AppKind
  sport?: string
  devPort?: number
}

/**
 * Path the whole site is served from: "/" (default, the server) or e.g. "/repo/" for a GitHub
 * Pages project site (`SB_BASE=/repo/ pnpm build:static`).
 */
export const SITE_BASE = normaliseBase(process.env.SB_BASE)

function normaliseBase(v: string | undefined): string {
  if (!v || v === '/') return '/'
  return `/${v.replace(/^\/+|\/+$/g, '')}/`
}

export function listApps(): AppInfo[] {
  return readdirSync(APPS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(APPS_DIR, d.name, 'package.json')))
    .map((d) => {
      const dir = join(APPS_DIR, d.name)
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
        syncBoard?: SyncBoardField
      }
      if (!pkg.syncBoard) throw new Error(`apps/${d.name}/package.json is missing "syncBoard"`)
      const { kind, sport, devPort } = pkg.syncBoard
      const base = SITE_BASE + (kind === 'index' ? '' : kind === 'docs' ? 'docs/' : `${d.name}/`)
      const info: AppInfo = { name: d.name, dir, kind, base }
      if (sport !== undefined) info.sport = sport
      if (devPort !== undefined) info.devPort = devPort
      return info
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function appOf(dir: string): AppInfo {
  const name = basename(dir)
  const app = listApps().find((a) => a.name === name)
  if (!app) throw new Error(`unknown app: ${name}`)
  return app
}
