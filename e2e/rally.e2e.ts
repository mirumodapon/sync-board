import { expect, test, type Browser } from '@playwright/test'

async function create(browser: Browser, sport: string, preset: string) {
  const ctl = await (await browser.newContext({ viewport: { width: 430, height: 932 } })).newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: sport }).click()
  await ctl.getByText(preset).click()
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()
  return { ctl, code }
}

test('volleyball: points, serve and a set', async ({ browser }) => {
  const { ctl, code } = await create(browser, 'Volleyball', 'Best of 3')
  const d = await (await browser.newContext()).newPage()
  await d.goto(`/board-volleyball-classic/#/r/${code}`)
  await d.getByText('Tap to enable sound and full screen').click()
  // keyboard shortcuts on the controller (spaced out: the server allows 20 actions per second)
  for (let i = 0; i < 25; i++) {
    await ctl.keyboard.press('ArrowLeft')
    await ctl.waitForTimeout(60)
  }
  await expect(d.locator('.vb-home .vb-score')).toHaveText('25')
  await expect(d.getByText('Set over')).toBeVisible()
  await ctl.getByRole('button', { name: 'Next set' }).hover()
  await ctl.mouse.down()
  await ctl.waitForTimeout(800)
  await ctl.mouse.up()
  await expect(d.locator('.vb-home .vb-score')).toHaveText('0')
  await expect(d.locator('.vb-history')).toContainText('25 – 0')
  await expect(d.locator('.vb-home')).toContainText('Sets 1')
})

test('table tennis preset alternates the serve', async ({ browser }) => {
  const { ctl, code } = await create(browser, 'Badminton / table tennis', 'best of 5')
  const d = await (await browser.newContext()).newPage()
  await d.goto(`/board-badminton-classic/#/r/${code}`)
  await d.getByText('Tap to enable sound and full screen').click()
  const serveIcon = (side: string) => d.locator(`.bm-${side} .bm-serve`)
  await expect(serveIcon('home')).not.toHaveClass(/invisible/)
  await ctl.keyboard.press('ArrowRight')
  await ctl.keyboard.press('ArrowRight')
  await expect(d.locator('.bm-away .bm-score')).toHaveText('2')
  await expect(serveIcon('away')).not.toHaveClass(/invisible/)
  await expect(serveIcon('home')).toHaveClass(/invisible/)
})
