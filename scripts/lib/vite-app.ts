// Shared Vite+ config for every frontend app (index and board-*).
import { defineConfig, type Plugin } from 'vite-plus'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, SITE_BASE, appOf, type AppInfo } from './apps.ts'
import { fontFaceCss, sharedFonts } from './fonts.ts'

/** Site-level files shared by all apps; injected after Vite's base rewriting so they stay at the site base. */
function rootLinks(): Plugin {
  return {
    name: 'sync-board:root-links',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'link',
          attrs: { rel: 'icon', href: `${SITE_BASE}icons/favicon.svg`, type: 'image/svg+xml' },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'apple-touch-icon', href: `${SITE_BASE}icons/apple-touch-icon.png` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'manifest', href: `${SITE_BASE}manifest.webmanifest` },
          injectTo: 'head',
        },
      ],
    },
  }
}

/**
 * The board fonts exist once for the whole site: the index emits them (and serves them in dev),
 * every app declares them inline instead of bundling its own copy.
 */
function siteFonts(app: AppInfo): Plugin {
  const owner = app.kind === 'index'
  return {
    name: 'sync-board:site-fonts',
    transformIndexHtml: {
      order: 'post',
      handler: () => [{ tag: 'style', children: fontFaceCss(), injectTo: 'head-prepend' }],
    },
    configureServer(server) {
      if (!owner) return
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        const font = sharedFonts().find((f) => path === SITE_BASE + f.fileName)
        if (!font) return next()
        res.setHeader('Content-Type', 'font/woff2')
        res.end(font.source)
      })
    },
    generateBundle() {
      if (!owner) return
      for (const f of sharedFonts())
        this.emitFile({ type: 'asset', fileName: f.fileName, source: f.source })
    },
  }
}

const VERSION = (
  JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string }
).version

export function appConfig(dir: string) {
  const app = appOf(dir)
  return defineConfig({
    base: app.base,
    define: {
      'import.meta.env.VITE_SB_BASE': JSON.stringify(SITE_BASE),
      // What this build is, for the About dialog's update check (see version.json).
      'import.meta.env.VITE_SB_VERSION': JSON.stringify(VERSION),
      'import.meta.env.VITE_SB_BUILD': JSON.stringify(process.env.SB_BUILD_ID ?? 'dev'),
    },
    plugins: [preact(), tailwindcss(), rootLinks(), siteFonts(app)],
    build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: true },
    server: {
      port: app.devPort,
      strictPort: true,
      // Pages are opened through the dev gateway on :3000; HMR talks to Vite directly.
      hmr: { clientPort: app.devPort },
    },
  })
}
