import { expect, test } from '@playwright/test'

test('solo board: opens as the board, syncs with a display window, survives a reload', async ({
  browser,
}) => {
  const ctx = await browser.newContext()
  const board = await ctx.newPage()
  await board.goto('/#/solo')
  await board.getByRole('link', { name: 'Timer' }).click()
  await board.getByRole('button', { name: 'Create', exact: true }).click()
  // A new solo board opens straight on the board, without a control panel
  await expect(board).toHaveURL(/board-timer-classic\/#\/solo\/[0-9a-f-]{36}$/)
  const boardId = /#\/solo\/([0-9a-f-]{36})/.exec(board.url())![1]!
  const digits = board.locator('.sb-board .font-board')
  await expect(digits).toHaveText('5:00')
  await expect(board.getByRole('button', { name: '+1:00' })).toHaveCount(0)

  // A pure display window: same numbers, no controls
  const display = await ctx.newPage()
  await display.goto(`/board-timer-classic/#/solo/${boardId}?display=1`)
  const shown = display.locator('.sb-board .font-board')
  await expect(shown).toHaveText('5:00')
  await expect(display.getByRole('link', { name: 'Control panel' })).toHaveCount(0)

  // The corner icon leads to the control panel, and back
  await board.getByRole('link', { name: 'Control panel' }).click()
  await expect(board).toHaveURL(new RegExp(`/#/solo/${boardId}$`))
  await board.getByRole('button', { name: '+1:00' }).click()
  await expect(shown).toHaveText('6:00')
  await board.getByRole('link', { name: 'Back to board' }).click()
  await expect(digits).toHaveText('6:00')

  // Keyboard on the board
  await board.keyboard.press('ArrowUp')
  await expect(shown).toHaveText('6:10')

  // Close the board window: the display takes over; a reload restores the state
  await board.close()
  await display.waitForTimeout(300)
  await display.reload()
  await expect(display.locator('.sb-board .font-board')).toHaveText('6:10')

  // It is listed on the solo page
  const list = await ctx.newPage()
  await list.goto('/#/solo')
  await expect(list.getByRole('link', { name: 'Continue' })).toHaveCount(1)
})

test('solo board: tap a clock to start and pause it', async ({ page }) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  const game = page.locator('.bb-game')
  await expect(game).toHaveText('10:00')
  await game.click()
  await expect(game).not.toHaveText('10:00', { timeout: 3000 })
  await game.click()
  const frozen = await game.textContent()
  await page.waitForTimeout(1200)
  await expect(game).toHaveText(frozen!)
})

