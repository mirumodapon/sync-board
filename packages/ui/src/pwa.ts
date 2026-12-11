/// <reference types="vite/client" />
import { APP_BUILD, APP_VERSION, BASE, sitePath } from './env.ts'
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
export async function applyUpdate() {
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

/** version.json: what the server (or static host) serves right now. */
export interface VersionInfo {
  version: string
  commit?: string
  build?: string | null
  builtAt?: string
}

export type UpdateStatus =
  /** This is what the server has. */
  | 'latest'
  /** A newer version is installed and waiting: `updateReady` switches to it. */
  | 'ready'
  /** A newer version exists; a reload fetches it (no service worker here). */
  | 'reload'
  /** The server could not be asked. */
  | 'offline'

/** Resolves with the waiting worker once an update has installed, or null after `ms`. */
function waitForWaiting(reg: ServiceWorkerRegistration, ms: number) {
  return new Promise<ServiceWorker | null>((resolve) => {
    const done = () => {
      if (!reg.waiting) return
      clearTimeout(timer)
      resolve(reg.waiting)
    }
    const timer = setTimeout(() => resolve(reg.waiting), ms)
    const watch = (w: ServiceWorker | null) => w?.addEventListener('statechange', done)
    watch(reg.installing)
    reg.addEventListener('updatefound', () => watch(reg.installing))
    done()
  })
}

/**
 * Asks the server which version it has; when it differs from this build, fetches it (through the
 * service worker when there is one) so that `updateReady` can switch to it.
 */
export async function checkForUpdate(): Promise<{ status: UpdateStatus; latest?: VersionInfo }> {
  if (!navigator.onLine) return { status: 'offline' }
  let latest: VersionInfo
  try {
    const res = await fetch(sitePath('version.json'), { cache: 'no-store' })
    if (!res.ok) return { status: 'offline' }
    latest = (await res.json()) as VersionInfo
  } catch {
    return { status: 'offline' }
  }
  const same =
    latest.build && APP_BUILD !== 'dev'
      ? latest.build === APP_BUILD
      : latest.version === APP_VERSION
  if (same) return { status: 'latest', latest }
  const reg =
    'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration(BASE) : undefined
  if (reg) {
    await reg.update().catch(() => {})
    if (await waitForWaiting(reg, 20_000)) {
      updateReady.value = applyUpdate
      return { status: 'ready', latest }
    }
  }
  return { status: 'reload', latest }
}

export interface ChangeEntry {
  scope?: string
  text: string
}
export interface Release {
  version: string
  date: string
  features: ChangeEntry[]
  fixes: ChangeEntry[]
}

/** The newest releases (changelog.json, written by the build from CHANGELOG.md). */
export async function loadChangelog(): Promise<Release[]> {
  const res = await fetch(sitePath('changelog.json'))
  if (!res.ok) throw new Error(`changelog.json: ${res.status}`)
  return (await res.json()) as Release[]
}
