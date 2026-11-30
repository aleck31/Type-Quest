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
