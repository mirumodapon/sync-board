import type { TeamSide } from '@sync-board/core'

export type SwipeFn = (target: string, side: TeamSide | undefined, dir: 1 | -1) => void

/** Minimum vertical travel (px) and how much more vertical than horizontal it must be. */
const MIN_PX = 24
const RATIO = 1.5

/**
 * Pointer handlers for a board: a vertical swipe that starts on an element with `data-swipe`
 * calls `fn` (+1 up, −1 down). Each element also gets a short flash as feedback.
 */
export function swipeHandlers(fn: SwipeFn) {
  let start: { x: number; y: number; el: HTMLElement; id: number } | null = null
  return {
    onPointerDown(e: PointerEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-swipe]')
      if (!el) return
      start = { x: e.clientX, y: e.clientY, el, id: e.pointerId }
    },
    onPointerUp(e: PointerEvent) {
      const s = start
      start = null
      if (!s || s.id !== e.pointerId) return
      const dx = e.clientX - s.x
      const dy = e.clientY - s.y
      if (Math.abs(dy) < MIN_PX || Math.abs(dy) < Math.abs(dx) * RATIO) return
      const dir = dy < 0 ? 1 : -1
      const sideEl = s.el.closest<HTMLElement>('[data-side]')
      fn(s.el.dataset.swipe!, sideEl?.dataset.side as TeamSide | undefined, dir)
      s.el.classList.remove('sb-swiped-up', 'sb-swiped-down')
      void s.el.offsetWidth
      s.el.classList.add(dir > 0 ? 'sb-swiped-up' : 'sb-swiped-down')
    },
    onPointerCancel() {
      start = null
    },
  }
}
