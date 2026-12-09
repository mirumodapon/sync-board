import type { TeamSide } from '@sync-board/core'

export type Gesture = 'up' | 'down' | 'left' | 'right' | 'tap' | 'doubletap'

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
/** A second tap within this time makes a double tap (only on targets that have one). */
const DOUBLE_TAP_MS = 300
const FEEDBACK = ['sb-swiped-up', 'sb-swiped-down', 'sb-swiped-left', 'sb-swiped-right']
/** Trackpad: travel (px) that counts as one swipe, and the pause that ends a scroll. */
const WHEEL_PX = 40
const WHEEL_QUIET_MS = 150
/** Mouse wheel: each notch is a swipe, at most one per this many ms. */
const NOTCH_MS = 100

/**
 * Whether a wheel event comes from a trackpad (smooth, coasting) rather than a mouse wheel (notches).
 * Chrome and Safari also report the legacy `wheelDelta`, which a trackpad sets to exactly −3 × the
 * pixel delta and a wheel to whole notches (±120). Firefox has no `wheelDelta` but reports a wheel
 * in lines. `deltaMode` is read first: Firefox decides it by what the page reads first.
 */
function fromTrackpad(e: WheelEvent): boolean {
  if (e.deltaMode !== 0) return false
  const legacy = e as WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number }
  const wd = legacy.wheelDeltaY || legacy.wheelDeltaX
  if (!wd) return true
  return wd === -3 * (e.deltaY || e.deltaX)
}

/** Which way a movement goes, or null when it is too short or diagonal. */
function direction(dx: number, dy: number): Exclude<Gesture, 'tap' | 'doubletap'> | null {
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

/**
 * The target an event is on: its `data-swipe` name, team side and item. The item is looked up
 * from the element touched, so it may sit inside the target (a clock's minutes) or around it.
 */
function targetOf(el: HTMLElement, touched: EventTarget | null) {
  const from = touched instanceof Element ? touched : el
  return {
    name: el.dataset.swipe!,
    side: el.closest<HTMLElement>('[data-side]')?.dataset.side as TeamSide | undefined,
    item: from.closest<HTMLElement>('[data-item]')?.dataset.item,
  }
}

/**
 * Pointer and wheel handlers for a board: a tap or a swipe (up, down, left, right) that starts on
 * an element with `data-swipe` calls `fn`. Each swiped element also gets a short nudge as feedback.
 * The mouse wheel swipes too, the way it scrolls: up / down, and left / right with Shift or a
 * sideways trackpad scroll. On a mouse wheel each notch is a swipe (at most one per NOTCH_MS);
 * on a trackpad one scroll is one swipe, however long it coasts.
 * Targets for which `hasDoubleTap` is true also know a double tap; their single tap then waits
 * DOUBLE_TAP_MS to be sure it is not the first half of one.
 */
export function swipeHandlers(
  fn: SwipeFn,
  hasDoubleTap: (target: string) => boolean = () => false,
) {
  let firstTap: { el: HTMLElement; timer: ReturnType<typeof setTimeout> } | null = null
  let start: {
    x: number
    y: number
    el: HTMLElement
    touched: EventTarget | null
    id: number
    at: number
  } | null = null
  let wheel = { el: null as HTMLElement | null, dx: 0, dy: 0, last: 0, step: 0, done: false }
  const swipeOn = (
    el: HTMLElement,
    touched: EventTarget | null,
    gesture: Exclude<Gesture, 'tap' | 'doubletap'>,
  ) => {
    const t = targetOf(el, touched)
    fn(t.name, t.side, gesture, t.item)
    nudge(el, gesture)
  }
  return {
    onWheel(e: WheelEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-swipe]')
      if (!el || e.ctrlKey) return // ctrl + wheel is a pinch / zoom
      e.preventDefault()
      const trackpad = fromTrackpad(e)
      const now = e.timeStamp
      // A pause, or moving on to another target, starts a new scroll.
      if (now - wheel.last > WHEEL_QUIET_MS || wheel.el !== el)
        wheel = { el, dx: 0, dy: 0, last: now, step: -Infinity, done: false }
      wheel.last = now
      // Shift turns a plain mouse wheel sideways (some systems do this themselves).
      const [x, y] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY]

      if (!trackpad) {
        // Throttled: a fast spin keeps counting, but no faster than one step per NOTCH_MS.
        if (now - wheel.step < NOTCH_MS || (!x && !y)) return
        wheel.step = now
        return swipeOn(
          el,
          e.target,
          Math.abs(y) >= Math.abs(x) ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right',
        )
      }

      if (wheel.done) return
      wheel.dx += x
      wheel.dy += y
      if (Math.max(Math.abs(wheel.dx), Math.abs(wheel.dy)) < WHEEL_PX) return
      const gesture = direction(wheel.dx, wheel.dy)
      if (!gesture) return
      wheel.done = true
      swipeOn(el, e.target, gesture)
    },
    onPointerDown(e: PointerEvent) {
      const el = (e.target as Element).closest<HTMLElement>('[data-swipe]')
      if (!el) return
      start = { x: e.clientX, y: e.clientY, el, touched: e.target, id: e.pointerId, at: Date.now() }
    },
    onPointerUp(e: PointerEvent) {
      const s = start
      start = null
      if (!s || s.id !== e.pointerId) return
      const dx = e.clientX - s.x
      const dy = e.clientY - s.y
      const t = targetOf(s.el, s.touched)
      if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX && Date.now() - s.at < TAP_MS) {
        if (!hasDoubleTap(t.name)) return fn(t.name, t.side, 'tap', t.item)
        if (firstTap?.el === s.el) {
          clearTimeout(firstTap.timer)
          firstTap = null
          return fn(t.name, t.side, 'doubletap', t.item)
        }
        if (firstTap) clearTimeout(firstTap.timer)
        firstTap = {
          el: s.el,
          timer: setTimeout(() => {
            firstTap = null
            fn(t.name, t.side, 'tap', t.item)
          }, DOUBLE_TAP_MS),
        }
        return
      }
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