test('solo board: swipe a number up or down to change it', async ({ page }) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  // Creating opens the board app; under load that page can take a while to boot.
  await page.waitForURL(/board-basketball-classic\/#\/solo\//)
  const score = page.locator('.bb-away .bb-score')
  await expect(score).toHaveText('0', { timeout: 15_000 })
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

test('solo basketball: swipe the shot clock left / right, tap fouls and timeouts', async ({
  page,
}) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/board-basketball-classic\/#\/solo\//)
  const shot = page.locator('.bb-shot')
  await expect(shot).toHaveText('24', { timeout: 15_000 })
  const drag = async (el: typeof shot, dx: number) => {
    const box = (await el.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx / 2, y)
    await page.mouse.move(x + dx, y)
    await page.mouse.up()
  }
  await drag(shot, 100)
  await expect(shot).toHaveText('14')
  await drag(shot, -100)
  await expect(shot).toHaveText('24')

  // Tap: the shot clock stops alone (the game clock keeps running), tap again to restart
  const game = page.locator('.bb-clock, [data-swipe="game"]').first()
  await game.click()
  await expect(shot).toHaveAttribute('data-running', '')
  await shot.click()
  await expect(shot).not.toHaveAttribute('data-running', '')
  await expect(game).toHaveAttribute('data-running', '')
  await page.waitForTimeout(400)
  await shot.click()
  await expect(shot).toHaveAttribute('data-running', '')
  await game.click() // pause both again
  await page.waitForTimeout(400)
  // Double tap: hidden, and back
  const box = page.locator('.bb-shotbox')
  await shot.dblclick()
  await expect(box).toHaveClass(/invisible/)
  await page.waitForTimeout(400)
  await shot.dblclick()
  await expect(box).not.toHaveClass(/invisible/)

  const fouls = page.locator('.bb-home [data-swipe="fouls"]')
  for (let i = 0; i < 5; i++) await fouls.click({ delay: 20 }).then(() => page.waitForTimeout(80))
  await expect(fouls).toContainText('5')
  await expect(page.locator('.bb-home')).toContainText('Bonus')
  await fouls.click()
  await expect(fouls).toContainText('0')

  const timeouts = page.locator('.bb-home [data-swipe="timeouts"]')
  await timeouts.click()
  await expect(page.locator('.bb-home .bb-timeouts')).toHaveAttribute('aria-label', '1')
  await page.waitForTimeout(80)
  await timeouts.click()
  await expect(page.locator('.bb-home .bb-timeouts')).toHaveAttribute('aria-label', '2')
  await page.waitForTimeout(80)
  await timeouts.click()
  await expect(page.locator('.bb-home .bb-timeouts')).toHaveAttribute('aria-label', '0')
})

test('solo boards of other sports: tap scores, names, counts; swipe left for the next half', async ({
  page,
}) => {
  const open = async (sport: string, app: string) => {
    await page.goto(`/#/solo/new/${sport}`)
    await page.getByRole('button', { name: 'Create', exact: true }).click()
    await page.waitForURL(new RegExp(`${app}/#/solo/`))
  }
  const tap = async (target: ReturnType<typeof page.locator>, n = 1) => {
    for (let i = 0; i < n; i++) {
      await target.click()
      await page.waitForTimeout(80)
    }
  }

  // Volleyball: tap the away score, give the serve back to home by tapping its name, timeouts
  await open('volleyball', 'board-volleyball-classic')
  const away = page.locator('.vb-away .vb-score')
  await expect(away).toHaveText('0', { timeout: 15_000 })
  await tap(away, 2)
  await expect(away).toHaveText('2')
  await expect(page.locator('.vb-away .vb-serve')).not.toHaveClass(/invisible/)
  await tap(page.locator('.vb-home [data-swipe="serve"]'))
  await expect(page.locator('.vb-home .vb-serve')).not.toHaveClass(/invisible/)
  const timeouts = page.locator('.vb-home .vb-timeouts')
  await tap(timeouts, 2)
  await expect(timeouts).toHaveAttribute('aria-label', '2')
  await tap(timeouts)
  await expect(timeouts).toHaveAttribute('aria-label', '0')

  // Baseball: four balls walk the batter, three outs end the top half, swipe the inning back
  await open('baseball', 'board-baseball-classic')
  const inning = page.locator('.bb2-inning')
  await expect(inning).toContainText('Top 1', { timeout: 15_000 })
  await tap(page.locator('[data-swipe="balls"]'), 4)
  await expect(page.locator('.bb2-base-1')).toHaveClass(/bb2-on/)
  await tap(page.locator('[data-swipe="outs"]'), 3)
  await expect(inning).toContainText('Bottom 1')
  const box = (await inning.boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 50, y)
  await page.mouse.move(box.x + box.width / 2 + 100, y)
  await page.mouse.up()
  await expect(inning).toContainText('Top 1')

  // Tennis: tapping a score wins the point
  await open('tennis', 'board-tennis-classic')
  const points = page.locator('[data-side="home"] .tn-points')
  await expect(points).toHaveText('0', { timeout: 15_000 })
  await tap(points, 2)
  await expect(points).toHaveText('30')
})

test('solo create waits for the layout list before opening the board', async ({ page }) => {
  // Hold back layouts.json so Create is pressed before it arrives
  await page.route('**/layouts.json', async (route) => {
    await new Promise((r) => setTimeout(r, 1500))
    await route.continue()
  })
  await page.goto('/#/solo/new/timer')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/board-timer-classic\/#\/solo\/[0-9a-f-]{36}$/)
})

test('solo board: the mouse wheel swipes, and the browser zoom / scroll gestures are off', async ({
  page,
}) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/board-basketball-classic\/#\/solo\/[0-9a-f-]{36}$/)
  const score = page.locator('.bb-home [data-swipe="score"]')
  await expect(score).toHaveText('0', { timeout: 15_000 })
  const over = async (el: typeof score) => {
    const box = (await el.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  }

  /** Wheel events built in the page: `legacy` is the old wheelDelta (a trackpad sets −3 × delta). */
  const wheel = (dy: number, legacy: number, count: number, everyMs: number) =>
    score.evaluate(
      async (el, [dy, legacy, count, everyMs]) => {
        for (let i = 0; i < count; i++) {
          const e = new WheelEvent('wheel', { deltaY: dy, bubbles: true, cancelable: true })
          Object.defineProperty(e, 'wheelDeltaY', { value: legacy })
          el.dispatchEvent(e)
          if (everyMs) await new Promise((r) => setTimeout(r, everyMs))
        }
      },
      [dy, legacy, count, everyMs] as const,
    )

  // Mouse wheel: each notch counts, spaced out or not
  await over(score)
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, -100)
    await page.waitForTimeout(150)
  }
  await expect(score).toHaveText('3')
  await page.mouse.wheel(0, 100)
  await expect(score).toHaveText('2')
  // ...but a burst faster than the throttle counts once
  await page.waitForTimeout(150)
  await wheel(-100, 120, 5, 0)
  await expect(score).toHaveText('3')

  // Trackpad: one scroll is one step, however long it coasts
  await page.waitForTimeout(300)
  await wheel(-10, 30, 30, 16)
  await expect(score).toHaveText('4')
  await page.waitForTimeout(300)
  await wheel(10, -30, 30, 16)
  await expect(score).toHaveText('3')

  // Sideways (Shift + wheel) on the shot clock: right resets to 14
  const shot = page.locator('.bb-shot')
  await over(shot)
  await page.keyboard.down('Shift')
  await page.mouse.wheel(0, 100)
  await page.keyboard.up('Shift')
  await expect(shot).toHaveText('14')

  // The page is locked: zoom off, browser default actions cancelled
  await expect(page.locator('html')).toHaveClass(/sb-locked/)
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /user-scalable=no/)
  const cancelled = await page.evaluate(() =>
    [
      new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, bubbles: true, cancelable: true }),
      new MouseEvent('dblclick', { bubbles: true, cancelable: true }),
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    ].map((e) => !document.body.dispatchEvent(e)),
  )
  expect(cancelled).toEqual([true, true, true])

  // A pure display window is not locked
  const id = /#\/solo\/([0-9a-f-]{36})/.exec(page.url())![1]!
  const display = await page.context().newPage()
  await display.goto(`/board-basketball-classic/#/solo/${id}?display=1`)
  await expect(display.locator('.bb-home [data-swipe="score"]')).toHaveText('3')
  await expect(display.locator('html')).not.toHaveClass(/sb-locked/)
})

