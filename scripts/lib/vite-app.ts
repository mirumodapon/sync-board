// Shared Vite+ config for every frontend app (index and board-*).
import { defineConfig, type Plugin } from 'vite-plus'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'
import { SITE_BASE, appOf } from './apps.ts'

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

export function appConfig(dir: string) {
  const app = appOf(dir)
  return defineConfig({
    base: app.base,
    define: { 'import.meta.env.VITE_SB_BASE': JSON.stringify(SITE_BASE) },
    plugins: [preact(), tailwindcss(), rootLinks()],
    build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: true },
    server: {
      port: app.devPort,
      strictPort: true,
      // Pages are opened through the dev gateway on :3000; HMR talks to Vite directly.
      hmr: { clientPort: app.devPort },
    },
  })
}
