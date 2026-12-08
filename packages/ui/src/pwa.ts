/// <reference types="vite/client" />
import { BASE, sitePath } from './env.ts'
import { signal } from '@preact/signals'
import { Workbox } from 'workbox-window'

/** Set when a new version is installed and waiting; calling it switches to it and reloads. */
export const updateReady = signal<(() => void) | null>(null)

/**
 * Registers the service worker (production builds on HTTPS or localhost only: browsers refuse it
 * on plain-HTTP LAN addresses). A new version waits until the user chooses to update.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.isSecureContext) return
  const wb = new Workbox(sitePath('sw.js'), { scope: BASE })
  wb.addEventListener('waiting', () => {
    updateReady.value = () => {
      wb.addEventListener('controlling', () => location.reload())
      wb.messageSkipWaiting()
    }
  })
  void wb.register().catch(() => {
    // Offline support is a bonus; the app works without it.
  })
}
