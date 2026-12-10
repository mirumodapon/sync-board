import { expect, test } from '@playwright/test'

test('avalon: a game from the team votes to the assassin, shown on a display', async ({
  browser,
}) => {
  const ctx = await browser.newContext()
  const panel = await ctx.newPage()
  await panel.goto('/')
  await expect(panel.getByRole('heading', { name: 'Board games' })).toBeVisible()
  await panel.goto('/#/solo/new/avalon')
  await panel.getByText('5 players', { exact: true }).click()
  await panel.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(panel).toHaveURL(/board-avalon-classic\/#\/solo\/[0-9a-f-]{36}$/)
  const id = /#\/solo\/([0-9a-f-]{36})/.exec(panel.url())![1]!

  const display = await ctx.newPage()
  await display.goto(`/board-avalon-classic/#/solo/${id}?display=1`)
  const phase = display.locator('.av-phase')
  await expect(phase).toHaveText('Quest 1: team vote (2 players)')
  await expect(display.getByText('5 players · Good 3 · Evil 2')).toBeVisible()
  await expect(display.getByText('Leader: seat 1')).toBeVisible()

  await panel.getByRole('link', { name: 'Control panel' }).click()

  // The discussion timer starts, pauses and resets from the panel
  const talk = display.locator('[data-swipe="talk"]')
  await expect(talk).toHaveText('2:00')
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(talk).toHaveAttribute('data-running', '')
  await expect(talk).not.toHaveText('2:00')
  await panel.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(talk).not.toHaveAttribute('data-running', '')
  await panel.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(talk).toHaveText('2:00')

  // Buttons swallow a second press within 150 ms (accidental double taps); votes are seconds apart.
  const press = async (name: string) => {
    await panel.waitForTimeout(200)
    await panel.getByRole('button', { name, exact: true }).click()
  }

  // Two rejected teams: the track fills, the leader moves on
  await press('Rejected')
  await expect(panel.getByText('1 / 5', { exact: true })).toBeVisible()
  await press('Rejected')
  await expect(panel.getByText('2 / 5', { exact: true })).toBeVisible()
  await expect(display.locator('.av-reject[data-on]')).toHaveCount(2)
  await expect(display.getByText('Leader: seat 3')).toBeVisible()

  // Approved, then one fail card (a team of 2 offers 0–2)
  await press('Approved')
  await expect(phase).toHaveText('Quest 1: on the quest (2 players)')
  await expect(display.locator('.av-reject[data-on]')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Fails: 3' })).toHaveCount(0)
  await press('Fails: 1')
  await expect(display.locator('.av-quest').nth(0)).toHaveAttribute('data-state', 'evil')

  // Undo takes the result back
  await panel.getByRole('button', { name: 'Undo' }).click()
  await expect(display.locator('.av-quest').nth(0)).toHaveAttribute('data-state', 'live')
  await press('Fails: 0')
  await expect(display.locator('.av-quest').nth(0)).toHaveAttribute('data-state', 'good')
  // Successful quests are blue, whatever the theme
  const blue = await display.evaluate(() => {
    const probe = document.querySelector('.av-root')!.appendChild(document.createElement('i'))
    probe.style.background = 'var(--av-good)'
    const c = getComputedStyle(probe).backgroundColor
    probe.remove()
    return c
  })
  await expect(display.locator('.av-quest').nth(0).locator('.av-circle')).toHaveCSS(
    'background-color',
    blue,
  )

  // Two more good quests: the assassin chooses, and misses
  for (let n = 2; n <= 3; n++) {
    await press('Approved')
    await expect(phase).toHaveText(new RegExp(`^Quest ${n}: on the quest`))
    await press('Fails: 0')
    await expect(display.locator('.av-quest[data-state="good"]')).toHaveCount(n)
  }
  await expect(display.locator('.av-quest[data-state="good"]')).toHaveCount(3)
  await expect(phase).toHaveText('The assassin chooses')
  // Decisive: the button asks for a second tap
  await press('Missed (good wins)')
  await expect(phase).toHaveText('The assassin chooses')
  await press('OK')
  await expect(phase).toHaveText('Good wins')
})

test('avalon: the discussion timer can be switched off in the settings', async ({ browser }) => {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto('/#/solo/new/avalon')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/board-avalon-classic\/#\/solo\//)
  const id = /#\/solo\/([0-9a-f-]{36})/.exec(page.url())![1]!
  const display = await ctx.newPage()
  await display.goto(`/board-avalon-classic/#/solo/${id}?display=1`)
  await expect(display.locator('[data-swipe="talk"]')).toBeVisible()

  await page.getByRole('link', { name: 'Control panel' }).click()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Settings' }).click()
  const toggle = page.getByRole('checkbox', { name: 'Discussion timer' })
  await expect(toggle).toBeChecked()
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await expect(display.locator('[data-swipe="talk"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Control' }).click()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Approved', exact: true })).toBeVisible()
})

test('avalon: five rejected teams in a row hand the game to evil', async ({ page }) => {
  await page.goto('/#/solo/new/avalon')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/board-avalon-classic\/#\/solo\//)
  await page.getByRole('link', { name: 'Control panel' }).click()
  for (let i = 1; i <= 5; i++) {
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Rejected', exact: true }).click()
    if (i < 5) await expect(page.getByText(`${i} / 5`, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Rejected', exact: true })).toHaveCount(0)
  await expect(page.getByText('Evil wins')).toBeVisible()
})
