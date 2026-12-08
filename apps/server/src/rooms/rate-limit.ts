/** Sliding-window counter: allow `limit` hits per `windowMs` per key. */
export class RateLimiter {
  #hits = new Map<string, number[]>()
  readonly limit: number
  readonly windowMs: number
  constructor(limit: number, windowMs: number) {
    this.limit = limit
    this.windowMs = windowMs
  }

  /** Records a hit; returns false when the key is over its limit. */
  hit(key: string, now = Date.now()): boolean {
    const list = (this.#hits.get(key) ?? []).filter((t) => now - t < this.windowMs)
    if (list.length >= this.limit) {
      this.#hits.set(key, list)
      return false
    }
    list.push(now)
    this.#hits.set(key, list)
    return true
  }

  blocked(key: string, now = Date.now()): boolean {
    const list = (this.#hits.get(key) ?? []).filter((t) => now - t < this.windowMs)
    return list.length >= this.limit
  }

  reset(key: string) {
    this.#hits.delete(key)
  }

  sweep(now = Date.now()) {
    for (const [k, list] of this.#hits)
      if (list.every((t) => now - t >= this.windowMs)) this.#hits.delete(k)
  }
}
