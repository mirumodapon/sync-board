/// <reference types="vite/client" />

/**
 * `pnpm build:static`: a frontend-only build with no server. Only offline (solo) boards exist;
 * online rooms, joining and pairing are left out.
 */
export const STATIC_BUILD = import.meta.env.VITE_SB_STATIC === '1'

/**
 * Where the site lives: "/" normally, "/repo/" on a GitHub Pages project site (SB_BASE at build
 * time). Every app sits under it: the index at BASE, boards at BASE + "board-…/", docs at BASE + "docs/".
 */
export const BASE: string = import.meta.env.VITE_SB_BASE || '/'

/** This app's version (package.json) and build id; "dev" under the dev server. */
export const APP_VERSION: string = import.meta.env.VITE_SB_VERSION || 'dev'
export const APP_BUILD: string = import.meta.env.VITE_SB_BUILD || 'dev'

/** A site path under BASE: sitePath('docs/') -> "/repo/docs/". */
export const sitePath = (path: string) => BASE + path.replace(/^\//, '')
