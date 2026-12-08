import { expect, test } from '@playwright/test'
import { createTimerRoom } from './helpers.ts'

test('create a timer, show it on a display, control it from a second device', async ({
  browser,
}) => {
  // Controller creates a room
  const ctl = await (await browser.newContext()).newPage()
  await ctl.goto('/')
  await ctl.getByRole('link', { name: 'Timer' }).click()
  await ctl.getByPlaceholder('123456').fill('4321')
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!

  // A display joins via the board app
  const display = await (await browser.newContext()).newPage()
  await display.goto(`/board-timer-classic/#/r/${code}`)
  await display.getByText('Tap to enable sound and full screen').click()
  await expect(display.locator('.font-board')).toHaveText('5:00')

  // The share tab lists the display; start the timer from the control tab
  await expect(ctl.getByRole('heading', { name: 'Displays' })).toContainText('1')
  await expect(ctl.locator('.status-success')).toHaveCount(1)
  await ctl.getByRole('button', { name: 'Control' }).click()
  await ctl.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(display.locator('.font-board')).not.toHaveText('5:00', { timeout: 3000 })
  await ctl.getByRole('button', { name: 'Pause', exact: true }).click()
  const frozen = await display.locator('.font-board').textContent()
  await display.waitForTimeout(1200)
  await expect(display.locator('.font-board')).toHaveText(frozen!)

  // A second controller needs the password
  const ctl2 = await (await browser.newContext()).newPage()
  await ctl2.goto(`/#/r/${code}`)
  await ctl2.getByPlaceholder('Control password').fill('wrong')
  await ctl2.getByRole('button', { name: 'Join as controller' }).click()
  await expect(ctl2.getByRole('alert')).toContainText('Wrong control password')
  await ctl2.getByPlaceholder('Control password').fill('4321')
  await ctl2.getByRole('button', { name: 'Join as controller' }).click()
  await ctl2.getByRole('button', { name: '+1:00' }).click()
  await expect(display.locator('.font-board')).not.toHaveText(frozen!)

  // Undo from the first controller restores the time
  await ctl.getByRole('button', { name: 'Undo' }).first().click()
  await expect(display.locator('.font-board')).toHaveText(frozen!)
})

test('resetting offers a one-tap undo', async ({ browser }) => {
  const { ctl } = await createTimerRoom(browser)
  await ctl.getByRole('button', { name: '+1:00' }).click()
  const reset = ctl.getByRole('button', { name: 'Reset' })
  await reset.hover()
  await ctl.mouse.down()
  await ctl.waitForTimeout(800)
  await ctl.mouse.up()
  await expect(ctl.locator('.font-board').first()).toHaveText('5:00')
  await ctl.locator('.toast').getByRole('button', { name: 'Undo' }).click()
  await expect(ctl.locator('.font-board').first()).toHaveText('6:00')
})
