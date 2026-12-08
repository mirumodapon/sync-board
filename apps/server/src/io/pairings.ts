import { newPairCode } from '../rooms/codes.ts'

const PAIR_TTL_MS = 10 * 60_000

export interface Pairing {
  socketId: string
  displayId: string
  expiresAt: number
}

/** Short codes a display shows so a controller can adopt it. One open code per socket. */
export class Pairings {
  readonly #byCode = new Map<string, Pairing>()

  open(socketId: string, displayId: string, now = Date.now()): { code: string; expiresAt: number } {
    this.dropSocket(socketId)
    let code = newPairCode()
    for (let i = 0; this.#byCode.has(code) && i < 50; i++) code = newPairCode()
    const expiresAt = now + PAIR_TTL_MS
    this.#byCode.set(code, { socketId, displayId, expiresAt })
    return { code, expiresAt }
  }

  /** The pairing for a code that has not expired; it is used up by `take`. */
  peek(code: string, now = Date.now()): Pairing | undefined {
    const p = this.#byCode.get(code)
    return p && p.expiresAt > now ? p : undefined
  }

  take(code: string) {
    this.#byCode.delete(code)
  }

  dropSocket(socketId: string) {
    for (const [code, p] of this.#byCode) if (p.socketId === socketId) this.#byCode.delete(code)
  }

  sweep(now = Date.now()) {
    for (const [code, p] of this.#byCode) if (p.expiresAt < now) this.#byCode.delete(code)
  }
}
