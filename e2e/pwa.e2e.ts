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

// In this file (not run in parallel with itself): the tests below rewrite dist/public files too.
test('About on the home page: the version and the latest changes', async ({ page }) => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }
  await page.goto('/')
  await page.getByRole('button', { name: 'About and version' }).click()
  const about = page.getByRole('dialog', { name: 'About Sync Board' })
  await expect(about.getByTestId('app-version')).toHaveText(`Version ${pkg.version}`)
  await expect(about.getByText(/^The last \d+ versions$/)).toBeVisible()
  await expect(about.locator('ol > li').first()).toContainText(pkg.version)
  expect(await about.locator('ol > li').count()).toBeLessThanOrEqual(10)

  await about.getByRole('button', { name: 'Check for updates' }).click()
  await expect(about.getByRole('status')).toHaveText("You're up to date")
  await about.getByRole('button', { name: 'Close' }).click()
  await expect(about).toHaveCount(0)
})

test('About: checking finds a new release and updates to it', async ({ browser }) => {
  const sw = 'dist/public/sw.js'
  const version = 'dist/public/version.json'
  const originals = [sw, version].map((f) => [f, readFileSync(f, 'utf8')] as const)
  const ctx = await browser.newContext()
  try {
    const page = await ctx.newPage()
    await page.goto('/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 15_000,
    })
    // The server now has another build
    writeFileSync(sw, `${originals[0]![1]}\n// next release\n`)
    const next = { ...JSON.parse(originals[1]![1]), version: '9.9.9', build: 'next-build' }
    writeFileSync(version, JSON.stringify(next))

    await page.getByRole('button', { name: 'About and version' }).click()
    const about = page.getByRole('dialog', { name: 'About Sync Board' })
    await about.getByRole('button', { name: 'Check for updates' }).click()
    await expect(about.getByRole('status')).toHaveText('Version 9.9.9 is available', {
      timeout: 25_000,
    })
    const reload = page.waitForEvent('load')
    await about.getByRole('button', { name: 'Update', exact: true }).click()
    await reload
    await expect(page.getByRole('dialog', { name: 'About Sync Board' })).toHaveCount(0)
  } finally {
    for (const [f, text] of originals) writeFileSync(f, text)
    await ctx.close()
  }
})
