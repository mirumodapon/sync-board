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

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    // iOS Safari has no Fullscreen API for pages; "Add to Home Screen" is the fallback.
  }
}

export function haptic(pattern: number | number[] = 10) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // unsupported
  }
}
