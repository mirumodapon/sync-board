import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { uuid } from './id.ts'

type C = { getRandomValues<T extends Uint8Array>(a: T): T }
const g = globalThis as unknown as { crypto: C }
const realCrypto = g.crypto
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('uuid', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses crypto.randomUUID when available', () => {
    expect(uuid()).toMatch(V4)
  })

  it('falls back to getRandomValues outside secure contexts', () => {
    vi.spyOn(g, 'crypto', 'get').mockReturnValue({
      getRandomValues: <T extends Uint8Array>(a: T) => realCrypto.getRandomValues(a),
    } as C)
    const ids = new Set(Array.from({ length: 50 }, uuid))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id).toMatch(V4)
  })
})
