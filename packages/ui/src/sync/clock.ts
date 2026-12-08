import { estimateOffset, type ClockSample, type EpochMs } from '@sync-board/core'

export interface ClockSource {
  /** Current server time (epoch ms). */
  now(): EpochMs
}

export const localClock: ClockSource = { now: () => Date.now() }

const monotonicNow = () => performance.timeOrigin + performance.now()

/**
 * Server clock estimate. Uses a monotonic base (unaffected by the user changing the system
 * clock) plus an NTP-style offset, slewed smoothly when it changes by less than 50 ms.
 */
export class SyncedClock implements ClockSource {
  #offset = 0
  #from = 0
  #to = 0
  #slewStart = 0
  #samples: ClockSample[] = []
  #timer: ReturnType<typeof setInterval> | null = null
  rtt = 0
  synced = false
  readonly ping: (t0: number) => Promise<number>

  /** @param ping sends t0, resolves with the server time */
  constructor(ping: (t0: number) => Promise<number>) {
    this.ping = ping
    this.#offset = 0
  }

  now(): EpochMs {
    const base = monotonicNow()
    if (this.#slewStart) {
      const k = Math.min(1, (base - this.#slewStart) / 1000)
      this.#offset = this.#from + (this.#to - this.#from) * k
      if (k >= 1) this.#slewStart = 0
    }
    return base + this.#offset
  }

  async #sample(): Promise<void> {
    const t0 = monotonicNow()
    const serverTime = await this.ping(t0)
    this.#samples.push({ t0, t1: monotonicNow(), serverTime })
    if (this.#samples.length > 16) this.#samples.shift()
  }

  #apply() {
    const est = estimateOffset(this.#samples)
    if (!est) return
    this.rtt = est.rtt
    const current = this.now()
    const target = est.offset
    if (!this.synced || Math.abs(current - monotonicNow() - target) >= 50) {
      this.#offset = target
      this.#slewStart = 0
    } else {
      this.#from = this.#offset
      this.#to = target
      this.#slewStart = monotonicNow()
    }
    this.synced = true
  }

  /** Burst of 8 samples (on connect / reconnect / back to foreground). */
  async burst(): Promise<void> {
    this.#samples = []
    for (let i = 0; i < 8; i++) {
      try {
        await this.#sample()
      } catch {
        return
      }
      await new Promise((r) => setTimeout(r, 100))
    }
    this.#apply()
  }

  start() {
    void this.burst()
    this.#timer ??= setInterval(async () => {
      try {
        await this.#sample()
        this.#apply()
      } catch {
        // offline: keep the last estimate
      }
    }, 30_000)
  }

  stop() {
    if (this.#timer) clearInterval(this.#timer)
    this.#timer = null
  }
}
