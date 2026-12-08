/** One NTP-style exchange: client send/receive times and the server's reply. */
export interface ClockSample {
  t0: number
  t1: number
  serverTime: number
}

export interface ClockEstimate {
  offset: number
  rtt: number
}

export function sampleEstimate(s: ClockSample): ClockEstimate {
  const rtt = Math.max(0, s.t1 - s.t0)
  return { rtt, offset: s.serverTime - (s.t0 + s.t1) / 2 }
}

/**
 * Best offset from several samples: drop the slower half and keep the lowest-RTT one,
 * whose asymmetry error (at most rtt / 2) is the smallest.
 */
export function estimateOffset(samples: ClockSample[]): ClockEstimate | null {
  if (samples.length === 0) return null
  const est = samples.map(sampleEstimate).sort((a, b) => a.rtt - b.rtt)
  return est[0]!
}
