import fc from 'fast-check'
import { describe, expect, it } from 'vite-plus/test'
import { estimateOffset } from './clock-math.ts'
import { formatClock, parseClock } from './format.ts'
import { displayMsAt, expiryAt, isRunning } from './math.ts'
import { timerOps as ops } from './ops.ts'
import { createTimer } from './types.ts'

describe('timer ops', () => {
  it('counts down from start time without ticks', () => {
    const t = ops.start(createTimer('down', 60_000), 1_000)
    expect(displayMsAt(t, 1_000)).toBe(60_000)
    expect(displayMsAt(t, 31_000)).toBe(30_000)
    expect(displayMsAt(t, 99_000)).toBe(0)
    expect(expiryAt(t)).toBe(61_000)
  })

  it('pause banks elapsed time and resume continues', () => {
    let t = ops.start(createTimer('down', 60_000), 0)
    t = ops.pause(t, 10_000)
    expect(isRunning(t)).toBe(false)
    expect(displayMsAt(t, 50_000)).toBe(50_000)
    t = ops.start(t, 50_000)
    expect(displayMsAt(t, 55_000)).toBe(45_000)
  })

  it('adjust adds time to a running countdown', () => {
    let t = ops.start(createTimer('down', 60_000), 0)
    t = ops.adjust(t, 10_000, 20_000)
    expect(isRunning(t)).toBe(true)
    expect(displayMsAt(t, 20_000)).toBe(50_000)
    expect(displayMsAt(t, 30_000)).toBe(40_000)
  })

  it('set changes the displayed value for both directions', () => {
    expect(displayMsAt(ops.set(createTimer('down', 60_000), 5_000, 0), 0)).toBe(5_000)
    expect(displayMsAt(ops.set(createTimer('up', null), 7_000, 0), 0)).toBe(7_000)
  })

  it('start on an expired countdown is a no-op', () => {
    const t = ops.expire(ops.start(createTimer('down', 1_000), 0), 1_000)
    expect(ops.start(t, 2_000)).toBe(t)
    expect(t.expiredAt).toBe(1_000)
  })

  it('remaining is always within [0, duration] for any start/pause sequence', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.boolean(), fc.integer({ min: 0, max: 5_000 })), { maxLength: 30 }),
        (steps) => {
          let t = createTimer('down', 60_000)
          let now = 0
          for (const [start, dt] of steps) {
            now += dt
            t = start ? ops.start(t, now) : ops.pause(t, now)
            const shown = displayMsAt(t, now)
            if (shown < 0 || shown > 60_000) return false
          }
          return true
        },
      ),
    )
  })
})

describe('formatClock', () => {
  it('rounds countdowns up and count-ups down', () => {
    expect(formatClock(300, { direction: 'down' })).toBe('0:01')
    expect(formatClock(0, { direction: 'down' })).toBe('0:00')
    expect(formatClock(59_999, { direction: 'up' })).toBe('0:59')
    expect(formatClock(3_725_000, { direction: 'up' })).toBe('1:02:05')
  })
  it('shows tenths below the threshold', () => {
    expect(formatClock(9_420, { direction: 'down', tenthsBelowMs: 60_000 })).toBe('9.5')
    expect(formatClock(61_000, { direction: 'down', tenthsBelowMs: 60_000 })).toBe('1:01')
  })
  it('parses clock text', () => {
    expect(parseClock('1:30')).toBe(90_000)
    expect(parseClock('45')).toBe(45_000)
    expect(parseClock('1:00:00')).toBe(3_600_000)
    expect(parseClock('a:b')).toBeNull()
  })
})

describe('estimateOffset', () => {
  it('uses the lowest-rtt sample', () => {
    const est = estimateOffset([
      { t0: 0, t1: 200, serverTime: 5_150 },
      { t0: 1_000, t1: 1_010, serverTime: 6_005 },
      { t0: 2_000, t1: 2_100, serverTime: 7_000 },
    ])
    expect(est).toEqual({ rtt: 10, offset: 5_000 })
  })
  it('error stays within rtt/2 for asymmetric delays', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1e6, max: 1e6 }),
        fc.array(fc.tuple(fc.integer({ min: 0, max: 300 }), fc.integer({ min: 0, max: 300 })), {
          minLength: 1,
          maxLength: 8,
        }),
        (offset, delays) => {
          const samples = delays.map(([up, down], i) => {
            const t0 = i * 1000
            return { t0, t1: t0 + up + down, serverTime: t0 + up + offset }
          })
          const est = estimateOffset(samples)!
          return Math.abs(est.offset - offset) <= est.rtt / 2 + 1e-9
        },
      ),
    )
  })
})

describe('formatClock secondsOnly', () => {
  it('shows plain seconds and tenths for shot clocks', () => {
    expect(formatClock(24_000, { direction: 'down', secondsOnly: true })).toBe('24')
    expect(
      formatClock(13_200, { direction: 'down', secondsOnly: true, tenthsBelowMs: 5_000 }),
    ).toBe('14')
    expect(formatClock(4_320, { direction: 'down', secondsOnly: true, tenthsBelowMs: 5_000 })).toBe(
      '4.4',
    )
  })
})