test('solo timer: the minutes and the seconds are swiped separately', async ({ page }) => {
  await page.goto('/#/solo/new/timer')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/board-timer-classic\/#\/solo\//)
  const clock = page.locator('.sb-board .font-board')
  await expect(clock).toHaveText('5:00', { timeout: 15_000 })
  const drag = async (part: 'min' | 'sec', dy: number) => {
    const box = (await clock.locator(`[data-item="${part}"]`).boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + dy / 2)
    await page.mouse.move(x, y + dy)
    await page.mouse.up()
  }
  await drag('min', -80)
  await expect(clock).toHaveText('6:00')
  await drag('sec', -80)
  await expect(clock).toHaveText('6:01')
  await drag('min', 80)
  await expect(clock).toHaveText('5:01')
})

test('boards load the one shared copy of the board fonts', async ({ page }) => {
  const fonts: string[] = []
  page.on('response', (r) => {
    if (/\.woff2?$/.test(new URL(r.url()).pathname))
      fonts.push(`${r.status()} ${new URL(r.url()).pathname}`)
  })
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page.locator('.bb-game')).toHaveText('10:00')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('700 1em "Barlow Condensed"'))).toBe(true)
  expect(fonts.length).toBeGreaterThan(0)
  for (const f of fonts) expect(f).toMatch(/^200 \/assets\/fonts\//)
  // The seven-segment digits come from the same place
  await page.evaluate(() => (document.documentElement.dataset.digits = 'dseg7'))
  await page.evaluate(() => document.fonts.load('700 1em "DSEG7 Classic"'))
  expect(await page.evaluate(() => document.fonts.check('700 1em "DSEG7 Classic"'))).toBe(true)
  for (const f of fonts) expect(f).toMatch(/^200 \/assets\/fonts\//)
})

test('basketball control panel: timekeeper and scorer views, remembered per device', async ({
  page,
}) => {
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/board-basketball-classic\/#\/solo\//)
  await page.getByRole('link', { name: 'Control panel' }).click()
  const view = page.getByRole('group', { name: 'Control panel view' })
  const plus3 = page.getByRole('button', { name: '+3', exact: true })
  const shot24 = page.getByRole('button', { name: '24', exact: true })
  const nextPeriod = page.getByRole('button', { name: /next period/i })
  await expect(view.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  await expect(plus3).toHaveCount(2)
  await expect(shot24).toBeVisible()

  await view.getByRole('button', { name: 'Timekeeper' }).click()
  await expect(plus3).toHaveCount(0)
  await expect(shot24).toBeVisible()
  await expect(nextPeriod).toBeVisible()
  await expect(page.getByRole('button', { name: 'High buzzer' })).toBeVisible()

  await view.getByRole('button', { name: 'Scorer' }).click()
  await expect(plus3).toHaveCount(2)
  await expect(shot24).toHaveCount(0)
  await expect(nextPeriod).toHaveCount(0)
  await plus3.first().click()
  await expect(page.locator('header .font-board').first()).toHaveText('3')

  // The choice stays on this device
  await page.reload()
  await expect(view.getByRole('button', { name: 'Scorer' })).toHaveAttribute('aria-pressed', 'true')
  await expect(shot24).toHaveCount(0)
  await view.getByRole('button', { name: 'All' }).click()
  await expect(shot24).toBeVisible()
})

test('basketball control panel: 24 / 14 sit beside the shot clock, even on a small phone', async ({
  browser,
}) => {
  const page = await (await browser.newContext({ viewport: { width: 320, height: 700 } })).newPage()
  await page.goto('/#/solo/new/basketball')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/board-basketball-classic\/#\/solo\//)
  await page.getByRole('link', { name: 'Control panel' }).click()
  const clock = page.getByText('Shot clock', { exact: true })
  const b24 = page.getByRole('button', { name: '24', exact: true })
  const b14 = page.getByRole('button', { name: '14', exact: true })
  await expect(b14).toBeVisible()
  const row = await clock.locator('..').boundingBox() // the shot clock's own box
  for (const b of [b24, b14]) {
    const box = (await b.boundingBox())!
    expect(box.y).toBeLessThan(row!.y + row!.height)
    expect(box.y + box.height).toBeGreaterThan(row!.y)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
