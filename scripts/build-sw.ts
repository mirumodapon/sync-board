// Generates dist/public/sw.js: precaches every app (index + boards) so displays and solo mode
// keep working offline. Docs are cached on first visit; the API and socket.io never are.
import { generateSW } from 'workbox-build'
import { join } from 'node:path'
import { PUBLIC_DIR, SITE_BASE } from './lib/apps.ts'

// build:static passes its own output folder.
const OUT = process.env.SB_PUBLIC_DIR || PUBLIC_DIR

const { count, size, warnings } = await generateSW({
  globDirectory: OUT,
  globPatterns: ['**/*.{html,js,css,woff2,woff,svg,png,webmanifest}'],
  globIgnores: ['docs/**', 'sw.js', 'workbox-*.js', '**/*.map'],
  swDest: join(OUT, 'sw.js'),
  // Fonts and the largest board bundles stay well below this.
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
  // Hashed files under assets/ are unique per build; no need to revalidate them.
  dontCacheBustURLsMatching: /[\\/]assets[\\/]/,
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  // The page asks before switching to a new version (see packages/ui/src/pwa.ts).
  skipWaiting: false,
  navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//, new RegExp(`^${SITE_BASE}docs/`)],
  runtimeCaching: [
    {
      urlPattern: ({ url }) => /\/(layouts|version)\.json$/.test(url.pathname),
      handler: 'NetworkFirst',
      options: { cacheName: 'sb-meta', networkTimeoutSeconds: 3 },
    },
    {
      urlPattern: ({ url }) => url.pathname.includes('/docs/'),
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'sb-docs', expiration: { maxEntries: 200 } },
    },
  ],
})
for (const w of warnings) console.warn(`build-sw: ${w}`)
console.log(`build-sw: precached ${count} files, ${(size / 1024 / 1024).toFixed(1)} MB`)
