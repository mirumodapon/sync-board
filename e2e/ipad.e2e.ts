import { expect, test } from '@playwright/test'

// Runs in WebKit with an iPad's screen and touch (the "ipad" project): Safari's engine.
test('iPad: offline board, its control panel, and deleting it', async ({ page }) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/board-basketball-classic\/#\/solo\//)
  const fouls = page.locator('.bb-home [data-swipe="fouls"]')
  await expect(fouls).toContainText('0', { timeout: 15_000 })
  await fouls.tap()
  await expect(fouls).toContainText('1')

  // The corner link opens the control panel, loaded
  await page.getByRole('link', { name: 'Control panel' }).click()
  await expect(page.getByRole('button', { name: '+1', exact: true }).first()).toBeVisible()

  // Deleting from the list removes the board for good
  await page.goto('/#/solo')
  const del = page.getByRole('button', { name: 'Delete' })
  await expect(del).toHaveCount(1)
  await del.click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'OK' }).click()
  await expect(del).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('No offline boards yet')).toBeVisible()
  await expect(del).toHaveCount(0)
})
