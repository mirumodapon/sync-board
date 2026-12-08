import { expect, test } from '@playwright/test'

test('scoreboard: scores, games and the match number', async ({ browser }) => {
  const ctl = await (await browser.newContext({ viewport: { width: 430, height: 932 } })).newPage()
  await ctl.goto('/')
  await expect(ctl.getByRole('heading', { name: 'General' })).toBeVisible()
  await ctl.getByRole('link', { name: 'Scoreboard' }).click()
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()

  const d = await (await browser.newContext()).newPage()
  await d.goto(`/board-scoreboard-classic/#/r/${code}`)
  await expect(d.locator('.sc-match')).toHaveText('1')

  await ctl.keyboard.press('ArrowLeft')
  await ctl.waitForTimeout(100)
  await ctl.keyboard.press('ArrowLeft')
  await ctl.waitForTimeout(100)
  await ctl.keyboard.press('ArrowRight')
  await expect(d.locator('.sc-home .sc-score')).toHaveText('2')
  await expect(d.locator('.sc-away .sc-score')).toHaveText('1')

  const home = ctl.locator('section.grid > div').nth(0)
  await home.getByRole('button', { name: 'Games +1' }).click()
  await expect(d.locator('.sc-home .sc-games')).toHaveText('1')

  await ctl.getByRole('button', { name: 'Match +1' }).click()
  await expect(d.locator('.sc-match')).toHaveText('2')
})
