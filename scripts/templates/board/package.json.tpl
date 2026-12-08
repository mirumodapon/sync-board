{
  "name": "@sync-board/__app__",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vp dev",
    "build": "vp build",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "@preact/signals": "catalog:",
    "@sync-board/core": "workspace:*",
    "@sync-board/theme": "workspace:*",
    "@sync-board/ui": "workspace:*",
    "@tabler/icons-preact": "catalog:",
    "preact": "catalog:"
  },
  "devDependencies": {
    "@babel/core": "catalog:",
    "@preact/preset-vite": "catalog:",
    "@tailwindcss/vite": "catalog:",
    "daisyui": "catalog:",
    "tailwindcss": "catalog:",
    "vite": "catalog:",
    "vite-plus": "catalog:"
  },
  "syncBoard": {
    "kind": "board",
    "sport": "__sport__",
    "devPort": __devPort__
  }
}
