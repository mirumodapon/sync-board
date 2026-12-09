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
/** Wheel travel (px) that counts as one swipe, and the pause that ends a scroll. */
const WHEEL_PX = 40
const WHEEL_QUIET_MS = 150

/** Which way a movement goes, or null when it is too short or diagonal. */
function direction(dx: number, dy: number): Exclude<Gesture, 'tap'> | null {
  if (Math.abs(dy) >= MIN_PX && Math.abs(dy) >= Math.abs(dx) * RATIO) return dy < 0 ? 'up' : 'down'
  if (Math.abs(dx) >= MIN_PX && Math.abs(dx) >= Math.abs(dy) * RATIO)
    return dx < 0 ? 'left' : 'right'
  return null
}

function nudge(el: HTMLElement, gesture: Gesture) {
  el.classList.remove(...FEEDBACK)
  void el.offsetWidth
  el.classList.add(`sb-swiped-${gesture}`)
}

/** The target an event is on: its `data-swipe` name, team side and item. */
function targetOf(el: HTMLElement) {
  return {
    name: el.dataset.swipe!,
    side: el.closest<HTMLElement>('[data-side]')?.dataset.side as TeamSide | undefined,
    item: el.closest<HTMLElement>('[data-item]')?.dataset.item,
  }
}

/**
 * Pointer and wheel handlers for a board: a tap or a swipe (up, down, left, right) that starts on
 * an element with `data-swipe` calls `fn`. Each swiped element also gets a short nudge as feedback.
 * The mouse wheel swipes too, the way it scrolls: up / down, and left / right with Shift or a
 * sideways trackpad scroll. One scroll is one swipe, however long it coasts.
 */
export function swipeHandlers(fn: SwipeFn) {
  let start: { x: number; y: number; el: HTMLElement; id: number; at: number } | null = null
  let wheel = { el: null as HTMLElement | null, dx: 0, dy: 0, last: 0, done: false }
  return {
    onWheel(e: WheelEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-swipe]')
      if (!el || e.ctrlKey) return // ctrl + wheel is a pinch / zoom
      e.preventDefault()
      const now = e.timeStamp
      // A pause, or moving on to another target, starts a new scroll.
      if (now - wheel.last > WHEEL_QUIET_MS || wheel.el !== el)
        wheel = { el, dx: 0, dy: 0, last: now, done: false }
      wheel.last = now
      if (wheel.done) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
      // Shift turns a plain mouse wheel sideways (some systems do this themselves).
      const [x, y] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY]
      wheel.dx += x * unit
      wheel.dy += y * unit
      if (Math.max(Math.abs(wheel.dx), Math.abs(wheel.dy)) < WHEEL_PX) return
      const gesture = direction(wheel.dx, wheel.dy)
      if (!gesture) return
      wheel.done = true
      const t = targetOf(el)
      fn(t.name, t.side, gesture, t.item)
      nudge(el, gesture)
    },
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
      const t = targetOf(s.el)
      if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX && Date.now() - s.at < TAP_MS)
        return fn(t.name, t.side, 'tap', t.item)
      const gesture = direction(dx, dy)
      if (!gesture) return // too short or diagonal: ambiguous, ignored
      fn(t.name, t.side, gesture, t.item)
      nudge(s.el, gesture)
    },
    onPointerCancel() {
      start = null
    },
  }
}
