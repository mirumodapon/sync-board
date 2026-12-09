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
/**
 * Switches to the waiting version and reloads. Every open window shows the prompt; once one of
 * them has switched, nothing is left waiting for the others and they only need to reload.
 */
async function applyUpdate() {
  const reload = () => location.reload()
  const reg = await navigator.serviceWorker.getRegistration(BASE)
  if (!reg?.waiting) return reload()
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
  reg.waiting.postMessage({ type: 'SKIP_WAITING' })
  // Should the switch never be reported, reload anyway: the new version is active by then.
  setTimeout(reload, 3000)
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.isSecureContext) return
  const wb = new Workbox(sitePath('sw.js'), { scope: BASE })
  wb.addEventListener('waiting', () => (updateReady.value = applyUpdate))
  void wb.register().catch(() => {
    // Offline support is a bonus; the app works without it.
  })
}
