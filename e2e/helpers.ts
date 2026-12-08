import { expect, type Browser, type Locator, type Page } from '@playwright/test'

export async function createTimerRoom(
  browser: Browser,
  password = '4321',
): Promise<{ ctl: Page; code: string }> {
  const ctl = await (await browser.newContext()).newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: 'Timer' }).click()
  await ctl.getByPlaceholder('123456').fill(password)
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()
  return { ctl, code }
}

/** Opens a display; `skewMs` shifts this page's wall clock (simulates a wrong system time). */
export async function openDisplay(browser: Browser, code: string, skewMs = 0): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  if (skewMs)
    await page.addInitScript((skew) => {
      const origin = performance.timeOrigin + skew
      Object.defineProperty(Performance.prototype, 'timeOrigin', { get: () => origin })
      const now = Date.now
      Date.now = () => now() + skew
    }, skewMs)
  await page.goto(`/board-timer-classic/#/r/${code}`)
  await page.getByText('Tap to enable sound and full screen').click()
  await expect(page.locator('.sb-board .font-board')).toBeVisible()
  return page
}

export const digits = (p: Page) => p.locator('.sb-board .font-board')

/** "4:59" -> ms */
export const toMs = (s: string) => {
  const [m, sec] = s.split(':').map(Number) as [number, number]
  return (m * 60 + sec) * 1000
}

/** Picks an option in our custom Select (combobox button + listbox). */
export async function choose(combobox: Locator, option: string | RegExp) {
  await combobox.click()
  await combobox.page().getByRole('listbox').getByRole('option', { name: option }).click()
}
