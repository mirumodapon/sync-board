import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test('the app installs a service worker and opens offline after the first visit', async ({
  browser,
}) => {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto('/')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  )
  // Wait until the worker controls the page (precaching done)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok))
  })
  await ctx.setOffline(true)
  await page.goto('/board-timer-classic/#/preview')
  await expect(page.locator('.sb-board .font-board')).toBeVisible()
  await page.goto('/#/solo')
  await expect(page.getByRole('heading', { name: 'New offline board' })).toBeVisible()
  await ctx.close()
})

test('Update works in every open window, not only the first one clicked', async ({ browser }) => {
  const sw = 'dist/public/sw.js'
  const original = readFileSync(sw, 'utf8')
  const ctx = await browser.newContext()
  try {
    const a = await ctx.newPage()
    await a.goto('/')
    await a.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 15_000,
    })
    const b = await ctx.newPage()
    await b.goto('/#/solo')
    await b.waitForFunction(() => navigator.serviceWorker.controller !== null)

    // A new release: both windows offer the update
    writeFileSync(sw, `${original}\n// next release\n`)
    await a.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
    const update = (p: typeof a) => p.getByRole('button', { name: 'Update', exact: true })
    await expect(update(a)).toBeVisible({ timeout: 15_000 })
    await expect(update(b)).toBeVisible({ timeout: 15_000 })

    for (const p of [a, b]) {
      const reload = p.waitForEvent('load')
      await update(p).click()
      await reload
      await expect(update(p)).toHaveCount(0)
    }
  } finally {
    writeFileSync(sw, original)
    await ctx.close()
  }
})
