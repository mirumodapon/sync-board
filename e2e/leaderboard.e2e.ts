import { expect, test } from '@playwright/test'

test('leaderboard: entries are scored from the panel and re-ranked on the display', async ({
  browser,
}) => {
  const ctl = await (await browser.newContext({ viewport: { width: 430, height: 932 } })).newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: 'Leaderboard' }).click()
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()

  const display = await (
    await browser.newContext({ viewport: { width: 1280, height: 720 } })
  ).newPage()
  await display.goto(`/board-leaderboard-classic/#/r/${code}`)
  const names = display.locator('.lb-row:not(.lb-off) .lb-name')
  await expect(names).toHaveCount(4)

  // Title, rename and score entry 3
  await ctl.getByPlaceholder('e.g. Spring quiz night').fill('Quiz night')
  await ctl.getByPlaceholder('e.g. Spring quiz night').press('Enter')
  await expect(display.locator('.lb-title')).toHaveText('Quiz night')
  await ctl.getByRole('button', { name: /^Rank 1 Entry 3/ }).click()
  await ctl.getByPlaceholder('Entry 3').fill('Owls')
  await ctl.getByPlaceholder('Entry 3').press('Enter')
  await ctl.getByTitle('Owls +1').click()
  await expect(display.locator('.lb-row[data-item="e3"] .lb-score')).toHaveText('1')
  await expect(display.locator('.lb-row[data-item="e3"] .lb-rank')).toHaveText('1')
  await expect(display.locator('.lb-row[data-item="e1"] .lb-rank')).toHaveText('2')

  // Spotlight and add
  await ctl.getByRole('button', { name: 'Spotlight' }).click()
  await expect(display.locator('.lb-row[data-item="e3"]')).toHaveClass(/lb-lit/)
  await ctl.getByRole('button', { name: 'Add entry' }).click()
  await expect(names).toHaveCount(5)
  await display.waitForTimeout(900) // let the rows finish sliding
  await display.screenshot({ path: test.info().outputPath('leaderboard.png') })
})
