interface WebCrypto {
  randomUUID?: () => string
  getRandomValues<T extends Uint8Array>(array: T): T
}

const hex = (b: Uint8Array) => Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('')

/**
 * RFC 4122 v4 id. `crypto.randomUUID` only exists in secure contexts (HTTPS or localhost), so a
 * page opened over plain HTTP by LAN IP builds the id from `getRandomValues`, which works anywhere.
 */
export function uuid(): string {
  const c = (globalThis as unknown as { crypto: WebCrypto }).crypto
  if (typeof c.randomUUID === 'function') return c.randomUUID()
  const b = c.getRandomValues(new Uint8Array(16))
  b[6] = (b[6]! & 0x0f) | 0x40 // version 4
  b[8] = (b[8]! & 0x3f) | 0x80 // variant 10
  const h = hex(b)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
