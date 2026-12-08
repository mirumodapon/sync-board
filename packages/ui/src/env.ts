/// <reference types="vite/client" />

/**
 * `pnpm build:static`: a frontend-only build with no server. Only offline (solo) boards exist;
 * online rooms, joining and pairing are left out.
 */
export const STATIC_BUILD = import.meta.env.VITE_SB_STATIC === '1'
