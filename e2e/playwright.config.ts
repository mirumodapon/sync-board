import { defineConfig, devices } from '@playwright/test'

const PORT = 3987

/** Runs against the production build (`pnpm build` first). */
export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.ts',
  timeout: 30_000,
  fullyParallel: false,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'en-US', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: 'ipad.e2e.ts' },
    // Safari's engine with an iPad's screen and touch (`playwright install webkit`).
    { name: 'ipad', use: { ...devices['iPad Pro 11'] }, testMatch: 'ipad.e2e.ts' },
  ],
  webServer: {
    command: `node dist/server/index.js`,
    cwd: '..',
    url: `http://127.0.0.1:${PORT}/healthz`,
    env: { PORT: String(PORT), HOST: '127.0.0.1', PERSIST_ROOMS: 'false', LOG_LEVEL: 'warn' },
    reuseExistingServer: false,
  },
})
