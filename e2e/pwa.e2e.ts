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
