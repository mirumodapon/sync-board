import { expect, test } from '@playwright/test'

// iPad Safari freezes background tabs. A frozen tab still holds the board's host lock but never
// answers, so a newly opened window must take the board over instead of loading forever.
test('solo: a host that never answers is taken over', async ({ browser }) => {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/board-basketball-classic\/#\/solo\/[0-9a-f-]{36}$/)
  const id = /#\/solo\/([0-9a-f-]{36})/.exec(page.url())![1]!

  // A silent "host": holds the lock, never runs the board
  const frozen = await ctx.newPage()
  await frozen.goto('/#/')
  await frozen.evaluate((id) => {
    ;(window as unknown as { stolen: boolean }).stolen = false
    void navigator.locks
      .request(`sb:solo:${id}`, () => new Promise(() => {}))
      .catch(() => ((window as unknown as { stolen: boolean }).stolen = true))
  }, id)
  await page.goto('/#/')

  const panel = await ctx.newPage()
  await panel.goto(`/#/solo/${id}`)
  const plus = panel.getByRole('button', { name: '+1', exact: true }).first()
  await expect(plus).toBeVisible({ timeout: 6000 })
  await plus.click()
  await expect(panel.getByRole('button', { name: 'Undo' })).toBeEnabled()
  expect(await frozen.evaluate(() => (window as unknown as { stolen: boolean }).stolen)).toBe(true)

  // A display opened afterwards follows the new host
  const display = await ctx.newPage()
  await display.goto(`/board-basketball-classic/#/solo/${id}?display=1`)
  await expect(display.locator('.bb-home [data-swipe="score"]')).toHaveText('1')
})
