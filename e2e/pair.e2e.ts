import { expect, test } from '@playwright/test'
import { createTimerRoom, digits } from './helpers.ts'

test('a TV pairs with a 4-digit code and lands on the board', async ({ browser }) => {
  const { ctl, code } = await createTimerRoom(browser)
  const tv = await (await browser.newContext()).newPage()
  await tv.goto('/#/pair')
  const pairCode = (await tv.locator('.font-mono.font-bold').textContent({ timeout: 5000 }))!.trim()
  expect(pairCode).toMatch(/^\d{4}$/)

  await ctl.getByRole('button', { name: 'Share' }).click()
  await ctl.getByText('Add display').click()
  await ctl.getByLabel('Pairing code').fill(pairCode)
  await ctl.getByRole('button', { name: 'Pair', exact: true }).click()

  await expect(tv).toHaveURL(new RegExp(`/board-timer-classic/#/r/${code}`))
  await tv.getByText('Tap to enable sound and full screen').click()
  await expect(digits(tv)).toHaveText('5:00')
  await expect(ctl.locator('.status-success')).toHaveCount(1)
})

