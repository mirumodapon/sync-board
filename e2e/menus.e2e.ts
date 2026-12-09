import { expect, test, type Page } from '@playwright/test'

/** The page must not grow sideways when a menu opens, and the list must stay on screen. */
async function opensInside(page: Page, name: string) {
  await page.getByRole('combobox', { name }).click()
  const list = page.getByRole('listbox', { name })
  await expect(list).toBeVisible()
  const box = (await list.boundingBox())!
  const width = page.viewportSize()!.width
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  await page.keyboard.press('Escape')
}

for (const width of [360, 1280]) {
  test(`top-right menus stay on screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.goto('/')
    await opensInside(page, 'Language')
    await opensInside(page, 'Theme')

    await page.goto('/#/solo')
    await page.getByRole('link', { name: 'Timer' }).click()
    await page.getByRole('button', { name: 'Create', exact: true }).click()
    await expect(page).toHaveURL(/board-timer-classic\/#\/solo\//)
    await page.mouse.move(width / 2, 300)
    // The whole top bar fits: its leftmost control is on screen
    const bar = (await page.getByRole('combobox', { name: 'Language' }).boundingBox())!
    expect(bar.x).toBeGreaterThanOrEqual(0)
    await opensInside(page, 'Language')
    await opensInside(page, 'Theme')
  })
}
