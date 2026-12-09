import { expect, test } from '@playwright/test'
import { choose } from './helpers.ts'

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

test('timer display options: seconds only, green-to-red background, flashing near the end', async ({
  browser,
}) => {
  const ctl = await (await browser.newContext()).newPage()
  await ctl.goto('/#/new/timer')
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  const display = await (
    await browser.newContext({ viewport: { width: 1280, height: 720 } })
  ).newPage()
  await display.goto(`/board-timer-classic/#/r/${code}`)
  const root = display.locator('.tm-root')
  await expect(root).not.toHaveClass(/tm-tinted/)

  await ctl.getByRole('button', { name: 'Settings' }).click()
  await ctl.getByLabel('Last 60 s: seconds only').check()
  await ctl.getByLabel('Countdown background from green to red').check()
  await choose(ctl.getByRole('combobox', { name: 'Flash the background below' }), '5 min')
  await expect(root).toHaveClass(/tm-tinted/)
  // 5:00 is at the threshold, but the countdown has not started: no flashing yet
  await expect(root).not.toHaveClass(/tm-flash/)

  await ctl.getByRole('button', { name: 'Control' }).click()
  await choose(ctl.getByRole('combobox', { name: 'Presets' }), '1:00')
  await expect(display.locator('.font-board')).toHaveText('1:00')
  await ctl.getByRole('button', { name: '−10s' }).click()
  await expect(display.locator('.font-board')).toHaveText('50')
  // Under way (less than the full time left): flashing
  await expect(root).toHaveClass(/tm-flash/)
  await display.screenshot({ path: test.info().outputPath('timer-tinted.png') })
})

test('the signal button sounds on the display', async ({ browser }) => {
  const ctl = await (await browser.newContext()).newPage()
  await ctl.goto('/#/new/timer')
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  const display = await (await browser.newContext()).newPage()
  // Count synthesised tones instead of listening to them
  await display.addInitScript(() => {
    const w = window as unknown as { tones: number }
    w.tones = 0
    const create = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      w.tones++
      return create.call(this)
    }
  })
  await display.goto(`/board-timer-classic/#/r/${code}`)
  await expect(display.locator('.font-board')).toHaveText('5:00')
  await display.locator('.sb-board').click() // unlocks audio, as a real tap would
  await ctl.getByRole('button', { name: 'Control' }).click()
  await ctl.getByRole('button', { name: 'High buzzer' }).click()
  const tones = () => display.evaluate(() => (window as unknown as { tones: number }).tones)
  await expect.poll(tones).toBeGreaterThan(0)

  // Muting this display (top bar sound button) silences it; it is remembered after a reload
  await display.mouse.move(10, 10)
  await display.getByRole('button', { name: 'Mute this device' }).click()
  await display.reload()
  await expect(display.locator('.font-board')).toHaveText('5:00')
  await display.locator('.sb-board').click()
  await display.mouse.move(20, 20)
  await expect(display.getByRole('button', { name: 'Unmute' })).toBeVisible()
  const before = await tones()
  await ctl.getByRole('button', { name: 'High buzzer' }).click()
  await display.waitForTimeout(800)
  expect(await tones()).toBe(before)

  await display.getByRole('button', { name: 'Unmute' }).click()
  await ctl.getByRole('button', { name: 'Low buzzer' }).click()
  await expect.poll(tones).toBeGreaterThan(before)
})
