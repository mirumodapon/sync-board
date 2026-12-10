import { signal } from '@preact/signals'

export const wakeLockActive = signal(false)
let sentinel: WakeLockSentinel | null = null
let wanted = false

async function acquire() {
  if (!wanted || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return
  try {
    sentinel = await navigator.wakeLock.request('screen')
    wakeLockActive.value = true
    sentinel.addEventListener('release', () => (wakeLockActive.value = false))
  } catch {
    wakeLockActive.value = false
  }
}

/** Keep the screen awake (displays). Re-acquired whenever the page becomes visible again. */
export function keepAwake() {
  if (wanted) return
  wanted = true
  void acquire()
  document.addEventListener('visibilitychange', () => void acquire())
}

export const wakeLockSupported = () => 'wakeLock' in navigator && window.isSecureContext

export const isFullscreen = signal(Boolean(document.fullscreenElement))
document.addEventListener(
  'fullscreenchange',
  () => (isFullscreen.value = Boolean(document.fullscreenElement)),
)

/** iPhone / iPad, iPadOS included (it reports itself as a Mac with a touch screen). */
export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** Opened from the Home Screen (or an installed app): already without browser bars. */
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true

/** iPhone Safari has no Fullscreen API for pages; iPad Safari does. */
const canFullscreen = () => typeof document.documentElement.requestFullscreen === 'function'

/**
 * Solo boards on iOS skip full screen: a swipe down leaves it, which clashes with swiping the
 * board; the Home Screen app has no browser bars and no such gesture.
 */
const preferHomeScreen = (solo: boolean) => isIOS() && (solo || !canFullscreen())

/** Whether the full-screen button makes sense here. */
export const fullscreenUseful = (solo = false) => !(preferHomeScreen(solo) && isStandalone())

/** The "Add to Home Screen" guide, shown instead of full screen on iOS. */
export const homeScreenHint = signal(false)

/** `solo`: a solo board or its control panel, where iOS gets the Home Screen guide instead. */
export async function toggleFullscreen(solo = false) {
  if (!document.fullscreenElement && preferHomeScreen(solo)) {
    if (!isStandalone()) homeScreenHint.value = true
    return
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    // refused (e.g. not from a user gesture)
  }
}

export function haptic(pattern: number | number[] = 10) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // unsupported
  }
}
