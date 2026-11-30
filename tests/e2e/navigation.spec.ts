import { expect, test } from '@playwright/test'

// Pages theme the shared screen through classes; navigating by click must not leave the previous page's classes behind
// or drop the new page's (the scene background then covers the content).
test('pages keep their own layout when reached by clicking through the header', async ({ page }) => {
  await page.goto('/adventure')
  await expect(page.locator('main')).toHaveClass(/content/)
  await page.getByRole('link', { name: '设置' }).click()
  await expect(page.locator('main')).toHaveClass(/lobby-shell settings-shell/)
  await page.getByRole('link', { name: '排行榜' }).click()
  await expect(page.locator('main')).toHaveClass(/lobby-shell leaderboard-shell/)
  await page.getByRole('link', { name: '冒险' }).click()
  await expect(page.locator('#app > .screen')).toHaveClass(/adventure-screen/)
  await page.getByRole('link', { name: '进入世界' }).first().click()
  await expect(page.locator('#app > .screen')).toHaveClass(/plant-world/)
})

test('every screen can be entered and left with the keyboard alone', async ({ page }) => {
  await page.goto('/adventure')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/adventure\/plant\/plant-01$/)
  await page.keyboard.press('q')
  await expect(page).toHaveURL(/\/adventure\/plant$/)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/adventure$/)

  // Q goes back everywhere; in play Esc pauses and Q leaves from the pause menu.
  await page.goto('/adventure/plant/plant-01')
  await expect(page.locator('.ready-shell')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.locator('.current-word')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.pause-dialog[open]')).toBeVisible()
  await page.keyboard.press('q')
  await expect(page).toHaveURL(/\/adventure\/plant$/)

  await page.goto('/practice')
  await expect(page.locator('.practice-grid')).toBeVisible()
  await page.keyboard.press('3')
  await expect(page).toHaveURL(/\/practice\/defense$/)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/practice$/)

  await page.getByRole('link', { name: '排行榜' }).click()
  await expect(page.locator('.mode-tabs')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.mode-tab.selected')).toHaveText('植物防御')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/practice$/)
})
