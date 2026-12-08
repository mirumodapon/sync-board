import { describe, expect, it } from 'vite-plus/test'
import { BOARD_MIN_CONTRAST, contrast } from '../src/define.ts'
import { themes } from '../src/index.ts'

describe('board token contrast (WCAG)', () => {
  for (const t of themes) {
    for (const [token, min] of Object.entries(BOARD_MIN_CONTRAST)) {
      it(`${t.id}: ${token} >= ${min}`, () => {
        const fg = t.board[token as keyof typeof t.board]
        expect(contrast(fg, t.board.bg)).toBeGreaterThanOrEqual(min)
      })
    }
  }
})

describe('contrast()', () => {
  it('black on white is 21', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
  })
})
