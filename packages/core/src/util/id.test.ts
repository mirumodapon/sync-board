import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { uuid } from './id.ts'

const realCrypto = globalThis.crypto
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('uuid', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses crypto.randomUUID when available', () => {
    expect(uuid()).toMatch(V4)
  })

  it('falls back to getRandomValues outside secure contexts', () => {
    vi.spyOn(globalThis, 'crypto', 'get').mockReturnValue({
      getRandomValues: <T extends Uint8Array>(a: T) => realCrypto.getRandomValues(a),
    } as unknown as Crypto)
    const ids = new Set(Array.from({ length: 50 }, uuid))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id).toMatch(V4)
  })
})
