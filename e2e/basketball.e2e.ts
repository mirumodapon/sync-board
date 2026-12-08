import { expect, test, type Browser } from '@playwright/test'
import { choose } from './helpers.ts'

async function createGame(browser: Browser) {
  const ctl = await (await browser.newContext({ viewport: { width: 430, height: 932 } })).newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: 'Basketball' }).click()
  await ctl.getByLabel('Home Team name').fill('Lions')
  await ctl.getByLabel('Away Team name').fill('Tigers')
  await ctl.getByLabel('Away Short name').fill('TGR')
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()
  return { ctl, code }
}

async function display(browser: Browser, app: string, code: string, query = '') {
  const page = await (
    await browser.newContext({ viewport: { width: 1280, height: 720 } })
  ).newPage()
  await page.goto(`/${app}/${query}#/r/${code}`)
  return page
}

test('basketball: score, fouls, shot clock and two layouts', async ({ browser }) => {
  const { ctl, code } = await createGame(browser)
  const classic = await display(browser, 'board-basketball-classic', code)
  await expect(classic.getByText('Lions')).toBeVisible()
  await expect(classic.locator('.bb-game')).toHaveText('10:00')

  const home = ctl.locator('section.grid > div').nth(0)
  const away = ctl.locator('section.grid > div').nth(1)
  await home.getByRole('button', { name: '+3' }).click()
  await away.getByRole('button', { name: '+2' }).click()
  await expect(classic.locator('.bb-home .bb-score')).toHaveText('3')
  await expect(classic.locator('.bb-away .bb-score')).toHaveText('2')

  // (buttons ignore repeat taps within 150 ms)
  for (let i = 0; i < 4; i++)
    await away
      .getByRole('button', { name: /^(Team fouls|Bonus) \+1$/ })
      .click({ delay: 10 })
      .then(() => ctl.waitForTimeout(200))
  await expect(classic.locator('.bb-away')).toContainText('Bonus')

  await ctl.getByRole('button', { name: '14', exact: true }).click()
  await expect(classic.locator('.bb-shot')).toHaveText('14')

  // Start both clocks
  await ctl.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(classic.locator('.bb-shot')).not.toHaveText('14', { timeout: 3000 })

  // Holding 24 shows 24 and waits; letting go starts the countdown
  await ctl.getByRole('button', { name: '24', exact: true }).hover()
  await ctl.mouse.down()
  await expect(classic.locator('.bb-shot')).toHaveText('24')
  await ctl.waitForTimeout(1500)
  await expect(classic.locator('.bb-shot')).toHaveText('24')
  await ctl.mouse.up()
  await expect(classic.locator('.bb-shot')).toHaveText('23', { timeout: 2500 })

  // Switching the shot clock off hides it
  await ctl.getByRole('button', { name: 'Shot clock off' }).click()
  await expect(classic.locator('.bb-shotbox')).toHaveClass(/invisible/)
  await expect(ctl.getByRole('button', { name: 'Shot clock on' })).toBeVisible()
  await ctl.waitForTimeout(200) // repeat taps within 150 ms are ignored
  await ctl.getByRole('button', { name: 'Shot clock on' }).click()
  await expect(classic.locator('.bb-shotbox')).not.toHaveClass(/invisible/)

  // A timeout stops both clocks
  await home.getByRole('button', { name: 'Timeouts +1' }).click()
  // Timeout lights turn on as they are used
  await expect(classic.locator('.bb-home .bb-timeouts')).toHaveAttribute('aria-label', '1')
  await expect(classic.locator('.bb-away .bb-timeouts')).toHaveAttribute('aria-label', '0')
  await expect(ctl.getByRole('button', { name: 'Start', exact: true })).toBeVisible()

  // Broadcast overlay with a transparent background
  const overlay = await display(browser, 'board-basketball-overlay', code, '?transparent=1')
  await expect(overlay.locator('.ov-bar')).toContainText('TGR')
  const bg = await overlay.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).toBe('rgba(0, 0, 0, 0)')

  // Switch the classic display to the overlay layout from the controller
  await ctl.getByRole('button', { name: 'Share' }).click()
  const row = ctl.locator('li', { has: ctl.locator('.status-success') }).first()
  await choose(row.getByRole('combobox', { name: 'Layout' }), /Broadcast bar/)
  await expect(classic).toHaveURL(/board-basketball-overlay/)
})

test('basketball: team fouls as lights, bonus label can be hidden', async ({ browser }) => {
  const { ctl, code } = await createGame(browser)
  const board = await display(browser, 'board-basketball-classic', code)
  const home = ctl.locator('section.grid > div').nth(0)
  for (let i = 0; i < 4; i++)
    await home
      .getByRole('button', { name: /^(Team fouls|Bonus) \+1$/ })
      .click()
      .then(() => ctl.waitForTimeout(200))
  await expect(board.locator('.bb-home')).toContainText('Bonus')

  await ctl.getByRole('button', { name: 'Settings' }).click()
  await ctl.getByLabel('Show "Bonus" after 4 team fouls').uncheck()
  await expect(board.locator('.bb-home')).not.toContainText('Bonus')
  await ctl.getByLabel('Team fouls as lights').check()
  await expect(board.locator('.bb-home .bb-fouls')).toHaveAttribute('aria-label', '4')
  await expect(board.locator('.bb-home .bb-fouls > span')).toHaveCount(5)
})
