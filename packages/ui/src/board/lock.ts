import { useEffect } from 'preact/hooks'

/** Places that still scroll on a locked board: open drop-down lists and dialogs. */
const SCROLLS = '[role="listbox"], [role="dialog"], [role="alertdialog"]'
const scrolls = (t: EventTarget | null) => t instanceof Element && t.closest(SCROLLS) !== null

/**
 * A solo board is operated by touch, so the browser's own gestures get in the way: double-tap
 * and pinch zoom, scrolling and its bounce, swipe-to-go-back, text selection and the long-press
 * menu. While `on`, all of them are turned off for the whole page (see `.sb-locked` in the theme).
 */
export function useLockedPage(on: boolean) {
  useEffect(() => {
    if (!on) return
    const root = document.documentElement
    root.classList.add('sb-locked')
    // Chrome on Android honours this; iOS ignores it and is handled by the listeners below.
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    const viewport = meta?.content
    if (meta) meta.content = `${viewport}, maximum-scale=1, user-scalable=no`

    const block = (e: Event) => e.preventDefault()
    const outside = (e: Event) => {
      if (!scrolls(e.target)) e.preventDefault()
    }
    // A pinch on a trackpad arrives as ctrl + wheel.
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !scrolls(e.target)) e.preventDefault()
    }
    const touch = (e: TouchEvent) => {
      if (e.touches.length > 1 || !scrolls(e.target)) e.preventDefault()
    }
    const listeners: [string, EventListener][] = [
      ['wheel', wheel as EventListener],
      ['touchmove', touch as EventListener],
      ['gesturestart', block], // Safari's pinch
      ['gesturechange', block],
      ['dblclick', block],
      ['contextmenu', outside],
      ['selectstart', outside],
    ]
    for (const [type, fn] of listeners) document.addEventListener(type, fn, { passive: false })
    return () => {
      root.classList.remove('sb-locked')
      if (meta && viewport !== undefined) meta.content = viewport
      for (const [type, fn] of listeners) document.removeEventListener(type, fn)
    }
  }, [on])
}
