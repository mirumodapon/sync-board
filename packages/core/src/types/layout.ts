import type { Locale } from './common.ts'

/** Metadata of a board app (apps/board-*), collected into /layouts.json at build time. */
export interface LayoutMeta {
  /** e.g. "basketball-classic" (= app name without "board-") */
  id: string
  sportId: string
  /** app directory name = URL sub-path, e.g. "board-basketball-classic" */
  app: string
  name: Record<Locale, string>
  description?: Record<Locale, string>
  /** Path relative to the app root. */
  thumbnail?: string
  orientations: Array<'landscape' | 'portrait'>
  supportsTransparent: boolean
  minSportVersion: number
}

export function defineLayout(meta: LayoutMeta): LayoutMeta {
  return meta
}
