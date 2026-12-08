import { expect, test } from '@playwright/test'
import { createTimerRoom, digits, openDisplay } from './helpers.ts'

test('two displays agree, even when one has a clock 5 minutes fast', async ({ browser }) => {
  const { ctl, code } = await createTimerRoom(browser)
  const a = await openDisplay(browser, code)
  const b = await openDisplay(browser, code, 5 * 60_000)
  await ctl.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(digits(a)).toHaveText('4:58', { timeout: 4000 })
  // Sample both displays at the same moment a few times: they must show the same second.
  let mismatches = 0
  for (let i = 0; i < 10; i++) {
    const [x, y] = await Promise.all([digits(a).textContent(), digits(b).textContent()])
    if (x !== y) mismatches++
    await a.waitForTimeout(137)
  }
  // Allow one sample landing on a second boundary.
  expect(mismatches).toBeLessThanOrEqual(1)
})

test('countdown expiry shows time up', async ({ browser }) => {
  const { ctl, code } = await createTimerRoom(browser)
  const d = await openDisplay(browser, code)
  await ctl.getByRole('button', { name: 'Set', exact: true }).click()
  await ctl.locator('dialog input').fill('0:02')
  await ctl.getByRole('button', { name: 'OK' }).click()
  await expect(digits(d)).toHaveText('0:02')
  await ctl.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(d.getByText("Time's up")).toBeVisible({ timeout: 5000 })
  await expect(digits(d)).toHaveText('0:00')
  await expect(digits(d)).toHaveClass(/sb-flash/)
})

test('controller changes display language and theme; a newer local change wins', async ({
  browser,
}) => {
  const { ctl, code } = await createTimerRoom(browser)
  const d = await openDisplay(browser, code)
  await ctl.getByRole('button', { name: 'Settings' }).click()
  const displays = ctl.locator('fieldset', { hasText: 'All displays' })
  await displays.getByRole('combobox').nth(0).selectOption('zh-TW')
  await displays.getByRole('combobox').nth(1).selectOption('rose-pine-moon')
  await expect(d.locator('html')).toHaveAttribute('lang', 'zh-TW')
  await expect(d.locator('html')).toHaveAttribute('data-theme', 'rose-pine-moon')
  // Change it back on the display itself
  await d.mouse.move(10, 10)
  await d.getByRole('combobox').nth(0).selectOption('en')
  await expect(d.locator('html')).toHaveAttribute('lang', 'en')
  // An unrelated update from the controller must not override the newer local choice
  await ctl.getByRole('button', { name: 'Control' }).click()
  await ctl.getByRole('button', { name: '+10s' }).click()
  await d.waitForTimeout(500)
  await expect(d.locator('html')).toHaveAttribute('lang', 'en')
})
