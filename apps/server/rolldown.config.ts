import { defineConfig } from 'rolldown'

// Everything (express, socket.io, pino, @sync-board/core) is bundled into one file so that
// `node dist/server/index.js` needs no node_modules.
export default defineConfig({
  input: 'src/index.ts',
  platform: 'node',
  // Optional native speed-ups of `ws`; it falls back to JS when they are missing.
  external: ['bufferutil', 'utf-8-validate'],
  transform: {
    define: { 'process.env.SYNC_BOARD_DEV': '""' },
  },
  output: {
    file: 'dist/index.js',
    format: 'esm',
    sourcemap: true,
    codeSplitting: false,
    banner:
      "import { createRequire as __sbCreateRequire } from 'node:module';\n" +
      'const require = __sbCreateRequire(import.meta.url);',
  },
})
