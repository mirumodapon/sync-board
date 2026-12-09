import type { TeamSide } from '@sync-board/core'

export type Gesture = 'up' | 'down' | 'left' | 'right' | 'tap'

export type SwipeFn = (
  target: string,
  side: TeamSide | undefined,
  gesture: Gesture,
  item?: string,
) => void

/** Minimum travel (px) and how much more along one axis than the other it must be. */
const MIN_PX = 24
const RATIO = 1.5
/** A tap moves less than this and is shorter than TAP_MS. */
const TAP_PX = 10
const TAP_MS = 500
const FEEDBACK = ['sb-swiped-up', 'sb-swiped-down', 'sb-swiped-left', 'sb-swiped-right']

/**
 * Pointer handlers for a board: a tap or a swipe (up, down, left, right) that starts on an
 * element with `data-swipe` calls `fn`. Each swiped element also gets a short nudge as feedback.
 */
export function swipeHandlers(fn: SwipeFn) {
  let start: { x: number; y: number; el: HTMLElement; id: number; at: number } | null = null
  return {
    onPointerDown(e: PointerEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-swipe]')
      if (!el) return
      start = { x: e.clientX, y: e.clientY, el, id: e.pointerId, at: Date.now() }
    },
    onPointerUp(e: PointerEvent) {
      const s = start
      start = null
      if (!s || s.id !== e.pointerId) return
      const dx = e.clientX - s.x
      const dy = e.clientY - s.y
      const sideEl = s.el.closest<HTMLElement>('[data-side]')
      const side = sideEl?.dataset.side as TeamSide | undefined
      const item = s.el.closest<HTMLElement>('[data-item]')?.dataset.item
      if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX && Date.now() - s.at < TAP_MS)
        return fn(s.el.dataset.swipe!, side, 'tap', item)
      let gesture: Gesture
      if (Math.abs(dy) >= MIN_PX && Math.abs(dy) >= Math.abs(dx) * RATIO)
        gesture = dy < 0 ? 'up' : 'down'
      else if (Math.abs(dx) >= MIN_PX && Math.abs(dx) >= Math.abs(dy) * RATIO)
        gesture = dx < 0 ? 'left' : 'right'
      else return // diagonal: ambiguous, ignored
      fn(s.el.dataset.swipe!, side, gesture, item)
      s.el.classList.remove(...FEEDBACK)
      void s.el.offsetWidth
      s.el.classList.add(`sb-swiped-${gesture}`)
    },
    onPointerCancel() {
      start = null
    },
  }
}
