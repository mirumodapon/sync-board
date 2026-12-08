import { expect, test, type Browser } from '@playwright/test'

async function room(browser: Browser, sport: string, app: string) {
  const ctl = await (await browser.newContext({ viewport: { width: 430, height: 932 } })).newPage()
  await ctl.goto(`/#/new/${sport}`)
  await ctl.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(ctl).toHaveURL(/#\/r\/[0-9A-Z]{6}/)
  const code = /#\/r\/([0-9A-Z]{6})/.exec(ctl.url())![1]!
  await ctl.getByRole('button', { name: 'Control' }).click()
  const board = await (
    await browser.newContext({ viewport: { width: 1280, height: 720 } })
  ).newPage()
  await board.goto(`/${app}/#/r/${code}`)
  const home = ctl.locator('section.grid > div').nth(0)
  const away = ctl.locator('section.grid > div').nth(1)
  return { ctl, board, home, away }
}
type Page = Awaited<ReturnType<Browser['newPage']>>
type Scope = Pick<Page, 'getByRole'>
/** Taps a button n times; repeat taps within 150 ms are ignored, so wait between them. */
async function taps(page: Page, name: string, n: number, scope: Scope = page) {
  for (let i = 0; i < n; i++) {
    await scope.getByRole('button', { name, exact: true }).click()
    await page.waitForTimeout(170)
  }
}

test('tennis: points, deuce and advantage, games and the server', async ({ browser }) => {
  const { ctl, board, home, away } = await room(browser, 'tennis', 'board-tennis-classic')
  const pts = board.locator('.tn-points')
  await taps(ctl, 'Point', 3, home)
  await taps(ctl, 'Point', 3, away)
  await expect(pts).toHaveText(['40', '40'])
  await expect(board.locator('.tn-status')).toHaveText('Deuce')
  await taps(ctl, 'Point', 1, home)
  await expect(pts).toHaveText(['AD', '40'])
  await taps(ctl, 'Point', 1, home)
  await expect(board.locator('.tn-games')).toHaveText(['1', '0'])
  await expect(pts).toHaveText(['0', '0'])
  // The away side serves the second game
  await expect(board.locator('[data-side="away"] .tn-serve')).not.toHaveClass(/invisible/)
  await ctl.getByRole('button', { name: 'Remove last point' }).click()
  await expect(pts).toHaveText(['AD', '40'])
  await board.screenshot({ path: test.info().outputPath('tennis.png') })
})

test('pickleball: side-out scoring with server numbers', async ({ browser }) => {
  const { ctl, board, home, away } = await room(browser, 'pickleball', 'board-pickleball-classic')
  const call = board.locator('.pb-call')
  await expect(call).toHaveText('0–0–2')
  await taps(ctl, 'Won the rally', 2, home)
  await expect(call).toHaveText('2–0–2')
  await taps(ctl, 'Won the rally', 1, away)
  // Side out: the away side serves with server 1
  await expect(call).toHaveText('0–2–1')
  await expect(board.locator('.pb-away .pb-serving')).not.toHaveClass(/invisible/)
  await board.screenshot({ path: test.info().outputPath('pickleball.png') })
})

test('baseball: count, walk, outs switch sides, runs in the line score', async ({ browser }) => {
  const { ctl, board, away } = await room(browser, 'baseball', 'board-baseball-classic')
  await taps(ctl, 'Ball', 2)
  await taps(ctl, 'Strike', 1)
  await expect(board.locator('[aria-label="Balls 2"]')).toBeVisible()
  await expect(board.locator('[aria-label="Strikes 1"]')).toBeVisible()
  await taps(ctl, 'Ball', 2)
  // Walk: runner on first, count cleared
  await expect(board.locator('.bb2-base-1')).toHaveClass(/bb2-on/)
  await expect(board.locator('[aria-label="Balls 0"]')).toBeVisible()
  await taps(ctl, 'Run', 1, away)
  await expect(board.locator('tr[data-side="away"] .bb2-r')).toHaveText('1')
  await taps(ctl, 'Out', 3)
  await expect(board.locator('.bb2-inning')).toContainText('Bottom 1')
  await expect(board.locator('.bb2-base-1')).not.toHaveClass(/bb2-on/)
  await board.screenshot({ path: test.info().outputPath('baseball.png') })
})
