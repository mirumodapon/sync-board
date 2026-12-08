import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

// This test runs its own server so it can kill and restart it.
const PORT = 3986
const base = `http://127.0.0.1:${PORT}`
const dataDir = mkdtempSync(join(tmpdir(), 'sync-board-e2e-'))
let server: ChildProcess | null = null

async function start() {
  server = spawn(process.execPath, ['dist/server/index.js'], {
    cwd: join(import.meta.dirname, '..'),
    env: {
      ...process.env,
      PORT: String(PORT),
      HOST: '127.0.0.1',
      DATA_DIR: dataDir,
      LOG_LEVEL: 'warn',
    },
    stdio: 'ignore',
  })
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${base}/healthz`)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('server did not start')
}
async function stop() {
  const s = server
  if (!s) return
  server = null
  await new Promise((r) => {
    s.once('exit', r)
    s.kill('SIGTERM')
  })
}

test.afterAll(async () => {
  await stop()
  rmSync(dataDir, { recursive: true, force: true })
})

test('displays keep counting through a server restart and resync afterwards', async ({
  browser,
}) => {
  await start()
  const ctx = await browser.newContext({ baseURL: base, locale: 'en-US' })
  const ctl = await ctx.newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: 'Timer' }).click()
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()
  await ctl.getByRole('button', { name: 'Start', exact: true }).click()

  const display = await (await browser.newContext({ baseURL: base, locale: 'en-US' })).newPage()
  await display.goto(`/board-timer-classic/#/r/${code}`)
  await display.getByText('Tap to enable sound and full screen').click()
  const digits = display.locator('.sb-board .font-board')
  await expect(digits).toHaveText(/^4:5\d$/)

  await stop()
  await expect(display.getByText(/reconnecting/i)).toBeVisible({ timeout: 5000 })
  const during = await digits.textContent()
  await display.waitForTimeout(1500)
  expect(await digits.textContent()).not.toBe(during) // still counting while offline

  await start()
  await expect(display.getByText(/reconnecting/i)).toBeHidden({ timeout: 10_000 })
  // The controller reconnects with its token and can still control the restored room.
  await ctl.getByRole('button', { name: 'Pause', exact: true }).click()
  const paused = await digits.textContent()
  await display.waitForTimeout(1200)
  await expect(digits).toHaveText(paused!)
})
