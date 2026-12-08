import { networkInterfaces } from 'node:os'
import type { Logger } from './logger.ts'

/** LAN mode helper: list the addresses other devices on the same Wi-Fi can open. */
export function lanAddresses(): string[] {
  const out: string[] = []
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push(a.address)
  }
  return out
}

export function printLanAddresses(port: number, tls: boolean, logger: Logger) {
  const urls = lanAddresses().map((ip) => `${tls ? 'https' : 'http'}://${ip}:${port}/`)
  if (urls.length === 0) return
  logger.info({ urls }, 'reachable on the local network')
}
