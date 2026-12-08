import { expect, test } from '@playwright/test'

test('solo board: two windows stay in sync, survive closing the host and a reload', async ({
  browser,
}) => {
  const ctx = await browser.newContext()
  const ctl = await ctx.newPage()
  await ctl.goto('/#/solo')
  await ctl.getByRole('link', { name: 'Timer' }).click()
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/solo\/[0-9a-f-]{36}$/)
  const boardId = /#\/solo\/([0-9a-f-]{36})/.exec(ctl.url())![1]!
  await expect(ctl.locator('.font-board').first()).toHaveText('5:00')

  // A display window of the same browser
  const display = await ctx.newPage()
  await display.goto(`/board-timer-classic/#/solo/${boardId}`)
  await display.getByText('Tap to enable sound and full screen').click()
  const digits = display.locator('.sb-board .font-board')
  await expect(digits).toHaveText('5:00')

  await ctl.getByRole('button', { name: '+1:00' }).click()
  await expect(digits).toHaveText('6:00')

  // The display window can control too (keyboard), through the host
  await display.keyboard.press('ArrowUp')
  await expect(digits).toHaveText('6:10')
  await expect(ctl.locator('.font-board').first()).toHaveText('6:10')

  // Close the host (controller): the display takes over and keeps working
  await ctl.close()
  await display.keyboard.press('ArrowDown')
  await expect(digits).toHaveText('6:00')

  // Reload: state comes back from IndexedDB (give the write a moment to commit)
  await display.waitForTimeout(300)
  await display.reload()
  await display.getByText('Tap to enable sound and full screen').click()
  await expect(display.locator('.sb-board .font-board')).toHaveText('6:00')

  // It is listed on the solo page
  const list = await ctx.newPage()
  await list.goto('/#/solo')
  await expect(list.getByRole('link', { name: 'Continue' })).toHaveCount(1)
})

test('single-screen mode shows the board and the control panel together', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 } })
  const page = await ctx.newPage()
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/#\/solo\//)
  await page.getByRole('link', { name: /Single screen/ }).click()
  await expect(page).toHaveURL(/board-basketball-classic\/#\/solo\/.+\?panel=1/)
  await page.getByText('Tap to enable sound and full screen').click()
  const home = page.locator('section.grid > div').nth(0)
  await home.getByRole('button', { name: '+3' }).click()
  await expect(page.locator('.bb-home .bb-score')).toHaveText('3')
})

test('solo board: swipe a number up or down to change it', async ({ page }) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.getByRole('link', { name: /Single screen/ }).click()
  await page.getByText('Tap to enable sound and full screen').click()
  const score = page.locator('.bb-away .bb-score')
  const swipe = async (dy: number) => {
    const box = (await score.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + dy / 2)
    await page.mouse.move(x, y + dy)
    await page.mouse.up()
  }
  await swipe(-80)
  await expect(score).toHaveText('1')
  await swipe(-80)
  await expect(score).toHaveText('2')
  await swipe(80)
  await expect(score).toHaveText('1')
  // A horizontal drag does nothing
  const box = (await score.boundingBox())!
  await page.mouse.move(box.x + 5, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + box.height / 2 + 10)
  await page.mouse.up()
  await expect(score).toHaveText('1')
})
