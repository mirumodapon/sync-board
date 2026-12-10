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

  // The help explains the touch gestures; keyboard shortcuts are folded away
  await page.locator('.sb-board').tap({ position: { x: 20, y: 300 } }) // show the top bar
  await page.getByRole('button', { name: 'How to operate' }).tap()
  const help = page.getByRole('dialog')
  await expect(help).toContainText('Double-tap the shot clock')
  await expect(help.locator('details')).not.toHaveAttribute('open', '')
  await help.getByRole('button', { name: 'Close' }).tap()

  // Full screen explains "Add to Home Screen" instead (Safari's full screen closes on a swipe down)
  await page.locator('.sb-board').tap({ position: { x: 20, y: 300 } })
  await page.getByRole('button', { name: 'Full screen' }).tap()
  const hint = page.getByRole('dialog')
  await expect(hint).toContainText('Add to Home Screen')
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()
  await hint.getByRole('button', { name: 'Close' }).tap()
  await expect(hint).toHaveCount(0)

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

test('iPad: an online board uses real full screen, no Home Screen guide', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Timer' }).click()
  await page.getByPlaceholder('123456').fill('4321')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(page.url())![1]!

  await page.goto(`/board-timer-classic/#/r/${code}`)
  await expect(page.locator('.font-board')).toHaveText('5:00')
  await page.evaluate(() => {
    const el = document.documentElement
    ;(window as { asked?: boolean }).asked = false
    el.requestFullscreen = async () => void ((window as { asked?: boolean }).asked = true)
  })
  await page.locator('.sb-board').tap({ position: { x: 20, y: 300 } })
  await page.getByRole('button', { name: 'Full screen' }).tap()
  await expect.poll(() => page.evaluate(() => (window as { asked?: boolean }).asked)).toBe(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
