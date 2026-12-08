import { resolve } from 'node:path'

function duration(v: string | undefined, fallbackMs: number): number {
  if (!v) return fallbackMs
  const m = /^(\d+)(ms|s|m|h|d)?$/.exec(v.trim())
  if (!m) throw new Error(`invalid duration: ${v}`)
  const n = Number(m[1])
  const unit = { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[(m[2] ?? 'ms') as 'ms']
  return n * unit
}

function bool(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined || v === '') return fallback
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())
}

function int(v: string | undefined, fallback: number): number {
  if (v === undefined || v === '') return fallback
  const n = Number(v)
  if (!Number.isInteger(n) || n < 0) throw new Error(`invalid integer: ${v}`)
  return n
}

export interface Config {
  dev: boolean
  port: number
  host: string
  logLevel: string
  publicDir: string
  persistRooms: boolean
  dataDir: string
  roomIdleTtlMs: number
  roomMaxTtlMs: number
  maxRooms: number
  trustProxy: boolean
  tlsCert: string | undefined
  tlsKey: string | undefined
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    dev: env.SYNC_BOARD_DEV === '1',
    port: int(env.PORT, 3000),
    host: env.HOST || '0.0.0.0',
    logLevel: env.LOG_LEVEL || 'info',
    // dist/server/index.js -> dist/public
    publicDir: resolve(env.PUBLIC_DIR || resolve(import.meta.dirname, '../public')),
    persistRooms: bool(env.PERSIST_ROOMS, true),
    dataDir: resolve(env.DATA_DIR || 'data'),
    roomIdleTtlMs: duration(env.ROOM_IDLE_TTL, 12 * 36e5),
    roomMaxTtlMs: duration(env.ROOM_MAX_TTL, 7 * 864e5),
    maxRooms: int(env.MAX_ROOMS, 1000),
    trustProxy: bool(env.TRUST_PROXY, false),
    tlsCert: env.TLS_CERT || undefined,
    tlsKey: env.TLS_KEY || undefined,
  }
}
