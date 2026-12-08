import { signal } from '@preact/signals'
import type { LayoutMeta } from '@sync-board/core'
import { sitePath } from './env.ts'

/** All installed board layouts (/layouts.json, generated at build time). */
export const layouts = signal<LayoutMeta[] | null>(null)

let loading: Promise<LayoutMeta[]> | null = null
export function loadLayouts(): Promise<LayoutMeta[]> {
  loading ??= fetch(sitePath('layouts.json'))
    .then((r) => (r.ok ? (r.json() as Promise<LayoutMeta[]>) : []))
    .catch(() => [] as LayoutMeta[])
    .then((list) => (layouts.value = list))
  return loading
}

export const layoutsFor = (sportId: string) =>
  (layouts.value ?? []).filter((l) => l.sportId === sportId)

/** URL of a board app for a room / solo board. */
export function boardUrl(layout: Pick<LayoutMeta, 'app'>, hash: string, absolute = false): string {
  const path = sitePath(`${layout.app}/#${hash}`)
  return absolute ? new URL(path, location.origin).toString() : path
}

/** Where a solo board opens: its board app (operated by touch), or the control page as a fallback. */
export function soloBoardHref(boardId: string, sportId: string, layoutId?: string | null): string {
  const list = layoutsFor(sportId)
  const layout = list.find((l) => l.id === layoutId) ?? list[0]
  return layout ? boardUrl(layout, `/solo/${boardId}`) : `#/solo/${boardId}`
}
